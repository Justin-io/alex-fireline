import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BLACKOUT_TOTAL_CELLS,
  circularMedianDeg,
  filterCausalThermalPackets,
  normalizeThermalReading,
  type BlackoutThermalPacket,
} from "./blackoutEngine";
import {
  clearBlackoutCache,
  getBlackoutCheckpoint,
  getBlackoutStatus,
  getBlackoutTerrainGrids,
} from "../../server/blackoutService";

test("normalizeThermalReading normalizes pct/fraction and rejects sentinels/out-of-range", () => {
  assert.deepEqual(normalizeThermalReading("73.6", "pct"), {
    thermalFrac: 0.736,
    isValid: true,
    reason: "OK",
  });
  assert.deepEqual(normalizeThermalReading("0.42", "fraction"), {
    thermalFrac: 0.42,
    isValid: true,
    reason: "OK",
  });
  assert.equal(normalizeThermalReading("-999", "pct").reason, "NEGATIVE_SENTINEL");
  assert.equal(normalizeThermalReading("-999", "fraction").isValid, false);
  assert.equal(normalizeThermalReading("", "fraction").reason, "MISSING");
  assert.equal(normalizeThermalReading("135.0", "pct").reason, "OUT_OF_RANGE_OVER_1");
  assert.equal(normalizeThermalReading("1.35", "fraction").reason, "OUT_OF_RANGE_OVER_1");
});

test("filterCausalThermalPackets strictly blocks future availableStep and eventStep", () => {
  const mk = (eventStep: number, availableStep: number): BlackoutThermalPacket => ({
    scenarioId: "BLIND01",
    packetId: `P-${eventStep}-${availableStep}`,
    sourceId: "SAT_A",
    cellId: "C2015",
    cellIdx: 2015,
    eventStep,
    availableStep,
    thermalFrac: 0.8,
    isValid: true,
    anomalyReason: "OK",
    qualityHint: 0.9,
    rawUnit: "fraction",
  });
  const res = filterCausalThermalPackets([mk(15, 18), mk(16, 19), mk(19, 18), mk(12, 12)], 18);
  assert.equal(res.length, 2);
  assert.ok(res.every((p) => p.availableStep <= 18 && p.eventStep <= 18));
});

test("circularMedianDeg wraps properly across 0/360 boundary", () => {
  const m = circularMedianDeg([355, 358, 2, 4, 359]);
  assert.ok(m >= 355 || m <= 5, `expected near 0/360, got ${m}`);
});

