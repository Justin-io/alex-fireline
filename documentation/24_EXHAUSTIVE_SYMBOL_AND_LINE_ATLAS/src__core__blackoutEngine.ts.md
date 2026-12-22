# Line-by-Line Atlas: `src/core/blackoutEngine.ts`

- **File**: [`src/core/blackoutEngine.ts`](../../src/core/blackoutEngine.ts)
- **Total Lines**: `1165`
- **Imports**: `0` · **Types/Interfaces/Enums**: `18` · **Functions/Classes/Components**: `18` · **Constants**: `8`



## Imports
*(none)*

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L14–L14` | `export BLACKOUT_GRID_W` | `export const BLACKOUT_GRID_W = 64;` |
| `L15–L15` | `export BLACKOUT_GRID_H` | `export const BLACKOUT_GRID_H = 64;` |
| `L16–L16` | `export BLACKOUT_TOTAL_CELLS` | `export const BLACKOUT_TOTAL_CELLS = BLACKOUT_GRID_W * BLACKOUT_GRID_H; // 4,096` |
| `L17–L17` | `export BLACKOUT_CELL_SIZE_M` | `export const BLACKOUT_CELL_SIZE_M = 100;` |
| `L18–L18` | `export BLACKOUT_DIAG_M` | `export const BLACKOUT_DIAG_M = Math.SQRT2 * BLACKOUT_CELL_SIZE_M;` |
| `L19–L19` | `export BLACKOUT_TICK_MIN` | `export const BLACKOUT_TICK_MIN = 10;` |
| `L20–L20` | `export BLACKOUT_SOURCES` | `export const BLACKOUT_SOURCES = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"] as const;` |
| `L267–L267` | `NEIGHBORS_8` | `const NEIGHBORS_8: Array<{ dr: number; dc: number; distM: number; ux: number; uy: number }> = [` |

## Types, Interfaces & Enums
### export type `BlackoutSourceId` (`L21–L21`)
```ts
export type BlackoutSourceId = (typeof BLACKOUT_SOURCES)[number];
```

### export type `BlackoutScenarioId` (`L22–L22`)
```ts
export type BlackoutScenarioId = "CAL01" | "BLIND01" | "BLIND02";
```

### export interface `BlackoutTerrainCell` (`L24–L34`)
- **Body (9 lines)**: `cellId: string;`, `idx: number;`, `row: number;`, `col: number;`, `elevM: number;`, `fuelDensity: number;`, `fuelMoisture: number;`, `landCover: "forest" \| "shrub" \| "grass" \| "rock";`, `burnable: 0 \| 1;`

### export interface `BlackoutWeatherRefRow` (`L36–L43`)
- **Body (6 lines)**: `stationId: string;`, `hour: number;`, `windSpeedMs: number;`, `windFromDeg: number;`, `tempC: number;`, `humidityPct: number;`

### export interface `BlackoutResourceUnit` (`L45–L51`)
- **Body (5 lines)**: `unitId: string;`, `startCell: string;`, `speedMPerMin: number;`, `capacityCells: number;`, `cooldownMin: number;`

### export interface `BlackoutThermalPacket` (`L53–L66`)
- **Body (12 lines)**: `scenarioId: BlackoutScenarioId;`, `packetId: string;`, `sourceId: BlackoutSourceId;`, `cellId: string;`, `cellIdx: number;`, `eventStep: number;`, `availableStep: number;`, `thermalFrac: number \| null;`, `isValid: boolean;`, `anomalyReason: "OK" \| "MISSING" \| "NEGATIVE_SENTINEL" \| "`, `qualityHint: number;`, `rawUnit: string;`

### export interface `BlackoutWeatherPacket` (`L68–L79`)
- **Body (10 lines)**: `scenarioId: BlackoutScenarioId;`, `packetId: string;`, `stationId: string;`, `eventStep: number;`, `availableStep: number;`, `windSpeedMs: number \| null;`, `windFromDeg: number \| null;`, `tempC: number \| null;`, `humidityPct: number \| null;`, `speedUnit: string;`

### export interface `BlackoutTruthRow` (`L81–L88`)
- **Body (6 lines)**: `cellIdx: number;`, `burningNow: 0 \| 1;`, `affectedNow: 0 \| 1;`, `newAffected3: 0 \| 1;`, `newAffected6: 0 \| 1;`, `burnable: 0 \| 1;`

### export interface `BlackoutTransitionArtifact` (`L90–L104`)
- **Body (13 lines)**: `winner: "mlp_2layer" \| "logistic_l2";`, `featureNames: string[];`, `preprocessing: {`, `means: number[];`, `stds: number[];`, `moistureMedian: number;`, `};`, `logistic: { l2: number; weights: number[]; bias: number; thr`, `mlp: { hiddenSize: number; W1: number[][]; b1: number[]; W2:`, `metrics: Record<string, unknown>;`, `featureImportance: Array<{ feature: string; weight: number; `, `splitRows: { train: number; val: number; test: number };`, `splitScenarios: { train: number; val: number; test: number }`

### export interface `BlackoutSourceLik` (`L106–L114`)
- **Body (7 lines)**: `probs: number[][];`, `logLik: number[][];`, `sampleCounts: { unburned: number; burned: number; burning: n`, `means: { unburned: number; burned: number; burning: number }`, `fpRateOver05: number;`, `burnedFpOver05: number;`, `recallOver05: number;`

### export interface `BlackoutModelArtifact` (`L116–L153`)
- **Body (36 lines)**: `modelVersion: string;`, `trainedAt: string;`, `trainingDurationSec: number;`, `initialIgnitionCell: string;`, `dataHygiene: Record<string, unknown>;`, `transitionModel: BlackoutTransitionArtifact;`, `observationModel: {`, `bins: number;`, `alpha: number;`, `sources: Record<BlackoutSourceId, BlackoutSourceLik>;`, `locoCvMetrics: Record<string, unknown>;`, `};`, `hmmConfig: {`, `burnDurationK: number;`, `spreadScale: number;`, `obsWeight: number;`, `weightedLogLoss: number;`, `tuningGrid: Array<{ k: number; spreadScale: number; obsWeigh`

### export interface `BlackoutWeatherPoint` (`L155–L163`)
- **Body (7 lines)**: `step: number;`, `windSpeedMs: number;`, `windFromDeg: number;`, `tempC: number;`, `humidityPct: number;`, `uncertainty: number;`, `source: "CAUSAL_WEATHER_PACKETS" \| "PERSISTED_PRIOR" \| "FO`

### export interface `BlackoutConflictEvent` (`L165–L172`)
- **Body (6 lines)**: `cellId: string;`, `row: number;`, `col: number;`, `eventStep: number;`, `spread: number;`, `readings: Array<{ sourceId: BlackoutSourceId; value: number;`

### export interface `BlackoutUnitTarget` (`L174–L183`)
- **Body (8 lines)**: `cellId: string;`, `row: number;`, `col: number;`, `travelMin: number;`, `pBurningNow: number;`, `pNewAffected6: number;`, `uncertainty: number;`, `priorityScore: number;`

### export interface `BlackoutUnitAssignment` (`L185–L195`)
- **Body (9 lines)**: `unitId: string;`, `startCell: string;`, `speedMPerMin: number;`, `capacityCells: number;`, `cooldownMin: number;`, `assignedCount: number;`, `remainingCapacity: number;`, `totalRouteTimeMin: number;`, `targets: BlackoutUnitTarget[];`

### export interface `BlackoutContainmentPlan` (`L197–L203`)
- **Body (5 lines)**: `strategy: "UNCERTAINTY_AWARE" \| "NAIVE_THERMAL";`, `totalCellsAssigned: number;`, `expectedNewSpreadCovered60m: number;`, `expectedActiveFrontCovered: number;`, `units: BlackoutUnitAssignment[];`

### export interface `BlackoutCheckpointInference` (`L205–L265`)
- **Body (59 lines)**: `scenarioId: BlackoutScenarioId;`, `cutoffStep: number;`, `cutoffMinute: number;`, `modelVersion: string;`, `inferenceMs: number;`, `causalGateVerified: true;`, `packetAudit: {`, `totalScenarioPackets: number;`, `causalPacketsAvailable: number;`, `causalValidPackets: number;`, `causalMissingDropped: number;`, `causalNegativeSentinels: number;`, `causalOverRangeDropped: number;`, `futurePacketsBlocked: number;`, `conflictGroups: number;`, `coveredCells: number;`, `blackoutBurnableCells: number;`, `bySourceValid: Record<BlackoutSourceId, number>;`

### interface `PrecomputedEdges` (`L413–L425`)
- **Body (11 lines)**: `src: Int32Array;`, `dst: Int32Array;`, `slopeDeg: Float64Array;`, `ux: Float64Array;`, `uy: Float64Array;`, `distM: Float64Array;`, `fdDst: Float64Array;`, `fmDst: Float64Array;`, `burnable: Uint8Array;`, `fd: Float64Array;`, `fm: Float64Array;`

## Function, Class & Component Breakdown
### export function `cellIdToIdx` (`L278–L280`, 3 lines)
```ts
export function cellIdToIdx(cellId: string): number
```
- **Calls**: `parseInt`, `slice`

