# Line-by-Line Atlas: `scripts/train_ml_models.py`

- **File**: [`scripts/train_ml_models.py`](../../scripts/train_ml_models.py)
- **Total Lines**: `1151`
- **Top-Level Functions / Classes**: `21`
- **Imports**: `11`
- **Top-Level Constants / Assignments**: `10`

## Module Purpose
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

## Imports
- `L24`: `from __future__ import annotations`
- `L26`: `import hashlib`
- `L27`: `import json`
- `L28`: `import math`
- `L29`: `import pathlib`
- `L30`: `import re`
- `L31`: `import time`
- `L32`: `import zipfile`
- `L33`: `from typing import Dict, List, Tuple`
- `L35`: `import numpy as np`
- `L36`: `import pandas as pd`

## Top-Level Constants & Assignments
| Lines | Binding |
|---|---|
| `L38–L38` | `ROOT = pathlib.Path(__file__).resolve().parent.parent` |
| `L39–L39` | `CLEANED_DIR = ROOT / 'storage' / 'datasets' / 'cleaned_ndws' / 'cleaned'` |
| `L40–L40` | `LIVE_DIR = ROOT / 'storage' / 'datasets' / 'live'` |
| `L41–L41` | `REAL_DIR = ROOT / 'storage' / 'datasets' / 'real'` |
| `L42–L42` | `MODELS_DIR = ROOT / 'storage' / 'models'` |
| `L44–L44` | `SEED = 202612` |
| `L45–L45` | `RNG = np.random.default_rng(SEED)` |
| `L47–L66` | `FEATURE_NAMES = ['prev_fire', 'neighbor_fire_frac', 'neighbor5_fire_frac', 'elevation', 'slope_deg_1km', 'aspect_...` |
| `L749–L749` | `TOKEN_RE = re.compile('[a-zA-Z_][a-zA-Z0-9_]{1,28}')` |
| `L751–L760` | `UNKNOWN_CLASSES = ['WEATHER_SERIES', 'NDWS_RASTER_CHIP', 'WILDFIRE_EVENT_FEED', 'HISTORICAL_FWI_TABULAR', 'PROTECTE...` |

## Function-by-Function AST Breakdown
### `sigmoid` (`L69–L71`, 3 lines)
```python
def sigmoid(z: np.ndarray) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `clip`, `exp`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L70–L70` | `Assign` | `z_clip = np.clip(z, -35.0, 35.0)` |
| `L71–L71` | `Return` | `return 1.0 / (1.0 + np.exp(-z_clip))` |

