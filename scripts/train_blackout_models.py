#!/usr/bin/env python3
"""
THE BLACKOUT (PS1) — Real Offline ML Training, Causal Assimilation & Evaluation Pipeline.

Pure NumPy/Pandas (no external ML packages required, deterministic seed).
Zero mock/synthetic placeholder data: trained strictly on the supplied dataset:
  - core_reference/historical_transitions.csv (12,000 unique transitions)
  - core_reference/terrain.csv                (4,096 unique 64x64 cells, 100 m res)
  - core_reference/weather.csv                (1,536 unique station-hour baselines)
  - core_reference/resources.csv              (6 operational units U1..U6)
  - thermal_packets.csv                       (59,179 unique packets; gated by available_step <= cutoff)
  - weather_packets.csv                       (3,916 unique packets; gated by available_step <= cutoff)
  - calibration_truth.csv                     (CAL01 ground truth at cutoffs 18,30,42,54,66)

Outputs (all reproducible, offline):
  - storage/models/blackout_models_v1.json           (compact artifact for native TS offline inference)
  - storage/datasets/blackout/cleaned/               (hygiene-cleaned terrain, weather_ref, resources)
  - storage/datasets/blackout/outputs/               (BLIND01/02 forecasts, CAL01 CV eval, containment plans, report.json)
"""

from __future__ import annotations

import json
import math
import pathlib
import time
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd

SEED = 42
GRID_W = 64
GRID_H = 64
TOTAL_CELLS = GRID_W * GRID_H
CELL_SIZE_M = 100.0
DIAG_M = math.sqrt(2.0) * CELL_SIZE_M
TICK_MIN = 10.0

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "storage" / "datasets" / "blackout"
CLEAN_DIR = DATA_DIR / "cleaned"
OUT_DIR = DATA_DIR / "outputs"
MODELS_DIR = ROOT / "storage" / "models"

NEIGHBORS_8: List[Tuple[int, int, float, float, float]] = [
    # (dr, dc, dist_m, ux_from_src_to_dst, uy_from_src_to_dst)
    (-1, 0, CELL_SIZE_M, 0.0, -1.0),
    (1, 0, CELL_SIZE_M, 0.0, 1.0),
    (0, -1, CELL_SIZE_M, -1.0, 0.0),
    (0, 1, CELL_SIZE_M, 1.0, 0.0),
    (-1, -1, DIAG_M, -1.0 / math.sqrt(2.0), -1.0 / math.sqrt(2.0)),
    (-1, 1, DIAG_M, 1.0 / math.sqrt(2.0), -1.0 / math.sqrt(2.0)),
    (1, -1, DIAG_M, -1.0 / math.sqrt(2.0), 1.0 / math.sqrt(2.0)),
    (1, 1, DIAG_M, 1.0 / math.sqrt(2.0), 1.0 / math.sqrt(2.0)),
]

SOURCES = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"]
SOURCE_INDEX = {s: i for i, s in enumerate(SOURCES)}


def cell_id_to_idx(cid: str) -> int:
    return int(cid[1:])


def idx_to_cell_id(idx: int) -> str:
    return f"C{idx:04d}"


def sigmoid(z: np.ndarray) -> np.ndarray:
    return 1.0 / (1.0 + np.exp(-np.clip(z, -35.0, 35.0)))


def logit(p: np.ndarray, eps: float = 1e-5) -> np.ndarray:
    c = np.clip(p, eps, 1.0 - eps)
    return np.log(c / (1.0 - c))


def roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    y = y_true.astype(np.int64)
    pos = y.sum()
    neg = len(y) - pos
    if pos == 0 or neg == 0:
        return 0.5
    order = np.argsort(y_prob, kind="mergesort")
    ranks = np.empty_like(order, dtype=np.float64)
    s_prob = y_prob[order]
    i = 0
    n = len(y)
    while i < n:
        j = i
        while j + 1 < n and s_prob[j + 1] == s_prob[i]:
            j += 1
        avg_rank = 0.5 * (i + j) + 1.0
        ranks[order[i : j + 1]] = avg_rank
        i = j + 1
    sum_pos = ranks[y == 1].sum()
    return float((sum_pos - pos * (pos + 1) / 2.0) / (pos * neg))


def pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    y = y_true.astype(np.int64)
    pos = int(y.sum())
    if pos == 0:
        return 0.0
    order = np.argsort(-y_prob, kind="mergesort")
    y_s = y[order]
    tp = np.cumsum(y_s)
    fp = np.cumsum(1 - y_s)
    prec = tp / np.maximum(tp + fp, 1)
    rec = tp / pos
    prev_rec = np.concatenate(([0.0], rec[:-1]))
    return float(np.sum((rec - prev_rec) * prec))


def log_loss(y_true: np.ndarray, y_prob: np.ndarray, eps: float = 1e-6) -> float:
    p = np.clip(y_prob, eps, 1.0 - eps)
    return float(-np.mean(y_true * np.log(p) + (1.0 - y_true) * np.log(1.0 - p)))


