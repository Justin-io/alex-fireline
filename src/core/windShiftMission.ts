// Mission 01: The Wind Shift (12th-Hour Challenge) Orchestrator.
// Provides a stateful, checkpointable, disruption-aware simulation session and
// fair checkpoint-forked comparison (ORIGINAL_STATIC vs DYNAMIC_ADAPTED).
//
// ALL state transitions remain 100% deterministic and enforce the 7 hard invariants:
// 1. No simulation restart on disruption.
// 2. Burned cells can never revert to UNBURNED.
// 3. Existing resource consumption is monotonically non-decreasing; capacity never increases.
// 4. Failed firefighting units are permanently locked out (failed: true, UNAVAILABLE).
// 5. Unit roster length never increases.
// 6. Units route strictly from exact current coordinates obeying speed & cooldown.
// 7. Decision-support software only — an LLM never controls fire state or unit coordinates.

import {
  DIAGONAL_DIST_M,
  DatasetVersion,
  FUEL_MODELS,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  InvariantAuditResult,
  MissionCheckpointMeta,
  MissionIntervention,
  MissionPhase,
  ReplanDecisionRecord,
  RuntimeEnvironmentState,
  ScenarioConfig,
  SimulationRun,
  SimulationSessionStatus,
  TICK_MINUTES,
  TOTAL_CELLS,
  TickSnapshot,
  TickSnapshotSummary,
  UnitState,
  WindShiftBranchSummary,
  WindShiftComparisonResult,
  WindShiftDisruptionConfig,
  WindShiftEvaluationMetrics,
  WindShiftMissionState,
} from "./contracts";
import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";
import {
  FIRE_STATE_TO_CODE,
  SimulationStateInternal,
  buildSnapshot,
  cloneRuntimeEnvironment,
  cloneSimulationState,
  computeDynamicRiskLayer,
  computeRunMetrics,
  computeSimulationStateHash,
  createRuntimeEnvironment,
  initSimulationState,
  stepSimulationTick,
  transitionUnitState,
} from "./physics";
import { cellIndex, deterministicHash, inBounds, round2 } from "./rng";

export const WIND_SHIFT_DEFAULT_DURATION_MIN = 900; // 15 hours (90 ticks @ 10m)
export const WIND_SHIFT_DEFAULT_EVENT_MIN = 720; // T+12:00:00 (tick 72)

export const DEFAULT_WIND_SHIFT_CONFIG: WindShiftDisruptionConfig = {
  eventAtMinute: WIND_SHIFT_DEFAULT_EVENT_MIN,
  wind: {
    directionDeltaDeg: 180,
    speedMultiplier: 1.6,
  },
  failedUnitId: "UNIT-04",
  secondaryIgnition: { row: 15, col: 48 },
};

export interface MissionCheckpointInternal {
  meta: MissionCheckpointMeta;
  internalState: SimulationStateInternal;
  runtimeEnvironment: RuntimeEnvironmentState;
}

export interface InvariantBaseline {
  burnedIndices: Uint8Array; // 1 where cell was BURNED at baseline/previous step
  unitCount: number;
  unitRemainingCapacity: Map<string, number>;
  unitPositions: Map<string, GridCoord>;
  failedUnitIds: Set<string>;
  totalResourceConsumed: number;
  cooldownByUnit: Map<string, number>;
}

export interface SimulationSession {
  missionId: string;
  runId: string;
  title: string;
  datasetVersionId: string;
  phase: MissionPhase;
  status: SimulationSessionStatus;
  currentTick: number;
  totalTicks: number;
  currentSimulatedMinutes: number;
  scenario: ScenarioConfig; // Immutable initial configuration
  internalState: SimulationStateInternal;
  runtimeEnvironment: RuntimeEnvironmentState;
  disruptionConfig: WindShiftDisruptionConfig;
  disruptionApplied: boolean;
  appliedSecondaryIgnition: GridCoord | null;
  failedUnitId: string | null;
  interventionHistory: MissionIntervention[];
  replanHistory: ReplanDecisionRecord[];
  checkpoints: MissionCheckpointInternal[];
  invariantBaseline: InvariantBaseline;
  lastInvariantAudit: InvariantAuditResult;
  dynamicRiskLayer: number[];
  comparison: WindShiftComparisonResult | null;
  run: SimulationRun;
  createdAt: string;
  updatedAt: string;
}

export const DECISION_SUPPORT_DISCLAIMER =
  "Decision-support software only. Spread forecasts, disruption scenarios, and containment comparisons are deterministic model outputs — not live emergency dispatch.";

function captureInvariantBaseline(internal: SimulationStateInternal): InvariantBaseline {
  const burnedIndices = new Uint8Array(TOTAL_CELLS);
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNED) burnedIndices[i] = 1;
  }
  const unitRemainingCapacity = new Map<string, number>();
  const unitPositions = new Map<string, GridCoord>();
  const failedUnitIds = new Set<string>();
  const cooldownByUnit = new Map<string, number>();

  for (const u of internal.units) {
    unitRemainingCapacity.set(u.unitId, u.remainingCapacity);
    unitPositions.set(u.unitId, { ...u.position });
    if (u.failed) failedUnitIds.add(u.unitId);
    cooldownByUnit.set(u.unitId, u.cooldownRemainingMin);
  }
  return {
    burnedIndices,
    unitCount: internal.units.length,
    unitRemainingCapacity,
    unitPositions,
    failedUnitIds,
    totalResourceConsumed: internal.totalResourceConsumed,
    cooldownByUnit,
  };
}

