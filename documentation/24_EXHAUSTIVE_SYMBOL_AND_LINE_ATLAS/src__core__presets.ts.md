# Line-by-Line Atlas: `src/core/presets.ts`

- **File**: [`src/core/presets.ts`](../../src/core/presets.ts)
- **Total Lines**: `430`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `5` · **Constants**: `4`



## Imports
- `L4–L14`: `import {   type DatasetVersion,   DispatchStrategyId,   GRID_HEIGHT,   GRID_WIDTH,   MovementProfile,   ObjectiveWeights,   ScenarioConfig,   TIC`
- `L15–L15`: `import { cellIndex, hashObject } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L100–L106` | `export DEFAULT_OBJECTIVE_WEIGHTS` | `export const DEFAULT_OBJECTIVE_WEIGHTS: ObjectiveWeights = {` |
| `L108–L124` | `export DEFAULT_UNITS` | `export const DEFAULT_UNITS: UnitConfig[] = [` |
| `L255–L273` | `export SCENARIO_PRESETS` | `export const SCENARIO_PRESETS: ScenarioPresetSpec[] = [` |
| `L405–L407` | `export STRATEGY_METADATA` | `export const STRATEGY_METADATA: Record<` |

## Types, Interfaces & Enums
### export interface `ScenarioPresetSpec` (`L239–L253`)
- **Body (13 lines)**: `presetId: string;`, `label: string;`, `severityTag: "LOW" \| "MODERATE" \| "HIGH" \| "EXTREME";`, `description: string;`, `ignitionCells: Array<{ row: number; col: number }>;`, `durationMinutes: number;`, `windSpeedMps: number;`, `windFromDeg: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `fuelMoistureMultiplier: number;`, `reserveUnitCount: number;`, `randomSeed: number;`

## Function, Class & Component Breakdown
### export function `snapToBurnableCell` (`L18–L23`, 6 lines)
```ts
export function snapToBurnableCell(
  dataset: Pick<DatasetVersion, "burnableMask" | "fuelLoad">,
  targetRow: number,
  targetCol: number,
  usedKeys?: Set<string>,
): { row: number; col: number }
```
- **Comment**: Find the nearest burnable cell on any real terrain grid so ignitions never land on water/buildings.
- **Calls**: *(none)*

### export function `snapScenarioToDataset` (`L58–L98`, 41 lines)
```ts
export function snapScenarioToDataset(dataset: DatasetVersion, scenario: ScenarioConfig): ScenarioConfig
```
- **Comment**: Snap ignition cells to burnable fuel and ground units off water cells on any real-world dataset.
- **Calls**: `add`, `cellIndex`, `hashObject`, `hypot`, `map`, `snapToBurnableCell`

### export function `computeScenarioHash` (`L331–L347`, 17 lines)
```ts
export function computeScenarioHash(
  cfg: Omit<ScenarioConfig, "configHash" | "createdAt">,
): string
```
- **Calls**: `hashObject`

### export function `createScenarioConfig` (`L349–L354`, 6 lines)
```ts
export function createScenarioConfig(
  overrides: Partial<Omit<ScenarioConfig, "configHash" | "createdAt">> &
```
- **Calls**: *(none)*

### export function `cloneScenarioWithStrategy` (`L391–L403`, 13 lines)
```ts
export function cloneScenarioWithStrategy(
  base: ScenarioConfig,
  strategyId: DispatchStrategyId,
  scenarioIdSuffix: string,
  name: string,
): ScenarioConfig
```
- **Calls**: `createScenarioConfig`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Default scenario presets and canonical virtual firefighting unit roster.
   2 | // Uses explicit immutable config hashes so Scenarios A/B/C share identical initial conditions.
   3 | 
   4 | import {
   5 |   type DatasetVersion,
   6 |   DispatchStrategyId,
   7 |   GRID_HEIGHT,
   8 |   GRID_WIDTH,
   9 |   MovementProfile,
  10 |   ObjectiveWeights,
  11 |   ScenarioConfig,
  12 |   TICK_MINUTES,
  13 |   UnitConfig,
  14 | } from "./contracts";
  15 | import { cellIndex, hashObject } from "./rng";
  16 | 
  17 | /** Find the nearest burnable cell on any real terrain grid so ignitions never land on water/buildings. */
  18 | export function snapToBurnableCell(
  19 |   dataset: Pick<DatasetVersion, "burnableMask" | "fuelLoad">,
  20 |   targetRow: number,
  21 |   targetCol: number,
  22 |   usedKeys?: Set<string>,
  23 | ): { row: number; col: number } {
  24 |   const startIdx = cellIndex(targetRow, targetCol);
  25 |   const startKey = `${targetRow},${targetCol}`;
  26 |   if (dataset.burnableMask[startIdx] === 1 && !usedKeys?.has(startKey)) {
  27 |     return { row: targetRow, col: targetCol };
  28 |   }
  29 |   let best: { row: number; col: number; score: number } | null = null;
  30 |   for (let r = 0; r < GRID_HEIGHT; r++) {
  31 |     for (let c = 0; c < GRID_WIDTH; c++) {
  32 |       if (dataset.burnableMask[cellIndex(r, c)] !== 1) continue;
  33 |       if (usedKeys?.has(`${r},${c}`)) continue;
  34 |       const dist = Math.hypot(r - targetRow, c - targetCol);
  35 |       let burnableNeighbors = 0;
  36 |       for (let dr = -1; dr <= 1; dr++) {
  37 |         for (let dc = -1; dc <= 1; dc++) {
  38 |           if (dr === 0 && dc === 0) continue;
  39 |           const nr = r + dr;
  40 |           const nc = c + dc;
  41 |           if (nr >= 0 && nr < GRID_HEIGHT && nc >= 0 && nc < GRID_WIDTH && dataset.burnableMask[cellIndex(nr, nc)] === 1) {
  42 |             burnableNeighbors++;
  43 |           }
  44 |         }
  45 |       }
  46 |       const fuelBonus = (dataset.fuelLoad[cellIndex(r, c)] ?? 1) * 0.6;
  47 |       const contiguousBonus = burnableNeighbors >= 5 ? 8 : burnableNeighbors >= 3 ? 2 : -6;
  48 |       const score = dist - fuelBonus - contiguousBonus;
  49 |       if (!best || score < best.score) {
  50 |         best = { row: r, col: c, score };
  51 |       }
  52 |     }
  53 |   }
  54 |   return best ? { row: best.row, col: best.col } : { row: targetRow, col: targetCol };
  55 | }
  56 | 
  57 | /** Snap ignition cells to burnable fuel and ground units off water cells on any real-world dataset. */
  58 | export function snapScenarioToDataset(dataset: DatasetVersion, scenario: ScenarioConfig): ScenarioConfig {
  59 |   const used = new Set<string>();
  60 |   const snappedIgnitions = scenario.ignitionCells.map((ic) => {
  61 |     const pt = snapToBurnableCell(dataset, ic.row, ic.col, used);
  62 |     used.add(`${pt.row},${pt.col}`);
  63 |     return pt;
  64 |   });
  65 | 
  66 |   const snappedUnits = scenario.units.map((u) => {
  67 |     if (u.movementProfile === MovementProfile.AERIAL) return u;
  68 |     const idx = cellIndex(u.startRow, u.startCol);
  69 |     if (dataset.waterSources[idx] === 0) return u;
  70 |     let best: { row: number; col: number; dist: number } | null = null;
  71 |     for (let r = 0; r < GRID_HEIGHT; r++) {
  72 |       for (let c = 0; c < GRID_WIDTH; c++) {
  73 |         if (dataset.waterSources[cellIndex(r, c)] === 1) continue;
  74 |         const dist = Math.hypot(r - u.startRow, c - u.startCol);
  75 |         if (!best || dist < best.dist) best = { row: r, col: c, dist };
  76 |       }
  77 |     }
  78 |     return best ? { ...u, startRow: best.row, startCol: best.col } : u;
  79 |   });
  80 | 
  81 |   return {
  82 |     ...scenario,
  83 |     ignitionCells: snappedIgnitions,
  84 |     units: snappedUnits,
  85 |     configHash: hashObject({
  86 |       datasetVersionId: scenario.datasetVersionId,
  87 |       ignitionCells: snappedIgnitions,
  88 |       durationMinutes: scenario.durationMinutes,
  89 |       tickMinutes: TICK_MINUTES,
  90 |       weather: scenario.weather,
  91 |       fuelMoistureMultiplier: scenario.fuelMoistureMultiplier,
  92 |       strategyId: scenario.strategyId,
  93 |       objectiveWeights: scenario.objectiveWeights,
  94 |       units: snappedUnits.map((u) => ({ id: u.unitId, r: u.startRow, c: u.startCol, p: u.movementProfile })),
  95 |       randomSeed: scenario.randomSeed,
  96 |     }),
  97 |   };
  98 | }
  99 | 
 100 | export const DEFAULT_OBJECTIVE_WEIGHTS: ObjectiveWeights = {
 101 |   wA: 1.0, // Burned hectares
 102 |   wT: 0.25, // Containment time (per 10 min)
 103 |   wR: 0.15, // Resource consumed
 104 |   wD: 0.008, // Travel distance (per m, scaled to km equivalents via 0.008 => 8 pts/km)
 105 |   wV: 2.2, // Asset exposure priority score
 106 | };
 107 | 
 108 | export const DEFAULT_UNITS: UnitConfig[] = [
 109 |   {
 110 |     unitId: "UNIT-01",
 111 |     callsign: "Engine Alpha (T3)",
 112 |     startRow: 51,
 113 |     startCol: 31,
 114 |     movementSpeedMPerMin: 170,
 115 |     movementProfile: MovementProfile.ROAD,
 116 |     operationalCapacity: 100,
 117 |     suppressionRate: 0.56,
 118 |     cooldownMin: 10,
 119 |     nwcgType: "Type 3 Engine 4×4",
 120 |     crewSize: 4,
 121 |     tankCapacityL: 1890,
 122 |     hoseLengthM: 460,
 123 |     homeStation: "South Depot & Staging",
 124 |   },
 125 |   {
 126 |     unitId: "UNIT-02",
 127 |     callsign: "Engine Bravo (T3)",
 128 |     startRow: 52,
 129 |     startCol: 34,
 130 |     movementSpeedMPerMin: 160,
 131 |     movementProfile: MovementProfile.ROAD,
 132 |     operationalCapacity: 100,
 133 |     suppressionRate: 0.52,
 134 |     cooldownMin: 10,
 135 |     nwcgType: "Type 3 Engine 4×4",
 136 |     crewSize: 4,
 137 |     tankCapacityL: 1890,
 138 |     hoseLengthM: 460,
 139 |     homeStation: "South Depot & Staging",
 140 |   },
 141 |   {
 142 |     unitId: "UNIT-03",
 143 |     callsign: "Crew Charlie (T2IA)",
 144 |     startRow: 38,
 145 |     startCol: 27,
 146 |     movementSpeedMPerMin: 120,
 147 |     movementProfile: MovementProfile.OFFROAD,
 148 |     operationalCapacity: 95,
 149 |     suppressionRate: 0.5,
 150 |     cooldownMin: 20,
 151 |     nwcgType: "Type 2 IA Hand Crew",
 152 |     crewSize: 20,
 153 |     tankCapacityL: 0,
 154 |     hoseLengthM: 0,
 155 |     homeStation: "Ridge Ranger Outpost",
 156 |   },
 157 |   {
 158 |     unitId: "UNIT-04",
 159 |     callsign: "Helitack Delta (T2)",
 160 |     startRow: 47,
 161 |     startCol: 20,
 162 |     movementSpeedMPerMin: 290,
 163 |     movementProfile: MovementProfile.AERIAL,
 164 |     operationalCapacity: 85,
 165 |     suppressionRate: 0.68,
 166 |     cooldownMin: 20,
 167 |     nwcgType: "Type 2 Helicopter Bucket",
 168 |     crewSize: 8,
 169 |     tankCapacityL: 1135,
 170 |     hoseLengthM: 0,
 171 |     homeStation: "Reservoir Helipad",
 172 |   },
 173 |   {
 174 |     unitId: "UNIT-05",
 175 |     callsign: "Tender Echo (T1)",
 176 |     startRow: 28,
 177 |     startCol: 29,
 178 |     movementSpeedMPerMin: 140,
 179 |     movementProfile: MovementProfile.TERRAIN,
 180 |     operationalCapacity: 120,
 181 |     suppressionRate: 0.54,
 182 |     cooldownMin: 10,
 183 |     nwcgType: "Type 1 Water Tender",
 184 |     crewSize: 2,
 185 |     tankCapacityL: 11350,
 186 |     hoseLengthM: 180,
 187 |     homeStation: "Mid-Ridge Junction",
 188 |   },
 189 |   {
 190 |     unitId: "UNIT-06",
 191 |     callsign: "Brush Foxtrot (T6)",
 192 |     startRow: 18,
 193 |     startCol: 46,
 194 |     movementSpeedMPerMin: 185,
 195 |     movementProfile: MovementProfile.ROAD,
 196 |     operationalCapacity: 85,
 197 |     suppressionRate: 0.44,
 198 |     cooldownMin: 10,
 199 |     nwcgType: "Type 6 Brush Engine",
 200 |     crewSize: 3,
 201 |     tankCapacityL: 950,
 202 |     hoseLengthM: 300,
 203 |     homeStation: "Kundah Ridge Hamlet",
 204 |   },
 205 |   {
 206 |     unitId: "UNIT-07",
 207 |     callsign: "Hotshot Golf (IHC)",
 208 |     startRow: 24,
 209 |     startCol: 24,
 210 |     movementSpeedMPerMin: 130,
 211 |     movementProfile: MovementProfile.OFFROAD,
 212 |     operationalCapacity: 110,
 213 |     suppressionRate: 0.62,
 214 |     cooldownMin: 20,
 215 |     nwcgType: "Type 1 Hotshot Crew",
 216 |     crewSize: 20,
 217 |     tankCapacityL: 0,
 218 |     hoseLengthM: 0,
 219 |     homeStation: "Endemic Shola Sector",
 220 |   },
 221 |   {
 222 |     unitId: "UNIT-08",
 223 |     callsign: "Dozer Hotel (T2)",
 224 |     startRow: 44,
 225 |     startCol: 36,
 226 |     movementSpeedMPerMin: 110,
 227 |     movementProfile: MovementProfile.TERRAIN,
 228 |     operationalCapacity: 130,
 229 |     suppressionRate: 0.72,
 230 |     cooldownMin: 15,
 231 |     nwcgType: "Type 2 Wildland Dozer",
 232 |     crewSize: 2,
 233 |     tankCapacityL: 0,
 234 |     hoseLengthM: 0,
 235 |     homeStation: "Tea Estate Yard",
 236 |   },
 237 | ];
 238 | 
 239 | export interface ScenarioPresetSpec {
 240 |   presetId: string;
 241 |   label: string;
 242 |   severityTag: "LOW" | "MODERATE" | "HIGH" | "EXTREME";
 243 |   description: string;
 244 |   ignitionCells: Array<{ row: number; col: number }>;
 245 |   durationMinutes: number;
 246 |   windSpeedMps: number;
 247 |   windFromDeg: number;
 248 |   temperatureC: number;
 249 |   relativeHumidityPct: number;
 250 |   fuelMoistureMultiplier: number;
 251 |   reserveUnitCount: number;
 252 |   randomSeed: number;
 253 | }
 254 | 
 255 | export const SCENARIO_PRESETS: ScenarioPresetSpec[] = [
 256 |   {
 257 |     presetId: "NILGIRIS-SW-BENCHMARK",
 258 |     label: "Nilgiris SW Wind Ridge Fire",
 259 |     severityTag: "MODERATE",
 260 |     description: "Canonical afternoon benchmark: SW upslope wind pushing toward Kundah Ridge Hamlet and Shola Relay Tower.",
 261 |     ignitionCells: [
 262 |       { row: 34, col: 36 },
 263 |       { row: 35, col: 36 },
 264 |     ],
 265 |     durationMinutes: 180,
 266 |     windSpeedMps: 9.2,
 267 |     windFromDeg: 225,
 268 |     temperatureC: 33,
 269 |     relativeHumidityPct: 24,
 270 |     fuelMoistureMultiplier: 0.85,
 271 |     reserveUnitCount: 1,
 272 |     randomSeed: 41027,
 273 |   },
 274 |   {
 275 |     presetId: "EXTREME-FOEHN-BLOWUP",
 276 |     label: "Extreme Foehn Saddle Blowup",
 277 |     severityTag: "EXTREME",
 278 |     description: "Dual-front dry windstorm (16.5 m/s, 14% RH, cured fuels) forcing LAT air tankers, indirect line, and evac alerts.",
 279 |     ignitionCells: [
 280 |       { row: 30, col: 38 },
 281 |       { row: 28, col: 41 },
 282 |       { row: 32, col: 35 },
 283 |     ],
 284 |     durationMinutes: 180,
 285 |     windSpeedMps: 16.5,
 286 |     windFromDeg: 215,
 287 |     temperatureC: 39,
 288 |     relativeHumidityPct: 14,
 289 |     fuelMoistureMultiplier: 0.56,
 290 |     reserveUnitCount: 0,
 291 |     randomSeed: 88214,
 292 |   },
 293 |   {
 294 |     presetId: "RESERVOIR-SPOT-CLUSTER",
 295 |     label: "Reservoir Flank Spot-Fire Cluster",
 296 |     severityTag: "HIGH",
 297 |     description: "Three lightning/ember spot ignitions testing multi-cluster FRP aggregation and dual safe access corridors.",
 298 |     ignitionCells: [
 299 |       { row: 42, col: 25 },
 300 |       { row: 36, col: 19 },
 301 |       { row: 27, col: 23 },
 302 |     ],
 303 |     durationMinutes: 180,
 304 |     windSpeedMps: 11.8,
 305 |     windFromDeg: 195,
 306 |     temperatureC: 35,
 307 |     relativeHumidityPct: 19,
 308 |     fuelMoistureMultiplier: 0.72,
 309 |     reserveUnitCount: 1,
 310 |     randomSeed: 55109,
 311 |   },
 312 |   {
 313 |     presetId: "OVERNIGHT-HIGH-RH",
 314 |     label: "Overnight High-RH Containment Drill",
 315 |     severityTag: "LOW",
 316 |     description: "Nocturnal moisture recovery (52% RH, 21°C, light 4.2 m/s wind) for direct-attack mop-up comparison.",
 317 |     ignitionCells: [
 318 |       { row: 38, col: 42 },
 319 |     ],
 320 |     durationMinutes: 180,
 321 |     windSpeedMps: 4.2,
 322 |     windFromDeg: 255,
 323 |     temperatureC: 21,
 324 |     relativeHumidityPct: 52,
 325 |     fuelMoistureMultiplier: 1.28,
 326 |     reserveUnitCount: 2,
 327 |     randomSeed: 19402,
 328 |   },
 329 | ];
 330 | 
 331 | export function computeScenarioHash(
 332 |   cfg: Omit<ScenarioConfig, "configHash" | "createdAt">,
 333 | ): string {
 334 |   return hashObject({
 335 |     datasetVersionId: cfg.datasetVersionId,
 336 |     ignitionCells: cfg.ignitionCells,
 337 |     durationMinutes: cfg.durationMinutes,
 338 |     timestepMinutes: cfg.timestepMinutes,
 339 |     weather: cfg.weather,
 340 |     fuelMoistureMultiplier: cfg.fuelMoistureMultiplier,
 341 |     units: cfg.units,
 342 |     strategyId: cfg.strategyId,
 343 |     reserveUnitCount: cfg.reserveUnitCount,
 344 |     objectiveWeights: cfg.objectiveWeights,
 345 |     randomSeed: cfg.randomSeed,
 346 |   });
 347 | }
 348 | 
 349 | export function createScenarioConfig(
 350 |   overrides: Partial<Omit<ScenarioConfig, "configHash" | "createdAt">> & {
 351 |     scenarioId: string;
 352 |     name: string;
 353 |     datasetVersionId: string;
 354 |   },
 355 | ): ScenarioConfig {
 356 |   const base: Omit<ScenarioConfig, "configHash" | "createdAt"> = {
 357 |     scenarioId: overrides.scenarioId,
 358 |     name: overrides.name,
 359 |     datasetVersionId: overrides.datasetVersionId,
 360 |     ignitionCells: overrides.ignitionCells ?? [
 361 |       { row: 34, col: 36 },
 362 |       { row: 35, col: 36 },
 363 |     ],
 364 |     durationMinutes: Math.max(
 365 |       TICK_MINUTES,
 366 |       Math.round((overrides.durationMinutes ?? 180) / TICK_MINUTES) * TICK_MINUTES,
 367 |     ),
 368 |     timestepMinutes: TICK_MINUTES,
 369 |     weather: overrides.weather ?? {
 370 |       windSpeedMps: 9.2,
 371 |       windFromDeg: 225, // SW wind pushing fire NE toward Kundah Ridge Hamlet & Relay Tower
 372 |       temperatureC: 33,
 373 |       relativeHumidityPct: 24,
 374 |       precipitationMmPerHr: 0,
 375 |       windShiftPerHourDeg: 4,
 376 |     },
 377 |     fuelMoistureMultiplier: overrides.fuelMoistureMultiplier ?? 0.85,
 378 |     units: overrides.units ?? DEFAULT_UNITS.map((u) => ({ ...u })),
 379 |     strategyId: overrides.strategyId ?? "OPTIMISED_L3",
 380 |     reserveUnitCount: overrides.reserveUnitCount ?? 1,
 381 |     objectiveWeights: overrides.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
 382 |     randomSeed: overrides.randomSeed ?? 41027,
 383 |   };
 384 |   return {
 385 |     ...base,
 386 |     createdAt: new Date().toISOString(),
 387 |     configHash: computeScenarioHash(base),
 388 |   };
 389 | }
 390 | 
 391 | export function cloneScenarioWithStrategy(
 392 |   base: ScenarioConfig,
 393 |   strategyId: DispatchStrategyId,
 394 |   scenarioIdSuffix: string,
 395 |   name: string,
 396 | ): ScenarioConfig {
 397 |   return createScenarioConfig({
 398 |     ...base,
 399 |     scenarioId: `${base.scenarioId}-${scenarioIdSuffix}`,
 400 |     name,
 401 |     strategyId,
 402 |   });
 403 | }
 404 | 
 405 | export const STRATEGY_METADATA: Record<
 406 |   DispatchStrategyId,
 407 |   { level: string; label: string; description: string }
 408 | > = {
 409 |   NO_INTERVENTION: {
 410 |     level: "L0",
 411 |     label: "No Intervention (Baseline A)",
 412 |     description: "Natural wildfire spread with zero suppression units deployed.",
 413 |   },
 414 |   GREEDY_NEAREST: {
 415 |     level: "L1",
 416 |     label: "Basic Dispatch (Baseline B)",
 417 |     description: "Nearest available unit greedy dispatch without asset priority or reserve policy.",
 418 |   },
 419 |   PRIORITY_WEIGHTED_L2: {
 420 |     level: "L2",
 421 |     label: "Priority-Weighted Greedy",
 422 |     description: "Balances asset vulnerability, fireline intensity, travel cost, and reserve retention.",
 423 |   },
 424 |   OPTIMISED_L3: {
 425 |     level: "L3",
 426 |     label: "Optimised Assignment (Scenario C)",
 427 |     description: "Minimum-cost optimal unit-to-front matching using objective function J with reserve policy and cooldown awareness.",
 428 |   },
 429 | };
 430 | 
```
