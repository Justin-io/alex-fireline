# 11 — Platform ML Suite & Universal Data Cleaners

Outside **THE BLACKOUT**, FIRELINE ships a platform-wide offline ML suite trained on real satellite and tabular wildfire benchmarks (NDWS, Algerian Forest Fires, Montesinho/Cortez-Morais) plus a 3-tier zero-trust data cleaner pipeline.

| File | LOC | Symbols | Atlas | Role |
|---|---:|---:|---|---|
| [`scripts/train_ml_models.py`](../scripts/train_ml_models.py) | 1,151 | 21 | [`scripts__train_ml_models.py.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/scripts__train_ml_models.py.md) | Trains NDWS spread, 8-class unknown-data ID, and FWI ignition/area models |
| [`server/mlEngine.ts`](../server/mlEngine.ts) | 469 | 7 | [`server__mlEngine.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__mlEngine.ts.md) | Offline inference for `/v1/ml/status`, `/predict-spread`, `/identify` |
| [`server/localMlCleaner.ts`](../server/localMlCleaner.ts) | 1,920 | 50 | [`server__localMlCleaner.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__localMlCleaner.ts.md) | Deterministic multi-format parser, unit normalizer, deduper, anomaly cleaner |
| [`server/antigravityCleaner.ts`](../server/antigravityCleaner.ts) | 358 | 11 | [`server__antigravityCleaner.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__antigravityCleaner.ts.md) | Optional CLI-backed cleaner w/ secret masking & data-fence prompt hardening |
| [`src/core/dataCleaner.ts`](../src/core/dataCleaner.ts) | 558 | 10 | [`src__core__dataCleaner.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__dataCleaner.ts.md) | Client/shared sanitizer, extension/filename guards, dataset applier |
| [`src/core/adaption.ts`](../src/core/adaption.ts) | 190 | 1 | [`src__core__adaption.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__adaption.ts.md) | Converts simulation runs into SFT analyst JSONL examples |

## 1. Platform ML Models (`scripts/train_ml_models.py`)

### 1.1 NDWS Next-Day Wildfire Spread ([`ndws_spread_models_v1.json`](../storage/models/ndws_spread_models_v1.json))
- Trained by `L384:train_ndws_spread_models` (`66.76s`).
- Dataset: cleaned Next Day Wildfire Spread chips (`train=1,459`, `val=365`, `test=600` chips / `350,000` valid pixels, `-1` nodata masked, `trueBaseRate=0.01379`, `priorShiftLogit=-1.967272`, `clipRange=[-8, 8]`).
- 18 features (`L120:extract_chip_features`): `prev_fire, neighbor_fire_frac, neighbor5_fire_frac, elevation, slope_deg_1km, aspect_cos, aspect_sin, NDVI, tmmx, tmmn, sph, pr, pr_missing, vs, wind_fire_align, pdsi, erc, log_population`.
- Test benchmark (`350,000` pixels):

| Model | Threshold | ROC-AUC | PR-AUC | F1 | Precision | Recall | Bal Acc | Brier |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Persistence baseline | 0.500 | 0.5836 | 0.0689 | 0.2188 | 0.2858 | 0.1772 | 0.5855 | 0.01747 |
| Logistic L2 | 0.050 | **0.8321** | 0.1284 | 0.2654 | 0.2471 | 0.2865 | 0.6372 | 0.01311 |
| **2-Layer MLP (`winner`)** | 0.075 | 0.7818 | **0.1449** | **0.2669** | 0.2022 | **0.3925** | **0.6854** | **0.01251** |

- MLP Bootstrap 95% CI: `ROC=[0.7734, 0.7862]`, `PR=[0.1344, 0.1512]`.
- Slice performance (`mlp_2layer`):
  - `new_spread_prev0`: `ROC=0.7399, PR=0.0864, F1=0.2006, Brier=0.01086`
  - `persistence_prev1`: `ROC=0.6111, PR=0.3493, F1=0.4566, recall=0.9813`
  - `high_erc_ge70`: `ROC=0.7346, PR=0.1653, F1=0.2790, recall=0.4388`
  - `low_erc_lt70`: `ROC=0.7111, PR=0.0879, F1=0.2099, Brier=0.00480`
- Top logistic importance drivers: `neighbor5_fire_frac (+0.5875)`, `tmmx (+0.5545)`, `sph (-0.5462)`, `erc (-0.3162)`, `log_population (-0.2553)`, `slope_deg_1km (+0.2162)`.
- Honest tradeoff note: `winner = mlp_2layer` was chosen on validation PR-AUC/F1/Brier despite Logistic L2 having higher global ROC-AUC (`0.8321 vs 0.7818`).