export function verifyOperationalInvariants(
  prev: InvariantBaseline,
  curr: SimulationStateInternal,
  dtMinutes = TICK_MINUTES,
): InvariantAuditResult {
  const details: string[] = [];
  let burnedRestoredViolations = 0;
  let capacityRestoreViolations = 0;
  let resourceIncreaseViolations = 0;
  let failedUnitReuseViolations = 0;
  let unitCountIncreaseViolations = 0;
  let teleportViolations = 0;
  let cooldownBypassViolations = 0;

  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (prev.burnedIndices[i] === 1 && curr.fireStates[i] !== FIRE_STATE_TO_CODE.BURNED) {
      burnedRestoredViolations++;
    }
  }
  if (burnedRestoredViolations > 0) {
    details.push(`${burnedRestoredViolations} previously BURNED cell(s) changed state`);
  }

  if (curr.units.length !== prev.unitCount) {
    unitCountIncreaseViolations = Math.abs(curr.units.length - prev.unitCount);
    details.push(`Unit roster changed from ${prev.unitCount} to ${curr.units.length}`);
  }

  if (curr.totalResourceConsumed + 1e-6 < prev.totalResourceConsumed) {
    resourceIncreaseViolations++;
    details.push(
      `totalResourceConsumed decreased from ${prev.totalResourceConsumed} to ${curr.totalResourceConsumed}`,
    );
  }

  for (const u of curr.units) {
    const prevCap = prev.unitRemainingCapacity.get(u.unitId);
    if (prevCap !== undefined && u.remainingCapacity > prevCap + 1e-6) {
      capacityRestoreViolations++;
      details.push(`${u.unitId} capacity increased (${prevCap} -> ${u.remainingCapacity})`);
    }
    if (prev.failedUnitIds.has(u.unitId)) {
      if (!u.failed || u.state !== UnitState.UNAVAILABLE || u.currentAssignmentId !== null || u.route.length > 0) {
        failedUnitReuseViolations++;
        details.push(`Failed unit ${u.unitId} was reused or restored`);
      }
    }
    const prevPos = prev.unitPositions.get(u.unitId);
    if (prevPos && dtMinutes > 0) {
      const dr = Math.abs(u.position.row - prevPos.row);
      const dc = Math.abs(u.position.col - prevPos.col);
      const approxDistM = (Math.max(dr, dc) - Math.min(dr, dc)) * 100 + Math.min(dr, dc) * DIAGONAL_DIST_M;
      // Allow one cell step slack matching physics.ts `|| movedM === 0` rule
      const maxAllowed = Math.max(DIAGONAL_DIST_M + 1, u.movementSpeedMPerMin * dtMinutes + DIAGONAL_DIST_M + 1);
      if (approxDistM > maxAllowed) {
        teleportViolations++;
        details.push(`${u.unitId} moved ${round2(approxDistM)} m exceeding ${round2(maxAllowed)} m cap`);
      }
    }
    const prevCooldown = prev.cooldownByUnit.get(u.unitId) ?? 0;
    if (prevCooldown > dtMinutes && u.state !== UnitState.COOLDOWN && !u.failed && u.state !== UnitState.UNAVAILABLE) {
      cooldownBypassViolations++;
      details.push(`${u.unitId} exited cooldown early (${prevCooldown}m remaining)`);
    }
  }

  const total =
    burnedRestoredViolations +
    capacityRestoreViolations +
    resourceIncreaseViolations +
    failedUnitReuseViolations +
    unitCountIncreaseViolations +
    teleportViolations +
    cooldownBypassViolations;

  return {
    passed: total === 0,
    burnedRestoredViolations,
    capacityRestoreViolations,
    resourceIncreaseViolations,
    failedUnitReuseViolations,
    unitCountIncreaseViolations,
    teleportViolations,
    cooldownBypassViolations,
    details,
  };
}

function summarizeRiskLayer(risk: number[]): { meanRisk: number; maxRisk: number; highRiskCells: number } {
  let sum = 0;
  let max = 0;
  let high = 0;
  for (let i = 0; i < risk.length; i++) {
    const v = risk[i];
    sum += v;
    if (v > max) max = v;
    if (v >= 0.65) high++;
  }
  return {
    meanRisk: round2(sum / Math.max(1, risk.length)),
    maxRisk: round2(max),
    highRiskCells: high,
  };
}

function mergeInvariantAudits(a: InvariantAuditResult, b: InvariantAuditResult): InvariantAuditResult {
  const details = [...a.details, ...b.details].slice(-20);
  const res = {
    burnedRestoredViolations: a.burnedRestoredViolations + b.burnedRestoredViolations,
    capacityRestoreViolations: a.capacityRestoreViolations + b.capacityRestoreViolations,
    resourceIncreaseViolations: a.resourceIncreaseViolations + b.resourceIncreaseViolations,
    failedUnitReuseViolations: a.failedUnitReuseViolations + b.failedUnitReuseViolations,
    unitCountIncreaseViolations: a.unitCountIncreaseViolations + b.unitCountIncreaseViolations,
    teleportViolations: a.teleportViolations + b.teleportViolations,
    cooldownBypassViolations: a.cooldownBypassViolations + b.cooldownBypassViolations,
    details,
    passed: false,
  };
  res.passed =
    res.burnedRestoredViolations +
      res.capacityRestoreViolations +
      res.resourceIncreaseViolations +
      res.failedUnitReuseViolations +
      res.unitCountIncreaseViolations +
      res.teleportViolations +
      res.cooldownBypassViolations ===
    0;
  return res;
}

export function validateSecondaryIgnition(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  coord: GridCoord,
  minSeparationCells = 8,
): { valid: boolean; reason: string } {
  if (!Number.isInteger(coord.row) || !Number.isInteger(coord.col) || !inBounds(coord.row, coord.col)) {
    return { valid: false, reason: `Coordinates (${coord.row},${coord.col}) are outside 64x64 grid` };
  }
  const idx = cellIndex(coord.row, coord.col);
  if (dataset.burnableMask[idx] !== 1) {
    return { valid: false, reason: `Cell (${coord.row},${coord.col}) is non-burnable` };
  }
  const st = internal.fireStates[idx];
  if (st !== FIRE_STATE_TO_CODE.UNBURNED) {
    return { valid: false, reason: `Cell (${coord.row},${coord.col}) is not UNBURNED (state code ${st})` };
  }

  let minDist = Infinity;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const fs = internal.fireStates[i];
    if (fs === FIRE_STATE_TO_CODE.BURNING || fs === FIRE_STATE_TO_CODE.IGNITED || fs === FIRE_STATE_TO_CODE.BURNED) {
      const r = Math.floor(i / GRID_WIDTH);
      const c = i % GRID_WIDTH;
      const d = Math.hypot(r - coord.row, c - coord.col);
      if (d < minDist) minDist = d;
    }
  }
  if (minDist < minSeparationCells) {
    return {
      valid: false,
      reason: `Cell (${coord.row},${coord.col}) is only ${round2(minDist)} cells from existing fire (min ${minSeparationCells})`,
    };
  }
  return { valid: true, reason: "Valid spatially separated unburned burnable cell" };
}

