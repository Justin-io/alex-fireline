import test from "node:test";
import assert from "node:assert/strict";
import {
  DatasetVersion,
  UnitState,
} from "./contracts";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";
import { createForkableRng, cellIndex } from "./rng";
import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "./presets";
import {
  FIRE_STATE_TO_CODE,
  cloneSimulationState,
  computeDynamicRiskLayer,
  computeSimulationStateHash,
  initSimulationState,
  stepSimulationTick,
  transitionUnitState,
} from "./physics";
import {
  WIND_SHIFT_DEFAULT_DURATION_MIN,
  applyWindShiftDisruption,
  createWindShiftSession,
  executeMissionReplan,
  runFairWindShiftComparison,
  stepSessionTick,
  validateSecondaryIgnition,
} from "./windShiftMission";
import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";
import { analyzeFireIntelligenceAndDispatch } from "./dispatch";
import { evaluateProactiveIntelligence } from "./proactiveIntel";

function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion {
  const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === id);
  if (!ds) throw new Error(`Real dataset ${id} not found`);
  return structuredClone(ds);
}

function makeLongScenario(ds: DatasetVersion, durationMinutes = WIND_SHIFT_DEFAULT_DURATION_MIN) {
  return snapScenarioToDataset(
    ds,
    createScenarioConfig({
      scenarioId: "SCN-TEST-WMS",
      name: "Test Wind Shift 900m",
      datasetVersionId: ds.datasetVersionId,
      ignitionCells: [
        { row: 34, col: 36 },
        { row: 35, col: 36 },
      ],
      durationMinutes,
      weather: {
        windSpeedMps: 7.5,
        windFromDeg: 225,
        temperatureC: 33,
        relativeHumidityPct: 24,
        precipitationMmPerHr: 0,
        windShiftPerHourDeg: 0,
      },
      fuelMoistureMultiplier: 0.85,
      strategyId: "PRIORITY_WEIGHTED_L2",
      reserveUnitCount: 1,
      randomSeed: 41027,
      objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
    }),
  );
}

test("Forkable Mulberry32 PRNG produces bit-exact identical sequences after clone()", () => {
  const a = createForkableRng(98765);
  for (let i = 0; i < 17; i++) a.next();
  const stateBefore = a.getState();
  const b = a.clone();
  assert.equal(b.getState(), stateBefore);
  for (let i = 0; i < 25; i++) {
    assert.equal(a.next(), b.next());
  }
  assert.equal(a.getState(), b.getState());
});

