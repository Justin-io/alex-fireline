# 08 — THE BLACKOUT ML Pipeline v1 → v4 (Architecture & Line-by-Line Guide)

Pure NumPy/Pandas offline training pipeline (zero `scipy`/`sklearn`/`torch` dependencies; verified Python `3.13.5`, `numpy 2.2.4`, `pandas 2.2.3`). Every version emits a self-contained JSON artifact consumed by the offline TypeScript runtime.

| Version | Script | LOC | Symbols | Artifact | Train Time | Primary Upgrade |
|---|---|---:|---:|---|---:|---|
| v1 | [`train_blackout_models.py`](../scripts/train_blackout_models.py) | 1,763 | 31 | [`blackout_models_v1.json`](../storage/models/blackout_models_v1.json) | `106.38s` | Causal HMM (`k=4`), empirical 10-bin likelihoods, LR+MLP transition |
| v2 | [`train_blackout_v2.py`](../scripts/train_blackout_v2.py) | 1,839 | 43 | [`blackout_models_v2.json`](../storage/models/blackout_models_v2.json) | `439.35s` | Sharp weather, Spike-and-Slab EM, 3-hyp EnKF CA (`eps_p=0`), GBDT+MLP+LR |
| v3 | [`train_blackout_v3.py`](../scripts/train_blackout_v3.py) | 1,062 | 11 | [`blackout_models_v3.json`](../storage/models/blackout_models_v3.json) | `452.59s` | Soft-CA inverse cal, Dawid-Skene EM, 5-hyp wind-perturbed EnKF, STACI, PSI |
| v4 | [`train_blackout_v4.py`](../scripts/train_blackout_v4.py) | 989 | 9 | [`blackout_models_v4.json`](../storage/models/blackout_models_v4.json) | `356.18s` | Double-nested LOCO-CV, uniform logit pool, coherent CRPS/FSS/Murphy, spectral DS, 60m CF containment |

Full AST symbol-by-symbol mirrors:
- [`scripts__train_blackout_models.py.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/scripts__train_blackout_models.py.md)
- [`scripts__train_blackout_v2.py.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/scripts__train_blackout_v2.py.md)
- [`scripts__train_blackout_v3.py.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/scripts__train_blackout_v3.py.md)
- [`scripts__train_blackout_v4.py.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/scripts__train_blackout_v4.py.md)

## 1. End-to-End v4 Pipeline Architecture

```mermaid
flowchart LR
  CSV["Raw CSVs (terrain, weather, packets, transitions)"] --> HYG["load_clean_all (v2 L576)"]
  HYG --> TRN["Transition Ensemble (LR+MLP+GBDT, grouped scenario_id)"]
  HYG --> OBS["Spike-and-Slab EM Obs Model (v2 L823..920)"]
  HYG --> INV["Soft-CA Inverse Cal (v3 L197)"]
  HYG --> DS["Spectral Dawid-Skene EM (v4 L66)"]
  TRN & OBS & INV --> BND["5-Hyp Wind-Perturbed EnKF CA (80 train / 36 runtime particles)"]
  BND --> META["45-Feature Spatial Meta-Ensemble (Nested LOCO-CV)"]
  BND --> CRPS["Coherent Particle-Sum Bands & CRPS (v4 L253)"]
  META --> EVAL["Murphy BSS, FSS 100..700m, STACI Conformal, PSI OOD"]
  META & BND --> OPT["60m Horizon Counterfactual Containment (v4 L477..519)"]
```

## 2. Stage 1 — Edge Transition Ensemble (Shared v2–v4)

- Split: grouped strictly by `scenario_id` on `historical_transitions.csv` (`12,000` unique rows → `train=9,024, val=1,485, test=1,491`).
- 12 engineered features (`v4.transitionModel.featureNames`):
  `fuel_density, moisture, fuel_x_dry, slope_deg, slope_pos, wind_toward_ms, wind_pos, wind_sq_pos, is_diagonal, wind_x_slope, dry_x_wind_pos, moisture_missing`.