export function findValidSecondaryIgnition(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  preferred: GridCoord,
  minSeparationCells = 8,
): GridCoord {
  if (validateSecondaryIgnition(dataset, internal, preferred, minSeparationCells).valid) {
    return { ...preferred };
  }
  let best: { coord: GridCoord; score: number } | null = null;
  for (let r = 2; r < GRID_HEIGHT - 2; r++) {
    for (let c = 2; c < GRID_WIDTH - 2; c++) {
      const check = validateSecondaryIgnition(dataset, internal, { row: r, col: c }, minSeparationCells);
      if (!check.valid) continue;
      const distPref = Math.hypot(r - preferred.row, c - preferred.col);
      const fuelBonus = (dataset.fuelLoad[cellIndex(r, c)] ?? 0) * 1.5;
      const score = distPref - fuelBonus;
      if (!best || score < best.score) {
        best = { coord: { row: r, col: c }, score };
      }
    }
  }
  if (best) return best.coord;
  // Fallback relax separation slightly only if grid is heavily burned
  if (minSeparationCells > 4) {
    return findValidSecondaryIgnition(dataset, internal, preferred, 4);
  }
  throw new Error("No valid unburned burnable cell remains for secondary ignition");
}

function emptyAudit(): InvariantAuditResult {
  return {
    passed: true,
    burnedRestoredViolations: 0,
    capacityRestoreViolations: 0,
    resourceIncreaseViolations: 0,
    failedUnitReuseViolations: 0,
    unitCountIncreaseViolations: 0,
    teleportViolations: 0,
    cooldownBypassViolations: 0,
    details: [],
  };
}

export function createWindShiftSession(params: {
  missionId: string;
  runId: string;
  title?: string;
  dataset: DatasetVersion;
  scenario: ScenarioConfig;
  disruptionConfig?: Partial<WindShiftDisruptionConfig>;
}): SimulationSession {
  const { missionId, runId, dataset, scenario } = params;
  const createdAt = new Date().toISOString();
  const totalTicks = Math.max(1, Math.round(scenario.durationMinutes / TICK_MINUTES));
  const internalState = initSimulationState(dataset, scenario, true);
  const runtimeEnvironment = internalState.runtimeEnvironment ?? createRuntimeEnvironment(scenario);
  internalState.runtimeEnvironment = runtimeEnvironment;

  const disruptionConfig: WindShiftDisruptionConfig = {
    eventAtMinute: params.disruptionConfig?.eventAtMinute ?? DEFAULT_WIND_SHIFT_CONFIG.eventAtMinute,
    wind: {
      directionDeltaDeg:
        params.disruptionConfig?.wind?.directionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
      speedMultiplier:
        params.disruptionConfig?.wind?.speedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
    },
    failedUnitId: params.disruptionConfig?.failedUnitId ?? DEFAULT_WIND_SHIFT_CONFIG.failedUnitId,
    secondaryIgnition: params.disruptionConfig?.secondaryIgnition
      ? { ...params.disruptionConfig.secondaryIgnition }
      : { ...DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition },
  };

  const snap0 = buildSnapshot(dataset, scenario, internalState);
  const dynamicRiskLayer = computeDynamicRiskLayer(
    dataset,
    scenario,
    runtimeEnvironment,
    0,
    internalState.fireStates,
    internalState.intensities,
  );

  const run: SimulationRun = {
    runId,
    missionId,
    scenarioId: scenario.scenarioId,
    scenarioName: scenario.name,
    datasetVersionId: dataset.datasetVersionId,
    strategyId: scenario.strategyId,
    engineVersion: "fireline-physics-1.0.0",
    randomSeed: scenario.randomSeed,
    configHash: scenario.configHash,
    status: "PAUSED",
    currentTick: 0,
    totalTicks,
    startedAt: createdAt,
    updatedAt: createdAt,
    completedAt: null,
    failureReason: null,
    scenario,
    metrics: null,
    summaries: [snap0.summary],
    assignments: [],
    unitHistory: [],
    latestSnapshot: snap0,
    snapshots: [snap0],
  };

  return {
    missionId,
    runId,
    title: params.title ?? "Mission 01: The Wind Shift",
    datasetVersionId: dataset.datasetVersionId,
    phase: "INITIALIZED",
    status: "PAUSED",
    currentTick: 0,
    totalTicks,
    currentSimulatedMinutes: 0,
    scenario,
    internalState,
    runtimeEnvironment,
    disruptionConfig,
    disruptionApplied: false,
    appliedSecondaryIgnition: null,
    failedUnitId: null,
    interventionHistory: [],
    replanHistory: [],
    checkpoints: [],
    invariantBaseline: captureInvariantBaseline(internalState),
    lastInvariantAudit: emptyAudit(),
    dynamicRiskLayer,
    comparison: null,
    run,
    createdAt,
    updatedAt: createdAt,
  };
}

export function createMissionCheckpoint(session: SimulationSession): MissionCheckpointInternal {
  const checkpointId = `CHK-${session.runId.slice(-6)}-T${String(session.currentTick).padStart(3, "0")}`;
  const stateHash = computeSimulationStateHash(session.internalState);
  const clonedInternal = cloneSimulationState(session.internalState);
  const clonedEnv = cloneRuntimeEnvironment(session.runtimeEnvironment);
  clonedInternal.runtimeEnvironment = clonedEnv;

  let burnedCellCount = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const s = session.internalState.fireStates[i];
    if (
      s === FIRE_STATE_TO_CODE.BURNED ||
      s === FIRE_STATE_TO_CODE.BURNING ||
      s === FIRE_STATE_TO_CODE.IGNITED
    ) {
      burnedCellCount++;
    }
  }
  const activeUnitCount = session.internalState.units.filter(
    (u) => !u.failed && u.state !== UnitState.UNAVAILABLE,
  ).length;

  const meta: MissionCheckpointMeta = {
    checkpointId,
    missionId: session.missionId,
    runId: session.runId,
    tick: session.currentTick,
    simulatedMinutes: session.currentSimulatedMinutes,
    stateHash,
    rngState: session.internalState.rngController.getState(),
    environment: cloneRuntimeEnvironment(session.runtimeEnvironment),
    capturedAt: new Date().toISOString(),
    burnedHectares: burnedCellCount,
    burnedCellCount,
    totalResourceConsumed: round2(session.internalState.totalResourceConsumed),
    totalTravelM: round2(session.internalState.units.reduce((acc, u) => acc + u.totalTravelM, 0)),
    unitCount: session.internalState.units.length,
    activeUnitCount,
  };

  const checkpoint: MissionCheckpointInternal = {
    meta,
    internalState: clonedInternal,
    runtimeEnvironment: clonedEnv,
  };
  session.checkpoints.push(checkpoint);
  return checkpoint;
}

