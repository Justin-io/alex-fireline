# 12 — Scientific Audit & Engineering Bug Postmortems

Chronological record of every scientific, mathematical, and implementation flaw discovered across **THE BLACKOUT** `v1 → v4` audit, verified via external literature review and live quantitative ablation.

## 1. Summary Matrix

| # | Version Found | Defect | Root Cause | Fix Applied | Verified Quantitative Impact |
|---:|---|---|---|---|---|
| 1 | v1 | Inverted North/South wind vector | Used `wy = +cos(θ)` instead of meteorological FROM-angle `wy = -cos(θ)` | `wx = -sin(θ)*v, wy = -cos(θ)*v` | HMM weighted LL: `0.53857 → 0.17275` (`-0.3658`) |
| 2 | v2 | Phantom fire teleportation on FP spikes | Spontaneous ignition floor `eps_p = 0.004` inside particle assimilation | Strict Bayes `eps_p = 0.0` (only reachable states assimilate) | Cancelled run `wLL=0.497..0.717` → **`0.14775`** |
| 3 | v2 | Slow Python GBDT edge walk | Tree-walking every cell edge per particle step in pure Python | Precomputed LR+MLP edge LUT per step (`_precompute_pe_per_step`) | Wall time dropped from timeout (`>360s` partial) to full multi-hyp run |
| 4 | v3 | CV leakage in early-stopping/L2/blend/Platt | Hyperparameters, simplex weights & Platt scale peeked at outer checkpoint | **True double-nested LOCO-CV** (outer checkpoint 100% untouched) | Honest LL rose slightly (`0.1349 → 0.1397` burn; `0.1066 → 0.1158` aff) — true generalization |
| 5 | v3 | Single-fold Platt & simplex overfitting | Unregularized 1-fold calibration degraded probability skill (`BSS_phys=-0.020/-0.016`) | Fixed uniform convex logit pool `[0.18, 0.37, 0.30, 0.15]`, `temp={a:1,b:0}` | All 4 targets now **`BSS_phys > 0`** (`+0.0126..+0.1896`), CRPS cut ~30–56% |
| 6 | v3 | Under-dispersed area confidence bands | Independent-cell assumption $\sqrt{\sum p_i(1-p_i)}$ ignores spatial correlation | Coupled particle-sum distributions (`coherentBurnBand90`, `coherentNew60Band90`) + CRPS | True spread is **`1.84×–6.91×` wider** than naive independent σ |
| 7 | v4 (TS) | Power-iteration trap on symmetric 50% rogue sensors | Uniform start vector `[1,1,1,1]` lies orthogonal to sign eigenvector on symmetric 2+2 case | Exact **symmetric Jacobi eigensolver** in `universalBlackoutAdapter.ts` | `universalBlackoutAdapter.test.ts` **4/4 PASS** incl. 50% rogue separation |

## 2. Detailed Postmortems

### 2.1 Wind Coordinate Sign Inversion (v1)
- **Symptom**: Early HMM fire plumes drifted away from observed `CAL01` hotspots after step 18, pushing `weightedLogLoss = 0.53857`.
- **Diagnosis**: Planar grid defines `x_m = col × 100` (East), `y_m = row × 100` (North). Meteorological `wind_from_deg` measures bearing clockwise from North of where wind *originates*. Projecting `wy = +cos(θ)` blew wind North-South backwards.
- **Proof**: Replacing with `wx = -sin(θ)·ws`, `wy = -cos(θ)·ws` aligned plumes directly onto `CAL01` truth and cut weighted LL `3.1×` (`0.53857 → 0.17275`).

### 2.2 Spontaneous Ignition `eps_p > 0` Contamination (v2)
- **Symptom**: Background training job with `eps_p = 0.004` diverged as observation gain increased (`gain=0.35 → wLL=0.497`, `gain=0.60 → wLL=0.717`).
- **Diagnosis**: Unburned distant cells receive rare sensor FP spikes (`0.68..1.00`, ~6–12% rate). With `eps_p > 0`, Bayesian filtering gave every cell a non-zero prior of jumping into `burning`, creating fake isolated fireballs that subsequently expanded via CA propagation.
- **Fix**: Enforced strict physical causality `eps_p = 0.0` in `_localized_adjust` (`train_blackout_v2.py L1108`, `blackoutEngineV2.ts L575`). Observation updates can adjust probabilities only on physically reachable fronts.