def brier_score(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    return float(np.mean((y_prob - y_true) ** 2))


def ece_score(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> float:
    edges = np.linspace(0.0, 1.0, bins + 1)
    total = len(y_true)
    ece = 0.0
    for b in range(bins):
        lo, hi = edges[b], edges[b + 1]
        mask = (y_prob >= lo) & (y_prob < hi if b < bins - 1 else y_prob <= hi)
        if mask.sum() == 0:
            continue
        acc = y_true[mask].mean()
        conf = y_prob[mask].mean()
        ece += (mask.sum() / total) * abs(acc - conf)
    return float(ece)


def best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> Tuple[float, float]:
    best_th = 0.5
    best_f1 = 0.0
    for th in np.linspace(0.05, 0.95, 37):
        pred = (y_prob >= th).astype(np.int64)
        tp = int(((pred == 1) & (y_true == 1)).sum())
        fp = int(((pred == 1) & (y_true == 0)).sum())
        fn = int(((pred == 0) & (y_true == 1)).sum())
        denom = 2 * tp + fp + fn
        f1 = (2 * tp / denom) if denom > 0 else 0.0
        if f1 > best_f1:
            best_f1 = f1
            best_th = float(th)
    return round(best_th, 4), float(best_f1)


def metric_bundle(y_true: np.ndarray, y_prob: np.ndarray, threshold: float | None = None) -> Dict[str, float]:
    y = y_true.astype(np.float64)
    p = np.clip(y_prob.astype(np.float64), 0.0, 1.0)
    if threshold is None:
        th, f1 = best_f1_threshold(y, p)
    else:
        th = threshold
        pred = (p >= th).astype(np.int64)
        tp = int(((pred == 1) & (y == 1)).sum())
        fp = int(((pred == 1) & (y == 0)).sum())
        fn = int(((pred == 0) & (y == 1)).sum())
        denom = 2 * tp + fp + fn
        f1 = (2 * tp / denom) if denom > 0 else 0.0
    pred = (p >= th).astype(np.int64)
    tp = int(((pred == 1) & (y == 1)).sum())
    fp = int(((pred == 1) & (y == 0)).sum())
    fn = int(((pred == 0) & (y == 1)).sum())
    tn = int(((pred == 0) & (y == 0)).sum())
    return {
        "n": int(len(y)),
        "positives": int(y.sum()),
        "predPositives": int(pred.sum()),
        "expectedSum": round(float(p.sum()), 3),
        "rocAuc": round(roc_auc(y, p), 5),
        "prAuc": round(pr_auc(y, p), 5),
        "logLoss": round(log_loss(y, p), 5),
        "brier": round(brier_score(y, p), 5),
        "ece": round(ece_score(y, p), 5),
        "f1": round(f1, 5),
        "threshold": round(th, 4),
        "precision": round(tp / max(tp + fp, 1), 5),
        "recall": round(tp / max(tp + fn, 1), 5),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
    }


def calibration_curve_bins(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> List[Dict[str, float]]:
    edges = np.linspace(0.0, 1.0, bins + 1)
    out = []
    for b in range(bins):
        lo, hi = edges[b], edges[b + 1]
        mask = (y_prob >= lo) & (y_prob < hi if b < bins - 1 else y_prob <= hi)
        if mask.sum() == 0:
            continue
        out.append({
            "binLo": round(float(lo), 2),
            "binHi": round(float(hi), 2),
            "count": int(mask.sum()),
            "meanPred": round(float(y_prob[mask].mean()), 4),
            "meanTrue": round(float(y_true[mask].mean()), 4),
        })
    return out


# ==============================================================================
# STAGE 0: DATA HYGIENE & CLEANING
# ==============================================================================
def clean_core_reference() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict]:
    stats: Dict[str, Dict] = {}

    # Terrain
    t_raw = pd.read_csv(DATA_DIR / "core_reference" / "terrain.csv")
    n_raw = len(t_raw)
    t_df = t_raw.drop_duplicates(subset=["cell_id"], keep="first").copy()
    t_dups = n_raw - len(t_df)
    t_df["idx"] = t_df["cell_id"].map(cell_id_to_idx)
    t_df = t_df.sort_values("idx").reset_index(drop=True)
    ft_mask = t_df["elevation_unit"] == "ft"
    t_df["elev_m"] = np.where(ft_mask, t_df["elevation"] * 0.3048, t_df["elevation"])
    fd_bad = (t_df["fuel_density"] < 0) | (t_df["fuel_density"] > 1.0) | t_df["fuel_density"].isna()
    fm_bad = (t_df["fuel_moisture"] < 0) | (t_df["fuel_moisture"] > 1.0) | t_df["fuel_moisture"].isna()
    # Impute by land_cover median (using valid values only)
    for lc, grp in t_df.groupby("land_cover"):
        fd_med = float(grp.loc[~fd_bad, "fuel_density"].median()) if (~fd_bad & (t_df["land_cover"] == lc)).any() else 0.0
        fm_med = float(grp.loc[~fm_bad, "fuel_moisture"].median()) if (~fm_bad & (t_df["land_cover"] == lc)).any() else 0.25
        t_df.loc[fd_bad & (t_df["land_cover"] == lc), "fuel_density"] = fd_med
        t_df.loc[fm_bad & (t_df["land_cover"] == lc), "fuel_moisture"] = fm_med
    t_df["burnable"] = (t_df["land_cover"] != "rock").astype(np.int64)
    # Rock cells have 0 usable fuel for ignition
    t_df.loc[t_df["burnable"] == 0, "fuel_density"] = 0.0
    t_df["row"] = t_df["idx"] // GRID_W
    t_df["col"] = t_df["idx"] % GRID_W
    stats["terrain"] = {
        "rawRows": int(n_raw),
        "cleanRows": int(len(t_df)),
        "duplicatesDropped": int(t_dups),
        "elevFtConverted": int(ft_mask.sum()),
        "fuelDensitySentinelsImputed": int(fd_bad.sum()),
        "fuelMoistureMissingImputed": int(fm_bad.sum()),
        "nonBurnableRockCells": int((t_df["burnable"] == 0).sum()),
    }

    # Weather reference
    w_raw = pd.read_csv(DATA_DIR / "core_reference" / "weather.csv")
    wn_raw = len(w_raw)
    w_df = w_raw.drop_duplicates(subset=["station_id", "hour"], keep="first").copy()
    w_dups = wn_raw - len(w_df)
    kmh_mask = w_df["speed_unit"] == "km/h"
    w_df["wind_speed_ms"] = np.where(kmh_mask, w_df["wind_speed"] / 3.6, w_df["wind_speed"])
    ws_na = w_df["wind_speed_ms"].isna() | (w_df["wind_speed_ms"] < 0) | (w_df["wind_speed_ms"] > 45.0)
    hour_med = w_df.loc[~ws_na].groupby("hour")["wind_speed_ms"].median()
    global_ws_med = float(w_df.loc[~ws_na, "wind_speed_ms"].median())
    w_df.loc[ws_na, "wind_speed_ms"] = w_df.loc[ws_na, "hour"].map(hour_med).fillna(global_ws_med)
    stats["weatherRef"] = {
        "rawRows": int(wn_raw),
        "cleanRows": int(len(w_df)),
        "duplicatesDropped": int(w_dups),
        "kmhConverted": int(kmh_mask.sum()),
        "windSpeedImputed": int(ws_na.sum()),
    }

    # Resources
    res_df = pd.read_csv(DATA_DIR / "core_reference" / "resources.csv")

    CLEAN_DIR.mkdir(parents=True, exist_ok=True)
    t_df[["cell_id", "idx", "row", "col", "x_m", "y_m", "elev_m", "fuel_density", "fuel_moisture", "land_cover", "burnable"]].to_csv(
        CLEAN_DIR / "terrain_clean.csv", index=False
    )
    w_df[["station_id", "hour", "x_m", "y_m", "wind_speed_ms", "wind_from_deg", "temp_c", "humidity_pct"]].to_csv(
        CLEAN_DIR / "weather_ref_clean.csv", index=False
    )
    res_df.to_csv(CLEAN_DIR / "resources.csv", index=False)

    return t_df, w_df, res_df, stats


def clean_packets_all() -> Tuple[pd.DataFrame, pd.DataFrame, Dict]:
    tp_raw = pd.read_csv(DATA_DIR / "thermal_packets.csv")
    tp_n_raw = len(tp_raw)
    tp = tp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()
    tp_dups = tp_n_raw - len(tp)

    tv_raw = pd.to_numeric(tp["thermal_value"], errors="coerce")
    tp_na = tv_raw.isna()
    tp_neg = (~tp_na) & (tv_raw < 0)
    is_pct = tp["thermal_unit"] == "pct"
    tv_frac = np.where(is_pct, tv_raw / 100.0, tv_raw)
    tp_over = (~tp_na) & (~tp_neg) & (tv_frac > 1.0)
    tp_valid = (~tp_na) & (~tp_neg) & (~tp_over)

    tp["thermal_frac"] = np.where(tp_valid, tv_frac, np.nan)
    tp["is_valid"] = tp_valid
    tp["anomaly_reason"] = np.select(
        [tp_na, tp_neg, tp_over],
        ["MISSING", "NEGATIVE_SENTINEL", "OUT_OF_RANGE_OVER_1"],
        default="OK",
    )
    tp["idx"] = tp["cell_id"].map(cell_id_to_idx)
    tp["latency_steps"] = tp["available_step"] - tp["event_step"]

    wp_raw = pd.read_csv(DATA_DIR / "weather_packets.csv")
    wp_n_raw = len(wp_raw)
    wp = wp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()
    wp_dups = wp_n_raw - len(wp)

    ws_raw = pd.to_numeric(wp["wind_speed"], errors="coerce")
    ws_ms = np.where(wp["speed_unit"] == "km/h", ws_raw / 3.6, ws_raw)
    ws_ok = (~np.isnan(ws_ms)) & (ws_ms >= 0.0) & (ws_ms <= 40.0)
    wp["wind_speed_ms"] = np.where(ws_ok, ws_ms, np.nan)

    wd_raw = pd.to_numeric(wp["wind_from_deg"], errors="coerce")
    wd_ok = (~wd_raw.isna()) & (wd_raw >= 0.0) & (wd_raw <= 360.0)
    wp["wind_from_deg_clean"] = np.where(wd_ok, wd_raw, np.nan)

    tm_raw = pd.to_numeric(wp["temp_c"], errors="coerce")
    tm_ok = (~tm_raw.isna()) & (tm_raw >= -20.0) & (tm_raw <= 60.0)
    wp["temp_c_clean"] = np.where(tm_ok, tm_raw, np.nan)

    hm_raw = pd.to_numeric(wp["humidity_pct"], errors="coerce")
    hm_ok = (~hm_raw.isna()) & (hm_raw >= 0.0) & (hm_raw <= 100.0)
    wp["humidity_pct_clean"] = np.where(hm_ok, hm_raw, np.nan)

    wp["latency_steps"] = wp["available_step"] - wp["event_step"]

    stats = {
        "thermal": {
            "rawRows": int(tp_n_raw),
            "uniqueRows": int(len(tp)),
            "duplicatesDropped": int(tp_dups),
            "pctConverted": int(is_pct.sum()),
            "missingDropped": int(tp_na.sum()),
            "negativeSentinelsDropped": int(tp_neg.sum()),
            "overRangeDropped": int(tp_over.sum()),
            "validRows": int(tp_valid.sum()),
            "maxLatencySteps": int(tp["latency_steps"].max()),
            "meanLatencySteps": round(float(tp["latency_steps"].mean()), 3),
        },
        "weather": {
            "rawRows": int(wp_n_raw),
            "uniqueRows": int(len(wp)),
            "duplicatesDropped": int(wp_dups),
            "kmhConverted": int((wp["speed_unit"] == "km/h").sum()),
            "windSpeedRejected": int((~ws_ok).sum()),
            "windDirRejected": int((~wd_ok).sum()),
            "tempRejected": int((~tm_ok).sum()),
            "humidityRejected": int((~hm_ok).sum()),
        },
    }
    return tp, wp, stats


# ==============================================================================
# STAGE 1: ML MODEL #1 — HISTORICAL IGNITION TRANSITION MODEL
# ==============================================================================
TRANSITION_FEATURES = [
    "fuel_density",
    "moisture",
    "fuel_x_dry",
    "slope_deg",
    "slope_pos",
    "wind_toward_ms",
    "wind_pos",
    "wind_sq_pos",
    "is_diagonal",
    "wind_x_slope",
    "dry_x_wind_pos",
    "moisture_missing",
]


def build_transition_features(
    fuel_density: np.ndarray,
    moisture: np.ndarray,
    slope_deg: np.ndarray,
    wind_toward_ms: np.ndarray,
    distance_m: np.ndarray,
    moisture_median: float,
) -> np.ndarray:
    m_miss = np.isnan(moisture).astype(np.float64)
    m = np.where(np.isnan(moisture), moisture_median, moisture)
    dry = np.clip(1.0 - m, 0.0, 1.0)
    slope_pos = np.maximum(slope_deg, 0.0)
    wind_pos = np.maximum(wind_toward_ms, 0.0)
    is_diag = (distance_m > 120.0).astype(np.float64)
    return np.column_stack([
        fuel_density,
        m,
        fuel_density * dry,
        slope_deg,
        slope_pos,
        wind_toward_ms,
        wind_pos,
        wind_pos * wind_pos,
        is_diag,
        wind_pos * slope_pos,
        dry * wind_pos,
        m_miss,
    ])


def fit_logistic_l2(
    X_tr: np.ndarray,
    y_tr: np.ndarray,
    X_va: np.ndarray,
    y_va: np.ndarray,
    l2_grid: List[float] = [1e-4, 1e-3, 1e-2, 0.05, 0.2, 1.0],
    lr: float = 0.2,
    steps: int = 800,
    class_weight: bool = False,
) -> Dict:
    n, d = X_tr.shape
    w_sample = np.ones(n, dtype=np.float64)
    if class_weight:
        pos = y_tr.sum()
        neg = n - pos
        w_sample = np.where(y_tr == 1, n / (2.0 * max(pos, 1.0)), n / (2.0 * max(neg, 1.0)))

    best = None
    for l2 in l2_grid:
        w = np.zeros(d, dtype=np.float64)
        b = math.log(max(y_tr.mean(), 1e-4) / max(1.0 - y_tr.mean(), 1e-4))
        m_w = np.zeros_like(w)
        v_w = np.zeros_like(w)
        m_b = 0.0
        v_b = 0.0
        beta1, beta2, eps = 0.9, 0.999, 1e-8
        for t in range(1, steps + 1):
            p = sigmoid(X_tr @ w + b)
            err = (p - y_tr) * w_sample
            gw = (X_tr.T @ err) / n + l2 * w
            gb = err.mean()
            m_w = beta1 * m_w + (1 - beta1) * gw
            v_w = beta2 * v_w + (1 - beta2) * (gw * gw)
            m_b = beta1 * m_b + (1 - beta1) * gb
            v_b = beta2 * v_b + (1 - beta2) * (gb * gb)
            mw_h = m_w / (1 - beta1 ** t)
            vw_h = v_w / (1 - beta2 ** t)
            mb_h = m_b / (1 - beta1 ** t)
            vb_h = v_b / (1 - beta2 ** t)
            w -= lr * mw_h / (np.sqrt(vw_h) + eps)
            b -= lr * mb_h / (math.sqrt(vb_h) + eps)
        p_va = sigmoid(X_va @ w + b)
        ll = log_loss(y_va, p_va)
        if best is None or ll < best["valLogLoss"]:
            best = {"l2": l2, "w": w.copy(), "b": float(b), "valLogLoss": ll}
    return best


def fit_mlp_2layer(
    X_tr: np.ndarray,
    y_tr: np.ndarray,
    X_va: np.ndarray,
    y_va: np.ndarray,
    hidden: int = 32,
    l2: float = 1e-3,
    lr: float = 0.02,
    epochs: int = 160,
    batch_size: int = 512,
    seed: int = SEED,
) -> Dict:
    rng = np.random.default_rng(seed)
    n, d = X_tr.shape
    W1 = rng.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden))
    b1 = np.zeros(hidden, dtype=np.float64)
    W2 = rng.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden,))
    b2 = math.log(max(y_tr.mean(), 1e-4) / max(1.0 - y_tr.mean(), 1e-4))

    params = [W1, b1, W2, np.array([b2])]
    ms = [np.zeros_like(p) for p in params]
    vs = [np.zeros_like(p) for p in params]
    t = 0
    best_ll = float("inf")
    best_state = None
    patience = 0

    for ep in range(epochs):
        perm = rng.permutation(n)
        for s in range(0, n, batch_size):
            idx = perm[s : s + batch_size]
            xb = X_tr[idx]
            yb = y_tr[idx]
            bs = len(idx)

            z1 = xb @ W1 + b1
            h1 = np.maximum(0.0, z1)
            z2 = h1 @ W2 + params[3][0]
            p = sigmoid(z2)

            dz2 = (p - yb) / bs
            gW2 = h1.T @ dz2 + l2 * W2
            gb2 = np.array([dz2.sum()])
            dh1 = np.outer(dz2, W2)
            dz1 = dh1 * (z1 > 0.0)
            gW1 = xb.T @ dz1 + l2 * W1
            gb1 = dz1.sum(axis=0)

            t += 1
            for pi, g in enumerate([gW1, gb1, gW2, gb2]):
                ms[pi] = 0.9 * ms[pi] + 0.1 * g
                vs[pi] = 0.999 * vs[pi] + 0.001 * (g * g)
                mh = ms[pi] / (1 - 0.9 ** t)
                vh = vs[pi] / (1 - 0.999 ** t)
                params[pi] -= lr * mh / (np.sqrt(vh) + 1e-8)

        p_va = sigmoid(np.maximum(0.0, X_va @ W1 + b1) @ W2 + params[3][0])
        ll = log_loss(y_va, p_va)
        if ll < best_ll - 1e-5:
            best_ll = ll
            best_state = (W1.copy(), b1.copy(), W2.copy(), float(params[3][0]))
            patience = 0
        else:
            patience += 1
            if patience >= 20:
                break

    return {
        "W1": best_state[0],
        "b1": best_state[1],
        "W2": best_state[2],
        "b2": best_state[3],
        "valLogLoss": best_ll,
        "hidden": hidden,
    }