- Convex blend weights (`winner = convex_ensemble_v2`): `logistic: 0.1239`, `mlp: 0.7332`, `gbdt: 0.1429`.
- Top drivers by logistic `|weight|` and GBDT gain:
  `wind_toward_ms` (`w=0.8839, gain=1153.8`), `slope_deg` (`w=0.7792, gain=1139.8`), `fuel_density` (`w=0.7285, gain=1094.0`), `moisture` (`w=-0.5404, gain=1119.6`), `dry_x_wind_pos` (`w=0.2899, gain=1170.8`), `fuel_x_dry` (`w=0.1422, gain=3872.3` — highest nonlinear interaction gain).
- Held-out test metrics:

| Model | ROC-AUC | PR-AUC | LogLoss | Brier | ECE | F1 | IoU |
|---|---:|---:|---:|---:|---:|---:|---:|
| Naive Base Rate | 0.50000 | 0.20133 | 0.50121 | 0.16034 | 0.00450 | 0.33408 | 0.20054 |
| Logistic L2 | 0.84395 | 0.61574 | 0.36328 | 0.11347 | 0.01395 | 0.58876 | 0.41719 |
| 2-Layer MLP | 0.84394 | 0.61890 | 0.36318 | 0.11346 | 0.02140 | 0.57778 | 0.40625 |
| GBDT | 0.84216 | 0.61232 | 0.36528 | 0.11397 | 0.02005 | 0.58806 | 0.41649 |
| **Ensemble v2** | **0.84453** | **0.61957** | **0.36268** | **0.11326** | 0.01910 | 0.57975 | 0.40820 |

## 3. Stage 2 — Spike-and-Slab Observation Model

