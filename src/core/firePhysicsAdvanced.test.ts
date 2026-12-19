import test from "node:test";
import assert from "node:assert/strict";
import { TOTAL_CELLS, VegetationClass } from "./contracts";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";
import {
  CROWN_STATE,
  classifyCrownFireRegime,
  computeCriticalCrownIntensity,
  computeDynamicCellMoisture,
  computeEllipticalLengthToBreadth,
  computeEmberIgnitionProb,
  computeEquilibriumMoisture,
  computeFlameLengthFromIntensity,
  computeMaxSpottingDistanceM,
  computeMidflameWindMps,
  computePlumeTopHeightM,
  computeRothermelPhiFactors,
  computeVpdKpa,
  sampleSpottingEvents,
} from "./firePhysicsAdvanced";
import { FIRE_STATE_TO_CODE, executeFullSimulation, initSimulationState, stepSimulationTick } from "./physics";
import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
import { createSeededRng } from "./rng";

function loadRealDataset() {
  const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  if (!ds) throw new Error("REAL-NILGIRIS-2026 dataset missing");
  return structuredClone(ds);
}

test("VPD, Simard EMC, and dynamic moisture respond monotonically to heat, RH, and rain", () => {
  const vpdCool = computeVpdKpa(18, 70);
  const vpdHot = computeVpdKpa(38, 14);
  assert.ok(vpdHot > vpdCool * 4);

  const emcDry = computeEquilibriumMoisture(38, 12);
  const emcWet = computeEquilibriumMoisture(20, 80);
  assert.ok(emcDry < emcWet);
  assert.ok(emcDry >= 0.025 && emcWet <= 0.38);

  const mDry = computeDynamicCellMoisture({
    baseMoisture: 0.14,
    moistureMultiplier: 1,
    temperatureC: 36,
    relativeHumidityPct: 16,
    precipitationMmPerHr: 0,
    aspectDeg: 215,
    canopyCoverPct: 10,
    simulatedMinutes: 120,
  });
  const mRain = computeDynamicCellMoisture({
    baseMoisture: 0.14,
    moistureMultiplier: 1,
    temperatureC: 20,
    relativeHumidityPct: 80,
    precipitationMmPerHr: 15,
    aspectDeg: 45,
    canopyCoverPct: 70,
    simulatedMinutes: 120,
  });
  assert.ok(mRain > mDry);
});

test("Anderson L/B ellipse ratio, canopy WAF, and Rothermel phi factors obey physical bounds", () => {
  const lbCalm = computeEllipticalLengthToBreadth(0);
  const lbMod = computeEllipticalLengthToBreadth(4);
  const lbGale = computeEllipticalLengthToBreadth(15);
  assert.ok(lbCalm >= 1.0 && lbCalm < 1.15);
  assert.ok(lbMod > lbCalm);
  assert.ok(lbGale > lbMod && lbGale <= 8.0);

  const wGrass = computeMidflameWindMps(12, VegetationClass.SHORT_GRASS, 10);
  const wForest = computeMidflameWindMps(12, VegetationClass.DENSE_FOREST, 80);
  assert.ok(wGrass > wForest);

  const phiWater = computeRothermelPhiFactors({
    veg: VegetationClass.WATER,
    midflameWindMps: 10,
    tanSlope: 0.3,
  });
  assert.equal(phiWater.phiW, 0);
  assert.equal(phiWater.phiS, 0);

  const phiFlatCalm = computeRothermelPhiFactors({
    veg: VegetationClass.SHORT_GRASS,
    midflameWindMps: 1,
    tanSlope: 0,
  });
  const phiSteepWind = computeRothermelPhiFactors({
    veg: VegetationClass.SHORT_GRASS,
    midflameWindMps: 6,
    tanSlope: 0.4,
  });
  assert.ok(phiSteepWind.phiW > phiFlatCalm.phiW);
  assert.ok(phiSteepWind.phiS > phiFlatCalm.phiS);
});