def train_transition_model() -> Dict:
    raw = pd.read_csv(DATA_DIR / "core_reference" / "historical_transitions.csv")
    n_raw = len(raw)
    df = raw.drop_duplicates().reset_index(drop=True)
    n_dups = n_raw - len(df)

    # Strict grouped split by scenario_id (zero scenario leakage)
    rng = np.random.default_rng(SEED)
    scenarios = np.array(sorted(df["scenario_id"].unique()))
    rng.shuffle(scenarios)
    n_sc = len(scenarios)
    tr_sc = set(scenarios[: int(0.75 * n_sc)])
    va_sc = set(scenarios[int(0.75 * n_sc) : int(0.875 * n_sc)])
    te_sc = set(scenarios[int(0.875 * n_sc) :])

    tr_df = df[df["scenario_id"].isin(tr_sc)].reset_index(drop=True)
    va_df = df[df["scenario_id"].isin(va_sc)].reset_index(drop=True)
    te_df = df[df["scenario_id"].isin(te_sc)].reset_index(drop=True)

    # Strict featurization ordering: fit imputer + scaler on TRAIN ONLY
    moisture_median = float(tr_df["moisture"].dropna().median())
    X_tr_raw = build_transition_features(
        tr_df["fuel_density"].to_numpy(),
        tr_df["moisture"].to_numpy(),
        tr_df["slope_deg"].to_numpy(),
        tr_df["wind_toward_target_ms"].to_numpy(),
        tr_df["distance_m"].to_numpy(),
        moisture_median,
    )
    X_va_raw = build_transition_features(
        va_df["fuel_density"].to_numpy(),
        va_df["moisture"].to_numpy(),
        va_df["slope_deg"].to_numpy(),
        va_df["wind_toward_target_ms"].to_numpy(),
        va_df["distance_m"].to_numpy(),
        moisture_median,
    )
    X_te_raw = build_transition_features(
        te_df["fuel_density"].to_numpy(),
        te_df["moisture"].to_numpy(),
        te_df["slope_deg"].to_numpy(),
        te_df["wind_toward_target_ms"].to_numpy(),
        te_df["distance_m"].to_numpy(),
        moisture_median,
    )
    means = X_tr_raw.mean(axis=0)
    stds = np.where(X_tr_raw.std(axis=0) < 1e-6, 1.0, X_tr_raw.std(axis=0))
    X_tr = (X_tr_raw - means) / stds
    X_va = (X_va_raw - means) / stds
    X_te = (X_te_raw - means) / stds

    y_tr = tr_df["ignited_next_step"].to_numpy(dtype=np.float64)
    y_va = va_df["ignited_next_step"].to_numpy(dtype=np.float64)
    y_te = te_df["ignited_next_step"].to_numpy(dtype=np.float64)

    # 1. Naive base-rate baseline
    p_naive = np.full_like(y_te, y_tr.mean())
    m_naive = metric_bundle(y_te, p_naive)

    # 2. L2 Logistic Regression
    lr_fit = fit_logistic_l2(X_tr, y_tr, X_va, y_va, l2_grid=[1e-4, 1e-3, 5e-3, 1e-2, 0.05, 0.2], lr=0.1, steps=900)
    p_lr_va = sigmoid(X_va @ lr_fit["w"] + lr_fit["b"])
    p_lr_te = sigmoid(X_te @ lr_fit["w"] + lr_fit["b"])
    th_lr, _ = best_f1_threshold(y_va, p_lr_va)
    m_lr = metric_bundle(y_te, p_lr_te, threshold=th_lr)

    # 3. 2-Layer MLP (12 -> 32 -> 1)
    mlp_fit = fit_mlp_2layer(X_tr, y_tr, X_va, y_va, hidden=32, l2=2e-3, lr=0.015, epochs=180, batch_size=256)
    p_mlp_va = sigmoid(np.maximum(0.0, X_va @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])
    p_mlp_te = sigmoid(np.maximum(0.0, X_te @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])
    th_mlp, _ = best_f1_threshold(y_va, p_mlp_va)
    m_mlp = metric_bundle(y_te, p_mlp_te, threshold=th_mlp)

    winner = "mlp_2layer" if mlp_fit["valLogLoss"] < lr_fit["valLogLoss"] else "logistic_l2"
    winner_p_te = p_mlp_te if winner == "mlp_2layer" else p_lr_te

    feat_imp = sorted(
        [
            {"feature": TRANSITION_FEATURES[i], "weight": round(float(lr_fit["w"][i]), 5), "absWeight": round(abs(float(lr_fit["w"][i])), 5)}
            for i in range(len(TRANSITION_FEATURES))
        ],
        key=lambda x: -x["absWeight"],
    )

    return {
        "rawRows": int(n_raw),
        "uniqueRows": int(len(df)),
        "duplicatesDropped": int(n_dups),
        "splitRows": {"train": int(len(tr_df)), "val": int(len(va_df)), "test": int(len(te_df))},
        "splitScenarios": {"train": len(tr_sc), "val": len(va_sc), "test": len(te_sc)},
        "moistureMissingCount": int(df["moisture"].isna().sum()),
        "moistureTrainMedian": round(moisture_median, 5),
        "featureNames": TRANSITION_FEATURES,
        "preprocessing": {
            "means": [round(float(x), 6) for x in means],
            "stds": [round(float(x), 6) for x in stds],
            "moistureMedian": round(moisture_median, 6),
        },
        "winner": winner,
        "metrics": {
            "naiveBaseline": m_naive,
            "logisticL2": m_lr,
            "mlp2Layer": m_mlp,
            "winnerCalibration": calibration_curve_bins(y_te, winner_p_te, bins=10),
        },
        "featureImportance": feat_imp,
        "logistic": {
            "l2": lr_fit["l2"],
            "weights": [round(float(x), 6) for x in lr_fit["w"]],
            "bias": round(float(lr_fit["b"]), 6),
            "threshold": th_lr,
        },
        "mlp": {
            "hiddenSize": mlp_fit["hidden"],
            "W1": [[round(float(v), 6) for v in row] for row in mlp_fit["W1"]],
            "b1": [round(float(v), 6) for v in mlp_fit["b1"]],
            "W2": [round(float(v), 6) for v in mlp_fit["W2"]],
            "b2": round(float(mlp_fit["b2"]), 6),
            "threshold": th_mlp,
        },
    }


def predict_transition_prob(model: Dict, fuel_d: np.ndarray, moist: np.ndarray, slope_deg: np.ndarray, wind_toward: np.ndarray, dist_m: np.ndarray) -> np.ndarray:
    prep = model["preprocessing"]
    X = build_transition_features(fuel_d, moist, slope_deg, wind_toward, dist_m, prep["moistureMedian"])
    means = np.array(prep["means"], dtype=np.float64)
    stds = np.array(prep["stds"], dtype=np.float64)
    Xs = (X - means) / stds
    if model["winner"] == "mlp_2layer":
        m = model["mlp"]
        W1 = np.array(m["W1"], dtype=np.float64)
        b1 = np.array(m["b1"], dtype=np.float64)
        W2 = np.array(m["W2"], dtype=np.float64)
        return sigmoid(np.maximum(0.0, Xs @ W1 + b1) @ W2 + m["b2"])
    m = model["logistic"]
    return sigmoid(Xs @ np.array(m["weights"], dtype=np.float64) + m["bias"])


# ==============================================================================
# STAGE 2: ML MODEL #2 — PER-SOURCE 3-STATE CONTAMINATED OBSERVATION LIKELIHOOD
# ==============================================================================
N_LIK_BINS = 10  # [0.0..0.1), ..., [0.9..1.0]


