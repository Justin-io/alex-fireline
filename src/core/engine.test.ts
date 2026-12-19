import test from "node:test";
import assert from "node:assert/strict";
import {
  CELL_SIZE_M,
  DIAGONAL_DIST_M,
  FireState,
  GRID_HEIGHT,
  GRID_WIDTH,
  MovementProfile,
  TOTAL_CELLS,
  TICK_MINUTES,
  UnitState,
} from "./contracts";
import { evaluateDatasetReadiness, inspectRawDatasetText } from "./dataset";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";
import type { DatasetVersion } from "./contracts";
import {
  CODE_TO_FIRE_STATE,
  compareScenariosFairly,
  computeDirectionalRosMPerMin,
  executeFullSimulation,
  isValidFireTransition,
} from "./physics";
import { createScenarioConfig, DEFAULT_UNITS, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
import { calculateRouteDistanceM, findRouteAStar } from "./routing";
import { buildAnalystExamplesFromRuns } from "./adaption";
import {
  analyzeFireIntelligenceAndDispatch,
  classifyDnbrSeverity,
  classifyIntensityNwcg,
  computeByramFlameLengthM,
  computeSafetyZoneRadiusM,
} from "./dispatch";

function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion {
  const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === id);
  if (!ds) throw new Error(`Real dataset ${id} not found in storage/datasets/real`);
  return structuredClone(ds);
}

test("Spatial specification strictly enforces 64x64 grid at 100m metric CRS", () => {
  const ds = loadRealDataset();
  assert.equal(ds.gridSpec.width, GRID_WIDTH);
  assert.equal(ds.gridSpec.height, GRID_HEIGHT);
  assert.equal(ds.elevation.length, TOTAL_CELLS);
  assert.equal(ds.gridSpec.cellSizeM, CELL_SIZE_M);
  assert.equal(ds.gridSpec.crs, "EPSG:32643");
  assert.equal(ds.readiness.mandatoryLayersPresent, true);
  assert.equal(ds.readiness.spatialIntegrityValid, true);
  // Real ingested dataset is authoritative observed terrain/weather data
  assert.equal(ds.sourceClass, "LIVE_INGESTED");
  assert.equal(ds.readiness.status, "READY");

  // Reject geographic degree CRS
  const badCrs = evaluateDatasetReadiness({
    ...ds,
    gridSpec: { ...ds.gridSpec, crs: "EPSG:4326" },
  });
  assert.equal(badCrs.status, "BLOCKED");
});

test("Route distance correctly distinguishes orthogonal (100m) and diagonal (~141.421m)", () => {
  const ortho = calculateRouteDistanceM([
    { row: 10, col: 10 },
    { row: 10, col: 11 },
    { row: 10, col: 12 },
  ]);
  assert.equal(ortho, 200);

  const diag = calculateRouteDistanceM([
    { row: 10, col: 10 },
    { row: 11, col: 11 },
  ]);
  assert.ok(Math.abs(diag - DIAGONAL_DIST_M) < 0.05);
});

test("A* routing respects impassable water cells and reaches valid target", () => {
  const ds = loadRealDataset();
  const res = findRouteAStar(
    ds,
    { row: 52, col: 32 },
    { row: 34, col: 36 },
    MovementProfile.ROAD,
  );
  assert.equal(res.reachable, true);
  assert.ok(res.route.length > 5);
  assert.ok(res.distanceM > 500);
  // Ground unit path must never cross water cells
  for (const pt of res.route) {
    assert.equal(ds.waterSources[pt.row * GRID_WIDTH + pt.col], 0);
  }
});

test("Directional ROS responds to wind alignment and non-burnable barriers", () => {
  const ds = loadRealDataset();
  // Real Nilgiris burnable forest cells: (20,25) -> NE (19,26) headfire vs SW (21,24) backing
  const common = {
    dataset: ds,
    fromRow: 20,
    fromCol: 25,
    windSpeedMps: 10,
    windToDeg: 45, // blowing toward NE
    moistureMultiplier: 0.85,
    temperatureC: 34,
    relativeHumidityPct: 22,
    precipitationMmPerHr: 0,
    suppressionAtSource: 0,
    suppressionAtTarget: 0,
    fuelMoistureAtTarget: 0.14,
  };
  const headRos = computeDirectionalRosMPerMin({ ...common, toRow: 19, toCol: 26, dirDeg: 45 });
  const backRos = computeDirectionalRosMPerMin({ ...common, toRow: 21, toCol: 24, dirDeg: 225 });
  assert.ok(headRos > backRos, `Expected headfire ROS (${headRos}) > backing ROS (${backRos})`);

  // Water cell always yields 0 ROS
  const waterIdx = ds.waterSources.findIndex((w) => w === 1);
  const wr = Math.floor(waterIdx / GRID_WIDTH);
  const wc = waterIdx % GRID_WIDTH;
  const waterRos = computeDirectionalRosMPerMin({ ...common, toRow: wr, toCol: wc, dirDeg: 0 });
  assert.equal(waterRos, 0);
});