test("Van Wagner crown fire regime classifies NONE, SURFACE, PASSIVE_TORCHING, and ACTIVE_CROWN", () => {
  const i0 = computeCriticalCrownIntensity(2.6, 96);
  assert.ok(Number.isFinite(i0) && i0 > 0);

  assert.equal(
    classifyCrownFireRegime({
      veg: VegetationClass.DENSE_FOREST,
      surfaceIntensityKwM: 0,
      effectiveRosMPerMin: 0,
      canopyCoverPct: 80,
    }),
    CROWN_STATE.NONE,
  );
  assert.equal(
    classifyCrownFireRegime({
      veg: VegetationClass.SHORT_GRASS,
      surfaceIntensityKwM: 2500,
      effectiveRosMPerMin: 30,
      canopyCoverPct: 10,
    }),
    CROWN_STATE.SURFACE,
  );
  assert.equal(
    classifyCrownFireRegime({
      veg: VegetationClass.DENSE_FOREST,
      surfaceIntensityKwM: i0 + 500,
      effectiveRosMPerMin: 8,
      canopyCoverPct: 70,
    }),
    CROWN_STATE.PASSIVE_TORCHING,
  );
  assert.equal(
    classifyCrownFireRegime({
      veg: VegetationClass.DENSE_FOREST,
      surfaceIntensityKwM: i0 + 1800,
      effectiveRosMPerMin: 26,
      canopyCoverPct: 75,
    }),
    CROWN_STATE.ACTIVE_CROWN,
  );
});

test("Ember spotting is deterministic, respects wind threshold, and never targets invalid cells", () => {
  const ds = loadRealDataset();
  const fireStates = new Uint8Array(TOTAL_CELLS);
  const intensities = new Float32Array(TOTAL_CELLS);
  const crownState = new Uint8Array(TOTAL_CELLS);
  const fuelMoisture = new Float32Array(TOTAL_CELLS).fill(0.06);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    fireStates[i] = ds.burnableMask[i] === 1 ? FIRE_STATE_TO_CODE.UNBURNED : FIRE_STATE_TO_CODE.NON_BURNABLE;
  }
  const burnIdx = ds.burnableMask.findIndex((m, idx) => m === 1 && idx > 2000 && idx < 2200);
  fireStates[burnIdx] = FIRE_STATE_TO_CODE.BURNING;
  intensities[burnIdx] = 4200;
  crownState[burnIdx] = CROWN_STATE.ACTIVE_CROWN;

  // Calm wind yields zero spotting events
  const calm = sampleSpottingEvents({
    dataset: ds,
    fireStates,
    intensities,
    crownState,
    fuelMoisture,
    windSpeedMps: 3.0,
    windToDeg: 45,
    temperatureC: 35,
    tick: 1,
    simulatedMinutes: 10,
    burningCode: FIRE_STATE_TO_CODE.BURNING,
    unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
    rng: createSeededRng(101),
  });
  assert.equal(calm.length, 0);

  const runA = sampleSpottingEvents({
    dataset: ds,
    fireStates,
    intensities,
    crownState,
    fuelMoisture,
    windSpeedMps: 18,
    windToDeg: 45,
    temperatureC: 39,
    tick: 2,
    simulatedMinutes: 20,
    burningCode: FIRE_STATE_TO_CODE.BURNING,
    unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
    rng: createSeededRng(777),
  });
  const runB = sampleSpottingEvents({
    dataset: ds,
    fireStates,
    intensities,
    crownState,
    fuelMoisture,
    windSpeedMps: 18,
    windToDeg: 45,
    temperatureC: 39,
    tick: 2,
    simulatedMinutes: 20,
    burningCode: FIRE_STATE_TO_CODE.BURNING,
    unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
    rng: createSeededRng(777),
  });
  assert.deepEqual(runA, runB);
  for (const ev of runA) {
    const tIdx = ev.to.row * 64 + ev.to.col;
    assert.equal(ds.burnableMask[tIdx], 1);
    assert.equal(fireStates[tIdx], FIRE_STATE_TO_CODE.UNBURNED);
    assert.ok(ev.distanceM >= 200);
  }

  assert.ok(computeMaxSpottingDistanceM({ flameLengthM: 4, windSpeedMps: 18, crownState: CROWN_STATE.ACTIVE_CROWN, veg: VegetationClass.DENSE_FOREST }) > 400);
  assert.ok(computeEmberIgnitionProb(0.05, 38) > computeEmberIgnitionProb(0.28, 18));
  assert.ok(computeFlameLengthFromIntensity(3000) > computeFlameLengthFromIntensity(500));
});