def fit_observation_model(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]], exclude_cutoff: int | None = None) -> Dict:
    """
    Fits smoothed 3-state (0=UNBURNED, 1=BURNED, 2=BURNING) observation likelihood histograms
    per sensor source strictly from CAL01 packets where event_step is a labeled cutoff.
    Uses Laplace/Dirichlet smoothing so outlier false-positives never collapse likelihood to 0.
    """
    cutoffs = sorted([c for c in truth_map.keys() if c != exclude_cutoff])
    sub = tp_cal[tp_cal["is_valid"] & tp_cal["event_step"].isin(cutoffs)]

    # Prior smoothing pseudo-counts prevent extreme log-likelihood ratios on small samples
    alpha = 1.5
    per_source: Dict[str, Dict] = {}
    summary: Dict[str, Dict] = {}

    for src in SOURCES:
        ss = sub[sub["source_id"] == src]
        counts = np.full((3, N_LIK_BINS), alpha, dtype=np.float64)
        raw_vals = [[], [], []]
        for ev, cid_idx, val in zip(ss["event_step"].to_numpy(), ss["idx"].to_numpy(), ss["thermal_frac"].to_numpy()):
            t = truth_map[int(ev)]
            if t["burning"][cid_idx] == 1:
                st = 2
            elif t["affected"][cid_idx] == 1:
                st = 1
            else:
                st = 0
            b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
            counts[st, b] += 1.0
            raw_vals[st].append(float(val))
        probs = counts / counts.sum(axis=1, keepdims=True)
        # Log-likelihood table (natural log)
        log_lik = np.log(probs)
        per_source[src] = {
            "probs": [[round(float(v), 5) for v in row] for row in probs],
            "logLik": [[round(float(v), 5) for v in row] for row in log_lik],
            "sampleCounts": {
                "unburned": len(raw_vals[0]),
                "burned": len(raw_vals[1]),
                "burning": len(raw_vals[2]),
            },
            "means": {
                "unburned": round(float(np.mean(raw_vals[0])) if raw_vals[0] else 0.2, 4),
                "burned": round(float(np.mean(raw_vals[1])) if raw_vals[1] else 0.28, 4),
                "burning": round(float(np.mean(raw_vals[2])) if raw_vals[2] else 0.76, 4),
            },
            "fpRateOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[0]])) if raw_vals[0] else 0.1, 4),
            "burnedFpOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[1]])) if raw_vals[1] else 0.12, 4),
            "recallOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[2]])) if raw_vals[2] else 0.9, 4),
        }
        summary[src] = per_source[src]["sampleCounts"]

    return {
        "bins": N_LIK_BINS,
        "alpha": alpha,
        "sources": per_source,
        "summary": summary,
    }


def eval_observation_model_loco(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]]) -> Dict:
    y_all, p_all, p_naive_all = [], [], []
    for cut in sorted(truth_map.keys()):
        obs_m = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
        sub = tp_cal[tp_cal["is_valid"] & (tp_cal["event_step"] == cut)]
        t = truth_map[cut]
        for src, cid_idx, val in zip(sub["source_id"].to_numpy(), sub["idx"].to_numpy(), sub["thermal_frac"].to_numpy()):
            b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
            ll = obs_m["sources"][src]["logLik"]
            # Weak uniform prior [0.75, 0.15, 0.10] matching approx base rates across active scenario
            l0 = ll[0][b] + math.log(0.75)
            l1 = ll[1][b] + math.log(0.15)
            l2 = ll[2][b] + math.log(0.10)
            mx = max(l0, l1, l2)
            p2 = math.exp(l2 - mx) / (math.exp(l0 - mx) + math.exp(l1 - mx) + math.exp(l2 - mx))
            y_all.append(int(t["burning"][cid_idx]))
            p_all.append(p2)
            p_naive_all.append(float(val))
    return {
        "calibratedBayes": metric_bundle(np.array(y_all), np.array(p_all)),
        "rawThermalValue": metric_bundle(np.array(y_all), np.array(p_naive_all)),
    }


# ==============================================================================
# STAGE 3: CAUSAL WEATHER RECONSTRUCTION & SEMI-MARKOV BAYESIAN-ML FILTER
# ==============================================================================
def circular_median_deg(angles_deg: np.ndarray) -> float:
    if len(angles_deg) == 0:
        return 74.0
    rad = np.radians(angles_deg)
    sx = np.sin(rad).mean()
    cy = np.cos(rad).mean()
    mean_ang = math.degrees(math.atan2(sx, cy)) % 360.0
    # Signed angular residuals relative to circular mean
    diffs = ((angles_deg - mean_ang + 540.0) % 360.0) - 180.0
    med_diff = float(np.median(diffs))
    return (mean_ang + med_diff) % 360.0


def circular_dispersion(angles_deg: np.ndarray) -> float:
    if len(angles_deg) <= 1:
        return 0.0
    rad = np.radians(angles_deg)
    r = math.hypot(float(np.sin(rad).mean()), float(np.cos(rad).mean()))
    return round(float(1.0 - r), 4)


