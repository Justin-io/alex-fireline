# Line-by-Line Atlas: `scripts/train_blackout_models.py`

- **File**: [`scripts/train_blackout_models.py`](../../scripts/train_blackout_models.py)
- **Total Lines**: `1763`
- **Top-Level Functions / Classes**: `31`
- **Imports**: `8`
- **Top-Level Constants / Assignments**: `18`

## Module Purpose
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

## Imports
- `L21`: `from __future__ import annotations`
- `L23`: `import json`
- `L24`: `import math`
- `L25`: `import pathlib`
- `L26`: `import time`
- `L27`: `from typing import Dict, List, Tuple`
- `L29`: `import numpy as np`
- `L30`: `import pandas as pd`

## Top-Level Constants & Assignments
| Lines | Binding |
|---|---|
| `L32–L32` | `SEED = 42` |
| `L33–L33` | `GRID_W = 64` |
| `L34–L34` | `GRID_H = 64` |
| `L35–L35` | `TOTAL_CELLS = GRID_W * GRID_H` |
| `L36–L36` | `CELL_SIZE_M = 100.0` |
| `L37–L37` | `DIAG_M = math.sqrt(2.0) * CELL_SIZE_M` |
| `L38–L38` | `TICK_MIN = 10.0` |
| `L40–L40` | `ROOT = pathlib.Path(__file__).resolve().parent.parent` |
| `L41–L41` | `DATA_DIR = ROOT / 'storage' / 'datasets' / 'blackout'` |
| `L42–L42` | `CLEAN_DIR = DATA_DIR / 'cleaned'` |
| `L43–L43` | `OUT_DIR = DATA_DIR / 'outputs'` |
| `L44–L44` | `MODELS_DIR = ROOT / 'storage' / 'models'` |
| `L46–L56` | `NEIGHBORS_8: List[Tuple[int, int, float, float, float]] = [(-1, 0, CELL_SIZE_M, 0.0, -1.0), (1, 0, CELL_SIZE_M, 0.0, 1.0), (0, -1, CELL_SIZE_M, -...` |
| `L58–L58` | `SOURCES = ['DRONE_A', 'DRONE_B', 'SAT_A', 'GROUND_A']` |
| `L59–L59` | `SOURCE_INDEX = {s: i for i, s in enumerate(SOURCES)}` |
| `L363–L376` | `TRANSITION_FEATURES = ['fuel_density', 'moisture', 'fuel_x_dry', 'slope_deg', 'slope_pos', 'wind_toward_ms', 'wind_pos'...` |
| `L676–L676` | `N_LIK_BINS = 10` |
| `L1238–L1259` | `CAL_HEAD_FEATURES = ['logit_p_burn', 'logit_p_aff', 'logit_p_n3', 'logit_p_n6', 'p_burn', 'p_aff', 'p_n3', 'p_n6', 'm...` |