export function stepSessionTick(
  dataset: DatasetVersion,
  session: SimulationSession,
): { snapshot: TickSnapshot; checkpointCreated: MissionCheckpointMeta | null } {
  if (session.currentTick >= session.totalTicks) {
    session.status = "COMPLETED";
    session.phase = "COMPLETED";
    return { snapshot: session.run.latestSnapshot, checkpointCreated: null };
  }

  // Ensure runtimeEnvironment stays linked
  session.internalState.runtimeEnvironment = session.runtimeEnvironment;

  const snap = stepSimulationTick(dataset, session.scenario, session.internalState);
  const audit = verifyOperationalInvariants(session.invariantBaseline, session.internalState, TICK_MINUTES);
  session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
  session.invariantBaseline = captureInvariantBaseline(session.internalState);

  session.currentTick = session.internalState.tick;
  session.currentSimulatedMinutes = session.internalState.simulatedMinutes;
  session.updatedAt = new Date().toISOString();

  session.dynamicRiskLayer = computeDynamicRiskLayer(
    dataset,
    session.scenario,
    session.runtimeEnvironment,
    session.currentSimulatedMinutes,
    session.internalState.fireStates,
    session.internalState.intensities,
  );

  session.run.currentTick = session.currentTick;
  session.run.updatedAt = session.updatedAt;
  session.run.snapshots.push(snap);
  session.run.summaries.push(snap.summary);
  session.run.latestSnapshot = snap;
  session.run.assignments = session.internalState.assignments.map((a) => ({ ...a, target: { ...a.target } }));
  session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));

  let checkpointCreated: MissionCheckpointMeta | null = null;
  const disruptionTick = Math.round(session.disruptionConfig.eventAtMinute / TICK_MINUTES);
  if (
    !session.disruptionApplied &&
    session.currentTick === disruptionTick &&
    !session.checkpoints.some((c) => c.meta.tick === disruptionTick)
  ) {
    checkpointCreated = createMissionCheckpoint(session).meta;
    session.phase = "CHECKPOINT_READY";
  } else if (!session.disruptionApplied && session.currentTick > 0) {
    session.phase = "PRE_DISRUPTION";
  }

  if (session.currentTick >= session.totalTicks) {
    session.status = "COMPLETED";
    session.phase = "COMPLETED";
    session.run.status = "COMPLETED";
    session.run.completedAt = session.updatedAt;
    session.run.metrics = computeRunMetrics(
      session.runId,
      session.scenario,
      session.run.summaries,
      session.internalState,
      0,
    );
  } else {
    session.run.status = session.status;
  }

  return { snapshot: snap, checkpointCreated };
}

function applyDisruptionPackageToInternal(params: {
  dataset: DatasetVersion;
  internal: SimulationStateInternal;
  env: RuntimeEnvironmentState;
  config: WindShiftDisruptionConfig;
  resolvedSecondary: GridCoord;
}): {
  failedUnitId: string | null;
  interventions: MissionIntervention[];
  disruptionHash: string;
} {
  const { dataset, internal, env, config, resolvedSecondary } = params;
  const now = new Date().toISOString();
  const interventions: MissionIntervention[] = [];

  // 1 & 2. Wind reversal & speed spike on authoritative runtimeEnvironment ONLY (immutable scenario.weather untouched)
  const prevSpeed = env.windSpeedMps;
  const prevFrom = env.windFromDeg;
  const nextFrom = round2(((prevFrom + config.wind.directionDeltaDeg) % 360 + 360) % 360);
  const nextSpeed = round2(Math.max(0.5, prevSpeed * config.wind.speedMultiplier));

  env.previousWindSpeedMps = prevSpeed;
  env.previousWindFromDeg = prevFrom;
  env.windFromDeg = nextFrom;
  env.windSpeedMps = nextSpeed;
  env.windShiftPerHourDeg = 0; // Hold exact reversed wind bearing post-disruption
  env.overrideActive = true;
  env.updatedAtTick = internal.tick;
  env.updatedAtMin = internal.simulatedMinutes;
  env.history.push({
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    windSpeedMps: nextSpeed,
    windFromDeg: nextFrom,
    temperatureC: env.temperatureC,
    relativeHumidityPct: env.relativeHumidityPct,
    precipitationMmPerHr: env.precipitationMmPerHr,
    source: "DISRUPTION_OVERRIDE",
    note: `Wind Shift disruption: +${config.wind.directionDeltaDeg}° reversal, ×${config.wind.speedMultiplier} speed`,
  });
  internal.runtimeEnvironment = env;

  interventions.push({
    interventionId: `INT-WIND-${internal.tick}`,
    kind: "WIND_REVERSAL",
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    appliedAt: now,
    detail: `Wind bearing shifted ${prevFrom}° → ${nextFrom}° (Δ${config.wind.directionDeltaDeg}°)`,
    before: { windFromDeg: prevFrom },
    after: { windFromDeg: nextFrom },
  });
  interventions.push({
    interventionId: `INT-SPD-${internal.tick}`,
    kind: "WIND_SPEED_SPIKE",
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    appliedAt: now,
    detail: `Wind speed increased ${prevSpeed} m/s → ${nextSpeed} m/s (×${config.wind.speedMultiplier})`,
    before: { windSpeedMps: prevSpeed },
    after: { windSpeedMps: nextSpeed },
  });

  // 3. Permanent unit failure (preserve roster, identity, position, remainingCapacity, travel, suppressed counts)
  let targetUnit = internal.units.find((u) => u.unitId === config.failedUnitId && !u.failed);
  if (!targetUnit) {
    targetUnit = internal.units.find((u) => !u.failed && u.state !== UnitState.UNAVAILABLE);
  }
  let failedUnitId: string | null = null;
  if (targetUnit) {
    failedUnitId = targetUnit.unitId;
    const prevUnitState = targetUnit.state;
    const prevAssignment = targetUnit.currentAssignmentId;
    targetUnit.failed = true;
    targetUnit.failedAtMin = internal.simulatedMinutes;
    targetUnit.failureReason = "WIND_SHIFT_FAILURE";
    targetUnit.currentAssignmentId = null;
    targetUnit.targetCoord = null;
    targetUnit.route = [];
    targetUnit.routeIndex = 0;
    targetUnit.frontId = null;
    transitionUnitState(internal, targetUnit, UnitState.UNAVAILABLE, "WIND_SHIFT_FAILURE");
    // Guarantee state is UNAVAILABLE even if transition guard skipped duplicate
    targetUnit.state = UnitState.UNAVAILABLE;
    interventions.push({
      interventionId: `INT-FAIL-${internal.tick}`,
      kind: "UNIT_FAILURE",
      tick: internal.tick,
      simulatedMinutes: internal.simulatedMinutes,
      appliedAt: now,
      detail: `${targetUnit.unitId} (${targetUnit.callsign}) permanently marked UNAVAILABLE at (${targetUnit.position.row},${targetUnit.position.col})`,
      before: { unitId: targetUnit.unitId, state: prevUnitState, assignmentId: prevAssignment, remainingCapacity: targetUnit.remainingCapacity },
      after: { unitId: targetUnit.unitId, state: UnitState.UNAVAILABLE, failed: true, remainingCapacity: targetUnit.remainingCapacity },
    });
  }

  // 4. Secondary ignition on strictly validated UNBURNED burnable separated cell
  const check = validateSecondaryIgnition(dataset, internal, resolvedSecondary, 4);
  if (!check.valid) {
    throw new Error(`Secondary ignition validation failed: ${check.reason}`);
  }
  const sIdx = cellIndex(resolvedSecondary.row, resolvedSecondary.col);
  internal.fireStates[sIdx] = FIRE_STATE_TO_CODE.BURNING;
  internal.ignitionTimeMin[sIdx] = internal.simulatedMinutes;
  internal.intensities[sIdx] = Math.round(
    FUEL_MODELS[dataset.vegetation[sIdx]].heatContentKjPerKg * 0.032,
  );
  // Seed immediate flank cell only if unburned/burnable to form a robust visible secondary front?
  // Keep exact single validated cell so contracts remain crystal clear and deterministic.
  interventions.push({
    interventionId: `INT-IGN-${internal.tick}`,
    kind: "SECONDARY_IGNITION",
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    appliedAt: now,
    detail: `Secondary ignition injected at (${resolvedSecondary.row},${resolvedSecondary.col}) — unburned burnable fuel`,
    before: { coord: resolvedSecondary, state: "UNBURNED" },
    after: { coord: resolvedSecondary, state: "BURNING", intensityKwM: Math.round(internal.intensities[sIdx]) },
  });

  const disruptionHash = deterministicHash(
    `${internal.tick}:${prevFrom}->${nextFrom}:${prevSpeed}->${nextSpeed}:${failedUnitId ?? "NONE"}:${resolvedSecondary.row},${resolvedSecondary.col}`,
  );

  return { failedUnitId, interventions, disruptionHash };
}

