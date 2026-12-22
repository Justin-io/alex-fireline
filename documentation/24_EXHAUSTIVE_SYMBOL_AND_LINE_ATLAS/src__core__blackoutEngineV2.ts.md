# Line-by-Line Atlas: `src/core/blackoutEngineV2.ts`

- **File**: [`src/core/blackoutEngineV2.ts`](../../src/core/blackoutEngineV2.ts)
- **Total Lines**: `1285`
- **Imports**: `2` · **Types/Interfaces/Enums**: `8` · **Functions/Classes/Components**: `16` · **Constants**: `1`



## Imports
- `L15–L38`: `import {   BLACKOUT_CELL_SIZE_M,   BLACKOUT_DIAG_M,   BLACKOUT_GRID_H,   BLACKOUT_GRID_W,   BLACKOUT_TICK_MIN,   BLACKOUT_TOTAL_CELLS,   type Bla`
- `L39–L39`: `import { computePsi, type PsiReferenceMap, runUnsupervisedDawidSkene } from "./universalBlackoutAdapter";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L326–L327` | `NEIGHBORS_8` | `const NEIGHBORS_8 = [` |

## Types, Interfaces & Enums
### export interface `GBDTNode` (`L41–L49`)
- **Body (7 lines)**: `leaf: boolean;`, `value?: number;`, `feature?: number;`, `threshold?: number;`, `gain?: number;`, `left?: GBDTNode;`, `right?: GBDTNode;`

### export interface `GBDTModel` (`L51–L55`)
- **Body (3 lines)**: `baseLogit: number;`, `learningRate: number;`, `trees: GBDTNode[];`

### export interface `MlpNet` (`L57–L63`)
- **Body (5 lines)**: `hiddenSize: number;`, `W1: number[][];`, `b1: number[];`, `W2: number[];`, `b2: number;`

### export interface `BlackoutV2Hypothesis` (`L65–L71`)
- **Body (5 lines)**: `id: string;`, `mode: "fixed" \| "geom";`, `param: number;`, `s_pow: number;`, `hum_k: number;`

### export interface `BlackoutV2Artifact` (`L73–L146`)
- **Body (72 lines)**: `modelVersion: string;`, `trainedAt: string;`, `trainingDurationSec: number;`, `seed: number;`, `initialIgnitionCell: string;`, `sources: BlackoutSourceId[];`, `dataHygiene: Record<string, unknown>;`, `transitionModel: {`, `preprocessing: { means: number[]; stds: number[]; moistureMe`, `blendWeights: { logistic: number; mlp: number; gbdt: number `, `logistic: { weights: number[]; bias: number };`, `mlps: MlpNet[];`, `gbdt: GBDTModel;`, `metrics: Record<string, unknown>;`, `featureImportance: Array<{ feature: string; weight: number; `, `splitRows: { train: number; val: number; test: number };`, `splitScenarios: { train: number; val: number; test: number }`, `};`

### export interface `BlackoutV2WeatherPoint` (`L148–L156`)
- **Body (7 lines)**: `step: number;`, `windSpeedMs: number;`, `windFromDeg: number;`, `tempC: number;`, `humidityPct: number;`, `uncertainty: number;`, `source: "CAUSAL_WEATHER_PACKETS" \| "INTERPOLATED_CAUSAL" \|`

### export interface `BlackoutV2CheckpointInference` (`L158–L228`)
- **Body (69 lines)**: `scenarioId: BlackoutScenarioId;`, `cutoffStep: number;`, `cutoffMinute: number;`, `modelVersion: string;`, `inferenceMs: number;`, `particlesPerHypothesis: number;`, `causalGateVerified: true;`, `packetAudit: {`, `totalScenarioPackets: number;`, `causalPacketsAvailable: number;`, `causalValidPackets: number;`, `causalMissingDropped: number;`, `causalNegativeSentinels: number;`, `causalOverRangeDropped: number;`, `futurePacketsBlocked: number;`, `conflictGroups: number;`, `coveredCells: number;`, `blackoutBurnableCells: number;`

### interface `EdgeCache` (`L337–L355`)
- **Body (17 lines)**: `src: Int32Array;`, `dst: Int32Array;`, `slope: Float64Array;`, `ux: Float64Array;`, `uy: Float64Array;`, `dist: Float64Array;`, `fdDst: Float64Array;`, `fmDst: Float64Array;`, `outOffsets: Int32Array;`, `outDst: Int32Array;`, `outEdgeIdx: Int32Array;`, `r2Src: Int32Array;`, `r2Dst: Int32Array;`, `burnable: Uint8Array;`, `fd: Float64Array;`, `fm: Float64Array;`

## Function, Class & Component Breakdown
### function `mulberry32` (`L231–L239`, 9 lines)
```ts
function mulberry32(seed: number): () => number
```
- **Comment**: Deterministic Mulberry32 PRNG (100% reproducible across platforms)
- **Calls**: `imul`

### function `clamp` (`L241–L243`, 3 lines)
```ts
function clamp(v: number, lo: number, hi: number): number
```
- **Calls**: *(none)*

### function `sigmoid` (`L245–L247`, 3 lines)
```ts
function sigmoid(z: number): number
```
- **Calls**: `clamp`, `exp`

### function `logit` (`L249–L252`, 4 lines)
```ts
function logit(p: number, eps = 1e-5): number
```
- **Calls**: `clamp`, `log`

### function `roundN` (`L254–L257`, 4 lines)
```ts
function roundN(v: number, d = 4): number
```
- **Calls**: `round`

### function `median` (`L259–L264`, 6 lines)
```ts
function median(vals: number[]): number
```
- **Calls**: `floor`, `sort`

### function `circularDispersion` (`L266–L276`, 11 lines)
```ts
function circularDispersion(anglesDeg: number[]): number
```
- **Calls**: `clamp`, `cos`, `hypot`, `sin`

### function `evalMlpSingle` (`L278–L286`, 9 lines)
```ts
function evalMlpSingle(net: MlpNet, x: number[]): number
```
- **Calls**: `sigmoid`

### function `evalGbdt` (`L288–L299`, 12 lines)
```ts
function evalGbdt(model: GBDTModel, x: number[]): number
```
- **Calls**: `sigmoid`

### function `predictTransitionV2` (`L301–L324`, 24 lines)
```ts
function predictTransitionV2(
  tm: BlackoutV2Artifact["transitionModel"],
  fd: number,
  fm: number,
  slopeDeg: number,
  windTowardMs: number,
  distM: number,
): number
```
- **Calls**: `clamp`, `evalMlpSingle`, `logit`, `max`, `reduce`, `sigmoid`

### function `buildEdgeCache` (`L357–L450`, 94 lines)
```ts
function buildEdgeCache(terrain: BlackoutTerrainCell[]): EdgeCache
```
- **Calls**: `Float64Array`, `Int32Array`, `Uint8Array`, `abs`, `atan2`, `cell`, `push`

### function `buildSharpWeatherV2` (`L452–L457`, 6 lines)
```ts
function buildSharpWeatherV2(
  wpCausal: BlackoutWeatherPacket[],
  weatherRef: BlackoutWeatherRefRow[],
  cutoffStep: number,
  maxStep: number,
): { timeline: BlackoutV2WeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> }
```
- **Calls**: *(none)*

### function `localizedAdjust` (`L575–L578`, 4 lines)
```ts
function localizedAdjust(
  states: Int8Array[],
  burnable: Uint8Array,
  obsList: Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>,
  obsModel: BlackoutV2Artifact["observationModel"],
  dsTrustMap: Map<string, number>,
  gain: number,
  rng: () => number,
  kDef: number,
)
```
- **Calls**: *(none)*

### function `runHypothesis` (`L662–L666`, 5 lines)
```ts
function runHypothesis(
  edges: EdgeCache,
  model: BlackoutV2Artifact,
  tl: BlackoutV2WeatherPoint[],
  obsByStep: Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>,
  dsTrustMap: Map<string, number>,
  cutoffStep: number,
  hyp: BlackoutV2Hypothesis,
  M: number,
  useSensors: boolean,
```
- **Calls**: *(none)*

### function `evalBinaryMetricsV2` (`L807–L874`, 68 lines)
```ts
function evalBinaryMetricsV2(yTrue: number[], yProb: number[])
```
- **Calls**: `clamp`, `log`, `roundN`, `sort`

