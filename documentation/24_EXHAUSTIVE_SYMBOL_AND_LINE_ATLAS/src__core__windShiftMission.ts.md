# Line-by-Line Atlas: `src/core/windShiftMission.ts`

- **File**: [`src/core/windShiftMission.ts`](../../src/core/windShiftMission.ts)
- **Total Lines**: `1258`
- **Imports**: `4` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `18` · **Constants**: `4`



## Imports
- `L14–L40`: `import {   DIAGONAL_DIST_M,   DatasetVersion,   FUEL_MODELS,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   InvariantAuditResult,   MissionCheckpoin`
- `L41–L41`: `import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";`
- `L42–L55`: `import {   FIRE_STATE_TO_CODE,   SimulationStateInternal,   buildSnapshot,   cloneRuntimeEnvironment,   cloneSimulationState,   computeDynamicRis`
- `L56–L56`: `import { cellIndex, deterministicHash, inBounds, round2 } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L58–L58` | `export WIND_SHIFT_DEFAULT_DURATION_MIN` | `export const WIND_SHIFT_DEFAULT_DURATION_MIN = 900; // 15 hours (90 ticks @ 10m)` |
| `L59–L59` | `export WIND_SHIFT_DEFAULT_EVENT_MIN` | `export const WIND_SHIFT_DEFAULT_EVENT_MIN = 720; // T+12:00:00 (tick 72)` |
| `L61–L69` | `export DEFAULT_WIND_SHIFT_CONFIG` | `export const DEFAULT_WIND_SHIFT_CONFIG: WindShiftDisruptionConfig = {` |
| `L116–L117` | `export DECISION_SUPPORT_DISCLAIMER` | `export const DECISION_SUPPORT_DISCLAIMER =` |

## Types, Interfaces & Enums
### export interface `MissionCheckpointInternal` (`L71–L75`)
- **Body (3 lines)**: `meta: MissionCheckpointMeta;`, `internalState: SimulationStateInternal;`, `runtimeEnvironment: RuntimeEnvironmentState;`

### export interface `InvariantBaseline` (`L77–L85`)
- **Body (7 lines)**: `burnedIndices: Uint8Array; // 1 where cell was BURNED at bas`, `unitCount: number;`, `unitRemainingCapacity: Map<string, number>;`, `unitPositions: Map<string, GridCoord>;`, `failedUnitIds: Set<string>;`, `totalResourceConsumed: number;`, `cooldownByUnit: Map<string, number>;`

### export interface `SimulationSession` (`L87–L114`)
- **Body (26 lines)**: `missionId: string;`, `runId: string;`, `title: string;`, `datasetVersionId: string;`, `phase: MissionPhase;`, `status: SimulationSessionStatus;`, `currentTick: number;`, `totalTicks: number;`, `currentSimulatedMinutes: number;`, `scenario: ScenarioConfig; // Immutable initial configuration`, `internalState: SimulationStateInternal;`, `runtimeEnvironment: RuntimeEnvironmentState;`, `disruptionConfig: WindShiftDisruptionConfig;`, `disruptionApplied: boolean;`, `appliedSecondaryIgnition: GridCoord \| null;`, `failedUnitId: string \| null;`, `interventionHistory: MissionIntervention[];`, `replanHistory: ReplanDecisionRecord[];`

## Function, Class & Component Breakdown
### function `captureInvariantBaseline` (`L119–L144`, 26 lines)
```ts
function captureInvariantBaseline(internal: SimulationStateInternal): InvariantBaseline
```
- **Calls**: `Uint8Array`, `add`, `set`

### export function `verifyOperationalInvariants` (`L146–L232`, 87 lines)
```ts
export function verifyOperationalInvariants(
  prev: InvariantBaseline,
  curr: SimulationStateInternal,
  dtMinutes = TICK_MINUTES,
): InvariantAuditResult
```
- **Calls**: `abs`, `cell`, `early`, `get`, `has`, `increased`, `max`, `min`, `push`, `round2`

### function `summarizeRiskLayer` (`L234–L234`, 1 lines)
```ts
function summarizeRiskLayer(risk: number[]): { meanRisk: number; maxRisk: number; highRiskCells: number }
```
- **Calls**: *(none)*

### function `mergeInvariantAudits` (`L251–L274`, 24 lines)
```ts
function mergeInvariantAudits(a: InvariantAuditResult, b: InvariantAuditResult): InvariantAuditResult
```
- **Calls**: `slice`

### export function `validateSecondaryIgnition` (`L276–L281`, 6 lines)
```ts
export function validateSecondaryIgnition(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  coord: GridCoord,
  minSeparationCells = 8,
): { valid: boolean; reason: string }
```
- **Calls**: *(none)*

### export function `findValidSecondaryIgnition` (`L313–L341`, 29 lines)
```ts
export function findValidSecondaryIgnition(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  preferred: GridCoord,
  minSeparationCells = 8,
): GridCoord
```
- **Calls**: `Error`, `cellIndex`, `findValidSecondaryIgnition`, `hypot`, `validateSecondaryIgnition`

### function `emptyAudit` (`L343–L355`, 13 lines)
```ts
function emptyAudit(): InvariantAuditResult
```
- **Calls**: *(none)*

### export function `createWindShiftSession` (`L357–L364`, 8 lines)
```ts
export function createWindShiftSession(params:
```
- **Calls**: *(none)*

### export function `createMissionCheckpoint` (`L452–L499`, 48 lines)
```ts
export function createMissionCheckpoint(session: SimulationSession): MissionCheckpointInternal
```
- **Calls**: `Date`, `cloneRuntimeEnvironment`, `cloneSimulationState`, `computeSimulationStateHash`, `filter`, `getState`, `padStart`, `push`, `reduce`, `round2`, `slice`, `toISOString`

### export function `stepSessionTick` (`L501–L504`, 4 lines)
```ts
export function stepSessionTick(
  dataset: DatasetVersion,
  session: SimulationSession,
): { snapshot: TickSnapshot; checkpointCreated: MissionCheckpointMeta | null }
```
- **Calls**: *(none)*

### function `applyDisruptionPackageToInternal` (`L572–L578`, 7 lines)
```ts
function applyDisruptionPackageToInternal(params:
```
- **Calls**: *(none)*

### export function `applyWindShiftDisruption` (`L699–L711`, 13 lines)
```ts
export function applyWindShiftDisruption(
  dataset: DatasetVersion,
  session: SimulationSession,
  overrideConfig?: Partial<WindShiftDisruptionConfig>,
  autoFindSecondary = true,
):
```
- **Calls**: *(none)*

### export function `executeMissionReplan` (`L795–L803`, 9 lines)
```ts
export function executeMissionReplan(
  dataset: DatasetVersion,
  session: SimulationSession,
):
```
- **Calls**: *(none)*

### function `computeBranchEvaluationMetrics` (`L852–L865`, 14 lines)
```ts
function computeBranchEvaluationMetrics(params:
```
- **Calls**: *(none)*

### export function `evaluateLiveMission` (`L937–L989`, 53 lines)
```ts
export function evaluateLiveMission(
  dataset: DatasetVersion,
  session: SimulationSession,
): WindShiftEvaluationMetrics
```
- **Calls**: `cloneRuntimeEnvironment`, `computeBranchEvaluationMetrics`, `computeSimulationStateHash`, `filter`, `find`, `getState`, `max`, `set`

### function `runForkedBranch` (`L991–L1000`, 10 lines)
```ts
function runForkedBranch(params:
```
- **Calls**: *(none)*

### export function `runFairWindShiftComparison` (`L1125–L1206`, 82 lines)
```ts
export function runFairWindShiftComparison(
  dataset: DatasetVersion,
  session: SimulationSession,
  checkpointTick?: number,
): WindShiftComparisonResult
```
- **Calls**: `Date`, `checkpoint`, `createMissionCheckpoint`, `find`, `findValidSecondaryIgnition`, `now`, `package`, `round2`, `runForkedBranch`, `slice`, `toISOString`, `toString`, `toUpperCase`

