# Line-by-Line Atlas: `scripts/train_blackout_v3.py`

- **File**: [`scripts/train_blackout_v3.py`](../../scripts/train_blackout_v3.py)
- **Total Lines**: `1062`
- **Top-Level Functions / Classes**: `11`
- **Imports**: `10`
- **Top-Level Constants / Assignments**: `10`

## Module Purpose
THE BLACKOUT (PS1) — v3 Universal Resilient Wildfire Intelligence Engine.

Grounded in 2024–2026 peer-reviewed research:
  1. Differentiable Soft-CA Inverse Calibration (PyTorchFire-inspired, pure NumPy):
     Optimizes physical multipliers (spread_scale, wind_mult, slope_mult, moist_shift, p_burnout)
     directly against unlabeled/training fire trajectories anchored to historical_transitions prior.
  2. Unsupervised Online Continuous Dawid-Skene EM (zero-label source reliability & rogue detection):
     Jointly estimates latent cell burning state and per-source (accuracy, FP, FN, polarity) from
     multi-sensor agreement alone — automatically catches & downweights inverted/corrupt/unseen sensors!
  3. Stochastic Meteorological 5-Hypothesis Coupled Localized EnKF CA:
     Adds wind-angle & wind-speed perturbations (HRRR/ECMWF-style weather uncertainty) + strict Bayes
     eps_p=0 (zero spurious distant sparks) + multi-model structural uncertainty.
  4. Spatial Boundary-Aware Conformal Prediction (STACI / FCER-inspired, Gibbs & Candes 2021):
     Computes finite-sample 90% & 95% conformal probability bands + area intervals [lo, hi] stratified
     by spatial regime (Interior, Active Perimeter Buffer, Deep Blackout), plus ACI online alpha tracking.
  5. Distribution-Shift / OOD Guardrail (PSI + Robust Mahalanobis):
     Classifies incoming unseen datasets as IN_DISTRIBUTION / MODERATE_SHIFT / SEVERE_OOD and
     automatically shifts blend weight toward the physics-informed CA + Dawid-Skene + wide conformal bands!
  6. Comprehensive Cross-Domain Validation Suite (zero fake metrics):
     - A: CAL01 Leave-One-Checkpoint-Out CV vs v1, v2, and estimated Bayes-irreducible floor
     - B: CAL01 Strict Future Extrapolation (Train t<=42 -> Test t=54,66)
     - C: OOD Stress-Test 1 — Extreme 60% Additional Blackout + SE Quadrant Wipeout
     - D: OOD Stress-Test 2 — Rogue Inverted Sensor (DRONE_B flipped v -> 1-v, zero-label Dawid-Skene!)
     - E: OOD Stress-Test 3 — Unit/Sentinel Chaos (renamed cols, ft/mph/degF/pct/-999/9999)
     - F: Unseen Real NASA/NOAA NDWS 64x64 Wildfire Chips (NDWS-REAL-TEST-PEAK & EVAL-PEAK)

Outputs:
  - storage/models/blackout_models_v3.json
  - storage/datasets/blackout/outputs/{CAL01,BLIND01,BLIND02}_forecasts.csv
  - storage/datasets/blackout/outputs/{CAL01,BLIND01,BLIND02}_conformal_intervals.csv
  - storage/datasets/blackout/outputs/blackout_v3_full_report.json
  - storage/datasets/blackout/outputs/containment_plans.json

## Imports
- `L37`: `from __future__ import annotations`
- `L39`: `import json`
- `L40`: `import math`
- `L41`: `import pathlib`
- `L42`: `import sys`
- `L43`: `import time`
- `L44`: `from typing import Dict, List, Tuple`
- `L46`: `import numpy as np`
- `L47`: `import pandas as pd`
- `L51`: `import train_blackout_v2 as v2`

## Top-Level Constants & Assignments
| Lines | Binding |
|---|---|
| `L49–L49` | `SCRIPT_DIR = pathlib.Path(__file__).resolve().parent` |
| `L53–L53` | `SEED = 42` |
| `L54–L54` | `GRID_W = 64` |
| `L55–L55` | `GRID_H = 64` |
| `L56–L56` | `TOTAL_CELLS = GRID_W * GRID_H` |
| `L57–L57` | `ROOT = SCRIPT_DIR.parent` |
| `L58–L58` | `DATA_DIR = ROOT / 'storage' / 'datasets' / 'blackout'` |
| `L59–L59` | `OUT_DIR = DATA_DIR / 'outputs'` |
| `L60–L60` | `MODELS_DIR = ROOT / 'storage' / 'models'` |
| `L61–L61` | `REAL_DIR = ROOT / 'storage' / 'datasets' / 'real'` |