test("State continuity: session reaches T+720 (tick 72), disrupts in-place without restart or invariant violations", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 900);
  const originalWeather = structuredClone(scenario.weather);
  const session = createWindShiftSession({
    missionId: "WMS-TEST-01",
    runId: "RUN-TEST-01",
    dataset: ds,
    scenario,
  });

  const initialRunId = session.runId;
  const initialUnitCount = session.internalState.units.length;

  for (let t = 0; t < 72; t++) {
    stepSessionTick(ds, session);
  }
  assert.equal(session.currentTick, 72);
  assert.equal(session.currentSimulatedMinutes, 720);
  assert.equal(session.runId, initialRunId);
  assert.equal(session.phase, "CHECKPOINT_READY");
  assert.equal(session.checkpoints.length, 1);

  const preHash = computeSimulationStateHash(session.internalState);
  assert.equal(session.checkpoints[0].meta.stateHash, preHash);

  const burnedBefore = new Set<number>();
  for (let i = 0; i < session.internalState.fireStates.length; i++) {
    if (session.internalState.fireStates[i] === FIRE_STATE_TO_CODE.BURNED) burnedBefore.add(i);
  }
  const capsBefore = new Map(session.internalState.units.map((u) => [u.unitId, u.remainingCapacity]));
  const resourceBefore = session.internalState.totalResourceConsumed;
  const windBefore = session.runtimeEnvironment.windFromDeg;
  const speedBefore = session.runtimeEnvironment.windSpeedMps;

  // Apply disruption package at T+720
  const disruptRes = applyWindShiftDisruption(ds, session);
  assert.equal(session.runId, initialRunId);
  assert.equal(session.currentTick, 72);
  assert.equal(session.currentSimulatedMinutes, 720);
  assert.equal(disruptRes.invariants.passed, true, disruptRes.invariants.details.join("; "));

  // Runtime wind reversed +180° and increased ×1.6, immutable scenario.weather untouched
  assert.equal(session.runtimeEnvironment.windFromDeg, (windBefore + 180) % 360);
  assert.ok(session.runtimeEnvironment.windSpeedMps > speedBefore * 1.55);
  assert.deepEqual(session.scenario.weather, originalWeather);

  // Roster unchanged
  assert.equal(session.internalState.units.length, initialUnitCount);

  // Burned cells preserved
  for (const idx of burnedBefore) {
    assert.equal(session.internalState.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
  }

  // Failed unit permanently locked out and preserved in roster with capacity intact
  const failedUnit = session.internalState.units.find((u) => u.unitId === disruptRes.failedUnitId);
  assert.ok(failedUnit);
  assert.equal(failedUnit.failed, true);
  assert.equal(failedUnit.state, UnitState.UNAVAILABLE);
  assert.equal(failedUnit.currentAssignmentId, null);
  assert.equal(failedUnit.route.length, 0);
  assert.equal(failedUnit.remainingCapacity, capsBefore.get(failedUnit.unitId));

  // Secondary ignition is valid BURNING cell
  const sIdx = cellIndex(disruptRes.secondaryIgnition.row, disruptRes.secondaryIgnition.col);
  assert.equal(session.internalState.fireStates[sIdx], FIRE_STATE_TO_CODE.BURNING);
  assert.equal(session.internalState.ignitionTimeMin[sIdx], 720);

  // Resource consumption preserved
  assert.ok(session.internalState.totalResourceConsumed >= resourceBefore);

  // Attempt illegal transition out of UNAVAILABLE for failed unit -> must be blocked
  transitionUnitState(session.internalState, failedUnit, UnitState.IDLE, "illegal restore attempt");
  assert.equal(failedUnit.state, UnitState.UNAVAILABLE);

  // Execute autonomous replanning and advance through T+900
  const replanRes = executeMissionReplan(ds, session);
  assert.equal(replanRes.invariants.passed, true, replanRes.invariants.details.join("; "));
  assert.ok(replanRes.record.replanningTimeMs < 500, `Unexpectedly slow replan: ${replanRes.record.replanningTimeMs} ms`);
  assert.ok(!replanRes.record.assignmentsCreated.some((a) => a.unitId === failedUnit.unitId));

  while (session.currentTick < session.totalTicks) {
    stepSessionTick(ds, session);
  }
  assert.equal(session.currentTick, 90);
  assert.equal(session.currentSimulatedMinutes, 900);
  assert.equal(session.lastInvariantAudit.passed, true, session.lastInvariantAudit.details.join("; "));
  assert.equal(failedUnit.state, UnitState.UNAVAILABLE);
  assert.equal(failedUnit.failed, true);
});

test("Secondary ignition rejects out-of-bounds, non-burnable, burned, and too-close cells", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 120);
  const internal = initSimulationState(ds, scenario, true);

  assert.equal(validateSecondaryIgnition(ds, internal, { row: -1, col: 10 }).valid, false);
  assert.equal(validateSecondaryIgnition(ds, internal, { row: 64, col: 10 }).valid, false);

  const nonBurnIdx = ds.burnableMask.findIndex((m) => m === 0);
  if (nonBurnIdx >= 0) {
    const r = Math.floor(nonBurnIdx / 64);
    const c = nonBurnIdx % 64;
    assert.equal(validateSecondaryIgnition(ds, internal, { row: r, col: c }).valid, false);
  }

  // Already burning ignition cell
  const ig = scenario.ignitionCells[0];
  assert.equal(validateSecondaryIgnition(ds, internal, ig).valid, false);

  // Too close (< 8 cells)
  assert.equal(validateSecondaryIgnition(ds, internal, { row: ig.row, col: Math.min(63, ig.col + 2) }).valid, false);

  // Mark a cell BURNED and ensure rejection
  const burnedIdx = ds.burnableMask.findIndex((m, idx) => m === 1 && idx !== cellIndex(ig.row, ig.col));
  internal.fireStates[burnedIdx] = FIRE_STATE_TO_CODE.BURNED;
  assert.equal(
    validateSecondaryIgnition(ds, internal, { row: Math.floor(burnedIdx / 64), col: burnedIdx % 64 }).valid,
    false,
  );
});

