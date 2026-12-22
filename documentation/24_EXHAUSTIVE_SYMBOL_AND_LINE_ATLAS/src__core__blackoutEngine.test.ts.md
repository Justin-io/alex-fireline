# Line-by-Line Atlas: `src/core/blackoutEngine.test.ts`

- **File**: [`src/core/blackoutEngine.test.ts`](../../src/core/blackoutEngine.test.ts)
- **Total Lines**: `149`
- **Imports**: `6` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `4`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L3`: `import fs from "node:fs";`
- `L4–L4`: `import path from "node:path";`
- `L5–L11`: `import {   BLACKOUT_TOTAL_CELLS,   circularMedianDeg,   filterCausalThermalPackets,   normalizeThermalReading,   type BlackoutThermalPacket, } fr`
- `L12–L17`: `import {   clearBlackoutCache,   getBlackoutCheckpoint,   getBlackoutStatus,   getBlackoutTerrainGrids, } from "../../server/blackoutService";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L19–L35` | normalizeThermalReading normalizes pct/fraction and rejects sentinels/out-of-range |
| `L37–L55` | filterCausalThermalPackets strictly blocks future availableStep and eventStep |
| `L57–L60` | circularMedianDeg wraps properly across 0/360 boundary |
| `L62–L148` | real Blackout v4 scientific artifact (double-nested CV) satisfies all invariants and beats v1 |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import fs from "node:fs";
   4 | import path from "node:path";
   5 | import {
   6 |   BLACKOUT_TOTAL_CELLS,
   7 |   circularMedianDeg,
   8 |   filterCausalThermalPackets,
   9 |   normalizeThermalReading,
  10 |   type BlackoutThermalPacket,
  11 | } from "./blackoutEngine";
  12 | import {
  13 |   clearBlackoutCache,
  14 |   getBlackoutCheckpoint,
  15 |   getBlackoutStatus,
  16 |   getBlackoutTerrainGrids,
  17 | } from "../../server/blackoutService";
  18 | 
  19 | test("normalizeThermalReading normalizes pct/fraction and rejects sentinels/out-of-range", () => {
  20 |   assert.deepEqual(normalizeThermalReading("73.6", "pct"), {
  21 |     thermalFrac: 0.736,
  22 |     isValid: true,
  23 |     reason: "OK",
  24 |   });
  25 |   assert.deepEqual(normalizeThermalReading("0.42", "fraction"), {
  26 |     thermalFrac: 0.42,
  27 |     isValid: true,
  28 |     reason: "OK",
  29 |   });
  30 |   assert.equal(normalizeThermalReading("-999", "pct").reason, "NEGATIVE_SENTINEL");
  31 |   assert.equal(normalizeThermalReading("-999", "fraction").isValid, false);
  32 |   assert.equal(normalizeThermalReading("", "fraction").reason, "MISSING");
  33 |   assert.equal(normalizeThermalReading("135.0", "pct").reason, "OUT_OF_RANGE_OVER_1");
  34 |   assert.equal(normalizeThermalReading("1.35", "fraction").reason, "OUT_OF_RANGE_OVER_1");
  35 | });
  36 | 
  37 | test("filterCausalThermalPackets strictly blocks future availableStep and eventStep", () => {
  38 |   const mk = (eventStep: number, availableStep: number): BlackoutThermalPacket => ({
  39 |     scenarioId: "BLIND01",
  40 |     packetId: `P-${eventStep}-${availableStep}`,
  41 |     sourceId: "SAT_A",
  42 |     cellId: "C2015",
  43 |     cellIdx: 2015,
  44 |     eventStep,
  45 |     availableStep,
  46 |     thermalFrac: 0.8,
  47 |     isValid: true,
  48 |     anomalyReason: "OK",
  49 |     qualityHint: 0.9,
  50 |     rawUnit: "fraction",
  51 |   });
  52 |   const res = filterCausalThermalPackets([mk(15, 18), mk(16, 19), mk(19, 18), mk(12, 12)], 18);
  53 |   assert.equal(res.length, 2);
  54 |   assert.ok(res.every((p) => p.availableStep <= 18 && p.eventStep <= 18));
  55 | });
  56 | 
  57 | test("circularMedianDeg wraps properly across 0/360 boundary", () => {
  58 |   const m = circularMedianDeg([355, 358, 2, 4, 359]);
  59 |   assert.ok(m >= 355 || m <= 5, `expected near 0/360, got ${m}`);
  60 | });
  61 | 
  62 | test("real Blackout v4 scientific artifact (double-nested CV) satisfies all invariants and beats v1", () => {
  63 |   const modelV4Path = path.resolve(process.cwd(), "storage", "models", "blackout_models_v4.json");
  64 |   assert.ok(fs.existsSync(modelV4Path), "blackout_models_v4.json must exist");
  65 |   clearBlackoutCache();
  66 | 
  67 |   const status = getBlackoutStatus();
  68 |   assert.equal(status.available, true);
  69 |   assert.equal(status.offlineReady, true);
  70 |   assert.equal(status.modelVersion, "blackout-scientific-v4");
  71 |   assert.equal(status.resources.length, 6);
  72 |   assert.equal(status.gridSpec.totalCells, BLACKOUT_TOTAL_CELLS);
  73 |   assert.ok(status.conformalSummary, "conformalSummary must be present");
  74 |   assert.ok(status.areaCrpsSummary, "areaCrpsSummary must be present");
  75 |   assert.ok(status.oodStressTests, "oodStressTests must be present");
  76 |   assert.ok(status.dawidSkeneBenchmark, "dawidSkeneBenchmark must be present");
  77 | 
  78 |   // Verify v4 DOUBLE-NESTED leak-free CV strictly improves LogLoss over v1 on CAL01
  79 |   const evalMap = status.cal01LocoEvaluation as Record<
  80 |     string,
  81 |     { v1Reference?: { logLoss: number }; superEnsembleV4Nested?: { logLoss: number; rocAuc: number }; murphyDecomposition?: { bssVsClimatology: number }; fssByScale?: { w3: number } }
  82 |   >;
  83 |   for (const tgt of ["burning_now", "affected_now", "new_affected_3", "new_affected_6"]) {
  84 |     const row = evalMap[tgt];
  85 |     assert.ok(row, `missing eval row for ${tgt}`);
  86 |     const sup = row.superEnsembleV4Nested;
  87 |     assert.ok(sup, `missing nested v4 eval for ${tgt}`);
  88 |     assert.ok((row.murphyDecomposition?.bssVsClimatology ?? 0) > 0.12, `${tgt} BSS vs climatology must exceed 0.12`);
  89 |     assert.ok((row.fssByScale?.w3 ?? 0) > 0.50, `${tgt} FSS(300m) must exceed 0.50`);
  90 |     if (row.v1Reference) {
  91 |       assert.ok(
  92 |         sup.logLoss < row.v1Reference.logLoss,
  93 |         `expected leak-free v4 ${tgt} LogLoss ${sup.logLoss} < v1 ${row.v1Reference.logLoss}`,
  94 |       );
  95 |     }
  96 |   }
  97 | 
  98 |   const terrain = getBlackoutTerrainGrids();
  99 |   assert.equal(terrain.burnable.length, BLACKOUT_TOTAL_CELLS);
 100 | 
 101 |   // Check CAL01, BLIND01, BLIND02 causal outputs & invariants
 102 |   for (const sc of ["CAL01", "BLIND01", "BLIND02"] as const) {
 103 |     const out1 = getBlackoutCheckpoint(sc, 30);
 104 |     const out2 = getBlackoutCheckpoint(sc, 30);
 105 |     assert.deepEqual(out1.summary, out2.summary);
 106 |     assert.equal(out1.causalGateVerified, true);
 107 |     assert.ok(out1.packetAudit.futurePacketsBlocked > 0, `${sc} must exclude future-arriving packets`);
 108 |     assert.equal(out1.summary.nonBurnableMaxProb, 0, "rock/non-burnable cells must have prob 0");
 109 |     assert.equal(out1.grids.pBurningNow.length, BLACKOUT_TOTAL_CELLS);
 110 |     assert.equal(out1.grids.ensembleStd.length, BLACKOUT_TOTAL_CELLS);
 111 |     assert.equal(out1.grids.assimLiftBurn.length, BLACKOUT_TOTAL_CELLS);
 112 | 
 113 |     for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
 114 |       const pb = out1.grids.pBurningNow[i];
 115 |       const pa = out1.grids.pAffectedNow[i];
 116 |       const n3 = out1.grids.pNewAffected3[i];
 117 |       const n6 = out1.grids.pNewAffected6[i];
 118 |       assert.ok(Number.isFinite(pb) && pb >= 0 && pb <= 1);
 119 |       assert.ok(Number.isFinite(pa) && pa >= 0 && pa <= 1);
 120 |       assert.ok(Number.isFinite(n3) && n3 >= 0 && n3 <= 1);
 121 |       assert.ok(Number.isFinite(n6) && n6 >= 0 && n6 <= 1);
 122 |       assert.ok(pa + 1e-6 >= pb, "p_affected_now >= p_burning_now");
 123 |       assert.ok(n6 + 1e-6 >= n3, "p_new_affected_6 >= p_new_affected_3");
 124 |       if (terrain.burnable[i] === 0) {
 125 |         assert.equal(pa, 0);
 126 |         assert.equal(n6, 0);
 127 |       }
 128 |     }
 129 | 
 130 |     const plan = out1.containment.uncertaintyAware;
 131 |     assert.equal(plan.units.length, 6);
 132 |     const assigned = new Set<string>();
 133 |     for (const u of plan.units) {
 134 |       assert.ok(u.assignedCount <= u.capacityCells);
 135 |       assert.equal(u.remainingCapacity, u.capacityCells - u.assignedCount);
 136 |       for (const t of u.targets) {
 137 |         assert.ok(!assigned.has(t.cellId), "duplicate target assigned across units");
 138 |         assigned.add(t.cellId);
 139 |       }
 140 |     }
 141 |   }
 142 | 
 143 |   // CAL01 truth evaluation sanity: v2 must beat strong AUC bars
 144 |   const cal42 = getBlackoutCheckpoint("CAL01", 42);
 145 |   assert.equal(cal42.truthEval.available, true);
 146 |   assert.ok((cal42.truthEval.affectedNow?.rocAuc ?? 0) > 0.94, "CAL01 affected_now ROC-AUC must exceed 0.94");
 147 |   assert.ok((cal42.truthEval.burningNow?.rocAuc ?? 0) > 0.88, "CAL01 burning_now ROC-AUC must exceed 0.88");
 148 | });
 149 | 
```