### export function `idxToCellId` (`L282–L284`, 3 lines)
```ts
export function idxToCellId(idx: number): string
```
- **Calls**: `padStart`

### function `clamp` (`L286–L288`, 3 lines)
```ts
function clamp(v: number, lo: number, hi: number): number
```
- **Calls**: *(none)*

### function `sigmoid` (`L290–L292`, 3 lines)
```ts
function sigmoid(z: number): number
```
- **Calls**: `clamp`, `exp`

### function `logit` (`L294–L297`, 4 lines)
```ts
function logit(p: number, eps = 1e-5): number
```
- **Calls**: `clamp`, `log`

### function `roundN` (`L299–L302`, 4 lines)
```ts
function roundN(v: number, d = 4): number
```
- **Calls**: `round`

### function `median` (`L304–L309`, 6 lines)
```ts
function median(vals: number[]): number
```
- **Calls**: `floor`, `sort`

### export function `circularMedianDeg` (`L311–L323`, 13 lines)
```ts
export function circularMedianDeg(anglesDeg: number[]): number
```
- **Calls**: `atan2`, `cos`, `map`, `median`, `sin`

### function `circularDispersion` (`L325–L336`, 12 lines)
```ts
function circularDispersion(anglesDeg: number[]): number
```
- **Calls**: `clamp`, `cos`, `hypot`, `roundN`, `sin`

### export function `filterCausalThermalPackets` (`L339–L344`, 6 lines)
```ts
export function filterCausalThermalPackets(
  packets: BlackoutThermalPacket[],
  cutoffStep: number,
): BlackoutThermalPacket[]
```
- **Comment**: Strict causal filter: ONLY packets arrived (availableStep <= cutoff) and measured (eventStep <= cutoff).
- **Calls**: `filter`

### export function `filterCausalWeatherPackets` (`L346–L351`, 6 lines)
```ts
export function filterCausalWeatherPackets(
  packets: BlackoutWeatherPacket[],
  cutoffStep: number,
): BlackoutWeatherPacket[]
```
- **Calls**: `filter`

### export function `normalizeThermalReading` (`L354–L357`, 4 lines)
```ts
export function normalizeThermalReading(
  rawValue: string,
  unit: string,
): { thermalFrac: number | null; isValid: boolean; reason: BlackoutThermalPacket["anomalyReason"] }
```
- **Comment**: Canonical unit normalization and sentinel rejection for raw thermal readings.
- **Calls**: *(none)*

### function `predictSingleTransitionProb` (`L368–L411`, 44 lines)
```ts
function predictSingleTransitionProb(
  model: BlackoutTransitionArtifact,
  fuelDensity: number,
  moisture: number,
  slopeDeg: number,
  windTowardMs: number,
  distM: number,
): number
```
- **Calls**: `Float64Array`, `clamp`, `max`, `sigmoid`

### function `buildEdges` (`L427–L482`, 56 lines)
```ts
function buildEdges(terrain: BlackoutTerrainCell[]): PrecomputedEdges
```
- **Calls**: `Float64Array`, `Uint8Array`, `atan2`, `push`

### function `reconstructWeatherTimeline` (`L484–L489`, 6 lines)
```ts
function reconstructWeatherTimeline(
  wpCausal: BlackoutWeatherPacket[],
  weatherRef: BlackoutWeatherRefRow[],
  cutoffStep: number,
  maxStep: number,
): { timeline: BlackoutWeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> }
```
- **Calls**: *(none)*

### function `evalBinaryMetrics` (`L599–L649`, 51 lines)
```ts
function evalBinaryMetrics(yTrue: number[], yProb: number[])
```
- **Calls**: `clamp`, `log`, `reverse`, `roundN`, `sort`

### export function `optimizeContainment` (`L651–L741`, 91 lines)
```ts
export function optimizeContainment(
  burnable: Uint8Array,
  fd: Float64Array,
  pBurning: Float64Array,
  pNew3: Float64Array,
  pNew6: Float64Array,
  uncertainty: Float64Array,
  recentObsMax: Float64Array,
  resources: BlackoutResourceUnit[],
  strategy: "UNCERTAINTY_AWARE" | "NAIVE_THERMAL",
```
- **Calls**: `Float64Array`, `Uint8Array`, `cellIdToIdx`, `floor`, `hypot`, `idxToCellId`, `max`, `push`, `roundN`