export function applyWindShiftDisruption(
  dataset: DatasetVersion,
  session: SimulationSession,
  overrideConfig?: Partial<WindShiftDisruptionConfig>,
  autoFindSecondary = true,
): {
  checkpoint: MissionCheckpointMeta;
  interventions: MissionIntervention[];
  failedUnitId: string | null;
  secondaryIgnition: GridCoord;
  snapshot: TickSnapshot;
  invariants: InvariantAuditResult;
} {
  if (session.disruptionApplied) {
    throw new Error(`Disruption already applied to mission ${session.missionId}`);
  }

  const effectiveConfig: WindShiftDisruptionConfig = {
    eventAtMinute: overrideConfig?.eventAtMinute ?? session.disruptionConfig.eventAtMinute,
    wind: {
      directionDeltaDeg: overrideConfig?.wind?.directionDeltaDeg ?? session.disruptionConfig.wind.directionDeltaDeg,
      speedMultiplier: overrideConfig?.wind?.speedMultiplier ?? session.disruptionConfig.wind.speedMultiplier,
    },
    failedUnitId: overrideConfig?.failedUnitId ?? session.disruptionConfig.failedUnitId,
    secondaryIgnition: overrideConfig?.secondaryIgnition
      ? { ...overrideConfig.secondaryIgnition }
      : { ...session.disruptionConfig.secondaryIgnition },
  };
  session.disruptionConfig = effectiveConfig;

  // Validate or resolve secondary ignition BEFORE mutating anything
  const resolvedSecondary = autoFindSecondary
    ? findValidSecondaryIgnition(dataset, session.internalState, effectiveConfig.secondaryIgnition, 8)
    : (() => {
        const res = validateSecondaryIgnition(dataset, session.internalState, effectiveConfig.secondaryIgnition, 8);
        if (!res.valid) throw new Error(res.reason);
        return { ...effectiveConfig.secondaryIgnition };
      })();

  // Capture exact pre-disruption checkpoint for fair A/B comparison fork
  const existingChk = session.checkpoints.find((c) => c.meta.tick === session.currentTick);
  const checkpoint = existingChk ?? createMissionCheckpoint(session);

  const preBaseline = captureInvariantBaseline(session.internalState);
  const applied = applyDisruptionPackageToInternal({
    dataset,
    internal: session.internalState,
    env: session.runtimeEnvironment,
    config: effectiveConfig,
    resolvedSecondary,
  });

  // Invariants checked with dt=0 because disruption must never move any unit or restore state
  const audit = verifyOperationalInvariants(preBaseline, session.internalState, 0);
  session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
  session.invariantBaseline = captureInvariantBaseline(session.internalState);

  session.disruptionApplied = true;
  session.failedUnitId = applied.failedUnitId;
  session.appliedSecondaryIgnition = resolvedSecondary;
  session.interventionHistory.push(...applied.interventions);
  session.phase = "DISRUPTED";
  session.updatedAt = new Date().toISOString();

  session.dynamicRiskLayer = computeDynamicRiskLayer(
    dataset,
    session.scenario,
    session.runtimeEnvironment,
    session.currentSimulatedMinutes,
    session.internalState.fireStates,
    session.internalState.intensities,
  );

  const snap = buildSnapshot(dataset, session.scenario, session.internalState);
  // Update current tick snapshot in place without resetting history or clock
  if (session.run.snapshots.length > 0 && session.run.snapshots[session.run.snapshots.length - 1].tick === snap.tick) {
    session.run.snapshots[session.run.snapshots.length - 1] = snap;
    session.run.summaries[session.run.summaries.length - 1] = snap.summary;
  } else {
    session.run.snapshots.push(snap);
    session.run.summaries.push(snap.summary);
  }
  session.run.latestSnapshot = snap;
  session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));
  session.run.updatedAt = session.updatedAt;

  return {
    checkpoint: checkpoint.meta,
    interventions: applied.interventions,
    failedUnitId: applied.failedUnitId,
    secondaryIgnition: resolvedSecondary,
    snapshot: snap,
    invariants: audit,
  };
}