def reconstruct_weather_timeline(
    wp_sc: pd.DataFrame,
    w_ref: pd.DataFrame,
    cutoff_step: int,
    max_step: int,
) -> Tuple[List[Dict], Dict]:
    """
    Strictly causal weather timeline reconstruction!
    Uses ONLY packets where available_step <= cutoff_step AND event_step <= cutoff_step.
    Future steps (t > cutoff_step) persist last robustly estimated wind (zero peeking).
    """
    causal = wp_sc[(wp_sc["available_step"] <= cutoff_step) & (wp_sc["event_step"] <= cutoff_step)]
    # Reference baseline by hour
    ref_by_hr = {}
    for hr, grp in w_ref.groupby("hour"):
        ref_by_hr[int(hr)] = {
            "ws": float(grp["wind_speed_ms"].median()),
            "wd": circular_median_deg(grp["wind_from_deg"].to_numpy()),
            "temp": float(grp["temp_c"].median()),
            "rh": float(grp["humidity_pct"].median()),
        }

    # Pre-group valid causal packets by event_step
    by_step = {}
    for ev, grp in causal.groupby("event_step"):
        by_step[int(ev)] = grp

    timeline: List[Dict] = []
    last_ws = ref_by_hr[0]["ws"]
    last_wd = ref_by_hr[0]["wd"]
    last_temp = ref_by_hr[0]["temp"]
    last_rh = ref_by_hr[0]["rh"]
    obs_steps = 0
    fallback_steps = 0
    wd_shifts: List[Dict] = []

    for t in range(max_step + 1):
        hr = (t // 6) % 24
        ref = ref_by_hr.get(hr, ref_by_hr[0])
        if t <= cutoff_step:
            # Window [t-3, t] for smoothing weather packet sparsity (3-step cadence observed!)
            frames = [by_step[k] for k in range(max(0, t - 3), t + 1) if k in by_step]
            if frames:
                win = pd.concat(frames, ignore_index=True)
                ws_vals = win["wind_speed_ms"].dropna().to_numpy()
                wd_vals = win["wind_from_deg_clean"].dropna().to_numpy()
                tm_vals = win["temp_c_clean"].dropna().to_numpy()
                hm_vals = win["humidity_pct_clean"].dropna().to_numpy()
                # Robust MAD filtering on wind_speed
                if len(ws_vals) >= 3:
                    med = float(np.median(ws_vals))
                    mad = float(np.median(np.abs(ws_vals - med))) + 0.5
                    ws_filt = ws_vals[np.abs(ws_vals - med) <= 3.0 * mad]
                    ws = float(np.median(ws_filt)) if len(ws_filt) > 0 else med
                elif len(ws_vals) > 0:
                    ws = float(np.median(ws_vals))
                else:
                    ws = last_ws
                if len(wd_vals) >= 3:
                    cmed = circular_median_deg(wd_vals)
                    diffs = np.abs(((wd_vals - cmed + 540.0) % 360.0) - 180.0)
                    keep = wd_vals[diffs <= 55.0]
                    wd = circular_median_deg(keep) if len(keep) > 0 else cmed
                elif len(wd_vals) > 0:
                    wd = circular_median_deg(wd_vals)
                else:
                    wd = last_wd
                disp = circular_dispersion(wd_vals)
                temp = float(np.median(tm_vals)) if len(tm_vals) > 0 else ref["temp"]
                rh = float(np.median(hm_vals)) if len(hm_vals) > 0 else ref["rh"]
                source = "CAUSAL_WEATHER_PACKETS"
                obs_steps += 1
                if t >= 3:
                    d_ang = abs(((wd - last_wd + 540.0) % 360.0) - 180.0)
                    if d_ang >= 20.0:
                        wd_shifts.append({"step": t, "fromDeg": round(last_wd, 1), "toDeg": round(wd, 1), "deltaDeg": round(d_ang, 1)})
                # Smooth blending toward latest estimate
                last_ws, last_wd, last_temp, last_rh = ws, wd, temp, rh
                uncertainty = round(min(1.0, disp * 1.5 + (0.25 if len(wd_vals) < 4 else 0.0)), 4)
            else:
                ws, wd, temp, rh = last_ws, last_wd, ref["temp"], ref["rh"]
                source = "PERSISTED_PRIOR"
                fallback_steps += 1
                uncertainty = 0.6
        else:
            # Future horizon: strictly NO future packets allowed; persist causal estimate at cutoff
            ws, wd, temp, rh = last_ws, last_wd, last_temp, last_rh
            source = "FORECAST_PERSISTENCE"
            uncertainty = round(min(1.0, 0.35 + 0.08 * (t - cutoff_step)), 4)

        timeline.append({
            "step": t,
            "windSpeedMs": round(float(ws), 3),
            "windFromDeg": round(float(wd), 2),
            "tempC": round(float(temp), 2),
            "humidityPct": round(float(rh), 2),
            "uncertainty": uncertainty,
            "source": source,
        })

    meta = {
        "cutoffStep": cutoff_step,
        "causalPacketsUsed": int(len(causal)),
        "observedSteps": obs_steps,
        "fallbackSteps": fallback_steps,
        "detectedWindShifts": wd_shifts,
    }
    return timeline, meta


def precompute_neighbor_geometry(terrain_df: pd.DataFrame) -> Dict:
    elev = terrain_df["elev_m"].to_numpy(dtype=np.float64)
    fd = terrain_df["fuel_density"].to_numpy(dtype=np.float64)
    fm = terrain_df["fuel_moisture"].to_numpy(dtype=np.float64)
    burnable = terrain_df["burnable"].to_numpy(dtype=np.int64)

    # For each neighbor offset d = 0..7, compute arrays mapping target cell -> source cell
    src_idx_list = []
    dst_idx_list = []
    slope_list = []
    ux_list = []
    uy_list = []
    dist_list = []
    fd_list = []
    fm_list = []

    for dr, dc, dist_m, ux, uy in NEIGHBORS_8:
        rows = np.arange(GRID_H)
        cols = np.arange(GRID_W)
        RR, CC = np.meshgrid(rows, cols, indexing="ij")
        sr = RR - dr
        sc = CC - dc
        valid = (sr >= 0) & (sr < GRID_H) & (sc >= 0) & (sc < GRID_W)
        dst = (RR[valid] * GRID_W + CC[valid]).astype(np.int64)
        src = (sr[valid] * GRID_W + sc[valid]).astype(np.int64)
        # Only burnable targets can ignite
        bmask = burnable[dst] == 1
        dst = dst[bmask]
        src = src[bmask]
        slope_deg = np.degrees(np.arctan2(elev[dst] - elev[src], dist_m))
        src_idx_list.append(src)
        dst_idx_list.append(dst)
        slope_list.append(slope_deg)
        ux_list.append(ux)
        uy_list.append(uy)
        dist_list.append(dist_m)
        fd_list.append(fd[dst])
        fm_list.append(fm[dst])

    return {
        "elev": elev,
        "fd": fd,
        "fm": fm,
        "burnable": burnable,
        "edges": list(zip(src_idx_list, dst_idx_list, slope_list, ux_list, uy_list, dist_list, fd_list, fm_list)),
    }


def compute_edge_ignition_probs(
    geom: Dict,
    trans_model: Dict,
    wind_speed_ms: float,
    wind_from_deg: float,
    spread_scale: float = 1.0,
    moisture_shift: float = 0.0,
) -> List[Tuple[np.ndarray, np.ndarray, np.ndarray]]:
    # wind_from_deg: standard geographic convention where x_m=col*100 (East), y_m=row*100 (North).
    # Wind FROM theta (0=N, 90=E, 180=S, 270=W) blows TOWARD (dx = -sin(theta), dy = -cos(theta)).
    th = math.radians(wind_from_deg)
    wx = -math.sin(th) * wind_speed_ms
    wy = -math.cos(th) * wind_speed_ms

    out = []
    for src, dst, slope_deg, ux, uy, dist_m, fd_dst, fm_dst in geom["edges"]:
        w_toward = wx * ux + wy * uy
        wt_arr = np.full(len(src), w_toward, dtype=np.float64)
        dm_arr = np.full(len(src), dist_m, dtype=np.float64)
        fm_adj = np.clip(fm_dst + moisture_shift, 0.03, 0.65)
        p = predict_transition_prob(trans_model, fd_dst, fm_adj, slope_deg, wt_arr, dm_arr)
        if spread_scale != 1.0:
            p = np.clip(1.0 - np.power(np.clip(1.0 - p, 1e-7, 1.0), spread_scale), 0.0, 0.999)
        out.append((src, dst, p))
    return out


def run_causal_hmm_filter(
    geom: Dict,
    trans_model: Dict,
    obs_model: Dict,
    tp_sc: pd.DataFrame,
    wp_sc: pd.DataFrame,
    w_ref: pd.DataFrame,
    cutoff_step: int,
    burn_duration_k: int = 5,
    spread_scale: float = 1.0,
    obs_weight: float = 1.0,
    initial_cell_idx: int = 2015,
    use_sensors: bool = True,
) -> Dict:
    """
    Causal semi-Markov 3-state Bayesian-ML filter (with age buckets 1..K for burning):
      States: U (unburned), B[0..K-1] (burning age 1..K), R (burned)
    Only packets with available_step <= cutoff_step AND event_step <= cutoff_step are used.
    """
    weather_tl, weather_meta = reconstruct_weather_timeline(wp_sc, w_ref, cutoff_step, cutoff_step + 6)
    burnable = geom["burnable"]

    # Hard causal gate on thermal packets
    tp_causal = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step)]
    tp_valid = tp_causal[tp_causal["is_valid"]]

    # Pre-index valid thermal packets by event_step
    obs_by_step: Dict[int, List[Tuple[int, str, float, float]]] = {}
    cell_obs_count = np.zeros(TOTAL_CELLS, dtype=np.int64)
    cell_last_obs_step = np.full(TOTAL_CELLS, -1, dtype=np.int64)
    cell_last_obs_val = np.full(TOTAL_CELLS, np.nan, dtype=np.float64)
    cell_recent_sum = np.zeros(TOTAL_CELLS, dtype=np.float64)
    cell_recent_max = np.zeros(TOTAL_CELLS, dtype=np.float64)
    cell_recent_cnt = np.zeros(TOTAL_CELLS, dtype=np.int64)
    cell_conflict = np.zeros(TOTAL_CELLS, dtype=np.float64)
    cell_obs_logodds_burning = np.zeros(TOTAL_CELLS, dtype=np.float64)

    # Conflict detection on same (cell, event_step) across independent sources
    cell_step_vals: Dict[Tuple[int, int], List[float]] = {}
    for ev, cidx, src, val, qh in zip(
        tp_valid["event_step"].to_numpy(),
        tp_valid["idx"].to_numpy(),
        tp_valid["source_id"].to_numpy(),
        tp_valid["thermal_frac"].to_numpy(),
        tp_valid["quality_hint"].to_numpy(),
    ):
        ev_i = int(ev)
        c_i = int(cidx)
        v_f = float(val)
        q_f = float(qh) if not np.isnan(qh) else 0.7
        obs_by_step.setdefault(ev_i, []).append((c_i, src, v_f, q_f))
        cell_step_vals.setdefault((c_i, ev_i), []).append(v_f)
        cell_obs_count[c_i] += 1
        if ev_i >= cell_last_obs_step[c_i]:
            cell_last_obs_step[c_i] = ev_i
            cell_last_obs_val[c_i] = v_f
        if ev_i >= cutoff_step - 5:
            cell_recent_sum[c_i] += v_f
            cell_recent_max[c_i] = max(cell_recent_max[c_i], v_f)
            cell_recent_cnt[c_i] += 1

    conflict_groups = 0
    for (c_i, ev_i), vals in cell_step_vals.items():
        if len(vals) >= 2:
            spread = max(vals) - min(vals)
            if spread >= 0.35:
                conflict_groups += 1
            recency = math.exp(-0.15 * max(0, cutoff_step - ev_i))
            cell_conflict[c_i] = max(cell_conflict[c_i], spread * recency)

    # State arrays: U + B[K, 4096] + R
    pU = np.where(burnable == 1, 1.0, 0.0)
    pB = np.zeros((burn_duration_k, TOTAL_CELLS), dtype=np.float64)
    pR = np.zeros(TOTAL_CELLS, dtype=np.float64)
    pU[initial_cell_idx] = 0.0
    pB[0, initial_cell_idx] = 1.0

    def assimilate_step(t: int):
        nonlocal pU, pB, pR
        if not use_sensors or t not in obs_by_step:
            return
        # Accumulate log-likelihood updates per cell for this step
        ll_u = np.zeros(TOTAL_CELLS, dtype=np.float64)
        ll_r = np.zeros(TOTAL_CELLS, dtype=np.float64)
        ll_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
        touched = set()
        for c_i, src, val, qh in obs_by_step[t]:
            if burnable[c_i] == 0:
                continue
            b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
            tbl = obs_model["sources"][src]["logLik"]
            # Weight by quality_hint (mild floor 0.55 because EDA showed weak q-hint separation)
            qw = obs_weight * (0.55 + 0.45 * np.clip(qh, 0.0, 1.0))
            ll_u[c_i] += qw * tbl[0][b]
            ll_r[c_i] += qw * tbl[1][b]
            ll_b[c_i] += qw * tbl[2][b]
            touched.add(c_i)
            if t >= cutoff_step - 5:
                cell_obs_logodds_burning[c_i] += qw * (tbl[2][b] - tbl[0][b])

        if not touched:
            return
        idx = np.fromiter(touched, dtype=np.int64)
        # Attenuate extreme updates if multiple observations at same cell-step disagree
        eu = np.exp(np.clip(ll_u[idx], -12.0, 12.0))
        er = np.exp(np.clip(ll_r[idx], -12.0, 12.0))
        eb = np.exp(np.clip(ll_b[idx], -12.0, 12.0))

        nu = pU[idx] * eu
        nr = pR[idx] * er
        nb = pB[:, idx] * eb[np.newaxis, :]
        denom = nu + nr + nb.sum(axis=0)
        ok = denom > 1e-18
        idx_ok = idx[ok]
        d_ok = denom[ok]
        pU[idx_ok] = nu[ok] / d_ok
        pR[idx_ok] = nr[ok] / d_ok
        pB[:, idx_ok] = nb[:, ok] / d_ok[np.newaxis, :]

    def propagate_step(t_next: int):
        nonlocal pU, pB, pR
        w = weather_tl[t_next]
        # Humidity-adjusted moisture offset centered around 45% RH
        m_shift = (w["humidityPct"] - 45.0) * 0.0012
        edges = compute_edge_ignition_probs(geom, trans_model, w["windSpeedMs"], w["windFromDeg"], spread_scale=spread_scale, moisture_shift=m_shift)
        p_burn_tot = pB.sum(axis=0)
        # Noisy-OR probability of NOT igniting from any burning neighbor
        log_not_ign = np.zeros(TOTAL_CELLS, dtype=np.float64)
        for src, dst, p_edge in edges:
            p_trans = np.clip(p_burn_tot[src] * p_edge, 0.0, 0.999)
            np.add.at(log_not_ign, dst, np.log(1.0 - p_trans))
        p_ign = np.where(burnable == 1, 1.0 - np.exp(log_not_ign), 0.0)

        newly_burning = pU * p_ign
        new_pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
        new_pR = pR + pB[-1]
        new_pB = np.zeros_like(pB)
        new_pB[0] = newly_burning
        if burn_duration_k > 1:
            new_pB[1:] = pB[:-1]
        pU, pB, pR = new_pU, new_pB, new_pR

    # Forward filter t = 0 .. cutoff_step
    assimilate_step(0)
    for t in range(1, cutoff_step + 1):
        propagate_step(t)
        assimilate_step(t)

    # Snapshot at cutoff_step
    p_burning_now = np.where(burnable == 1, np.clip(pB.sum(axis=0), 0.0, 1.0), 0.0)
    p_affected_now = np.where(burnable == 1, np.clip(1.0 - pU, 0.0, 1.0), 0.0)
    pU_cut = pU.copy()

    # Probabilistic rollout +1..+6 steps for NEWLY AFFECTED (unaffected at cutoff AND affected within horizon)
    # Track probability a cell was STILL unaffected at cutoff AND ignites by t+h:
    # Actually exact identity: P(U_cutoff=1 AND A_{cutoff+h}=1) = P(U_cutoff=1) - P(U_cutoff=1 AND U_{cutoff+h}=1)!
    # Because burning/burned states evolve forward independently of past U status for neighbors:
    # Track pU_stay = P(U_cutoff=1 AND U_t=1) which decays strictly by (1 - p_ign) each step!
    pU_stay = pU_cut.copy()
    p_new_3 = np.zeros(TOTAL_CELLS, dtype=np.float64)
    p_new_6 = np.zeros(TOTAL_CELLS, dtype=np.float64)
    for h in range(1, 7):
        w = weather_tl[cutoff_step + h]
        m_shift = (w["humidityPct"] - 45.0) * 0.0012
        edges = compute_edge_ignition_probs(geom, trans_model, w["windSpeedMs"], w["windFromDeg"], spread_scale=spread_scale, moisture_shift=m_shift)
        p_burn_tot = pB.sum(axis=0)
        log_not_ign = np.zeros(TOTAL_CELLS, dtype=np.float64)
        for src, dst, p_edge in edges:
            p_trans = np.clip(p_burn_tot[src] * p_edge, 0.0, 0.999)
            np.add.at(log_not_ign, dst, np.log(1.0 - p_trans))
        p_ign = np.where(burnable == 1, 1.0 - np.exp(log_not_ign), 0.0)

        pU_stay = np.where(burnable == 1, pU_stay * (1.0 - p_ign), 0.0)
        newly_burning = pU * p_ign
        pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
        pR = pR + pB[-1]
        new_pB = np.zeros_like(pB)
        new_pB[0] = newly_burning
        if burn_duration_k > 1:
            new_pB[1:] = pB[:-1]
        pB = new_pB
        if h == 3:
            p_new_3 = np.where(burnable == 1, np.clip(pU_cut - pU_stay, 0.0, 1.0), 0.0)
        if h == 6:
            p_new_6 = np.where(burnable == 1, np.clip(pU_cut - pU_stay, 0.0, 1.0), 0.0)

    # Guarantee exact monotonic consistency
    p_new_6 = np.maximum(p_new_6, p_new_3)
    p_affected_now = np.maximum(p_affected_now, p_burning_now)

    # Epistemic + blackout uncertainty per cell
    staleness = np.where(
        cell_last_obs_step >= 0,
        np.clip((cutoff_step - cell_last_obs_step) / 18.0, 0.0, 1.0),
        1.0,
    )
    entropy_b = -(p_burning_now * np.log2(np.clip(p_burning_now, 1e-6, 1.0)) + (1.0 - p_burning_now) * np.log2(np.clip(1.0 - p_burning_now, 1e-6, 1.0)))
    entropy_a = -(p_affected_now * np.log2(np.clip(p_affected_now, 1e-6, 1.0)) + (1.0 - p_affected_now) * np.log2(np.clip(1.0 - p_affected_now, 1e-6, 1.0)))
    uncertainty = np.where(
        burnable == 1,
        np.clip(0.35 * entropy_b + 0.25 * entropy_a + 0.25 * staleness + 0.15 * np.clip(cell_conflict, 0.0, 1.0), 0.0, 1.0),
        0.0,
    )

    recent_mean = np.where(cell_recent_cnt > 0, cell_recent_sum / np.maximum(cell_recent_cnt, 1), 0.0)
    blackout_cells = int(((burnable == 1) & (staleness >= 0.75)).sum())

    return {
        "p_burning_now": p_burning_now,
        "p_affected_now": p_affected_now,
        "p_new_affected_3": p_new_3,
        "p_new_affected_6": p_new_6,
        "uncertainty": uncertainty,
        "staleness": staleness,
        "conflict": np.clip(cell_conflict, 0.0, 1.0),
        "recent_obs_mean": recent_mean,
        "recent_obs_max": cell_recent_max,
        "recent_obs_count": cell_recent_cnt.astype(np.float64),
        "obs_logodds_burning": cell_obs_logodds_burning,
        "weatherTimeline": weather_tl,
        "weatherMeta": weather_meta,
        "packetStats": {
            "causalTotal": int(len(tp_causal)),
            "causalValid": int(len(tp_valid)),
            "futureExcluded": int(len(tp_sc) - len(tp_causal)),
            "conflictGroups": int(conflict_groups),
            "blackoutBurnableCells": blackout_cells,
            "coveredCells": int((cell_obs_count > 0).sum()),
        },
    }