test("Cooldown units and failed units are skipped during adaptive multi-front replanning", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 240);
  const internal = initSimulationState(ds, scenario, true);

  // Seed two separated burning fronts
  const f2 = { row: 14, col: 48 };
  const f2Idx = cellIndex(f2.row, f2.col);
  if (ds.burnableMask[f2Idx] === 1) {
    internal.fireStates[f2Idx] = FIRE_STATE_TO_CODE.BURNING;
    internal.intensities[f2Idx] = 2200;
  }

  // Put UNIT-01 in cooldown, permanently fail UNIT-04
  internal.units[0].state = UnitState.COOLDOWN;
  internal.units[0].cooldownRemainingMin = 20;
  const u4 = internal.units.find((u) => u.unitId === "UNIT-04")!;
  u4.failed = true;
  u4.state = UnitState.UNAVAILABLE;

  const fronts = classifyActiveFireFronts(ds, internal, scenario);
  assert.ok(fronts.length >= 2, `Expected >=2 separated fronts, got ${fronts.length}`);

  const { record } = executeAdaptiveReplan({
    dataset: ds,
    scenario,
    internal,
    missionId: "WMS-UNIT",
    runId: "RUN-UNIT",
    allowRetargetMoving: true,
  });

  // Neither cooldown unit nor failed unit may receive an assignment
  assert.ok(!record.assignmentsCreated.some((a) => a.unitId === internal.units[0].unitId));
  assert.ok(!record.assignmentsCreated.some((a) => a.unitId === "UNIT-04"));
  assert.ok(record.skippedUnitIds.some((s) => s.unitId === internal.units[0].unitId));
  assert.ok(record.skippedUnitIds.some((s) => s.unitId === "UNIT-04"));

  // Multi-front allocation covers both active fronts with surviving units
  const coveredFronts = new Set(
    internal.units
      .filter((u) => !u.failed && u.frontId !== null)
      .map((u) => u.frontId),
  );
  assert.ok(coveredFronts.size >= 2, `Expected surviving units across >=2 fronts, got ${coveredFronts.size}`);

  // Every route begins at exact unit.position (no teleportation)
  for (const asn of record.assignmentsCreated) {
    const unit = internal.units.find((u) => u.unitId === asn.unitId)!;
    assert.deepEqual(unit.route[0], unit.position);
  }
});

test("Dynamic risk layer shifts downwind direction when runtimeEnvironment reverses wind", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 180);
  const internal = initSimulationState(ds, scenario, true);
  // Raise active intensity to peak wildfire level so downwind plume signature is sharp
  for (let i = 0; i < internal.fireStates.length; i++) {
    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) {
      internal.intensities[i] = 2800;
    }
  }
  const env = internal.runtimeEnvironment!;

  const riskBefore = computeDynamicRiskLayer(ds, scenario, env, 0, internal.fireStates, internal.intensities);
  env.windFromDeg = (env.windFromDeg + 180) % 360;
  env.windSpeedMps = env.windSpeedMps * 1.6;
  env.overrideActive = true;
  const riskAfter = computeDynamicRiskLayer(ds, scenario, env, 0, internal.fireStates, internal.intensities);

  let changedCells = 0;
  for (let i = 0; i < riskBefore.length; i++) {
    if (Math.abs(riskAfter[i] - riskBefore[i]) > 0.05) changedCells++;
  }
  assert.ok(changedCells > 20, `Expected dynamic risk layer to shift downwind; changedCells=${changedCells}`);
});

test("Wind reversal physically alters following fire spread trajectory vs unshifted clone", () => {
  const ds = loadRealDataset();
  const scenario = { ...makeLongScenario(ds, 180), strategyId: "NO_INTERVENTION" as const };
  const baseState = initSimulationState(ds, scenario, true);
  // Burn 3 ticks so fire develops an active front without suppression extinguishing it
  for (let t = 0; t < 3; t++) stepSimulationTick(ds, scenario, baseState);

  const branchNormal = cloneSimulationState(baseState);
  const branchReversed = cloneSimulationState(baseState);
  branchReversed.runtimeEnvironment!.windFromDeg = (branchReversed.runtimeEnvironment!.windFromDeg + 180) % 360;
  branchReversed.runtimeEnvironment!.windSpeedMps *= 1.6;
  branchReversed.runtimeEnvironment!.overrideActive = true;

  for (let t = 0; t < 8; t++) {
    stepSimulationTick(ds, scenario, branchNormal);
    stepSimulationTick(ds, scenario, branchReversed);
  }

  let diffCells = 0;
  for (let i = 0; i < branchNormal.fireStates.length; i++) {
    if (branchNormal.fireStates[i] !== branchReversed.fireStates[i]) diffCells++;
  }
  assert.ok(diffCells > 0, "Expected reversed wind branch to propagate differently from unshifted branch");
});

