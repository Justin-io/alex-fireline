# Line-by-Line Atlas: `src/core/physics.ts`

- **File**: [`src/core/physics.ts`](../../src/core/physics.ts)
- **Total Lines**: `1778`
- **Imports**: `5` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `23` · **Constants**: `3`



## Imports
- `L12–L37`: `import {   AssignmentRecord,   CELL_AREA_HA,   DIAGONAL_DIST_M,   DatasetVersion,   DispatchStrategyId,   ENGINE_VERSION,   FUEL_MODELS,   FireSt`
- `L38–L52`: `import {   CROWN_STATE,   DEFAULT_PHYSICS_OPTIONS,   PhysicsOptions,   classifyCrownFireRegime,   computeDynamicCellMoisture,   computeElliptical`
- `L53–L53`: `import { cloneScenarioWithStrategy } from "./presets";`
- `L54–L63`: `import {   SeededRng,   cellIndex,   clamp,   createForkableRng,   deterministicHash,   inBounds,   round2,   round3, } from "./rng";`
- `L64–L64`: `import { NEIGHBOURS_8, calculateRouteDistanceM, findRouteAStar } from "./routing";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L66–L72` | `export FIRE_STATE_TO_CODE` | `export const FIRE_STATE_TO_CODE: Record<FireState, number> = {` |
| `L74–L80` | `export CODE_TO_FIRE_STATE` | `export const CODE_TO_FIRE_STATE: Record<number, FireState> = {` |
| `L83–L89` | `ALLOWED_TRANSITIONS` | `const ALLOWED_TRANSITIONS: Record<FireState, Set<FireState>> = {` |

## Types, Interfaces & Enums
### export interface `SimulationStateInternal` (`L634–L664`)
- **Body (29 lines)**: `tick: number;`, `simulatedMinutes: number;`, `fireStates: Uint8Array;`, `ignitionTimeMin: Float32Array;`, `intensities: Float32Array;`, `remainingFuel: Float32Array;`, `fuelMoisture: Float32Array;`, `suppressionEffect: Float32Array;`, `spreadAccum: Float32Array;`, `crownState: Uint8Array;`, `smolderHeat: Float32Array;`, `retardantLevel: Float32Array;`, `spottingEvents: SpottingEvent[];`, `totalSpotFires: number;`, `units: FireUnit[];`, `assignments: AssignmentRecord[];`, `unitHistory: UnitStateTransition[];`, `assignmentSeq: number;`

## Function, Class & Component Breakdown
### export function `isValidFireTransition` (`L91–L93`, 3 lines)
```ts
export function isValidFireTransition(from: FireState, to: FireState): boolean
```
- **Calls**: `has`

### export function `createRuntimeEnvironment` (`L95–L122`, 28 lines)
```ts
export function createRuntimeEnvironment(scenario: ScenarioConfig): RuntimeEnvironmentState
```
- **Calls**: *(none)*

### export function `cloneRuntimeEnvironment` (`L124–L129`, 6 lines)
```ts
export function cloneRuntimeEnvironment(env: RuntimeEnvironmentState): RuntimeEnvironmentState
```
- **Calls**: `map`

### export function `getEffectiveWindFromEnv` (`L131–L141`, 11 lines)
```ts
export function getEffectiveWindFromEnv(
  env: RuntimeEnvironmentState,
  simulatedMinutes: number,
):
```
- **Calls**: *(none)*

### export function `getEffectiveWind` (`L161–L165`, 5 lines)
```ts
export function getEffectiveWind(scenario: ScenarioConfig, simulatedMinutes: number):
```
- **Comment**: Compute effective wind vector heading (direction wind blows TOWARD, in degrees 0=N clockwise)
- **Calls**: *(none)*

### export function `computeDirectionalRosMPerMin` (`L179–L198`, 20 lines)
```ts
export function computeDirectionalRosMPerMin(params:
```
- **Comment**: Rothermel (1972) + Anderson (1983) elliptical directional rate of spread (m/min) from source cell toward neighbour direction, with canopy wind adjustment & EMC damping.
- **Calls**: *(none)*

### export function `computeStaticRiskLayer` (`L294–L333`, 40 lines)
```ts
export function computeStaticRiskLayer(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
): number[]
```
- **Comment**: Compute deterministic static ignition risk layer (distinct from actual burning fire!)
- **Calls**: `cellIndex`, `clamp`, `cos`, `fill`, `getEffectiveWind`, `max`, `round3`, `sun`

### export function `computeDynamicRiskLayer` (`L335–L417`, 83 lines)
```ts
export function computeDynamicRiskLayer(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  env: RuntimeEnvironmentState,
  simulatedMinutes: number,
  fireStates?: Uint8Array,
  intensities?: Float32Array,
): number[]
```
- **Calls**: `ceil`, `cellIndex`, `clamp`, `cos`, `fill`, `filter`, `floor`, `getEffectiveWindFromEnv`, `hypot`, `max`, `push`, `round3`, `sin`

### export function `computeAssetExposure` (`L420–L443`, 24 lines)
```ts
export function computeAssetExposure(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
): number
```
- **Comment**: Compute asset vulnerability exposure from burning/burned cells
- **Calls**: `cellIndex`, `hypot`, `max`, `min`, `round3`

### export function `collectFireFrontCells` (`L446–L450`, 5 lines)
```ts
export function collectFireFrontCells(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
  intensities: Float32Array,
): Array<{ coord: GridCoord; intensity: number; urgency: number }>
```
- **Comment**: Compute candidate fire-front target cells (burning cells adjacent to unburned burnable cells)
- **Calls**: *(none)*

### export function `solveMinimumCostMatching` (`L490–L543`, 54 lines)
```ts
export function solveMinimumCostMatching(costMatrix: number[][]): number[]
```
- **Comment**: Exact minimum-cost assignment for small bipartite graphs (up to ~12 units x ~24 targets) Uses backtracking branch-and-bound for true L3 optimality on unit-target cost matrix.
- **Calls**: `dfs`, `fill`, `filter`, `isFinite`, `map`, `min`, `slice`, `sort`

### function `computePredictedArrivalTimes` (`L546–L632`, 87 lines)
```ts
function computePredictedArrivalTimes(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
  currentMin: number,
  windSpeedMps: number,
  windToDeg: number,
  scenario: ScenarioConfig,
  suppression: Float32Array,
  fuelMoisture: Float32Array,
  env?: RuntimeEnvironmentState,
```
- **Comment**: Compute fast arrival-time forecast cone from current burning cells (physics-based proxy)
- **Calls**: `Float64Array`, `cellIndex`, `computeDirectionalRosMPerMin`, `fill`, `floor`, `inBounds`, `isFinite`, `max`, `pop`, `push`, `round`

### export function `cloneSimulationState` (`L666–L708`, 43 lines)
```ts
export function cloneSimulationState(internal: SimulationStateInternal): SimulationStateInternal
```
- **Calls**: `Float32Array`, `Uint8Array`, `clone`, `cloneRuntimeEnvironment`, `map`, `next`

### export function `computeSimulationStateHash` (`L710–L736`, 27 lines)
```ts
export function computeSimulationStateHash(internal: SimulationStateInternal): string
```
- **Calls**: `deterministicHash`, `getState`, `join`, `map`, `round2`

### export function `transitionUnitState` (`L738–L764`, 27 lines)
```ts
export function transitionUnitState(
  internal: SimulationStateInternal,
  unit: FireUnit,
  nextState: UnitState,
  reason: string,
)
```
- **Calls**: `push`, `round2`

### export function `initSimulationState` (`L766–L860`, 95 lines)
```ts
export function initSimulationState(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  enableRuntimeEnvironment = false,
): SimulationStateInternal
```
- **Calls**: `Float32Array`, `Uint8Array`, `cellIndex`, `clamp`, `createForkableRng`, `createRuntimeEnvironment`, `fill`, `ignitions`, `inBounds`, `map`, `max`, `next`, `round`

### export function `buildSnapshot` (`L862–L1044`, 183 lines)
```ts
export function buildSnapshot(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
): TickSnapshot
```
- **Calls**: `cellIndex`, `computeAssetExposure`, `computeEllipticalLengthToBreadth`, `computeFlameLengthFromIntensity`, `computeMidflameWindMps`, `computePlumeTopHeightM`, `computePredictedArrivalTimes`, `computeVpdKpa`, `deterministicHash`, `filter`, `floor`, `getEffectiveWind`, `getEffectiveWindFromEnv`, `inBounds`, `map`, `reduce`, `round`, `round2`

### export function `stepSimulationTick` (`L1047–L1287`, 241 lines)
```ts
export function stepSimulationTick(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
  physicsOptions?: PhysicsOptions,
): TickSnapshot
```
- **Comment**: Execute exactly one 10-minute deterministic simulation tick
- **Calls**: `Float32Array`, `Uint8Array`, `buildSnapshot`, `cellIndex`, `clamp`, `classifyCrownFireRegime`, `computeDirectionalRosMPerMin`, `computeDynamicCellMoisture`, `cooling`, `coordinateTacticalUnits`, `getEffectiveWind`, `getEffectiveWindFromEnv`, `inBounds`, `isValidFireTransition`, `layer`, `max`, `min`, `perturbation`, `pow`, `push`, `response`, `rng`, `round`, `sampleSpottingEvents`

### function `coordinateTacticalUnits` (`L1289–L1615`, 327 lines)
```ts
function coordinateTacticalUnits(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
  dt: number,
)
```
- **Calls**: `abs`, `add`, `cell`, `cellIndex`, `cells`, `clamp`, `collectFireFrontCells`, `computeDownwindLeverage`, `cos`, `fill`, `filter`, `findRouteAStar`, `first`, `get`, `getEffectiveWind`, `getEffectiveWindFromEnv`, `has`, `hypot`, `inBounds`, `matrix`, `max`, `min`, `padStart`, `pass`

### export function `computeRunMetrics` (`L1617–L1667`, 51 lines)
```ts
export function computeRunMetrics(
  runId: string,
  scenario: ScenarioConfig,
  summaries: TickSnapshotSummary[],
  internal: SimulationStateInternal,
  wallClockRuntimeMs: number,
): RunMetrics
```
- **Calls**: `max`, `reduce`, `round`, `round2`

### export function `executeFullSimulation` (`L1670–L1675`, 6 lines)
```ts
export function executeFullSimulation(params:
```
- **Comment**: Run a complete deterministic simulation synchronously (for comparison & tests)
- **Calls**: *(none)*

### export function `compareScenariosFairly` (`L1724–L1728`, 5 lines)
```ts
export function compareScenariosFairly(params:
```
- **Calls**: *(none)*

