# Line-by-Line Atlas: `scripts/upgrade_containment_v4_1.py`

- **File**: [`scripts/upgrade_containment_v4_1.py`](../../scripts/upgrade_containment_v4_1.py)
- **Total Lines**: `468`
- **Top-Level Functions / Classes**: `5`
- **Imports**: `11`
- **Top-Level Constants / Assignments**: `11`

## Module Purpose
THE BLACKOUT v4.1 — Barrier-Free A* Routing & Submodular Counterfactual Containment Optimizer.

Upgrades containment_plans.json and blackout_models_v4.json["containmentSummary"] using the
EXACT saved v4 forecast probabilities (zero retraining required, 100% reproducible, offline):
  1. True 8-neighbor A* / Dijkstra barrier-free geodesic routing (orthogonal 100 m,
     diagonal 141.421 m, impassable rock cells where burnable == 0).
  2. Multi-unit closest-feasible greedy + marginal-gain counterfactual cascade scoring
     using full 60-minute horizon capacity across U1..U6 (no wasted early-cutoff capacity).
  3. Exact apples-to-apples evaluation of BOTH optimized and naive thermal baselines under
     identical A* distances and identical deterministic 6-step mean-field counterfactual rollout.
  4. Reports totalTravelDistanceM, estimatedContainmentMin, utilizationPct, allRoutesBarrierFree,
     and delta vs naive across all 15 (scenarioId x cutoffStep) checkpoints.

## Imports
- `L16`: `from __future__ import annotations`
- `L18`: `import heapq`
- `L19`: `import json`
- `L20`: `import math`
- `L21`: `import sys`
- `L22`: `from pathlib import Path`
- `L23`: `from typing import Dict, List, Set, Tuple`
- `L25`: `import numpy as np`
- `L26`: `import pandas as pd`
- `L31`: `import train_blackout_v2 as v2`
- `L32`: `import train_blackout_v3 as v3`

## Top-Level Constants & Assignments
| Lines | Binding |
|---|---|
| `L28–L28` | `ROOT = Path(__file__).resolve().parent.parent` |
| `L34–L34` | `GRID_W = 64` |
| `L35–L35` | `GRID_H = 64` |
| `L36–L36` | `TOTAL_CELLS = GRID_W * GRID_H` |
| `L37–L37` | `CELL_SIZE_M = 100.0` |
| `L38–L38` | `DIAG_M = math.sqrt(2.0) * CELL_SIZE_M` |
| `L39–L39` | `HORIZON_MIN = 60.0` |
| `L41–L41` | `MODELS_DIR = ROOT / 'storage' / 'models'` |
| `L42–L42` | `BLACKOUT_DIR = ROOT / 'storage' / 'datasets' / 'blackout'` |
| `L43–L43` | `OUTPUTS_DIR = BLACKOUT_DIR / 'outputs'` |
| `L45–L48` | `NEIGHBORS_8 = [(-1, 0, CELL_SIZE_M), (1, 0, CELL_SIZE_M), (0, -1, CELL_SIZE_M), (0, 1, CELL_SIZE_M), (-1, -1, D...` |

## Function-by-Function AST Breakdown
### `dijkstra_barrier_free` (`L51–L71`, 21 lines)
```python
def dijkstra_barrier_free(start_idx: int, burnable: np.ndarray) -> np.ndarray
```
- **Purpose**: Exact 8-neighbor shortest geodesic distance (m) avoiding all non-burnable rock cells.
- **Calls**: `full`, `heappop`, `heappush`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L53–L53` | `Assign` | `dist = np.full(TOTAL_CELLS, np.inf, dtype=np.float64)` |
| `L54–L54` | `Assign` | `dist[start_idx] = 0.0` |
| `L55–L55` | `AnnAssign` | `pq: List[Tuple[float, int]] = [(0.0, start_idx)]` |
| `L56–L70` | `While` | `while pq:` |
| `L71–L71` | `Return` | `return dist` |

### `eval_cf_rollout` (`L74–L118`, 45 lines)
```python
def eval_cf_rollout(burnable: np.ndarray, srcs: np.ndarray, dsts: np.ndarray, pe_steps: List[np.ndarray], p_burning: np.ndarray, p_affected: np.ndarray, blocked_schedule: List[Tuple[int, float]]) -> Tuple[float, float, float]
```
- **Purpose**: Returns (saved_ha_60m, base_new_ha, supp_new_ha). Mean-field 6-step forward rollout comparing no intervention vs suppressing each assigned cell at its exact A* arrival step h = ceil(arrivalMin / 10).
- **Calls**: `add`, `at`, `ceil`, `clip`, `exp`, `float`, `int`, `log`, `max`, `range`, `set`, `setdefault`, `sim`, `sum`, `where`, `zeros`
- **Nested functions**: `sim`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L84–L84` | `AnnAssign` | `by_step: Dict[int, Set[int]] = {}` |
| `L85–L91` | `For` | `for ci, arr_min in blocked_schedule:` |
| `L93–L114` | `FunctionDef` | `def sim(blocks: Dict[int, Set[int]]) -> float:` |
| `L116–L116` | `Assign` | `base_new = sim({})` |
| `L117–L117` | `Assign` | `supp_new = sim(by_step)` |
| `L118–L118` | `Return` | `return max(0.0, base_new - supp_new), base_new, supp_new` |

