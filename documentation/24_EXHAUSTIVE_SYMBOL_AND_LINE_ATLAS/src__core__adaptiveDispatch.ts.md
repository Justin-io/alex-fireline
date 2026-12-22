# Line-by-Line Atlas: `src/core/adaptiveDispatch.ts`

- **File**: [`src/core/adaptiveDispatch.ts`](../../src/core/adaptiveDispatch.ts)
- **Total Lines**: `714`
- **Imports**: `4` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `5` · **Constants**: `1`



## Imports
- `L5–L19`: `import {   AssignmentRecord,   DatasetVersion,   DispatchStrategyId,   FireFrontCluster,   FireUnit,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   `
- `L20–L26`: `import {   FIRE_STATE_TO_CODE,   SimulationStateInternal,   getEffectiveWindFromEnv,   solveMinimumCostMatching,   transitionUnitState, } from ".`
- `L27–L27`: `import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";`
- `L28–L28`: `import { NEIGHBOURS_8, RouteResult, findRouteAStar } from "./routing";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L30–L37` | `FRONT_LABELS` | `const FRONT_LABELS = [` |

## Types, Interfaces & Enums
### interface `CandidatePlan` (`L283–L295`)
- **Body (11 lines)**: `strategyLabel: DispatchStrategyId \| "MULTI_FRONT_ADAPTIVE";`, `assignments: Array<{`, `unit: FireUnit;`, `target: GridCoord;`, `frontId: string;`, `urgency: number;`, `routeRes: RouteResult;`, `costScore: number;`, `}>;`, `objectiveScoreJ: number;`, `coveredFrontIds: Set<string>;`

## Function, Class & Component Breakdown
### export function `classifyActiveFireFronts` (`L43–L214`, 172 lines)
```ts
export function classifyActiveFireFronts(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  scenario: ScenarioConfig,
): FireFrontCluster[]
```
- **Comment**: Connected-component clustering over active IGNITED/BURNING cells (within Chebyshev radius 2) so physically separated ignitions become distinct tactical fronts.
- **Calls**: `Uint8Array`, `ceil`, `cellIndex`, `clamp`, `cos`, `filter`, `floor`, `fronts`, `getEffectiveWindFromEnv`, `hypot`, `inBounds`, `intensity`, `map`, `max`, `min`, `padStart`, `pop`, `push`, `reduce`, `round`, `round2`, `round3`, `sin`, `slice`

### function `selectTargetAnchorsForFront` (`L216–L221`, 6 lines)
```ts
function selectTargetAnchorsForFront(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  front: FireFrontCluster,
  maxTargets: number,
): Array<{ coord: GridCoord; frontId: string; frontPriority: number; urgency: number }>
```
- **Calls**: *(none)*

### export function `isUnitEligibleForReplan` (`L261–L261`, 1 lines)
```ts
export function isUnitEligibleForReplan(unit: FireUnit): { eligible: boolean; reason: string }
```
- **Calls**: *(none)*

### function `buildResourceDeficits` (`L297–L329`, 33 lines)
```ts
function buildResourceDeficits(
  internal: SimulationStateInternal,
  fronts: FireFrontCluster[],
): ResourceDeficitReport
```
- **Calls**: `filter`, `fleet`, `front`, `isUnitEligibleForReplan`, `join`, `map`, `reduce`, `roster`, `round2`, `unit`

