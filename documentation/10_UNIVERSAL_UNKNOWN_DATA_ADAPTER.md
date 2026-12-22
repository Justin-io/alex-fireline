# 10 — Universal Schema-Agnostic Unknown Dataset Adapter

Enables **THE BLACKOUT** and the **Unknown Data & OOD** UI tab to ingest arbitrary unseen CSV, TSV, JSON, NDJSON/JSONL, or GeoJSON wildfire datasets with unknown column names, mixed units, sentinels, and adversarial rogue sensors — zero manual schema mapping required.

- Source: [`src/core/universalBlackoutAdapter.ts`](../src/core/universalBlackoutAdapter.ts) (`814` LOC, `9` top-level functions)
- Tests: [`src/core/universalBlackoutAdapter.test.ts`](../src/core/universalBlackoutAdapter.test.ts) (`91` LOC, 4 tests passing post-Jacobi)
- Atlas: [`src__core__universalBlackoutAdapter.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__universalBlackoutAdapter.ts.md) · [`src__core__universalBlackoutAdapter.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__universalBlackoutAdapter.test.ts.md)

## 1. Ingestion & Inference Pipeline

```mermaid
flowchart TD
  RAW["Arbitrary Upload (CSV/TSV/JSON/JSONL/GeoJSON)"] --> PARSE["parseCsvUniversal / JSON Root Extractor"]
  PARSE --> ROLE["inferRole() — 21 Canonical Field Regexes"]
  ROLE --> CLEAN["parseCleanNumber() — Unit Norm, Sentinels, MAD Outliers"]
  CLEAN --> MODE{"Grid / Spatial Wildfire or Generic Tabular?"}
  MODE -->|Wildfire / Sensor Packets| DS["runUnsupervisedDawidSkene() (Exact Jacobi Eigensolver EM)"]
  DS --> PSI["computePsi() vs v4 CAL01 Reference Deciles"]
  PSI --> PROP["zeroShotPropagate64x64() (Physics + Trusted Sensor Fusion)"]
  MODE -->|Tabular| TAB["analyzeTabularRecords() — Profile, Anomaly Flags, OOD"]
```

## 2. Function-by-Function Map

| Line | Function | Responsibility |
|---:|---|---|
| `L120` | `inferRole` | Maps messy header aliases (`lat`, `latitude`, `y_m`, `frp`, `temp_f`, `wind_kph`, `rh`, `sensor_id`, etc.) onto 21 canonical semantic roles via deterministic regex priority rules |
| `L127` | `median` | Non-mutating numeric median |
| `L134` | `parseCleanNumber` | Strips unit suffixes/commas, normalizes `km/h→m/s`, `mph→m/s`, `ft→m`, `°F→°C`, `pct→[0,1]`, rejects missing strings (`NA`, `null`, `-999`, `-9999`) |
| `L149` | `parseCsvUniversal` | RFC-4180-safe quoted CSV/TSV splitter with automatic delimiter sniffing |
| `L181` | `computePsi` | Population Stability Index vs reference quantile edges (`ε`-smoothed proportions to avoid `log(0)`), classifying `IN_DISTRIBUTION` (`<0.10`), `MODERATE_SHIFT` (`0.10–0.25`), `SEVERE_OOD` (`>0.25`) |
| `L205` | `runUnsupervisedDawidSkene` | Builds signed pairwise source-agreement matrix over multi-source `(key, step)` groups; solves exact symmetric **Jacobi eigendecomposition** to break symmetry traps, initializes confusion matrices, runs EM iterations, outputs `(tpr, fpr, youdenJ, balancedAcc, trust, inverted, spectralSign)` |
| `L410` | `zeroShotPropagate64x64` | Projects arbitrary coordinates/chips onto a 64×64 burnable grid; runs zero-shot wind/slope/fuel cellular spread fused with Dawid-Skene-trusted observations (never hard-fails on missing columns) |
| `L508` | `analyzeUnknownWildfireDataset` | Full end-to-end orchestrator returning format detection, role mapping report, hygiene stats, spectral DS trust table, PSI shift regime, zero-shot 64×64 forecast layers, and diagnostics |
| `L607` | `analyzeTabularRecords` | Schema-agnostic fallback profiler for non-spatial tabular uploads (missingness, MAD outliers, duplicate ratio, numeric summaries) |

## 3. Exact Symmetric Jacobi Eigensolver (Spectral DS Fix)

Why power iteration failed: on a perfectly symmetric 2-clean + 2-rogue (50% adversarial) test where agreement eigenvalues are balanced, starting power iteration from uniform vector $[1, 1, 1, 1]^T$ can land strictly orthogonal to the true truth/rogue sign eigenvector, leaving all sources indistinguishable.

The fix in [`runUnsupervisedDawidSkene`](../src/core/universalBlackoutAdapter.ts#L205):
- Uses iterative Givens/Jacobi rotations to diagonalize the real symmetric agreement matrix $A \in \mathbb{R}^{S \times S}$ to machine precision.
- Explicitly typed `const V: number[][]` (fixing TS2322 literal inference under strict `tsc --noEmit`).
- Evaluates the top eigenvectors by explained positive quadratic coherence and initializes positive vs inverted clusters cleanly even at **50% rogue sensors**.
- Verified unit test result: `npx tsx --test src/core/universalBlackoutAdapter.test.ts` → **4/4 PASS**, including the exact 50% rogue spectral separation case.

## 4. Real-World OOD Evaluation (Unseen NDWS Chips)

Tested directly on unseen NASA/NDWS real satellite chips (recorded in `v4.oodStressTests.unseenRealNdwsChips`):

| Sample | Active Prev Cells | Burnable | `windSpeedMs` | `humidityPct` | `psiFuel` | `psiMoisture` | Regime |
|---|---:|---:|---:|---:|---:|---:|---|
| `NDWS-REAL-TEST-PEAK.json` | 334 | 3,941 | 4.14 | 16.0 | `4.2669` | `8.0505` | **`SEVERE_OOD`** |
| `NDWS-REAL-EVAL-PEAK.json` | 75 | 4,087 | 4.11 | 20.0 | `5.1803` | `6.6329` | **`SEVERE_OOD`** |

Because NDVI-derived fuels and arid RH (`16–20%`) differ dramatically from `CAL01` (`hum≈44%`), the adapter refuses silent overconfidence: it flags `SEVERE_OOD` and shifts reliance onto universal physics propagation + live Dawid-Skene trust weighting.

## 5. Extreme Blackout & Rogue Stress Tests (`CAL01 t=42`)

From `v4.oodStressTests`:
- **Extreme Blackout (`29.6%` packets retained)**:
  - `burning`: `ROC=0.93970, PR=0.58544, LL=0.15833, F1=0.58557`
  - `affected`: `ROC=0.98834, PR=0.97485, LL=0.13075, F1=0.91701`
  - `new60`: `ROC=0.89326, PR=0.50731, LL=0.22067, F1=0.51235`
- **Inverted Rogue `DRONE_B` (`trust=0.02`)**:
  - Detected automatically: `rogueSourcesDetected=['DRONE_B']`
  - `burning`: `ROC=0.94831, PR=0.59180, LL=0.14793, F1=0.60048`
  - `affected`: `ROC=0.98981, PR=0.97754, LL=0.12036, F1=0.92109`
  - `new60`: `ROC=0.90404, PR=0.53022, LL=0.21124, F1=0.51599`