test("Plume rise height scales strictly with FRP and crown activity", () => {
  assert.equal(computePlumeTopHeightM({ totalRadiativePowerMw: 0, windSpeedMps: 8, temperatureC: 30, crownCellCount: 0 }), 0);
  const low = computePlumeTopHeightM({ totalRadiativePowerMw: 50, windSpeedMps: 8, temperatureC: 25, crownCellCount: 0 });
  const high = computePlumeTopHeightM({ totalRadiativePowerMw: 4000, windSpeedMps: 12, temperatureC: 39, crownCellCount: 25 });
  assert.ok(high > low);
});

test("Extreme Foehn simulation produces crown fire, spotting, bounded arcs, and cooling smolder heat", () => {
  const ds = loadRealDataset();
  const ext = SCENARIO_PRESETS.find((p) => p.severityTag === "EXTREME")!;
  const scenario = snapScenarioToDataset(
    ds,
    createScenarioConfig({
      scenarioId: "SCN-ADV-EXT",
      name: ext.label,
      datasetVersionId: ds.datasetVersionId,
      ignitionCells: ext.ignitionCells,
      durationMinutes: ext.durationMinutes,
      weather: {
        windSpeedMps: ext.windSpeedMps,
        windFromDeg: ext.windFromDeg,
        temperatureC: ext.temperatureC,
        relativeHumidityPct: ext.relativeHumidityPct,
        precipitationMmPerHr: 0,
        windShiftPerHourDeg: 4,
      },
      fuelMoistureMultiplier: ext.fuelMoistureMultiplier,
      strategyId: "NO_INTERVENTION",
      randomSeed: ext.randomSeed,
    }),
  );

  const run = executeFullSimulation({ runId: "RUN-ADV-EXT", dataset: ds, scenario });
  const last = run.latestSnapshot;
  assert.ok((last.summary.maxFlameLengthM ?? 0) > 2.5);
  assert.ok((last.summary.plumeTopM ?? 0) > 1000);
  assert.ok((last.summary.spotFireCount ?? 0) > 0);
  assert.ok((last.spottingEvents?.length ?? 0) <= 48);
  assert.equal(last.crownState?.length, TOTAL_CELLS);
  assert.equal(last.smolderHeat?.length, TOTAL_CELLS);
  assert.equal(last.retardantLevel?.length, TOTAL_CELLS);
  assert.equal(last.flameLengthM?.length, TOTAL_CELLS);

  // Verify residual smolder cools faster under rain without reigniting BURNED cells
  const stateDry = initSimulationState(ds, scenario, true);
  const idx = scenario.ignitionCells[0].row * 64 + scenario.ignitionCells[0].col;
  stateDry.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
  stateDry.smolderHeat[idx] = 0.9;
  const stateWet = initSimulationState(ds, scenario, true);
  stateWet.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
  stateWet.smolderHeat[idx] = 0.9;
  stateWet.runtimeEnvironment!.precipitationMmPerHr = 20;

  stepSimulationTick(ds, scenario, stateDry);
  stepSimulationTick(ds, scenario, stateWet);
  assert.equal(stateDry.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
  assert.equal(stateWet.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
  assert.ok(stateWet.smolderHeat[idx] < stateDry.smolderHeat[idx]);
});
