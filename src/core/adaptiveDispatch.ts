// Autonomous Multi-Front Resource Allocation & Dynamic Strategy Supervisor.
// Pure deterministic optimization over surviving operational units using A* routing
// strictly from each unit's exact current position. Never creates units or restores capacity.

import {
  AssignmentRecord,
  DatasetVersion,
  DispatchStrategyId,
  FireFrontCluster,
  FireUnit,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  ReplanDecisionRecord,
  ResourceDeficitReport,
  ScenarioConfig,
  TOTAL_CELLS,
  UnitState,
} from "./contracts";
import {
  FIRE_STATE_TO_CODE,
  SimulationStateInternal,
  getEffectiveWindFromEnv,
  solveMinimumCostMatching,
  transitionUnitState,
} from "./physics";
import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";
import { NEIGHBOURS_8, RouteResult, findRouteAStar } from "./routing";

const FRONT_LABELS = [
  "Division Alpha (Primary)",
  "Division Bravo (Secondary)",
  "Division Charlie",
  "Division Delta",
  "Division Echo",
  "Division Foxtrot",
];

/**
 * Connected-component clustering over active IGNITED/BURNING cells (within Chebyshev radius 2)
 * so physically separated ignitions become distinct tactical fronts.
 */
export function classifyActiveFireFronts(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  scenario: ScenarioConfig,
): FireFrontCluster[] {
  const visited = new Uint8Array(TOTAL_CELLS);
  const rawClusters: Array<{
    cells: GridCoord[];
    activeFrontCells: GridCoord[];
    peakI: number;
    sumI: number;
    assetScore: number;
    spreadScore: number;
  }> = [];

  const env = internal.runtimeEnvironment;
  const wind = env ? getEffectiveWindFromEnv(env, internal.simulatedMinutes) : null;
  const windToRad = wind ? (wind.toDeg * Math.PI) / 180 : 0;
  const wdr = -Math.cos(windToRad);
  const wdc = Math.sin(windToRad);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const startIdx = cellIndex(r, c);
      if (visited[startIdx]) continue;
      const fs = internal.fireStates[startIdx];
      if (fs !== FIRE_STATE_TO_CODE.IGNITED && fs !== FIRE_STATE_TO_CODE.BURNING) continue;

      const queue: number[] = [startIdx];
      visited[startIdx] = 1;
      const cells: GridCoord[] = [];
      const activeFrontCells: GridCoord[] = [];
      let peakI = 0;
      let sumI = 0;
      let spreadScore = 0;
      let assetScore = 0;

      while (queue.length > 0) {
        const curr = queue.pop()!;
        const cr = Math.floor(curr / GRID_WIDTH);
        const cc = curr % GRID_WIDTH;
        const inten = internal.intensities[curr];
        cells.push({ row: cr, col: cc });
        peakI = Math.max(peakI, inten);
        sumI += inten;

        let unburnedNbrs = 0;
        let downwindUnburned = 0;
        for (const n of NEIGHBOURS_8) {
          const nr = cr + n.dr;
          const nc = cc + n.dc;
          if (!inBounds(nr, nc)) continue;
          const nIdx = cellIndex(nr, nc);
          if (internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.UNBURNED && dataset.burnableMask[nIdx] === 1) {
            unburnedNbrs++;
            if (wind) {
              const len = Math.hypot(n.dr, n.dc) || 1;
              const align = (n.dr * wdr + n.dc * wdc) / len;
              if (align > 0.25) downwindUnburned += align;
            }
          }
        }
        if (unburnedNbrs > 0) {
          activeFrontCells.push({ row: cr, col: cc });
          spreadScore += unburnedNbrs * 0.4 + downwindUnburned * (wind ? wind.speedMps / 6 : 1);
        }

        for (const a of dataset.assets) {
          const dist = Math.hypot(a.row - cr, a.col - cc);
          if (dist < 22) {
            const localExp = a.priorityWeight * (1 - dist / 22);
            if (localExp > assetScore) assetScore = localExp;
          }
        }

        // Merge cells within Chebyshev radius 2 (same heuristic as dispatch.ts clusters)
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (!inBounds(nr, nc)) continue;
            const nIdx = cellIndex(nr, nc);
            if (
              !visited[nIdx] &&
              (internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.IGNITED ||
                internal.fireStates[nIdx] === FIRE_STATE_TO_CODE.BURNING)
            ) {
              visited[nIdx] = 1;
              queue.push(nIdx);
            }
          }
        }
      }

      rawClusters.push({
        cells,
        activeFrontCells,
        peakI,
        sumI,
        assetScore: round3(assetScore),
        spreadScore: round3(spreadScore),
      });
    }
  }

  const survivingUnits = internal.units.filter((u) => !u.failed && u.remainingCapacity > 0.5).length;

  const scored = rawClusters
    .map((cl) => {
      const sumR = cl.cells.reduce((acc, p) => acc + p.row, 0);
      const sumC = cl.cells.reduce((acc, p) => acc + p.col, 0);
      const centroid: GridCoord = {
        row: Math.round(sumR / cl.cells.length),
        col: Math.round(sumC / cl.cells.length),
      };
      const avgI = Math.round(cl.sumI / cl.cells.length);
      const wV = Math.max(0.5, scenario.objectiveWeights.wV);
      // Initial-attack containment leverage: small young fronts (spot fires) can be snuffed in 1 pass before blowing up
      const nascentSpotBonus = cl.cells.length <= 4 ? 14 : cl.cells.length <= 8 ? 5 : 0;
      const priorityScore = round2(
        nascentSpotBonus +
          clamp(cl.peakI / 500, 0.2, 8) * 1.4 +
          cl.activeFrontCells.length * 0.45 +
          cl.spreadScore * 0.65 +
          cl.assetScore * wV * 1.8,
      );
      // Demand scales with active front cells + intensity (bounded for realism)
      const requiredUnits = Math.max(
        1,
        Math.min(Math.max(2, survivingUnits), Math.ceil(cl.activeFrontCells.length / 4) + (cl.peakI > 2000 ? 1 : 0)),
      );
      return {
        cl,
        centroid,
        avgI,
        priorityScore,
        requiredUnits,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 6);

  return scored.map((item, idx) => {
    const frontId = `FRONT-${String(idx + 1).padStart(2, "0")}`;
    const assignedUnitIds = internal.units
      .filter(
        (u) =>
          !u.failed &&
          u.state !== UnitState.UNAVAILABLE &&
          u.frontId === frontId &&
          (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
      )
      .map((u) => u.unitId);

    return {
      frontId,
      label: FRONT_LABELS[idx] ?? `Division ${idx + 1}`,
      cellCount: item.cl.cells.length,
      activeFrontCells: item.cl.activeFrontCells.length,
      centroid: item.centroid,
      peakIntensityKwM: Math.round(item.cl.peakI),
      avgIntensityKwM: item.avgI,
      spreadPotentialScore: item.cl.spreadScore,
      assetExposureScore: item.cl.assetScore,
      priorityScore: item.priorityScore,
      assignedUnitIds,
      requiredUnits: item.requiredUnits,
      deficitUnits: Math.max(0, item.requiredUnits - assignedUnitIds.length),
      cells: item.cl.activeFrontCells.length > 0 ? item.cl.activeFrontCells : item.cl.cells,
    };
  });
}

function selectTargetAnchorsForFront(
  dataset: DatasetVersion,
  internal: SimulationStateInternal,
  front: FireFrontCluster,
  maxTargets: number,
): Array<{ coord: GridCoord; frontId: string; frontPriority: number; urgency: number }> {
  const env = internal.runtimeEnvironment;
  const wind = env ? getEffectiveWindFromEnv(env, internal.simulatedMinutes) : null;
  const windToRad = wind ? (wind.toDeg * Math.PI) / 180 : 0;
  const wdr = -Math.cos(windToRad);
  const wdc = Math.sin(windToRad);

  const scoredCells = front.cells.map((coord) => {
    const idx = cellIndex(coord.row, coord.col);
    const inten = internal.intensities[idx];
    let assetProx = 0;
    for (const a of dataset.assets) {
      const dist = Math.hypot(a.row - coord.row, a.col - coord.col);
      if (dist < 22) assetProx = Math.max(assetProx, a.priorityWeight * (1 - dist / 22));
    }
    let windAlignBonus = 0;
    if (wind) {
      const dr = coord.row - front.centroid.row;
      const dc = coord.col - front.centroid.col;
      const d = Math.hypot(dr, dc);
      if (d > 0.1) windAlignBonus = Math.max(0, (dr * wdr + dc * wdc) / d) * 2.4;
    }
    const urgency = round3(
      front.priorityScore * 0.35 + (inten / 1200) * 1.1 + assetProx * 3.2 + windAlignBonus,
    );
    return { coord, frontId: front.frontId, frontPriority: front.priorityScore, urgency };
  });

  scoredCells.sort((a, b) => b.urgency - a.urgency);
  const picked: typeof scoredCells = [];
  for (const cand of scoredCells) {
    const tooClose = picked.some(
      (p) => Math.hypot(p.coord.row - cand.coord.row, p.coord.col - cand.coord.col) < 2.2,
    );
    if (!tooClose || picked.length === 0) picked.push(cand);
    if (picked.length >= maxTargets) break;
  }
  return picked;
}

export function isUnitEligibleForReplan(unit: FireUnit): { eligible: boolean; reason: string } {
  if (unit.failed) {
    return { eligible: false, reason: "Permanently failed unit (hard lockout)" };
  }
  if (unit.state === UnitState.UNAVAILABLE) {
    return { eligible: false, reason: "Unit state is UNAVAILABLE" };
  }
  if (unit.remainingCapacity <= 0.5) {
    return { eligible: false, reason: "Remaining capacity depleted" };
  }
  if (unit.state === UnitState.COOLDOWN || unit.cooldownRemainingMin > 0) {
    return {
      eligible: false,
      reason: `Cooldown active (${unit.cooldownRemainingMin} min remaining)`,
    };
  }
  if (unit.state === UnitState.SUPPRESSING) {
    return { eligible: false, reason: "Completing active suppression pass" };
  }
  return { eligible: true, reason: "Eligible surviving operational unit" };
}

interface CandidatePlan {
  strategyLabel: DispatchStrategyId | "MULTI_FRONT_ADAPTIVE";
  assignments: Array<{
    unit: FireUnit;
    target: GridCoord;
    frontId: string;
    urgency: number;
    routeRes: RouteResult;
    costScore: number;
  }>;
  objectiveScoreJ: number;
  coveredFrontIds: Set<string>;
}

function buildResourceDeficits(
  internal: SimulationStateInternal,
  fronts: FireFrontCluster[],
): ResourceDeficitReport {
  const surviving = internal.units.filter((u) => !u.failed && u.remainingCapacity > 0.5);
  const eligible = surviving.filter((u) => isUnitEligibleForReplan(u).eligible);
  const failedUnits = internal.units.filter((u) => u.failed).length;
  const cooldownUnits = surviving.filter((u) => u.state === UnitState.COOLDOWN || u.cooldownRemainingMin > 0).length;
  const suppressingUnits = surviving.filter((u) => u.state === UnitState.SUPPRESSING).length;
  const totalRemainingCapacity = round2(surviving.reduce((acc, u) => acc + u.remainingCapacity, 0));

  const uncoveredFrontIds = fronts.filter((f) => f.assignedUnitIds.length === 0).map((f) => f.frontId);
  const unmetFrontDemandUnits = fronts.reduce((acc, f) => acc + f.deficitUnits, 0);

  const summary =
    uncoveredFrontIds.length > 0
      ? `Surviving fleet (${surviving.length}/${internal.units.length}, ${totalRemainingCapacity} cap left) leaves ${uncoveredFrontIds.join(", ")} without immediate coverage. Unmet demand: ${unmetFrontDemandUnits} unit(s). No extra units created.`
      : unmetFrontDemandUnits > 0
        ? `All ${fronts.length} active front(s) covered by surviving roster (${surviving.length}/${internal.units.length}, ${totalRemainingCapacity} cap left), but total demand exceeds capacity by ${unmetFrontDemandUnits} unit(s).`
        : `All ${fronts.length} active front(s) adequately covered using ${surviving.length} surviving unit(s) (${totalRemainingCapacity} cap remaining).`;

  return {
    totalSurvivingUnits: surviving.length,
    eligibleUnitsNow: eligible.length,
    failedUnits,
    cooldownUnits,
    suppressingUnits,
    totalRemainingCapacity,
    unmetFrontDemandUnits,
    uncoveredFrontIds,
    summary,
  };
}

/**
 * Compute and apply deterministic multi-front autonomous reallocation directly onto `internal`.
 * Evaluates candidate strategies (`PRIORITY_WEIGHTED_L2`, `OPTIMISED_L3`, `MULTI_FRONT_ADAPTIVE`)
 * using the weighted objective J and applies the lowest-J feasible plan starting from each unit's
 * exact current coordinates (`unit.position`). Never introduces new units or touches failed/cooldown units.
 */
export function executeAdaptiveReplan(params: {
  dataset: DatasetVersion;
  scenario: ScenarioConfig;
  internal: SimulationStateInternal;
  missionId: string;
  runId: string;
  allowRetargetMoving?: boolean;
}): {
  record: ReplanDecisionRecord;
  fronts: FireFrontCluster[];
  changedUnitIds: string[];
} {
  const startWall = typeof performance !== "undefined" ? performance.now() : Date.now();
  const { dataset, scenario, internal, missionId, runId } = params;
  const allowRetargetMoving = params.allowRetargetMoving ?? true;
  const fronts = classifyActiveFireFronts(dataset, internal, scenario);
  const skippedUnitIds: Array<{ unitId: string; reason: string }> = [];
  const eligibleUnits: FireUnit[] = [];

  for (const unit of internal.units) {
    const check = isUnitEligibleForReplan(unit);
    if (!check.eligible) {
      skippedUnitIds.push({ unitId: unit.unitId, reason: check.reason });
      continue;
    }
    if (!allowRetargetMoving && (unit.state === UnitState.ASSIGNED || unit.state === UnitState.MOVING)) {
      skippedUnitIds.push({ unitId: unit.unitId, reason: "Committed en route (anti-thrash hysteresis)" });
      continue;
    }
    // Avoid pulling a moving unit that is already <= 2 steps from arrival unless a front has 0 units
    if (
      unit.state === UnitState.MOVING &&
      unit.route.length > 0 &&
      unit.route.length - unit.routeIndex <= 3 &&
      fronts.every((f) => f.assignedUnitIds.length > 0)
    ) {
      skippedUnitIds.push({ unitId: unit.unitId, reason: "Near arrival on covered front (completing intercept)" });
      continue;
    }
    eligibleUnits.push(unit);
  }

  const avoidBurningSet = new Set<number>();
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) avoidBurningSet.add(i);
  }

  // Keep target pool compact & balanced across fronts for sub-50ms deterministic optimization
  const targetPool: Array<{ coord: GridCoord; frontId: string; frontPriority: number; urgency: number }> = [];
  if (fronts.length > 0) {
    const perFrontQuota = fronts.length === 1 ? Math.min(6, Math.max(2, eligibleUnits.length)) : Math.max(1, Math.min(3, Math.ceil((eligibleUnits.length + 1) / fronts.length)));
    for (const front of fronts) {
      const anchors = selectTargetAnchorsForFront(dataset, internal, front, perFrontQuota);
      targetPool.push(...anchors);
    }
    // Guarantee slot count >= min(eligibleUnits.length, max useful targets) by expanding primary front if needed
    if (targetPool.length < eligibleUnits.length && fronts[0]) {
      const existingKeys = new Set(targetPool.map((t) => `${t.coord.row},${t.coord.col}`));
      for (const front of fronts) {
        for (const c of front.cells) {
          const k = `${c.row},${c.col}`;
          if (existingKeys.has(k)) continue;
          const tooClose = targetPool.some((t) => Math.hypot(t.coord.row - c.row, t.coord.col - c.col) < 1.5);
          if (!tooClose) {
            existingKeys.add(k);
            targetPool.push({
              coord: c,
              frontId: front.frontId,
              frontPriority: front.priorityScore,
              urgency: round3(front.priorityScore * 0.35 + internal.intensities[cellIndex(c.row, c.col)] / 1200),
            });
          }
          if (targetPool.length >= Math.min(8, eligibleUnits.length)) break;
        }
        if (targetPool.length >= Math.min(8, eligibleUnits.length)) break;
      }
    }
  }

  const trimmedTargets = targetPool.slice(0, Math.min(10, Math.max(eligibleUnits.length, fronts.length)));

  // Precompute A* routes strictly from each eligible unit's exact current position (single pass)
  const routeCache = new Map<string, RouteResult>();
  for (let ui = 0; ui < eligibleUnits.length; ui++) {
    const u = eligibleUnits[ui];
    for (let ti = 0; ti < trimmedTargets.length; ti++) {
      const t = trimmedTargets[ti];
      const route = findRouteAStar(dataset, u.position, t.coord, u.movementProfile, avoidBurningSet);
      routeCache.set(`${ui}:${ti}`, route);
    }
  }

  const w = scenario.objectiveWeights;

    const evaluateCandidate = (
    strategyLabel: CandidatePlan["strategyLabel"],
    enforceFrontBalance: boolean,
    greedyMode: boolean,
  ): CandidatePlan => {
    const costMatrix: number[][] = [];
    for (let ui = 0; ui < eligibleUnits.length; ui++) {
      const u = eligibleUnits[ui];
      const row: number[] = [];
      for (let ti = 0; ti < trimmedTargets.length; ti++) {
        const t = trimmedTargets[ti];
        const routeRes = routeCache.get(`${ui}:${ti}`)!;
        if (!routeRes.reachable) {
          row.push(Infinity);
          continue;
        }
        const etaMin = routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin);
        const suppFit = u.suppressionRate * 14;
        // Switching penalty stays modest so moving units pivot promptly onto newly active wind-shifted fronts
        const switchingPenalty =
          u.state === UnitState.MOVING &&
          u.targetCoord &&
          (Math.abs(u.targetCoord.row - t.coord.row) > 2 || Math.abs(u.targetCoord.col - t.coord.col) > 2)
            ? 2.5
            : 0;
        if (greedyMode) {
          row.push(etaMin * 3.4 + routeRes.distanceM * 0.008 - t.urgency * 14 + switchingPenalty);
        } else {
          // Strongly favor fast ETA + active wind-shifted head-fire leverage (avoid obsolete flanks)
          const frontBonus = enforceFrontBalance ? t.frontPriority * 3.0 : 0;
          row.push(etaMin * (3.6 + w.wT * 1.4) + routeRes.distanceM * (0.004 + w.wD * 0.35) + routeRes.weightedCost * 0.005 - t.urgency * (14 + w.wV * 1.5) - suppFit - frontBonus + switchingPenalty);
        }
      }
      costMatrix.push(row);
    }

    let matching: number[] = new Array(eligibleUnits.length).fill(-1);

    if (enforceFrontBalance && fronts.length >= 2 && eligibleUnits.length >= 2) {
      // Phase A: guarantee at least 1 lowest-cost surviving unit per active front (ordered by front priority)
      const usedUnits = new Set<number>();
      const usedTargets = new Set<number>();
      for (const front of fronts) {
        let bestU = -1;
        let bestT = -1;
        let bestC = Infinity;
        for (let ti = 0; ti < trimmedTargets.length; ti++) {
          if (trimmedTargets[ti].frontId !== front.frontId || usedTargets.has(ti)) continue;
          for (let ui = 0; ui < eligibleUnits.length; ui++) {
            if (usedUnits.has(ui)) continue;
            const c = costMatrix[ui][ti];
            if (c < bestC) {
              bestC = c;
              bestU = ui;
              bestT = ti;
            }
          }
        }
        if (bestU !== -1 && bestT !== -1) {
          matching[bestU] = bestT;
          usedUnits.add(bestU);
          usedTargets.add(bestT);
        }
      }

      // Phase B: optimal matching for remaining eligible units across remaining targets
      const remUnits = eligibleUnits.map((_, i) => i).filter((i) => !usedUnits.has(i));
      const remTargets = trimmedTargets.map((_, i) => i).filter((i) => !usedTargets.has(i));
      if (remUnits.length > 0 && remTargets.length > 0) {
        const subMatrix = remUnits.map((ui) => remTargets.map((ti) => costMatrix[ui][ti]));
        const subMatch = solveMinimumCostMatching(subMatrix);
        subMatch.forEach((subTi, idx) => {
          if (subTi !== -1) {
            matching[remUnits[idx]] = remTargets[subTi];
          }
        });
      }
    } else if (greedyMode) {
      const usedTargets = new Set<number>();
      for (let ui = 0; ui < eligibleUnits.length; ui++) {
        let bestT = -1;
        let bestC = Infinity;
        for (let ti = 0; ti < trimmedTargets.length; ti++) {
          if (usedTargets.has(ti)) continue;
          if (costMatrix[ui][ti] < bestC) {
            bestC = costMatrix[ui][ti];
            bestT = ti;
          }
        }
        if (bestT !== -1) {
          usedTargets.add(bestT);
          matching[ui] = bestT;
        }
      }
    } else {
      matching = solveMinimumCostMatching(costMatrix);
    }

    const assignments: CandidatePlan["assignments"] = [];
    const coveredFrontIds = new Set<string>();
    let totalEta = 0;
    let totalDist = 0;
    let totalSuppRate = 0;
    let totalAssetRisk = 0;

    for (let ui = 0; ui < eligibleUnits.length; ui++) {
      const ti = matching[ui];
      if (ti === -1 || ti === undefined) continue;
      const routeRes = routeCache.get(`${ui}:${ti}`)!;
      if (!routeRes.reachable) continue;
      const u = eligibleUnits[ui];
      const t = trimmedTargets[ti];
      const eta = routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin);
      assignments.push({
        unit: u,
        target: t.coord,
        frontId: t.frontId,
        urgency: t.urgency,
        routeRes,
        costScore: round2(costMatrix[ui][ti]),
      });
      coveredFrontIds.add(t.frontId);
      totalEta += eta;
      totalDist += routeRes.distanceM;
      totalSuppRate += u.suppressionRate;
    }

    // Account for uncovered fronts via steep exposure penalty in J
    for (const f of fronts) {
      if (!coveredFrontIds.has(f.frontId)) {
        totalAssetRisk += f.priorityScore * 2.5 + f.assetExposureScore * 4.0;
      }
    }

    const estBurnedPenalty = Math.max(0, fronts.reduce((acc, f) => acc + f.activeFrontCells, 0) * 1.4 - totalSuppRate * 3.5);
    const estResource = assignments.reduce((acc, a) => acc + Math.min(a.unit.remainingCapacity, a.unit.suppressionRate * 16), 0);
    const objectiveScoreJ = round2(
      w.wA * estBurnedPenalty +
        w.wT * (totalEta / Math.max(1, assignments.length) / 10) +
        w.wR * estResource +
        w.wD * totalDist +
        w.wV * totalAssetRisk,
    );

    return { strategyLabel, assignments, objectiveScoreJ, coveredFrontIds };
  };

  let bestPlan: CandidatePlan;
  if (eligibleUnits.length === 0 || trimmedTargets.length === 0) {
    bestPlan = {
      strategyLabel: "MULTI_FRONT_ADAPTIVE",
      assignments: [],
      objectiveScoreJ: 0,
      coveredFrontIds: new Set(),
    };
  } else {
    const candidates: CandidatePlan[] = [
      evaluateCandidate("PRIORITY_WEIGHTED_L2", false, true),
      evaluateCandidate("OPTIMISED_L3", false, false),
      evaluateCandidate("MULTI_FRONT_ADAPTIVE", true, false),
    ];
    candidates.sort((a, b) => a.objectiveScoreJ - b.objectiveScoreJ);
    bestPlan = candidates[0];
  }

  // Apply chosen assignments strictly from each unit's exact current coordinates
  const assignmentsCreated: AssignmentRecord[] = [];
  const reassignedUnitIds: string[] = [];
  const changedUnitIds: string[] = [];

  // Keep track of units already suppressing on a front before clearing stale frontIds for eligible units
  for (const u of eligibleUnits) {
    u.frontId = null;
  }

  for (const item of bestPlan.assignments) {
    const u = item.unit;
    const sameTarget =
      u.targetCoord !== null &&
      u.targetCoord.row === item.target.row &&
      u.targetCoord.col === item.target.col &&
      u.state === UnitState.MOVING;

    const hadPriorTarget = u.targetCoord !== null && (u.targetCoord.row !== item.target.row || u.targetCoord.col !== item.target.col);
    const etaMin = round2(item.routeRes.distanceM / Math.max(10, u.movementSpeedMPerMin));
    const strategyTag: DispatchStrategyId =
      bestPlan.strategyLabel === "MULTI_FRONT_ADAPTIVE" ? "OPTIMISED_L3" : bestPlan.strategyLabel;

    if (sameTarget) {
      u.frontId = item.frontId;
      continue;
    }

    internal.assignmentSeq += 1;
    const assignmentId = `ASN-${String(internal.assignmentSeq).padStart(4, "0")}`;
    const reason = `${bestPlan.strategyLabel} → ${item.frontId}: ${hadPriorTarget ? "retargeted" : "assigned"} from (${u.position.row},${u.position.col}) to (${item.target.row},${item.target.col}) · ETA ${etaMin}m (${Math.round(item.routeRes.distanceM)}m A*)`;

    u.currentAssignmentId = assignmentId;
    u.targetCoord = { ...item.target };
    u.route = item.routeRes.route.map((p) => ({ ...p }));
    u.routeIndex = 0;
    u.frontId = item.frontId;

    const record: AssignmentRecord = {
      assignmentId,
      tick: internal.tick,
      simulatedMinutes: internal.simulatedMinutes,
      unitId: u.unitId,
      target: { ...item.target },
      urgencyScore: item.urgency,
      estimatedArrivalMin: etaMin,
      routeDistanceM: item.routeRes.distanceM,
      costMatrixScore: item.costScore,
      strategyId: strategyTag,
      reason,
    };
    internal.assignments.push(record);
    assignmentsCreated.push(record);
    changedUnitIds.push(u.unitId);
    if (hadPriorTarget) reassignedUnitIds.push(u.unitId);

    if (u.state !== UnitState.ASSIGNED) {
      transitionUnitState(internal, u, UnitState.ASSIGNED, reason);
    } else {
      u.lastReason = reason;
      internal.unitHistory.push({
        tick: internal.tick,
        simulatedMinutes: internal.simulatedMinutes,
        unitId: u.unitId,
        previousState: UnitState.ASSIGNED,
        newState: UnitState.ASSIGNED,
        position: { ...u.position },
        remainingCapacity: round2(u.remainingCapacity),
        assignmentId,
        reason,
      });
    }
  }

  // Refresh assignedUnitIds on fronts after applying assignments
  for (const f of fronts) {
    f.assignedUnitIds = internal.units
      .filter(
        (u) =>
          !u.failed &&
          u.state !== UnitState.UNAVAILABLE &&
          u.frontId === f.frontId &&
          (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
      )
      .map((u) => u.unitId);
    f.deficitUnits = Math.max(0, f.requiredUnits - f.assignedUnitIds.length);
  }

  const resourceDeficits = buildResourceDeficits(internal, fronts);
  const endWall = typeof performance !== "undefined" ? performance.now() : Date.now();
  const replanningTimeMs = round2(Math.max(0.01, endWall - startWall));

  const rationale =
    bestPlan.assignments.length === 0
      ? `No feasible new assignments (${resourceDeficits.summary})`
      : `Selected ${bestPlan.strategyLabel} (J=${bestPlan.objectiveScoreJ}) across ${fronts.length} front(s): ${assignmentsCreated.length} unit route(s) issued (${reassignedUnitIds.length} retargeted mid-route), ${bestPlan.coveredFrontIds.size}/${fronts.length} front(s) covered in ${replanningTimeMs} ms. ${resourceDeficits.summary}`;

  const decision: ReplanDecisionRecord = {
    replanId: `RPL-${String(internal.tick).padStart(3, "0")}-${Math.abs(Math.round(startWall * 100) % 9999).toString().padStart(4, "0")}`,
    missionId,
    runId,
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    previousStrategy: scenario.strategyId,
    strategySelected: bestPlan.strategyLabel,
    objectiveScoreJ: bestPlan.objectiveScoreJ,
    replanningTimeMs,
    fronts: fronts.map(({ cells: _cells, ...meta }) => meta),
    assignmentsCreated,
    reassignedUnitIds,
    skippedUnitIds,
    resourceDeficits,
    rationale,
    createdAt: new Date().toISOString(),
  };

  return { record: decision, fronts, changedUnitIds };
}