def make_naive_latest_baseline(tp_sc: pd.DataFrame, geom: Dict, cutoff_step: int) -> Dict[str, np.ndarray]:
    """
    Naive uncalibrated baseline (NO deduplication weighting, NO transition model, NO HMM):
    Simply uses the latest valid thermal observation within last 6 steps as burning probability.
    """
    sub = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step) & tp_sc["is_valid"]]
    burnable = geom["burnable"]
    pb = np.zeros(TOTAL_CELLS, dtype=np.float64)
    pa = np.zeros(TOTAL_CELLS, dtype=np.float64)
    last_ev = np.full(TOTAL_CELLS, -1, dtype=np.int64)
    for ev, cidx, val in zip(sub["event_step"].to_numpy(), sub["idx"].to_numpy(), sub["thermal_frac"].to_numpy()):
        c_i = int(cidx)
        ev_i = int(ev)
        if val >= 0.55:
            pa[c_i] = max(pa[c_i], float(val))
        if ev_i >= cutoff_step - 5 and ev_i >= last_ev[c_i]:
            last_ev[c_i] = ev_i
            pb[c_i] = float(val)
    # Naive 1-ring dilation from pb > 0.5
    pb = np.where(burnable == 1, pb, 0.0)
    pa = np.where(burnable == 1, np.maximum(pa, pb), 0.0)
    p3 = np.zeros(TOTAL_CELLS, dtype=np.float64)
    p6 = np.zeros(TOTAL_CELLS, dtype=np.float64)
    hot = (pb >= 0.55).astype(np.float64)
    for src, dst, _, _, _, _, _, _ in geom["edges"]:
        p3[dst] = np.maximum(p3[dst], hot[src] * 0.25)
        p6[dst] = np.maximum(p6[dst], hot[src] * 0.45)
    p3 = np.where((burnable == 1) & (pa < 0.5), p3, 0.0)
    p6 = np.where((burnable == 1) & (pa < 0.5), p6, 0.0)
    return {"p_burning_now": pb, "p_affected_now": pa, "p_new_affected_3": p3, "p_new_affected_6": p6}


# ==============================================================================
# STAGE 4: WIND-INVARIANT CELL CALIBRATION HEAD (LOCO-CV ON CAL01)
# ==============================================================================
CAL_HEAD_FEATURES = [
    "logit_p_burn",
    "logit_p_aff",
    "logit_p_n3",
    "logit_p_n6",
    "p_burn",
    "p_aff",
    "p_n3",
    "p_n6",
    "max_nbr_p_burn",
    "mean_nbr_p_burn",
    "max_nbr_p_aff",
    "recent_obs_mean",
    "recent_obs_max",
    "has_recent_obs",
    "obs_logodds_burn",
    "staleness",
    "conflict",
    "fuel_density",
    "fuel_moisture",
    "wind_speed_ms",
]


def build_head_features(res: Dict, geom: Dict, cutoff_step: int) -> np.ndarray:
    pb = res["p_burning_now"]
    pa = res["p_affected_now"]
    n3 = res["p_new_affected_3"]
    n6 = res["p_new_affected_6"]
    max_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
    sum_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
    cnt_nb = np.zeros(TOTAL_CELLS, dtype=np.float64)
    max_nb_a = np.zeros(TOTAL_CELLS, dtype=np.float64)
    for src, dst, _, _, _, _, _, _ in geom["edges"]:
        np.maximum.at(max_nb_b, dst, pb[src])
        np.add.at(sum_nb_b, dst, pb[src])
        np.add.at(cnt_nb, dst, 1.0)
        np.maximum.at(max_nb_a, dst, pa[src])
    mean_nb_b = sum_nb_b / np.maximum(cnt_nb, 1.0)
    ws = res["weatherTimeline"][cutoff_step]["windSpeedMs"]
    return np.column_stack([
        logit(pb),
        logit(pa),
        logit(n3),
        logit(n6),
        pb,
        pa,
        n3,
        n6,
        max_nb_b,
        mean_nb_b,
        max_nb_a,
        res["recent_obs_mean"],
        res["recent_obs_max"],
        (res["recent_obs_count"] > 0).astype(np.float64),
        np.clip(res["obs_logodds_burning"], -8.0, 8.0),
        res["staleness"],
        res["conflict"],
        geom["fd"],
        geom["fm"],
        np.full(TOTAL_CELLS, ws, dtype=np.float64),
    ])


