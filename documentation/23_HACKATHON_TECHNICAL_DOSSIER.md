# 23 — Hackathon Technical Dossier (Judge-Ready Whitepaper)

**Project**: **ALEX × FIRELINE — THE BLACKOUT (v4)**  
**Mission**: Resilient Wildfire Intelligence Under Partial Observability (`64 × 64`, `100 m`, `10-min` interval, 100% offline core, zero mock data)

## 1. Executive Summary

When sensor networks go dark, packets arrive up to `12` steps late, sources contradict or invert (`50%` adversarial corruption), and winds abruptly flip `75°–151°`, naive heatmaps and black-box ML fail catastrophically. **FIRELINE v4** fuses:
1. **Physics-based directional spread** (edge transition LR+MLP+GBDT ensemble trained on `12,000` grouped historical transitions; `ROC=0.84453`, `LL=0.36268`).
2. **Spike-and-Slab Bayesian observation modeling** (`40`-bin LUTs; `LOCO-CV LL=0.14897` vs raw `0.37643`).
3. **5-Hypothesis Wind-Perturbed Localized EnKF CA** with **strict zero spontaneous ignition** (`eps_p=0`) preventing phantom sparks.
4. **Spectral Dawid-Skene EM** (exact symmetric Jacobi eigensolver in TS) detecting **50% inverted rogue sensors with zero ground-truth labels**.
5. **Double-Nested LOCO-CV 45-feature Meta-Ensemble** with low-variance fixed convex logit pooling (`[0.18, 0.37, 0.30, 0.15]`), eliminating outer-fold overfitting.
6. **Coherent Particle-Sum Uncertainty & STACI Spatial Conformal Bands** capturing `1.84×–6.91×` wider real spatial area variance missed by independent-cell math.
7. **Universal Schema-Agnostic Unknown-Dataset Adapter + PSI OOD Guardrail** ingesting arbitrary unseen CSV/JSON/GeoJSON files and safely flagging real NASA/NOAA NDWS chips as `SEVERE_OOD`.
8. **60-Minute Barrier-Free A\* Counterfactual Containment Optimizer (`v4.1`)** winning **`15/15`** plans vs `NAIVE_THERMAL` (**`13.925 ha` vs `5.059 ha`, `+8.866 ha`, `2.75×` better**, all routes rock-free & `within60mHorizon: true`).
9. **Core Multi-Seed Benchmark (`CORE-BLACKOUT-64X64`, `N=10` seeds, `360m`)**: upgraded **`OPTIMISED_L3`** beats `NO_INTERVENTION` (`-28.48%` burned, **`10/10` wins**, `-54.72%` exposure), `GREEDY_NEAREST` (`-18.29%` burned, **`10/10` wins**, **`-1.06%` travel**, `-53.40%` exposure, `J: 771.97 vs 863.46`), AND `PRIORITY_WEIGHTED_L2` (`388.3 vs 402.0 ha`, `39.54 vs 40.82 km`, `0.48 vs 0.58` exp, `J: 771.97 vs 794.45`). Mid-flight `180°` Wind-Shift + `U1` failure (`N=5`): **`+0.67%`** avg burned reduction (`5/5` invariants PASS).

## 2. Headline Verified Results (`CAL01` Double-Nested LOCO-CV)

| Target | v1 LL | v4 Nested LL | ROC-AUC | PR-AUC | Brier | ECE | `BSS_clim` | `BSS_phys` | `FSS (500 m)` | `CRPS (ha)` | `Coh/Naive σ` |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `burning_now` | 0.15360 | **0.13967** | **0.94454** | 0.47532 | 0.04498 | **0.00918** | `+0.3105` | **`+0.0844`** | **0.8334** | 18.13 | `2.75×` |
| `affected_now` | 0.13877 | **0.11578** | **0.99137** | **0.98337** | 0.03517 | 0.01432 | `+0.8385` | **`+0.1896`** | **0.9714** | 36.48 | `6.91×` |
| `new_affected_3` | 0.12585 | **0.11745** | **0.92353** | 0.26130 | 0.03521 | **0.00891** | `+0.1573` | **`+0.0126`** | **0.7257** | 30.06 | `1.84×` |
| `new_affected_6` | 0.18286 | **0.17143** | **0.92697** | 0.44139 | 0.05504 | 0.01362 | `+0.2707` | **`+0.0295`** | **0.7545** | 54.59 | `2.56×` |

All 4 targets satisfy:
- **Strictly positive skill over physics baseline** (`BSS_phys > 0` on every target — eliminating v3's `-0.020 / -0.016` leakage overfitting).
- **Near-zero Murphy (1973) reliability error** (`0.00040–0.00110`).
- **Operational output invariants**: `20,480` rows × 3 scenarios, `0` NaNs, all probabilities ∈ `[0, 1]`, `affected >= burning`, `new6 >= new3`, `206` rock cells = `0.0`, `hi90 >= lo90`, all `15` dispatch plans `within60mHorizon: true`.

## 3. Resilience Under Blackout, Rogue Sensors & Unknown Data

| Stress Scenario | Key Result |
|---|---|
| Extreme blackout (`CAL01 t=42`, `29.6%` packets kept) | `Burn ROC=0.93970`, `Aff ROC=0.98834`, `New60 ROC=0.89326` |
| 1 inverted rogue sensor (`DRONE_B`) | Auto-flagged `DRONE_B` (`trust=0.02, J=-0.5681`); `Burn ROC=0.94831`, `Aff ROC=0.98981` |
| **50% corrupted sensors** (`DRONE_B` + `SAT_A` inverted) | Spectral Jacobi DS EM isolates **both** (`trust=0.02`); clean `DRONE_A=0.9286`, `GROUND_A=0.9439` |
| Unseen real NDWS chips (`TEST-PEAK`, `EVAL-PEAK`) | Flagged `SEVERE_OOD` (`psiFuel 4.27–5.18, psiMoisture 6.63–8.05`); safe physics fallback |
| `BLIND01` & `BLIND02` shift detection | `CAL01` PSI `0.0000`, `BLIND01` `0.0249`, `BLIND02` `0.0244`; caught all `75°–151°` wind flips causally |

## 4. Architecture & Visualization Highlights

- **Pure-NumPy Offline Trainers**: zero `scipy`/`sklearn`/`torch` needed (`356s` full v4 scientific build).
- **Zero-Dep Browser/Node Inference Engine**: `blackoutEngineV2.ts` runs identically offline with deterministic `mulberry32` PRNG and live spectral DS + PSI OOD blending.
- **Interactive Cockpit (`BlackoutMissionView.tsx`)**: 12 spatial map layers, split-compare 64×64 canvas, `U1..U6` route overlays, 5 ML Lab tabs including drag-and-drop **Unknown Data & OOD** testing (`UnknownDatasetLabPanel.tsx`), plus full 3D WebGL terrain/CFD (`FirelineTerrain3D.tsx`), real-world Terrarium+OSM+Leaflet/Google ingestion (`RealGeoMap.tsx`), and ALEX voice/control (`GeminiLiveClient` + `liveGateway.ts`).

## 5. Scientific Integrity & Reproducibility

- Explicitly **audited & corrected 7 defects** across `v1 → v4` (see [`12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md`](./12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md)).
- Candidly documents the **Bayes-irreducible error floor** under sensor overlap, arrival lag, and stochastic future wind shifts rather than overclaiming "0% error."
- Every metric, CSV row count, schema field, route, and symbol line number links directly into [`documentation/24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md) (`77` files, `50,235` indexed source LOC).