export function executeMissionReplan(
  dataset: DatasetVersion,
  session: SimulationSession,
): {
  record: ReplanDecisionRecord;
  snapshot: TickSnapshot;
  changedUnitIds: string[];
  invariants: InvariantAuditResult;
} {
  const preBaseline = captureInvariantBaseline(session.internalState);
  const { record, changedUnitIds } = executeAdaptiveReplan({
    dataset,
    scenario: session.scenario,
    internal: session.internalState,
    missionId: session.missionId,
    runId: session.runId,
    allowRetargetMoving: true,
  });

  // Check zero teleport / zero failed-unit reuse / zero capacity restore during replanning (dt = 0)
  const audit = verifyOperationalInvariants(preBaseline, session.internalState, 0);
  session.lastInvariantAudit = mergeInvariantAudits(session.lastInvariantAudit, audit);
  session.invariantBaseline = captureInvariantBaseline(session.internalState);

  session.replanHistory.push(record);
  session.interventionHistory.push({
    interventionId: `INT-RPL-${record.replanId}`,
    kind: "AUTONOMOUS_REPLAN",
    tick: session.currentTick,
    simulatedMinutes: session.currentSimulatedMinutes,
    appliedAt: record.createdAt,
    detail: `${record.strategySelected} assigned ${record.assignmentsCreated.length} unit(s) in ${record.replanningTimeMs} ms (${record.reassignedUnitIds.length} retargeted)`,
    before: { strategy: record.previousStrategy },
    after: {
      strategy: record.strategySelected,
      replanningTimeMs: record.replanningTimeMs,
      objectiveScoreJ: record.objectiveScoreJ,
      reassignedUnitIds: record.reassignedUnitIds,
    },
  });

  session.phase = session.disruptionApplied ? "ADAPTED_RUNNING" : session.phase;
  session.updatedAt = new Date().toISOString();

  const snap = buildSnapshot(dataset, session.scenario, session.internalState);
  if (session.run.snapshots.length > 0 && session.run.snapshots[session.run.snapshots.length - 1].tick === snap.tick) {
    session.run.snapshots[session.run.snapshots.length - 1] = snap;
    session.run.summaries[session.run.summaries.length - 1] = snap.summary;
  }
  session.run.latestSnapshot = snap;
  session.run.assignments = session.internalState.assignments.map((a) => ({ ...a, target: { ...a.target } }));
  session.run.unitHistory = session.internalState.unitHistory.map((h) => ({ ...h, position: { ...h.position } }));
  session.run.updatedAt = session.updatedAt;

  return { record, snapshot: snap, changedUnitIds, invariants: audit };
}

function computeBranchEvaluationMetrics(params: {
  dataset: DatasetVersion;
  scenario: ScenarioConfig;
  runId: string;
  policyLabel: WindShiftEvaluationMetrics["policyLabel"];
  checkpointMeta: MissionCheckpointMeta;
  internal: SimulationStateInternal;
  summaries: TickSnapshotSummary[];
  replanHistory: ReplanDecisionRecord[];
  invariants: InvariantAuditResult;
  postDisruptionActiveMinByUnit: Map<string, number>;
  postDisruptionEligibleMinTotal: number;
  containedAfterDisruptionMin: number | null;
}): WindShiftEvaluationMetrics {
  const { checkpointMeta, internal, summaries, replanHistory, invariants } = params;
  const last = summaries[summaries.length - 1];
  const additionalBurnedHectares = Math.max(0, last.burnedHectares - checkpointMeta.burnedHectares);
  const additionalBurnedFromCheckpointPct =
    checkpointMeta.burnedHectares > 0
      ? round2((additionalBurnedHectares / checkpointMeta.burnedHectares) * 100)
      : 0;
  const totalResourceConsumed = round2(internal.totalResourceConsumed);
  const resourceConsumptionDelta = round2(Math.max(0, totalResourceConsumed - checkpointMeta.totalResourceConsumed));
  const totalTravelM = round2(last.totalTravelM);
  const totalAdditionalTravelM = round2(Math.max(0, totalTravelM - checkpointMeta.totalTravelM));

  let postActiveMin = 0;
  for (const val of params.postDisruptionActiveMinByUnit.values()) postActiveMin += val;
  const unitUtilisationPct =
    params.postDisruptionEligibleMinTotal > 0
      ? round2((postActiveMin / params.postDisruptionEligibleMinTotal) * 100)
      : 0;

  const fronts = classifyActiveFireFronts(params.dataset, internal, params.scenario);
  const totalFronts = fronts.length;
  const coveredFronts = fronts.filter((f) => f.assignedUnitIds.length > 0).length;
  const frontCoveragePct =
    totalFronts > 0
      ? round2((coveredFronts / totalFronts) * 100)
      : last.burningCells + last.ignitedCells === 0
        ? 100
        : 0;

  const totalReplanMs = round2(replanHistory.reduce((acc, r) => acc + r.replanningTimeMs, 0));
  const w = params.scenario.objectiveWeights;
  const containmentTerm =
    params.containedAfterDisruptionMin !== null
      ? params.containedAfterDisruptionMin / 10
      : Math.max(0, (last.simulatedMinutes - checkpointMeta.simulatedMinutes) / 10);
  const objectiveScoreJ = round2(
    w.wA * additionalBurnedHectares +
      w.wT * containmentTerm +
      w.wR * resourceConsumptionDelta +
      w.wD * totalAdditionalTravelM +
      w.wV * last.assetExposureScore,
  );

  return {
    runId: params.runId,
    policyLabel: params.policyLabel,
    checkpointTick: checkpointMeta.tick,
    checkpointMinutes: checkpointMeta.simulatedMinutes,
    finalTick: last.tick,
    finalSimulatedMinutes: last.simulatedMinutes,
    checkpointBurnedHectares: checkpointMeta.burnedHectares,
    finalBurnedHectares: last.burnedHectares,
    additionalBurnedHectares,
    additionalBurnedFromCheckpointPct,
    replanningLatencyMs: totalReplanMs,
    replanCount: replanHistory.length,
    resourceConsumptionDelta,
    totalResourceConsumed,
    totalAdditionalTravelM,
    totalTravelM,
    unitUtilisationPct,
    containedAfterDisruption: params.containedAfterDisruptionMin !== null,
    containmentTimeAfterDisruptionMin: params.containedAfterDisruptionMin,
    coveredFronts,
    totalFronts,
    frontCoveragePct,
    objectiveScoreJ,
    invariants,
  };
}

