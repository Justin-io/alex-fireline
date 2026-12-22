# 09 — Offline TypeScript Blackout Inference Engines (`v1` & `v2–v4`)

100% browser- and Node-compatible offline engines with zero external runtime dependencies or network calls. They consume the serialized JSON artifacts (`blackout_models_v1.json` or `v4 → v3 → v2` loaded by `server/blackoutService.ts`).

| File | LOC | Functions | Atlas | Role |
|---|---:|---:|---|---|
| [`src/core/blackoutEngine.ts`](../src/core/blackoutEngine.ts) | 1,165 | 18 | [`src__core__blackoutEngine.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__blackoutEngine.ts.md) | Legacy v1 causal HMM + 10-bin histogram engine |
| [`src/core/blackoutEngineV2.ts`](../src/core/blackoutEngineV2.ts) | 1,285 | 16 | [`src__core__blackoutEngineV2.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__blackoutEngineV2.ts.md) | Active v2–v4 runtime: EnKF CA, spectral DS, dynamic N-MLP bag, live PSI OOD blending, coherent 90% area bands |

## 1. Runtime Data Flow (`runBlackoutV2CheckpointInference`)

```mermaid
sequenceDiagram
  participant API as server/blackoutService.ts
  participant E2 as blackoutEngineV2.ts
  participant DS as universalBlackoutAdapter.ts
  API->>E2: terrain, causal packets (available_step <= t), artifacts (v4/v3/v2), cutoff
  E2->>E2: filter available_step <= cutoff & validate bounds/units
  E2->>DS: runUnsupervisedDawidSkene() on multi-source packets
  DS-->>E2: live per-source trust & rogue flags
  E2->>E2: buildSharpWeatherV2() + wind-shift detection + PSI vs psiReference
  E2->>E2: buildEdgeCache() + predictTransitionV2() (LR+MLP+GBDT)
  loop 5 Hypotheses x 36 Particles (mulberry32 deterministic PRNG)
    E2->>E2: propagate CA step & localizedAdjust() (eps_p = 0)
  end
  E2->>E2: accumulate 45 meta features + eval LR/N-MLP/GBDT + fixed logit pool
  E2->>E2: live PSI OOD fallback blending + coherent 90% particle-sum area bands
  E2-->>API: per-cell probs, uncertainty, STACI intervals, containment plan, diagnostics
```

## 2. `src/core/blackoutEngine.ts` (v1, 1,165 LOC)

Zero imports (`Imports: 0`) — pure self-contained module:
- `L278:cellIdToIdx`, `L282:idxToCellId`: bijective `"C0000".."C4095"` ↔ `0..4095`.
- `L286:clamp`, `L290:sigmoid`, `L294:logit`, `L299:roundN`, `L304:median`.
- `L311:circularMedianDeg`, `L325:circularDispersion`: wrap-safe circular wind statistics.
- `L339:filterCausalThermalPackets`, `L346:filterCausalWeatherPackets`: enforce `available_step <= cutoffStep` strictly before any aggregation.
- `L354:normalizeThermalReading`: `pct → frac`, sentinel/NA/over-range drop.
- `L368:predictSingleTransitionProb`: evaluates v1 transition LR/MLP.
- `L427:buildEdges`: 8-neighbor CSR/flat edge list with exact `slope_deg`, `distance_m`, unit direction vectors `(dx, dy)`.
- `L484:reconstructWeatherTimeline`: causal piecewise hourly + packet weather fusion.
- `L599:evalBinaryMetrics`: ROC-AUC, PR-AUC, LogLoss, Brier, ECE, F1, IoU when truth provided (`CAL01`).
- `L651:optimizeContainment`: v1 greedy unit assignment for `U1..U6`.
- `L743:runBlackoutCheckpointInference`: orchestrates deterministic `k=4` HMM filter + empirical likelihood update + linear calibration heads.

## 3. `src/core/blackoutEngineV2.ts` (v2–v4, 1,285 LOC)

