# 13 — Serialized Model Artifacts & Output Export Schemas

Complete field-level catalog of all **7** model artifacts in [`storage/models/`](../storage/models/) and all **12** generated outputs in [`storage/datasets/blackout/outputs/`](../storage/datasets/blackout/outputs/).

## 1. Model Artifacts (`storage/models/`)

| File | Bytes | Version Tag | Active Consumer |
|---|---:|---|---|
| [`blackout_models_v1.json`](../storage/models/blackout_models_v1.json) | 54,832 | `blackout-hmm-ml-v1` | `blackoutEngine.ts` (legacy/comparison) |
| [`blackout_models_v2.json`](../storage/models/blackout_models_v2.json) | 408,426 | `blackout-enkf-super-v2` | Fallback #2 in `server/blackoutService.ts` |
| [`blackout_models_v3.json`](../storage/models/blackout_models_v3.json) | 478,883 | `blackout-universal-v3` | Fallback #1 in `server/blackoutService.ts` |
| [`blackout_models_v4.json`](../storage/models/blackout_models_v4.json) | **488,297** | **`blackout-scientific-v4`** | **Primary active default** (`blackoutService.ts` + `blackoutEngineV2.ts`) |
| [`fwi_ignition_models_v1.json`](../storage/models/fwi_ignition_models_v1.json) | 1,998 | `fwi-benchmarks-v1.0.0` | Benchmark reference |
| [`ndws_spread_models_v1.json`](../storage/models/ndws_spread_models_v1.json) | 11,279 | `ndws-spread-v1.0.0` | `server/mlEngine.ts` (`/v1/ml/predict-spread`) |
| [`unknown_data_classifier_v1.json`](../storage/models/unknown_data_classifier_v1.json) | 55,518 | `unknown-data-id-v1.0.0` | `server/mlEngine.ts` (`/v1/ml/identify`) |

### 1.1 Exact Top-Level Keys of `blackout_models_v4.json` (28 keys)
- Metadata: `modelVersion, trainedAt, trainingDurationSec, seed, gridWidth, gridHeight, cellSizeM, tickMinutes, initialIgnitionCell, sources, auditFixesApplied`
- Data & Calibration: `dataHygiene, inverseCalibration, psiReference, dawidSkeneBenchmark`
- Core Models: `transitionModel, observationModel, enkfConfig, metaHeads`
- Evaluation & Uncertainty: `cal01LocoEvaluation, cal01PerCutoff, conformalSummary, areaCrpsSummary, futureExtrapolation, oodStressTests, scenarioOodChecks`
- Forecasts & Planning: `scenarioSummaries, containmentSummary`

### 1.2 Differences Across `v1 → v4` Keys
- `v1` (18 keys): `hmmConfig, calibrationHeads` (no `enkfConfig`, `metaHeads`, `inverseCalibration`, `psiReference`, `dawidSkeneBenchmark`, `conformalSummary`, `areaCrpsSummary`, `oodStressTests`).
- `v2` (19 keys): replaces `hmmConfig/calibrationHeads` with `enkfConfig/metaHeads`; adds `containmentSummary`.
- `v3` (27 keys): adds `researchBasis, inverseCalibration, psiReference, dawidSkeneBenchmark, conformalSummary, futureExtrapolation, oodStressTests, scenarioOodChecks`.
- `v4` (28 keys): replaces `researchBasis` with `auditFixesApplied`; adds `areaCrpsSummary`, `murphyDecomposition`, `bssVsPhysics`, `fssByScale`, `v3LeakyReference`, coherent particle-sum bands, and horizon-feasible `cfSaved60/naiveSaved60`.

### 1.3 Key Inner Schemas (`blackout_models_v4.json`)
- `observationModel`: `{ bins: 40, pooled: [3], pooledViz, sources: { DRONE_A, DRONE_B, SAT_A, GROUND_A }, locoCvMetrics }`
  - Each source has `params[3]` (`{mu, sigma, eps, spikeLo, spikeHi}`), `logLik40[3][40]`, `sampleCounts`, `means`, `empHist10`, `fpRateOver05`, `burnedFpOver05`, `recallOver05`, `lowQDiscount`.
- `transitionModel`: `{ rawRows, uniqueRows, duplicatesDropped, splitRows, splitScenarios, featureNames[12], preprocessing, blendWeights, winner, metrics, featureImportance, logistic, mlps, gbdt }`
- `metaHeads`: `{ featureNames[45], targets: { burning_now, affected_now, new_affected_3, new_affected_6 } }`
  - Each target has `{ means[45], stds[45], blendWeights: {enkf:0.18, logistic:0.37, mlp:0.30, gbdt:0.15}, tempScale: {a:1.0, b:0.0}, logistic, mlps, gbdt, topFeatures }`.
