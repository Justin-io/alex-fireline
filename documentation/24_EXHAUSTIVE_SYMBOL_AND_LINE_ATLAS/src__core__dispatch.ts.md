# Line-by-Line Atlas: `src/core/dispatch.ts`

- **File**: [`src/core/dispatch.ts`](../../src/core/dispatch.ts)
- **Total Lines**: `788`
- **Imports**: `4` · **Types/Interfaces/Enums**: `9` · **Functions/Classes/Components**: `9` · **Constants**: `0`



## Imports
- `L9–L20`: `import {   CELL_SIZE_M,   DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   MovementProfile,   FirmsHotspot,   SimulationRun,   TickSna`
- `L21–L21`: `import { buildWeatherSeries } from "./dataset";`
- `L22–L22`: `import { cellIndex, inBounds, round2 } from "./rng";`
- `L23–L23`: `import { findRouteAStar } from "./routing";`

## Types, Interfaces & Enums
### export type `NwcgIntensityClass` (`L25–L25`)
```ts
export type NwcgIntensityClass = "LOW" | "MODERATE" | "HIGH" | "EXTREME";
```

### export type `DnbrSeverityClass` (`L26–L26`)
```ts
export type DnbrSeverityClass = "UNBURNED" | "LOW" | "MODERATE_LOW" | "MODERATE_HIGH" | "HIGH";
```

### export interface `AccessCorridor` (`L28–L47`)
- **Body (18 lines)**: `corridorId: string;`, `label: string;`, `role: "PRIMARY" \| "BACKUP" \| "EVAC_EGRESS";`, `stagingName: string;`, `start: GridCoord;`, `stagingGoal: GridCoord;`, `route: GridCoord[];`, `distanceM: number;`, `etaMinutes: number;`, `roadCoveragePct: number;`, `pavedPct: number;`, `gravelPct: number;`, `offroadPct: number;`, `maxSlopeDeg: number;`, `minFireClearanceM: number;`, `slopeTrapWarning: boolean;`, `status: "CLEAR" \| "CAUTION" \| "BLOCKED";`, `rationale: string;`

### export interface `ResourceDispatchLine` (`L49–L57`)
- **Body (7 lines)**: `resourceType: string;`, `unitClass: "ENGINE" \| "HAND_CREW" \| "AERIAL" \| "HEAVY";`, `quantity: number;`, `personnelPerUnit: number;`, `totalPersonnel: number;`, `lineProdRateMPerHr: number;`, `triggerReason: string;`

### export interface `FireClusterSummary` (`L59–L66`)
- **Body (6 lines)**: `clusterId: string;`, `cellCount: number;`, `centroid: GridCoord;`, `peakIntensityKwM: number;`, `estimatedFrpMw: number;`, `densityRating: "LOW" \| "MEDIUM" \| "HIGH" \| "CRITICAL";`

### export interface `ExposedAssetAlert` (`L68–L80`)
- **Body (11 lines)**: `assetId: string;`, `name: string;`, `type: string;`, `coord: GridCoord;`, `etaMinutes: number \| null;`, `distanceToFireM: number;`, `priorityWeight: number;`, `populationAtRisk: number;`, `structuresCount: number;`, `evacuationTimeMin: number;`, `action: "IMMEDIATE_EVAC" \| "STRUCTURE_DEFENSE" \| "MONITOR"`

### export interface `MicroMetTelemetry` (`L82–L92`)
- **Body (9 lines)**: `temperatureC: number;`, `relativeHumidityPct: number;`, `windSpeedMps: number;`, `windGustMps: number;`, `windFromDeg: number;`, `vpdKpa: number;`, `hainesIndex: number;`, `avgDeadFuelMoisture1hPct: number;`, `avgCanopyCoverPct: number;`

### export interface `RankedWaterStagingPoint` (`L94–L96`)
- **Body (1 lines)**: `distanceToFireM: number;`

### export interface `AutonomousDispatchPlan` (`L98–L147`)
- **Body (48 lines)**: `generatedAt: string;`, `runId: string;`, `tick: number;`, `simulatedMinutes: number;`, `sourceMode: "LOCAL_DETERMINISTIC_ENGINE";`, `burningCells: number;`, `ignitedCells: number;`, `burnedCells: number;`, `affectedAreaHa: number;`, `peakIntensityKwM: number;`, `avgBurningIntensityKwM: number;`, `totalEstimatedFrpMw: number;`, `frpDensityMwPerHa: number;`, `byramFlameLengthM: number;`, `butlerCohenSsdM: number;`, `slopeConvectiveWarning: boolean;`, `nwcgClass: NwcgIntensityClass;`, `attackPosture: string;`

## Function, Class & Component Breakdown
### export function `computeByramFlameLengthM` (`L149–L152`, 4 lines)
```ts
export function computeByramFlameLengthM(intensityKwM: number): number
```
- **Calls**: `isFinite`, `pow`, `round2`

### export function `computeSafetyZoneRadiusM` (`L154–L157`, 4 lines)
```ts
export function computeSafetyZoneRadiusM(flameLengthM: number, slopeDeg: number):
```
- **Calls**: *(none)*

### export function `classifyIntensityNwcg` (`L169–L172`, 4 lines)
```ts
export function classifyIntensityNwcg(intensityKwM: number):
```
- **Calls**: *(none)*

### export function `classifyDnbrSeverity` (`L197–L203`, 7 lines)
```ts
export function classifyDnbrSeverity(dnbr: number): DnbrSeverityClass
```
- **Calls**: *(none)*

### function `estimateCellFrpMw` (`L205–L211`, 7 lines)
```ts
function estimateCellFrpMw(intensityKwM: number, fireStateCode: number): number
```
- **Calls**: `component`, `intensity`, `max`, `round2`

### function `clusterActiveFireCells` (`L213–L277`, 65 lines)
```ts
function clusterActiveFireCells(snap: TickSnapshot): FireClusterSummary[]
```
- **Calls**: `Uint8Array`, `cellIndex`, `estimateCellFrpMw`, `floor`, `inBounds`, `max`, `padStart`, `pop`, `push`, `round`, `round2`, `slice`, `sort`