test("real Blackout v4 scientific artifact (double-nested CV) satisfies all invariants and beats v1", () => {
  const modelV4Path = path.resolve(process.cwd(), "storage", "models", "blackout_models_v4.json");
  assert.ok(fs.existsSync(modelV4Path), "blackout_models_v4.json must exist");
  clearBlackoutCache();

  const status = getBlackoutStatus();
  assert.equal(status.available, true);
  assert.equal(status.offlineReady, true);
  assert.equal(status.modelVersion, "blackout-scientific-v4");
  assert.equal(status.resources.length, 6);
  assert.equal(status.gridSpec.totalCells, BLACKOUT_TOTAL_CELLS);
  assert.ok(status.conformalSummary, "conformalSummary must be present");
  assert.ok(status.areaCrpsSummary, "areaCrpsSummary must be present");
  assert.ok(status.oodStressTests, "oodStressTests must be present");
  assert.ok(status.dawidSkeneBenchmark, "dawidSkeneBenchmark must be present");

  // Verify v4 DOUBLE-NESTED leak-free CV strictly improves LogLoss over v1 on CAL01
  const evalMap = status.cal01LocoEvaluation as Record<
    string,
    { v1Reference?: { logLoss: number }; superEnsembleV4Nested?: { logLoss: number; rocAuc: number }; murphyDecomposition?: { bssVsClimatology: number }; fssByScale?: { w3: number } }
  >;
  for (const tgt of ["burning_now", "affected_now", "new_affected_3", "new_affected_6"]) {
    const row = evalMap[tgt];
    assert.ok(row, `missing eval row for ${tgt}`);
    const sup = row.superEnsembleV4Nested;
    assert.ok(sup, `missing nested v4 eval for ${tgt}`);
    assert.ok((row.murphyDecomposition?.bssVsClimatology ?? 0) > 0.12, `${tgt} BSS vs climatology must exceed 0.12`);
    assert.ok((row.fssByScale?.w3 ?? 0) > 0.50, `${tgt} FSS(300m) must exceed 0.50`);
    if (row.v1Reference) {
      assert.ok(
        sup.logLoss < row.v1Reference.logLoss,
        `expected leak-free v4 ${tgt} LogLoss ${sup.logLoss} < v1 ${row.v1Reference.logLoss}`,
      );
    }
  }

  const terrain = getBlackoutTerrainGrids();
  assert.equal(terrain.burnable.length, BLACKOUT_TOTAL_CELLS);

  // Check CAL01, BLIND01, BLIND02 causal outputs & invariants
  for (const sc of ["CAL01", "BLIND01", "BLIND02"] as const) {
    const out1 = getBlackoutCheckpoint(sc, 30);
    const out2 = getBlackoutCheckpoint(sc, 30);
    assert.deepEqual(out1.summary, out2.summary);
    assert.equal(out1.causalGateVerified, true);
    assert.ok(out1.packetAudit.futurePacketsBlocked > 0, `${sc} must exclude future-arriving packets`);
    assert.equal(out1.summary.nonBurnableMaxProb, 0, "rock/non-burnable cells must have prob 0");
    assert.equal(out1.grids.pBurningNow.length, BLACKOUT_TOTAL_CELLS);
    assert.equal(out1.grids.ensembleStd.length, BLACKOUT_TOTAL_CELLS);
    assert.equal(out1.grids.assimLiftBurn.length, BLACKOUT_TOTAL_CELLS);

    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      const pb = out1.grids.pBurningNow[i];
      const pa = out1.grids.pAffectedNow[i];
      const n3 = out1.grids.pNewAffected3[i];
      const n6 = out1.grids.pNewAffected6[i];
      assert.ok(Number.isFinite(pb) && pb >= 0 && pb <= 1);
      assert.ok(Number.isFinite(pa) && pa >= 0 && pa <= 1);
      assert.ok(Number.isFinite(n3) && n3 >= 0 && n3 <= 1);
      assert.ok(Number.isFinite(n6) && n6 >= 0 && n6 <= 1);
      assert.ok(pa + 1e-6 >= pb, "p_affected_now >= p_burning_now");
      assert.ok(n6 + 1e-6 >= n3, "p_new_affected_6 >= p_new_affected_3");
      if (terrain.burnable[i] === 0) {
        assert.equal(pa, 0);
        assert.equal(n6, 0);
      }
    }

    const plan = out1.containment.uncertaintyAware;
    assert.equal(plan.units.length, 6);
    const assigned = new Set<string>();
    for (const u of plan.units) {
      assert.ok(u.assignedCount <= u.capacityCells);
      assert.equal(u.remainingCapacity, u.capacityCells - u.assignedCount);
      for (const t of u.targets) {
        assert.ok(!assigned.has(t.cellId), "duplicate target assigned across units");
        assigned.add(t.cellId);
      }
    }
  }

  // CAL01 truth evaluation sanity: v2 must beat strong AUC bars
  const cal42 = getBlackoutCheckpoint("CAL01", 42);
  assert.equal(cal42.truthEval.available, true);
  assert.ok((cal42.truthEval.affectedNow?.rocAuc ?? 0) > 0.94, "CAL01 affected_now ROC-AUC must exceed 0.94");
  assert.ok((cal42.truthEval.burningNow?.rocAuc ?? 0) > 0.88, "CAL01 burning_now ROC-AUC must exceed 0.88");
});
