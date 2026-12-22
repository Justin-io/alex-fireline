# Line-by-Line Atlas: `src/core/engine.test.ts`

- **File**: [`src/core/engine.test.ts`](../../src/core/engine.test.ts)
- **Total Lines**: `312`
- **Imports**: `11` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `0`

- **Tests**: `11`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L13`: `import {   CELL_SIZE_M,   DIAGONAL_DIST_M,   FireState,   GRID_HEIGHT,   GRID_WIDTH,   MovementProfile,   TOTAL_CELLS,   TICK_MINUTES,   UnitStat`
- `L14–L14`: `import { evaluateDatasetReadiness, inspectRawDatasetText } from "./dataset";`
- `L15–L15`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L16–L16`: `import type { DatasetVersion } from "./contracts";`
- `L17–L23`: `import {   CODE_TO_FIRE_STATE,   compareScenariosFairly,   computeDirectionalRosMPerMin,   executeFullSimulation,   isValidFireTransition, } from`
- `L24–L24`: `import { createScenarioConfig, DEFAULT_UNITS, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";`
- `L25–L25`: `import { calculateRouteDistanceM, findRouteAStar } from "./routing";`
- `L26–L26`: `import { buildAnalystExamplesFromRuns } from "./adaption";`
- `L27–L33`: `import {   analyzeFireIntelligenceAndDispatch,   classifyDnbrSeverity,   classifyIntensityNwcg,   computeByramFlameLengthM,   computeSafetyZoneRa`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L41–L60` | Spatial specification strictly enforces 64x64 grid at 100m metric CRS |
| `L62–L75` | Route distance correctly distinguishes orthogonal (100m) and diagonal (~141.421m) |
| `L77–L92` | A* routing respects impassable water cells and reaches valid target |
| `L94–L121` | Directional ROS responds to wind alignment and non-burnable barriers |
| `L123–L165` | Fire state transitions enforce invariants: burned never reignites, non-burnable never burns |
| `L167–L195` | Fair scenario comparison (A/B/C) executes identically seeded runs and computes honest metrics |
| `L197–L204` | Raw dataset inspector detects CSV missingness and duplicates |
| `L206–L222` | Byram flame length and Butler-Cohen safety zone obey documented wildland formulas |
| `L224–L235` | NWCG intensity and USGS dNBR classifiers map exact literature thresholds |
| `L237–L268` | Autonomous firefighter dispatch plan calculates clear corridors, resources, and ICS callout |
| `L270–L310` | Real Nilgiris dataset provides micro-layers, OSM assets, water points, weather telemetry, 8 units, and 4 presets |

## Function, Class & Component Breakdown
### function `loadRealDataset` (`L35–L39`, 5 lines)
```ts
function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion
```
- **Calls**: `Error`, `find`, `loadCachedRealDatasets`, `structuredClone`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import {
   4 |   CELL_SIZE_M,
   5 |   DIAGONAL_DIST_M,
   6 |   FireState,
   7 |   GRID_HEIGHT,
   8 |   GRID_WIDTH,
   9 |   MovementProfile,
  10 |   TOTAL_CELLS,
  11 |   TICK_MINUTES,
  12 |   UnitState,
  13 | } from "./contracts";
  14 | import { evaluateDatasetReadiness, inspectRawDatasetText } from "./dataset";
  15 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
  16 | import type { DatasetVersion } from "./contracts";
  17 | import {
  18 |   CODE_TO_FIRE_STATE,
  19 |   compareScenariosFairly,
  20 |   computeDirectionalRosMPerMin,
  21 |   executeFullSimulation,
  22 |   isValidFireTransition,
  23 | } from "./physics";
  24 | import { createScenarioConfig, DEFAULT_UNITS, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
  25 | import { calculateRouteDistanceM, findRouteAStar } from "./routing";
  26 | import { buildAnalystExamplesFromRuns } from "./adaption";
  27 | import {
  28 |   analyzeFireIntelligenceAndDispatch,
  29 |   classifyDnbrSeverity,
  30 |   classifyIntensityNwcg,
  31 |   computeByramFlameLengthM,
  32 |   computeSafetyZoneRadiusM,
  33 | } from "./dispatch";
  34 | 
  35 | function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion {
  36 |   const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === id);
  37 |   if (!ds) throw new Error(`Real dataset ${id} not found in storage/datasets/real`);
  38 |   return structuredClone(ds);
  39 | }
  40 | 
  41 | test("Spatial specification strictly enforces 64x64 grid at 100m metric CRS", () => {
  42 |   const ds = loadRealDataset();
  43 |   assert.equal(ds.gridSpec.width, GRID_WIDTH);
  44 |   assert.equal(ds.gridSpec.height, GRID_HEIGHT);
  45 |   assert.equal(ds.elevation.length, TOTAL_CELLS);
  46 |   assert.equal(ds.gridSpec.cellSizeM, CELL_SIZE_M);
  47 |   assert.equal(ds.gridSpec.crs, "EPSG:32643");
  48 |   assert.equal(ds.readiness.mandatoryLayersPresent, true);
  49 |   assert.equal(ds.readiness.spatialIntegrityValid, true);
  50 |   // Real ingested dataset is authoritative observed terrain/weather data
  51 |   assert.equal(ds.sourceClass, "LIVE_INGESTED");
  52 |   assert.equal(ds.readiness.status, "READY");
  53 | 
  54 |   // Reject geographic degree CRS
  55 |   const badCrs = evaluateDatasetReadiness({
  56 |     ...ds,
  57 |     gridSpec: { ...ds.gridSpec, crs: "EPSG:4326" },
  58 |   });
  59 |   assert.equal(badCrs.status, "BLOCKED");
  60 | });
  61 | 
  62 | test("Route distance correctly distinguishes orthogonal (100m) and diagonal (~141.421m)", () => {
  63 |   const ortho = calculateRouteDistanceM([
  64 |     { row: 10, col: 10 },
  65 |     { row: 10, col: 11 },
  66 |     { row: 10, col: 12 },
  67 |   ]);
  68 |   assert.equal(ortho, 200);
  69 | 
  70 |   const diag = calculateRouteDistanceM([
  71 |     { row: 10, col: 10 },
  72 |     { row: 11, col: 11 },
  73 |   ]);
  74 |   assert.ok(Math.abs(diag - DIAGONAL_DIST_M) < 0.05);
  75 | });
  76 | 
  77 | test("A* routing respects impassable water cells and reaches valid target", () => {
  78 |   const ds = loadRealDataset();
  79 |   const res = findRouteAStar(
  80 |     ds,
  81 |     { row: 52, col: 32 },
  82 |     { row: 34, col: 36 },
  83 |     MovementProfile.ROAD,
  84 |   );
  85 |   assert.equal(res.reachable, true);
  86 |   assert.ok(res.route.length > 5);
  87 |   assert.ok(res.distanceM > 500);
  88 |   // Ground unit path must never cross water cells
  89 |   for (const pt of res.route) {
  90 |     assert.equal(ds.waterSources[pt.row * GRID_WIDTH + pt.col], 0);
  91 |   }
  92 | });
  93 | 
  94 | test("Directional ROS responds to wind alignment and non-burnable barriers", () => {
  95 |   const ds = loadRealDataset();
  96 |   // Real Nilgiris burnable forest cells: (20,25) -> NE (19,26) headfire vs SW (21,24) backing
  97 |   const common = {
  98 |     dataset: ds,
  99 |     fromRow: 20,
 100 |     fromCol: 25,
 101 |     windSpeedMps: 10,
 102 |     windToDeg: 45, // blowing toward NE
 103 |     moistureMultiplier: 0.85,
 104 |     temperatureC: 34,
 105 |     relativeHumidityPct: 22,
 106 |     precipitationMmPerHr: 0,
 107 |     suppressionAtSource: 0,
 108 |     suppressionAtTarget: 0,
 109 |     fuelMoistureAtTarget: 0.14,
 110 |   };
 111 |   const headRos = computeDirectionalRosMPerMin({ ...common, toRow: 19, toCol: 26, dirDeg: 45 });
 112 |   const backRos = computeDirectionalRosMPerMin({ ...common, toRow: 21, toCol: 24, dirDeg: 225 });
 113 |   assert.ok(headRos > backRos, `Expected headfire ROS (${headRos}) > backing ROS (${backRos})`);
 114 | 
 115 |   // Water cell always yields 0 ROS
 116 |   const waterIdx = ds.waterSources.findIndex((w) => w === 1);
 117 |   const wr = Math.floor(waterIdx / GRID_WIDTH);
 118 |   const wc = waterIdx % GRID_WIDTH;
 119 |   const waterRos = computeDirectionalRosMPerMin({ ...common, toRow: wr, toCol: wc, dirDeg: 0 });
 120 |   assert.equal(waterRos, 0);
 121 | });
 122 | 
 123 | test("Fire state transitions enforce invariants: burned never reignites, non-burnable never burns", () => {
 124 |   assert.equal(isValidFireTransition(FireState.BURNED, FireState.BURNING), false);
 125 |   assert.equal(isValidFireTransition(FireState.BURNED, FireState.IGNITED), false);
 126 |   assert.equal(isValidFireTransition(FireState.NON_BURNABLE, FireState.IGNITED), false);
 127 |   assert.equal(isValidFireTransition(FireState.UNBURNED, FireState.IGNITED), true);
 128 | 
 129 |   const ds = loadRealDataset();
 130 |   const scenario = snapScenarioToDataset(ds, createScenarioConfig({
 131 |     scenarioId: "SCN-INV",
 132 |     name: "Invariant Run",
 133 |     datasetVersionId: ds.datasetVersionId,
 134 |     durationMinutes: 120,
 135 |     strategyId: "OPTIMISED_L3",
 136 |     randomSeed: 12345,
 137 |   }));
 138 |   const run = executeFullSimulation({ runId: "RUN-INV", dataset: ds, scenario });
 139 | 
 140 |   assert.equal(run.currentTick, 12);
 141 |   assert.equal(run.latestSnapshot.simulatedMinutes, 12 * TICK_MINUTES);
 142 | 
 143 |   // Verify no non-burnable cell ever ignited, and fuel/capacity never went negative
 144 |   for (const snap of run.snapshots) {
 145 |     for (let i = 0; i < TOTAL_CELLS; i++) {
 146 |       if (ds.burnableMask[i] === 0) {
 147 |         assert.equal(CODE_TO_FIRE_STATE[snap.fireStates[i]], FireState.NON_BURNABLE);
 148 |       }
 149 |       assert.ok(snap.remainingFuel[i] >= 0, "Fuel cannot be negative");
 150 |     }
 151 |     for (const u of snap.units) {
 152 |       assert.ok(u.remainingCapacity >= 0, "Unit capacity cannot be negative");
 153 |       assert.ok(u.cooldownRemainingMin >= 0, "Cooldown cannot be negative");
 154 |       assert.ok(u.remainingCapacity <= u.operationalCapacity, "Capacity cannot exceed max");
 155 |     }
 156 |   }
 157 | 
 158 |   // Verify deterministic replay with identical seed produces exact same state hashes
 159 |   const replay = executeFullSimulation({ runId: "RUN-INV-2", dataset: ds, scenario });
 160 |   assert.deepEqual(
 161 |     run.summaries.map((s) => s.stateHash),
 162 |     replay.summaries.map((s) => s.stateHash),
 163 |   );
 164 |   assert.equal(run.metrics!.burnedHectares, replay.metrics!.burnedHectares);
 165 | });
 166 | 
 167 | test("Fair scenario comparison (A/B/C) executes identically seeded runs and computes honest metrics", () => {
 168 |   const ds = loadRealDataset();
 169 |   const base = snapScenarioToDataset(ds, createScenarioConfig({
 170 |     scenarioId: "SCN-CMP",
 171 |     name: "Ridge Comparison",
 172 |     datasetVersionId: ds.datasetVersionId,
 173 |     durationMinutes: 160,
 174 |     randomSeed: 41027,
 175 |   }));
 176 |   const { comparison, runs } = compareScenariosFairly({
 177 |     dataset: ds,
 178 |     baseScenario: base,
 179 |     comparisonId: "CMP-TEST01",
 180 |   });
 181 | 
 182 |   assert.equal(runs.length, 3);
 183 |   assert.equal(comparison.runs[0].strategyId, "NO_INTERVENTION");
 184 |   assert.equal(comparison.runs[1].strategyId, "GREEDY_NEAREST");
 185 |   assert.equal(comparison.runs[2].strategyId, "OPTIMISED_L3");
 186 |   assert.ok(comparison.baselineBurnedHa > 0);
 187 |   // Active units must record valid transitions & assignments
 188 |   assert.ok(runs[2].assignments.length > 0);
 189 |   assert.ok(runs[2].unitHistory.some((h) => h.newState === UnitState.COOLDOWN || h.newState === UnitState.SUPPRESSING));
 190 | 
 191 |   // Verify Adaption dataset builder enforces event-level split and honest row count gate
 192 |   const adaptBundle = buildAnalystExamplesFromRuns(ds, runs);
 193 |   assert.ok(adaptBundle.totalRows > 0);
 194 |   assert.equal(adaptBundle.sftReady, false); // Clearly flags < 1,000 minimum rows
 195 | });
 196 | 
 197 | test("Raw dataset inspector detects CSV missingness and duplicates", () => {
 198 |   const csv = "row,col,elevation\n0,0,1200\n0,0,1200\n0,1,-9999\n";
 199 |   const res = inspectRawDatasetText("sample.csv", csv);
 200 |   assert.equal(res.format, "CSV");
 201 |   assert.equal(res.duplicateRows, 1);
 202 |   assert.equal(res.missingValues, 1);
 203 |   assert.equal(res.readinessEstimate, "BLOCKED");
 204 | });
 205 | 
 206 | test("Byram flame length and Butler-Cohen safety zone obey documented wildland formulas", () => {
 207 |   assert.equal(computeByramFlameLengthM(0), 0);
 208 |   const f350 = computeByramFlameLengthM(350);
 209 |   // Byram (1959): 0.0775 * 350^0.46 ≈ 1.15m
 210 |   assert.ok(f350 > 1.0 && f350 < 1.35, `Expected ~1.15m at 350 kW/m, got ${f350}`);
 211 | 
 212 |   const f1750 = computeByramFlameLengthM(1750);
 213 |   assert.ok(f1750 > 2.2 && f1750 < 2.6, `Expected ~2.4m at 1750 kW/m, got ${f1750}`);
 214 | 
 215 |   const flat = computeSafetyZoneRadiusM(5, 8);
 216 |   assert.equal(flat.radiusM, 20);
 217 |   assert.equal(flat.slopeConvectiveWarning, false);
 218 | 
 219 |   const steep = computeSafetyZoneRadiusM(5, 25);
 220 |   assert.ok(steep.radiusM > flat.radiusM, "Steep slope must expand safety zone radius");
 221 |   assert.equal(steep.slopeConvectiveWarning, true);
 222 | });
 223 | 
 224 | test("NWCG intensity and USGS dNBR classifiers map exact literature thresholds", () => {
 225 |   assert.equal(classifyIntensityNwcg(250).nwcgClass, "LOW");
 226 |   assert.equal(classifyIntensityNwcg(800).nwcgClass, "MODERATE");
 227 |   assert.equal(classifyIntensityNwcg(2200).nwcgClass, "HIGH");
 228 |   assert.equal(classifyIntensityNwcg(4100).nwcgClass, "EXTREME");
 229 | 
 230 |   assert.equal(classifyDnbrSeverity(0.02), "UNBURNED");
 231 |   assert.equal(classifyDnbrSeverity(0.15), "LOW");
 232 |   assert.equal(classifyDnbrSeverity(0.35), "MODERATE_LOW");
 233 |   assert.equal(classifyDnbrSeverity(0.55), "MODERATE_HIGH");
 234 |   assert.equal(classifyDnbrSeverity(0.75), "HIGH");
 235 | });
 236 | 
 237 | test("Autonomous firefighter dispatch plan calculates clear corridors, resources, and ICS callout", () => {
 238 |   const ds = loadRealDataset();
 239 |   const scenario = snapScenarioToDataset(ds, createScenarioConfig({
 240 |     scenarioId: "SCN-DISP",
 241 |     name: "Dispatch Test",
 242 |     datasetVersionId: ds.datasetVersionId,
 243 |     durationMinutes: 120,
 244 |     strategyId: "OPTIMISED_L3",
 245 |     randomSeed: 41027,
 246 |   }));
 247 |   const run = executeFullSimulation({ runId: "RUN-DISP", dataset: ds, scenario });
 248 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, 4);
 249 | 
 250 |   assert.equal(plan.sourceMode, "LOCAL_DETERMINISTIC_ENGINE");
 251 |   assert.deepEqual(plan.firmsDetections, []); // never fabricated from simulation state
 252 |   assert.equal(plan.dnbrGrid.length, TOTAL_CELLS);
 253 |   assert.ok(plan.affectedAreaHa > 0);
 254 |   assert.equal(plan.corridors.length, 3);
 255 |   assert.ok(plan.corridors.some((c) => c.route.length > 0 && c.status !== "BLOCKED"));
 256 |   assert.ok(plan.resources.length >= 2);
 257 |   assert.ok(plan.totalPersonnel >= 20);
 258 |   assert.ok(plan.calloutOrderText.includes("ICS INITIAL DISPATCH BRIEF"));
 259 |   assert.ok(plan.lces.safetyZoneRadiusM >= 15);
 260 |   assert.equal(
 261 |     plan.dnbrBreakdownHa.UNBURNED +
 262 |       plan.dnbrBreakdownHa.LOW +
 263 |       plan.dnbrBreakdownHa.MODERATE_LOW +
 264 |       plan.dnbrBreakdownHa.MODERATE_HIGH +
 265 |       plan.dnbrBreakdownHa.HIGH,
 266 |     TOTAL_CELLS,
 267 |   );
 268 | });
 269 | 
 270 | test("Real Nilgiris dataset provides micro-layers, OSM assets, water points, weather telemetry, 8 units, and 4 presets", () => {
 271 |   const ds = loadRealDataset();
 272 |   assert.equal(ds.assets.length, 16);
 273 |   assert.ok(ds.assets.every((a) => typeof a.populationAtRisk === "number" && a.notes));
 274 |   assert.equal(ds.waterStagingPoints?.length, 7);
 275 |   assert.equal(ds.weatherSeries?.length, 24);
 276 |   assert.equal(ds.canopyCoverPct?.length, TOTAL_CELLS);
 277 |   assert.equal(ds.deadFuelMoisture1h?.length, TOTAL_CELLS);
 278 |   assert.equal(ds.soilMoisturePct?.length, TOTAL_CELLS);
 279 |   assert.equal(ds.roadClass?.length, TOTAL_CELLS);
 280 |   assert.equal(ds.readiness.layerStats.length, 11);
 281 |   assert.equal(DEFAULT_UNITS.length, 8);
 282 |   assert.equal(SCENARIO_PRESETS.length, 4);
 283 | 
 284 |   const extremePreset = SCENARIO_PRESETS.find((p) => p.severityTag === "EXTREME")!;
 285 |   const extremeScenario = snapScenarioToDataset(ds, createScenarioConfig({
 286 |     scenarioId: "SCN-EXT",
 287 |     name: extremePreset.label,
 288 |     datasetVersionId: ds.datasetVersionId,
 289 |     ignitionCells: extremePreset.ignitionCells,
 290 |     durationMinutes: extremePreset.durationMinutes,
 291 |     weather: {
 292 |       windSpeedMps: extremePreset.windSpeedMps,
 293 |       windFromDeg: extremePreset.windFromDeg,
 294 |       temperatureC: extremePreset.temperatureC,
 295 |       relativeHumidityPct: extremePreset.relativeHumidityPct,
 296 |       precipitationMmPerHr: 0,
 297 |       windShiftPerHourDeg: 6,
 298 |     },
 299 |     fuelMoistureMultiplier: extremePreset.fuelMoistureMultiplier,
 300 |     strategyId: "NO_INTERVENTION",
 301 |     randomSeed: extremePreset.randomSeed,
 302 |   }));
 303 |   const extRun = executeFullSimulation({ runId: "RUN-EXT", dataset: ds, scenario: extremeScenario });
 304 |   const extPlan = analyzeFireIntelligenceAndDispatch(ds, extRun, 8);
 305 | 
 306 |   assert.ok(extPlan.microMet.vpdKpa > 3.5);
 307 |   assert.ok(extPlan.microMet.hainesIndex >= 5);
 308 |   assert.deepEqual(extPlan.firmsDetections, []); // no FIRMS detections fabricated from simulated state
 309 |   assert.equal(extPlan.waterStagingPoints.length, 7);
 310 | });
 311 | 
 312 | 
```