### export function `runBlackoutV2CheckpointInference` (`L876–L886`, 11 lines)
```ts
export function runBlackoutV2CheckpointInference(params:
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // THE BLACKOUT (PS1) — v2 Offline Deterministic Super-Ensemble TypeScript Engine.
   2 | // Runs 100% offline with zero Python runtime and zero mock data using the trained artifact:
   3 | //   storage/models/blackout_models_v2.json
   4 | //
   5 | // Upgrades over v1:
   6 | //   1. Sharp causal weather reconstruction (MAD + circular outlier rejection, linear interp + snap >=55 deg)
   7 | //   2. Hierarchical Spike-and-Slab 3-state observation likelihood (40-bin LUT, source quality discount)
   8 | //   3. Transition v2 Convex Ensemble (L2 LogReg + 2-seed Bagged MLP + GBDT)
   9 | //   4. 3-Hypothesis Coupled Localized EnKF Cellular Automaton (coherent binary particles, zero noisy-OR bias)
  10 | //      with deterministic Mulberry32 PRNG & exact P(U_cut=1 AND A_{cut+h}=1) horizon probabilities
  11 | //   5. 45 wind-invariant spatial/directional/thermal features (1-ring, 2-ring, upwind/downwind projections)
  12 | //   6. 4-Family Meta Super-Ensemble (EnKF-MC + L2 LogReg + Bagged MLP + GBDT + Platt Temperature Scaling)
  13 | //   7. Rich diagnostic grids for visualization: Error map, Physics-Prior vs Assimilated Lift, Ensemble std
  14 | 
  15 | import {
  16 |   BLACKOUT_CELL_SIZE_M,
  17 |   BLACKOUT_DIAG_M,
  18 |   BLACKOUT_GRID_H,
  19 |   BLACKOUT_GRID_W,
  20 |   BLACKOUT_TICK_MIN,
  21 |   BLACKOUT_TOTAL_CELLS,
  22 |   type BlackoutContainmentPlan,
  23 |   type BlackoutConflictEvent,
  24 |   type BlackoutResourceUnit,
  25 |   type BlackoutScenarioId,
  26 |   type BlackoutSourceId,
  27 |   type BlackoutTerrainCell,
  28 |   type BlackoutThermalPacket,
  29 |   type BlackoutTruthRow,
  30 |   type BlackoutWeatherPacket,
  31 |   type BlackoutWeatherRefRow,
  32 |   cellIdToIdx,
  33 |   circularMedianDeg,
  34 |   filterCausalThermalPackets,
  35 |   filterCausalWeatherPackets,
  36 |   idxToCellId,
  37 |   optimizeContainment,
  38 | } from "./blackoutEngine";
  39 | import { computePsi, type PsiReferenceMap, runUnsupervisedDawidSkene } from "./universalBlackoutAdapter";
  40 | 
  41 | export interface GBDTNode {
  42 |   leaf: boolean;
  43 |   value?: number;
  44 |   feature?: number;
  45 |   threshold?: number;
  46 |   gain?: number;
  47 |   left?: GBDTNode;
  48 |   right?: GBDTNode;
  49 | }
  50 | 
  51 | export interface GBDTModel {
  52 |   baseLogit: number;
  53 |   learningRate: number;
  54 |   trees: GBDTNode[];
  55 | }
  56 | 
  57 | export interface MlpNet {
  58 |   hiddenSize: number;
  59 |   W1: number[][];
  60 |   b1: number[];
  61 |   W2: number[];
  62 |   b2: number;
  63 | }
  64 | 
  65 | export interface BlackoutV2Hypothesis {
  66 |   id: string;
  67 |   mode: "fixed" | "geom";
  68 |   param: number;
  69 |   s_pow: number;
  70 |   hum_k: number;
  71 | }
  72 | 
  73 | export interface BlackoutV2Artifact {
  74 |   modelVersion: string;
  75 |   trainedAt: string;
  76 |   trainingDurationSec: number;
  77 |   seed: number;
  78 |   initialIgnitionCell: string;
  79 |   sources: BlackoutSourceId[];
  80 |   dataHygiene: Record<string, unknown>;
  81 |   transitionModel: {
  82 |     preprocessing: { means: number[]; stds: number[]; moistureMedian: number };
  83 |     blendWeights: { logistic: number; mlp: number; gbdt: number };
  84 |     logistic: { weights: number[]; bias: number };
  85 |     mlps: MlpNet[];
  86 |     gbdt: GBDTModel;
  87 |     metrics: Record<string, unknown>;
  88 |     featureImportance: Array<{ feature: string; weight: number; absWeight: number; gbdtGain: number }>;
  89 |     splitRows: { train: number; val: number; test: number };
  90 |     splitScenarios: { train: number; val: number; test: number };
  91 |   };
  92 |   observationModel: {
  93 |     bins: number;
  94 |     pooled: Array<{ mu: number; sigma: number; eps: number; spikeLo: number; spikeHi: number }>;
  95 |     pooledViz: Record<string, { bins: number[]; empiricalDensity: number[]; fittedPdf: number[]; count: number }>;
  96 |     sources: Record<
  97 |       BlackoutSourceId,
  98 |       {
  99 |         params: Array<{ mu: number; sigma: number; eps: number; spikeLo: number; spikeHi: number }>;
 100 |         logLik40: number[][];
 101 |         sampleCounts: { unburned: number; burned: number; burning: number };
 102 |         means: { unburned: number; burned: number; burning: number };
 103 |         empHist10: Record<string, number[]>;
 104 |         fpRateOver05: number;
 105 |         burnedFpOver05: number;
 106 |         recallOver05: number;
 107 |         lowQDiscount: number;
 108 |       }
 109 |     >;
 110 |     locoCvMetrics: Record<string, unknown>;
 111 |   };
 112 |   enkfConfig: {
 113 |     hypotheses: BlackoutV2Hypothesis[];
 114 |     gain: number;
 115 |     gainGrid: Array<{ gain: number; weightedLogLoss: number }>;
 116 |     particlesTrain: number;
 117 |     particlesRuntime: number;
 118 |   };
 119 |   metaHeads: {
 120 |     featureNames: string[];
 121 |     targets: Record<
 122 |       "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
 123 |       {
 124 |         means: number[];
 125 |         stds: number[];
 126 |         blendWeights: { enkf: number; logistic: number; mlp: number; gbdt: number };
 127 |         tempScale: { a: number; b: number };
 128 |         logistic: { weights: number[]; bias: number };
 129 |         mlps: MlpNet[];
 130 |         gbdt: GBDTModel;
 131 |         topFeatures: Array<{ feature: string; gainShare: number; lrWeight: number }>;
 132 |       }
 133 |     >;
 134 |   };
 135 |   cal01LocoEvaluation: Record<string, unknown>;
 136 |   cal01PerCutoff: Array<Record<string, unknown>>;
 137 |   scenarioSummaries: Record<string, unknown>;
 138 |   containmentSummary: Array<{
 139 |     scenarioId: string;
 140 |     cutoffStep: number;
 141 |     uaNew60: number;
 142 |     naiveNew60: number;
 143 |     uaActive: number;
 144 |     naiveActive: number;
 145 |   }>;
 146 | }
 147 | 
 148 | export interface BlackoutV2WeatherPoint {
 149 |   step: number;
 150 |   windSpeedMs: number;
 151 |   windFromDeg: number;
 152 |   tempC: number;
 153 |   humidityPct: number;
 154 |   uncertainty: number;
 155 |   source: "CAUSAL_WEATHER_PACKETS" | "INTERPOLATED_CAUSAL" | "PERSISTED_PRIOR" | "FORECAST_PERSISTENCE";
 156 | }
 157 | 
 158 | export interface BlackoutV2CheckpointInference {
 159 |   scenarioId: BlackoutScenarioId;
 160 |   cutoffStep: number;
 161 |   cutoffMinute: number;
 162 |   modelVersion: string;
 163 |   inferenceMs: number;
 164 |   particlesPerHypothesis: number;
 165 |   causalGateVerified: true;
 166 |   packetAudit: {
 167 |     totalScenarioPackets: number;
 168 |     causalPacketsAvailable: number;
 169 |     causalValidPackets: number;
 170 |     causalMissingDropped: number;
 171 |     causalNegativeSentinels: number;
 172 |     causalOverRangeDropped: number;
 173 |     futurePacketsBlocked: number;
 174 |     conflictGroups: number;
 175 |     coveredCells: number;
 176 |     blackoutBurnableCells: number;
 177 |     bySourceValid: Record<BlackoutSourceId, number>;
 178 |     weatherPacketsUsed: number;
 179 |     weatherFutureBlocked: number;
 180 |   };
 181 |   summary: {
 182 |     expectedBurningNow: number;
 183 |     expectedAffectedNow: number;
 184 |     expectedNew30m: number;
 185 |     expectedNew60m: number;
 186 |     physPriorBurningNow: number;
 187 |     coherentBurnBand90: [number, number];
 188 |     coherentNew60Band90: [number, number];
 189 |     oodRegime: "IN_DISTRIBUTION" | "MODERATE_SHIFT" | "SEVERE_OOD";
 190 |     maxPsi: number;
 191 |     meanUncertainty: number;
 192 |     meanEnsembleStd: number;
 193 |     maxConflict: number;
 194 |     nonBurnableMaxProb: number;
 195 |   };
 196 |   weatherAtCutoff: BlackoutV2WeatherPoint;
 197 |   weatherTimeline: BlackoutV2WeatherPoint[];
 198 |   detectedWindShifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }>;
 199 |   topConflicts: BlackoutConflictEvent[];
 200 |   grids: {
 201 |     pBurningNow: number[];
 202 |     pAffectedNow: number[];
 203 |     pNewAffected3: number[];
 204 |     pNewAffected6: number[];
 205 |     uncertainty: number[];
 206 |     ensembleStd: number[];
 207 |     physPriorBurn: number[];
 208 |     assimLiftBurn: number[];
 209 |     staleness: number[];
 210 |     conflict: number[];
 211 |     recentObsMean: number[];
 212 |   };
 213 |   containment: {
 214 |     uncertaintyAware: BlackoutContainmentPlan;
 215 |     naiveThermal: BlackoutContainmentPlan;
 216 |   };
 217 |   truthEval: {
 218 |     available: boolean;
 219 |     burningNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
 220 |     affectedNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
 221 |     newAffected3?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
 222 |     newAffected6?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
 223 |     truthBurning?: number[];
 224 |     truthAffected?: number[];
 225 |     truthNew3?: number[];
 226 |     truthNew6?: number[];
 227 |   };
 228 | }
 229 | 
 230 | // Deterministic Mulberry32 PRNG (100% reproducible across platforms)
 231 | function mulberry32(seed: number): () => number {
 232 |   let a = seed >>> 0;
 233 |   return () => {
 234 |     a = (a + 0x6d2b79f5) >>> 0;
 235 |     let t = Math.imul(a ^ (a >>> 15), 1 | a);
 236 |     t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
 237 |     return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
 238 |   };
 239 | }
 240 | 
 241 | function clamp(v: number, lo: number, hi: number): number {
 242 |   return v < lo ? lo : v > hi ? hi : v;
 243 | }
 244 | 
 245 | function sigmoid(z: number): number {
 246 |   return 1 / (1 + Math.exp(-clamp(z, -35, 35)));
 247 | }
 248 | 
 249 | function logit(p: number, eps = 1e-5): number {
 250 |   const c = clamp(p, eps, 1 - eps);
 251 |   return Math.log(c / (1 - c));
 252 | }
 253 | 
 254 | function roundN(v: number, d = 4): number {
 255 |   const f = 10 ** d;
 256 |   return Math.round(v * f) / f;
 257 | }
 258 | 
 259 | function median(vals: number[]): number {
 260 |   if (vals.length === 0) return Number.NaN;
 261 |   const s = [...vals].sort((a, b) => a - b);
 262 |   const m = Math.floor(s.length / 2);
 263 |   return s.length % 2 === 0 ? 0.5 * (s[m - 1] + s[m]) : s[m];
 264 | }
 265 | 
 266 | function circularDispersion(anglesDeg: number[]): number {
 267 |   if (anglesDeg.length <= 1) return 0;
 268 |   let sx = 0;
 269 |   let cy = 0;
 270 |   for (const a of anglesDeg) {
 271 |     const r = (a * Math.PI) / 180;
 272 |     sx += Math.sin(r);
 273 |     cy += Math.cos(r);
 274 |   }
 275 |   return clamp(1 - Math.hypot(sx / anglesDeg.length, cy / anglesDeg.length), 0, 1);
 276 | }
 277 | 
 278 | function evalMlpSingle(net: MlpNet, x: number[]): number {
 279 |   let z2 = net.b2;
 280 |   for (let h = 0; h < net.hiddenSize; h++) {
 281 |     let z1 = net.b1[h];
 282 |     for (let i = 0; i < x.length; i++) z1 += x[i] * net.W1[i][h];
 283 |     if (z1 > 0) z2 += z1 * net.W2[h];
 284 |   }
 285 |   return sigmoid(z2);
 286 | }
 287 | 
 288 | function evalGbdt(model: GBDTModel, x: number[]): number {
 289 |   let f = model.baseLogit;
 290 |   const lr = model.learningRate;
 291 |   for (let t = 0; t < model.trees.length; t++) {
 292 |     let node = model.trees[t];
 293 |     while (!node.leaf) {
 294 |       node = x[node.feature!] <= node.threshold! ? node.left! : node.right!;
 295 |     }
 296 |     f += lr * (node.value ?? 0);
 297 |   }
 298 |   return sigmoid(f);
 299 | }
 300 | 
 301 | function predictTransitionV2(
 302 |   tm: BlackoutV2Artifact["transitionModel"],
 303 |   fd: number,
 304 |   fm: number,
 305 |   slopeDeg: number,
 306 |   windTowardMs: number,
 307 |   distM: number,
 308 | ): number {
 309 |   const dry = clamp(1 - fm, 0, 1);
 310 |   const slp = Math.max(slopeDeg, 0);
 311 |   const wp = Math.max(windTowardMs, 0);
 312 |   const raw = [fd, fm, fd * dry, slopeDeg, slp, windTowardMs, wp, wp * wp, distM > 120 ? 1 : 0, wp * slp, dry * wp, 0];
 313 |   const { means, stds } = tm.preprocessing;
 314 |   const xs = new Array<number>(12);
 315 |   for (let i = 0; i < 12; i++) xs[i] = (raw[i] - means[i]) / stds[i];
 316 | 
 317 |   let zl = tm.logistic.bias;
 318 |   for (let i = 0; i < 12; i++) zl += xs[i] * tm.logistic.weights[i];
 319 |   const pLr = sigmoid(zl);
 320 |   const pMlp = tm.mlps.reduce((acc, net) => acc + evalMlpSingle(net, xs), 0) / tm.mlps.length;
 321 |   const bw = tm.blendWeights;
 322 |   const den = Math.max(bw.logistic + bw.mlp, 1e-6);
 323 |   return sigmoid((bw.logistic / den) * logit(pLr) + (bw.mlp / den) * logit(pMlp));
 324 | }
 325 | 
 326 | const NEIGHBORS_8 = [
 327 |   { dr: -1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: -1 },
 328 |   { dr: 1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: 1 },
 329 |   { dr: 0, dc: -1, distM: BLACKOUT_CELL_SIZE_M, ux: -1, uy: 0 },
 330 |   { dr: 0, dc: 1, distM: BLACKOUT_CELL_SIZE_M, ux: 1, uy: 0 },
 331 |   { dr: -1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
 332 |   { dr: -1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
 333 |   { dr: 1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
 334 |   { dr: 1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
 335 | ];
 336 | 
 337 | interface EdgeCache {
 338 |   src: Int32Array;
 339 |   dst: Int32Array;
 340 |   slope: Float64Array;
 341 |   ux: Float64Array;
 342 |   uy: Float64Array;
 343 |   dist: Float64Array;
 344 |   fdDst: Float64Array;
 345 |   fmDst: Float64Array;
 346 |   // Outgoing adjacency per src cell for blazing-fast active-front particle stepping!
 347 |   outOffsets: Int32Array;
 348 |   outDst: Int32Array;
 349 |   outEdgeIdx: Int32Array;
 350 |   r2Src: Int32Array;
 351 |   r2Dst: Int32Array;
 352 |   burnable: Uint8Array;
 353 |   fd: Float64Array;
 354 |   fm: Float64Array;
 355 | }
 356 | 
 357 | function buildEdgeCache(terrain: BlackoutTerrainCell[]): EdgeCache {
 358 |   const burnable = new Uint8Array(BLACKOUT_TOTAL_CELLS);
 359 |   const elev = new Float64Array(BLACKOUT_TOTAL_CELLS);
 360 |   const fd = new Float64Array(BLACKOUT_TOTAL_CELLS);
 361 |   const fm = new Float64Array(BLACKOUT_TOTAL_CELLS);
 362 |   for (const c of terrain) {
 363 |     burnable[c.idx] = c.burnable;
 364 |     elev[c.idx] = c.elevM;
 365 |     fd[c.idx] = c.fuelDensity;
 366 |     fm[c.idx] = c.fuelMoisture;
 367 |   }
 368 | 
 369 |   const srcA: number[] = [];
 370 |   const dstA: number[] = [];
 371 |   const slA: number[] = [];
 372 |   const uxA: number[] = [];
 373 |   const uyA: number[] = [];
 374 |   const diA: number[] = [];
 375 |   const fdA: number[] = [];
 376 |   const fmA: number[] = [];
 377 | 
 378 |   for (let r = 0; r < BLACKOUT_GRID_H; r++) {
 379 |     for (let c = 0; c < BLACKOUT_GRID_W; c++) {
 380 |       const d = r * BLACKOUT_GRID_W + c;
 381 |       if (burnable[d] === 0) continue;
 382 |       for (const nb of NEIGHBORS_8) {
 383 |         const sr = r - nb.dr;
 384 |         const sc = c - nb.dc;
 385 |         if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
 386 |         const s = sr * BLACKOUT_GRID_W + sc;
 387 |         srcA.push(s);
 388 |         dstA.push(d);
 389 |         slA.push((Math.atan2(elev[d] - elev[s], nb.distM) * 180) / Math.PI);
 390 |         uxA.push(nb.ux);
 391 |         uyA.push(nb.uy);
 392 |         diA.push(nb.distM);
 393 |         fdA.push(fd[d]);
 394 |         fmA.push(fm[d]);
 395 |       }
 396 |     }
 397 |   }
 398 | 
 399 |   // CSR outgoing adjacency by source cell (only active burning cells visited per step!)
 400 |   const counts = new Int32Array(BLACKOUT_TOTAL_CELLS);
 401 |   for (const s of srcA) counts[s]++;
 402 |   const outOffsets = new Int32Array(BLACKOUT_TOTAL_CELLS + 1);
 403 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) outOffsets[i + 1] = outOffsets[i] + counts[i];
 404 |   const cursor = Int32Array.from(outOffsets);
 405 |   const outDst = new Int32Array(srcA.length);
 406 |   const outEdgeIdx = new Int32Array(srcA.length);
 407 |   for (let e = 0; e < srcA.length; e++) {
 408 |     const pos = cursor[srcA[e]]++;
 409 |     outDst[pos] = dstA[e];
 410 |     outEdgeIdx[pos] = e;
 411 |   }
 412 | 
 413 |   // 2-ring neighborhood
 414 |   const r2Src: number[] = [];
 415 |   const r2Dst: number[] = [];
 416 |   for (let r = 0; r < BLACKOUT_GRID_H; r++) {
 417 |     for (let c = 0; c < BLACKOUT_GRID_W; c++) {
 418 |       const d = r * BLACKOUT_GRID_W + c;
 419 |       for (let dr = -2; dr <= 2; dr++) {
 420 |         for (let dc = -2; dc <= 2; dc++) {
 421 |           if (Math.abs(dr) <= 1 && Math.abs(dc) <= 1) continue;
 422 |           const sr = r - dr;
 423 |           const sc = c - dc;
 424 |           if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
 425 |           r2Src.push(sr * BLACKOUT_GRID_W + sc);
 426 |           r2Dst.push(d);
 427 |         }
 428 |       }
 429 |     }
 430 |   }
 431 | 
 432 |   return {
 433 |     src: Int32Array.from(srcA),
 434 |     dst: Int32Array.from(dstA),
 435 |     slope: Float64Array.from(slA),
 436 |     ux: Float64Array.from(uxA),
 437 |     uy: Float64Array.from(uyA),
 438 |     dist: Float64Array.from(diA),
 439 |     fdDst: Float64Array.from(fdA),
 440 |     fmDst: Float64Array.from(fmA),
 441 |     outOffsets,
 442 |     outDst,
 443 |     outEdgeIdx,
 444 |     r2Src: Int32Array.from(r2Src),
 445 |     r2Dst: Int32Array.from(r2Dst),
 446 |     burnable,
 447 |     fd,
 448 |     fm,
 449 |   };
 450 | }
 451 | 
 452 | function buildSharpWeatherV2(
 453 |   wpCausal: BlackoutWeatherPacket[],
 454 |   weatherRef: BlackoutWeatherRefRow[],
 455 |   cutoffStep: number,
 456 |   maxStep: number,
 457 | ): { timeline: BlackoutV2WeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> } {
 458 |   const byStep = new Map<number, BlackoutWeatherPacket[]>();
 459 |   for (const p of wpCausal) {
 460 |     const l = byStep.get(p.eventStep) ?? [];
 461 |     l.push(p);
 462 |     byStep.set(p.eventStep, l);
 463 |   }
 464 |   const obs = new Map<number, { ws: number; wd: number; tm: number; hm: number; disp: number; cnt: number }>();
 465 |   for (const [ev, g] of byStep.entries()) {
 466 |     const wsV = g.map((r) => r.windSpeedMs).filter((v): v is number => v !== null && Number.isFinite(v));
 467 |     const wdV = g.map((r) => r.windFromDeg).filter((v): v is number => v !== null && Number.isFinite(v));
 468 |     const tmV = g.map((r) => r.tempC).filter((v): v is number => v !== null && Number.isFinite(v));
 469 |     const hmV = g.map((r) => r.humidityPct).filter((v): v is number => v !== null && Number.isFinite(v));
 470 |     let ws = Number.NaN;
 471 |     if (wsV.length > 0) {
 472 |       const med = median(wsV);
 473 |       if (wsV.length >= 4) {
 474 |         const mad = median(wsV.map((v) => Math.abs(v - med))) + 0.4;
 475 |         const keep = wsV.filter((v) => Math.abs(v - med) <= 2.5 * mad);
 476 |         ws = keep.length > 0 ? median(keep) : med;
 477 |       } else {
 478 |         ws = med;
 479 |       }
 480 |     }
 481 |     let wd = Number.NaN;
 482 |     let disp = 0;
 483 |     if (wdV.length > 0) {
 484 |       const cm = circularMedianDeg(wdV);
 485 |       const keep = wdV.filter((v) => Math.abs(((v - cm + 540) % 360) - 180) <= 40);
 486 |       wd = circularMedianDeg(keep.length > 0 ? keep : wdV);
 487 |       disp = circularDispersion(keep.length > 0 ? keep : wdV);
 488 |     }
 489 |     obs.set(ev, {
 490 |       ws,
 491 |       wd,
 492 |       tm: tmV.length > 0 ? median(tmV) : Number.NaN,
 493 |       hm: hmV.length > 0 ? median(hmV) : Number.NaN,
 494 |       disp,
 495 |       cnt: wdV.length,
 496 |     });
 497 |   }
 498 | 
 499 |   const ref0 = weatherRef.filter((w) => w.hour === 0);
 500 |   const fbWs = ref0.length > 0 ? median(ref0.map((r) => r.windSpeedMs)) : 6.5;
 501 |   const fbWd = ref0.length > 0 ? circularMedianDeg(ref0.map((r) => r.windFromDeg)) : 74;
 502 |   const fbTm = ref0.length > 0 ? median(ref0.map((r) => r.tempC)) : 23;
 503 |   const fbHm = ref0.length > 0 ? median(ref0.map((r) => r.humidityPct)) : 45;
 504 | 
 505 |   const evs = Array.from(obs.entries())
 506 |     .filter(([, o]) => Number.isFinite(o.ws) && Number.isFinite(o.wd))
 507 |     .map(([e]) => e)
 508 |     .sort((a, b) => a - b);
 509 | 
 510 |   const timeline: BlackoutV2WeatherPoint[] = [];
 511 |   const shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> = [];
 512 |   let prevWd: number | null = null;
 513 | 
 514 |   for (let t = 0; t <= maxStep; t++) {
 515 |     let pt: BlackoutV2WeatherPoint;
 516 |     if (t <= cutoffStep && obs.has(t) && Number.isFinite(obs.get(t)!.ws) && Number.isFinite(obs.get(t)!.wd)) {
 517 |       const o = obs.get(t)!;
 518 |       pt = {
 519 |         step: t,
 520 |         windSpeedMs: roundN(o.ws, 3),
 521 |         windFromDeg: roundN(o.wd, 2),
 522 |         tempC: roundN(Number.isFinite(o.tm) ? o.tm : fbTm, 2),
 523 |         humidityPct: roundN(Number.isFinite(o.hm) ? o.hm : fbHm, 2),
 524 |         uncertainty: roundN(Math.min(1, o.disp * 1.4 + (o.cnt < 5 ? 0.2 : 0)), 4),
 525 |         source: "CAUSAL_WEATHER_PACKETS",
 526 |       };
 527 |     } else if (t <= cutoffStep) {
 528 |       const pr = evs.filter((e) => e <= t);
 529 |       const nx = evs.filter((e) => e > t);
 530 |       if (pr.length > 0 && nx.length > 0) {
 531 |         const e0 = pr[pr.length - 1];
 532 |         const e1 = nx[0];
 533 |         const a = (t - e0) / (e1 - e0);
 534 |         const o0 = obs.get(e0)!;
 535 |         const o1 = obs.get(e1)!;
 536 |         const diff = ((o1.wd - o0.wd + 540) % 360) - 180;
 537 |         const wd = Math.abs(diff) < 55 ? (o0.wd + a * diff + 360) % 360 : a < 0.5 ? o0.wd : o1.wd;
 538 |         pt = {
 539 |           step: t,
 540 |           windSpeedMs: roundN((1 - a) * o0.ws + a * o1.ws, 3),
 541 |           windFromDeg: roundN(wd, 2),
 542 |           tempC: roundN((1 - a) * (Number.isFinite(o0.tm) ? o0.tm : fbTm) + a * (Number.isFinite(o1.tm) ? o1.tm : fbTm), 2),
 543 |           humidityPct: roundN((1 - a) * (Number.isFinite(o0.hm) ? o0.hm : fbHm) + a * (Number.isFinite(o1.hm) ? o1.hm : fbHm), 2),
 544 |           uncertainty: roundN(Math.min(1, Math.max(o0.disp, o1.disp) * 1.5 + 0.1), 4),
 545 |           source: "INTERPOLATED_CAUSAL",
 546 |         };
 547 |       } else if (pr.length > 0) {
 548 |         const o = obs.get(pr[pr.length - 1])!;
 549 |         pt = {
 550 |           step: t,
 551 |           windSpeedMs: roundN(o.ws, 3),
 552 |           windFromDeg: roundN(o.wd, 2),
 553 |           tempC: roundN(Number.isFinite(o.tm) ? o.tm : fbTm, 2),
 554 |           humidityPct: roundN(Number.isFinite(o.hm) ? o.hm : fbHm, 2),
 555 |           uncertainty: 0.45,
 556 |           source: "PERSISTED_PRIOR",
 557 |         };
 558 |       } else {
 559 |         pt = { step: t, windSpeedMs: roundN(fbWs, 3), windFromDeg: roundN(fbWd, 2), tempC: roundN(fbTm, 2), humidityPct: roundN(fbHm, 2), uncertainty: 0.65, source: "PERSISTED_PRIOR" };
 560 |       }
 561 |     } else {
 562 |       const last = timeline[timeline.length - 1];
 563 |       pt = { ...last, step: t, source: "FORECAST_PERSISTENCE", uncertainty: roundN(Math.min(1, 0.3 + 0.08 * (t - cutoffStep)), 4) };
 564 |     }
 565 |     if (prevWd !== null && t <= cutoffStep) {
 566 |       const delta = Math.abs(((pt.windFromDeg - prevWd + 540) % 360) - 180);
 567 |       if (delta >= 22) shifts.push({ step: t, fromDeg: roundN(prevWd, 1), toDeg: roundN(pt.windFromDeg, 1), deltaDeg: roundN(delta, 1) });
 568 |     }
 569 |     prevWd = pt.windFromDeg;
 570 |     timeline.push(pt);
 571 |   }
 572 |   return { timeline, shifts };
 573 | }
 574 | 
 575 | function localizedAdjust(
 576 |   states: Int8Array[],
 577 |   burnable: Uint8Array,
 578 |   obsList: Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>,
 579 |   obsModel: BlackoutV2Artifact["observationModel"],
 580 |   dsTrustMap: Map<string, number>,
 581 |   gain: number,
 582 |   rng: () => number,
 583 |   kDef: number,
 584 | ) {
 585 |   const M = states.length;
 586 |   const byCell = new Map<number, Array<{ src: BlackoutSourceId; val: number; qh: number }>>();
 587 |   for (const o of obsList) {
 588 |     if (burnable[o.cIdx] === 0) continue;
 589 |     const l = byCell.get(o.cIdx) ?? [];
 590 |     l.push({ src: o.src, val: o.val, qh: o.qh });
 591 |     byCell.set(o.cIdx, l);
 592 |   }
 593 |   const nBins = obsModel.bins;
 594 | 
 595 |   for (const [cIdx, items] of byCell.entries()) {
 596 |     let llU = 0;
 597 |     let llR = 0;
 598 |     let llB = 0;
 599 |     for (const it of items) {
 600 |       const b = Math.min(Math.floor(it.val * nBins), nBins - 1);
 601 |       const sm = obsModel.sources[it.src] ?? obsModel.sources.SAT_A;
 602 |       const dsW = dsTrustMap.get(it.src) ?? 0.85;
 603 |       const qw = gain * dsW * (it.qh < 0.6 ? sm.lowQDiscount : 1.0) * (0.72 + 0.28 * clamp(it.qh, 0, 1));
 604 |       llU += qw * sm.logLik40[0][b];
 605 |       llR += qw * sm.logLik40[1][b];
 606 |       llB += qw * sm.logLik40[2][b];
 607 |     }
 608 |     const uIdx: number[] = [];
 609 |     const bIdx: number[] = [];
 610 |     const rIdx: number[] = [];
 611 |     for (let m = 0; m < M; m++) {
 612 |       const v = states[m][cIdx];
 613 |       if (v === 0) uIdx.push(m);
 614 |       else if (v > 0) bIdx.push(m);
 615 |       else rIdx.push(m);
 616 |     }
 617 |     // Strict Bayes (eps_p = 0): zero spontaneous distant ignition from false-positive spikes!
 618 |     if (uIdx.length === M || bIdx.length === M || rIdx.length === M) continue;
 619 |     const pu = (uIdx.length / M) * Math.exp(clamp(llU, -8, 8));
 620 |     const pr = (rIdx.length / M) * Math.exp(clamp(llR, -8, 8));
 621 |     const pb = (bIdx.length / M) * Math.exp(clamp(llB, -8, 8));
 622 |     const tot = pu + pr + pb;
 623 |     if (tot <= 1e-18) continue;
 624 | 
 625 |     let tgtB = Math.round((pb / tot) * M);
 626 |     const tgtR = Math.round((pr / tot) * M);
 627 |     let tgtU = M - tgtB - tgtR;
 628 |     if (tgtU < 0) {
 629 |       tgtB = Math.max(0, tgtB + tgtU);
 630 |       tgtU = 0;
 631 |     }
 632 | 
 633 |     const curBuckets = [uIdx, bIdx, rIdx];
 634 |     const tgtCounts = [tgtU, tgtB, tgtR];
 635 |     const surplus: number[] = [];
 636 |     for (let s = 0; s < 3; s++) {
 637 |       const diff = curBuckets[s].length - tgtCounts[s];
 638 |       if (diff > 0) {
 639 |         // Fisher-Yates partial shuffle
 640 |         const arr = curBuckets[s];
 641 |         for (let i = 0; i < diff; i++) {
 642 |           const j = i + Math.floor(rng() * (arr.length - i));
 643 |           const tmp = arr[i];
 644 |           arr[i] = arr[j];
 645 |           arr[j] = tmp;
 646 |           surplus.push(arr[i]);
 647 |         }
 648 |       }
 649 |     }
 650 |     let pos = 0;
 651 |     const vals = [0, 1, -1];
 652 |     for (let ti = 0; ti < 3; ti++) {
 653 |       const need = tgtCounts[ti] - curBuckets[ti].length;
 654 |       for (let k = 0; k < need && pos < surplus.length; k++) {
 655 |         const m = surplus[pos++];
 656 |         states[m][cIdx] = vals[ti] === 1 ? 1 + Math.floor(rng() * Math.max(1, kDef - 2)) : vals[ti];
 657 |       }
 658 |     }
 659 |   }
 660 | }
 661 | 
 662 | function runHypothesis(
 663 |   edges: EdgeCache,
 664 |   model: BlackoutV2Artifact,
 665 |   tl: BlackoutV2WeatherPoint[],
 666 |   obsByStep: Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>,
 667 |   dsTrustMap: Map<string, number>,
 668 |   cutoffStep: number,
 669 |   hyp: BlackoutV2Hypothesis,
 670 |   M: number,
 671 |   useSensors: boolean,
 672 |   seed: number,
 673 | ) {
 674 |   const rng = mulberry32(seed);
 675 |   const { burnable, outOffsets, outDst, outEdgeIdx } = edges;
 676 |   const initIdx = cellIdToIdx(model.initialIgnitionCell);
 677 |   const kDef = hyp.mode === "fixed" ? Math.round(hyp.param) : 5;
 678 | 
 679 |   // Cache log(1 - pe) per step
 680 |   const lpeTl: Float64Array[] = [new Float64Array(0)];
 681 |   for (let t = 1; t < tl.length; t++) {
 682 |     const w = tl[t];
 683 |     const wdBias = (hyp as { wd_bias?: number }).wd_bias ?? 0;
 684 |     const wsMult = (hyp as { ws_mult?: number }).ws_mult ?? 1;
 685 |     const th = (((w.windFromDeg + wdBias) % 360) * Math.PI) / 180;
 686 |     const wx = -Math.sin(th) * w.windSpeedMs * wsMult;
 687 |     const wy = -Math.cos(th) * w.windSpeedMs * wsMult;
 688 |     const mShift = (w.humidityPct - 45) * hyp.hum_k;
 689 |     const lpe = new Float64Array(edges.src.length);
 690 |     for (let e = 0; e < edges.src.length; e++) {
 691 |       const wt = wx * edges.ux[e] + wy * edges.uy[e];
 692 |       const fmAdj = clamp(edges.fmDst[e] + mShift, 0.03, 0.65);
 693 |       let pe = predictTransitionV2(model.transitionModel, edges.fdDst[e], fmAdj, edges.slope[e], wt, edges.dist[e]);
 694 |       if (hyp.s_pow !== 1) pe = clamp(1 - Math.pow(clamp(1 - pe, 1e-7, 1), hyp.s_pow), 0, 0.999);
 695 |       lpe[e] = Math.log(1 - clamp(pe, 0, 0.999));
 696 |     }
 697 |     lpeTl.push(lpe);
 698 |   }
 699 | 
 700 |   const states: Int8Array[] = Array.from({ length: M }, () => {
 701 |     const s = new Int8Array(BLACKOUT_TOTAL_CELLS);
 702 |     s[initIdx] = 1;
 703 |     return s;
 704 |   });
 705 | 
 706 |   if (useSensors && obsByStep.has(0)) {
 707 |     localizedAdjust(states, burnable, obsByStep.get(0)!, model.observationModel, dsTrustMap, model.enkfConfig.gain, rng, kDef);
 708 |   }
 709 | 
 710 |   const logNotIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);
 711 |   const touched: number[] = [];
 712 | 
 713 |   const stepParticles = (t: number) => {
 714 |     const lpe = lpeTl[t];
 715 |     for (let m = 0; m < M; m++) {
 716 |       const st = states[m];
 717 |       touched.length = 0;
 718 |       for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 719 |         if (st[i] <= 0) continue;
 720 |         const a = outOffsets[i];
 721 |         const b = outOffsets[i + 1];
 722 |         for (let k = a; k < b; k++) {
 723 |           const dst = outDst[k];
 724 |           if (st[dst] !== 0) continue;
 725 |           if (logNotIgn[dst] === 0) touched.push(dst);
 726 |           logNotIgn[dst] += lpe[outEdgeIdx[k]];
 727 |         }
 728 |       }
 729 |       // Burnout / age advance
 730 |       if (hyp.mode === "fixed") {
 731 |         const kMax = Math.round(hyp.param);
 732 |         for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 733 |           if (st[i] > 0) st[i] = st[i] >= kMax ? -1 : st[i] + 1;
 734 |         }
 735 |       } else {
 736 |         const pOut = hyp.param;
 737 |         for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 738 |           if (st[i] > 0 && rng() < pOut) st[i] = -1;
 739 |         }
 740 |       }
 741 |       // New ignitions
 742 |       for (let ti = 0; ti < touched.length; ti++) {
 743 |         const dst = touched[ti];
 744 |         const pIgn = 1 - Math.exp(logNotIgn[dst]);
 745 |         logNotIgn[dst] = 0;
 746 |         if (burnable[dst] === 1 && rng() < pIgn) st[dst] = 1;
 747 |       }
 748 |     }
 749 |   };
 750 | 
 751 |   for (let t = 1; t <= cutoffStep; t++) {
 752 |     stepParticles(t);
 753 |     if (useSensors && obsByStep.has(t)) {
 754 |       localizedAdjust(states, burnable, obsByStep.get(t)!, model.observationModel, dsTrustMap, model.enkfConfig.gain, rng, kDef);
 755 |     }
 756 |   }
 757 | 
 758 |   const pB = new Float64Array(BLACKOUT_TOTAL_CELLS);
 759 |   const pA = new Float64Array(BLACKOUT_TOTAL_CELLS);
 760 |   const totB = new Float64Array(M);
 761 |   const totA = new Float64Array(M);
 762 |   const uCut: Uint8Array[] = states.map((st, m) => {
 763 |     const u = new Uint8Array(BLACKOUT_TOTAL_CELLS);
 764 |     let bCnt = 0;
 765 |     let aCnt = 0;
 766 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 767 |       if (st[i] > 0) { pB[i] += 1; bCnt++; }
 768 |       if (st[i] !== 0) { pA[i] += 1; aCnt++; }
 769 |       else u[i] = 1;
 770 |     }
 771 |     totB[m] = bCnt;
 772 |     totA[m] = aCnt;
 773 |     return u;
 774 |   });
 775 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 776 |     if (burnable[i] === 0) {
 777 |       pB[i] = 0;
 778 |       pA[i] = 0;
 779 |     } else {
 780 |       pB[i] /= M;
 781 |       pA[i] /= M;
 782 |     }
 783 |   }
 784 | 
 785 |   const pN3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 786 |   const pN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 787 |   const totN6 = new Float64Array(M);
 788 |   for (let h = 1; h <= 6; h++) {
 789 |     stepParticles(cutoffStep + h);
 790 |     if (h === 3 || h === 6) {
 791 |       const out = h === 3 ? pN3 : pN6;
 792 |       for (let m = 0; m < M; m++) {
 793 |         const st = states[m];
 794 |         const uc = uCut[m];
 795 |         let nCnt = 0;
 796 |         for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 797 |           if (uc[i] === 1 && st[i] !== 0) { out[i] += 1; nCnt++; }
 798 |         }
 799 |         if (h === 6) totN6[m] = nCnt;
 800 |       }
 801 |       for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) out[i] = burnable[i] === 1 ? out[i] / M : 0;
 802 |     }
 803 |   }
 804 |   return { pB, pA, pN3, pN6, totB, totA, totN6 };
 805 | }
 806 | 
 807 | function evalBinaryMetricsV2(yTrue: number[], yProb: number[]) {
 808 |   const n = yTrue.length;
 809 |   let pos = 0;
 810 |   let ll = 0;
 811 |   let br = 0;
 812 |   let predSum = 0;
 813 |   let bestF1 = 0;
 814 |   let bestIoU = 0;
 815 |   for (let i = 0; i < n; i++) {
 816 |     const y = yTrue[i];
 817 |     const p = clamp(yProb[i], 1e-6, 1 - 1e-6);
 818 |     pos += y;
 819 |     predSum += yProb[i];
 820 |     ll -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
 821 |     br += (yProb[i] - y) ** 2;
 822 |   }
 823 |   for (const th of [0.15, 0.25, 0.35, 0.45, 0.55, 0.65]) {
 824 |     let tp = 0;
 825 |     let fp = 0;
 826 |     let fn = 0;
 827 |     for (let i = 0; i < n; i++) {
 828 |       const pr = yProb[i] >= th ? 1 : 0;
 829 |       if (pr === 1 && yTrue[i] === 1) tp++;
 830 |       else if (pr === 1) fp++;
 831 |       else if (yTrue[i] === 1) fn++;
 832 |     }
 833 |     const f1 = 2 * tp + fp + fn > 0 ? (2 * tp) / (2 * tp + fp + fn) : 0;
 834 |     if (f1 > bestF1) {
 835 |       bestF1 = f1;
 836 |       bestIoU = tp + fp + fn > 0 ? tp / (tp + fp + fn) : 0;
 837 |     }
 838 |   }
 839 |   const neg = n - pos;
 840 |   const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => yProb[a] - yProb[b]);
 841 |   let rankPos = 0;
 842 |   let i = 0;
 843 |   while (i < n) {
 844 |     let j = i;
 845 |     while (j + 1 < n && yProb[order[j + 1]] === yProb[order[i]]) j++;
 846 |     const avg = 0.5 * (i + j) + 1;
 847 |     for (let k = i; k <= j; k++) if (yTrue[order[k]] === 1) rankPos += avg;
 848 |     i = j + 1;
 849 |   }
 850 |   const rocAuc = pos > 0 && neg > 0 ? (rankPos - (pos * (pos + 1)) / 2) / (pos * neg) : 0.5;
 851 |   let tp = 0;
 852 |   let fp = 0;
 853 |   let prevRec = 0;
 854 |   let prAuc = 0;
 855 |   if (pos > 0) {
 856 |     for (let k = n - 1; k >= 0; k--) {
 857 |       if (yTrue[order[k]] === 1) tp++;
 858 |       else fp++;
 859 |       const rec = tp / pos;
 860 |       prAuc += (rec - prevRec) * (tp / (tp + fp));
 861 |       prevRec = rec;
 862 |     }
 863 |   }
 864 |   return {
 865 |     rocAuc: roundN(rocAuc, 4),
 866 |     prAuc: roundN(prAuc, 4),
 867 |     logLoss: roundN(ll / n, 4),
 868 |     brier: roundN(br / n, 4),
 869 |     f1: roundN(bestF1, 4),
 870 |     iou: roundN(bestIoU, 4),
 871 |     actualSum: pos,
 872 |     predSum: roundN(predSum, 1),
 873 |   };
 874 | }
 875 | 
 876 | export function runBlackoutV2CheckpointInference(params: {
 877 |   scenarioId: BlackoutScenarioId;
 878 |   cutoffStep: number;
 879 |   model: BlackoutV2Artifact;
 880 |   terrain: BlackoutTerrainCell[];
 881 |   weatherRef: BlackoutWeatherRefRow[];
 882 |   resources: BlackoutResourceUnit[];
 883 |   thermalPackets: BlackoutThermalPacket[];
 884 |   weatherPackets: BlackoutWeatherPacket[];
 885 |   truthRows?: BlackoutTruthRow[] | null;
 886 | }): BlackoutV2CheckpointInference {
 887 |   const tStart = performance.now();
 888 |   const { scenarioId, cutoffStep, model, terrain, weatherRef, resources, thermalPackets, weatherPackets, truthRows } = params;
 889 |   const edges = buildEdgeCache(terrain);
 890 |   const { burnable, fd, fm } = edges;
 891 |   const M = model.enkfConfig.particlesRuntime || 48;
 892 | 
 893 |   // HARD CAUSAL GATE
 894 |   const tpCausal = filterCausalThermalPackets(thermalPackets, cutoffStep);
 895 |   const wpCausal = filterCausalWeatherPackets(weatherPackets, cutoffStep);
 896 |   const { timeline: weatherTimeline, shifts: detectedWindShifts } = buildSharpWeatherV2(wpCausal, weatherRef, cutoffStep, cutoffStep + 6);
 897 | 
 898 |   const bySourceValid: Record<BlackoutSourceId, number> = { DRONE_A: 0, DRONE_B: 0, SAT_A: 0, GROUND_A: 0 };
 899 |   let causalMissingDropped = 0;
 900 |   let causalNegativeSentinels = 0;
 901 |   let causalOverRangeDropped = 0;
 902 |   let causalValidPackets = 0;
 903 | 
 904 |   const obsByStep = new Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>();
 905 |   const cellObsCnt = new Int32Array(BLACKOUT_TOTAL_CELLS);
 906 |   const cellLastEv = new Int32Array(BLACKOUT_TOTAL_CELLS).fill(-1);
 907 |   const wsum2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 908 |   const w2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 909 |   const wsum5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 910 |   const w5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 911 |   const wsum10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 912 |   const w10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 913 |   const recMax3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 914 |   const recMax6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 915 |   const recCntHot = new Float64Array(BLACKOUT_TOTAL_CELLS);
 916 |   const recCntCold = new Float64Array(BLACKOUT_TOTAL_CELLS);
 917 |   const llBurn5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 918 |   const llAff12 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 919 |   const cellConflict = new Float64Array(BLACKOUT_TOTAL_CELLS);
 920 |   const groupReadings = new Map<string, Array<{ sourceId: BlackoutSourceId; value: number; qualityHint: number; availableStep: number; cIdx: number; ev: number }>>();
 921 | 
 922 |   for (const p of tpCausal) {
 923 |     if (!p.isValid || p.thermalFrac === null) {
 924 |       if (p.anomalyReason === "MISSING") causalMissingDropped++;
 925 |       else if (p.anomalyReason === "NEGATIVE_SENTINEL") causalNegativeSentinels++;
 926 |       else if (p.anomalyReason === "OUT_OF_RANGE_OVER_1") causalOverRangeDropped++;
 927 |       continue;
 928 |     }
 929 |     causalValidPackets++;
 930 |     bySourceValid[p.sourceId]++;
 931 |     const list = obsByStep.get(p.eventStep) ?? [];
 932 |     list.push({ cIdx: p.cellIdx, src: p.sourceId, val: p.thermalFrac, qh: p.qualityHint });
 933 |     obsByStep.set(p.eventStep, list);
 934 | 
 935 |     const gk = `${p.cellIdx}:${p.eventStep}`;
 936 |     const gr = groupReadings.get(gk) ?? [];
 937 |     gr.push({ sourceId: p.sourceId, value: p.thermalFrac, qualityHint: p.qualityHint, availableStep: p.availableStep, cIdx: p.cellIdx, ev: p.eventStep });
 938 |     groupReadings.set(gk, gr);
 939 | 
 940 |     const age = Math.max(0, cutoffStep - p.eventStep);
 941 |     cellObsCnt[p.cellIdx]++;
 942 |     if (p.eventStep > cellLastEv[p.cellIdx]) cellLastEv[p.cellIdx] = p.eventStep;
 943 |     const k2 = Math.exp(-age / 2);
 944 |     wsum2[p.cellIdx] += k2 * p.thermalFrac;
 945 |     w2[p.cellIdx] += k2;
 946 |     const k5 = Math.exp(-age / 5);
 947 |     wsum5[p.cellIdx] += k5 * p.thermalFrac;
 948 |     w5[p.cellIdx] += k5;
 949 |     const k10 = Math.exp(-age / 10);
 950 |     wsum10[p.cellIdx] += k10 * p.thermalFrac;
 951 |     w10[p.cellIdx] += k10;
 952 |     if (age <= 3 && p.thermalFrac > recMax3[p.cellIdx]) recMax3[p.cellIdx] = p.thermalFrac;
 953 |     if (age <= 6) {
 954 |       if (p.thermalFrac > recMax6[p.cellIdx]) recMax6[p.cellIdx] = p.thermalFrac;
 955 |       if (p.thermalFrac >= 0.65) recCntHot[p.cellIdx] += 1;
 956 |       if (p.thermalFrac <= 0.3) recCntCold[p.cellIdx] += 1;
 957 |     }
 958 |     const sm = model.observationModel.sources[p.sourceId];
 959 |     const b = Math.min(Math.floor(p.thermalFrac * model.observationModel.bins), model.observationModel.bins - 1);
 960 |     const qw = p.qualityHint < 0.6 ? sm.lowQDiscount : 1.0;
 961 |     if (age <= 5) llBurn5[p.cellIdx] += qw * (sm.logLik40[2][b] - sm.logLik40[0][b]) * Math.exp(-age / 4);
 962 |     if (age <= 12) llAff12[p.cellIdx] += qw * (Math.max(sm.logLik40[1][b], sm.logLik40[2][b]) - sm.logLik40[0][b]) * Math.exp(-age / 8);
 963 |   }
 964 | 
 965 |   const conflictEvents: BlackoutConflictEvent[] = [];
 966 |   for (const readings of groupReadings.values()) {
 967 |     if (readings.length < 2) continue;
 968 |     let mn = 1;
 969 |     let mx = 0;
 970 |     for (const r of readings) {
 971 |       if (r.value < mn) mn = r.value;
 972 |       if (r.value > mx) mx = r.value;
 973 |     }
 974 |     const spread = mx - mn;
 975 |     const ci = readings[0].cIdx;
 976 |     const w = spread * Math.exp(-0.15 * Math.max(0, cutoffStep - readings[0].ev));
 977 |     if (w > cellConflict[ci]) cellConflict[ci] = w;
 978 |     if (spread >= 0.35) {
 979 |       conflictEvents.push({
 980 |         cellId: idxToCellId(ci),
 981 |         row: Math.floor(ci / BLACKOUT_GRID_W),
 982 |         col: ci % BLACKOUT_GRID_W,
 983 |         eventStep: readings[0].ev,
 984 |         spread: roundN(spread, 3),
 985 |         readings: readings.map((r) => ({ sourceId: r.sourceId, value: roundN(r.value, 3), qualityHint: roundN(r.qualityHint, 3), availableStep: r.availableStep })),
 986 |       });
 987 |     }
 988 |   }
 989 |   conflictEvents.sort((a, b) => b.eventStep - a.eventStep || b.spread - a.spread);
 990 | 
 991 |   // Live zero-label Dawid-Skene EM trust map strictly from causal valid packets
 992 |   const dsLive = runUnsupervisedDawidSkene(
 993 |     tpCausal
 994 |       .filter((p) => p.isValid && p.thermalFrac !== null)
 995 |       .map((p) => ({ groupKey: `${p.cellIdx}:${Math.floor(p.eventStep / 2)}`, sourceId: p.sourceId, value: p.thermalFrac! })),
 996 |   );
 997 |   const dsTrustMap = new Map<string, number>();
 998 |   for (const s of dsLive.sources) dsTrustMap.set(s.sourceId, s.trust);
 999 | 
1000 |   // Run assimilated hypotheses + 1 pure-physics prior
1001 |   const hyps = model.enkfConfig.hypotheses;
1002 |   const assOuts = hyps.map((h, hi) =>
1003 |     runHypothesis(edges, model, weatherTimeline, obsByStep, dsTrustMap, cutoffStep, h, M, true, model.seed + hi * 131 + cutoffStep),
1004 |   );
1005 |   const physPrior = runHypothesis(edges, model, weatherTimeline, obsByStep, dsTrustMap, cutoffStep, hyps[0], M, false, model.seed + 999 + cutoffStep);
1006 | 
1007 |   const ensB = new Float64Array(BLACKOUT_TOTAL_CELLS);
1008 |   const ensA = new Float64Array(BLACKOUT_TOTAL_CELLS);
1009 |   const ensN3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1010 |   const ensN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1011 |   const stdB = new Float64Array(BLACKOUT_TOTAL_CELLS);
1012 |   const stdA = new Float64Array(BLACKOUT_TOTAL_CELLS);
1013 |   const stdN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1014 | 
1015 |   const H = assOuts.length;
1016 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1017 |     let mb = 0, ma = 0, m3 = 0, m6 = 0;
1018 |     for (let h = 0; h < H; h++) {
1019 |       mb += assOuts[h].pB[i];
1020 |       ma += assOuts[h].pA[i];
1021 |       m3 += assOuts[h].pN3[i];
1022 |       m6 += assOuts[h].pN6[i];
1023 |     }
1024 |     mb /= H; ma /= H; m3 /= H; m6 /= H;
1025 |     ensB[i] = mb; ensA[i] = ma; ensN3[i] = m3; ensN6[i] = m6;
1026 |     let vb = 0, va = 0, v6 = 0;
1027 |     for (let h = 0; h < H; h++) {
1028 |       vb += (assOuts[h].pB[i] - mb) ** 2;
1029 |       va += (assOuts[h].pA[i] - ma) ** 2;
1030 |       v6 += (assOuts[h].pN6[i] - m6) ** 2;
1031 |     }
1032 |     stdB[i] = Math.sqrt(vb / H);
1033 |     stdA[i] = Math.sqrt(va / H);
1034 |     stdN6[i] = Math.sqrt(v6 / H);
1035 |   }
1036 | 
1037 |   // Spatial neighbor & wind-aligned directional features
1038 |   const wCut = weatherTimeline[cutoffStep];
1039 |   const th = (wCut.windFromDeg * Math.PI) / 180;
1040 |   const wdx = -Math.sin(th);
1041 |   const wdy = -Math.cos(th);
1042 | 
1043 |   const thEma2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1044 |   const thEma5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1045 |   const thEma10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1046 |   const staleness = new Float64Array(BLACKOUT_TOTAL_CELLS);
1047 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1048 |     thEma2[i] = w2[i] > 0 ? wsum2[i] / w2[i] : 0;
1049 |     thEma5[i] = w5[i] > 0 ? wsum5[i] / w5[i] : 0;
1050 |     thEma10[i] = w10[i] > 0 ? wsum10[i] / w10[i] : 0;
1051 |     staleness[i] = cellLastEv[i] >= 0 ? clamp((cutoffStep - cellLastEv[i]) / 18, 0, 1) : 1;
1052 |   }
1053 | 
1054 |   const max1B = new Float64Array(BLACKOUT_TOTAL_CELLS);
1055 |   const sum1B = new Float64Array(BLACKOUT_TOTAL_CELLS);
1056 |   const max1A = new Float64Array(BLACKOUT_TOTAL_CELLS);
1057 |   const sum1A = new Float64Array(BLACKOUT_TOTAL_CELLS);
1058 |   const cnt1 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1059 |   const obs1 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1060 |   const upB = new Float64Array(BLACKOUT_TOTAL_CELLS);
1061 |   const upA = new Float64Array(BLACKOUT_TOTAL_CELLS);
1062 |   const upW = new Float64Array(BLACKOUT_TOTAL_CELLS);
1063 |   const dnB = new Float64Array(BLACKOUT_TOTAL_CELLS);
1064 |   const dnA = new Float64Array(BLACKOUT_TOTAL_CELLS);
1065 |   const dnW = new Float64Array(BLACKOUT_TOTAL_CELLS);
1066 | 
1067 |   for (let e = 0; e < edges.src.length; e++) {
1068 |     const s = edges.src[e];
1069 |     const d = edges.dst[e];
1070 |     if (ensB[s] > max1B[d]) max1B[d] = ensB[s];
1071 |     if (ensA[s] > max1A[d]) max1A[d] = ensA[s];
1072 |     sum1B[d] += ensB[s];
1073 |     sum1A[d] += ensA[s];
1074 |     cnt1[d] += 1;
1075 |     obs1[d] += thEma5[s];
1076 |     const align = edges.ux[e] * wdx + edges.uy[e] * wdy;
1077 |     if (align > 0.25) {
1078 |       upB[d] += ensB[s] * align;
1079 |       upA[d] += ensA[s] * align;
1080 |       upW[d] += align;
1081 |     } else if (align < -0.25) {
1082 |       dnB[d] += ensB[s] * -align;
1083 |       dnA[d] += ensA[s] * -align;
1084 |       dnW[d] += -align;
1085 |     }
1086 |   }
1087 |   const sum2B = new Float64Array(BLACKOUT_TOTAL_CELLS);
1088 |   const sum2A = new Float64Array(BLACKOUT_TOTAL_CELLS);
1089 |   const cnt2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
1090 |   for (let e = 0; e < edges.r2Src.length; e++) {
1091 |     const s = edges.r2Src[e];
1092 |     const d = edges.r2Dst[e];
1093 |     sum2B[d] += ensB[s];
1094 |     sum2A[d] += ensA[s];
1095 |     cnt2[d] += 1;
1096 |   }
1097 | 
1098 |   // Live PSI OOD check -> automatic safe blending toward physics prior under domain shift!
1099 |   const psiRef = (model as unknown as { psiReference?: PsiReferenceMap }).psiReference;
1100 |   const psiWs = psiRef ? computePsi(psiRef.windSpeedMs, wpCausal.map((w) => w.windSpeedMs).filter((v): v is number => v !== null)) : 0;
1101 |   const psiHm = psiRef ? computePsi(psiRef.humidityPct, wpCausal.map((w) => w.humidityPct).filter((v): v is number => v !== null)) : 0;
1102 |   const psiTh = psiRef ? computePsi(psiRef.thermalFrac, tpCausal.filter((p) => p.isValid && p.thermalFrac !== null).map((p) => p.thermalFrac!)) : 0;
1103 |   const maxPsi = Math.max(psiWs, psiHm, psiTh);
1104 |   const oodRegime: "IN_DISTRIBUTION" | "MODERATE_SHIFT" | "SEVERE_OOD" =
1105 |     maxPsi < 0.1 ? "IN_DISTRIBUTION" : maxPsi < 0.25 ? "MODERATE_SHIFT" : "SEVERE_OOD";
1106 |   const oodAlpha = clamp((maxPsi - 0.1) / 0.25, 0, 0.65);
1107 | 
1108 |   // Apply 4-family Super-Ensemble Meta-Head per target (with live OOD safe blending!)
1109 |   const applyTarget = (
1110 |     name: "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
1111 |     ensArr: Float64Array,
1112 |   ): Float64Array => {
1113 |     const hd = model.metaHeads.targets[name];
1114 |     const out = new Float64Array(BLACKOUT_TOTAL_CELLS);
1115 |     const feat = new Array<number>(hd.means.length);
1116 |     const xs = new Array<number>(hd.means.length);
1117 |     const bw = hd.blendWeights;
1118 |     const ts = hd.tempScale;
1119 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1120 |       if (burnable[i] === 0) continue;
1121 |       feat[0] = logit(ensB[i]); feat[1] = logit(ensA[i]); feat[2] = logit(ensN3[i]); feat[3] = logit(ensN6[i]);
1122 |       feat[4] = ensB[i]; feat[5] = ensA[i]; feat[6] = ensN3[i]; feat[7] = ensN6[i];
1123 |       feat[8] = stdB[i]; feat[9] = stdA[i]; feat[10] = stdN6[i];
1124 |       feat[11] = assOuts[0].pB[i] - assOuts[H - 1].pB[i];
1125 |       feat[12] = assOuts[0].pA[i] - assOuts[H - 1].pA[i];
1126 |       feat[13] = ensB[i] - physPrior.pB[i];
1127 |       feat[14] = ensA[i] - physPrior.pA[i];
1128 |       feat[15] = ensN6[i] - physPrior.pN6[i];
1129 |       feat[16] = physPrior.pB[i]; feat[17] = physPrior.pA[i];
1130 |       feat[18] = max1B[i]; feat[19] = cnt1[i] > 0 ? sum1B[i] / cnt1[i] : 0;
1131 |       feat[20] = max1A[i]; feat[21] = cnt1[i] > 0 ? sum1A[i] / cnt1[i] : 0;
1132 |       feat[22] = cnt2[i] > 0 ? sum2B[i] / cnt2[i] : 0;
1133 |       feat[23] = cnt2[i] > 0 ? sum2A[i] / cnt2[i] : 0;
1134 |       feat[24] = upW[i] > 1e-3 ? upB[i] / upW[i] : 0;
1135 |       feat[25] = dnW[i] > 1e-3 ? dnB[i] / dnW[i] : 0;
1136 |       feat[26] = upW[i] > 1e-3 ? upA[i] / upW[i] : 0;
1137 |       feat[27] = dnW[i] > 1e-3 ? dnA[i] / dnW[i] : 0;
1138 |       feat[28] = cnt1[i] > 0 ? obs1[i] / cnt1[i] : 0;
1139 |       feat[29] = thEma2[i]; feat[30] = thEma5[i]; feat[31] = thEma10[i];
1140 |       feat[32] = recMax3[i]; feat[33] = recMax6[i]; feat[34] = recCntHot[i]; feat[35] = recCntCold[i];
1141 |       feat[36] = clamp(llBurn5[i], -10, 10); feat[37] = clamp(llAff12[i], -10, 10);
1142 |       feat[38] = staleness[i]; feat[39] = clamp(cellConflict[i], 0, 1); feat[40] = w2[i] > 0.05 ? 1 : 0;
1143 |       feat[41] = fd[i]; feat[42] = fm[i]; feat[43] = wCut.windSpeedMs; feat[44] = wCut.humidityPct;
1144 | 
1145 |       for (let j = 0; j < feat.length; j++) xs[j] = clamp((feat[j] - hd.means[j]) / hd.stds[j], -6, 6);
1146 |       let zl = hd.logistic.bias;
1147 |       for (let j = 0; j < xs.length; j++) zl += xs[j] * hd.logistic.weights[j];
1148 |       const pLr = sigmoid(zl);
1149 |       const pMlp = hd.mlps.reduce((acc, net) => acc + evalMlpSingle(net, xs), 0) / hd.mlps.length;
1150 |       const pGb = evalGbdt(hd.gbdt, xs);
1151 |       const raw = sigmoid(bw.enkf * logit(ensArr[i]) + bw.logistic * logit(pLr) + bw.mlp * logit(pMlp) + bw.gbdt * logit(pGb));
1152 |       const pMeta = sigmoid(ts.a * logit(raw) + ts.b);
1153 |       out[i] = sigmoid((1 - oodAlpha) * logit(pMeta) + oodAlpha * logit(ensArr[i]));
1154 |     }
1155 |     return out;
1156 |   };
1157 | 
1158 |   const finalB = applyTarget("burning_now", ensB);
1159 |   const finalA = applyTarget("affected_now", ensA);
1160 |   const finalN3 = applyTarget("new_affected_3", ensN3);
1161 |   const finalN6 = applyTarget("new_affected_6", ensN6);
1162 | 
1163 |   const uncertainty = new Float64Array(BLACKOUT_TOTAL_CELLS);
1164 |   const assimLift = new Float64Array(BLACKOUT_TOTAL_CELLS);
1165 |   let expB = 0, expA = 0, expN3 = 0, expN6 = 0, physSumB = 0;
1166 |   let uncSum = 0, stdSum = 0, burnCnt = 0, blackoutCells = 0, coveredCells = 0, maxConflict = 0;
1167 | 
1168 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1169 |     if (cellObsCnt[i] > 0) coveredCells++;
1170 |     if (cellConflict[i] > maxConflict) maxConflict = cellConflict[i];
1171 |     if (burnable[i] === 0) {
1172 |       finalB[i] = 0; finalA[i] = 0; finalN3[i] = 0; finalN6[i] = 0;
1173 |       continue;
1174 |     }
1175 |     burnCnt++;
1176 |     if (staleness[i] >= 0.75) blackoutCells++;
1177 |     if (finalA[i] < finalB[i]) finalA[i] = finalB[i];
1178 |     if (finalN6[i] < finalN3[i]) finalN6[i] = finalN3[i];
1179 |     const pb = clamp(finalB[i], 1e-6, 1 - 1e-6);
1180 |     const pa = clamp(finalA[i], 1e-6, 1 - 1e-6);
1181 |     const entB = -(pb * Math.log2(pb) + (1 - pb) * Math.log2(1 - pb));
1182 |     const entA = -(pa * Math.log2(pa) + (1 - pa) * Math.log2(1 - pa));
1183 |     uncertainty[i] = clamp(0.32 * entB + 0.22 * entA + 0.2 * stdB[i] * 2 + 0.16 * staleness[i] + 0.1 * clamp(cellConflict[i], 0, 1), 0, 1);
1184 |     assimLift[i] = finalB[i] - physPrior.pB[i];
1185 |     expB += finalB[i]; expA += finalA[i]; expN3 += finalN3[i]; expN6 += finalN6[i]; physSumB += physPrior.pB[i];
1186 |     uncSum += uncertainty[i]; stdSum += stdB[i];
1187 |   }
1188 | 
1189 |   const ua = optimizeContainment(burnable, fd, finalB, finalN3, finalN6, uncertainty, recMax6, resources, "UNCERTAINTY_AWARE");
1190 |   const nai = optimizeContainment(burnable, fd, finalB, finalN3, finalN6, uncertainty, recMax6, resources, "NAIVE_THERMAL");
1191 | 
1192 |   let truthEval: BlackoutV2CheckpointInference["truthEval"] = { available: false };
1193 |   if (truthRows && truthRows.length === BLACKOUT_TOTAL_CELLS) {
1194 |     const sorted = [...truthRows].sort((a, b) => a.cellIdx - b.cellIdx);
1195 |     const tb = sorted.map((r) => r.burningNow);
1196 |     const ta = sorted.map((r) => r.affectedNow);
1197 |     const t3 = sorted.map((r) => r.newAffected3);
1198 |     const t6 = sorted.map((r) => r.newAffected6);
1199 |     truthEval = {
1200 |       available: true,
1201 |       burningNow: evalBinaryMetricsV2(tb, Array.from(finalB)),
1202 |       affectedNow: evalBinaryMetricsV2(ta, Array.from(finalA)),
1203 |       newAffected3: evalBinaryMetricsV2(t3, Array.from(finalN3)),
1204 |       newAffected6: evalBinaryMetricsV2(t6, Array.from(finalN6)),
1205 |       truthBurning: tb, truthAffected: ta, truthNew3: t3, truthNew6: t6,
1206 |     };
1207 |   }
1208 | 
1209 |   // Coherent particle-sum 90% area bands (fixes independent-cell variance underestimate!)
1210 |   let ensSumB = 0;
1211 |   let ensSumN6 = 0;
1212 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1213 |     ensSumB += ensB[i];
1214 |     ensSumN6 += ensN6[i];
1215 |   }
1216 |   const bShift = expB - ensSumB;
1217 |   const n6Shift = expN6 - ensSumN6;
1218 |   const burnSamples = assOuts.flatMap((o) => Array.from(o.totB, (v) => Math.max(0, v + bShift))).sort((a, b) => a - b);
1219 |   const n6Samples = assOuts.flatMap((o) => Array.from(o.totN6, (v) => Math.max(0, v + n6Shift))).sort((a, b) => a - b);
1220 |   const qBand = (arr: number[]): [number, number] =>
1221 |     arr.length === 0
1222 |       ? [0, 0]
1223 |       : [roundN(arr[Math.floor(0.05 * (arr.length - 1))], 1), roundN(arr[Math.min(arr.length - 1, Math.ceil(0.95 * (arr.length - 1)))], 1)];
1224 | 
1225 |   const arr = (a: Float64Array) => Array.from(a, (v) => roundN(v, 4));
1226 |   return {
1227 |     scenarioId,
1228 |     cutoffStep,
1229 |     cutoffMinute: cutoffStep * BLACKOUT_TICK_MIN,
1230 |     modelVersion: model.modelVersion,
1231 |     inferenceMs: roundN(performance.now() - tStart, 1),
1232 |     particlesPerHypothesis: M,
1233 |     causalGateVerified: true,
1234 |     packetAudit: {
1235 |       totalScenarioPackets: thermalPackets.length,
1236 |       causalPacketsAvailable: tpCausal.length,
1237 |       causalValidPackets,
1238 |       causalMissingDropped,
1239 |       causalNegativeSentinels,
1240 |       causalOverRangeDropped,
1241 |       futurePacketsBlocked: thermalPackets.length - tpCausal.length,
1242 |       conflictGroups: conflictEvents.length,
1243 |       coveredCells,
1244 |       blackoutBurnableCells: blackoutCells,
1245 |       bySourceValid,
1246 |       weatherPacketsUsed: wpCausal.length,
1247 |       weatherFutureBlocked: weatherPackets.length - wpCausal.length,
1248 |     },
1249 |     summary: {
1250 |       expectedBurningNow: roundN(expB, 1),
1251 |       expectedAffectedNow: roundN(expA, 1),
1252 |       expectedNew30m: roundN(expN3, 1),
1253 |       expectedNew60m: roundN(expN6, 1),
1254 |       physPriorBurningNow: roundN(physSumB, 1),
1255 |       coherentBurnBand90: qBand(burnSamples),
1256 |       coherentNew60Band90: qBand(n6Samples),
1257 |       oodRegime,
1258 |       maxPsi: roundN(maxPsi, 4),
1259 |       meanUncertainty: roundN(uncSum / Math.max(burnCnt, 1), 4),
1260 |       meanEnsembleStd: roundN(stdSum / Math.max(burnCnt, 1), 4),
1261 |       maxConflict: roundN(clamp(maxConflict, 0, 1), 3),
1262 |       nonBurnableMaxProb: 0,
1263 |     },
1264 |     weatherAtCutoff: wCut,
1265 |     weatherTimeline,
1266 |     detectedWindShifts,
1267 |     topConflicts: conflictEvents.slice(0, 24),
1268 |     grids: {
1269 |       pBurningNow: arr(finalB),
1270 |       pAffectedNow: arr(finalA),
1271 |       pNewAffected3: arr(finalN3),
1272 |       pNewAffected6: arr(finalN6),
1273 |       uncertainty: arr(uncertainty),
1274 |       ensembleStd: arr(stdB),
1275 |       physPriorBurn: arr(physPrior.pB),
1276 |       assimLiftBurn: arr(assimLift),
1277 |       staleness: arr(staleness),
1278 |       conflict: arr(Float64Array.from(cellConflict, (v) => clamp(v, 0, 1))),
1279 |       recentObsMean: arr(thEma5),
1280 |     },
1281 |     containment: { uncertaintyAware: ua, naiveThermal: nai },
1282 |     truthEval,
1283 |   };
1284 | }
1285 | 
```