export function evaluateLiveMission(
  dataset: DatasetVersion,
  session: SimulationSession,
): WindShiftEvaluationMetrics {
  const chk = session.checkpoints[0]?.meta ?? {
    checkpointId: "CHK-INIT",
    missionId: session.missionId,
    runId: session.runId,
    tick: 0,
    simulatedMinutes: 0,
    stateHash: computeSimulationStateHash(session.internalState),
    rngState: session.internalState.rngController.getState(),
    environment: cloneRuntimeEnvironment(session.runtimeEnvironment),
    capturedAt: session.createdAt,
    burnedHectares: session.run.summaries[0]?.burnedHectares ?? 0,
    burnedCellCount: session.run.summaries[0]?.burnedCells ?? 0,
    totalResourceConsumed: 0,
    totalTravelM: 0,
    unitCount: session.internalState.units.length,
    activeUnitCount: session.internalState.units.filter((u) => !u.failed).length,
  };

  const postTicks = Math.max(1, session.currentTick - chk.tick);
  const survivingCount = session.internalState.units.filter((u) => !u.failed).length;
  const postActiveMap = new Map<string, number>();
  const chkUnits = session.checkpoints[0]?.internalState.units ?? [];
  for (const u of session.internalState.units) {
    if (u.failed) continue;
    const prev = chkUnits.find((c) => c.unitId === u.unitId)?.activeMinutes ?? 0;
    postActiveMap.set(u.unitId, Math.max(0, u.activeMinutes - prev));
  }

  const last = session.run.summaries[session.run.summaries.length - 1];
  const containedAfter =
    last.burningCells + last.ignitedCells === 0 && session.currentTick > chk.tick
      ? session.currentSimulatedMinutes - chk.simulatedMinutes
      : null;

  return computeBranchEvaluationMetrics({
    dataset,
    scenario: session.scenario,
    runId: session.runId,
    policyLabel: "LIVE_MISSION",
    checkpointMeta: chk,
    internal: session.internalState,
    summaries: session.run.summaries,
    replanHistory: session.replanHistory,
    invariants: session.lastInvariantAudit,
    postDisruptionActiveMinByUnit: postActiveMap,
    postDisruptionEligibleMinTotal: Math.max(1, survivingCount * postTicks * TICK_MINUTES),
    containedAfterDisruptionMin: containedAfter,
  });
}

function runForkedBranch(params: {
  dataset: DatasetVersion;
  scenario: ScenarioConfig;
  missionId: string;
  checkpoint: MissionCheckpointInternal;
  disruptionConfig: WindShiftDisruptionConfig;
  resolvedSecondary: GridCoord;
  totalTicks: number;
  adaptive: boolean;
}): WindShiftBranchSummary {
  const { dataset, scenario, missionId, checkpoint, disruptionConfig, resolvedSecondary, totalTicks, adaptive } =
    params;

  const branchId: WindShiftBranchSummary["branchId"] = adaptive ? "DYNAMIC_ADAPTED" : "ORIGINAL_STATIC";
  const branchRunId = `${checkpoint.meta.runId}-${adaptive ? "ADAPTED" : "STATIC"}`;

  // Clone EXACT engine state + PRNG integer state + runtime environment from checkpoint
  const internal = cloneSimulationState(checkpoint.internalState);
  const env = cloneRuntimeEnvironment(checkpoint.runtimeEnvironment);
  internal.runtimeEnvironment = env;

  const initialBranchHash = computeSimulationStateHash(internal);
  const initialRngState = internal.rngController.getState();

  let baseline = captureInvariantBaseline(internal);
  let audit = emptyAudit();

  // Apply IDENTICAL disruption package to BOTH branches
  const applied = applyDisruptionPackageToInternal({
    dataset,
    internal,
    env,
    config: disruptionConfig,
    resolvedSecondary,
  });
  audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
  baseline = captureInvariantBaseline(internal);

  const replanHistory: ReplanDecisionRecord[] = [];
  const startActiveByUnit = new Map<string, number>();
  for (const u of internal.units) startActiveByUnit.set(u.unitId, u.activeMinutes);

  if (adaptive) {
    const { record } = executeAdaptiveReplan({
      dataset,
      scenario,
      internal,
      missionId,
      runId: branchRunId,
      allowRetargetMoving: true,
    });
    audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
    baseline = captureInvariantBaseline(internal);
    replanHistory.push(record);
  }

  const summaries: TickSnapshotSummary[] = [buildSnapshot(dataset, scenario, internal).summary];
  let eligibleUnitMinTotal = 0;
  let containedAfterDisruptionMin: number | null = null;
  const remainingTicks = Math.max(0, totalTicks - checkpoint.meta.tick);

  for (let t = 0; t < remainingTicks; t++) {
    // Track operational denominator excluding permanently failed units
    const nonFailed = internal.units.filter((u) => !u.failed).length;
    eligibleUnitMinTotal += nonFailed * TICK_MINUTES;

    const snap = stepSimulationTick(dataset, scenario, internal);
    audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, TICK_MINUTES));
    baseline = captureInvariantBaseline(internal);
    summaries.push(snap.summary);

    if (
      containedAfterDisruptionMin === null &&
      snap.summary.burningCells + snap.summary.ignitedCells === 0
    ) {
      containedAfterDisruptionMin = internal.simulatedMinutes - checkpoint.meta.simulatedMinutes;
    }

    // Periodic autonomous reassessment: only retarget moving units if an active front is uncovered
    if (adaptive && (t + 1) % 2 === 0 && snap.summary.burningCells + snap.summary.ignitedCells > 0) {
      const currentFronts = classifyActiveFireFronts(dataset, internal, scenario);
      const hasUncovered = currentFronts.some((f) => f.assignedUnitIds.length === 0);
      const { record } = executeAdaptiveReplan({
        dataset,
        scenario,
        internal,
        missionId,
        runId: branchRunId,
        allowRetargetMoving: hasUncovered,
      });
      audit = mergeInvariantAudits(audit, verifyOperationalInvariants(baseline, internal, 0));
      baseline = captureInvariantBaseline(internal);
      if (record.assignmentsCreated.length > 0) {
        replanHistory.push(record);
      }
    }
  }

  const postActiveByUnit = new Map<string, number>();
  for (const u of internal.units) {
    if (u.failed) continue;
    postActiveByUnit.set(u.unitId, Math.max(0, u.activeMinutes - (startActiveByUnit.get(u.unitId) ?? 0)));
  }

  const finalSnapshot = buildSnapshot(dataset, scenario, internal);
  const metrics = computeBranchEvaluationMetrics({
    dataset,
    scenario,
    runId: branchRunId,
    policyLabel: branchId,
    checkpointMeta: checkpoint.meta,
    internal,
    summaries,
    replanHistory,
    invariants: audit,
    postDisruptionActiveMinByUnit: postActiveByUnit,
    postDisruptionEligibleMinTotal: Math.max(1, eligibleUnitMinTotal),
    containedAfterDisruptionMin,
  });

  return {
    branchId,
    label: adaptive ? "Dynamic Adapted Strategy (Multi-Front L3)" : `Original Static Strategy (${scenario.strategyId})`,
    strategyUsed: adaptive ? "MULTI_FRONT_ADAPTIVE" : scenario.strategyId,
    initialBranchHash,
    initialRngState,
    disruptionHash: applied.disruptionHash,
    metrics,
    summaries,
    replanHistory,
    finalSnapshot,
  };
}