- `conformalSummary`: stratified 90% and 95% STACI residuals across `{global, perimeter, blackout, interior}`:
  - Example (`new_affected_6`, `n=19,450` global): `q90=0.4379 (cov=0.9001)`, `q95=0.6662 (cov=0.9501)`; `perimeter (n=8,363) q90=0.6886`; `blackout (n=12,200) q90=0.4461`; `interior (n=4,795) q90=0.0146`.
- `psiReference`: 5 feature quantile tables (`fuelDensity, fuelMoisture, windSpeedMs, humidityPct, thermalFrac`), each `{edges[11], props[10], mean, std}`.

### 1.4 Platform ML Artifact Keys
- `ndws_spread_models_v1.json`: `modelVersion, trainedAt, dataset, trainChips, valChips, testChipsEvaluated, testPixelsEvaluated, trueBaseRate, trainingDurationSec, featureNames[18], preprocessing, winner, metrics, featureImportance, logistic, mlp`
- `unknown_data_classifier_v1.json`: `modelVersion, trainedAt, classes[8], vocab, idf, weights, bias, oodConfidenceThreshold, splitCounts, metrics, trainingDurationSec`
- `fwi_ignition_models_v1.json`: `modelVersion, trainedAt, algerianIgnition, montesinhoBurnedArea`

## 2. Blackout Outputs (`storage/datasets/blackout/outputs/`)

| File | Bytes | Rows (excl. hdr) | Exact Columns / Structure |
|---|---:|---:|---|
| [`CAL01_forecasts.csv`](../storage/datasets/blackout/outputs/CAL01_forecasts.csv) | 1,627,479 | 20,480 | `scenario_id,cutoff_step,cell_id,p_burning_now,p_affected_now,p_new_affected_3,p_new_affected_6,uncertainty,ensemble_std,phys_prior_burn,conflict,staleness` |
| [`BLIND01_forecasts.csv`](../storage/datasets/blackout/outputs/BLIND01_forecasts.csv) | 1,670,508 | 20,480 | Same 12 columns |
| [`BLIND02_forecasts.csv`](../storage/datasets/blackout/outputs/BLIND02_forecasts.csv) | 1,669,756 | 20,480 | Same 12 columns |
| [`CAL01_conformal_intervals.csv`](../storage/datasets/blackout/outputs/CAL01_conformal_intervals.csv) | 738,023 | 20,480 | `scenario_id,cutoff_step,cell_id,burn_lo90,burn_hi90,new60_lo90,new60_hi90` |
| [`BLIND01_conformal_intervals.csv`](../storage/datasets/blackout/outputs/BLIND01_conformal_intervals.csv) | 778,806 | 20,480 | Same 7 columns |
| [`BLIND02_conformal_intervals.csv`](../storage/datasets/blackout/outputs/BLIND02_conformal_intervals.csv) | 779,158 | 20,480 | Same 7 columns |
| [`CAL01_cv_evaluation.csv`](../storage/datasets/blackout/outputs/CAL01_cv_evaluation.csv) | 1,933 | 20 | `cutoff_step,target,true_sum,pred_sum,super_roc_auc,super_pr_auc,super_logloss,super_brier,super_f1,super_iou,enkf_logloss,phys_only_logloss` |
| [`containment_plans.json`](../storage/datasets/blackout/outputs/containment_plans.json) | *(v4.1)* | 15 plans | Barrier-free 8-neighbor A\* routes `U1..U6`, `within60mHorizon: true`, `totalTravelDistanceM`, `estimatedContainmentMin`, `utilizationPct`, `allRoutesBarrierFree: true`, `cfSaved60` vs `naiveSaved60` (`15/15` wins) |
| [`core_benchmark_report.json`](../storage/datasets/blackout/outputs/core_benchmark_report.json) | *(360m)* | `N=10` seeds | `CORE-BLACKOUT-64X64` multi-seed `L0..L3` benchmark, `(strategy × reserve)` Pareto frontier, `N=5` Wind-Shift `180°+U1` deltas |
| `blackout_training_report.json` | 100,331 | — | Verbose v1 training & evaluation dump |
| `blackout_training_report_v2.json` | 1,088,136 | — | Verbose v2 per-cutoff metrics & calibration curves |
| `blackout_v3_full_report.json` | 1,284,561 | — | Verbose v3 full report w/ STACI, DS, OOD |
| [`blackout_v4_scientific_report.json`](../storage/datasets/blackout/outputs/blackout_v4_scientific_report.json) | 1,292,288 | — | Verbose v4 scientific report w/ Murphy, FSS, CRPS, nested CV |

## 3. Verified Output Invariants (All 3 Scenarios)