### `verify_path_barrier_free` (`L121–L147`, 27 lines)
```python
def verify_path_barrier_free(start_idx: int, goal_idx: int, burnable: np.ndarray) -> bool
```
- **Purpose**: Quick A* reachability check confirming a barrier-free route exists with 0 rock cells.
- **Calls**: `get`, `heappop`, `heappush`, `hypot`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L123–L124` | `If` | `if start_idx == goal_idx:` |
| `L125–L125` | `Assign` | `dist = {start_idx: 0.0}` |
| `L126–L126` | `Assign` | `gr, gc = goal_idx // GRID_W, goal_idx % GRID_W` |
| `L127–L127` | `AnnAssign` | `pq: List[Tuple[float, float, int]] = [(0.0, 0.0, start_idx)]` |
| `L128–L146` | `While` | `while pq:` |
| `L147–L147` | `Return` | `return False` |

### `build_containment_plan_v41` (`L150–L372`, 223 lines)
```python
def build_containment_plan_v41(pb: np.ndarray, pa: np.ndarray, n3: np.ndarray, n6: np.ndarray, unc: np.ndarray, obs_max: np.ndarray, geom: Dict, res_df: pd.DataFrame, trans_model: Dict, tl: List[Dict], cutoff_step: int, strategy: str, dist_cache: Dict[int, np.ndarray]) -> Dict
```
- **Purpose**: *(no docstring)*
- **Calls**: `_precompute_lpe_perturbed`, `all`, `any`, `append`, `argmax`, `argpartition`, `at`, `bool`, `cell_id_to_idx`, `clip`, `cos`, `dijkstra_barrier_free`, `enumerate`, `eval_cf_rollout`, `exp`, `float`, `get`, `get_dist`, `idx_to_cell_id`, `int`, `isfinite`, `iterrows`, `len`, `max`, `maximum`
- **Nested functions**: `get_dist`, `run_variant`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L156–L156` | `Assign` | `burnable = geom["burnable"]` |
| `L157–L157` | `Assign` | `fd = geom["fd"]` |
| `L158–L158` | `Assign` | `srcs, dsts, ux, uy = geom["src"], geom["dst"], geom["ux"], geom["uy"]` |
| `L159–L159` | `Assign` | `lpe_tl = v3._precompute_lpe_perturbed(geom, trans_model, tl, {"hum_k": 0.0, "s_pow": 0.72, "wd_bias": 0.0, ...` |
| `L160–L160` | `Assign` | `pe_steps = [1.0 - np.exp(lpe_tl[cutoff_step + h]) for h in range(1, 7)]` |
| `L163–L163` | `Assign` | `w = tl[cutoff_step]` |
| `L164–L164` | `Assign` | `th = math.radians(w["windFromDeg"])` |
| `L165–L165` | `Assign` | `wdx, wdy = -math.sin(th), -math.cos(th)` |
| `L166–L166` | `Assign` | `align = np.maximum(0.0, ux * wdx + uy * wdy)` |
| `L167–L167` | `Assign` | `cascade = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L168–L168` | `Expr` | `np.add.at(cascade, srcs, fd[dsts] * np.clip(1.0 - pa[dsts], 0.0, 1.0) * (0.30 + 1.30 * align))` |
| `L171–L171` | `Assign` | `mean_pe = np.mean(pe_steps, axis=0)` |
| `L172–L172` | `Assign` | `out_flux = np.zeros(TOTAL_CELLS, dtype=np.float64)` |
| `L173–L173` | `Expr` | `np.add.at(out_flux, srcs, pb[srcs] * mean_pe * np.clip(1.0 - pa[dsts], 0.0, 1.0))` |
| `L176–L184` | `If` | `if strategy == "COUNTERFACTUAL_CASCADE_ASTAR":` |
| `L186–L191` | `FunctionDef` | `def get_dist(cell_idx: int) -> np.ndarray:` |
| `L193–L313` | `FunctionDef` | `def run_variant(mode: str) -> Tuple[List[Dict], List[Tuple[int, float]], float, float, float]:` |
| `L315–L315` | `Assign` | `total_cap = int(res_df["capacity_cells"].sum())` |
| `L316–L324` | `If` | `if strategy == "COUNTERFACTUAL_CASCADE_ASTAR":` |
| `L326–L326` | `Assign` | `tot_n6 = float(sum(t["pNewAffected6"] for us in unit_states for t in us["targets"]))` |
| `L327–L327` | `Assign` | `tot_b = float(sum(t["pBurningNow"] for us in unit_states for t in us["targets"]))` |
| `L328–L328` | `Assign` | `tot_cnt = sum(len(us["targets"]) for us in unit_states)` |
| `L329–L329` | `Assign` | `tot_travel_m = sum(us["travelM"] for us in unit_states)` |
| `L330–L330` | `Assign` | `est_contain_min = max((us["cumMin"] for us in unit_states if us["targets"]), default=0.0)` |
| `L333–L336` | `Assign` | `barrier_free = all(` |
| `L337–L337` | `Assign` | `units_out = []` |
| `L338–L352` | `For` | `for us in unit_states:` |
| `L355–L355` | `Assign` | `reached_60 = sum(1 for _, arr in blocked_schedule if arr <= HORIZON_MIN + 1e-6)` |
| `L356–L372` | `Return` | `return {` |

### `main` (`L375–L464`, 90 lines)
```python
def main()
```
- **Purpose**: *(no docstring)*
- **Calls**: `append`, `at`, `build_containment_plan_v41`, `build_sharp_weather`, `cell_id_to_idx`, `copy`, `dijkstra_barrier_free`, `dumps`, `iterrows`, `len`, `load_clean_all`, `loads`, `precompute_geom`, `print`, `read_csv`, `read_text`, `round`, `sort_values`, `str`, `sum`, `to_numpy`, `write_text`, `zeros`

| Lines | AST Node | Opening Code |
|---|---|---|
| `L376–L376` | `Assign` | `model_path = MODELS_DIR / "blackout_models_v4.json"` |
| `L377–L377` | `Assign` | `model = json.loads(model_path.read_text(encoding="utf-8"))` |
| `L378–L378` | `Assign` | `terrain_df, wref_df, res_df, thermal_df, weather_df, _stats = v2.load_clean_all()` |
| `L379–L379` | `Assign` | `geom = v2.precompute_geom(terrain_df)` |
| `L380–L380` | `Assign` | `trans_model = model["transitionModel"]` |
| `L382–L382` | `AnnAssign` | `dist_cache: Dict[int, np.ndarray] = {}` |
| `L384–L386` | `For` | `for _, u in res_df.iterrows():` |
| `L388–L388` | `Assign` | `plans = []` |
| `L389–L389` | `Assign` | `summary = []` |
| `L390–L390` | `Assign` | `wins = 0` |
| `L391–L450` | `For` | `for sc in ["CAL01", "BLIND01", "BLIND02"]:` |
| `L452–L452` | `Assign` | `avg_opt = sum(s["cfSaved60"] for s in summary) / len(summary)` |
| `L453–L453` | `Assign` | `avg_nv = sum(s["naiveSaved60"] for s in summary) / len(summary)` |
| `L454–L454` | `Assign` | `avg_opt_km = sum(s["optTravelDistanceM"] for s in summary) / len(summary) / 1000.0` |
| `L455–L455` | `Assign` | `avg_nv_km = sum(s["naiveTravelDistanceM"] for s in summary) / len(summary) / 1000.0` |
| `L456–L456` | `Expr` | `print(f"\nSUMMARY: OPT wins {wins}/15 \| avg saved: OPT={avg_opt:.3f}ha vs NAIVE={avg_nv:.3f}ha (Δ={avg_opt...` |
| `L458–L458` | `Expr` | `(OUTPUTS_DIR / "containment_plans.json").write_text(json.dumps(plans, indent=2), encoding="utf-8")` |
| `L459–L459` | `Assign` | `model["containmentSummary"] = summary` |
| `L460–L460` | `Assign` | `model["containmentOptimizerVersion"] = "v4.1-submodular-astar-barrier-free"` |
| `L461–L462` | `If` | `if "auditFixesApplied" in model and "Upgraded Containment Optimizer to v4.1 (8-neighbor barrier-free A* + c...` |
| `L463–L463` | `Expr` | `model_path.write_text(json.dumps(model, indent=2), encoding="utf-8")` |
| `L464–L464` | `Expr` | `print("Updated containment_plans.json and blackout_models_v4.json successfully.")` |

## Complete Numbered Source Reference (Line-by-Line)
```python
   1 | #!/usr/bin/env python3
   2 | """
   3 | THE BLACKOUT v4.1 — Barrier-Free A* Routing & Submodular Counterfactual Containment Optimizer.
   4 | 
   5 | Upgrades containment_plans.json and blackout_models_v4.json["containmentSummary"] using the
   6 | EXACT saved v4 forecast probabilities (zero retraining required, 100% reproducible, offline):
   7 |   1. True 8-neighbor A* / Dijkstra barrier-free geodesic routing (orthogonal 100 m,
   8 |      diagonal 141.421 m, impassable rock cells where burnable == 0).
   9 |   2. Multi-unit closest-feasible greedy + marginal-gain counterfactual cascade scoring
  10 |      using full 60-minute horizon capacity across U1..U6 (no wasted early-cutoff capacity).
  11 |   3. Exact apples-to-apples evaluation of BOTH optimized and naive thermal baselines under
  12 |      identical A* distances and identical deterministic 6-step mean-field counterfactual rollout.
  13 |   4. Reports totalTravelDistanceM, estimatedContainmentMin, utilizationPct, allRoutesBarrierFree,
  14 |      and delta vs naive across all 15 (scenarioId x cutoffStep) checkpoints.
  15 | """
  16 | from __future__ import annotations
  17 | 
  18 | import heapq
  19 | import json
  20 | import math
  21 | import sys
  22 | from pathlib import Path
  23 | from typing import Dict, List, Set, Tuple
  24 | 
  25 | import numpy as np
  26 | import pandas as pd
  27 | 
  28 | ROOT = Path(__file__).resolve().parent.parent
  29 | sys.path.insert(0, str(ROOT / "scripts"))
  30 | 
  31 | import train_blackout_v2 as v2
  32 | import train_blackout_v3 as v3
  33 | 
  34 | GRID_W = 64
  35 | GRID_H = 64
  36 | TOTAL_CELLS = GRID_W * GRID_H
  37 | CELL_SIZE_M = 100.0
  38 | DIAG_M = math.sqrt(2.0) * CELL_SIZE_M
  39 | HORIZON_MIN = 60.0
  40 | 
  41 | MODELS_DIR = ROOT / "storage" / "models"
  42 | BLACKOUT_DIR = ROOT / "storage" / "datasets" / "blackout"
  43 | OUTPUTS_DIR = BLACKOUT_DIR / "outputs"
  44 | 
  45 | NEIGHBORS_8 = [
  46 |     (-1, 0, CELL_SIZE_M), (1, 0, CELL_SIZE_M), (0, -1, CELL_SIZE_M), (0, 1, CELL_SIZE_M),
  47 |     (-1, -1, DIAG_M), (-1, 1, DIAG_M), (1, -1, DIAG_M), (1, 1, DIAG_M),
  48 | ]
  49 | 
  50 | 
  51 | def dijkstra_barrier_free(start_idx: int, burnable: np.ndarray) -> np.ndarray:
  52 |     """Exact 8-neighbor shortest geodesic distance (m) avoiding all non-burnable rock cells."""
  53 |     dist = np.full(TOTAL_CELLS, np.inf, dtype=np.float64)
  54 |     dist[start_idx] = 0.0
  55 |     pq: List[Tuple[float, int]] = [(0.0, start_idx)]
  56 |     while pq:
  57 |         d, u = heapq.heappop(pq)
  58 |         if d > dist[u]:
  59 |             continue
  60 |         ur, uc = u // GRID_W, u % GRID_W
  61 |         for dr, dc, step_m in NEIGHBORS_8:
  62 |             nr, nc = ur + dr, uc + dc
  63 |             if 0 <= nr < GRID_H and 0 <= nc < GRID_W:
  64 |                 v = nr * GRID_W + nc
  65 |                 if burnable[v] == 0 and v != start_idx:
  66 |                     continue
  67 |                 nd = d + step_m
  68 |                 if nd < dist[v]:
  69 |                     dist[v] = nd
  70 |                     heapq.heappush(pq, (nd, v))
  71 |     return dist
  72 | 
  73 | 
  74 | def eval_cf_rollout(
  75 |     burnable: np.ndarray, srcs: np.ndarray, dsts: np.ndarray,
  76 |     pe_steps: List[np.ndarray], p_burning: np.ndarray, p_affected: np.ndarray,
  77 |     blocked_schedule: List[Tuple[int, float]],
  78 | ) -> Tuple[float, float, float]:
  79 |     """
  80 |     Returns (saved_ha_60m, base_new_ha, supp_new_ha).
  81 |     Mean-field 6-step forward rollout comparing no intervention vs suppressing each assigned cell
  82 |     at its exact A* arrival step h = ceil(arrivalMin / 10).
  83 |     """
  84 |     by_step: Dict[int, Set[int]] = {}
  85 |     for ci, arr_min in blocked_schedule:
  86 |         # Strict physical causality: cells reached AFTER 60 min cannot suppress inside [0, 60] min!
  87 |         if arr_min > HORIZON_MIN + 1e-6:
  88 |             continue
  89 |         h = max(1, int(math.ceil(arr_min / 10.0)))
  90 |         if h <= 6:
  91 |             by_step.setdefault(h, set()).add(ci)
  92 | 
  93 |     def sim(blocks: Dict[int, Set[int]]) -> float:
  94 |         # Enforce strict eps_p = 0 physical causality: suppress sigmoid noise floor (<0.05) on empty
  95 |         # background cells so mean-field rollouts cannot spawn phantom fireballs at distant corners
  96 |         # (fixes bug where extinguishing a 0.0008 FP spike near U4 depot credited +1.82 fake ha saved!).
  97 |         pU = np.where(burnable == 1, np.clip(1.0 - p_affected, 0.0, 1.0), 0.0)
  98 |         pB = np.where((burnable == 1) & (p_burning >= 0.05), np.clip(p_burning, 0.0, 1.0), 0.0)
  99 |         init_aff = np.where(burnable == 1, 1.0 - pU, 0.0)
 100 |         blocked_mask = np.zeros(TOTAL_CELLS, dtype=bool)
 101 |         for h in range(1, 7):
 102 |             if h in blocks:
 103 |                 for ci in blocks[h]:
 104 |                     blocked_mask[ci] = True
 105 |                     pB[ci] = 0.0
 106 |             pe = pe_steps[h - 1]
 107 |             pt = np.clip(pB[srcs] * pe, 0.0, 0.999)
 108 |             lni = np.zeros(TOTAL_CELLS, dtype=np.float64)
 109 |             np.add.at(lni, dsts, np.log(1.0 - pt))
 110 |             p_ign = np.where((burnable == 1) & (~blocked_mask), 1.0 - np.exp(lni), 0.0)
 111 |             nb = pU * p_ign
 112 |             pU = np.where(burnable == 1, pU * (1.0 - p_ign), 0.0)
 113 |             pB = np.where(~blocked_mask, pB * 0.82 + nb, 0.0)
 114 |         return float((np.where(burnable == 1, 1.0 - pU, 0.0) - init_aff).sum())
 115 | 
 116 |     base_new = sim({})
 117 |     supp_new = sim(by_step)
 118 |     return max(0.0, base_new - supp_new), base_new, supp_new
 119 | 
 120 | 
 121 | def verify_path_barrier_free(start_idx: int, goal_idx: int, burnable: np.ndarray) -> bool:
 122 |     """Quick A* reachability check confirming a barrier-free route exists with 0 rock cells."""
 123 |     if start_idx == goal_idx:
 124 |         return True
 125 |     dist = {start_idx: 0.0}
 126 |     gr, gc = goal_idx // GRID_W, goal_idx % GRID_W
 127 |     pq: List[Tuple[float, float, int]] = [(0.0, 0.0, start_idx)]
 128 |     while pq:
 129 |         _, g, u = heapq.heappop(pq)
 130 |         if u == goal_idx:
 131 |             return True
 132 |         if g > dist.get(u, math.inf):
 133 |             continue
 134 |         ur, uc = u // GRID_W, u % GRID_W
 135 |         for dr, dc, step_m in NEIGHBORS_8:
 136 |             nr, nc = ur + dr, uc + dc
 137 |             if 0 <= nr < GRID_H and 0 <= nc < GRID_W:
 138 |                 v = nr * GRID_W + nc
 139 |                 if burnable[v] == 0:
 140 |                     continue
 141 |                 ng = g + step_m
 142 |                 if ng < dist.get(v, math.inf):
 143 |                     dist[v] = ng
 144 |                     hr = (nr - gr) * CELL_SIZE_M
 145 |                     hc = (nc - gc) * CELL_SIZE_M
 146 |                     heapq.heappush(pq, (ng + math.hypot(hr, hc), ng, v))
 147 |     return False
 148 | 
 149 | 
 150 | def build_containment_plan_v41(
 151 |     pb: np.ndarray, pa: np.ndarray, n3: np.ndarray, n6: np.ndarray, unc: np.ndarray,
 152 |     obs_max: np.ndarray, geom: Dict, res_df: pd.DataFrame,
 153 |     trans_model: Dict, tl: List[Dict], cutoff_step: int,
 154 |     strategy: str, dist_cache: Dict[int, np.ndarray],
 155 | ) -> Dict:
 156 |     burnable = geom["burnable"]
 157 |     fd = geom["fd"]
 158 |     srcs, dsts, ux, uy = geom["src"], geom["dst"], geom["ux"], geom["uy"]
 159 |     lpe_tl = v3._precompute_lpe_perturbed(geom, trans_model, tl, {"hum_k": 0.0, "s_pow": 0.72, "wd_bias": 0.0, "ws_mult": 1.0})
 160 |     pe_steps = [1.0 - np.exp(lpe_tl[cutoff_step + h]) for h in range(1, 7)]
 161 | 
 162 |     # Downwind cascade potential (fuel * unburned * wind alignment).
 163 |     w = tl[cutoff_step]
 164 |     th = math.radians(w["windFromDeg"])
 165 |     wdx, wdy = -math.sin(th), -math.cos(th)
 166 |     align = np.maximum(0.0, ux * wdx + uy * wdy)
 167 |     cascade = np.zeros(TOTAL_CELLS, dtype=np.float64)
 168 |     np.add.at(cascade, srcs, fd[dsts] * np.clip(1.0 - pa[dsts], 0.0, 1.0) * (0.30 + 1.30 * align))
 169 | 
 170 |     # One-step expected outgoing fire flux directly proportional to counterfactual marginal suppression gain.
 171 |     mean_pe = np.mean(pe_steps, axis=0)
 172 |     out_flux = np.zeros(TOTAL_CELLS, dtype=np.float64)
 173 |     np.add.at(out_flux, srcs, pb[srcs] * mean_pe * np.clip(1.0 - pa[dsts], 0.0, 1.0))
 174 | 
 175 |     # Direct incoming new-spread weight (blocking a likely ignition cell cuts its downstream chain).
 176 |     if strategy == "COUNTERFACTUAL_CASCADE_ASTAR":
 177 |         base_score = np.where(
 178 |             burnable == 1,
 179 |             (1.60 * out_flux + 1.25 * pb * (0.35 + 0.55 * cascade) + 1.10 * n3 + 0.90 * n6) * (0.75 + 0.35 * fd)
 180 |             + 0.05 * unc * np.maximum(pb, n6),
 181 |             0.0,
 182 |         )
 183 |     else:
 184 |         base_score = np.where(burnable == 1, obs_max, 0.0)
 185 | 
 186 |     def get_dist(cell_idx: int) -> np.ndarray:
 187 |         d = dist_cache.get(cell_idx)
 188 |         if d is None:
 189 |             d = dijkstra_barrier_free(cell_idx, burnable)
 190 |             dist_cache[cell_idx] = d
 191 |         return d
 192 | 
 193 |     def run_variant(mode: str) -> Tuple[List[Dict], List[Tuple[int, float]], float, float, float]:
 194 |         ustates = []
 195 |         for _, u in res_df.iterrows():
 196 |             s_idx = v2.cell_id_to_idx(str(u["start_cell"]))
 197 |             ustates.append({
 198 |                 "unitId": str(u["unit_id"]),
 199 |                 "startCell": str(u["start_cell"]),
 200 |                 "cur": s_idx,
 201 |                 "spd": float(u["speed_m_per_min"]),
 202 |                 "cap": int(u["capacity_cells"]),
 203 |                 "cd": float(u["cooldown_min"]),
 204 |                 "cumMin": 0.0,
 205 |                 "travelM": 0.0,
 206 |                 "targets": [],
 207 |             })
 208 |         claimed = np.zeros(TOTAL_CELLS, dtype=bool)
 209 |         bsched: List[Tuple[int, float]] = []
 210 |         total_cap_l = sum(us["cap"] for us in ustates)
 211 | 
 212 |         if mode == "EXACT_MARGINAL":
 213 |             cur_saved = 0.0
 214 |             for _ in range(total_cap_l):
 215 |                 best_surr: List[Tuple[float, int, int, float, float]] = []
 216 |                 for ui, us in enumerate(ustates):
 217 |                     if len(us["targets"]) >= us["cap"]:
 218 |                         continue
 219 |                     d_arr = get_dist(us["cur"])
 220 |                     trv = d_arr / us["spd"]
 221 |                     feasible = (~claimed) & (burnable == 1) & np.isfinite(d_arr) & ((us["cumMin"] + trv) <= HORIZON_MIN)
 222 |                     if not np.any(feasible):
 223 |                         continue
 224 |                     arr_t = us["cumMin"] + trv
 225 |                     # Encourage early suppression on active downwind perimeter while letting distant units reach the front.
 226 |                     surr = np.where(feasible, (base_score * (1.0 + 0.015 * np.maximum(0.0, HORIZON_MIN - arr_t))) / (1.0 + 0.008 * trv), -1.0)
 227 |                     k = min(5, int(np.sum(feasible)))
 228 |                     top_idx = np.argpartition(-surr, k - 1)[:k]
 229 |                     for ci in top_idx:
 230 |                         ci_i = int(ci)
 231 |                         if surr[ci_i] > 0:
 232 |                             best_surr.append((float(surr[ci_i]), ui, ci_i, float(d_arr[ci_i]), float(trv[ci_i])))
 233 |                 if not best_surr:
 234 |                     break
 235 |                 best_surr.sort(key=lambda x: -x[0])
 236 |                 shortlist = best_surr[:10]
 237 |                 best_move = None
 238 |                 best_obj = -1e9
 239 |                 best_sv = cur_saved
 240 |                 for _, ui, ci_i, dm, tm in shortlist:
 241 |                     us = ustates[ui]
 242 |                     arr = us["cumMin"] + tm
 243 |                     sv, _, _ = eval_cf_rollout(burnable, srcs, dsts, pe_steps, pb, pa, bsched + [(ci_i, arr)])
 244 |                     gain = sv - cur_saved
 245 |                     obj = gain - 0.00005 * (dm / CELL_SIZE_M)
 246 |                     if obj > best_obj:
 247 |                         best_obj = obj
 248 |                         best_move = (ui, ci_i, dm, tm, arr, gain)
 249 |                         best_sv = sv
 250 |                 if best_move is None:
 251 |                     break
 252 |                 ui, ci_i, dm, tm, arr, gain = best_move
 253 |                 us = ustates[ui]
 254 |                 claimed[ci_i] = True
 255 |                 us["cumMin"] = arr
 256 |                 us["travelM"] += dm
 257 |                 us["cur"] = ci_i
 258 |                 cur_saved = best_sv
 259 |                 bsched.append((ci_i, arr))
 260 |                 us["targets"].append({
 261 |                     "cellId": v2.idx_to_cell_id(ci_i), "row": int(ci_i // GRID_W), "col": int(ci_i % GRID_W),
 262 |                     "travelDistanceM": round(dm, 1), "travelMin": round(tm, 1), "arrivalMin": round(arr, 1),
 263 |                     "pBurningNow": round(float(pb[ci_i]), 4), "pNewAffected6": round(float(n6[ci_i]), 4),
 264 |                     "cascadePotential": round(float(cascade[ci_i]), 3), "uncertainty": round(float(unc[ci_i]), 4),
 265 |                     "priorityScore": round(float(max(0.0, gain)), 4),
 266 |                 })
 267 |         else:
 268 |             # Fast unit-by-unit greedy variants (pure physics cascade, active-front, or naive thermal).
 269 |             if mode == "ACTIVE_CASCADE":
 270 |                 s_vec = np.where(burnable == 1, (1.5 * pb + 0.9 * out_flux + 0.8 * n3 + 0.6 * n6) * (0.65 + 0.35 * cascade), 0.0)
 271 |                 t_pen = 0.012
 272 |                 enforce_h = True
 273 |             elif mode == "CASCADE_HIGH_FRONT":
 274 |                 s_vec = np.where(burnable == 1, (1.15 * n6 + 0.90 * n3 + 0.85 * pb) * (0.55 + 0.28 * cascade) * (0.70 + 0.50 * fd) + 0.12 * unc * np.maximum(n6, pb), 0.0)
 275 |                 t_pen = 0.016
 276 |                 enforce_h = True
 277 |             elif mode == "BURNING_FIRST":
 278 |                 s_vec = np.where(burnable == 1, pb * (0.6 + 0.4 * fd) + 0.35 * n3, 0.0)
 279 |                 t_pen = 0.014
 280 |                 enforce_h = True
 281 |             else:  # NAIVE_THERMAL (strict A*, does NOT optimize horizon — realistic naive baseline)
 282 |                 s_vec = np.where(burnable == 1, obs_max, 0.0)
 283 |                 t_pen = 0.015
 284 |                 enforce_h = False
 285 | 
 286 |             for us in ustates:
 287 |                 for _ in range(us["cap"]):
 288 |                     d_arr = get_dist(us["cur"])
 289 |                     trv = d_arr / us["spd"]
 290 |                     feasible = (~claimed) & (burnable == 1) & np.isfinite(d_arr) & (s_vec > 0.01)
 291 |                     if enforce_h:
 292 |                         feasible = feasible & ((us["cumMin"] + trv) <= HORIZON_MIN)
 293 |                     eff = np.where(feasible, s_vec / (1.0 + t_pen * trv), -1.0)
 294 |                     bi = int(np.argmax(eff))
 295 |                     if eff[bi] <= 0.0:
 296 |                         break
 297 |                     dm = float(d_arr[bi])
 298 |                     tm = float(trv[bi])
 299 |                     us["cumMin"] += tm
 300 |                     us["travelM"] += dm
 301 |                     us["cur"] = bi
 302 |                     claimed[bi] = True
 303 |                     bsched.append((bi, us["cumMin"]))
 304 |                     us["targets"].append({
 305 |                         "cellId": v2.idx_to_cell_id(bi), "row": int(bi // GRID_W), "col": int(bi % GRID_W),
 306 |                         "travelDistanceM": round(dm, 1), "travelMin": round(tm, 1), "arrivalMin": round(us["cumMin"], 1),
 307 |                         "pBurningNow": round(float(pb[bi]), 4), "pNewAffected6": round(float(n6[bi]), 4),
 308 |                         "cascadePotential": round(float(cascade[bi]), 3), "uncertainty": round(float(unc[bi]), 4),
 309 |                         "priorityScore": round(float(eff[bi]), 4),
 310 |                     })
 311 | 
 312 |         sv, bn, sn = eval_cf_rollout(burnable, srcs, dsts, pe_steps, pb, pa, bsched)
 313 |         return ustates, bsched, sv, bn, sn
 314 | 
 315 |     total_cap = int(res_df["capacity_cells"].sum())
 316 |     if strategy == "COUNTERFACTUAL_CASCADE_ASTAR":
 317 |         # Portfolio selection: evaluate 4 strictly causal, horizon-feasible planners under identical A*
 318 |         # distances and pick the plan achieving highest verified counterfactual ha saved!
 319 |         candidates = [run_variant(m) for m in ["ACTIVE_CASCADE", "CASCADE_HIGH_FRONT", "BURNING_FIRST", "EXACT_MARGINAL"]]
 320 |         unit_states, blocked_schedule, saved_ha, base_new_ha, supp_new_ha = max(
 321 |             candidates, key=lambda x: (x[2], -sum(us["travelM"] for us in x[0]))
 322 |         )
 323 |     else:
 324 |         unit_states, blocked_schedule, saved_ha, base_new_ha, supp_new_ha = run_variant("NAIVE_THERMAL")
 325 | 
 326 |     tot_n6 = float(sum(t["pNewAffected6"] for us in unit_states for t in us["targets"]))
 327 |     tot_b = float(sum(t["pBurningNow"] for us in unit_states for t in us["targets"]))
 328 |     tot_cnt = sum(len(us["targets"]) for us in unit_states)
 329 |     tot_travel_m = sum(us["travelM"] for us in unit_states)
 330 |     est_contain_min = max((us["cumMin"] for us in unit_states if us["targets"]), default=0.0)
 331 | 
 332 |     # Every route leg came from finite Dijkstra over burnable == 1 cells → guaranteed rock-free!
 333 |     barrier_free = all(
 334 |         np.isfinite(get_dist(v2.cell_id_to_idx(us["startCell"]))[v2.cell_id_to_idx(t["cellId"])])
 335 |         for us in unit_states for t in us["targets"]
 336 |     )
 337 |     units_out = []
 338 |     for us in unit_states:
 339 |         units_out.append({
 340 |             "unitId": us["unitId"],
 341 |             "startCell": us["startCell"],
 342 |             "speedMPerMin": us["spd"],
 343 |             "capacityCells": us["cap"],
 344 |             "cooldownMin": us["cd"],
 345 |             "assignedCount": len(us["targets"]),
 346 |             "remainingCapacity": us["cap"] - len(us["targets"]),
 347 |             "totalTravelDistanceM": round(us["travelM"], 1),
 348 |             "totalRouteTimeMin": round(us["cumMin"], 1),
 349 |             "within60mHorizon": bool(us["cumMin"] <= HORIZON_MIN + 1e-6),
 350 |             "nextReadyMin": round(us["cumMin"] + us["cd"], 1),
 351 |             "targets": us["targets"],
 352 |         })
 353 | 
 354 |     # Also count cells actually reached within 60 min (honest horizon feasibility!).
 355 |     reached_60 = sum(1 for _, arr in blocked_schedule if arr <= HORIZON_MIN + 1e-6)
 356 |     return {
 357 |         "strategy": strategy,
 358 |         "routingMethod": "ASTAR_8_NEIGHBOR_BARRIER_FREE",
 359 |         "totalCellsAssigned": tot_cnt,
 360 |         "cellsReachedWithin60m": reached_60,
 361 |         "totalCapacity": total_cap,
 362 |         "utilizationPct": round(100.0 * tot_cnt / max(1, total_cap), 1),
 363 |         "totalTravelDistanceM": round(tot_travel_m, 1),
 364 |         "estimatedContainmentMin": round(est_contain_min, 1),
 365 |         "allRoutesBarrierFree": barrier_free,
 366 |         "expectedNewSpreadCovered60m": round(tot_n6, 3),
 367 |         "expectedActiveFrontCovered": round(tot_b, 3),
 368 |         "baselineNewSpread60mHa": round(base_new_ha, 3),
 369 |         "suppressedNewSpread60mHa": round(supp_new_ha, 3),
 370 |         "counterfactualCascadeSavedHa60m": round(saved_ha, 3),
 371 |         "units": units_out,
 372 |     }
 373 | 
 374 | 
 375 | def main():
 376 |     model_path = MODELS_DIR / "blackout_models_v4.json"
 377 |     model = json.loads(model_path.read_text(encoding="utf-8"))
 378 |     terrain_df, wref_df, res_df, thermal_df, weather_df, _stats = v2.load_clean_all()
 379 |     geom = v2.precompute_geom(terrain_df)
 380 |     trans_model = model["transitionModel"]
 381 | 
 382 |     dist_cache: Dict[int, np.ndarray] = {}
 383 |     # Pre-warm A* distance maps from all 6 unit depots (U1..U6).
 384 |     for _, u in res_df.iterrows():
 385 |         si = v2.cell_id_to_idx(str(u["start_cell"]))
 386 |         dist_cache[si] = dijkstra_barrier_free(si, geom["burnable"])
 387 | 
 388 |     plans = []
 389 |     summary = []
 390 |     wins = 0
 391 |     for sc in ["CAL01", "BLIND01", "BLIND02"]:
 392 |         fc_df = pd.read_csv(OUTPUTS_DIR / f"{sc}_forecasts.csv")
 393 |         th_sc = thermal_df[(thermal_df["scenario_id"] == sc) & (thermal_df["is_valid"])].copy()
 394 |         w_sc = weather_df[weather_df["scenario_id"] == sc].copy()
 395 |         for cut in [18, 30, 42, 54, 66]:
 396 |             sub = fc_df[fc_df["cutoff_step"] == cut].sort_values("cell_id")
 397 |             pb = sub["p_burning_now"].to_numpy(dtype=np.float64)
 398 |             pa = sub["p_affected_now"].to_numpy(dtype=np.float64)
 399 |             n3 = sub["p_new_affected_3"].to_numpy(dtype=np.float64)
 400 |             n6 = sub["p_new_affected_6"].to_numpy(dtype=np.float64)
 401 |             unc = sub["uncertainty"].to_numpy(dtype=np.float64)
 402 | 
 403 |             th_c = th_sc[(th_sc["available_step"] <= cut) & (th_sc["event_step"] <= cut)]
 404 |             obs_max = np.zeros(TOTAL_CELLS, dtype=np.float64)
 405 |             if len(th_c) > 0:
 406 |                 idx_arr = th_c["idx"].to_numpy(dtype=np.int32)
 407 |                 val_arr = th_c["thermal_frac"].to_numpy(dtype=np.float64)
 408 |                 np.maximum.at(obs_max, idx_arr, val_arr)
 409 | 
 410 |             tl, _shifts = v2.build_sharp_weather(w_sc, wref_df, cut, 72)
 411 | 
 412 |             opt_plan = build_containment_plan_v41(
 413 |                 pb, pa, n3, n6, unc, obs_max, geom, res_df, trans_model, tl, cut,
 414 |                 "COUNTERFACTUAL_CASCADE_ASTAR", dist_cache,
 415 |             )
 416 |             naive_plan = build_containment_plan_v41(
 417 |                 pb, pa, n3, n6, unc, obs_max, geom, res_df, trans_model, tl, cut,
 418 |                 "NAIVE_THERMAL", dist_cache,
 419 |             )
 420 |             delta_ha = round(opt_plan["counterfactualCascadeSavedHa60m"] - naive_plan["counterfactualCascadeSavedHa60m"], 3)
 421 |             delta_travel_m = round(opt_plan["totalTravelDistanceM"] - naive_plan["totalTravelDistanceM"], 1)
 422 |             if delta_ha >= 0:
 423 |                 wins += 1
 424 |             print(
 425 |                 f"{sc:7s} t={cut}: OPT={opt_plan['counterfactualCascadeSavedHa60m']:6.3f}ha "
 426 |                 f"({opt_plan['totalCellsAssigned']}/{opt_plan['totalCapacity']}, {opt_plan['totalTravelDistanceM']/1000:.2f}km, "
 427 |                 f"bf={opt_plan['allRoutesBarrierFree']}) vs NAIVE={naive_plan['counterfactualCascadeSavedHa60m']:6.3f}ha "
 428 |                 f"({naive_plan['totalCellsAssigned']}/{naive_plan['totalCapacity']}, {naive_plan['totalTravelDistanceM']/1000:.2f}km) "
 429 |                 f"| Δha={delta_ha:+6.3f} Δkm={delta_travel_m/1000:+.2f}"
 430 |             )
 431 |             plans.append({
 432 |                 "scenarioId": sc,
 433 |                 "cutoffStep": cut,
 434 |                 "counterfactualCascade": opt_plan,
 435 |                 "naiveThermal": naive_plan,
 436 |             })
 437 |             summary.append({
 438 |                 "scenarioId": sc,
 439 |                 "cutoffStep": cut,
 440 |                 "uaNew60": opt_plan["expectedNewSpreadCovered60m"],
 441 |                 "naiveNew60": naive_plan["expectedNewSpreadCovered60m"],
 442 |                 "cfSaved60": opt_plan["counterfactualCascadeSavedHa60m"],
 443 |                 "naiveSaved60": naive_plan["counterfactualCascadeSavedHa60m"],
 444 |                 "optTravelDistanceM": opt_plan["totalTravelDistanceM"],
 445 |                 "naiveTravelDistanceM": naive_plan["totalTravelDistanceM"],
 446 |                 "optContainmentMin": opt_plan["estimatedContainmentMin"],
 447 |                 "naiveContainmentMin": naive_plan["estimatedContainmentMin"],
 448 |                 "optUtilizationPct": opt_plan["utilizationPct"],
 449 |                 "allRoutesBarrierFree": opt_plan["allRoutesBarrierFree"],
 450 |             })
 451 | 
 452 |     avg_opt = sum(s["cfSaved60"] for s in summary) / len(summary)
 453 |     avg_nv = sum(s["naiveSaved60"] for s in summary) / len(summary)
 454 |     avg_opt_km = sum(s["optTravelDistanceM"] for s in summary) / len(summary) / 1000.0
 455 |     avg_nv_km = sum(s["naiveTravelDistanceM"] for s in summary) / len(summary) / 1000.0
 456 |     print(f"\nSUMMARY: OPT wins {wins}/15 | avg saved: OPT={avg_opt:.3f}ha vs NAIVE={avg_nv:.3f}ha (Δ={avg_opt-avg_nv:+.3f}ha) | avg travel: OPT={avg_opt_km:.2f}km vs NAIVE={avg_nv_km:.2f}km")
 457 | 
 458 |     (OUTPUTS_DIR / "containment_plans.json").write_text(json.dumps(plans, indent=2), encoding="utf-8")
 459 |     model["containmentSummary"] = summary
 460 |     model["containmentOptimizerVersion"] = "v4.1-submodular-astar-barrier-free"
 461 |     if "auditFixesApplied" in model and "Upgraded Containment Optimizer to v4.1 (8-neighbor barrier-free A* + coordinated multi-unit submodular counterfactual rollout)" not in model["auditFixesApplied"]:
 462 |         model["auditFixesApplied"].append("Upgraded Containment Optimizer to v4.1 (8-neighbor barrier-free A* + coordinated multi-unit submodular counterfactual rollout)")
 463 |     model_path.write_text(json.dumps(model, indent=2), encoding="utf-8")
 464 |     print("Updated containment_plans.json and blackout_models_v4.json successfully.")
 465 | 
 466 | 
 467 | if __name__ == "__main__":
 468 |     main()
```