Key numerical components and line references:
- **Deterministic PRNG**: [`L231:mulberry32`](../src/core/blackoutEngineV2.ts#L231) — guarantees reproducible particle trajectories across browsers, Node, and OS runtimes for any given seed.
- **ML Evaluators**:
  - [`L278:evalMlpSingle`](../src/core/blackoutEngineV2.ts#L278) — ReLU/tanh 2-layer forward pass, reused dynamically across any number of bagged MLPs (`mlps[]`) in v2/v3/v4 artifacts.
  - [`L288:evalGbdt`](../src/core/blackoutEngineV2.ts#L288) — flat array-indexed decision-tree walker (zero object-allocation churn in hot loops).
  - [`L301:predictTransitionV2`](../src/core/blackoutEngineV2.ts#L301) — computes 12 features matching Python `build_trans_feats` exactly, applies convex weights `{logistic:0.1239, mlp:0.7332, gbdt:0.1429}`.
- **Geometry & Weather**:
  - [`L357:buildEdgeCache`](../src/core/blackoutEngineV2.ts#L357) — precomputes 8-neighbor adjacency, diagonal flags, slopes, and geographic direction cosines.
  - [`L452:buildSharpWeatherV2`](../src/core/blackoutEngineV2.ts#L452) — detects discontinuous wind shifts via circular dispersion jumps; prevents linear smearing of 75°–151° turns.
- **Localized Particle Assimilation**:
  - [`L575:localizedAdjust`](../src/core/blackoutEngineV2.ts#L575) — strict Bayesian log-likelihood adjustment using 40-bin Spike-and-Slab LUTs weighted by live spectral Dawid-Skene sensor trust. Enforces `eps_p = 0` (zero spontaneous phantom sparks on FP spikes).
  - [`L662:runHypothesis`](../src/core/blackoutEngineV2.ts#L662) — simulates `particlesRuntime = 36` coupled particle trajectories per hypothesis (`5` hypotheses → `180` total trajectories), recording per-particle burning & new-60m cell totals for coherent area variance.
- **OOD Guardrail & Meta-Fusion** ([`L876:runBlackoutV2CheckpointInference`](../src/core/blackoutEngineV2.ts#L876)):
  - Dynamically adapts to `v2`, `v3`, or `v4` artifact shapes (single vs bagged `mlps`, presence of `psiReference`, `conformalSummary`, `enkfConfig.hypotheses`).
  - Computes live **PSI** against `psiReference` for wind speed, humidity, and thermal fraction; when PSI enters `MODERATE_SHIFT` / `SEVERE_OOD`, smoothly blends meta-ML predictions back toward physics EnKF probabilities to avoid brittle extrapolation.
  - Computes **coherent 90% area intervals** (`5th..95th` percentiles of coupled particle-sum distributions) instead of under-dispersed independent-cell `sqrt(sum p(1-p))`.
  - Executes live spectral Dawid-Skene trust estimation on available multi-source packets (automatically down-weighting rogue inverted sensors to `trust = 0.02` before assimilation).
  - Emits [`L807:evalBinaryMetricsV2`](../src/core/blackoutEngineV2.ts#L807) diagnostics when ground truth is supplied (`CAL01`), plus unit routes for `U1..U6`.

## 4. Python ↔ TypeScript Parity Contract

| Aspect | Python (`train_blackout_v4.py`) | TypeScript (`blackoutEngineV2.ts`) |
|---|---|---|
| Transition features | 12 exact ordered features | Identical order & clipping |
| Meta features | 45 exact ordered features | Identical order & standardization |
| Wind convention | `wx=-sin(θ)*v, wy=-cos(θ)*v` | Identical |
| Particle count | 80 train (5×80 = 400 total) | 36 runtime (5×36 = 180 total, interactive latency) |
| Assimilation `eps_p` | `0.0` | `0.0` |
| Dawid-Skene init | Spectral eigenvector EM | Exact symmetric Jacobi eigensolver EM |
| OOD guardrail | PSI vs `CAL01` deciles | Live PSI blending toward physics EnKF |
| Area interval | Coupled particle-sum quantiles | Coupled particle-sum quantiles |

> [!TIP]
> Runtime uses `36` particles/hypothesis (vs `80` in offline training) to stay responsive for interactive checkpoint scrubbing while preserving coherent tail dispersion across all 5 wind-perturbed hypotheses.