Audited on `CAL01`, `BLIND01`, and `BLIND02`:
- Exact row count: `20,480` per scenario (`5 cutoffs × 4,096 cells`).
- Zero `NaN` / `Infinity` / blank probabilities.
- Range: all probabilities strictly within `[0, 1]`.
- Monotonicity: `p_affected_now >= p_burning_now` and `p_new_affected_6 >= p_new_affected_3` (within floating-point rounding).
- Terrain mask: all `206` non-burnable `rock` cells equal `0.0`.
- Conformal validity: `burn_hi90 >= burn_lo90`, `new60_hi90 >= new60_lo90`.
- Operational feasibility: all `15` containment plans carry `within60mHorizon: true` within unit speed, capacity, and cooldown bounds.

## 4. `CAL01` Per-Cutoff Nested-CV Table (`CAL01_cv_evaluation.csv`)

| Cutoff | Target | `true_sum` | `pred_sum` | Super ROC | Super PR | Super LL | EnKF LL | Phys LL | F1 | IoU |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 18 | `burning_now` | 94 | 84.3 | 0.98985 | 0.60969 | 0.03721 | 0.03910 | 0.03756 | 0.64207 | 0.47283 |
| 30 | `burning_now` | 209 | 223.0 | 0.97688 | 0.64112 | 0.08227 | 0.09072 | 0.09430 | 0.65306 | 0.48485 |
| 42 | `burning_now` | 338 | 328.4 | 0.94595 | 0.59315 | 0.14896 | 0.16485 | 0.17464 | 0.59085 | 0.41929 |
| 54 | `burning_now` | 404 | 407.8 | 0.90990 | 0.42515 | 0.20206 | 0.21502 | 0.23837 | 0.51007 | 0.34234 |
| 66 | `burning_now` | 398 | 366.4 | 0.90982 | 0.43017 | 0.20399 | 0.21323 | 0.22839 | 0.51961 | 0.35099 |
| 18 | `affected_now` | 170 | 147.7 | 0.99710 | 0.92992 | 0.03145 | 0.03187 | 0.03159 | 0.86533 | 0.76263 |
| 30 | `affected_now` | 569 | 568.7 | 0.99602 | 0.97563 | 0.05712 | 0.07092 | 0.07867 | 0.92282 | 0.85669 |
| 42 | `affected_now` | 1,211 | 1,201.2 | 0.98930 | 0.97788 | 0.12251 | 0.14422 | 0.15954 | 0.92340 | 0.85770 |
| 54 | `affected_now` | 2,060 | 2,071.7 | 0.98371 | 0.98416 | 0.16376 | 0.20387 | 0.22947 | 0.92681 | 0.86359 |
| 66 | `affected_now` | 2,920 | 2,958.6 | 0.98057 | 0.99166 | 0.15835 | 0.20824 | 0.20951 | 0.95332 | 0.91080 |
| 18 | `new_affected_3` | 73 | 57.7 | 0.98291 | 0.43394 | 0.04158 | 0.03980 | 0.04096 | 0.48458 | 0.31977 |
| 30 | `new_affected_3` | 127 | 141.1 | 0.96059 | 0.39566 | 0.07606 | 0.08093 | 0.08024 | 0.44516 | 0.28631 |
| 42 | `new_affected_3` | 229 | 233.7 | 0.91138 | 0.37119 | 0.14535 | 0.15150 | 0.16690 | 0.46496 | 0.30290 |
| 54 | `new_affected_3` | 226 | 253.9 | 0.86768 | 0.19447 | 0.15875 | 0.16722 | 0.16848 | 0.30445 | 0.17956 |
| 66 | `new_affected_3` | 242 | 191.4 | 0.91114 | 0.29502 | 0.15000 | 0.17399 | 0.17474 | 0.39298 | 0.24454 |
| 18 | `new_affected_6` | 172 | 136.1 | 0.98003 | 0.63035 | 0.07208 | 0.06326 | 0.06721 | 0.62830 | 0.45804 |
| 30 | `new_affected_6` | 275 | 294.6 | 0.96575 | 0.66968 | 0.11523 | 0.12531 | 0.12760 | 0.62478 | 0.45431 |
| 42 | `new_affected_6` | 415 | 416.0 | 0.88503 | 0.44416 | 0.22959 | 0.25090 | 0.26290 | 0.48861 | 0.32329 |
| 54 | `new_affected_6` | 422 | 481.8 | 0.88628 | 0.37937 | 0.22676 | 0.24131 | 0.24582 | 0.47401 | 0.31062 |
| 66 | `new_affected_6` | 409 | 329.0 | 0.93399 | 0.52408 | 0.18417 | 0.21722 | 0.21885 | 0.57198 | 0.40054 |