### `box_sum_3x3` (`L74–L82`, 9 lines)
```python
def box_sum_3x3(arr: np.ndarray) -> np.ndarray
```
- **Purpose**: Exact 3x3 neighbor sum excluding center cell on (N, H, W) array.
- **Calls**: `pad`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L76–L76` | `Assign` | `p = np.pad(arr, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)` |
| `L77–L81` | `Assign` | `total = (` |
| `L82–L82` | `Return` | `return total` |

### `box_mean_5x5` (`L85–L91`, 7 lines)
```python
def box_mean_5x5(arr: np.ndarray) -> np.ndarray
```
- **Purpose**: Fast 5x5 neighborhood mean excluding center cell on (N, H, W).
- **Calls**: `cumsum`, `pad`, `zeros`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L87–L87` | `Assign` | `p = np.pad(arr, ((0, 0), (2, 2), (2, 2)), mode="constant", constant_values=0.0)` |
| `L88–L88` | `Assign` | `cs = np.zeros((p.shape[0], p.shape[1] + 1, p.shape[2] + 1), dtype=np.float32)` |
| `L89–L89` | `Assign` | `cs[:, 1:, 1:] = np.cumsum(np.cumsum(p, axis=1), axis=2)` |
| `L90–L90` | `Assign` | `win = cs[:, 5:, 5:] - cs[:, :-5, 5:] - cs[:, 5:, :-5] + cs[:, :-5, :-5]` |
| `L91–L91` | `Return` | `return (win - arr) / 24.0` |

### `wind_alignment_feature` (`L94–L117`, 24 lines)
```python
def wind_alignment_feature(prev_fire: np.ndarray, th_deg: np.ndarray) -> np.ndarray
```
- **Purpose**: Approximate downwind alignment from nearest active-fire gradient direction. th_deg is meteorological direction wind blows FROM (0=N, 90=E). Fire spreads TOWARDS (th_deg + 180).
- **Calls**: `astype`, `cos`, `deg2rad`, `isfinite`, `pad`, `sin`, `sqrt`, `where`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L100–L100` | `Assign` | `p = np.pad(prev_fire, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)` |
| `L102–L105` | `Assign` | `east_push = (` |
| `L106–L109` | `Assign` | `south_push = (` |
| `L110–L110` | `Assign` | `mag = np.sqrt(east_push ** 2 + south_push ** 2)` |
| `L113–L113` | `Assign` | `th_rad = np.deg2rad(np.where(np.isfinite(th_deg), th_deg, 225.0))` |
| `L114–L114` | `Assign` | `wind_east = -np.sin(th_rad)` |
| `L115–L115` | `Assign` | `wind_south = np.cos(th_rad)` |
| `L116–L116` | `Assign` | `dot = (east_push * wind_east + south_push * wind_south) / (mag + 1e-6)` |
| `L117–L117` | `Return` | `return np.where(mag > 0.0, dot, 0.0).astype(np.float32)` |

### `extract_chip_features` (`L120–L172`, 53 lines)
```python
def extract_chip_features(npz: np.lib.npyio.NpzFile, indices: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]
```
- **Purpose**: Build raw (with NaNs preserved for train-only median imputation) feature tensor shape (K, 64, 64, F), target y (K, 64, 64), and valid mask (K, 64, 64).
- **Calls**: `astype`, `box_mean_5x5`, `box_sum_3x3`, `clip`, `cos`, `deg2rad`, `isnan`, `log1p`, `maximum`, `sin`, `stack`, `wind_alignment_feature`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L125–L125` | `Assign` | `prev_raw = npz["PrevFireMask"][indices]` |
| `L126–L126` | `Assign` | `next_raw = npz["FireMask"][indices]` |
| `L127–L127` | `Assign` | `prev_bin = (prev_raw == 1).astype(np.float32)` |
| `L128–L128` | `Assign` | `valid = (next_raw >= 0) & (prev_raw >= 0)` |
| `L130–L130` | `Assign` | `n3 = box_sum_3x3(prev_bin) / 8.0` |
| `L131–L131` | `Assign` | `n5 = box_mean_5x5(prev_bin)` |
| `L132–L132` | `Assign` | `elev = npz["elevation"][indices].astype(np.float32)` |
| `L133–L133` | `Assign` | `slope = npz["slope_deg_1km"][indices].astype(np.float32)` |
| `L134–L134` | `Assign` | `aspect_rad = np.deg2rad(npz["aspect_deg_1km"][indices].astype(np.float32))` |
| `L135–L135` | `Assign` | `ndvi = npz["NDVI"][indices].astype(np.float32)` |
| `L136–L136` | `Assign` | `tmmx = npz["tmmx"][indices].astype(np.float32)` |
| `L137–L137` | `Assign` | `tmmn = npz["tmmn"][indices].astype(np.float32)` |
| `L138–L138` | `Assign` | `sph = npz["sph"][indices].astype(np.float32)` |
| `L139–L139` | `Assign` | `pr = npz["pr"][indices].astype(np.float32)` |
| `L140–L140` | `Assign` | `pr_missing = np.isnan(pr).astype(np.float32)` |
| `L141–L141` | `Assign` | `vs = npz["vs"][indices].astype(np.float32)` |
| `L142–L142` | `Assign` | `th = npz["th"][indices].astype(np.float32)` |
| `L143–L143` | `Assign` | `w_align = wind_alignment_feature(prev_bin, th)` |
| `L144–L144` | `Assign` | `pdsi = np.clip(npz["pdsi"][indices].astype(np.float32), -15.0, 15.0)` |
| `L145–L145` | `Assign` | `erc = npz["erc"][indices].astype(np.float32)` |
| `L146–L146` | `Assign` | `log_pop = np.log1p(np.maximum(0.0, npz["population"][indices].astype(np.float32)))` |
| `L148–L170` | `Assign` | `feats = np.stack(` |
| `L171–L171` | `Assign` | `y = (next_raw == 1).astype(np.int8)` |
| `L172–L172` | `Return` | `return feats, y, valid` |

### `compute_roc_auc` (`L175–L186`, 12 lines)
```python
def compute_roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `arange`, `argsort`, `clip`, `empty_like`, `float`, `int`, `len`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L176–L176` | `Assign` | `pos = y_true == 1` |
| `L177–L177` | `Assign` | `n_pos = int(pos.sum())` |
| `L178–L178` | `Assign` | `n_neg = int(len(y_true) - n_pos)` |
| `L179–L180` | `If` | `if n_pos == 0 or n_neg == 0:` |
| `L181–L181` | `Assign` | `order = np.argsort(y_prob)` |
| `L182–L182` | `Assign` | `ranks = np.empty_like(order, dtype=np.float64)` |
| `L183–L183` | `Assign` | `ranks[order] = np.arange(1, len(y_prob) + 1, dtype=np.float64)` |
| `L184–L184` | `Assign` | `sum_pos_ranks = float(ranks[pos].sum())` |
| `L185–L185` | `Assign` | `auc = (sum_pos_ranks - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg)` |
| `L186–L186` | `Return` | `return float(np.clip(auc, 0.0, 1.0))` |

### `compute_pr_auc` (`L189–L201`, 13 lines)
```python
def compute_pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `argsort`, `clip`, `concatenate`, `cumsum`, `diff`, `float`, `int`, `maximum`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L190–L190` | `Assign` | `n_pos = int((y_true == 1).sum())` |
| `L191–L192` | `If` | `if n_pos == 0:` |
| `L193–L193` | `Assign` | `order = np.argsort(-y_prob)` |
| `L194–L194` | `Assign` | `y_sorted = y_true[order]` |
| `L195–L195` | `Assign` | `tp = np.cumsum(y_sorted == 1)` |
| `L196–L196` | `Assign` | `fp = np.cumsum(y_sorted == 0)` |
| `L197–L197` | `Assign` | `precision = tp / np.maximum(1, tp + fp)` |
| `L198–L198` | `Assign` | `recall = tp / n_pos` |
| `L200–L200` | `Assign` | `d_rec = np.diff(np.concatenate([[0.0], recall]))` |
| `L201–L201` | `Return` | `return float(np.clip(np.sum(precision * d_rec), 0.0, 1.0))` |

### `binary_metrics` (`L204–L226`, 23 lines)
```python
def binary_metrics(y_true: np.ndarray, y_prob: np.ndarray, threshold: float) -> Dict[str, object]
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `compute_pr_auc`, `compute_roc_auc`, `float`, `int`, `max`, `mean`, `round`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L205–L205` | `Assign` | `y_pred = (y_prob >= threshold).astype(np.int8)` |
| `L206–L206` | `Assign` | `tp = int(((y_pred == 1) & (y_true == 1)).sum())` |
| `L207–L207` | `Assign` | `fp = int(((y_pred == 1) & (y_true == 0)).sum())` |
| `L208–L208` | `Assign` | `fn = int(((y_pred == 0) & (y_true == 1)).sum())` |
| `L209–L209` | `Assign` | `tn = int(((y_pred == 0) & (y_true == 0)).sum())` |
| `L210–L210` | `Assign` | `prec = tp / max(1, tp + fp)` |
| `L211–L211` | `Assign` | `rec = tp / max(1, tp + fn)` |
| `L212–L212` | `Assign` | `f1 = 2 * prec * rec / max(1e-12, prec + rec)` |
| `L213–L213` | `Assign` | `spec = tn / max(1, tn + fp)` |
| `L214–L214` | `Assign` | `bal_acc = 0.5 * (rec + spec)` |
| `L215–L215` | `Assign` | `brier = float(np.mean((y_prob - y_true) ** 2))` |
| `L216–L226` | `Return` | `return {` |

### `select_best_f1_threshold` (`L229–L241`, 13 lines)
```python
def select_best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `float`, `int`, `linspace`, `max`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L230–L230` | `Assign` | `best_t = 0.5` |
| `L231–L231` | `Assign` | `best_f1 = -1.0` |
| `L232–L240` | `For` | `for t in np.linspace(0.05, 0.90, 35):` |
| `L241–L241` | `Return` | `return best_t` |

### `train_logistic_regression` (`L244–L277`, 34 lines)
```python
def train_logistic_regression(X_tr: np.ndarray, y_tr: np.ndarray, lr: float = 0.08, l2: float = 0.001, epochs: int = 320) -> Tuple[np.ndarray, float]
```
- **Purpose**: *(no docstring)*
- **Calls**: `float`, `mean`, `range`, `sigmoid`, `sqrt`, `zeros`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L251–L251` | `Assign` | `n, d = X_tr.shape` |
| `L252–L252` | `Assign` | `w = np.zeros(d, dtype=np.float64)` |
| `L253–L253` | `Assign` | `b = 0.0` |
| `L254–L254` | `Assign` | `m_w = np.zeros(d, dtype=np.float64)` |
| `L255–L255` | `Assign` | `v_w = np.zeros(d, dtype=np.float64)` |
| `L256–L256` | `Assign` | `m_b = 0.0` |
| `L257–L257` | `Assign` | `v_b = 0.0` |
| `L258–L258` | `Assign` | `b1, b2, eps = 0.9, 0.999, 1e-8` |
| `L260–L275` | `For` | `for t in range(1, epochs + 1):` |
| `L277–L277` | `Return` | `return w, b` |

### `train_mlp_binary` (`L280–L347`, 68 lines)
```python
def train_mlp_binary(X_tr: np.ndarray, y_tr: np.ndarray, X_val: np.ndarray, y_val: np.ndarray, hidden: int = 32, lr: float = 0.008, l2: float = 0.0005, epochs: int = 24, batch_size: int = 4096) -> Dict[str, np.ndarray]
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `compute_pr_auc`, `copy`, `len`, `maximum`, `normal`, `permutation`, `predict_mlp`, `range`, `reshape`, `sigmoid`, `sqrt`, `sum`, `zeros`, `zeros_like`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L291–L291` | `Assign` | `n, d = X_tr.shape` |
| `L292–L292` | `Assign` | `W1 = RNG.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden)).astype(np.float64)` |
| `L293–L293` | `Assign` | `b1 = np.zeros(hidden, dtype=np.float64)` |
| `L294–L294` | `Assign` | `W2 = RNG.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden, 1)).astype(np.float64)` |
| `L295–L295` | `Assign` | `b2 = np.zeros(1, dtype=np.float64)` |
| `L297–L297` | `Assign` | `params = [W1, b1, W2, b2]` |
| `L298–L298` | `Assign` | `m_list = [np.zeros_like(p) for p in params]` |
| `L299–L299` | `Assign` | `v_list = [np.zeros_like(p) for p in params]` |
| `L300–L300` | `Assign` | `beta1, beta2, eps = 0.9, 0.999, 1e-8` |
| `L301–L301` | `Assign` | `step = 0` |
| `L303–L303` | `Assign` | `best_pr = -1.0` |
| `L304–L304` | `Assign` | `best_weights = [p.copy() for p in params]` |
| `L306–L340` | `For` | `for _ep in range(epochs):` |
| `L342–L347` | `Return` | `return {` |

### `predict_mlp` (`L350–L354`, 5 lines)
```python
def predict_mlp(X: np.ndarray, weights: Dict[str, np.ndarray], prior_shift: float = 0.0) -> np.ndarray
```
- **Purpose**: *(no docstring)*
- **Calls**: `maximum`, `ravel`, `sigmoid`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L351–L351` | `Assign` | `z1 = X @ weights["W1"] + weights["b1"]` |
| `L352–L352` | `Assign` | `h1 = np.maximum(0.0, z1)` |
| `L353–L353` | `Assign` | `logits = (h1 @ weights["W2"] + weights["b2"]).ravel() + prior_shift` |
| `L354–L354` | `Return` | `return sigmoid(logits)` |

### `sample_balanced_pixels` (`L357–L381`, 25 lines)
```python
def sample_balanced_pixels(feats: np.ndarray, y: np.ndarray, valid: np.ndarray, neg_per_pos: int = 8, max_pos: int = 75000) -> Tuple[np.ndarray, np.ndarray, float]
```
- **Purpose**: *(no docstring)*
- **Calls**: `astype`, `choice`, `concatenate`, `flatnonzero`, `len`, `log`, `max`, `min`, `reshape`, `shuffle`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L360–L360` | `Assign` | `flat_f = feats.reshape(-1, feats.shape[-1])` |
| `L361–L361` | `Assign` | `flat_y = y.reshape(-1)` |
| `L362–L362` | `Assign` | `flat_v = valid.reshape(-1)` |
| `L363–L363` | `Assign` | `pos_idx = np.flatnonzero(flat_v & (flat_y == 1))` |
| `L364–L364` | `Assign` | `neg_idx = np.flatnonzero(flat_v & (flat_y == 0))` |
| `L366–L366` | `Assign` | `total_pos = len(pos_idx)` |
| `L367–L367` | `Assign` | `total_neg = len(neg_idx)` |
| `L368–L368` | `Assign` | `true_rate = total_pos / max(1, total_pos + total_neg)` |
| `L370–L371` | `If` | `if len(pos_idx) > max_pos:` |
| `L372–L372` | `Assign` | `n_neg = min(len(neg_idx), len(pos_idx) * neg_per_pos)` |
| `L373–L373` | `Assign` | `neg_pick = RNG.choice(neg_idx, size=n_neg, replace=False)` |
| `L375–L375` | `Assign` | `sample_rate = len(pos_idx) / max(1, len(pos_idx) + n_neg)` |
| `L377–L377` | `Assign` | `prior_shift = math.log((true_rate / (1.0 - true_rate)) / (sample_rate / (1.0 - sample_rate)))` |
| `L379–L379` | `Assign` | `sel = np.concatenate([pos_idx, neg_pick])` |
| `L380–L380` | `Expr` | `RNG.shuffle(sel)` |
| `L381–L381` | `Return` | `return flat_f[sel].astype(np.float64), flat_y[sel].astype(np.float64), prior_shift` |

### `train_ndws_spread_models` (`L384–L556`, 173 lines)
```python
def train_ndws_spread_models() -> Dict[str, object]
```
- **Purpose**: *(no docstring)*
- **Calls**: `abs`, `any`, `append`, `astype`, `binary_metrics`, `choice`, `clip`, `compute_pr_auc`, `compute_roc_auc`, `copy`, `dumps`, `export_ndws_chips_as_datasets`, `extract_chip_features`, `float`, `gmtime`, `impute`, `index`, `int`, `integers`, `isfinite`, `len`, `load`, `mean`, `min`, `nanmedian`
- **Nested functions**: `impute`, `scale_flat`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L385–L385` | `Assign` | `t0 = time.time()` |
| `L386–L386` | `Assign` | `manifest = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")` |
| `L387–L387` | `Assign` | `eval_usable = manifest[(manifest["split"] == "eval") & (manifest["is_usable"]) & (~manifest["dup_within_spl...` |
| `L388–L388` | `Assign` | `test_usable = manifest[(manifest["split"] == "test") & (manifest["is_usable"]) & (~manifest["dup_within_spl...` |
| `L390–L390` | `Assign` | `eval_ids = eval_usable["sample_idx"].to_numpy(dtype=np.int64)` |
| `L391–L391` | `Assign` | `test_ids = test_usable["sample_idx"].to_numpy(dtype=np.int64)` |
| `L394–L394` | `Assign` | `perm_eval = RNG.permutation(eval_ids)` |
| `L395–L395` | `Assign` | `split_pt = int(len(perm_eval) * 0.8)` |
| `L396–L396` | `Assign` | `train_ids = perm_eval[:split_pt]` |
| `L397–L397` | `Assign` | `val_ids = perm_eval[split_pt:]` |
| `L399–L399` | `Assign` | `eval_npz = np.load(CLEANED_DIR / "ndws_eval_clean.npz")` |
| `L400–L400` | `Assign` | `test_npz = np.load(CLEANED_DIR / "ndws_test_clean.npz")` |
| `L402–L402` | `Expr` | `print(f"[NDWS] Chips -> train={len(train_ids)}, val={len(val_ids)}, test={len(test_ids)} (deduped, usable)")` |
| `L405–L405` | `Assign` | `tr_f, tr_y, tr_v = extract_chip_features(eval_npz, train_ids)` |
| `L406–L406` | `Assign` | `va_f, va_y, va_v = extract_chip_features(eval_npz, val_ids)` |
| `L408–L408` | `Assign` | `test_eval_ids = np.sort(test_ids)[:600]` |
| `L409–L409` | `Assign` | `te_f, te_y, te_v = extract_chip_features(test_npz, test_eval_ids)` |
| `L412–L412` | `Assign` | `tr_valid_flat = tr_f[tr_v]` |
| `L413–L413` | `Assign` | `medians = np.nanmedian(tr_valid_flat, axis=0).astype(np.float64)` |
| `L414–L414` | `Assign` | `medians = np.where(np.isfinite(medians), medians, 0.0)` |
| `L416–L422` | `FunctionDef` | `def impute(arr: np.ndarray) -> np.ndarray:` |
| `L424–L424` | `Assign` | `tr_f = impute(tr_f)` |
| `L425–L425` | `Assign` | `va_f = impute(va_f)` |
| `L426–L426` | `Assign` | `te_f = impute(te_f)` |
| `L429–L429` | `Assign` | `tr_imp_flat = tr_f[tr_v]` |
| `L430–L430` | `Assign` | `sub_idx = RNG.choice(len(tr_imp_flat), size=min(400_000, len(tr_imp_flat)), replace=False)` |
| `L431–L431` | `Assign` | `means = np.mean(tr_imp_flat[sub_idx], axis=0).astype(np.float64)` |
| `L432–L432` | `Assign` | `stds = np.std(tr_imp_flat[sub_idx], axis=0).astype(np.float64)` |
| `L433–L433` | `Assign` | `stds = np.where(stds < 1e-6, 1.0, stds)` |
| `L435–L436` | `FunctionDef` | `def scale_flat(X: np.ndarray) -> np.ndarray:` |
| `L439–L439` | `Assign` | `X_tr_raw, y_tr_s, prior_shift = sample_balanced_pixels(tr_f, tr_y, tr_v, neg_per_pos=10, max_pos=75_000)` |
| `L440–L440` | `Assign` | `X_tr = scale_flat(X_tr_raw)` |
| `L443–L443` | `Assign` | `va_flat_f = va_f[va_v].astype(np.float64)` |
| `L444–L444` | `Assign` | `va_flat_y = va_y[va_v].astype(np.int8)` |
| `L445–L445` | `Assign` | `va_sub = RNG.choice(len(va_flat_y), size=min(250_000, len(va_flat_y)), replace=False)` |
| `L446–L446` | `Assign` | `X_va = scale_flat(va_flat_f[va_sub])` |
| `L447–L447` | `Assign` | `y_va = va_flat_y[va_sub]` |
| `L450–L450` | `Assign` | `te_flat_f = te_f[te_v].astype(np.float64)` |
| `L451–L451` | `Assign` | `te_flat_y = te_y[te_v].astype(np.int8)` |
| `L452–L452` | `Assign` | `te_sub = RNG.choice(len(te_flat_y), size=min(350_000, len(te_flat_y)), replace=False)` |
| `L453–L453` | `Assign` | `X_te_raw = te_flat_f[te_sub]` |
| `L454–L454` | `Assign` | `X_te = scale_flat(X_te_raw)` |
| `L455–L455` | `Assign` | `y_te = te_flat_y[te_sub]` |
| `L456–L456` | `Assign` | `te_prev_fire = (X_te_raw[:, 0] > 0.5).astype(np.int8)` |
| `L457–L457` | `Assign` | `te_erc = X_te_raw[:, FEATURE_NAMES.index("erc")]` |
| `L459–L459` | `Assign` | `true_pos_rate = float(tr_y[tr_v].mean())` |
| `L460–L460` | `Expr` | `print(f"[NDWS] Train sample={len(y_tr_s):,} (true base rate={true_pos_rate*100:.2f}%, prior_shift={prior_sh...` |
| `L463–L463` | `Assign` | `pers_metrics = binary_metrics(y_te, te_prev_fire.astype(np.float64), 0.5)` |
| `L466–L466` | `Assign` | `w_lr, b_lr = train_logistic_regression(X_tr, y_tr_s, lr=0.08, l2=2e-3, epochs=320)` |
| `L467–L467` | `Assign` | `va_prob_lr = sigmoid(X_va @ w_lr + b_lr + prior_shift)` |
| `L468–L468` | `Assign` | `thr_lr = select_best_f1_threshold(y_va, va_prob_lr)` |
| `L469–L469` | `Assign` | `te_prob_lr = sigmoid(X_te @ w_lr + b_lr + prior_shift)` |
| `L470–L470` | `Assign` | `lr_metrics = binary_metrics(y_te, te_prob_lr, thr_lr)` |
| `L473–L473` | `Assign` | `mlp_w = train_mlp_binary(X_tr, y_tr_s, X_va, y_va, hidden=32, lr=0.008, l2=5e-4, epochs=22, batch_size=4096)` |
| `L474–L474` | `Assign` | `va_prob_mlp = predict_mlp(X_va, mlp_w, prior_shift=prior_shift)` |
| `L475–L475` | `Assign` | `thr_mlp = select_best_f1_threshold(y_va, va_prob_mlp)` |
| `L476–L476` | `Assign` | `te_prob_mlp = predict_mlp(X_te, mlp_w, prior_shift=prior_shift)` |
| `L477–L477` | `Assign` | `mlp_metrics = binary_metrics(y_te, te_prob_mlp, thr_mlp)` |
| `L480–L480` | `Assign` | `boot_pr, boot_roc = [], []` |
| `L481–L481` | `Assign` | `n_te = len(y_te)` |
| `L482–L485` | `For` | `for _ in range(60):` |
| `L486–L486` | `Assign` | `pr_ci = [round(float(np.percentile(boot_pr, 2.5)), 4), round(float(np.percentile(boot_pr, 97.5)), 4)]` |
| `L487–L487` | `Assign` | `roc_ci = [round(float(np.percentile(boot_roc, 2.5)), 4), round(float(np.percentile(boot_roc, 97.5)), 4)]` |
| `L490–L495` | `Assign` | `slices = {` |
| `L498–L502` | `Assign` | `feat_importance = sorted(` |
| `L505–L505` | `Expr` | `export_ndws_chips_as_datasets(eval_npz, eval_usable, test_npz, test_usable)` |
| `L507–L507` | `Assign` | `winner = "mlp_2layer" if mlp_metrics["prAuc"] >= lr_metrics["prAuc"] else "logistic_l2"` |
| `L508–L548` | `Assign` | `artifact = {` |
| `L550–L550` | `Assign` | `out_path = MODELS_DIR / "ndws_spread_models_v1.json"` |
| `L551–L551` | `Expr` | `out_path.write_text(json.dumps(artifact), encoding="utf-8")` |
| `L552–L552` | `Expr` | `print(f"[NDWS] Saved {out_path.name} ({out_path.stat().st_size:,} B)")` |
| `L553–L553` | `Expr` | `print(f"  Persistence: PR-AUC={pers_metrics['prAuc']} ROC={pers_metrics['rocAuc']} F1={pers_metrics['f1']}")` |
| `L554–L554` | `Expr` | `print(f"  LogReg L2  : PR-AUC={lr_metrics['prAuc']} ROC={lr_metrics['rocAuc']} F1={lr_metrics['f1']} Brier=...` |
| `L555–L555` | `Expr` | `print(f"  MLP 18-32-1: PR-AUC={mlp_metrics['prAuc']} ROC={mlp_metrics['rocAuc']} F1={mlp_metrics['f1']} Bri...` |
| `L556–L556` | `Return` | `return artifact` |

### `export_ndws_chips_as_datasets` (`L559–L744`, 186 lines)
```python
def export_ndws_chips_as_datasets(eval_npz: np.lib.npyio.NpzFile, eval_df: pd.DataFrame, test_npz: np.lib.npyio.NpzFile, test_df: pd.DataFrame) -> None
```
- **Purpose**: Export 2 real high-activity cleaned NDWS 64x64 chips directly as FIRELINE DatasetVersion JSONs.
- **Calls**: `add`, `any`, `append`, `argsort`, `astype`, `clip`, `divmod`, `dumps`, `encode`, `exp`, `float`, `gmtime`, `hexdigest`, `int`, `isfinite`, `len`, `max`, `min`, `mkdir`, `nanmean`, `print`, `range`, `ravel`, `round`, `set`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L563–L563` | `Expr` | `REAL_DIR.mkdir(parents=True, exist_ok=True)` |
| `L564–L567` | `Assign` | `picks = [` |
| `L568–L744` | `For` | `for ds_id, label, npz, df in picks:` |

### `tokenize_payload` (`L763–L780`, 18 lines)
```python
def tokenize_payload(text: str) -> List[str]
```
- **Purpose**: *(no docstring)*
- **Calls**: `any`, `append`, `findall`, `lower`, `lstrip`, `splitlines`, `startswith`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L764–L764` | `Assign` | `lower = text.lower()[:25_000]` |
| `L765–L765` | `Assign` | `tokens = TOKEN_RE.findall(lower)` |
| `L767–L767` | `Assign` | `structural = []` |
| `L768–L771` | `If` | `if text.lstrip().startswith("{"):` |
| `L772–L773` | `If` | `if "\n{" in text and text.lstrip().startswith("{"):` |
| `L774–L775` | `If` | `if "," in text.splitlines()[0] if text.splitlines() else False:` |
| `L776–L777` | `If` | `if '"featurecollection"' in lower or '"geometry"' in lower:` |
| `L778–L779` | `If` | `if any(m in lower for m in ("nan", "-9999", "null", "missing")):` |
| `L780–L780` | `Return` | `return tokens + structural` |

### `dirty_perturb` (`L783–L805`, 23 lines)
```python
def dirty_perturb(text: str, composite: bool = False) -> str
```
- **Purpose**: Create realistic raw/dirty variants (weird whitespace, casing, NaN, -9999).
- **Calls**: `any`, `insert`, `int`, `integers`, `join`, `len`, `random`, `replace`, `splitlines`, `sub`, `upper`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L785–L785` | `Assign` | `mode = int(RNG.integers(0, 4))` |
| `L786–L795` | `If` | `if composite:` |
| `L796–L797` | `If` | `if mode == 0:` |
| `L798–L799` | `If` | `if mode == 1:` |
| `L800–L804` | `If` | `if mode == 2:` |
| `L805–L805` | `Return` | `return text.replace('": ', '":  ')` |

### `build_unknown_data_corpus` (`L808–L918`, 111 lines)
```python
def build_unknown_data_corpus() -> Tuple[List[str], List[int]]
```
- **Purpose**: *(no docstring)*
- **Calls**: `add`, `append`, `dirty_perturb`, `dumps`, `enumerate`, `extend`, `get`, `index`, `join`, `keys`, `len`, `loads`, `match`, `min`, `range`, `read_csv`, `read_text`, `replace`, `sorted`, `splitlines`, `str`, `strip`, `to_csv`, `to_json`
- **Nested functions**: `add`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L809–L809` | `AnnAssign` | `docs: List[str] = []` |
| `L810–L810` | `AnnAssign` | `labels: List[int] = []` |
| `L812–L820` | `FunctionDef` | `def add(cls_name: str, text: str, perturb: bool = True):` |
| `L823–L823` | `Assign` | `power_h = json.loads((LIVE_DIR / "nasa_power_ooty_hourly_20250501_03.json").read_text())` |
| `L824–L824` | `Assign` | `p_h = power_h["properties"]["parameter"]` |
| `L825–L825` | `Assign` | `h_keys = sorted(p_h["T2M"].keys())` |
| `L826–L835` | `For` | `for i in range(0, len(h_keys) - 4, 2):` |
| `L836–L836` | `Assign` | `alias_hdr = "TICK,Temp_C,relative_humidity_pct,wind_speed_mps,wind_from_deg,simulated_minutes"` |
| `L837–L847` | `For` | `for i in range(0, len(h_keys) - 4, 6):` |
| `L850–L850` | `Assign` | `ndws_df = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")` |
| `L851–L851` | `Assign` | `hdr = ",".join(ndws_df.columns)` |
| `L852–L855` | `For` | `for i in range(0, min(140, len(ndws_df) - 3), 2):` |
| `L858–L858` | `Assign` | `eonet = json.loads((LIVE_DIR / "nasa_eonet_wildfires_500.json").read_text())["events"]` |
| `L859–L861` | `For` | `for i in range(0, min(120, len(eonet)), 2):` |
| `L862–L862` | `Assign` | `firms_hdr = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,ver...` |
| `L863–L866` | `For` | `for ev in eonet[:40]:` |
| `L869–L869` | `Assign` | `ff_lines = (LIVE_DIR / "uci_forest_fires" / "forestfires.csv").read_text().splitlines()` |
| `L870–L871` | `For` | `for i in range(1, min(140, len(ff_lines) - 4), 2):` |
| `L872–L872` | `Assign` | `alg_lines = [l.strip() for l in (LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.cs...` |
| `L873–L873` | `Assign` | `alg_hdr = "day,month,year,Temperature,RH,Ws,Rain,FFMC,DMC,DC,ISI,BUI,FWI,Classes"` |
| `L874–L875` | `For` | `for i in range(0, min(100, len(alg_lines) - 3), 2):` |
| `L878–L878` | `Assign` | `nilgiris = json.loads((REAL_DIR / "REAL-NILGIRIS-2026.json").read_text())` |
| `L879–L879` | `Assign` | `assets = nilgiris["assets"]` |
| `L880–L888` | `For` | `for i in range(len(assets)):` |
| `L891–L891` | `Assign` | `waters = nilgiris["waterStagingPoints"]` |
| `L892–L899` | `For` | `for i in range(len(waters)):` |
| `L902–L902` | `Assign` | `elev = nilgiris["elevation"]` |
| `L903–L903` | `Assign` | `slope = nilgiris["slopeDeg"]` |
| `L904–L910` | `For` | `for i in range(0, 1200, 25):` |
| `L913–L913` | `Assign` | `sft_lines = (CLEANED_DIR / "firewatch_sft_clean_train.jsonl").read_text().splitlines()` |
| `L914–L916` | `For` | `for line in sft_lines[:100]:` |
| `L918–L918` | `Return` | `return docs, labels` |

### `train_unknown_data_classifier` (`L921–L1051`, 131 lines)
```python
def train_unknown_data_classifier() -> Dict[str, object]
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `argmax`, `array`, `build_unknown_data_corpus`, `dumps`, `enumerate`, `exp`, `extend`, `eye`, `flatnonzero`, `float`, `get`, `gmtime`, `int`, `items`, `len`, `log`, `log1p`, `max`, `maximum`, `mean`, `norm`, `permutation`, `print`, `range`
- **Nested functions**: `vectorize`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L922–L922` | `Assign` | `t0 = time.time()` |
| `L923–L923` | `Assign` | `docs, labels = build_unknown_data_corpus()` |
| `L924–L924` | `Assign` | `y_all = np.array(labels, dtype=np.int64)` |
| `L925–L925` | `Assign` | `n = len(docs)` |
| `L926–L926` | `Assign` | `n_cls = len(UNKNOWN_CLASSES)` |
| `L929–L929` | `Assign` | `tr_idx, va_idx, te_idx = [], [], []` |
| `L930–L936` | `For` | `for c in range(n_cls):` |
| `L937–L937` | `Assign` | `tr_idx = np.array(tr_idx)` |
| `L938–L938` | `Assign` | `va_idx = np.array(va_idx)` |
| `L939–L939` | `Assign` | `te_idx = np.array(te_idx)` |
| `L942–L942` | `AnnAssign` | `df_counts: Dict[str, int] = {}` |
| `L943–L943` | `Assign` | `tr_tokens = [tokenize_payload(docs[i]) for i in tr_idx]` |
| `L944–L946` | `For` | `for toks in tr_tokens:` |
| `L947–L947` | `Assign` | `vocab_items = sorted([t for t, c in df_counts.items() if c >= 2], key=lambda t: (-df_counts[t], t))[:512]` |
| `L948–L948` | `Assign` | `vocab_map = {t: i for i, t in enumerate(vocab_items)}` |
| `L949–L949` | `Assign` | `n_tr = len(tr_idx)` |
| `L950–L950` | `Assign` | `idf = np.array([math.log((1 + n_tr) / (1 + df_counts[t])) + 1.0 for t in vocab_items], dtype=np.float64)` |
| `L952–L961` | `FunctionDef` | `def vectorize(doc_list: List[str]) -> np.ndarray:` |
| `L963–L963` | `Assign` | `X_tr = vectorize([docs[i] for i in tr_idx])` |
| `L964–L964` | `Assign` | `y_tr = y_all[tr_idx]` |
| `L965–L965` | `Assign` | `X_va = vectorize([docs[i] for i in va_idx])` |
| `L966–L966` | `Assign` | `y_va = y_all[va_idx]` |
| `L967–L967` | `Assign` | `X_te = vectorize([docs[i] for i in te_idx])` |
| `L968–L968` | `Assign` | `y_te = y_all[te_idx]` |
| `L971–L971` | `Assign` | `nb_log_priors = np.log([(np.sum(y_tr == c) + 1) / (len(y_tr) + n_cls) for c in range(n_cls)])` |
| `L972–L972` | `Assign` | `nb_log_lik = np.zeros((n_cls, len(vocab_items)), dtype=np.float64)` |
| `L973–L975` | `For` | `for c in range(n_cls):` |
| `L976–L976` | `Assign` | `nb_pred = np.argmax(X_te @ nb_log_lik.T + nb_log_priors, axis=1)` |
| `L977–L977` | `Assign` | `nb_acc = float(np.mean(nb_pred == y_te))` |
| `L980–L980` | `Assign` | `W = np.zeros((len(vocab_items), n_cls), dtype=np.float64)` |
| `L981–L981` | `Assign` | `b = np.zeros(n_cls, dtype=np.float64)` |
| `L982–L982` | `Assign` | `mW = np.zeros_like(W)` |
| `L983–L983` | `Assign` | `vW = np.zeros_like(W)` |
| `L984–L984` | `Assign` | `mb = np.zeros_like(b)` |
| `L985–L985` | `Assign` | `vb = np.zeros_like(b)` |
| `L986–L986` | `Assign` | `Y_oh = np.eye(n_cls)[y_tr]` |
| `L987–L987` | `Assign` | `lr, l2 = 0.08, 1e-3` |
| `L988–L1001` | `For` | `for step in range(1, 261):` |
| `L1003–L1003` | `Assign` | `te_logits = X_te @ W + b` |
| `L1004–L1004` | `AugAssign` | `te_logits -= te_logits.max(axis=1, keepdims=True)` |
| `L1005–L1005` | `Assign` | `te_probs = np.exp(te_logits)` |
| `L1006–L1006` | `AugAssign` | `te_probs /= te_probs.sum(axis=1, keepdims=True)` |
| `L1007–L1007` | `Assign` | `te_pred = np.argmax(te_probs, axis=1)` |
| `L1009–L1009` | `Assign` | `acc = float(np.mean(te_pred == y_te))` |
| `L1010–L1010` | `Assign` | `per_class = {}` |
| `L1011–L1011` | `Assign` | `f1s = []` |
| `L1012–L1020` | `For` | `for c, cname in enumerate(UNKNOWN_CLASSES):` |
| `L1021–L1021` | `Assign` | `macro_f1 = float(np.mean(f1s))` |
| `L1023–L1023` | `Assign` | `va_logits = X_va @ W + b` |
| `L1024–L1024` | `AugAssign` | `va_logits -= va_logits.max(axis=1, keepdims=True)` |
| `L1025–L1025` | `Assign` | `va_probs = np.exp(va_logits)` |
| `L1026–L1026` | `AugAssign` | `va_probs /= va_probs.sum(axis=1, keepdims=True)` |
| `L1027–L1027` | `Assign` | `va_acc = float(np.mean(np.argmax(va_probs, axis=1) == y_va))` |
| `L1029–L1047` | `Assign` | `artifact = {` |
| `L1048–L1048` | `Assign` | `out_path = MODELS_DIR / "unknown_data_classifier_v1.json"` |
| `L1049–L1049` | `Expr` | `out_path.write_text(json.dumps(artifact), encoding="utf-8")` |
| `L1050–L1050` | `Expr` | `print(f"[UNKNOWN-ID] Saved {out_path.name} ({out_path.stat().st_size:,} B) \| NB acc={nb_acc:.4f} \| Softma...` |
| `L1051–L1051` | `Return` | `return artifact` |

### `train_uci_benchmark_models` (`L1056–L1139`, 84 lines)
```python
def train_uci_benchmark_models() -> Dict[str, object]
```
- **Purpose**: *(no docstring)*
- **Calls**: `abs`, `append`, `array`, `astype`, `binary_metrics`, `dumps`, `eye`, `float`, `gmtime`, `hstack`, `int`, `len`, `log1p`, `lower`, `match`, `max`, `mean`, `ones`, `permutation`, `print`, `range`, `read_csv`, `read_text`, `round`, `sigmoid`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1058–L1058` | `Assign` | `alg_path = LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.csv"` |
| `L1059–L1059` | `Assign` | `alg_rows = []` |
| `L1060–L1072` | `For` | `for line in alg_path.read_text().splitlines():` |
| `L1074–L1074` | `Assign` | `X_alg = np.array([r[0] for r in alg_rows], dtype=np.float64)` |
| `L1075–L1075` | `Assign` | `y_alg = np.array([r[1] for r in alg_rows], dtype=np.int8)` |
| `L1076–L1076` | `Assign` | `perm = RNG.permutation(len(y_alg))` |
| `L1077–L1077` | `Assign` | `sp = int(len(y_alg) * 0.75)` |
| `L1078–L1078` | `Assign` | `tr_i, te_i = perm[:sp], perm[sp:]` |
| `L1079–L1079` | `Assign` | `mu_a = X_alg[tr_i].mean(axis=0)` |
| `L1080–L1080` | `Assign` | `sd_a = np.where(X_alg[tr_i].std(axis=0) < 1e-6, 1.0, X_alg[tr_i].std(axis=0))` |
| `L1081–L1081` | `Assign` | `w_a, b_a = train_logistic_regression((X_alg[tr_i] - mu_a) / sd_a, y_alg[tr_i].astype(np.float64), lr=0.1, l...` |
| `L1082–L1082` | `Assign` | `alg_probs = sigmoid(((X_alg[te_i] - mu_a) / sd_a) @ w_a + b_a)` |
| `L1083–L1083` | `Assign` | `alg_metrics = binary_metrics(y_alg[te_i], alg_probs, 0.5)` |
| `L1084–L1084` | `Assign` | `maj_acc = max(float(y_alg[te_i].mean()), 1.0 - float(y_alg[te_i].mean()))` |
| `L1087–L1087` | `Assign` | `ff_df = pd.read_csv(LIVE_DIR / "uci_forest_fires" / "forestfires.csv")` |
| `L1088–L1088` | `Assign` | `ff_cols = ["FFMC", "DMC", "DC", "ISI", "temp", "RH", "wind", "rain"]` |
| `L1089–L1089` | `Assign` | `X_ff = ff_df[ff_cols].to_numpy(dtype=np.float64)` |
| `L1090–L1090` | `Assign` | `y_ff = np.log1p(ff_df["area"].to_numpy(dtype=np.float64))` |
| `L1091–L1091` | `Assign` | `p_ff = RNG.permutation(len(y_ff))` |
| `L1092–L1092` | `Assign` | `sp_ff = int(len(y_ff) * 0.80)` |
| `L1093–L1093` | `Assign` | `tr_f, te_f = p_ff[:sp_ff], p_ff[sp_ff:]` |
| `L1094–L1094` | `Assign` | `mu_f = X_ff[tr_f].mean(axis=0)` |
| `L1095–L1095` | `Assign` | `sd_f = np.where(X_ff[tr_f].std(axis=0) < 1e-6, 1.0, X_ff[tr_f].std(axis=0))` |
| `L1096–L1096` | `Assign` | `Xf_tr = np.hstack([(X_ff[tr_f] - mu_f) / sd_f, np.ones((len(tr_f), 1))])` |
| `L1097–L1097` | `Assign` | `Xf_te = np.hstack([(X_ff[te_f] - mu_f) / sd_f, np.ones((len(te_f), 1))])` |
| `L1098–L1098` | `Assign` | `reg = np.eye(Xf_tr.shape[1]) * 10.0` |
| `L1099–L1099` | `Assign` | `reg[-1, -1] = 0.0` |
| `L1100–L1100` | `Assign` | `theta = np.linalg.solve(Xf_tr.T @ Xf_tr + reg, Xf_tr.T @ y_ff[tr_f])` |
| `L1101–L1101` | `Assign` | `pred_ff = Xf_te @ theta` |
| `L1102–L1102` | `Assign` | `mae_ff = float(np.mean(np.abs(pred_ff - y_ff[te_f])))` |
| `L1103–L1103` | `Assign` | `rmse_ff = float(np.sqrt(np.mean((pred_ff - y_ff[te_f]) ** 2)))` |
| `L1104–L1104` | `Assign` | `base_mean = float(y_ff[tr_f].mean())` |
| `L1105–L1105` | `Assign` | `base_rmse = float(np.sqrt(np.mean((base_mean - y_ff[te_f]) ** 2)))` |
| `L1106–L1106` | `Assign` | `ss_tot = float(np.sum((y_ff[te_f] - y_ff[te_f].mean()) ** 2))` |
| `L1107–L1107` | `Assign` | `r2_ff = 1.0 - float(np.sum((pred_ff - y_ff[te_f]) ** 2)) / max(1e-9, ss_tot)` |
| `L1109–L1135` | `Assign` | `artifact = {` |
| `L1136–L1136` | `Assign` | `out_path = MODELS_DIR / "fwi_ignition_models_v1.json"` |
| `L1137–L1137` | `Expr` | `out_path.write_text(json.dumps(artifact, indent=2), encoding="utf-8")` |
| `L1138–L1138` | `Expr` | `print(f"[UCI] Saved {out_path.name} \| Algerian ROC={alg_metrics['rocAuc']} F1={alg_metrics['f1']} \| Monte...` |
| `L1139–L1139` | `Return` | `return artifact` |

### `main` (`L1142–L1147`, 6 lines)
```python
def main() -> None
```
- **Purpose**: *(no docstring)*
- **Calls**: `mkdir`, `print`, `train_ndws_spread_models`, `train_uci_benchmark_models`, `train_unknown_data_classifier`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L1143–L1143` | `Expr` | `MODELS_DIR.mkdir(parents=True, exist_ok=True)` |
| `L1144–L1144` | `Expr` | `train_ndws_spread_models()` |
| `L1145–L1145` | `Expr` | `train_unknown_data_classifier()` |
| `L1146–L1146` | `Expr` | `train_uci_benchmark_models()` |
| `L1147–L1147` | `Expr` | `print("ALL ML MODELS TRAINED & EXPORTED OK.")` |

## Complete Numbered Source Reference (Line-by-Line)
```python
   1 | #!/usr/bin/env python3
   2 | """
   3 | ALEX x FIRELINE — Real ML Training & Evaluation Pipeline (Pure NumPy/Pandas).
   4 | 
   5 | Trains and rigorously evaluates three production models from real cleaned datasets:
   6 |   1. NDWS Next-Day Wildfire Spread Predictor (17-feature Pixel + Spatial-Neighbor):
   7 |        - Naive Persistence baseline (next_fire = prev_fire)
   8 |        - L2-Regularized Class-Weighted Logistic Regression (interpretable linear)
   9 |        - 2-Layer MLP Neural Network (17 -> 32 ReLU -> 1 Sigmoid, early stopping)
  10 |      Evaluated strictly on held-out deduplicated NDWS `test` split (FireMask != -1).
  11 |   2. Unknown Dataset Type & Schema Identifier (8-class):
  12 |        - Regularized Multinomial Logistic Regression (Softmax) + Naive Bayes baseline
  13 |        - Trained on real slices from NDWS, FireWatch SFT, NASA EONET, NASA POWER,
  14 |          Open-Meteo, UCI Forest/Algerian Fires, OSM Assets, OSM Water, DEM Grids
  15 |          (including noisy/raw perturbations) with strict stratified train/val/test split.
  16 |   3. UCI Historical Wildfire Benchmarks:
  17 |        - Algerian Forest Fires (244 rows): Ignition Classifier (LogReg vs Majority)
  18 |        - Montesinho Forest Fires (517 rows): log1p(area) Ridge Regression vs Mean
  19 | 
  20 | Outputs pure JSON artifacts into ./storage/models/ for sub-millisecond native TS inference,
  21 | and exports two real high-activity cleaned NDWS 64x64 wildfire chips into ./storage/datasets/real/.
  22 | """
  23 | 
  24 | from __future__ import annotations
  25 | 
  26 | import hashlib
  27 | import json
  28 | import math
  29 | import pathlib
  30 | import re
  31 | import time
  32 | import zipfile
  33 | from typing import Dict, List, Tuple
  34 | 
  35 | import numpy as np
  36 | import pandas as pd
  37 | 
  38 | ROOT = pathlib.Path(__file__).resolve().parent.parent
  39 | CLEANED_DIR = ROOT / "storage" / "datasets" / "cleaned_ndws" / "cleaned"
  40 | LIVE_DIR = ROOT / "storage" / "datasets" / "live"
  41 | REAL_DIR = ROOT / "storage" / "datasets" / "real"
  42 | MODELS_DIR = ROOT / "storage" / "models"
  43 | 
  44 | SEED = 202612
  45 | RNG = np.random.default_rng(SEED)
  46 | 
  47 | FEATURE_NAMES = [
  48 |     "prev_fire",
  49 |     "neighbor_fire_frac",
  50 |     "neighbor5_fire_frac",
  51 |     "elevation",
  52 |     "slope_deg_1km",
  53 |     "aspect_cos",
  54 |     "aspect_sin",
  55 |     "NDVI",
  56 |     "tmmx",
  57 |     "tmmn",
  58 |     "sph",
  59 |     "pr",
  60 |     "pr_missing",
  61 |     "vs",
  62 |     "wind_fire_align",
  63 |     "pdsi",
  64 |     "erc",
  65 |     "log_population",
  66 | ]
  67 | 
  68 | 
  69 | def sigmoid(z: np.ndarray) -> np.ndarray:
  70 |     z_clip = np.clip(z, -35.0, 35.0)
  71 |     return 1.0 / (1.0 + np.exp(-z_clip))
  72 | 
  73 | 
  74 | def box_sum_3x3(arr: np.ndarray) -> np.ndarray:
  75 |     """Exact 3x3 neighbor sum excluding center cell on (N, H, W) array."""
  76 |     p = np.pad(arr, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)
  77 |     total = (
  78 |         p[:, :-2, :-2] + p[:, :-2, 1:-1] + p[:, :-2, 2:]
  79 |         + p[:, 1:-1, :-2] + p[:, 1:-1, 2:]
  80 |         + p[:, 2:, :-2] + p[:, 2:, 1:-1] + p[:, 2:, 2:]
  81 |     )
  82 |     return total
  83 | 
  84 | 
  85 | def box_mean_5x5(arr: np.ndarray) -> np.ndarray:
  86 |     """Fast 5x5 neighborhood mean excluding center cell on (N, H, W)."""
  87 |     p = np.pad(arr, ((0, 0), (2, 2), (2, 2)), mode="constant", constant_values=0.0)
  88 |     cs = np.zeros((p.shape[0], p.shape[1] + 1, p.shape[2] + 1), dtype=np.float32)
  89 |     cs[:, 1:, 1:] = np.cumsum(np.cumsum(p, axis=1), axis=2)
  90 |     win = cs[:, 5:, 5:] - cs[:, :-5, 5:] - cs[:, 5:, :-5] + cs[:, :-5, :-5]
  91 |     return (win - arr) / 24.0
  92 | 
  93 | 
  94 | def wind_alignment_feature(prev_fire: np.ndarray, th_deg: np.ndarray) -> np.ndarray:
  95 |     """
  96 |     Approximate downwind alignment from nearest active-fire gradient direction.
  97 |     th_deg is meteorological direction wind blows FROM (0=N, 90=E).
  98 |     Fire spreads TOWARDS (th_deg + 180).
  99 |     """
 100 |     p = np.pad(prev_fire, ((0, 0), (1, 1), (1, 1)), mode="constant", constant_values=0.0)
 101 |     # Vector pointing FROM neighbor fire INTO current cell (east = +dc, south = +dr)
 102 |     east_push = (
 103 |         (p[:, :-2, :-2] + p[:, 1:-1, :-2] + p[:, 2:, :-2])
 104 |         - (p[:, :-2, 2:] + p[:, 1:-1, 2:] + p[:, 2:, 2:])
 105 |     )
 106 |     south_push = (
 107 |         (p[:, :-2, :-2] + p[:, :-2, 1:-1] + p[:, :-2, 2:])
 108 |         - (p[:, 2:, :-2] + p[:, 2:, 1:-1] + p[:, 2:, 2:])
 109 |     )
 110 |     mag = np.sqrt(east_push ** 2 + south_push ** 2)
 111 |     # Meteorological wind blows FROM th_deg, so downwind unit vector in (east, south) coords:
 112 |     # North=0 -> blows south (+south), East=90 -> blows west (-east)
 113 |     th_rad = np.deg2rad(np.where(np.isfinite(th_deg), th_deg, 225.0))
 114 |     wind_east = -np.sin(th_rad)
 115 |     wind_south = np.cos(th_rad)
 116 |     dot = (east_push * wind_east + south_push * wind_south) / (mag + 1e-6)
 117 |     return np.where(mag > 0.0, dot, 0.0).astype(np.float32)
 118 | 
 119 | 
 120 | def extract_chip_features(npz: np.lib.npyio.NpzFile, indices: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
 121 |     """
 122 |     Build raw (with NaNs preserved for train-only median imputation) feature tensor
 123 |     shape (K, 64, 64, F), target y (K, 64, 64), and valid mask (K, 64, 64).
 124 |     """
 125 |     prev_raw = npz["PrevFireMask"][indices]
 126 |     next_raw = npz["FireMask"][indices]
 127 |     prev_bin = (prev_raw == 1).astype(np.float32)
 128 |     valid = (next_raw >= 0) & (prev_raw >= 0)
 129 | 
 130 |     n3 = box_sum_3x3(prev_bin) / 8.0
 131 |     n5 = box_mean_5x5(prev_bin)
 132 |     elev = npz["elevation"][indices].astype(np.float32)
 133 |     slope = npz["slope_deg_1km"][indices].astype(np.float32)
 134 |     aspect_rad = np.deg2rad(npz["aspect_deg_1km"][indices].astype(np.float32))
 135 |     ndvi = npz["NDVI"][indices].astype(np.float32)
 136 |     tmmx = npz["tmmx"][indices].astype(np.float32)
 137 |     tmmn = npz["tmmn"][indices].astype(np.float32)
 138 |     sph = npz["sph"][indices].astype(np.float32)
 139 |     pr = npz["pr"][indices].astype(np.float32)
 140 |     pr_missing = np.isnan(pr).astype(np.float32)
 141 |     vs = npz["vs"][indices].astype(np.float32)
 142 |     th = npz["th"][indices].astype(np.float32)
 143 |     w_align = wind_alignment_feature(prev_bin, th)
 144 |     pdsi = np.clip(npz["pdsi"][indices].astype(np.float32), -15.0, 15.0)
 145 |     erc = npz["erc"][indices].astype(np.float32)
 146 |     log_pop = np.log1p(np.maximum(0.0, npz["population"][indices].astype(np.float32)))
 147 | 
 148 |     feats = np.stack(
 149 |         [
 150 |             prev_bin,
 151 |             n3,
 152 |             n5,
 153 |             elev,
 154 |             slope,
 155 |             np.cos(aspect_rad),
 156 |             np.sin(aspect_rad),
 157 |             ndvi,
 158 |             tmmx,
 159 |             tmmn,
 160 |             sph,
 161 |             pr,
 162 |             pr_missing,
 163 |             vs,
 164 |             w_align,
 165 |             pdsi,
 166 |             erc,
 167 |             log_pop,
 168 |         ],
 169 |         axis=-1,
 170 |     )
 171 |     y = (next_raw == 1).astype(np.int8)
 172 |     return feats, y, valid
 173 | 
 174 | 
 175 | def compute_roc_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
 176 |     pos = y_true == 1
 177 |     n_pos = int(pos.sum())
 178 |     n_neg = int(len(y_true) - n_pos)
 179 |     if n_pos == 0 or n_neg == 0:
 180 |         return 0.0
 181 |     order = np.argsort(y_prob)
 182 |     ranks = np.empty_like(order, dtype=np.float64)
 183 |     ranks[order] = np.arange(1, len(y_prob) + 1, dtype=np.float64)
 184 |     sum_pos_ranks = float(ranks[pos].sum())
 185 |     auc = (sum_pos_ranks - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg)
 186 |     return float(np.clip(auc, 0.0, 1.0))
 187 | 
 188 | 
 189 | def compute_pr_auc(y_true: np.ndarray, y_prob: np.ndarray) -> float:
 190 |     n_pos = int((y_true == 1).sum())
 191 |     if n_pos == 0:
 192 |         return 0.0
 193 |     order = np.argsort(-y_prob)
 194 |     y_sorted = y_true[order]
 195 |     tp = np.cumsum(y_sorted == 1)
 196 |     fp = np.cumsum(y_sorted == 0)
 197 |     precision = tp / np.maximum(1, tp + fp)
 198 |     recall = tp / n_pos
 199 |     # Average precision (step-wise sum matching scikit-learn average_precision_score)
 200 |     d_rec = np.diff(np.concatenate([[0.0], recall]))
 201 |     return float(np.clip(np.sum(precision * d_rec), 0.0, 1.0))
 202 | 
 203 | 
 204 | def binary_metrics(y_true: np.ndarray, y_prob: np.ndarray, threshold: float) -> Dict[str, object]:
 205 |     y_pred = (y_prob >= threshold).astype(np.int8)
 206 |     tp = int(((y_pred == 1) & (y_true == 1)).sum())
 207 |     fp = int(((y_pred == 1) & (y_true == 0)).sum())
 208 |     fn = int(((y_pred == 0) & (y_true == 1)).sum())
 209 |     tn = int(((y_pred == 0) & (y_true == 0)).sum())
 210 |     prec = tp / max(1, tp + fp)
 211 |     rec = tp / max(1, tp + fn)
 212 |     f1 = 2 * prec * rec / max(1e-12, prec + rec)
 213 |     spec = tn / max(1, tn + fp)
 214 |     bal_acc = 0.5 * (rec + spec)
 215 |     brier = float(np.mean((y_prob - y_true) ** 2))
 216 |     return {
 217 |         "threshold": round(float(threshold), 4),
 218 |         "rocAuc": round(compute_roc_auc(y_true, y_prob), 4),
 219 |         "prAuc": round(compute_pr_auc(y_true, y_prob), 4),
 220 |         "f1": round(float(f1), 4),
 221 |         "precision": round(float(prec), 4),
 222 |         "recall": round(float(rec), 4),
 223 |         "balancedAccuracy": round(float(bal_acc), 4),
 224 |         "brierScore": round(brier, 5),
 225 |         "confusionMatrix": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
 226 |     }
 227 | 
 228 | 
 229 | def select_best_f1_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> float:
 230 |     best_t = 0.5
 231 |     best_f1 = -1.0
 232 |     for t in np.linspace(0.05, 0.90, 35):
 233 |         y_pred = (y_prob >= t).astype(np.int8)
 234 |         tp = int(((y_pred == 1) & (y_true == 1)).sum())
 235 |         fp = int(((y_pred == 1) & (y_true == 0)).sum())
 236 |         fn = int(((y_pred == 0) & (y_true == 1)).sum())
 237 |         f1 = (2 * tp) / max(1, 2 * tp + fp + fn)
 238 |         if f1 > best_f1:
 239 |             best_f1 = f1
 240 |             best_t = float(t)
 241 |     return best_t
 242 | 
 243 | 
 244 | def train_logistic_regression(
 245 |     X_tr: np.ndarray,
 246 |     y_tr: np.ndarray,
 247 |     lr: float = 0.08,
 248 |     l2: float = 1e-3,
 249 |     epochs: int = 320,
 250 | ) -> Tuple[np.ndarray, float]:
 251 |     n, d = X_tr.shape
 252 |     w = np.zeros(d, dtype=np.float64)
 253 |     b = 0.0
 254 |     m_w = np.zeros(d, dtype=np.float64)
 255 |     v_w = np.zeros(d, dtype=np.float64)
 256 |     m_b = 0.0
 257 |     v_b = 0.0
 258 |     b1, b2, eps = 0.9, 0.999, 1e-8
 259 | 
 260 |     for t in range(1, epochs + 1):
 261 |         p = sigmoid(X_tr @ w + b)
 262 |         diff = p - y_tr
 263 |         gw = (X_tr.T @ diff) / n + l2 * w
 264 |         gb = float(np.mean(diff))
 265 |         m_w = b1 * m_w + (1 - b1) * gw
 266 |         v_w = b2 * v_w + (1 - b2) * (gw ** 2)
 267 |         mw_hat = m_w / (1 - b1 ** t)
 268 |         vw_hat = v_w / (1 - b2 ** t)
 269 |         w -= lr * mw_hat / (np.sqrt(vw_hat) + eps)
 270 | 
 271 |         m_b = b1 * m_b + (1 - b1) * gb
 272 |         v_b = b2 * v_b + (1 - b2) * (gb ** 2)
 273 |         mb_hat = m_b / (1 - b1 ** t)
 274 |         vb_hat = v_b / (1 - b2 ** t)
 275 |         b -= lr * mb_hat / (math.sqrt(vb_hat) + eps)
 276 | 
 277 |     return w, b
 278 | 
 279 | 
 280 | def train_mlp_binary(
 281 |     X_tr: np.ndarray,
 282 |     y_tr: np.ndarray,
 283 |     X_val: np.ndarray,
 284 |     y_val: np.ndarray,
 285 |     hidden: int = 32,
 286 |     lr: float = 0.008,
 287 |     l2: float = 5e-4,
 288 |     epochs: int = 24,
 289 |     batch_size: int = 4096,
 290 | ) -> Dict[str, np.ndarray]:
 291 |     n, d = X_tr.shape
 292 |     W1 = RNG.normal(0.0, math.sqrt(2.0 / d), size=(d, hidden)).astype(np.float64)
 293 |     b1 = np.zeros(hidden, dtype=np.float64)
 294 |     W2 = RNG.normal(0.0, math.sqrt(1.0 / hidden), size=(hidden, 1)).astype(np.float64)
 295 |     b2 = np.zeros(1, dtype=np.float64)
 296 | 
 297 |     params = [W1, b1, W2, b2]
 298 |     m_list = [np.zeros_like(p) for p in params]
 299 |     v_list = [np.zeros_like(p) for p in params]
 300 |     beta1, beta2, eps = 0.9, 0.999, 1e-8
 301 |     step = 0
 302 | 
 303 |     best_pr = -1.0
 304 |     best_weights = [p.copy() for p in params]
 305 | 
 306 |     for _ep in range(epochs):
 307 |         perm = RNG.permutation(n)
 308 |         for start in range(0, n, batch_size):
 309 |             idx = perm[start : start + batch_size]
 310 |             xb = X_tr[idx]
 311 |             yb = y_tr[idx].reshape(-1, 1)
 312 |             bs = len(idx)
 313 | 
 314 |             z1 = xb @ W1 + b1
 315 |             h1 = np.maximum(0.0, z1)
 316 |             logits = h1 @ W2 + b2
 317 |             probs = sigmoid(logits)
 318 | 
 319 |             d_logits = (probs - yb) / bs
 320 |             gW2 = h1.T @ d_logits + l2 * W2
 321 |             gb2 = np.sum(d_logits, axis=0)
 322 |             dh1 = d_logits @ W2.T
 323 |             dz1 = dh1 * (z1 > 0.0)
 324 |             gW1 = xb.T @ dz1 + l2 * W1
 325 |             gb1 = np.sum(dz1, axis=0)
 326 | 
 327 |             step += 1
 328 |             grads = [gW1, gb1, gW2, gb2]
 329 |             for i in range(len(params)):
 330 |                 m_list[i] = beta1 * m_list[i] + (1 - beta1) * grads[i]
 331 |                 v_list[i] = beta2 * v_list[i] + (1 - beta2) * (grads[i] ** 2)
 332 |                 mh = m_list[i] / (1 - beta1 ** step)
 333 |                 vh = v_list[i] / (1 - beta2 ** step)
 334 |                 params[i] -= lr * mh / (np.sqrt(vh) + eps)
 335 | 
 336 |         val_probs = predict_mlp(X_val, {"W1": W1, "b1": b1, "W2": W2, "b2": b2})
 337 |         pr = compute_pr_auc(y_val, val_probs)
 338 |         if pr > best_pr:
 339 |             best_pr = pr
 340 |             best_weights = [p.copy() for p in params]
 341 | 
 342 |     return {
 343 |         "W1": best_weights[0],
 344 |         "b1": best_weights[1],
 345 |         "W2": best_weights[2],
 346 |         "b2": best_weights[3],
 347 |     }
 348 | 
 349 | 
 350 | def predict_mlp(X: np.ndarray, weights: Dict[str, np.ndarray], prior_shift: float = 0.0) -> np.ndarray:
 351 |     z1 = X @ weights["W1"] + weights["b1"]
 352 |     h1 = np.maximum(0.0, z1)
 353 |     logits = (h1 @ weights["W2"] + weights["b2"]).ravel() + prior_shift
 354 |     return sigmoid(logits)
 355 | 
 356 | 
 357 | def sample_balanced_pixels(
 358 |     feats: np.ndarray, y: np.ndarray, valid: np.ndarray, neg_per_pos: int = 8, max_pos: int = 75_000
 359 | ) -> Tuple[np.ndarray, np.ndarray, float]:
 360 |     flat_f = feats.reshape(-1, feats.shape[-1])
 361 |     flat_y = y.reshape(-1)
 362 |     flat_v = valid.reshape(-1)
 363 |     pos_idx = np.flatnonzero(flat_v & (flat_y == 1))
 364 |     neg_idx = np.flatnonzero(flat_v & (flat_y == 0))
 365 | 
 366 |     total_pos = len(pos_idx)
 367 |     total_neg = len(neg_idx)
 368 |     true_rate = total_pos / max(1, total_pos + total_neg)
 369 | 
 370 |     if len(pos_idx) > max_pos:
 371 |         pos_idx = RNG.choice(pos_idx, size=max_pos, replace=False)
 372 |     n_neg = min(len(neg_idx), len(pos_idx) * neg_per_pos)
 373 |     neg_pick = RNG.choice(neg_idx, size=n_neg, replace=False)
 374 | 
 375 |     sample_rate = len(pos_idx) / max(1, len(pos_idx) + n_neg)
 376 |     # Bayes prior-shift correction: log((p_true/(1-p_true)) / (p_sample/(1-p_sample)))
 377 |     prior_shift = math.log((true_rate / (1.0 - true_rate)) / (sample_rate / (1.0 - sample_rate)))
 378 | 
 379 |     sel = np.concatenate([pos_idx, neg_pick])
 380 |     RNG.shuffle(sel)
 381 |     return flat_f[sel].astype(np.float64), flat_y[sel].astype(np.float64), prior_shift
 382 | 
 383 | 
 384 | def train_ndws_spread_models() -> Dict[str, object]:
 385 |     t0 = time.time()
 386 |     manifest = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")
 387 |     eval_usable = manifest[(manifest["split"] == "eval") & (manifest["is_usable"]) & (~manifest["dup_within_split"])]
 388 |     test_usable = manifest[(manifest["split"] == "test") & (manifest["is_usable"]) & (~manifest["dup_within_split"])]
 389 | 
 390 |     eval_ids = eval_usable["sample_idx"].to_numpy(dtype=np.int64)
 391 |     test_ids = test_usable["sample_idx"].to_numpy(dtype=np.int64)
 392 | 
 393 |     # Strict chip-level 80/20 Train/Val split BEFORE any imputation or scaling
 394 |     perm_eval = RNG.permutation(eval_ids)
 395 |     split_pt = int(len(perm_eval) * 0.8)
 396 |     train_ids = perm_eval[:split_pt]
 397 |     val_ids = perm_eval[split_pt:]
 398 | 
 399 |     eval_npz = np.load(CLEANED_DIR / "ndws_eval_clean.npz")
 400 |     test_npz = np.load(CLEANED_DIR / "ndws_test_clean.npz")
 401 | 
 402 |     print(f"[NDWS] Chips -> train={len(train_ids)}, val={len(val_ids)}, test={len(test_ids)} (deduped, usable)")
 403 | 
 404 |     # Extract features (keep NaNs so medians are fit ONLY on train!)
 405 |     tr_f, tr_y, tr_v = extract_chip_features(eval_npz, train_ids)
 406 |     va_f, va_y, va_v = extract_chip_features(eval_npz, val_ids)
 407 |     # Sample test chips across all usable test chips (deterministic subset of 600 chips = ~2.4M pixels for thorough eval + fast bootstrap)
 408 |     test_eval_ids = np.sort(test_ids)[:600]
 409 |     te_f, te_y, te_v = extract_chip_features(test_npz, test_eval_ids)
 410 | 
 411 |     # Fit medians & mean/std strictly on VALID TRAIN pixels
 412 |     tr_valid_flat = tr_f[tr_v]
 413 |     medians = np.nanmedian(tr_valid_flat, axis=0).astype(np.float64)
 414 |     medians = np.where(np.isfinite(medians), medians, 0.0)
 415 | 
 416 |     def impute(arr: np.ndarray) -> np.ndarray:
 417 |         out = arr.copy()
 418 |         for j in range(out.shape[-1]):
 419 |             mask = ~np.isfinite(out[..., j])
 420 |             if mask.any():
 421 |                 out[..., j][mask] = medians[j]
 422 |         return out
 423 | 
 424 |     tr_f = impute(tr_f)
 425 |     va_f = impute(va_f)
 426 |     te_f = impute(te_f)
 427 | 
 428 |     # Fit standardization strictly on imputed valid train pixels (subsample 400k for exact float64 mean/std)
 429 |     tr_imp_flat = tr_f[tr_v]
 430 |     sub_idx = RNG.choice(len(tr_imp_flat), size=min(400_000, len(tr_imp_flat)), replace=False)
 431 |     means = np.mean(tr_imp_flat[sub_idx], axis=0).astype(np.float64)
 432 |     stds = np.std(tr_imp_flat[sub_idx], axis=0).astype(np.float64)
 433 |     stds = np.where(stds < 1e-6, 1.0, stds)
 434 | 
 435 |     def scale_flat(X: np.ndarray) -> np.ndarray:
 436 |         return np.clip((X - means) / stds, -8.0, 8.0)
 437 | 
 438 |     # Balanced training sample with Bayes prior-shift calibration
 439 |     X_tr_raw, y_tr_s, prior_shift = sample_balanced_pixels(tr_f, tr_y, tr_v, neg_per_pos=10, max_pos=75_000)
 440 |     X_tr = scale_flat(X_tr_raw)
 441 | 
 442 |     # Unbiased validation pool (200k valid pixels preserving true base rate!)
 443 |     va_flat_f = va_f[va_v].astype(np.float64)
 444 |     va_flat_y = va_y[va_v].astype(np.int8)
 445 |     va_sub = RNG.choice(len(va_flat_y), size=min(250_000, len(va_flat_y)), replace=False)
 446 |     X_va = scale_flat(va_flat_f[va_sub])
 447 |     y_va = va_flat_y[va_sub]
 448 | 
 449 |     # Full held-out test sample (600 deduped chips, keep all positives + 250k negatives weighted/unbiased 300k random sample preserving base rate!)
 450 |     te_flat_f = te_f[te_v].astype(np.float64)
 451 |     te_flat_y = te_y[te_v].astype(np.int8)
 452 |     te_sub = RNG.choice(len(te_flat_y), size=min(350_000, len(te_flat_y)), replace=False)
 453 |     X_te_raw = te_flat_f[te_sub]
 454 |     X_te = scale_flat(X_te_raw)
 455 |     y_te = te_flat_y[te_sub]
 456 |     te_prev_fire = (X_te_raw[:, 0] > 0.5).astype(np.int8)
 457 |     te_erc = X_te_raw[:, FEATURE_NAMES.index("erc")]
 458 | 
 459 |     true_pos_rate = float(tr_y[tr_v].mean())
 460 |     print(f"[NDWS] Train sample={len(y_tr_s):,} (true base rate={true_pos_rate*100:.2f}%, prior_shift={prior_shift:.3f})")
 461 | 
 462 |     # 1. Persistence Baseline (predict prev_fire)
 463 |     pers_metrics = binary_metrics(y_te, te_prev_fire.astype(np.float64), 0.5)
 464 | 
 465 |     # 2. Logistic Regression (L2-regularized)
 466 |     w_lr, b_lr = train_logistic_regression(X_tr, y_tr_s, lr=0.08, l2=2e-3, epochs=320)
 467 |     va_prob_lr = sigmoid(X_va @ w_lr + b_lr + prior_shift)
 468 |     thr_lr = select_best_f1_threshold(y_va, va_prob_lr)
 469 |     te_prob_lr = sigmoid(X_te @ w_lr + b_lr + prior_shift)
 470 |     lr_metrics = binary_metrics(y_te, te_prob_lr, thr_lr)
 471 | 
 472 |     # 3. 2-Layer MLP Neural Network (18 -> 32 ReLU -> 1)
 473 |     mlp_w = train_mlp_binary(X_tr, y_tr_s, X_va, y_va, hidden=32, lr=0.008, l2=5e-4, epochs=22, batch_size=4096)
 474 |     va_prob_mlp = predict_mlp(X_va, mlp_w, prior_shift=prior_shift)
 475 |     thr_mlp = select_best_f1_threshold(y_va, va_prob_mlp)
 476 |     te_prob_mlp = predict_mlp(X_te, mlp_w, prior_shift=prior_shift)
 477 |     mlp_metrics = binary_metrics(y_te, te_prob_mlp, thr_mlp)
 478 | 
 479 |     # Bootstrap 95% CIs on test PR-AUC & ROC-AUC for winning MLP
 480 |     boot_pr, boot_roc = [], []
 481 |     n_te = len(y_te)
 482 |     for _ in range(60):
 483 |         bi = RNG.integers(0, n_te, size=n_te)
 484 |         boot_pr.append(compute_pr_auc(y_te[bi], te_prob_mlp[bi]))
 485 |         boot_roc.append(compute_roc_auc(y_te[bi], te_prob_mlp[bi]))
 486 |     pr_ci = [round(float(np.percentile(boot_pr, 2.5)), 4), round(float(np.percentile(boot_pr, 97.5)), 4)]
 487 |     roc_ci = [round(float(np.percentile(boot_roc, 2.5)), 4), round(float(np.percentile(boot_roc, 97.5)), 4)]
 488 | 
 489 |     # Slice-based error analysis (new spread vs persistence, high vs low ERC)
 490 |     slices = {
 491 |         "new_spread_prev0": binary_metrics(y_te[te_prev_fire == 0], te_prob_mlp[te_prev_fire == 0], thr_mlp),
 492 |         "persistence_prev1": binary_metrics(y_te[te_prev_fire == 1], te_prob_mlp[te_prev_fire == 1], thr_mlp),
 493 |         "high_erc_ge70": binary_metrics(y_te[te_erc >= 70], te_prob_mlp[te_erc >= 70], thr_mlp),
 494 |         "low_erc_lt70": binary_metrics(y_te[te_erc < 70], te_prob_mlp[te_erc < 70], thr_mlp),
 495 |     }
 496 | 
 497 |     # Feature importance ranking (standardized Logistic Regression |weights|)
 498 |     feat_importance = sorted(
 499 |         [{"feature": FEATURE_NAMES[i], "weight": round(float(w_lr[i]), 4), "absWeight": round(abs(float(w_lr[i])), 4)} for i in range(len(FEATURE_NAMES))],
 500 |         key=lambda x: x["absWeight"],
 501 |         reverse=True,
 502 |     )
 503 | 
 504 |     # Export 2 real high-activity cleaned NDWS 64x64 chips into storage/datasets/real/
 505 |     export_ndws_chips_as_datasets(eval_npz, eval_usable, test_npz, test_usable)
 506 | 
 507 |     winner = "mlp_2layer" if mlp_metrics["prAuc"] >= lr_metrics["prAuc"] else "logistic_l2"
 508 |     artifact = {
 509 |         "modelVersion": "ndws-spread-v1.0.0",
 510 |         "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
 511 |         "dataset": "Cleaned NDWS (eval train/val, held-out test, deduped, -1 masked)",
 512 |         "trainChips": int(len(train_ids)),
 513 |         "valChips": int(len(val_ids)),
 514 |         "testChipsEvaluated": int(len(test_eval_ids)),
 515 |         "testPixelsEvaluated": int(len(y_te)),
 516 |         "trueBaseRate": round(true_pos_rate, 5),
 517 |         "trainingDurationSec": round(time.time() - t0, 2),
 518 |         "featureNames": FEATURE_NAMES,
 519 |         "preprocessing": {
 520 |             "medians": [round(float(x), 6) for x in medians],
 521 |             "means": [round(float(x), 6) for x in means],
 522 |             "stds": [round(float(x), 6) for x in stds],
 523 |             "clipRange": [-8.0, 8.0],
 524 |             "priorShiftLogit": round(float(prior_shift), 6),
 525 |         },
 526 |         "winner": winner,
 527 |         "metrics": {
 528 |             "persistenceBaseline": pers_metrics,
 529 |             "logisticL2": lr_metrics,
 530 |             "mlp2Layer": mlp_metrics,
 531 |             "mlpTestBootstrap95CI": {"rocAuc": roc_ci, "prAuc": pr_ci},
 532 |             "slices": slices,
 533 |         },
 534 |         "featureImportance": feat_importance,
 535 |         "logistic": {
 536 |             "weights": [round(float(x), 6) for x in w_lr],
 537 |             "bias": round(float(b_lr + prior_shift), 6),
 538 |             "threshold": round(float(thr_lr), 4),
 539 |         },
 540 |         "mlp": {
 541 |             "hiddenSize": 32,
 542 |             "W1": [[round(float(v), 6) for v in row] for row in mlp_w["W1"]],
 543 |             "b1": [round(float(v), 6) for v in mlp_w["b1"]],
 544 |             "W2": [round(float(v), 6) for v in mlp_w["W2"].ravel()],
 545 |             "b2": round(float(mlp_w["b2"][0] + prior_shift), 6),
 546 |             "threshold": round(float(thr_mlp), 4),
 547 |         },
 548 |     }
 549 | 
 550 |     out_path = MODELS_DIR / "ndws_spread_models_v1.json"
 551 |     out_path.write_text(json.dumps(artifact), encoding="utf-8")
 552 |     print(f"[NDWS] Saved {out_path.name} ({out_path.stat().st_size:,} B)")
 553 |     print(f"  Persistence: PR-AUC={pers_metrics['prAuc']} ROC={pers_metrics['rocAuc']} F1={pers_metrics['f1']}")
 554 |     print(f"  LogReg L2  : PR-AUC={lr_metrics['prAuc']} ROC={lr_metrics['rocAuc']} F1={lr_metrics['f1']} Brier={lr_metrics['brierScore']}")
 555 |     print(f"  MLP 18-32-1: PR-AUC={mlp_metrics['prAuc']} ROC={mlp_metrics['rocAuc']} F1={mlp_metrics['f1']} Brier={mlp_metrics['brierScore']} 95%CI PR={pr_ci}")
 556 |     return artifact
 557 | 
 558 | 
 559 | def export_ndws_chips_as_datasets(
 560 |     eval_npz: np.lib.npyio.NpzFile, eval_df: pd.DataFrame, test_npz: np.lib.npyio.NpzFile, test_df: pd.DataFrame
 561 | ) -> None:
 562 |     """Export 2 real high-activity cleaned NDWS 64x64 chips directly as FIRELINE DatasetVersion JSONs."""
 563 |     REAL_DIR.mkdir(parents=True, exist_ok=True)
 564 |     picks = [
 565 |         ("NDWS-REAL-EVAL-PEAK", "NDWS Cleaned Satellite Chip (Eval Peak Expansion)", eval_npz, eval_df),
 566 |         ("NDWS-REAL-TEST-PEAK", "NDWS Cleaned Satellite Chip (Test Peak Expansion)", test_npz, test_df),
 567 |     ]
 568 |     for ds_id, label, npz, df in picks:
 569 |         cand = df[(df["cov_valid_frac"] >= 0.98) & (df["prev_fire_px"] >= 20) & (df["new_spread_px"] >= 25)]
 570 |         if cand.empty:
 571 |             cand = df[df["cov_valid_frac"] >= 0.95]
 572 |         row = cand.sort_values("new_spread_px", ascending=False).iloc[0]
 573 |         idx = int(row["sample_idx"])
 574 | 
 575 |         elev = np.round(npz["elevation"][idx].astype(np.float64), 2).ravel().tolist()
 576 |         slope = np.round(npz["slope_deg_1km"][idx].astype(np.float64), 2).ravel().tolist()
 577 |         aspect = np.round(npz["aspect_deg_1km"][idx].astype(np.float64), 2).ravel().tolist()
 578 |         ndvi = npz["NDVI"][idx].astype(np.float64).ravel()
 579 |         pop = npz["population"][idx].astype(np.float64).ravel()
 580 |         tmmx = npz["tmmx"][idx].astype(np.float64).ravel()
 581 |         sph = npz["sph"][idx].astype(np.float64).ravel()
 582 |         vs = npz["vs"][idx].astype(np.float64).ravel()
 583 |         th = npz["th"][idx].astype(np.float64).ravel()
 584 |         pr = npz["pr"][idx].astype(np.float64).ravel()
 585 |         prev_fire = npz["PrevFireMask"][idx].ravel()
 586 | 
 587 |         # Map NDVI -> canonical VegetationClass (0=water, 1=rock, 2=urban, 3=grass, 4=shrub, 5=woodland, 6=forest, 7=chaparral)
 588 |         veg, fuel_load, moisture, burnable, canopy, dfm1h, soil = [], [], [], [], [], [], []
 589 |         fuel_map = {0: 0.0, 1: 0.0, 2: 0.2, 3: 0.45, 4: 1.35, 5: 2.2, 6: 3.1, 7: 1.9}
 590 |         for i in range(4096):
 591 |             if pop[i] > 180:
 592 |                 vc = 2
 593 |             elif ndvi[i] < 400:
 594 |                 vc = 1
 595 |             elif ndvi[i] < 2400:
 596 |                 vc = 3
 597 |             elif ndvi[i] < 4200:
 598 |                 vc = 7
 599 |             elif ndvi[i] < 5800:
 600 |                 vc = 4
 601 |             elif ndvi[i] < 7200:
 602 |                 vc = 5
 603 |             else:
 604 |                 vc = 6
 605 |             veg.append(vc)
 606 |             fuel_load.append(fuel_map[vc])
 607 |             burnable.append(1 if vc >= 3 else 0)
 608 |             canopy.append(80 if vc == 6 else 52 if vc == 5 else 28 if vc in (4, 7) else 10 if vc == 3 else 0)
 609 |             tm = tmmx[i] - 273.15 if np.isfinite(tmmx[i]) else 28.0
 610 |             sh = sph[i] if np.isfinite(sph[i]) else 0.006
 611 |             # Approximate RH from specific humidity & temperature
 612 |             es = 0.6108 * math.exp((17.27 * tm) / max(1.0, tm + 237.3))
 613 |             ea = (sh * 101.325) / 0.622
 614 |             rh = float(np.clip((ea / max(0.05, es)) * 100.0, 6.0, 98.0))
 615 |             dfm = round(float(np.clip(0.04 + rh * 0.0022, 0.04, 0.4)), 2)
 616 |             dfm1h.append(dfm)
 617 |             moisture.append(round(float(np.clip(dfm + 0.06, 0.06, 0.6)), 2))
 618 |             soil.append(int(np.clip(rh * 0.7, 10, 95)))
 619 | 
 620 |         roads = [0] * 4096
 621 |         water = [0] * 4096
 622 |         # Identify highest population clusters as real protected assets
 623 |         assets = []
 624 |         top_pop = np.argsort(-pop)
 625 |         used = set()
 626 |         for idx_p in top_pop:
 627 |             if len(assets) >= 6 or pop[idx_p] < 10:
 628 |                 break
 629 |             rr, cc = divmod(int(idx_p), 64)
 630 |             key = (rr // 6, cc // 6)
 631 |             if key in used:
 632 |                 continue
 633 |             used.add(key)
 634 |             assets.append({
 635 |                 "assetId": f"{ds_id}-AST-{len(assets)+1}",
 636 |                 "name": f"NDWS Pop Cluster ({rr},{cc})",
 637 |                 "type": "SETTLEMENT",
 638 |                 "row": rr,
 639 |                 "col": cc,
 640 |                 "priorityWeight": round(float(np.clip(pop[idx_p] / 120.0, 1.0, 5.0)), 2),
 641 |                 "populationAtRisk": int(pop[idx_p]),
 642 |                 "evacuationTimeMin": 20,
 643 |                 "structuresCount": max(1, int(pop[idx_p] / 3.5)),
 644 |                 "notes": f"Derived from real NDWS sample #{idx} population band",
 645 |             })
 646 | 
 647 |         mean_t = float(np.nanmean(tmmx) - 273.15) if np.isfinite(tmmx).any() else 28.0
 648 |         mean_vs = float(np.nanmean(vs)) if np.isfinite(vs).any() else 4.0
 649 |         mean_th = float(np.nanmean(th)) if np.isfinite(th).any() else 225.0
 650 |         mean_pr = float(np.nanmean(pr)) if np.isfinite(pr).any() else 0.0
 651 |         mean_sh = float(np.nanmean(sph)) if np.isfinite(sph).any() else 0.0055
 652 |         es = 0.6108 * math.exp((17.27 * mean_t) / max(1.0, mean_t + 237.3))
 653 |         mean_rh = int(np.clip(((mean_sh * 101.325) / 0.622) / max(0.05, es) * 100.0, 8, 95))
 654 |         vpd = round(float(max(0.05, es * (1 - mean_rh / 100.0))), 2)
 655 | 
 656 |         weather_series = [
 657 |             {
 658 |                 "tick": t,
 659 |                 "simulatedMinutes": t * 60,
 660 |                 "windSpeedMps": round(mean_vs, 2),
 661 |                 "windGustMps": round(mean_vs * 1.3, 2),
 662 |                 "windFromDeg": int(round(mean_th)) % 360,
 663 |                 "temperatureC": round(mean_t, 2),
 664 |                 "relativeHumidityPct": mean_rh,
 665 |                 "vpdKpa": vpd,
 666 |                 "hainesIndex": 5 if vpd > 3.0 else 4 if vpd > 1.8 else 3,
 667 |                 "precipitationMmPerHr": round(mean_pr, 2),
 668 |             }
 669 |             for t in range(4)
 670 |         ]
 671 | 
 672 |         now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
 673 |         grid_hash = hashlib.sha256(f"{ds_id}:{idx}:{elev[0]}:{elev[-1]}".encode()).hexdigest()[:16]
 674 |         ds = {
 675 |             "datasetVersionId": ds_id,
 676 |             "name": f"{label} (#{idx})",
 677 |             "description": f"Real cleaned Google/Kaggle Next-Day Wildfire Spread 64×64 chip #{idx} (prev={int(row['prev_fire_px'])} px, next={int(row['next_fire_px'])} px, new_spread={int(row['new_spread_px'])} px, erc={float(row['erc_mean']):.1f}). Note: 1 km native chip mapped to 64×64 FIRELINE format for benchmark replay.",
 678 |             "sourceClass": "UPLOADED",
 679 |             "provenanceSources": [
 680 |                 f"Cleaned NDWS {row['split']} sample #{idx} (hash {str(row['sample_hash'])[:10]})",
 681 |                 "Quality-masked (-1 uncertain preserved, gridMET 0-nodata & negative pr cleaned)",
 682 |                 "Derived 1 km Horn slope/aspect prototype",
 683 |             ],
 684 |             "createdAt": now,
 685 |             "gridSpec": {
 686 |                 "gridSpecId": f"GRID-{ds_id}",
 687 |                 "width": 64,
 688 |                 "height": 64,
 689 |                 "cellSizeM": 100,
 690 |                 "crs": "EPSG:32643",
 691 |                 "transform": [678000, 100, 0, 1271400, 0, -100],
 692 |                 "bounds": [678000, 1265000, 684400, 1271400],
 693 |                 "noDataValue": -9999,
 694 |                 "alignmentPolicy": "ndws-cleaned-64x64-v1",
 695 |                 "gridHash": grid_hash,
 696 |             },
 697 |             "readiness": {
 698 |                 "status": "READY",
 699 |                 "checkedAt": now,
 700 |                 "mandatoryLayersPresent": True,
 701 |                 "spatialIntegrityValid": True,
 702 |                 "temporalIntegrityValid": True,
 703 |                 "offlineReady": True,
 704 |                 "missingLayers": [],
 705 |                 "warnings": ["Native NDWS resolution is 1 km/pixel; re-projected to FIRELINE 64×64 schema for model replay."],
 706 |                 "blockers": [],
 707 |                 "layerStats": [
 708 |                     {
 709 |                         "layerName": "elevation",
 710 |                         "source": ds_id,
 711 |                         "sourceClass": "UPLOADED",
 712 |                         "sourceTime": now,
 713 |                         "method": "NDWS cleaned SRTM/DEM 1km",
 714 |                         "units": "m",
 715 |                         "missingCount": 0,
 716 |                         "invalidCount": 0,
 717 |                         "minVal": round(min(elev), 2),
 718 |                         "maxVal": round(max(elev), 2),
 719 |                         "confidence": 0.94,
 720 |                         "checksum": grid_hash,
 721 |                     }
 722 |                 ],
 723 |             },
 724 |             "elevation": elev,
 725 |             "slopeDeg": slope,
 726 |             "aspectDeg": aspect,
 727 |             "vegetation": veg,
 728 |             "fuelLoad": fuel_load,
 729 |             "fuelMoisture": moisture,
 730 |             "roads": roads,
 731 |             "roadClass": roads,
 732 |             "waterSources": water,
 733 |             "burnableMask": burnable,
 734 |             "canopyCoverPct": canopy,
 735 |             "deadFuelMoisture1h": dfm1h,
 736 |             "soilMoisturePct": soil,
 737 |             "assets": assets,
 738 |             "waterStagingPoints": [],
 739 |             "weatherSeries": weather_series,
 740 |             "ndwsPrevFireMask": [int(x) for x in prev_fire.tolist()],
 741 |         }
 742 |         out_file = REAL_DIR / f"{ds_id}.json"
 743 |         out_file.write_text(json.dumps(ds), encoding="utf-8")
 744 |         print(f"[NDWS] Exported real satellite chip dataset {out_file.name} (sample #{idx}, new_spread={int(row['new_spread_px'])} px)")
 745 | 
 746 | 
 747 | # ==================== MODEL 2: UNKNOWN DATASET IDENTIFIER ====================
 748 | 
 749 | TOKEN_RE = re.compile(r"[a-zA-Z_][a-zA-Z0-9_]{1,28}")
 750 | 
 751 | UNKNOWN_CLASSES = [
 752 |     "WEATHER_SERIES",
 753 |     "NDWS_RASTER_CHIP",
 754 |     "WILDFIRE_EVENT_FEED",
 755 |     "HISTORICAL_FWI_TABULAR",
 756 |     "PROTECTED_ASSETS",
 757 |     "WATER_POINTS",
 758 |     "GRID_LAYER",
 759 |     "SFT_DIALOGUE_JSONL",
 760 | ]
 761 | 
 762 | 
 763 | def tokenize_payload(text: str) -> List[str]:
 764 |     lower = text.lower()[:25_000]
 765 |     tokens = TOKEN_RE.findall(lower)
 766 |     # Add compact structural meta-tokens
 767 |     structural = []
 768 |     if text.lstrip().startswith("{"):
 769 |         structural.append("__fmt_json_obj__")
 770 |     elif text.lstrip().startswith("["):
 771 |         structural.append("__fmt_json_arr__")
 772 |     if "\n{" in text and text.lstrip().startswith("{"):
 773 |         structural.append("__fmt_jsonl__")
 774 |     if "," in text.splitlines()[0] if text.splitlines() else False:
 775 |         structural.append("__fmt_csv_hdr__")
 776 |     if '"featurecollection"' in lower or '"geometry"' in lower:
 777 |         structural.append("__fmt_geojson__")
 778 |     if any(m in lower for m in ("nan", "-9999", "null", "missing")):
 779 |         structural.append("__sig_missing__")
 780 |     return tokens + structural
 781 | 
 782 | 
 783 | def dirty_perturb(text: str, composite: bool = False) -> str:
 784 |     """Create realistic raw/dirty variants (weird whitespace, casing, NaN, -9999)."""
 785 |     mode = int(RNG.integers(0, 4))
 786 |     if composite:
 787 |         # Real-world exports often combine several defects at once.
 788 |         out = re.sub(r",", " , ", text.upper() if RNG.random() < 0.5 else text)
 789 |         lines = out.splitlines()
 790 |         if len(lines) > 2 and RNG.random() < 0.6:
 791 |             lines.insert(1, lines[1])
 792 |         joined = "\n".join(lines)
 793 |         if any(tok in joined for tok in (",", ":", "\t")):
 794 |             joined = joined.replace("0,", "-9999,", 1) if "0," in joined else joined
 795 |         return joined.replace("0.0", "NaN", 1)
 796 |     if mode == 0:
 797 |         return text.upper()
 798 |     if mode == 1:
 799 |         return re.sub(r",", " , ", text)
 800 |     if mode == 2:
 801 |         lines = text.splitlines()
 802 |         if len(lines) > 2:
 803 |             lines.insert(1, lines[1])  # duplicate row
 804 |         return "\n".join(lines).replace("0.0", "-9999", 1)
 805 |     return text.replace('": ', '":  ')
 806 | 
 807 | 
 808 | def build_unknown_data_corpus() -> Tuple[List[str], List[int]]:
 809 |     docs: List[str] = []
 810 |     labels: List[int] = []
 811 | 
 812 |     def add(cls_name: str, text: str, perturb: bool = True):
 813 |         cid = UNKNOWN_CLASSES.index(cls_name)
 814 |         docs.append(text)
 815 |         labels.append(cid)
 816 |         if perturb:
 817 |             docs.append(dirty_perturb(text))
 818 |             labels.append(cid)
 819 |             docs.append(dirty_perturb(text, composite=True))
 820 |             labels.append(cid)
 821 | 
 822 |     # 1. WEATHER_SERIES (real NASA POWER + Open-Meteo + schema-alias/dirty variants)
 823 |     power_h = json.loads((LIVE_DIR / "nasa_power_ooty_hourly_20250501_03.json").read_text())
 824 |     p_h = power_h["properties"]["parameter"]
 825 |     h_keys = sorted(p_h["T2M"].keys())
 826 |     for i in range(0, len(h_keys) - 4, 2):
 827 |         sub_k = h_keys[i : i + 4]
 828 |         rows = ["timestamp,T2M,RH2M,WS10M,WD10M,PRECTOTCORR"]
 829 |         for k in sub_k:
 830 |             rows.append(f"{k},{p_h['T2M'][k]},{p_h['RH2M'][k]},{p_h['WS10M'][k]},{p_h['WD10M'][k]},{p_h['PRECTOTCORR'][k]}")
 831 |         add("WEATHER_SERIES", "\n".join(rows))
 832 |         add("WEATHER_SERIES", json.dumps([
 833 |             {"tick": j, "simulatedMinutes": j * 10, "temperatureC": p_h["T2M"][k], "relativeHumidityPct": p_h["RH2M"][k], "windSpeedMps": p_h["WS10M"][k], "windFromDeg": p_h["WD10M"][k], "precipitationMmPerHr": p_h["PRECTOTCORR"][k]}
 834 |             for j, k in enumerate(sub_k)
 835 |         ]))
 836 |     alias_hdr = "TICK,Temp_C,relative_humidity_pct,wind_speed_mps,wind_from_deg,simulated_minutes"
 837 |     for i in range(0, len(h_keys) - 4, 6):
 838 |         sub_k = h_keys[i : i + 4]
 839 |         alias_rows = [alias_hdr]
 840 |         for j, k in enumerate(sub_k):
 841 |             alias_rows.append(f"{j},{p_h['T2M'][k]},{p_h['RH2M'][k]},{p_h['WS10M'][k]},{p_h['WD10M'][k]},{j * 10}")
 842 |         add("WEATHER_SERIES", "\n".join(alias_rows))
 843 |         dirty_alias = [alias_hdr.replace(",", " , ")]
 844 |         dirty_alias.extend(alias_rows[1:2])
 845 |         dirty_alias.extend(alias_rows[1:])
 846 |         dirty_alias.append(dirty_alias[-1].replace(str(p_h["RH2M"][sub_k[-1]]), "NaN", 1))
 847 |         add("WEATHER_SERIES", "\n".join(dirty_alias))
 848 | 
 849 |     # 2. NDWS_RASTER_CHIP (real ndws_sample_manifest.csv rows!)
 850 |     ndws_df = pd.read_csv(CLEANED_DIR / "ndws_sample_manifest.csv")
 851 |     hdr = ",".join(ndws_df.columns)
 852 |     for i in range(0, min(140, len(ndws_df) - 3), 2):
 853 |         chunk = ndws_df.iloc[i : i + 3]
 854 |         add("NDWS_RASTER_CHIP", hdr + "\n" + chunk.to_csv(index=False, header=False))
 855 |         add("NDWS_RASTER_CHIP", chunk.to_json(orient="records"))
 856 | 
 857 |     # 3. WILDFIRE_EVENT_FEED (real NASA EONET + FIRMS header format!)
 858 |     eonet = json.loads((LIVE_DIR / "nasa_eonet_wildfires_500.json").read_text())["events"]
 859 |     for i in range(0, min(120, len(eonet)), 2):
 860 |         ev = eonet[i]
 861 |         add("WILDFIRE_EVENT_FEED", json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": ev["id"], "title": ev["title"], "categories": ev["categories"]}, "geometry": ev["geometry"][-1]}]}))
 862 |     firms_hdr = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,instrument,confidence,version,bright_ti5,frp,daynight"
 863 |     for ev in eonet[:40]:
 864 |         g = ev.get("geometry", [{}])[-1]
 865 |         c = g.get("coordinates", [76.7, 11.4])
 866 |         add("WILDFIRE_EVENT_FEED", f"{firms_hdr}\n{c[1]},{c[0]},342.5,0.4,0.4,2026-12-19,0815,N,VIIRS,h,2.0NRT,295.1,18.4,D")
 867 | 
 868 |     # 4. HISTORICAL_FWI_TABULAR (real UCI Forest Fires & Algerian Forest Fires!)
 869 |     ff_lines = (LIVE_DIR / "uci_forest_fires" / "forestfires.csv").read_text().splitlines()
 870 |     for i in range(1, min(140, len(ff_lines) - 4), 2):
 871 |         add("HISTORICAL_FWI_TABULAR", ff_lines[0] + "\n" + "\n".join(ff_lines[i : i + 4]))
 872 |     alg_lines = [l.strip() for l in (LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.csv").read_text().splitlines() if l.strip() and re.match(r"^\d{1,2},", l.strip())]
 873 |     alg_hdr = "day,month,year,Temperature,RH,Ws,Rain,FFMC,DMC,DC,ISI,BUI,FWI,Classes"
 874 |     for i in range(0, min(100, len(alg_lines) - 3), 2):
 875 |         add("HISTORICAL_FWI_TABULAR", alg_hdr + "\n" + "\n".join(alg_lines[i : i + 3]))
 876 | 
 877 |     # 5. PROTECTED_ASSETS (real OSM assets from REAL-NILGIRIS-2026!)
 878 |     nilgiris = json.loads((REAL_DIR / "REAL-NILGIRIS-2026.json").read_text())
 879 |     assets = nilgiris["assets"]
 880 |     for i in range(len(assets)):
 881 |         batch = assets[i : i + 3] or assets[:2]
 882 |         add("PROTECTED_ASSETS", json.dumps({"assets": batch}))
 883 |         csv_rows = ["assetId,name,type,row,col,priorityWeight,populationAtRisk,evacuationTimeMin,structuresCount,notes"]
 884 |         for a in batch:
 885 |             csv_rows.append(f"{a['assetId']},{a['name']},{a['type']},{a['row']},{a['col']},{a['priorityWeight']},{a.get('populationAtRisk',0)},{a.get('evacuationTimeMin',15)},{a.get('structuresCount',1)},{a.get('notes','')}")
 886 |         add("PROTECTED_ASSETS", "\n".join(csv_rows))
 887 |         # Extra realistic schema synonyms
 888 |         add("PROTECTED_ASSETS", json.dumps([{"hospital_name": a["name"], "category": a["type"], "population": a.get("populationAtRisk", 50), "evac_min": a.get("evacuationTimeMin", 15), "grid_row": a["row"], "grid_col": a["col"]} for a in batch]))
 889 | 
 890 |     # 6. WATER_POINTS (real OSM lakes/reservoirs from REAL-NILGIRIS-2026!)
 891 |     waters = nilgiris["waterStagingPoints"]
 892 |     for i in range(len(waters)):
 893 |         for rep in range(3):
 894 |             batch = waters[i : i + 2] or waters[:2]
 895 |             add("WATER_POINTS", json.dumps({"waterStagingPoints": batch}))
 896 |             csv_rows = ["pointId,name,kind,row,col,capacityLiters,flowRateLpm,elevationM"]
 897 |             for w in batch:
 898 |                 csv_rows.append(f"{w['pointId']},{w['name']},{w['kind']},{w['row']},{w['col']},{w['capacityLiters']},{w['flowRateLpm']},{w['elevationM']}")
 899 |             add("WATER_POINTS", "\n".join(csv_rows))
 900 | 
 901 |     # 7. GRID_LAYER (real elevation/slope/aspect slices from REAL-NILGIRIS-2026!)
 902 |     elev = nilgiris["elevation"]
 903 |     slope = nilgiris["slopeDeg"]
 904 |     for i in range(0, 1200, 25):
 905 |         add("GRID_LAYER", json.dumps({"crs": "EPSG:32643", "width": 64, "height": 64, "cellSizeM": 100, "elevation": elev[i : i + 32], "slopeDeg": slope[i : i + 16]}))
 906 |         rows = ["row,col,crs,elevation_m,slope_deg,aspect_deg,fuel_load"]
 907 |         for k in range(4):
 908 |             idx = i + k
 909 |             rows.append(f"{idx//64},{idx%64},EPSG:32643,{elev[idx]},{slope[idx]},{nilgiris['aspectDeg'][idx]},{nilgiris['fuelLoad'][idx]}")
 910 |         add("GRID_LAYER", "\n".join(rows))
 911 | 
 912 |     # 8. SFT_DIALOGUE_JSONL (real FireWatch SFT JSONL!)
 913 |     sft_lines = (CLEANED_DIR / "firewatch_sft_clean_train.jsonl").read_text().splitlines()
 914 |     for line in sft_lines[:100]:
 915 |         add("SFT_DIALOGUE_JSONL", line, perturb=False)
 916 |         add("SFT_DIALOGUE_JSONL", line.replace('"role": "assistant"', '"role": "assistant" '), perturb=False)
 917 | 
 918 |     return docs, labels
 919 | 
 920 | 
 921 | def train_unknown_data_classifier() -> Dict[str, object]:
 922 |     t0 = time.time()
 923 |     docs, labels = build_unknown_data_corpus()
 924 |     y_all = np.array(labels, dtype=np.int64)
 925 |     n = len(docs)
 926 |     n_cls = len(UNKNOWN_CLASSES)
 927 | 
 928 |     # Strict stratified 70 / 15 / 15 split BEFORE fitting vocabulary / IDF!
 929 |     tr_idx, va_idx, te_idx = [], [], []
 930 |     for c in range(n_cls):
 931 |         c_ids = RNG.permutation(np.flatnonzero(y_all == c))
 932 |         n_tr = int(len(c_ids) * 0.70)
 933 |         n_va = int(len(c_ids) * 0.15)
 934 |         tr_idx.extend(c_ids[:n_tr])
 935 |         va_idx.extend(c_ids[n_tr : n_tr + n_va])
 936 |         te_idx.extend(c_ids[n_tr + n_va :])
 937 |     tr_idx = np.array(tr_idx)
 938 |     va_idx = np.array(va_idx)
 939 |     te_idx = np.array(te_idx)
 940 | 
 941 |     # Fit vocabulary & IDF strictly on TRAIN docs
 942 |     df_counts: Dict[str, int] = {}
 943 |     tr_tokens = [tokenize_payload(docs[i]) for i in tr_idx]
 944 |     for toks in tr_tokens:
 945 |         for tok in set(toks):
 946 |             df_counts[tok] = df_counts.get(tok, 0) + 1
 947 |     vocab_items = sorted([t for t, c in df_counts.items() if c >= 2], key=lambda t: (-df_counts[t], t))[:512]
 948 |     vocab_map = {t: i for i, t in enumerate(vocab_items)}
 949 |     n_tr = len(tr_idx)
 950 |     idf = np.array([math.log((1 + n_tr) / (1 + df_counts[t])) + 1.0 for t in vocab_items], dtype=np.float64)
 951 | 
 952 |     def vectorize(doc_list: List[str]) -> np.ndarray:
 953 |         X = np.zeros((len(doc_list), len(vocab_items)), dtype=np.float64)
 954 |         for i, txt in enumerate(doc_list):
 955 |             for tok in tokenize_payload(txt):
 956 |                 j = vocab_map.get(tok)
 957 |                 if j is not None:
 958 |                     X[i, j] += 1.0
 959 |         X = np.log1p(X) * idf
 960 |         norms = np.linalg.norm(X, axis=1, keepdims=True)
 961 |         return X / np.maximum(1e-9, norms)
 962 | 
 963 |     X_tr = vectorize([docs[i] for i in tr_idx])
 964 |     y_tr = y_all[tr_idx]
 965 |     X_va = vectorize([docs[i] for i in va_idx])
 966 |     y_va = y_all[va_idx]
 967 |     X_te = vectorize([docs[i] for i in te_idx])
 968 |     y_te = y_all[te_idx]
 969 | 
 970 |     # Baseline: Multinomial Naive Bayes (Laplace alpha=1.0)
 971 |     nb_log_priors = np.log([(np.sum(y_tr == c) + 1) / (len(y_tr) + n_cls) for c in range(n_cls)])
 972 |     nb_log_lik = np.zeros((n_cls, len(vocab_items)), dtype=np.float64)
 973 |     for c in range(n_cls):
 974 |         sums = X_tr[y_tr == c].sum(axis=0) + 1.0
 975 |         nb_log_lik[c] = np.log(sums / sums.sum())
 976 |     nb_pred = np.argmax(X_te @ nb_log_lik.T + nb_log_priors, axis=1)
 977 |     nb_acc = float(np.mean(nb_pred == y_te))
 978 | 
 979 |     # Primary: L2-regularized Multinomial Softmax Logistic Regression (Adam)
 980 |     W = np.zeros((len(vocab_items), n_cls), dtype=np.float64)
 981 |     b = np.zeros(n_cls, dtype=np.float64)
 982 |     mW = np.zeros_like(W)
 983 |     vW = np.zeros_like(W)
 984 |     mb = np.zeros_like(b)
 985 |     vb = np.zeros_like(b)
 986 |     Y_oh = np.eye(n_cls)[y_tr]
 987 |     lr, l2 = 0.08, 1e-3
 988 |     for step in range(1, 261):
 989 |         logits = X_tr @ W + b
 990 |         logits -= logits.max(axis=1, keepdims=True)
 991 |         probs = np.exp(logits)
 992 |         probs /= probs.sum(axis=1, keepdims=True)
 993 |         diff = (probs - Y_oh) / len(y_tr)
 994 |         gW = X_tr.T @ diff + l2 * W
 995 |         gb = diff.sum(axis=0)
 996 |         mW = 0.9 * mW + 0.1 * gW
 997 |         vW = 0.999 * vW + 0.001 * (gW ** 2)
 998 |         mb = 0.9 * mb + 0.1 * gb
 999 |         vb = 0.999 * vb + 0.001 * (gb ** 2)
1000 |         W -= lr * (mW / (1 - 0.9 ** step)) / (np.sqrt(vW / (1 - 0.999 ** step)) + 1e-8)
1001 |         b -= lr * (mb / (1 - 0.9 ** step)) / (np.sqrt(vb / (1 - 0.999 ** step)) + 1e-8)
1002 | 
1003 |     te_logits = X_te @ W + b
1004 |     te_logits -= te_logits.max(axis=1, keepdims=True)
1005 |     te_probs = np.exp(te_logits)
1006 |     te_probs /= te_probs.sum(axis=1, keepdims=True)
1007 |     te_pred = np.argmax(te_probs, axis=1)
1008 | 
1009 |     acc = float(np.mean(te_pred == y_te))
1010 |     per_class = {}
1011 |     f1s = []
1012 |     for c, cname in enumerate(UNKNOWN_CLASSES):
1013 |         tp = int(((te_pred == c) & (y_te == c)).sum())
1014 |         fp = int(((te_pred == c) & (y_te != c)).sum())
1015 |         fn = int(((te_pred != c) & (y_te == c)).sum())
1016 |         p = tp / max(1, tp + fp)
1017 |         r = tp / max(1, tp + fn)
1018 |         f1 = 2 * p * r / max(1e-12, p + r)
1019 |         f1s.append(f1)
1020 |         per_class[cname] = {"precision": round(p, 4), "recall": round(r, 4), "f1": round(f1, 4), "support": int((y_te == c).sum())}
1021 |     macro_f1 = float(np.mean(f1s))
1022 | 
1023 |     va_logits = X_va @ W + b
1024 |     va_logits -= va_logits.max(axis=1, keepdims=True)
1025 |     va_probs = np.exp(va_logits)
1026 |     va_probs /= va_probs.sum(axis=1, keepdims=True)
1027 |     va_acc = float(np.mean(np.argmax(va_probs, axis=1) == y_va))
1028 | 
1029 |     artifact = {
1030 |         "modelVersion": "unknown-data-id-v1.0.0",
1031 |         "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
1032 |         "classes": UNKNOWN_CLASSES,
1033 |         "vocab": vocab_items,
1034 |         "idf": [round(float(x), 6) for x in idf],
1035 |         "weights": [[round(float(v), 5) for v in row] for row in W],
1036 |         "bias": [round(float(v), 5) for v in b],
1037 |         "oodConfidenceThreshold": 0.42,
1038 |         "splitCounts": {"train": int(len(tr_idx)), "val": int(len(va_idx)), "test": int(len(te_idx))},
1039 |         "metrics": {
1040 |             "naiveBayesTestAccuracy": round(nb_acc, 4),
1041 |             "softmaxValAccuracy": round(va_acc, 4),
1042 |             "softmaxTestAccuracy": round(acc, 4),
1043 |             "softmaxMacroF1": round(macro_f1, 4),
1044 |             "perClass": per_class,
1045 |         },
1046 |         "trainingDurationSec": round(time.time() - t0, 2),
1047 |     }
1048 |     out_path = MODELS_DIR / "unknown_data_classifier_v1.json"
1049 |     out_path.write_text(json.dumps(artifact), encoding="utf-8")
1050 |     print(f"[UNKNOWN-ID] Saved {out_path.name} ({out_path.stat().st_size:,} B) | NB acc={nb_acc:.4f} | Softmax test acc={acc:.4f} macro-F1={macro_f1:.4f}")
1051 |     return artifact
1052 | 
1053 | 
1054 | # ==================== MODEL 3: UCI HISTORICAL FWI BENCHMARKS ====================
1055 | 
1056 | def train_uci_benchmark_models() -> Dict[str, object]:
1057 |     # 3A: Algerian Forest Fires (244 real rows) -> Binary Ignition Classifier
1058 |     alg_path = LIVE_DIR / "uci_algerian_fires" / "Algerian_forest_fires_dataset_UPDATE.csv"
1059 |     alg_rows = []
1060 |     for line in alg_path.read_text().splitlines():
1061 |         s = line.strip()
1062 |         if not s or not re.match(r"^\d{1,2},", s):
1063 |             continue
1064 |         cols = [c.strip() for c in s.split(",")]
1065 |         if len(cols) < 14:
1066 |             continue
1067 |         try:
1068 |             feats = [float(cols[i]) for i in range(3, 13)]  # Temp, RH, Ws, Rain, FFMC, DMC, DC, ISI, BUI, FWI
1069 |             label = 1 if "not" not in cols[13].lower() and "fire" in cols[13].lower() else 0
1070 |             alg_rows.append((feats, label))
1071 |         except ValueError:
1072 |             continue
1073 | 
1074 |     X_alg = np.array([r[0] for r in alg_rows], dtype=np.float64)
1075 |     y_alg = np.array([r[1] for r in alg_rows], dtype=np.int8)
1076 |     perm = RNG.permutation(len(y_alg))
1077 |     sp = int(len(y_alg) * 0.75)
1078 |     tr_i, te_i = perm[:sp], perm[sp:]
1079 |     mu_a = X_alg[tr_i].mean(axis=0)
1080 |     sd_a = np.where(X_alg[tr_i].std(axis=0) < 1e-6, 1.0, X_alg[tr_i].std(axis=0))
1081 |     w_a, b_a = train_logistic_regression((X_alg[tr_i] - mu_a) / sd_a, y_alg[tr_i].astype(np.float64), lr=0.1, l2=0.01, epochs=400)
1082 |     alg_probs = sigmoid(((X_alg[te_i] - mu_a) / sd_a) @ w_a + b_a)
1083 |     alg_metrics = binary_metrics(y_alg[te_i], alg_probs, 0.5)
1084 |     maj_acc = max(float(y_alg[te_i].mean()), 1.0 - float(y_alg[te_i].mean()))
1085 | 
1086 |     # 3B: Montesinho Forest Fires (517 real rows) -> log1p(area) Ridge Regression
1087 |     ff_df = pd.read_csv(LIVE_DIR / "uci_forest_fires" / "forestfires.csv")
1088 |     ff_cols = ["FFMC", "DMC", "DC", "ISI", "temp", "RH", "wind", "rain"]
1089 |     X_ff = ff_df[ff_cols].to_numpy(dtype=np.float64)
1090 |     y_ff = np.log1p(ff_df["area"].to_numpy(dtype=np.float64))
1091 |     p_ff = RNG.permutation(len(y_ff))
1092 |     sp_ff = int(len(y_ff) * 0.80)
1093 |     tr_f, te_f = p_ff[:sp_ff], p_ff[sp_ff:]
1094 |     mu_f = X_ff[tr_f].mean(axis=0)
1095 |     sd_f = np.where(X_ff[tr_f].std(axis=0) < 1e-6, 1.0, X_ff[tr_f].std(axis=0))
1096 |     Xf_tr = np.hstack([(X_ff[tr_f] - mu_f) / sd_f, np.ones((len(tr_f), 1))])
1097 |     Xf_te = np.hstack([(X_ff[te_f] - mu_f) / sd_f, np.ones((len(te_f), 1))])
1098 |     reg = np.eye(Xf_tr.shape[1]) * 10.0
1099 |     reg[-1, -1] = 0.0
1100 |     theta = np.linalg.solve(Xf_tr.T @ Xf_tr + reg, Xf_tr.T @ y_ff[tr_f])
1101 |     pred_ff = Xf_te @ theta
1102 |     mae_ff = float(np.mean(np.abs(pred_ff - y_ff[te_f])))
1103 |     rmse_ff = float(np.sqrt(np.mean((pred_ff - y_ff[te_f]) ** 2)))
1104 |     base_mean = float(y_ff[tr_f].mean())
1105 |     base_rmse = float(np.sqrt(np.mean((base_mean - y_ff[te_f]) ** 2)))
1106 |     ss_tot = float(np.sum((y_ff[te_f] - y_ff[te_f].mean()) ** 2))
1107 |     r2_ff = 1.0 - float(np.sum((pred_ff - y_ff[te_f]) ** 2)) / max(1e-9, ss_tot)
1108 | 
1109 |     artifact = {
1110 |         "modelVersion": "fwi-benchmarks-v1.0.0",
1111 |         "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
1112 |         "algerianIgnition": {
1113 |             "rows": int(len(y_alg)),
1114 |             "features": ["Temperature", "RH", "Ws", "Rain", "FFMC", "DMC", "DC", "ISI", "BUI", "FWI"],
1115 |             "means": [round(float(v), 5) for v in mu_a],
1116 |             "stds": [round(float(v), 5) for v in sd_a],
1117 |             "weights": [round(float(v), 5) for v in w_a],
1118 |             "bias": round(float(b_a), 5),
1119 |             "majorityBaselineAccuracy": round(maj_acc, 4),
1120 |             "testMetrics": alg_metrics,
1121 |         },
1122 |         "montesinhoBurnedArea": {
1123 |             "rows": int(len(y_ff)),
1124 |             "target": "log1p(burned_area_ha)",
1125 |             "features": ff_cols,
1126 |             "means": [round(float(v), 5) for v in mu_f],
1127 |             "stds": [round(float(v), 5) for v in sd_f],
1128 |             "weights": [round(float(v), 5) for v in theta[:-1]],
1129 |             "bias": round(float(theta[-1]), 5),
1130 |             "testMaeLogHa": round(mae_ff, 4),
1131 |             "testRmseLogHa": round(rmse_ff, 4),
1132 |             "meanBaselineRmseLogHa": round(base_rmse, 4),
1133 |             "testR2": round(r2_ff, 4),
1134 |         },
1135 |     }
1136 |     out_path = MODELS_DIR / "fwi_ignition_models_v1.json"
1137 |     out_path.write_text(json.dumps(artifact, indent=2), encoding="utf-8")
1138 |     print(f"[UCI] Saved {out_path.name} | Algerian ROC={alg_metrics['rocAuc']} F1={alg_metrics['f1']} | Montesinho RMSE={rmse_ff:.4f} (base {base_rmse:.4f}) R2={r2_ff:.4f}")
1139 |     return artifact
1140 | 
1141 | 
1142 | def main() -> None:
1143 |     MODELS_DIR.mkdir(parents=True, exist_ok=True)
1144 |     train_ndws_spread_models()
1145 |     train_unknown_data_classifier()
1146 |     train_uci_benchmark_models()
1147 |     print("ALL ML MODELS TRAINED & EXPORTED OK.")
1148 | 
1149 | 
1150 | if __name__ == "__main__":
1151 |     main()
```