test("Fire state transitions enforce invariants: burned never reignites, non-burnable never burns", () => {
  assert.equal(isValidFireTransition(FireState.BURNED, FireState.BURNING), false);
  assert.equal(isValidFireTransition(FireState.BURNED, FireState.IGNITED), false);
  assert.equal(isValidFireTransition(FireState.NON_BURNABLE, FireState.IGNITED), false);
  assert.equal(isValidFireTransition(FireState.UNBURNED, FireState.IGNITED), true);

  const ds = loadRealDataset();
  const scenario = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-INV",
    name: "Invariant Run",
    datasetVersionId: ds.datasetVersionId,
    durationMinutes: 120,
    strategyId: "OPTIMISED_L3",
    randomSeed: 12345,
  }));
  const run = executeFullSimulation({ runId: "RUN-INV", dataset: ds, scenario });

  assert.equal(run.currentTick, 12);
  assert.equal(run.latestSnapshot.simulatedMinutes, 12 * TICK_MINUTES);

  // Verify no non-burnable cell ever ignited, and fuel/capacity never went negative
  for (const snap of run.snapshots) {
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (ds.burnableMask[i] === 0) {
        assert.equal(CODE_TO_FIRE_STATE[snap.fireStates[i]], FireState.NON_BURNABLE);
      }
      assert.ok(snap.remainingFuel[i] >= 0, "Fuel cannot be negative");
    }
    for (const u of snap.units) {
      assert.ok(u.remainingCapacity >= 0, "Unit capacity cannot be negative");
      assert.ok(u.cooldownRemainingMin >= 0, "Cooldown cannot be negative");
      assert.ok(u.remainingCapacity <= u.operationalCapacity, "Capacity cannot exceed max");
    }
  }

  // Verify deterministic replay with identical seed produces exact same state hashes
  const replay = executeFullSimulation({ runId: "RUN-INV-2", dataset: ds, scenario });
  assert.deepEqual(
    run.summaries.map((s) => s.stateHash),
    replay.summaries.map((s) => s.stateHash),
  );
  assert.equal(run.metrics!.burnedHectares, replay.metrics!.burnedHectares);
});

test("Fair scenario comparison (A/B/C) executes identically seeded runs and computes honest metrics", () => {
  const ds = loadRealDataset();
  const base = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-CMP",
    name: "Ridge Comparison",
    datasetVersionId: ds.datasetVersionId,
    durationMinutes: 160,
    randomSeed: 41027,
  }));
  const { comparison, runs } = compareScenariosFairly({
    dataset: ds,
    baseScenario: base,
    comparisonId: "CMP-TEST01",
  });

  assert.equal(runs.length, 3);
  assert.equal(comparison.runs[0].strategyId, "NO_INTERVENTION");
  assert.equal(comparison.runs[1].strategyId, "GREEDY_NEAREST");
  assert.equal(comparison.runs[2].strategyId, "OPTIMISED_L3");
  assert.ok(comparison.baselineBurnedHa > 0);
  // Active units must record valid transitions & assignments
  assert.ok(runs[2].assignments.length > 0);
  assert.ok(runs[2].unitHistory.some((h) => h.newState === UnitState.COOLDOWN || h.newState === UnitState.SUPPRESSING));

  // Verify Adaption dataset builder enforces event-level split and honest row count gate
  const adaptBundle = buildAnalystExamplesFromRuns(ds, runs);
  assert.ok(adaptBundle.totalRows > 0);
  assert.equal(adaptBundle.sftReady, false); // Clearly flags < 1,000 minimum rows
});

test("Raw dataset inspector detects CSV missingness and duplicates", () => {
  const csv = "row,col,elevation\n0,0,1200\n0,0,1200\n0,1,-9999\n";
  const res = inspectRawDatasetText("sample.csv", csv);
  assert.equal(res.format, "CSV");
  assert.equal(res.duplicateRows, 1);
  assert.equal(res.missingValues, 1);
  assert.equal(res.readinessEstimate, "BLOCKED");
});

test("Byram flame length and Butler-Cohen safety zone obey documented wildland formulas", () => {
  assert.equal(computeByramFlameLengthM(0), 0);
  const f350 = computeByramFlameLengthM(350);
  // Byram (1959): 0.0775 * 350^0.46 ≈ 1.15m
  assert.ok(f350 > 1.0 && f350 < 1.35, `Expected ~1.15m at 350 kW/m, got ${f350}`);

  const f1750 = computeByramFlameLengthM(1750);
  assert.ok(f1750 > 2.2 && f1750 < 2.6, `Expected ~2.4m at 1750 kW/m, got ${f1750}`);

  const flat = computeSafetyZoneRadiusM(5, 8);
  assert.equal(flat.radiusM, 20);
  assert.equal(flat.slopeConvectiveWarning, false);

  const steep = computeSafetyZoneRadiusM(5, 25);
  assert.ok(steep.radiusM > flat.radiusM, "Steep slope must expand safety zone radius");
  assert.equal(steep.slopeConvectiveWarning, true);
});