### function `minDistanceToFireCellsM` (`L279–L287`, 9 lines)
```ts
function minDistanceToFireCellsM(coord: GridCoord, fireCoords: GridCoord[]): number
```
- **Calls**: `hypot`, `round`

### function `findSafeStagingGoal` (`L289–L318`, 30 lines)
```ts
function findSafeStagingGoal(
  dataset: DatasetVersion,
  anchor: GridCoord,
  fireCoords: GridCoord[],
  safeBufferM: number,
): GridCoord
```
- **Calls**: `abs`, `cellIndex`, `hypot`, `max`, `minDistanceToFireCellsM`

### export function `analyzeFireIntelligenceAndDispatch` (`L320–L787`, 468 lines)
```ts
export function analyzeFireIntelligenceAndDispatch(
  dataset: DatasetVersion,
  run: SimulationRun,
  tickIndex?: number,
): AutonomousDispatchPlan
```
- **Calls**: `Crew`, `Date`, `Engine`, `Gate`, `Saddle`, `Tanker`, `ZONE`, `add`, `anchored`, `buildWeatherSeries`, `cellIndex`, `classifyDnbrSeverity`, `classifyIntensityNwcg`, `clusterActiveFireCells`, `computeByramFlameLengthM`, `computeSafetyZoneRadiusM`, `estimateCellFrpMw`, `fill`, `filter`, `findRouteAStar`, `findSafeStagingGoal`, `inBounds`, `intensity`, `join`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Autonomous Wildfire Tactical Intelligence & Firefighter Dispatch Engine.
   2 | // Implements peer-reviewed wildland fire science formulas strictly deterministically:
   3 | //   - Byram (1959) flame length: L = 0.0775 * I^0.46
   4 | //   - Butler & Cohen (1998) safety zone radius: SSD = 4 * L (7.0 kW/m² radiative threshold)
   5 | //   - NWCG Hauling Chart intensity thresholds (<350, 350-1750, 1750-3500, >3500 kW/m)
   6 | //   - USGS Key & Benson (dNBR) burn severity classification (0.10, 0.27, 0.44, 0.66)
   7 | //   - Dual-route safe ingress/egress A* corridor calculation avoiding active fire & steep traps
   8 | 
   9 | import {
  10 |   CELL_SIZE_M,
  11 |   DatasetVersion,
  12 |   GRID_HEIGHT,
  13 |   GRID_WIDTH,
  14 |   GridCoord,
  15 |   MovementProfile,
  16 |   FirmsHotspot,
  17 |   SimulationRun,
  18 |   TickSnapshot,
  19 |   WaterStagingPoint,
  20 | } from "./contracts";
  21 | import { buildWeatherSeries } from "./dataset";
  22 | import { cellIndex, inBounds, round2 } from "./rng";
  23 | import { findRouteAStar } from "./routing";
  24 | 
  25 | export type NwcgIntensityClass = "LOW" | "MODERATE" | "HIGH" | "EXTREME";
  26 | export type DnbrSeverityClass = "UNBURNED" | "LOW" | "MODERATE_LOW" | "MODERATE_HIGH" | "HIGH";
  27 | 
  28 | export interface AccessCorridor {
  29 |   corridorId: string;
  30 |   label: string;
  31 |   role: "PRIMARY" | "BACKUP" | "EVAC_EGRESS";
  32 |   stagingName: string;
  33 |   start: GridCoord;
  34 |   stagingGoal: GridCoord;
  35 |   route: GridCoord[];
  36 |   distanceM: number;
  37 |   etaMinutes: number;
  38 |   roadCoveragePct: number;
  39 |   pavedPct: number;
  40 |   gravelPct: number;
  41 |   offroadPct: number;
  42 |   maxSlopeDeg: number;
  43 |   minFireClearanceM: number;
  44 |   slopeTrapWarning: boolean;
  45 |   status: "CLEAR" | "CAUTION" | "BLOCKED";
  46 |   rationale: string;
  47 | }
  48 | 
  49 | export interface ResourceDispatchLine {
  50 |   resourceType: string;
  51 |   unitClass: "ENGINE" | "HAND_CREW" | "AERIAL" | "HEAVY";
  52 |   quantity: number;
  53 |   personnelPerUnit: number;
  54 |   totalPersonnel: number;
  55 |   lineProdRateMPerHr: number;
  56 |   triggerReason: string;
  57 | }
  58 | 
  59 | export interface FireClusterSummary {
  60 |   clusterId: string;
  61 |   cellCount: number;
  62 |   centroid: GridCoord;
  63 |   peakIntensityKwM: number;
  64 |   estimatedFrpMw: number;
  65 |   densityRating: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  66 | }
  67 | 
  68 | export interface ExposedAssetAlert {
  69 |   assetId: string;
  70 |   name: string;
  71 |   type: string;
  72 |   coord: GridCoord;
  73 |   etaMinutes: number | null;
  74 |   distanceToFireM: number;
  75 |   priorityWeight: number;
  76 |   populationAtRisk: number;
  77 |   structuresCount: number;
  78 |   evacuationTimeMin: number;
  79 |   action: "IMMEDIATE_EVAC" | "STRUCTURE_DEFENSE" | "MONITOR";
  80 | }
  81 | 
  82 | export interface MicroMetTelemetry {
  83 |   temperatureC: number;
  84 |   relativeHumidityPct: number;
  85 |   windSpeedMps: number;
  86 |   windGustMps: number;
  87 |   windFromDeg: number;
  88 |   vpdKpa: number;
  89 |   hainesIndex: number;
  90 |   avgDeadFuelMoisture1hPct: number;
  91 |   avgCanopyCoverPct: number;
  92 | }
  93 | 
  94 | export interface RankedWaterStagingPoint extends WaterStagingPoint {
  95 |   distanceToFireM: number;
  96 | }
  97 | 
  98 | export interface AutonomousDispatchPlan {
  99 |   generatedAt: string;
 100 |   runId: string;
 101 |   tick: number;
 102 |   simulatedMinutes: number;
 103 |   sourceMode: "LOCAL_DETERMINISTIC_ENGINE";
 104 |   // Fire density & energy
 105 |   burningCells: number;
 106 |   ignitedCells: number;
 107 |   burnedCells: number;
 108 |   affectedAreaHa: number;
 109 |   peakIntensityKwM: number;
 110 |   avgBurningIntensityKwM: number;
 111 |   totalEstimatedFrpMw: number;
 112 |   frpDensityMwPerHa: number;
 113 |   byramFlameLengthM: number;
 114 |   butlerCohenSsdM: number;
 115 |   slopeConvectiveWarning: boolean;
 116 |   nwcgClass: NwcgIntensityClass;
 117 |   attackPosture: string;
 118 |   fireClusters: FireClusterSummary[];
 119 |   dnbrBreakdownHa: Record<DnbrSeverityClass, number>;
 120 |   dnbrGrid: number[]; // length 4096 derived dNBR proxy values (-0.1..0.9)
 121 |   // Potentially affected horizons
 122 |   potentially60mHa: number;
 123 |   potentially120mHa: number;
 124 |   potentially180mHa: number;
 125 |   exposedAssets: ExposedAssetAlert[];
 126 |   // Clear routes & escape corridors
 127 |   corridors: AccessCorridor[];
 128 |   // Resource sizing & autonomous callout
 129 |   activePerimeterM: number;
 130 |   estimatedGrowthMPerHr: number;
 131 |   requiredLineProdMPerHr: number;
 132 |   resources: ResourceDispatchLine[];
 133 |   totalPersonnel: number;
 134 |   latAirTankerTriggered: boolean;
 135 |   lces: {
 136 |     lookouts: string;
 137 |     communications: string;
 138 |     escapeRoutesCount: number;
 139 |     safetyZoneRadiusM: number;
 140 |     safetyZoneNote: string;
 141 |   };
 142 |   calloutOrderText: string;
 143 |   microMet: MicroMetTelemetry;
 144 |   firmsDetections: FirmsHotspot[];
 145 |   waterStagingPoints: RankedWaterStagingPoint[];
 146 |   totalPopulationAtRisk: number;
 147 | }
 148 | 
 149 | export function computeByramFlameLengthM(intensityKwM: number): number {
 150 |   if (!Number.isFinite(intensityKwM) || intensityKwM <= 0) return 0;
 151 |   return round2(0.0775 * Math.pow(intensityKwM, 0.46));
 152 | }
 153 | 
 154 | export function computeSafetyZoneRadiusM(flameLengthM: number, slopeDeg: number): {
 155 |   radiusM: number;
 156 |   slopeConvectiveWarning: boolean;
 157 | } {
 158 |   // Butler & Cohen (1998): 4x flame height on flat ground for <= 7.0 kW/m^2 radiative heat
 159 |   const base = Math.max(15, flameLengthM * 4);
 160 |   const slopeConvectiveWarning = slopeDeg > 15;
 161 |   // Add conservative convective safety margin on steep slopes (> 15 deg)
 162 |   const factor = slopeConvectiveWarning ? 1 + Math.min(1.0, (slopeDeg - 15) * 0.04) : 1;
 163 |   return {
 164 |     radiusM: Math.round(base * factor),
 165 |     slopeConvectiveWarning,
 166 |   };
 167 | }
 168 | 
 169 | export function classifyIntensityNwcg(intensityKwM: number): {
 170 |   nwcgClass: NwcgIntensityClass;
 171 |   attackPosture: string;
 172 | } {
 173 |   if (intensityKwM > 3500) {
 174 |     return {
 175 |       nwcgClass: "EXTREME",
 176 |       attackPosture: "Indirect containment only, structure defense, evacuation, full ICS Type 2/3 escalation",
 177 |     };
 178 |   }
 179 |   if (intensityKwM >= 1750) {
 180 |     return {
 181 |       nwcgClass: "HIGH",
 182 |       attackPosture: "Parallel/indirect attack — Hotshot crews and LAT retardant drops required",
 183 |     };
 184 |   }
 185 |   if (intensityKwM >= 350) {
 186 |     return {
 187 |       nwcgClass: "MODERATE",
 188 |       attackPosture: "Direct head attack unsafe for hand tools — Type 3 engines, dozers, and helitack buckets",
 189 |     };
 190 |   }
 191 |   return {
 192 |     nwcgClass: "LOW",
 193 |     attackPosture: "Direct attack feasible with Type 6/3 engines, portable pumps, and hand crews",
 194 |   };
 195 | }
 196 | 
 197 | export function classifyDnbrSeverity(dnbr: number): DnbrSeverityClass {
 198 |   if (dnbr > 0.66) return "HIGH";
 199 |   if (dnbr >= 0.44) return "MODERATE_HIGH";
 200 |   if (dnbr >= 0.27) return "MODERATE_LOW";
 201 |   if (dnbr >= 0.1) return "LOW";
 202 |   return "UNBURNED";
 203 | }
 204 | 
 205 | function estimateCellFrpMw(intensityKwM: number, fireStateCode: number): number {
 206 |   if (fireStateCode === 0 || fireStateCode === 4) return 0;
 207 |   // Convert fireline intensity (kW/m) across a 100m cell front to approximate MW radiative component (~18% radiative fraction)
 208 |   if (fireStateCode === 2) return round2((intensityKwM * CELL_SIZE_M * 0.18) / 1000);
 209 |   if (fireStateCode === 1) return round2(Math.max(1.2, (intensityKwM * CELL_SIZE_M * 0.08) / 1000));
 210 |   return 0;
 211 | }
 212 | 
 213 | function clusterActiveFireCells(snap: TickSnapshot): FireClusterSummary[] {
 214 |   const visited = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
 215 |   const clusters: FireClusterSummary[] = [];
 216 | 
 217 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 218 |     for (let c = 0; c < GRID_WIDTH; c++) {
 219 |       const startIdx = cellIndex(r, c);
 220 |       if (visited[startIdx]) continue;
 221 |       const fs = snap.fireStates[startIdx];
 222 |       if (fs !== 1 && fs !== 2) continue;
 223 | 
 224 |       const queue = [startIdx];
 225 |       visited[startIdx] = 1;
 226 |       let sumR = 0;
 227 |       let sumC = 0;
 228 |       let count = 0;
 229 |       let peakI = 0;
 230 |       let sumFrp = 0;
 231 | 
 232 |       while (queue.length > 0) {
 233 |         const curr = queue.pop()!;
 234 |         const cr = Math.floor(curr / GRID_WIDTH);
 235 |         const cc = curr % GRID_WIDTH;
 236 |         sumR += cr;
 237 |         sumC += cc;
 238 |         count++;
 239 |         peakI = Math.max(peakI, snap.intensities[curr]);
 240 |         sumFrp += estimateCellFrpMw(snap.intensities[curr], snap.fireStates[curr]);
 241 | 
 242 |         for (let dr = -2; dr <= 2; dr++) {
 243 |           for (let dc = -2; dc <= 2; dc++) {
 244 |             const nr = cr + dr;
 245 |             const nc = cc + dc;
 246 |             if (!inBounds(nr, nc)) continue;
 247 |             const nIdx = cellIndex(nr, nc);
 248 |             if (!visited[nIdx] && (snap.fireStates[nIdx] === 1 || snap.fireStates[nIdx] === 2)) {
 249 |               visited[nIdx] = 1;
 250 |               queue.push(nIdx);
 251 |             }
 252 |           }
 253 |         }
 254 |       }
 255 | 
 256 |       const densityRating: FireClusterSummary["densityRating"] =
 257 |         sumFrp >= 120 || peakI > 3000
 258 |           ? "CRITICAL"
 259 |           : sumFrp >= 45 || peakI > 1600
 260 |             ? "HIGH"
 261 |             : sumFrp >= 12
 262 |               ? "MEDIUM"
 263 |               : "LOW";
 264 | 
 265 |       clusters.push({
 266 |         clusterId: `CLU-${String(clusters.length + 1).padStart(2, "0")}`,
 267 |         cellCount: count,
 268 |         centroid: { row: Math.round(sumR / count), col: Math.round(sumC / count) },
 269 |         peakIntensityKwM: Math.round(peakI),
 270 |         estimatedFrpMw: round2(sumFrp),
 271 |         densityRating,
 272 |       });
 273 |     }
 274 |   }
 275 | 
 276 |   return clusters.sort((a, b) => b.estimatedFrpMw - a.estimatedFrpMw).slice(0, 6);
 277 | }
 278 | 
 279 | function minDistanceToFireCellsM(coord: GridCoord, fireCoords: GridCoord[]): number {
 280 |   if (fireCoords.length === 0) return 9999;
 281 |   let best = Infinity;
 282 |   for (const f of fireCoords) {
 283 |     const d = Math.hypot(coord.row - f.row, coord.col - f.col) * CELL_SIZE_M;
 284 |     if (d < best) best = d;
 285 |   }
 286 |   return Math.round(best);
 287 | }
 288 | 
 289 | function findSafeStagingGoal(
 290 |   dataset: DatasetVersion,
 291 |   anchor: GridCoord,
 292 |   fireCoords: GridCoord[],
 293 |   safeBufferM: number,
 294 | ): GridCoord {
 295 |   // Choose a passable road/flat anchor cell close to the fire perimeter yet safely outside SSD buffer
 296 |   const targetDistM = Math.max(400, safeBufferM + 250);
 297 |   let bestCoord: GridCoord = { row: 34, col: 36 };
 298 |   let bestScore = Infinity;
 299 | 
 300 |   if (fireCoords.length === 0) return { row: 32, col: 32 };
 301 | 
 302 |   for (let r = 2; r < GRID_HEIGHT - 2; r += 2) {
 303 |     for (let c = 2; c < GRID_WIDTH - 2; c += 2) {
 304 |       const idx = cellIndex(r, c);
 305 |       if (dataset.waterSources[idx] === 1 || dataset.slopeDeg[idx] > 28) continue;
 306 |       const distFire = minDistanceToFireCellsM({ row: r, col: c }, fireCoords);
 307 |       if (distFire < Math.max(250, safeBufferM)) continue;
 308 |       const distFromAnchor = Math.hypot(r - anchor.row, c - anchor.col) * CELL_SIZE_M;
 309 |       const roadBonus = dataset.roads[idx] === 1 ? -450 : 0;
 310 |       const score = Math.abs(distFire - targetDistM) * 1.4 + distFromAnchor * 0.25 + roadBonus;
 311 |       if (score < bestScore) {
 312 |         bestScore = score;
 313 |         bestCoord = { row: r, col: c };
 314 |       }
 315 |     }
 316 |   }
 317 |   return bestCoord;
 318 | }
 319 | 
 320 | export function analyzeFireIntelligenceAndDispatch(
 321 |   dataset: DatasetVersion,
 322 |   run: SimulationRun,
 323 |   tickIndex?: number,
 324 | ): AutonomousDispatchPlan {
 325 |   const safeIdx =
 326 |     tickIndex !== undefined
 327 |       ? Math.max(0, Math.min(run.snapshots.length - 1, tickIndex))
 328 |       : run.snapshots.length - 1;
 329 |   const snap = run.snapshots[safeIdx];
 330 | 
 331 |   const activeFireCoords: GridCoord[] = [];
 332 |   const avoidSet = new Set<number>();
 333 |   let burningCells = 0;
 334 |   let ignitedCells = 0;
 335 |   let burnedCells = 0;
 336 |   let sumBurningIntensity = 0;
 337 |   let peakIntensityKwM = 0;
 338 |   let totalEstimatedFrpMw = 0;
 339 |   let activePerimeterEdges = 0;
 340 |   let maxFireSlopeDeg = 0;
 341 | 
 342 |   let potentially60mHa = 0;
 343 |   let potentially120mHa = 0;
 344 |   let potentially180mHa = 0;
 345 | 
 346 |   const dnbrBreakdownHa: Record<DnbrSeverityClass, number> = {
 347 |     UNBURNED: 0,
 348 |     LOW: 0,
 349 |     MODERATE_LOW: 0,
 350 |     MODERATE_HIGH: 0,
 351 |     HIGH: 0,
 352 |   };
 353 |   const dnbrGrid = new Array<number>(GRID_WIDTH * GRID_HEIGHT).fill(0);
 354 | 
 355 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 356 |     for (let c = 0; c < GRID_WIDTH; c++) {
 357 |       const idx = cellIndex(r, c);
 358 |       const fs = snap.fireStates[idx];
 359 |       const inten = snap.intensities[idx];
 360 |       const eta = snap.arrivalTimeMin[idx];
 361 | 
 362 |       // Arrival horizon rings (excluding already burned/burning)
 363 |       if (fs === 0 && eta !== null) {
 364 |         const delta = eta - snap.simulatedMinutes;
 365 |         if (delta >= 0 && delta <= 60) potentially60mHa++;
 366 |         if (delta >= 0 && delta <= 120) potentially120mHa++;
 367 |         if (delta >= 0 && delta <= 180) potentially180mHa++;
 368 |       }
 369 | 
 370 |       // Derive Sentinel-2 dNBR proxy strictly from modelled fuel consumption fraction
 371 |       const initFuel = Math.max(0.05, dataset.fuelLoad[idx]);
 372 |       const consumedFrac = Math.max(0, Math.min(1, 1 - snap.remainingFuel[idx] / initFuel));
 373 |       let dnbr = 0;
 374 |       if (fs === 3) {
 375 |         dnbr = round2(0.18 + consumedFrac * 0.68);
 376 |       } else if (fs === 2) {
 377 |         dnbr = round2(0.16 + consumedFrac * 0.56);
 378 |       } else if (fs === 1) {
 379 |         dnbr = round2(0.12 + consumedFrac * 0.25);
 380 |       } else if (dataset.waterSources[idx] === 1) {
 381 |         dnbr = -0.04;
 382 |       }
 383 |       dnbrGrid[idx] = dnbr;
 384 |       dnbrBreakdownHa[classifyDnbrSeverity(dnbr)]++;
 385 | 
 386 |       if (fs === 3) burnedCells++;
 387 |       if (fs === 1 || fs === 2) {
 388 |         if (fs === 2) {
 389 |           burningCells++;
 390 |           sumBurningIntensity += inten;
 391 |         } else {
 392 |           ignitedCells++;
 393 |         }
 394 |         activeFireCoords.push({ row: r, col: c });
 395 |         peakIntensityKwM = Math.max(peakIntensityKwM, inten);
 396 |         maxFireSlopeDeg = Math.max(maxFireSlopeDeg, dataset.slopeDeg[idx]);
 397 |         totalEstimatedFrpMw += estimateCellFrpMw(inten, fs);
 398 | 
 399 |         // Build fire + 2-cell radiant buffer avoidance mask for safe access routing
 400 |         for (let dr = -2; dr <= 2; dr++) {
 401 |           for (let dc = -2; dc <= 2; dc++) {
 402 |             const nr = r + dr;
 403 |             const nc = c + dc;
 404 |             if (inBounds(nr, nc)) avoidSet.add(cellIndex(nr, nc));
 405 |           }
 406 |         }
 407 | 
 408 |         // Count exposed perimeter edges touching unburned cells
 409 |         const neighbors = [
 410 |           [r - 1, c],
 411 |           [r + 1, c],
 412 |           [r, c - 1],
 413 |           [r, c + 1],
 414 |         ];
 415 |         for (const [nr, nc] of neighbors) {
 416 |           if (inBounds(nr, nc) && snap.fireStates[cellIndex(nr, nc)] === 0) {
 417 |             activePerimeterEdges++;
 418 |           }
 419 |         }
 420 |       }
 421 |     }
 422 |   }
 423 | 
 424 |   // Fallback peak intensity if viewing final tick post-containment
 425 |   const effectiveIntensityKwM =
 426 |     peakIntensityKwM > 0 ? peakIntensityKwM : run.metrics?.peakIntensityKwM ?? 0;
 427 |   const avgBurningIntensityKwM =
 428 |     burningCells > 0 ? Math.round(sumBurningIntensity / burningCells) : 0;
 429 |   const affectedAreaHa = burningCells + ignitedCells + burnedCells;
 430 |   const activeCount = Math.max(1, burningCells + ignitedCells);
 431 |   const frpDensityMwPerHa =
 432 |     burningCells + ignitedCells > 0 ? round2(totalEstimatedFrpMw / activeCount) : 0;
 433 | 
 434 |   const byramFlameLengthM = computeByramFlameLengthM(effectiveIntensityKwM);
 435 |   const { radiusM: butlerCohenSsdM, slopeConvectiveWarning } = computeSafetyZoneRadiusM(
 436 |     byramFlameLengthM,
 437 |     maxFireSlopeDeg,
 438 |   );
 439 |   const { nwcgClass, attackPosture } = classifyIntensityNwcg(effectiveIntensityKwM);
 440 |   const fireClusters = clusterActiveFireCells(snap);
 441 | 
 442 |   // Reference coords for route staging if fire is already extinguished
 443 |   const refFireCoords =
 444 |     activeFireCoords.length > 0 ? activeFireCoords : run.scenario.ignitionCells;
 445 | 
 446 |   // Compute safe ingress & egress corridors from 3 external staging gates
 447 |   const stagingDefinitions: Array<{
 448 |     id: string;
 449 |     label: string;
 450 |     stagingName: string;
 451 |     role: AccessCorridor["role"];
 452 |     start: GridCoord;
 453 |   }> = [
 454 |     {
 455 |       id: "COR-SOUTH",
 456 |       label: "South Highway Approach",
 457 |       stagingName: "South Valley Gate (Road Anchor)",
 458 |       role: "PRIMARY",
 459 |       start: { row: 60, col: 28 },
 460 |     },
 461 |     {
 462 |       id: "COR-WEST",
 463 |       label: "West Reservoir Corridor",
 464 |       stagingName: "Reservoir Base Staging",
 465 |       role: "BACKUP",
 466 |       start: { row: 48, col: 16 },
 467 |     },
 468 |     {
 469 |       id: "COR-NORTH",
 470 |       label: "North Ridge Egress Loop",
 471 |       stagingName: "North Shola Saddle",
 472 |       role: "EVAC_EGRESS",
 473 |       start: { row: 4, col: 44 },
 474 |     },
 475 |   ];
 476 | 
 477 |   const corridors: AccessCorridor[] = stagingDefinitions.map((def) => {
 478 |     const goal = findSafeStagingGoal(dataset, def.start, refFireCoords, butlerCohenSsdM);
 479 |     const res = findRouteAStar(dataset, def.start, goal, MovementProfile.ROAD, avoidSet);
 480 |     let roadCells = 0;
 481 |     let pavedCells = 0;
 482 |     let gravelCells = 0;
 483 |     let maxSlope = 0;
 484 |     let minClearance = 9999;
 485 | 
 486 |     for (const pt of res.route) {
 487 |       const idx = cellIndex(pt.row, pt.col);
 488 |       if (dataset.roads[idx] === 1) {
 489 |         roadCells++;
 490 |         const rc = dataset.roadClass?.[idx] ?? 2;
 491 |         if (rc >= 3) pavedCells++;
 492 |         else gravelCells++;
 493 |       }
 494 |       maxSlope = Math.max(maxSlope, dataset.slopeDeg[idx]);
 495 |       minClearance = Math.min(minClearance, minDistanceToFireCellsM(pt, refFireCoords));
 496 |     }
 497 |     const len = Math.max(1, res.route.length);
 498 |     const roadCoveragePct = res.route.length > 0 ? Math.round((roadCells / len) * 100) : 0;
 499 |     const pavedPct = res.route.length > 0 ? Math.round((pavedCells / len) * 100) : 0;
 500 |     const gravelPct = res.route.length > 0 ? Math.round((gravelCells / len) * 100) : 0;
 501 |     const offroadPct = res.route.length > 0 ? Math.max(0, 100 - pavedPct - gravelPct) : 0;
 502 |     const avgSpeedMPerMin = roadCoveragePct >= 50 ? 290 : 190;
 503 |     const etaMinutes = res.reachable ? Math.max(1, round2(res.distanceM / avgSpeedMPerMin)) : 0;
 504 |     const slopeTrapWarning = maxSlope > 22;
 505 | 
 506 |     const status: AccessCorridor["status"] = !res.reachable
 507 |       ? "BLOCKED"
 508 |       : minClearance < butlerCohenSsdM || slopeTrapWarning
 509 |         ? "CAUTION"
 510 |         : "CLEAR";
 511 | 
 512 |     return {
 513 |       corridorId: def.id,
 514 |       label: def.label,
 515 |       role: def.role,
 516 |       stagingName: def.stagingName,
 517 |       start: def.start,
 518 |       stagingGoal: goal,
 519 |       route: res.route,
 520 |       distanceM: Math.round(res.distanceM === Infinity ? 0 : res.distanceM),
 521 |       etaMinutes,
 522 |       roadCoveragePct,
 523 |       pavedPct,
 524 |       gravelPct,
 525 |       offroadPct,
 526 |       maxSlopeDeg: round2(maxSlope),
 527 |       minFireClearanceM: minClearance === 9999 ? 0 : minClearance,
 528 |       slopeTrapWarning,
 529 |       status,
 530 |       rationale: !res.reachable
 531 |         ? "No passable ground route outside hazard buffer"
 532 |         : status === "CLEAR"
 533 |           ? `Clear ${roadCoveragePct}% road-anchored (${pavedPct}% paved / ${gravelPct}% gravel) outside ${butlerCohenSsdM} m SSD buffer`
 534 |           : `Passable with caution — max slope ${round2(maxSlope)}° or clearance ${minClearance} m`,
 535 |     };
 536 |   });
 537 | 
 538 |   // Sort clear corridors first, then shortest ETA
 539 |   corridors.sort((a, b) => {
 540 |     const rank = (s: AccessCorridor["status"]) => (s === "CLEAR" ? 0 : s === "CAUTION" ? 1 : 2);
 541 |     if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
 542 |     return a.etaMinutes - b.etaMinutes;
 543 |   });
 544 | 
 545 |   // Exposed assets ordered by arrival ETA
 546 |   const exposedAssets: ExposedAssetAlert[] = dataset.assets
 547 |     .map((asset) => {
 548 |       const idx = cellIndex(asset.row, asset.col);
 549 |       const rawEta = snap.arrivalTimeMin[idx];
 550 |       const etaMinutes =
 551 |         rawEta !== null ? Math.max(0, Math.round(rawEta - snap.simulatedMinutes)) : null;
 552 |       const distanceToFireM = minDistanceToFireCellsM(
 553 |         { row: asset.row, col: asset.col },
 554 |         refFireCoords,
 555 |       );
 556 |       const action: ExposedAssetAlert["action"] =
 557 |         etaMinutes !== null && etaMinutes <= 60
 558 |           ? "IMMEDIATE_EVAC"
 559 |           : (etaMinutes !== null && etaMinutes <= 150) || distanceToFireM <= 900
 560 |             ? "STRUCTURE_DEFENSE"
 561 |             : "MONITOR";
 562 |       return {
 563 |         assetId: asset.assetId,
 564 |         name: asset.name,
 565 |         type: asset.type,
 566 |         coord: { row: asset.row, col: asset.col },
 567 |         etaMinutes,
 568 |         distanceToFireM,
 569 |         priorityWeight: asset.priorityWeight,
 570 |         populationAtRisk: asset.populationAtRisk ?? 0,
 571 |         structuresCount: asset.structuresCount ?? 0,
 572 |         evacuationTimeMin: asset.evacuationTimeMin ?? 0,
 573 |         action,
 574 |       };
 575 |     })
 576 |     .sort((a, b) => (a.etaMinutes ?? 9999) - (b.etaMinutes ?? 9999));
 577 | 
 578 |   const totalPopulationAtRisk = exposedAssets
 579 |     .filter((a) => a.action !== "MONITOR" || (a.etaMinutes !== null && a.etaMinutes <= 180))
 580 |     .reduce((sum, a) => sum + a.populationAtRisk, 0);
 581 | 
 582 |   // Micro-meteorology at current tick
 583 |   const wxSeries = buildWeatherSeries(run.scenario.weather, run.totalTicks, run.randomSeed);
 584 |   const wx = wxSeries[Math.min(snap.tick, wxSeries.length - 1)] ?? wxSeries[0];
 585 |   let sum1h = 0;
 586 |   let sumCanopy = 0;
 587 |   for (const fc of refFireCoords) {
 588 |     const idx = cellIndex(fc.row, fc.col);
 589 |     sum1h += dataset.deadFuelMoisture1h?.[idx] ?? dataset.fuelMoisture[idx] * 0.65;
 590 |     sumCanopy += dataset.canopyCoverPct?.[idx] ?? 35;
 591 |   }
 592 |   const avgDeadFuelMoisture1hPct = round2((sum1h / Math.max(1, refFireCoords.length)) * 100);
 593 |   const avgCanopyCoverPct = Math.round(sumCanopy / Math.max(1, refFireCoords.length));
 594 | 
 595 |   const microMet: MicroMetTelemetry = {
 596 |     temperatureC: wx.temperatureC,
 597 |     relativeHumidityPct: wx.relativeHumidityPct,
 598 |     windSpeedMps: wx.windSpeedMps,
 599 |     windGustMps: wx.windGustMps,
 600 |     windFromDeg: wx.windFromDeg,
 601 |     vpdKpa: wx.vpdKpa,
 602 |     hainesIndex: wx.hainesIndex,
 603 |     avgDeadFuelMoisture1hPct,
 604 |     avgCanopyCoverPct,
 605 |   };
 606 | 
 607 |   // Real NASA FIRMS thermal-anomaly detections attached to the authoritative dataset
 608 |   // (never synthesized from simulation state). Datasets without FIRMS rows yield [].
 609 |   const firmsDetections: FirmsHotspot[] = (dataset.firmsDetections ?? []).map((d) => ({ ...d }));
 610 | 
 611 |   // Rank water staging / hydrant / dip points by distance to active front
 612 |   const waterStagingPoints: RankedWaterStagingPoint[] = (dataset.waterStagingPoints ?? [])
 613 |     .map((pt) => ({
 614 |       ...pt,
 615 |       distanceToFireM: minDistanceToFireCellsM({ row: pt.row, col: pt.col }, refFireCoords),
 616 |     }))
 617 |     .sort((a, b) => a.distanceToFireM - b.distanceToFireM);
 618 | 
 619 |   // Perimeter growth & NWCG Resource Sizing
 620 |   const activePerimeterM = Math.max(200, activePerimeterEdges * CELL_SIZE_M);
 621 |   const windFactor = 1 + run.scenario.weather.windSpeedMps * 0.08;
 622 |   const estimatedGrowthMPerHr = Math.round(activePerimeterM * 0.22 * windFactor);
 623 |   const requiredLineProdMPerHr = Math.round(estimatedGrowthMPerHr * 1.25);
 624 | 
 625 |   const resources: ResourceDispatchLine[] = [];
 626 |   if (nwcgClass === "LOW") {
 627 |     resources.push(
 628 |       {
 629 |         resourceType: "Type 6 Wildland Engine",
 630 |         unitClass: "ENGINE",
 631 |         quantity: 2,
 632 |         personnelPerUnit: 3,
 633 |         totalPersonnel: 6,
 634 |         lineProdRateMPerHr: 320,
 635 |         triggerReason: "Direct attack on low-intensity perimeter (< 350 kW/m)",
 636 |       },
 637 |       {
 638 |         resourceType: "Type 2 Hand Crew",
 639 |         unitClass: "HAND_CREW",
 640 |         quantity: 1,
 641 |         personnelPerUnit: 18,
 642 |         totalPersonnel: 18,
 643 |         lineProdRateMPerHr: 280,
 644 |         triggerReason: "Mop-up, cold trailing & anchor verification",
 645 |       },
 646 |     );
 647 |   } else if (nwcgClass === "MODERATE") {
 648 |     resources.push(
 649 |       {
 650 |         resourceType: "Type 3 Wildland Engine (4×4)",
 651 |         unitClass: "ENGINE",
 652 |         quantity: 3,
 653 |         personnelPerUnit: 4,
 654 |         totalPersonnel: 12,
 655 |         lineProdRateMPerHr: 540,
 656 |         triggerReason: "Byram flame 1.2–2.4 m; flank hose-lays & foam line",
 657 |       },
 658 |       {
 659 |         resourceType: "Type 2 IA Hand Crew",
 660 |         unitClass: "HAND_CREW",
 661 |         quantity: 2,
 662 |         personnelPerUnit: 20,
 663 |         totalPersonnel: 40,
 664 |         lineProdRateMPerHr: 420,
 665 |         triggerReason: "Containment line anchoring & spot-fire suppression",
 666 |       },
 667 |       {
 668 |         resourceType: "Helitack Bucket Pod",
 669 |         unitClass: "AERIAL",
 670 |         quantity: 1,
 671 |         personnelPerUnit: 8,
 672 |         totalPersonnel: 8,
 673 |         lineProdRateMPerHr: 350,
 674 |         triggerReason: "Head-fire cooling for ground crew safety",
 675 |       },
 676 |     );
 677 |   } else {
 678 |     resources.push(
 679 |       {
 680 |         resourceType: "Type 3 Wildland Engine (4×4)",
 681 |         unitClass: "ENGINE",
 682 |         quantity: nwcgClass === "EXTREME" ? 5 : 4,
 683 |         personnelPerUnit: 4,
 684 |         totalPersonnel: nwcgClass === "EXTREME" ? 20 : 16,
 685 |         lineProdRateMPerHr: 800,
 686 |         triggerReason: "Structure defense & indirect line holding",
 687 |       },
 688 |       {
 689 |         resourceType: "Type 1 Hotshot Crew (IHC)",
 690 |         unitClass: "HAND_CREW",
 691 |         quantity: nwcgClass === "EXTREME" ? 3 : 2,
 692 |         personnelPerUnit: 20,
 693 |         totalPersonnel: nwcgClass === "EXTREME" ? 60 : 40,
 694 |         lineProdRateMPerHr: 760,
 695 |         triggerReason: `High/Extreme intensity (${Math.round(effectiveIntensityKwM)} kW/m) — indirect burnout operations`,
 696 |       },
 697 |       {
 698 |         resourceType: "Wildland Dozer Strike Team",
 699 |         unitClass: "HEAVY",
 700 |         quantity: 2,
 701 |         personnelPerUnit: 2,
 702 |         totalPersonnel: 4,
 703 |         lineProdRateMPerHr: 900,
 704 |         triggerReason: "Rapid wide indirect fuel-break construction",
 705 |       },
 706 |       {
 707 |         resourceType: "Large Air Tanker (LAT)",
 708 |         unitClass: "AERIAL",
 709 |         quantity: nwcgClass === "EXTREME" ? 2 : 1,
 710 |         personnelPerUnit: 4,
 711 |         totalPersonnel: nwcgClass === "EXTREME" ? 8 : 4,
 712 |         lineProdRateMPerHr: 1200,
 713 |         triggerReason: `Flame length ${byramFlameLengthM} m exceeds safe direct head attack threshold`,
 714 |       },
 715 |     );
 716 |   }
 717 | 
 718 |   const totalPersonnel = resources.reduce((acc, r) => acc + r.totalPersonnel, 0);
 719 |   const latAirTankerTriggered = nwcgClass === "HIGH" || nwcgClass === "EXTREME";
 720 |   const clearRoutesCount = corridors.filter((c) => c.status !== "BLOCKED").length;
 721 |   const primaryRoute = corridors[0];
 722 |   const urgentAsset = exposedAssets[0];
 723 | 
 724 |   const calloutOrderText = [
 725 |     `ICS INITIAL DISPATCH BRIEF — ${run.runId} [LOCAL DETERMINISTIC ENGINE]`,
 726 |     `STATUS: ${nwcgClass} INTENSITY · ${affectedAreaHa} ha affected · ${potentially120mHa} ha at risk (120m)`,
 727 |     `ENERGY: Peak ${Math.round(effectiveIntensityKwM)} kW/m · Flame ${byramFlameLengthM} m · FRP ${round2(totalEstimatedFrpMw)} MW`,
 728 |     `POSTURE: ${attackPosture}`,
 729 |     `PRIMARY CLEAR ROUTE: ${primaryRoute?.label ?? "None"} (${primaryRoute?.distanceM ?? 0} m, ETA ${primaryRoute?.etaMinutes ?? 0} min, ${primaryRoute?.roadCoveragePct ?? 0}% road, ${primaryRoute?.status ?? "BLOCKED"})`,
 730 |     `BACKUP / EGRESS: ${corridors[1]?.label ?? "None"} (${corridors[1]?.status ?? "BLOCKED"})`,
 731 |     `SAFETY ZONE (Butler-Cohen 4×L): ${butlerCohenSsdM} m radius${slopeConvectiveWarning ? " + STEEP SLOPE CONVECTIVE ADVISORY" : ""}`,
 732 |     `PERSONNEL REQUEST: ${totalPersonnel} total (${resources.map((r) => `${r.quantity}× ${r.resourceType}`).join(", ")})`,
 733 |     urgentAsset
 734 |       ? `PRIORITY ASSET: ${urgentAsset.name} — ${urgentAsset.action} (ETA ${urgentAsset.etaMinutes !== null ? `${urgentAsset.etaMinutes}m` : ">180m"}, ${urgentAsset.distanceToFireM} m)`
 735 |       : `PRIORITY ASSET: None within 180 min forecast cone`,
 736 |     `SAFETY NOTE: Deterministic decision-support output only. Not connected to live emergency dispatch.`,
 737 |   ].join("\n");
 738 | 
 739 |   return {
 740 |     generatedAt: new Date().toISOString(),
 741 |     runId: run.runId,
 742 |     tick: snap.tick,
 743 |     simulatedMinutes: snap.simulatedMinutes,
 744 |     sourceMode: "LOCAL_DETERMINISTIC_ENGINE",
 745 |     burningCells,
 746 |     ignitedCells,
 747 |     burnedCells,
 748 |     affectedAreaHa,
 749 |     peakIntensityKwM: Math.round(effectiveIntensityKwM),
 750 |     avgBurningIntensityKwM,
 751 |     totalEstimatedFrpMw: round2(totalEstimatedFrpMw),
 752 |     frpDensityMwPerHa,
 753 |     byramFlameLengthM,
 754 |     butlerCohenSsdM,
 755 |     slopeConvectiveWarning,
 756 |     nwcgClass,
 757 |     attackPosture,
 758 |     fireClusters,
 759 |     dnbrBreakdownHa,
 760 |     dnbrGrid,
 761 |     potentially60mHa,
 762 |     potentially120mHa,
 763 |     potentially180mHa,
 764 |     exposedAssets,
 765 |     corridors,
 766 |     activePerimeterM,
 767 |     estimatedGrowthMPerHr,
 768 |     requiredLineProdMPerHr,
 769 |     resources,
 770 |     totalPersonnel,
 771 |     latAirTankerTriggered,
 772 |     lces: {
 773 |       lookouts: `Establish high-ridge visual on North Shola Saddle (4, 44) monitoring ${fireClusters.length || 1} active sector(s)`,
 774 |       communications: "Dual-channel tactical radio + offline local telemetry sync (Gemini Live decoupled)",
 775 |       escapeRoutesCount: clearRoutesCount,
 776 |       safetyZoneRadiusM: butlerCohenSsdM,
 777 |       safetyZoneNote: slopeConvectiveWarning
 778 |         ? "Terrain exceeds 15° — expand Butler-Cohen 4×L zone downslope away from chutes/draws"
 779 |         : "Standard flat-ground 4× flame height radiative threshold (7.0 kW/m²)",
 780 |     },
 781 |     calloutOrderText,
 782 |     microMet,
 783 |     firmsDetections,
 784 |     waterStagingPoints,
 785 |     totalPopulationAtRisk,
 786 |   };
 787 | }
 788 | 
```
