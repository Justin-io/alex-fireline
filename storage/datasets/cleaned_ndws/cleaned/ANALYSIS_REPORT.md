# ALEX × FIRELINE — Data Cleaning & Analysis Report

Generated from the local datasets under `C:\Users\ASHITHA\fireline_data\datasets\`.
All cleaned artifacts are stored in `C:\Users\ASHITHA\fireline_data\cleaned\` (free space remaining on `C:\`: **~10.5 GB**).

## 1. Cleaning Actions Applied

### A. Next Day Wildfire Spread (`eval.zarr.zip` + `test.zarr.zip` — 3,566 × `64 × 64` chips)
1. **Stripped archive junk:** Removed **942 `__MACOSX/` AppleDouble entries** (471 per zip — literally half of all zip entries).
2. **Masked exact 6-band gridMET zero-nodata:** Confirmed **all 6 gridMET bands** (`tmmn`, `tmmx`, `sph`, `vs`, `th`, `erc`) share the exact same `0.0`-encoded nodata mask (**27,634 pixels** in `eval`, **12,447 pixels** in `test`) and converted them all to `NaN`.
3. **Removed bicubic resampling overshoots & unphysical values (set to `NaN`):**
   - `pr < 0`: **738,686 pixels (9.61%)** in `eval`, **692,977 pixels (10.02%)** in `test` (min `-25.20`).
   - `tmmn` / `tmmx` out-of-range (`< 200 K` or `> 340/345 K`): spikes up to `400.6 K` (`127°C`) masked.
   - `tmmn > tmmx` inversions: **34** (`eval`) and **7** (`test`) plausible pixel pairs masked.
   - `th` (wind direction) outside `[0, 360]°`: **1,981** (`eval`, min `-18,161°`) and **10,811** (`test`, min `-340,878°`).
   - `erc < 0`: **2,380** (`eval`, min `-187.1`) and **5,067** (`test`, min `-81.9`).
   - `vs < 0`: **19** (`eval`) and **22** (`test`). `sph < 0`: **5** (`eval`) and **11** (`test`).
   - `|pdsi| > 15`: **18** (`eval`, min `-152.9`) and **10** (`test`, max `+81.0`).
4. **Standardized fire masks to `int8`:** Strictly `{-1: uncertain/ignore, 0: no_fire, 1: fire}` so `-1` is never folded into `0`.
5. **Added explicit quality mask & prototype terrain derivatives:**
   - `cov_valid_mask` (bool): `89.98%` (`eval`) and `89.59%` (`test`) of pixels are strictly finite across all 11 covariates.
   - `slope_deg_1km` and `aspect_deg_1km` derived from `elevation` at `dx = 1,000 m` (explicitly labeled **1 km prototype**, not FIRELINE's 100 m grid).
6. **Sample usability flags** (`ndws_sample_manifest.csv`):
   - `eval`: **1,828 usable / 49 flagged** (`cov_valid_frac < 0.5`).
   - `test`: **1,646 usable / 43 flagged**.
7. **Duplicate & leakage audit:**
   - **Cross-split leakage (`eval` vs `test`): `0` exact duplicate chips.**
   - **Within-split duplicates:** **2 duplicate pairs** (2 extra rows) in `eval` and **40 duplicate pairs** (40 extra rows, e.g. `[60, 320]`, `[120, 374]`, `[202, 454]`) in `test` — flagged in `ndws_sample_manifest.csv` (`dup_within_split`).

### B. FireWatch SFT v1 (`train.jsonl`, `validation.jsonl`, `test.jsonl`)
- **0 malformed JSON lines**, **0 empty assistant responses**, **0 invalid bounding boxes** (`0/812` train, `0/142` test).
- **Split audit:** `train` = **200 rows / 7 events** (129 unique image pairs; 71 positive tiles emit paired caption + grounding rows); `validation` = **0 rows (empty!)**; `test` = **48 rows / 2 events** (32 unique image pairs; 16 paired grounding rows).
- **Event leakage:** **0 overlapping events** between `train` and `test`.
- **Negative-class boilerplate:** **58/200 (29%)** train rows and **16/48 (33%)** test rows share the exact same `"No clear burn-scar regions..."` caption across distinct tiles. Text-only dedup in `firewatch_sft_clean_*.jsonl` collapses those to 1 example each — use the raw JSONL if you want to preserve distinct negative tiles.
- **Adaption AI readiness gap:** Only 248 raw rows total vs. the blueprint's **1,000+ effective rows** requirement, and referenced Sentinel-2 PNGs are not stored locally.

## 2. Key Analysis Findings (NDWS `eval` + `test`)

### Class Imbalance & Target Transitions
| Metric | `eval` (1,877 chips) | `test` (1,689 chips) |
| --- | ---: | ---: |
| `no_fire : fire` pixel ratio | **72.1 : 1** | **78.8 : 1** |
| Uncertain (`-1`) target pixels | **2.44%** (187,807 px) | **2.75%** (190,445 px) |
| New spread (`0 → 1`) | **83,088 px** (81.0% of next fire) | **60,758 px** (72.3% of next fire) |
| Persistence (`1 → 1`) | **19,146 px** | **23,003 px** |
| Extinguished (`1 → 0`) | **54,345 px** | **41,396 px** |
| Chips expanding / shrinking / unchanged | 1,088 / 745 / 44 | 997 / 649 / 43 |
| Chips extinguishing to 0 fire | 204 | 202 |

> **Implication:** For ML training, always mask `FireMask == -1` out of the loss and handle the ~75:1 imbalance with `pos_weight`, Focal, or Dice/Tversky loss. Never report raw pixel accuracy (predicting all `0`s would score ~98.6%!).

### Environmental Drivers (`FireMask == 1` vs `FireMask == 0`)
| Feature | `eval` Fire vs No-Fire (% diff) | `test` Fire vs No-Fire (% diff) | Corr (`next_fire`, eval / test) |
| --- | ---: | ---: | ---: |
| **ERC** (energy release) | `70.8` vs `54.5` (**+29.9%**) | `75.7` vs `54.8` (**+38.1%**) | **`+0.073` / `+0.091`** (#1 predictor) |
| **Slope (1 km derived)** | `4.06°` vs `2.30°` (**+76.8%**) | `5.10°` vs `3.12°` (**+63.5%**) | **`+0.062` / `+0.056`** (#2 predictor) |
| **Elevation** | `1,207 m` vs `915 m` (**+31.9%**) | `1,506 m` vs `954 m` (**+57.8%**) | `+0.039` / `+0.072` |
| **Max Temp (`tmmx`)** | `302.6 K` vs `299.2 K` (**+1.1%**) | `301.1 K` vs `298.4 K` (**+0.9%**) | `+0.052` / `+0.041` |
| **Drought (`pdsi`)** | `-1.02` vs `0.00` (drier) | `-2.21` vs `-1.28` (drier) | `-0.044` / `-0.044` |
| **Specific Humidity (`sph`)** | `0.0053` vs `0.0063` (**-16.3%**) | `0.0054` vs `0.0063` (**-13.2%**) | `-0.034` / `-0.026` |
| **Precipitation (`pr`)** | `0.12` vs `0.34` (**-65.9%**) | `0.12` vs `0.45` (**-73.8%**) | `-0.015` / `-0.021` |
| **NDVI** | `4,153` vs `4,858` (**-14.5%**) | `4,892` vs `5,345` (**-8.5%**) | `-0.037` / `-0.024` |
| **Population** | `3.5` vs `29.7` (**-88.1%**) | `2.2` vs `26.1` (**-91.7%**) | `-0.014` / `-0.012` |
| **Wind Speed (`vs`)** | `3.99` vs `3.87` (+3.1%) | `3.56` vs `3.64` (-2.2%) | `+0.011` / `-0.007` |

## 3. FIRELINE 9-Layer Readiness Matrix

| Blueprint Layer (Section 9.2) | Status in Local Cleaned Data | Gap / Next Step |
| --- | --- | --- |
| 1. Elevation | Present (`elevation`, 1 km) | Need 30 m Copernicus DEM/SRTM resampled to 100 m |
| 2. Slope | Derived (`slope_deg_1km`) | Recompute from 30 m DEM at 100 m |
| 3. Aspect | Derived (`aspect_deg_1km`) | Recompute from 30 m DEM at 100 m |
| 4. Vegetation / Fuel class & load | Proxy only (`NDVI`) | Need ESA WorldCover / LANDFIRE / FSI fuel mapping |
| 5. Fuel moisture | Proxy only (`sph`, `pdsi`, `erc`) | Need explicit dead/live fuel moisture model |
| 6. Wind (speed + direction) | Present (`vs`, `th`, 1 km resampled from 4 km) | Need ERA5-Land 10 m u/v hourly wind |
| 7. Weather (temp, RH, precip) | Present (`tmmn`, `tmmx`, `sph`, `pr`) | Convert `sph` + `tmmx` → RH; resolve 10-min step |
| 8. Fire observations | Present (`PrevFireMask`, `FireMask`, daily) | Add Mission 01 data / FIRMS / FSI for real geo-events |
| 9. Infrastructure / Assets | Proxy only (`population`) | Missing roads, water sources, settlements (OSM / HydroLAKES) |

## 4. Saved Output Files (`C:\Users\ASHITHA\fireline_data\cleaned\`)
- `ndws_eval_clean.npz` (252.6 MB) — cleaned `eval` split + `cov_valid_mask` + `slope_deg_1km` + `aspect_deg_1km`
- `ndws_test_clean.npz` (230.1 MB) — cleaned `test` split + `cov_valid_mask` + `slope_deg_1km` + `aspect_deg_1km`
- `ndws_sample_manifest.csv` — per-chip quality, fire dynamics, weather means, and duplicate flags (3,566 rows)
- `ndws_variable_stats.csv` — raw vs clean distributions + pixel correlations
- `firewatch_sft_clean_train.jsonl` / `firewatch_sft_clean_test.jsonl` / `firewatch_sft_clean_validation.jsonl`
- `firewatch_sft_manifest.csv` — row-level SFT audit
- `analysis_summary.json` & `deep_insights.json` — full structured stats