export function runFairWindShiftComparison(
  dataset: DatasetVersion,
  session: SimulationSession,
  checkpointTick?: number,
): WindShiftComparisonResult {
  const checkpoint =
    (checkpointTick !== undefined
      ? session.checkpoints.find((c) => c.meta.tick === checkpointTick)
      : session.checkpoints[0]) ??
    createMissionCheckpoint(session);

  // Resolve secondary ignition once against the checkpoint so BOTH branches get the exact same cell
  const resolvedSecondary = session.appliedSecondaryIgnition
    ? session.appliedSecondaryIgnition
    : findValidSecondaryIgnition(dataset, checkpoint.internalState, session.disruptionConfig.secondaryIgnition, 8);

  const baselineBranch = runForkedBranch({
    dataset,
    scenario: session.scenario,
    missionId: session.missionId,
    checkpoint,
    disruptionConfig: session.disruptionConfig,
    resolvedSecondary,
    totalTicks: session.totalTicks,
    adaptive: false,
  });

  const adaptiveBranch = runForkedBranch({
    dataset,
    scenario: session.scenario,
    missionId: session.missionId,
    checkpoint,
    disruptionConfig: session.disruptionConfig,
    resolvedSecondary,
    totalTicks: session.totalTicks,
    adaptive: true,
  });

  const fairnessVerified =
    baselineBranch.initialBranchHash === adaptiveBranch.initialBranchHash &&
    baselineBranch.initialBranchHash === checkpoint.meta.stateHash &&
    baselineBranch.initialRngState === adaptiveBranch.initialRngState &&
    baselineBranch.disruptionHash === adaptiveBranch.disruptionHash &&
    baselineBranch.metrics.invariants.passed &&
    adaptiveBranch.metrics.invariants.passed;

  const baseAdd = baselineBranch.metrics.additionalBurnedHectares;
  const adaptAdd = adaptiveBranch.metrics.additionalBurnedHectares;
  const deltaBurnedHaSaved = round2(baseAdd - adaptAdd);
  const deltaBurnedPct = baseAdd > 0 ? round2(((baseAdd - adaptAdd) / baseAdd) * 100) : null;

  const result: WindShiftComparisonResult = {
    comparisonId: `WCMP-${session.missionId.slice(-6)}-${Date.now().toString(36).toUpperCase()}`,
    missionId: session.missionId,
    checkpointId: checkpoint.meta.checkpointId,
    checkpointTick: checkpoint.meta.tick,
    checkpointMinutes: checkpoint.meta.simulatedMinutes,
    checkpointHash: checkpoint.meta.stateHash,
    checkpointRngState: checkpoint.meta.rngState,
    disruption: {
      ...session.disruptionConfig,
      secondaryIgnition: { ...resolvedSecondary },
    },
    baselineBranch,
    adaptiveBranch,
    deltaBurnedHaSaved,
    deltaBurnedPct,
    deltaTravelM: round2(adaptiveBranch.metrics.totalAdditionalTravelM - baselineBranch.metrics.totalAdditionalTravelM),
    deltaResourceConsumed: round2(
      adaptiveBranch.metrics.resourceConsumptionDelta - baselineBranch.metrics.resourceConsumptionDelta,
    ),
    deltaObjectiveJ: round2(adaptiveBranch.metrics.objectiveScoreJ - baselineBranch.metrics.objectiveScoreJ),
    fairnessVerified,
    methodologyNote:
      "Both branches forked from the identical pre-disruption checkpoint (exact grid arrays, unit states/positions/capacities/cooldowns, runtime environment, and Mulberry32 PRNG integer state) and received the identical disruption package (same wind reversal, speed multiplier, failed unit, and secondary ignition). Only the containment policy differs.",
    createdAt: new Date().toISOString(),
  };

  session.comparison = result;
  session.updatedAt = new Date().toISOString();
  return result;
}

export function serializeMissionState(
  dataset: DatasetVersion,
  session: SimulationSession,
): WindShiftMissionState {
  const activeFronts = classifyActiveFireFronts(dataset, session.internalState, session.scenario).map(
    ({ cells: _cells, ...meta }) => meta,
  );
  const { snapshots, ...runRest } = session.run;
  const evaluation = evaluateLiveMission(dataset, session);
  return {
    missionId: session.missionId,
    runId: session.runId,
    title: session.title,
    phase: session.phase,
    status: session.status,
    currentTick: session.currentTick,
    totalTicks: session.totalTicks,
    currentSimulatedMinutes: session.currentSimulatedMinutes,
    disruptionAtTick: Math.round(session.disruptionConfig.eventAtMinute / TICK_MINUTES),
    disruptionAtMinute: session.disruptionConfig.eventAtMinute,
    disruptionApplied: session.disruptionApplied,
    disruptionConfig: {
      ...session.disruptionConfig,
      wind: { ...session.disruptionConfig.wind },
      secondaryIgnition: { ...session.disruptionConfig.secondaryIgnition },
    },
    appliedSecondaryIgnition: session.appliedSecondaryIgnition
      ? { ...session.appliedSecondaryIgnition }
      : null,
    failedUnitId: session.failedUnitId,
    runtimeEnvironment: cloneRuntimeEnvironment(session.runtimeEnvironment),
    immutableScenarioWeather: { ...session.scenario.weather },
    checkpoint: session.checkpoints[0]?.meta ?? null,
    interventionHistory: session.interventionHistory.map((i) => ({ ...i })),
    replanHistory: session.replanHistory.map((r) => ({ ...r })),
    activeFronts,
    dynamicRiskSummary: summarizeRiskLayer(session.dynamicRiskLayer),
    evaluation,
    comparison: session.comparison,
    invariants: session.lastInvariantAudit,
    run: {
      ...runRest,
      snapshotCount: snapshots.length,
    },
    latestSnapshot: session.run.latestSnapshot,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    disclaimer: DECISION_SUPPORT_DISCLAIMER,
  };
}