### 1.2 Unknown Dataset Classifier ([`unknown_data_classifier_v1.json`](../storage/models/unknown_data_classifier_v1.json))
- Trained by `L921:train_unknown_data_classifier` (`1.44s`), TF-IDF + Multinomial Naive Bayes & Softmax Regression (`oodConfidenceThreshold = 0.42`).
- Splits: `train=1,477, val=315, test=322` (`build_unknown_data_corpus` `L808`, `dirty_perturb` `L783`).
- 8 classes: `WEATHER_SERIES (42)`, `NDWS_RASTER_CHIP (63)`, `WILDFIRE_EVENT_FEED (45)`, `HISTORICAL_FWI_TABULAR (55)`, `PROTECTED_ASSETS (23)`, `WATER_POINTS (20)`, `GRID_LAYER (44)`, `SFT_DIALOGUE_JSONL (30)`.
- Test metrics: Naive Bayes acc `1.000`, Softmax val acc `1.000`, Softmax test acc `1.000`, macro F1 `1.000` (all 8 classes P/R/F1=`1.0`). *Note*: reflects crisp schema vocabulary separability under perturbed synthetic fixtures; real ambiguous free-text files fall back when max probability `< 0.42`.

### 1.3 FWI Benchmarks ([`fwi_ignition_models_v1.json`](../storage/models/fwi_ignition_models_v1.json))
- Trained by `L1056:train_uci_benchmark_models`:
  - **Algerian Forest Fires** (`243` rows, 10 features: `Temperature, RH, Ws, Rain, FFMC, DMC, DC, ISI, BUI, FWI`): majority baseline `0.5246`; test `ROC=0.9925, PR=0.9936, F1=0.9143, P=0.8421, R=1.0000, balAcc=0.8966, Brier=0.05599` (`TP=32, FP=6, FN=0, TN=23`). Dominant weights: `FFMC (+2.0839)`, `ISI (+1.7995)`, `FWI (+1.4253)`.
  - **Montesinho Burned Area** (`517` rows, target `log1p(burned_area_ha)`, 8 features): `MAE=1.1377, RMSE=1.2894` (vs mean baseline `1.3121`), `R²=0.0261` (honest reflection of well-known heavy-tail predictability ceiling in Cortez & Morais 2007).

## 2. Server ML Inference (`server/mlEngine.ts`, 469 LOC)

- `L79:readJsonIfExists`, `L88:loadMlArtifacts`: lazy cached loading from `storage/models/` with missing-file graceful degradation.
- `L125:predictNextDaySpreadMl`: computes 18 spatial features from an uploaded/stored 64×64 NDWS chip and scores `logistic` + `mlp_2layer` probabilities plus top risk pixels.
- `L308:tokenizeUnknownPayload`, `L337:identifyUnknownDatasetMl`: TF-IDF softmax inference w/ `oodConfidenceThreshold=0.42` gating.
- `L429:getMlStatus`: exposes artifact timestamps, metrics, winners, and readiness for `/v1/ml/status`.

## 3. Three-Tier Data Cleaner Stack

1. **`server/localMlCleaner.ts` (1,920 LOC, 50 functions)**: zero-LLM deterministic sanitizer handling CSV/TSV/semicolon/pipe, JSON/GeoJSON/JSONL, and key-value text (`L615:sniffDelimiter`, `L626:parseDelimitedInput`, `L744:parseJsonRoot`, `L980:tryParseJsonl`, `L1025:parseUnknownInput`). Performs canonical key aliasing (`L93:camelizeKey`, `L102:canonicalKey`, `L145:canonicalGridKey`), unit stripping (`L342:parseNumericWithUnits`), missing-token handling (`L338:isMissingString`), exact canonical deduplication (`L508:stableStringify`, `L518:dedupeRecords`), domain classification (`L1117:resolveDomainCategory`), and intelligent multi-key sorting (`L1209:buildSortPlan`, `L1275:applySortPlan`).
2. **`server/antigravityCleaner.ts` (358 LOC, 11 functions)**: optional external CLI cleaner gated by `L49:resolveAntigravityBinary` & `L84:getAntigravityCliStatus`. Applies zero-trust hardening: `L129:stripAnsiAndMaskSecrets` + `L137:escapeDataFence` prevent prompt injection & secret leakage into generated artifacts written under `storage/datasets/cleaned/` (`L328..347`).
3. **`src/core/dataCleaner.ts` (558 LOC, 10 functions)**: filename traversal sanitizer (`L160:sanitizeUploadFileName`), format extension mapper (`L166..172`), strict CSV/row parsers (`L179, L233`), and safe dataset applier (`L325:applyCleanedDataToDataset`) mapping cleaned tables into FIRELINE weather, asset, water-point, and grid layers.

## 4. Analyst SFT Adaption (`src/core/adaption.ts`, 190 LOC)

- Single export `L30:buildAnalystExamplesFromRuns`: serializes completed simulation runs, metrics, and containment decisions into structured instruction/response JSONL examples exported via `GET /v1/adaption/datasets/:datasetId/export`.
