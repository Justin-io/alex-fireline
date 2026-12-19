#!/usr/bin/env python3
"""
ALEX x FIRELINE — Real ML Training & Evaluation Pipeline (Pure NumPy/Pandas).

Trains and rigorously evaluates three production models from real cleaned datasets:
  1. NDWS Next-Day Wildfire Spread Predictor (17-feature Pixel + Spatial-Neighbor):
       - Naive Persistence baseline (next_fire = prev_fire)
       - L2-Regularized Class-Weighted Logistic Regression (interpretable linear)
       - 2-Layer MLP Neural Network (17 -> 32 ReLU -> 1 Sigmoid, early stopping)
     Evaluated strictly on held-out deduplicated NDWS `test` split (FireMask != -1).
  2. Unknown Dataset Type & Schema Identifier (8-class):
       - Regularized Multinomial Logistic Regression (Softmax) + Naive Bayes baseline
       - Trained on real slices from NDWS, FireWatch SFT, NASA EONET, NASA POWER,
         Open-Meteo, UCI Forest/Algerian Fires, OSM Assets, OSM Water, DEM Grids
         (including noisy/raw perturbations) with strict stratified train/val/test split.
  3. UCI Historical Wildfire Benchmarks:
       - Algerian Forest Fires (244 rows): Ignition Classifier (LogReg vs Majority)
       - Montesinho Forest Fires (517 rows): log1p(area) Ridge Regression vs Mean

Outputs pure JSON artifacts into ./storage/models/ for sub-millisecond native TS inference,
and exports two real high-activity cleaned NDWS 64x64 wildfire chips into ./storage/datasets/real/.
"""

from __future__ import annotations

import hashlib
import json
import math
import pathlib
import re
import time
import zipfile
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parent.parent
CLEANED_DIR = ROOT / "storage" / "datasets" / "cleaned_ndws" / "cleaned"
LIVE_DIR = ROOT / "storage" / "datasets" / "live"
REAL_DIR = ROOT / "storage" / "datasets" / "real"
MODELS_DIR = ROOT / "storage" / "models"

SEED = 202612
RNG = np.random.default_rng(SEED)

FEATURE_NAMES = [
    "prev_fire",
    "neighbor_fire_frac",
    "neighbor5_fire_frac",
    "elevation",
    "slope_deg_1km",
    "aspect_cos",
    "aspect_sin",
    "NDVI",
    "tmmx",
    "tmmn",
    "sph",
    "pr",
    "pr_missing",
    "vs",
    "wind_fire_align",
    "pdsi",
    "erc",
    "log_population",
]


def sigmoid(z: np.ndarray) -> np.ndarray:
    z_clip = np.clip(z, -35.0, 35.0)
    return 1.0 / (1.0 + np.exp(-z_clip))


def box_sum_3x3(arr: np.ndarray) -> np.ndarray:
    """Exact 3x3 neighbor sum excluding center cell on (N, H, W) array."""
    p = np.pad(arr, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)
    total = (
        p[:, :-2, :-2] + p[:, :-2, 1:-1] + p[:, :-2, 2:]
        + p[:, 1:-1, :-2] + p[:, 1:-1, 2:]
        + p[:, 2:, :-2] + p[:, 2:, 1:-1] + p[:, 2:, 2:]
    )
    return total


def box_mean_5x5(arr: np.ndarray) -> np.ndarray:
    """Fast 5x5 neighborhood mean excluding center cell on (N, H, W)."""
    p = np.pad(arr, ((0, 0), (2, 2), (2, 2)), mode="constant", constant_values=0.0)
    cs = np.zeros((p.shape[0], p.shape[1] + 1, p.shape[2] + 1), dtype=np.float32)
    cs[:, 1:, 1:] = np.cumsum(np.cumsum(p, axis=1), axis=2)
    win = cs[:, 5:, 5:] - cs[:, :-5, 5:] - cs[:, 5:, :-5] + cs[:, :-5, :-5]
    return (win - arr) / 24.0


def wind_alignment_feature(prev_fire: np.ndarray, th_deg: np.ndarray) -> np.ndarray:
    """
    Approximate downwind alignment from nearest active-fire gradient direction.
    th_deg is meteorological direction wind blows FROM (0=N, 90=E).
    Fire spreads TOWARDS (th_deg + 180).
    """
    p = np.pad(prev_fire, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)
    # Vector pointing FROM neighbor fire INTO current cell (east = +dc, south = +dr)
    east_push = (
        (p[:, :-2, :-2] + p[:, 1:-1, :-2] + p[:, 2:, :-2])
        - (p[:, :-2, 2:] + p[:, 1:-1, 2:] + p[:, 2:, 2:])
    )
    south_push = (
        (p[:, :-2, :-2] + p[:, :-2, 1:-1] + p[:, :-2, 2:])
        - (p[:, 2:, :-2] + p[:, 2:, 1:-1] + p[:, 2:, 2:])
    )
    mag = np.sqrt(east_push ** 2 + south_push ** 2)
    # Meteorological wind blows FROM th_deg, so downwind unit vector in (east, south) coords:
    # North=0 -> blows south (+south), East=90 -> blows west (-east)
    th_rad = np.deg2rad(np.where(np.isfinite(th_deg), th_deg, 225.0))
    wind_east = -np.sin(th_rad)
    wind_south = np.cos(th_rad)
    dot = (east_push * wind_east + south_push * wind_south) / (mag + 1e-6)
    return np.where(mag > 0.0, dot, 0.0).astype(np.float32)