### export function `serializeMissionState` (`L1208–L1257`, 50 lines)
```ts
export function serializeMissionState(
  dataset: DatasetVersion,
  session: SimulationSession,
): WindShiftMissionState
```
- **Calls**: `classifyActiveFireFronts`, `cloneRuntimeEnvironment`, `evaluateLiveMission`, `map`, `round`, `summarizeRiskLayer`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Mission 01: The Wind Shift (12th-Hour Challenge) Orchestrator.
   2 | // Provides a stateful, checkpointable, disruption-aware simulation session and
   3 | // fair checkpoint-forked comparison (ORIGINAL_STATIC vs DYNAMIC_ADAPTED).
   4 | //
   5 | // ALL state transitions remain 100% deterministic and enforce the 7 hard invariants:
   6 | // 1. No simulation restart on disruption.
   7 | // 2. Burned cells can never revert to UNBURNED.
   8 | // 3. Existing resource consumption is monotonically non-decreasing; capacity never increases.
   9 | // 4. Failed firefighting units are permanently locked out (failed: true, UNAVAILABLE).
  10 | // 5. Unit roster length never increases.
  11 | // 6. Units route strictly from exact current coordinates obeying speed & cooldown.
  12 | // 7. Decision-support software only — an LLM never controls fire state or unit coordinates.
  13 | 
  14 | import {
  15 |   DIAGONAL_DIST_M,
  16 |   DatasetVersion,
  17 |   FUEL_MODELS,
  18 |   GRID_HEIGHT,
  19 |   GRID_WIDTH,
  20 |   GridCoord,
  21 |   InvariantAuditResult,
  22 |   MissionCheckpointMeta,
  23 |   MissionIntervention,
  24 |   MissionPhase,
  25 |   ReplanDecisionRecord,
  26 |   RuntimeEnvironmentState,
  27 |   ScenarioConfig,
  28 |   SimulationRun,
  29 |   SimulationSessionStatus,
  30 |   TICK_MINUTES,
  31 |   TOTAL_CELLS,
  32 |   TickSnapshot,
  33 |   TickSnapshotSummary,
  34 |   UnitState,
  35 |   WindShiftBranchSummary,
  36 |   WindShiftComparisonResult,
  37 |   WindShiftDisruptionConfig,
  38 |   WindShiftEvaluationMetrics,
  39 |   WindShiftMissionState,
  40 | } from "./contracts";
  41 | import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";
  42 | import {
  43 |   FIRE_STATE_TO_CODE,
  44 |   SimulationStateInternal,
  45 |   buildSnapshot,
  46 |   cloneRuntimeEnvironment,
  47 |   cloneSimulationState,
  48 |   computeDynamicRiskLayer,
  49 |   computeRunMetrics,
  50 |   computeSimulationStateHash,
  51 |   createRuntimeEnvironment,
  52 |   initSimulationState,
  53 |   stepSimulationTick,
  54 |   transitionUnitState,
  55 | } from "./physics";
  56 | import { cellIndex, deterministicHash, inBounds, round2 } from "./rng";
  57 | 
  58 | export const WIND_SHIFT_DEFAULT_DURATION_MIN = 900; // 15 hours (90 ticks @ 10m)
  59 | export const WIND_SHIFT_DEFAULT_EVENT_MIN = 720; // T+12:00:00 (tick 72)
  60 | 
  61 | export const DEFAULT_WIND_SHIFT_CONFIG: WindShiftDisruptionConfig = {
  62 |   eventAtMinute: WIND_SHIFT_DEFAULT_EVENT_MIN,
  63 |   wind: {
  64 |     directionDeltaDeg: 180,
  65 |     speedMultiplier: 1.6,
  66 |   },
  67 |   failedUnitId: "UNIT-04",
  68 |   secondaryIgnition: { row: 15, col: 48 },
  69 | };
  70 | 
  71 | export interface MissionCheckpointInternal {
  72 |   meta: MissionCheckpointMeta;
  73 |   internalState: SimulationStateInternal;
  74 |   runtimeEnvironment: RuntimeEnvironmentState;
  75 | }
  76 | 
  77 | export interface InvariantBaseline {
  78 |   burnedIndices: Uint8Array; // 1 where cell was BURNED at baseline/previous step
  79 |   unitCount: number;
  80 |   unitRemainingCapacity: Map<string, number>;
  81 |   unitPositions: Map<string, GridCoord>;
  82 |   failedUnitIds: Set<string>;
  83 |   totalResourceConsumed: number;
  84 |   cooldownByUnit: Map<string, number>;
  85 | }
  86 | 
  87 | export interface SimulationSession {
  88 |   missionId: string;
  89 |   runId: string;
  90 |   title: string;
  91 |   datasetVersionId: string;
  92 |   phase: MissionPhase;
  93 |   status: SimulationSessionStatus;
  94 |   currentTick: number;
  95 |   totalTicks: number;
  96 |   currentSimulatedMinutes: number;
  97 |   scenario: ScenarioConfig; // Immutable initial configuration
  98 |   internalState: SimulationStateInternal;
  99 |   runtimeEnvironment: RuntimeEnvironmentState;
 100 |   disruptionConfig: WindShiftDisruptionConfig;
 101 |   disruptionApplied: boolean;
 102 |   appliedSecondaryIgnition: GridCoord | null;
 103 |   failedUnitId: string | null;
 104 |   interventionHistory: MissionIntervention[];
 105 |   replanHistory: ReplanDecisionRecord[];
 106 |   checkpoints: MissionCheckpointInternal[];
 107 |   invariantBaseline: InvariantBaseline;
 108 |   lastInvariantAudit: InvariantAuditResult;
 109 |   dynamicRiskLayer: number[];
 110 |   comparison: WindShiftComparisonResult | null;
 111 |   run: SimulationRun;
 112 |   createdAt: string;
 113 |   updatedAt: string;
 114 | }
 115 | 
 116 | export const DECISION_SUPPORT_DISCLAIMER =
 117 |   "Decision-support software only. Spread forecasts, disruption scenarios, and containment comparisons are deterministic model outputs — not live emergency dispatch.";
 118 | 
 119 | function captureInvariantBaseline(internal: SimulationStateInternal): InvariantBaseline {
 120 |   const burnedIndices = new Uint8Array(TOTAL_CELLS);
 121 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 122 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNED) burnedIndices[i] = 1;
 123 |   }
 124 |   const unitRemainingCapacity = new Map<string, number>();
 125 |   const unitPositions = new Map<string, GridCoord>();
 126 |   const failedUnitIds = new Set<string>();
 127 |   const cooldownByUnit = new Map<string, number>();
 128 | 
 129 |   for (const u of internal.units) {
 130 |     unitRemainingCapacity.set(u.unitId, u.remainingCapacity);
 131 |     unitPositions.set(u.unitId, { ...u.position });
 132 |     if (u.failed) failedUnitIds.add(u.unitId);
 133 |     cooldownByUnit.set(u.unitId, u.cooldownRemainingMin);
 134 |   }
 135 |   return {
 136 |     burnedIndices,
 137 |     unitCount: internal.units.length,
 138 |     unitRemainingCapacity,
 139 |     unitPositions,
 140 |     failedUnitIds,
 141 |     totalResourceConsumed: internal.totalResourceConsumed,
 142 |     cooldownByUnit,
 143 |   };
 144 | }
 145 | 
 146 | export function verifyOperationalInvariants(
 147 |   prev: InvariantBaseline,
 148 |   curr: SimulationStateInternal,
 149 |   dtMinutes = TICK_MINUTES,
 150 | ): InvariantAuditResult {
 151 |   const details: string[] = [];
 152 |   let burnedRestoredViolations = 0;
 153 |   let capacityRestoreViolations = 0;
 154 |   let resourceIncreaseViolations = 0;
 155 |   let failedUnitReuseViolations = 0;
 156 |   let unitCountIncreaseViolations = 0;
 157 |   let teleportViolations = 0;
 158 |   let cooldownBypassViolations = 0;
 159 | 
 160 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 161 |     if (prev.burnedIndices[i] === 1 && curr.fireStates[i] !== FIRE_STATE_TO_CODE.BURNED) {
 162 |       burnedRestoredViolations++;
 163 |     }
 164 |   }
 165 |   if (burnedRestoredViolations > 0) {
 166 |     details.push(`${burnedRestoredViolations} previously BURNED cell(s) changed state`);
 167 |   }
 168 | 
 169 |   if (curr.units.length !== prev.unitCount) {
 170 |     unitCountIncreaseViolations = Math.abs(curr.units.length - prev.unitCount);
 171 |     details.push(`Unit roster changed from ${prev.unitCount} to ${curr.units.length}`);
 172 |   }
 173 | 
 174 |   if (curr.totalResourceConsumed + 1e-6 < prev.totalResourceConsumed) {
 175 |     resourceIncreaseViolations++;
 176 |     details.push(
 177 |       `totalResourceConsumed decreased from ${prev.totalResourceConsumed} to ${curr.totalResourceConsumed}`,
 178 |     );
 179 |   }
 180 | 
 181 |   for (const u of curr.units) {
 182 |     const prevCap = prev.unitRemainingCapacity.get(u.unitId);
 183 |     if (prevCap !== undefined && u.remainingCapacity > prevCap + 1e-6) {
 184 |       capacityRestoreViolations++;
 185 |       details.push(`${u.unitId} capacity increased (${prevCap} -> ${u.remainingCapacity})`);
 186 |     }
 187 |     if (prev.failedUnitIds.has(u.unitId)) {
 188 |       if (!u.failed || u.state !== UnitState.UNAVAILABLE || u.currentAssignmentId !== null || u.route.length > 0) {
 189 |         failedUnitReuseViolations++;
 190 |         details.push(`Failed unit ${u.unitId} was reused or restored`);
 191 |       }
 192 |     }
 193 |     const prevPos = prev.unitPositions.get(u.unitId);
 194 |     if (prevPos && dtMinutes > 0) {
 195 |       const dr = Math.abs(u.position.row - prevPos.row);
 196 |       const dc = Math.abs(u.position.col - prevPos.col);
 197 |       const approxDistM = (Math.max(dr, dc) - Math.min(dr, dc)) * 100 + Math.min(dr, dc) * DIAGONAL_DIST_M;
 198 |       // Allow one cell step slack matching physics.ts `|| movedM === 0` rule
 199 |       const maxAllowed = Math.max(DIAGONAL_DIST_M + 1, u.movementSpeedMPerMin * dtMinutes + DIAGONAL_DIST_M + 1);
 200 |       if (approxDistM > maxAllowed) {
 201 |         teleportViolations++;
 202 |         details.push(`${u.unitId} moved ${round2(approxDistM)} m exceeding ${round2(maxAllowed)} m cap`);
 203 |       }
 204 |     }
 205 |     const prevCooldown = prev.cooldownByUnit.get(u.unitId) ?? 0;
 206 |     if (prevCooldown > dtMinutes && u.state !== UnitState.COOLDOWN && !u.failed && u.state !== UnitState.UNAVAILABLE) {
 207 |       cooldownBypassViolations++;
 208 |       details.push(`${u.unitId} exited cooldown early (${prevCooldown}m remaining)`);
 209 |     }
 210 |   }
 211 | 
 212 |   const total =
 213 |     burnedRestoredViolations +
 214 |     capacityRestoreViolations +
 215 |     resourceIncreaseViolations +
 216 |     failedUnitReuseViolations +
 217 |     unitCountIncreaseViolations +
 218 |     teleportViolations +
 219 |     cooldownBypassViolations;
 220 | 
 221 |   return {
 222 |     passed: total === 0,
 223 |     burnedRestoredViolations,
 224 |     capacityRestoreViolations,
 225 |     resourceIncreaseViolations,
 226 |     failedUnitReuseViolations,
 227 |     unitCountIncreaseViolations,
 228 |     teleportViolations,
 229 |     cooldownBypassViolations,
 230 |     details,
 231 |   };
 232 | }
 233 | 
 234 | function summarizeRiskLayer(risk: number[]): { meanRisk: number; maxRisk: number; highRiskCells: number } {
 235 |   let sum = 0;
 236 |   let max = 0;
 237 |   let high = 0;
 238 |   for (let i = 0; i < risk.length; i++) {
 239 |     const v = risk[i];
 240 |     sum += v;
 241 |     if (v > max) max = v;
 242 |     if (v >= 0.65) high++;
 243 |   }
 244 |   return {
 245 |     meanRisk: round2(sum / Math.max(1, risk.length)),
 246 |     maxRisk: round2(max),
 247 |     highRiskCells: high,
 248 |   };
 249 | }
 250 | 
 251 | function mergeInvariantAudits(a: InvariantAuditResult, b: InvariantAuditResult): InvariantAuditResult {
 252 |   const details = [...a.details, ...b.details].slice(-20);
 253 |   const res = {
 254 |     burnedRestoredViolations: a.burnedRestoredViolations + b.burnedRestoredViolations,
 255 |     capacityRestoreViolations: a.capacityRestoreViolations + b.capacityRestoreViolations,
 256 |     resourceIncreaseViolations: a.resourceIncreaseViolations + b.resourceIncreaseViolations,
 257 |     failedUnitReuseViolations: a.failedUnitReuseViolations + b.failedUnitReuseViolations,
 258 |     unitCountIncreaseViolations: a.unitCountIncreaseViolations + b.unitCountIncreaseViolations,
 259 |     teleportViolations: a.teleportViolations + b.teleportViolations,
 260 |     cooldownBypassViolations: a.cooldownBypassViolations + b.cooldownBypassViolations,
 261 |     details,
 262 |     passed: false,
 263 |   };
 264 |   res.passed =
 265 |     res.burnedRestoredViolations +
 266 |       res.capacityRestoreViolations +
 267 |       res.resourceIncreaseViolations +
 268 |       res.failedUnitReuseViolations +
 269 |       res.unitCountIncreaseViolations +
 270 |       res.teleportViolations +
 271 |       res.cooldownBypassViolations ===
 272 |     0;
 273 |   return res;
 274 | }
 275 | 
 276 | export function validateSecondaryIgnition(
 277 |   dataset: DatasetVersion,
 278 |   internal: SimulationStateInternal,
 279 |   coord: GridCoord,
 280 |   minSeparationCells = 8,
 281 | ): { valid: boolean; reason: string } {
 282 |   if (!Number.isInteger(coord.row) || !Number.isInteger(coord.col) || !inBounds(coord.row, coord.col)) {
 283 |     return { valid: false, reason: `Coordinates (${coord.row},${coord.col}) are outside 64x64 grid` };
 284 |   }
 285 |   const idx = cellIndex(coord.row, coord.col);
 286 |   if (dataset.burnableMask[idx] !== 1) {
 287 |     return { valid: false, reason: `Cell (${coord.row},${coord.col}) is non-burnable` };
 288 |   }
 289 |   const st = internal.fireStates[idx];
 290 |   if (st !== FIRE_STATE_TO_CODE.UNBURNED) {
 291 |     return { valid: false, reason: `Cell (${coord.row},${coord.col}) is not UNBURNED (state code ${st})` };
 292 |   }
 293 | 
 294 |   let minDist = Infinity;
 295 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 296 |     const fs = internal.fireStates[i];
 297 |     if (fs === FIRE_STATE_TO_CODE.BURNING || fs === FIRE_STATE_TO_CODE.IGNITED || fs === FIRE_STATE_TO_CODE.BURNED) {
 298 |       const r = Math.floor(i / GRID_WIDTH);
 299 |       const c = i % GRID_WIDTH;
 300 |       const d = Math.hypot(r - coord.row, c - coord.col);
 301 |       if (d < minDist) minDist = d;
 302 |     }
 303 |   }
 304 |   if (minDist < minSeparationCells) {
 305 |     return {
 306 |       valid: false,
 307 |       reason: `Cell (${coord.row},${coord.col}) is only ${round2(minDist)} cells from existing fire (min ${minSeparationCells})`,
 308 |     };
 309 |   }
 310 |   return { valid: true, reason: "Valid spatially separated unburned burnable cell" };
 311 | }
 312 | 
 313 | export function findValidSecondaryIgnition(
 314 |   dataset: DatasetVersion,
 315 |   internal: SimulationStateInternal,
 316 |   preferred: GridCoord,
 317 |   minSeparationCells = 8,
 318 | ): GridCoord {
 319 |   if (validateSecondaryIgnition(dataset, internal, preferred, minSeparationCells).valid) {
 320 |     return { ...preferred };
 321 |   }
 322 |   let best: { coord: GridCoord; score: number } | null = null;
 323 |   for (let r = 2; r < GRID_HEIGHT - 2; r++) {
 324 |     for (let c = 2; c < GRID_WIDTH - 2; c++) {
 325 |       const check = validateSecondaryIgnition(dataset, internal, { row: r, col: c }, minSeparationCells);
 326 |       if (!check.valid) continue;
 327 |       const distPref = Math.hypot(r - preferred.row, c - preferred.col);
 328 |       const fuelBonus = (dataset.fuelLoad[cellIndex(r, c)] ?? 0) * 1.5;
 329 |       const score = distPref - fuelBonus;
 330 |       if (!best || score < best.score) {
 331 |         best = { coord: { row: r, col: c }, score };
 332 |       }
 333 |     }
 334 |   }
 335 |   if (best) return best.coord;
 336 |   // Fallback relax separation slightly only if grid is heavily burned
 337 |   if (minSeparationCells > 4) {
 338 |     return findValidSecondaryIgnition(dataset, internal, preferred, 4);
 339 |   }
 340 |   throw new Error("No valid unburned burnable cell remains for secondary ignition");
 341 | }
 342 | 
 343 | function emptyAudit(): InvariantAuditResult {
 344 |   return {
 345 |     passed: true,
 346 |     burnedRestoredViolations: 0,
 347 |     capacityRestoreViolations: 0,
 348 |     resourceIncreaseViolations: 0,
 349 |     failedUnitReuseViolations: 0,
 350 |     unitCountIncreaseViolations: 0,
 351 |     teleportViolations: 0,
 352 |     cooldownBypassViolations: 0,
 353 |     details: [],
 354 |   };
 355 | }
 356 | 
 357 | export function createWindShiftSession(params: {
 358 |   missionId: string;
 359 |   runId: string;
 360 |   title?: string;
 361 |   dataset: DatasetVersion;
 362 |   scenario: ScenarioConfig;
 363 |   disruptionConfig?: Partial<WindShiftDisruptionConfig>;
 364 | }): SimulationSession {
 365 |   const { missionId, runId, dataset, scenario } = params;
 366 |   const createdAt = new Date().toISOString();
 367 |   const totalTicks = Math.max(1, Math.round(scenario.durationMinutes / TICK_MINUTES));
 368 |   const internalState = initSimulationState(dataset, scenario, true);
 369 |   const runtimeEnvironment = internalState.runtimeEnvironment ?? createRuntimeEnvironment(scenario);
 370 |   internalState.runtimeEnvironment = runtimeEnvironment;
 371 | 
 372 |   const disruptionConfig: WindShiftDisruptionConfig = {
 373 |     eventAtMinute: params.disruptionConfig?.eventAtMinute ?? DEFAULT_WIND_SHIFT_CONFIG.eventAtMinute,
 374 |     wind: {
 375 |       directionDeltaDeg:
 376 |         params.disruptionConfig?.wind?.directionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
 377 |       speedMultiplier:
 378 |         params.disruptionConfig?.wind?.speedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
 379 |     },
 380 |     failedUnitId: params.disruptionConfig?.failedUnitId ?? DEFAULT_WIND_SHIFT_CONFIG.failedUnitId,
 381 |     secondaryIgnition: params.disruptionConfig?.secondaryIgnition
 382 |       ? { ...params.disruptionConfig.secondaryIgnition }
 383 |       : { ...DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition },
 384 |   };
 385 | 
 386 |   const snap0 = buildSnapshot(dataset, scenario, internalState);
 387 |   const dynamicRiskLayer = computeDynamicRiskLayer(
 388 |     dataset,
 389 |     scenario,
 390 |     runtimeEnvironment,
 391 |     0,
 392 |     internalState.fireStates,
 393 |     internalState.intensities,
 394 |   );
 395 | 
 396 |   const run: SimulationRun = {
 397 |     runId,
 398 |     missionId,
 399 |     scenarioId: scenario.scenarioId,
 400 |     scenarioName: scenario.name,
 401 |     datasetVersionId: dataset.datasetVersionId,
 402 |     strategyId: scenario.strategyId,
 403 |     engineVersion: "fireline-physics-1.0.0",
 404 |     randomSeed: scenario.randomSeed,
 405 |     configHash: scenario.configHash,
 406 |     status: "PAUSED",
 407 |     currentTick: 0,
 408 |     totalTicks,
 409 |     startedAt: createdAt,
 410 |     updatedAt: createdAt,
 411 |     completedAt: null,
 412 |     failureReason: null,
 413 |     scenario,
 414 |     metrics: null,
 415 |     summaries: [snap0.summary],
 416 |     assignments: [],
 417 |     unitHistory: [],
 418 |     latestSnapshot: snap0,
 419 |     snapshots: [snap0],
 420 |   };
 421 | 
 422 |   return {
 423 |     missionId,
 424 |     runId,
 425 |     title: params.title ?? "Mission 01: The Wind Shift",
 426 |     datasetVersionId: dataset.datasetVersionId,
 427 |     phase: "INITIALIZED",
 428 |     status: "PAUSED",
 429 |     currentTick: 0,
 430 |     totalTicks,
 431 |     currentSimulatedMinutes: 0,
 432 |     scenario,
 433 |     internalState,
 434 |     runtimeEnvironment,
 435 |     disruptionConfig,
 436 |     disruptionApplied: false,
 437 |     appliedSecondaryIgnition: null,
 438 |     failedUnitId: null,
 439 |     interventionHistory: [],
 440 |     replanHistory: [],
 441 |     checkpoints: [],
 442 |     invariantBaseline: captureInvariantBaseline(internalState),
 443 |     lastInvariantAudit: emptyAudit(),
 444 |     dynamicRiskLayer,
 445 |     comparison: null,
 446 |     run,
 447 |     createdAt,
 448 |     updatedAt: createdAt,
 449 |   };
 450 | }
 451 | 
 452 | export function createMissionCheckpoint(session: SimulationSession): MissionCheckpointInternal {
 453 |   const checkpointId = `CHK-${session.runId.slice(-6)}-T${String(session.currentTick).padStart(3, "0")}`;
 454 |   const stateHash = computeSimulationStateHash(session.internalState);
 455 |   const clonedInternal = cloneSimulationState(session.internalState);
 456 |   const clonedEnv = cloneRuntimeEnvironment(session.runtimeEnvironment);
 457 |   clonedInternal.runtimeEnvironment = clonedEnv;
 458 | 
 459 |   let burnedCellCount = 0;
 460 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 461 |     const s = session.internalState.fireStates[i];
 462 |     if (
 463 |       s === FIRE_STATE_TO_CODE.BURNED ||
 464 |       s === FIRE_STATE_TO_CODE.BURNING ||
 465 |       s === FIRE_STATE_TO_CODE.IGNITED
 466 |     ) {
 467 |       burnedCellCount++;
 468 |     }
 469 |   }
 470 |   const activeUnitCount = session.internalState.units.filter(
 471 |     (u) => !u.failed && u.state !== UnitState.UNAVAILABLE,
 472 |   ).length;
 473 | 
 474 |   const meta: MissionCheckpointMeta = {
 475 |     checkpointId,
 476 |     missionId: session.missionId,
 477 |     runId: session.runId,
 478 |     tick: session.currentTick,
 479 |     simulatedMinutes: session.currentSimulatedMinutes,
 480 |     stateHash,
 481 |     rngState: session.internalState.rngController.getState(),
 482 |     environment: cloneRuntimeEnvironment(session.runtimeEnvironment),
 483 |     capturedAt: new Date().toISOString(),
 484 |     burnedHectares: burnedCellCount,
 485 |     burnedCellCount,
 486 |     totalResourceConsumed: round2(session.internalState.totalResourceConsumed),
 487 |     totalTravelM: round2(session.internalState.units.reduce((acc, u) => acc + u.totalTravelM, 0)),
 488 |     unitCount: session.internalState.units.length,
 489 |     activeUnitCount,
 490 |   };
 491 | 
 492 |   const checkpoint: MissionCheckpointInternal = {
 493 |     meta,
 494 |     internalState: clonedInternal,
 495 |     runtimeEnvironment: clonedEnv,
 496 |   };
 497 |   session.checkpoints.push(checkpoint);
 498 |   return checkpoint;
 499 | }
 500 | 
 501 | export function stepSessionTick(
 502 |   dataset: DatasetVersion,
 503 |   session: SimulationSession,
 504 | ): { snapshot: TickSnapshot; checkpointCreated: MissionCheckpointMeta | null } {
 505 |   if (session.currentTick >= session.totalTicks) {
 506 |     session.status = "COMPLETED";
 507 |     session.phase = "COMPLETED";
 508 |     return { snapshot: session.run.latestSnapshot, checkpointCreated: null };
 509 |   }
 510 | 
 511 |   // Ensure runtimeEnvironment stays linked
 512 |   session.internalState.runtimeEnvironment = session.runtimeEnvironment;
 513 | 
 514 |   const snap = stepSimulationTick(dataset, session.scenario, session.internalState);
 515 |   const audit = verifyOperationalInvariants(session.invariantBaseline, session.internalState, TICK_MINUTES);
 516 |   session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
 517 |   session.invariantBaseline = captureInvariantBaseline(session.internalState);
 518 | 
 519 |   session.currentTick = session.internalState.tick;
 520 |   session.currentSimulatedMinutes = session.internalState.simulatedMinutes;
 521 |   session.updatedAt = new Date().toISOString();
 522 | 
 523 |   session.dynamicRiskLayer = computeDynamicRiskLayer(
 524 |     dataset,
 525 |     session.scenario,
 526 |     session.runtimeEnvironment,
 527 |     session.currentSimulatedMinutes,
 528 |     session.internalState.fireStates,
 529 |     session.internalState.intensities,
 530 |   );
 531 | 
 532 |   session.run.currentTick = session.currentTick;
 533 |   session.run.updatedAt = session.updatedAt;
 534 |   session.run.snapshots.push(snap);
 535 |   session.run.summaries.push(snap.summary);
 536 |   session.run.latestSnapshot = snap;
 537 |   session.run.assignments = session.internalState.assignments.map((a) => ({ ...a, target: { ...a.target } }));
 538 |   session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));
 539 | 
 540 |   let checkpointCreated: MissionCheckpointMeta | null = null;
 541 |   const disruptionTick = Math.round(session.disruptionConfig.eventAtMinute / TICK_MINUTES);
 542 |   if (
 543 |     !session.disruptionApplied &&
 544 |     session.currentTick === disruptionTick &&
 545 |     !session.checkpoints.some((c) => c.meta.tick === disruptionTick)
 546 |   ) {
 547 |     checkpointCreated = createMissionCheckpoint(session).meta;
 548 |     session.phase = "CHECKPOINT_READY";
 549 |   } else if (!session.disruptionApplied && session.currentTick > 0) {
 550 |     session.phase = "PRE_DISRUPTION";
 551 |   }
 552 | 
 553 |   if (session.currentTick >= session.totalTicks) {
 554 |     session.status = "COMPLETED";
 555 |     session.phase = "COMPLETED";
 556 |     session.run.status = "COMPLETED";
 557 |     session.run.completedAt = session.updatedAt;
 558 |     session.run.metrics = computeRunMetrics(
 559 |       session.runId,
 560 |       session.scenario,
 561 |       session.run.summaries,
 562 |       session.internalState,
 563 |       0,
 564 |     );
 565 |   } else {
 566 |     session.run.status = session.status;
 567 |   }
 568 | 
 569 |   return { snapshot: snap, checkpointCreated };
 570 | }
 571 | 
 572 | function applyDisruptionPackageToInternal(params: {
 573 |   dataset: DatasetVersion;
 574 |   internal: SimulationStateInternal;
 575 |   env: RuntimeEnvironmentState;
 576 |   config: WindShiftDisruptionConfig;
 577 |   resolvedSecondary: GridCoord;
 578 | }): {
 579 |   failedUnitId: string | null;
 580 |   interventions: MissionIntervention[];
 581 |   disruptionHash: string;
 582 | } {
 583 |   const { dataset, internal, env, config, resolvedSecondary } = params;
 584 |   const now = new Date().toISOString();
 585 |   const interventions: MissionIntervention[] = [];
 586 | 
 587 |   // 1 & 2. Wind reversal & speed spike on authoritative runtimeEnvironment ONLY (immutable scenario.weather untouched)
 588 |   const prevSpeed = env.windSpeedMps;
 589 |   const prevFrom = env.windFromDeg;
 590 |   const nextFrom = round2(((prevFrom + config.wind.directionDeltaDeg) % 360 + 360) % 360);
 591 |   const nextSpeed = round2(Math.max(0.5, prevSpeed * config.wind.speedMultiplier));
 592 | 
 593 |   env.previousWindSpeedMps = prevSpeed;
 594 |   env.previousWindFromDeg = prevFrom;
 595 |   env.windFromDeg = nextFrom;
 596 |   env.windSpeedMps = nextSpeed;
 597 |   env.windShiftPerHourDeg = 0; // Hold exact reversed wind bearing post-disruption
 598 |   env.overrideActive = true;
 599 |   env.updatedAtTick = internal.tick;
 600 |   env.updatedAtMin = internal.simulatedMinutes;
 601 |   env.history.push({
 602 |     tick: internal.tick,
 603 |     simulatedMinutes: internal.simulatedMinutes,
 604 |     windSpeedMps: nextSpeed,
 605 |     windFromDeg: nextFrom,
 606 |     temperatureC: env.temperatureC,
 607 |     relativeHumidityPct: env.relativeHumidityPct,
 608 |     precipitationMmPerHr: env.precipitationMmPerHr,
 609 |     source: "DISRUPTION_OVERRIDE",
 610 |     note: `Wind Shift disruption: +${config.wind.directionDeltaDeg}° reversal, ×${config.wind.speedMultiplier} speed`,
 611 |   });
 612 |   internal.runtimeEnvironment = env;
 613 | 
 614 |   interventions.push({
 615 |     interventionId: `INT-WIND-${internal.tick}`,
 616 |     kind: "WIND_REVERSAL",
 617 |     tick: internal.tick,
 618 |     simulatedMinutes: internal.simulatedMinutes,
 619 |     appliedAt: now,
 620 |     detail: `Wind bearing shifted ${prevFrom}° → ${nextFrom}° (Δ${config.wind.directionDeltaDeg}°)`,
 621 |     before: { windFromDeg: prevFrom },
 622 |     after: { windFromDeg: nextFrom },
 623 |   });
 624 |   interventions.push({
 625 |     interventionId: `INT-SPD-${internal.tick}`,
 626 |     kind: "WIND_SPEED_SPIKE",
 627 |     tick: internal.tick,
 628 |     simulatedMinutes: internal.simulatedMinutes,
 629 |     appliedAt: now,
 630 |     detail: `Wind speed increased ${prevSpeed} m/s → ${nextSpeed} m/s (×${config.wind.speedMultiplier})`,
 631 |     before: { windSpeedMps: prevSpeed },
 632 |     after: { windSpeedMps: nextSpeed },
 633 |   });
 634 | 
 635 |   // 3. Permanent unit failure (preserve roster, identity, position, remainingCapacity, travel, suppressed counts)
 636 |   let targetUnit = internal.units.find((u) => u.unitId === config.failedUnitId && !u.failed);
 637 |   if (!targetUnit) {
 638 |     targetUnit = internal.units.find((u) => !u.failed && u.state !== UnitState.UNAVAILABLE);
 639 |   }
 640 |   let failedUnitId: string | null = null;
 641 |   if (targetUnit) {
 642 |     failedUnitId = targetUnit.unitId;
 643 |     const prevUnitState = targetUnit.state;
 644 |     const prevAssignment = targetUnit.currentAssignmentId;
 645 |     targetUnit.failed = true;
 646 |     targetUnit.failedAtMin = internal.simulatedMinutes;
 647 |     targetUnit.failureReason = "WIND_SHIFT_FAILURE";
 648 |     targetUnit.currentAssignmentId = null;
 649 |     targetUnit.targetCoord = null;
 650 |     targetUnit.route = [];
 651 |     targetUnit.routeIndex = 0;
 652 |     targetUnit.frontId = null;
 653 |     transitionUnitState(internal, targetUnit, UnitState.UNAVAILABLE, "WIND_SHIFT_FAILURE");
 654 |     // Guarantee state is UNAVAILABLE even if transition guard skipped duplicate
 655 |     targetUnit.state = UnitState.UNAVAILABLE;
 656 |     interventions.push({
 657 |       interventionId: `INT-FAIL-${internal.tick}`,
 658 |       kind: "UNIT_FAILURE",
 659 |       tick: internal.tick,
 660 |       simulatedMinutes: internal.simulatedMinutes,
 661 |       appliedAt: now,
 662 |       detail: `${targetUnit.unitId} (${targetUnit.callsign}) permanently marked UNAVAILABLE at (${targetUnit.position.row},${targetUnit.position.col})`,
 663 |       before: { unitId: targetUnit.unitId, state: prevUnitState, assignmentId: prevAssignment, remainingCapacity: targetUnit.remainingCapacity },
 664 |       after: { unitId: targetUnit.unitId, state: UnitState.UNAVAILABLE, failed: true, remainingCapacity: targetUnit.remainingCapacity },
 665 |     });
 666 |   }
 667 | 
 668 |   // 4. Secondary ignition on strictly validated UNBURNED burnable separated cell
 669 |   const check = validateSecondaryIgnition(dataset, internal, resolvedSecondary, 4);
 670 |   if (!check.valid) {
 671 |     throw new Error(`Secondary ignition validation failed: ${check.reason}`);
 672 |   }
 673 |   const sIdx = cellIndex(resolvedSecondary.row, resolvedSecondary.col);
 674 |   internal.fireStates[sIdx] = FIRE_STATE_TO_CODE.BURNING;
 675 |   internal.ignitionTimeMin[sIdx] = internal.simulatedMinutes;
 676 |   internal.intensities[sIdx] = Math.round(
 677 |     FUEL_MODELS[dataset.vegetation[sIdx]].heatContentKjPerKg * 0.032,
 678 |   );
 679 |   // Seed immediate flank cell only if unburned/burnable to form a robust visible secondary front?
 680 |   // Keep exact single validated cell so contracts remain crystal clear and deterministic.
 681 |   interventions.push({
 682 |     interventionId: `INT-IGN-${internal.tick}`,
 683 |     kind: "SECONDARY_IGNITION",
 684 |     tick: internal.tick,
 685 |     simulatedMinutes: internal.simulatedMinutes,
 686 |     appliedAt: now,
 687 |     detail: `Secondary ignition injected at (${resolvedSecondary.row},${resolvedSecondary.col}) — unburned burnable fuel`,
 688 |     before: { coord: resolvedSecondary, state: "UNBURNED" },
 689 |     after: { coord: resolvedSecondary, state: "BURNING", intensityKwM: Math.round(internal.intensities[sIdx]) },
 690 |   });
 691 | 
 692 |   const disruptionHash = deterministicHash(
 693 |     `${internal.tick}:${prevFrom}->${nextFrom}:${prevSpeed}->${nextSpeed}:${failedUnitId ?? "NONE"}:${resolvedSecondary.row},${resolvedSecondary.col}`,
 694 |   );
 695 | 
 696 |   return { failedUnitId, interventions, disruptionHash };
 697 | }
 698 | 
 699 | export function applyWindShiftDisruption(
 700 |   dataset: DatasetVersion,
 701 |   session: SimulationSession,
 702 |   overrideConfig?: Partial<WindShiftDisruptionConfig>,
 703 |   autoFindSecondary = true,
 704 | ): {
 705 |   checkpoint: MissionCheckpointMeta;
 706 |   interventions: MissionIntervention[];
 707 |   failedUnitId: string | null;
 708 |   secondaryIgnition: GridCoord;
 709 |   snapshot: TickSnapshot;
 710 |   invariants: InvariantAuditResult;
 711 | } {
 712 |   if (session.disruptionApplied) {
 713 |     throw new Error(`Disruption already applied to mission ${session.missionId}`);
 714 |   }
 715 | 
 716 |   const effectiveConfig: WindShiftDisruptionConfig = {
 717 |     eventAtMinute: overrideConfig?.eventAtMinute ?? session.disruptionConfig.eventAtMinute,
 718 |     wind: {
 719 |       directionDeltaDeg: overrideConfig?.wind?.directionDeltaDeg ?? session.disruptionConfig.wind.directionDeltaDeg,
 720 |       speedMultiplier: overrideConfig?.wind?.speedMultiplier ?? session.disruptionConfig.wind.speedMultiplier,
 721 |     },
 722 |     failedUnitId: overrideConfig?.failedUnitId ?? session.disruptionConfig.failedUnitId,
 723 |     secondaryIgnition: overrideConfig?.secondaryIgnition
 724 |       ? { ...overrideConfig.secondaryIgnition }
 725 |       : { ...session.disruptionConfig.secondaryIgnition },
 726 |   };
 727 |   session.disruptionConfig = effectiveConfig;
 728 | 
 729 |   // Validate or resolve secondary ignition BEFORE mutating anything
 730 |   const resolvedSecondary = autoFindSecondary
 731 |     ? findValidSecondaryIgnition(dataset, session.internalState, effectiveConfig.secondaryIgnition, 8)
 732 |     : (() => {
 733 |         const res = validateSecondaryIgnition(dataset, session.internalState, effectiveConfig.secondaryIgnition, 8);
 734 |         if (!res.valid) throw new Error(res.reason);
 735 |         return { ...effectiveConfig.secondaryIgnition };
 736 |       })();
 737 | 
 738 |   // Capture exact pre-disruption checkpoint for fair A/B comparison fork
 739 |   const existingChk = session.checkpoints.find((c) => c.meta.tick === session.currentTick);
 740 |   const checkpoint = existingChk ?? createMissionCheckpoint(session);
 741 | 
 742 |   const preBaseline = captureInvariantBaseline(session.internalState);
 743 |   const applied = applyDisruptionPackageToInternal({
 744 |     dataset,
 745 |     internal: session.internalState,
 746 |     env: session.runtimeEnvironment,
 747 |     config: effectiveConfig,
 748 |     resolvedSecondary,
 749 |   });
 750 | 
 751 |   // Invariants checked with dt=0 because disruption must never move any unit or restore state
 752 |   const audit = verifyOperationalInvariants(preBaseline, session.internalState, 0);
 753 |   session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
 754 |   session.invariantBaseline = captureInvariantBaseline(session.internalState);
 755 | 
 756 |   session.disruptionApplied = true;
 757 |   session.failedUnitId = applied.failedUnitId;
 758 |   session.appliedSecondaryIgnition = resolvedSecondary;
 759 |   session.interventionHistory.push(...applied.interventions);
 760 |   session.phase = "DISRUPTED";
 761 |   session.updatedAt = new Date().toISOString();
 762 | 
 763 |   session.dynamicRiskLayer = computeDynamicRiskLayer(
 764 |     dataset,
 765 |     session.scenario,
 766 |     session.runtimeEnvironment,
 767 |     session.currentSimulatedMinutes,
 768 |     session.internalState.fireStates,
 769 |     session.internalState.intensities,
 770 |   );
 771 | 
 772 |   const snap = buildSnapshot(dataset, session.scenario, session.internalState);
 773 |   // Update current tick snapshot in place without resetting history or clock
 774 |   if (session.run.snapshots.length > 0 && session.run.snapshots[session.run.snapshots.length - 1].tick === snap.tick) {
 775 |     session.run.snapshots[session.run.snapshots.length - 1] = snap;
 776 |     session.run.summaries[session.run.summaries.length - 1] = snap.summary;
 777 |   } else {
 778 |     session.run.snapshots.push(snap);
 779 |     session.run.summaries.push(snap.summary);
 780 |   }
 781 |   session.run.latestSnapshot = snap;
 782 |   session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));
 783 |   session.run.updatedAt = session.updatedAt;
 784 | 
 785 |   return {
 786 |     checkpoint: checkpoint.meta,
 787 |     interventions: applied.interventions,
 788 |     failedUnitId: applied.failedUnitId,
 789 |     secondaryIgnition: resolvedSecondary,
 790 |     snapshot: snap,
 791 |     invariants: audit,
 792 |   };
 793 | }
 794 | 
 795 | export function executeMissionReplan(
 796 |   dataset: DatasetVersion,
 797 |   session: SimulationSession,
 798 | ): {
 799 |   record: ReplanDecisionRecord;
 800 |   snapshot: TickSnapshot;
 801 |   changedUnitIds: string[];
 802 |   invariants: InvariantAuditResult;
 803 | } {
 804 |   const preBaseline = captureInvariantBaseline(session.internalState);
 805 |   const { record, changedUnitIds } = executeAdaptiveReplan({
 806 |     dataset,
 807 |     scenario: session.scenario,
 808 |     internal: session.internalState,
 809 |     missionId: session.missionId,
 810 |     runId: session.runId,
 811 |     allowRetargetMoving: true,
 812 |   });
 813 | 
 814 |   // Check zero teleport / zero failed-unit reuse / zero capacity restore during replanning (dt = 0)
 815 |   const audit = verifyOperationalInvariants(preBaseline, session.internalState, 0);
 816 |   session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
 817 |   session.invariantBaseline = captureInvariantBaseline(session.internalState);
 818 | 
 819 |   session.replanHistory.push(record);
 820 |   session.interventionHistory.push({
 821 |     interventionId: `INT-RPL-${record.replanId}`,
 822 |     kind: "AUTONOMOUS_REPLAN",
 823 |     tick: session.currentTick,
 824 |     simulatedMinutes: session.currentSimulatedMinutes,
 825 |     appliedAt: record.createdAt,
 826 |     detail: `${record.strategySelected} assigned ${record.assignmentsCreated.length} unit(s) in ${record.replanningTimeMs} ms (${record.reassignedUnitIds.length} retargeted)`,
 827 |     before: { strategy: record.previousStrategy },
 828 |     after: {
 829 |       strategy: record.strategySelected,
 830 |       replanningTimeMs: record.replanningTimeMs,
 831 |       objectiveScoreJ: record.objectiveScoreJ,
 832 |       reassignedUnitIds: record.reassignedUnitIds,
 833 |     },
 834 |   });
 835 | 
 836 |   session.phase = session.disruptionApplied ? "ADAPTED_RUNNING" : session.phase;
 837 |   session.updatedAt = new Date().toISOString();
 838 | 
 839 |   const snap = buildSnapshot(dataset, session.scenario, session.internalState);
 840 |   if (session.run.snapshots.length > 0 && session.run.snapshots[session.run.snapshots.length - 1].tick === snap.tick) {
 841 |     session.run.snapshots[session.run.snapshots.length - 1] = snap;
 842 |     session.run.summaries[session.run.summaries.length - 1] = snap.summary;
 843 |   }
 844 |   session.run.latestSnapshot = snap;
 845 |   session.run.assignments = session.internalState.assignments.map((a) => ({ ...a, target: { ...a.target } }));
 846 |   session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));
 847 |   session.run.updatedAt = session.updatedAt;
 848 | 
 849 |   return { record, snapshot: snap, changedUnitIds, invariants: audit };
 850 | }
 851 | 
 852 | function computeBranchEvaluationMetrics(params: {
 853 |   dataset: DatasetVersion;
 854 |   scenario: ScenarioConfig;
 855 |   runId: string;
 856 |   policyLabel: WindShiftEvaluationMetrics["policyLabel"];
 857 |   checkpointMeta: MissionCheckpointMeta;
 858 |   internal: SimulationStateInternal;
 859 |   summaries: TickSnapshotSummary[];
 860 |   replanHistory: ReplanDecisionRecord[];
 861 |   invariants: InvariantAuditResult;
 862 |   postDisruptionActiveMinByUnit: Map<string, number>;
 863 |   postDisruptionEligibleMinTotal: number;
 864 |   containedAfterDisruptionMin: number | null;
 865 | }): WindShiftEvaluationMetrics {
 866 |   const { checkpointMeta, internal, summaries, replanHistory, invariants } = params;
 867 |   const last = summaries[summaries.length - 1];
 868 |   const additionalBurnedHectares = Math.max(0, last.burnedHectares - checkpointMeta.burnedHectares);
 869 |   const additionalBurnedFromCheckpointPct =
 870 |     checkpointMeta.burnedHectares > 0
 871 |       ? round2((additionalBurnedHectares / checkpointMeta.burnedHectares) * 100)
 872 |       : 0;
 873 |   const totalResourceConsumed = round2(internal.totalResourceConsumed);
 874 |   const resourceConsumptionDelta = round2(Math.max(0, totalResourceConsumed - checkpointMeta.totalResourceConsumed));
 875 |   const totalTravelM = round2(last.totalTravelM);
 876 |   const totalAdditionalTravelM = round2(Math.max(0, totalTravelM - checkpointMeta.totalTravelM));
 877 | 
 878 |   let postActiveMin = 0;
 879 |   for (const val of params.postDisruptionActiveMinByUnit.values()) postActiveMin += val;
 880 |   const unitUtilisationPct =
 881 |     params.postDisruptionEligibleMinTotal > 0
 882 |       ? round2((postActiveMin / params.postDisruptionEligibleMinTotal) * 100)
 883 |       : 0;
 884 | 
 885 |   const fronts = classifyActiveFireFronts(params.dataset, internal, params.scenario);
 886 |   const totalFronts = fronts.length;
 887 |   const coveredFronts = fronts.filter((f) => f.assignedUnitIds.length > 0).length;
 888 |   const frontCoveragePct =
 889 |     totalFronts > 0
 890 |       ? round2((coveredFronts / totalFronts) * 100)
 891 |       : last.burningCells + last.ignitedCells === 0
 892 |         ? 100
 893 |         : 0;
 894 | 
 895 |   const totalReplanMs = round2(replanHistory.reduce((acc, r) => acc + r.replanningTimeMs, 0));
 896 |   const w = params.scenario.objectiveWeights;
 897 |   const containmentTerm =
 898 |     params.containedAfterDisruptionMin !== null
 899 |       ? params.containedAfterDisruptionMin / 10
 900 |       : Math.max(0, (last.simulatedMinutes - checkpointMeta.simulatedMinutes) / 10);
 901 |   const objectiveScoreJ = round2(
 902 |     w.wA * additionalBurnedHectares +
 903 |       w.wT * containmentTerm +
 904 |       w.wR * resourceConsumptionDelta +
 905 |       w.wD * totalAdditionalTravelM +
 906 |       w.wV * last.assetExposureScore,
 907 |   );
 908 | 
 909 |   return {
 910 |     runId: params.runId,
 911 |     policyLabel: params.policyLabel,
 912 |     checkpointTick: checkpointMeta.tick,
 913 |     checkpointMinutes: checkpointMeta.simulatedMinutes,
 914 |     finalTick: last.tick,
 915 |     finalSimulatedMinutes: last.simulatedMinutes,
 916 |     checkpointBurnedHectares: checkpointMeta.burnedHectares,
 917 |     finalBurnedHectares: last.burnedHectares,
 918 |     additionalBurnedHectares,
 919 |     additionalBurnedFromCheckpointPct,
 920 |     replanningLatencyMs: totalReplanMs,
 921 |     replanCount: replanHistory.length,
 922 |     resourceConsumptionDelta,
 923 |     totalResourceConsumed,
 924 |     totalAdditionalTravelM,
 925 |     totalTravelM,
 926 |     unitUtilisationPct,
 927 |     containedAfterDisruption: params.containedAfterDisruptionMin !== null,
 928 |     containmentTimeAfterDisruptionMin: params.containedAfterDisruptionMin,
 929 |     coveredFronts,
 930 |     totalFronts,
 931 |     frontCoveragePct,
 932 |     objectiveScoreJ,
 933 |     invariants,
 934 |   };
 935 | }
 936 | 
 937 | export function evaluateLiveMission(
 938 |   dataset: DatasetVersion,
 939 |   session: SimulationSession,
 940 | ): WindShiftEvaluationMetrics {
 941 |   const chk = session.checkpoints[0]?.meta ?? {
 942 |     checkpointId: "CHK-INIT",
 943 |     missionId: session.missionId,
 944 |     runId: session.runId,
 945 |     tick: 0,
 946 |     simulatedMinutes: 0,
 947 |     stateHash: computeSimulationStateHash(session.internalState),
 948 |     rngState: session.internalState.rngController.getState(),
 949 |     environment: cloneRuntimeEnvironment(session.runtimeEnvironment),
 950 |     capturedAt: session.createdAt,
 951 |     burnedHectares: session.run.summaries[0]?.burnedHectares ?? 0,
 952 |     burnedCellCount: session.run.summaries[0]?.burnedCells ?? 0,
 953 |     totalResourceConsumed: 0,
 954 |     totalTravelM: 0,
 955 |     unitCount: session.internalState.units.length,
 956 |     activeUnitCount: session.internalState.units.filter((u) => !u.failed).length,
 957 |   };
 958 | 
 959 |   const postTicks = Math.max(1, session.currentTick - chk.tick);
 960 |   const survivingCount = session.internalState.units.filter((u) => !u.failed).length;
 961 |   const postActiveMap = new Map<string, number>();
 962 |   const chkUnits = session.checkpoints[0]?.internalState.units ?? [];
 963 |   for (const u of session.internalState.units) {
 964 |     if (u.failed) continue;
 965 |     const prev = chkUnits.find((c) => c.unitId === u.unitId)?.activeMinutes ?? 0;
 966 |     postActiveMap.set(u.unitId, Math.max(0, u.activeMinutes - prev));
 967 |   }
 968 | 
 969 |   const last = session.run.summaries[session.run.summaries.length - 1];
 970 |   const containedAfter =
 971 |     last.burningCells + last.ignitedCells === 0 && session.currentTick > chk.tick
 972 |       ? session.currentSimulatedMinutes - chk.simulatedMinutes
 973 |       : null;
 974 | 
 975 |   return computeBranchEvaluationMetrics({
 976 |     dataset,
 977 |     scenario: session.scenario,
 978 |     runId: session.runId,
 979 |     policyLabel: "LIVE_MISSION",
 980 |     checkpointMeta: chk,
 981 |     internal: session.internalState,
 982 |     summaries: session.run.summaries,
 983 |     replanHistory: session.replanHistory,
 984 |     invariants: session.lastInvariantAudit,
 985 |     postDisruptionActiveMinByUnit: postActiveMap,
 986 |     postDisruptionEligibleMinTotal: Math.max(1, survivingCount * postTicks * TICK_MINUTES),
 987 |     containedAfterDisruptionMin: containedAfter,
 988 |   });
 989 | }
 990 | 
 991 | function runForkedBranch(params: {
 992 |   dataset: DatasetVersion;
 993 |   scenario: ScenarioConfig;
 994 |   missionId: string;
 995 |   checkpoint: MissionCheckpointInternal;
 996 |   disruptionConfig: WindShiftDisruptionConfig;
 997 |   resolvedSecondary: GridCoord;
 998 |   totalTicks: number;
 999 |   adaptive: boolean;
1000 | }): WindShiftBranchSummary {
1001 |   const { dataset, scenario, missionId, checkpoint, disruptionConfig, resolvedSecondary, totalTicks, adaptive } =
1002 |     params;
1003 | 
1004 |   const branchId: WindShiftBranchSummary["branchId"] = adaptive ? "DYNAMIC_ADAPTED" : "ORIGINAL_STATIC";
1005 |   const branchRunId = `${checkpoint.meta.runId}-${adaptive ? "ADAPTED" : "STATIC"}`;
1006 | 
1007 |   // Clone EXACT engine state + PRNG integer state + runtime environment from checkpoint
1008 |   const internal = cloneSimulationState(checkpoint.internalState);
1009 |   const env = cloneRuntimeEnvironment(checkpoint.runtimeEnvironment);
1010 |   internal.runtimeEnvironment = env;
1011 | 
1012 |   const initialBranchHash = computeSimulationStateHash(internal);
1013 |   const initialRngState = internal.rngController.getState();
1014 | 
1015 |   let baseline = captureInvariantBaseline(internal);
1016 |   let audit = emptyAudit();
1017 | 
1018 |   // Apply IDENTICAL disruption package to BOTH branches
1019 |   const applied = applyDisruptionPackageToInternal({
1020 |     dataset,
1021 |     internal,
1022 |     env,
1023 |     config: disruptionConfig,
1024 |     resolvedSecondary,
1025 |   });
1026 |   audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
1027 |   baseline = captureInvariantBaseline(internal);
1028 | 
1029 |   const replanHistory: ReplanDecisionRecord[] = [];
1030 |   const startActiveByUnit = new Map<string, number>();
1031 |   for (const u of internal.units) startActiveByUnit.set(u.unitId, u.activeMinutes);
1032 | 
1033 |   if (adaptive) {
1034 |     const { record } = executeAdaptiveReplan({
1035 |       dataset,
1036 |       scenario,
1037 |       internal,
1038 |       missionId,
1039 |       runId: branchRunId,
1040 |       allowRetargetMoving: true,
1041 |     });
1042 |     audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
1043 |     baseline = captureInvariantBaseline(internal);
1044 |     replanHistory.push(record);
1045 |   }
1046 | 
1047 |   const summaries: TickSnapshotSummary[] = [buildSnapshot(dataset, scenario, internal).summary];
1048 |   let eligibleUnitMinTotal = 0;
1049 |   let containedAfterDisruptionMin: number | null = null;
1050 |   const remainingTicks = Math.max(0, totalTicks - checkpoint.meta.tick);
1051 | 
1052 |   for (let t = 0; t < remainingTicks; t++) {
1053 |     // Track operational denominator excluding permanently failed units
1054 |     const nonFailed = internal.units.filter((u) => !u.failed).length;
1055 |     eligibleUnitMinTotal += nonFailed * TICK_MINUTES;
1056 | 
1057 |     const snap = stepSimulationTick(dataset, scenario, internal);
1058 |     audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, TICK_MINUTES));
1059 |     baseline = captureInvariantBaseline(internal);
1060 |     summaries.push(snap.summary);
1061 | 
1062 |     if (
1063 |       containedAfterDisruptionMin === null &&
1064 |       snap.summary.burningCells + snap.summary.ignitedCells === 0
1065 |     ) {
1066 |       containedAfterDisruptionMin = internal.simulatedMinutes - checkpoint.meta.simulatedMinutes;
1067 |     }
1068 | 
1069 |     // Periodic autonomous reassessment: only retarget moving units if an active front is uncovered
1070 |     if (adaptive && (t + 1) % 2 === 0 && snap.summary.burningCells + snap.summary.ignitedCells > 0) {
1071 |       const currentFronts = classifyActiveFireFronts(dataset, internal, scenario);
1072 |       const hasUncovered = currentFronts.some((f) => f.assignedUnitIds.length === 0);
1073 |       const { record } = executeAdaptiveReplan({
1074 |         dataset,
1075 |         scenario,
1076 |         internal,
1077 |         missionId,
1078 |         runId: branchRunId,
1079 |         allowRetargetMoving: hasUncovered,
1080 |       });
1081 |       audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
1082 |       baseline = captureInvariantBaseline(internal);
1083 |       if (record.assignmentsCreated.length > 0) {
1084 |         replanHistory.push(record);
1085 |       }
1086 |     }
1087 |   }
1088 | 
1089 |   const postActiveByUnit = new Map<string, number>();
1090 |   for (const u of internal.units) {
1091 |     if (u.failed) continue;
1092 |     postActiveByUnit.set(u.unitId, Math.max(0, u.activeMinutes - (startActiveByUnit.get(u.unitId) ?? 0)));
1093 |   }
1094 | 
1095 |   const finalSnapshot = buildSnapshot(dataset, scenario, internal);
1096 |   const metrics = computeBranchEvaluationMetrics({
1097 |     dataset,
1098 |     scenario,
1099 |     runId: branchRunId,
1100 |     policyLabel: branchId,
1101 |     checkpointMeta: checkpoint.meta,
1102 |     internal,
1103 |     summaries,
1104 |     replanHistory,
1105 |     invariants: audit,
1106 |     postDisruptionActiveMinByUnit: postActiveByUnit,
1107 |     postDisruptionEligibleMinTotal: Math.max(1, eligibleUnitMinTotal),
1108 |     containedAfterDisruptionMin,
1109 |   });
1110 | 
1111 |   return {
1112 |     branchId,
1113 |     label: adaptive ? "Dynamic Adapted Strategy (Multi-Front L3)" : `Original Static Strategy (${scenario.strategyId})`,
1114 |     strategyUsed: adaptive ? "MULTI_FRONT_ADAPTIVE" : scenario.strategyId,
1115 |     initialBranchHash,
1116 |     initialRngState,
1117 |     disruptionHash: applied.disruptionHash,
1118 |     metrics,
1119 |     summaries,
1120 |     replanHistory,
1121 |     finalSnapshot,
1122 |   };
1123 | }
1124 | 
1125 | export function runFairWindShiftComparison(
1126 |   dataset: DatasetVersion,
1127 |   session: SimulationSession,
1128 |   checkpointTick?: number,
1129 | ): WindShiftComparisonResult {
1130 |   const checkpoint =
1131 |     (checkpointTick !== undefined
1132 |       ? session.checkpoints.find((c) => c.meta.tick === checkpointTick)
1133 |       : session.checkpoints[0]) ??
1134 |     createMissionCheckpoint(session);
1135 | 
1136 |   // Resolve secondary ignition once against the checkpoint so BOTH branches get the exact same cell
1137 |   const resolvedSecondary = session.appliedSecondaryIgnition
1138 |     ? session.appliedSecondaryIgnition
1139 |     : findValidSecondaryIgnition(dataset, checkpoint.internalState, session.disruptionConfig.secondaryIgnition, 8);
1140 | 
1141 |   const baselineBranch = runForkedBranch({
1142 |     dataset,
1143 |     scenario: session.scenario,
1144 |     missionId: session.missionId,
1145 |     checkpoint,
1146 |     disruptionConfig: session.disruptionConfig,
1147 |     resolvedSecondary,
1148 |     totalTicks: session.totalTicks,
1149 |     adaptive: false,
1150 |   });
1151 | 
1152 |   const adaptiveBranch = runForkedBranch({
1153 |     dataset,
1154 |     scenario: session.scenario,
1155 |     missionId: session.missionId,
1156 |     checkpoint,
1157 |     disruptionConfig: session.disruptionConfig,
1158 |     resolvedSecondary,
1159 |     totalTicks: session.totalTicks,
1160 |     adaptive: true,
1161 |   });
1162 | 
1163 |   const fairnessVerified =
1164 |     baselineBranch.initialBranchHash === adaptiveBranch.initialBranchHash &&
1165 |     baselineBranch.initialBranchHash === checkpoint.meta.stateHash &&
1166 |     baselineBranch.initialRngState === adaptiveBranch.initialRngState &&
1167 |     baselineBranch.disruptionHash === adaptiveBranch.disruptionHash &&
1168 |     baselineBranch.metrics.invariants.passed &&
1169 |     adaptiveBranch.metrics.invariants.passed;
1170 | 
1171 |   const baseAdd = baselineBranch.metrics.additionalBurnedHectares;
1172 |   const adaptAdd = adaptiveBranch.metrics.additionalBurnedHectares;
1173 |   const deltaBurnedHaSaved = round2(baseAdd - adaptAdd);
1174 |   const deltaBurnedPct = baseAdd > 0 ? round2(((baseAdd - adaptAdd) / baseAdd) * 100) : null;
1175 | 
1176 |   const result: WindShiftComparisonResult = {
1177 |     comparisonId: `WCMP-${session.missionId.slice(-6)}-${Date.now().toString(36).toUpperCase()}`,
1178 |     missionId: session.missionId,
1179 |     checkpointId: checkpoint.meta.checkpointId,
1180 |     checkpointTick: checkpoint.meta.tick,
1181 |     checkpointMinutes: checkpoint.meta.simulatedMinutes,
1182 |     checkpointHash: checkpoint.meta.stateHash,
1183 |     checkpointRngState: checkpoint.meta.rngState,
1184 |     disruption: {
1185 |       ...session.disruptionConfig,
1186 |       secondaryIgnition: { ...resolvedSecondary },
1187 |     },
1188 |     baselineBranch,
1189 |     adaptiveBranch,
1190 |     deltaBurnedHaSaved,
1191 |     deltaBurnedPct,
1192 |     deltaTravelM: round2(adaptiveBranch.metrics.totalAdditionalTravelM - baselineBranch.metrics.totalAdditionalTravelM),
1193 |     deltaResourceConsumed: round2(
1194 |       adaptiveBranch.metrics.resourceConsumptionDelta - baselineBranch.metrics.resourceConsumptionDelta,
1195 |     ),
1196 |     deltaObjectiveJ: round2(adaptiveBranch.metrics.objectiveScoreJ - baselineBranch.metrics.objectiveScoreJ),
1197 |     fairnessVerified,
1198 |     methodologyNote:
1199 |       "Both branches forked from the identical pre-disruption checkpoint (exact grid arrays, unit states/positions/capacities/cooldowns, runtime environment, and Mulberry32 PRNG integer state) and received the identical disruption package (same wind reversal, speed multiplier, failed unit, and secondary ignition). Only the containment policy differs.",
1200 |     createdAt: new Date().toISOString(),
1201 |   };
1202 | 
1203 |   session.comparison = result;
1204 |   session.updatedAt = new Date().toISOString();
1205 |   return result;
1206 | }
1207 | 
1208 | export function serializeMissionState(
1209 |   dataset: DatasetVersion,
1210 |   session: SimulationSession,
1211 | ): WindShiftMissionState {
1212 |   const activeFronts = classifyActiveFireFronts(dataset, session.internalState, session.scenario).map(
1213 |     ({ cells: _cells, ...meta }) => meta,
1214 |   );
1215 |   const { snapshots, ...runRest } = session.run;
1216 |   const evaluation = evaluateLiveMission(dataset, session);
1217 |   return {
1218 |     missionId: session.missionId,
1219 |     runId: session.runId,
1220 |     title: session.title,
1221 |     phase: session.phase,
1222 |     status: session.status,
1223 |     currentTick: session.currentTick,
1224 |     totalTicks: session.totalTicks,
1225 |     currentSimulatedMinutes: session.currentSimulatedMinutes,
1226 |     disruptionAtTick: Math.round(session.disruptionConfig.eventAtMinute / TICK_MINUTES),
1227 |     disruptionAtMinute: session.disruptionConfig.eventAtMinute,
1228 |     disruptionApplied: session.disruptionApplied,
1229 |     disruptionConfig: {
1230 |       ...session.disruptionConfig,
1231 |       wind: { ...session.disruptionConfig.wind },
1232 |       secondaryIgnition: { ...session.disruptionConfig.secondaryIgnition },
1233 |     },
1234 |     appliedSecondaryIgnition: session.appliedSecondaryIgnition
1235 |       ? { ...session.appliedSecondaryIgnition }
1236 |       : null,
1237 |     failedUnitId: session.failedUnitId,
1238 |     runtimeEnvironment: cloneRuntimeEnvironment(session.runtimeEnvironment),
1239 |     immutableScenarioWeather: { ...session.scenario.weather },
1240 |     checkpoint: session.checkpoints[0]?.meta ?? null,
1241 |     interventionHistory: session.interventionHistory.map((i) => ({ ...i })),
1242 |     replanHistory: session.replanHistory.map((r) => ({ ...r })),
1243 |     activeFronts,
1244 |     dynamicRiskSummary: summarizeRiskLayer(session.dynamicRiskLayer),
1245 |     evaluation,
1246 |     comparison: session.comparison,
1247 |     invariants: session.lastInvariantAudit,
1248 |     run: {
1249 |       ...runRest,
1250 |       snapshotCount: snapshots.length,
1251 |     },
1252 |     latestSnapshot: session.run.latestSnapshot,
1253 |     createdAt: session.createdAt,
1254 |     updatedAt: session.updatedAt,
1255 |     disclaimer: DECISION_SUPPORT_DISCLAIMER,
1256 |   };
1257 | }
1258 | 
```