### export function `executeAdaptiveReplan` (`L337–L344`, 8 lines)
```ts
export function executeAdaptiveReplan(params:
```
- **Comment**: Compute and apply deterministic multi-front autonomous reallocation directly onto `internal`. Evaluates candidate strategies (`PRIORITY_WEIGHTED_L2`, `OPTIMISED_L3`, `MULTI_FRONT_ADAPTIVE`) using the weighted objective J and applies the lowest-J feasible plan 
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Autonomous Multi-Front Resource Allocation & Dynamic Strategy Supervisor.
   2 | // Pure deterministic optimization over surviving operational units using A* routing
   3 | // strictly from each unit's exact current position. Never creates units or restores capacity.
   4 | 
   5 | import {
   6 |   AssignmentRecord,
   7 |   DatasetVersion,
   8 |   DispatchStrategyId,
   9 |   FireFrontCluster,
  10 |   FireUnit,
  11 |   GRID_HEIGHT,
  12 |   GRID_WIDTH,
  13 |   GridCoord,
  14 |   ReplanDecisionRecord,
  15 |   ResourceDeficitReport,
  16 |   ScenarioConfig,
  17 |   TOTAL_CELLS,
  18 |   UnitState,
  19 | } from "./contracts";
  20 | import {
  21 |   FIRE_STATE_TO_CODE,
  22 |   SimulationStateInternal,
  23 |   getEffectiveWindFromEnv,
  24 |   solveMinimumCostMatching,
  25 |   transitionUnitState,
  26 | } from "./physics";
  27 | import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";
  28 | import { NEIGHBOURS_8, RouteResult, findRouteAStar } from "./routing";
  29 | 
  30 | const FRONT_LABELS = [
  31 |   "Division Alpha (Primary)",
  32 |   "Division Bravo (Secondary)",
  33 |   "Division Charlie",
  34 |   "Division Delta",
  35 |   "Division Echo",
  36 |   "Division Foxtrot",
  37 | ];
  38 | 
  39 | /**
  40 |  * Connected-component clustering over active IGNITED/BURNING cells (within Chebyshev radius 2)
  41 |  * so physically separated ignitions become distinct tactical fronts.
  42 |  */
  43 | export function classifyActiveFireFronts(
  44 |   dataset: DatasetVersion,
  45 |   internal: SimulationStateInternal,
  46 |   scenario: ScenarioConfig,
  47 | ): FireFrontCluster[] {
  48 |   const visited = new Uint8Array(TOTAL_CELLS);
  49 |   const rawClusters: Array<{
  50 |     cells: GridCoord[];
  51 |     activeFrontCells: GridCoord[];
  52 |     peakI: number;
  53 |     sumI: number;
  54 |     assetScore: number;
  55 |     spreadScore: number;
  56 |   }> = [];
  57 | 
  58 |   const env = internal.runtimeEnvironment;
  59 |   const wind = env ? getEffectiveWindFromEnv(env, internal.simulatedMinutes) : null;
  60 |   const windToRad = wind ? (wind.toDeg * Math.PI) / 180 : 0;
  61 |   const wdr = -Math.cos(windToRad);
  62 |   const wdc = Math.sin(windToRad);
  63 | 
  64 |   for (let r = 0; r < GRID_HEIGHT; r++) {
  65 |     for (let c = 0; c < GRID_WIDTH; c++) {
  66 |       const startIdx = cellIndex(r, c);
  67 |       if (visited[startIdx]) continue;
  68 |       const fs = internal.fireStates[startIdx];
  69 |       if (fs !== FIRE_STATE_TO_CODE.IGNITED && fs !== FIRE_STATE_TO_CODE.BURNING) continue;
  70 | 
  71 |       const queue: number[] = [startIdx];
  72 |       visited[startIdx] = 1;
  73 |       const cells: GridCoord[] = [];
  74 |       const activeFrontCells: GridCoord[] = [];
  75 |       let peakI = 0;
  76 |       let sumI = 0;
  77 |       let spreadScore = 0;
  78 |       let assetScore = 0;
  79 | 
  80 |       while (queue.length > 0) {
  81 |         const curr = queue.pop()!;
  82 |         const cr = Math.floor(curr / GRID_WIDTH);
  83 |         const cc = curr % GRID_WIDTH;
  84 |         const inten = internal.intensities[curr];
  85 |         cells.push({ row: cr, col: cc });
  86 |         peakI = Math.max(peakI, inten);
  87 |         sumI += inten;
  88 | 
  89 |         let unburnedNbrs = 0;
  90 |         let downwindUnburned = 0;
  91 |         for (const n of NEIGHBOURS_8) {
  92 |           const nr = cr + n.dr;
  93 |           const nc = cc + n.dc;
  94 |           if (!inBounds(nr, nc)) continue;
  95 |           const nIdx = cellIndex(nr, nc);
  96 |           if (internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.UNBURNED && dataset.burnableMask[nIdx] === 1) {
  97 |             unburnedNbrs++;
  98 |             if (wind) {
  99 |               const len = Math.hypot(n.dr, n.dc) || 1;
 100 |               const align = (n.dr * wdr + n.dc * wdc) / len;
 101 |               if (align > 0.25) downwindUnburned += align;
 102 |             }
 103 |           }
 104 |         }
 105 |         if (unburnedNbrs > 0) {
 106 |           activeFrontCells.push({ row: cr, col: cc });
 107 |           spreadScore += unburnedNbrs * 0.4 + downwindUnburned * (wind ? wind.speedMps / 6 : 1);
 108 |         }
 109 | 
 110 |         for (const a of dataset.assets) {
 111 |           const dist = Math.hypot(a.row - cr, a.col - cc);
 112 |           if (dist < 22) {
 113 |             const localExp = a.priorityWeight * (1 - dist / 22);
 114 |             if (localExp > assetScore) assetScore = localExp;
 115 |           }
 116 |         }
 117 | 
 118 |         // Merge cells within Chebyshev radius 2 (same heuristic as dispatch.ts clusters)
 119 |         for (let dr = -2; dr <= 2; dr++) {
 120 |           for (let dc = -2; dc <= 2; dc++) {
 121 |             const nr = cr + dr;
 122 |             const nc = cc + dc;
 123 |             if (!inBounds(nr, nc)) continue;
 124 |             const nIdx = cellIndex(nr, nc);
 125 |             if (
 126 |               !visited[nIdx] &&
 127 |               (internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.IGNITED ||
 128 |                 internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.BURNING)
 129 |             ) {
 130 |               visited[nIdx] = 1;
 131 |               queue.push(nIdx);
 132 |             }
 133 |           }
 134 |         }
 135 |       }
 136 | 
 137 |       rawClusters.push({
 138 |         cells,
 139 |         activeFrontCells,
 140 |         peakI,
 141 |         sumI,
 142 |         assetScore: round3(assetScore),
 143 |         spreadScore: round3(spreadScore),
 144 |       });
 145 |     }
 146 |   }
 147 | 
 148 |   const survivingUnits = internal.units.filter((u) => !u.failed && u.remainingCapacity > 0.5).length;
 149 | 
 150 |   const scored = rawClusters
 151 |     .map((cl) => {
 152 |       const sumR = cl.cells.reduce((acc, p) => acc + p.row, 0);
 153 |       const sumC = cl.cells.reduce((acc, p) => acc + p.col, 0);
 154 |       const centroid: GridCoord = {
 155 |         row: Math.round(sumR / cl.cells.length),
 156 |         col: Math.round(sumC / cl.cells.length),
 157 |       };
 158 |       const avgI = Math.round(cl.sumI / cl.cells.length);
 159 |       const wV = Math.max(0.5, scenario.objectiveWeights.wV);
 160 |       // Initial-attack containment leverage: small young fronts (spot fires) can be snuffed in 1 pass before blowing up
 161 |       const nascentSpotBonus = cl.cells.length <= 4 ? 14 : cl.cells.length <= 8 ? 5 : 0;
 162 |       const priorityScore = round2(
 163 |         nascentSpotBonus +
 164 |           clamp(cl.peakI / 500, 0.2, 8) * 1.4 +
 165 |           cl.activeFrontCells.length * 0.45 +
 166 |           cl.spreadScore * 0.65 +
 167 |           cl.assetScore * wV * 1.8,
 168 |       );
 169 |       // Demand scales with active front cells + intensity (bounded for realism)
 170 |       const requiredUnits = Math.max(
 171 |         1,
 172 |         Math.min(Math.max(2, survivingUnits), Math.ceil(cl.activeFrontCells.length / 4) + (cl.peakI > 2000 ? 1 : 0)),
 173 |       );
 174 |       return {
 175 |         cl,
 176 |         centroid,
 177 |         avgI,
 178 |         priorityScore,
 179 |         requiredUnits,
 180 |       };
 181 |     })
 182 |     .sort((a, b) => b.priorityScore - a.priorityScore)
 183 |     .slice(0, 6);
 184 | 
 185 |   return scored.map((item, idx) => {
 186 |     const frontId = `FRONT-${String(idx + 1).padStart(2, "0")}`;
 187 |     const assignedUnitIds = internal.units
 188 |       .filter(
 189 |         (u) =>
 190 |           !u.failed &&
 191 |           u.state !== UnitState.UNAVAILABLE &&
 192 |           u.frontId === frontId &&
 193 |           (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
 194 |       )
 195 |       .map((u) => u.unitId);
 196 | 
 197 |     return {
 198 |       frontId,
 199 |       label: FRONT_LABELS[idx] ?? `Division ${idx + 1}`,
 200 |       cellCount: item.cl.cells.length,
 201 |       activeFrontCells: item.cl.activeFrontCells.length,
 202 |       centroid: item.centroid,
 203 |       peakIntensityKwM: Math.round(item.cl.peakI),
 204 |       avgIntensityKwM: item.avgI,
 205 |       spreadPotentialScore: item.cl.spreadScore,
 206 |       assetExposureScore: item.cl.assetScore,
 207 |       priorityScore: item.priorityScore,
 208 |       assignedUnitIds,
 209 |       requiredUnits: item.requiredUnits,
 210 |       deficitUnits: Math.max(0, item.requiredUnits - assignedUnitIds.length),
 211 |       cells: item.cl.activeFrontCells.length > 0 ? item.cl.activeFrontCells : item.cl.cells,
 212 |     };
 213 |   });
 214 | }
 215 | 
 216 | function selectTargetAnchorsForFront(
 217 |   dataset: DatasetVersion,
 218 |   internal: SimulationStateInternal,
 219 |   front: FireFrontCluster,
 220 |   maxTargets: number,
 221 | ): Array<{ coord: GridCoord; frontId: string; frontPriority: number; urgency: number }> {
 222 |   const env = internal.runtimeEnvironment;
 223 |   const wind = env ? getEffectiveWindFromEnv(env, internal.simulatedMinutes) : null;
 224 |   const windToRad = wind ? (wind.toDeg * Math.PI) / 180 : 0;
 225 |   const wdr = -Math.cos(windToRad);
 226 |   const wdc = Math.sin(windToRad);
 227 | 
 228 |   const scoredCells = front.cells.map((coord) => {
 229 |     const idx = cellIndex(coord.row, coord.col);
 230 |     const inten = internal.intensities[idx];
 231 |     let assetProx = 0;
 232 |     for (const a of dataset.assets) {
 233 |       const dist = Math.hypot(a.row - coord.row, a.col - coord.col);
 234 |       if (dist < 22) assetProx = Math.max(assetProx, a.priorityWeight * (1 - dist / 22));
 235 |     }
 236 |     let windAlignBonus = 0;
 237 |     if (wind) {
 238 |       const dr = coord.row - front.centroid.row;
 239 |       const dc = coord.col - front.centroid.col;
 240 |       const d = Math.hypot(dr, dc);
 241 |       if (d > 0.1) windAlignBonus = Math.max(0, (dr * wdr + dc * wdc) / d) * 2.4;
 242 |     }
 243 |     const urgency = round3(
 244 |       front.priorityScore * 0.35 + (inten / 1200) * 1.1 + assetProx * 3.2 + windAlignBonus,
 245 |     );
 246 |     return { coord, frontId: front.frontId, frontPriority: front.priorityScore, urgency };
 247 |   });
 248 | 
 249 |   scoredCells.sort((a, b) => b.urgency - a.urgency);
 250 |   const picked: typeof scoredCells = [];
 251 |   for (const cand of scoredCells) {
 252 |     const tooClose = picked.some(
 253 |       (p) => Math.hypot(p.coord.row - cand.coord.row, p.coord.col - cand.coord.col) < 2.2,
 254 |     );
 255 |     if (!tooClose || picked.length === 0) picked.push(cand);
 256 |     if (picked.length >= maxTargets) break;
 257 |   }
 258 |   return picked;
 259 | }
 260 | 
 261 | export function isUnitEligibleForReplan(unit: FireUnit): { eligible: boolean; reason: string } {
 262 |   if (unit.failed) {
 263 |     return { eligible: false, reason: "Permanently failed unit (hard lockout)" };
 264 |   }
 265 |   if (unit.state === UnitState.UNAVAILABLE) {
 266 |     return { eligible: false, reason: "Unit state is UNAVAILABLE" };
 267 |   }
 268 |   if (unit.remainingCapacity <= 0.5) {
 269 |     return { eligible: false, reason: "Remaining capacity depleted" };
 270 |   }
 271 |   if (unit.state === UnitState.COOLDOWN || unit.cooldownRemainingMin > 0) {
 272 |     return {
 273 |       eligible: false,
 274 |       reason: `Cooldown active (${unit.cooldownRemainingMin} min remaining)`,
 275 |     };
 276 |   }
 277 |   if (unit.state === UnitState.SUPPRESSING) {
 278 |     return { eligible: false, reason: "Completing active suppression pass" };
 279 |   }
 280 |   return { eligible: true, reason: "Eligible surviving operational unit" };
 281 | }
 282 | 
 283 | interface CandidatePlan {
 284 |   strategyLabel: DispatchStrategyId | "MULTI_FRONT_ADAPTIVE";
 285 |   assignments: Array<{
 286 |     unit: FireUnit;
 287 |     target: GridCoord;
 288 |     frontId: string;
 289 |     urgency: number;
 290 |     routeRes: RouteResult;
 291 |     costScore: number;
 292 |   }>;
 293 |   objectiveScoreJ: number;
 294 |   coveredFrontIds: Set<string>;
 295 | }
 296 | 
 297 | function buildResourceDeficits(
 298 |   internal: SimulationStateInternal,
 299 |   fronts: FireFrontCluster[],
 300 | ): ResourceDeficitReport {
 301 |   const surviving = internal.units.filter((u) => !u.failed && u.remainingCapacity > 0.5);
 302 |   const eligible = surviving.filter((u) => isUnitEligibleForReplan(u).eligible);
 303 |   const failedUnits = internal.units.filter((u) => u.failed).length;
 304 |   const cooldownUnits = surviving.filter((u) => u.state === UnitState.COOLDOWN || u.cooldownRemainingMin > 0).length;
 305 |   const suppressingUnits = surviving.filter((u) => u.state === UnitState.SUPPRESSING).length;
 306 |   const totalRemainingCapacity = round2(surviving.reduce((acc, u) => acc + u.remainingCapacity, 0));
 307 | 
 308 |   const uncoveredFrontIds = fronts.filter((f) => f.assignedUnitIds.length === 0).map((f) => f.frontId);
 309 |   const unmetFrontDemandUnits = fronts.reduce((acc, f) => acc + f.deficitUnits, 0);
 310 | 
 311 |   const summary =
 312 |     uncoveredFrontIds.length > 0
 313 |       ? `Surviving fleet (${surviving.length}/${internal.units.length}, ${totalRemainingCapacity} cap left) leaves ${uncoveredFrontIds.join(", ")} without immediate coverage. Unmet demand: ${unmetFrontDemandUnits} unit(s). No extra units created.`
 314 |       : unmetFrontDemandUnits > 0
 315 |         ? `All ${fronts.length} active front(s) covered by surviving roster (${surviving.length}/${internal.units.length}, ${totalRemainingCapacity} cap left), but total demand exceeds capacity by ${unmetFrontDemandUnits} unit(s).`
 316 |         : `All ${fronts.length} active front(s) adequately covered using ${surviving.length} surviving unit(s) (${totalRemainingCapacity} cap remaining).`;
 317 | 
 318 |   return {
 319 |     totalSurvivingUnits: surviving.length,
 320 |     eligibleUnitsNow: eligible.length,
 321 |     failedUnits,
 322 |     cooldownUnits,
 323 |     suppressingUnits,
 324 |     totalRemainingCapacity,
 325 |     unmetFrontDemandUnits,
 326 |     uncoveredFrontIds,
 327 |     summary,
 328 |   };
 329 | }
 330 | 
 331 | /**
 332 |  * Compute and apply deterministic multi-front autonomous reallocation directly onto `internal`.
 333 |  * Evaluates candidate strategies (`PRIORITY_WEIGHTED_L2`, `OPTIMISED_L3`, `MULTI_FRONT_ADAPTIVE`)
 334 |  * using the weighted objective J and applies the lowest-J feasible plan starting from each unit's
 335 |  * exact current coordinates (`unit.position`). Never introduces new units or touches failed/cooldown units.
 336 |  */
 337 | export function executeAdaptiveReplan(params: {
 338 |   dataset: DatasetVersion;
 339 |   scenario: ScenarioConfig;
 340 |   internal: SimulationStateInternal;
 341 |   missionId: string;
 342 |   runId: string;
 343 |   allowRetargetMoving?: boolean;
 344 | }): {
 345 |   record: ReplanDecisionRecord;
 346 |   fronts: FireFrontCluster[];
 347 |   changedUnitIds: string[];
 348 | } {
 349 |   const startWall = typeof performance !== "undefined" ? performance.now() : Date.now();
 350 |   const { dataset, scenario, internal, missionId, runId } = params;
 351 |   const allowRetargetMoving = params.allowRetargetMoving ?? true;
 352 |   const fronts = classifyActiveFireFronts(dataset, internal, scenario);
 353 |   const skippedUnitIds: Array<{ unitId: string; reason: string }> = [];
 354 |   const eligibleUnits: FireUnit[] = [];
 355 | 
 356 |   for (const unit of internal.units) {
 357 |     const check = isUnitEligibleForReplan(unit);
 358 |     if (!check.eligible) {
 359 |       skippedUnitIds.push({ unitId: unit.unitId, reason: check.reason });
 360 |       continue;
 361 |     }
 362 |     if (!allowRetargetMoving && (unit.state === UnitState.ASSIGNED || unit.state === UnitState.MOVING)) {
 363 |       skippedUnitIds.push({ unitId: unit.unitId, reason: "Committed en route (anti-thrash hysteresis)" });
 364 |       continue;
 365 |     }
 366 |     // Avoid pulling a moving unit that is already <= 2 steps from arrival unless a front has 0 units
 367 |     if (
 368 |       unit.state === UnitState.MOVING &&
 369 |       unit.route.length > 0 &&
 370 |       unit.route.length - unit.routeIndex <= 3 &&
 371 |       fronts.every((f) => f.assignedUnitIds.length > 0)
 372 |     ) {
 373 |       skippedUnitIds.push({ unitId: unit.unitId, reason: "Near arrival on covered front (completing intercept)" });
 374 |       continue;
 375 |     }
 376 |     eligibleUnits.push(unit);
 377 |   }
 378 | 
 379 |   const avoidBurningSet = new Set<number>();
 380 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 381 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) avoidBurningSet.add(i);
 382 |   }
 383 | 
 384 |   // Keep target pool compact & balanced across fronts for sub-50ms deterministic optimization
 385 |   const targetPool: Array<{ coord: GridCoord; frontId: string; frontPriority: number; urgency: number }> = [];
 386 |   if (fronts.length > 0) {
 387 |     const perFrontQuota = fronts.length === 1 ? Math.min(6, Math.max(2, eligibleUnits.length)) : Math.max(1, Math.min(3, Math.ceil((eligibleUnits.length + 1) / fronts.length)));
 388 |     for (const front of fronts) {
 389 |       const anchors = selectTargetAnchorsForFront(dataset, internal, front, perFrontQuota);
 390 |       targetPool.push(...anchors);
 391 |     }
 392 |     // Guarantee slot count >= min(eligibleUnits.length, max useful targets) by expanding primary front if needed
 393 |     if (targetPool.length < eligibleUnits.length && fronts[0]) {
 394 |       const existingKeys = new Set(targetPool.map((t) => `${t.coord.row},${t.coord.col}`));
 395 |       for (const front of fronts) {
 396 |         for (const c of front.cells) {
 397 |           const k = `${c.row},${c.col}`;
 398 |           if (existingKeys.has(k)) continue;
 399 |           const tooClose = targetPool.some((t) => Math.hypot(t.coord.row - c.row, t.coord.col - c.col) < 1.5);
 400 |           if (!tooClose) {
 401 |             existingKeys.add(k);
 402 |             targetPool.push({
 403 |               coord: c,
 404 |               frontId: front.frontId,
 405 |               frontPriority: front.priorityScore,
 406 |               urgency: round3(front.priorityScore * 0.35 + internal.intensities[cellIndex(c.row, c.col)] / 1200),
 407 |             });
 408 |           }
 409 |           if (targetPool.length >= Math.min(8, eligibleUnits.length)) break;
 410 |         }
 411 |         if (targetPool.length >= Math.min(8, eligibleUnits.length)) break;
 412 |       }
 413 |     }
 414 |   }
 415 | 
 416 |   const trimmedTargets = targetPool.slice(0, Math.min(10, Math.max(eligibleUnits.length, fronts.length)));
 417 | 
 418 |   // Precompute A* routes strictly from each eligible unit's exact current position (single pass)
 419 |   const routeCache = new Map<string, RouteResult>();
 420 |   for (let ui = 0; ui < eligibleUnits.length; ui++) {
 421 |     const u = eligibleUnits[ui];
 422 |     for (let ti = 0; ti < trimmedTargets.length; ti++) {
 423 |       const t = trimmedTargets[ti];
 424 |       const route = findRouteAStar(dataset, u.position, t.coord, u.movementProfile, avoidBurningSet);
 425 |       routeCache.set(`${ui}:${ti}`, route);
 426 |     }
 427 |   }
 428 | 
 429 |   const w = scenario.objectiveWeights;
 430 | 
 431 |     const evaluateCandidate = (
 432 |     strategyLabel: CandidatePlan["strategyLabel"],
 433 |     enforceFrontBalance: boolean,
 434 |     greedyMode: boolean,
 435 |   ): CandidatePlan => {
 436 |     const costMatrix: number[][] = [];
 437 |     for (let ui = 0; ui < eligibleUnits.length; ui++) {
 438 |       const u = eligibleUnits[ui];
 439 |       const row: number[] = [];
 440 |       for (let ti = 0; ti < trimmedTargets.length; ti++) {
 441 |         const t = trimmedTargets[ti];
 442 |         const routeRes = routeCache.get(`${ui}:${ti}`)!;
 443 |         if (!routeRes.reachable) {
 444 |           row.push(Infinity);
 445 |           continue;
 446 |         }
 447 |         const etaMin = routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin);
 448 |         const suppFit = u.suppressionRate * 14;
 449 |         // Switching penalty stays modest so moving units pivot promptly onto newly active wind-shifted fronts
 450 |         const switchingPenalty =
 451 |           u.state === UnitState.MOVING &&
 452 |           u.targetCoord &&
 453 |           (Math.abs(u.targetCoord.row - t.coord.row) > 2 || Math.abs(u.targetCoord.col - t.coord.col) > 2)
 454 |             ? 2.5
 455 |             : 0;
 456 |         if (greedyMode) {
 457 |           row.push(etaMin * 3.4 + routeRes.distanceM * 0.008 - t.urgency * 14 + switchingPenalty);
 458 |         } else {
 459 |           // Strongly favor fast ETA + active wind-shifted head-fire leverage (avoid obsolete flanks)
 460 |           const frontBonus = enforceFrontBalance ? t.frontPriority * 3.0 : 0;
 461 |           row.push(etaMin * (3.6 + w.wT * 1.4) + routeRes.distanceM * (0.004 + w.wD * 0.35) + routeRes.weightedCost * 0.005 - t.urgency * (14 + w.wV * 1.5) - suppFit - frontBonus + switchingPenalty);
 462 |         }
 463 |       }
 464 |       costMatrix.push(row);
 465 |     }
 466 | 
 467 |     let matching: number[] = new Array(eligibleUnits.length).fill(-1);
 468 | 
 469 |     if (enforceFrontBalance && fronts.length >= 2 && eligibleUnits.length >= 2) {
 470 |       // Phase A: guarantee at least 1 lowest-cost surviving unit per active front (ordered by front priority)
 471 |       const usedUnits = new Set<number>();
 472 |       const usedTargets = new Set<number>();
 473 |       for (const front of fronts) {
 474 |         let bestU = -1;
 475 |         let bestT = -1;
 476 |         let bestC = Infinity;
 477 |         for (let ti = 0; ti < trimmedTargets.length; ti++) {
 478 |           if (trimmedTargets[ti].frontId !== front.frontId || usedTargets.has(ti)) continue;
 479 |           for (let ui = 0; ui < eligibleUnits.length; ui++) {
 480 |             if (usedUnits.has(ui)) continue;
 481 |             const c = costMatrix[ui][ti];
 482 |             if (c < bestC) {
 483 |               bestC = c;
 484 |               bestU = ui;
 485 |               bestT = ti;
 486 |             }
 487 |           }
 488 |         }
 489 |         if (bestU !== -1 && bestT !== -1) {
 490 |           matching[bestU] = bestT;
 491 |           usedUnits.add(bestU);
 492 |           usedTargets.add(bestT);
 493 |         }
 494 |       }
 495 | 
 496 |       // Phase B: optimal matching for remaining eligible units across remaining targets
 497 |       const remUnits = eligibleUnits.map((_, i) => i).filter((i) => !usedUnits.has(i));
 498 |       const remTargets = trimmedTargets.map((_, i) => i).filter((i) => !usedTargets.has(i));
 499 |       if (remUnits.length > 0 && remTargets.length > 0) {
 500 |         const subMatrix = remUnits.map((ui) => remTargets.map((ti) => costMatrix[ui][ti]));
 501 |         const subMatch = solveMinimumCostMatching(subMatrix);
 502 |         subMatch.forEach((subTi, idx) => {
 503 |           if (subTi !== -1) {
 504 |             matching[remUnits[idx]] = remTargets[subTi];
 505 |           }
 506 |         });
 507 |       }
 508 |     } else if (greedyMode) {
 509 |       const usedTargets = new Set<number>();
 510 |       for (let ui = 0; ui < eligibleUnits.length; ui++) {
 511 |         let bestT = -1;
 512 |         let bestC = Infinity;
 513 |         for (let ti = 0; ti < trimmedTargets.length; ti++) {
 514 |           if (usedTargets.has(ti)) continue;
 515 |           if (costMatrix[ui][ti] < bestC) {
 516 |             bestC = costMatrix[ui][ti];
 517 |             bestT = ti;
 518 |           }
 519 |         }
 520 |         if (bestT !== -1) {
 521 |           usedTargets.add(bestT);
 522 |           matching[ui] = bestT;
 523 |         }
 524 |       }
 525 |     } else {
 526 |       matching = solveMinimumCostMatching(costMatrix);
 527 |     }
 528 | 
 529 |     const assignments: CandidatePlan["assignments"] = [];
 530 |     const coveredFrontIds = new Set<string>();
 531 |     let totalEta = 0;
 532 |     let totalDist = 0;
 533 |     let totalSuppRate = 0;
 534 |     let totalAssetRisk = 0;
 535 | 
 536 |     for (let ui = 0; ui < eligibleUnits.length; ui++) {
 537 |       const ti = matching[ui];
 538 |       if (ti === -1 || ti === undefined) continue;
 539 |       const routeRes = routeCache.get(`${ui}:${ti}`)!;
 540 |       if (!routeRes.reachable) continue;
 541 |       const u = eligibleUnits[ui];
 542 |       const t = trimmedTargets[ti];
 543 |       const eta = routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin);
 544 |       assignments.push({
 545 |         unit: u,
 546 |         target: t.coord,
 547 |         frontId: t.frontId,
 548 |         urgency: t.urgency,
 549 |         routeRes,
 550 |         costScore: round2(costMatrix[ui][ti]),
 551 |       });
 552 |       coveredFrontIds.add(t.frontId);
 553 |       totalEta += eta;
 554 |       totalDist += routeRes.distanceM;
 555 |       totalSuppRate += u.suppressionRate;
 556 |     }
 557 | 
 558 |     // Account for uncovered fronts via steep exposure penalty in J
 559 |     for (const f of fronts) {
 560 |       if (!coveredFrontIds.has(f.frontId)) {
 561 |         totalAssetRisk += f.priorityScore * 2.5 + f.assetExposureScore * 4.0;
 562 |       }
 563 |     }
 564 | 
 565 |     const estBurnedPenalty = Math.max(0, fronts.reduce((acc, f) => acc + f.activeFrontCells, 0) * 1.4 - totalSuppRate * 3.5);
 566 |     const estResource = assignments.reduce((acc, a) => acc + Math.min(a.unit.remainingCapacity, a.unit.suppressionRate * 16), 0);
 567 |     const objectiveScoreJ = round2(
 568 |       w.wA * estBurnedPenalty +
 569 |         w.wT * (totalEta / Math.max(1, assignments.length) / 10) +
 570 |         w.wR * estResource +
 571 |         w.wD * totalDist +
 572 |         w.wV * totalAssetRisk,
 573 |     );
 574 | 
 575 |     return { strategyLabel, assignments, objectiveScoreJ, coveredFrontIds };
 576 |   };
 577 | 
 578 |   let bestPlan: CandidatePlan;
 579 |   if (eligibleUnits.length === 0 || trimmedTargets.length === 0) {
 580 |     bestPlan = {
 581 |       strategyLabel: "MULTI_FRONT_ADAPTIVE",
 582 |       assignments: [],
 583 |       objectiveScoreJ: 0,
 584 |       coveredFrontIds: new Set(),
 585 |     };
 586 |   } else {
 587 |     const candidates: CandidatePlan[] = [
 588 |       evaluateCandidate("PRIORITY_WEIGHTED_L2", false, true),
 589 |       evaluateCandidate("OPTIMISED_L3", false, false),
 590 |       evaluateCandidate("MULTI_FRONT_ADAPTIVE", true, false),
 591 |     ];
 592 |     candidates.sort((a, b) => a.objectiveScoreJ - b.objectiveScoreJ);
 593 |     bestPlan = candidates[0];
 594 |   }
 595 | 
 596 |   // Apply chosen assignments strictly from each unit's exact current coordinates
 597 |   const assignmentsCreated: AssignmentRecord[] = [];
 598 |   const reassignedUnitIds: string[] = [];
 599 |   const changedUnitIds: string[] = [];
 600 | 
 601 |   // Keep track of units already suppressing on a front before clearing stale frontIds for eligible units
 602 |   for (const u of eligibleUnits) {
 603 |     u.frontId = null;
 604 |   }
 605 | 
 606 |   for (const item of bestPlan.assignments) {
 607 |     const u = item.unit;
 608 |     const sameTarget =
 609 |       u.targetCoord !== null &&
 610 |       u.targetCoord.row === item.target.row &&
 611 |       u.targetCoord.col === item.target.col &&
 612 |       u.state === UnitState.MOVING;
 613 | 
 614 |     const hadPriorTarget = u.targetCoord !== null && (u.targetCoord.row !== item.target.row || u.targetCoord.col !== item.target.col);
 615 |     const etaMin = round2(item.routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin));
 616 |     const strategyTag: DispatchStrategyId =
 617 |       bestPlan.strategyLabel === "MULTI_FRONT_ADAPTIVE" ? "OPTIMISED_L3" : bestPlan.strategyLabel;
 618 | 
 619 |     if (sameTarget) {
 620 |       u.frontId = item.frontId;
 621 |       continue;
 622 |     }
 623 | 
 624 |     internal.assignmentSeq += 1;
 625 |     const assignmentId = `ASN-${String(internal.assignmentSeq).padStart(4, "0")}`;
 626 |     const reason = `${bestPlan.strategyLabel} → ${item.frontId}: ${hadPriorTarget ? "retargeted" : "assigned"} from (${u.position.row},${u.position.col}) to (${item.target.row},${item.target.col}) · ETA ${etaMin}m (${Math.round(item.routeRes.distanceM)}m A*)`;
 627 | 
 628 |     u.currentAssignmentId = assignmentId;
 629 |     u.targetCoord = { ...item.target };
 630 |     u.route = item.routeRes.route.map((p) => ({ ...p }));
 631 |     u.routeIndex = 0;
 632 |     u.frontId = item.frontId;
 633 | 
 634 |     const record: AssignmentRecord = {
 635 |       assignmentId,
 636 |       tick: internal.tick,
 637 |       simulatedMinutes: internal.simulatedMinutes,
 638 |       unitId: u.unitId,
 639 |       target: { ...item.target },
 640 |       urgencyScore: item.urgency,
 641 |       estimatedArrivalMin: etaMin,
 642 |       routeDistanceM: item.routeRes.distanceM,
 643 |       costMatrixScore: item.costScore,
 644 |       strategyId: strategyTag,
 645 |       reason,
 646 |     };
 647 |     internal.assignments.push(record);
 648 |     assignmentsCreated.push(record);
 649 |     changedUnitIds.push(u.unitId);
 650 |     if (hadPriorTarget) reassignedUnitIds.push(u.unitId);
 651 | 
 652 |     if (u.state !== UnitState.ASSIGNED) {
 653 |       transitionUnitState(internal, u, UnitState.ASSIGNED, reason);
 654 |     } else {
 655 |       u.lastReason = reason;
 656 |       internal.unitHistory.push({
 657 |         tick: internal.tick,
 658 |         simulatedMinutes: internal.simulatedMinutes,
 659 |         unitId: u.unitId,
 660 |         previousState: UnitState.ASSIGNED,
 661 |         newState: UnitState.ASSIGNED,
 662 |         position: { ...u.position },
 663 |         remainingCapacity: round2(u.remainingCapacity),
 664 |         assignmentId,
 665 |         reason,
 666 |       });
 667 |     }
 668 |   }
 669 | 
 670 |   // Refresh assignedUnitIds on fronts after applying assignments
 671 |   for (const f of fronts) {
 672 |     f.assignedUnitIds = internal.units
 673 |       .filter(
 674 |         (u) =>
 675 |           !u.failed &&
 676 |           u.state !== UnitState.UNAVAILABLE &&
 677 |           u.frontId === f.frontId &&
 678 |           (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
 679 |       )
 680 |       .map((u) => u.unitId);
 681 |     f.deficitUnits = Math.max(0, f.requiredUnits - f.assignedUnitIds.length);
 682 |   }
 683 | 
 684 |   const resourceDeficits = buildResourceDeficits(internal, fronts);
 685 |   const endWall = typeof performance !== "undefined" ? performance.now() : Date.now();
 686 |   const replanningTimeMs = round2(Math.max(0.01, endWall - startWall));
 687 | 
 688 |   const rationale =
 689 |     bestPlan.assignments.length === 0
 690 |       ? `No feasible new assignments (${resourceDeficits.summary})`
 691 |       : `Selected ${bestPlan.strategyLabel} (J=${bestPlan.objectiveScoreJ}) across ${fronts.length} front(s): ${assignmentsCreated.length} unit route(s) issued (${reassignedUnitIds.length} retargeted mid-route), ${bestPlan.coveredFrontIds.size}/${fronts.length} front(s) covered in ${replanningTimeMs} ms. ${resourceDeficits.summary}`;
 692 | 
 693 |   const decision: ReplanDecisionRecord = {
 694 |     replanId: `RPL-${String(internal.tick).padStart(3, "0")}-${Math.abs(Math.round(startWall * 100) % 9999).toString().padStart(4, "0")}`,
 695 |     missionId,
 696 |     runId,
 697 |     tick: internal.tick,
 698 |     simulatedMinutes: internal.simulatedMinutes,
 699 |     previousStrategy: scenario.strategyId,
 700 |     strategySelected: bestPlan.strategyLabel,
 701 |     objectiveScoreJ: bestPlan.objectiveScoreJ,
 702 |     replanningTimeMs,
 703 |     fronts: fronts.map(({ cells: _cells, ...meta }) => meta),
 704 |     assignmentsCreated,
 705 |     reassignedUnitIds,
 706 |     skippedUnitIds,
 707 |     resourceDeficits,
 708 |     rationale,
 709 |     createdAt: new Date().toISOString(),
 710 |   };
 711 | 
 712 |   return { record: decision, fronts, changedUnitIds };
 713 | }
 714 | 
```