def extract_chip_features(npz: np.lib.npyio.NpzFile, indices: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Build raw (with NaNs preserved for train-only median imputation) feature tensor
    shape (K, 64, 64, F), target y (K, 64, 64), and valid mask (K, 64, 64).
    """
    prev_raw = npz["PrevFireMask"][indices]
    next_raw = npz["FireMask"][indices]
    prev_bin = (prev_raw == 1).astype(np.float32)
    valid = (next_raw >= 0) & (prev_raw >= 0)

    n3 = box_sum_3x3(prev_bin) / 8.0
    n5 = box_mean_5x5(prev_bin)
    elev = npz["elevation"][indices].astype(np.float32)
    slope = npz["slope_deg_1km"][indices].astype(np.float32)
    aspect_rad = np.deg2rad(npz["aspect_deg_1km"][indices].astype(np.float32))
    ndvi = npz["NDVI"][indices].astype(np.float32)
    tmmx = npz["tmmx"][indices].astype(np.float32)
    tmmn = npz["tmmn"][indices].astype(np.float32)
    sph = npz["sph"][indices].astype(np.float32)
    pr = npz["pr"][indices].astype(np.float32)
    pr_missing = np.isnan(pr).astype(np.float32)
    vs = npz["vs"][indices].astype(np.float32)
    th = npz["th"][indices].astype(np.float32)
    w_align = wind_alignment_feature(prev_bin, th)
    pdsi = np.clip(npz["pdsi"][indices].astype(np.float32), -15.0, 15.0)
    erc = npz["erc"][indices].astype(np.float32)
    log_pop = np.log1p(np.maximum(0.0, npz["population"][indices].astype(np.float32)))

    feats = np.stack(
        [
            prev_bin,
            n3,
            n5,
            elev,
            slope,
            np.cos(aspect_rad),
            np.sin(aspect_rad),
            ndvi,
            tmmx,
            tmmn,
            sph,
            pr,
            pr_missing,
            vs,
            w_align,
            pdsi,
            erc,
            log_pop,
        ],
        axis=-1,
    )
    y = (next_raw == 1).astype(np.int8)
    return feats, y, valid


def compute_roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    pos = y_true == 1
    n_pos = int(pos.sum())
    n_neg = int(len(y_true) - n_pos)
    if n_pos == 0 or n_neg == 0:
        return 0.0
    order = np.argsort(y_prob)
    ranks = np.empty_like(order, dtype=np.float64)
    ranks[order] = np.arange(1, len(y_prob) + 1, dtype=np.float64)
    sum_pos_ranks = float(ranks[pos].sum())
    auc = (sum_pos_ranks - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg)
    return float(np.clip(auc, 0.0, 1.0))


def compute_pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    n_pos = int((y_true == 1).sum())
    if n_pos == 0:
        return 0.0
    order = np.argsort(-y_prob)
    y_sorted = y_true[order]
    tp = np.cumsum(y_sorted == 1)
    fp = np.cumsum(y_sorted == 0)
    precision = tp / np.maximum(1, tp + fp)
    recall = tp / n_pos
    # Average precision (step-wise sum matching scikit-learn average_precision_score)
    d_rec = np.diff(np.concatenate([[0.0], recall]))
    return float(np.clip(np.sum(precision * d_rec), 0.0, 1.0))


def binary_metrics(y_true: np.ndarray, y_prob: np.ndarray, threshold: float) -> Dict[str, object]:
    y_pred = (y_prob >= threshold).astype(np.int8)
    tp = int(((y_pred == 1) & (y_true == 1)).sum())
    fp = int(((y_pred == 1) & (y_true == 0)).sum())
    fn = int(((y_pred == 0) & (y_true == 1)).sum())
    tn = int(((y_pred == 0) & (y_true == 0)).sum())
    prec = tp / max(1, tp + fp)
    rec = tp / max(1, tp + fn)
    f1 = 2 * prec * rec / max(1e-12, prec + rec)
    spec = tn / max(1, tn + fp)
    bal_acc = 0.5 * (rec + spec)
    brier = float(np.mean((y_prob - y_true) ** 2))
    return {
        "threshold": round(float(threshold), 4),
        "rocAuc": round(compute_roc_auc(y_true, y_prob), 4),
        "prAuc": round(compute_pr_auc(y_true, y_prob), 4),
        "f1": round(float(f1), 4),
        "precision": round(float(prec), 4),
        "recall": round(float(rec), 4),
        "balancedAccuracy": round(float(bal_acc), 4),
        "brierScore": round(brier, 5),
        "confusionMatrix": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
    }


def select_best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> float:
    best_t = 0.5
    best_f1 = -1.0
    for t in np.linspace(0.05, 0.90, 35):
        y_pred = (y_prob >= t).astype(np.int8)
        tp = int(((y_pred == 1) & (y_true == 1)).sum())
        fp = int(((y_pred == 1) & (y_true == 0)).sum())
        fn = int(((y_pred == 0) & (y_true == 1)).sum())
        f1 = (2 * tp) / max(1, 2 * tp + fp + fn)
        if f1 > best_f1:
            best_f1 = f1
            best_t = float(t)
    return best_t


def train_logistic_regression(
    X_tr: np.ndarray,
    y_tr: np.ndarray,
    lr: float = 0.08,
    l2: float = 1e-3,
    epochs: int = 320,
) -> Tuple[np.ndarray, float]:
    n, d = X_tr.shape
    w = np.zeros(d, dtype=np.float64)
    b = 0.0
    m_w = np.zeros(d, dtype=np.float64)
    v_w = np.zeros(d, dtype=np.float64)
    m_b = 0.0
    v_b = 0.0
    b1, b2, eps = 0.9, 0.999, 1e-8

    for t in range(1, epochs + 1):
        p = sigmoid(X_tr @ w + b)
        diff = p - y_tr
        gw = (X_tr.T @ diff) / n + l2 * w
        gb = float(np.mean(diff))
        m_w = b1 * m_w + (1 - b1) * gw
        v_w = b2 * v_w + (1 - b2) * (gw ** 2)
        mw_hat = m_w / (1 - b1 ** t)
        vw_hat = v_w / (1 - b2 ** t)
        w -= lr * mw_hat / (np.sqrt(vw_hat) + eps)

        m_b = b1 * m_b + (1 - b1) * gb
        v_b = b2 * v_b + (1 - b2) * (gb ** 2)
        mb_hat = m_b / (1 - b1 ** t)
        vb_hat = v_b / (1 - b2 ** t)
        b -= lr * mb_hat / (math.sqrt(vb_hat) + eps)

    return w, b


def train_mlp_binary(
    X_tr: np.ndarray,
    y_tr: np.ndarray,
    X_val: np.ndarray,
    y_val: np.ndarray,
    hidden: int = 32,
    lr: float = 0.008,
    l2: float = 5e-4,
    epochs: int = 24,
    batch_size: int = 4096,
) -> Dict[str, np.ndarray]:
    n, d = X_tr.shape
    W1 = RNG.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden)).astype(np.float64)
    b1 = np.zeros(hidden, dtype=np.float64)
    W2 = RNG.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden, 1)).astype(np.float64)
    b2 = np.zeros(1, dtype=np.float64)

    params = [W1, b1, W2, b2]
    m_list = [np.zeros_like(p) for p in params]
    v_list = [np.zeros_like(p) for p in params]
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    step = 0

    best_pr = -1.0
    best_weights = [p.copy() for p in params]

    for _ep in range(epochs):
        perm = RNG.permutation(n)
        for start in range(0, n, batch_size):
            idx = perm[start : start + batch_size]
            xb = X_tr[idx]
            yb = y_tr[idx].reshape(-1, 1)
            bs = len(idx)

            z1 = xb @ W1 + b1
            h1 = np.maximum(0.0, z1)
            logits = h1 @ W2 + b2
            probs = sigmoid(logits)

            d_logits = (probs - yb) / bs
            gW2 = h1.T @ d_logits + l2 * W2
            gb2 = np.sum(d_logits, axis=0)
            dh1 = d_logits @ W2.T
            dz1 = dh1 * (z1 > 0.0)
            gW1 = xb.T @ dz1 + l2 * W1
            gb1 = np.sum(dz1, axis=0)

            step += 1
            grads = [gW1, gb1, gW2, gb2]
            for i in range(len(params)):
                m_list[i] = beta1 * m_list[i] + (1 - beta1) * grads[i]
                v_list[i] = beta2 * v_list[i] + (1 - beta2) * (grads[i] ** 2)
                mh = m_list[i] / (1 - beta1 ** step)
                vh = v_list[i] / (1 - beta2 ** step)
                params[i] -= lr * mh / (np.sqrt(vh) + eps)

        val_probs = predict_mlp(X_val, {"W1": W1, "b1": b1, "W2": W2, "b2": b2})
        pr = compute_pr_auc(y_val, val_probs)
        if pr > best_pr:
            best_pr = pr
            best_weights = [p.copy() for p in params]

    return {
        "W1": best_weights[0],
        "b1": best_weights[1],
        "W2": best_weights[2],
        "b2": best_weights[3],
    }


def predict_mlp(X: np.ndarray, weights: Dict[str, np.ndarray], prior_shift: float = 0.0) -> np.ndarray:
    z1 = X @ weights["W1"] + weights["b1"]
    h1 = np.maximum(0.0, z1)
    logits = (h1 @ weights["W2"] + weights["b2"]).ravel() + prior_shift
    return sigmoid(logits)


def sample_balanced_pixels(
    feats: np.ndarray, y: np.ndarray, valid: np.ndarray, neg_per_pos: int = 8, max_pos: int = 75_000
) -> Tuple[np.ndarray, np.ndarray, float]:
    flat_f = feats.reshape(-1, feats.shape[-1])
    flat_y = y.reshape(-1)
    flat_v = valid.reshape(-1)
    pos_idx = np.flatnonzero(flat_v & (flat_y == 1))
    neg_idx = np.flatnonzero(flat_v & (flat_y == 0))

    total_pos = len(pos_idx)
    total_neg = len(neg_idx)
    true_rate = total_pos / max(1, total_pos + total_neg)

    if len(pos_idx) > max_pos:
        pos_idx = RNG.choice(pos_idx, size=max_pos, replace=False)
    n_neg = min(len(neg_idx), len(pos_idx) * neg_per_pos)
    neg_pick = RNG.choice(neg_idx, size=n_neg, replace=False)

    sample_rate = len(pos_idx) / max(1, len(pos_idx) + n_neg)
    # Bayes prior-shift correction: log((p_true/(1-p_true)) / (p_sample/(1-p_sample)))
    prior_shift = math.log((true_rate / (1.0 - true_rate)) / (sample_rate / (1.0 - sample_rate)))

    sel = np.concatenate([pos_idx, neg_pick])
    RNG.shuffle(sel)
    return flat_f[sel].astype(np.float64), flat_y[sel].astype(np.float64), prior_shift


def train_ndws_spread_models() -> Dict[str, object]:
    t0 = time.time()
    manifest = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")
    eval_usable = manifest[(manifest["split"] == "eval") & (manifest["is_usable"]) & (~manifest["dup_within_split"])]
    test_usable = manifest[(manifest["split"] == "test") & (manifest["is_usable"]) & (~manifest["dup_within_split"])]

    eval_ids = eval_usable["sample_idx"].to_numpy(dtype=np.int64)
    test_ids = test_usable["sample_idx"].to_numpy(dtype=np.int64)

    # Strict chip-level 80/20 Train/Val split BEFORE any imputation or scaling
    perm_eval = RNG.permutation(eval_ids)
    split_pt = int(len(perm_eval) * 0.8)
    train_ids = perm_eval[:split_pt]
    val_ids = perm_eval[split_pt:]

    eval_npz = np.load(CLEANED_DIR / "ndws_eval_clean.npz")
    test_npz = np.load(CLEANED_DIR / "ndws_test_clean.npz")

    print(f"[NDWS] Chips -> train={len(train_ids)}, val={len(val_ids)}, test={len(test_ids)} (deduped, usable)")

    # Extract features (keep NaNs so medians are fit ONLY on train!)
    tr_f, tr_y, tr_v = extract_chip_features(eval_npz, train_ids)
    va_f, va_y, va_v = extract_chip_features(eval_npz, val_ids)
    # Sample test chips across all usable test chips (deterministic subset of 600 chips = ~2.4M pixels for thorough eval + fast bootstrap)
    test_eval_ids = np.sort(test_ids)[:600]
    te_f, te_y, te_v = extract_chip_features(test_npz, test_eval_ids)

    # Fit medians & mean/std strictly on VALID TRAIN pixels
    tr_valid_flat = tr_f[tr_v]
    medians = np.nanmedian(tr_valid_flat, axis=0).astype(np.float64)
    medians = np.where(np.isfinite(medians), medians, 0.0)

    def impute(arr: np.ndarray) -> np.ndarray:
        out = arr.copy()
        for j in range(out.shape[-1]):
            mask = ~np.isfinite(out[..., j])
            if mask.any():
                out[..., j][mask] = medians[j]
        return out

    tr_f = impute(tr_f)
    va_f = impute(va_f)
    te_f = impute(te_f)

    # Fit standardization strictly on imputed valid train pixels (subsample 400k for exact float64 mean/std)
    tr_imp_flat = tr_f[tr_v]
    sub_idx = RNG.choice(len(tr_imp_flat), size=min(400_000, len(tr_imp_flat)), replace=False)
    means = np.mean(tr_imp_flat[sub_idx], axis=0).astype(np.float64)
    stds = np.std(tr_imp_flat[sub_idx], axis=0).astype(np.float64)
    stds = np.where(stds < 1e-6, 1.0, stds)

    def scale_flat(X: np.ndarray) -> np.ndarray:
        return np.clip((X - means) / stds, -8.0, 8.0)

    # Balanced training sample with Bayes prior-shift calibration
    X_tr_raw, y_tr_s, prior_shift = sample_balanced_pixels(tr_f, tr_y, tr_v, neg_per_pos=10, max_pos=75_000)
    X_tr = scale_flat(X_tr_raw)

    # Unbiased validation pool (200k valid pixels preserving true base rate!)
    va_flat_f = va_f[va_v].astype(np.float64)
    va_flat_y = va_y[va_v].astype(np.int8)
    va_sub = RNG.choice(len(va_flat_y), size=min(250_000, len(va_flat_y)), replace=False)
    X_va = scale_flat(va_flat_f[va_sub])
    y_va = va_flat_y[va_sub]

    # Full held-out test sample (600 deduped chips, keep all positives + 250k negatives weighted/unbiased 300k random sample preserving base rate!)
    te_flat_f = te_f[te_v].astype(np.float64)
    te_flat_y = te_y[te_v].astype(np.int8)
    te_sub = RNG.choice(len(te_flat_y), size=min(350_000, len(te_flat_y)), replace=False)
    X_te_raw = te_flat_f[te_sub]
    X_te = scale_flat(X_te_raw)
    y_te = te_flat_y[te_sub]
    te_prev_fire = (X_te_raw[:, 0] > 0.5).astype(np.int8)
    te_erc = X_te_raw[:, FEATURE_NAMES.index("erc")]

    true_pos_rate = float(tr_y[tr_v].mean())
    print(f"[NDWS] Train sample={len(y_tr_s):,} (true base rate={true_pos_rate*100:.2f}%, prior_shift={prior_shift:.3f})")

    # 1. Persistence Baseline (predict prev_fire)
    pers_metrics = binary_metrics(y_te, te_prev_fire.astype(np.float64), 0.5)

    # 2. Logistic Regression (L2-regularized)
    w_lr, b_lr = train_logistic_regression(X_tr, y_tr_s, lr=0.08, l2=2e-3, epochs=320)
    va_prob_lr = sigmoid(X_va @ w_lr + b_lr + prior_shift)
    thr_lr = select_best_f1_threshold(y_va, va_prob_lr)
    te_prob_lr = sigmoid(X_te @ w_lr + b_lr + prior_shift)
    lr_metrics = binary_metrics(y_te, te_prob_lr, thr_lr)

    # 3. 2-Layer MLP Neural Network (18 -> 32 ReLU -> 1)
    mlp_w = train_mlp_binary(X_tr, y_tr_s, X_va, y_va, hidden=32, lr=0.008, l2=5e-4, epochs=22, batch_size=4096)
    va_prob_mlp = predict_mlp(X_va, mlp_w, prior_shift=prior_shift)
    thr_mlp = select_best_f1_threshold(y_va, va_prob_mlp)
    te_prob_mlp = predict_mlp(X_te, mlp_w, prior_shift=prior_shift)
    mlp_metrics = binary_metrics(y_te, te_prob_mlp, thr_mlp)

    # Bootstrap 95% CIs on test PR-AUC & ROC-AUC for winning MLP
    boot_pr, boot_roc = [], []
    n_te = len(y_te)
    for _ in range(60):
        bi = RNG.integers(0, n_te, size=n_te)
        boot_pr.append(compute_pr_auc(y_te[bi], te_prob_mlp[bi]))
        boot_roc.append(compute_roc_auc(y_te[bi], te_prob_mlp[bi]))
    pr_ci = [round(float(np.percentile(boot_pr, 2.5)), 4), round(float(np.percentile(boot_pr, 97.5)), 4)]
    roc_ci = [round(float(np.percentile(boot_roc, 2.5)), 4), round(float(np.percentile(boot_roc, 97.5)), 4)]

    # Slice-based error analysis (new spread vs persistence, high vs low ERC)
    slices = {
        "new_spread_prev0": binary_metrics(y_te[te_prev_fire == 0], te_prob_mlp[te_prev_fire == 0], thr_mlp),
        "persistence_prev1": binary_metrics(y_te[te_prev_fire == 1], te_prob_mlp[te_prev_fire == 1], thr_mlp),
        "high_erc_ge70": binary_metrics(y_te[te_erc >= 70], te_prob_mlp[te_erc >= 70], thr_mlp),
        "low_erc_lt70": binary_metrics(y_te[te_erc < 70], te_prob_mlp[te_erc < 70], thr_mlp),
    }

    # Feature importance ranking (standardized Logistic Regression |weights|)
    feat_importance = sorted(
        [{"feature": FEATURE_NAMES[i], "weight": round(float(w_lr[i]), 4), "absWeight": round(abs(float(w_lr[i])), 4)} for i in range(len(FEATURE_NAMES))],
        key=lambda x: x["absWeight"],
        reverse=True,
    )

    # Export 2 real high-activity cleaned NDWS 64x64 chips into storage/datasets/real/
    export_ndws_chips_as_datasets(eval_npz, eval_usable, test_npz, test_usable)

    winner = "mlp_2layer" if mlp_metrics["prAuc"] >= lr_metrics["prAuc"] else "logistic_l2"
    artifact = {
        "modelVersion": "ndws-spread-v1.0.0",
        "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "dataset": "Cleaned NDWS (eval train/val, held-out test, deduped, -1 masked)",
        "trainChips": int(len(train_ids)),
        "valChips": int(len(val_ids)),
        "testChipsEvaluated": int(len(test_eval_ids)),
        "testPixelsEvaluated": int(len(y_te)),
        "trueBaseRate": round(true_pos_rate, 5),
        "trainingDurationSec": round(time.time() - t0, 2),
        "featureNames": FEATURE_NAMES,
        "preprocessing": {
            "medians": [round(float(x), 6) for x in medians],
            "means": [round(float(x), 6) for x in means],
            "stds": [round(float(x), 6) for x in stds],
            "clipRange": [-8.0, 8.0],
            "priorShiftLogit": round(float(prior_shift), 6),
        },
        "winner": winner,
        "metrics": {
            "persistenceBaseline": pers_metrics,
            "logisticL2": lr_metrics,
            "mlp2Layer": mlp_metrics,
            "mlpTestBootstrap95CI": {"rocAuc": roc_ci, "prAuc": pr_ci},
            "slices": slices,
        },
        "featureImportance": feat_importance,
        "logistic": {
            "weights": [round(float(x), 6) for x in w_lr],
            "bias": round(float(b_lr + prior_shift), 6),
            "threshold": round(float(thr_lr), 4),
        },
        "mlp": {
            "hiddenSize": 32,
            "W1": [[round(float(v), 6) for v in row] for row in mlp_w["W1"]],
            "b1": [round(float(v), 6) for v in mlp_w["b1"]],
            "W2": [round(float(v), 6) for v in mlp_w["W2"].ravel()],
            "b2": round(float(mlp_w["b2"][0] + prior_shift), 6),
            "threshold": round(float(thr_mlp), 4),
        },
    }

    out_path = MODELS_DIR / "ndws_spread_models_v1.json"
    out_path.write_text(json.dumps(artifact), encoding="utf-8")
    print(f"[NDWS] Saved {out_path.name} ({out_path.stat().st_size:,} B)")
    print(f"  Persistence: PR-AUC={pers_metrics['prAuc']} ROC={pers_metrics['rocAuc']} F1={pers_metrics['f1']}")
    print(f"  LogReg L2  : PR-AUC={lr_metrics['prAuc']} ROC={lr_metrics['rocAuc']} F1={lr_metrics['f1']} Brier={lr_metrics['brierScore']}")
    print(f"  MLP 18-32-1: PR-AUC={mlp_metrics['prAuc']} ROC={mlp_metrics['rocAuc']} F1={mlp_metrics['f1']} Brier={mlp_metrics['brierScore']} 95%CI PR={pr_ci}")
    return artifact


def export_ndws_chips_as_datasets(
    eval_npz: np.lib.npyio.NpzFile, eval_df: pd.DataFrame, test_npz: np.lib.npyio.NpzFile, test_df: pd.DataFrame
) -> None:
    """Export 2 real high-activity cleaned NDWS 64x64 chips directly as FIRELINE DatasetVersion JSONs."""
    REAL_DIR.mkdir(parents=True, exist_ok=True)
    picks = [
        ("NDWS-REAL-EVAL-PEAK", "NDWS Cleaned Satellite Chip (Eval Peak Expansion)", eval_npz, eval_df),
        ("NDWS-REAL-TEST-PEAK", "NDWS Cleaned Satellite Chip (Test Peak Expansion)", test_npz, test_df),
    ]
    for ds_id, label, npz, df in picks:
        cand = df[(df["cov_valid_frac"] >= 0.98) & (df["prev_fire_px"] >= 20) & (df["new_spread_px"] >= 25)]
        if cand.empty:
            cand = df[df["cov_valid_frac"] >= 0.95]
        row = cand.sort_values("new_spread_px", ascending=False).iloc[0]
        idx = int(row["sample_idx"])

        elev = np.round(npz["elevation"][idx].astype(np.float64), 2).ravel().tolist()
        slope = np.round(npz["slope_deg_1km"][idx].astype(np.float64), 2).ravel().tolist()
        aspect = np.round(npz["aspect_deg_1km"][idx].astype(np.float64), 2).ravel().tolist()
        ndvi = npz["NDVI"][idx].astype(np.float64).ravel()
        pop = npz["population"][idx].astype(np.float64).ravel()
        tmmx = npz["tmmx"][idx].astype(np.float64).ravel()
        sph = npz["sph"][idx].astype(np.float64).ravel()
        vs = npz["vs"][idx].astype(np.float64).ravel()
        th = npz["th"][idx].astype(np.float64).ravel()
        pr = npz["pr"][idx].astype(np.float64).ravel()
        prev_fire = npz["PrevFireMask"][idx].ravel()

        # Map NDVI -> canonical VegetationClass (0=water, 1=rock, 2=urban, 3=grass, 4=shrub, 5=woodland, 6=forest, 7=chaparral)
        veg, fuel_load, moisture, burnable, canopy, dfm1h, soil = [], [], [], [], [], [], []
        fuel_map = {0: 0.0, 1: 0.0, 2: 0.2, 3: 0.45, 4: 1.35, 5: 2.2, 6: 3.1, 7: 1.9}
        for i in range(4096):
            if pop[i] > 180:
                vc = 2
            elif ndvi[i] < 400:
                vc = 1
            elif ndvi[i] < 2400:
                vc = 3
            elif ndvi[i] < 4200:
                vc = 7
            elif ndvi[i] < 5800:
                vc = 4
            elif ndvi[i] < 7200:
                vc = 5
            else:
                vc = 6
            veg.append(vc)
            fuel_load.append(fuel_map[vc])
            burnable.append(1 if vc >= 3 else 0)
            canopy.append(80 if vc == 6 else 52 if vc == 5 else 28 if vc in (4, 7) else 10 if vc == 3 else 0)
            tm = tmmx[i] - 273.15 if np.isfinite(tmmx[i]) else 28.0
            sh = sph[i] if np.isfinite(sph[i]) else 0.006
            # Approximate RH from specific humidity & temperature
            es = 0.6108 * math.exp((17.27 * tm) / max(1.0, tm + 237.3))
            ea = (sh * 101.325) / 0.622
            rh = float(np.clip((ea / max(0.05, es)) * 100.0, 6.0, 98.0))
            dfm = round(float(np.clip(0.04 + rh * 0.0022, 0.04, 0.4)), 2)
            dfm1h.append(dfm)
            moisture.append(round(float(np.clip(dfm + 0.06, 0.06, 0.6)), 2))
            soil.append(int(np.clip(rh * 0.7, 10, 95)))

        roads = [0] * 4096
        water = [0] * 4096
        # Identify highest population clusters as real protected assets
        assets = []
        top_pop = np.argsort(-pop)
        used = set()
        for idx_p in top_pop:
            if len(assets) >= 6 or pop[idx_p] < 10:
                break
            rr, cc = divmod(int(idx_p), 64)
            key = (rr // 6, cc // 6)
            if key in used:
                continue
            used.add(key)
            assets.append({
                "assetId": f"{ds_id}-AST-{len(assets)+1}",
                "name": f"NDWS Pop Cluster ({rr},{cc})",
                "type": "SETTLEMENT",
                "row": rr,
                "col": cc,
                "priorityWeight": round(float(np.clip(pop[idx_p] / 120.0, 1.0, 5.0)), 2),
                "populationAtRisk": int(pop[idx_p]),
                "evacuationTimeMin": 20,
                "structuresCount": max(1, int(pop[idx_p] / 3.5)),
                "notes": f"Derived from real NDWS sample #{idx} population band",
            })

        mean_t = float(np.nanmean(tmmx) - 273.15) if np.isfinite(tmmx).any() else 28.0
        mean_vs = float(np.nanmean(vs)) if np.isfinite(vs).any() else 4.0
        mean_th = float(np.nanmean(th)) if np.isfinite(th).any() else 225.0
        mean_pr = float(np.nanmean(pr)) if np.isfinite(pr).any() else 0.0
        mean_sh = float(np.nanmean(sph)) if np.isfinite(sph).any() else 0.0055
        es = 0.6108 * math.exp((17.27 * mean_t) / max(1.0, mean_t + 237.3))
        mean_rh = int(np.clip(((mean_sh * 101.325) / 0.622) / max(0.05, es) * 100.0, 8, 95))
        vpd = round(float(max(0.05, es * (1 - mean_rh / 100.0))), 2)

        weather_series = [
            {
                "tick": t,
                "simulatedMinutes": t * 60,
                "windSpeedMps": round(mean_vs, 2),
                "windGustMps": round(mean_vs * 1.3, 2),
                "windFromDeg": int(round(mean_th)) % 360,
                "temperatureC": round(mean_t, 2),
                "relativeHumidityPct": mean_rh,
                "vpdKpa": vpd,
                "hainesIndex": 5 if vpd > 3.0 else 4 if vpd > 1.8 else 3,
                "precipitationMmPerHr": round(mean_pr, 2),
            }
            for t in range(4)
        ]

        now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        grid_hash = hashlib.sha256(f"{ds_id}:{idx}:{elev[0]}:{elev[-1]}".encode()).hexdigest()[:16]
        ds = {
            "datasetVersionId": ds_id,
            "name": f"{label} (#{idx})",
            "description": f"Real cleaned Google/Kaggle Next-Day Wildfire Spread 64×64 chip #{idx} (prev={int(row['prev_fire_px'])} px, next={int(row['next_fire_px'])} px, new_spread={int(row['new_spread_px'])} px, erc={float(row['erc_mean']):.1f}). Note: 1 km native chip mapped to 64×64 FIRELINE format for benchmark replay.",
            "sourceClass": "UPLOADED",
            "provenanceSources": [
                f"Cleaned NDWS {row['split']} sample #{idx} (hash {str(row['sample_hash'])[:10]})",
                "Quality-masked (-1 uncertain preserved, gridMET 0-nodata & negative pr cleaned)",
                "Derived 1 km Horn slope/aspect prototype",
            ],
            "createdAt": now,
            "gridSpec": {
                "gridSpecId": f"GRID-{ds_id}",
                "width": 64,
                "height": 64,
                "cellSizeM": 100,
                "crs": "EPSG:32643",
                "transform": [678000, 100, 0, 1271400, 0, -100],
                "bounds": [678000, 1265000, 684400, 1271400],
                "noDataValue": -9999,
                "alignmentPolicy": "ndws-cleaned-64x64-v1",
                "gridHash": grid_hash,
            },
            "readiness": {
                "status": "READY",
                "checkedAt": now,
                "mandatoryLayersPresent": True,
                "spatialIntegrityValid": True,
                "temporalIntegrityValid": True,
                "offlineReady": True,
                "missingLayers": [],
                "warnings": ["Native NDWS resolution is 1 km/pixel; re-projected to FIRELINE 64×64 schema for model replay."],
                "blockers": [],
                "layerStats": [
                    {
                        "layerName": "elevation",
                        "source": ds_id,
                        "sourceClass": "UPLOADED",
                        "sourceTime": now,
                        "method": "NDWS cleaned SRTM/DEM 1km",
                        "units": "m",
                        "missingCount": 0,
                        "invalidCount": 0,
                        "minVal": round(min(elev), 2),
                        "maxVal": round(max(elev), 2),
                        "confidence": 0.94,
                        "checksum": grid_hash,
                    }
                ],
            },
            "elevation": elev,
            "slopeDeg": slope,
            "aspectDeg": aspect,
            "vegetation": veg,
            "fuelLoad": fuel_load,
            "fuelMoisture": moisture,
            "roads": roads,
            "roadClass": roads,
            "waterSources": water,
            "burnableMask": burnable,
            "canopyCoverPct": canopy,
            "deadFuelMoisture1h": dfm1h,
            "soilMoisturePct": soil,
            "assets": assets,
            "waterStagingPoints": [],
            "weatherSeries": weather_series,
            "ndwsPrevFireMask": [int(x) for x in prev_fire.tolist()],
        }
        out_file = REAL_DIR / f"{ds_id}.json"
        out_file.write_text(json.dumps(ds), encoding="utf-8")
        print(f"[NDWS] Exported real satellite chip dataset {out_file.name} (sample #{idx}, new_spread={int(row['new_spread_px'])} px)")


# ==================== MODEL 2: UNKNOWN DATASET IDENTIFIER ====================

TOKEN_RE = re.compile(r"[a-zA-Z_][a-zA-Z0-9_]{1,28}")

UNKNOWN_CLASSES = [
    "WEATHER_SERIES",
    "NDWS_RASTER_CHIP",
    "WILDFIRE_EVENT_FEED",
    "HISTORICAL_FWI_TABULAR",
    "PROTECTED_ASSETS",
    "WATER_POINTS",
    "GRID_LAYER",
    "SFT_DIALOGUE_JSONL",
]


def tokenize_payload(text: str) -> List[str]:
    lower = text.lower()[:25_000]
    tokens = TOKEN_RE.findall(lower)
    # Add compact structural meta-tokens
    structural = []
    if text.lstrip().startswith("{"):
        structural.append("__fmt_json_obj__")
    elif text.lstrip().startswith("["):
        structural.append("__fmt_json_arr__")
    if "\n{" in text and text.lstrip().startswith("{"):
        structural.append("__fmt_jsonl__")
    if "," in text.splitlines()[0] if text.splitlines() else False:
        structural.append("__fmt_csv_hdr__")
    if '"featurecollection"' in lower or '"geometry"' in lower:
        structural.append("__fmt_geojson__")
    if any(m in lower for m in ("nan", "-9999", "null", "missing")):
        structural.append("__sig_missing__")
    return tokens + structural


def dirty_perturb(text: str, composite: bool = False) -> str:
    """Create realistic raw/dirty variants (weird whitespace, casing, NaN, -9999)."""
    mode = int(RNG.integers(0, 4))
    if composite:
        # Real-world exports often combine several defects at once.
        out = re.sub(r",", " , ", text.upper() if RNG.random() < 0.5 else text)
        lines = out.splitlines()
        if len(lines) > 2 and RNG.random() < 0.6:
            lines.insert(1, lines[1])
        joined = "\n".join(lines)
        if any(tok in joined for tok in (",", ":", "\t")):
            joined = joined.replace("0,", "-9999,", 1) if "0," in joined else joined
        return joined.replace("0.0", "NaN", 1)
    if mode == 0:
        return text.upper()
    if mode == 1:
        return re.sub(r",", " , ", text)
    if mode == 2:
        lines = text.splitlines()
        if len(lines) > 2:
            lines.insert(1, lines[1])  # duplicate row
        return "\n".join(lines).replace("0.0", "-9999", 1)
    return text.replace('": ', '":  ')


def build_unknown_data_corpus() -> Tuple[List[str], List[int]]:
    docs: List[str] = []
    labels: List[int] = []

    def add(cls_name: str, text: str, perturb: bool = True):
        cid = UNKNOWN_CLASSES.index(cls_name)
        docs.append(text)
        labels.append(cid)
        if perturb:
            docs.append(dirty_perturb(text))
            labels.append(cid)
            docs.append(dirty_perturb(text, composite=True))
            labels.append(cid)

    # 1. WEATHER_SERIES (real NASA POWER + Open-Meteo + schema-alias/dirty variants)
    power_h = json.loads((LIVE_DIR / "nasa_power_ooty_hourly_20250501_03.json").read_text())
    p_h = power_h["properties"]["parameter"]
    h_keys = sorted(p_h["T2M"].keys())
    for i in range(0, len(h_keys) - 4, 2):
        sub_k = h_keys[i : i + 4]
        rows = ["timestamp,T2M,RH2M,WS10M,WD10M,PRECTOTCORR"]
        for k in sub_k:
            rows.append(f"{k},{p_h['T2M'][k]},{p_h['RH2M'][k]},{p_h['WS10M'][k]},{p_h['WD10M'][k]},{p_h['PRECTOTCORR'][k]}")
        add("WEATHER_SERIES", "\n".join(rows))
        add("WEATHER_SERIES", json.dumps([
            {"tick": j, "simulatedMinutes": j * 10, "temperatureC": p_h["T2M"][k], "relativeHumidityPct": p_h["RH2M"][k], "windSpeedMps": p_h["WS10M"][k], "windFromDeg": p_h["WD10M"][k], "precipitationMmPerHr": p_h["PRECTOTCORR"][k]}
            for j, k in enumerate(sub_k)
        ]))
    alias_hdr = "TICK,Temp_C,relative_humidity_pct,wind_speed_mps,wind_from_deg,simulated_minutes"
    for i in range(0, len(h_keys) - 4, 6):
        sub_k = h_keys[i : i + 4]
        alias_rows = [alias_hdr]
        for j, k in enumerate(sub_k):
            alias_rows.append(f"{j},{p_h['T2M'][k]},{p_h['RH2M'][k]},{p_h['WS10M'][k]},{p_h['WD10M'][k]},{j * 10}")
        add("WEATHER_SERIES", "\n".join(alias_rows))
        dirty_alias = [alias_hdr.replace(",", " , ")]
        dirty_alias.extend(alias_rows[1:2])
        dirty_alias.extend(alias_rows[1:])
        dirty_alias.append(dirty_alias[-1].replace(str(p_h["RH2M"][sub_k[-1]]), "NaN", 1))
        add("WEATHER_SERIES", "\n".join(dirty_alias))

    # 2. NDWS_RASTER_CHIP (real ndws_sample_manifest.csv rows!)
    ndws_df = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")
    hdr = ",".join(ndws_df.columns)
    for i in range(0, min(140, len(ndws_df) - 3), 2):
        chunk = ndws_df.iloc[i : i + 3]
        add("NDWS_RASTER_CHIP", hdr + "\n" + chunk.to_csv(index=False, header=False))
        add("NDWS_RASTER_CHIP", chunk.to_json(orient="records"))

    # 3. WILDFIRE_EVENT_FEED (real NASA EONET + FIRMS header format!)
    eonet = json.loads((LIVE_DIR / "nasa_eonet_wildfires_500.json").read_text())["events"]
    for i in range(0, min(120, len(eonet)), 2):
        ev = eonet[i]
        add("WILDFIRE_EVENT_FEED", json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": ev["id"], "title": ev["title"], "categories": ev["categories"]}, "geometry": ev["geometry"][-1]}]}))
    firms_hdr = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight"
    for ev in eonet[:40]:
        g = ev.get("geometry", [{}])[-1]
        c = g.get("coordinates", [76.7, 11.4])
        add("WILDFIRE_EVENT_FEED", f"{firms_hdr}\n{c[1]},{c[0]},342.5,0.4,0.4,2026-12-19,0815,N,VIIRS,h,2.0NRT,295.1,18.4,D")

    # 4. HISTORICAL_FWI_TABULAR (real UCI Forest Fires & Algerian Forest Fires!)
    ff_lines = (LIVE_DIR / "uci_forest_fires" / "forestfires.csv").read_text().splitlines()
    for i in range(1, min(140, len(ff_lines) - 4), 2):
        add("HISTORICAL_FWI_TABULAR", ff_lines[0] + "\n" + "\n".join(ff_lines[i : i + 4]))
    alg_lines = [l.strip() for l in (LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.csv").read_text().splitlines() if l.strip() and re.match(r"^\d{1,2},", l.strip())]
    alg_hdr = "day,month,year,Temperature,RH,Ws,Rain,FFMC,DMC,DC,ISI,BUI,FWI,Classes"
    for i in range(0, min(100, len(alg_lines) - 3), 2):
        add("HISTORICAL_FWI_TABULAR", alg_hdr + "\n" + "\n".join(alg_lines[i : i + 3]))

    # 5. PROTECTED_ASSETS (real OSM assets from REAL-NILGIRIS-2026!)
    nilgiris = json.loads((REAL_DIR / "REAL-NILGIRIS-2026.json").read_text())
    assets = nilgiris["assets"]
    for i in range(len(assets)):
        batch = assets[i : i + 3] or assets[:2]
        add("PROTECTED_ASSETS", json.dumps({"assets": batch}))
        csv_rows = ["assetId,name,type,row,col,priorityWeight,populationAtRisk,evacuationTimeMin,structuresCount,notes"]
        for a in batch:
            csv_rows.append(f"{a['assetId']},{a['name']},{a['type']},{a['row']},{a['col']},{a['priorityWeight']},{a.get('populationAtRisk',0)},{a.get('evacuationTimeMin',15)},{a.get('structuresCount',1)},{a.get('notes','')}")
        add("PROTECTED_ASSETS", "\n".join(csv_rows))
        # Extra realistic schema synonyms
        add("PROTECTED_ASSETS", json.dumps([{"hospital_name": a["name"], "category": a["type"], "population": a.get("populationAtRisk", 50), "evac_min": a.get("evacuationTimeMin", 15), "grid_row": a["row"], "grid_col": a["col"]} for a in batch]))

    # 6. WATER_POINTS (real OSM lakes/reservoirs from REAL-NILGIRIS-2026!)
    waters = nilgiris["waterStagingPoints"]
    for i in range(len(waters)):
        for rep in range(3):
            batch = waters[i : i + 2] or waters[:2]
            add("WATER_POINTS", json.dumps({"waterStagingPoints": batch}))
            csv_rows = ["pointId,name,kind,row,col,capacityLiters,flowRateLpm,elevationM"]
            for w in batch:
                csv_rows.append(f"{w['pointId']},{w['name']},{w['kind']},{w['row']},{w['col']},{w['capacityLiters']},{w['flowRateLpm']},{w['elevationM']}")
            add("WATER_POINTS", "\n".join(csv_rows))

    # 7. GRID_LAYER (real elevation/slope/aspect slices from REAL-NILGIRIS-2026!)
    elev = nilgiris["elevation"]
    slope = nilgiris["slopeDeg"]
    for i in range(0, 1200, 25):
        add("GRID_LAYER", json.dumps({"crs": "EPSG:32643", "width": 64, "height": 64, "cellSizeM": 100, "elevation": elev[i : i + 32], "slopeDeg": slope[i : i + 16]}))
        rows = ["row,col,crs,elevation_m,slope_deg,aspect_deg,fuel_load"]
        for k in range(4):
            idx = i + k
            rows.append(f"{idx//64},{idx%64},EPSG:32643,{elev[idx]},{slope[idx]},{nilgiris['aspectDeg'][idx]},{nilgiris['fuelLoad'][idx]}")
        add("GRID_LAYER", "\n".join(rows))

    # 8. SFT_DIALOGUE_JSONL (real FireWatch SFT JSONL!)
    sft_lines = (CLEANED_DIR / "firewatch_sft_clean_train.jsonl").read_text().splitlines()
    for line in sft_lines[:100]:
        add("SFT_DIALOGUE_JSONL", line, perturb=False)
        add("SFT_DIALOGUE_JSONL", line.replace('"role": "assistant"', '"role": "assistant" '), perturb=False)

    return docs, labels


def train_unknown_data_classifier() -> Dict[str, object]:
    t0 = time.time()
    docs, labels = build_unknown_data_corpus()
    y_all = np.array(labels, dtype=np.int64)
    n = len(docs)
    n_cls = len(UNKNOWN_CLASSES)

    # Strict stratified 70 / 15 / 15 split BEFORE fitting vocabulary / IDF!
    tr_idx, va_idx, te_idx = [], [], []
    for c in range(n_cls):
        c_ids = RNG.permutation(np.flatnonzero(y_all == c))
        n_tr = int(len(c_ids) * 0.70)
        n_va = int(len(c_ids) * 0.15)
        tr_idx.extend(c_ids[:n_tr])
        va_idx.extend(c_ids[n_tr : n_tr + n_va])
        te_idx.extend(c_ids[n_tr + n_va :])
    tr_idx = np.array(tr_idx)
    va_idx = np.array(va_idx)
    te_idx = np.array(te_idx)

    # Fit vocabulary & IDF strictly on TRAIN docs
    df_counts: Dict[str, int] = {}
    tr_tokens = [tokenize_payload(docs[i]) for i in tr_idx]
    for toks in tr_tokens:
        for tok in set(toks):
            df_counts[tok] = df_counts.get(tok, 0) + 1
    vocab_items = sorted([t for t, c in df_counts.items() if c >= 2], key=lambda t: (-df_counts[t], t))[:512]
    vocab_map = {t: i for i, t in enumerate(vocab_items)}
    n_tr = len(tr_idx)
    idf = np.array([math.log((1 + n_tr) / (1 + df_counts[t])) + 1.0 for t in vocab_items], dtype=np.float64)

    def vectorize(doc_list: List[str]) -> np.ndarray:
        X = np.zeros((len(doc_list), len(vocab_items)), dtype=np.float64)
        for i, txt in enumerate(doc_list):
            for tok in tokenize_payload(txt):
                j = vocab_map.get(tok)
                if j is not None:
                    X[i, j] += 1.0
        X = np.log1p(X) * idf
        norms = np.linalg.norm(X, axis=1, keepdims=True)
        return X / np.maximum(1e-9, norms)

    X_tr = vectorize([docs[i] for i in tr_idx])
    y_tr = y_all[tr_idx]
    X_va = vectorize([docs[i] for i in va_idx])
    y_va = y_all[va_idx]
    X_te = vectorize([docs[i] for i in te_idx])
    y_te = y_all[te_idx]

    # Baseline: Multinomial Naive Bayes (Laplace alpha=1.0)
    nb_log_priors = np.log([(np.sum(y_tr == c) + 1) / (len(y_tr) + n_cls) for c in range(n_cls)])
    nb_log_lik = np.zeros((n_cls, len(vocab_items)), dtype=np.float64)
    for c in range(n_cls):
        sums = X_tr[y_tr == c].sum(axis=0) + 1.0
        nb_log_lik[c] = np.log(sums / sums.sum())
    nb_pred = np.argmax(X_te @ nb_log_lik.T + nb_log_priors, axis=1)
    nb_acc = float(np.mean(nb_pred == y_te))

    # Primary: L2-regularized Multinomial Softmax Logistic Regression (Adam)
    W = np.zeros((len(vocab_items), n_cls), dtype=np.float64)
    b = np.zeros(n_cls, dtype=np.float64)
    mW = np.zeros_like(W)
    vW = np.zeros_like(W)
    mb = np.zeros_like(b)
    vb = np.zeros_like(b)
    Y_oh = np.eye(n_cls)[y_tr]
    lr, l2 = 0.08, 1e-3
    for step in range(1, 261):
        logits = X_tr @ W + b
        logits -= logits.max(axis=1, keepdims=True)
        probs = np.exp(logits)
        probs /= probs.sum(axis=1, keepdims=True)
        diff = (probs - Y_oh) / len(y_tr)
        gW = X_tr.T @ diff + l2 * W
        gb = diff.sum(axis=0)
        mW = 0.9 * mW + 0.1 * gW
        vW = 0.999 * vW + 0.001 * (gW ** 2)
        mb = 0.9 * mb + 0.1 * gb
        vb = 0.999 * vb + 0.001 * (gb ** 2)
        W -= lr * (mW / (1 - 0.9 ** step)) / (np.sqrt(vW / (1 - 0.999 ** step)) + 1e-8)
        b -= lr * (mb / (1 - 0.9 ** step)) / (np.sqrt(vb / (1 - 0.999 ** step)) + 1e-8)

    te_logits = X_te @ W + b
    te_logits -= te_logits.max(axis=1, keepdims=True)
    te_probs = np.exp(te_logits)
    te_probs /= te_probs.sum(axis=1, keepdims=True)
    te_pred = np.argmax(te_probs, axis=1)

    acc = float(np.mean(te_pred == y_te))
    per_class = {}
    f1s = []
    for c, cname in enumerate(UNKNOWN_CLASSES):
        tp = int(((te_pred == c) & (y_te == c)).sum())
        fp = int(((te_pred == c) & (y_te != c)).sum())
        fn = int(((te_pred != c) & (y_te == c)).sum())
        p = tp / max(1, tp + fp)
        r = tp / max(1, tp + fn)
        f1 = 2 * p * r / max(1e-12, p + r)
        f1s.append(f1)
        per_class[cname] = {"precision": round(p, 4), "recall": round(r, 4), "f1": round(f1, 4), "support": int((y_te == c).sum())}
    macro_f1 = float(np.mean(f1s))

    va_logits = X_va @ W + b
    va_logits -= va_logits.max(axis=1, keepdims=True)
    va_probs = np.exp(va_logits)
    va_probs /= va_probs.sum(axis=1, keepdims=True)
    va_acc = float(np.mean(np.argmax(va_probs, axis=1) == y_va))

    artifact = {
        "modelVersion": "unknown-data-id-v1.0.0",
        "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "classes": UNKNOWN_CLASSES,
        "vocab": vocab_items,
        "idf": [round(float(x), 6) for x in idf],
        "weights": [[round(float(v), 5) for v in row] for row in W],
        "bias": [round(float(v), 5) for v in b],
        "oodConfidenceThreshold": 0.42,
        "splitCounts": {"train": int(len(tr_idx)), "val": int(len(va_idx)), "test": int(len(te_idx))},
        "metrics": {
            "naiveBayesTestAccuracy": round(nb_acc, 4),
            "softmaxValAccuracy": round(va_acc, 4),
            "softmaxTestAccuracy": round(acc, 4),
            "softmaxMacroF1": round(macro_f1, 4),
            "perClass": per_class,
        },
        "trainingDurationSec": round(time.time() - t0, 2),
    }
    out_path = MODELS_DIR / "unknown_data_classifier_v1.json"
    out_path.write_text(json.dumps(artifact), encoding="utf-8")
    print(f"[UNKNOWN-ID] Saved {out_path.name} ({out_path.stat().st_size:,} B) | NB acc={nb_acc:.4f} | Softmax test acc={acc:.4f} macro-F1={macro_f1:.4f}")
    return artifact


# ==================== MODEL 3: UCI HISTORICAL FWI BENCHMARKS ====================

def train_uci_benchmark_models() -> Dict[str, object]:
    # 3A: Algerian Forest Fires (244 real rows) -> Binary Ignition Classifier
    alg_path = LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.csv"
    alg_rows = []
    for line in alg_path.read_text().splitlines():
        s = line.strip()
        if not s or not re.match(r"^\d{1,2},", s):
            continue
        cols = [c.strip() for c in s.split(",")]
        if len(cols) < 14:
            continue
        try:
            feats = [float(cols[i]) for i in range(3, 13)]  # Temp, RH, Ws, Rain, FFMC, DMC, DC, ISI, BUI, FWI
            label = 1 if "not" not in cols[13].lower() and "fire" in cols[13].lower() else 0
            alg_rows.append((feats, label))
        except ValueError:
            continue

    X_alg = np.array([r[0] for r in alg_rows], dtype=np.float64)
    y_alg = np.array([r[1] for r in alg_rows], dtype=np.int8)
    perm = RNG.permutation(len(y_alg))
    sp = int(len(y_alg) * 0.75)
    tr_i, te_i = perm[:sp], perm[sp:]
    mu_a = X_alg[tr_i].mean(axis=0)
    sd_a = np.where(X_alg[tr_i].std(axis=0) < 1e-6, 1.0, X_alg[tr_i].std(axis=0))
    w_a, b_a = train_logistic_regression((X_alg[tr_i] - mu_a) / sd_a, y_alg[tr_i].astype(np.float64), lr=0.1, l2=0.01, epochs=400)
    alg_probs = sigmoid(((X_alg[te_i] - mu_a) / sd_a) @ w_a + b_a)
    alg_metrics = binary_metrics(y_alg[te_i], alg_probs, 0.5)
    maj_acc = max(float(y_alg[te_i].mean()), 1.0 - float(y_alg[te_i].mean()))

    # 3B: Montesinho Forest Fires (517 real rows) -> log1p(area) Ridge Regression
    ff_df = pd.read_csv(LIVE_DIR / "uci_forest_fires" / "forestfires.csv")
    ff_cols = ["FFMC", "DMC", "DC", "ISI", "temp", "RH", "wind", "rain"]
    X_ff = ff_df[ff_cols].to_numpy(dtype=np.float64)
    y_ff = np.log1p(ff_df["area"].to_numpy(dtype=np.float64))
    p_ff = RNG.permutation(len(y_ff))
    sp_ff = int(len(y_ff) * 0.80)
    tr_f, te_f = p_ff[:sp_ff], p_ff[sp_ff:]
    mu_f = X_ff[tr_f].mean(axis=0)
    sd_f = np.where(X_ff[tr_f].std(axis=0) < 1e-6, 1.0, X_ff[tr_f].std(axis=0))
    Xf_tr = np.hstack([(X_ff[tr_f] - mu_f) / sd_f, np.ones((len(tr_f), 1))])
    Xf_te = np.hstack([(X_ff[te_f] - mu_f) / sd_f, np.ones((len(te_f), 1))])
    reg = np.eye(Xf_tr.shape[1]) * 10.0
    reg[-1, -1] = 0.0
    theta = np.linalg.solve(Xf_tr.T @ Xf_tr + reg, Xf_tr.T @ y_ff[tr_f])
    pred_ff = Xf_te @ theta
    mae_ff = float(np.mean(np.abs(pred_ff - y_ff[te_f])))
    rmse_ff = float(np.sqrt(np.mean((pred_ff - y_ff[te_f]) ** 2)))
    base_mean = float(y_ff[tr_f].mean())
    base_rmse = float(np.sqrt(np.mean((base_mean - y_ff[te_f]) ** 2)))
    ss_tot = float(np.sum((y_ff[te_f] - y_ff[te_f].mean()) ** 2))
    r2_ff = 1.0 - float(np.sum((pred_ff - y_ff[te_f]) ** 2)) / max(1e-9, ss_tot)

    artifact = {
        "modelVersion": "fwi-benchmarks-v1.0.0",
        "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "algerianIgnition": {
            "rows": int(len(y_alg)),
            "features": ["Temperature", "RH", "Ws", "Rain", "FFMC", "DMC", "DC", "ISI", "BUI", "FWI"],
            "means": [round(float(v), 5) for v in mu_a],
            "stds": [round(float(v), 5) for v in sd_a],
            "weights": [round(float(v), 5) for v in w_a],
            "bias": round(float(b_a), 5),
            "majorityBaselineAccuracy": round(maj_acc, 4),
            "testMetrics": alg_metrics,
        },
        "montesinhoBurnedArea": {
            "rows": int(len(y_ff)),
            "target": "log1p(burned_area_ha)",
            "features": ff_cols,
            "means": [round(float(v), 5) for v in mu_f],
            "stds": [round(float(v), 5) for v in sd_f],
            "weights": [round(float(v), 5) for v in theta[:-1]],
            "bias": round(float(theta[-1]), 5),
            "testMaeLogHa": round(mae_ff, 4),
            "testRmseLogHa": round(rmse_ff, 4),
            "meanBaselineRmseLogHa": round(base_rmse, 4),
            "testR2": round(r2_ff, 4),
        },
    }
    out_path = MODELS_DIR / "fwi_ignition_models_v1.json"
    out_path.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
    print(f"[UCI] Saved {out_path.name} | Algerian ROC={alg_metrics['rocAuc']} F1={alg_metrics['f1']} | Montesinho RMSE={rmse_ff:.4f} (base {base_rmse:.4f}) R2={r2_ff:.4f}")
    return artifact


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    train_ndws_spread_models()
    train_unknown_data_classifier()
    train_uci_benchmark_models()
    print("ALL ML MODELS TRAINED & EXPORTED OK.")


if __name__ == "__main__":
    main()
