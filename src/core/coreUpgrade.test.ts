import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { CORE_DATASET_ID, buildCoreBaselineScenario, loadCoreBlackoutDataset, loadCoreBlackoutUnits } from "../../server/coreDataset";
import { TOTAL_CELLS, VegetationClass } from "./contracts";

test("CORE-BLACKOUT-64X64 loads cleaned mandatory core_reference dataset with zero NaNs and exact U1-U6 constraints", () => {
  const ds = loadCoreBlackoutDataset();
  assert.ok(ds, "core dataset should load");
  assert.equal(ds.datasetVersionId, CORE_DATASET_ID);
  assert.equal(ds.gridSpec.width, 64);
  assert.equal(ds.gridSpec.height, 64);
  assert.equal(ds.gridSpec.cellSizeM, 100);
  assert.equal(ds.elevation.length, TOTAL_CELLS);
  assert.equal(ds.burnableMask.length, TOTAL_CELLS);
  const rockCells = ds.vegetation.filter((v) => v === VegetationClass.ROCK_BARREN).length;
  assert.equal(rockCells, 206);
  const nonBurnable = ds.burnableMask.filter((b) => b === 0).length;
  assert.equal(nonBurnable, 206);
  for (const a of ds.assets) {
    assert.ok(Number.isFinite(a.priorityWeight) && a.priorityWeight > 0, `asset ${a.assetId} must define finite priorityWeight`);
  }
  assert.ok(ds.elevation.every(Number.isFinite));
  assert.ok(ds.slopeDeg.every(Number.isFinite));
  assert.ok(ds.fuelLoad.every(Number.isFinite));
  assert.ok(ds.fuelMoisture.every(Number.isFinite));
  assert.ok((ds.weatherSeries?.length ?? 0) > 0);
  assert.equal(ds.readiness.status, "READY");

  const units = loadCoreBlackoutUnits();
  assert.equal(units.length, 6);
  assert.deepEqual(
    units.map((u) => u.unitId),
    ["U1", "U2", "U3", "U4", "U5", "U6"],
  );
  const sc = buildCoreBaselineScenario(41027, 180);
  assert.deepEqual(sc.ignitionCells, [{ row: 31, col: 31 }]);
});

test("Blackout v4.1 containment plans enforce barrier-free A* routing, 60m horizon, and beat naive baseline", () => {
  const planPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "containment_plans.json");
  const plans = JSON.parse(fs.readFileSync(planPath, "utf-8")) as Array<{
    scenarioId: string;
    cutoffStep: number;
    counterfactualCascade: {
      routingMethod: string;
      allRoutesBarrierFree: boolean;
      totalTravelDistanceM: number;
      counterfactualCascadeSavedHa60m: number;
      units: Array<{ within60mHorizon: boolean; assignedCount: number; capacityCells: number }>;
    };
    naiveThermal: {
      counterfactualCascadeSavedHa60m: number;
      totalTravelDistanceM: number;
    };
  }>;
  assert.equal(plans.length, 15);
  let wins = 0;
  for (const p of plans) {
    const opt = p.counterfactualCascade;
    assert.equal(opt.routingMethod, "ASTAR_8_NEIGHBOR_BARRIER_FREE");
    assert.equal(opt.allRoutesBarrierFree, true, `${p.scenarioId}@${p.cutoffStep} must be barrier-free`);
    assert.ok(opt.totalTravelDistanceM > 0 && Number.isFinite(opt.totalTravelDistanceM));
    for (const u of opt.units) {
      assert.equal(u.within60mHorizon, true, `${p.scenarioId}@${p.cutoffStep} unit exceeded 60m`);
      assert.ok(u.assignedCount <= u.capacityCells);
    }
    if (opt.counterfactualCascadeSavedHa60m >= p.naiveThermal.counterfactualCascadeSavedHa60m) {
      wins++;
    }
  }
  assert.ok(wins >= 14, `expected >=14/15 honest barrier-free wins over naive, got ${wins}/15`);
});

test("Core multi-seed benchmark artifact is finite and index.html has zero remote font fetches", () => {
  const benchPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "core_benchmark_report.json");
  const bench = JSON.parse(fs.readFileSync(benchPath, "utf-8")) as {
    datasetId: string;
    seeds: number[];
    deltas: { l3WinsVsL0: number; l3WinsVsL1: number; l3VsL0BurnReductionPct: number };
    strategies: Record<string, { burnedHa: { mean: number }; assetExposure: { mean: number }; objectiveJ: { mean: number } }>;
  };
  assert.equal(bench.datasetId, CORE_DATASET_ID);
  assert.equal(bench.seeds.length, 10);
  for (const st of Object.values(bench.strategies)) {
    assert.ok(Number.isFinite(st.burnedHa.mean));
    assert.ok(Number.isFinite(st.assetExposure.mean));
    assert.ok(Number.isFinite(st.objectiveJ.mean));
  }
  assert.equal(bench.deltas.l3WinsVsL0, 10);
  assert.ok(bench.deltas.l3VsL0BurnReductionPct > 15);

  const html = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
  assert.equal(html.includes("fonts.googleapis.com"), false);
  assert.equal(html.includes("fonts.gstatic.com"), false);
});
