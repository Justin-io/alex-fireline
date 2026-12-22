# Line-by-Line Atlas: `src/core/coreUpgrade.test.ts`

- **File**: [`src/core/coreUpgrade.test.ts`](../../src/core/coreUpgrade.test.ts)
- **Total Lines**: `98`
- **Imports**: `6` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `3`

## Imports
- `L1–L1`: `import assert from "node:assert/strict";`
- `L2–L2`: `import fs from "node:fs";`
- `L3–L3`: `import path from "node:path";`
- `L4–L4`: `import test from "node:test";`
- `L5–L5`: `import { CORE_DATASET_ID, buildCoreBaselineScenario, loadCoreBlackoutDataset, loadCoreBlackoutUnits } from "../../server/coreDataset";`
- `L6–L6`: `import { TOTAL_CELLS, VegetationClass } from "./contracts";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L8–L39` | CORE-BLACKOUT-64X64 loads cleaned mandatory core_reference dataset with zero NaNs and exact U1-U6 constraints |
| `L41–L74` | Blackout v4.1 containment plans enforce barrier-free A* routing, 60m horizon, and beat naive baseline |
| `L76–L97` | Core multi-seed benchmark artifact is finite and index.html has zero remote font fetches |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import assert from "node:assert/strict";
   2 | import fs from "node:fs";
   3 | import path from "node:path";
   4 | import test from "node:test";
   5 | import { CORE_DATASET_ID, buildCoreBaselineScenario, loadCoreBlackoutDataset, loadCoreBlackoutUnits } from "../../server/coreDataset";
   6 | import { TOTAL_CELLS, VegetationClass } from "./contracts";
   7 | 
   8 | test("CORE-BLACKOUT-64X64 loads cleaned mandatory core_reference dataset with zero NaNs and exact U1-U6 constraints", () => {
   9 |   const ds = loadCoreBlackoutDataset();
  10 |   assert.ok(ds, "core dataset should load");
  11 |   assert.equal(ds.datasetVersionId, CORE_DATASET_ID);
  12 |   assert.equal(ds.gridSpec.width, 64);
  13 |   assert.equal(ds.gridSpec.height, 64);
  14 |   assert.equal(ds.gridSpec.cellSizeM, 100);
  15 |   assert.equal(ds.elevation.length, TOTAL_CELLS);
  16 |   assert.equal(ds.burnableMask.length, TOTAL_CELLS);
  17 |   const rockCells = ds.vegetation.filter((v) => v === VegetationClass.ROCK_BARREN).length;
  18 |   assert.equal(rockCells, 206);
  19 |   const nonBurnable = ds.burnableMask.filter((b) => b === 0).length;
  20 |   assert.equal(nonBurnable, 206);
  21 |   for (const a of ds.assets) {
  22 |     assert.ok(Number.isFinite(a.priorityWeight) && a.priorityWeight > 0, `asset ${a.assetId} must define finite priorityWeight`);
  23 |   }
  24 |   assert.ok(ds.elevation.every(Number.isFinite));
  25 |   assert.ok(ds.slopeDeg.every(Number.isFinite));
  26 |   assert.ok(ds.fuelLoad.every(Number.isFinite));
  27 |   assert.ok(ds.fuelMoisture.every(Number.isFinite));
  28 |   assert.ok((ds.weatherSeries?.length ?? 0) > 0);
  29 |   assert.equal(ds.readiness.status, "READY");
  30 | 
  31 |   const units = loadCoreBlackoutUnits();
  32 |   assert.equal(units.length, 6);
  33 |   assert.deepEqual(
  34 |     units.map((u) => u.unitId),
  35 |     ["U1", "U2", "U3", "U4", "U5", "U6"],
  36 |   );
  37 |   const sc = buildCoreBaselineScenario(41027, 180);
  38 |   assert.deepEqual(sc.ignitionCells, [{ row: 31, col: 31 }]);
  39 | });
  40 | 
  41 | test("Blackout v4.1 containment plans enforce barrier-free A* routing, 60m horizon, and beat naive baseline", () => {
  42 |   const planPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "containment_plans.json");
  43 |   const plans = JSON.parse(fs.readFileSync(planPath, "utf-8")) as Array<{
  44 |     scenarioId: string;
  45 |     cutoffStep: number;
  46 |     counterfactualCascade: {
  47 |       routingMethod: string;
  48 |       allRoutesBarrierFree: boolean;
  49 |       totalTravelDistanceM: number;
  50 |       counterfactualCascadeSavedHa60m: number;
  51 |       units: Array<{ within60mHorizon: boolean; assignedCount: number; capacityCells: number }>;
  52 |     };
  53 |     naiveThermal: {
  54 |       counterfactualCascadeSavedHa60m: number;
  55 |       totalTravelDistanceM: number;
  56 |     };
  57 |   }>;
  58 |   assert.equal(plans.length, 15);
  59 |   let wins = 0;
  60 |   for (const p of plans) {
  61 |     const opt = p.counterfactualCascade;
  62 |     assert.equal(opt.routingMethod, "ASTAR_8_NEIGHBOR_BARRIER_FREE");
  63 |     assert.equal(opt.allRoutesBarrierFree, true, `${p.scenarioId}@${p.cutoffStep} must be barrier-free`);
  64 |     assert.ok(opt.totalTravelDistanceM > 0 && Number.isFinite(opt.totalTravelDistanceM));
  65 |     for (const u of opt.units) {
  66 |       assert.equal(u.within60mHorizon, true, `${p.scenarioId}@${p.cutoffStep} unit exceeded 60m`);
  67 |       assert.ok(u.assignedCount <= u.capacityCells);
  68 |     }
  69 |     if (opt.counterfactualCascadeSavedHa60m >= p.naiveThermal.counterfactualCascadeSavedHa60m) {
  70 |       wins++;
  71 |     }
  72 |   }
  73 |   assert.ok(wins >= 14, `expected >=14/15 honest barrier-free wins over naive, got ${wins}/15`);
  74 | });
  75 | 
  76 | test("Core multi-seed benchmark artifact is finite and index.html has zero remote font fetches", () => {
  77 |   const benchPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "core_benchmark_report.json");
  78 |   const bench = JSON.parse(fs.readFileSync(benchPath, "utf-8")) as {
  79 |     datasetId: string;
  80 |     seeds: number[];
  81 |     deltas: { l3WinsVsL0: number; l3WinsVsL1: number; l3VsL0BurnReductionPct: number };
  82 |     strategies: Record<string, { burnedHa: { mean: number }; assetExposure: { mean: number }; objectiveJ: { mean: number } }>;
  83 |   };
  84 |   assert.equal(bench.datasetId, CORE_DATASET_ID);
  85 |   assert.equal(bench.seeds.length, 10);
  86 |   for (const st of Object.values(bench.strategies)) {
  87 |     assert.ok(Number.isFinite(st.burnedHa.mean));
  88 |     assert.ok(Number.isFinite(st.assetExposure.mean));
  89 |     assert.ok(Number.isFinite(st.objectiveJ.mean));
  90 |   }
  91 |   assert.equal(bench.deltas.l3WinsVsL0, 10);
  92 |   assert.ok(bench.deltas.l3VsL0BurnReductionPct > 15);
  93 | 
  94 |   const html = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
  95 |   assert.equal(html.includes("fonts.googleapis.com"), false);
  96 |   assert.equal(html.includes("fonts.gstatic.com"), false);
  97 | });
  98 | 
```