# ==============================================================================
# STAGE 5: UNCERTAINTY-AWARE CONTAINMENT OPTIMIZER (EXACT U1..U6 CONSTRAINTS)
# ==============================================================================
def optimize_containment_plan(
    res: Dict,
    geom: Dict,
    res_df: pd.DataFrame,
    strategy: str = "UNCERTAINTY_AWARE",
) -> Dict:
    """
    Assigns the exact 6 operational units (U1..U6) from core_reference/resources.csv
    obeying start_cell, speed_m_per_min, capacity_cells, cooldown_min.
    Each unit receives a contiguous-prioritized target list up to capacity_cells.
    """
    burnable = geom["burnable"]
    pb = res["p_burning_now"]
    n3 = res["p_new_affected_3"]
    n6 = res["p_new_affected_6"]
    unc = res["uncertainty"]
    fd = geom["fd"]
    obs_max = res["recent_obs_max"]

    if strategy == "UNCERTAINTY_AWARE":
        # Protect high expected new spread + active head + modest value-of-information near front
        score_map = np.where(
            burnable == 1,
            (1.35 * n6 + 0.90 * n3 + 0.55 * pb) * (0.65 + 0.70 * fd) + 0.14 * unc * np.maximum(n6, pb),
            0.0,
        )
    else:
        # Naive baseline: chase raw observed high thermal readings only (blind to blackout & wind shift!)
        score_map = np.where(burnable == 1, obs_max * 1.0, 0.0)

    claimed = np.zeros(TOTAL_CELLS, dtype=bool)
    assignments = []
    total_exp_saved_6 = 0.0
    total_exp_active = 0.0
    total_cells_assigned = 0

    for _, u in res_df.iterrows():
        uid = str(u["unit_id"])
        cur_idx = cell_id_to_idx(str(u["start_cell"]))
        speed = float(u["speed_m_per_min"])
        cap = int(u["capacity_cells"])
        cooldown = float(u["cooldown_min"])

        targets = []
        cum_time = 0.0
        for step_k in range(cap):
            cr, cc = cur_idx // GRID_W, cur_idx % GRID_W
            rr = np.arange(TOTAL_CELLS) // GRID_W
            cc_all = np.arange(TOTAL_CELLS) % GRID_W
            dist_m = np.hypot((rr - cr) * CELL_SIZE_M, (cc_all - cc) * CELL_SIZE_M)
            travel_min = dist_m / speed
            # Mild travel penalty keeps units fast & responsive within 60-min horizon
            eff = np.where((~claimed) & (score_map > 0.02), score_map / (1.0 + 0.015 * travel_min), -1.0)
            best_idx = int(np.argmax(eff))
            if eff[best_idx] <= 0.0:
                break
            claimed[best_idx] = True
            t_min = float(travel_min[best_idx])
            cum_time += t_min
            targets.append({
                "cellId": idx_to_cell_id(best_idx),
                "row": int(best_idx // GRID_W),
                "col": int(best_idx % GRID_W),
                "travelMin": round(t_min, 1),
                "pBurningNow": round(float(pb[best_idx]), 4),
                "pNewAffected6": round(float(n6[best_idx]), 4),
                "uncertainty": round(float(unc[best_idx]), 4),
                "priorityScore": round(float(eff[best_idx]), 4),
            })
            total_exp_saved_6 += float(n6[best_idx])
            total_exp_active += float(pb[best_idx])
            total_cells_assigned += 1
            cur_idx = best_idx

        assignments.append({
            "unitId": uid,
            "startCell": str(u["start_cell"]),
            "speedMPerMin": speed,
            "capacityCells": cap,
            "cooldownMin": cooldown,
            "assignedCount": len(targets),
            "remainingCapacity": cap - len(targets),
            "totalRouteTimeMin": round(cum_time, 1),
            "targets": targets,
        })

    return {
        "strategy": strategy,
        "totalCellsAssigned": total_cells_assigned,
        "expectedNewSpreadCovered60m": round(total_exp_saved_6, 3),
        "expectedActiveFrontCovered": round(total_exp_active, 3),
        "units": assignments,
    }


def main():
    t0 = time.time()
    print("=== THE BLACKOUT: Real Offline ML Training & Evaluation ===")

    # Stage 0
    terrain_df, weather_ref_df, res_df, core_stats = clean_core_reference()
    tp_df, wp_df, pkt_stats = clean_packets_all()
    geom = precompute_neighbor_geometry(terrain_df)
    print(f"[Stage 0] Terrain={core_stats['terrain']['cleanRows']} (dups={core_stats['terrain']['duplicatesDropped']}, ft->m={core_stats['terrain']['elevFtConverted']})")
    print(f"[Stage 0] Thermal={pkt_stats['thermal']['validRows']} valid / {pkt_stats['thermal']['rawRows']} raw (dups={pkt_stats['thermal']['duplicatesDropped']}, neg={pkt_stats['thermal']['negativeSentinelsDropped']}, over={pkt_stats['thermal']['overRangeDropped']})")
    print(f"[Stage 0] Weather={pkt_stats['weather']['uniqueRows']} unique / {pkt_stats['weather']['rawRows']} raw (ws_rej={pkt_stats['weather']['windSpeedRejected']}, wd_rej={pkt_stats['weather']['windDirRejected']})")

    # Stage 1: Transition Model
    trans_model = train_transition_model()
    print(
        f"[Stage 1] Transition winner={trans_model['winner']} | "
        f"LogReg ROC={trans_model['metrics']['logisticL2']['rocAuc']:.4f} LL={trans_model['metrics']['logisticL2']['logLoss']:.4f} | "
        f"MLP ROC={trans_model['metrics']['mlp2Layer']['rocAuc']:.4f} LL={trans_model['metrics']['mlp2Layer']['logLoss']:.4f} | "
        f"Naive LL={trans_model['metrics']['naiveBaseline']['logLoss']:.4f}"
    )

    # Load CAL01 truth
    truth_df = pd.read_csv(DATA_DIR / "calibration_truth.csv")
    truth_df["idx"] = truth_df["cell_id"].map(cell_id_to_idx)
    truth_map: Dict[int, Dict[str, np.ndarray]] = {}
    cutoffs = sorted(int(c) for c in truth_df["cutoff_step"].unique())
    for cut in cutoffs:
        sub = truth_df[truth_df["cutoff_step"] == cut].sort_values("idx")
        truth_map[cut] = {
            "burning": sub["burning_now"].to_numpy(dtype=np.float64),
            "affected": sub["affected_now"].to_numpy(dtype=np.float64),
            "new3": sub["new_affected_3"].to_numpy(dtype=np.float64),
            "new6": sub["new_affected_6"].to_numpy(dtype=np.float64),
            "burnable": sub["burnable"].to_numpy(dtype=np.int64),
        }

    tp_cal = tp_df[tp_df["scenario_id"] == "CAL01"].reset_index(drop=True)
    wp_cal = wp_df[wp_df["scenario_id"] == "CAL01"].reset_index(drop=True)

    # Stage 2: Observation Model (LOCO-CV check + full fit)
    obs_loco = eval_observation_model_loco(tp_cal, truth_map)
    obs_model_full = fit_observation_model(tp_cal, truth_map)
    print(
        f"[Stage 2] Obs LOCO-CV: CalibratedBayes ROC={obs_loco['calibratedBayes']['rocAuc']:.4f} LL={obs_loco['calibratedBayes']['logLoss']:.4f} Brier={obs_loco['calibratedBayes']['brier']:.4f} | "
        f"RawThermal ROC={obs_loco['rawThermalValue']['rocAuc']:.4f} LL={obs_loco['rawThermalValue']['logLoss']:.4f}"
    )

    # Stage 3: Tune (burn_duration_k, spread_scale, obs_weight) strictly on CAL01!
    print("[Stage 3] Grid-tuning causal semi-Markov HMM filter on CAL01...")
    best_cfg = None
    best_score = float("inf")
    grid_results = []
    for k in [3, 4, 5, 6]:
        for s_scale in [0.42, 0.50, 0.58]:
            for ow in [0.4, 0.7, 1.0]:
                # Average LogLoss across all 4 targets on CAL01 checkpoints (using LOCO obs model!)
                losses = []
                for cut in cutoffs:
                    obs_fold = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
                    res = run_causal_hmm_filter(
                        geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
                        cutoff_step=cut, burn_duration_k=k, spread_scale=s_scale, obs_weight=ow,
                    )
                    t = truth_map[cut]
                    losses.append(
                        0.30 * log_loss(t["burning"], res["p_burning_now"])
                        + 0.25 * log_loss(t["affected"], res["p_affected_now"])
                        + 0.22 * log_loss(t["new3"], res["p_new_affected_3"])
                        + 0.23 * log_loss(t["new6"], res["p_new_affected_6"])
                    )
                avg_ll = float(np.mean(losses))
                grid_results.append({"k": k, "spreadScale": s_scale, "obsWeight": ow, "weightedLogLoss": round(avg_ll, 5)})
                if avg_ll < best_score:
                    best_score = avg_ll
                    best_cfg = {"burnDurationK": k, "spreadScale": s_scale, "obsWeight": ow}
    print(f"[Stage 3] Best HMM config: {best_cfg} weightedLogLoss={best_score:.5f}")

    # Collect per-checkpoint outputs for CAL01 under 3 regimes:
    # (a) Naive latest packet, (b) Physics-ML only (no sensors), (c) Full Causal HMM-ML
    hmm_cache: Dict[int, Dict] = {}
    phys_only_cache: Dict[int, Dict] = {}
    naive_cache: Dict[int, Dict] = {}
    head_X: Dict[int, np.ndarray] = {}

    for cut in cutoffs:
        obs_fold = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
        hmm_cache[cut] = run_causal_hmm_filter(
            geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
            cutoff_step=cut,
            burn_duration_k=best_cfg["burnDurationK"],
            spread_scale=best_cfg["spreadScale"],
            obs_weight=best_cfg["obsWeight"],
            use_sensors=True,
        )
        phys_only_cache[cut] = run_causal_hmm_filter(
            geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
            cutoff_step=cut,
            burn_duration_k=best_cfg["burnDurationK"],
            spread_scale=best_cfg["spreadScale"],
            obs_weight=best_cfg["obsWeight"],
            use_sensors=False,
        )
        naive_cache[cut] = make_naive_latest_baseline(tp_cal, geom, cut)
        head_X[cut] = build_head_features(hmm_cache[cut], geom, cut)

    # Stage 4: LOCO-CV Calibrated Meta-Head (wind-invariant!) per target
    targets = [
        ("burning_now", "burning", "p_burning_now"),
        ("affected_now", "affected", "p_affected_now"),
        ("new_affected_3", "new3", "p_new_affected_3"),
        ("new_affected_6", "new6", "p_new_affected_6"),
    ]

    cal_heads: Dict[str, Dict] = {}
    eval_summary: Dict[str, Dict] = {}
    per_cutoff_eval: List[Dict] = []

    burnable_mask = geom["burnable"] == 1
    for t_name, t_key, p_key in targets:
        y_all, p_naive_all, p_phys_all, p_hmm_all, p_head_all = [], [], [], [], []
        for cut in cutoffs:
            tr_cuts = [c for c in cutoffs if c != cut]
            X_tr_raw = np.vstack([head_X[c][burnable_mask] for c in tr_cuts])
            y_tr = np.concatenate([truth_map[c][t_key][burnable_mask] for c in tr_cuts])
            X_va_raw = head_X[cut][burnable_mask]
            y_va = truth_map[cut][t_key][burnable_mask]

            # Strict featurization ordering: scaler fit ONLY on train checkpoints
            mu = X_tr_raw.mean(axis=0)
            sd = np.where(X_tr_raw.std(axis=0) < 1e-6, 1.0, X_tr_raw.std(axis=0))
            X_tr = np.clip((X_tr_raw - mu) / sd, -6.0, 6.0)
            X_va = np.clip((X_va_raw - mu) / sd, -6.0, 6.0)

            # Strong L2 regularization prevents overfitting across 4 checkpoints
            lr_head = fit_logistic_l2(X_tr, y_tr, X_va, y_va, l2_grid=[0.01, 0.05, 0.1, 0.25], lr=0.08, steps=600)
            p_head_burn = sigmoid(X_va @ lr_head["w"] + lr_head["b"])
            p_head_full = np.zeros(TOTAL_CELLS, dtype=np.float64)
            p_head_full[burnable_mask] = p_head_burn

            y_all.append(truth_map[cut][t_key])
            p_naive_all.append(naive_cache[cut][p_key])
            p_phys_all.append(phys_only_cache[cut][p_key])
            p_hmm_all.append(hmm_cache[cut][p_key])
            p_head_all.append(p_head_full)

            per_cutoff_eval.append({
                "cutoffStep": cut,
                "target": t_name,
                "hmm": metric_bundle(truth_map[cut][t_key], hmm_cache[cut][p_key]),
                "stacked": metric_bundle(truth_map[cut][t_key], p_head_full),
                "physicsOnly": metric_bundle(truth_map[cut][t_key], phys_only_cache[cut][p_key]),
                "naive": metric_bundle(truth_map[cut][t_key], naive_cache[cut][p_key]),
            })

        y_cat = np.concatenate(y_all)
        pn_cat = np.concatenate(p_naive_all)
        pp_cat = np.concatenate(p_phys_all)
        ph_cat = np.concatenate(p_hmm_all)
        ps_cat = np.concatenate(p_head_all)

        m_naive = metric_bundle(y_cat, pn_cat)
        m_phys = metric_bundle(y_cat, pp_cat)
        m_hmm = metric_bundle(y_cat, ph_cat)
        m_stack = metric_bundle(y_cat, ps_cat)

        use_head = m_stack["logLoss"] < m_hmm["logLoss"] - 0.0005
        winner = "hmm_plus_calibrated_head" if use_head else "causal_hmm_ml"

        # Fit final full head on all 5 CAL01 checkpoints with strong L2=0.05
        X_full_raw = np.vstack([head_X[c][burnable_mask] for c in cutoffs])
        y_full = np.concatenate([truth_map[c][t_key][burnable_mask] for c in cutoffs])
        mu_f = X_full_raw.mean(axis=0)
        sd_f = np.where(X_full_raw.std(axis=0) < 1e-6, 1.0, X_full_raw.std(axis=0))
        X_full = np.clip((X_full_raw - mu_f) / sd_f, -6.0, 6.0)
        # Fixed conservative regularization chosen from LOCO stability
        fit_f = fit_logistic_l2(X_full, y_full, X_full, y_full, l2_grid=[0.05], lr=0.08, steps=650)

        cal_heads[t_name] = {
            "enabled": bool(use_head),
            "winner": winner,
            "means": [round(float(v), 6) for v in mu_f],
            "stds": [round(float(v), 6) for v in sd_f],
            "weights": [round(float(v), 6) for v in fit_f["w"]],
            "bias": round(float(fit_f["b"]), 6),
        }

        win_p = ps_cat if use_head else ph_cat
        eval_summary[t_name] = {
            "winner": winner,
            "naiveBaseline": m_naive,
            "physicsOnly": m_phys,
            "causalHmmMl": m_hmm,
            "hmmPlusHead": m_stack,
            "winnerCalibration": calibration_curve_bins(y_cat, win_p, bins=10),
        }
        print(
            f"[Stage 4] {t_name:14s} winner={winner:24s} | "
            f"Naive ROC={m_naive['rocAuc']:.4f} LL={m_naive['logLoss']:.4f} | "
            f"PhysOnly ROC={m_phys['rocAuc']:.4f} LL={m_phys['logLoss']:.4f} | "
            f"HMM ROC={m_hmm['rocAuc']:.4f} LL={m_hmm['logLoss']:.4f} | "
            f"Head ROC={m_stack['rocAuc']:.4f} LL={m_stack['logLoss']:.4f} Brier={m_stack['brier']:.4f} ECE={m_stack['ece']:.4f}"
        )

    def apply_final_heads(res: Dict, cut: int) -> Dict[str, np.ndarray]:
        X_raw = head_X_fn(res, cut)
        out = {}
        for t_name, _, p_key in targets:
            hd = cal_heads[t_name]
            if hd["enabled"]:
                mu = np.array(hd["means"], dtype=np.float64)
                sd = np.array(hd["stds"], dtype=np.float64)
                w = np.array(hd["weights"], dtype=np.float64)
                Xs = np.clip((X_raw - mu) / sd, -6.0, 6.0)
                p = np.where(burnable_mask, sigmoid(Xs @ w + hd["bias"]), 0.0)
                out[p_key] = p
            else:
                out[p_key] = res[p_key].copy()
        # Enforce strict structural invariants
        out["p_affected_now"] = np.maximum(out["p_affected_now"], out["p_burning_now"])
        out["p_new_affected_6"] = np.maximum(out["p_new_affected_6"], out["p_new_affected_3"])
        return out

    def head_X_fn(res: Dict, cut: int) -> np.ndarray:
        return build_head_features(res, geom, cut)

    # Export BLIND01, BLIND02, and CAL01 forecasts + containment plans
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    containment_compare = []
    scenario_summaries = {}

    for sc in ["CAL01", "BLIND01", "BLIND02"]:
        tp_sc = tp_df[tp_df["scenario_id"] == sc].reset_index(drop=True)
        wp_sc = wp_df[wp_df["scenario_id"] == sc].reset_index(drop=True)
        rows_out = []
        sc_ckpts = []
        for cut in cutoffs:
            res = run_causal_hmm_filter(
                geom, trans_model, obs_model_full, tp_sc, wp_sc, weather_ref_df,
                cutoff_step=cut,
                burn_duration_k=best_cfg["burnDurationK"],
                spread_scale=best_cfg["spreadScale"],
                obs_weight=best_cfg["obsWeight"],
                use_sensors=True,
            )
            final_p = apply_final_heads(res, cut)
            res_final = {**res, **final_p}

            opt_res = optimize_containment_plan(res_final, geom, res_df, strategy="UNCERTAINTY_AWARE")
            naive_res = optimize_containment_plan(res_final, geom, res_df, strategy="NAIVE_THERMAL")
            containment_compare.append({
                "scenarioId": sc,
                "cutoffStep": cut,
                "uncertaintyAware": opt_res,
                "naiveThermal": {
                    "strategy": naive_res["strategy"],
                    "totalCellsAssigned": naive_res["totalCellsAssigned"],
                    "expectedNewSpreadCovered60m": naive_res["expectedNewSpreadCovered60m"],
                    "expectedActiveFrontCovered": naive_res["expectedActiveFrontCovered"],
                },
            })

            sc_ckpts.append({
                "cutoffStep": cut,
                "expectedBurningNow": round(float(final_p["p_burning_now"].sum()), 2),
                "expectedAffectedNow": round(float(final_p["p_affected_now"].sum()), 2),
                "expectedNew30m": round(float(final_p["p_new_affected_3"].sum()), 2),
                "expectedNew60m": round(float(final_p["p_new_affected_6"].sum()), 2),
                "meanUncertainty": round(float(res["uncertainty"][burnable_mask].mean()), 4),
                "packetStats": res["packetStats"],
                "weatherAtCutoff": res["weatherTimeline"][cut],
                "detectedWindShifts": res["weatherMeta"]["detectedWindShifts"],
            })

            for cidx in range(TOTAL_CELLS):
                rows_out.append({
                    "scenario_id": sc,
                    "cutoff_step": cut,
                    "cell_id": idx_to_cell_id(cidx),
                    "p_burning_now": round(float(final_p["p_burning_now"][cidx]), 6),
                    "p_affected_now": round(float(final_p["p_affected_now"][cidx]), 6),
                    "p_new_affected_3": round(float(final_p["p_new_affected_3"][cidx]), 6),
                    "p_new_affected_6": round(float(final_p["p_new_affected_6"][cidx]), 6),
                    "uncertainty": round(float(res["uncertainty"][cidx]), 6),
                    "conflict": round(float(res["conflict"][cidx]), 6),
                    "staleness": round(float(res["staleness"][cidx]), 6),
                })

        out_csv = OUT_DIR / f"{sc}_forecasts.csv"
        pd.DataFrame(rows_out).to_csv(out_csv, index=False)
        scenario_summaries[sc] = sc_ckpts
        print(f"[Export] {out_csv.name}: {len(rows_out)} rows")

    # Save CAL01 CV evaluation CSV
    pd.DataFrame([
        {
            "cutoff_step": r["cutoffStep"],
            "target": r["target"],
            "hmm_roc_auc": r["hmm"]["rocAuc"],
            "hmm_pr_auc": r["hmm"]["prAuc"],
            "hmm_logloss": r["hmm"]["logLoss"],
            "hmm_brier": r["hmm"]["brier"],
            "hmm_f1": r["hmm"]["f1"],
            "stacked_roc_auc": r["stacked"]["rocAuc"],
            "stacked_logloss": r["stacked"]["logLoss"],
            "phys_only_roc_auc": r["physicsOnly"]["rocAuc"],
            "naive_roc_auc": r["naive"]["rocAuc"],
        }
        for r in per_cutoff_eval
    ]).to_csv(OUT_DIR / "CAL01_cv_evaluation.csv", index=False)

    # Save containment plans JSON
    with open(OUT_DIR / "containment_plans.json", "w") as fp:
        json.dump(containment_compare, fp, indent=2)

    duration = round(time.time() - t0, 2)

    # Save compact model artifact for native offline TypeScript inference
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    artifact = {
        "modelVersion": "blackout-hmm-ml-v1",
        "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "trainingDurationSec": duration,
        "seed": SEED,
        "gridWidth": GRID_W,
        "gridHeight": GRID_H,
        "cellSizeM": CELL_SIZE_M,
        "tickMinutes": TICK_MIN,
        "initialIgnitionCell": "C2015",
        "sources": SOURCES,
        "dataHygiene": {
            "core": core_stats,
            "packets": pkt_stats,
        },
        "transitionModel": trans_model,
        "observationModel": {
            **obs_model_full,
            "locoCvMetrics": obs_loco,
        },
        "hmmConfig": {
            **best_cfg,
            "tuningGrid": grid_results,
            "weightedLogLoss": round(best_score, 5),
        },
        "calibrationHeads": {
            "featureNames": CAL_HEAD_FEATURES,
            "targets": cal_heads,
        },
        "cal01LocoEvaluation": eval_summary,
        "cal01PerCutoff": per_cutoff_eval,
        "scenarioSummaries": scenario_summaries,
    }
    model_path = MODELS_DIR / "blackout_models_v1.json"
    with open(model_path, "w") as fp:
        json.dump(artifact, fp, separators=(",", ":"))

    report_path = OUT_DIR / "blackout_training_report.json"
    with open(report_path, "w") as fp:
        json.dump(artifact, fp, indent=2)

    print(f"[Done] Saved {model_path.name} ({model_path.stat().st_size / 1024:.1f} KB) in {duration:.2f}s")


if __name__ == "__main__":
    main()