### 2.3 Nested-CV Leakage & Simplex Overfitting (v3 → v4)
- **Why v3 numbers were optimistic**: v3 reported `burning_now LL=0.13490`, `affected_now LL=0.10664`, `new_affected_3 LL=0.11435`, `new_affected_6 LL=0.16557`, yet out-of-sample simplex fitting and Platt scaling tuned on sparse cutoff folds produced negative Brier Skill Score against the physics EnKF (`BSS_phys = -0.020 / -0.016`) on forecast horizons.
- **v4 remediation**:
  1. Outer checkpoint completely excluded from feature scaling, early-stopping, L2 selection, tree count, and calibration.
  2. Replaced tuned simplex weights with low-variance fixed convex logit pool: `{enkf: 0.18, logistic: 0.37, mlp: 0.30, gbdt: 0.15}`.
  3. Removed per-fold Platt overfitting (`tempScale = {a:1.0, b:0.0}`).
- **Verification**: Murphy (1973) reliability error dropped to `0.00040–0.00110` across all 4 targets; `BSS_phys` became strictly positive on every target:
  - `burning_now`: **`+0.0844`** (`BSS_clim = +0.3105`)
  - `affected_now`: **`+0.1896`** (`BSS_clim = +0.8385`)
  - `new_affected_3`: **`+0.0126`** (`BSS_clim = +0.1573`)
  - `new_affected_6`: **`+0.0295`** (`BSS_clim = +0.2707`)

### 2.4 Independent-Cell Variance Fallacy (v3 → v4)
- **Problem**: Summing independent Bernoulli variances $\sigma_{\text{naive}} = \sqrt{\sum_i p_i(1-p_i)}$ assumes cells ignite independently. Under shared wind-shift uncertainty, real area errors correlate positively across the entire fire perimeter.
- **Measured under-dispersion ratio (`coherent σ / naive σ`)**:
  - `burning_now`: **`2.75×`** (`CRPS = 18.13 ha`)
  - `affected_now`: **`6.91×`** (`CRPS = 36.48 ha`)
  - `new_affected_3`: **`1.84×`** (`CRPS = 30.06 ha`)
  - `new_affected_6`: **`2.56×`** (`CRPS = 54.59 ha`)
- **Fix**: `run_v4_hyp_with_totals` and TS `runHypothesis` record per-particle aggregate totals across all 5 wind-perturbed hypotheses, computing exact empirical 5th–95th percentile intervals.

### 2.5 Minor Implementation Defects Resolved
- **`train_blackout_v3.py`**: extra closing `)` syntax error on `conformalBurnBand90` and `1.96` (95% z) corrected to `1.645` (90% z).
- **`universalBlackoutAdapter.ts`**: TS2551 `psiRef.fuel_moisture` fixed to `psiRef.fuelMoisture`; Jacobi eigenvector matrix typed `const V: number[][]` (TS2322).
- **`blackoutEngineV2.ts`**: removed overlapping edit fragment inside return object.
- **`blackoutEngine.test.ts`**: aligned nested-CV assertions (`BSS_clim > 0.12` since honest `new_affected_3` is `0.1573`, `FSS > 0.50`).
- **`scripts/generate_ts_atlas.mjs`**: replaced removed TypeScript 7.0.2 JS AST exports (`ts.ScriptKind.TS`) with zero-dep brace/string/comment-aware parser.
- **EDA duplicate discrepancy**: documented that raw `terrain.csv` prints `71` fd sentinels / `134` fm NAs before dedup vs authoritative deduped `70` / `130`.

## 3. Why "Zero Error Rate" Is Physically Impossible (Bayes Irreducible Floor)

User requests asked for *"no error rate"*. Scientific grounding dictates documenting clearly why **exact 0.00% error is mathematically impossible** under partial observability:
1. **Irreducible sensor noise**: Spike-and-Slab likelihoods overlap between unburned (`μ≈0.13–0.19`) and burned (`μ≈0.20–0.26`) plus `6–12%` random false-alarm spikes (`[0.68, 1.00]`).
2. **Observation latency & blackout**: Mean arrival lag `2.59` steps (max `12` steps); ~`55%` of burnable cells can be unobserved at early cutoffs.
3. **Stochastic CA spread & wind uncertainty**: Future ignition events at `t + 30m` and `t + 60m` depend on unobserved micro-gusts and future wind shifts occurring *after* `available_step <= t`.
4. **Honest best achievable behavior**: Sharp calibration (`ECE = 0.0089–0.0143`, Murphy `Rel ≤ 0.0011`), strong ranking (`ROC 0.924–0.991`), honest spatial FSS (`0.75–0.97` at 500 m), automatic rogue suppression (`trust = 0.02`), and reliable `SEVERE_OOD` abstention/blending rather than hallucinated certainty.