test("NWCG intensity and USGS dNBR classifiers map exact literature thresholds", () => {
  assert.equal(classifyIntensityNwcg(250).nwcgClass, "LOW");
  assert.equal(classifyIntensityNwcg(800).nwcgClass, "MODERATE");
  assert.equal(classifyIntensityNwcg(2200).nwcgClass, "HIGH");
  assert.equal(classifyIntensityNwcg(4100).nwcgClass, "EXTREME");

  assert.equal(classifyDnbrSeverity(0.02), "UNBURNED");
  assert.equal(classifyDnbrSeverity(0.15), "LOW");
  assert.equal(classifyDnbrSeverity(0.35), "MODERATE_LOW");
  assert.equal(classifyDnbrSeverity(0.55), "MODERATE_HIGH");
  assert.equal(classifyDnbrSeverity(0.75), "HIGH");
});

test("Autonomous firefighter dispatch plan calculates clear corridors, resources, and ICS callout", () => {
  const ds = loadRealDataset();
  const scenario = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-DISP",
    name: "Dispatch Test",
    datasetVersionId: ds.datasetVersionId,
    durationMinutes: 120,
    strategyId: "OPTIMISED_L3",
    randomSeed: 41027,
  }));
  const run = executeFullSimulation({ runId: "RUN-DISP", dataset: ds, scenario });
  const plan = analyzeFireIntelligenceAndDispatch(ds, run, 4);

  assert.equal(plan.sourceMode, "LOCAL_DETERMINISTIC_ENGINE");
  assert.deepEqual(plan.firmsDetections, []); // never fabricated from simulation state
  assert.equal(plan.dnbrGrid.length, TOTAL_CELLS);
  assert.ok(plan.affectedAreaHa > 0);
  assert.equal(plan.corridors.length, 3);
  assert.ok(plan.corridors.some((c) => c.route.length > 0 && c.status !== "BLOCKED"));
  assert.ok(plan.resources.length >= 2);
  assert.ok(plan.totalPersonnel >= 20);
  assert.ok(plan.calloutOrderText.includes("ICS INITIAL DISPATCH BRIEF"));
  assert.ok(plan.lces.safetyZoneRadiusM >= 15);
  assert.equal(
    plan.dnbrBreakdownHa.UNBURNED +
      plan.dnbrBreakdownHa.LOW +
      plan.dnbrBreakdownHa.MODERATE_LOW +
      plan.dnbrBreakdownHa.MODERATE_HIGH +
      plan.dnbrBreakdownHa.HIGH,
    TOTAL_CELLS,
  );
});

test("Real Nilgiris dataset provides micro-layers, OSM assets, water points, weather telemetry, 8 units, and 4 presets", () => {
  const ds = loadRealDataset();
  assert.equal(ds.assets.length, 16);
  assert.ok(ds.assets.every((a) => typeof a.populationAtRisk === "number" && a.notes));
  assert.equal(ds.waterStagingPoints?.length, 7);
  assert.equal(ds.weatherSeries?.length, 24);
  assert.equal(ds.canopyCoverPct?.length, TOTAL_CELLS);
  assert.equal(ds.deadFuelMoisture1h?.length, TOTAL_CELLS);
  assert.equal(ds.soilMoisturePct?.length, TOTAL_CELLS);
  assert.equal(ds.roadClass?.length, TOTAL_CELLS);
  assert.equal(ds.readiness.layerStats.length, 11);
  assert.equal(DEFAULT_UNITS.length, 8);
  assert.equal(SCENARIO_PRESETS.length, 4);

  const extremePreset = SCENARIO_PRESETS.find((p) => p.severityTag === "EXTREME")!;
  const extremeScenario = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-EXT",
    name: extremePreset.label,
    datasetVersionId: ds.datasetVersionId,
    ignitionCells: extremePreset.ignitionCells,
    durationMinutes: extremePreset.durationMinutes,
    weather: {
      windSpeedMps: extremePreset.windSpeedMps,
      windFromDeg: extremePreset.windFromDeg,
      temperatureC: extremePreset.temperatureC,
      relativeHumidityPct: extremePreset.relativeHumidityPct,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 6,
    },
    fuelMoistureMultiplier: extremePreset.fuelMoistureMultiplier,
    strategyId: "NO_INTERVENTION",
    randomSeed: extremePreset.randomSeed,
  }));
  const extRun = executeFullSimulation({ runId: "RUN-EXT", dataset: ds, scenario: extremeScenario });
  const extPlan = analyzeFireIntelligenceAndDispatch(ds, extRun, 8);

  assert.ok(extPlan.microMet.vpdKpa > 3.5);
  assert.ok(extPlan.microMet.hainesIndex >= 5);
  assert.deepEqual(extPlan.firmsDetections, []); // no FIRMS detections fabricated from simulated state
  assert.equal(extPlan.waterStagingPoints.length, 7);
});