### export function `getDistanceBetweenCoordsM` (`L1775–L1777`, 3 lines)
```ts
export function getDistanceBetweenCoordsM(a: GridCoord, b: GridCoord): number
```
- **Calls**: `calculateRouteDistanceM`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // FIRELINE Deterministic Physics Engine, Predictive Risk Scorer,
   2 | // Multi-Agent Tactical Coordinator, Resource Optimiser & Scenario Evaluator.
   3 | //
   4 | // SCIENTIFIC NOTE:
   5 | // Uses an anisotropic 8-neighbour Huygens-informed elliptical cellular fire-front model
   6 | // powered by Rothermel (1972) / Albini (1976) micro-fuelbed wind (φ_W) & slope (φ_S)
   7 | // coefficients, Anderson (1983) length-to-breadth eccentricity, Simard (1968) fine dead
   8 | // fuel EMC, Van Wagner (1977) crown fire initiation, Albini (1979) deterministic ember
   9 | // spotting, and two-phase residual smoldering heat. An LLM NEVER decides ignition or
  10 | // cell state transitions.
  11 | 
  12 | import {
  13 |   AssignmentRecord,
  14 |   CELL_AREA_HA,
  15 |   DIAGONAL_DIST_M,
  16 |   DatasetVersion,
  17 |   DispatchStrategyId,
  18 |   ENGINE_VERSION,
  19 |   FUEL_MODELS,
  20 |   FireState,
  21 |   FireUnit,
  22 |   GRID_HEIGHT,
  23 |   GRID_WIDTH,
  24 |   GridCoord,
  25 |   RunMetrics,
  26 |   RuntimeEnvironmentState,
  27 |   ScenarioComparisonResult,
  28 |   ScenarioConfig,
  29 |   SimulationRun,
  30 |   SpottingEvent,
  31 |   TICK_MINUTES,
  32 |   TOTAL_CELLS,
  33 |   TickSnapshot,
  34 |   TickSnapshotSummary,
  35 |   UnitState,
  36 |   UnitStateTransition,
  37 | } from "./contracts";
  38 | import {
  39 |   CROWN_STATE,
  40 |   DEFAULT_PHYSICS_OPTIONS,
  41 |   PhysicsOptions,
  42 |   classifyCrownFireRegime,
  43 |   computeDynamicCellMoisture,
  44 |   computeEllipticalAlignmentFactor,
  45 |   computeEllipticalLengthToBreadth,
  46 |   computeFlameLengthFromIntensity,
  47 |   computeMidflameWindMps,
  48 |   computePlumeTopHeightM,
  49 |   computeRothermelPhiFactors,
  50 |   computeVpdKpa,
  51 |   sampleSpottingEvents,
  52 | } from "./firePhysicsAdvanced";
  53 | import { cloneScenarioWithStrategy } from "./presets";
  54 | import {
  55 |   SeededRng,
  56 |   cellIndex,
  57 |   clamp,
  58 |   createForkableRng,
  59 |   deterministicHash,
  60 |   inBounds,
  61 |   round2,
  62 |   round3,
  63 | } from "./rng";
  64 | import { NEIGHBOURS_8, calculateRouteDistanceM, findRouteAStar } from "./routing";
  65 | 
  66 | export const FIRE_STATE_TO_CODE: Record<FireState, number> = {
  67 |   [FireState.UNBURNED]: 0,
  68 |   [FireState.IGNITED]: 1,
  69 |   [FireState.BURNING]: 2,
  70 |   [FireState.BURNED]: 3,
  71 |   [FireState.NON_BURNABLE]: 4,
  72 | };
  73 | 
  74 | export const CODE_TO_FIRE_STATE: Record<number, FireState> = {
  75 |   0: FireState.UNBURNED,
  76 |   1: FireState.IGNITED,
  77 |   2: FireState.BURNING,
  78 |   3: FireState.BURNED,
  79 |   4: FireState.NON_BURNABLE,
  80 | };
  81 | 
  82 | // Valid state transition matrix
  83 | const ALLOWED_TRANSITIONS: Record<FireState, Set<FireState>> = {
  84 |   [FireState.UNBURNED]: new Set([FireState.UNBURNED, FireState.IGNITED]),
  85 |   [FireState.IGNITED]: new Set([FireState.IGNITED, FireState.BURNING, FireState.BURNED]),
  86 |   [FireState.BURNING]: new Set([FireState.BURNING, FireState.BURNED]),
  87 |   [FireState.BURNED]: new Set([FireState.BURNED]), // Burned cells never reignite
  88 |   [FireState.NON_BURNABLE]: new Set([FireState.NON_BURNABLE]), // Non-burnable cells never burn
  89 | };
  90 | 
  91 | export function isValidFireTransition(from: FireState, to: FireState): boolean {
  92 |   return ALLOWED_TRANSITIONS[from].has(to);
  93 | }
  94 | 
  95 | export function createRuntimeEnvironment(scenario: ScenarioConfig): RuntimeEnvironmentState {
  96 |   return {
  97 |     windSpeedMps: scenario.weather.windSpeedMps,
  98 |     windFromDeg: ((scenario.weather.windFromDeg % 360) + 360) % 360,
  99 |     temperatureC: scenario.weather.temperatureC,
 100 |     relativeHumidityPct: scenario.weather.relativeHumidityPct,
 101 |     precipitationMmPerHr: scenario.weather.precipitationMmPerHr,
 102 |     windShiftPerHourDeg: scenario.weather.windShiftPerHourDeg,
 103 |     overrideActive: false,
 104 |     updatedAtTick: 0,
 105 |     updatedAtMin: 0,
 106 |     previousWindSpeedMps: null,
 107 |     previousWindFromDeg: null,
 108 |     history: [
 109 |       {
 110 |         tick: 0,
 111 |         simulatedMinutes: 0,
 112 |         windSpeedMps: scenario.weather.windSpeedMps,
 113 |         windFromDeg: ((scenario.weather.windFromDeg % 360) + 360) % 360,
 114 |         temperatureC: scenario.weather.temperatureC,
 115 |         relativeHumidityPct: scenario.weather.relativeHumidityPct,
 116 |         precipitationMmPerHr: scenario.weather.precipitationMmPerHr,
 117 |         source: "INITIAL_SCENARIO",
 118 |         note: "Initialized from immutable scenario weather profile",
 119 |       },
 120 |     ],
 121 |   };
 122 | }
 123 | 
 124 | export function cloneRuntimeEnvironment(env: RuntimeEnvironmentState): RuntimeEnvironmentState {
 125 |   return {
 126 |     ...env,
 127 |     history: env.history.map((h) => ({ ...h })),
 128 |   };
 129 | }
 130 | 
 131 | export function getEffectiveWindFromEnv(
 132 |   env: RuntimeEnvironmentState,
 133 |   simulatedMinutes: number,
 134 | ): {
 135 |   speedMps: number;
 136 |   fromDeg: number;
 137 |   toDeg: number;
 138 |   temperatureC: number;
 139 |   relativeHumidityPct: number;
 140 |   precipitationMmPerHr: number;
 141 | } {
 142 |   const elapsedHours = Math.max(0, simulatedMinutes - env.updatedAtMin) / 60;
 143 |   const fromDeg = ((env.windFromDeg + env.windShiftPerHourDeg * elapsedHours) % 360 + 360) % 360;
 144 |   const toDeg = (fromDeg + 180) % 360;
 145 |   const hours = simulatedMinutes / 60;
 146 |   const speedMps = Math.max(
 147 |     0.5,
 148 |     env.windSpeedMps * (1 + 0.08 * Math.sin(hours * Math.PI * 0.7)),
 149 |   );
 150 |   return {
 151 |     speedMps: round2(speedMps),
 152 |     fromDeg: round2(fromDeg),
 153 |     toDeg: round2(toDeg),
 154 |     temperatureC: env.temperatureC,
 155 |     relativeHumidityPct: env.relativeHumidityPct,
 156 |     precipitationMmPerHr: env.precipitationMmPerHr,
 157 |   };
 158 | }
 159 | 
 160 | // Compute effective wind vector heading (direction wind blows TOWARD, in degrees 0=N clockwise)
 161 | export function getEffectiveWind(scenario: ScenarioConfig, simulatedMinutes: number): {
 162 |   speedMps: number;
 163 |   fromDeg: number;
 164 |   toDeg: number;
 165 | } {
 166 |   const hours = simulatedMinutes / 60;
 167 |   const fromDeg = ((scenario.weather.windFromDeg + scenario.weather.windShiftPerHourDeg * hours) % 360 + 360) % 360;
 168 |   const toDeg = (fromDeg + 180) % 360;
 169 |   // Subtle dry-afternoon gust modulation tied to simulation clock (deterministic)
 170 |   const speedMps = Math.max(
 171 |     0.5,
 172 |     scenario.weather.windSpeedMps * (1 + 0.08 * Math.sin(hours * Math.PI * 0.7)),
 173 |   );
 174 |   return { speedMps: round2(speedMps), fromDeg: round2(fromDeg), toDeg: round2(toDeg) };
 175 | }
 176 | 
 177 | // Rothermel (1972) + Anderson (1983) elliptical directional rate of spread (m/min)
 178 | // from source cell toward neighbour direction, with canopy wind adjustment & EMC damping.
 179 | export function computeDirectionalRosMPerMin(params: {
 180 |   dataset: DatasetVersion;
 181 |   fromRow: number;
 182 |   fromCol: number;
 183 |   toRow: number;
 184 |   toCol: number;
 185 |   dirDeg: number; // compass bearing from source to neighbour
 186 |   windSpeedMps: number;
 187 |   windToDeg: number;
 188 |   moistureMultiplier: number;
 189 |   temperatureC: number;
 190 |   relativeHumidityPct: number;
 191 |   precipitationMmPerHr: number;
 192 |   suppressionAtSource: number;
 193 |   suppressionAtTarget: number;
 194 |   fuelMoistureAtTarget: number;
 195 |   sourceCrownState?: number;
 196 |   simulatedMinutes?: number;
 197 |   enableDynamicMoisture?: boolean;
 198 | }): number {
 199 |   const toIdx = cellIndex(params.toRow, params.toCol);
 200 |   if (params.dataset.burnableMask[toIdx] !== 1) return 0;
 201 | 
 202 |   const veg = params.dataset.vegetation[toIdx];
 203 |   const fuel = FUEL_MODELS[veg];
 204 |   if (!fuel.burnable || fuel.baseRosMPerMin <= 0) return 0;
 205 | 
 206 |   const fromIdx = cellIndex(params.fromRow, params.fromCol);
 207 |   const canopyPct = params.dataset.canopyCoverPct?.[toIdx] ?? 35;
 208 |   const aspectDeg = params.dataset.aspectDeg[toIdx];
 209 | 
 210 |   const effectiveMoisture = params.enableDynamicMoisture
 211 |     ? computeDynamicCellMoisture({
 212 |         baseMoisture: params.fuelMoistureAtTarget,
 213 |         moistureMultiplier: params.moistureMultiplier,
 214 |         temperatureC: params.temperatureC,
 215 |         relativeHumidityPct: params.relativeHumidityPct,
 216 |         precipitationMmPerHr: params.precipitationMmPerHr,
 217 |         aspectDeg,
 218 |         canopyCoverPct: canopyPct,
 219 |         simulatedMinutes: params.simulatedMinutes ?? 0,
 220 |       })
 221 |     : clamp(
 222 |         params.fuelMoistureAtTarget *
 223 |           params.moistureMultiplier *
 224 |           (1 + (params.relativeHumidityPct - 30) * 0.004) +
 225 |           params.precipitationMmPerHr * 0.035,
 226 |         0.04,
 227 |         1.0,
 228 |       );
 229 | 
 230 |   // Rothermel moisture damping coefficient η_M = 1 - 2.59 r_m + 5.11 r_m^2 - 3.52 r_m^3
 231 |   const rm = clamp(effectiveMoisture / Math.max(0.05, fuel.extinctionMoisture), 0, 1.0);
 232 |   if (rm >= 0.995) return 0;
 233 |   const moistureDamping = clamp(1 - 2.59 * rm + 5.11 * rm * rm - 3.52 * rm * rm * rm, 0.04, 1.0);
 234 | 
 235 |   // VPD/temperature pre-heating multiplier
 236 |   const vpd = computeVpdKpa(params.temperatureC, params.relativeHumidityPct);
 237 |   const tempFactor = clamp(0.76 + (params.temperatureC - 18) * 0.016 + vpd * 0.045, 0.55, 1.65);
 238 | 
 239 |   // Canopy-sheltered midflame wind + Rothermel φ_W / φ_S coefficients
 240 |   const midflameWind = computeMidflameWindMps(params.windSpeedMps, veg, canopyPct);
 241 |   const distM =
 242 |     params.fromRow !== params.toRow && params.fromCol !== params.toCol ? DIAGONAL_DIST_M : 100;
 243 |   const elevDiff = params.dataset.elevation[toIdx] - params.dataset.elevation[fromIdx];
 244 |   const tanSlope = elevDiff / distM;
 245 |   const { phiW, phiS } = computeRothermelPhiFactors({ veg, midflameWindMps: midflameWind, tanSlope });
 246 | 
 247 |   // Synthesize directional wind + uphill slope vectors (true resultant head-fire azimuth)
 248 |   const windRad = (params.windToDeg * Math.PI) / 180;
 249 |   const dirRad = (params.dirDeg * Math.PI) / 180;
 250 |   const windFactorMag = Math.max(0, phiW) * (1 + Math.pow(Math.max(0.1, params.windSpeedMps) / 7.5, 1.05) * 0.32);
 251 | 
 252 |   const lengthToBreadth = computeEllipticalLengthToBreadth(midflameWind);
 253 |   const alignFactor = computeEllipticalAlignmentFactor({
 254 |     dirDeg: params.dirDeg,
 255 |     windVectorDeg: params.windToDeg,
 256 |     lengthToBreadth,
 257 |     combinedMagnitude: windFactorMag,
 258 |   });
 259 |   const windProj = Math.cos(dirRad - windRad);
 260 |   const slopeFactor =
 261 |     tanSlope > 0
 262 |       ? clamp(1 + phiS * 0.85 + 1.35 * tanSlope, 1.0, 3.6)
 263 |       : tanSlope < 0
 264 |         ? clamp(1 + 0.65 * tanSlope, 0.55, 1.0)
 265 |         : 1.0;
 266 | 
 267 |   // Guard headfire > flank > backing strictly under cross-slope situations
 268 |   const crownMultiplier =
 269 |     params.sourceCrownState === CROWN_STATE.ACTIVE_CROWN
 270 |       ? 1.42
 271 |       : params.sourceCrownState === CROWN_STATE.PASSIVE_TORCHING
 272 |         ? 1.15
 273 |         : 1.0;
 274 | 
 275 |   // Suppression damping on both source heat release and target fireline resistance
 276 |   const suppressionDamp =
 277 |     (1 - clamp(params.suppressionAtSource, 0, 0.92) * 0.78) *
 278 |     (1 - clamp(params.suppressionAtTarget, 0, 0.95) * 0.85);
 279 | 
 280 |   const headGuard = windProj >= 0 ? 1.0 : 0.92;
 281 |   const ros =
 282 |     fuel.baseRosMPerMin *
 283 |     moistureDamping *
 284 |     tempFactor *
 285 |     alignFactor *
 286 |     slopeFactor *
 287 |     crownMultiplier *
 288 |     suppressionDamp *
 289 |     headGuard;
 290 |   return round3(Math.max(0, ros));
 291 | }
 292 | 
 293 | // Compute deterministic static ignition risk layer (distinct from actual burning fire!)
 294 | export function computeStaticRiskLayer(
 295 |   dataset: DatasetVersion,
 296 |   scenario: ScenarioConfig,
 297 | ): number[] {
 298 |   const risk = new Array<number>(TOTAL_CELLS).fill(0);
 299 |   const wind = getEffectiveWind(scenario, 0);
 300 | 
 301 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 302 |     for (let c = 0; c < GRID_WIDTH; c++) {
 303 |       const idx = cellIndex(r, c);
 304 |       if (dataset.burnableMask[idx] !== 1) {
 305 |         risk[idx] = 0;
 306 |         continue;
 307 |       }
 308 |       const veg = dataset.vegetation[idx];
 309 |       const fuel = FUEL_MODELS[veg];
 310 |       const moisture = clamp(dataset.fuelMoisture[idx] * scenario.fuelMoistureMultiplier, 0.04, 1.0);
 311 |       const moistureRisk = clamp(1 - moisture / Math.max(0.08, fuel.extinctionMoisture), 0, 1);
 312 |       const slopeRisk = clamp(dataset.slopeDeg[idx] / 38, 0, 1);
 313 |       // Aspect facing sun (SW ~215°) and exposed to headwind alignment
 314 |       const aspectSolar = (Math.cos(((dataset.aspectDeg[idx] - 215) * Math.PI) / 180) + 1) * 0.5;
 315 |       const fuelRisk = clamp(fuel.baseRosMPerMin / 9.0, 0, 1);
 316 |       const weatherRisk = clamp(
 317 |         (scenario.weather.temperatureC - 15) / 28 * 0.4 +
 318 |           (1 - scenario.weather.relativeHumidityPct / 100) * 0.35 +
 319 |           clamp(wind.speedMps / 16, 0, 1) * 0.25,
 320 |         0,
 321 |         1,
 322 |       );
 323 |       risk[idx] = round3(
 324 |         clamp(
 325 |           0.34 * moistureRisk + 0.24 * fuelRisk + 0.16 * slopeRisk + 0.18 * weatherRisk + 0.08 * aspectSolar,
 326 |           0,
 327 |           1,
 328 |         ),
 329 |       );
 330 |     }
 331 |   }
 332 |   return risk;
 333 | }
 334 | 
 335 | export function computeDynamicRiskLayer(
 336 |   dataset: DatasetVersion,
 337 |   scenario: ScenarioConfig,
 338 |   env: RuntimeEnvironmentState,
 339 |   simulatedMinutes: number,
 340 |   fireStates?: Uint8Array,
 341 |   intensities?: Float32Array,
 342 | ): number[] {
 343 |   const risk = new Array<number>(TOTAL_CELLS).fill(0);
 344 |   const wind = getEffectiveWindFromEnv(env, simulatedMinutes);
 345 |   const windRad = (wind.toDeg * Math.PI) / 180;
 346 |   const wdr = -Math.cos(windRad); // North is -row
 347 |   const wdc = Math.sin(windRad); // East is +col
 348 | 
 349 |   const active: Array<{ r: number; c: number; normI: number }> = [];
 350 |   if (fireStates) {
 351 |     for (let i = 0; i < TOTAL_CELLS; i++) {
 352 |       if (fireStates[i] === FIRE_STATE_TO_CODE.BURNING || fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
 353 |         active.push({
 354 |           r: Math.floor(i / GRID_WIDTH),
 355 |           c: i % GRID_WIDTH,
 356 |           normI: clamp((intensities ? intensities[i] : 1000) / 3500, 0.15, 1.0),
 357 |         });
 358 |       }
 359 |     }
 360 |   }
 361 | 
 362 |   const stride = Math.max(1, Math.ceil(active.length / 64));
 363 |   const sampledActive = active.filter((_, idx) => idx % stride === 0);
 364 | 
 365 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 366 |     for (let c = 0; c < GRID_WIDTH; c++) {
 367 |       const idx = cellIndex(r, c);
 368 |       if (dataset.burnableMask[idx] !== 1) {
 369 |         risk[idx] = 0;
 370 |         continue;
 371 |       }
 372 |       if (fireStates && fireStates[idx] === FIRE_STATE_TO_CODE.BURNED) {
 373 |         risk[idx] = 0;
 374 |         continue;
 375 |       }
 376 |       const veg = dataset.vegetation[idx];
 377 |       const fuel = FUEL_MODELS[veg];
 378 |       const moisture = clamp(dataset.fuelMoisture[idx] * scenario.fuelMoistureMultiplier, 0.04, 1.0);
 379 |       const moistureRisk = clamp(1 - moisture / Math.max(0.08, fuel.extinctionMoisture), 0, 1);
 380 |       const slopeRisk = clamp(dataset.slopeDeg[idx] / 38, 0, 1);
 381 |       const aspectSolar = (Math.cos(((dataset.aspectDeg[idx] - 215) * Math.PI) / 180) + 1) * 0.5;
 382 |       const fuelRisk = clamp(fuel.baseRosMPerMin / 9.0, 0, 1);
 383 |       const weatherRisk = clamp(
 384 |         ((wind.temperatureC - 15) / 28) * 0.4 +
 385 |           (1 - wind.relativeHumidityPct / 100) * 0.35 +
 386 |           clamp(wind.speedMps / 16, 0, 1) * 0.25,
 387 |         0,
 388 |         1,
 389 |       );
 390 |       let downwindBoost = 0;
 391 |       for (const a of sampledActive) {
 392 |         const dr = r - a.r;
 393 |         const dc = c - a.c;
 394 |         const dist = Math.hypot(dr, dc);
 395 |         if (dist < 0.5 || dist > 20) continue;
 396 |         const align = (dr * wdr + dc * wdc) / dist;
 397 |         if (align > 0.15) {
 398 |           const score = align * align * (1 - dist / 21) * clamp(wind.speedMps / 12, 0.4, 1.35) * a.normI;
 399 |           if (score > downwindBoost) downwindBoost = score;
 400 |         }
 401 |       }
 402 |       risk[idx] = round3(
 403 |         clamp(
 404 |           0.26 * moistureRisk +
 405 |             0.18 * fuelRisk +
 406 |             0.12 * slopeRisk +
 407 |             0.16 * weatherRisk +
 408 |             0.05 * aspectSolar +
 409 |             0.42 * downwindBoost,
 410 |           0,
 411 |           1,
 412 |         ),
 413 |       );
 414 |     }
 415 |   }
 416 |   return risk;
 417 | }
 418 | 
 419 | // Compute asset vulnerability exposure from burning/burned cells
 420 | export function computeAssetExposure(
 421 |   dataset: DatasetVersion,
 422 |   fireStates: Uint8Array,
 423 | ): number {
 424 |   let score = 0;
 425 |   for (const asset of dataset.assets) {
 426 |     let localThreat = 0;
 427 |     for (let r = Math.max(0, asset.row - 5); r <= Math.min(GRID_HEIGHT - 1, asset.row + 5); r++) {
 428 |       for (let c = Math.max(0, asset.col - 5); c <= Math.min(GRID_WIDTH - 1, asset.col + 5); c++) {
 429 |         const st = fireStates[cellIndex(r, c)];
 430 |         if (st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED || st === FIRE_STATE_TO_CODE.BURNED) {
 431 |           const dist = Math.hypot(r - asset.row, c - asset.col);
 432 |           if (dist <= 5) {
 433 |             const prox = Math.max(0, 1 - dist / 5.2);
 434 |             const weight = st === FIRE_STATE_TO_CODE.BURNING ? 1.0 : st === FIRE_STATE_TO_CODE.IGNITED ? 0.7 : 0.45;
 435 |             localThreat = Math.max(localThreat, prox * weight);
 436 |           }
 437 |         }
 438 |       }
 439 |     }
 440 |     score += localThreat * asset.priorityWeight;
 441 |   }
 442 |   return round3(score);
 443 | }
 444 | 
 445 | // Compute candidate fire-front target cells (burning cells adjacent to unburned burnable cells)
 446 | export function collectFireFrontCells(
 447 |   dataset: DatasetVersion,
 448 |   fireStates: Uint8Array,
 449 |   intensities: Float32Array,
 450 | ): Array<{ coord: GridCoord; intensity: number; urgency: number }> {
 451 |   const windHint: Array<{ coord: GridCoord; intensity: number; urgency: number }> = [];
 452 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 453 |     for (let c = 0; c < GRID_WIDTH; c++) {
 454 |       const idx = cellIndex(r, c);
 455 |       if (fireStates[idx] !== FIRE_STATE_TO_CODE.BURNING && fireStates[idx] !== FIRE_STATE_TO_CODE.IGNITED) {
 456 |         continue;
 457 |       }
 458 |       let unburnedNbrs = 0;
 459 |       for (const n of NEIGHBOURS_8) {
 460 |         const nr = r + n.dr;
 461 |         const nc = c + n.dc;
 462 |         if (!inBounds(nr, nc)) continue;
 463 |         const nIdx = cellIndex(nr, nc);
 464 |         if (fireStates[nIdx] === FIRE_STATE_TO_CODE.UNBURNED && dataset.burnableMask[nIdx] === 1) {
 465 |           unburnedNbrs++;
 466 |         }
 467 |       }
 468 |       if (unburnedNbrs === 0) continue;
 469 | 
 470 |       // Asset proximity urgency multiplier
 471 |       let assetUrgency = 0;
 472 |       for (const a of dataset.assets) {
 473 |         const dist = Math.hypot(a.row - r, a.col - c);
 474 |         if (dist < 22) {
 475 |           assetUrgency = Math.max(assetUrgency, a.priorityWeight * (1 - dist / 22));
 476 |         }
 477 |       }
 478 |       const intensity = intensities[idx];
 479 |       const urgency = round3(
 480 |         unburnedNbrs * 0.65 + (intensity / 1500) * 0.9 + assetUrgency * 3.8,
 481 |       );
 482 |       windHint.push({ coord: { row: r, col: c }, intensity, urgency });
 483 |     }
 484 |   }
 485 |   return windHint;
 486 | }
 487 | 
 488 | // Exact minimum-cost assignment for small bipartite graphs (up to ~12 units x ~24 targets)
 489 | // Uses backtracking branch-and-bound for true L3 optimality on unit-target cost matrix.
 490 | export function solveMinimumCostMatching(costMatrix: number[][]): number[] {
 491 |   const numUnits = costMatrix.length;
 492 |   if (numUnits === 0) return [];
 493 |   const numTargets = costMatrix[0].length;
 494 |   if (numTargets === 0) return new Array(numUnits).fill(-1);
 495 | 
 496 |   const bestAssignment = new Array<number>(numUnits).fill(-1);
 497 |   const current = new Array<number>(numUnits).fill(-1);
 498 |   const usedTarget = new Array<boolean>(numTargets).fill(false);
 499 |   let bestCost = Infinity;
 500 | 
 501 |   // Lower bound per unit row for branch pruning
 502 |   const minPerUnit = costMatrix.map((row) => Math.min(...row.filter((v) => Number.isFinite(v)), 0));
 503 |   const suffixMin = new Array<number>(numUnits + 1).fill(0);
 504 |   for (let i = numUnits - 1; i >= 0; i--) {
 505 |     suffixMin[i] = suffixMin[i + 1] + minPerUnit[i];
 506 |   }
 507 | 
 508 |   let nodesVisited = 0;
 509 |   const maxNodes = 8000;
 510 | 
 511 |   function dfs(uIdx: number, accCost: number) {
 512 |     if (nodesVisited++ > maxNodes) return;
 513 |     if (accCost + suffixMin[uIdx] >= bestCost) return;
 514 |     if (uIdx === numUnits) {
 515 |       bestCost = accCost;
 516 |       for (let i = 0; i < numUnits; i++) bestAssignment[i] = current[i];
 517 |       return;
 518 |     }
 519 | 
 520 |     const row = costMatrix[uIdx];
 521 |     const order = row
 522 |       .map((val, tIdx) => ({ tIdx, val }))
 523 |       .filter((o) => !usedTarget[o.tIdx] && Number.isFinite(o.val))
 524 |       .sort((a, b) => a.val - b.val)
 525 |       .slice(0, 6);
 526 | 
 527 |     if (order.length === 0) {
 528 |       current[uIdx] = -1;
 529 |       dfs(uIdx + 1, accCost + 10000);
 530 |       return;
 531 |     }
 532 | 
 533 |     for (const candidate of order) {
 534 |       usedTarget[candidate.tIdx] = true;
 535 |       current[uIdx] = candidate.tIdx;
 536 |       dfs(uIdx + 1, accCost + candidate.val);
 537 |       usedTarget[candidate.tIdx] = false;
 538 |     }
 539 |   }
 540 | 
 541 |   dfs(0, 0);
 542 |   return bestAssignment;
 543 | }
 544 | 
 545 | // Compute fast arrival-time forecast cone from current burning cells (physics-based proxy)
 546 | function computePredictedArrivalTimes(
 547 |   dataset: DatasetVersion,
 548 |   fireStates: Uint8Array,
 549 |   currentMin: number,
 550 |   windSpeedMps: number,
 551 |   windToDeg: number,
 552 |   scenario: ScenarioConfig,
 553 |   suppression: Float32Array,
 554 |   fuelMoisture: Float32Array,
 555 |   env?: RuntimeEnvironmentState,
 556 | ): (number | null)[] {
 557 |   const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
 558 |   const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
 559 |   const precipitationMmPerHr = env?.precipitationMmPerHr ?? scenario.weather.precipitationMmPerHr;
 560 |   const arrival = new Float64Array(TOTAL_CELLS);
 561 |   arrival.fill(Infinity);
 562 |   const queue: number[] = [];
 563 | 
 564 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 565 |     if (fireStates[i] === FIRE_STATE_TO_CODE.BURNING || fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
 566 |       arrival[i] = currentMin;
 567 |       queue.push(i);
 568 |     } else if (fireStates[i] === FIRE_STATE_TO_CODE.BURNED) {
 569 |       arrival[i] = Math.max(0, currentMin - TICK_MINUTES);
 570 |     }
 571 |   }
 572 | 
 573 |   // Bounded Dijkstra up to 180 min forecast horizon for real-time speed
 574 |   const maxHorizon = currentMin + 180;
 575 |   let pops = 0;
 576 |   while (queue.length > 0 && pops < 2200) {
 577 |     pops++;
 578 |     let bestPos = 0;
 579 |     let bestT = arrival[queue[0]];
 580 |     for (let i = 1; i < queue.length; i++) {
 581 |       const t = arrival[queue[i]];
 582 |       if (t < bestT) {
 583 |         bestT = t;
 584 |         bestPos = i;
 585 |       }
 586 |     }
 587 |     const curr = queue[bestPos];
 588 |     queue[bestPos] = queue[queue.length - 1];
 589 |     queue.pop();
 590 | 
 591 |     if (bestT > maxHorizon) break;
 592 |     const cr = Math.floor(curr / GRID_WIDTH);
 593 |     const cc = curr % GRID_WIDTH;
 594 | 
 595 |     for (const n of NEIGHBOURS_8) {
 596 |       const nr = cr + n.dr;
 597 |       const nc = cc + n.dc;
 598 |       if (!inBounds(nr, nc)) continue;
 599 |       const nIdx = cellIndex(nr, nc);
 600 |       if (fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED || dataset.burnableMask[nIdx] !== 1) continue;
 601 |       const ros = computeDirectionalRosMPerMin({
 602 |         dataset,
 603 |         fromRow: cr,
 604 |         fromCol: cc,
 605 |         toRow: nr,
 606 |         toCol: nc,
 607 |         dirDeg: n.dirDeg,
 608 |         windSpeedMps,
 609 |         windToDeg,
 610 |         moistureMultiplier: scenario.fuelMoistureMultiplier,
 611 |         temperatureC,
 612 |         relativeHumidityPct,
 613 |         precipitationMmPerHr,
 614 |         suppressionAtSource: suppression[curr],
 615 |         suppressionAtTarget: suppression[nIdx],
 616 |         fuelMoistureAtTarget: fuelMoisture[nIdx],
 617 |       });
 618 |       if (ros <= 0.05) continue;
 619 |       const eta = bestT + n.distM / ros;
 620 |       if (eta < arrival[nIdx] && eta <= maxHorizon) {
 621 |         arrival[nIdx] = eta;
 622 |         queue.push(nIdx);
 623 |       }
 624 |     }
 625 |   }
 626 | 
 627 |   const out: (number | null)[] = new Array(TOTAL_CELLS);
 628 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 629 |     out[i] = Number.isFinite(arrival[i]) ? Math.round(arrival[i]) : null;
 630 |   }
 631 |   return out;
 632 | }
 633 | 
 634 | export interface SimulationStateInternal {
 635 |   tick: number;
 636 |   simulatedMinutes: number;
 637 |   fireStates: Uint8Array;
 638 |   ignitionTimeMin: Float32Array;
 639 |   intensities: Float32Array;
 640 |   remainingFuel: Float32Array;
 641 |   fuelMoisture: Float32Array;
 642 |   suppressionEffect: Float32Array;
 643 |   // Fractional spread progress accumulated per burning-to-unburned edge
 644 |   spreadAccum: Float32Array;
 645 |   // Advanced physics v2.0 state arrays
 646 |   crownState: Uint8Array;
 647 |   smolderHeat: Float32Array;
 648 |   retardantLevel: Float32Array;
 649 |   spottingEvents: SpottingEvent[];
 650 |   totalSpotFires: number;
 651 |   units: FireUnit[];
 652 |   assignments: AssignmentRecord[];
 653 |   unitHistory: UnitStateTransition[];
 654 |   assignmentSeq: number;
 655 |   totalResourceConsumed: number;
 656 |   totalFuelConsumedKgM2: number;
 657 |   peakIntensityKwM: number;
 658 |   peakBurningCells: number;
 659 |   containmentTimeMin: number | null;
 660 |   rngSeed: number;
 661 |   rngController: SeededRng;
 662 |   rng: () => number;
 663 |   runtimeEnvironment?: RuntimeEnvironmentState;
 664 | }
 665 | 
 666 | export function cloneSimulationState(internal: SimulationStateInternal): SimulationStateInternal {
 667 |   const rngController = internal.rngController.clone();
 668 |   return {
 669 |     tick: internal.tick,
 670 |     simulatedMinutes: internal.simulatedMinutes,
 671 |     fireStates: new Uint8Array(internal.fireStates),
 672 |     ignitionTimeMin: new Float32Array(internal.ignitionTimeMin),
 673 |     intensities: new Float32Array(internal.intensities),
 674 |     remainingFuel: new Float32Array(internal.remainingFuel),
 675 |     fuelMoisture: new Float32Array(internal.fuelMoisture),
 676 |     suppressionEffect: new Float32Array(internal.suppressionEffect),
 677 |     spreadAccum: new Float32Array(internal.spreadAccum),
 678 |     crownState: new Uint8Array(internal.crownState),
 679 |     smolderHeat: new Float32Array(internal.smolderHeat),
 680 |     retardantLevel: new Float32Array(internal.retardantLevel),
 681 |     spottingEvents: internal.spottingEvents.map((e) => ({
 682 |       ...e,
 683 |       from: { ...e.from },
 684 |       to: { ...e.to },
 685 |     })),
 686 |     totalSpotFires: internal.totalSpotFires,
 687 |     units: internal.units.map((u) => ({
 688 |       ...u,
 689 |       position: { ...u.position },
 690 |       targetCoord: u.targetCoord ? { ...u.targetCoord } : null,
 691 |       route: u.route.map((p) => ({ ...p })),
 692 |     })),
 693 |     assignments: internal.assignments.map((a) => ({ ...a, target: { ...a.target } })),
 694 |     unitHistory: internal.unitHistory.map((h) => ({ ...h, position: { ...h.position } })),
 695 |     assignmentSeq: internal.assignmentSeq,
 696 |     totalResourceConsumed: internal.totalResourceConsumed,
 697 |     totalFuelConsumedKgM2: internal.totalFuelConsumedKgM2,
 698 |     peakIntensityKwM: internal.peakIntensityKwM,
 699 |     peakBurningCells: internal.peakBurningCells,
 700 |     containmentTimeMin: internal.containmentTimeMin,
 701 |     rngSeed: internal.rngSeed,
 702 |     rngController,
 703 |     rng: () => rngController.next(),
 704 |     runtimeEnvironment: internal.runtimeEnvironment
 705 |       ? cloneRuntimeEnvironment(internal.runtimeEnvironment)
 706 |       : undefined,
 707 |   };
 708 | }
 709 | 
 710 | export function computeSimulationStateHash(internal: SimulationStateInternal): string {
 711 |   let burnedSig = 0;
 712 |   let burningSig = 0;
 713 |   let ignitedSig = 0;
 714 |   let fuelSum = 0;
 715 |   let suppSum = 0;
 716 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 717 |     const st = internal.fireStates[i];
 718 |     if (st === FIRE_STATE_TO_CODE.BURNED) burnedSig = (burnedSig + i * 31 + 7) >>> 0;
 719 |     else if (st === FIRE_STATE_TO_CODE.BURNING) burningSig = (burningSig + i * 17 + 3) >>> 0;
 720 |     else if (st === FIRE_STATE_TO_CODE.IGNITED) ignitedSig = (ignitedSig + i * 13 + 5) >>> 0;
 721 |     fuelSum += internal.remainingFuel[i];
 722 |     suppSum += internal.suppressionEffect[i];
 723 |   }
 724 |   const unitSig = internal.units
 725 |     .map(
 726 |       (u) =>
 727 |         `${u.unitId}:${u.state}:${u.failed ? 1 : 0}:${u.position.row},${u.position.col}:${round2(u.remainingCapacity)}:${round2(u.totalTravelM)}:${u.cooldownRemainingMin}`,
 728 |     )
 729 |     .join("|");
 730 |   const envSig = internal.runtimeEnvironment
 731 |     ? `${internal.runtimeEnvironment.windSpeedMps}:${internal.runtimeEnvironment.windFromDeg}:${internal.runtimeEnvironment.overrideActive ? 1 : 0}`
 732 |     : "scenario-default";
 733 |   return deterministicHash(
 734 |     `${internal.tick}:${internal.simulatedMinutes}:${burnedSig}:${burningSig}:${ignitedSig}:${round2(fuelSum)}:${round2(suppSum)}:${internal.totalSpotFires}:${round2(internal.totalResourceConsumed)}:${internal.rngController.getState()}:${envSig}:${unitSig}`,
 735 |   );
 736 | }
 737 | 
 738 | export function transitionUnitState(
 739 |   internal: SimulationStateInternal,
 740 |   unit: FireUnit,
 741 |   nextState: UnitState,
 742 |   reason: string,
 743 | ) {
 744 |   if (unit.failed && nextState !== UnitState.UNAVAILABLE) {
 745 |     // Hard invariant: permanently failed units can never transition back to operational states
 746 |     return;
 747 |   }
 748 |   if (unit.state === nextState) return;
 749 |   const prev = unit.state;
 750 |   unit.state = nextState;
 751 |   unit.lastStateChangeMin = internal.simulatedMinutes;
 752 |   unit.lastReason = reason;
 753 |   internal.unitHistory.push({
 754 |     tick: internal.tick,
 755 |     simulatedMinutes: internal.simulatedMinutes,
 756 |     unitId: unit.unitId,
 757 |     previousState: prev,
 758 |     newState: nextState,
 759 |     position: { ...unit.position },
 760 |     remainingCapacity: round2(unit.remainingCapacity),
 761 |     assignmentId: unit.currentAssignmentId,
 762 |     reason,
 763 |   });
 764 | }
 765 | 
 766 | export function initSimulationState(
 767 |   dataset: DatasetVersion,
 768 |   scenario: ScenarioConfig,
 769 |   enableRuntimeEnvironment = false,
 770 | ): SimulationStateInternal {
 771 |   const rngController = createForkableRng(scenario.randomSeed);
 772 |   const rng = () => rngController.next();
 773 |   const fireStates = new Uint8Array(TOTAL_CELLS);
 774 |   const ignitionTimeMin = new Float32Array(TOTAL_CELLS);
 775 |   ignitionTimeMin.fill(-1);
 776 |   const intensities = new Float32Array(TOTAL_CELLS);
 777 |   const remainingFuel = new Float32Array(TOTAL_CELLS);
 778 |   const fuelMoisture = new Float32Array(TOTAL_CELLS);
 779 |   const suppressionEffect = new Float32Array(TOTAL_CELLS);
 780 |   const spreadAccum = new Float32Array(TOTAL_CELLS);
 781 |   const crownState = new Uint8Array(TOTAL_CELLS);
 782 |   const smolderHeat = new Float32Array(TOTAL_CELLS);
 783 |   const retardantLevel = new Float32Array(TOTAL_CELLS);
 784 | 
 785 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 786 |     remainingFuel[i] = dataset.burnableMask[i] === 1 ? dataset.fuelLoad[i] : 0;
 787 |     fuelMoisture[i] = dataset.fuelMoisture[i];
 788 |     fireStates[i] =
 789 |       dataset.burnableMask[i] === 1 ? FIRE_STATE_TO_CODE.UNBURNED : FIRE_STATE_TO_CODE.NON_BURNABLE;
 790 |   }
 791 | 
 792 |   // Apply initial ignitions (only on valid burnable cells)
 793 |   for (const ig of scenario.ignitionCells) {
 794 |     if (!inBounds(ig.row, ig.col)) continue;
 795 |     const idx = cellIndex(ig.row, ig.col);
 796 |     if (dataset.burnableMask[idx] === 1) {
 797 |       fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
 798 |       ignitionTimeMin[idx] = 0;
 799 |       intensities[idx] = Math.round(FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.032);
 800 |       crownState[idx] = CROWN_STATE.SURFACE;
 801 |       smolderHeat[idx] = 1.0;
 802 |     }
 803 |   }
 804 | 
 805 |   const units: FireUnit[] =
 806 |     scenario.strategyId === "NO_INTERVENTION"
 807 |       ? []
 808 |       : scenario.units.map((u) => ({
 809 |           unitId: u.unitId,
 810 |           callsign: u.callsign,
 811 |           position: { row: clamp(u.startRow, 0, GRID_HEIGHT - 1), col: clamp(u.startCol, 0, GRID_WIDTH - 1) },
 812 |           movementSpeedMPerMin: u.movementSpeedMPerMin,
 813 |           movementProfile: u.movementProfile,
 814 |           operationalCapacity: u.operationalCapacity,
 815 |           remainingCapacity: u.operationalCapacity,
 816 |           suppressionRate: u.suppressionRate,
 817 |           cooldownPolicyMin: u.cooldownMin,
 818 |           currentAssignmentId: null,
 819 |           targetCoord: null,
 820 |           route: [],
 821 |           routeIndex: 0,
 822 |           state: UnitState.IDLE,
 823 |           cooldownRemainingMin: 0,
 824 |           totalTravelM: 0,
 825 |           activeMinutes: 0,
 826 |           cellsSuppressed: 0,
 827 |           lastStateChangeMin: 0,
 828 |           lastReason: "Initial staging position",
 829 |         }));
 830 | 
 831 |   return {
 832 |     tick: 0,
 833 |     simulatedMinutes: 0,
 834 |     fireStates,
 835 |     ignitionTimeMin,
 836 |     intensities,
 837 |     remainingFuel,
 838 |     fuelMoisture,
 839 |     suppressionEffect,
 840 |     spreadAccum,
 841 |     crownState,
 842 |     smolderHeat,
 843 |     retardantLevel,
 844 |     spottingEvents: [],
 845 |     totalSpotFires: 0,
 846 |     units,
 847 |     assignments: [],
 848 |     unitHistory: [],
 849 |     assignmentSeq: 0,
 850 |     totalResourceConsumed: 0,
 851 |     totalFuelConsumedKgM2: 0,
 852 |     peakIntensityKwM: Math.max(...Array.from(intensities), 0),
 853 |     peakBurningCells: scenario.ignitionCells.length,
 854 |     containmentTimeMin: null,
 855 |     rngSeed: scenario.randomSeed,
 856 |     rngController,
 857 |     rng,
 858 |     runtimeEnvironment: enableRuntimeEnvironment ? createRuntimeEnvironment(scenario) : undefined,
 859 |   };
 860 | }
 861 | 
 862 | export function buildSnapshot(
 863 |   dataset: DatasetVersion,
 864 |   scenario: ScenarioConfig,
 865 |   internal: SimulationStateInternal,
 866 | ): TickSnapshot {
 867 |   const env = internal.runtimeEnvironment;
 868 |   const wind = env
 869 |     ? getEffectiveWindFromEnv(env, internal.simulatedMinutes)
 870 |     : getEffectiveWind(scenario, internal.simulatedMinutes);
 871 |   let unburnedCells = 0;
 872 |   let ignitedCells = 0;
 873 |   let burningCells = 0;
 874 |   let burnedCells = 0;
 875 |   let suppressedCells = 0;
 876 |   let activeFireFrontCells = 0;
 877 |   let peakIntensity = 0;
 878 |   let sumIntensity = 0;
 879 |   let crownCells = 0;
 880 |   let torchingCells = 0;
 881 |   let maxFlameLengthM = 0;
 882 |   let totalRadiativePowerMw = 0;
 883 |   let sumFineMoisture = 0;
 884 |   let burnableCount = 0;
 885 | 
 886 |   const fireStatesArr = new Array<number>(TOTAL_CELLS);
 887 |   const intensitiesArr = new Array<number>(TOTAL_CELLS);
 888 |   const fuelArr = new Array<number>(TOTAL_CELLS);
 889 |   const suppArr = new Array<number>(TOTAL_CELLS);
 890 |   const crownArr = new Array<number>(TOTAL_CELLS);
 891 |   const smolderArr = new Array<number>(TOTAL_CELLS);
 892 |   const retardantArr = new Array<number>(TOTAL_CELLS);
 893 |   const flameArr = new Array<number>(TOTAL_CELLS);
 894 | 
 895 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 896 |     const st = internal.fireStates[i];
 897 |     fireStatesArr[i] = st;
 898 |     intensitiesArr[i] = Math.round(internal.intensities[i]);
 899 |     fuelArr[i] = round2(internal.remainingFuel[i]);
 900 |     suppArr[i] = Math.round(internal.suppressionEffect[i] * 100);
 901 |     crownArr[i] = internal.crownState[i];
 902 |     smolderArr[i] = Math.round(internal.smolderHeat[i] * 100);
 903 |     retardantArr[i] = Math.round(internal.retardantLevel[i] * 100);
 904 |     const fl =
 905 |       st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED
 906 |         ? computeFlameLengthFromIntensity(internal.intensities[i])
 907 |         : 0;
 908 |     flameArr[i] = Math.round(fl * 10) / 10;
 909 |     if (fl > maxFlameLengthM) maxFlameLengthM = fl;
 910 | 
 911 |     if (dataset.burnableMask[i] === 1) {
 912 |       sumFineMoisture += internal.fuelMoisture[i];
 913 |       burnableCount++;
 914 |     }
 915 |     if (internal.suppressionEffect[i] > 0.08) suppressedCells++;
 916 | 
 917 |     if (st === FIRE_STATE_TO_CODE.UNBURNED) unburnedCells++;
 918 |     else if (st === FIRE_STATE_TO_CODE.IGNITED) {
 919 |       ignitedCells++;
 920 |       sumIntensity += internal.intensities[i];
 921 |       totalRadiativePowerMw += (internal.intensities[i] * 100) / 1000;
 922 |       if (internal.intensities[i] > peakIntensity) peakIntensity = internal.intensities[i];
 923 |     } else if (st === FIRE_STATE_TO_CODE.BURNING) {
 924 |       burningCells++;
 925 |       sumIntensity += internal.intensities[i];
 926 |       totalRadiativePowerMw += (internal.intensities[i] * 100) / 1000;
 927 |       if (internal.crownState[i] === CROWN_STATE.ACTIVE_CROWN) crownCells++;
 928 |       else if (internal.crownState[i] === CROWN_STATE.PASSIVE_TORCHING) torchingCells++;
 929 |       if (internal.intensities[i] > peakIntensity) peakIntensity = internal.intensities[i];
 930 |       const r = Math.floor(i / GRID_WIDTH);
 931 |       const c = i % GRID_WIDTH;
 932 |       for (const n of NEIGHBOURS_8) {
 933 |         const nr = r + n.dr;
 934 |         const nc = c + n.dc;
 935 |         if (inBounds(nr, nc) && internal.fireStates[cellIndex(nr, nc)] === FIRE_STATE_TO_CODE.UNBURNED) {
 936 |           activeFireFrontCells++;
 937 |           break;
 938 |         }
 939 |       }
 940 |     } else if (st === FIRE_STATE_TO_CODE.BURNED) {
 941 |       burnedCells++;
 942 |     }
 943 |   }
 944 | 
 945 |   const totalBurnedAreaCells = burnedCells + burningCells + ignitedCells;
 946 |   const activeUnits = internal.units.filter(
 947 |     (u) =>
 948 |       !u.failed &&
 949 |       (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
 950 |   ).length;
 951 |   const availableUnits = internal.units.filter(
 952 |     (u) => !u.failed && u.state === UnitState.IDLE && u.remainingCapacity > 0 && u.cooldownRemainingMin <= 0,
 953 |   ).length;
 954 |   const totalTravelM = round2(internal.units.reduce((acc, u) => acc + u.totalTravelM, 0));
 955 |   const assetExposureScore = computeAssetExposure(dataset, internal.fireStates);
 956 | 
 957 |   const arrivalTimeMin = computePredictedArrivalTimes(
 958 |     dataset,
 959 |     internal.fireStates,
 960 |     internal.simulatedMinutes,
 961 |     wind.speedMps,
 962 |     wind.toDeg,
 963 |     scenario,
 964 |     internal.suppressionEffect,
 965 |     internal.fuelMoisture,
 966 |     env,
 967 |   );
 968 | 
 969 |   const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
 970 |   const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
 971 |   const vpdKpa = round2(computeVpdKpa(temperatureC, relativeHumidityPct));
 972 |   const lengthToBreadthRatio = computeEllipticalLengthToBreadth(
 973 |     computeMidflameWindMps(wind.speedMps, 4, 30),
 974 |   );
 975 |   const plumeTopM = computePlumeTopHeightM({
 976 |     totalRadiativePowerMw,
 977 |     windSpeedMps: wind.speedMps,
 978 |     temperatureC,
 979 |     crownCellCount: crownCells + Math.round(torchingCells * 0.4),
 980 |   });
 981 | 
 982 |   const stateHash = deterministicHash(
 983 |     `${internal.tick}:${burnedCells}:${burningCells}:${ignitedCells}:${crownCells}:${internal.totalSpotFires}:${totalTravelM}:${round2(internal.totalResourceConsumed)}`,
 984 |   );
 985 | 
 986 |   const summary: TickSnapshotSummary = {
 987 |     tick: internal.tick,
 988 |     simulatedMinutes: internal.simulatedMinutes,
 989 |     unburnedCells,
 990 |     ignitedCells,
 991 |     burningCells,
 992 |     burnedCells: totalBurnedAreaCells,
 993 |     suppressedCells,
 994 |     burnedHectares: totalBurnedAreaCells * CELL_AREA_HA,
 995 |     activeFireFrontCells,
 996 |     peakIntensityKwM: Math.round(peakIntensity),
 997 |     avgIntensityKwM: burningCells + ignitedCells > 0 ? Math.round(sumIntensity / (burningCells + ignitedCells)) : 0,
 998 |     totalFuelConsumedKgM2: round2(internal.totalFuelConsumedKgM2),
 999 |     resourceConsumed: round2(internal.totalResourceConsumed),
1000 |     totalTravelM,
1001 |     activeUnits,
1002 |     availableUnits,
1003 |     windSpeedMps: wind.speedMps,
1004 |     windFromDeg: wind.fromDeg,
1005 |     assetExposureScore,
1006 |     stateHash,
1007 |     crownCells,
1008 |     torchingCells,
1009 |     spotFireCount: internal.totalSpotFires,
1010 |     maxFlameLengthM: round2(maxFlameLengthM),
1011 |     totalFrpMw: round2(totalRadiativePowerMw),
1012 |     vpdKpa,
1013 |     lengthToBreadthRatio,
1014 |     plumeTopM,
1015 |     avgFineFuelMoisturePct:
1016 |       burnableCount > 0 ? round2((sumFineMoisture / burnableCount) * 100) : 0,
1017 |   };
1018 | 
1019 |   return {
1020 |     tick: internal.tick,
1021 |     simulatedMinutes: internal.simulatedMinutes,
1022 |     fireStates: fireStatesArr,
1023 |     intensities: intensitiesArr,
1024 |     remainingFuel: fuelArr,
1025 |     suppressionEffect: suppArr,
1026 |     arrivalTimeMin,
1027 |     crownState: crownArr,
1028 |     smolderHeat: smolderArr,
1029 |     retardantLevel: retardantArr,
1030 |     flameLengthM: flameArr,
1031 |     spottingEvents: internal.spottingEvents.map((e) => ({
1032 |       ...e,
1033 |       from: { ...e.from },
1034 |       to: { ...e.to },
1035 |     })),
1036 |     units: internal.units.map((u) => ({
1037 |       ...u,
1038 |       position: { ...u.position },
1039 |       targetCoord: u.targetCoord ? { ...u.targetCoord } : null,
1040 |       route: u.route.map((p) => ({ ...p })),
1041 |     })),
1042 |     summary,
1043 |   };
1044 | }
1045 | 
1046 | // Execute exactly one 10-minute deterministic simulation tick
1047 | export function stepSimulationTick(
1048 |   dataset: DatasetVersion,
1049 |   scenario: ScenarioConfig,
1050 |   internal: SimulationStateInternal,
1051 |   physicsOptions?: PhysicsOptions,
1052 | ): TickSnapshot {
1053 |   const opts = { ...DEFAULT_PHYSICS_OPTIONS, ...physicsOptions };
1054 |   const dt = TICK_MINUTES;
1055 |   const env = internal.runtimeEnvironment;
1056 |   const wind = env
1057 |     ? getEffectiveWindFromEnv(env, internal.simulatedMinutes)
1058 |     : getEffectiveWind(scenario, internal.simulatedMinutes);
1059 |   const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
1060 |   const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
1061 |   const precipitationMmPerHr = env?.precipitationMmPerHr ?? scenario.weather.precipitationMmPerHr;
1062 | 
1063 |   // 0. Dynamic fine-fuel equilibrium moisture & rain soaking update
1064 |   if (opts.enableDynamicMoisture) {
1065 |     for (let i = 0; i < TOTAL_CELLS; i++) {
1066 |       if (dataset.burnableMask[i] !== 1) continue;
1067 |       if (internal.fireStates[i] !== FIRE_STATE_TO_CODE.UNBURNED) continue;
1068 |       const targetMoisture = computeDynamicCellMoisture({
1069 |         baseMoisture: dataset.fuelMoisture[i],
1070 |         moistureMultiplier: scenario.fuelMoistureMultiplier,
1071 |         temperatureC,
1072 |         relativeHumidityPct,
1073 |         precipitationMmPerHr,
1074 |         aspectDeg: dataset.aspectDeg[i],
1075 |         canopyCoverPct: dataset.canopyCoverPct?.[i] ?? 35,
1076 |         simulatedMinutes: internal.simulatedMinutes,
1077 |       });
1078 |       // Gradual 1-hour timelag response (10 min / 60 min ≈ 0.22 blend rate)
1079 |       const alpha = precipitationMmPerHr > 0 ? 0.38 : 0.16;
1080 |       internal.fuelMoisture[i] = clamp(
1081 |         internal.fuelMoisture[i] * (1 - alpha) + targetMoisture * alpha,
1082 |         0.03,
1083 |         0.98,
1084 |       );
1085 |     }
1086 |   }
1087 | 
1088 |   // 1. Identify currently burning cells & accumulate Huygens elliptical spread progress
1089 |   //    (max incoming vector + 0.22 secondary flank flux prevents square-diamond artifacts).
1090 |   const maxProgress = new Float32Array(TOTAL_CELLS);
1091 |   const sumProgress = new Float32Array(TOTAL_CELLS);
1092 |   const touchedTargets: number[] = [];
1093 |   const touchedMark = new Uint8Array(TOTAL_CELLS);
1094 | 
1095 |   for (let r = 0; r < GRID_HEIGHT; r++) {
1096 |     for (let c = 0; c < GRID_WIDTH; c++) {
1097 |       const idx = cellIndex(r, c);
1098 |       if (internal.fireStates[idx] !== FIRE_STATE_TO_CODE.BURNING) continue;
1099 | 
1100 |       for (const n of NEIGHBOURS_8) {
1101 |         const nr = r + n.dr;
1102 |         const nc = c + n.dc;
1103 |         if (!inBounds(nr, nc)) continue;
1104 |         const nIdx = cellIndex(nr, nc);
1105 |         if (internal.fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED) continue;
1106 |         if (dataset.burnableMask[nIdx] !== 1) continue;
1107 | 
1108 |         const ros = computeDirectionalRosMPerMin({
1109 |           dataset,
1110 |           fromRow: r,
1111 |           fromCol: c,
1112 |           toRow: nr,
1113 |           toCol: nc,
1114 |           dirDeg: n.dirDeg,
1115 |           windSpeedMps: wind.speedMps,
1116 |           windToDeg: wind.toDeg,
1117 |           moistureMultiplier: scenario.fuelMoistureMultiplier,
1118 |           temperatureC,
1119 |           relativeHumidityPct,
1120 |           precipitationMmPerHr,
1121 |           suppressionAtSource: internal.suppressionEffect[idx],
1122 |           suppressionAtTarget: internal.suppressionEffect[nIdx],
1123 |           fuelMoistureAtTarget: internal.fuelMoisture[nIdx],
1124 |           sourceCrownState: opts.enableCrownFire ? internal.crownState[idx] : CROWN_STATE.SURFACE,
1125 |           simulatedMinutes: internal.simulatedMinutes,
1126 |           enableDynamicMoisture: opts.enableDynamicMoisture,
1127 |         });
1128 | 
1129 |         // Deterministic micro-perturbation (small, reproducible via seeded PRNG)
1130 |         const noise = 0.94 + internal.rng() * 0.12;
1131 |         const progressDelta = (ros * noise * dt) / n.distM;
1132 |         if (progressDelta <= 0) continue;
1133 |         if (touchedMark[nIdx] === 0) {
1134 |           touchedMark[nIdx] = 1;
1135 |           touchedTargets.push(nIdx);
1136 |         }
1137 |         sumProgress[nIdx] += progressDelta;
1138 |         if (progressDelta > maxProgress[nIdx]) maxProgress[nIdx] = progressDelta;
1139 |       }
1140 |     }
1141 |   }
1142 | 
1143 |   const nextIgnitions: number[] = [];
1144 |   for (const nIdx of touchedTargets) {
1145 |     const secondary = Math.max(0, sumProgress[nIdx] - maxProgress[nIdx]);
1146 |     internal.spreadAccum[nIdx] += maxProgress[nIdx] + secondary * 0.22;
1147 |     if (internal.spreadAccum[nIdx] >= 1.0) {
1148 |       nextIgnitions.push(nIdx);
1149 |     }
1150 |   }
1151 | 
1152 |   // 1b. Deterministic windborne ember spotting (Albini 1979 / Schroeder 1969)
1153 |   const nextTickMinutes = internal.simulatedMinutes + dt;
1154 |   const newSpots = opts.enableSpotting
1155 |     ? sampleSpottingEvents({
1156 |         dataset,
1157 |         fireStates: internal.fireStates,
1158 |         intensities: internal.intensities,
1159 |         crownState: internal.crownState,
1160 |         fuelMoisture: internal.fuelMoisture,
1161 |         windSpeedMps: wind.speedMps,
1162 |         windToDeg: wind.toDeg,
1163 |         temperatureC,
1164 |         tick: internal.tick + 1,
1165 |         simulatedMinutes: nextTickMinutes,
1166 |         burningCode: FIRE_STATE_TO_CODE.BURNING,
1167 |         unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
1168 |         rng: internal.rng,
1169 |       })
1170 |     : [];
1171 |   for (const sp of newSpots) {
1172 |     const spIdx = cellIndex(sp.to.row, sp.to.col);
1173 |     nextIgnitions.push(spIdx);
1174 |     internal.spottingEvents.push(sp);
1175 |     internal.totalSpotFires += 1;
1176 |   }
1177 |   if (internal.spottingEvents.length > 48) {
1178 |     internal.spottingEvents.splice(0, internal.spottingEvents.length - 48);
1179 |   }
1180 | 
1181 |   // 2. Apply valid state transitions: UNBURNED -> IGNITED
1182 |   for (const idx of nextIgnitions) {
1183 |     if (dataset.burnableMask[idx] !== 1) continue;
1184 |     const prev = CODE_TO_FIRE_STATE[internal.fireStates[idx]];
1185 |     if (prev === FireState.UNBURNED && isValidFireTransition(prev, FireState.IGNITED)) {
1186 |       internal.fireStates[idx] = FIRE_STATE_TO_CODE.IGNITED;
1187 |       internal.ignitionTimeMin[idx] = nextTickMinutes;
1188 |       internal.intensities[idx] = Math.round(
1189 |         FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.018 * (1 - internal.suppressionEffect[idx] * 0.6),
1190 |       );
1191 |       internal.crownState[idx] = CROWN_STATE.SURFACE;
1192 |       internal.smolderHeat[idx] = 0.82;
1193 |     }
1194 |   }
1195 | 
1196 |   // 3. Advance IGNITED -> BURNING, update Van Wagner crown regime, consume fuel, cool residual heat
1197 |   for (let i = 0; i < TOTAL_CELLS; i++) {
1198 |     const st = internal.fireStates[i];
1199 |     if (st === FIRE_STATE_TO_CODE.IGNITED && internal.ignitionTimeMin[i] < nextTickMinutes) {
1200 |       internal.fireStates[i] = FIRE_STATE_TO_CODE.BURNING;
1201 |     }
1202 | 
1203 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) {
1204 |       const veg = dataset.vegetation[i];
1205 |       const fuel = FUEL_MODELS[veg];
1206 |       const burnRate = (0.14 + fuel.baseRosMPerMin * 0.025) * (1 + wind.speedMps * 0.028);
1207 |       const rainDamp = precipitationMmPerHr > 0 ? clamp(1 - precipitationMmPerHr * 0.045, 0.25, 1.0) : 1.0;
1208 |       const consumed = Math.min(internal.remainingFuel[i], burnRate * (1 - internal.suppressionEffect[i] * 0.35));
1209 |       internal.remainingFuel[i] = Math.max(0, internal.remainingFuel[i] - consumed);
1210 |       internal.totalFuelConsumedKgM2 += consumed;
1211 | 
1212 |       const fuelRatio = fuel.fuelLoadKgPerM2 > 0 ? internal.remainingFuel[i] / fuel.fuelLoadKgPerM2 : 0;
1213 |       const effWindFactor = 0.72 + Math.pow(wind.speedMps / 6.5, 1.35) * 1.15;
1214 |       const rhDryFactor = clamp(1.38 - relativeHumidityPct * 0.011, 0.55, 1.32);
1215 |       const slopeBoost = 1 + clamp(dataset.slopeDeg[i] / 42, 0, 0.65);
1216 |       const baseInt =
1217 |         ((fuel.heatContentKjPerKg * consumed) / (dt * 1.45)) *
1218 |         effWindFactor *
1219 |         rhDryFactor *
1220 |         slopeBoost *
1221 |         rainDamp;
1222 |       const surfaceInt = clamp(baseInt * (1 - internal.suppressionEffect[i] * 0.72) * (0.45 + 0.55 * fuelRatio), 0, 6200);
1223 | 
1224 |       const estRos = fuel.baseRosMPerMin * (1 + wind.speedMps * 0.16) * rainDamp * (1 - internal.suppressionEffect[i] * 0.65);
1225 |       const cState = opts.enableCrownFire
1226 |         ? classifyCrownFireRegime({
1227 |             veg,
1228 |             surfaceIntensityKwM: surfaceInt,
1229 |             effectiveRosMPerMin: estRos,
1230 |             canopyCoverPct: dataset.canopyCoverPct?.[i] ?? 35,
1231 |           })
1232 |         : CROWN_STATE.SURFACE;
1233 |       internal.crownState[i] = cState;
1234 |       const crownIntBoost =
1235 |         cState === CROWN_STATE.ACTIVE_CROWN ? 1.32 : cState === CROWN_STATE.PASSIVE_TORCHING ? 1.14 : 1.0;
1236 | 
1237 |       internal.intensities[i] = Math.max(0, clamp(surfaceInt * crownIntBoost, 0, 6800));
1238 |       internal.smolderHeat[i] = 1.0;
1239 |       if (internal.intensities[i] > internal.peakIntensityKwM) {
1240 |         internal.peakIntensityKwM = internal.intensities[i];
1241 |       }
1242 | 
1243 |       // Transition to BURNED if fuel exhausted or fully suppressed below extinction threshold
1244 |       if (internal.remainingFuel[i] <= 0.02 || internal.suppressionEffect[i] >= 0.92) {
1245 |         internal.fireStates[i] = FIRE_STATE_TO_CODE.BURNED;
1246 |         internal.intensities[i] = 0;
1247 |         internal.crownState[i] = CROWN_STATE.NONE;
1248 |         internal.smolderHeat[i] = internal.suppressionEffect[i] >= 0.92 ? 0.25 : 0.92;
1249 |       }
1250 |     } else if (st === FIRE_STATE_TO_CODE.BURNED && internal.smolderHeat[i] > 0.01) {
1251 |       // Exponential glowing charcoal cooling (rain cools faster)
1252 |       const coolRate = precipitationMmPerHr > 0 ? 0.6 : 0.84;
1253 |       internal.smolderHeat[i] = internal.smolderHeat[i] * coolRate;
1254 |       if (internal.smolderHeat[i] < 0.02) internal.smolderHeat[i] = 0;
1255 |     }
1256 | 
1257 |     // Subtle aerial retardant weathering only affects visual layer (suppressionEffect stays invariant-safe)
1258 |     if (internal.retardantLevel[i] > 0.01 && precipitationMmPerHr > 0) {
1259 |       internal.retardantLevel[i] = Math.max(0, internal.retardantLevel[i] - precipitationMmPerHr * 0.02);
1260 |     }
1261 |   }
1262 | 
1263 |   // 4. Advance simulation clock by exactly 10 minutes
1264 |   internal.tick += 1;
1265 |   internal.simulatedMinutes = nextTickMinutes;
1266 | 
1267 |   // 5. Coordinate virtual firefighting units (strictly deterministic, respecting capacity & cooldown)
1268 |   if (scenario.strategyId !== "NO_INTERVENTION" && internal.units.length > 0) {
1269 |     coordinateTacticalUnits(dataset, scenario, internal, dt);
1270 |   }
1271 | 
1272 |   // 6. Track containment & peak burning metrics
1273 |   let activeBurning = 0;
1274 |   for (let i = 0; i < TOTAL_CELLS; i++) {
1275 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
1276 |       activeBurning++;
1277 |     }
1278 |   }
1279 |   if (activeBurning > internal.peakBurningCells) {
1280 |     internal.peakBurningCells = activeBurning;
1281 |   }
1282 |   if (activeBurning === 0 && internal.containmentTimeMin === null) {
1283 |     internal.containmentTimeMin = internal.simulatedMinutes;
1284 |   }
1285 | 
1286 |   return buildSnapshot(dataset, scenario, internal);
1287 | }
1288 | 
1289 | function coordinateTacticalUnits(
1290 |   dataset: DatasetVersion,
1291 |   scenario: ScenarioConfig,
1292 |   internal: SimulationStateInternal,
1293 |   dt: number,
1294 | ) {
1295 |   // Update cooldown timers first (permanently failed units NEVER recover)
1296 |   for (const unit of internal.units) {
1297 |     if (unit.failed || unit.state === UnitState.UNAVAILABLE) continue;
1298 |     if (unit.state === UnitState.COOLDOWN) {
1299 |       unit.cooldownRemainingMin = Math.max(0, unit.cooldownRemainingMin - dt);
1300 |       if (unit.cooldownRemainingMin <= 0) {
1301 |         if (unit.remainingCapacity <= 0.5) {
1302 |           transitionUnitState(internal, unit, UnitState.UNAVAILABLE, "Operational capacity depleted");
1303 |         } else {
1304 |           transitionUnitState(internal, unit, UnitState.IDLE, "Cooldown completed; unit ready");
1305 |         }
1306 |       }
1307 |     }
1308 |   }
1309 | 
1310 |   // Determine available units and enforce reserve policy (strictly exclude failed/unavailable/cooldown)
1311 |   const idleUnits = internal.units.filter(
1312 |     (u) => !u.failed && u.state === UnitState.IDLE && u.remainingCapacity > 0.5 && u.cooldownRemainingMin <= 0,
1313 |   );
1314 |   const burningNow = collectFireFrontCells(dataset, internal.fireStates, internal.intensities);
1315 |   const avoidBurningSet = new Set<number>();
1316 |   for (let i = 0; i < TOTAL_CELLS; i++) {
1317 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) avoidBurningSet.add(i);
1318 |   }
1319 | 
1320 |   // Reserve policy: only hold reserve during early/moderate fires in L2/L3 strategies
1321 |   const shouldHoldReserve =
1322 |     (scenario.strategyId === "PRIORITY_WEIGHTED_L2" || scenario.strategyId === "OPTIMISED_L3") &&
1323 |     burningNow.length < 22 &&
1324 |     scenario.reserveUnitCount > 0;
1325 |   const maxActiveDispatch = shouldHoldReserve
1326 |     ? Math.max(1, internal.units.length - scenario.reserveUnitCount)
1327 |     : internal.units.length;
1328 |   const currentlyActive = internal.units.filter(
1329 |     (u) => u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING,
1330 |   ).length;
1331 |   const dispatchBudget = Math.max(0, maxActiveDispatch - currentlyActive);
1332 | 
1333 |   // In OPTIMISED_L3, sort eligible idle units by distance to the active fire centroid so nearest
1334 |   // crews respond immediately and the farthest unit is held in reserve (instead of holding U6!).
1335 |   let orderedIdleUnits = idleUnits;
1336 |   if (scenario.strategyId === "OPTIMISED_L3" && idleUnits.length > 1 && burningNow.length > 0) {
1337 |     let sumR = 0;
1338 |     let sumC = 0;
1339 |     for (const f of burningNow) {
1340 |       sumR += f.coord.row;
1341 |       sumC += f.coord.col;
1342 |     }
1343 |     const cR = sumR / burningNow.length;
1344 |     const cC = sumC / burningNow.length;
1345 |     orderedIdleUnits = [...idleUnits].sort(
1346 |       (a, b) => Math.hypot(a.position.row - cR, a.position.col - cC) - Math.hypot(b.position.row - cR, b.position.col - cC),
1347 |     );
1348 |   }
1349 |   const candidatesToAssign = orderedIdleUnits.slice(0, dispatchBudget);
1350 | 
1351 |   // Geographic wind-toward unit vector for downwind head-fire leverage in L3.
1352 |   const activeWind = internal.runtimeEnvironment
1353 |     ? getEffectiveWindFromEnv(internal.runtimeEnvironment, internal.simulatedMinutes)
1354 |     : getEffectiveWind(scenario, internal.simulatedMinutes);
1355 |   const windRad = (activeWind.fromDeg * Math.PI) / 180;
1356 |   const windTowardX = -Math.sin(windRad); // +col = East
1357 |   const windTowardY = -Math.cos(windRad); // +row = North
1358 |   const computeDownwindLeverage = (coord: GridCoord): number => {
1359 |     let lev = 0;
1360 |     for (const n of NEIGHBOURS_8) {
1361 |       const nr = coord.row + n.dr;
1362 |       const nc = coord.col + n.dc;
1363 |       if (!inBounds(nr, nc)) continue;
1364 |       const nIdx = cellIndex(nr, nc);
1365 |       if (internal.fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED || dataset.burnableMask[nIdx] !== 1) continue;
1366 |       const mag = Math.hypot(n.dc, n.dr);
1367 |       const align = Math.max(0, (n.dc / mag) * windTowardX + (n.dr / mag) * windTowardY);
1368 |       lev += dataset.fuelLoad[nIdx] * (0.2 + 1.4 * align);
1369 |     }
1370 |     return lev;
1371 |   };
1372 | 
1373 |   if (candidatesToAssign.length > 0 && burningNow.length > 0) {
1374 |     // Select top candidate fire-front cells (L3 blends urgency with downwind head-fire leverage).
1375 |     const sortedTargets = [...burningNow].sort((a, b) => {
1376 |       if (scenario.strategyId === "GREEDY_NEAREST") return b.intensity - a.intensity;
1377 |       if (scenario.strategyId === "OPTIMISED_L3") {
1378 |         const scoreA = a.urgency + scenario.objectiveWeights.wA * computeDownwindLeverage(a.coord) * 0.45;
1379 |         const scoreB = b.urgency + scenario.objectiveWeights.wA * computeDownwindLeverage(b.coord) * 0.45;
1380 |         return scoreB - scoreA;
1381 |       }
1382 |       return b.urgency - a.urgency;
1383 |     });
1384 |     const chosenTargets: typeof burningNow = [];
1385 |     for (const t of sortedTargets) {
1386 |       const tooClose = chosenTargets.some(
1387 |         (c) => Math.hypot(c.coord.row - t.coord.row, c.coord.col - t.coord.col) < 2.2,
1388 |       );
1389 |       if (!tooClose || chosenTargets.length < candidatesToAssign.length) {
1390 |         chosenTargets.push(t);
1391 |       }
1392 |       if (chosenTargets.length >= Math.min(10, Math.max(candidatesToAssign.length * 2, 6))) break;
1393 |     }
1394 | 
1395 |     // Build cost matrix (units x targets)
1396 |     const { wA, wT, wD: rawWd, wV } = scenario.objectiveWeights;
1397 |     const wD = rawWd * 120;
1398 |     const costMatrix: number[][] = [];
1399 |     const routeCache = new Map<string, ReturnType<typeof findRouteAStar>>();
1400 | 
1401 |     for (let ui = 0; ui < candidatesToAssign.length; ui++) {
1402 |       const unit = candidatesToAssign[ui];
1403 |       const rowCosts: number[] = [];
1404 |       for (let ti = 0; ti < chosenTargets.length; ti++) {
1405 |         const tgt = chosenTargets[ti];
1406 |         const routeRes = findRouteAStar(
1407 |           dataset,
1408 |           unit.position,
1409 |           tgt.coord,
1410 |           unit.movementProfile,
1411 |           avoidBurningSet,
1412 |         );
1413 |         routeCache.set(`${ui}:${ti}`, routeRes);
1414 |         if (!routeRes.reachable) {
1415 |           rowCosts.push(Infinity);
1416 |           continue;
1417 |         }
1418 |         const etaMin = routeRes.distanceM / Math.max(10, unit.movementSpeedMPerMin);
1419 |         if (scenario.strategyId === "GREEDY_NEAREST") {
1420 |           rowCosts.push(routeRes.distanceM);
1421 |         } else if (scenario.strategyId === "PRIORITY_WEIGHTED_L2") {
1422 |           rowCosts.push(etaMin * 3.5 + routeRes.distanceM * 0.004 * wD - tgt.urgency * 14);
1423 |         } else {
1424 |           // L3 Optimised objective-weighted matching: truly honors wA, wT, wD, wV + downwind head-fire leverage.
1425 |           const suppFit = unit.suppressionRate * 10;
1426 |           const dwLev = computeDownwindLeverage(tgt.coord);
1427 |           rowCosts.push(
1428 |             etaMin * (2.6 + wT * 2.0) +
1429 |               routeRes.distanceM * (0.002 + rawWd * 0.45) +
1430 |               routeRes.weightedCost * 0.004 -
1431 |               tgt.urgency * (10 + wV * 2.8) -
1432 |               wA * dwLev * 3.2 -
1433 |               suppFit,
1434 |           );
1435 |         }
1436 |       }
1437 |       costMatrix.push(rowCosts);
1438 |     }
1439 | 
1440 |     let matchedTargetIdx: number[];
1441 |     if (scenario.strategyId === "OPTIMISED_L3") {
1442 |       matchedTargetIdx = solveMinimumCostMatching(costMatrix);
1443 |     } else {
1444 |       // Greedy selection (L1 nearest or L2 priority-weighted)
1445 |       const usedTargets = new Set<number>();
1446 |       matchedTargetIdx = new Array(candidatesToAssign.length).fill(-1);
1447 |       for (let ui = 0; ui < candidatesToAssign.length; ui++) {
1448 |         let bestT = -1;
1449 |         let bestC = Infinity;
1450 |         for (let ti = 0; ti < chosenTargets.length; ti++) {
1451 |           if (usedTargets.has(ti)) continue;
1452 |           if (costMatrix[ui][ti] < bestC) {
1453 |             bestC = costMatrix[ui][ti];
1454 |             bestT = ti;
1455 |           }
1456 |         }
1457 |         if (bestT !== -1) {
1458 |           usedTargets.add(bestT);
1459 |           matchedTargetIdx[ui] = bestT;
1460 |         }
1461 |       }
1462 |     }
1463 | 
1464 |     for (let ui = 0; ui < candidatesToAssign.length; ui++) {
1465 |       const ti = matchedTargetIdx[ui];
1466 |       if (ti === -1) continue;
1467 |       const unit = candidatesToAssign[ui];
1468 |       const tgt = chosenTargets[ti];
1469 |       const routeRes = routeCache.get(`${ui}:${ti}`);
1470 |       if (!routeRes || !routeRes.reachable) continue;
1471 | 
1472 |       internal.assignmentSeq += 1;
1473 |       const assignmentId = `ASN-${String(internal.assignmentSeq).padStart(4, "0")}`;
1474 |       const etaMin = round2(routeRes.distanceM / Math.max(10, unit.movementSpeedMPerMin));
1475 |       const reason =
1476 |         scenario.strategyId === "GREEDY_NEAREST"
1477 |           ? `Nearest burning cell (${Math.round(routeRes.distanceM)} m route)`
1478 |           : `Urgency ${tgt.urgency.toFixed(2)}, ETA ${etaMin.toFixed(1)} min, cost ${costMatrix[ui][ti].toFixed(1)}`;
1479 | 
1480 |       unit.currentAssignmentId = assignmentId;
1481 |       unit.targetCoord = { ...tgt.coord };
1482 |       unit.route = routeRes.route;
1483 |       unit.routeIndex = 0;
1484 | 
1485 |       internal.assignments.push({
1486 |         assignmentId,
1487 |         tick: internal.tick,
1488 |         simulatedMinutes: internal.simulatedMinutes,
1489 |         unitId: unit.unitId,
1490 |         target: { ...tgt.coord },
1491 |         urgencyScore: tgt.urgency,
1492 |         estimatedArrivalMin: etaMin,
1493 |         routeDistanceM: routeRes.distanceM,
1494 |         costMatrixScore: round2(costMatrix[ui][ti]),
1495 |         strategyId: scenario.strategyId,
1496 |         reason,
1497 |       });
1498 | 
1499 |       transitionUnitState(internal, unit, UnitState.ASSIGNED, reason);
1500 |     }
1501 |   }
1502 | 
1503 |   // Simulate movement and suppression for each unit (hard guard: failed/unavailable units never act)
1504 |   for (const unit of internal.units) {
1505 |     if (unit.failed || unit.state === UnitState.UNAVAILABLE) continue;
1506 |     if (unit.state === UnitState.ASSIGNED) {
1507 |       transitionUnitState(internal, unit, UnitState.MOVING, "En route to assigned target");
1508 |     }
1509 | 
1510 |     if (unit.state === UnitState.MOVING) {
1511 |       unit.activeMinutes += dt;
1512 |       const maxMoveM = unit.movementSpeedMPerMin * dt;
1513 |       let movedM = 0;
1514 |       let arrived = false;
1515 | 
1516 |       while (unit.routeIndex + 1 < unit.route.length) {
1517 |         const curr = unit.route[unit.routeIndex];
1518 |         const next = unit.route[unit.routeIndex + 1];
1519 |         const dr = Math.abs(next.row - curr.row);
1520 |         const dc = Math.abs(next.col - curr.col);
1521 |         const stepDistM = dr > 0 && dc > 0 ? DIAGONAL_DIST_M : 100;
1522 |         if (movedM + stepDistM <= maxMoveM || movedM === 0) {
1523 |           movedM += stepDistM;
1524 |           unit.routeIndex++;
1525 |           unit.position = { ...next };
1526 |         } else {
1527 |           break;
1528 |         }
1529 |       }
1530 | 
1531 |       if (unit.routeIndex >= unit.route.length - 1) {
1532 |         arrived = true;
1533 |       }
1534 |       unit.totalTravelM = round2(unit.totalTravelM + movedM);
1535 | 
1536 |       if (arrived) {
1537 |         transitionUnitState(internal, unit, UnitState.SUPPRESSING, "Arrived at fire front; applying suppression");
1538 |       }
1539 |     }
1540 | 
1541 |     if (unit.state === UnitState.SUPPRESSING) {
1542 |       unit.activeMinutes += dt;
1543 |       const center = unit.position;
1544 |       const radius = unit.movementProfile === "AERIAL" ? 2 : 1;
1545 |       const resourceCost = Math.min(unit.remainingCapacity, unit.suppressionRate * 16);
1546 | 
1547 |       if (resourceCost <= 0.1) {
1548 |         unit.currentAssignmentId = null;
1549 |         unit.targetCoord = null;
1550 |         unit.route = [];
1551 |         transitionUnitState(internal, unit, UnitState.UNAVAILABLE, "Resource capacity exhausted");
1552 |         continue;
1553 |       }
1554 | 
1555 |       let suppressedAny = false;
1556 |       for (let dr = -radius; dr <= radius; dr++) {
1557 |         for (let dc = -radius; dc <= radius; dc++) {
1558 |           const rr = center.row + dr;
1559 |           const cc = center.col + dc;
1560 |           if (!inBounds(rr, cc)) continue;
1561 |           const dist = Math.hypot(dr, dc);
1562 |           if (dist > radius + 0.1) continue;
1563 |           const idx = cellIndex(rr, cc);
1564 |           if (dataset.burnableMask[idx] !== 1) continue;
1565 | 
1566 |           const st = internal.fireStates[idx];
1567 |           if (
1568 |             st === FIRE_STATE_TO_CODE.BURNING ||
1569 |             st === FIRE_STATE_TO_CODE.IGNITED ||
1570 |             st === FIRE_STATE_TO_CODE.UNBURNED
1571 |           ) {
1572 |             const eff = unit.suppressionRate * (1 - dist / (radius + 1.4));
1573 |             const prev = internal.suppressionEffect[idx];
1574 |             internal.suppressionEffect[idx] = clamp(prev + eff, 0, 0.96);
1575 |             if (unit.movementProfile === "AERIAL") {
1576 |               internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + eff * 1.15, 0, 1.0);
1577 |             } else {
1578 |               internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + eff * 0.3, 0, 0.65);
1579 |             }
1580 |             if (st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED) {
1581 |               internal.intensities[idx] *= 1 - eff * 0.65;
1582 |               if (internal.suppressionEffect[idx] >= 0.88) {
1583 |                 internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
1584 |                 internal.intensities[idx] = 0;
1585 |                 internal.crownState[idx] = CROWN_STATE.NONE;
1586 |                 internal.smolderHeat[idx] = 0.25;
1587 |               }
1588 |             }
1589 |             if (internal.suppressionEffect[idx] > prev + 0.01) {
1590 |               suppressedAny = true;
1591 |               unit.cellsSuppressed++;
1592 |             }
1593 |           }
1594 |         }
1595 |       }
1596 | 
1597 |       unit.remainingCapacity = Math.max(0, round2(unit.remainingCapacity - resourceCost));
1598 |       internal.totalResourceConsumed = round2(internal.totalResourceConsumed + resourceCost);
1599 | 
1600 |       // Move to cooldown after completing suppression pass (or if zone controlled)
1601 |       unit.currentAssignmentId = null;
1602 |       unit.targetCoord = null;
1603 |       unit.route = [];
1604 |       unit.cooldownRemainingMin = unit.cooldownPolicyMin;
1605 |       transitionUnitState(
1606 |         internal,
1607 |         unit,
1608 |         unit.remainingCapacity <= 0.5 ? UnitState.UNAVAILABLE : UnitState.COOLDOWN,
1609 |         suppressedAny
1610 |           ? `Suppression pass complete; entering ${unit.cooldownPolicyMin} min cooldown`
1611 |           : `Zone stabilised; entering ${unit.cooldownPolicyMin} min cooldown`,
1612 |       );
1613 |     }
1614 |   }
1615 | }
1616 | 
1617 | export function computeRunMetrics(
1618 |   runId: string,
1619 |   scenario: ScenarioConfig,
1620 |   summaries: TickSnapshotSummary[],
1621 |   internal: SimulationStateInternal,
1622 |   wallClockRuntimeMs: number,
1623 | ): RunMetrics {
1624 |   const last = summaries[summaries.length - 1];
1625 |   const totalUnitPossibleMin = Math.max(1, internal.units.length * internal.simulatedMinutes);
1626 |   const totalActiveMin = internal.units.reduce((acc, u) => acc + u.activeMinutes, 0);
1627 |   const unitUtilisationPct =
1628 |     internal.units.length > 0 ? round2((totalActiveMin / totalUnitPossibleMin) * 100) : 0;
1629 | 
1630 |   const containmentTickVal =
1631 |     internal.containmentTimeMin !== null ? internal.containmentTimeMin / 10 : scenario.durationMinutes / 10;
1632 | 
1633 |   const w = scenario.objectiveWeights;
1634 |   const objectiveScoreJ = round2(
1635 |     w.wA * last.burnedHectares +
1636 |       w.wT * containmentTickVal +
1637 |       w.wR * internal.totalResourceConsumed +
1638 |       w.wD * last.totalTravelM +
1639 |       w.wV * last.assetExposureScore,
1640 |   );
1641 | 
1642 |   return {
1643 |     runId,
1644 |     scenarioId: scenario.scenarioId,
1645 |     strategyId: scenario.strategyId,
1646 |     datasetVersionId: scenario.datasetVersionId,
1647 |     engineVersion: ENGINE_VERSION,
1648 |     randomSeed: scenario.randomSeed,
1649 |     configHash: scenario.configHash,
1650 |     finalTick: last.tick,
1651 |     simulatedMinutes: last.simulatedMinutes,
1652 |     burnedCells: last.burnedCells,
1653 |     burnedHectares: last.burnedHectares,
1654 |     activeBurningAtEnd: last.burningCells + last.ignitedCells,
1655 |     peakBurningCells: internal.peakBurningCells,
1656 |     peakIntensityKwM: Math.round(internal.peakIntensityKwM),
1657 |     contained: internal.containmentTimeMin !== null,
1658 |     containmentTimeMin: internal.containmentTimeMin,
1659 |     totalResourceConsumed: round2(internal.totalResourceConsumed),
1660 |     totalTravelDistanceM: round2(last.totalTravelM),
1661 |     unitUtilisationPct,
1662 |     assetExposureScore: last.assetExposureScore,
1663 |     objectiveScoreJ,
1664 |     wallClockRuntimeMs: round2(wallClockRuntimeMs),
1665 |     avgTickMs: last.tick > 0 ? round2(wallClockRuntimeMs / last.tick) : 0,
1666 |   };
1667 | }
1668 | 
1669 | // Run a complete deterministic simulation synchronously (for comparison & tests)
1670 | export function executeFullSimulation(params: {
1671 |   runId: string;
1672 |   missionId?: string | null;
1673 |   dataset: DatasetVersion;
1674 |   scenario: ScenarioConfig;
1675 | }): SimulationRun {
1676 |   const startWall = typeof performance !== "undefined" ? performance.now() : Date.now();
1677 |   const startedAt = new Date().toISOString();
1678 | 
1679 |   const totalTicks = Math.max(1, Math.round(params.scenario.durationMinutes / TICK_MINUTES));
1680 |   const internal = initSimulationState(params.dataset, params.scenario);
1681 |   const initialSnapshot = buildSnapshot(params.dataset, params.scenario, internal);
1682 | 
1683 |   const snapshots: TickSnapshot[] = [initialSnapshot];
1684 |   const summaries: TickSnapshotSummary[] = [initialSnapshot.summary];
1685 | 
1686 |   for (let t = 0; t < totalTicks; t++) {
1687 |     const snap = stepSimulationTick(params.dataset, params.scenario, internal);
1688 |     snapshots.push(snap);
1689 |     summaries.push(snap.summary);
1690 |   }
1691 | 
1692 |   const endWall = typeof performance !== "undefined" ? performance.now() : Date.now();
1693 |   const runtimeMs = Math.max(0.1, endWall - startWall);
1694 |   const metrics = computeRunMetrics(params.runId, params.scenario, summaries, internal, runtimeMs);
1695 |   const completedAt = new Date().toISOString();
1696 | 
1697 |   return {
1698 |     runId: params.runId,
1699 |     missionId: params.missionId ?? null,
1700 |     scenarioId: params.scenario.scenarioId,
1701 |     scenarioName: params.scenario.name,
1702 |     datasetVersionId: params.dataset.datasetVersionId,
1703 |     strategyId: params.scenario.strategyId,
1704 |     engineVersion: ENGINE_VERSION,
1705 |     randomSeed: params.scenario.randomSeed,
1706 |     configHash: params.scenario.configHash,
1707 |     status: "COMPLETED",
1708 |     currentTick: totalTicks,
1709 |     totalTicks,
1710 |     startedAt,
1711 |     updatedAt: completedAt,
1712 |     completedAt,
1713 |     failureReason: null,
1714 |     scenario: params.scenario,
1715 |     metrics,
1716 |     summaries,
1717 |     assignments: internal.assignments,
1718 |     unitHistory: internal.unitHistory,
1719 |     latestSnapshot: snapshots[snapshots.length - 1],
1720 |     snapshots,
1721 |   };
1722 | }
1723 | 
1724 | export function compareScenariosFairly(params: {
1725 |   dataset: DatasetVersion;
1726 |   baseScenario: ScenarioConfig;
1727 |   comparisonId: string;
1728 | }): { comparison: ScenarioComparisonResult; runs: SimulationRun[] } {
1729 |   const strategies: Array<{ strategy: DispatchStrategyId; suffix: string; label: string }> = [
1730 |     { strategy: "NO_INTERVENTION", suffix: "A-NONE", label: `${params.baseScenario.name} — A (No Intervention)` },
1731 |     { strategy: "GREEDY_NEAREST", suffix: "B-BASIC", label: `${params.baseScenario.name} — B (Basic Dispatch)` },
1732 |     { strategy: "OPTIMISED_L3", suffix: "C-OPT", label: `${params.baseScenario.name} — C (Optimised L3)` },
1733 |   ];
1734 | 
1735 |   const runs: SimulationRun[] = [];
1736 |   for (const s of strategies) {
1737 |     const cfg = cloneScenarioWithStrategy(params.baseScenario, s.strategy, s.suffix, s.label);
1738 |     const run = executeFullSimulation({
1739 |       runId: `RUN-${params.comparisonId.slice(-6)}-${s.suffix}`,
1740 |       dataset: params.dataset,
1741 |       scenario: cfg,
1742 |     });
1743 |     runs.push(run);
1744 |   }
1745 | 
1746 |   const baseArea = runs[0].metrics!.burnedHectares;
1747 |   const basicArea = runs[1].metrics!.burnedHectares;
1748 |   const optArea = runs[2].metrics!.burnedHectares;
1749 | 
1750 |   const pct = (baseline: number, target: number): number | null => {
1751 |     if (baseline <= 0) return null;
1752 |     return round2(((baseline - target) / baseline) * 100);
1753 |   };
1754 | 
1755 |   return {
1756 |     runs,
1757 |     comparison: {
1758 |       comparisonId: params.comparisonId,
1759 |       createdAt: new Date().toISOString(),
1760 |       datasetVersionId: params.dataset.datasetVersionId,
1761 |       baseScenarioId: params.baseScenario.scenarioId,
1762 |       randomSeed: params.baseScenario.randomSeed,
1763 |       engineVersion: ENGINE_VERSION,
1764 |       runs: runs.map((r) => r.metrics!),
1765 |       baselineBurnedHa: baseArea,
1766 |       basicBurnReductionPct: pct(baseArea, basicArea),
1767 |       optimisedBurnReductionPct: pct(baseArea, optArea),
1768 |       optimisedVsBasicReductionPct: pct(basicArea, optArea),
1769 |       methodologyNote:
1770 |         "All three scenarios executed from identical 64×64 dataset version, ignition cells, weather profile, fuel moisture multiplier, and Mulberry32 random seed. Only dispatch strategy differs. Metrics derived strictly from persisted final tick states.",
1771 |     },
1772 |   };
1773 | }
1774 | 
1775 | export function getDistanceBetweenCoordsM(a: GridCoord, b: GridCoord): number {
1776 |   return calculateRouteDistanceM([a, b]);
1777 | }
1778 | 
```