## Function-by-Function AST Breakdown
### `cell_id_to_idx` (`L62–L63`, 2 lines)
```python
def cell_id_to_idx(cid: str) -> int
```
- **Purpose**: *(no docstring)*
- **Calls**: `int`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L63–L63` | `Return` | `return int(cid[1:])` |

### `idx_to_cell_id` (`L66–L67`, 2 lines)
```python
def idx_to_cell_id(idx: int) -> str
```
- **Purpose**: *(no docstring)*
- **Calls**: *(none)*

| Lines | AST Node | Opening Code |
|---|---|---|
| `L67–L67` | `Return` | `return f"C{idx:04d}"` |

### `sigmoid` (`L70–L71`, 2 lines)
```python
def sigmoid(z: np.ndarray) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `clip`, `exp`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L71–L71` | `Return` | `return 1.0 / (1.0 + np.exp(-np.clip(z, -35.0, 35.0)))` |

### `logit` (`L74–L76`, 3 lines)
```python
def logit(p: np.ndarray, eps: float = 1e-05) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `clip`, `log`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L75–L75` | `Assign` | `c = np.clip(p, eps, 1.0 - eps)` |
| `L76–L76` | `Return` | `return np.log(c / (1.0 - c))` |

### `roc_auc` (`L79–L98`, 20 lines)
```python
def roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `argsort`, `astype`, `empty_like`, `float`, `len`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L80–L80` | `Assign` | `y = y_true.astype(np.int64)` |
| `L81–L81` | `Assign` | `pos = y.sum()` |
| `L82–L82` | `Assign` | `neg = len(y) - pos` |
| `L83–L84` | `If` | `if pos == 0 or neg == 0:` |
| `L85–L85` | `Assign` | `order = np.argsort(y_prob, kind="mergesort")` |
| `L86–L86` | `Assign` | `ranks = np.empty_like(order, dtype=np.float64)` |
| `L87–L87` | `Assign` | `s_prob = y_prob[order]` |
| `L88–L88` | `Assign` | `i = 0` |
| `L89–L89` | `Assign` | `n = len(y)` |
| `L90–L96` | `While` | `while i < n:` |
| `L97–L97` | `Assign` | `sum_pos = ranks[y == 1].sum()` |
| `L98–L98` | `Return` | `return float((sum_pos - pos * (pos + 1) / 2.0) / (pos * neg))` |

### `pr_auc` (`L101–L113`, 13 lines)
```python
def pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `argsort`, `astype`, `concatenate`, `cumsum`, `float`, `int`, `maximum`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L102–L102` | `Assign` | `y = y_true.astype(np.int64)` |
| `L103–L103` | `Assign` | `pos = int(y.sum())` |
| `L104–L105` | `If` | `if pos == 0:` |
| `L106–L106` | `Assign` | `order = np.argsort(-y_prob, kind="mergesort")` |
| `L107–L107` | `Assign` | `y_s = y[order]` |
| `L108–L108` | `Assign` | `tp = np.cumsum(y_s)` |
| `L109–L109` | `Assign` | `fp = np.cumsum(1 - y_s)` |
| `L110–L110` | `Assign` | `prec = tp / np.maximum(tp + fp, 1)` |
| `L111–L111` | `Assign` | `rec = tp / pos` |
| `L112–L112` | `Assign` | `prev_rec = np.concatenate(([0.0], rec[:-1]))` |
| `L113–L113` | `Return` | `return float(np.sum((rec - prev_rec) * prec))` |

### `log_loss` (`L116–L118`, 3 lines)
```python
def log_loss(y_true: np.ndarray, y_prob: np.ndarray, eps: float = 1e-06) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `clip`, `float`, `log`, `mean`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L117–L117` | `Assign` | `p = np.clip(y_prob, eps, 1.0 - eps)` |
| `L118–L118` | `Return` | `return float(-np.mean(y_true * np.log(p) + (1.0 - y_true) * np.log(1.0 - p)))` |

### `brier_score` (`L121–L122`, 2 lines)
```python
def brier_score(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `float`, `mean`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L122–L122` | `Return` | `return float(np.mean((y_prob - y_true) ** 2))` |

### `ece_score` (`L125–L137`, 13 lines)
```python
def ece_score(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `abs`, `float`, `len`, `linspace`, `mean`, `range`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L126–L126` | `Assign` | `edges = np.linspace(0.0, 1.0, bins + 1)` |
| `L127–L127` | `Assign` | `total = len(y_true)` |
| `L128–L128` | `Assign` | `ece = 0.0` |
| `L129–L136` | `For` | `for b in range(bins):` |
| `L137–L137` | `Return` | `return float(ece)` |

### `best_f1_threshold` (`L140–L153`, 14 lines)
```python
def best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> Tuple[float, float]
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `float`, `int`, `linspace`, `round`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L141–L141` | `Assign` | `best_th = 0.5` |
| `L142–L142` | `Assign` | `best_f1 = 0.0` |
| `L143–L152` | `For` | `for th in np.linspace(0.05, 0.95, 37):` |
| `L153–L153` | `Return` | `return round(best_th, 4), float(best_f1)` |

### `metric_bundle` (`L156–L192`, 37 lines)
```python
def metric_bundle(y_true: np.ndarray, y_prob: np.ndarray, threshold: float | None = None) -> Dict[str, float]
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `best_f1_threshold`, `brier_score`, `clip`, `ece_score`, `float`, `int`, `len`, `log_loss`, `max`, `pr_auc`, `roc_auc`, `round`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L157–L157` | `Assign` | `y = y_true.astype(np.float64)` |
| `L158–L158` | `Assign` | `p = np.clip(y_prob.astype(np.float64), 0.0, 1.0)` |
| `L159–L168` | `If` | `if threshold is None:` |
| `L169–L169` | `Assign` | `pred = (p >= th).astype(np.int64)` |
| `L170–L170` | `Assign` | `tp = int(((pred == 1) & (y == 1)).sum())` |
| `L171–L171` | `Assign` | `fp = int(((pred == 1) & (y == 0)).sum())` |
| `L172–L172` | `Assign` | `fn = int(((pred == 0) & (y == 1)).sum())` |
| `L173–L173` | `Assign` | `tn = int(((pred == 0) & (y == 0)).sum())` |
| `L174–L192` | `Return` | `return {` |

### `calibration_curve_bins` (`L195–L210`, 16 lines)
```python
def calibration_curve_bins(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> List[Dict[str, float]]
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `float`, `int`, `linspace`, `mean`, `range`, `round`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L196–L196` | `Assign` | `edges = np.linspace(0.0, 1.0, bins + 1)` |
| `L197–L197` | `Assign` | `out = []` |
| `L198–L209` | `For` | `for b in range(bins):` |
| `L210–L210` | `Return` | `return out` |

### `clean_core_reference` (`L216–L282`, 67 lines)
```python
def clean_core_reference() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict]
```
- **Purpose**: *(no docstring)*
- **Calls**: `any`, `astype`, `copy`, `drop_duplicates`, `fillna`, `float`, `groupby`, `int`, `isna`, `len`, `map`, `median`, `mkdir`, `read_csv`, `reset_index`, `sort_values`, `sum`, `to_csv`, `where`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L217–L217` | `AnnAssign` | `stats: Dict[str, Dict] = {}` |
| `L220–L220` | `Assign` | `t_raw = pd.read_csv(DATA_DIR / "core_reference" / "terrain.csv")` |
| `L221–L221` | `Assign` | `n_raw = len(t_raw)` |
| `L222–L222` | `Assign` | `t_df = t_raw.drop_duplicates(subset=["cell_id"], keep="first").copy()` |
| `L223–L223` | `Assign` | `t_dups = n_raw - len(t_df)` |
| `L224–L224` | `Assign` | `t_df["idx"] = t_df["cell_id"].map(cell_id_to_idx)` |
| `L225–L225` | `Assign` | `t_df = t_df.sort_values("idx").reset_index(drop=True)` |
| `L226–L226` | `Assign` | `ft_mask = t_df["elevation_unit"] == "ft"` |
| `L227–L227` | `Assign` | `t_df["elev_m"] = np.where(ft_mask, t_df["elevation"] * 0.3048, t_df["elevation"])` |
| `L228–L228` | `Assign` | `fd_bad = (t_df["fuel_density"] < 0) \| (t_df["fuel_density"] > 1.0) \| t_df["fuel_density"].isna()` |
| `L229–L229` | `Assign` | `fm_bad = (t_df["fuel_moisture"] < 0) \| (t_df["fuel_moisture"] > 1.0) \| t_df["fuel_moisture"].isna()` |
| `L231–L235` | `For` | `for lc, grp in t_df.groupby("land_cover"):` |
| `L236–L236` | `Assign` | `t_df["burnable"] = (t_df["land_cover"] != "rock").astype(np.int64)` |
| `L238–L238` | `Assign` | `t_df.loc[t_df["burnable"] == 0, "fuel_density"] = 0.0` |
| `L239–L239` | `Assign` | `t_df["row"] = t_df["idx"] // GRID_W` |
| `L240–L240` | `Assign` | `t_df["col"] = t_df["idx"] % GRID_W` |
| `L241–L249` | `Assign` | `stats["terrain"] = {` |
| `L252–L252` | `Assign` | `w_raw = pd.read_csv(DATA_DIR / "core_reference" / "weather.csv")` |
| `L253–L253` | `Assign` | `wn_raw = len(w_raw)` |
| `L254–L254` | `Assign` | `w_df = w_raw.drop_duplicates(subset=["station_id", "hour"], keep="first").copy()` |
| `L255–L255` | `Assign` | `w_dups = wn_raw - len(w_df)` |
| `L256–L256` | `Assign` | `kmh_mask = w_df["speed_unit"] == "km/h"` |
| `L257–L257` | `Assign` | `w_df["wind_speed_ms"] = np.where(kmh_mask, w_df["wind_speed"] / 3.6, w_df["wind_speed"])` |
| `L258–L258` | `Assign` | `ws_na = w_df["wind_speed_ms"].isna() \| (w_df["wind_speed_ms"] < 0) \| (w_df["wind_speed_ms"] > 45.0)` |
| `L259–L259` | `Assign` | `hour_med = w_df.loc[~ws_na].groupby("hour")["wind_speed_ms"].median()` |
| `L260–L260` | `Assign` | `global_ws_med = float(w_df.loc[~ws_na, "wind_speed_ms"].median())` |
| `L261–L261` | `Assign` | `w_df.loc[ws_na, "wind_speed_ms"] = w_df.loc[ws_na, "hour"].map(hour_med).fillna(global_ws_med)` |
| `L262–L268` | `Assign` | `stats["weatherRef"] = {` |
| `L271–L271` | `Assign` | `res_df = pd.read_csv(DATA_DIR / "core_reference" / "resources.csv")` |
| `L273–L273` | `Expr` | `CLEAN_DIR.mkdir(parents=True, exist_ok=True)` |
| `L274–L276` | `Expr` | `t_df[["cell_id", "idx", "row", "col", "x_m", "y_m", "elev_m", "fuel_density", "fuel_moisture", "land_cover"...` |
| `L277–L279` | `Expr` | `w_df[["station_id", "hour", "x_m", "y_m", "wind_speed_ms", "wind_from_deg", "temp_c", "humidity_pct"]].to_csv(` |
| `L280–L280` | `Expr` | `res_df.to_csv(CLEAN_DIR / "resources.csv", index=False)` |
| `L282–L282` | `Return` | `return t_df, w_df, res_df, stats` |

### `clean_packets_all` (`L285–L357`, 73 lines)
```python
def clean_packets_all() -> Tuple[pd.DataFrame, pd.DataFrame, Dict]
```
- **Purpose**: *(no docstring)*
- **Calls**: `copy`, `drop_duplicates`, `float`, `int`, `isna`, `isnan`, `len`, `map`, `max`, `mean`, `read_csv`, `round`, `select`, `sum`, `to_numeric`, `where`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L286–L286` | `Assign` | `tp_raw = pd.read_csv(DATA_DIR / "thermal_packets.csv")` |
| `L287–L287` | `Assign` | `tp_n_raw = len(tp_raw)` |
| `L288–L288` | `Assign` | `tp = tp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()` |
| `L289–L289` | `Assign` | `tp_dups = tp_n_raw - len(tp)` |
| `L291–L291` | `Assign` | `tv_raw = pd.to_numeric(tp["thermal_value"], errors="coerce")` |
| `L292–L292` | `Assign` | `tp_na = tv_raw.isna()` |
| `L293–L293` | `Assign` | `tp_neg = (~tp_na) & (tv_raw < 0)` |
| `L294–L294` | `Assign` | `is_pct = tp["thermal_unit"] == "pct"` |
| `L295–L295` | `Assign` | `tv_frac = np.where(is_pct, tv_raw / 100.0, tv_raw)` |
| `L296–L296` | `Assign` | `tp_over = (~tp_na) & (~tp_neg) & (tv_frac > 1.0)` |
| `L297–L297` | `Assign` | `tp_valid = (~tp_na) & (~tp_neg) & (~tp_over)` |
| `L299–L299` | `Assign` | `tp["thermal_frac"] = np.where(tp_valid, tv_frac, np.nan)` |
| `L300–L300` | `Assign` | `tp["is_valid"] = tp_valid` |
| `L301–L305` | `Assign` | `tp["anomaly_reason"] = np.select(` |
| `L306–L306` | `Assign` | `tp["idx"] = tp["cell_id"].map(cell_id_to_idx)` |
| `L307–L307` | `Assign` | `tp["latency_steps"] = tp["available_step"] - tp["event_step"]` |
| `L309–L309` | `Assign` | `wp_raw = pd.read_csv(DATA_DIR / "weather_packets.csv")` |
| `L310–L310` | `Assign` | `wp_n_raw = len(wp_raw)` |
| `L311–L311` | `Assign` | `wp = wp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()` |
| `L312–L312` | `Assign` | `wp_dups = wp_n_raw - len(wp)` |
| `L314–L314` | `Assign` | `ws_raw = pd.to_numeric(wp["wind_speed"], errors="coerce")` |
| `L315–L315` | `Assign` | `ws_ms = np.where(wp["speed_unit"] == "km/h", ws_raw / 3.6, ws_raw)` |
| `L316–L316` | `Assign` | `ws_ok = (~np.isnan(ws_ms)) & (ws_ms >= 0.0) & (ws_ms <= 40.0)` |
| `L317–L317` | `Assign` | `wp["wind_speed_ms"] = np.where(ws_ok, ws_ms, np.nan)` |
| `L319–L319` | `Assign` | `wd_raw = pd.to_numeric(wp["wind_from_deg"], errors="coerce")` |
| `L320–L320` | `Assign` | `wd_ok = (~wd_raw.isna()) & (wd_raw >= 0.0) & (wd_raw <= 360.0)` |
| `L321–L321` | `Assign` | `wp["wind_from_deg_clean"] = np.where(wd_ok, wd_raw, np.nan)` |
| `L323–L323` | `Assign` | `tm_raw = pd.to_numeric(wp["temp_c"], errors="coerce")` |
| `L324–L324` | `Assign` | `tm_ok = (~tm_raw.isna()) & (tm_raw >= -20.0) & (tm_raw <= 60.0)` |
| `L325–L325` | `Assign` | `wp["temp_c_clean"] = np.where(tm_ok, tm_raw, np.nan)` |
| `L327–L327` | `Assign` | `hm_raw = pd.to_numeric(wp["humidity_pct"], errors="coerce")` |
| `L328–L328` | `Assign` | `hm_ok = (~hm_raw.isna()) & (hm_raw >= 0.0) & (hm_raw <= 100.0)` |
| `L329–L329` | `Assign` | `wp["humidity_pct_clean"] = np.where(hm_ok, hm_raw, np.nan)` |
| `L331–L331` | `Assign` | `wp["latency_steps"] = wp["available_step"] - wp["event_step"]` |
| `L333–L356` | `Assign` | `stats = {` |
| `L357–L357` | `Return` | `return tp, wp, stats` |

### `build_transition_features` (`L379–L406`, 28 lines)
```python
def build_transition_features(fuel_density: np.ndarray, moisture: np.ndarray, slope_deg: np.ndarray, wind_toward_ms: np.ndarray, distance_m: np.ndarray, moisture_median: float) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `clip`, `column_stack`, `isnan`, `maximum`, `where`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L387–L387` | `Assign` | `m_miss = np.isnan(moisture).astype(np.float64)` |
| `L388–L388` | `Assign` | `m = np.where(np.isnan(moisture), moisture_median, moisture)` |
| `L389–L389` | `Assign` | `dry = np.clip(1.0 - m, 0.0, 1.0)` |
| `L390–L390` | `Assign` | `slope_pos = np.maximum(slope_deg, 0.0)` |
| `L391–L391` | `Assign` | `wind_pos = np.maximum(wind_toward_ms, 0.0)` |
| `L392–L392` | `Assign` | `is_diag = (distance_m > 120.0).astype(np.float64)` |
| `L393–L406` | `Return` | `return np.column_stack([` |

### `fit_logistic_l2` (`L409–L454`, 46 lines)
```python
def fit_logistic_l2(X_tr: np.ndarray, y_tr: np.ndarray, X_va: np.ndarray, y_va: np.ndarray, l2_grid: List[float] = [0.0001, 0.001, 0.01, 0.05, 0.2, 1.0], lr: float = 0.2, steps: int = 800, class_weight: bool = False) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `copy`, `float`, `log`, `log_loss`, `max`, `mean`, `ones`, `range`, `sigmoid`, `sqrt`, `sum`, `where`, `zeros`, `zeros_like`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L419–L419` | `Assign` | `n, d = X_tr.shape` |
| `L420–L420` | `Assign` | `w_sample = np.ones(n, dtype=np.float64)` |
| `L421–L424` | `If` | `if class_weight:` |
| `L426–L426` | `Assign` | `best = None` |
| `L427–L453` | `For` | `for l2 in l2_grid:` |
| `L454–L454` | `Return` | `return best` |

### `fit_mlp_2layer` (`L457–L531`, 75 lines)
```python
def fit_mlp_2layer(X_tr: np.ndarray, y_tr: np.ndarray, X_va: np.ndarray, y_va: np.ndarray, hidden: int = 32, l2: float = 0.001, lr: float = 0.02, epochs: int = 160, batch_size: int = 512, seed: int = SEED) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `array`, `copy`, `default_rng`, `enumerate`, `float`, `len`, `log`, `log_loss`, `max`, `maximum`, `mean`, `normal`, `outer`, `permutation`, `range`, `sigmoid`, `sqrt`, `sum`, `zeros`, `zeros_like`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L469–L469` | `Assign` | `rng = np.random.default_rng(seed)` |
| `L470–L470` | `Assign` | `n, d = X_tr.shape` |
| `L471–L471` | `Assign` | `W1 = rng.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden))` |
| `L472–L472` | `Assign` | `b1 = np.zeros(hidden, dtype=np.float64)` |
| `L473–L473` | `Assign` | `W2 = rng.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden,))` |
| `L474–L474` | `Assign` | `b2 = math.log(max(y_tr.mean(), 1e-4) / max(1.0 - y_tr.mean(), 1e-4))` |
| `L476–L476` | `Assign` | `params = [W1, b1, W2, np.array([b2])]` |
| `L477–L477` | `Assign` | `ms = [np.zeros_like(p) for p in params]` |
| `L478–L478` | `Assign` | `vs = [np.zeros_like(p) for p in params]` |
| `L479–L479` | `Assign` | `t = 0` |
| `L480–L480` | `Assign` | `best_ll = float("inf")` |
| `L481–L481` | `Assign` | `best_state = None` |
| `L482–L482` | `Assign` | `patience = 0` |
| `L484–L522` | `For` | `for ep in range(epochs):` |
| `L524–L531` | `Return` | `return {` |

### `train_transition_model` (`L534–L654`, 121 lines)
```python
def train_transition_model() -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `abs`, `array`, `best_f1_threshold`, `build_transition_features`, `calibration_curve_bins`, `default_rng`, `drop_duplicates`, `dropna`, `fit_logistic_l2`, `fit_mlp_2layer`, `float`, `full_like`, `int`, `isin`, `isna`, `len`, `maximum`, `mean`, `median`, `metric_bundle`, `range`, `read_csv`, `reset_index`, `round`, `set`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L535–L535` | `Assign` | `raw = pd.read_csv(DATA_DIR / "core_reference" / "historical_transitions.csv")` |
| `L536–L536` | `Assign` | `n_raw = len(raw)` |
| `L537–L537` | `Assign` | `df = raw.drop_duplicates().reset_index(drop=True)` |
| `L538–L538` | `Assign` | `n_dups = n_raw - len(df)` |
| `L541–L541` | `Assign` | `rng = np.random.default_rng(SEED)` |
| `L542–L542` | `Assign` | `scenarios = np.array(sorted(df["scenario_id"].unique()))` |
| `L543–L543` | `Expr` | `rng.shuffle(scenarios)` |
| `L544–L544` | `Assign` | `n_sc = len(scenarios)` |
| `L545–L545` | `Assign` | `tr_sc = set(scenarios[: int(0.75 * n_sc)])` |
| `L546–L546` | `Assign` | `va_sc = set(scenarios[int(0.75 * n_sc) : int(0.875 * n_sc)])` |
| `L547–L547` | `Assign` | `te_sc = set(scenarios[int(0.875 * n_sc) :])` |
| `L549–L549` | `Assign` | `tr_df = df[df["scenario_id"].isin(tr_sc)].reset_index(drop=True)` |
| `L550–L550` | `Assign` | `va_df = df[df["scenario_id"].isin(va_sc)].reset_index(drop=True)` |
| `L551–L551` | `Assign` | `te_df = df[df["scenario_id"].isin(te_sc)].reset_index(drop=True)` |
| `L554–L554` | `Assign` | `moisture_median = float(tr_df["moisture"].dropna().median())` |
| `L555–L562` | `Assign` | `X_tr_raw = build_transition_features(` |
| `L563–L570` | `Assign` | `X_va_raw = build_transition_features(` |
| `L571–L578` | `Assign` | `X_te_raw = build_transition_features(` |
| `L579–L579` | `Assign` | `means = X_tr_raw.mean(axis=0)` |
| `L580–L580` | `Assign` | `stds = np.where(X_tr_raw.std(axis=0) < 1e-6, 1.0, X_tr_raw.std(axis=0))` |
| `L581–L581` | `Assign` | `X_tr = (X_tr_raw - means) / stds` |
| `L582–L582` | `Assign` | `X_va = (X_va_raw - means) / stds` |
| `L583–L583` | `Assign` | `X_te = (X_te_raw - means) / stds` |
| `L585–L585` | `Assign` | `y_tr = tr_df["ignited_next_step"].to_numpy(dtype=np.float64)` |
| `L586–L586` | `Assign` | `y_va = va_df["ignited_next_step"].to_numpy(dtype=np.float64)` |
| `L587–L587` | `Assign` | `y_te = te_df["ignited_next_step"].to_numpy(dtype=np.float64)` |
| `L590–L590` | `Assign` | `p_naive = np.full_like(y_te, y_tr.mean())` |
| `L591–L591` | `Assign` | `m_naive = metric_bundle(y_te, p_naive)` |
| `L594–L594` | `Assign` | `lr_fit = fit_logistic_l2(X_tr, y_tr, X_va, y_va, l2_grid=[1e-4, 1e-3, 5e-3, 1e-2, 0.05, 0.2], lr=0.1, steps...` |
| `L595–L595` | `Assign` | `p_lr_va = sigmoid(X_va @ lr_fit["w"] + lr_fit["b"])` |
| `L596–L596` | `Assign` | `p_lr_te = sigmoid(X_te @ lr_fit["w"] + lr_fit["b"])` |
| `L597–L597` | `Assign` | `th_lr, _ = best_f1_threshold(y_va, p_lr_va)` |
| `L598–L598` | `Assign` | `m_lr = metric_bundle(y_te, p_lr_te, threshold=th_lr)` |
| `L601–L601` | `Assign` | `mlp_fit = fit_mlp_2layer(X_tr, y_tr, X_va, y_va, hidden=32, l2=2e-3, lr=0.015, epochs=180, batch_size=256)` |
| `L602–L602` | `Assign` | `p_mlp_va = sigmoid(np.maximum(0.0, X_va @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])` |
| `L603–L603` | `Assign` | `p_mlp_te = sigmoid(np.maximum(0.0, X_te @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])` |
| `L604–L604` | `Assign` | `th_mlp, _ = best_f1_threshold(y_va, p_mlp_va)` |
| `L605–L605` | `Assign` | `m_mlp = metric_bundle(y_te, p_mlp_te, threshold=th_mlp)` |
| `L607–L607` | `Assign` | `winner = "mlp_2layer" if mlp_fit["valLogLoss"] < lr_fit["valLogLoss"] else "logistic_l2"` |
| `L608–L608` | `Assign` | `winner_p_te = p_mlp_te if winner == "mlp_2layer" else p_lr_te` |
| `L610–L616` | `Assign` | `feat_imp = sorted(` |
| `L618–L654` | `Return` | `return {` |

### `predict_transition_prob` (`L657–L670`, 14 lines)
```python
def predict_transition_prob(model: Dict, fuel_d: np.ndarray, moist: np.ndarray, slope_deg: np.ndarray, wind_toward: np.ndarray, dist_m: np.ndarray) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `array`, `build_transition_features`, `maximum`, `sigmoid`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L658–L658` | `Assign` | `prep = model["preprocessing"]` |
| `L659–L659` | `Assign` | `X = build_transition_features(fuel_d, moist, slope_deg, wind_toward, dist_m, prep["moistureMedian"])` |
| `L660–L660` | `Assign` | `means = np.array(prep["means"], dtype=np.float64)` |
| `L661–L661` | `Assign` | `stds = np.array(prep["stds"], dtype=np.float64)` |
| `L662–L662` | `Assign` | `Xs = (X - means) / stds` |
| `L663–L668` | `If` | `if model["winner"] == "mlp_2layer":` |
| `L669–L669` | `Assign` | `m = model["logistic"]` |
| `L670–L670` | `Return` | `return sigmoid(Xs @ np.array(m["weights"], dtype=np.float64) + m["bias"])` |

### `fit_observation_model` (`L679–L735`, 57 lines)
```python
def fit_observation_model(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]], exclude_cutoff: int | None = None) -> Dict
```
- **Purpose**: Fits smoothed 3-state (0=UNBURNED, 1=BURNED, 2=BURNING) observation likelihood histograms per sensor source strictly from CAL01 packets where event_step is a labeled cutoff. Uses Laplace/Dirichlet smoothing so outlier false-positives never collapse likelihood to 0.
- **Calls**: `append`, `float`, `full`, `int`, `isin`, `keys`, `len`, `log`, `mean`, `min`, `round`, `sorted`, `sum`, `to_numpy`, `zip`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L685–L685` | `Assign` | `cutoffs = sorted([c for c in truth_map.keys() if c != exclude_cutoff])` |
| `L686–L686` | `Assign` | `sub = tp_cal[tp_cal["is_valid"] & tp_cal["event_step"].isin(cutoffs)]` |
| `L689–L689` | `Assign` | `alpha = 1.5` |
| `L690–L690` | `AnnAssign` | `per_source: Dict[str, Dict] = {}` |
| `L691–L691` | `AnnAssign` | `summary: Dict[str, Dict] = {}` |
| `L693–L728` | `For` | `for src in SOURCES:` |
| `L730–L735` | `Return` | `return {` |

### `eval_observation_model_loco` (`L738–L759`, 22 lines)
```python
def eval_observation_model_loco(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]]) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `array`, `exp`, `fit_observation_model`, `float`, `int`, `keys`, `log`, `max`, `metric_bundle`, `min`, `sorted`, `to_numpy`, `zip`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L739–L739` | `Assign` | `y_all, p_all, p_naive_all = [], [], []` |
| `L740–L755` | `For` | `for cut in sorted(truth_map.keys()):` |
| `L756–L759` | `Return` | `return {` |

### `circular_median_deg` (`L765–L775`, 11 lines)
```python
def circular_median_deg(angles_deg: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `atan2`, `cos`, `degrees`, `float`, `len`, `mean`, `median`, `radians`, `sin`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L766–L767` | `If` | `if len(angles_deg) == 0:` |
| `L768–L768` | `Assign` | `rad = np.radians(angles_deg)` |
| `L769–L769` | `Assign` | `sx = np.sin(rad).mean()` |
| `L770–L770` | `Assign` | `cy = np.cos(rad).mean()` |
| `L771–L771` | `Assign` | `mean_ang = math.degrees(math.atan2(sx, cy)) % 360.0` |
| `L773–L773` | `Assign` | `diffs = ((angles_deg - mean_ang + 540.0) % 360.0) - 180.0` |
| `L774–L774` | `Assign` | `med_diff = float(np.median(diffs))` |
| `L775–L775` | `Return` | `return (mean_ang + med_diff) % 360.0` |

### `circular_dispersion` (`L778–L783`, 6 lines)
```python
def circular_dispersion(angles_deg: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `cos`, `float`, `hypot`, `len`, `mean`, `radians`, `round`, `sin`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L779–L780` | `If` | `if len(angles_deg) <= 1:` |
| `L781–L781` | `Assign` | `rad = np.radians(angles_deg)` |
| `L782–L782` | `Assign` | `r = math.hypot(float(np.sin(rad).mean()), float(np.cos(rad).mean()))` |
| `L783–L783` | `Return` | `return round(float(1.0 - r), 4)` |

### `reconstruct_weather_timeline` (`L786–L893`, 108 lines)
```python
def reconstruct_weather_timeline(wp_sc: pd.DataFrame, w_ref: pd.DataFrame, cutoff_step: int, max_step: int) -> Tuple[List[Dict], Dict]
```
- **Purpose**: Strictly causal weather timeline reconstruction! Uses ONLY packets where available_step <= cutoff_step AND event_step <= cutoff_step. Future steps (t > cutoff_step) persist last robustly estimated wind (zero peeking).
- **Calls**: `abs`, `append`, `circular_dispersion`, `circular_median_deg`, `concat`, `dropna`, `float`, `get`, `groupby`, `int`, `len`, `max`, `median`, `min`, `range`, `round`, `to_numpy`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L797–L797` | `Assign` | `causal = wp_sc[(wp_sc["available_step"] <= cutoff_step) & (wp_sc["event_step"] <= cutoff_step)]` |
| `L799–L799` | `Assign` | `ref_by_hr = {}` |
| `L800–L806` | `For` | `for hr, grp in w_ref.groupby("hour"):` |
| `L809–L809` | `Assign` | `by_step = {}` |
| `L810–L811` | `For` | `for ev, grp in causal.groupby("event_step"):` |
| `L813–L813` | `AnnAssign` | `timeline: List[Dict] = []` |
| `L814–L814` | `Assign` | `last_ws = ref_by_hr[0]["ws"]` |
| `L815–L815` | `Assign` | `last_wd = ref_by_hr[0]["wd"]` |
| `L816–L816` | `Assign` | `last_temp = ref_by_hr[0]["temp"]` |
| `L817–L817` | `Assign` | `last_rh = ref_by_hr[0]["rh"]` |
| `L818–L818` | `Assign` | `obs_steps = 0` |
| `L819–L819` | `Assign` | `fallback_steps = 0` |
| `L820–L820` | `AnnAssign` | `wd_shifts: List[Dict] = []` |
| `L822–L884` | `For` | `for t in range(max_step + 1):` |
| `L886–L892` | `Assign` | `meta = {` |
| `L893–L893` | `Return` | `return timeline, meta` |

### `precompute_neighbor_geometry` (`L896–L941`, 46 lines)
```python
def precompute_neighbor_geometry(terrain_df: pd.DataFrame) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `arange`, `arctan2`, `astype`, `degrees`, `list`, `meshgrid`, `to_numpy`, `zip`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L897–L897` | `Assign` | `elev = terrain_df["elev_m"].to_numpy(dtype=np.float64)` |
| `L898–L898` | `Assign` | `fd = terrain_df["fuel_density"].to_numpy(dtype=np.float64)` |
| `L899–L899` | `Assign` | `fm = terrain_df["fuel_moisture"].to_numpy(dtype=np.float64)` |
| `L900–L900` | `Assign` | `burnable = terrain_df["burnable"].to_numpy(dtype=np.int64)` |
| `L903–L903` | `Assign` | `src_idx_list = []` |
| `L904–L904` | `Assign` | `dst_idx_list = []` |
| `L905–L905` | `Assign` | `slope_list = []` |
| `L906–L906` | `Assign` | `ux_list = []` |
| `L907–L907` | `Assign` | `uy_list = []` |
| `L908–L908` | `Assign` | `dist_list = []` |
| `L909–L909` | `Assign` | `fd_list = []` |
| `L910–L910` | `Assign` | `fm_list = []` |
| `L912–L933` | `For` | `for dr, dc, dist_m, ux, uy in NEIGHBORS_8:` |
| `L935–L941` | `Return` | `return {` |

### `compute_edge_ignition_probs` (`L944–L968`, 25 lines)
```python
def compute_edge_ignition_probs(geom: Dict, trans_model: Dict, wind_speed_ms: float, wind_from_deg: float, spread_scale: float = 1.0, moisture_shift: float = 0.0) -> List[Tuple[np.ndarray, np.ndarray, np.ndarray]]
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `clip`, `cos`, `full`, `len`, `power`, `predict_transition_prob`, `radians`, `sin`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L954–L954` | `Assign` | `th = math.radians(wind_from_deg)` |
| `L955–L955` | `Assign` | `wx = -math.sin(th) * wind_speed_ms` |
| `L956–L956` | `Assign` | `wy = -math.cos(th) * wind_speed_ms` |
| `L958–L958` | `Assign` | `out = []` |
| `L959–L967` | `For` | `for src, dst, slope_deg, ux, uy, dist_m, fd_dst, fm_dst in geom["edges"]:` |
| `L968–L968` | `Return` | `return out` |

### `run_causal_hmm_filter` (`L971–L1200`, 230 lines)
```python
def run_causal_hmm_filter(geom: Dict, trans_model: Dict, obs_model: Dict, tp_sc: pd.DataFrame, wp_sc: pd.DataFrame, w_ref: pd.DataFrame, cutoff_step: int, burn_duration_k: int = 5, spread_scale: float = 1.0, obs_weight: float = 1.0, initial_cell_idx: int = 2015, use_sensors: bool = True) -> Dict
```
- **Purpose**: Causal semi-Markov 3-state Bayesian-ML filter (with age buckets 1..K for burning):   States: U (unburned), B[0..K-1] (burning age 1..K), R (burned) Only packets with available_step <= cutoff_step AND event_step <= cutoff_step are used.
- **Calls**: `add`, `append`, `assimilate_step`, `astype`, `at`, `clip`, `compute_edge_ignition_probs`, `copy`, `exp`, `float`, `fromiter`, `full`, `int`, `isnan`, `items`, `len`, `log`, `log2`, `max`, `maximum`, `min`, `propagate_step`, `range`, `reconstruct_weather_timeline`, `set`
- **Nested functions**: `assimilate_step`, `propagate_step`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L990–L990` | `Assign` | `weather_tl, weather_meta = reconstruct_weather_timeline(wp_sc, w_ref, cutoff_step, cutoff_step + 6)` |
| `L991–L991` | `Assign` | `burnable = geom["burnable"]` |
| `L994–L994` | `Assign` | `tp_causal = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step)]` |
| `L995–L995` | `Assign` | `tp_valid = tp_causal[tp_causal["is_valid"]]` |
| `L998–L998` | `AnnAssign` | `obs_by_step: Dict[int, List[Tuple[int, str, float, float]]] = {}` |
| `L999–L999` | `Assign` | `cell_obs_count = np.zeros(TOTAL_CELLS, dtype=np.int64)` |
| `L1000–L1000` | `Assign` | `cell_last_obs_step = np.full(TOTAL_CELLS, -1, dtype=np.int64)` |
| `L1001–L1001` | `Assign` | `cell_last_obs_val = np.full(TOTAL_CELLS, np.nan, dtype=np.float64)` |
| `L1002–L1002` | `Assign` | `cell_recent_sum = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1003–L1003` | `Assign` | `cell_recent_max = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1004–L1004` | `Assign` | `cell_recent_cnt = np.zeros(TOTAL_CELLS, dtype=np.int64)` |
| `L1005–L1005` | `Assign` | `cell_conflict = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1006–L1006` | `Assign` | `cell_obs_logodds_burning = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1009–L1009` | `AnnAssign` | `cell_step_vals: Dict[Tuple[int, int], List[float]] = {}` |
| `L1010–L1030` | `For` | `for ev, cidx, src, val, qh in zip(` |
| `L1032–L1032` | `Assign` | `conflict_groups = 0` |
| `L1033–L1039` | `For` | `for (c_i, ev_i), vals in cell_step_vals.items():` |
| `L1042–L1042` | `Assign` | `pU = np.where(burnable == 1, 1.0, 0.0)` |
| `L1043–L1043` | `Assign` | `pB = np.zeros((burn_duration_k, TOTAL_CELLS), dtype=np.float64)` |
| `L1044–L1044` | `Assign` | `pR = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1045–L1045` | `Assign` | `pU[initial_cell_idx] = 0.0` |
| `L1046–L1046` | `Assign` | `pB[0, initial_cell_idx] = 1.0` |
| `L1048–L1088` | `FunctionDef` | `def assimilate_step(t: int):` |
| `L1090–L1111` | `FunctionDef` | `def propagate_step(t_next: int):` |
| `L1114–L1114` | `Expr` | `assimilate_step(0)` |
| `L1115–L1117` | `For` | `for t in range(1, cutoff_step + 1):` |
| `L1120–L1120` | `Assign` | `p_burning_now = np.where(burnable == 1, np.clip(pB.sum(axis=0), 0.0, 1.0), 0.0)` |
| `L1121–L1121` | `Assign` | `p_affected_now = np.where(burnable == 1, np.clip(1.0 - pU, 0.0, 1.0), 0.0)` |
| `L1122–L1122` | `Assign` | `pU_cut = pU.copy()` |
| `L1129–L1129` | `Assign` | `pU_stay = pU_cut.copy()` |
| `L1130–L1130` | `Assign` | `p_new_3 = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1131–L1131` | `Assign` | `p_new_6 = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1132–L1155` | `For` | `for h in range(1, 7):` |
| `L1158–L1158` | `Assign` | `p_new_6 = np.maximum(p_new_6, p_new_3)` |
| `L1159–L1159` | `Assign` | `p_affected_now = np.maximum(p_affected_now, p_burning_now)` |
| `L1162–L1166` | `Assign` | `staleness = np.where(` |
| `L1167–L1167` | `Assign` | `entropy_b = -(p_burning_now * np.log2(np.clip(p_burning_now, 1e-6, 1.0)) + (1.0 - p_burning_now) * np.log2(...` |
| `L1168–L1168` | `Assign` | `entropy_a = -(p_affected_now * np.log2(np.clip(p_affected_now, 1e-6, 1.0)) + (1.0 - p_affected_now) * np.lo...` |
| `L1169–L1173` | `Assign` | `uncertainty = np.where(` |
| `L1175–L1175` | `Assign` | `recent_mean = np.where(cell_recent_cnt > 0, cell_recent_sum / np.maximum(cell_recent_cnt, 1), 0.0)` |
| `L1176–L1176` | `Assign` | `blackout_cells = int(((burnable == 1) & (staleness >= 0.75)).sum())` |
| `L1178–L1200` | `Return` | `return {` |

### `make_naive_latest_baseline` (`L1203–L1232`, 30 lines)
```python
def make_naive_latest_baseline(tp_sc: pd.DataFrame, geom: Dict, cutoff_step: int) -> Dict[str, np.ndarray]
```
- **Purpose**: Naive uncalibrated baseline (NO deduplication weighting, NO transition model, NO HMM): Simply uses the latest valid thermal observation within last 6 steps as burning probability.
- **Calls**: `astype`, `float`, `full`, `int`, `max`, `maximum`, `to_numpy`, `where`, `zeros`, `zip`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1208–L1208` | `Assign` | `sub = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step) & tp_sc["is_val...` |
| `L1209–L1209` | `Assign` | `burnable = geom["burnable"]` |
| `L1210–L1210` | `Assign` | `pb = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1211–L1211` | `Assign` | `pa = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1212–L1212` | `Assign` | `last_ev = np.full(TOTAL_CELLS, -1, dtype=np.int64)` |
| `L1213–L1220` | `For` | `for ev, cidx, val in zip(sub["event_step"].to_numpy(), sub["idx"].to_numpy(), sub["thermal_frac"].to_numpy()):` |
| `L1222–L1222` | `Assign` | `pb = np.where(burnable == 1, pb, 0.0)` |
| `L1223–L1223` | `Assign` | `pa = np.where(burnable == 1, np.maximum(pa, pb), 0.0)` |
| `L1224–L1224` | `Assign` | `p3 = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1225–L1225` | `Assign` | `p6 = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1226–L1226` | `Assign` | `hot = (pb >= 0.55).astype(np.float64)` |
| `L1227–L1229` | `For` | `for src, dst, _, _, _, _, _, _ in geom["edges"]:` |
| `L1230–L1230` | `Assign` | `p3 = np.where((burnable == 1) & (pa < 0.5), p3, 0.0)` |
| `L1231–L1231` | `Assign` | `p6 = np.where((burnable == 1) & (pa < 0.5), p6, 0.0)` |
| `L1232–L1232` | `Return` | `return {"p_burning_now": pb, "p_affected_now": pa, "p_new_affected_3": p3, "p_new_affected_6": p6}` |

### `build_head_features` (`L1262–L1299`, 38 lines)
```python
def build_head_features(res: Dict, geom: Dict, cutoff_step: int) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `at`, `clip`, `column_stack`, `full`, `logit`, `maximum`, `zeros`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1263–L1263` | `Assign` | `pb = res["p_burning_now"]` |
| `L1264–L1264` | `Assign` | `pa = res["p_affected_now"]` |
| `L1265–L1265` | `Assign` | `n3 = res["p_new_affected_3"]` |
| `L1266–L1266` | `Assign` | `n6 = res["p_new_affected_6"]` |
| `L1267–L1267` | `Assign` | `max_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1268–L1268` | `Assign` | `sum_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1269–L1269` | `Assign` | `cnt_nb = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1270–L1270` | `Assign` | `max_nb_a = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L1271–L1275` | `For` | `for src, dst, _, _, _, _, _, _ in geom["edges"]:` |
| `L1276–L1276` | `Assign` | `mean_nb_b = sum_nb_b / np.maximum(cnt_nb, 1.0)` |
| `L1277–L1277` | `Assign` | `ws = res["weatherTimeline"][cutoff_step]["windSpeedMs"]` |
| `L1278–L1299` | `Return` | `return np.column_stack([` |

### `optimize_containment_plan` (`L1305–L1397`, 93 lines)
```python
def optimize_containment_plan(res: Dict, geom: Dict, res_df: pd.DataFrame, strategy: str = 'UNCERTAINTY_AWARE') -> Dict
```
- **Purpose**: Assigns the exact 6 operational units (U1..U6) from core_reference/resources.csv obeying start_cell, speed_m_per_min, capacity_cells, cooldown_min. Each unit receives a contiguous-prioritized target list up to capacity_cells.
- **Calls**: `append`, `arange`, `argmax`, `cell_id_to_idx`, `float`, `hypot`, `idx_to_cell_id`, `int`, `iterrows`, `len`, `maximum`, `range`, `round`, `str`, `where`, `zeros`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1316–L1316` | `Assign` | `burnable = geom["burnable"]` |
| `L1317–L1317` | `Assign` | `pb = res["p_burning_now"]` |
| `L1318–L1318` | `Assign` | `n3 = res["p_new_affected_3"]` |
| `L1319–L1319` | `Assign` | `n6 = res["p_new_affected_6"]` |
| `L1320–L1320` | `Assign` | `unc = res["uncertainty"]` |
| `L1321–L1321` | `Assign` | `fd = geom["fd"]` |
| `L1322–L1322` | `Assign` | `obs_max = res["recent_obs_max"]` |
| `L1324–L1333` | `If` | `if strategy == "UNCERTAINTY_AWARE":` |
| `L1335–L1335` | `Assign` | `claimed = np.zeros(TOTAL_CELLS, dtype=bool)` |
| `L1336–L1336` | `Assign` | `assignments = []` |
| `L1337–L1337` | `Assign` | `total_exp_saved_6 = 0.0` |
| `L1338–L1338` | `Assign` | `total_exp_active = 0.0` |
| `L1339–L1339` | `Assign` | `total_cells_assigned = 0` |
| `L1341–L1389` | `For` | `for _, u in res_df.iterrows():` |
| `L1391–L1397` | `Return` | `return {` |

### `main` (`L1400–L1759`, 360 lines)
```python
def main()
```
- **Purpose**: *(no docstring)*
- **Calls**: `DataFrame`, `append`, `apply_final_heads`, `array`, `bool`, `build_head_features`, `calibration_curve_bins`, `clean_core_reference`, `clean_packets_all`, `clip`, `concatenate`, `copy`, `dump`, `eval_observation_model_loco`, `fit_logistic_l2`, `fit_observation_model`, `float`, `gmtime`, `head_X_fn`, `idx_to_cell_id`, `int`, `len`, `log_loss`, `make_naive_latest_baseline`, `map`
- **Nested functions**: `apply_final_heads`, `head_X_fn`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1401–L1401` | `Assign` | `t0 = time.time()` |
| `L1402–L1402` | `Expr` | `print("=== THE BLACKOUT: Real Offline ML Training & Evaluation ===")` |
| `L1405–L1405` | `Assign` | `terrain_df, weather_ref_df, res_df, core_stats = clean_core_reference()` |
| `L1406–L1406` | `Assign` | `tp_df, wp_df, pkt_stats = clean_packets_all()` |
| `L1407–L1407` | `Assign` | `geom = precompute_neighbor_geometry(terrain_df)` |
| `L1408–L1408` | `Expr` | `print(f"[Stage 0] Terrain={core_stats['terrain']['cleanRows']} (dups={core_stats['terrain']['duplicatesDrop...` |
| `L1409–L1409` | `Expr` | `print(f"[Stage 0] Thermal={pkt_stats['thermal']['validRows']} valid / {pkt_stats['thermal']['rawRows']} raw...` |
| `L1410–L1410` | `Expr` | `print(f"[Stage 0] Weather={pkt_stats['weather']['uniqueRows']} unique / {pkt_stats['weather']['rawRows']} r...` |
| `L1413–L1413` | `Assign` | `trans_model = train_transition_model()` |
| `L1414–L1419` | `Expr` | `print(` |
| `L1422–L1422` | `Assign` | `truth_df = pd.read_csv(DATA_DIR / "calibration_truth.csv")` |
| `L1423–L1423` | `Assign` | `truth_df["idx"] = truth_df["cell_id"].map(cell_id_to_idx)` |
| `L1424–L1424` | `AnnAssign` | `truth_map: Dict[int, Dict[str, np.ndarray]] = {}` |
| `L1425–L1425` | `Assign` | `cutoffs = sorted(int(c) for c in truth_df["cutoff_step"].unique())` |
| `L1426–L1434` | `For` | `for cut in cutoffs:` |
| `L1436–L1436` | `Assign` | `tp_cal = tp_df[tp_df["scenario_id"] == "CAL01"].reset_index(drop=True)` |
| `L1437–L1437` | `Assign` | `wp_cal = wp_df[wp_df["scenario_id"] == "CAL01"].reset_index(drop=True)` |
| `L1440–L1440` | `Assign` | `obs_loco = eval_observation_model_loco(tp_cal, truth_map)` |
| `L1441–L1441` | `Assign` | `obs_model_full = fit_observation_model(tp_cal, truth_map)` |
| `L1442–L1445` | `Expr` | `print(` |
| `L1448–L1448` | `Expr` | `print("[Stage 3] Grid-tuning causal semi-Markov HMM filter on CAL01...")` |
| `L1449–L1449` | `Assign` | `best_cfg = None` |
| `L1450–L1450` | `Assign` | `best_score = float("inf")` |
| `L1451–L1451` | `Assign` | `grid_results = []` |
| `L1452–L1474` | `For` | `for k in [3, 4, 5, 6]:` |
| `L1475–L1475` | `Expr` | `print(f"[Stage 3] Best HMM config: {best_cfg} weightedLogLoss={best_score:.5f}")` |
| `L1479–L1479` | `AnnAssign` | `hmm_cache: Dict[int, Dict] = {}` |
| `L1480–L1480` | `AnnAssign` | `phys_only_cache: Dict[int, Dict] = {}` |
| `L1481–L1481` | `AnnAssign` | `naive_cache: Dict[int, Dict] = {}` |
| `L1482–L1482` | `AnnAssign` | `head_X: Dict[int, np.ndarray] = {}` |
| `L1484–L1503` | `For` | `for cut in cutoffs:` |
| `L1506–L1511` | `Assign` | `targets = [` |
| `L1513–L1513` | `AnnAssign` | `cal_heads: Dict[str, Dict] = {}` |
| `L1514–L1514` | `AnnAssign` | `eval_summary: Dict[str, Dict] = {}` |
| `L1515–L1515` | `AnnAssign` | `per_cutoff_eval: List[Dict] = []` |
| `L1517–L1517` | `Assign` | `burnable_mask = geom["burnable"] == 1` |
| `L1518–L1601` | `For` | `for t_name, t_key, p_key in targets:` |
| `L1603–L1620` | `FunctionDef` | `def apply_final_heads(res: Dict, cut: int) -> Dict[str, np.ndarray]:` |
| `L1622–L1623` | `FunctionDef` | `def head_X_fn(res: Dict, cut: int) -> np.ndarray:` |
| `L1626–L1626` | `Expr` | `OUT_DIR.mkdir(parents=True, exist_ok=True)` |
| `L1627–L1627` | `Assign` | `containment_compare = []` |
| `L1628–L1628` | `Assign` | `scenario_summaries = {}` |
| `L1630–L1690` | `For` | `for sc in ["CAL01", "BLIND01", "BLIND02"]:` |
| `L1693–L1708` | `Expr` | `pd.DataFrame([` |
| `L1711–L1712` | `With` | `with open(OUT_DIR / "containment_plans.json", "w") as fp:` |
| `L1714–L1714` | `Assign` | `duration = round(time.time() - t0, 2)` |
| `L1717–L1717` | `Expr` | `MODELS_DIR.mkdir(parents=True, exist_ok=True)` |
| `L1718–L1750` | `Assign` | `artifact = {` |
| `L1751–L1751` | `Assign` | `model_path = MODELS_DIR / "blackout_models_v1.json"` |
| `L1752–L1753` | `With` | `with open(model_path, "w") as fp:` |
| `L1755–L1755` | `Assign` | `report_path = OUT_DIR / "blackout_training_report.json"` |
| `L1756–L1757` | `With` | `with open(report_path, "w") as fp:` |
| `L1759–L1759` | `Expr` | `print(f"[Done] Saved {model_path.name} ({model_path.stat().st_size / 1024:.1f} KB) in {duration:.2f}s")` |

## Complete Numbered Source Reference (Line-by-Line)
```python
   1 | #!/usr/bin/env python3
   2 | """
   3 | THE BLACKOUT (PS1) — Real Offline ML Training, Causal Assimilation & Evaluation Pipeline.
   4 | 
   5 | Pure NumPy/Pandas (no external ML packages required, deterministic seed).
   6 | Zero mock/synthetic placeholder data: trained strictly on the supplied dataset:
   7 |   - core_reference/historical_transitions.csv (12,000 unique transitions)
   8 |   - core_reference/terrain.csv                (4,096 unique 64x64 cells, 100 m res)
   9 |   - core_reference/weather.csv                (1,536 unique station-hour baselines)
  10 |   - core_reference/resources.csv              (6 operational units U1..U6)
  11 |   - thermal_packets.csv                       (59,179 unique packets; gated by available_step <= cutoff)
  12 |   - weather_packets.csv                       (3,916 unique packets; gated by available_step <= cutoff)
  13 |   - calibration_truth.csv                     (CAL01 ground truth at cutoffs 18,30,42,54,66)
  14 | 
  15 | Outputs (all reproducible, offline):
  16 |   - storage/models/blackout_models_v1.json           (compact artifact for native TS offline inference)
  17 |   - storage/datasets/blackout/cleaned/               (hygiene-cleaned terrain, weather_ref, resources)
  18 |   - storage/datasets/blackout/outputs/               (BLIND01/02 forecasts, CAL01 CV eval, containment plans, report.json)
  19 | """
  20 | 
  21 | from __future__ import annotations
  22 | 
  23 | import json
  24 | import math
  25 | import pathlib
  26 | import time
  27 | from typing import Dict, List, Tuple
  28 | 
  29 | import numpy as np
  30 | import pandas as pd
  31 | 
  32 | SEED = 42
  33 | GRID_W = 64
  34 | GRID_H = 64
  35 | TOTAL_CELLS = GRID_W * GRID_H
  36 | CELL_SIZE_M = 100.0
  37 | DIAG_M = math.sqrt(2.0) * CELL_SIZE_M
  38 | TICK_MIN = 10.0
  39 | 
  40 | ROOT = pathlib.Path(__file__).resolve().parent.parent
  41 | DATA_DIR = ROOT / "storage" / "datasets" / "blackout"
  42 | CLEAN_DIR = DATA_DIR / "cleaned"
  43 | OUT_DIR = DATA_DIR / "outputs"
  44 | MODELS_DIR = ROOT / "storage" / "models"
  45 | 
  46 | NEIGHBORS_8: List[Tuple[int, int, float, float, float]] = [
  47 |     # (dr, dc, dist_m, ux_from_src_to_dst, uy_from_src_to_dst)
  48 |     (-1, 0, CELL_SIZE_M, 0.0, -1.0),
  49 |     (1, 0, CELL_SIZE_M, 0.0, 1.0),
  50 |     (0, -1, CELL_SIZE_M, -1.0, 0.0),
  51 |     (0, 1, CELL_SIZE_M, 1.0, 0.0),
  52 |     (-1, -1, DIAG_M, -1.0 / math.sqrt(2.0), -1.0 / math.sqrt(2.0)),
  53 |     (-1, 1, DIAG_M, 1.0 / math.sqrt(2.0), -1.0 / math.sqrt(2.0)),
  54 |     (1, -1, DIAG_M, -1.0 / math.sqrt(2.0), 1.0 / math.sqrt(2.0)),
  55 |     (1, 1, DIAG_M, 1.0 / math.sqrt(2.0), 1.0 / math.sqrt(2.0)),
  56 | ]
  57 | 
  58 | SOURCES = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"]
  59 | SOURCE_INDEX = {s: i for i, s in enumerate(SOURCES)}
  60 | 
  61 | 
  62 | def cell_id_to_idx(cid: str) -> int:
  63 |     return int(cid[1:])
  64 | 
  65 | 
  66 | def idx_to_cell_id(idx: int) -> str:
  67 |     return f"C{idx:04d}"
  68 | 
  69 | 
  70 | def sigmoid(z: np.ndarray) -> np.ndarray:
  71 |     return 1.0 / (1.0 + np.exp(-np.clip(z, -35.0, 35.0)))
  72 | 
  73 | 
  74 | def logit(p: np.ndarray, eps: float = 1e-5) -> np.ndarray:
  75 |     c = np.clip(p, eps, 1.0 - eps)
  76 |     return np.log(c / (1.0 - c))
  77 | 
  78 | 
  79 | def roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
  80 |     y = y_true.astype(np.int64)
  81 |     pos = y.sum()
  82 |     neg = len(y) - pos
  83 |     if pos == 0 or neg == 0:
  84 |         return 0.5
  85 |     order = np.argsort(y_prob, kind="mergesort")
  86 |     ranks = np.empty_like(order, dtype=np.float64)
  87 |     s_prob = y_prob[order]
  88 |     i = 0
  89 |     n = len(y)
  90 |     while i < n:
  91 |         j = i
  92 |         while j + 1 < n and s_prob[j + 1] == s_prob[i]:
  93 |             j += 1
  94 |         avg_rank = 0.5 * (i + j) + 1.0
  95 |         ranks[order[i : j + 1]] = avg_rank
  96 |         i = j + 1
  97 |     sum_pos = ranks[y == 1].sum()
  98 |     return float((sum_pos - pos * (pos + 1) / 2.0) / (pos * neg))
  99 | 
 100 | 
 101 | def pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
 102 |     y = y_true.astype(np.int64)
 103 |     pos = int(y.sum())
 104 |     if pos == 0:
 105 |         return 0.0
 106 |     order = np.argsort(-y_prob, kind="mergesort")
 107 |     y_s = y[order]
 108 |     tp = np.cumsum(y_s)
 109 |     fp = np.cumsum(1 - y_s)
 110 |     prec = tp / np.maximum(tp + fp, 1)
 111 |     rec = tp / pos
 112 |     prev_rec = np.concatenate(([0.0], rec[:-1]))
 113 |     return float(np.sum((rec - prev_rec) * prec))
 114 | 
 115 | 
 116 | def log_loss(y_true: np.ndarray, y_prob: np.ndarray, eps: float = 1e-6) -> float:
 117 |     p = np.clip(y_prob, eps, 1.0 - eps)
 118 |     return float(-np.mean(y_true * np.log(p) + (1.0 - y_true) * np.log(1.0 - p)))
 119 | 
 120 | 
 121 | def brier_score(y_true: np.ndarray, y_prob: np.ndarray) -> float:
 122 |     return float(np.mean((y_prob - y_true) ** 2))
 123 | 
 124 | 
 125 | def ece_score(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> float:
 126 |     edges = np.linspace(0.0, 1.0, bins + 1)
 127 |     total = len(y_true)
 128 |     ece = 0.0
 129 |     for b in range(bins):
 130 |         lo, hi = edges[b], edges[b + 1]
 131 |         mask = (y_prob >= lo) & (y_prob < hi if b < bins - 1 else y_prob <= hi)
 132 |         if mask.sum() == 0:
 133 |             continue
 134 |         acc = y_true[mask].mean()
 135 |         conf = y_prob[mask].mean()
 136 |         ece += (mask.sum() / total) * abs(acc - conf)
 137 |     return float(ece)
 138 | 
 139 | 
 140 | def best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> Tuple[float, float]:
 141 |     best_th = 0.5
 142 |     best_f1 = 0.0
 143 |     for th in np.linspace(0.05, 0.95, 37):
 144 |         pred = (y_prob >= th).astype(np.int64)
 145 |         tp = int(((pred == 1) & (y_true == 1)).sum())
 146 |         fp = int(((pred == 1) & (y_true == 0)).sum())
 147 |         fn = int(((pred == 0) & (y_true == 1)).sum())
 148 |         denom = 2 * tp + fp + fn
 149 |         f1 = (2 * tp / denom) if denom > 0 else 0.0
 150 |         if f1 > best_f1:
 151 |             best_f1 = f1
 152 |             best_th = float(th)
 153 |     return round(best_th, 4), float(best_f1)
 154 | 
 155 | 
 156 | def metric_bundle(y_true: np.ndarray, y_prob: np.ndarray, threshold: float | None = None) -> Dict[str, float]:
 157 |     y = y_true.astype(np.float64)
 158 |     p = np.clip(y_prob.astype(np.float64), 0.0, 1.0)
 159 |     if threshold is None:
 160 |         th, f1 = best_f1_threshold(y, p)
 161 |     else:
 162 |         th = threshold
 163 |         pred = (p >= th).astype(np.int64)
 164 |         tp = int(((pred == 1) & (y == 1)).sum())
 165 |         fp = int(((pred == 1) & (y == 0)).sum())
 166 |         fn = int(((pred == 0) & (y == 1)).sum())
 167 |         denom = 2 * tp + fp + fn
 168 |         f1 = (2 * tp / denom) if denom > 0 else 0.0
 169 |     pred = (p >= th).astype(np.int64)
 170 |     tp = int(((pred == 1) & (y == 1)).sum())
 171 |     fp = int(((pred == 1) & (y == 0)).sum())
 172 |     fn = int(((pred == 0) & (y == 1)).sum())
 173 |     tn = int(((pred == 0) & (y == 0)).sum())
 174 |     return {
 175 |         "n": int(len(y)),
 176 |         "positives": int(y.sum()),
 177 |         "predPositives": int(pred.sum()),
 178 |         "expectedSum": round(float(p.sum()), 3),
 179 |         "rocAuc": round(roc_auc(y, p), 5),
 180 |         "prAuc": round(pr_auc(y, p), 5),
 181 |         "logLoss": round(log_loss(y, p), 5),
 182 |         "brier": round(brier_score(y, p), 5),
 183 |         "ece": round(ece_score(y, p), 5),
 184 |         "f1": round(f1, 5),
 185 |         "threshold": round(th, 4),
 186 |         "precision": round(tp / max(tp + fp, 1), 5),
 187 |         "recall": round(tp / max(tp + fn, 1), 5),
 188 |         "tp": tp,
 189 |         "fp": fp,
 190 |         "fn": fn,
 191 |         "tn": tn,
 192 |     }
 193 | 
 194 | 
 195 | def calibration_curve_bins(y_true: np.ndarray, y_prob: np.ndarray, bins: int = 10) -> List[Dict[str, float]]:
 196 |     edges = np.linspace(0.0, 1.0, bins + 1)
 197 |     out = []
 198 |     for b in range(bins):
 199 |         lo, hi = edges[b], edges[b + 1]
 200 |         mask = (y_prob >= lo) & (y_prob < hi if b < bins - 1 else y_prob <= hi)
 201 |         if mask.sum() == 0:
 202 |             continue
 203 |         out.append({
 204 |             "binLo": round(float(lo), 2),
 205 |             "binHi": round(float(hi), 2),
 206 |             "count": int(mask.sum()),
 207 |             "meanPred": round(float(y_prob[mask].mean()), 4),
 208 |             "meanTrue": round(float(y_true[mask].mean()), 4),
 209 |         })
 210 |     return out
 211 | 
 212 | 
 213 | # ==============================================================================
 214 | # STAGE 0: DATA HYGIENE & CLEANING
 215 | # ==============================================================================
 216 | def clean_core_reference() -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict]:
 217 |     stats: Dict[str, Dict] = {}
 218 | 
 219 |     # Terrain
 220 |     t_raw = pd.read_csv(DATA_DIR / "core_reference" / "terrain.csv")
 221 |     n_raw = len(t_raw)
 222 |     t_df = t_raw.drop_duplicates(subset=["cell_id"], keep="first").copy()
 223 |     t_dups = n_raw - len(t_df)
 224 |     t_df["idx"] = t_df["cell_id"].map(cell_id_to_idx)
 225 |     t_df = t_df.sort_values("idx").reset_index(drop=True)
 226 |     ft_mask = t_df["elevation_unit"] == "ft"
 227 |     t_df["elev_m"] = np.where(ft_mask, t_df["elevation"] * 0.3048, t_df["elevation"])
 228 |     fd_bad = (t_df["fuel_density"] < 0) | (t_df["fuel_density"] > 1.0) | t_df["fuel_density"].isna()
 229 |     fm_bad = (t_df["fuel_moisture"] < 0) | (t_df["fuel_moisture"] > 1.0) | t_df["fuel_moisture"].isna()
 230 |     # Impute by land_cover median (using valid values only)
 231 |     for lc, grp in t_df.groupby("land_cover"):
 232 |         fd_med = float(grp.loc[~fd_bad, "fuel_density"].median()) if (~fd_bad & (t_df["land_cover"] == lc)).any() else 0.0
 233 |         fm_med = float(grp.loc[~fm_bad, "fuel_moisture"].median()) if (~fm_bad & (t_df["land_cover"] == lc)).any() else 0.25
 234 |         t_df.loc[fd_bad & (t_df["land_cover"] == lc), "fuel_density"] = fd_med
 235 |         t_df.loc[fm_bad & (t_df["land_cover"] == lc), "fuel_moisture"] = fm_med
 236 |     t_df["burnable"] = (t_df["land_cover"] != "rock").astype(np.int64)
 237 |     # Rock cells have 0 usable fuel for ignition
 238 |     t_df.loc[t_df["burnable"] == 0, "fuel_density"] = 0.0
 239 |     t_df["row"] = t_df["idx"] // GRID_W
 240 |     t_df["col"] = t_df["idx"] % GRID_W
 241 |     stats["terrain"] = {
 242 |         "rawRows": int(n_raw),
 243 |         "cleanRows": int(len(t_df)),
 244 |         "duplicatesDropped": int(t_dups),
 245 |         "elevFtConverted": int(ft_mask.sum()),
 246 |         "fuelDensitySentinelsImputed": int(fd_bad.sum()),
 247 |         "fuelMoistureMissingImputed": int(fm_bad.sum()),
 248 |         "nonBurnableRockCells": int((t_df["burnable"] == 0).sum()),
 249 |     }
 250 | 
 251 |     # Weather reference
 252 |     w_raw = pd.read_csv(DATA_DIR / "core_reference" / "weather.csv")
 253 |     wn_raw = len(w_raw)
 254 |     w_df = w_raw.drop_duplicates(subset=["station_id", "hour"], keep="first").copy()
 255 |     w_dups = wn_raw - len(w_df)
 256 |     kmh_mask = w_df["speed_unit"] == "km/h"
 257 |     w_df["wind_speed_ms"] = np.where(kmh_mask, w_df["wind_speed"] / 3.6, w_df["wind_speed"])
 258 |     ws_na = w_df["wind_speed_ms"].isna() | (w_df["wind_speed_ms"] < 0) | (w_df["wind_speed_ms"] > 45.0)
 259 |     hour_med = w_df.loc[~ws_na].groupby("hour")["wind_speed_ms"].median()
 260 |     global_ws_med = float(w_df.loc[~ws_na, "wind_speed_ms"].median())
 261 |     w_df.loc[ws_na, "wind_speed_ms"] = w_df.loc[ws_na, "hour"].map(hour_med).fillna(global_ws_med)
 262 |     stats["weatherRef"] = {
 263 |         "rawRows": int(wn_raw),
 264 |         "cleanRows": int(len(w_df)),
 265 |         "duplicatesDropped": int(w_dups),
 266 |         "kmhConverted": int(kmh_mask.sum()),
 267 |         "windSpeedImputed": int(ws_na.sum()),
 268 |     }
 269 | 
 270 |     # Resources
 271 |     res_df = pd.read_csv(DATA_DIR / "core_reference" / "resources.csv")
 272 | 
 273 |     CLEAN_DIR.mkdir(parents=True, exist_ok=True)
 274 |     t_df[["cell_id", "idx", "row", "col", "x_m", "y_m", "elev_m", "fuel_density", "fuel_moisture", "land_cover", "burnable"]].to_csv(
 275 |         CLEAN_DIR / "terrain_clean.csv", index=False
 276 |     )
 277 |     w_df[["station_id", "hour", "x_m", "y_m", "wind_speed_ms", "wind_from_deg", "temp_c", "humidity_pct"]].to_csv(
 278 |         CLEAN_DIR / "weather_ref_clean.csv", index=False
 279 |     )
 280 |     res_df.to_csv(CLEAN_DIR / "resources.csv", index=False)
 281 | 
 282 |     return t_df, w_df, res_df, stats
 283 | 
 284 | 
 285 | def clean_packets_all() -> Tuple[pd.DataFrame, pd.DataFrame, Dict]:
 286 |     tp_raw = pd.read_csv(DATA_DIR / "thermal_packets.csv")
 287 |     tp_n_raw = len(tp_raw)
 288 |     tp = tp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()
 289 |     tp_dups = tp_n_raw - len(tp)
 290 | 
 291 |     tv_raw = pd.to_numeric(tp["thermal_value"], errors="coerce")
 292 |     tp_na = tv_raw.isna()
 293 |     tp_neg = (~tp_na) & (tv_raw < 0)
 294 |     is_pct = tp["thermal_unit"] == "pct"
 295 |     tv_frac = np.where(is_pct, tv_raw / 100.0, tv_raw)
 296 |     tp_over = (~tp_na) & (~tp_neg) & (tv_frac > 1.0)
 297 |     tp_valid = (~tp_na) & (~tp_neg) & (~tp_over)
 298 | 
 299 |     tp["thermal_frac"] = np.where(tp_valid, tv_frac, np.nan)
 300 |     tp["is_valid"] = tp_valid
 301 |     tp["anomaly_reason"] = np.select(
 302 |         [tp_na, tp_neg, tp_over],
 303 |         ["MISSING", "NEGATIVE_SENTINEL", "OUT_OF_RANGE_OVER_1"],
 304 |         default="OK",
 305 |     )
 306 |     tp["idx"] = tp["cell_id"].map(cell_id_to_idx)
 307 |     tp["latency_steps"] = tp["available_step"] - tp["event_step"]
 308 | 
 309 |     wp_raw = pd.read_csv(DATA_DIR / "weather_packets.csv")
 310 |     wp_n_raw = len(wp_raw)
 311 |     wp = wp_raw.drop_duplicates(subset=["packet_id"], keep="first").copy()
 312 |     wp_dups = wp_n_raw - len(wp)
 313 | 
 314 |     ws_raw = pd.to_numeric(wp["wind_speed"], errors="coerce")
 315 |     ws_ms = np.where(wp["speed_unit"] == "km/h", ws_raw / 3.6, ws_raw)
 316 |     ws_ok = (~np.isnan(ws_ms)) & (ws_ms >= 0.0) & (ws_ms <= 40.0)
 317 |     wp["wind_speed_ms"] = np.where(ws_ok, ws_ms, np.nan)
 318 | 
 319 |     wd_raw = pd.to_numeric(wp["wind_from_deg"], errors="coerce")
 320 |     wd_ok = (~wd_raw.isna()) & (wd_raw >= 0.0) & (wd_raw <= 360.0)
 321 |     wp["wind_from_deg_clean"] = np.where(wd_ok, wd_raw, np.nan)
 322 | 
 323 |     tm_raw = pd.to_numeric(wp["temp_c"], errors="coerce")
 324 |     tm_ok = (~tm_raw.isna()) & (tm_raw >= -20.0) & (tm_raw <= 60.0)
 325 |     wp["temp_c_clean"] = np.where(tm_ok, tm_raw, np.nan)
 326 | 
 327 |     hm_raw = pd.to_numeric(wp["humidity_pct"], errors="coerce")
 328 |     hm_ok = (~hm_raw.isna()) & (hm_raw >= 0.0) & (hm_raw <= 100.0)
 329 |     wp["humidity_pct_clean"] = np.where(hm_ok, hm_raw, np.nan)
 330 | 
 331 |     wp["latency_steps"] = wp["available_step"] - wp["event_step"]
 332 | 
 333 |     stats = {
 334 |         "thermal": {
 335 |             "rawRows": int(tp_n_raw),
 336 |             "uniqueRows": int(len(tp)),
 337 |             "duplicatesDropped": int(tp_dups),
 338 |             "pctConverted": int(is_pct.sum()),
 339 |             "missingDropped": int(tp_na.sum()),
 340 |             "negativeSentinelsDropped": int(tp_neg.sum()),
 341 |             "overRangeDropped": int(tp_over.sum()),
 342 |             "validRows": int(tp_valid.sum()),
 343 |             "maxLatencySteps": int(tp["latency_steps"].max()),
 344 |             "meanLatencySteps": round(float(tp["latency_steps"].mean()), 3),
 345 |         },
 346 |         "weather": {
 347 |             "rawRows": int(wp_n_raw),
 348 |             "uniqueRows": int(len(wp)),
 349 |             "duplicatesDropped": int(wp_dups),
 350 |             "kmhConverted": int((wp["speed_unit"] == "km/h").sum()),
 351 |             "windSpeedRejected": int((~ws_ok).sum()),
 352 |             "windDirRejected": int((~wd_ok).sum()),
 353 |             "tempRejected": int((~tm_ok).sum()),
 354 |             "humidityRejected": int((~hm_ok).sum()),
 355 |         },
 356 |     }
 357 |     return tp, wp, stats
 358 | 
 359 | 
 360 | # ==============================================================================
 361 | # STAGE 1: ML MODEL #1 — HISTORICAL IGNITION TRANSITION MODEL
 362 | # ==============================================================================
 363 | TRANSITION_FEATURES = [
 364 |     "fuel_density",
 365 |     "moisture",
 366 |     "fuel_x_dry",
 367 |     "slope_deg",
 368 |     "slope_pos",
 369 |     "wind_toward_ms",
 370 |     "wind_pos",
 371 |     "wind_sq_pos",
 372 |     "is_diagonal",
 373 |     "wind_x_slope",
 374 |     "dry_x_wind_pos",
 375 |     "moisture_missing",
 376 | ]
 377 | 
 378 | 
 379 | def build_transition_features(
 380 |     fuel_density: np.ndarray,
 381 |     moisture: np.ndarray,
 382 |     slope_deg: np.ndarray,
 383 |     wind_toward_ms: np.ndarray,
 384 |     distance_m: np.ndarray,
 385 |     moisture_median: float,
 386 | ) -> np.ndarray:
 387 |     m_miss = np.isnan(moisture).astype(np.float64)
 388 |     m = np.where(np.isnan(moisture), moisture_median, moisture)
 389 |     dry = np.clip(1.0 - m, 0.0, 1.0)
 390 |     slope_pos = np.maximum(slope_deg, 0.0)
 391 |     wind_pos = np.maximum(wind_toward_ms, 0.0)
 392 |     is_diag = (distance_m > 120.0).astype(np.float64)
 393 |     return np.column_stack([
 394 |         fuel_density,
 395 |         m,
 396 |         fuel_density * dry,
 397 |         slope_deg,
 398 |         slope_pos,
 399 |         wind_toward_ms,
 400 |         wind_pos,
 401 |         wind_pos * wind_pos,
 402 |         is_diag,
 403 |         wind_pos * slope_pos,
 404 |         dry * wind_pos,
 405 |         m_miss,
 406 |     ])
 407 | 
 408 | 
 409 | def fit_logistic_l2(
 410 |     X_tr: np.ndarray,
 411 |     y_tr: np.ndarray,
 412 |     X_va: np.ndarray,
 413 |     y_va: np.ndarray,
 414 |     l2_grid: List[float] = [1e-4, 1e-3, 1e-2, 0.05, 0.2, 1.0],
 415 |     lr: float = 0.2,
 416 |     steps: int = 800,
 417 |     class_weight: bool = False,
 418 | ) -> Dict:
 419 |     n, d = X_tr.shape
 420 |     w_sample = np.ones(n, dtype=np.float64)
 421 |     if class_weight:
 422 |         pos = y_tr.sum()
 423 |         neg = n - pos
 424 |         w_sample = np.where(y_tr == 1, n / (2.0 * max(pos, 1.0)), n / (2.0 * max(neg, 1.0)))
 425 | 
 426 |     best = None
 427 |     for l2 in l2_grid:
 428 |         w = np.zeros(d, dtype=np.float64)
 429 |         b = math.log(max(y_tr.mean(), 1e-4) / max(1.0 - y_tr.mean(), 1e-4))
 430 |         m_w = np.zeros_like(w)
 431 |         v_w = np.zeros_like(w)
 432 |         m_b = 0.0
 433 |         v_b = 0.0
 434 |         beta1, beta2, eps = 0.9, 0.999, 1e-8
 435 |         for t in range(1, steps + 1):
 436 |             p = sigmoid(X_tr @ w + b)
 437 |             err = (p - y_tr) * w_sample
 438 |             gw = (X_tr.T @ err) / n + l2 * w
 439 |             gb = err.mean()
 440 |             m_w = beta1 * m_w + (1 - beta1) * gw
 441 |             v_w = beta2 * v_w + (1 - beta2) * (gw * gw)
 442 |             m_b = beta1 * m_b + (1 - beta1) * gb
 443 |             v_b = beta2 * v_b + (1 - beta2) * (gb * gb)
 444 |             mw_h = m_w / (1 - beta1 ** t)
 445 |             vw_h = v_w / (1 - beta2 ** t)
 446 |             mb_h = m_b / (1 - beta1 ** t)
 447 |             vb_h = v_b / (1 - beta2 ** t)
 448 |             w -= lr * mw_h / (np.sqrt(vw_h) + eps)
 449 |             b -= lr * mb_h / (math.sqrt(vb_h) + eps)
 450 |         p_va = sigmoid(X_va @ w + b)
 451 |         ll = log_loss(y_va, p_va)
 452 |         if best is None or ll < best["valLogLoss"]:
 453 |             best = {"l2": l2, "w": w.copy(), "b": float(b), "valLogLoss": ll}
 454 |     return best
 455 | 
 456 | 
 457 | def fit_mlp_2layer(
 458 |     X_tr: np.ndarray,
 459 |     y_tr: np.ndarray,
 460 |     X_va: np.ndarray,
 461 |     y_va: np.ndarray,
 462 |     hidden: int = 32,
 463 |     l2: float = 1e-3,
 464 |     lr: float = 0.02,
 465 |     epochs: int = 160,
 466 |     batch_size: int = 512,
 467 |     seed: int = SEED,
 468 | ) -> Dict:
 469 |     rng = np.random.default_rng(seed)
 470 |     n, d = X_tr.shape
 471 |     W1 = rng.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden))
 472 |     b1 = np.zeros(hidden, dtype=np.float64)
 473 |     W2 = rng.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden,))
 474 |     b2 = math.log(max(y_tr.mean(), 1e-4) / max(1.0 - y_tr.mean(), 1e-4))
 475 | 
 476 |     params = [W1, b1, W2, np.array([b2])]
 477 |     ms = [np.zeros_like(p) for p in params]
 478 |     vs = [np.zeros_like(p) for p in params]
 479 |     t = 0
 480 |     best_ll = float("inf")
 481 |     best_state = None
 482 |     patience = 0
 483 | 
 484 |     for ep in range(epochs):
 485 |         perm = rng.permutation(n)
 486 |         for s in range(0, n, batch_size):
 487 |             idx = perm[s : s + batch_size]
 488 |             xb = X_tr[idx]
 489 |             yb = y_tr[idx]
 490 |             bs = len(idx)
 491 | 
 492 |             z1 = xb @ W1 + b1
 493 |             h1 = np.maximum(0.0, z1)
 494 |             z2 = h1 @ W2 + params[3][0]
 495 |             p = sigmoid(z2)
 496 | 
 497 |             dz2 = (p - yb) / bs
 498 |             gW2 = h1.T @ dz2 + l2 * W2
 499 |             gb2 = np.array([dz2.sum()])
 500 |             dh1 = np.outer(dz2, W2)
 501 |             dz1 = dh1 * (z1 > 0.0)
 502 |             gW1 = xb.T @ dz1 + l2 * W1
 503 |             gb1 = dz1.sum(axis=0)
 504 | 
 505 |             t += 1
 506 |             for pi, g in enumerate([gW1, gb1, gW2, gb2]):
 507 |                 ms[pi] = 0.9 * ms[pi] + 0.1 * g
 508 |                 vs[pi] = 0.999 * vs[pi] + 0.001 * (g * g)
 509 |                 mh = ms[pi] / (1 - 0.9 ** t)
 510 |                 vh = vs[pi] / (1 - 0.999 ** t)
 511 |                 params[pi] -= lr * mh / (np.sqrt(vh) + 1e-8)
 512 | 
 513 |         p_va = sigmoid(np.maximum(0.0, X_va @ W1 + b1) @ W2 + params[3][0])
 514 |         ll = log_loss(y_va, p_va)
 515 |         if ll < best_ll - 1e-5:
 516 |             best_ll = ll
 517 |             best_state = (W1.copy(), b1.copy(), W2.copy(), float(params[3][0]))
 518 |             patience = 0
 519 |         else:
 520 |             patience += 1
 521 |             if patience >= 20:
 522 |                 break
 523 | 
 524 |     return {
 525 |         "W1": best_state[0],
 526 |         "b1": best_state[1],
 527 |         "W2": best_state[2],
 528 |         "b2": best_state[3],
 529 |         "valLogLoss": best_ll,
 530 |         "hidden": hidden,
 531 |     }
 532 | 
 533 | 
 534 | def train_transition_model() -> Dict:
 535 |     raw = pd.read_csv(DATA_DIR / "core_reference" / "historical_transitions.csv")
 536 |     n_raw = len(raw)
 537 |     df = raw.drop_duplicates().reset_index(drop=True)
 538 |     n_dups = n_raw - len(df)
 539 | 
 540 |     # Strict grouped split by scenario_id (zero scenario leakage)
 541 |     rng = np.random.default_rng(SEED)
 542 |     scenarios = np.array(sorted(df["scenario_id"].unique()))
 543 |     rng.shuffle(scenarios)
 544 |     n_sc = len(scenarios)
 545 |     tr_sc = set(scenarios[: int(0.75 * n_sc)])
 546 |     va_sc = set(scenarios[int(0.75 * n_sc) : int(0.875 * n_sc)])
 547 |     te_sc = set(scenarios[int(0.875 * n_sc) :])
 548 | 
 549 |     tr_df = df[df["scenario_id"].isin(tr_sc)].reset_index(drop=True)
 550 |     va_df = df[df["scenario_id"].isin(va_sc)].reset_index(drop=True)
 551 |     te_df = df[df["scenario_id"].isin(te_sc)].reset_index(drop=True)
 552 | 
 553 |     # Strict featurization ordering: fit imputer + scaler on TRAIN ONLY
 554 |     moisture_median = float(tr_df["moisture"].dropna().median())
 555 |     X_tr_raw = build_transition_features(
 556 |         tr_df["fuel_density"].to_numpy(),
 557 |         tr_df["moisture"].to_numpy(),
 558 |         tr_df["slope_deg"].to_numpy(),
 559 |         tr_df["wind_toward_target_ms"].to_numpy(),
 560 |         tr_df["distance_m"].to_numpy(),
 561 |         moisture_median,
 562 |     )
 563 |     X_va_raw = build_transition_features(
 564 |         va_df["fuel_density"].to_numpy(),
 565 |         va_df["moisture"].to_numpy(),
 566 |         va_df["slope_deg"].to_numpy(),
 567 |         va_df["wind_toward_target_ms"].to_numpy(),
 568 |         va_df["distance_m"].to_numpy(),
 569 |         moisture_median,
 570 |     )
 571 |     X_te_raw = build_transition_features(
 572 |         te_df["fuel_density"].to_numpy(),
 573 |         te_df["moisture"].to_numpy(),
 574 |         te_df["slope_deg"].to_numpy(),
 575 |         te_df["wind_toward_target_ms"].to_numpy(),
 576 |         te_df["distance_m"].to_numpy(),
 577 |         moisture_median,
 578 |     )
 579 |     means = X_tr_raw.mean(axis=0)
 580 |     stds = np.where(X_tr_raw.std(axis=0) < 1e-6, 1.0, X_tr_raw.std(axis=0))
 581 |     X_tr = (X_tr_raw - means) / stds
 582 |     X_va = (X_va_raw - means) / stds
 583 |     X_te = (X_te_raw - means) / stds
 584 | 
 585 |     y_tr = tr_df["ignited_next_step"].to_numpy(dtype=np.float64)
 586 |     y_va = va_df["ignited_next_step"].to_numpy(dtype=np.float64)
 587 |     y_te = te_df["ignited_next_step"].to_numpy(dtype=np.float64)
 588 | 
 589 |     # 1. Naive base-rate baseline
 590 |     p_naive = np.full_like(y_te, y_tr.mean())
 591 |     m_naive = metric_bundle(y_te, p_naive)
 592 | 
 593 |     # 2. L2 Logistic Regression
 594 |     lr_fit = fit_logistic_l2(X_tr, y_tr, X_va, y_va, l2_grid=[1e-4, 1e-3, 5e-3, 1e-2, 0.05, 0.2], lr=0.1, steps=900)
 595 |     p_lr_va = sigmoid(X_va @ lr_fit["w"] + lr_fit["b"])
 596 |     p_lr_te = sigmoid(X_te @ lr_fit["w"] + lr_fit["b"])
 597 |     th_lr, _ = best_f1_threshold(y_va, p_lr_va)
 598 |     m_lr = metric_bundle(y_te, p_lr_te, threshold=th_lr)
 599 | 
 600 |     # 3. 2-Layer MLP (12 -> 32 -> 1)
 601 |     mlp_fit = fit_mlp_2layer(X_tr, y_tr, X_va, y_va, hidden=32, l2=2e-3, lr=0.015, epochs=180, batch_size=256)
 602 |     p_mlp_va = sigmoid(np.maximum(0.0, X_va @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])
 603 |     p_mlp_te = sigmoid(np.maximum(0.0, X_te @ mlp_fit["W1"] + mlp_fit["b1"]) @ mlp_fit["W2"] + mlp_fit["b2"])
 604 |     th_mlp, _ = best_f1_threshold(y_va, p_mlp_va)
 605 |     m_mlp = metric_bundle(y_te, p_mlp_te, threshold=th_mlp)
 606 | 
 607 |     winner = "mlp_2layer" if mlp_fit["valLogLoss"] < lr_fit["valLogLoss"] else "logistic_l2"
 608 |     winner_p_te = p_mlp_te if winner == "mlp_2layer" else p_lr_te
 609 | 
 610 |     feat_imp = sorted(
 611 |         [
 612 |             {"feature": TRANSITION_FEATURES[i], "weight": round(float(lr_fit["w"][i]), 5), "absWeight": round(abs(float(lr_fit["w"][i])), 5)}
 613 |             for i in range(len(TRANSITION_FEATURES))
 614 |         ],
 615 |         key=lambda x: -x["absWeight"],
 616 |     )
 617 | 
 618 |     return {
 619 |         "rawRows": int(n_raw),
 620 |         "uniqueRows": int(len(df)),
 621 |         "duplicatesDropped": int(n_dups),
 622 |         "splitRows": {"train": int(len(tr_df)), "val": int(len(va_df)), "test": int(len(te_df))},
 623 |         "splitScenarios": {"train": len(tr_sc), "val": len(va_sc), "test": len(te_sc)},
 624 |         "moistureMissingCount": int(df["moisture"].isna().sum()),
 625 |         "moistureTrainMedian": round(moisture_median, 5),
 626 |         "featureNames": TRANSITION_FEATURES,
 627 |         "preprocessing": {
 628 |             "means": [round(float(x), 6) for x in means],
 629 |             "stds": [round(float(x), 6) for x in stds],
 630 |             "moistureMedian": round(moisture_median, 6),
 631 |         },
 632 |         "winner": winner,
 633 |         "metrics": {
 634 |             "naiveBaseline": m_naive,
 635 |             "logisticL2": m_lr,
 636 |             "mlp2Layer": m_mlp,
 637 |             "winnerCalibration": calibration_curve_bins(y_te, winner_p_te, bins=10),
 638 |         },
 639 |         "featureImportance": feat_imp,
 640 |         "logistic": {
 641 |             "l2": lr_fit["l2"],
 642 |             "weights": [round(float(x), 6) for x in lr_fit["w"]],
 643 |             "bias": round(float(lr_fit["b"]), 6),
 644 |             "threshold": th_lr,
 645 |         },
 646 |         "mlp": {
 647 |             "hiddenSize": mlp_fit["hidden"],
 648 |             "W1": [[round(float(v), 6) for v in row] for row in mlp_fit["W1"]],
 649 |             "b1": [round(float(v), 6) for v in mlp_fit["b1"]],
 650 |             "W2": [round(float(v), 6) for v in mlp_fit["W2"]],
 651 |             "b2": round(float(mlp_fit["b2"]), 6),
 652 |             "threshold": th_mlp,
 653 |         },
 654 |     }
 655 | 
 656 | 
 657 | def predict_transition_prob(model: Dict, fuel_d: np.ndarray, moist: np.ndarray, slope_deg: np.ndarray, wind_toward: np.ndarray, dist_m: np.ndarray) -> np.ndarray:
 658 |     prep = model["preprocessing"]
 659 |     X = build_transition_features(fuel_d, moist, slope_deg, wind_toward, dist_m, prep["moistureMedian"])
 660 |     means = np.array(prep["means"], dtype=np.float64)
 661 |     stds = np.array(prep["stds"], dtype=np.float64)
 662 |     Xs = (X - means) / stds
 663 |     if model["winner"] == "mlp_2layer":
 664 |         m = model["mlp"]
 665 |         W1 = np.array(m["W1"], dtype=np.float64)
 666 |         b1 = np.array(m["b1"], dtype=np.float64)
 667 |         W2 = np.array(m["W2"], dtype=np.float64)
 668 |         return sigmoid(np.maximum(0.0, Xs @ W1 + b1) @ W2 + m["b2"])
 669 |     m = model["logistic"]
 670 |     return sigmoid(Xs @ np.array(m["weights"], dtype=np.float64) + m["bias"])
 671 | 
 672 | 
 673 | # ==============================================================================
 674 | # STAGE 2: ML MODEL #2 — PER-SOURCE 3-STATE CONTAMINATED OBSERVATION LIKELIHOOD
 675 | # ==============================================================================
 676 | N_LIK_BINS = 10  # [0.0..0.1), ..., [0.9..1.0]
 677 | 
 678 | 
 679 | def fit_observation_model(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]], exclude_cutoff: int | None = None) -> Dict:
 680 |     """
 681 |     Fits smoothed 3-state (0=UNBURNED, 1=BURNED, 2=BURNING) observation likelihood histograms
 682 |     per sensor source strictly from CAL01 packets where event_step is a labeled cutoff.
 683 |     Uses Laplace/Dirichlet smoothing so outlier false-positives never collapse likelihood to 0.
 684 |     """
 685 |     cutoffs = sorted([c for c in truth_map.keys() if c != exclude_cutoff])
 686 |     sub = tp_cal[tp_cal["is_valid"] & tp_cal["event_step"].isin(cutoffs)]
 687 | 
 688 |     # Prior smoothing pseudo-counts prevent extreme log-likelihood ratios on small samples
 689 |     alpha = 1.5
 690 |     per_source: Dict[str, Dict] = {}
 691 |     summary: Dict[str, Dict] = {}
 692 | 
 693 |     for src in SOURCES:
 694 |         ss = sub[sub["source_id"] == src]
 695 |         counts = np.full((3, N_LIK_BINS), alpha, dtype=np.float64)
 696 |         raw_vals = [[], [], []]
 697 |         for ev, cid_idx, val in zip(ss["event_step"].to_numpy(), ss["idx"].to_numpy(), ss["thermal_frac"].to_numpy()):
 698 |             t = truth_map[int(ev)]
 699 |             if t["burning"][cid_idx] == 1:
 700 |                 st = 2
 701 |             elif t["affected"][cid_idx] == 1:
 702 |                 st = 1
 703 |             else:
 704 |                 st = 0
 705 |             b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
 706 |             counts[st, b] += 1.0
 707 |             raw_vals[st].append(float(val))
 708 |         probs = counts / counts.sum(axis=1, keepdims=True)
 709 |         # Log-likelihood table (natural log)
 710 |         log_lik = np.log(probs)
 711 |         per_source[src] = {
 712 |             "probs": [[round(float(v), 5) for v in row] for row in probs],
 713 |             "logLik": [[round(float(v), 5) for v in row] for row in log_lik],
 714 |             "sampleCounts": {
 715 |                 "unburned": len(raw_vals[0]),
 716 |                 "burned": len(raw_vals[1]),
 717 |                 "burning": len(raw_vals[2]),
 718 |             },
 719 |             "means": {
 720 |                 "unburned": round(float(np.mean(raw_vals[0])) if raw_vals[0] else 0.2, 4),
 721 |                 "burned": round(float(np.mean(raw_vals[1])) if raw_vals[1] else 0.28, 4),
 722 |                 "burning": round(float(np.mean(raw_vals[2])) if raw_vals[2] else 0.76, 4),
 723 |             },
 724 |             "fpRateOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[0]])) if raw_vals[0] else 0.1, 4),
 725 |             "burnedFpOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[1]])) if raw_vals[1] else 0.12, 4),
 726 |             "recallOver05": round(float(np.mean([v >= 0.5 for v in raw_vals[2]])) if raw_vals[2] else 0.9, 4),
 727 |         }
 728 |         summary[src] = per_source[src]["sampleCounts"]
 729 | 
 730 |     return {
 731 |         "bins": N_LIK_BINS,
 732 |         "alpha": alpha,
 733 |         "sources": per_source,
 734 |         "summary": summary,
 735 |     }
 736 | 
 737 | 
 738 | def eval_observation_model_loco(tp_cal: pd.DataFrame, truth_map: Dict[int, Dict[str, np.ndarray]]) -> Dict:
 739 |     y_all, p_all, p_naive_all = [], [], []
 740 |     for cut in sorted(truth_map.keys()):
 741 |         obs_m = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
 742 |         sub = tp_cal[tp_cal["is_valid"] & (tp_cal["event_step"] == cut)]
 743 |         t = truth_map[cut]
 744 |         for src, cid_idx, val in zip(sub["source_id"].to_numpy(), sub["idx"].to_numpy(), sub["thermal_frac"].to_numpy()):
 745 |             b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
 746 |             ll = obs_m["sources"][src]["logLik"]
 747 |             # Weak uniform prior [0.75, 0.15, 0.10] matching approx base rates across active scenario
 748 |             l0 = ll[0][b] + math.log(0.75)
 749 |             l1 = ll[1][b] + math.log(0.15)
 750 |             l2 = ll[2][b] + math.log(0.10)
 751 |             mx = max(l0, l1, l2)
 752 |             p2 = math.exp(l2 - mx) / (math.exp(l0 - mx) + math.exp(l1 - mx) + math.exp(l2 - mx))
 753 |             y_all.append(int(t["burning"][cid_idx]))
 754 |             p_all.append(p2)
 755 |             p_naive_all.append(float(val))
 756 |     return {
 757 |         "calibratedBayes": metric_bundle(np.array(y_all), np.array(p_all)),
 758 |         "rawThermalValue": metric_bundle(np.array(y_all), np.array(p_naive_all)),
 759 |     }
 760 | 
 761 | 
 762 | # ==============================================================================
 763 | # STAGE 3: CAUSAL WEATHER RECONSTRUCTION & SEMI-MARKOV BAYESIAN-ML FILTER
 764 | # ==============================================================================
 765 | def circular_median_deg(angles_deg: np.ndarray) -> float:
 766 |     if len(angles_deg) == 0:
 767 |         return 74.0
 768 |     rad = np.radians(angles_deg)
 769 |     sx = np.sin(rad).mean()
 770 |     cy = np.cos(rad).mean()
 771 |     mean_ang = math.degrees(math.atan2(sx, cy)) % 360.0
 772 |     # Signed angular residuals relative to circular mean
 773 |     diffs = ((angles_deg - mean_ang + 540.0) % 360.0) - 180.0
 774 |     med_diff = float(np.median(diffs))
 775 |     return (mean_ang + med_diff) % 360.0
 776 | 
 777 | 
 778 | def circular_dispersion(angles_deg: np.ndarray) -> float:
 779 |     if len(angles_deg) <= 1:
 780 |         return 0.0
 781 |     rad = np.radians(angles_deg)
 782 |     r = math.hypot(float(np.sin(rad).mean()), float(np.cos(rad).mean()))
 783 |     return round(float(1.0 - r), 4)
 784 | 
 785 | 
 786 | def reconstruct_weather_timeline(
 787 |     wp_sc: pd.DataFrame,
 788 |     w_ref: pd.DataFrame,
 789 |     cutoff_step: int,
 790 |     max_step: int,
 791 | ) -> Tuple[List[Dict], Dict]:
 792 |     """
 793 |     Strictly causal weather timeline reconstruction!
 794 |     Uses ONLY packets where available_step <= cutoff_step AND event_step <= cutoff_step.
 795 |     Future steps (t > cutoff_step) persist last robustly estimated wind (zero peeking).
 796 |     """
 797 |     causal = wp_sc[(wp_sc["available_step"] <= cutoff_step) & (wp_sc["event_step"] <= cutoff_step)]
 798 |     # Reference baseline by hour
 799 |     ref_by_hr = {}
 800 |     for hr, grp in w_ref.groupby("hour"):
 801 |         ref_by_hr[int(hr)] = {
 802 |             "ws": float(grp["wind_speed_ms"].median()),
 803 |             "wd": circular_median_deg(grp["wind_from_deg"].to_numpy()),
 804 |             "temp": float(grp["temp_c"].median()),
 805 |             "rh": float(grp["humidity_pct"].median()),
 806 |         }
 807 | 
 808 |     # Pre-group valid causal packets by event_step
 809 |     by_step = {}
 810 |     for ev, grp in causal.groupby("event_step"):
 811 |         by_step[int(ev)] = grp
 812 | 
 813 |     timeline: List[Dict] = []
 814 |     last_ws = ref_by_hr[0]["ws"]
 815 |     last_wd = ref_by_hr[0]["wd"]
 816 |     last_temp = ref_by_hr[0]["temp"]
 817 |     last_rh = ref_by_hr[0]["rh"]
 818 |     obs_steps = 0
 819 |     fallback_steps = 0
 820 |     wd_shifts: List[Dict] = []
 821 | 
 822 |     for t in range(max_step + 1):
 823 |         hr = (t // 6) % 24
 824 |         ref = ref_by_hr.get(hr, ref_by_hr[0])
 825 |         if t <= cutoff_step:
 826 |             # Window [t-3, t] for smoothing weather packet sparsity (3-step cadence observed!)
 827 |             frames = [by_step[k] for k in range(max(0, t - 3), t + 1) if k in by_step]
 828 |             if frames:
 829 |                 win = pd.concat(frames, ignore_index=True)
 830 |                 ws_vals = win["wind_speed_ms"].dropna().to_numpy()
 831 |                 wd_vals = win["wind_from_deg_clean"].dropna().to_numpy()
 832 |                 tm_vals = win["temp_c_clean"].dropna().to_numpy()
 833 |                 hm_vals = win["humidity_pct_clean"].dropna().to_numpy()
 834 |                 # Robust MAD filtering on wind_speed
 835 |                 if len(ws_vals) >= 3:
 836 |                     med = float(np.median(ws_vals))
 837 |                     mad = float(np.median(np.abs(ws_vals - med))) + 0.5
 838 |                     ws_filt = ws_vals[np.abs(ws_vals - med) <= 3.0 * mad]
 839 |                     ws = float(np.median(ws_filt)) if len(ws_filt) > 0 else med
 840 |                 elif len(ws_vals) > 0:
 841 |                     ws = float(np.median(ws_vals))
 842 |                 else:
 843 |                     ws = last_ws
 844 |                 if len(wd_vals) >= 3:
 845 |                     cmed = circular_median_deg(wd_vals)
 846 |                     diffs = np.abs(((wd_vals - cmed + 540.0) % 360.0) - 180.0)
 847 |                     keep = wd_vals[diffs <= 55.0]
 848 |                     wd = circular_median_deg(keep) if len(keep) > 0 else cmed
 849 |                 elif len(wd_vals) > 0:
 850 |                     wd = circular_median_deg(wd_vals)
 851 |                 else:
 852 |                     wd = last_wd
 853 |                 disp = circular_dispersion(wd_vals)
 854 |                 temp = float(np.median(tm_vals)) if len(tm_vals) > 0 else ref["temp"]
 855 |                 rh = float(np.median(hm_vals)) if len(hm_vals) > 0 else ref["rh"]
 856 |                 source = "CAUSAL_WEATHER_PACKETS"
 857 |                 obs_steps += 1
 858 |                 if t >= 3:
 859 |                     d_ang = abs(((wd - last_wd + 540.0) % 360.0) - 180.0)
 860 |                     if d_ang >= 20.0:
 861 |                         wd_shifts.append({"step": t, "fromDeg": round(last_wd, 1), "toDeg": round(wd, 1), "deltaDeg": round(d_ang, 1)})
 862 |                 # Smooth blending toward latest estimate
 863 |                 last_ws, last_wd, last_temp, last_rh = ws, wd, temp, rh
 864 |                 uncertainty = round(min(1.0, disp * 1.5 + (0.25 if len(wd_vals) < 4 else 0.0)), 4)
 865 |             else:
 866 |                 ws, wd, temp, rh = last_ws, last_wd, ref["temp"], ref["rh"]
 867 |                 source = "PERSISTED_PRIOR"
 868 |                 fallback_steps += 1
 869 |                 uncertainty = 0.6
 870 |         else:
 871 |             # Future horizon: strictly NO future packets allowed; persist causal estimate at cutoff
 872 |             ws, wd, temp, rh = last_ws, last_wd, last_temp, last_rh
 873 |             source = "FORECAST_PERSISTENCE"
 874 |             uncertainty = round(min(1.0, 0.35 + 0.08 * (t - cutoff_step)), 4)
 875 | 
 876 |         timeline.append({
 877 |             "step": t,
 878 |             "windSpeedMs": round(float(ws), 3),
 879 |             "windFromDeg": round(float(wd), 2),
 880 |             "tempC": round(float(temp), 2),
 881 |             "humidityPct": round(float(rh), 2),
 882 |             "uncertainty": uncertainty,
 883 |             "source": source,
 884 |         })
 885 | 
 886 |     meta = {
 887 |         "cutoffStep": cutoff_step,
 888 |         "causalPacketsUsed": int(len(causal)),
 889 |         "observedSteps": obs_steps,
 890 |         "fallbackSteps": fallback_steps,
 891 |         "detectedWindShifts": wd_shifts,
 892 |     }
 893 |     return timeline, meta
 894 | 
 895 | 
 896 | def precompute_neighbor_geometry(terrain_df: pd.DataFrame) -> Dict:
 897 |     elev = terrain_df["elev_m"].to_numpy(dtype=np.float64)
 898 |     fd = terrain_df["fuel_density"].to_numpy(dtype=np.float64)
 899 |     fm = terrain_df["fuel_moisture"].to_numpy(dtype=np.float64)
 900 |     burnable = terrain_df["burnable"].to_numpy(dtype=np.int64)
 901 | 
 902 |     # For each neighbor offset d = 0..7, compute arrays mapping target cell -> source cell
 903 |     src_idx_list = []
 904 |     dst_idx_list = []
 905 |     slope_list = []
 906 |     ux_list = []
 907 |     uy_list = []
 908 |     dist_list = []
 909 |     fd_list = []
 910 |     fm_list = []
 911 | 
 912 |     for dr, dc, dist_m, ux, uy in NEIGHBORS_8:
 913 |         rows = np.arange(GRID_H)
 914 |         cols = np.arange(GRID_W)
 915 |         RR, CC = np.meshgrid(rows, cols, indexing="ij")
 916 |         sr = RR - dr
 917 |         sc = CC - dc
 918 |         valid = (sr >= 0) & (sr < GRID_H) & (sc >= 0) & (sc < GRID_W)
 919 |         dst = (RR[valid] * GRID_W + CC[valid]).astype(np.int64)
 920 |         src = (sr[valid] * GRID_W + sc[valid]).astype(np.int64)
 921 |         # Only burnable targets can ignite
 922 |         bmask = burnable[dst] == 1
 923 |         dst = dst[bmask]
 924 |         src = src[bmask]
 925 |         slope_deg = np.degrees(np.arctan2(elev[dst] - elev[src], dist_m))
 926 |         src_idx_list.append(src)
 927 |         dst_idx_list.append(dst)
 928 |         slope_list.append(slope_deg)
 929 |         ux_list.append(ux)
 930 |         uy_list.append(uy)
 931 |         dist_list.append(dist_m)
 932 |         fd_list.append(fd[dst])
 933 |         fm_list.append(fm[dst])
 934 | 
 935 |     return {
 936 |         "elev": elev,
 937 |         "fd": fd,
 938 |         "fm": fm,
 939 |         "burnable": burnable,
 940 |         "edges": list(zip(src_idx_list, dst_idx_list, slope_list, ux_list, uy_list, dist_list, fd_list, fm_list)),
 941 |     }
 942 | 
 943 | 
 944 | def compute_edge_ignition_probs(
 945 |     geom: Dict,
 946 |     trans_model: Dict,
 947 |     wind_speed_ms: float,
 948 |     wind_from_deg: float,
 949 |     spread_scale: float = 1.0,
 950 |     moisture_shift: float = 0.0,
 951 | ) -> List[Tuple[np.ndarray, np.ndarray, np.ndarray]]:
 952 |     # wind_from_deg: standard geographic convention where x_m=col*100 (East), y_m=row*100 (North).
 953 |     # Wind FROM theta (0=N, 90=E, 180=S, 270=W) blows TOWARD (dx = -sin(theta), dy = -cos(theta)).
 954 |     th = math.radians(wind_from_deg)
 955 |     wx = -math.sin(th) * wind_speed_ms
 956 |     wy = -math.cos(th) * wind_speed_ms
 957 | 
 958 |     out = []
 959 |     for src, dst, slope_deg, ux, uy, dist_m, fd_dst, fm_dst in geom["edges"]:
 960 |         w_toward = wx * ux + wy * uy
 961 |         wt_arr = np.full(len(src), w_toward, dtype=np.float64)
 962 |         dm_arr = np.full(len(src), dist_m, dtype=np.float64)
 963 |         fm_adj = np.clip(fm_dst + moisture_shift, 0.03, 0.65)
 964 |         p = predict_transition_prob(trans_model, fd_dst, fm_adj, slope_deg, wt_arr, dm_arr)
 965 |         if spread_scale != 1.0:
 966 |             p = np.clip(1.0 - np.power(np.clip(1.0 - p, 1e-7, 1.0), spread_scale), 0.0, 0.999)
 967 |         out.append((src, dst, p))
 968 |     return out
 969 | 
 970 | 
 971 | def run_causal_hmm_filter(
 972 |     geom: Dict,
 973 |     trans_model: Dict,
 974 |     obs_model: Dict,
 975 |     tp_sc: pd.DataFrame,
 976 |     wp_sc: pd.DataFrame,
 977 |     w_ref: pd.DataFrame,
 978 |     cutoff_step: int,
 979 |     burn_duration_k: int = 5,
 980 |     spread_scale: float = 1.0,
 981 |     obs_weight: float = 1.0,
 982 |     initial_cell_idx: int = 2015,
 983 |     use_sensors: bool = True,
 984 | ) -> Dict:
 985 |     """
 986 |     Causal semi-Markov 3-state Bayesian-ML filter (with age buckets 1..K for burning):
 987 |       States: U (unburned), B[0..K-1] (burning age 1..K), R (burned)
 988 |     Only packets with available_step <= cutoff_step AND event_step <= cutoff_step are used.
 989 |     """
 990 |     weather_tl, weather_meta = reconstruct_weather_timeline(wp_sc, w_ref, cutoff_step, cutoff_step + 6)
 991 |     burnable = geom["burnable"]
 992 | 
 993 |     # Hard causal gate on thermal packets
 994 |     tp_causal = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step)]
 995 |     tp_valid = tp_causal[tp_causal["is_valid"]]
 996 | 
 997 |     # Pre-index valid thermal packets by event_step
 998 |     obs_by_step: Dict[int, List[Tuple[int, str, float, float]]] = {}
 999 |     cell_obs_count = np.zeros(TOTAL_CELLS, dtype=np.int64)
1000 |     cell_last_obs_step = np.full(TOTAL_CELLS, -1, dtype=np.int64)
1001 |     cell_last_obs_val = np.full(TOTAL_CELLS, np.nan, dtype=np.float64)
1002 |     cell_recent_sum = np.zeros(TOTAL_CELLS, dtype=np.float64)
1003 |     cell_recent_max = np.zeros(TOTAL_CELLS, dtype=np.float64)
1004 |     cell_recent_cnt = np.zeros(TOTAL_CELLS, dtype=np.int64)
1005 |     cell_conflict = np.zeros(TOTAL_CELLS, dtype=np.float64)
1006 |     cell_obs_logodds_burning = np.zeros(TOTAL_CELLS, dtype=np.float64)
1007 | 
1008 |     # Conflict detection on same (cell, event_step) across independent sources
1009 |     cell_step_vals: Dict[Tuple[int, int], List[float]] = {}
1010 |     for ev, cidx, src, val, qh in zip(
1011 |         tp_valid["event_step"].to_numpy(),
1012 |         tp_valid["idx"].to_numpy(),
1013 |         tp_valid["source_id"].to_numpy(),
1014 |         tp_valid["thermal_frac"].to_numpy(),
1015 |         tp_valid["quality_hint"].to_numpy(),
1016 |     ):
1017 |         ev_i = int(ev)
1018 |         c_i = int(cidx)
1019 |         v_f = float(val)
1020 |         q_f = float(qh) if not np.isnan(qh) else 0.7
1021 |         obs_by_step.setdefault(ev_i, []).append((c_i, src, v_f, q_f))
1022 |         cell_step_vals.setdefault((c_i, ev_i), []).append(v_f)
1023 |         cell_obs_count[c_i] += 1
1024 |         if ev_i >= cell_last_obs_step[c_i]:
1025 |             cell_last_obs_step[c_i] = ev_i
1026 |             cell_last_obs_val[c_i] = v_f
1027 |         if ev_i >= cutoff_step - 5:
1028 |             cell_recent_sum[c_i] += v_f
1029 |             cell_recent_max[c_i] = max(cell_recent_max[c_i], v_f)
1030 |             cell_recent_cnt[c_i] += 1
1031 | 
1032 |     conflict_groups = 0
1033 |     for (c_i, ev_i), vals in cell_step_vals.items():
1034 |         if len(vals) >= 2:
1035 |             spread = max(vals) - min(vals)
1036 |             if spread >= 0.35:
1037 |                 conflict_groups += 1
1038 |             recency = math.exp(-0.15 * max(0, cutoff_step - ev_i))
1039 |             cell_conflict[c_i] = max(cell_conflict[c_i], spread * recency)
1040 | 
1041 |     # State arrays: U + B[K, 4096] + R
1042 |     pU = np.where(burnable == 1, 1.0, 0.0)
1043 |     pB = np.zeros((burn_duration_k, TOTAL_CELLS), dtype=np.float64)
1044 |     pR = np.zeros(TOTAL_CELLS, dtype=np.float64)
1045 |     pU[initial_cell_idx] = 0.0
1046 |     pB[0, initial_cell_idx] = 1.0
1047 | 
1048 |     def assimilate_step(t: int):
1049 |         nonlocal pU, pB, pR
1050 |         if not use_sensors or t not in obs_by_step:
1051 |             return
1052 |         # Accumulate log-likelihood updates per cell for this step
1053 |         ll_u = np.zeros(TOTAL_CELLS, dtype=np.float64)
1054 |         ll_r = np.zeros(TOTAL_CELLS, dtype=np.float64)
1055 |         ll_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
1056 |         touched = set()
1057 |         for c_i, src, val, qh in obs_by_step[t]:
1058 |             if burnable[c_i] == 0:
1059 |                 continue
1060 |             b = min(int(val * N_LIK_BINS), N_LIK_BINS - 1)
1061 |             tbl = obs_model["sources"][src]["logLik"]
1062 |             # Weight by quality_hint (mild floor 0.55 because EDA showed weak q-hint separation)
1063 |             qw = obs_weight * (0.55 + 0.45 * np.clip(qh, 0.0, 1.0))
1064 |             ll_u[c_i] += qw * tbl[0][b]
1065 |             ll_r[c_i] += qw * tbl[1][b]
1066 |             ll_b[c_i] += qw * tbl[2][b]
1067 |             touched.add(c_i)
1068 |             if t >= cutoff_step - 5:
1069 |                 cell_obs_logodds_burning[c_i] += qw * (tbl[2][b] - tbl[0][b])
1070 | 
1071 |         if not touched:
1072 |             return
1073 |         idx = np.fromiter(touched, dtype=np.int64)
1074 |         # Attenuate extreme updates if multiple observations at same cell-step disagree
1075 |         eu = np.exp(np.clip(ll_u[idx], -12.0, 12.0))
1076 |         er = np.exp(np.clip(ll_r[idx], -12.0, 12.0))
1077 |         eb = np.exp(np.clip(ll_b[idx], -12.0, 12.0))
1078 | 
1079 |         nu = pU[idx] * eu
1080 |         nr = pR[idx] * er
1081 |         nb = pB[:, idx] * eb[np.newaxis, :]
1082 |         denom = nu + nr + nb.sum(axis=0)
1083 |         ok = denom > 1e-18
1084 |         idx_ok = idx[ok]
1085 |         d_ok = denom[ok]
1086 |         pU[idx_ok] = nu[ok] / d_ok
1087 |         pR[idx_ok] = nr[ok] / d_ok
1088 |         pB[:, idx_ok] = nb[:, ok] / d_ok[np.newaxis, :]
1089 | 
1090 |     def propagate_step(t_next: int):
1091 |         nonlocal pU, pB, pR
1092 |         w = weather_tl[t_next]
1093 |         # Humidity-adjusted moisture offset centered around 45% RH
1094 |         m_shift = (w["humidityPct"] - 45.0) * 0.0012
1095 |         edges = compute_edge_ignition_probs(geom, trans_model, w["windSpeedMs"], w["windFromDeg"], spread_scale=spread_scale, moisture_shift=m_shift)
1096 |         p_burn_tot = pB.sum(axis=0)
1097 |         # Noisy-OR probability of NOT igniting from any burning neighbor
1098 |         log_not_ign = np.zeros(TOTAL_CELLS, dtype=np.float64)
1099 |         for src, dst, p_edge in edges:
1100 |             p_trans = np.clip(p_burn_tot[src] * p_edge, 0.0, 0.999)
1101 |             np.add.at(log_not_ign, dst, np.log(1.0 - p_trans))
1102 |         p_ign = np.where(burnable == 1, 1.0 - np.exp(log_not_ign), 0.0)
1103 | 
1104 |         newly_burning = pU * p_ign
1105 |         new_pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
1106 |         new_pR = pR + pB[-1]
1107 |         new_pB = np.zeros_like(pB)
1108 |         new_pB[0] = newly_burning
1109 |         if burn_duration_k > 1:
1110 |             new_pB[1:] = pB[:-1]
1111 |         pU, pB, pR = new_pU, new_pB, new_pR
1112 | 
1113 |     # Forward filter t = 0 .. cutoff_step
1114 |     assimilate_step(0)
1115 |     for t in range(1, cutoff_step + 1):
1116 |         propagate_step(t)
1117 |         assimilate_step(t)
1118 | 
1119 |     # Snapshot at cutoff_step
1120 |     p_burning_now = np.where(burnable == 1, np.clip(pB.sum(axis=0), 0.0, 1.0), 0.0)
1121 |     p_affected_now = np.where(burnable == 1, np.clip(1.0 - pU, 0.0, 1.0), 0.0)
1122 |     pU_cut = pU.copy()
1123 | 
1124 |     # Probabilistic rollout +1..+6 steps for NEWLY AFFECTED (unaffected at cutoff AND affected within horizon)
1125 |     # Track probability a cell was STILL unaffected at cutoff AND ignites by t+h:
1126 |     # Actually exact identity: P(U_cutoff=1 AND A_{cutoff+h}=1) = P(U_cutoff=1) - P(U_cutoff=1 AND U_{cutoff+h}=1)!
1127 |     # Because burning/burned states evolve forward independently of past U status for neighbors:
1128 |     # Track pU_stay = P(U_cutoff=1 AND U_t=1) which decays strictly by (1 - p_ign) each step!
1129 |     pU_stay = pU_cut.copy()
1130 |     p_new_3 = np.zeros(TOTAL_CELLS, dtype=np.float64)
1131 |     p_new_6 = np.zeros(TOTAL_CELLS, dtype=np.float64)
1132 |     for h in range(1, 7):
1133 |         w = weather_tl[cutoff_step + h]
1134 |         m_shift = (w["humidityPct"] - 45.0) * 0.0012
1135 |         edges = compute_edge_ignition_probs(geom, trans_model, w["windSpeedMs"], w["windFromDeg"], spread_scale=spread_scale, moisture_shift=m_shift)
1136 |         p_burn_tot = pB.sum(axis=0)
1137 |         log_not_ign = np.zeros(TOTAL_CELLS, dtype=np.float64)
1138 |         for src, dst, p_edge in edges:
1139 |             p_trans = np.clip(p_burn_tot[src] * p_edge, 0.0, 0.999)
1140 |             np.add.at(log_not_ign, dst, np.log(1.0 - p_trans))
1141 |         p_ign = np.where(burnable == 1, 1.0 - np.exp(log_not_ign), 0.0)
1142 | 
1143 |         pU_stay = np.where(burnable == 1, pU_stay * (1.0 - p_ign), 0.0)
1144 |         newly_burning = pU * p_ign
1145 |         pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
1146 |         pR = pR + pB[-1]
1147 |         new_pB = np.zeros_like(pB)
1148 |         new_pB[0] = newly_burning
1149 |         if burn_duration_k > 1:
1150 |             new_pB[1:] = pB[:-1]
1151 |         pB = new_pB
1152 |         if h == 3:
1153 |             p_new_3 = np.where(burnable == 1, np.clip(pU_cut - pU_stay, 0.0, 1.0), 0.0)
1154 |         if h == 6:
1155 |             p_new_6 = np.where(burnable == 1, np.clip(pU_cut - pU_stay, 0.0, 1.0), 0.0)
1156 | 
1157 |     # Guarantee exact monotonic consistency
1158 |     p_new_6 = np.maximum(p_new_6, p_new_3)
1159 |     p_affected_now = np.maximum(p_affected_now, p_burning_now)
1160 | 
1161 |     # Epistemic + blackout uncertainty per cell
1162 |     staleness = np.where(
1163 |         cell_last_obs_step >= 0,
1164 |         np.clip((cutoff_step - cell_last_obs_step) / 18.0, 0.0, 1.0),
1165 |         1.0,
1166 |     )
1167 |     entropy_b = -(p_burning_now * np.log2(np.clip(p_burning_now, 1e-6, 1.0)) + (1.0 - p_burning_now) * np.log2(np.clip(1.0 - p_burning_now, 1e-6, 1.0)))
1168 |     entropy_a = -(p_affected_now * np.log2(np.clip(p_affected_now, 1e-6, 1.0)) + (1.0 - p_affected_now) * np.log2(np.clip(1.0 - p_affected_now, 1e-6, 1.0)))
1169 |     uncertainty = np.where(
1170 |         burnable == 1,
1171 |         np.clip(0.35 * entropy_b + 0.25 * entropy_a + 0.25 * staleness + 0.15 * np.clip(cell_conflict, 0.0, 1.0), 0.0, 1.0),
1172 |         0.0,
1173 |     )
1174 | 
1175 |     recent_mean = np.where(cell_recent_cnt > 0, cell_recent_sum / np.maximum(cell_recent_cnt, 1), 0.0)
1176 |     blackout_cells = int(((burnable == 1) & (staleness >= 0.75)).sum())
1177 | 
1178 |     return {
1179 |         "p_burning_now": p_burning_now,
1180 |         "p_affected_now": p_affected_now,
1181 |         "p_new_affected_3": p_new_3,
1182 |         "p_new_affected_6": p_new_6,
1183 |         "uncertainty": uncertainty,
1184 |         "staleness": staleness,
1185 |         "conflict": np.clip(cell_conflict, 0.0, 1.0),
1186 |         "recent_obs_mean": recent_mean,
1187 |         "recent_obs_max": cell_recent_max,
1188 |         "recent_obs_count": cell_recent_cnt.astype(np.float64),
1189 |         "obs_logodds_burning": cell_obs_logodds_burning,
1190 |         "weatherTimeline": weather_tl,
1191 |         "weatherMeta": weather_meta,
1192 |         "packetStats": {
1193 |             "causalTotal": int(len(tp_causal)),
1194 |             "causalValid": int(len(tp_valid)),
1195 |             "futureExcluded": int(len(tp_sc) - len(tp_causal)),
1196 |             "conflictGroups": int(conflict_groups),
1197 |             "blackoutBurnableCells": blackout_cells,
1198 |             "coveredCells": int((cell_obs_count > 0).sum()),
1199 |         },
1200 |     }
1201 | 
1202 | 
1203 | def make_naive_latest_baseline(tp_sc: pd.DataFrame, geom: Dict, cutoff_step: int) -> Dict[str, np.ndarray]:
1204 |     """
1205 |     Naive uncalibrated baseline (NO deduplication weighting, NO transition model, NO HMM):
1206 |     Simply uses the latest valid thermal observation within last 6 steps as burning probability.
1207 |     """
1208 |     sub = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step) & tp_sc["is_valid"]]
1209 |     burnable = geom["burnable"]
1210 |     pb = np.zeros(TOTAL_CELLS, dtype=np.float64)
1211 |     pa = np.zeros(TOTAL_CELLS, dtype=np.float64)
1212 |     last_ev = np.full(TOTAL_CELLS, -1, dtype=np.int64)
1213 |     for ev, cidx, val in zip(sub["event_step"].to_numpy(), sub["idx"].to_numpy(), sub["thermal_frac"].to_numpy()):
1214 |         c_i = int(cidx)
1215 |         ev_i = int(ev)
1216 |         if val >= 0.55:
1217 |             pa[c_i] = max(pa[c_i], float(val))
1218 |         if ev_i >= cutoff_step - 5 and ev_i >= last_ev[c_i]:
1219 |             last_ev[c_i] = ev_i
1220 |             pb[c_i] = float(val)
1221 |     # Naive 1-ring dilation from pb > 0.5
1222 |     pb = np.where(burnable == 1, pb, 0.0)
1223 |     pa = np.where(burnable == 1, np.maximum(pa, pb), 0.0)
1224 |     p3 = np.zeros(TOTAL_CELLS, dtype=np.float64)
1225 |     p6 = np.zeros(TOTAL_CELLS, dtype=np.float64)
1226 |     hot = (pb >= 0.55).astype(np.float64)
1227 |     for src, dst, _, _, _, _, _, _ in geom["edges"]:
1228 |         p3[dst] = np.maximum(p3[dst], hot[src] * 0.25)
1229 |         p6[dst] = np.maximum(p6[dst], hot[src] * 0.45)
1230 |     p3 = np.where((burnable == 1) & (pa < 0.5), p3, 0.0)
1231 |     p6 = np.where((burnable == 1) & (pa < 0.5), p6, 0.0)
1232 |     return {"p_burning_now": pb, "p_affected_now": pa, "p_new_affected_3": p3, "p_new_affected_6": p6}
1233 | 
1234 | 
1235 | # ==============================================================================
1236 | # STAGE 4: WIND-INVARIANT CELL CALIBRATION HEAD (LOCO-CV ON CAL01)
1237 | # ==============================================================================
1238 | CAL_HEAD_FEATURES = [
1239 |     "logit_p_burn",
1240 |     "logit_p_aff",
1241 |     "logit_p_n3",
1242 |     "logit_p_n6",
1243 |     "p_burn",
1244 |     "p_aff",
1245 |     "p_n3",
1246 |     "p_n6",
1247 |     "max_nbr_p_burn",
1248 |     "mean_nbr_p_burn",
1249 |     "max_nbr_p_aff",
1250 |     "recent_obs_mean",
1251 |     "recent_obs_max",
1252 |     "has_recent_obs",
1253 |     "obs_logodds_burn",
1254 |     "staleness",
1255 |     "conflict",
1256 |     "fuel_density",
1257 |     "fuel_moisture",
1258 |     "wind_speed_ms",
1259 | ]
1260 | 
1261 | 
1262 | def build_head_features(res: Dict, geom: Dict, cutoff_step: int) -> np.ndarray:
1263 |     pb = res["p_burning_now"]
1264 |     pa = res["p_affected_now"]
1265 |     n3 = res["p_new_affected_3"]
1266 |     n6 = res["p_new_affected_6"]
1267 |     max_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
1268 |     sum_nb_b = np.zeros(TOTAL_CELLS, dtype=np.float64)
1269 |     cnt_nb = np.zeros(TOTAL_CELLS, dtype=np.float64)
1270 |     max_nb_a = np.zeros(TOTAL_CELLS, dtype=np.float64)
1271 |     for src, dst, _, _, _, _, _, _ in geom["edges"]:
1272 |         np.maximum.at(max_nb_b, dst, pb[src])
1273 |         np.add.at(sum_nb_b, dst, pb[src])
1274 |         np.add.at(cnt_nb, dst, 1.0)
1275 |         np.maximum.at(max_nb_a, dst, pa[src])
1276 |     mean_nb_b = sum_nb_b / np.maximum(cnt_nb, 1.0)
1277 |     ws = res["weatherTimeline"][cutoff_step]["windSpeedMs"]
1278 |     return np.column_stack([
1279 |         logit(pb),
1280 |         logit(pa),
1281 |         logit(n3),
1282 |         logit(n6),
1283 |         pb,
1284 |         pa,
1285 |         n3,
1286 |         n6,
1287 |         max_nb_b,
1288 |         mean_nb_b,
1289 |         max_nb_a,
1290 |         res["recent_obs_mean"],
1291 |         res["recent_obs_max"],
1292 |         (res["recent_obs_count"] > 0).astype(np.float64),
1293 |         np.clip(res["obs_logodds_burning"], -8.0, 8.0),
1294 |         res["staleness"],
1295 |         res["conflict"],
1296 |         geom["fd"],
1297 |         geom["fm"],
1298 |         np.full(TOTAL_CELLS, ws, dtype=np.float64),
1299 |     ])
1300 | 
1301 | 
1302 | # ==============================================================================
1303 | # STAGE 5: UNCERTAINTY-AWARE CONTAINMENT OPTIMIZER (EXACT U1..U6 CONSTRAINTS)
1304 | # ==============================================================================
1305 | def optimize_containment_plan(
1306 |     res: Dict,
1307 |     geom: Dict,
1308 |     res_df: pd.DataFrame,
1309 |     strategy: str = "UNCERTAINTY_AWARE",
1310 | ) -> Dict:
1311 |     """
1312 |     Assigns the exact 6 operational units (U1..U6) from core_reference/resources.csv
1313 |     obeying start_cell, speed_m_per_min, capacity_cells, cooldown_min.
1314 |     Each unit receives a contiguous-prioritized target list up to capacity_cells.
1315 |     """
1316 |     burnable = geom["burnable"]
1317 |     pb = res["p_burning_now"]
1318 |     n3 = res["p_new_affected_3"]
1319 |     n6 = res["p_new_affected_6"]
1320 |     unc = res["uncertainty"]
1321 |     fd = geom["fd"]
1322 |     obs_max = res["recent_obs_max"]
1323 | 
1324 |     if strategy == "UNCERTAINTY_AWARE":
1325 |         # Protect high expected new spread + active head + modest value-of-information near front
1326 |         score_map = np.where(
1327 |             burnable == 1,
1328 |             (1.35 * n6 + 0.90 * n3 + 0.55 * pb) * (0.65 + 0.70 * fd) + 0.14 * unc * np.maximum(n6, pb),
1329 |             0.0,
1330 |         )
1331 |     else:
1332 |         # Naive baseline: chase raw observed high thermal readings only (blind to blackout & wind shift!)
1333 |         score_map = np.where(burnable == 1, obs_max * 1.0, 0.0)
1334 | 
1335 |     claimed = np.zeros(TOTAL_CELLS, dtype=bool)
1336 |     assignments = []
1337 |     total_exp_saved_6 = 0.0
1338 |     total_exp_active = 0.0
1339 |     total_cells_assigned = 0
1340 | 
1341 |     for _, u in res_df.iterrows():
1342 |         uid = str(u["unit_id"])
1343 |         cur_idx = cell_id_to_idx(str(u["start_cell"]))
1344 |         speed = float(u["speed_m_per_min"])
1345 |         cap = int(u["capacity_cells"])
1346 |         cooldown = float(u["cooldown_min"])
1347 | 
1348 |         targets = []
1349 |         cum_time = 0.0
1350 |         for step_k in range(cap):
1351 |             cr, cc = cur_idx // GRID_W, cur_idx % GRID_W
1352 |             rr = np.arange(TOTAL_CELLS) // GRID_W
1353 |             cc_all = np.arange(TOTAL_CELLS) % GRID_W
1354 |             dist_m = np.hypot((rr - cr) * CELL_SIZE_M, (cc_all - cc) * CELL_SIZE_M)
1355 |             travel_min = dist_m / speed
1356 |             # Mild travel penalty keeps units fast & responsive within 60-min horizon
1357 |             eff = np.where((~claimed) & (score_map > 0.02), score_map / (1.0 + 0.015 * travel_min), -1.0)
1358 |             best_idx = int(np.argmax(eff))
1359 |             if eff[best_idx] <= 0.0:
1360 |                 break
1361 |             claimed[best_idx] = True
1362 |             t_min = float(travel_min[best_idx])
1363 |             cum_time += t_min
1364 |             targets.append({
1365 |                 "cellId": idx_to_cell_id(best_idx),
1366 |                 "row": int(best_idx // GRID_W),
1367 |                 "col": int(best_idx % GRID_W),
1368 |                 "travelMin": round(t_min, 1),
1369 |                 "pBurningNow": round(float(pb[best_idx]), 4),
1370 |                 "pNewAffected6": round(float(n6[best_idx]), 4),
1371 |                 "uncertainty": round(float(unc[best_idx]), 4),
1372 |                 "priorityScore": round(float(eff[best_idx]), 4),
1373 |             })
1374 |             total_exp_saved_6 += float(n6[best_idx])
1375 |             total_exp_active += float(pb[best_idx])
1376 |             total_cells_assigned += 1
1377 |             cur_idx = best_idx
1378 | 
1379 |         assignments.append({
1380 |             "unitId": uid,
1381 |             "startCell": str(u["start_cell"]),
1382 |             "speedMPerMin": speed,
1383 |             "capacityCells": cap,
1384 |             "cooldownMin": cooldown,
1385 |             "assignedCount": len(targets),
1386 |             "remainingCapacity": cap - len(targets),
1387 |             "totalRouteTimeMin": round(cum_time, 1),
1388 |             "targets": targets,
1389 |         })
1390 | 
1391 |     return {
1392 |         "strategy": strategy,
1393 |         "totalCellsAssigned": total_cells_assigned,
1394 |         "expectedNewSpreadCovered60m": round(total_exp_saved_6, 3),
1395 |         "expectedActiveFrontCovered": round(total_exp_active, 3),
1396 |         "units": assignments,
1397 |     }
1398 | 
1399 | 
1400 | def main():
1401 |     t0 = time.time()
1402 |     print("=== THE BLACKOUT: Real Offline ML Training & Evaluation ===")
1403 | 
1404 |     # Stage 0
1405 |     terrain_df, weather_ref_df, res_df, core_stats = clean_core_reference()
1406 |     tp_df, wp_df, pkt_stats = clean_packets_all()
1407 |     geom = precompute_neighbor_geometry(terrain_df)
1408 |     print(f"[Stage 0] Terrain={core_stats['terrain']['cleanRows']} (dups={core_stats['terrain']['duplicatesDropped']}, ft->m={core_stats['terrain']['elevFtConverted']})")
1409 |     print(f"[Stage 0] Thermal={pkt_stats['thermal']['validRows']} valid / {pkt_stats['thermal']['rawRows']} raw (dups={pkt_stats['thermal']['duplicatesDropped']}, neg={pkt_stats['thermal']['negativeSentinelsDropped']}, over={pkt_stats['thermal']['overRangeDropped']})")
1410 |     print(f"[Stage 0] Weather={pkt_stats['weather']['uniqueRows']} unique / {pkt_stats['weather']['rawRows']} raw (ws_rej={pkt_stats['weather']['windSpeedRejected']}, wd_rej={pkt_stats['weather']['windDirRejected']})")
1411 | 
1412 |     # Stage 1: Transition Model
1413 |     trans_model = train_transition_model()
1414 |     print(
1415 |         f"[Stage 1] Transition winner={trans_model['winner']} | "
1416 |         f"LogReg ROC={trans_model['metrics']['logisticL2']['rocAuc']:.4f} LL={trans_model['metrics']['logisticL2']['logLoss']:.4f} | "
1417 |         f"MLP ROC={trans_model['metrics']['mlp2Layer']['rocAuc']:.4f} LL={trans_model['metrics']['mlp2Layer']['logLoss']:.4f} | "
1418 |         f"Naive LL={trans_model['metrics']['naiveBaseline']['logLoss']:.4f}"
1419 |     )
1420 | 
1421 |     # Load CAL01 truth
1422 |     truth_df = pd.read_csv(DATA_DIR / "calibration_truth.csv")
1423 |     truth_df["idx"] = truth_df["cell_id"].map(cell_id_to_idx)
1424 |     truth_map: Dict[int, Dict[str, np.ndarray]] = {}
1425 |     cutoffs = sorted(int(c) for c in truth_df["cutoff_step"].unique())
1426 |     for cut in cutoffs:
1427 |         sub = truth_df[truth_df["cutoff_step"] == cut].sort_values("idx")
1428 |         truth_map[cut] = {
1429 |             "burning": sub["burning_now"].to_numpy(dtype=np.float64),
1430 |             "affected": sub["affected_now"].to_numpy(dtype=np.float64),
1431 |             "new3": sub["new_affected_3"].to_numpy(dtype=np.float64),
1432 |             "new6": sub["new_affected_6"].to_numpy(dtype=np.float64),
1433 |             "burnable": sub["burnable"].to_numpy(dtype=np.int64),
1434 |         }
1435 | 
1436 |     tp_cal = tp_df[tp_df["scenario_id"] == "CAL01"].reset_index(drop=True)
1437 |     wp_cal = wp_df[wp_df["scenario_id"] == "CAL01"].reset_index(drop=True)
1438 | 
1439 |     # Stage 2: Observation Model (LOCO-CV check + full fit)
1440 |     obs_loco = eval_observation_model_loco(tp_cal, truth_map)
1441 |     obs_model_full = fit_observation_model(tp_cal, truth_map)
1442 |     print(
1443 |         f"[Stage 2] Obs LOCO-CV: CalibratedBayes ROC={obs_loco['calibratedBayes']['rocAuc']:.4f} LL={obs_loco['calibratedBayes']['logLoss']:.4f} Brier={obs_loco['calibratedBayes']['brier']:.4f} | "
1444 |         f"RawThermal ROC={obs_loco['rawThermalValue']['rocAuc']:.4f} LL={obs_loco['rawThermalValue']['logLoss']:.4f}"
1445 |     )
1446 | 
1447 |     # Stage 3: Tune (burn_duration_k, spread_scale, obs_weight) strictly on CAL01!
1448 |     print("[Stage 3] Grid-tuning causal semi-Markov HMM filter on CAL01...")
1449 |     best_cfg = None
1450 |     best_score = float("inf")
1451 |     grid_results = []
1452 |     for k in [3, 4, 5, 6]:
1453 |         for s_scale in [0.42, 0.50, 0.58]:
1454 |             for ow in [0.4, 0.7, 1.0]:
1455 |                 # Average LogLoss across all 4 targets on CAL01 checkpoints (using LOCO obs model!)
1456 |                 losses = []
1457 |                 for cut in cutoffs:
1458 |                     obs_fold = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
1459 |                     res = run_causal_hmm_filter(
1460 |                         geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
1461 |                         cutoff_step=cut, burn_duration_k=k, spread_scale=s_scale, obs_weight=ow,
1462 |                     )
1463 |                     t = truth_map[cut]
1464 |                     losses.append(
1465 |                         0.30 * log_loss(t["burning"], res["p_burning_now"])
1466 |                         + 0.25 * log_loss(t["affected"], res["p_affected_now"])
1467 |                         + 0.22 * log_loss(t["new3"], res["p_new_affected_3"])
1468 |                         + 0.23 * log_loss(t["new6"], res["p_new_affected_6"])
1469 |                     )
1470 |                 avg_ll = float(np.mean(losses))
1471 |                 grid_results.append({"k": k, "spreadScale": s_scale, "obsWeight": ow, "weightedLogLoss": round(avg_ll, 5)})
1472 |                 if avg_ll < best_score:
1473 |                     best_score = avg_ll
1474 |                     best_cfg = {"burnDurationK": k, "spreadScale": s_scale, "obsWeight": ow}
1475 |     print(f"[Stage 3] Best HMM config: {best_cfg} weightedLogLoss={best_score:.5f}")
1476 | 
1477 |     # Collect per-checkpoint outputs for CAL01 under 3 regimes:
1478 |     # (a) Naive latest packet, (b) Physics-ML only (no sensors), (c) Full Causal HMM-ML
1479 |     hmm_cache: Dict[int, Dict] = {}
1480 |     phys_only_cache: Dict[int, Dict] = {}
1481 |     naive_cache: Dict[int, Dict] = {}
1482 |     head_X: Dict[int, np.ndarray] = {}
1483 | 
1484 |     for cut in cutoffs:
1485 |         obs_fold = fit_observation_model(tp_cal, truth_map, exclude_cutoff=cut)
1486 |         hmm_cache[cut] = run_causal_hmm_filter(
1487 |             geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
1488 |             cutoff_step=cut,
1489 |             burn_duration_k=best_cfg["burnDurationK"],
1490 |             spread_scale=best_cfg["spreadScale"],
1491 |             obs_weight=best_cfg["obsWeight"],
1492 |             use_sensors=True,
1493 |         )
1494 |         phys_only_cache[cut] = run_causal_hmm_filter(
1495 |             geom, trans_model, obs_fold, tp_cal, wp_cal, weather_ref_df,
1496 |             cutoff_step=cut,
1497 |             burn_duration_k=best_cfg["burnDurationK"],
1498 |             spread_scale=best_cfg["spreadScale"],
1499 |             obs_weight=best_cfg["obsWeight"],
1500 |             use_sensors=False,
1501 |         )
1502 |         naive_cache[cut] = make_naive_latest_baseline(tp_cal, geom, cut)
1503 |         head_X[cut] = build_head_features(hmm_cache[cut], geom, cut)
1504 | 
1505 |     # Stage 4: LOCO-CV Calibrated Meta-Head (wind-invariant!) per target
1506 |     targets = [
1507 |         ("burning_now", "burning", "p_burning_now"),
1508 |         ("affected_now", "affected", "p_affected_now"),
1509 |         ("new_affected_3", "new3", "p_new_affected_3"),
1510 |         ("new_affected_6", "new6", "p_new_affected_6"),
1511 |     ]
1512 | 
1513 |     cal_heads: Dict[str, Dict] = {}
1514 |     eval_summary: Dict[str, Dict] = {}
1515 |     per_cutoff_eval: List[Dict] = []
1516 | 
1517 |     burnable_mask = geom["burnable"] == 1
1518 |     for t_name, t_key, p_key in targets:
1519 |         y_all, p_naive_all, p_phys_all, p_hmm_all, p_head_all = [], [], [], [], []
1520 |         for cut in cutoffs:
1521 |             tr_cuts = [c for c in cutoffs if c != cut]
1522 |             X_tr_raw = np.vstack([head_X[c][burnable_mask] for c in tr_cuts])
1523 |             y_tr = np.concatenate([truth_map[c][t_key][burnable_mask] for c in tr_cuts])
1524 |             X_va_raw = head_X[cut][burnable_mask]
1525 |             y_va = truth_map[cut][t_key][burnable_mask]
1526 | 
1527 |             # Strict featurization ordering: scaler fit ONLY on train checkpoints
1528 |             mu = X_tr_raw.mean(axis=0)
1529 |             sd = np.where(X_tr_raw.std(axis=0) < 1e-6, 1.0, X_tr_raw.std(axis=0))
1530 |             X_tr = np.clip((X_tr_raw - mu) / sd, -6.0, 6.0)
1531 |             X_va = np.clip((X_va_raw - mu) / sd, -6.0, 6.0)
1532 | 
1533 |             # Strong L2 regularization prevents overfitting across 4 checkpoints
1534 |             lr_head = fit_logistic_l2(X_tr, y_tr, X_va, y_va, l2_grid=[0.01, 0.05, 0.1, 0.25], lr=0.08, steps=600)
1535 |             p_head_burn = sigmoid(X_va @ lr_head["w"] + lr_head["b"])
1536 |             p_head_full = np.zeros(TOTAL_CELLS, dtype=np.float64)
1537 |             p_head_full[burnable_mask] = p_head_burn
1538 | 
1539 |             y_all.append(truth_map[cut][t_key])
1540 |             p_naive_all.append(naive_cache[cut][p_key])
1541 |             p_phys_all.append(phys_only_cache[cut][p_key])
1542 |             p_hmm_all.append(hmm_cache[cut][p_key])
1543 |             p_head_all.append(p_head_full)
1544 | 
1545 |             per_cutoff_eval.append({
1546 |                 "cutoffStep": cut,
1547 |                 "target": t_name,
1548 |                 "hmm": metric_bundle(truth_map[cut][t_key], hmm_cache[cut][p_key]),
1549 |                 "stacked": metric_bundle(truth_map[cut][t_key], p_head_full),
1550 |                 "physicsOnly": metric_bundle(truth_map[cut][t_key], phys_only_cache[cut][p_key]),
1551 |                 "naive": metric_bundle(truth_map[cut][t_key], naive_cache[cut][p_key]),
1552 |             })
1553 | 
1554 |         y_cat = np.concatenate(y_all)
1555 |         pn_cat = np.concatenate(p_naive_all)
1556 |         pp_cat = np.concatenate(p_phys_all)
1557 |         ph_cat = np.concatenate(p_hmm_all)
1558 |         ps_cat = np.concatenate(p_head_all)
1559 | 
1560 |         m_naive = metric_bundle(y_cat, pn_cat)
1561 |         m_phys = metric_bundle(y_cat, pp_cat)
1562 |         m_hmm = metric_bundle(y_cat, ph_cat)
1563 |         m_stack = metric_bundle(y_cat, ps_cat)
1564 | 
1565 |         use_head = m_stack["logLoss"] < m_hmm["logLoss"] - 0.0005
1566 |         winner = "hmm_plus_calibrated_head" if use_head else "causal_hmm_ml"
1567 | 
1568 |         # Fit final full head on all 5 CAL01 checkpoints with strong L2=0.05
1569 |         X_full_raw = np.vstack([head_X[c][burnable_mask] for c in cutoffs])
1570 |         y_full = np.concatenate([truth_map[c][t_key][burnable_mask] for c in cutoffs])
1571 |         mu_f = X_full_raw.mean(axis=0)
1572 |         sd_f = np.where(X_full_raw.std(axis=0) < 1e-6, 1.0, X_full_raw.std(axis=0))
1573 |         X_full = np.clip((X_full_raw - mu_f) / sd_f, -6.0, 6.0)
1574 |         # Fixed conservative regularization chosen from LOCO stability
1575 |         fit_f = fit_logistic_l2(X_full, y_full, X_full, y_full, l2_grid=[0.05], lr=0.08, steps=650)
1576 | 
1577 |         cal_heads[t_name] = {
1578 |             "enabled": bool(use_head),
1579 |             "winner": winner,
1580 |             "means": [round(float(v), 6) for v in mu_f],
1581 |             "stds": [round(float(v), 6) for v in sd_f],
1582 |             "weights": [round(float(v), 6) for v in fit_f["w"]],
1583 |             "bias": round(float(fit_f["b"]), 6),
1584 |         }
1585 | 
1586 |         win_p = ps_cat if use_head else ph_cat
1587 |         eval_summary[t_name] = {
1588 |             "winner": winner,
1589 |             "naiveBaseline": m_naive,
1590 |             "physicsOnly": m_phys,
1591 |             "causalHmmMl": m_hmm,
1592 |             "hmmPlusHead": m_stack,
1593 |             "winnerCalibration": calibration_curve_bins(y_cat, win_p, bins=10),
1594 |         }
1595 |         print(
1596 |             f"[Stage 4] {t_name:14s} winner={winner:24s} | "
1597 |             f"Naive ROC={m_naive['rocAuc']:.4f} LL={m_naive['logLoss']:.4f} | "
1598 |             f"PhysOnly ROC={m_phys['rocAuc']:.4f} LL={m_phys['logLoss']:.4f} | "
1599 |             f"HMM ROC={m_hmm['rocAuc']:.4f} LL={m_hmm['logLoss']:.4f} | "
1600 |             f"Head ROC={m_stack['rocAuc']:.4f} LL={m_stack['logLoss']:.4f} Brier={m_stack['brier']:.4f} ECE={m_stack['ece']:.4f}"
1601 |         )
1602 | 
1603 |     def apply_final_heads(res: Dict, cut: int) -> Dict[str, np.ndarray]:
1604 |         X_raw = head_X_fn(res, cut)
1605 |         out = {}
1606 |         for t_name, _, p_key in targets:
1607 |             hd = cal_heads[t_name]
1608 |             if hd["enabled"]:
1609 |                 mu = np.array(hd["means"], dtype=np.float64)
1610 |                 sd = np.array(hd["stds"], dtype=np.float64)
1611 |                 w = np.array(hd["weights"], dtype=np.float64)
1612 |                 Xs = np.clip((X_raw - mu) / sd, -6.0, 6.0)
1613 |                 p = np.where(burnable_mask, sigmoid(Xs @ w + hd["bias"]), 0.0)
1614 |                 out[p_key] = p
1615 |             else:
1616 |                 out[p_key] = res[p_key].copy()
1617 |         # Enforce strict structural invariants
1618 |         out["p_affected_now"] = np.maximum(out["p_affected_now"], out["p_burning_now"])
1619 |         out["p_new_affected_6"] = np.maximum(out["p_new_affected_6"], out["p_new_affected_3"])
1620 |         return out
1621 | 
1622 |     def head_X_fn(res: Dict, cut: int) -> np.ndarray:
1623 |         return build_head_features(res, geom, cut)
1624 | 
1625 |     # Export BLIND01, BLIND02, and CAL01 forecasts + containment plans
1626 |     OUT_DIR.mkdir(parents=True, exist_ok=True)
1627 |     containment_compare = []
1628 |     scenario_summaries = {}
1629 | 
1630 |     for sc in ["CAL01", "BLIND01", "BLIND02"]:
1631 |         tp_sc = tp_df[tp_df["scenario_id"] == sc].reset_index(drop=True)
1632 |         wp_sc = wp_df[wp_df["scenario_id"] == sc].reset_index(drop=True)
1633 |         rows_out = []
1634 |         sc_ckpts = []
1635 |         for cut in cutoffs:
1636 |             res = run_causal_hmm_filter(
1637 |                 geom, trans_model, obs_model_full, tp_sc, wp_sc, weather_ref_df,
1638 |                 cutoff_step=cut,
1639 |                 burn_duration_k=best_cfg["burnDurationK"],
1640 |                 spread_scale=best_cfg["spreadScale"],
1641 |                 obs_weight=best_cfg["obsWeight"],
1642 |                 use_sensors=True,
1643 |             )
1644 |             final_p = apply_final_heads(res, cut)
1645 |             res_final = {**res, **final_p}
1646 | 
1647 |             opt_res = optimize_containment_plan(res_final, geom, res_df, strategy="UNCERTAINTY_AWARE")
1648 |             naive_res = optimize_containment_plan(res_final, geom, res_df, strategy="NAIVE_THERMAL")
1649 |             containment_compare.append({
1650 |                 "scenarioId": sc,
1651 |                 "cutoffStep": cut,
1652 |                 "uncertaintyAware": opt_res,
1653 |                 "naiveThermal": {
1654 |                     "strategy": naive_res["strategy"],
1655 |                     "totalCellsAssigned": naive_res["totalCellsAssigned"],
1656 |                     "expectedNewSpreadCovered60m": naive_res["expectedNewSpreadCovered60m"],
1657 |                     "expectedActiveFrontCovered": naive_res["expectedActiveFrontCovered"],
1658 |                 },
1659 |             })
1660 | 
1661 |             sc_ckpts.append({
1662 |                 "cutoffStep": cut,
1663 |                 "expectedBurningNow": round(float(final_p["p_burning_now"].sum()), 2),
1664 |                 "expectedAffectedNow": round(float(final_p["p_affected_now"].sum()), 2),
1665 |                 "expectedNew30m": round(float(final_p["p_new_affected_3"].sum()), 2),
1666 |                 "expectedNew60m": round(float(final_p["p_new_affected_6"].sum()), 2),
1667 |                 "meanUncertainty": round(float(res["uncertainty"][burnable_mask].mean()), 4),
1668 |                 "packetStats": res["packetStats"],
1669 |                 "weatherAtCutoff": res["weatherTimeline"][cut],
1670 |                 "detectedWindShifts": res["weatherMeta"]["detectedWindShifts"],
1671 |             })
1672 | 
1673 |             for cidx in range(TOTAL_CELLS):
1674 |                 rows_out.append({
1675 |                     "scenario_id": sc,
1676 |                     "cutoff_step": cut,
1677 |                     "cell_id": idx_to_cell_id(cidx),
1678 |                     "p_burning_now": round(float(final_p["p_burning_now"][cidx]), 6),
1679 |                     "p_affected_now": round(float(final_p["p_affected_now"][cidx]), 6),
1680 |                     "p_new_affected_3": round(float(final_p["p_new_affected_3"][cidx]), 6),
1681 |                     "p_new_affected_6": round(float(final_p["p_new_affected_6"][cidx]), 6),
1682 |                     "uncertainty": round(float(res["uncertainty"][cidx]), 6),
1683 |                     "conflict": round(float(res["conflict"][cidx]), 6),
1684 |                     "staleness": round(float(res["staleness"][cidx]), 6),
1685 |                 })
1686 | 
1687 |         out_csv = OUT_DIR / f"{sc}_forecasts.csv"
1688 |         pd.DataFrame(rows_out).to_csv(out_csv, index=False)
1689 |         scenario_summaries[sc] = sc_ckpts
1690 |         print(f"[Export] {out_csv.name}: {len(rows_out)} rows")
1691 | 
1692 |     # Save CAL01 CV evaluation CSV
1693 |     pd.DataFrame([
1694 |         {
1695 |             "cutoff_step": r["cutoffStep"],
1696 |             "target": r["target"],
1697 |             "hmm_roc_auc": r["hmm"]["rocAuc"],
1698 |             "hmm_pr_auc": r["hmm"]["prAuc"],
1699 |             "hmm_logloss": r["hmm"]["logLoss"],
1700 |             "hmm_brier": r["hmm"]["brier"],
1701 |             "hmm_f1": r["hmm"]["f1"],
1702 |             "stacked_roc_auc": r["stacked"]["rocAuc"],
1703 |             "stacked_logloss": r["stacked"]["logLoss"],
1704 |             "phys_only_roc_auc": r["physicsOnly"]["rocAuc"],
1705 |             "naive_roc_auc": r["naive"]["rocAuc"],
1706 |         }
1707 |         for r in per_cutoff_eval
1708 |     ]).to_csv(OUT_DIR / "CAL01_cv_evaluation.csv", index=False)
1709 | 
1710 |     # Save containment plans JSON
1711 |     with open(OUT_DIR / "containment_plans.json", "w") as fp:
1712 |         json.dump(containment_compare, fp, indent=2)
1713 | 
1714 |     duration = round(time.time() - t0, 2)
1715 | 
1716 |     # Save compact model artifact for native offline TypeScript inference
1717 |     MODELS_DIR.mkdir(parents=True, exist_ok=True)
1718 |     artifact = {
1719 |         "modelVersion": "blackout-hmm-ml-v1",
1720 |         "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
1721 |         "trainingDurationSec": duration,
1722 |         "seed": SEED,
1723 |         "gridWidth": GRID_W,
1724 |         "gridHeight": GRID_H,
1725 |         "cellSizeM": CELL_SIZE_M,
1726 |         "tickMinutes": TICK_MIN,
1727 |         "initialIgnitionCell": "C2015",
1728 |         "sources": SOURCES,
1729 |         "dataHygiene": {
1730 |             "core": core_stats,
1731 |             "packets": pkt_stats,
1732 |         },
1733 |         "transitionModel": trans_model,
1734 |         "observationModel": {
1735 |             **obs_model_full,
1736 |             "locoCvMetrics": obs_loco,
1737 |         },
1738 |         "hmmConfig": {
1739 |             **best_cfg,
1740 |             "tuningGrid": grid_results,
1741 |             "weightedLogLoss": round(best_score, 5),
1742 |         },
1743 |         "calibrationHeads": {
1744 |             "featureNames": CAL_HEAD_FEATURES,
1745 |             "targets": cal_heads,
1746 |         },
1747 |         "cal01LocoEvaluation": eval_summary,
1748 |         "cal01PerCutoff": per_cutoff_eval,
1749 |         "scenarioSummaries": scenario_summaries,
1750 |     }
1751 |     model_path = MODELS_DIR / "blackout_models_v1.json"
1752 |     with open(model_path, "w") as fp:
1753 |         json.dump(artifact, fp, separators=(",", ":"))
1754 | 
1755 |     report_path = OUT_DIR / "blackout_training_report.json"
1756 |     with open(report_path, "w") as fp:
1757 |         json.dump(artifact, fp, indent=2)
1758 | 
1759 |     print(f"[Done] Saved {model_path.name} ({model_path.stat().st_size / 1024:.1f} KB) in {duration:.2f}s")
1760 | 
1761 | 
1762 | if __name__ == "__main__":
1763 |     main()
```