test("Fair checkpoint-forked comparison clones exact state + PRNG and passes all invariants", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 200);
  const session = createWindShiftSession({
    missionId: "WMS-CMP",
    runId: "RUN-CMP",
    dataset: ds,
    scenario,
    disruptionConfig: {
      eventAtMinute: 80,
      wind: { directionDeltaDeg: 180, speedMultiplier: 1.6 },
      failedUnitId: "UNIT-04",
      secondaryIgnition: { row: 15, col: 48 },
    },
  });

  // Advance to tick 8 (T+80m checkpoint)
  while (session.currentTick < 8) stepSessionTick(ds, session);
  assert.equal(session.checkpoints.length, 1);

  const cmp = runFairWindShiftComparison(ds, session, 8);
  assert.equal(cmp.fairnessVerified, true);
  assert.equal(cmp.baselineBranch.initialBranchHash, cmp.adaptiveBranch.initialBranchHash);
  assert.equal(cmp.baselineBranch.initialRngState, cmp.adaptiveBranch.initialRngState);
  assert.equal(cmp.baselineBranch.disruptionHash, cmp.adaptiveBranch.disruptionHash);
  assert.equal(cmp.baselineBranch.metrics.invariants.passed, true);
  assert.equal(cmp.adaptiveBranch.metrics.invariants.passed, true);
  assert.equal(cmp.baselineBranch.metrics.invariants.failedUnitReuseViolations, 0);
  assert.equal(cmp.adaptiveBranch.metrics.invariants.failedUnitReuseViolations, 0);
  assert.equal(cmp.baselineBranch.metrics.invariants.burnedRestoredViolations, 0);
  assert.equal(cmp.adaptiveBranch.metrics.invariants.burnedRestoredViolations, 0);
  assert.equal(cmp.baselineBranch.metrics.invariants.unitCountIncreaseViolations, 0);
  assert.equal(cmp.adaptiveBranch.metrics.invariants.unitCountIncreaseViolations, 0);
  assert.ok(cmp.adaptiveBranch.metrics.replanCount >= 1);
  assert.ok(cmp.adaptiveBranch.metrics.replanningLatencyMs > 0);
});

test("Proactive intel in WIND_SHIFT mode fires wind-shift trigger and never suggests extra engines", () => {
  const ds = loadRealDataset();
  const scenario = makeLongScenario(ds, 180);
  const session = createWindShiftSession({
    missionId: "WMS-PRO",
    runId: "RUN-PRO",
    dataset: ds,
    scenario,
    disruptionConfig: { eventAtMinute: 40 },
  });
  for (let t = 0; t < 4; t++) stepSessionTick(ds, session);
  applyWindShiftDisruption(ds, session);

  const plan = analyzeFireIntelligenceAndDispatch(ds, session.run);
  const report = evaluateProactiveIntelligence({
    dataset: ds,
    run: session.run,
    plan,
    missionMode: "WIND_SHIFT",
    runtimeWindShiftDeg: 180,
    survivingUnitCount: 7,
    remainingFleetCapacity: 500,
    uncoveredFrontIds: ["FRONT-02"],
  });

  const windTrg = report.triggers.find((t) => t.triggerId === "TRG-WIND-SHIFT-FLANK")!;
  assert.equal(windTrg.fired, true);
  const gapTrg = report.triggers.find((t) => t.triggerId === "TRG-CONTAINMENT-GAP")!;
  assert.ok(!/Request \d+ additional engine/i.test(gapTrg.recommendedAction));
  assert.ok(/Fixed roster|surviving/i.test(gapTrg.detail + " " + gapTrg.recommendedAction));
});