### export function `runBlackoutCheckpointInference` (`L743–L753`, 11 lines)
```ts
export function runBlackoutCheckpointInference(params:
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // THE BLACKOUT (PS1) — Pure Offline Deterministic TypeScript Engine.
   2 | // Executes strictly causally (available_step <= cutoff_step AND event_step <= cutoff_step)
   3 | // using real trained model artifacts (storage/models/blackout_models_v1.json) and zero mocks.
   4 | //
   5 | // Core capabilities:
   6 | //   1. Data Hygiene & Anomaly Detection (dedup, unit normalization, sentinel rejection)
   7 | //   2. Causal Weather Timeline Reconstruction (circular median + MAD outlier filter)
   8 | //   3. Multi-Source Conflict Detection (same cell/step disagreement across DRONE_A/B, SAT_A, GROUND_A)
   9 | //   4. Semi-Markov 3-State Bayesian-ML Filter (age-bucketed burning states + ML ignition model)
  10 | //   5. Probabilistic 30m & 60m New-Spread Forecast (exact P(U_t=1 AND A_{t+h}=1) identity)
  11 | //   6. Calibrated LOCO-CV Stacking Head (wind-invariant probability refinement)
  12 | //   7. Uncertainty-Aware Containment Optimizer (exact U1..U6 operational constraints)
  13 | 
  14 | export const BLACKOUT_GRID_W = 64;
  15 | export const BLACKOUT_GRID_H = 64;
  16 | export const BLACKOUT_TOTAL_CELLS = BLACKOUT_GRID_W * BLACKOUT_GRID_H; // 4,096
  17 | export const BLACKOUT_CELL_SIZE_M = 100;
  18 | export const BLACKOUT_DIAG_M = Math.SQRT2 * BLACKOUT_CELL_SIZE_M;
  19 | export const BLACKOUT_TICK_MIN = 10;
  20 | export const BLACKOUT_SOURCES = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"] as const;
  21 | export type BlackoutSourceId = (typeof BLACKOUT_SOURCES)[number];
  22 | export type BlackoutScenarioId = "CAL01" | "BLIND01" | "BLIND02";
  23 | 
  24 | export interface BlackoutTerrainCell {
  25 |   cellId: string;
  26 |   idx: number;
  27 |   row: number;
  28 |   col: number;
  29 |   elevM: number;
  30 |   fuelDensity: number;
  31 |   fuelMoisture: number;
  32 |   landCover: "forest" | "shrub" | "grass" | "rock";
  33 |   burnable: 0 | 1;
  34 | }
  35 | 
  36 | export interface BlackoutWeatherRefRow {
  37 |   stationId: string;
  38 |   hour: number;
  39 |   windSpeedMs: number;
  40 |   windFromDeg: number;
  41 |   tempC: number;
  42 |   humidityPct: number;
  43 | }
  44 | 
  45 | export interface BlackoutResourceUnit {
  46 |   unitId: string;
  47 |   startCell: string;
  48 |   speedMPerMin: number;
  49 |   capacityCells: number;
  50 |   cooldownMin: number;
  51 | }
  52 | 
  53 | export interface BlackoutThermalPacket {
  54 |   scenarioId: BlackoutScenarioId;
  55 |   packetId: string;
  56 |   sourceId: BlackoutSourceId;
  57 |   cellId: string;
  58 |   cellIdx: number;
  59 |   eventStep: number;
  60 |   availableStep: number;
  61 |   thermalFrac: number | null;
  62 |   isValid: boolean;
  63 |   anomalyReason: "OK" | "MISSING" | "NEGATIVE_SENTINEL" | "OUT_OF_RANGE_OVER_1";
  64 |   qualityHint: number;
  65 |   rawUnit: string;
  66 | }
  67 | 
  68 | export interface BlackoutWeatherPacket {
  69 |   scenarioId: BlackoutScenarioId;
  70 |   packetId: string;
  71 |   stationId: string;
  72 |   eventStep: number;
  73 |   availableStep: number;
  74 |   windSpeedMs: number | null;
  75 |   windFromDeg: number | null;
  76 |   tempC: number | null;
  77 |   humidityPct: number | null;
  78 |   speedUnit: string;
  79 | }
  80 | 
  81 | export interface BlackoutTruthRow {
  82 |   cellIdx: number;
  83 |   burningNow: 0 | 1;
  84 |   affectedNow: 0 | 1;
  85 |   newAffected3: 0 | 1;
  86 |   newAffected6: 0 | 1;
  87 |   burnable: 0 | 1;
  88 | }
  89 | 
  90 | export interface BlackoutTransitionArtifact {
  91 |   winner: "mlp_2layer" | "logistic_l2";
  92 |   featureNames: string[];
  93 |   preprocessing: {
  94 |     means: number[];
  95 |     stds: number[];
  96 |     moistureMedian: number;
  97 |   };
  98 |   logistic: { l2: number; weights: number[]; bias: number; threshold: number };
  99 |   mlp: { hiddenSize: number; W1: number[][]; b1: number[]; W2: number[]; b2: number; threshold: number };
 100 |   metrics: Record<string, unknown>;
 101 |   featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
 102 |   splitRows: { train: number; val: number; test: number };
 103 |   splitScenarios: { train: number; val: number; test: number };
 104 | }
 105 | 
 106 | export interface BlackoutSourceLik {
 107 |   probs: number[][];
 108 |   logLik: number[][];
 109 |   sampleCounts: { unburned: number; burned: number; burning: number };
 110 |   means: { unburned: number; burned: number; burning: number };
 111 |   fpRateOver05: number;
 112 |   burnedFpOver05: number;
 113 |   recallOver05: number;
 114 | }
 115 | 
 116 | export interface BlackoutModelArtifact {
 117 |   modelVersion: string;
 118 |   trainedAt: string;
 119 |   trainingDurationSec: number;
 120 |   initialIgnitionCell: string;
 121 |   dataHygiene: Record<string, unknown>;
 122 |   transitionModel: BlackoutTransitionArtifact;
 123 |   observationModel: {
 124 |     bins: number;
 125 |     alpha: number;
 126 |     sources: Record<BlackoutSourceId, BlackoutSourceLik>;
 127 |     locoCvMetrics: Record<string, unknown>;
 128 |   };
 129 |   hmmConfig: {
 130 |     burnDurationK: number;
 131 |     spreadScale: number;
 132 |     obsWeight: number;
 133 |     weightedLogLoss: number;
 134 |     tuningGrid: Array<{ k: number; spreadScale: number; obsWeight: number; weightedLogLoss: number }>;
 135 |   };
 136 |   calibrationHeads: {
 137 |     featureNames: string[];
 138 |     targets: Record<
 139 |       "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
 140 |       {
 141 |         enabled: boolean;
 142 |         winner: string;
 143 |         means: number[];
 144 |         stds: number[];
 145 |         weights: number[];
 146 |         bias: number;
 147 |       }
 148 |     >;
 149 |   };
 150 |   cal01LocoEvaluation: Record<string, unknown>;
 151 |   cal01PerCutoff: Array<Record<string, unknown>>;
 152 |   scenarioSummaries: Record<string, unknown>;
 153 | }
 154 | 
 155 | export interface BlackoutWeatherPoint {
 156 |   step: number;
 157 |   windSpeedMs: number;
 158 |   windFromDeg: number;
 159 |   tempC: number;
 160 |   humidityPct: number;
 161 |   uncertainty: number;
 162 |   source: "CAUSAL_WEATHER_PACKETS" | "PERSISTED_PRIOR" | "FORECAST_PERSISTENCE";
 163 | }
 164 | 
 165 | export interface BlackoutConflictEvent {
 166 |   cellId: string;
 167 |   row: number;
 168 |   col: number;
 169 |   eventStep: number;
 170 |   spread: number;
 171 |   readings: Array<{ sourceId: BlackoutSourceId; value: number; qualityHint: number; availableStep: number }>;
 172 | }
 173 | 
 174 | export interface BlackoutUnitTarget {
 175 |   cellId: string;
 176 |   row: number;
 177 |   col: number;
 178 |   travelMin: number;
 179 |   pBurningNow: number;
 180 |   pNewAffected6: number;
 181 |   uncertainty: number;
 182 |   priorityScore: number;
 183 | }
 184 | 
 185 | export interface BlackoutUnitAssignment {
 186 |   unitId: string;
 187 |   startCell: string;
 188 |   speedMPerMin: number;
 189 |   capacityCells: number;
 190 |   cooldownMin: number;
 191 |   assignedCount: number;
 192 |   remainingCapacity: number;
 193 |   totalRouteTimeMin: number;
 194 |   targets: BlackoutUnitTarget[];
 195 | }
 196 | 
 197 | export interface BlackoutContainmentPlan {
 198 |   strategy: "UNCERTAINTY_AWARE" | "NAIVE_THERMAL";
 199 |   totalCellsAssigned: number;
 200 |   expectedNewSpreadCovered60m: number;
 201 |   expectedActiveFrontCovered: number;
 202 |   units: BlackoutUnitAssignment[];
 203 | }
 204 | 
 205 | export interface BlackoutCheckpointInference {
 206 |   scenarioId: BlackoutScenarioId;
 207 |   cutoffStep: number;
 208 |   cutoffMinute: number;
 209 |   modelVersion: string;
 210 |   inferenceMs: number;
 211 |   causalGateVerified: true;
 212 |   packetAudit: {
 213 |     totalScenarioPackets: number;
 214 |     causalPacketsAvailable: number;
 215 |     causalValidPackets: number;
 216 |     causalMissingDropped: number;
 217 |     causalNegativeSentinels: number;
 218 |     causalOverRangeDropped: number;
 219 |     futurePacketsBlocked: number;
 220 |     conflictGroups: number;
 221 |     coveredCells: number;
 222 |     blackoutBurnableCells: number;
 223 |     bySourceValid: Record<BlackoutSourceId, number>;
 224 |     weatherPacketsUsed: number;
 225 |     weatherFutureBlocked: number;
 226 |   };
 227 |   summary: {
 228 |     expectedBurningNow: number;
 229 |     expectedAffectedNow: number;
 230 |     expectedNew30m: number;
 231 |     expectedNew60m: number;
 232 |     meanUncertainty: number;
 233 |     maxConflict: number;
 234 |     nonBurnableMaxProb: number;
 235 |   };
 236 |   weatherAtCutoff: BlackoutWeatherPoint;
 237 |   weatherTimeline: BlackoutWeatherPoint[];
 238 |   detectedWindShifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }>;
 239 |   topConflicts: BlackoutConflictEvent[];
 240 |   grids: {
 241 |     pBurningNow: number[];
 242 |     pAffectedNow: number[];
 243 |     pNewAffected3: number[];
 244 |     pNewAffected6: number[];
 245 |     uncertainty: number[];
 246 |     staleness: number[];
 247 |     conflict: number[];
 248 |     recentObsMean: number[];
 249 |   };
 250 |   containment: {
 251 |     uncertaintyAware: BlackoutContainmentPlan;
 252 |     naiveThermal: BlackoutContainmentPlan;
 253 |   };
 254 |   truthEval: {
 255 |     available: boolean;
 256 |     burningNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
 257 |     affectedNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
 258 |     newAffected3?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
 259 |     newAffected6?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
 260 |     truthBurning?: number[];
 261 |     truthAffected?: number[];
 262 |     truthNew3?: number[];
 263 |     truthNew6?: number[];
 264 |   };
 265 | }
 266 | 
 267 | const NEIGHBORS_8: Array<{ dr: number; dc: number; distM: number; ux: number; uy: number }> = [
 268 |   { dr: -1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: -1 },
 269 |   { dr: 1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: 1 },
 270 |   { dr: 0, dc: -1, distM: BLACKOUT_CELL_SIZE_M, ux: -1, uy: 0 },
 271 |   { dr: 0, dc: 1, distM: BLACKOUT_CELL_SIZE_M, ux: 1, uy: 0 },
 272 |   { dr: -1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
 273 |   { dr: -1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
 274 |   { dr: 1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
 275 |   { dr: 1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
 276 | ];
 277 | 
 278 | export function cellIdToIdx(cellId: string): number {
 279 |   return Number.parseInt(cellId.slice(1), 10);
 280 | }
 281 | 
 282 | export function idxToCellId(idx: number): string {
 283 |   return `C${String(idx).padStart(4, "0")}`;
 284 | }
 285 | 
 286 | function clamp(v: number, lo: number, hi: number): number {
 287 |   return v < lo ? lo : v > hi ? hi : v;
 288 | }
 289 | 
 290 | function sigmoid(z: number): number {
 291 |   return 1 / (1 + Math.exp(-clamp(z, -35, 35)));
 292 | }
 293 | 
 294 | function logit(p: number, eps = 1e-5): number {
 295 |   const c = clamp(p, eps, 1 - eps);
 296 |   return Math.log(c / (1 - c));
 297 | }
 298 | 
 299 | function roundN(v: number, d = 4): number {
 300 |   const f = 10 ** d;
 301 |   return Math.round(v * f) / f;
 302 | }
 303 | 
 304 | function median(vals: number[]): number {
 305 |   if (vals.length === 0) return Number.NaN;
 306 |   const s = [...vals].sort((a, b) => a - b);
 307 |   const m = Math.floor(s.length / 2);
 308 |   return s.length % 2 === 0 ? 0.5 * (s[m - 1] + s[m]) : s[m];
 309 | }
 310 | 
 311 | export function circularMedianDeg(anglesDeg: number[]): number {
 312 |   if (anglesDeg.length === 0) return 74;
 313 |   let sx = 0;
 314 |   let cy = 0;
 315 |   for (const a of anglesDeg) {
 316 |     const rad = (a * Math.PI) / 180;
 317 |     sx += Math.sin(rad);
 318 |     cy += Math.cos(rad);
 319 |   }
 320 |   const meanAng = (((Math.atan2(sx / anglesDeg.length, cy / anglesDeg.length) * 180) / Math.PI) + 360) % 360;
 321 |   const diffs = anglesDeg.map((a) => ((a - meanAng + 540) % 360) - 180);
 322 |   return (meanAng + median(diffs) + 360) % 360;
 323 | }
 324 | 
 325 | function circularDispersion(anglesDeg: number[]): number {
 326 |   if (anglesDeg.length <= 1) return 0;
 327 |   let sx = 0;
 328 |   let cy = 0;
 329 |   for (const a of anglesDeg) {
 330 |     const rad = (a * Math.PI) / 180;
 331 |     sx += Math.sin(rad);
 332 |     cy += Math.cos(rad);
 333 |   }
 334 |   const r = Math.hypot(sx / anglesDeg.length, cy / anglesDeg.length);
 335 |   return roundN(clamp(1 - r, 0, 1), 4);
 336 | }
 337 | 
 338 | /** Strict causal filter: ONLY packets arrived (availableStep <= cutoff) and measured (eventStep <= cutoff). */
 339 | export function filterCausalThermalPackets(
 340 |   packets: BlackoutThermalPacket[],
 341 |   cutoffStep: number,
 342 | ): BlackoutThermalPacket[] {
 343 |   return packets.filter((p) => p.availableStep <= cutoffStep && p.eventStep <= cutoffStep);
 344 | }
 345 | 
 346 | export function filterCausalWeatherPackets(
 347 |   packets: BlackoutWeatherPacket[],
 348 |   cutoffStep: number,
 349 | ): BlackoutWeatherPacket[] {
 350 |   return packets.filter((p) => p.availableStep <= cutoffStep && p.eventStep <= cutoffStep);
 351 | }
 352 | 
 353 | /** Canonical unit normalization and sentinel rejection for raw thermal readings. */
 354 | export function normalizeThermalReading(
 355 |   rawValue: string,
 356 |   unit: string,
 357 | ): { thermalFrac: number | null; isValid: boolean; reason: BlackoutThermalPacket["anomalyReason"] } {
 358 |   const trimmed = rawValue.trim();
 359 |   if (trimmed === "") return { thermalFrac: null, isValid: false, reason: "MISSING" };
 360 |   const num = Number(trimmed);
 361 |   if (!Number.isFinite(num)) return { thermalFrac: null, isValid: false, reason: "MISSING" };
 362 |   if (num < 0) return { thermalFrac: null, isValid: false, reason: "NEGATIVE_SENTINEL" };
 363 |   const frac = unit.trim().toLowerCase() === "pct" ? num / 100 : num;
 364 |   if (frac > 1.0) return { thermalFrac: null, isValid: false, reason: "OUT_OF_RANGE_OVER_1" };
 365 |   return { thermalFrac: frac, isValid: true, reason: "OK" };
 366 | }
 367 | 
 368 | function predictSingleTransitionProb(
 369 |   model: BlackoutTransitionArtifact,
 370 |   fuelDensity: number,
 371 |   moisture: number,
 372 |   slopeDeg: number,
 373 |   windTowardMs: number,
 374 |   distM: number,
 375 | ): number {
 376 |   const dry = clamp(1 - moisture, 0, 1);
 377 |   const slopePos = Math.max(slopeDeg, 0);
 378 |   const windPos = Math.max(windTowardMs, 0);
 379 |   const isDiag = distM > 120 ? 1 : 0;
 380 |   const x = [
 381 |     fuelDensity,
 382 |     moisture,
 383 |     fuelDensity * dry,
 384 |     slopeDeg,
 385 |     slopePos,
 386 |     windTowardMs,
 387 |     windPos,
 388 |     windPos * windPos,
 389 |     isDiag,
 390 |     windPos * slopePos,
 391 |     dry * windPos,
 392 |     0,
 393 |   ];
 394 |   const { means, stds } = model.preprocessing;
 395 |   const xs = new Float64Array(x.length);
 396 |   for (let i = 0; i < x.length; i++) xs[i] = (x[i] - means[i]) / stds[i];
 397 | 
 398 |   if (model.winner === "mlp_2layer") {
 399 |     const { W1, b1, W2, b2, hiddenSize } = model.mlp;
 400 |     let z2 = b2;
 401 |     for (let h = 0; h < hiddenSize; h++) {
 402 |       let z1 = b1[h];
 403 |       for (let i = 0; i < xs.length; i++) z1 += xs[i] * W1[i][h];
 404 |       if (z1 > 0) z2 += z1 * W2[h];
 405 |     }
 406 |     return sigmoid(z2);
 407 |   }
 408 |   let z = model.logistic.bias;
 409 |   for (let i = 0; i < xs.length; i++) z += xs[i] * model.logistic.weights[i];
 410 |   return sigmoid(z);
 411 | }
 412 | 
 413 | interface PrecomputedEdges {
 414 |   src: Int32Array;
 415 |   dst: Int32Array;
 416 |   slopeDeg: Float64Array;
 417 |   ux: Float64Array;
 418 |   uy: Float64Array;
 419 |   distM: Float64Array;
 420 |   fdDst: Float64Array;
 421 |   fmDst: Float64Array;
 422 |   burnable: Uint8Array;
 423 |   fd: Float64Array;
 424 |   fm: Float64Array;
 425 | }
 426 | 
 427 | function buildEdges(terrain: BlackoutTerrainCell[]): PrecomputedEdges {
 428 |   const burnable = new Uint8Array(BLACKOUT_TOTAL_CELLS);
 429 |   const elev = new Float64Array(BLACKOUT_TOTAL_CELLS);
 430 |   const fd = new Float64Array(BLACKOUT_TOTAL_CELLS);
 431 |   const fm = new Float64Array(BLACKOUT_TOTAL_CELLS);
 432 |   for (const c of terrain) {
 433 |     burnable[c.idx] = c.burnable;
 434 |     elev[c.idx] = c.elevM;
 435 |     fd[c.idx] = c.fuelDensity;
 436 |     fm[c.idx] = c.fuelMoisture;
 437 |   }
 438 | 
 439 |   const srcArr: number[] = [];
 440 |   const dstArr: number[] = [];
 441 |   const slopeArr: number[] = [];
 442 |   const uxArr: number[] = [];
 443 |   const uyArr: number[] = [];
 444 |   const distArr: number[] = [];
 445 |   const fdArr: number[] = [];
 446 |   const fmArr: number[] = [];
 447 | 
 448 |   for (let r = 0; r < BLACKOUT_GRID_H; r++) {
 449 |     for (let c = 0; c < BLACKOUT_GRID_W; c++) {
 450 |       const dst = r * BLACKOUT_GRID_W + c;
 451 |       if (burnable[dst] === 0) continue;
 452 |       for (const nb of NEIGHBORS_8) {
 453 |         const sr = r - nb.dr;
 454 |         const sc = c - nb.dc;
 455 |         if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
 456 |         const src = sr * BLACKOUT_GRID_W + sc;
 457 |         srcArr.push(src);
 458 |         dstArr.push(dst);
 459 |         slopeArr.push((Math.atan2(elev[dst] - elev[src], nb.distM) * 180) / Math.PI);
 460 |         uxArr.push(nb.ux);
 461 |         uyArr.push(nb.uy);
 462 |         distArr.push(nb.distM);
 463 |         fdArr.push(fd[dst]);
 464 |         fmArr.push(fm[dst]);
 465 |       }
 466 |     }
 467 |   }
 468 | 
 469 |   return {
 470 |     src: Int32Array.from(srcArr),
 471 |     dst: Int32Array.from(dstArr),
 472 |     slopeDeg: Float64Array.from(slopeArr),
 473 |     ux: Float64Array.from(uxArr),
 474 |     uy: Float64Array.from(uyArr),
 475 |     distM: Float64Array.from(distArr),
 476 |     fdDst: Float64Array.from(fdArr),
 477 |     fmDst: Float64Array.from(fmArr),
 478 |     burnable,
 479 |     fd,
 480 |     fm,
 481 |   };
 482 | }
 483 | 
 484 | function reconstructWeatherTimeline(
 485 |   wpCausal: BlackoutWeatherPacket[],
 486 |   weatherRef: BlackoutWeatherRefRow[],
 487 |   cutoffStep: number,
 488 |   maxStep: number,
 489 | ): { timeline: BlackoutWeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> } {
 490 |   const refByHr = new Map<number, { ws: number; wd: number; temp: number; rh: number }>();
 491 |   for (let hr = 0; hr < 24; hr++) {
 492 |     const grp = weatherRef.filter((w) => w.hour === hr);
 493 |     if (grp.length === 0) continue;
 494 |     refByHr.set(hr, {
 495 |       ws: median(grp.map((g) => g.windSpeedMs)),
 496 |       wd: circularMedianDeg(grp.map((g) => g.windFromDeg)),
 497 |       temp: median(grp.map((g) => g.tempC)),
 498 |       rh: median(grp.map((g) => g.humidityPct)),
 499 |     });
 500 |   }
 501 |   const byStep = new Map<number, BlackoutWeatherPacket[]>();
 502 |   for (const p of wpCausal) {
 503 |     const list = byStep.get(p.eventStep) ?? [];
 504 |     list.push(p);
 505 |     byStep.set(p.eventStep, list);
 506 |   }
 507 | 
 508 |   const base0 = refByHr.get(0) ?? { ws: 7.0, wd: 74.0, temp: 24.0, rh: 45.0 };
 509 |   let lastWs = base0.ws;
 510 |   let lastWd = base0.wd;
 511 |   let lastTemp = base0.temp;
 512 |   let lastRh = base0.rh;
 513 | 
 514 |   const timeline: BlackoutWeatherPoint[] = [];
 515 |   const shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> = [];
 516 | 
 517 |   for (let t = 0; t <= maxStep; t++) {
 518 |     const hr = Math.floor(t / 6) % 24;
 519 |     const ref = refByHr.get(hr) ?? base0;
 520 |     if (t <= cutoffStep) {
 521 |       const win: BlackoutWeatherPacket[] = [];
 522 |       for (let k = Math.max(0, t - 3); k <= t; k++) {
 523 |         const grp = byStep.get(k);
 524 |         if (grp) win.push(...grp);
 525 |       }
 526 |       if (win.length > 0) {
 527 |         const wsVals = win.map((w) => w.windSpeedMs).filter((v): v is number => v !== null && Number.isFinite(v));
 528 |         const wdVals = win.map((w) => w.windFromDeg).filter((v): v is number => v !== null && Number.isFinite(v));
 529 |         const tmVals = win.map((w) => w.tempC).filter((v): v is number => v !== null && Number.isFinite(v));
 530 |         const hmVals = win.map((w) => w.humidityPct).filter((v): v is number => v !== null && Number.isFinite(v));
 531 | 
 532 |         let ws = lastWs;
 533 |         if (wsVals.length >= 3) {
 534 |           const med = median(wsVals);
 535 |           const mad = median(wsVals.map((v) => Math.abs(v - med))) + 0.5;
 536 |           const filt = wsVals.filter((v) => Math.abs(v - med) <= 3.0 * mad);
 537 |           ws = filt.length > 0 ? median(filt) : med;
 538 |         } else if (wsVals.length > 0) {
 539 |           ws = median(wsVals);
 540 |         }
 541 | 
 542 |         let wd = lastWd;
 543 |         if (wdVals.length >= 3) {
 544 |           const cmed = circularMedianDeg(wdVals);
 545 |           const keep = wdVals.filter((v) => Math.abs(((v - cmed + 540) % 360) - 180) <= 55);
 546 |           wd = keep.length > 0 ? circularMedianDeg(keep) : cmed;
 547 |         } else if (wdVals.length > 0) {
 548 |           wd = circularMedianDeg(wdVals);
 549 |         }
 550 | 
 551 |         const temp = tmVals.length > 0 ? median(tmVals) : ref.temp;
 552 |         const rh = hmVals.length > 0 ? median(hmVals) : ref.rh;
 553 |         const disp = circularDispersion(wdVals);
 554 |         if (t >= 3) {
 555 |           const delta = Math.abs(((wd - lastWd + 540) % 360) - 180);
 556 |           if (delta >= 20) {
 557 |             shifts.push({ step: t, fromDeg: roundN(lastWd, 1), toDeg: roundN(wd, 1), deltaDeg: roundN(delta, 1) });
 558 |           }
 559 |         }
 560 |         lastWs = ws;
 561 |         lastWd = wd;
 562 |         lastTemp = temp;
 563 |         lastRh = rh;
 564 |         timeline.push({
 565 |           step: t,
 566 |           windSpeedMs: roundN(ws, 3),
 567 |           windFromDeg: roundN(wd, 2),
 568 |           tempC: roundN(temp, 2),
 569 |           humidityPct: roundN(rh, 2),
 570 |           uncertainty: roundN(Math.min(1, disp * 1.5 + (wdVals.length < 4 ? 0.25 : 0)), 4),
 571 |           source: "CAUSAL_WEATHER_PACKETS",
 572 |         });
 573 |       } else {
 574 |         timeline.push({
 575 |           step: t,
 576 |           windSpeedMs: roundN(lastWs, 3),
 577 |           windFromDeg: roundN(lastWd, 2),
 578 |           tempC: roundN(ref.temp, 2),
 579 |           humidityPct: roundN(ref.rh, 2),
 580 |           uncertainty: 0.6,
 581 |           source: "PERSISTED_PRIOR",
 582 |         });
 583 |       }
 584 |     } else {
 585 |       timeline.push({
 586 |         step: t,
 587 |         windSpeedMs: roundN(lastWs, 3),
 588 |         windFromDeg: roundN(lastWd, 2),
 589 |         tempC: roundN(lastTemp, 2),
 590 |         humidityPct: roundN(lastRh, 2),
 591 |         uncertainty: roundN(Math.min(1, 0.35 + 0.08 * (t - cutoffStep)), 4),
 592 |         source: "FORECAST_PERSISTENCE",
 593 |       });
 594 |     }
 595 |   }
 596 |   return { timeline, shifts };
 597 | }
 598 | 
 599 | function evalBinaryMetrics(yTrue: number[], yProb: number[]) {
 600 |   const n = yTrue.length;
 601 |   let pos = 0;
 602 |   let ll = 0;
 603 |   let br = 0;
 604 |   let predSum = 0;
 605 |   for (let i = 0; i < n; i++) {
 606 |     const y = yTrue[i];
 607 |     const p = clamp(yProb[i], 1e-6, 1 - 1e-6);
 608 |     pos += y;
 609 |     predSum += yProb[i];
 610 |     ll -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
 611 |     br += (yProb[i] - y) ** 2;
 612 |   }
 613 |   const neg = n - pos;
 614 |   // ROC-AUC via rank sorting
 615 |   const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => yProb[a] - yProb[b]);
 616 |   let rankPos = 0;
 617 |   let i = 0;
 618 |   while (i < n) {
 619 |     let j = i;
 620 |     while (j + 1 < n && yProb[order[j + 1]] === yProb[order[i]]) j++;
 621 |     const avgRank = 0.5 * (i + j) + 1;
 622 |     for (let k = i; k <= j; k++) if (yTrue[order[k]] === 1) rankPos += avgRank;
 623 |     i = j + 1;
 624 |   }
 625 |   const rocAuc = pos > 0 && neg > 0 ? (rankPos - (pos * (pos + 1)) / 2) / (pos * neg) : 0.5;
 626 |   // PR-AUC
 627 |   const desc = [...order].reverse();
 628 |   let tp = 0;
 629 |   let fp = 0;
 630 |   let prevRec = 0;
 631 |   let pr = 0;
 632 |   if (pos > 0) {
 633 |     for (const idx of desc) {
 634 |       if (yTrue[idx] === 1) tp++;
 635 |       else fp++;
 636 |       const rec = tp / pos;
 637 |       pr += (rec - prevRec) * (tp / (tp + fp));
 638 |       prevRec = rec;
 639 |     }
 640 |   }
 641 |   return {
 642 |     rocAuc: roundN(rocAuc, 4),
 643 |     prAuc: roundN(pr, 4),
 644 |     logLoss: roundN(ll / n, 4),
 645 |     brier: roundN(br / n, 4),
 646 |     actualSum: pos,
 647 |     predSum: roundN(predSum, 1),
 648 |   };
 649 | }
 650 | 
 651 | export function optimizeContainment(
 652 |   burnable: Uint8Array,
 653 |   fd: Float64Array,
 654 |   pBurning: Float64Array,
 655 |   pNew3: Float64Array,
 656 |   pNew6: Float64Array,
 657 |   uncertainty: Float64Array,
 658 |   recentObsMax: Float64Array,
 659 |   resources: BlackoutResourceUnit[],
 660 |   strategy: "UNCERTAINTY_AWARE" | "NAIVE_THERMAL",
 661 | ): BlackoutContainmentPlan {
 662 |   const scoreMap = new Float64Array(BLACKOUT_TOTAL_CELLS);
 663 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 664 |     if (burnable[i] === 0) continue;
 665 |     scoreMap[i] =
 666 |       strategy === "UNCERTAINTY_AWARE"
 667 |         ? (1.35 * pNew6[i] + 0.9 * pNew3[i] + 0.55 * pBurning[i]) * (0.65 + 0.7 * fd[i]) +
 668 |           0.14 * uncertainty[i] * Math.max(pNew6[i], pBurning[i])
 669 |         : recentObsMax[i];
 670 |   }
 671 | 
 672 |   const claimed = new Uint8Array(BLACKOUT_TOTAL_CELLS);
 673 |   const units: BlackoutUnitAssignment[] = [];
 674 |   let totalAssigned = 0;
 675 |   let expNew6 = 0;
 676 |   let expActive = 0;
 677 | 
 678 |   for (const u of resources) {
 679 |     let curIdx = cellIdToIdx(u.startCell);
 680 |     const targets: BlackoutUnitTarget[] = [];
 681 |     let cumTime = 0;
 682 | 
 683 |     for (let k = 0; k < u.capacityCells; k++) {
 684 |       const cr = Math.floor(curIdx / BLACKOUT_GRID_W);
 685 |       const cc = curIdx % BLACKOUT_GRID_W;
 686 |       let bestIdx = -1;
 687 |       let bestEff = 0;
 688 |       let bestTravel = 0;
 689 | 
 690 |       for (let idx = 0; idx < BLACKOUT_TOTAL_CELLS; idx++) {
 691 |         if (claimed[idx] === 1 || scoreMap[idx] <= 0.02) continue;
 692 |         const r = Math.floor(idx / BLACKOUT_GRID_W);
 693 |         const c = idx % BLACKOUT_GRID_W;
 694 |         const travelMin = (Math.hypot(r - cr, c - cc) * BLACKOUT_CELL_SIZE_M) / u.speedMPerMin;
 695 |         const eff = scoreMap[idx] / (1 + 0.015 * travelMin);
 696 |         if (eff > bestEff) {
 697 |           bestEff = eff;
 698 |           bestIdx = idx;
 699 |           bestTravel = travelMin;
 700 |         }
 701 |       }
 702 |       if (bestIdx < 0) break;
 703 |       claimed[bestIdx] = 1;
 704 |       cumTime += bestTravel;
 705 |       totalAssigned++;
 706 |       expNew6 += pNew6[bestIdx];
 707 |       expActive += pBurning[bestIdx];
 708 |       targets.push({
 709 |         cellId: idxToCellId(bestIdx),
 710 |         row: Math.floor(bestIdx / BLACKOUT_GRID_W),
 711 |         col: bestIdx % BLACKOUT_GRID_W,
 712 |         travelMin: roundN(bestTravel, 1),
 713 |         pBurningNow: roundN(pBurning[bestIdx], 4),
 714 |         pNewAffected6: roundN(pNew6[bestIdx], 4),
 715 |         uncertainty: roundN(uncertainty[bestIdx], 4),
 716 |         priorityScore: roundN(bestEff, 4),
 717 |       });
 718 |       curIdx = bestIdx;
 719 |     }
 720 | 
 721 |     units.push({
 722 |       unitId: u.unitId,
 723 |       startCell: u.startCell,
 724 |       speedMPerMin: u.speedMPerMin,
 725 |       capacityCells: u.capacityCells,
 726 |       cooldownMin: u.cooldownMin,
 727 |       assignedCount: targets.length,
 728 |       remainingCapacity: u.capacityCells - targets.length,
 729 |       totalRouteTimeMin: roundN(cumTime, 1),
 730 |       targets,
 731 |     });
 732 |   }
 733 | 
 734 |   return {
 735 |     strategy,
 736 |     totalCellsAssigned: totalAssigned,
 737 |     expectedNewSpreadCovered60m: roundN(expNew6, 3),
 738 |     expectedActiveFrontCovered: roundN(expActive, 3),
 739 |     units,
 740 |   };
 741 | }
 742 | 
 743 | export function runBlackoutCheckpointInference(params: {
 744 |   scenarioId: BlackoutScenarioId;
 745 |   cutoffStep: number;
 746 |   model: BlackoutModelArtifact;
 747 |   terrain: BlackoutTerrainCell[];
 748 |   weatherRef: BlackoutWeatherRefRow[];
 749 |   resources: BlackoutResourceUnit[];
 750 |   thermalPackets: BlackoutThermalPacket[];
 751 |   weatherPackets: BlackoutWeatherPacket[];
 752 |   truthRows?: BlackoutTruthRow[] | null;
 753 | }): BlackoutCheckpointInference {
 754 |   const tStart = performance.now();
 755 |   const { scenarioId, cutoffStep, model, terrain, weatherRef, resources, thermalPackets, weatherPackets, truthRows } = params;
 756 |   const edges = buildEdges(terrain);
 757 |   const { burnable, fd, fm } = edges;
 758 |   const K = model.hmmConfig.burnDurationK;
 759 |   const spreadScale = model.hmmConfig.spreadScale;
 760 |   const obsWeight = model.hmmConfig.obsWeight;
 761 |   const nBins = model.observationModel.bins;
 762 |   const initialIdx = cellIdToIdx(model.initialIgnitionCell);
 763 | 
 764 |   // HARD CAUSAL GATE
 765 |   const tpCausal = filterCausalThermalPackets(thermalPackets, cutoffStep);
 766 |   const wpCausal = filterCausalWeatherPackets(weatherPackets, cutoffStep);
 767 |   const { timeline: weatherTimeline, shifts: detectedWindShifts } = reconstructWeatherTimeline(
 768 |     wpCausal,
 769 |     weatherRef,
 770 |     cutoffStep,
 771 |     cutoffStep + 6,
 772 |   );
 773 | 
 774 |   // Packet audit + valid index
 775 |   const bySourceValid: Record<BlackoutSourceId, number> = { DRONE_A: 0, DRONE_B: 0, SAT_A: 0, GROUND_A: 0 };
 776 |   let causalMissingDropped = 0;
 777 |   let causalNegativeSentinels = 0;
 778 |   let causalOverRangeDropped = 0;
 779 |   let causalValidPackets = 0;
 780 | 
 781 |   const obsByStep = new Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>();
 782 |   const cellObsCount = new Int32Array(BLACKOUT_TOTAL_CELLS);
 783 |   const cellLastObsStep = new Int32Array(BLACKOUT_TOTAL_CELLS).fill(-1);
 784 |   const cellRecentSum = new Float64Array(BLACKOUT_TOTAL_CELLS);
 785 |   const cellRecentMax = new Float64Array(BLACKOUT_TOTAL_CELLS);
 786 |   const cellRecentCnt = new Int32Array(BLACKOUT_TOTAL_CELLS);
 787 |   const cellConflict = new Float64Array(BLACKOUT_TOTAL_CELLS);
 788 |   const cellObsLogOddsBurn = new Float64Array(BLACKOUT_TOTAL_CELLS);
 789 |   const groupReadings = new Map<string, Array<{ sourceId: BlackoutSourceId; value: number; qualityHint: number; availableStep: number; cIdx: number; ev: number }>>();
 790 | 
 791 |   for (const p of tpCausal) {
 792 |     if (!p.isValid || p.thermalFrac === null) {
 793 |       if (p.anomalyReason === "MISSING") causalMissingDropped++;
 794 |       else if (p.anomalyReason === "NEGATIVE_SENTINEL") causalNegativeSentinels++;
 795 |       else if (p.anomalyReason === "OUT_OF_RANGE_OVER_1") causalOverRangeDropped++;
 796 |       continue;
 797 |     }
 798 |     causalValidPackets++;
 799 |     bySourceValid[p.sourceId]++;
 800 |     const list = obsByStep.get(p.eventStep) ?? [];
 801 |     list.push({ cIdx: p.cellIdx, src: p.sourceId, val: p.thermalFrac, qh: p.qualityHint });
 802 |     obsByStep.set(p.eventStep, list);
 803 | 
 804 |     const gk = `${p.cellIdx}:${p.eventStep}`;
 805 |     const gr = groupReadings.get(gk) ?? [];
 806 |     gr.push({ sourceId: p.sourceId, value: p.thermalFrac, qualityHint: p.qualityHint, availableStep: p.availableStep, cIdx: p.cellIdx, ev: p.eventStep });
 807 |     groupReadings.set(gk, gr);
 808 | 
 809 |     cellObsCount[p.cellIdx]++;
 810 |     if (p.eventStep >= cellLastObsStep[p.cellIdx]) cellLastObsStep[p.cellIdx] = p.eventStep;
 811 |     if (p.eventStep >= cutoffStep - 5) {
 812 |       cellRecentSum[p.cellIdx] += p.thermalFrac;
 813 |       if (p.thermalFrac > cellRecentMax[p.cellIdx]) cellRecentMax[p.cellIdx] = p.thermalFrac;
 814 |       cellRecentCnt[p.cellIdx]++;
 815 |     }
 816 |   }
 817 | 
 818 |   const conflictEvents: BlackoutConflictEvent[] = [];
 819 |   for (const readings of groupReadings.values()) {
 820 |     if (readings.length < 2) continue;
 821 |     let mn = 1;
 822 |     let mx = 0;
 823 |     for (const r of readings) {
 824 |       if (r.value < mn) mn = r.value;
 825 |       if (r.value > mx) mx = r.value;
 826 |     }
 827 |     const spread = mx - mn;
 828 |     const recency = Math.exp(-0.15 * Math.max(0, cutoffStep - readings[0].ev));
 829 |     const weighted = spread * recency;
 830 |     const ci = readings[0].cIdx;
 831 |     if (weighted > cellConflict[ci]) cellConflict[ci] = weighted;
 832 |     if (spread >= 0.35) {
 833 |       conflictEvents.push({
 834 |         cellId: idxToCellId(ci),
 835 |         row: Math.floor(ci / BLACKOUT_GRID_W),
 836 |         col: ci % BLACKOUT_GRID_W,
 837 |         eventStep: readings[0].ev,
 838 |         spread: roundN(spread, 3),
 839 |         readings: readings.map((r) => ({
 840 |           sourceId: r.sourceId,
 841 |           value: roundN(r.value, 3),
 842 |           qualityHint: roundN(r.qualityHint, 3),
 843 |           availableStep: r.availableStep,
 844 |         })),
 845 |       });
 846 |     }
 847 |   }
 848 |   conflictEvents.sort((a, b) => b.eventStep - a.eventStep || b.spread - a.spread);
 849 | 
 850 |   // State arrays: U, B[0..K-1], R
 851 |   let pU = new Float64Array(BLACKOUT_TOTAL_CELLS);
 852 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) pU[i] = burnable[i] === 1 ? 1 : 0;
 853 |   let pB: Float64Array[] = Array.from({ length: K }, () => new Float64Array(BLACKOUT_TOTAL_CELLS));
 854 |   let pR = new Float64Array(BLACKOUT_TOTAL_CELLS);
 855 |   pU[initialIdx] = 0;
 856 |   pB[0][initialIdx] = 1;
 857 | 
 858 |   const assimilateStep = (t: number) => {
 859 |     const obs = obsByStep.get(t);
 860 |     if (!obs || obs.length === 0) return;
 861 |     const llU = new Float64Array(BLACKOUT_TOTAL_CELLS);
 862 |     const llR = new Float64Array(BLACKOUT_TOTAL_CELLS);
 863 |     const llB = new Float64Array(BLACKOUT_TOTAL_CELLS);
 864 |     const touched = new Set<number>();
 865 | 
 866 |     for (const o of obs) {
 867 |       if (burnable[o.cIdx] === 0) continue;
 868 |       const b = Math.min(Math.floor(o.val * nBins), nBins - 1);
 869 |       const tbl = model.observationModel.sources[o.src].logLik;
 870 |       const qw = obsWeight * (0.55 + 0.45 * clamp(o.qh, 0, 1));
 871 |       llU[o.cIdx] += qw * tbl[0][b];
 872 |       llR[o.cIdx] += qw * tbl[1][b];
 873 |       llB[o.cIdx] += qw * tbl[2][b];
 874 |       touched.add(o.cIdx);
 875 |       if (t >= cutoffStep - 5) cellObsLogOddsBurn[o.cIdx] += qw * (tbl[2][b] - tbl[0][b]);
 876 |     }
 877 |     for (const idx of touched) {
 878 |       const eu = Math.exp(clamp(llU[idx], -12, 12));
 879 |       const er = Math.exp(clamp(llR[idx], -12, 12));
 880 |       const eb = Math.exp(clamp(llB[idx], -12, 12));
 881 |       const nu = pU[idx] * eu;
 882 |       const nr = pR[idx] * er;
 883 |       let nbSum = 0;
 884 |       for (let k = 0; k < K; k++) nbSum += pB[k][idx] * eb;
 885 |       const denom = nu + nr + nbSum;
 886 |       if (denom <= 1e-18) continue;
 887 |       pU[idx] = nu / denom;
 888 |       pR[idx] = nr / denom;
 889 |       for (let k = 0; k < K; k++) pB[k][idx] = (pB[k][idx] * eb) / denom;
 890 |     }
 891 |   };
 892 | 
 893 |   const propagateIgnitions = (tNext: number, pBurnTot: Float64Array): Float64Array => {
 894 |     const w = weatherTimeline[tNext];
 895 |     const th = (w.windFromDeg * Math.PI) / 180;
 896 |     const wx = -Math.sin(th) * w.windSpeedMs;
 897 |     const wy = -Math.cos(th) * w.windSpeedMs;
 898 |     const mShift = (w.humidityPct - 45) * 0.0012;
 899 |     const logNotIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);
 900 | 
 901 |     for (let e = 0; e < edges.src.length; e++) {
 902 |       const src = edges.src[e];
 903 |       const pb = pBurnTot[src];
 904 |       if (pb < 1e-5) continue;
 905 |       const wToward = wx * edges.ux[e] + wy * edges.uy[e];
 906 |       const fmAdj = clamp(edges.fmDst[e] + mShift, 0.03, 0.65);
 907 |       let pe = predictSingleTransitionProb(
 908 |         model.transitionModel,
 909 |         edges.fdDst[e],
 910 |         fmAdj,
 911 |         edges.slopeDeg[e],
 912 |         wToward,
 913 |         edges.distM[e],
 914 |       );
 915 |       if (spreadScale !== 1) pe = clamp(1 - Math.pow(clamp(1 - pe, 1e-7, 1), spreadScale), 0, 0.999);
 916 |       const pTrans = clamp(pb * pe, 0, 0.999);
 917 |       logNotIgn[edges.dst[e]] += Math.log(1 - pTrans);
 918 |     }
 919 | 
 920 |     const pIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);
 921 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 922 |       if (burnable[i] === 1 && logNotIgn[i] < 0) pIgn[i] = 1 - Math.exp(logNotIgn[i]);
 923 |     }
 924 |     return pIgn;
 925 |   };
 926 | 
 927 |   const stepDynamics = (tNext: number, pUStay?: Float64Array) => {
 928 |     const pBurnTot = new Float64Array(BLACKOUT_TOTAL_CELLS);
 929 |     for (let k = 0; k < K; k++) {
 930 |       const layer = pB[k];
 931 |       for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) pBurnTot[i] += layer[i];
 932 |     }
 933 |     const pIgn = propagateIgnitions(tNext, pBurnTot);
 934 |     const nextU = new Float64Array(BLACKOUT_TOTAL_CELLS);
 935 |     const nextB0 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 936 |     const nextR = new Float64Array(BLACKOUT_TOTAL_CELLS);
 937 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 938 |       if (burnable[i] === 0) continue;
 939 |       nextB0[i] = pU[i] * pIgn[i];
 940 |       nextU[i] = pU[i] * (1 - pIgn[i]);
 941 |       nextR[i] = pR[i] + pB[K - 1][i];
 942 |       if (pUStay) pUStay[i] = pUStay[i] * (1 - pIgn[i]);
 943 |     }
 944 |     for (let k = K - 1; k >= 1; k--) pB[k] = pB[k - 1];
 945 |     pB[0] = nextB0;
 946 |     pU = nextU;
 947 |     pR = nextR;
 948 |   };
 949 | 
 950 |   assimilateStep(0);
 951 |   for (let t = 1; t <= cutoffStep; t++) {
 952 |     stepDynamics(t);
 953 |     assimilateStep(t);
 954 |   }
 955 | 
 956 |   // Cutoff posteriors
 957 |   const pBurningNow = new Float64Array(BLACKOUT_TOTAL_CELLS);
 958 |   const pAffectedNow = new Float64Array(BLACKOUT_TOTAL_CELLS);
 959 |   const pUCut = Float64Array.from(pU);
 960 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 961 |     if (burnable[i] === 0) continue;
 962 |     let bSum = 0;
 963 |     for (let k = 0; k < K; k++) bSum += pB[k][i];
 964 |     pBurningNow[i] = clamp(bSum, 0, 1);
 965 |     pAffectedNow[i] = clamp(1 - pU[i], 0, 1);
 966 |   }
 967 | 
 968 |   // Horizon rollout +1..+6
 969 |   const pUStay = Float64Array.from(pUCut);
 970 |   const pNew3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 971 |   const pNew6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
 972 |   for (let h = 1; h <= 6; h++) {
 973 |     stepDynamics(cutoffStep + h, pUStay);
 974 |     if (h === 3) {
 975 |       for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 976 |         if (burnable[i] === 1) pNew3[i] = clamp(pUCut[i] - pUStay[i], 0, 1);
 977 |       }
 978 |     }
 979 |     if (h === 6) {
 980 |       for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 981 |         if (burnable[i] === 1) pNew6[i] = clamp(pUCut[i] - pUStay[i], 0, 1);
 982 |       }
 983 |     }
 984 |   }
 985 | 
 986 |   // Apply calibrated heads if enabled in model artifact
 987 |   const maxNbrB = new Float64Array(BLACKOUT_TOTAL_CELLS);
 988 |   const sumNbrB = new Float64Array(BLACKOUT_TOTAL_CELLS);
 989 |   const cntNbr = new Float64Array(BLACKOUT_TOTAL_CELLS);
 990 |   const maxNbrA = new Float64Array(BLACKOUT_TOTAL_CELLS);
 991 |   for (let e = 0; e < edges.src.length; e++) {
 992 |     const s = edges.src[e];
 993 |     const d = edges.dst[e];
 994 |     if (pBurningNow[s] > maxNbrB[d]) maxNbrB[d] = pBurningNow[s];
 995 |     sumNbrB[d] += pBurningNow[s];
 996 |     cntNbr[d] += 1;
 997 |     if (pAffectedNow[s] > maxNbrA[d]) maxNbrA[d] = pAffectedNow[s];
 998 |   }
 999 | 
1000 |   const staleness = new Float64Array(BLACKOUT_TOTAL_CELLS);
1001 |   const recentMean = new Float64Array(BLACKOUT_TOTAL_CELLS);
1002 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1003 |     staleness[i] = cellLastObsStep[i] >= 0 ? clamp((cutoffStep - cellLastObsStep[i]) / 18, 0, 1) : 1;
1004 |     recentMean[i] = cellRecentCnt[i] > 0 ? cellRecentSum[i] / cellRecentCnt[i] : 0;
1005 |   }
1006 | 
1007 |   const wsCut = weatherTimeline[cutoffStep].windSpeedMs;
1008 |   const applyHead = (name: "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6", base: Float64Array): Float64Array => {
1009 |     const hd = model.calibrationHeads.targets[name];
1010 |     if (!hd || !hd.enabled) return base;
1011 |     const out = new Float64Array(BLACKOUT_TOTAL_CELLS);
1012 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1013 |       if (burnable[i] === 0) continue;
1014 |       const feat = [
1015 |         logit(pBurningNow[i]),
1016 |         logit(pAffectedNow[i]),
1017 |         logit(pNew3[i]),
1018 |         logit(pNew6[i]),
1019 |         pBurningNow[i],
1020 |         pAffectedNow[i],
1021 |         pNew3[i],
1022 |         pNew6[i],
1023 |         maxNbrB[i],
1024 |         cntNbr[i] > 0 ? sumNbrB[i] / cntNbr[i] : 0,
1025 |         maxNbrA[i],
1026 |         recentMean[i],
1027 |         cellRecentMax[i],
1028 |         cellRecentCnt[i] > 0 ? 1 : 0,
1029 |         clamp(cellObsLogOddsBurn[i], -8, 8),
1030 |         staleness[i],
1031 |         clamp(cellConflict[i], 0, 1),
1032 |         fd[i],
1033 |         fm[i],
1034 |         wsCut,
1035 |       ];
1036 |       let z = hd.bias;
1037 |       for (let j = 0; j < feat.length; j++) {
1038 |         z += clamp((feat[j] - hd.means[j]) / hd.stds[j], -6, 6) * hd.weights[j];
1039 |       }
1040 |       out[i] = sigmoid(z);
1041 |     }
1042 |     return out;
1043 |   };
1044 | 
1045 |   const finalBurn = applyHead("burning_now", pBurningNow);
1046 |   const finalAff = applyHead("affected_now", pAffectedNow);
1047 |   const finalN3 = applyHead("new_affected_3", pNew3);
1048 |   const finalN6 = applyHead("new_affected_6", pNew6);
1049 | 
1050 |   // Enforce exact monotonic structural invariants
1051 |   const uncertainty = new Float64Array(BLACKOUT_TOTAL_CELLS);
1052 |   let expBurn = 0;
1053 |   let expAff = 0;
1054 |   let expN3 = 0;
1055 |   let expN6 = 0;
1056 |   let uncSum = 0;
1057 |   let burnableCount = 0;
1058 |   let blackoutCells = 0;
1059 |   let coveredCells = 0;
1060 |   let maxConflict = 0;
1061 |   let nonBurnMax = 0;
1062 | 
1063 |   for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
1064 |     if (cellObsCount[i] > 0) coveredCells++;
1065 |     if (cellConflict[i] > maxConflict) maxConflict = cellConflict[i];
1066 |     if (burnable[i] === 0) {
1067 |       finalBurn[i] = 0;
1068 |       finalAff[i] = 0;
1069 |       finalN3[i] = 0;
1070 |       finalN6[i] = 0;
1071 |       nonBurnMax = Math.max(nonBurnMax, finalBurn[i], finalAff[i], finalN3[i], finalN6[i]);
1072 |       continue;
1073 |     }
1074 |     burnableCount++;
1075 |     if (staleness[i] >= 0.75) blackoutCells++;
1076 |     if (finalAff[i] < finalBurn[i]) finalAff[i] = finalBurn[i];
1077 |     if (finalN6[i] < finalN3[i]) finalN6[i] = finalN3[i];
1078 | 
1079 |     const pb = clamp(finalBurn[i], 1e-6, 1 - 1e-6);
1080 |     const pa = clamp(finalAff[i], 1e-6, 1 - 1e-6);
1081 |     const entB = -(pb * Math.log2(pb) + (1 - pb) * Math.log2(1 - pb));
1082 |     const entA = -(pa * Math.log2(pa) + (1 - pa) * Math.log2(1 - pa));
1083 |     uncertainty[i] = clamp(0.35 * entB + 0.25 * entA + 0.25 * staleness[i] + 0.15 * clamp(cellConflict[i], 0, 1), 0, 1);
1084 | 
1085 |     expBurn += finalBurn[i];
1086 |     expAff += finalAff[i];
1087 |     expN3 += finalN3[i];
1088 |     expN6 += finalN6[i];
1089 |     uncSum += uncertainty[i];
1090 |   }
1091 | 
1092 |   const uncertaintyAware = optimizeContainment(burnable, fd, finalBurn, finalN3, finalN6, uncertainty, cellRecentMax, resources, "UNCERTAINTY_AWARE");
1093 |   const naiveThermal = optimizeContainment(burnable, fd, finalBurn, finalN3, finalN6, uncertainty, cellRecentMax, resources, "NAIVE_THERMAL");
1094 | 
1095 |   let truthEval: BlackoutCheckpointInference["truthEval"] = { available: false };
1096 |   if (truthRows && truthRows.length === BLACKOUT_TOTAL_CELLS) {
1097 |     const sorted = [...truthRows].sort((a, b) => a.cellIdx - b.cellIdx);
1098 |     const tb = sorted.map((r) => r.burningNow);
1099 |     const ta = sorted.map((r) => r.affectedNow);
1100 |     const t3 = sorted.map((r) => r.newAffected3);
1101 |     const t6 = sorted.map((r) => r.newAffected6);
1102 |     truthEval = {
1103 |       available: true,
1104 |       burningNow: evalBinaryMetrics(tb, Array.from(finalBurn)),
1105 |       affectedNow: evalBinaryMetrics(ta, Array.from(finalAff)),
1106 |       newAffected3: evalBinaryMetrics(t3, Array.from(finalN3)),
1107 |       newAffected6: evalBinaryMetrics(t6, Array.from(finalN6)),
1108 |       truthBurning: tb,
1109 |       truthAffected: ta,
1110 |       truthNew3: t3,
1111 |       truthNew6: t6,
1112 |     };
1113 |   }
1114 | 
1115 |   const toRoundedArr = (arr: Float64Array) => Array.from(arr, (v) => roundN(v, 4));
1116 |   return {
1117 |     scenarioId,
1118 |     cutoffStep,
1119 |     cutoffMinute: cutoffStep * BLACKOUT_TICK_MIN,
1120 |     modelVersion: model.modelVersion,
1121 |     inferenceMs: roundN(performance.now() - tStart, 1),
1122 |     causalGateVerified: true,
1123 |     packetAudit: {
1124 |       totalScenarioPackets: thermalPackets.length,
1125 |       causalPacketsAvailable: tpCausal.length,
1126 |       causalValidPackets,
1127 |       causalMissingDropped,
1128 |       causalNegativeSentinels,
1129 |       causalOverRangeDropped,
1130 |       futurePacketsBlocked: thermalPackets.length - tpCausal.length,
1131 |       conflictGroups: conflictEvents.length,
1132 |       coveredCells,
1133 |       blackoutBurnableCells: blackoutCells,
1134 |       bySourceValid,
1135 |       weatherPacketsUsed: wpCausal.length,
1136 |       weatherFutureBlocked: weatherPackets.length - wpCausal.length,
1137 |     },
1138 |     summary: {
1139 |       expectedBurningNow: roundN(expBurn, 1),
1140 |       expectedAffectedNow: roundN(expAff, 1),
1141 |       expectedNew30m: roundN(expN3, 1),
1142 |       expectedNew60m: roundN(expN6, 1),
1143 |       meanUncertainty: roundN(uncSum / Math.max(burnableCount, 1), 4),
1144 |       maxConflict: roundN(clamp(maxConflict, 0, 1), 3),
1145 |       nonBurnableMaxProb: nonBurnMax,
1146 |     },
1147 |     weatherAtCutoff: weatherTimeline[cutoffStep],
1148 |     weatherTimeline,
1149 |     detectedWindShifts,
1150 |     topConflicts: conflictEvents.slice(0, 24),
1151 |     grids: {
1152 |       pBurningNow: toRoundedArr(finalBurn),
1153 |       pAffectedNow: toRoundedArr(finalAff),
1154 |       pNewAffected3: toRoundedArr(finalN3),
1155 |       pNewAffected6: toRoundedArr(finalN6),
1156 |       uncertainty: toRoundedArr(uncertainty),
1157 |       staleness: toRoundedArr(staleness),
1158 |       conflict: toRoundedArr(Float64Array.from(cellConflict, (v) => clamp(v, 0, 1))),
1159 |       recentObsMean: toRoundedArr(recentMean),
1160 |     },
1161 |     containment: { uncertaintyAware, naiveThermal },
1162 |     truthEval,
1163 |   };
1164 | }
1165 | 
```