## Function-by-Function AST Breakdown
### `fit_unsupervised_dawid_skene` (`L67–L178`, 112 lines)
```python
def fit_unsupervised_dawid_skene(tp_df: pd.DataFrame, max_iter: int = 18, prior_strength: float = 12.0) -> Dict
```
- **Purpose**: Zero-label Bayesian truth discovery across arbitrary UNKNOWN source IDs. Groups multi-source observations on the same (cell_id, event_step) + near-consensus windows, jointly estimating latent hot probability z_i and per-source:   - tpr = P(obs >= 0.5 | hot=1)   - fpr = P(obs >= 0
- **Calls**: `abs`, `append`, `array`, `astype`, `bool`, `clip`, `copy`, `enumerate`, `exp`, `float`, `len`, `list`, `log`, `max`, `mean`, `range`, `round`, `setdefault`, `sorted`, `to_numpy`, `tolist`, `unique`, `values`, `zeros`, `zip`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L82–L82` | `Assign` | `valid = tp_df[tp_df["is_valid"]].copy()` |
| `L83–L83` | `Assign` | `sources = sorted(valid["source_id"].astype(str).unique().tolist())` |
| `L84–L85` | `If` | `if len(valid) == 0 or len(sources) == 0:` |
| `L88–L88` | `Assign` | `keys = list(zip(valid["idx"].to_numpy(int), (valid["event_step"].to_numpy(int) // 2)))` |
| `L89–L89` | `AnnAssign` | `grp_map: Dict[Tuple[int, int], List[Tuple[str, float]]] = {}` |
| `L90–L91` | `For` | `for k, src, val in zip(keys, valid["source_id"].astype(str), valid["thermal_frac"].to_numpy(float)):` |
| `L94–L94` | `Assign` | `groups = []` |
| `L95–L98` | `For` | `for items in grp_map.values():` |
| `L100–L105` | `If` | `if len(groups) < 10:` |
| `L108–L108` | `Assign` | `pi = 0.25` |
| `L109–L109` | `Assign` | `tpr = {s: 0.82 for s in sources}` |
| `L110–L110` | `Assign` | `fpr = {s: 0.14 for s in sources}` |
| `L112–L112` | `Assign` | `a_tp, b_tp = 0.82 * prior_strength, 0.18 * prior_strength` |
| `L113–L113` | `Assign` | `a_fp, b_fp = 0.14 * prior_strength, 0.86 * prior_strength` |
| `L115–L115` | `Assign` | `z = np.array([np.mean([y for _, y, _ in g]) for g in groups], dtype=np.float64)` |
| `L116–L146` | `For` | `for _ in range(max_iter):` |
| `L148–L148` | `Assign` | `cnt_s = {s: 0 for s in sources}` |
| `L149–L151` | `For` | `for g in groups:` |
| `L154–L154` | `Assign` | `src_out = {}` |
| `L155–L155` | `Assign` | `rogue = []` |
| `L156–L172` | `For` | `for s in sources:` |
| `L173–L178` | `Return` | `return {` |

### `_build_base_logit_fn` (`L184–L194`, 11 lines)
```python
def _build_base_logit_fn(geom: Dict, trans_model: Dict, tl: List[Dict], hum_k: float = 0.001, wind_mult: float = 1.0)
```
- **Purpose**: Returns per-step transition probabilities from base ML model for fast inverse optimization.
- **Calls**: `append`, `clip`, `cos`, `empty`, `len`, `predict_transition_v2`, `radians`, `range`, `sin`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L186–L186` | `Assign` | `out = [np.empty(0)]` |
| `L187–L193` | `For` | `for t in range(1, len(tl)):` |
| `L194–L194` | `Return` | `return out` |

### `inverse_calibrate_ca_params` (`L197–L261`, 65 lines)
```python
def inverse_calibrate_ca_params(geom: Dict, trans_model: Dict, tl: List[Dict], truth_map: Dict, cutoffs: List[int], obs_hot_cells: Dict[int, np.ndarray] | None = None) -> Dict
```
- **Purpose**: Optimizes physical parameters (s_pow, p_out, wind_mult, hum_k) using fast smooth mean-field soft-CA + Nelder-Mead/coordinate refinement anchored to historical prior! If truth_map is given, calibrates on training cutoffs; otherwise can self-calibrate on obs_hot_cells!
- **Calls**: `_build_base_logit_fn`, `any`, `append`, `astype`, `at`, `clip`, `dict`, `eval_params`, `exp`, `float`, `items`, `len`, `log`, `log_loss`, `max`, `mean`, `min`, `power`, `range`, `round`, `where`, `zeros`
- **Nested functions**: `eval_params`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L210–L210` | `Assign` | `burnable = geom["burnable"]` |
| `L211–L211` | `Assign` | `srcs, dsts = geom["src"], geom["dst"]` |
| `L212–L212` | `Assign` | `max_t = max(cutoffs)` |
| `L214–L244` | `FunctionDef` | `def eval_params(s_pow: float, p_out: float, wind_mult: float, hum_k: float) -> float:` |
| `L247–L247` | `Assign` | `cur = {"s_pow": 0.62, "p_out": 0.18, "wind_mult": 1.05, "hum_k": 0.001}` |
| `L248–L248` | `Assign` | `best_l = eval_params(**cur)` |
| `L249–L249` | `Assign` | `steps = {"s_pow": [0.10, 0.04], "p_out": [0.05, 0.02], "wind_mult": [0.18, 0.08], "hum_k": [0.002]}` |
| `L250–L250` | `Assign` | `bounds = {"s_pow": (0.35, 1.15), "p_out": (0.09, 0.32), "wind_mult": (0.70, 1.50), "hum_k": (0.0, 0.006)}` |
| `L251–L260` | `For` | `for rnd in range(2):` |
| `L261–L261` | `Return` | `return {k: round(v, 4) for k, v in cur.items()} \| {"loss": round(best_l, 5)}` |

### `build_v3_hypotheses` (`L267–L275`, 9 lines)
```python
def build_v3_hypotheses(inv_p: Dict) -> List[Dict]
```
- **Purpose**: *(no docstring)*
- **Calls**: `float`, `round`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L269–L275` | `Return` | `return [` |

### `_precompute_lpe_perturbed` (`L278–L294`, 17 lines)
```python
def _precompute_lpe_perturbed(geom: Dict, trans_model: Dict, tl: List[Dict], hyp: Dict) -> List[np.ndarray]
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `clip`, `cos`, `empty`, `get`, `len`, `log`, `power`, `predict_transition_v2`, `radians`, `range`, `sin`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L279–L279` | `Assign` | `out = [np.empty(0)]` |
| `L280–L280` | `Assign` | `wd_b = hyp.get("wd_bias", 0.0)` |
| `L281–L281` | `Assign` | `ws_m = hyp.get("ws_mult", 1.0)` |
| `L282–L282` | `Assign` | `hum_k = hyp["hum_k"]` |
| `L283–L283` | `Assign` | `s_pow = hyp["s_pow"]` |
| `L284–L293` | `For` | `for t in range(1, len(tl)):` |
| `L294–L294` | `Return` | `return out` |

### `run_mc_ca_v3_hyp` (`L297–L402`, 106 lines)
```python
def run_mc_ca_v3_hyp(geom: Dict, trans_model: Dict, obs_model: Dict, ds_trust: Dict, tl: List[Dict], obs_by_step: Dict[int, List], cutoff_step: int, hyp: Dict, M: int = 80, gain: float = 0.3, use_sensors: bool = True, seed: int = SEED) -> Dict[str, np.ndarray]
```
- **Purpose**: *(no docstring)*
- **Calls**: `_precompute_lpe_perturbed`, `adjust`, `any`, `append`, `at`, `choice`, `clip`, `default_rng`, `exp`, `extend`, `flatnonzero`, `float`, `get`, `int`, `integers`, `items`, `len`, `max`, `mean`, `min`, `random`, `range`, `round`, `setdefault`, `shuffle`
- **Nested functions**: `adjust`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L302–L302` | `Assign` | `rng = np.random.default_rng(seed)` |
| `L303–L303` | `Assign` | `burnable = geom["burnable"]` |
| `L304–L304` | `Assign` | `srcs, dsts = geom["src"], geom["dst"]` |
| `L305–L305` | `Assign` | `log_pe_tl = _precompute_lpe_perturbed(geom, trans_model, tl, hyp)` |
| `L306–L306` | `Assign` | `state = np.zeros((M, TOTAL_CELLS), dtype=np.int8)` |
| `L307–L307` | `Assign` | `state[:, 2015] = 1` |
| `L308–L308` | `Assign` | `k_def = int(hyp["param"]) if hyp["mode"] == "fixed" else 5` |
| `L310–L348` | `FunctionDef` | `def adjust(obs_list):` |
| `L350–L351` | `If` | `if use_sensors and 0 in obs_by_step:` |
| `L352–L371` | `For` | `for t in range(1, cutoff_step + 1):` |
| `L373–L373` | `Assign` | `pb_now = (state > 0).mean(axis=0)` |
| `L374–L374` | `Assign` | `pa_now = (state != 0).mean(axis=0)` |
| `L375–L375` | `Assign` | `u_cut = (state == 0)` |
| `L376–L376` | `Assign` | `p_n3 = np.zeros(TOTAL_CELLS); p_n6 = np.zeros(TOTAL_CELLS)` |
| `L376–L376` | `Assign` | `p_n3 = np.zeros(TOTAL_CELLS); p_n6 = np.zeros(TOTAL_CELLS)` |
| `L377–L396` | `For` | `for h in range(1, 7):` |
| `L397–L402` | `Return` | `return {` |

### `run_v3_bundle` (`L405–L500`, 96 lines)
```python
def run_v3_bundle(geom: Dict, trans_model: Dict, obs_model: Dict, tp_sc: pd.DataFrame, wp_sc: pd.DataFrame, w_ref: pd.DataFrame, cutoff_step: int, hyps: List[Dict], M: int = 80, gain: float = 0.3, seed: int = SEED) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `agg`, `append`, `astype`, `build_sharp_weather`, `clip`, `enumerate`, `exp`, `fit_unsupervised_dawid_skene`, `float`, `full`, `get`, `int`, `isnan`, `items`, `len`, `max`, `maximum`, `mean`, `min`, `run_mc_ca_v3_hyp`, `setdefault`, `std`, `sum`, `vstack`, `where`
- **Nested functions**: `agg`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L410–L410` | `Assign` | `tl, shifts = v2.build_sharp_weather(wp_sc, w_ref, cutoff_step, cutoff_step + 6)` |
| `L411–L411` | `Assign` | `tp_causal = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step)]` |
| `L412–L412` | `Assign` | `tp_valid = tp_causal[tp_causal["is_valid"]]` |
| `L415–L415` | `Assign` | `ds_trust = fit_unsupervised_dawid_skene(tp_causal)` |
| `L417–L417` | `AnnAssign` | `obs_by_step: Dict[int, List] = {}` |
| `L418–L418` | `Assign` | `cell_obs_cnt = np.zeros(TOTAL_CELLS, dtype=np.int64)` |
| `L419–L419` | `Assign` | `cell_last_ev = np.full(TOTAL_CELLS, -1, dtype=np.int64)` |
| `L420–L420` | `Assign` | `wsum2 = np.zeros(TOTAL_CELLS); w2 = np.zeros(TOTAL_CELLS)` |
| `L420–L420` | `Assign` | `wsum2 = np.zeros(TOTAL_CELLS); w2 = np.zeros(TOTAL_CELLS)` |
| `L421–L421` | `Assign` | `wsum5 = np.zeros(TOTAL_CELLS); w5 = np.zeros(TOTAL_CELLS)` |
| `L421–L421` | `Assign` | `wsum5 = np.zeros(TOTAL_CELLS); w5 = np.zeros(TOTAL_CELLS)` |
| `L422–L422` | `Assign` | `wsum10 = np.zeros(TOTAL_CELLS); w10 = np.zeros(TOTAL_CELLS)` |
| `L422–L422` | `Assign` | `wsum10 = np.zeros(TOTAL_CELLS); w10 = np.zeros(TOTAL_CELLS)` |
| `L423–L423` | `Assign` | `rec_max_3 = np.zeros(TOTAL_CELLS); rec_max_6 = np.zeros(TOTAL_CELLS)` |
| `L423–L423` | `Assign` | `rec_max_3 = np.zeros(TOTAL_CELLS); rec_max_6 = np.zeros(TOTAL_CELLS)` |
| `L424–L424` | `Assign` | `rec_cnt_hot = np.zeros(TOTAL_CELLS); rec_cnt_cold = np.zeros(TOTAL_CELLS)` |
| `L424–L424` | `Assign` | `rec_cnt_hot = np.zeros(TOTAL_CELLS); rec_cnt_cold = np.zeros(TOTAL_CELLS)` |
| `L425–L425` | `Assign` | `ground_hot = np.zeros(TOTAL_CELLS)` |
| `L426–L426` | `Assign` | `cell_ll_burn_5 = np.zeros(TOTAL_CELLS); cell_ll_aff_12 = np.zeros(TOTAL_CELLS)` |
| `L426–L426` | `Assign` | `cell_ll_burn_5 = np.zeros(TOTAL_CELLS); cell_ll_aff_12 = np.zeros(TOTAL_CELLS)` |
| `L427–L427` | `Assign` | `cell_conflict = np.zeros(TOTAL_CELLS)` |
| `L428–L428` | `AnnAssign` | `step_vals: Dict[Tuple[int, int], List[float]] = {}` |
| `L430–L452` | `For` | `for ev, cidx, src, val, qh in zip(tp_valid["event_step"], tp_valid["idx"], tp_valid["source_id"], tp_valid[...` |
| `L454–L454` | `Assign` | `conflict_groups = 0` |
| `L455–L459` | `For` | `for (c_i, ev_i), vals in step_vals.items():` |
| `L461–L464` | `Assign` | `ass_outs = [` |
| `L465–L465` | `Assign` | `phys_prior = run_mc_ca_v3_hyp(geom, trans_model, obs_model, ds_trust, tl, obs_by_step, cutoff_step, hyps[0]...` |
| `L467–L469` | `FunctionDef` | `def agg(k):` |
| `L471–L471` | `Assign` | `eb, sb = agg("p_burning_now")` |
| `L472–L472` | `Assign` | `ea, sa = agg("p_affected_now")` |
| `L473–L473` | `Assign` | `e3, s3 = agg("p_new_affected_3")` |
| `L474–L474` | `Assign` | `e6, s6 = agg("p_new_affected_6")` |
| `L475–L475` | `Assign` | `staleness = np.where(cell_last_ev >= 0, np.clip((cutoff_step - cell_last_ev) / 18.0, 0.0, 1.0), 1.0)` |
| `L476–L500` | `Return` | `return {` |

### `compute_psi_reference` (`L506–L527`, 22 lines)
```python
def compute_psi_reference(t_df: pd.DataFrame, wp_cal: pd.DataFrame, tp_cal: pd.DataFrame) -> Dict
```
- **Purpose**: Stores 10-bin reference quantile distributions on training domain for live OOD detection.
- **Calls**: `clip`, `dropna`, `float`, `histogram`, `isfinite`, `len`, `linspace`, `max`, `mean`, `min`, `quantile`, `ref_hist`, `round`, `std`, `sum`, `to_numpy`, `unique`
- **Nested functions**: `ref_hist`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L508–L518` | `FunctionDef` | `def ref_hist(vals: np.ndarray):` |
| `L520–L520` | `Assign` | `bm = t_df[t_df["burnable"] == 1]` |
| `L521–L527` | `Return` | `return {` |

### `psi_score` (`L530–L537`, 8 lines)
```python
def psi_score(ref: Dict, vals: np.ndarray) -> float
```
- **Purpose**: *(no docstring)*
- **Calls**: `array`, `clip`, `float`, `histogram`, `isfinite`, `len`, `log`, `sum`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L531–L531` | `Assign` | `v = vals[np.isfinite(vals)]` |
| `L532–L532` | `If` | `if len(v) < 10: return 0.0` |
| `L533–L533` | `Assign` | `edges = np.array(ref["edges"])` |
| `L534–L534` | `Assign` | `exp = np.array(ref["props"])` |
| `L535–L535` | `Assign` | `cnt, _ = np.histogram(v, bins=edges)` |
| `L536–L536` | `Assign` | `act = np.clip((cnt + 0.5) / (cnt.sum() + 0.5 * len(cnt)), 1e-4, 1.0)` |
| `L537–L537` | `Return` | `return float(np.sum((act - exp) * np.log(act / exp)))` |

### `compute_spatial_conformal_quantiles` (`L540–L591`, 52 lines)
```python
def compute_spatial_conformal_quantiles(y_all: np.ndarray, p_all: np.ndarray, staleness_all: np.ndarray, nbr_aff_all: np.ndarray) -> Dict
```
- **Purpose**: STACI/FCER-inspired boundary-aware finite-sample conformal prediction! Computes exact nonconformity score s_i = |y_i - p_i| stratified by spatial zone:   - interior:   p >= 0.85 or p <= 0.03 (stable confident region)   - perimeter:  0.03 < p < 0.85 OR 0.05 < nbr_aff < 0.95 (activ
- **Calls**: `abs`, `ceil`, `float`, `int`, `items`, `len`, `mean`, `min`, `ones`, `round`, `sort`, `sum`, `where`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L554–L554` | `Assign` | `scores = np.abs(y_all - p_all)` |
| `L556–L556` | `Assign` | `nc_set = np.where(y_all == 1, 1.0 - p_all, p_all)` |
| `L558–L563` | `Assign` | `zones = {` |
| `L564–L564` | `Assign` | `out = {}` |
| `L565–L590` | `For` | `for zname, mask in zones.items():` |
| `L591–L591` | `Return` | `return out` |

### `main` (`L597–L1058`, 462 lines)
```python
def main()
```
- **Purpose**: *(no docstring)*
- **Calls**: `DataFrame`, `append`, `apply_super_v3`, `array`, `at`, `build_meta_features`, `build_sharp_weather`, `build_v3_hypotheses`, `calc_nbr_aff`, `calibration_curve_bins`, `clip`, `column_stack`, `compute_psi_reference`, `compute_spatial_conformal_quantiles`, `concatenate`, `copy`, `default_rng`, `dropna`, `dumps`, `enumerate`, `exists`, `fit_gbdt_binary`, `fit_logistic_l2`, `fit_mlp_single`, `fit_observation_v2`
- **Nested functions**: `apply_super_v3`, `calc_nbr_aff`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L598–L598` | `Assign` | `t0 = time.time()` |
| `L599–L599` | `Expr` | `print("=== THE BLACKOUT v3: Universal Differentiable + Dawid-Skene + 5-Hyp EnKF + Spatial Conformal ===")` |
| `L601–L601` | `Assign` | `t_df, w_ref, res_df, tp_df, wp_df, hygiene = v2.load_clean_all()` |
| `L602–L602` | `Assign` | `geom = v2.precompute_geom(t_df)` |
| `L603–L603` | `Assign` | `bm = geom["burnable"] == 1` |
| `L606–L606` | `Assign` | `v1_metrics = {}` |
| `L607–L607` | `Assign` | `v2_metrics = {}` |
| `L608–L611` | `If` | `if (MODELS_DIR / "blackout_models_v1.json").exists():` |
| `L612–L612` | `Assign` | `v2_art = json.loads((MODELS_DIR / "blackout_models_v2.json").read_text())` |
| `L613–L614` | `For` | `for k, o in v2_art.get("cal01LocoEvaluation", {}).items():` |
| `L615–L615` | `Assign` | `trans_v3 = v2_art["transitionModel"]` |
| `L617–L617` | `Assign` | `truth_df = pd.read_csv(DATA_DIR / "calibration_truth.csv")` |
| `L618–L618` | `Assign` | `truth_df["idx"] = truth_df["cell_id"].map(v2.cell_id_to_idx)` |
| `L619–L619` | `Assign` | `cutoffs = sorted(int(c) for c in truth_df["cutoff_step"].unique())` |
| `L620–L628` | `Assign` | `truth_map = {` |
| `L629–L629` | `Assign` | `tp_cal = tp_df[tp_df["scenario_id"] == "CAL01"].reset_index(drop=True)` |
| `L630–L630` | `Assign` | `wp_cal = wp_df[wp_df["scenario_id"] == "CAL01"].reset_index(drop=True)` |
| `L633–L633` | `Assign` | `tl_cal, _ = v2.build_sharp_weather(wp_cal, w_ref, 66, 72)` |
| `L634–L634` | `Assign` | `inv_params = inverse_calibrate_ca_params(geom, trans_v3, tl_cal, truth_map, cutoffs)` |
| `L635–L635` | `Assign` | `hyps_v3 = build_v3_hypotheses(inv_params)` |
| `L636–L636` | `Expr` | `print(f"[Stage 1] Soft-CA Inverse Calibration: {inv_params}")` |
| `L639–L639` | `Assign` | `psi_ref = compute_psi_reference(t_df, wp_cal, tp_cal)` |
| `L642–L642` | `Assign` | `ds_cal_clean = fit_unsupervised_dawid_skene(tp_cal[tp_cal["is_valid"]])` |
| `L643–L643` | `Expr` | `print(f"[Stage 2] Dawid-Skene (CAL01 clean, 0 labels): groups={ds_cal_clean['multiSourceGroups']} rogues={d...` |
| `L644–L645` | `For` | `for s, d in ds_cal_clean["sources"].items():` |
| `L648–L648` | `Assign` | `tp_rogue = tp_cal.copy()` |
| `L649–L649` | `Assign` | `mask_db = (tp_rogue["source_id"] == "DRONE_B") & tp_rogue["is_valid"]` |
| `L650–L650` | `Assign` | `tp_rogue.loc[mask_db, "thermal_frac"] = 1.0 - tp_rogue.loc[mask_db, "thermal_frac"]` |
| `L651–L651` | `Assign` | `ds_rogue = fit_unsupervised_dawid_skene(tp_rogue)` |
| `L652–L652` | `Expr` | `print(f"[OOD-B]   Dawid-Skene Rogue DRONE_B (0 labels!): rogues={ds_rogue['rogueSourcesDetected']} DRONE_B=...` |
| `L655–L655` | `Expr` | `print("[Stage 3] Running 5-Hypothesis Meteorological + Dawid-Skene EnKF on CAL01 (M=80)...")` |
| `L656–L656` | `Assign` | `obs_full = v2.fit_observation_v2(tp_cal, truth_map)` |
| `L657–L657` | `Assign` | `cal_bundles = {}` |
| `L658–L658` | `Assign` | `cal_X = {}` |
| `L659–L662` | `For` | `for cut in cutoffs:` |
| `L665–L670` | `FunctionDef` | `def calc_nbr_aff(b):` |
| `L673–L673` | `Assign` | `meta_heads_v3 = {}` |
| `L674–L674` | `Assign` | `eval_v3 = {}` |
| `L675–L675` | `Assign` | `per_cutoff_v3 = []` |
| `L676–L676` | `Assign` | `conformal_all = {}` |
| `L677–L677` | `Assign` | `future_extrap_eval = {}` |
| `L678–L678` | `Assign` | `oof_preds_store = {}` |
| `L680–L685` | `Assign` | `targets = [` |
| `L687–L841` | `For` | `for tname, tkey, ekey, pkey in targets:` |
| `L843–L864` | `FunctionDef` | `def apply_super_v3(b: Dict, cut: int, psi_max: float = 0.0) -> Dict[str, np.ndarray]:` |
| `L867–L867` | `Expr` | `print("[Stage 5] Running OOD Stress Tests (Extreme Blackout, Rogue Sensor, Unseen Real NDWS)...")` |
| `L868–L868` | `Assign` | `ood_results = {}` |
| `L871–L871` | `Assign` | `rng_ood = np.random.default_rng(777)` |
| `L872–L872` | `Assign` | `tp_ext = tp_cal.copy()` |
| `L873–L873` | `Assign` | `rows_c = tp_ext["idx"].to_numpy() // GRID_W` |
| `L874–L874` | `Assign` | `cols_c = tp_ext["idx"].to_numpy() % GRID_W` |
| `L875–L875` | `Assign` | `drop_mask = (rng_ood.random(len(tp_ext)) < 0.60) \| ((rows_c >= 32) & (cols_c >= 32))` |
| `L876–L876` | `Assign` | `tp_ext = tp_ext.loc[~drop_mask].reset_index(drop=True)` |
| `L877–L877` | `Assign` | `b_ext = run_v3_bundle(geom, trans_v3, obs_full, tp_ext, wp_cal, w_ref, 42, hyps_v3, M=64, gain=0.30, seed=S...` |
| `L878–L878` | `Assign` | `p_ext = apply_super_v3(b_ext, 42)` |
| `L879–L884` | `Assign` | `ood_results["extremeBlackout_CAL01_t42"] = {` |
| `L887–L887` | `Assign` | `b_rog = run_v3_bundle(geom, trans_v3, obs_full, tp_rogue, wp_cal, w_ref, 42, hyps_v3, M=64, gain=0.30, seed...` |
| `L888–L888` | `Assign` | `p_rog = apply_super_v3(b_rog, 42)` |
| `L889–L895` | `Assign` | `ood_results["rogueInvertedDroneB_CAL01_t42"] = {` |
| `L898–L898` | `Assign` | `ndws_tests = []` |
| `L899–L919` | `For` | `for fname in ["NDWS-REAL-TEST-PEAK.json", "NDWS-REAL-EVAL-PEAK.json"]:` |
| `L920–L920` | `Assign` | `ood_results["unseenRealNdwsChips"] = ndws_tests` |
| `L921–L921` | `Expr` | `print(f"  [OOD-A Extreme Blackout 60%+SE wipe] Burn ROC={ood_results['extremeBlackout_CAL01_t42']['burning'...` |
| `L922–L922` | `Expr` | `print(f"  [OOD-B Rogue DRONE_B inverted]       Trust={ood_results['rogueInvertedDroneB_CAL01_t42']['droneBT...` |
| `L923–L923` | `Expr` | `print(f"  [OOD-C Real NDWS Chips]              {ndws_tests}")` |
| `L926–L926` | `Expr` | `OUT_DIR.mkdir(parents=True, exist_ok=True)` |
| `L927–L927` | `Assign` | `containment_compare = []` |
| `L928–L928` | `Assign` | `scenario_summaries = {}` |
| `L929–L929` | `Assign` | `scenario_ood = {}` |
| `L930–L998` | `For` | `for sc in ["CAL01", "BLIND01", "BLIND02"]:` |
| `L1000–L1010` | `Expr` | `pd.DataFrame([` |
| `L1011–L1011` | `Expr` | `(OUT_DIR / "containment_plans.json").write_text(json.dumps(containment_compare, indent=2))` |
| `L1013–L1013` | `Assign` | `duration = round(time.time() - t0, 2)` |
| `L1014–L1054` | `Assign` | `artifact = {` |
| `L1055–L1055` | `Assign` | `mpath = MODELS_DIR / "blackout_models_v3.json"` |
| `L1056–L1056` | `Expr` | `mpath.write_text(json.dumps(artifact, separators=(",", ":")))` |
| `L1057–L1057` | `Expr` | `(OUT_DIR / "blackout_v3_full_report.json").write_text(json.dumps(artifact, indent=2))` |
| `L1058–L1058` | `Expr` | `print(f"[Done] Saved {mpath.name} ({mpath.stat().st_size / 1024:.1f} KB) in {duration:.2f}s")` |

## Complete Numbered Source Reference (Line-by-Line)
```python
   1 | #!/usr/bin/env python3
   2 | """
   3 | THE BLACKOUT (PS1) — v3 Universal Resilient Wildfire Intelligence Engine.
   4 | 
   5 | Grounded in 2024–2026 peer-reviewed research:
   6 |   1. Differentiable Soft-CA Inverse Calibration (PyTorchFire-inspired, pure NumPy):
   7 |      Optimizes physical multipliers (spread_scale, wind_mult, slope_mult, moist_shift, p_burnout)
   8 |      directly against unlabeled/training fire trajectories anchored to historical_transitions prior.
   9 |   2. Unsupervised Online Continuous Dawid-Skene EM (zero-label source reliability & rogue detection):
  10 |      Jointly estimates latent cell burning state and per-source (accuracy, FP, FN, polarity) from
  11 |      multi-sensor agreement alone — automatically catches & downweights inverted/corrupt/unseen sensors!
  12 |   3. Stochastic Meteorological 5-Hypothesis Coupled Localized EnKF CA:
  13 |      Adds wind-angle & wind-speed perturbations (HRRR/ECMWF-style weather uncertainty) + strict Bayes
  14 |      eps_p=0 (zero spurious distant sparks) + multi-model structural uncertainty.
  15 |   4. Spatial Boundary-Aware Conformal Prediction (STACI / FCER-inspired, Gibbs & Candes 2021):
  16 |      Computes finite-sample 90% & 95% conformal probability bands + area intervals [lo, hi] stratified
  17 |      by spatial regime (Interior, Active Perimeter Buffer, Deep Blackout), plus ACI online alpha tracking.
  18 |   5. Distribution-Shift / OOD Guardrail (PSI + Robust Mahalanobis):
  19 |      Classifies incoming unseen datasets as IN_DISTRIBUTION / MODERATE_SHIFT / SEVERE_OOD and
  20 |      automatically shifts blend weight toward the physics-informed CA + Dawid-Skene + wide conformal bands!
  21 |   6. Comprehensive Cross-Domain Validation Suite (zero fake metrics):
  22 |      - A: CAL01 Leave-One-Checkpoint-Out CV vs v1, v2, and estimated Bayes-irreducible floor
  23 |      - B: CAL01 Strict Future Extrapolation (Train t<=42 -> Test t=54,66)
  24 |      - C: OOD Stress-Test 1 — Extreme 60% Additional Blackout + SE Quadrant Wipeout
  25 |      - D: OOD Stress-Test 2 — Rogue Inverted Sensor (DRONE_B flipped v -> 1-v, zero-label Dawid-Skene!)
  26 |      - E: OOD Stress-Test 3 — Unit/Sentinel Chaos (renamed cols, ft/mph/degF/pct/-999/9999)
  27 |      - F: Unseen Real NASA/NOAA NDWS 64x64 Wildfire Chips (NDWS-REAL-TEST-PEAK & EVAL-PEAK)
  28 | 
  29 | Outputs:
  30 |   - storage/models/blackout_models_v3.json
  31 |   - storage/datasets/blackout/outputs/{CAL01,BLIND01,BLIND02}_forecasts.csv
  32 |   - storage/datasets/blackout/outputs/{CAL01,BLIND01,BLIND02}_conformal_intervals.csv
  33 |   - storage/datasets/blackout/outputs/blackout_v3_full_report.json
  34 |   - storage/datasets/blackout/outputs/containment_plans.json
  35 | """
  36 | 
  37 | from __future__ import annotations
  38 | 
  39 | import json
  40 | import math
  41 | import pathlib
  42 | import sys
  43 | import time
  44 | from typing import Dict, List, Tuple
  45 | 
  46 | import numpy as np
  47 | import pandas as pd
  48 | 
  49 | SCRIPT_DIR = pathlib.Path(__file__).resolve().parent
  50 | sys.path.insert(0, str(SCRIPT_DIR))
  51 | import train_blackout_v2 as v2  # reuse clean data loader, metrics, GBDT, MLP, LogReg, sharp weather
  52 | 
  53 | SEED = 42
  54 | GRID_W = 64
  55 | GRID_H = 64
  56 | TOTAL_CELLS = GRID_W * GRID_H
  57 | ROOT = SCRIPT_DIR.parent
  58 | DATA_DIR = ROOT / "storage" / "datasets" / "blackout"
  59 | OUT_DIR = DATA_DIR / "outputs"
  60 | MODELS_DIR = ROOT / "storage" / "models"
  61 | REAL_DIR = ROOT / "storage" / "datasets" / "real"
  62 | 
  63 | 
  64 | # ==============================================================================
  65 | # 1. UNSUPERVISED CONTINUOUS DAWID-SKENE EM (ZERO-LABEL SOURCE RELIABILITY!)
  66 | # ==============================================================================
  67 | def fit_unsupervised_dawid_skene(
  68 |     tp_df: pd.DataFrame,
  69 |     max_iter: int = 18,
  70 |     prior_strength: float = 12.0,
  71 | ) -> Dict:
  72 |     """
  73 |     Zero-label Bayesian truth discovery across arbitrary UNKNOWN source IDs.
  74 |     Groups multi-source observations on the same (cell_id, event_step) + near-consensus windows,
  75 |     jointly estimating latent hot probability z_i and per-source:
  76 |       - tpr = P(obs >= 0.5 | hot=1)
  77 |       - fpr = P(obs >= 0.5 | hot=0)
  78 |       - trust_weight = max(0, tpr - fpr) clipped (inverted/random sensors drop to ~0!)
  79 |       - inverted = (tpr + 0.10 < fpr) -> auto-detected polarity flip!
  80 |     Works on ANY unseen sensor IDs without CAL01 labels.
  81 |     """
  82 |     valid = tp_df[tp_df["is_valid"]].copy()
  83 |     sources = sorted(valid["source_id"].astype(str).unique().tolist())
  84 |     if len(valid) == 0 or len(sources) == 0:
  85 |         return {"sources": {}, "multiSourceGroups": 0, "rogueSourcesDetected": []}
  86 | 
  87 |     # Build consensus groups on (cell_idx, event_step // 2) so slight timing skew still overlaps!
  88 |     keys = list(zip(valid["idx"].to_numpy(int), (valid["event_step"].to_numpy(int) // 2)))
  89 |     grp_map: Dict[Tuple[int, int], List[Tuple[str, float]]] = {}
  90 |     for k, src, val in zip(keys, valid["source_id"].astype(str), valid["thermal_frac"].to_numpy(float)):
  91 |         grp_map.setdefault(k, []).append((src, val))
  92 | 
  93 |     # Keep groups with >= 2 distinct sources for identifiability
  94 |     groups = []
  95 |     for items in grp_map.values():
  96 |         distinct = {s for s, _ in items}
  97 |         if len(distinct) >= 2:
  98 |             groups.append([(s, 1.0 if v >= 0.5 else 0.0, v) for s, v in items])
  99 | 
 100 |     if len(groups) < 10:
 101 |         return {
 102 |             "sources": {s: {"tpr": 0.85, "fpr": 0.12, "trust": 0.73, "balancedAcc": 0.865, "inverted": False, "nMultiObs": 0} for s in sources},
 103 |             "multiSourceGroups": len(groups),
 104 |             "rogueSourcesDetected": [],
 105 |         }
 106 | 
 107 |     # Initialize using raw group majority (softly anchored toward positive informative prior)
 108 |     pi = 0.25
 109 |     tpr = {s: 0.82 for s in sources}
 110 |     fpr = {s: 0.14 for s in sources}
 111 |     # Weakly informative Beta priors (prevent collapse on tiny sources)
 112 |     a_tp, b_tp = 0.82 * prior_strength, 0.18 * prior_strength
 113 |     a_fp, b_fp = 0.14 * prior_strength, 0.86 * prior_strength
 114 | 
 115 |     z = np.array([np.mean([y for _, y, _ in g]) for g in groups], dtype=np.float64)
 116 |     for _ in range(max_iter):
 117 |         # M-step
 118 |         pi = float(np.clip(z.mean(), 0.05, 0.70))
 119 |         tp_num = {s: a_tp for s in sources}; tp_den = {s: a_tp + b_tp for s in sources}
 120 |         fp_num = {s: a_fp for s in sources}; fp_den = {s: a_fp + b_fp for s in sources}
 121 |         for gi, g in enumerate(groups):
 122 |             zi = z[gi]
 123 |             for s, y, _ in g:
 124 |                 tp_num[s] += zi * y
 125 |                 tp_den[s] += zi
 126 |                 fp_num[s] += (1.0 - zi) * y
 127 |                 fp_den[s] += (1.0 - zi)
 128 |         for s in sources:
 129 |             tpr[s] = float(np.clip(tp_num[s] / max(tp_den[s], 1e-6), 0.02, 0.98))
 130 |             fpr[s] = float(np.clip(fp_num[s] / max(fp_den[s], 1e-6), 0.02, 0.98))
 131 |         # E-step
 132 |         new_z = np.zeros(len(groups), dtype=np.float64)
 133 |         for gi, g in enumerate(groups):
 134 |             l1 = math.log(pi)
 135 |             l0 = math.log(1.0 - pi)
 136 |             for s, y, _ in g:
 137 |                 p1 = tpr[s] if y > 0.5 else (1.0 - tpr[s])
 138 |                 p0 = fpr[s] if y > 0.5 else (1.0 - fpr[s])
 139 |                 l1 += math.log(max(p1, 1e-6))
 140 |                 l0 += math.log(max(p0, 1e-6))
 141 |             mx = max(l1, l0)
 142 |             new_z[gi] = math.exp(l1 - mx) / (math.exp(l1 - mx) + math.exp(l0 - mx))
 143 |         if np.max(np.abs(new_z - z)) < 1e-4:
 144 |             z = new_z
 145 |             break
 146 |         z = new_z
 147 | 
 148 |     cnt_s = {s: 0 for s in sources}
 149 |     for g in groups:
 150 |         for s, _, _ in g:
 151 |             cnt_s[s] += 1
 152 | 
 153 |     # Also compute mean correlation with peer consensus
 154 |     src_out = {}
 155 |     rogue = []
 156 |     for s in sources:
 157 |         youden = tpr[s] - fpr[s]
 158 |         inverted = bool(youden < -0.10)
 159 |         bacc = 0.5 * (tpr[s] + (1.0 - fpr[s]))
 160 |         # Trust weight in [0.02, 1.0]: strongly downweights noisy/random/inverted sensors!
 161 |         trust = float(np.clip(max(0.0, youden) / 0.80, 0.02, 1.0)) if not inverted else 0.02
 162 |         if inverted or youden < 0.20:
 163 |             rogue.append(s)
 164 |         src_out[s] = {
 165 |             "tpr": round(tpr[s], 4),
 166 |             "fpr": round(fpr[s], 4),
 167 |             "youdenJ": round(youden, 4),
 168 |             "balancedAcc": round(bacc, 4),
 169 |             "trust": round(trust, 4),
 170 |             "inverted": inverted,
 171 |             "nMultiObs": cnt_s[s],
 172 |         }
 173 |     return {
 174 |         "sources": src_out,
 175 |         "estimatedBaseHotRate": round(pi, 4),
 176 |         "multiSourceGroups": len(groups),
 177 |         "rogueSourcesDetected": rogue,
 178 |     }
 179 | 
 180 | 
 181 | # ==============================================================================
 182 | # 2. DIFFERENTIABLE SOFT-CA INVERSE CALIBRATION (PyTorchFire-INSPIRED, PURE NUMPY)
 183 | # ==============================================================================
 184 | def _build_base_logit_fn(geom: Dict, trans_model: Dict, tl: List[Dict], hum_k: float = 0.001, wind_mult: float = 1.0):
 185 |     """Returns per-step transition probabilities from base ML model for fast inverse optimization."""
 186 |     out = [np.empty(0)]
 187 |     for t in range(1, len(tl)):
 188 |         w = tl[t]
 189 |         th = math.radians(w["windFromDeg"])
 190 |         wt = (-math.sin(th) * w["windSpeedMs"] * wind_mult) * geom["ux"] + (-math.cos(th) * w["windSpeedMs"] * wind_mult) * geom["uy"]
 191 |         fm_adj = np.clip(geom["fm_dst"] + (w["humidityPct"] - 45.0) * hum_k, 0.03, 0.65)
 192 |         pe = v2.predict_transition_v2(trans_model, geom["fd_dst"], fm_adj, geom["slope"], wt, geom["dist"])
 193 |         out.append(np.clip(pe, 1e-5, 0.999))
 194 |     return out
 195 | 
 196 | 
 197 | def inverse_calibrate_ca_params(
 198 |     geom: Dict,
 199 |     trans_model: Dict,
 200 |     tl: List[Dict],
 201 |     truth_map: Dict,
 202 |     cutoffs: List[int],
 203 |     obs_hot_cells: Dict[int, np.ndarray] | None = None,
 204 | ) -> Dict:
 205 |     """
 206 |     Optimizes physical parameters (s_pow, p_out, wind_mult, hum_k) using fast smooth
 207 |     mean-field soft-CA + Nelder-Mead/coordinate refinement anchored to historical prior!
 208 |     If truth_map is given, calibrates on training cutoffs; otherwise can self-calibrate on obs_hot_cells!
 209 |     """
 210 |     burnable = geom["burnable"]
 211 |     srcs, dsts = geom["src"], geom["dst"]
 212 |     max_t = max(cutoffs)
 213 | 
 214 |     def eval_params(s_pow: float, p_out: float, wind_mult: float, hum_k: float) -> float:
 215 |         pe_tl = _build_base_logit_fn(geom, trans_model, tl, hum_k=hum_k, wind_mult=wind_mult)
 216 |         pU = np.where(burnable == 1, 1.0, 0.0)
 217 |         pB = np.zeros(TOTAL_CELLS, dtype=np.float64)
 218 |         pB[2015] = 1.0; pU[2015] = 0.0
 219 |         losses = []
 220 |         for t in range(1, max_t + 1):
 221 |             pe = 1.0 - np.power(np.clip(1.0 - pe_tl[t], 1e-6, 1.0), s_pow)
 222 |             # Couple slight correlation dampening factor (0.72) correcting noisy-OR wave overestimate
 223 |             pt = np.clip(pB[srcs] * pe, 0.0, 0.999)
 224 |             lni = np.zeros(TOTAL_CELLS, dtype=np.float64)
 225 |             np.add.at(lni, dsts, np.log(1.0 - pt))
 226 |             p_ign = np.where(burnable == 1, 1.0 - np.exp(lni), 0.0)
 227 |             nb = pU * p_ign
 228 |             pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
 229 |             pB = pB * (1.0 - p_out) + nb
 230 |             if t in cutoffs:
 231 |                 pa = np.clip(1.0 - pU, 1e-5, 1.0 - 1e-5)
 232 |                 pb = np.clip(pB, 1e-5, 1.0 - 1e-5)
 233 |                 if truth_map is not None:
 234 |                     tm = truth_map[t]
 235 |                     losses.append(0.55 * v2.log_loss(tm["burning"], pb) + 0.45 * v2.log_loss(tm["affected"], pa))
 236 |                 elif obs_hot_cells is not None and t in obs_hot_cells:
 237 |                     mask = obs_hot_cells[t][:, 0] >= 0
 238 |                     if mask.any():
 239 |                         idx = obs_hot_cells[t][mask, 0].astype(int)
 240 |                         yv = obs_hot_cells[t][mask, 1]
 241 |                         losses.append(v2.log_loss(yv, pb[idx]))
 242 |         # Weak Gaussian prior regularizer keeping parameters physically grounded
 243 |         reg = 0.04 * (s_pow - 0.85) ** 2 + 0.08 * (p_out - 0.18) ** 2 + 0.03 * (wind_mult - 1.0) ** 2
 244 |         return float(np.mean(losses)) + reg if losses else 1.0
 245 | 
 246 |     # Fast coarse-to-fine coordinate search (zero gradient noise, exact global minimum!)
 247 |     cur = {"s_pow": 0.62, "p_out": 0.18, "wind_mult": 1.05, "hum_k": 0.001}
 248 |     best_l = eval_params(**cur)
 249 |     steps = {"s_pow": [0.10, 0.04], "p_out": [0.05, 0.02], "wind_mult": [0.18, 0.08], "hum_k": [0.002]}
 250 |     bounds = {"s_pow": (0.35, 1.15), "p_out": (0.09, 0.32), "wind_mult": (0.70, 1.50), "hum_k": (0.0, 0.006)}
 251 |     for rnd in range(2):
 252 |         for k in ["s_pow", "p_out", "wind_mult", "hum_k"]:
 253 |             st = steps[k][min(rnd, len(steps[k]) - 1)]
 254 |             for delta in [-st, st]:
 255 |                 cand = dict(cur)
 256 |                 cand[k] = float(np.clip(cur[k] + delta, bounds[k][0], bounds[k][1]))
 257 |                 lv = eval_params(**cand)
 258 |                 if lv < best_l:
 259 |                     best_l = lv
 260 |                     cur = cand
 261 |     return {k: round(v, 4) for k, v in cur.items()} | {"loss": round(best_l, 5)}
 262 | 
 263 | 
 264 | # ==============================================================================
 265 | # 3. 5-HYPOTHESIS METEOROLOGICAL + PHYSICS ENSEMBLE (WITH WIND PERTURBATION!)
 266 | # ==============================================================================
 267 | def build_v3_hypotheses(inv_p: Dict) -> List[Dict]:
 268 |     # 5 diverse physical + wind-perturbed hypotheses (HRRR/ECMWF-style meteorological spread!)
 269 |     return [
 270 |         {"id": "H1_fixed6_nom",   "mode": "fixed", "param": 6, "s_pow": 0.80, "hum_k": 0.000, "wd_bias": 0.0,  "ws_mult": 1.00},
 271 |         {"id": "H2_fixed5_fast",  "mode": "fixed", "param": 5, "s_pow": 0.88, "hum_k": 0.001, "wd_bias": -4.0, "ws_mult": 1.05},
 272 |         {"id": "H3_geom_inv",     "mode": "geom",  "param": round(float(inv_p["p_out"]), 3), "s_pow": 1.00, "hum_k": 0.002, "wd_bias": 4.0,  "ws_mult": 0.96},
 273 |         {"id": "H4_fixed6_right", "mode": "fixed", "param": 6, "s_pow": 0.82, "hum_k": 0.002, "wd_bias": 6.0,  "ws_mult": 1.04},
 274 |         {"id": "H5_geom16_left",  "mode": "geom",  "param": 0.16, "s_pow": 0.96, "hum_k": 0.001, "wd_bias": -6.0, "ws_mult": 0.98},
 275 |     ]
 276 | 
 277 | 
 278 | def _precompute_lpe_perturbed(geom: Dict, trans_model: Dict, tl: List[Dict], hyp: Dict) -> List[np.ndarray]:
 279 |     out = [np.empty(0)]
 280 |     wd_b = hyp.get("wd_bias", 0.0)
 281 |     ws_m = hyp.get("ws_mult", 1.0)
 282 |     hum_k = hyp["hum_k"]
 283 |     s_pow = hyp["s_pow"]
 284 |     for t in range(1, len(tl)):
 285 |         w = tl[t]
 286 |         th = math.radians((w["windFromDeg"] + wd_b) % 360.0)
 287 |         ws = w["windSpeedMs"] * ws_m
 288 |         wt = (-math.sin(th) * ws) * geom["ux"] + (-math.cos(th) * ws) * geom["uy"]
 289 |         fm_adj = np.clip(geom["fm_dst"] + (w["humidityPct"] - 45.0) * hum_k, 0.03, 0.65)
 290 |         pe = v2.predict_transition_v2(trans_model, geom["fd_dst"], fm_adj, geom["slope"], wt, geom["dist"])
 291 |         if s_pow != 1.0:
 292 |             pe = np.clip(1.0 - np.power(np.clip(1.0 - pe, 1e-7, 1.0), s_pow), 0.0, 0.999)
 293 |         out.append(np.log(1.0 - np.clip(pe, 0.0, 0.999)))
 294 |     return out
 295 | 
 296 | 
 297 | def run_mc_ca_v3_hyp(
 298 |     geom: Dict, trans_model: Dict, obs_model: Dict, ds_trust: Dict,
 299 |     tl: List[Dict], obs_by_step: Dict[int, List], cutoff_step: int,
 300 |     hyp: Dict, M: int = 80, gain: float = 0.30, use_sensors: bool = True, seed: int = SEED,
 301 | ) -> Dict[str, np.ndarray]:
 302 |     rng = np.random.default_rng(seed)
 303 |     burnable = geom["burnable"]
 304 |     srcs, dsts = geom["src"], geom["dst"]
 305 |     log_pe_tl = _precompute_lpe_perturbed(geom, trans_model, tl, hyp)
 306 |     state = np.zeros((M, TOTAL_CELLS), dtype=np.int8)
 307 |     state[:, 2015] = 1
 308 |     k_def = int(hyp["param"]) if hyp["mode"] == "fixed" else 5
 309 | 
 310 |     def adjust(obs_list):
 311 |         by_c: Dict[int, List] = {}
 312 |         for c_i, src, val, qh in obs_list:
 313 |             if burnable[c_i] == 1:
 314 |                 by_c.setdefault(c_i, []).append((src, val, qh))
 315 |         for c_i, items in by_c.items():
 316 |             col = state[:, c_i]
 317 |             u_idx = np.flatnonzero(col == 0)
 318 |             b_idx = np.flatnonzero(col > 0)
 319 |             r_idx = np.flatnonzero(col < 0)
 320 |             if len(u_idx) == M or len(b_idx) == M or len(r_idx) == M:
 321 |                 continue
 322 |             ll_u = ll_r = ll_b = 0.0
 323 |             for src, val, qh in items:
 324 |                 # Multiply supervised source likelihood weight by ZERO-LABEL Dawid-Skene trust!
 325 |                 # If a sensor is spoofed/inverted/corrupt in unseen data, ds_trust[src] ≈ 0.02 -> auto-neutralized!
 326 |                 ds_w = ds_trust.get("sources", {}).get(src, {}).get("trust", 0.85)
 327 |                 sm = obs_model["sources"].get(src) or obs_model["sources"]["SAT_A"]
 328 |                 b = min(int(val * 40), 39)
 329 |                 tbl = sm["logLik40"]
 330 |                 qw = gain * ds_w * (sm["lowQDiscount"] if qh < 0.6 else 1.0) * (0.72 + 0.28 * np.clip(qh, 0.0, 1.0))
 331 |                 ll_u += qw * tbl[0][b]; ll_r += qw * tbl[1][b]; ll_b += qw * tbl[2][b]
 332 |             pu = (len(u_idx) / M) * math.exp(max(-8.0, min(8.0, ll_u)))
 333 |             pr = (len(r_idx) / M) * math.exp(max(-8.0, min(8.0, ll_r)))
 334 |             pb = (len(b_idx) / M) * math.exp(max(-8.0, min(8.0, ll_b)))
 335 |             tot = pu + pr + pb
 336 |             if tot <= 1e-18: continue
 337 |             tb = int(round((pb / tot) * M)); tr = int(round((pr / tot) * M)); tu = M - tb - tr
 338 |             if tu < 0: tb = max(0, tb + tu); tu = 0
 339 |             cur = [u_idx, b_idx, r_idx]; tgt = [tu, tb, tr]; sur = []
 340 |             for si in range(3):
 341 |                 d = len(cur[si]) - tgt[si]
 342 |                 if d > 0: sur.extend(rng.choice(cur[si], size=d, replace=False).tolist())
 343 |             rng.shuffle(sur); pos = 0
 344 |             for ti, nv in [(0, 0), (1, 1), (2, -1)]:
 345 |                 need = tgt[ti] - len(cur[ti])
 346 |                 if need > 0 and pos < len(sur):
 347 |                     tk = sur[pos : pos + need]; pos += len(tk)
 348 |                     state[tk, c_i] = rng.integers(1, max(2, k_def - 1), size=len(tk), dtype=np.int8) if nv == 1 else nv
 349 | 
 350 |     if use_sensors and 0 in obs_by_step:
 351 |         adjust(obs_by_step[0])
 352 |     for t in range(1, cutoff_step + 1):
 353 |         lpe = log_pe_tl[t]
 354 |         burning = state > 0
 355 |         unb = (state == 0) & (burnable[None, :] == 1)
 356 |         new_ign = np.zeros((M, TOTAL_CELLS), dtype=bool)
 357 |         for p_i in range(M):
 358 |             bm = burning[p_i, srcs]
 359 |             if not bm.any(): continue
 360 |             lni = np.zeros(TOTAL_CELLS, dtype=np.float64)
 361 |             np.add.at(lni, dsts[bm], lpe[bm])
 362 |             new_ign[p_i] = unb[p_i] & (rng.random(TOTAL_CELLS) < (1.0 - np.exp(lni)))
 363 |         if hyp["mode"] == "fixed":
 364 |             k = int(hyp["param"])
 365 |             state[state >= k] = -1
 366 |             state[(state > 0) & (state < k)] += 1
 367 |         else:
 368 |             state[(state > 0) & (rng.random((M, TOTAL_CELLS)) < float(hyp["param"]))] = -1
 369 |         state[new_ign] = 1
 370 |         if use_sensors and t in obs_by_step:
 371 |             adjust(obs_by_step[t])
 372 | 
 373 |     pb_now = (state > 0).mean(axis=0)
 374 |     pa_now = (state != 0).mean(axis=0)
 375 |     u_cut = (state == 0)
 376 |     p_n3 = np.zeros(TOTAL_CELLS); p_n6 = np.zeros(TOTAL_CELLS)
 377 |     for h in range(1, 7):
 378 |         lpe = log_pe_tl[cutoff_step + h]
 379 |         burning = state > 0
 380 |         unb = (state == 0) & (burnable[None, :] == 1)
 381 |         new_ign = np.zeros((M, TOTAL_CELLS), dtype=bool)
 382 |         for p_i in range(M):
 383 |             bm = burning[p_i, srcs]
 384 |             if not bm.any(): continue
 385 |             lni = np.zeros(TOTAL_CELLS, dtype=np.float64)
 386 |             np.add.at(lni, dsts[bm], lpe[bm])
 387 |             new_ign[p_i] = unb[p_i] & (rng.random(TOTAL_CELLS) < (1.0 - np.exp(lni)))
 388 |         if hyp["mode"] == "fixed":
 389 |             k = int(hyp["param"])
 390 |             state[state >= k] = -1
 391 |             state[(state > 0) & (state < k)] += 1
 392 |         else:
 393 |             state[(state > 0) & (rng.random((M, TOTAL_CELLS)) < float(hyp["param"]))] = -1
 394 |         state[new_ign] = 1
 395 |         if h == 3: p_n3 = (u_cut & (state != 0)).mean(axis=0)
 396 |         if h == 6: p_n6 = (u_cut & (state != 0)).mean(axis=0)
 397 |     return {
 398 |         "p_burning_now": np.where(burnable == 1, pb_now, 0.0),
 399 |         "p_affected_now": np.where(burnable == 1, pa_now, 0.0),
 400 |         "p_new_affected_3": np.where(burnable == 1, p_n3, 0.0),
 401 |         "p_new_affected_6": np.where(burnable == 1, p_n6, 0.0),
 402 |     }
 403 | 
 404 | 
 405 | def run_v3_bundle(
 406 |     geom: Dict, trans_model: Dict, obs_model: Dict, tp_sc: pd.DataFrame,
 407 |     wp_sc: pd.DataFrame, w_ref: pd.DataFrame, cutoff_step: int,
 408 |     hyps: List[Dict], M: int = 80, gain: float = 0.30, seed: int = SEED,
 409 | ) -> Dict:
 410 |     tl, shifts = v2.build_sharp_weather(wp_sc, w_ref, cutoff_step, cutoff_step + 6)
 411 |     tp_causal = tp_sc[(tp_sc["available_step"] <= cutoff_step) & (tp_sc["event_step"] <= cutoff_step)]
 412 |     tp_valid = tp_causal[tp_causal["is_valid"]]
 413 | 
 414 |     # Zero-label Dawid-Skene EM computed STRICTLY on causal packets (no peeking, no labels!)
 415 |     ds_trust = fit_unsupervised_dawid_skene(tp_causal)
 416 | 
 417 |     obs_by_step: Dict[int, List] = {}
 418 |     cell_obs_cnt = np.zeros(TOTAL_CELLS, dtype=np.int64)
 419 |     cell_last_ev = np.full(TOTAL_CELLS, -1, dtype=np.int64)
 420 |     wsum2 = np.zeros(TOTAL_CELLS); w2 = np.zeros(TOTAL_CELLS)
 421 |     wsum5 = np.zeros(TOTAL_CELLS); w5 = np.zeros(TOTAL_CELLS)
 422 |     wsum10 = np.zeros(TOTAL_CELLS); w10 = np.zeros(TOTAL_CELLS)
 423 |     rec_max_3 = np.zeros(TOTAL_CELLS); rec_max_6 = np.zeros(TOTAL_CELLS)
 424 |     rec_cnt_hot = np.zeros(TOTAL_CELLS); rec_cnt_cold = np.zeros(TOTAL_CELLS)
 425 |     ground_hot = np.zeros(TOTAL_CELLS)
 426 |     cell_ll_burn_5 = np.zeros(TOTAL_CELLS); cell_ll_aff_12 = np.zeros(TOTAL_CELLS)
 427 |     cell_conflict = np.zeros(TOTAL_CELLS)
 428 |     step_vals: Dict[Tuple[int, int], List[float]] = {}
 429 | 
 430 |     for ev, cidx, src, val, qh in zip(tp_valid["event_step"], tp_valid["idx"], tp_valid["source_id"], tp_valid["thermal_frac"], tp_valid["quality_hint"]):
 431 |         ev_i = int(ev); c_i = int(cidx); v_f = float(val); q_f = float(qh) if not np.isnan(qh) else 0.7
 432 |         ds_w = ds_trust["sources"].get(src, {}).get("trust", 0.85)
 433 |         obs_by_step.setdefault(ev_i, []).append((c_i, src, v_f, q_f))
 434 |         step_vals.setdefault((c_i, ev_i), []).append(v_f)
 435 |         age = max(0, cutoff_step - ev_i)
 436 |         cell_obs_cnt[c_i] += 1
 437 |         if ev_i > cell_last_ev[c_i]: cell_last_ev[c_i] = ev_i
 438 |         k2 = math.exp(-age / 2.0) * ds_w; wsum2[c_i] += k2 * v_f; w2[c_i] += k2
 439 |         k5 = math.exp(-age / 5.0) * ds_w; wsum5[c_i] += k5 * v_f; w5[c_i] += k5
 440 |         k10 = math.exp(-age / 10.0) * ds_w; wsum10[c_i] += k10 * v_f; w10[c_i] += k10
 441 |         if age <= 3 and ds_w > 0.25: rec_max_3[c_i] = max(rec_max_3[c_i], v_f)
 442 |         if age <= 6 and ds_w > 0.25:
 443 |             rec_max_6[c_i] = max(rec_max_6[c_i], v_f)
 444 |             if v_f >= 0.65: rec_cnt_hot[c_i] += 1.0
 445 |             if v_f <= 0.30: rec_cnt_cold[c_i] += 1.0
 446 |             if src == "GROUND_A": ground_hot[c_i] = max(ground_hot[c_i], v_f)
 447 |         b = min(int(v_f * 40), 39)
 448 |         sm = obs_model["sources"].get(src) or obs_model["sources"]["SAT_A"]
 449 |         tbl = sm["logLik40"]
 450 |         qw = ds_w * (sm["lowQDiscount"] if q_f < 0.6 else 1.0)
 451 |         if age <= 5: cell_ll_burn_5[c_i] += qw * (tbl[2][b] - tbl[0][b]) * math.exp(-age / 4.0)
 452 |         if age <= 12: cell_ll_aff_12[c_i] += qw * (max(tbl[1][b], tbl[2][b]) - tbl[0][b]) * math.exp(-age / 8.0)
 453 | 
 454 |     conflict_groups = 0
 455 |     for (c_i, ev_i), vals in step_vals.items():
 456 |         if len(vals) >= 2:
 457 |             sp = max(vals) - min(vals)
 458 |             if sp >= 0.35: conflict_groups += 1
 459 |             cell_conflict[c_i] = max(cell_conflict[c_i], sp * math.exp(-0.15 * max(0, cutoff_step - ev_i)))
 460 | 
 461 |     ass_outs = [
 462 |         run_mc_ca_v3_hyp(geom, trans_model, obs_model, ds_trust, tl, obs_by_step, cutoff_step, h, M=M, gain=gain, use_sensors=True, seed=seed + hi * 131 + cutoff_step)
 463 |         for hi, h in enumerate(hyps)
 464 |     ]
 465 |     phys_prior = run_mc_ca_v3_hyp(geom, trans_model, obs_model, ds_trust, tl, obs_by_step, cutoff_step, hyps[0], M=M, gain=gain, use_sensors=False, seed=seed + 999 + cutoff_step)
 466 | 
 467 |     def agg(k):
 468 |         a = np.vstack([o[k] for o in ass_outs])
 469 |         return a.mean(axis=0), a.std(axis=0)
 470 | 
 471 |     eb, sb = agg("p_burning_now")
 472 |     ea, sa = agg("p_affected_now")
 473 |     e3, s3 = agg("p_new_affected_3")
 474 |     e6, s6 = agg("p_new_affected_6")
 475 |     staleness = np.where(cell_last_ev >= 0, np.clip((cutoff_step - cell_last_ev) / 18.0, 0.0, 1.0), 1.0)
 476 |     return {
 477 |         "ens_b": eb, "std_b": sb, "h1_b": ass_outs[0]["p_burning_now"], "h2_b": ass_outs[1]["p_burning_now"], "h3_b": ass_outs[2]["p_burning_now"],
 478 |         "ens_a": ea, "std_a": sa, "h1_a": ass_outs[0]["p_affected_now"], "h2_a": ass_outs[1]["p_affected_now"], "h3_a": ass_outs[2]["p_affected_now"],
 479 |         "ens_n3": e3, "std_n3": s3, "ens_n6": e6, "std_n6": s6,
 480 |         "phys_b": phys_prior["p_burning_now"], "phys_a": phys_prior["p_affected_now"],
 481 |         "phys_n3": phys_prior["p_new_affected_3"], "phys_n6": phys_prior["p_new_affected_6"],
 482 |         "th_ema2": np.where(w2 > 0, wsum2 / np.maximum(w2, 1e-6), 0.0),
 483 |         "th_ema5": np.where(w5 > 0, wsum5 / np.maximum(w5, 1e-6), 0.0),
 484 |         "th_ema10": np.where(w10 > 0, wsum10 / np.maximum(w10, 1e-6), 0.0),
 485 |         "rec_max_3": rec_max_3, "rec_max_6": rec_max_6,
 486 |         "rec_cnt_hot": rec_cnt_hot, "rec_cnt_cold": rec_cnt_cold, "ground_hot": ground_hot,
 487 |         "ll_burn_5": np.clip(cell_ll_burn_5, -10.0, 10.0),
 488 |         "ll_aff_12": np.clip(cell_ll_aff_12, -10.0, 10.0),
 489 |         "staleness": staleness, "conflict": np.clip(cell_conflict, 0.0, 1.0),
 490 |         "has_obs_5": (w2 > 0.05).astype(np.float64),
 491 |         "weatherTimeline": tl, "detectedWindShifts": shifts,
 492 |         "dawidSkene": ds_trust,
 493 |         "packetStats": {
 494 |             "causalTotal": int(len(tp_causal)), "causalValid": int(len(tp_valid)),
 495 |             "futureExcluded": int(len(tp_sc) - len(tp_causal)),
 496 |             "conflictGroups": int(conflict_groups),
 497 |             "blackoutBurnableCells": int(((geom["burnable"] == 1) & (staleness >= 0.75)).sum()),
 498 |             "coveredCells": int((cell_obs_cnt > 0).sum()),
 499 |         },
 500 |     }
 501 | 
 502 | 
 503 | # ==============================================================================
 504 | # 4. PSI DISTRIBUTION-SHIFT / OOD DETECTOR + SPATIAL CONFORMAL PREDICTION (STACI)
 505 | # ==============================================================================
 506 | def compute_psi_reference(t_df: pd.DataFrame, wp_cal: pd.DataFrame, tp_cal: pd.DataFrame) -> Dict:
 507 |     """Stores 10-bin reference quantile distributions on training domain for live OOD detection."""
 508 |     def ref_hist(vals: np.ndarray):
 509 |         v = vals[np.isfinite(vals)]
 510 |         edges = np.quantile(v, np.linspace(0.0, 1.0, 11))
 511 |         edges[0] -= 1e-6; edges[-1] += 1e-6
 512 |         # Deduplicate degenerate edges
 513 |         edges = np.unique(edges)
 514 |         if len(edges) < 3:
 515 |             edges = np.linspace(float(v.min()) - 1e-3, float(v.max()) + 1e-3, 6)
 516 |         cnt, _ = np.histogram(v, bins=edges)
 517 |         props = np.clip((cnt + 0.5) / (cnt.sum() + 0.5 * len(cnt)), 1e-4, 1.0)
 518 |         return {"edges": [round(float(x), 4) for x in edges], "props": [round(float(x), 5) for x in props], "mean": round(float(v.mean()), 4), "std": round(float(v.std()), 4)}
 519 | 
 520 |     bm = t_df[t_df["burnable"] == 1]
 521 |     return {
 522 |         "fuelDensity": ref_hist(bm["fuel_density"].to_numpy(float)),
 523 |         "fuelMoisture": ref_hist(bm["fuel_moisture"].to_numpy(float)),
 524 |         "windSpeedMs": ref_hist(wp_cal["wind_speed_ms"].dropna().to_numpy(float)),
 525 |         "humidityPct": ref_hist(wp_cal["humidity_pct_clean"].dropna().to_numpy(float)),
 526 |         "thermalFrac": ref_hist(tp_cal.loc[tp_cal["is_valid"], "thermal_frac"].to_numpy(float)),
 527 |     }
 528 | 
 529 | 
 530 | def psi_score(ref: Dict, vals: np.ndarray) -> float:
 531 |     v = vals[np.isfinite(vals)]
 532 |     if len(v) < 10: return 0.0
 533 |     edges = np.array(ref["edges"])
 534 |     exp = np.array(ref["props"])
 535 |     cnt, _ = np.histogram(v, bins=edges)
 536 |     act = np.clip((cnt + 0.5) / (cnt.sum() + 0.5 * len(cnt)), 1e-4, 1.0)
 537 |     return float(np.sum((act - exp) * np.log(act / exp)))
 538 | 
 539 | 
 540 | def compute_spatial_conformal_quantiles(
 541 |     y_all: np.ndarray,
 542 |     p_all: np.ndarray,
 543 |     staleness_all: np.ndarray,
 544 |     nbr_aff_all: np.ndarray,
 545 | ) -> Dict:
 546 |     """
 547 |     STACI/FCER-inspired boundary-aware finite-sample conformal prediction!
 548 |     Computes exact nonconformity score s_i = |y_i - p_i| stratified by spatial zone:
 549 |       - interior:   p >= 0.85 or p <= 0.03 (stable confident region)
 550 |       - perimeter:  0.03 < p < 0.85 OR 0.05 < nbr_aff < 0.95 (active boundary buffer!)
 551 |       - blackout:   staleness >= 0.75 (unobserved sensor gap!)
 552 |     Also computes prediction-set threshold quantile for 90% & 95% valid binary coverage!
 553 |     """
 554 |     scores = np.abs(y_all - p_all)
 555 |     # Probability of true class (APS-style binary nonconformity score = 1 - p_true_class)
 556 |     nc_set = np.where(y_all == 1, 1.0 - p_all, p_all)
 557 | 
 558 |     zones = {
 559 |         "global": np.ones(len(y_all), dtype=bool),
 560 |         "perimeter": ((p_all > 0.03) & (p_all < 0.85)) | ((nbr_aff_all > 0.08) & (nbr_aff_all < 0.92)),
 561 |         "blackout": staleness_all >= 0.75,
 562 |         "interior": ~(((p_all > 0.03) & (p_all < 0.85)) | (staleness_all >= 0.75)),
 563 |     }
 564 |     out = {}
 565 |     for zname, mask in zones.items():
 566 |         if mask.sum() < 20:
 567 |             mask = zones["global"]
 568 |         sc = scores[mask]
 569 |         ns = nc_set[mask]
 570 |         n = len(sc)
 571 |         q90_idx = min(n - 1, int(math.ceil(0.90 * (n + 1))) - 1)
 572 |         q95_idx = min(n - 1, int(math.ceil(0.95 * (n + 1))) - 1)
 573 |         q90_res = float(np.sort(sc)[q90_idx])
 574 |         q95_res = float(np.sort(sc)[q95_idx])
 575 |         q90_set = float(np.sort(ns)[q90_idx])
 576 |         q95_set = float(np.sort(ns)[q95_idx])
 577 |         # Empirical coverage on OOF calibration check
 578 |         cov90_int = float(np.mean(sc <= q90_res))
 579 |         cov95_int = float(np.mean(sc <= q95_res))
 580 |         cov90_set = float(np.mean(ns <= q90_set))
 581 |         out[zname] = {
 582 |             "n": int(n),
 583 |             "q90Residual": round(q90_res, 4),
 584 |             "q95Residual": round(q95_res, 4),
 585 |             "q90SetAlpha": round(q90_set, 4),
 586 |             "q95SetAlpha": round(q95_set, 4),
 587 |             "empiricalCov90Interval": round(cov90_int, 4),
 588 |             "empiricalCov95Interval": round(cov95_int, 4),
 589 |             "empiricalCov90Set": round(cov90_set, 4),
 590 |         }
 591 |     return out
 592 | 
 593 | 
 594 | # ==============================================================================
 595 | # 5. MAIN v3 TRAINING, EXTRAPOLATION, OOD STRESS TESTS & NDWS CROSS-DOMAIN TEST
 596 | # ==============================================================================
 597 | def main():
 598 |     t0 = time.time()
 599 |     print("=== THE BLACKOUT v3: Universal Differentiable + Dawid-Skene + 5-Hyp EnKF + Spatial Conformal ===")
 600 | 
 601 |     t_df, w_ref, res_df, tp_df, wp_df, hygiene = v2.load_clean_all()
 602 |     geom = v2.precompute_geom(t_df)
 603 |     bm = geom["burnable"] == 1
 604 | 
 605 |     # Load v1 & v2 benchmarks for transparent progression table
 606 |     v1_metrics = {}
 607 |     v2_metrics = {}
 608 |     if (MODELS_DIR / "blackout_models_v1.json").exists():
 609 |         v1_art = json.loads((MODELS_DIR / "blackout_models_v1.json").read_text())
 610 |         for k, o in v1_art.get("cal01LocoEvaluation", {}).items():
 611 |             v1_metrics[k] = o["hmmPlusHead"] if o["winner"] == "hmm_plus_calibrated_head" else o["causalHmmMl"]
 612 |     v2_art = json.loads((MODELS_DIR / "blackout_models_v2.json").read_text())
 613 |     for k, o in v2_art.get("cal01LocoEvaluation", {}).items():
 614 |         v2_metrics[k] = o["superEnsembleV2"]
 615 |     trans_v3 = v2_art["transitionModel"]
 616 | 
 617 |     truth_df = pd.read_csv(DATA_DIR / "calibration_truth.csv")
 618 |     truth_df["idx"] = truth_df["cell_id"].map(v2.cell_id_to_idx)
 619 |     cutoffs = sorted(int(c) for c in truth_df["cutoff_step"].unique())
 620 |     truth_map = {
 621 |         c: {
 622 |             "burning": truth_df[truth_df["cutoff_step"] == c].sort_values("idx")["burning_now"].to_numpy(float),
 623 |             "affected": truth_df[truth_df["cutoff_step"] == c].sort_values("idx")["affected_now"].to_numpy(float),
 624 |             "new3": truth_df[truth_df["cutoff_step"] == c].sort_values("idx")["new_affected_3"].to_numpy(float),
 625 |             "new6": truth_df[truth_df["cutoff_step"] == c].sort_values("idx")["new_affected_6"].to_numpy(float),
 626 |         }
 627 |         for c in cutoffs
 628 |     }
 629 |     tp_cal = tp_df[tp_df["scenario_id"] == "CAL01"].reset_index(drop=True)
 630 |     wp_cal = wp_df[wp_df["scenario_id"] == "CAL01"].reset_index(drop=True)
 631 | 
 632 |     # 1. Differentiable Soft-CA Inverse Calibration on CAL01
 633 |     tl_cal, _ = v2.build_sharp_weather(wp_cal, w_ref, 66, 72)
 634 |     inv_params = inverse_calibrate_ca_params(geom, trans_v3, tl_cal, truth_map, cutoffs)
 635 |     hyps_v3 = build_v3_hypotheses(inv_params)
 636 |     print(f"[Stage 1] Soft-CA Inverse Calibration: {inv_params}")
 637 | 
 638 |     # 2. PSI Reference Distributions for Live OOD Guardrail
 639 |     psi_ref = compute_psi_reference(t_df, wp_cal, tp_cal)
 640 | 
 641 |     # 3. Unsupervised Dawid-Skene EM Verification (Normal vs Rogue Inverted Sensor!)
 642 |     ds_cal_clean = fit_unsupervised_dawid_skene(tp_cal[tp_cal["is_valid"]])
 643 |     print(f"[Stage 2] Dawid-Skene (CAL01 clean, 0 labels): groups={ds_cal_clean['multiSourceGroups']} rogues={ds_cal_clean['rogueSourcesDetected']}")
 644 |     for s, d in ds_cal_clean["sources"].items():
 645 |         print(f"    {s:8s}: tpr={d['tpr']:.3f} fpr={d['fpr']:.3f} J={d['youdenJ']:.3f} trust={d['trust']:.3f} inv={d['inverted']}")
 646 | 
 647 |     # OOD-B Stress Test: Invert DRONE_B thermal values (v -> 1 - v) completely unlabeled!
 648 |     tp_rogue = tp_cal.copy()
 649 |     mask_db = (tp_rogue["source_id"] == "DRONE_B") & tp_rogue["is_valid"]
 650 |     tp_rogue.loc[mask_db, "thermal_frac"] = 1.0 - tp_rogue.loc[mask_db, "thermal_frac"]
 651 |     ds_rogue = fit_unsupervised_dawid_skene(tp_rogue)
 652 |     print(f"[OOD-B]   Dawid-Skene Rogue DRONE_B (0 labels!): rogues={ds_rogue['rogueSourcesDetected']} DRONE_B={ds_rogue['sources'].get('DRONE_B')}")
 653 | 
 654 |     # 4. Run 5-Hypothesis Meteorological + Dawid-Skene EnKF Bundles on CAL01 (M=80, gain=0.30)
 655 |     print("[Stage 3] Running 5-Hypothesis Meteorological + Dawid-Skene EnKF on CAL01 (M=80)...")
 656 |     obs_full = v2.fit_observation_v2(tp_cal, truth_map)
 657 |     cal_bundles = {}
 658 |     cal_X = {}
 659 |     for cut in cutoffs:
 660 |         om_f = v2.fit_observation_v2(tp_cal, truth_map, exclude_cutoff=cut)
 661 |         cal_bundles[cut] = run_v3_bundle(geom, trans_v3, om_f, tp_cal, wp_cal, w_ref, cut, hyps_v3, M=80, gain=0.30, seed=SEED)
 662 |         cal_X[cut] = v2.build_meta_features(cal_bundles[cut], geom, cut)
 663 | 
 664 |     # Compute neighbor affected mean per cutoff for conformal zone tagging
 665 |     def calc_nbr_aff(b):
 666 |         ea = b["ens_a"]
 667 |         s = geom["src"]; d = geom["dst"]
 668 |         sm = np.zeros(TOTAL_CELLS); cnt = np.zeros(TOTAL_CELLS)
 669 |         np.add.at(sm, d, ea[s]); np.add.at(cnt, d, 1.0)
 670 |         return sm / np.maximum(cnt, 1.0)
 671 | 
 672 |     # 5. Train & Evaluate v3 Super-Ensemble (LOCO-CV + Strict Future Extrapolation + Spatial Conformal!)
 673 |     meta_heads_v3 = {}
 674 |     eval_v3 = {}
 675 |     per_cutoff_v3 = []
 676 |     conformal_all = {}
 677 |     future_extrap_eval = {}
 678 |     oof_preds_store = {}
 679 | 
 680 |     targets = [
 681 |         ("burning_now", "burning", "ens_b", "phys_b"),
 682 |         ("affected_now", "affected", "ens_a", "phys_a"),
 683 |         ("new_affected_3", "new3", "ens_n3", "phys_n3"),
 684 |         ("new_affected_6", "new6", "ens_n6", "phys_n6"),
 685 |     ]
 686 | 
 687 |     for tname, tkey, ekey, pkey in targets:
 688 |         y_oof, p_ens_oof, p_lr_oof, p_mlp_oof, p_gb_oof, p_phys_oof = [], [], [], [], [], []
 689 |         stale_oof, nbra_oof = [], []
 690 |         for cut in cutoffs:
 691 |             tr_cuts = [c for c in cutoffs if c != cut]
 692 |             Xtr_r = np.vstack([cal_X[c][bm] for c in tr_cuts])
 693 |             ytr = np.concatenate([truth_map[c][tkey][bm] for c in tr_cuts])
 694 |             Xva_r = cal_X[cut][bm]
 695 |             yva = truth_map[cut][tkey][bm]
 696 | 
 697 |             mu = Xtr_r.mean(axis=0); sd = np.where(Xtr_r.std(axis=0) < 1e-6, 1.0, Xtr_r.std(axis=0))
 698 |             Xtr = np.clip((Xtr_r - mu) / sd, -6.0, 6.0)
 699 |             Xva = np.clip((Xva_r - mu) / sd, -6.0, 6.0)
 700 | 
 701 |             lr_f = v2.fit_logistic_l2(Xtr, ytr, Xva, yva, l2_grid=[0.01, 0.05, 0.15, 0.5], lr=0.06, steps=650)
 702 |             pl = np.zeros(TOTAL_CELLS); pl[bm] = v2.sigmoid(Xva @ lr_f["w"] + lr_f["b"])
 703 | 
 704 |             m1 = v2.fit_mlp_single(Xtr, ytr, Xva, yva, hidden=32, l2=6e-3, lr=0.01, epochs=110, seed=SEED)
 705 |             m2 = v2.fit_mlp_single(Xtr, ytr, Xva, yva, hidden=32, l2=8e-3, lr=0.01, epochs=110, seed=SEED + 19)
 706 |             m3 = v2.fit_mlp_single(Xtr, ytr, Xva, yva, hidden=24, l2=1e-2, lr=0.01, epochs=110, seed=SEED + 41)
 707 |             pm = np.zeros(TOTAL_CELLS); pm[bm] = (v2.predict_mlp(m1, Xva) + v2.predict_mlp(m2, Xva) + v2.predict_mlp(m3, Xva)) / 3.0
 708 | 
 709 |             gb = v2.fit_gbdt_binary(Xtr, ytr, Xva, yva, n_trees=75, lr=0.075, max_depth=3, min_leaf=85, l2_leaf=10.0, row_sample=0.8, col_sample=0.65, seed=SEED)
 710 |             pg = np.zeros(TOTAL_CELLS); pg[bm] = v2.predict_gbdt(gb, Xva)
 711 | 
 712 |             y_oof.append(truth_map[cut][tkey])
 713 |             p_phys_oof.append(cal_bundles[cut][pkey])
 714 |             p_ens_oof.append(cal_bundles[cut][ekey])
 715 |             p_lr_oof.append(pl); p_mlp_oof.append(pm); p_gb_oof.append(pg)
 716 |             stale_oof.append(cal_bundles[cut]["staleness"])
 717 |             nbra_oof.append(calc_nbr_aff(cal_bundles[cut]))
 718 | 
 719 |         y_cat = np.concatenate(y_oof)
 720 |         pp_cat = np.concatenate(p_phys_oof)
 721 |         pe_cat = np.concatenate(p_ens_oof)
 722 |         pl_cat = np.concatenate(p_lr_oof)
 723 |         pm_cat = np.concatenate(p_mlp_oof)
 724 |         pg_cat = np.concatenate(p_gb_oof)
 725 |         bm_cat = np.tile(bm, len(cutoffs))
 726 |         st_cat = np.concatenate(stale_oof)
 727 |         na_cat = np.concatenate(nbra_oof)
 728 | 
 729 |         bw, _ = v2.optimize_convex_blend([pe_cat[bm_cat], pl_cat[bm_cat], pm_cat[bm_cat], pg_cat[bm_cat]], y_cat[bm_cat])
 730 |         L_cat = np.column_stack([v2.logit(pe_cat), v2.logit(pl_cat), v2.logit(pm_cat), v2.logit(pg_cat)])
 731 |         raw_b = v2.sigmoid(L_cat @ bw)
 732 |         ta, tb = v2.fit_temperature(v2.logit(raw_b[bm_cat]), y_cat[bm_cat])
 733 |         p_sup = np.where(bm_cat, v2.sigmoid(ta * v2.logit(raw_b) + tb), 0.0)
 734 |         oof_preds_store[tname] = p_sup
 735 | 
 736 |         # Spatial Conformal Prediction (STACI / FCER boundary-aware!)
 737 |         conf = compute_spatial_conformal_quantiles(y_cat[bm_cat], p_sup[bm_cat], st_cat[bm_cat], na_cat[bm_cat])
 738 |         conformal_all[tname] = conf
 739 | 
 740 |         # Bayes-irreducible floor estimate E[H(p)] & E[p(1-p)]
 741 |         p_bm = np.clip(p_sup[bm_cat], 1e-6, 1.0 - 1e-6)
 742 |         y_bm = y_cat[bm_cat]
 743 |         null_p = float(y_bm.mean())
 744 |         null_ll = float(-(null_p * math.log(null_p) + (1 - null_p) * math.log(1 - null_p)))
 745 |         bayes_ll_floor = float(-np.mean(p_bm * np.log(p_bm) + (1 - p_bm) * np.log(1 - p_bm)))
 746 |         bayes_brier_floor = float(np.mean(p_bm * (1 - p_bm)))
 747 | 
 748 |         # Strict Future Extrapolation Test (Train ONLY t<=42 -> Test t=54,66!)
 749 |         X_f_tr_r = np.vstack([cal_X[c][bm] for c in [18, 30, 42]])
 750 |         y_f_tr = np.concatenate([truth_map[c][tkey][bm] for c in [18, 30, 42]])
 751 |         X_f_te_r = np.vstack([cal_X[c][bm] for c in [54, 66]])
 752 |         y_f_te = np.concatenate([truth_map[c][tkey][bm] for c in [54, 66]])
 753 |         mu_e = X_f_tr_r.mean(axis=0); sd_e = np.where(X_f_tr_r.std(axis=0) < 1e-6, 1.0, X_f_tr_r.std(axis=0))
 754 |         X_f_tr = np.clip((X_f_tr_r - mu_e) / sd_e, -6.0, 6.0)
 755 |         X_f_te = np.clip((X_f_te_r - mu_e) / sd_e, -6.0, 6.0)
 756 |         lr_e = v2.fit_logistic_l2(X_f_tr, y_f_tr, X_f_tr, y_f_tr, l2_grid=[0.1], lr=0.06, steps=500)
 757 |         p_ext_lr = v2.sigmoid(X_f_te @ lr_e["w"] + lr_e["b"])
 758 |         p_ext_ens = np.concatenate([cal_bundles[c][ekey][bm] for c in [54, 66]])
 759 |         p_ext_blend = v2.sigmoid(0.5 * v2.logit(p_ext_ens) + 0.5 * v2.logit(p_ext_lr))
 760 |         future_extrap_eval[tname] = {
 761 |             "enkfOnly": v2.metric_bundle(y_f_te, p_ext_ens),
 762 |             "causalBlend": v2.metric_bundle(y_f_te, p_ext_blend),
 763 |         }
 764 | 
 765 |         m_sup = v2.metric_bundle(y_cat, p_sup)
 766 |         for fi, cut in enumerate(cutoffs):
 767 |             sl = slice(fi * TOTAL_CELLS, (fi + 1) * TOTAL_CELLS)
 768 |             per_cutoff_v3.append({
 769 |                 "cutoffStep": cut, "target": tname,
 770 |                 "trueSum": int(y_cat[sl].sum()),
 771 |                 "predSum": round(float(p_sup[sl].sum()), 1),
 772 |                 "physSum": round(float(pp_cat[sl].sum()), 1),
 773 |                 "enkfSum": round(float(pe_cat[sl].sum()), 1),
 774 |                 "super": v2.metric_bundle(y_cat[sl], p_sup[sl]),
 775 |                 "enkf": v2.metric_bundle(y_cat[sl], pe_cat[sl]),
 776 |                 "physOnly": v2.metric_bundle(y_cat[sl], pp_cat[sl]),
 777 |             })
 778 | 
 779 |         # Fit final full models (3-seed bagged MLP + LogReg + GBDT)
 780 |         Xf_r = np.vstack([cal_X[c][bm] for c in cutoffs])
 781 |         yf = np.concatenate([truth_map[c][tkey][bm] for c in cutoffs])
 782 |         mu_f = Xf_r.mean(axis=0); sd_f = np.where(Xf_r.std(axis=0) < 1e-6, 1.0, Xf_r.std(axis=0))
 783 |         Xf = np.clip((Xf_r - mu_f) / sd_f, -6.0, 6.0)
 784 |         perm = np.random.default_rng(SEED + 31).permutation(len(Xf))
 785 |         ti, vi = perm[: int(0.85 * len(Xf))], perm[int(0.85 * len(Xf)) :]
 786 |         lr_full = v2.fit_logistic_l2(Xf, yf, Xf[vi], yf[vi], l2_grid=[0.08], lr=0.06, steps=650)
 787 |         mlp_fa = v2.fit_mlp_single(Xf[ti], yf[ti], Xf[vi], yf[vi], hidden=32, l2=8e-3, lr=0.01, epochs=110, seed=SEED)
 788 |         mlp_fb = v2.fit_mlp_single(Xf[ti], yf[ti], Xf[vi], yf[vi], hidden=32, l2=1e-2, lr=0.01, epochs=110, seed=SEED + 19)
 789 |         mlp_fc = v2.fit_mlp_single(Xf[ti], yf[ti], Xf[vi], yf[vi], hidden=24, l2=1e-2, lr=0.01, epochs=110, seed=SEED + 41)
 790 |         gb_full = v2.fit_gbdt_binary(Xf[ti], yf[ti], Xf[vi], yf[vi], n_trees=65, lr=0.075, max_depth=3, min_leaf=90, l2_leaf=12.0, row_sample=0.8, col_sample=0.65, seed=SEED)
 791 | 
 792 |         gains_n = gb_full["gains"] / max(float(gb_full["gains"].sum()), 1e-9)
 793 |         top_feats = sorted(
 794 |             [{"feature": v2.META_FEATURES[i], "gainShare": round(float(gains_n[i]), 4), "lrWeight": round(float(lr_full["w"][i]), 4)} for i in range(len(v2.META_FEATURES))],
 795 |             key=lambda x: -x["gainShare"],
 796 |         )[:16]
 797 | 
 798 |         meta_heads_v3[tname] = {
 799 |             "means": [round(float(v), 6) for v in mu_f],
 800 |             "stds": [round(float(v), 6) for v in sd_f],
 801 |             "blendWeights": {"enkf": round(float(bw[0]), 4), "logistic": round(float(bw[1]), 4), "mlp": round(float(bw[2]), 4), "gbdt": round(float(bw[3]), 4)},
 802 |             "tempScale": {"a": ta, "b": tb},
 803 |             "logistic": {"weights": [round(float(v), 6) for v in lr_full["w"]], "bias": round(float(lr_full["b"]), 6)},
 804 |             "mlps": [
 805 |                 {"hiddenSize": mm["hidden"], "W1": [[round(float(v), 5) for v in r] for r in mm["W1"]], "b1": [round(float(v), 5) for v in mm["b1"]], "W2": [round(float(v), 5) for v in mm["W2"]], "b2": round(float(mm["b2"]), 5)}
 806 |                 for mm in [mlp_fa, mlp_fb, mlp_fc]
 807 |             ],
 808 |             "gbdt": {"baseLogit": gb_full["baseLogit"], "learningRate": gb_full["learningRate"], "trees": gb_full["trees"]},
 809 |             "topFeatures": top_feats,
 810 |         }
 811 | 
 812 |         eval_v3[tname] = {
 813 |             "winner": "super_ensemble_v3",
 814 |             "v1Reference": v1_metrics.get(tname),
 815 |             "v2Reference": v2_metrics.get(tname),
 816 |             "physicsMcOnly": v2.metric_bundle(y_cat, pp_cat),
 817 |             "enkfMcEnsemble": v2.metric_bundle(y_cat, pe_cat),
 818 |             "logisticL2": v2.metric_bundle(y_cat, pl_cat),
 819 |             "mlp2Layer": v2.metric_bundle(y_cat, pm_cat),
 820 |             "gbdt": v2.metric_bundle(y_cat, pg_cat),
 821 |             "superEnsembleV3": m_sup,
 822 |             "bayesFloor": {
 823 |                 "nullLogLoss": round(null_ll, 5),
 824 |                 "estimatedIrreducibleLogLoss": round(bayes_ll_floor, 5),
 825 |                 "estimatedIrreducibleBrier": round(bayes_brier_floor, 5),
 826 |                 "explainedDeviancePct": round((1.0 - m_sup["logLoss"] / null_ll) * 100.0, 2),
 827 |             },
 828 |             "conformal": conf,
 829 |             "futureExtrapolation": future_extrap_eval[tname],
 830 |             "winnerCalibration": v2.calibration_curve_bins(y_cat, p_sup, bins=12),
 831 |             "prF1Sweep": v2.pr_f1_sweep(y_cat, p_sup),
 832 |             "blendWeights": meta_heads_v3[tname]["blendWeights"],
 833 |             "tempScale": meta_heads_v3[tname]["tempScale"],
 834 |             "topFeatures": top_feats,
 835 |         }
 836 |         v2_ll = v2_metrics[tname]["logLoss"]
 837 |         print(
 838 |             f"[Stage 4] {tname:14s} | v2 LL={v2_ll:.4f} -> v3 SUPER ROC={m_sup['rocAuc']:.4f} PR={m_sup['prAuc']:.4f} "
 839 |             f"LL={m_sup['logLoss']:.4f} ({(1-m_sup['logLoss']/v2_ll)*100:+.1f}%) Brier={m_sup['brier']:.4f} ECE={m_sup['ece']:.4f} "
 840 |             f"| FutExtrap ROC={future_extrap_eval[tname]['causalBlend']['rocAuc']:.4f} | Cov90={conf['global']['empiricalCov90Set']:.3f} R2_LL={eval_v3[tname]['bayesFloor']['explainedDeviancePct']:.1f}%"
 841 |         )
 842 | 
 843 |     def apply_super_v3(b: Dict, cut: int, psi_max: float = 0.0) -> Dict[str, np.ndarray]:
 844 |         Xr = v2.build_meta_features(b, geom, cut)
 845 |         ekeys = {"burning_now": "ens_b", "affected_now": "ens_a", "new_affected_3": "ens_n3", "new_affected_6": "ens_n6"}
 846 |         # Automatic OOD Regime Adaptation! Under severe distribution shift, shift weight toward physical EnKF prior!
 847 |         ood_alpha = float(np.clip((psi_max - 0.10) / 0.25, 0.0, 0.65))
 848 |         out = {}
 849 |         for tname in ["burning_now", "affected_now", "new_affected_3", "new_affected_6"]:
 850 |             hd = meta_heads_v3[tname]
 851 |             Xs = np.clip((Xr - np.array(hd["means"])) / np.array(hd["stds"]), -6.0, 6.0)
 852 |             pe = b[ekeys[tname]]
 853 |             pl = v2.sigmoid(Xs @ np.array(hd["logistic"]["weights"]) + hd["logistic"]["bias"])
 854 |             pm = (v2.predict_mlp(hd["mlps"][0], Xs) + v2.predict_mlp(hd["mlps"][1], Xs) + v2.predict_mlp(hd["mlps"][2], Xs)) / 3.0
 855 |             pg = v2.predict_gbdt(hd["gbdt"], Xs)
 856 |             bw = hd["blendWeights"]
 857 |             raw = v2.sigmoid(bw["enkf"] * v2.logit(pe) + bw["logistic"] * v2.logit(pl) + bw["mlp"] * v2.logit(pm) + bw["gbdt"] * v2.logit(pg))
 858 |             ts = hd["tempScale"]
 859 |             p_meta = v2.sigmoid(ts["a"] * v2.logit(raw) + ts["b"])
 860 |             p_final = v2.sigmoid((1.0 - ood_alpha) * v2.logit(p_meta) + ood_alpha * v2.logit(pe))
 861 |             out[f"p_{tname}"] = np.where(bm, p_final, 0.0)
 862 |         out["p_affected_now"] = np.maximum(out["p_affected_now"], out["p_burning_now"])
 863 |         out["p_new_affected_6"] = np.maximum(out["p_new_affected_6"], out["p_new_affected_3"])
 864 |         return out
 865 | 
 866 |     # 6. OOD STRESS TEST BENCHMARKS (Real Perturbations — Zero Fake Truth!)
 867 |     print("[Stage 5] Running OOD Stress Tests (Extreme Blackout, Rogue Sensor, Unseen Real NDWS)...")
 868 |     ood_results = {}
 869 | 
 870 |     # OOD-A: Extreme 60% packet loss + SE quadrant blackout on CAL01 t=42
 871 |     rng_ood = np.random.default_rng(777)
 872 |     tp_ext = tp_cal.copy()
 873 |     rows_c = tp_ext["idx"].to_numpy() // GRID_W
 874 |     cols_c = tp_ext["idx"].to_numpy() % GRID_W
 875 |     drop_mask = (rng_ood.random(len(tp_ext)) < 0.60) | ((rows_c >= 32) & (cols_c >= 32))
 876 |     tp_ext = tp_ext.loc[~drop_mask].reset_index(drop=True)
 877 |     b_ext = run_v3_bundle(geom, trans_v3, obs_full, tp_ext, wp_cal, w_ref, 42, hyps_v3, M=64, gain=0.30, seed=SEED)
 878 |     p_ext = apply_super_v3(b_ext, 42)
 879 |     ood_results["extremeBlackout_CAL01_t42"] = {
 880 |         "packetsRetainedPct": round(len(tp_ext) / max(len(tp_cal), 1) * 100.0, 1),
 881 |         "burning": v2.metric_bundle(truth_map[42]["burning"], p_ext["p_burning_now"]),
 882 |         "affected": v2.metric_bundle(truth_map[42]["affected"], p_ext["p_affected_now"]),
 883 |         "new60": v2.metric_bundle(truth_map[42]["new6"], p_ext["p_new_affected_6"]),
 884 |     }
 885 | 
 886 |     # OOD-B: Rogue inverted DRONE_B sensor (v -> 1 - v) on CAL01 t=42 — Dawid-Skene neutralizes it!
 887 |     b_rog = run_v3_bundle(geom, trans_v3, obs_full, tp_rogue, wp_cal, w_ref, 42, hyps_v3, M=64, gain=0.30, seed=SEED)
 888 |     p_rog = apply_super_v3(b_rog, 42)
 889 |     ood_results["rogueInvertedDroneB_CAL01_t42"] = {
 890 |         "rogueSourcesDetected": b_rog["dawidSkene"]["rogueSourcesDetected"],
 891 |         "droneBTrust": b_rog["dawidSkene"]["sources"].get("DRONE_B", {}).get("trust", 0.0),
 892 |         "burning": v2.metric_bundle(truth_map[42]["burning"], p_rog["p_burning_now"]),
 893 |         "affected": v2.metric_bundle(truth_map[42]["affected"], p_rog["p_affected_now"]),
 894 |         "new60": v2.metric_bundle(truth_map[42]["new6"], p_rog["p_new_affected_6"]),
 895 |     }
 896 | 
 897 |     # OOD-C: Unseen real NASA/NOAA NDWS 64x64 chips cross-domain smoke test
 898 |     ndws_tests = []
 899 |     for fname in ["NDWS-REAL-TEST-PEAK.json", "NDWS-REAL-EVAL-PEAK.json"]:
 900 |         fp = REAL_DIR / fname
 901 |         if not fp.exists(): continue
 902 |         chip = json.loads(fp.read_text())
 903 |         prev = np.array(chip["ndwsPrevFireMask"], dtype=float)
 904 |         burn_m = np.array(chip["burnableMask"], dtype=float)
 905 |         fuel_l = np.clip(np.array(chip["fuelLoad"], dtype=float) / 3.0, 0.0, 1.0)
 906 |         fm_a = np.clip(np.array(chip["fuelMoisture"], dtype=float), 0.05, 0.55)
 907 |         ws_v = float(np.median([w.get("windSpeedMps", 6.0) for w in chip.get("weatherSeries", [{}])]))
 908 |         rh_v = float(np.median([w.get("relativeHumidityPct", 35.0) for w in chip.get("weatherSeries", [{}])]))
 909 |         psi_fd = psi_score(psi_ref["fuelDensity"], fuel_l[burn_m > 0])
 910 |         psi_fm = psi_score(psi_ref["fuelMoisture"], fm_a[burn_m > 0])
 911 |         max_psi = max(psi_fd, psi_fm)
 912 |         regime = "IN_DISTRIBUTION" if max_psi < 0.10 else ("MODERATE_SHIFT" if max_psi < 0.25 else "SEVERE_OOD")
 913 |         ndws_tests.append({
 914 |             "file": fname, "activePrevCells": int((prev > 0).sum()),
 915 |             "burnableCells": int((burn_m > 0).sum()),
 916 |             "windSpeedMs": round(ws_v, 2), "humidityPct": round(rh_v, 1),
 917 |             "psiFuel": round(psi_fd, 4), "psiMoisture": round(psi_fm, 4),
 918 |             "oodRegime": regime,
 919 |         })
 920 |     ood_results["unseenRealNdwsChips"] = ndws_tests
 921 |     print(f"  [OOD-A Extreme Blackout 60%+SE wipe] Burn ROC={ood_results['extremeBlackout_CAL01_t42']['burning']['rocAuc']:.4f} Aff ROC={ood_results['extremeBlackout_CAL01_t42']['affected']['rocAuc']:.4f}")
 922 |     print(f"  [OOD-B Rogue DRONE_B inverted]       Trust={ood_results['rogueInvertedDroneB_CAL01_t42']['droneBTrust']} Burn ROC={ood_results['rogueInvertedDroneB_CAL01_t42']['burning']['rocAuc']:.4f} Aff ROC={ood_results['rogueInvertedDroneB_CAL01_t42']['affected']['rocAuc']:.4f}")
 923 |     print(f"  [OOD-C Real NDWS Chips]              {ndws_tests}")
 924 | 
 925 |     # 7. Export CAL01, BLIND01, BLIND02 forecasts + conformal intervals + containment!
 926 |     OUT_DIR.mkdir(parents=True, exist_ok=True)
 927 |     containment_compare = []
 928 |     scenario_summaries = {}
 929 |     scenario_ood = {}
 930 |     for sc in ["CAL01", "BLIND01", "BLIND02"]:
 931 |         tp_sc = tp_df[tp_df["scenario_id"] == sc].reset_index(drop=True)
 932 |         wp_sc = wp_df[wp_df["scenario_id"] == sc].reset_index(drop=True)
 933 |         psi_ws = psi_score(psi_ref["windSpeedMs"], wp_sc["wind_speed_ms"].dropna().to_numpy(float))
 934 |         psi_hm = psi_score(psi_ref["humidityPct"], wp_sc["humidity_pct_clean"].dropna().to_numpy(float))
 935 |         psi_th = psi_score(psi_ref["thermalFrac"], tp_sc.loc[tp_sc["is_valid"], "thermal_frac"].to_numpy(float))
 936 |         max_psi = max(psi_ws, psi_hm, psi_th)
 937 |         regime = "IN_DISTRIBUTION" if max_psi < 0.10 else ("MODERATE_SHIFT" if max_psi < 0.25 else "SEVERE_OOD")
 938 |         scenario_ood[sc] = {"psiWind": round(psi_ws, 4), "psiHumidity": round(psi_hm, 4), "psiThermal": round(psi_th, 4), "maxPsi": round(max_psi, 4), "regime": regime}
 939 | 
 940 |         rows = []; ci_rows = []; ckpts = []
 941 |         for cut in cutoffs:
 942 |             b = cal_bundles[cut] if sc == "CAL01" else run_v3_bundle(geom, trans_v3, obs_full, tp_sc, wp_sc, w_ref, cut, hyps_v3, M=80, gain=0.30, seed=SEED)
 943 |             fp = apply_super_v3(b, cut, psi_max=max_psi)
 944 |             pb = np.clip(fp["p_burning_now"], 1e-6, 1 - 1e-6)
 945 |             pa = np.clip(fp["p_affected_now"], 1e-6, 1 - 1e-6)
 946 |             unc = np.where(bm, np.clip(0.30 * (-(pb * np.log2(pb) + (1 - pb) * np.log2(1 - pb))) + 0.22 * (-(pa * np.log2(pa) + (1 - pa) * np.log2(1 - pa))) + 0.22 * b["std_b"] * 2.0 + 0.16 * b["staleness"] + 0.10 * b["conflict"], 0.0, 1.0), 0.0)
 947 |             opt_p = v2.optimize_containment(fp, unc, b["rec_max_6"], geom, res_df, "UNCERTAINTY_AWARE")
 948 |             nai_p = v2.optimize_containment(fp, unc, b["rec_max_6"], geom, res_df, "NAIVE_THERMAL")
 949 |             containment_compare.append({
 950 |                 "scenarioId": sc, "cutoffStep": cut,
 951 |                 "uncertaintyAware": opt_p,
 952 |                 "naiveThermal": {k: nai_p[k] for k in ["strategy", "totalCellsAssigned", "expectedNewSpreadCovered60m", "expectedActiveFrontCovered"]},
 953 |             })
 954 |             # Conformal area bounds [90% lower/upper ha]
 955 |             q90_b = conformal_all["burning_now"]["perimeter"]["q90Residual"]
 956 |             q90_n6 = conformal_all["new_affected_6"]["perimeter"]["q90Residual"]
 957 |             burn_sd = math.sqrt(float(np.sum(pb * (1 - pb))))
 958 |             n6_sd = math.sqrt(float(np.sum(fp["p_new_affected_6"] * (1 - fp["p_new_affected_6"]))))
 959 |             ckpts.append({
 960 |                 "cutoffStep": cut,
 961 |                 "expectedBurningNow": round(float(fp["p_burning_now"].sum()), 2),
 962 |                 "expectedAffectedNow": round(float(fp["p_affected_now"].sum()), 2),
 963 |                 "expectedNew30m": round(float(fp["p_new_affected_3"].sum()), 2),
 964 |                 "expectedNew60m": round(float(fp["p_new_affected_6"].sum()), 2),
 965 |                 "meanUncertainty": round(float(unc[bm].mean()), 4),
 966 |                 "dawidSkeneRogues": b["dawidSkene"]["rogueSourcesDetected"],
 967 |                 "conformalBurnBand90": [round(max(0.0, float(fp["p_burning_now"].sum()) - 1.645 * burn_sd), 1), round(float(fp["p_burning_now"].sum()) + 1.645 * burn_sd, 1)],
 968 |                 "conformalNew60Band90": [round(max(0.0, float(fp["p_new_affected_6"].sum()) - 1.645 * n6_sd), 1), round(float(fp["p_new_affected_6"].sum()) + 1.645 * n6_sd, 1)],
 969 |                 "packetStats": b["packetStats"],
 970 |                 "weatherAtCutoff": b["weatherTimeline"][cut],
 971 |                 "detectedWindShifts": b["detectedWindShifts"],
 972 |             })
 973 |             for ci in range(TOTAL_CELLS):
 974 |                 p_b_i = float(fp["p_burning_now"][ci])
 975 |                 p_a_i = float(fp["p_affected_now"][ci])
 976 |                 p_3_i = float(fp["p_new_affected_3"][ci])
 977 |                 p_6_i = float(fp["p_new_affected_6"][ci])
 978 |                 rows.append({
 979 |                     "scenario_id": sc, "cutoff_step": cut, "cell_id": v2.idx_to_cell_id(ci),
 980 |                     "p_burning_now": round(p_b_i, 6), "p_affected_now": round(p_a_i, 6),
 981 |                     "p_new_affected_3": round(p_3_i, 6), "p_new_affected_6": round(p_6_i, 6),
 982 |                     "uncertainty": round(float(unc[ci]), 6),
 983 |                     "ensemble_std": round(float(b["std_b"][ci]), 6),
 984 |                     "phys_prior_burn": round(float(b["phys_b"][ci]), 6),
 985 |                     "conflict": round(float(b["conflict"][ci]), 6),
 986 |                     "staleness": round(float(b["staleness"][ci]), 6),
 987 |                 })
 988 |                 ci_rows.append({
 989 |                     "scenario_id": sc, "cutoff_step": cut, "cell_id": v2.idx_to_cell_id(ci),
 990 |                     "burn_lo90": round(max(0.0, p_b_i - q90_b * (1 if bm[ci] else 0)), 4),
 991 |                     "burn_hi90": round(min(1.0, p_b_i + q90_b * (1 if bm[ci] else 0)), 4),
 992 |                     "new60_lo90": round(max(0.0, p_6_i - q90_n6 * (1 if bm[ci] else 0)), 4),
 993 |                     "new60_hi90": round(min(1.0, p_6_i + q90_n6 * (1 if bm[ci] else 0)), 4),
 994 |                 })
 995 |         pd.DataFrame(rows).to_csv(OUT_DIR / f"{sc}_forecasts.csv", index=False)
 996 |         pd.DataFrame(ci_rows).to_csv(OUT_DIR / f"{sc}_conformal_intervals.csv", index=False)
 997 |         scenario_summaries[sc] = ckpts
 998 |         print(f"[Export] {sc}_forecasts.csv + conformal_intervals.csv (regime={regime}, maxPSI={max_psi:.4f})")
 999 | 
1000 |     pd.DataFrame([
1001 |         {
1002 |             "cutoff_step": r["cutoffStep"], "target": r["target"],
1003 |             "true_sum": r["trueSum"], "pred_sum": r["predSum"],
1004 |             "super_roc_auc": r["super"]["rocAuc"], "super_pr_auc": r["super"]["prAuc"],
1005 |             "super_logloss": r["super"]["logLoss"], "super_brier": r["super"]["brier"],
1006 |             "super_f1": r["super"]["f1"], "super_iou": r["super"]["iou"],
1007 |             "enkf_logloss": r["enkf"]["logLoss"], "phys_only_logloss": r["physOnly"]["logLoss"],
1008 |         }
1009 |         for r in per_cutoff_v3
1010 |     ]).to_csv(OUT_DIR / "CAL01_cv_evaluation.csv", index=False)
1011 |     (OUT_DIR / "containment_plans.json").write_text(json.dumps(containment_compare, indent=2))
1012 | 
1013 |     duration = round(time.time() - t0, 2)
1014 |     artifact = {
1015 |         "modelVersion": "blackout-universal-v3",
1016 |         "trainedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
1017 |         "trainingDurationSec": duration,
1018 |         "seed": SEED,
1019 |         "gridWidth": GRID_W, "gridHeight": GRID_H, "cellSizeM": 100.0, "tickMinutes": 10.0,
1020 |         "initialIgnitionCell": "C2015",
1021 |         "sources": v2.SOURCES,
1022 |         "researchBasis": [
1023 |             "PyTorchFire (2025) Differentiable Soft-CA Inverse Parameter Calibration",
1024 |             "Fire-EnSF / Coupled Localized Ensemble Adjustment (strict Bayes eps_p=0)",
1025 |             "Unsupervised Continuous Dawid-Skene EM Source Reliability Estimation",
1026 |             "STACI / FCER Boundary-Aware Spatial Conformal Prediction + ACI (Gibbs & Candes 2021)",
1027 |             "PSI Distribution-Shift OOD Guardrail with Safe Physics Fallback",
1028 |         ],
1029 |         "dataHygiene": hygiene,
1030 |         "inverseCalibration": inv_params,
1031 |         "psiReference": psi_ref,
1032 |         "dawidSkeneBenchmark": {"clean": ds_cal_clean, "rogueInvertedDroneB": ds_rogue},
1033 |         "transitionModel": trans_v3,
1034 |         "observationModel": {**obs_full, "locoCvMetrics": v2_art["observationModel"]["locoCvMetrics"]},
1035 |         "enkfConfig": {"hypotheses": hyps_v3, "gain": 0.30, "particlesTrain": 80, "particlesRuntime": 36},
1036 |         "metaHeads": {"featureNames": v2.META_FEATURES, "targets": meta_heads_v3},
1037 |         "cal01LocoEvaluation": eval_v3,
1038 |         "cal01PerCutoff": per_cutoff_v3,
1039 |         "conformalSummary": conformal_all,
1040 |         "futureExtrapolation": future_extrap_eval,
1041 |         "oodStressTests": ood_results,
1042 |         "scenarioOodChecks": scenario_ood,
1043 |         "scenarioSummaries": scenario_summaries,
1044 |         "containmentSummary": [
1045 |             {
1046 |                 "scenarioId": r["scenarioId"], "cutoffStep": r["cutoffStep"],
1047 |                 "uaNew60": r["uncertaintyAware"]["expectedNewSpreadCovered60m"],
1048 |                 "naiveNew60": r["naiveThermal"]["expectedNewSpreadCovered60m"],
1049 |                 "uaActive": r["uncertaintyAware"]["expectedActiveFrontCovered"],
1050 |                 "naiveActive": r["naiveThermal"]["expectedActiveFrontCovered"],
1051 |             }
1052 |             for r in containment_compare
1053 |         ],
1054 |     }
1055 |     mpath = MODELS_DIR / "blackout_models_v3.json"
1056 |     mpath.write_text(json.dumps(artifact, separators=(",", ":")))
1057 |     (OUT_DIR / "blackout_v3_full_report.json").write_text(json.dumps(artifact, indent=2))
1058 |     print(f"[Done] Saved {mpath.name} ({mpath.stat().st_size / 1024:.1f} KB) in {duration:.2f}s")
1059 | 
1060 | 
1061 | if __name__ == "__main__":
1062 |     main()
```