- Function map: `train_blackout_v2.py` [`L808:_trunc_norm_pdf`](../scripts/train_blackout_v2.py#L808), [`L817:spike_slab_pdf`](../scripts/train_blackout_v2.py#L817), [`L823:fit_spike_slab_1d`](../scripts/train_blackout_v2.py#L823), [`L845:fit_observation_v2`](../scripts/train_blackout_v2.py#L845), [`L920:eval_obs_v2_loco`](../scripts/train_blackout_v2.py#L920).
- 3 latent cell states $s \in \{\text{unburned}, \text{burned}, \text{burning}\}$ emit readings on $[0, 1]$:
  $$p(x \mid s) = (1 - \varepsilon_s)\,\mathcal{N}_{[0,1]}(x; \mu_s, \sigma_s^2) + \varepsilon_s\,\text{Uniform}(x; a_s, b_s)$$
- Discretized into `40` log-likelihood LUT bins (`logLik40[3][40]`) per sensor for fast O(1) runtime Bayes updates.
- LOCO-CV (`n=2,277`, `positives=168`):
  - **Spike-and-Slab Bayes**: `ROC=0.91316`, `PR=0.46517`, `LL=0.14897`, `Brier=0.04645`, `ECE=0.02089`, `F1=0.59127` (`recall=0.8869`).
  - **Raw thermal reading**: `ROC=0.91967`, `LL=0.37643`, `Brier=0.10885`, `ECE=0.20271` (severe miscalibration under false-alarm spikes).
  - Improvement over v1 10-bin histogram (`LL=0.1524`): `-0.00343` LL, smooth tail extrapolation.

## 4. Stage 3 — Soft-CA Inverse Calibration & 5-Hypothesis EnKF CA

- `train_blackout_v3.py` [`L197:inverse_calibrate_ca_params`](../scripts/train_blackout_v3.py#L197): grid/coordinate fit against `CAL01` yielded `s_pow=0.52, p_out=0.16, wind_mult=1.31, hum_k=0.0, loss=0.43635`.
- 5 structural/wind-perturbed hypotheses (`v4.enkfConfig`, `gain=0.30`, `particlesTrain=80`, `particlesRuntime=36`):

| ID | Burnout Mode | Param | `s_pow` | `hum_k` | `wd_bias (°)` | `ws_mult` |
|---|---|---:|---:|---:|---:|---:|
| `H1_fixed6_nom` | `fixed` | 6 | 0.80 | 0.000 | 0.0 | 1.00 |
| `H2_fixed5_fast` | `fixed` | 5 | 0.88 | 0.001 | -4.0 | 1.05 |
| `H3_geom_inv` | `geom` | 0.16 | 1.00 | 0.002 | +4.0 | 0.96 |
| `H4_fixed6_right` | `fixed` | 6 | 0.82 | 0.002 | +6.0 | 1.04 |
| `H5_geom16_left` | `geom` | 0.16 | 0.96 | 0.001 | -6.0 | 0.98 |

- Critical Bayesian invariant in `_localized_adjust` (`v2 L1108`, `v3 L297`, `v4 L271`): **strict zero spontaneous ignition** (`eps_p = 0`). Particles only assimilate burning-state log-likelihoods on reachable burning/adjacent cells; FP spikes cannot teleport fire across the grid.
- Sharp weather reconstruction (`v2 L946:build_sharp_weather`): detects step-function wind shifts using circular median/dispersion (`v2 L241, L250`) rather than oversmoothing across 75°–151° shifts.

## 5. Stage 4 — Spectral Dawid-Skene EM (`v4 L66:fit_spectral_dawid_skene`)

- Multi-source packets grouped by `(cell_id, event_step)` (`760` multi-source groups on `CAL01`).
- Builds pairwise signed agreement covariance matrix, extracts leading eigenvector sign (fixing power-iteration symmetry traps; exact Jacobi eigensolver mirrored in TS adapter), initializes per-sensor confusion matrices, runs EM to recover `(tpr, fpr, youdenJ, balancedAcc, trust, inverted)`.
- Verified benchmarks (`v4.dawidSkeneBenchmark`):
  - **Clean**: `rogues=[]`; `DRONE_B=0.9797`, `GROUND_A=0.9679`, `DRONE_A=0.9102`, `SAT_A=0.6422`.
  - **1-Rogue (inverted `DRONE_B`)**: `rogues=['DRONE_B']` (`J=-0.5681, trust=0.02`); clean sensors unchanged (`0.9256–0.9700`).
  - **2-Rogue 50% (inverted `DRONE_B` & `SAT_A`)**: `rogues=['DRONE_B','SAT_A']` (`DRONE_B J=-0.5679, trust=0.02`; `SAT_A J=-0.2104, trust=0.02`); clean sensors `DRONE_A=0.9286`, `GROUND_A=0.9439`.

## 6. Stage 5 — 45-Feature Spatial Meta-Ensemble & Double-Nested LOCO-CV

Exact `v4.metaHeads.featureNames` (45 features):
- EnKF logits & probs (8): `logit_ens_b, logit_ens_a, logit_ens_n3, logit_ens_n6, ens_b, ens_a, ens_n3, ens_n6`
- Spread & hypothesis divergence (5): `std_b, std_a, std_n6, h1_minus_h3_b, h1_minus_h3_a`
- Assimilation deltas & physics priors (5): `assim_delta_b, assim_delta_a, assim_delta_n6, phys_b, phys_a`
- Spatial neighborhood & wind-aligned context (11): `max_nbr1_b, mean_nbr1_b, max_nbr1_a, mean_nbr1_a, mean_nbr2_b, mean_nbr2_a, upwind_b, downwind_b, upwind_a, downwind_a, nbr1_obs_ema5`
- Causal thermal memory & quality (12): `th_ema2, th_ema5, th_ema10, rec_max_3, rec_max_6, rec_cnt_hot, rec_cnt_cold, ll_burn_5, ll_aff_12, staleness, conflict, has_obs_5`
- Static/dynamic environment (4): `fuel_density, fuel_moisture, wind_speed_ms, humidity_pct`

Fixed uniform logit pool (`v4` audit fix — zero outer-fold simplex/Platt overfitting; `tempScale = {a:1.0, b:0.0}`):
`enkf: 0.18, logistic: 0.37, mlp: 0.30, gbdt: 0.15`.

### 6.1 Full Progression Table (`CAL01` 5-Cutoff LOCO-CV)

| Target | Model | LogLoss | ROC-AUC | PR-AUC | Brier | ECE | F1 | IoU |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `burning_now` | v1 HMM+Head | 0.15360 | 0.93074 | 0.42669 | 0.04839 | 0.00922 | 0.49219 | — |
| `burning_now` | v2 Super | 0.13751 | 0.94542 | 0.50576 | 0.04405 | 0.00482 | 0.54019 | 0.37004 |
| `burning_now` | v3 Super *(leaky)* | 0.13490 | 0.94795 | 0.51367 | 0.04349 | 0.00623 | 0.55083 | 0.38010 |
| `burning_now` | v4 Physics Only | 0.15465 | 0.92433 | 0.41792 | 0.04912 | 0.00629 | 0.46830 | 0.30574 |
| `burning_now` | v4 EnKF Only | 0.14532 | 0.93770 | 0.45689 | 0.04644 | 0.00514 | 0.51029 | 0.34254 |
| `burning_now` | **v4 Nested** | **0.13967** | **0.94454** | **0.47532** | **0.04498** | **0.00918** | **0.53544** | **0.36560** |
| `affected_now` | v1 HMM+Head | 0.13877 | 0.98803 | 0.97573 | 0.03928 | 0.01552 | 0.92233 | — |
| `affected_now` | v2 Super | 0.11222 | 0.99152 | 0.98351 | 0.03419 | 0.00492 | 0.93092 | 0.87077 |
| `affected_now` | v3 Super *(leaky)* | 0.10664 | 0.99238 | 0.98527 | 0.03249 | 0.00623 | 0.93292 | 0.87427 |
| `affected_now` | v4 Physics Only | 0.14176 | 0.98722 | 0.97487 | 0.04340 | 0.02018 | 0.91415 | 0.84188 |
| `affected_now` | v4 EnKF Only | 0.13181 | 0.98905 | 0.97796 | 0.04017 | 0.02004 | 0.92338 | 0.85767 |
| `affected_now` | **v4 Nested** | **0.11578** | **0.99137** | **0.98337** | **0.03517** | **0.01432** | **0.92863** | **0.86677** |
| `new_affected_3` | v1 HMM+Head | 0.12585 | 0.90661 | 0.26685 | 0.03566 | 0.00435 | 0.34783 | — |
| `new_affected_3` | v2 Super | 0.11531 | 0.92473 | 0.30122 | 0.03437 | 0.00300 | 0.36707 | 0.22479 |
| `new_affected_3` | v3 Super *(leaky)* | 0.11435 | 0.92646 | 0.30427 | 0.03421 | 0.00157 | 0.37079 | 0.22759 |
| `new_affected_3` | v4 Physics Only | 0.12626 | 0.90412 | 0.27485 | 0.03566 | 0.00657 | 0.32972 | 0.19740 |
| `new_affected_3` | v4 EnKF Only | 0.12282 | 0.91007 | 0.25727 | 0.03580 | 0.00680 | 0.34339 | 0.20728 |
| `new_affected_3` | **v4 Nested** | **0.11745** | **0.92353** | **0.26130** | **0.03521** | **0.00891** | **0.38082** | **0.23520** |
| `new_affected_6` | v1 HMM+Head | 0.18286 | 0.91362 | 0.39664 | 0.05724 | 0.01033 | 0.49514 | — |
| `new_affected_6` | v2 Super | 0.16881 | 0.92667 | 0.46621 | 0.05375 | 0.00316 | 0.52006 | 0.35141 |
| `new_affected_6` | v3 Super *(leaky)* | 0.16557 | 0.93015 | 0.49108 | 0.05291 | 0.00506 | 0.52731 | 0.35806 |
| `new_affected_6` | v4 Physics Only | 0.18448 | 0.91027 | 0.44470 | 0.05671 | 0.00828 | 0.47512 | 0.31158 |
| `new_affected_6` | v4 EnKF Only | 0.17959 | 0.91731 | 0.41416 | 0.05721 | 0.01334 | 0.48939 | 0.32397 |
| `new_affected_6` | **v4 Nested** | **0.17143** | **0.92697** | **0.44139** | **0.05504** | **0.01362** | **0.52176** | **0.35296** |

### 6.2 Skill Decomposition, Spatial FSS & Coherent Area CRPS (`v4`)

| Target | `BSS_clim` | `BSS_phys` | Murphy `(Rel / Res / Unc)` | `FSS w1 / w3 / w5 / w7` | `CRPS (ha)` | `Coh/Naive σ` |
|---|---:|---:|---|---|---:|---:|
| `burning_now` | `+0.3105` | `+0.0844` | `0.00040 / 0.02141 / 0.06869` | `0.5373 / 0.7534 / 0.8334 / 0.8816` | `18.13` | `2.75×` |
| `affected_now` | `+0.8385` | `+0.1896` | `0.00078 / 0.19292 / 0.22935` | `0.9140 / 0.9589 / 0.9714 / 0.9781` | `36.48` | `6.91×` |
| `new_affected_3` | `+0.1573` | `+0.0126` | `0.00076 / 0.00732 / 0.04399` | `0.3234 / 0.5993 / 0.7257 / 0.7963` | `30.06` | `1.84×` |
| `new_affected_6` | `+0.2707` | `+0.0295` | `0.00110 / 0.02216 / 0.07947` | `0.4906 / 0.6707 / 0.7545 / 0.8083` | `54.59` | `2.56×` |

> [!IMPORTANT]
> Independent-cell variance $\sqrt{\sum p_i(1-p_i)}$ underestimates true wildfire area spread by `1.84×–6.91×` because neighboring cells share weather/wind-shift trajectories. `v4` derives 90% area intervals directly from the coupled particle-sum trajectories (`coherentBurnBand90`, `coherentNew60Band90`).

## 7. Stage 6 — Horizon-Feasible Counterfactual Containment (`v4 L477..519`)

Evaluates all 6 units (`U1..U6`) under exact `speed_m_per_min`, `capacity_cells`, and `cooldown_min` within a strict 60-minute horizon (`within60mHorizon: true` across all 15 scenario×cutoff plans). Re-simulates downstream spread suppression via `eval_counterfactual_suppression` instead of summing raw single-cell probabilities.
- **Average saved vs naive (`v4.1` barrier-free A\*, strict `60m` causality, phantom-free rollout)**: **`13.925 ha`** vs `5.059 ha` (**`+8.866 ha`, `2.75×` better, `15/15` wins**, `allRoutesBarrierFree: true`, `avg travel: 24.82 km vs 24.09 km`). Generated by [`scripts/upgrade_containment_v4_1.py`](../scripts/upgrade_containment_v4_1.py).

## 8. Key Line Maps

- **`scripts/train_blackout_models.py`**: `L216:clean_core_reference`, `L285:clean_packets_all`, `L534:train_transition_model`, `L679:fit_observation_model`, `L786:reconstruct_weather_timeline`, `L971:run_causal_hmm_filter`, `L1305:optimize_containment_plan`, `L1400:main`.
- **`scripts/train_blackout_v2.py`**: `L349:fit_gbdt_binary`, `L465:fit_mlp_single`, `L525:optimize_convex_blend`, `L560:fit_temperature`, `L576:load_clean_all`, `L714:train_transition_v2`, `L823:fit_spike_slab_1d`, `L946:build_sharp_weather`, `L1108:_localized_adjust`, `L1178:run_mc_ca_hypothesis`, `L1267:run_multi_physics_bundle`, `L1402:build_meta_features`, `L1503:main`.
- **`scripts/train_blackout_v3.py`**: `L67:fit_unsupervised_dawid_skene`, `L197:inverse_calibrate_ca_params`, `L267:build_v3_hypotheses`, `L297:run_mc_ca_v3_hyp`, `L405:run_v3_bundle`, `L506:compute_psi_reference`, `L540:compute_spatial_conformal_quantiles`, `L597:main`.
- **`scripts/train_blackout_v4.py`**: `L66:fit_spectral_dawid_skene`, `L197:fractions_skill_score`, `L221:murphy_brier_decomposition`, `L253:ensemble_crps`, `L271:run_v4_hyp_with_totals`, `L375:run_v4_bundle`, `L477:eval_counterfactual_suppression`, `L519:optimize_containment_v4`, `L604:main`.
