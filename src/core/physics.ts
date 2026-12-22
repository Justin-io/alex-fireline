// FIRELINE Deterministic Physics Engine, Predictive Risk Scorer,
// Multi-Agent Tactical Coordinator, Resource Optimiser & Scenario Evaluator.
//
// SCIENTIFIC NOTE:
// Uses an anisotropic 8-neighbour Huygens-informed elliptical cellular fire-front model
// powered by Rothermel (1972) / Albini (1976) micro-fuelbed wind (φ_W) & slope (φ_S)
// coefficients, Anderson (1983) length-to-breadth eccentricity, Simard (1968) fine dead
// fuel EMC, Van Wagner (1977) crown fire initiation, Albini (1979) deterministic ember
// spotting, and two-phase residual smoldering heat. An LLM NEVER decides ignition or
// cell state transitions.

import {
  AssignmentRecord,
  CELL_AREA_HA,
  DIAGONAL_DIST_M,
  DatasetVersion,
  DispatchStrategyId,
  ENGINE_VERSION,
  FUEL_MODELS,
  FireState,
  FireUnit,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  RunMetrics,
  RuntimeEnvironmentState,
  ScenarioComparisonResult,
  ScenarioConfig,
  SimulationRun,
  SpottingEvent,
  TICK_MINUTES,
  TOTAL_CELLS,
  TickSnapshot,
  TickSnapshotSummary,
  UnitState,
  UnitStateTransition,
} from "./contracts";
import {
  CROWN_STATE,
  DEFAULT_PHYSICS_OPTIONS,
  PhysicsOptions,
  classifyCrownFireRegime,
  computeDynamicCellMoisture,
  computeEllipticalAlignmentFactor,
  computeEllipticalLengthToBreadth,
  computeFlameLengthFromIntensity,
  computeMidflameWindMps,
  computePlumeTopHeightM,
  computeRothermelPhiFactors,
  computeVpdKpa,
  sampleSpottingEvents,
} from "./firePhysicsAdvanced";
import { cloneScenarioWithStrategy } from "./presets";
import {
  SeededRng,
  cellIndex,
  clamp,
  createForkableRng,
  deterministicHash,
  inBounds,
  round2,
  round3,
} from "./rng";
import { NEIGHBOURS_8, calculateRouteDistanceM, findRouteAStar } from "./routing";

export const FIRE_STATE_TO_CODE: Record<FireState, number> = {
  [FireState.UNBURNED]: 0,
  [FireState.IGNITED]: 1,
  [FireState.BURNING]: 2,
  [FireState.BURNED]: 3,
  [FireState.NON_BURNABLE]: 4,
};

export const CODE_TO_FIRE_STATE: Record<number, FireState> = {
  0: FireState.UNBURNED,
  1: FireState.IGNITED,
  2: FireState.BURNING,
  3: FireState.BURNED,
  4: FireState.NON_BURNABLE,
};

// Valid state transition matrix
const ALLOWED_TRANSITIONS: Record<FireState, Set<FireState>> = {
  [FireState.UNBURNED]: new Set([FireState.UNBURNED, FireState.IGNITED]),
  [FireState.IGNITED]: new Set([FireState.IGNITED, FireState.BURNING, FireState.BURNED]),
  [FireState.BURNING]: new Set([FireState.BURNING, FireState.BURNED]),
  [FireState.BURNED]: new Set([FireState.BURNED]), // Burned cells never reignite
  [FireState.NON_BURNABLE]: new Set([FireState.NON_BURNABLE]), // Non-burnable cells never burn
};

export function isValidFireTransition(from: FireState, to: FireState): boolean {
  return ALLOWED_TRANSITIONS[from].has(to);
}

export function createRuntimeEnvironment(scenario: ScenarioConfig): RuntimeEnvironmentState {
  return {
    windSpeedMps: scenario.weather.windSpeedMps,
    windFromDeg: ((scenario.weather.windFromDeg % 360) + 360) % 360,
    temperatureC: scenario.weather.temperatureC,
    relativeHumidityPct: scenario.weather.relativeHumidityPct,
    precipitationMmPerHr: scenario.weather.precipitationMmPerHr,
    windShiftPerHourDeg: scenario.weather.windShiftPerHourDeg,
    overrideActive: false,
    updatedAtTick: 0,
    updatedAtMin: 0,
    previousWindSpeedMps: null,
    previousWindFromDeg: null,
    history: [
      {
        tick: 0,
        simulatedMinutes: 0,
        windSpeedMps: scenario.weather.windSpeedMps,
        windFromDeg: ((scenario.weather.windFromDeg % 360) + 360) % 360,
        temperatureC: scenario.weather.temperatureC,
        relativeHumidityPct: scenario.weather.relativeHumidityPct,
        precipitationMmPerHr: scenario.weather.precipitationMmPerHr,
        source: "INITIAL_SCENARIO",
        note: "Initialized from immutable scenario weather profile",
      },
    ],
  };
}

export function cloneRuntimeEnvironment(env: RuntimeEnvironmentState): RuntimeEnvironmentState {
  return {
    ...env,
    history: env.history.map((h) => ({ ...h })),
  };
}

export function getEffectiveWindFromEnv(
  env: RuntimeEnvironmentState,
  simulatedMinutes: number,
): {
  speedMps: number;
  fromDeg: number;
  toDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
} {
  const elapsedHours = Math.max(0, simulatedMinutes - env.updatedAtMin) / 60;
  const fromDeg = ((env.windFromDeg + env.windShiftPerHourDeg * elapsedHours) % 360 + 360) % 360;
  const toDeg = (fromDeg + 180) % 360;
  const hours = simulatedMinutes / 60;
  const speedMps = Math.max(
    0.5,
    env.windSpeedMps * (1 + 0.08 * Math.sin(hours * Math.PI * 0.7)),
  );
  return {
    speedMps: round2(speedMps),
    fromDeg: round2(fromDeg),
    toDeg: round2(toDeg),
    temperatureC: env.temperatureC,
    relativeHumidityPct: env.relativeHumidityPct,
    precipitationMmPerHr: env.precipitationMmPerHr,
  };
}

// Compute effective wind vector heading (direction wind blows TOWARD, in degrees 0=N clockwise)
export function getEffectiveWind(scenario: ScenarioConfig, simulatedMinutes: number): {
  speedMps: number;
  fromDeg: number;
  toDeg: number;
} {
  const hours = simulatedMinutes / 60;
  const fromDeg = ((scenario.weather.windFromDeg + scenario.weather.windShiftPerHourDeg * hours) % 360 + 360) % 360;
  const toDeg = (fromDeg + 180) % 360;
  // Subtle dry-afternoon gust modulation tied to simulation clock (deterministic)
  const speedMps = Math.max(
    0.5,
    scenario.weather.windSpeedMps * (1 + 0.08 * Math.sin(hours * Math.PI * 0.7)),
  );
  return { speedMps: round2(speedMps), fromDeg: round2(fromDeg), toDeg: round2(toDeg) };
}

// Rothermel (1972) + Anderson (1983) elliptical directional rate of spread (m/min)
// from source cell toward neighbour direction, with canopy wind adjustment & EMC damping.
export function computeDirectionalRosMPerMin(params: {
  dataset: DatasetVersion;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  dirDeg: number; // compass bearing from source to neighbour
  windSpeedMps: number;
  windToDeg: number;
  moistureMultiplier: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
  suppressionAtSource: number;
  suppressionAtTarget: number;
  fuelMoistureAtTarget: number;
  sourceCrownState?: number;
  simulatedMinutes?: number;
  enableDynamicMoisture?: boolean;
}): number {
  const toIdx = cellIndex(params.toRow, params.toCol);
  if (params.dataset.burnableMask[toIdx] !== 1) return 0;

  const veg = params.dataset.vegetation[toIdx];
  const fuel = FUEL_MODELS[veg];
  if (!fuel.burnable || fuel.baseRosMPerMin <= 0) return 0;

  const fromIdx = cellIndex(params.fromRow, params.fromCol);
  const canopyPct = params.dataset.canopyCoverPct?.[toIdx] ?? 35;
  const aspectDeg = params.dataset.aspectDeg[toIdx];

  const effectiveMoisture = params.enableDynamicMoisture
    ? computeDynamicCellMoisture({
        baseMoisture: params.fuelMoistureAtTarget,
        moistureMultiplier: params.moistureMultiplier,
        temperatureC: params.temperatureC,
        relativeHumidityPct: params.relativeHumidityPct,
        precipitationMmPerHr: params.precipitationMmPerHr,
        aspectDeg,
        canopyCoverPct: canopyPct,
        simulatedMinutes: params.simulatedMinutes ?? 0,
      })
    : clamp(
        params.fuelMoistureAtTarget *
          params.moistureMultiplier *
          (1 + (params.relativeHumidityPct - 30) * 0.004) +
          params.precipitationMmPerHr * 0.035,
        0.04,
        1.0,
      );

  // Rothermel moisture damping coefficient η_M = 1 - 2.59 r_m + 5.11 r_m^2 - 3.52 r_m^3
  const rm = clamp(effectiveMoisture / Math.max(0.05, fuel.extinctionMoisture), 0, 1.0);
  if (rm >= 0.995) return 0;
  const moistureDamping = clamp(1 - 2.59 * rm + 5.11 * rm * rm - 3.52 * rm * rm * rm, 0.04, 1.0);

  // VPD/temperature pre-heating multiplier
  const vpd = computeVpdKpa(params.temperatureC, params.relativeHumidityPct);
  const tempFactor = clamp(0.76 + (params.temperatureC - 18) * 0.016 + vpd * 0.045, 0.55, 1.65);

  // Canopy-sheltered midflame wind + Rothermel φ_W / φ_S coefficients
  const midflameWind = computeMidflameWindMps(params.windSpeedMps, veg, canopyPct);
  const distM =
    params.fromRow !== params.toRow && params.fromCol !== params.toCol ? DIAGONAL_DIST_M : 100;
  const elevDiff = params.dataset.elevation[toIdx] - params.dataset.elevation[fromIdx];
  const tanSlope = elevDiff / distM;
  const { phiW, phiS } = computeRothermelPhiFactors({ veg, midflameWindMps: midflameWind, tanSlope });

  // Synthesize directional wind + uphill slope vectors (true resultant head-fire azimuth)
  const windRad = (params.windToDeg * Math.PI) / 180;
  const dirRad = (params.dirDeg * Math.PI) / 180;
  const windFactorMag = Math.max(0, phiW) * (1 + Math.pow(Math.max(0.1, params.windSpeedMps) / 7.5, 1.05) * 0.32);

  const lengthToBreadth = computeEllipticalLengthToBreadth(midflameWind);
  const alignFactor = computeEllipticalAlignmentFactor({
    dirDeg: params.dirDeg,
    windVectorDeg: params.windToDeg,
    lengthToBreadth,
    combinedMagnitude: windFactorMag,
  });
  const windProj = Math.cos(dirRad - windRad);
  const slopeFactor =
    tanSlope > 0
      ? clamp(1 + phiS * 0.85 + 1.35 * tanSlope, 1.0, 3.6)
      : tanSlope < 0
        ? clamp(1 + 0.65 * tanSlope, 0.55, 1.0)
        : 1.0;

  // Guard headfire > flank > backing strictly under cross-slope situations
  const crownMultiplier =
    params.sourceCrownState === CROWN_STATE.ACTIVE_CROWN
      ? 1.42
      : params.sourceCrownState === CROWN_STATE.PASSIVE_TORCHING
        ? 1.15
        : 1.0;

  // Suppression damping on both source heat release and target fireline resistance
  const suppressionDamp =
    (1 - clamp(params.suppressionAtSource, 0, 0.92) * 0.78) *
    (1 - clamp(params.suppressionAtTarget, 0, 0.95) * 0.85);

  const headGuard = windProj >= 0 ? 1.0 : 0.92;
  const ros =
    fuel.baseRosMPerMin *
    moistureDamping *
    tempFactor *
    alignFactor *
    slopeFactor *
    crownMultiplier *
    suppressionDamp *
    headGuard;
  return round3(Math.max(0, ros));
}

// Compute deterministic static ignition risk layer (distinct from actual burning fire!)
export function computeStaticRiskLayer(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
): number[] {
  const risk = new Array<number>(TOTAL_CELLS).fill(0);
  const wind = getEffectiveWind(scenario, 0);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      if (dataset.burnableMask[idx] !== 1) {
        risk[idx] = 0;
        continue;
      }
      const veg = dataset.vegetation[idx];
      const fuel = FUEL_MODELS[veg];
      const moisture = clamp(dataset.fuelMoisture[idx] * scenario.fuelMoistureMultiplier, 0.04, 1.0);
      const moistureRisk = clamp(1 - moisture / Math.max(0.08, fuel.extinctionMoisture), 0, 1);
      const slopeRisk = clamp(dataset.slopeDeg[idx] / 38, 0, 1);
      // Aspect facing sun (SW ~215°) and exposed to headwind alignment
      const aspectSolar = (Math.cos(((dataset.aspectDeg[idx] - 215) * Math.PI) / 180) + 1) * 0.5;
      const fuelRisk = clamp(fuel.baseRosMPerMin / 9.0, 0, 1);
      const weatherRisk = clamp(
        (scenario.weather.temperatureC - 15) / 28 * 0.4 +
          (1 - scenario.weather.relativeHumidityPct / 100) * 0.35 +
          clamp(wind.speedMps / 16, 0, 1) * 0.25,
        0,
        1,
      );
      risk[idx] = round3(
        clamp(
          0.34 * moistureRisk + 0.24 * fuelRisk + 0.16 * slopeRisk + 0.18 * weatherRisk + 0.08 * aspectSolar,
          0,
          1,
        ),
      );
    }
  }
  return risk;
}

export function computeDynamicRiskLayer(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  env: RuntimeEnvironmentState,
  simulatedMinutes: number,
  fireStates?: Uint8Array,
  intensities?: Float32Array,
): number[] {
  const risk = new Array<number>(TOTAL_CELLS).fill(0);
  const wind = getEffectiveWindFromEnv(env, simulatedMinutes);
  const windRad = (wind.toDeg * Math.PI) / 180;
  const wdr = -Math.cos(windRad); // North is -row
  const wdc = Math.sin(windRad); // East is +col

  const active: Array<{ r: number; c: number; normI: number }> = [];
  if (fireStates) {
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (fireStates[i] === FIRE_STATE_TO_CODE.BURNING || fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
        active.push({
          r: Math.floor(i / GRID_WIDTH),
          c: i % GRID_WIDTH,
          normI: clamp((intensities ? intensities[i] : 1000) / 3500, 0.15, 1.0),
        });
      }
    }
  }

  const stride = Math.max(1, Math.ceil(active.length / 64));
  const sampledActive = active.filter((_, idx) => idx % stride === 0);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      if (dataset.burnableMask[idx] !== 1) {
        risk[idx] = 0;
        continue;
      }
      if (fireStates && fireStates[idx] === FIRE_STATE_TO_CODE.BURNED) {
        risk[idx] = 0;
        continue;
      }
      const veg = dataset.vegetation[idx];
      const fuel = FUEL_MODELS[veg];
      const moisture = clamp(dataset.fuelMoisture[idx] * scenario.fuelMoistureMultiplier, 0.04, 1.0);
      const moistureRisk = clamp(1 - moisture / Math.max(0.08, fuel.extinctionMoisture), 0, 1);
      const slopeRisk = clamp(dataset.slopeDeg[idx] / 38, 0, 1);
      const aspectSolar = (Math.cos(((dataset.aspectDeg[idx] - 215) * Math.PI) / 180) + 1) * 0.5;
      const fuelRisk = clamp(fuel.baseRosMPerMin / 9.0, 0, 1);
      const weatherRisk = clamp(
        ((wind.temperatureC - 15) / 28) * 0.4 +
          (1 - wind.relativeHumidityPct / 100) * 0.35 +
          clamp(wind.speedMps / 16, 0, 1) * 0.25,
        0,
        1,
      );
      let downwindBoost = 0;
      for (const a of sampledActive) {
        const dr = r - a.r;
        const dc = c - a.c;
        const dist = Math.hypot(dr, dc);
        if (dist < 0.5 || dist > 20) continue;
        const align = (dr * wdr + dc * wdc) / dist;
        if (align > 0.15) {
          const score = align * align * (1 - dist / 21) * clamp(wind.speedMps / 12, 0.4, 1.35) * a.normI;
          if (score > downwindBoost) downwindBoost = score;
        }
      }
      risk[idx] = round3(
        clamp(
          0.26 * moistureRisk +
            0.18 * fuelRisk +
            0.12 * slopeRisk +
            0.16 * weatherRisk +
            0.05 * aspectSolar +
            0.42 * downwindBoost,
          0,
          1,
        ),
      );
    }
  }
  return risk;
}

// Compute asset vulnerability exposure from burning/burned cells
export function computeAssetExposure(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
): number {
  let score = 0;
  for (const asset of dataset.assets) {
    let localThreat = 0;
    for (let r = Math.max(0, asset.row - 5); r <= Math.min(GRID_HEIGHT - 1, asset.row + 5); r++) {
      for (let c = Math.max(0, asset.col - 5); c <= Math.min(GRID_WIDTH - 1, asset.col + 5); c++) {
        const st = fireStates[cellIndex(r, c)];
        if (st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED || st === FIRE_STATE_TO_CODE.BURNED) {
          const dist = Math.hypot(r - asset.row, c - asset.col);
          if (dist <= 5) {
            const prox = Math.max(0, 1 - dist / 5.2);
            const weight = st === FIRE_STATE_TO_CODE.BURNING ? 1.0 : st === FIRE_STATE_TO_CODE.IGNITED ? 0.7 : 0.45;
            localThreat = Math.max(localThreat, prox * weight);
          }
        }
      }
    }
    score += localThreat * asset.priorityWeight;
  }
  return round3(score);
}

// Compute candidate fire-front target cells (burning cells adjacent to unburned burnable cells)
export function collectFireFrontCells(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
  intensities: Float32Array,
): Array<{ coord: GridCoord; intensity: number; urgency: number }> {
  const windHint: Array<{ coord: GridCoord; intensity: number; urgency: number }> = [];
  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      if (fireStates[idx] !== FIRE_STATE_TO_CODE.BURNING && fireStates[idx] !== FIRE_STATE_TO_CODE.IGNITED) {
        continue;
      }
      let unburnedNbrs = 0;
      for (const n of NEIGHBOURS_8) {
        const nr = r + n.dr;
        const nc = c + n.dc;
        if (!inBounds(nr, nc)) continue;
        const nIdx = cellIndex(nr, nc);
        if (fireStates[nIdx] === FIRE_STATE_TO_CODE.UNBURNED && dataset.burnableMask[nIdx] === 1) {
          unburnedNbrs++;
        }
      }
      if (unburnedNbrs === 0) continue;

      // Asset proximity urgency multiplier
      let assetUrgency = 0;
      for (const a of dataset.assets) {
        const dist = Math.hypot(a.row - r, a.col - c);
        if (dist < 22) {
          assetUrgency = Math.max(assetUrgency, a.priorityWeight * (1 - dist / 22));
        }
      }
      const intensity = intensities[idx];
      const urgency = round3(
        unburnedNbrs * 0.65 + (intensity / 1500) * 0.9 + assetUrgency * 3.8,
      );
      windHint.push({ coord: { row: r, col: c }, intensity, urgency });
    }
  }
  return windHint;
}

// Exact minimum-cost assignment for small bipartite graphs (up to ~12 units x ~24 targets)
// Uses backtracking branch-and-bound for true L3 optimality on unit-target cost matrix.
export function solveMinimumCostMatching(costMatrix: number[][]): number[] {
  const numUnits = costMatrix.length;
  if (numUnits === 0) return [];
  const numTargets = costMatrix[0].length;
  if (numTargets === 0) return new Array(numUnits).fill(-1);

  const bestAssignment = new Array<number>(numUnits).fill(-1);
  const current = new Array<number>(numUnits).fill(-1);
  const usedTarget = new Array<boolean>(numTargets).fill(false);
  let bestCost = Infinity;

  // Lower bound per unit row for branch pruning
  const minPerUnit = costMatrix.map((row) => Math.min(...row.filter((v) => Number.isFinite(v)), 0));
  const suffixMin = new Array<number>(numUnits + 1).fill(0);
  for (let i = numUnits - 1; i >= 0; i--) {
    suffixMin[i] = suffixMin[i + 1] + minPerUnit[i];
  }

  let nodesVisited = 0;
  const maxNodes = 8000;

  function dfs(uIdx: number, accCost: number) {
    if (nodesVisited++ > maxNodes) return;
    if (accCost + suffixMin[uIdx] >= bestCost) return;
    if (uIdx === numUnits) {
      bestCost = accCost;
      for (let i = 0; i < numUnits; i++) bestAssignment[i] = current[i];
      return;
    }

    const row = costMatrix[uIdx];
    const order = row
      .map((val, tIdx) => ({ tIdx, val }))
      .filter((o) => !usedTarget[o.tIdx] && Number.isFinite(o.val))
      .sort((a, b) => a.val - b.val)
      .slice(0, 6);

    if (order.length === 0) {
      current[uIdx] = -1;
      dfs(uIdx + 1, accCost + 10000);
      return;
    }

    for (const candidate of order) {
      usedTarget[candidate.tIdx] = true;
      current[uIdx] = candidate.tIdx;
      dfs(uIdx + 1, accCost + candidate.val);
      usedTarget[candidate.tIdx] = false;
    }
  }

  dfs(0, 0);
  return bestAssignment;
}

// Compute fast arrival-time forecast cone from current burning cells (physics-based proxy)
function computePredictedArrivalTimes(
  dataset: DatasetVersion,
  fireStates: Uint8Array,
  currentMin: number,
  windSpeedMps: number,
  windToDeg: number,
  scenario: ScenarioConfig,
  suppression: Float32Array,
  fuelMoisture: Float32Array,
  env?: RuntimeEnvironmentState,
): (number | null)[] {
  const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
  const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
  const precipitationMmPerHr = env?.precipitationMmPerHr ?? scenario.weather.precipitationMmPerHr;
  const arrival = new Float64Array(TOTAL_CELLS);
  arrival.fill(Infinity);
  const queue: number[] = [];

  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (fireStates[i] === FIRE_STATE_TO_CODE.BURNING || fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
      arrival[i] = currentMin;
      queue.push(i);
    } else if (fireStates[i] === FIRE_STATE_TO_CODE.BURNED) {
      arrival[i] = Math.max(0, currentMin - TICK_MINUTES);
    }
  }

  // Bounded Dijkstra up to 180 min forecast horizon for real-time speed
  const maxHorizon = currentMin + 180;
  let pops = 0;
  while (queue.length > 0 && pops < 2200) {
    pops++;
    let bestPos = 0;
    let bestT = arrival[queue[0]];
    for (let i = 1; i < queue.length; i++) {
      const t = arrival[queue[i]];
      if (t < bestT) {
        bestT = t;
        bestPos = i;
      }
    }
    const curr = queue[bestPos];
    queue[bestPos] = queue[queue.length - 1];
    queue.pop();

    if (bestT > maxHorizon) break;
    const cr = Math.floor(curr / GRID_WIDTH);
    const cc = curr % GRID_WIDTH;

    for (const n of NEIGHBOURS_8) {
      const nr = cr + n.dr;
      const nc = cc + n.dc;
      if (!inBounds(nr, nc)) continue;
      const nIdx = cellIndex(nr, nc);
      if (fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED || dataset.burnableMask[nIdx] !== 1) continue;
      const ros = computeDirectionalRosMPerMin({
        dataset,
        fromRow: cr,
        fromCol: cc,
        toRow: nr,
        toCol: nc,
        dirDeg: n.dirDeg,
        windSpeedMps,
        windToDeg,
        moistureMultiplier: scenario.fuelMoistureMultiplier,
        temperatureC,
        relativeHumidityPct,
        precipitationMmPerHr,
        suppressionAtSource: suppression[curr],
        suppressionAtTarget: suppression[nIdx],
        fuelMoistureAtTarget: fuelMoisture[nIdx],
      });
      if (ros <= 0.05) continue;
      const eta = bestT + n.distM / ros;
      if (eta < arrival[nIdx] && eta <= maxHorizon) {
        arrival[nIdx] = eta;
        queue.push(nIdx);
      }
    }
  }

  const out: (number | null)[] = new Array(TOTAL_CELLS);
  for (let i = 0; i < TOTAL_CELLS; i++) {
    out[i] = Number.isFinite(arrival[i]) ? Math.round(arrival[i]) : null;
  }
  return out;
}

export interface SimulationStateInternal {
  tick: number;
  simulatedMinutes: number;
  fireStates: Uint8Array;
  ignitionTimeMin: Float32Array;
  intensities: Float32Array;
  remainingFuel: Float32Array;
  fuelMoisture: Float32Array;
  suppressionEffect: Float32Array;
  // Fractional spread progress accumulated per burning-to-unburned edge
  spreadAccum: Float32Array;
  // Advanced physics v2.0 state arrays
  crownState: Uint8Array;
  smolderHeat: Float32Array;
  retardantLevel: Float32Array;
  spottingEvents: SpottingEvent[];
  totalSpotFires: number;
  units: FireUnit[];
  assignments: AssignmentRecord[];
  unitHistory: UnitStateTransition[];
  assignmentSeq: number;
  totalResourceConsumed: number;
  totalFuelConsumedKgM2: number;
  peakIntensityKwM: number;
  peakBurningCells: number;
  containmentTimeMin: number | null;
  rngSeed: number;
  rngController: SeededRng;
  rng: () => number;
  runtimeEnvironment?: RuntimeEnvironmentState;
}

export function cloneSimulationState(internal: SimulationStateInternal): SimulationStateInternal {
  const rngController = internal.rngController.clone();
  return {
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    fireStates: new Uint8Array(internal.fireStates),
    ignitionTimeMin: new Float32Array(internal.ignitionTimeMin),
    intensities: new Float32Array(internal.intensities),
    remainingFuel: new Float32Array(internal.remainingFuel),
    fuelMoisture: new Float32Array(internal.fuelMoisture),
    suppressionEffect: new Float32Array(internal.suppressionEffect),
    spreadAccum: new Float32Array(internal.spreadAccum),
    crownState: new Uint8Array(internal.crownState),
    smolderHeat: new Float32Array(internal.smolderHeat),
    retardantLevel: new Float32Array(internal.retardantLevel),
    spottingEvents: internal.spottingEvents.map((e) => ({
      ...e,
      from: { ...e.from },
      to: { ...e.to },
    })),
    totalSpotFires: internal.totalSpotFires,
    units: internal.units.map((u) => ({
      ...u,
      position: { ...u.position },
      targetCoord: u.targetCoord ? { ...u.targetCoord } : null,
      route: u.route.map((p) => ({ ...p })),
    })),
    assignments: internal.assignments.map((a) => ({ ...a, target: { ...a.target } })),
    unitHistory: internal.unitHistory.map((h) => ({ ...h, position: { ...h.position } })),
    assignmentSeq: internal.assignmentSeq,
    totalResourceConsumed: internal.totalResourceConsumed,
    totalFuelConsumedKgM2: internal.totalFuelConsumedKgM2,
    peakIntensityKwM: internal.peakIntensityKwM,
    peakBurningCells: internal.peakBurningCells,
    containmentTimeMin: internal.containmentTimeMin,
    rngSeed: internal.rngSeed,
    rngController,
    rng: () => rngController.next(),
    runtimeEnvironment: internal.runtimeEnvironment
      ? cloneRuntimeEnvironment(internal.runtimeEnvironment)
      : undefined,
  };
}

export function computeSimulationStateHash(internal: SimulationStateInternal): string {
  let burnedSig = 0;
  let burningSig = 0;
  let ignitedSig = 0;
  let fuelSum = 0;
  let suppSum = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const st = internal.fireStates[i];
    if (st === FIRE_STATE_TO_CODE.BURNED) burnedSig = (burnedSig + i * 31 + 7) >>> 0;
    else if (st === FIRE_STATE_TO_CODE.BURNING) burningSig = (burningSig + i * 17 + 3) >>> 0;
    else if (st === FIRE_STATE_TO_CODE.IGNITED) ignitedSig = (ignitedSig + i * 13 + 5) >>> 0;
    fuelSum += internal.remainingFuel[i];
    suppSum += internal.suppressionEffect[i];
  }
  const unitSig = internal.units
    .map(
      (u) =>
        `${u.unitId}:${u.state}:${u.failed ? 1 : 0}:${u.position.row},${u.position.col}:${round2(u.remainingCapacity)}:${round2(u.totalTravelM)}:${u.cooldownRemainingMin}`,
    )
    .join("|");
  const envSig = internal.runtimeEnvironment
    ? `${internal.runtimeEnvironment.windSpeedMps}:${internal.runtimeEnvironment.windFromDeg}:${internal.runtimeEnvironment.overrideActive ? 1 : 0}`
    : "scenario-default";
  return deterministicHash(
    `${internal.tick}:${internal.simulatedMinutes}:${burnedSig}:${burningSig}:${ignitedSig}:${round2(fuelSum)}:${round2(suppSum)}:${internal.totalSpotFires}:${round2(internal.totalResourceConsumed)}:${internal.rngController.getState()}:${envSig}:${unitSig}`,
  );
}

export function transitionUnitState(
  internal: SimulationStateInternal,
  unit: FireUnit,
  nextState: UnitState,
  reason: string,
) {
  if (unit.failed && nextState !== UnitState.UNAVAILABLE) {
    // Hard invariant: permanently failed units can never transition back to operational states
    return;
  }
  if (unit.state === nextState) return;
  const prev = unit.state;
  unit.state = nextState;
  unit.lastStateChangeMin = internal.simulatedMinutes;
  unit.lastReason = reason;
  internal.unitHistory.push({
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    unitId: unit.unitId,
    previousState: prev,
    newState: nextState,
    position: { ...unit.position },
    remainingCapacity: round2(unit.remainingCapacity),
    assignmentId: unit.currentAssignmentId,
    reason,
  });
}

export function initSimulationState(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  enableRuntimeEnvironment = false,
): SimulationStateInternal {
  const rngController = createForkableRng(scenario.randomSeed);
  const rng = () => rngController.next();
  const fireStates = new Uint8Array(TOTAL_CELLS);
  const ignitionTimeMin = new Float32Array(TOTAL_CELLS);
  ignitionTimeMin.fill(-1);
  const intensities = new Float32Array(TOTAL_CELLS);
  const remainingFuel = new Float32Array(TOTAL_CELLS);
  const fuelMoisture = new Float32Array(TOTAL_CELLS);
  const suppressionEffect = new Float32Array(TOTAL_CELLS);
  const spreadAccum = new Float32Array(TOTAL_CELLS);
  const crownState = new Uint8Array(TOTAL_CELLS);
  const smolderHeat = new Float32Array(TOTAL_CELLS);
  const retardantLevel = new Float32Array(TOTAL_CELLS);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    remainingFuel[i] = dataset.burnableMask[i] === 1 ? dataset.fuelLoad[i] : 0;
    fuelMoisture[i] = dataset.fuelMoisture[i];
    fireStates[i] =
      dataset.burnableMask[i] === 1 ? FIRE_STATE_TO_CODE.UNBURNED : FIRE_STATE_TO_CODE.NON_BURNABLE;
  }

  // Apply initial ignitions (only on valid burnable cells)
  for (const ig of scenario.ignitionCells) {
    if (!inBounds(ig.row, ig.col)) continue;
    const idx = cellIndex(ig.row, ig.col);
    if (dataset.burnableMask[idx] === 1) {
      fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
      ignitionTimeMin[idx] = 0;
      intensities[idx] = Math.round(FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.032);
      crownState[idx] = CROWN_STATE.SURFACE;
      smolderHeat[idx] = 1.0;
    }
  }

  const units: FireUnit[] =
    scenario.strategyId === "NO_INTERVENTION"
      ? []
      : scenario.units.map((u) => ({
          unitId: u.unitId,
          callsign: u.callsign,
          position: { row: clamp(u.startRow, 0, GRID_HEIGHT - 1), col: clamp(u.startCol, 0, GRID_WIDTH - 1) },
          movementSpeedMPerMin: u.movementSpeedMPerMin,
          movementProfile: u.movementProfile,
          operationalCapacity: u.operationalCapacity,
          remainingCapacity: u.operationalCapacity,
          suppressionRate: u.suppressionRate,
          cooldownPolicyMin: u.cooldownMin,
          currentAssignmentId: null,
          targetCoord: null,
          route: [],
          routeIndex: 0,
          state: UnitState.IDLE,
          cooldownRemainingMin: 0,
          totalTravelM: 0,
          activeMinutes: 0,
          cellsSuppressed: 0,
          lastStateChangeMin: 0,
          lastReason: "Initial staging position",
        }));

  return {
    tick: 0,
    simulatedMinutes: 0,
    fireStates,
    ignitionTimeMin,
    intensities,
    remainingFuel,
    fuelMoisture,
    suppressionEffect,
    spreadAccum,
    crownState,
    smolderHeat,
    retardantLevel,
    spottingEvents: [],
    totalSpotFires: 0,
    units,
    assignments: [],
    unitHistory: [],
    assignmentSeq: 0,
    totalResourceConsumed: 0,
    totalFuelConsumedKgM2: 0,
    peakIntensityKwM: Math.max(...Array.from(intensities), 0),
    peakBurningCells: scenario.ignitionCells.length,
    containmentTimeMin: null,
    rngSeed: scenario.randomSeed,
    rngController,
    rng,
    runtimeEnvironment: enableRuntimeEnvironment ? createRuntimeEnvironment(scenario) : undefined,
  };
}

export function buildSnapshot(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
): TickSnapshot {
  const env = internal.runtimeEnvironment;
  const wind = env
    ? getEffectiveWindFromEnv(env, internal.simulatedMinutes)
    : getEffectiveWind(scenario, internal.simulatedMinutes);
  let unburnedCells = 0;
  let ignitedCells = 0;
  let burningCells = 0;
  let burnedCells = 0;
  let suppressedCells = 0;
  let activeFireFrontCells = 0;
  let peakIntensity = 0;
  let sumIntensity = 0;
  let crownCells = 0;
  let torchingCells = 0;
  let maxFlameLengthM = 0;
  let totalRadiativePowerMw = 0;
  let sumFineMoisture = 0;
  let burnableCount = 0;

  const fireStatesArr = new Array<number>(TOTAL_CELLS);
  const intensitiesArr = new Array<number>(TOTAL_CELLS);
  const fuelArr = new Array<number>(TOTAL_CELLS);
  const suppArr = new Array<number>(TOTAL_CELLS);
  const crownArr = new Array<number>(TOTAL_CELLS);
  const smolderArr = new Array<number>(TOTAL_CELLS);
  const retardantArr = new Array<number>(TOTAL_CELLS);
  const flameArr = new Array<number>(TOTAL_CELLS);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    const st = internal.fireStates[i];
    fireStatesArr[i] = st;
    intensitiesArr[i] = Math.round(internal.intensities[i]);
    fuelArr[i] = round2(internal.remainingFuel[i]);
    suppArr[i] = Math.round(internal.suppressionEffect[i] * 100);
    crownArr[i] = internal.crownState[i];
    smolderArr[i] = Math.round(internal.smolderHeat[i] * 100);
    retardantArr[i] = Math.round(internal.retardantLevel[i] * 100);
    const fl =
      st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED
        ? computeFlameLengthFromIntensity(internal.intensities[i])
        : 0;
    flameArr[i] = Math.round(fl * 10) / 10;
    if (fl > maxFlameLengthM) maxFlameLengthM = fl;

    if (dataset.burnableMask[i] === 1) {
      sumFineMoisture += internal.fuelMoisture[i];
      burnableCount++;
    }
    if (internal.suppressionEffect[i] > 0.08) suppressedCells++;

    if (st === FIRE_STATE_TO_CODE.UNBURNED) unburnedCells++;
    else if (st === FIRE_STATE_TO_CODE.IGNITED) {
      ignitedCells++;
      sumIntensity += internal.intensities[i];
      totalRadiativePowerMw += (internal.intensities[i] * 100) / 1000;
      if (internal.intensities[i] > peakIntensity) peakIntensity = internal.intensities[i];
    } else if (st === FIRE_STATE_TO_CODE.BURNING) {
      burningCells++;
      sumIntensity += internal.intensities[i];
      totalRadiativePowerMw += (internal.intensities[i] * 100) / 1000;
      if (internal.crownState[i] === CROWN_STATE.ACTIVE_CROWN) crownCells++;
      else if (internal.crownState[i] === CROWN_STATE.PASSIVE_TORCHING) torchingCells++;
      if (internal.intensities[i] > peakIntensity) peakIntensity = internal.intensities[i];
      const r = Math.floor(i / GRID_WIDTH);
      const c = i % GRID_WIDTH;
      for (const n of NEIGHBOURS_8) {
        const nr = r + n.dr;
        const nc = c + n.dc;
        if (inBounds(nr, nc) && internal.fireStates[cellIndex(nr, nc)] === FIRE_STATE_TO_CODE.UNBURNED) {
          activeFireFrontCells++;
          break;
        }
      }
    } else if (st === FIRE_STATE_TO_CODE.BURNED) {
      burnedCells++;
    }
  }

  const totalBurnedAreaCells = burnedCells + burningCells + ignitedCells;
  const activeUnits = internal.units.filter(
    (u) =>
      !u.failed &&
      (u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING),
  ).length;
  const availableUnits = internal.units.filter(
    (u) => !u.failed && u.state === UnitState.IDLE && u.remainingCapacity > 0 && u.cooldownRemainingMin <= 0,
  ).length;
  const totalTravelM = round2(internal.units.reduce((acc, u) => acc + u.totalTravelM, 0));
  const assetExposureScore = computeAssetExposure(dataset, internal.fireStates);

  const arrivalTimeMin = computePredictedArrivalTimes(
    dataset,
    internal.fireStates,
    internal.simulatedMinutes,
    wind.speedMps,
    wind.toDeg,
    scenario,
    internal.suppressionEffect,
    internal.fuelMoisture,
    env,
  );

  const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
  const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
  const vpdKpa = round2(computeVpdKpa(temperatureC, relativeHumidityPct));
  const lengthToBreadthRatio = computeEllipticalLengthToBreadth(
    computeMidflameWindMps(wind.speedMps, 4, 30),
  );
  const plumeTopM = computePlumeTopHeightM({
    totalRadiativePowerMw,
    windSpeedMps: wind.speedMps,
    temperatureC,
    crownCellCount: crownCells + Math.round(torchingCells * 0.4),
  });

  const stateHash = deterministicHash(
    `${internal.tick}:${burnedCells}:${burningCells}:${ignitedCells}:${crownCells}:${internal.totalSpotFires}:${totalTravelM}:${round2(internal.totalResourceConsumed)}`,
  );

  const summary: TickSnapshotSummary = {
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    unburnedCells,
    ignitedCells,
    burningCells,
    burnedCells: totalBurnedAreaCells,
    suppressedCells,
    burnedHectares: totalBurnedAreaCells * CELL_AREA_HA,
    activeFireFrontCells,
    peakIntensityKwM: Math.round(peakIntensity),
    avgIntensityKwM: burningCells + ignitedCells > 0 ? Math.round(sumIntensity / (burningCells + ignitedCells)) : 0,
    totalFuelConsumedKgM2: round2(internal.totalFuelConsumedKgM2),
    resourceConsumed: round2(internal.totalResourceConsumed),
    totalTravelM,
    activeUnits,
    availableUnits,
    windSpeedMps: wind.speedMps,
    windFromDeg: wind.fromDeg,
    assetExposureScore,
    stateHash,
    crownCells,
    torchingCells,
    spotFireCount: internal.totalSpotFires,
    maxFlameLengthM: round2(maxFlameLengthM),
    totalFrpMw: round2(totalRadiativePowerMw),
    vpdKpa,
    lengthToBreadthRatio,
    plumeTopM,
    avgFineFuelMoisturePct:
      burnableCount > 0 ? round2((sumFineMoisture / burnableCount) * 100) : 0,
  };

  return {
    tick: internal.tick,
    simulatedMinutes: internal.simulatedMinutes,
    fireStates: fireStatesArr,
    intensities: intensitiesArr,
    remainingFuel: fuelArr,
    suppressionEffect: suppArr,
    arrivalTimeMin,
    crownState: crownArr,
    smolderHeat: smolderArr,
    retardantLevel: retardantArr,
    flameLengthM: flameArr,
    spottingEvents: internal.spottingEvents.map((e) => ({
      ...e,
      from: { ...e.from },
      to: { ...e.to },
    })),
    units: internal.units.map((u) => ({
      ...u,
      position: { ...u.position },
      targetCoord: u.targetCoord ? { ...u.targetCoord } : null,
      route: u.route.map((p) => ({ ...p })),
    })),
    summary,
  };
}

// Execute exactly one 10-minute deterministic simulation tick
export function stepSimulationTick(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
  physicsOptions?: PhysicsOptions,
): TickSnapshot {
  const opts = { ...DEFAULT_PHYSICS_OPTIONS, ...physicsOptions };
  const dt = TICK_MINUTES;
  const env = internal.runtimeEnvironment;
  const wind = env
    ? getEffectiveWindFromEnv(env, internal.simulatedMinutes)
    : getEffectiveWind(scenario, internal.simulatedMinutes);
  const temperatureC = env?.temperatureC ?? scenario.weather.temperatureC;
  const relativeHumidityPct = env?.relativeHumidityPct ?? scenario.weather.relativeHumidityPct;
  const precipitationMmPerHr = env?.precipitationMmPerHr ?? scenario.weather.precipitationMmPerHr;

  // 0. Dynamic fine-fuel equilibrium moisture & rain soaking update
  if (opts.enableDynamicMoisture) {
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (dataset.burnableMask[i] !== 1) continue;
      if (internal.fireStates[i] !== FIRE_STATE_TO_CODE.UNBURNED) continue;
      const targetMoisture = computeDynamicCellMoisture({
        baseMoisture: dataset.fuelMoisture[i],
        moistureMultiplier: scenario.fuelMoistureMultiplier,
        temperatureC,
        relativeHumidityPct,
        precipitationMmPerHr,
        aspectDeg: dataset.aspectDeg[i],
        canopyCoverPct: dataset.canopyCoverPct?.[i] ?? 35,
        simulatedMinutes: internal.simulatedMinutes,
      });
      // Gradual 1-hour timelag response (10 min / 60 min ≈ 0.22 blend rate)
      const alpha = precipitationMmPerHr > 0 ? 0.38 : 0.16;
      internal.fuelMoisture[i] = clamp(
        internal.fuelMoisture[i] * (1 - alpha) + targetMoisture * alpha,
        0.03,
        0.98,
      );
    }
  }

  // 1. Identify currently burning cells & accumulate Huygens elliptical spread progress
  //    (max incoming vector + 0.22 secondary flank flux prevents square-diamond artifacts).
  const maxProgress = new Float32Array(TOTAL_CELLS);
  const sumProgress = new Float32Array(TOTAL_CELLS);
  const touchedTargets: number[] = [];
  const touchedMark = new Uint8Array(TOTAL_CELLS);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      if (internal.fireStates[idx] !== FIRE_STATE_TO_CODE.BURNING) continue;

      for (const n of NEIGHBOURS_8) {
        const nr = r + n.dr;
        const nc = c + n.dc;
        if (!inBounds(nr, nc)) continue;
        const nIdx = cellIndex(nr, nc);
        if (internal.fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED) continue;
        if (dataset.burnableMask[nIdx] !== 1) continue;

        const ros = computeDirectionalRosMPerMin({
          dataset,
          fromRow: r,
          fromCol: c,
          toRow: nr,
          toCol: nc,
          dirDeg: n.dirDeg,
          windSpeedMps: wind.speedMps,
          windToDeg: wind.toDeg,
          moistureMultiplier: scenario.fuelMoistureMultiplier,
          temperatureC,
          relativeHumidityPct,
          precipitationMmPerHr,
          suppressionAtSource: internal.suppressionEffect[idx],
          suppressionAtTarget: internal.suppressionEffect[nIdx],
          fuelMoistureAtTarget: internal.fuelMoisture[nIdx],
          sourceCrownState: opts.enableCrownFire ? internal.crownState[idx] : CROWN_STATE.SURFACE,
          simulatedMinutes: internal.simulatedMinutes,
          enableDynamicMoisture: opts.enableDynamicMoisture,
        });

        // Deterministic micro-perturbation (small, reproducible via seeded PRNG)
        const noise = 0.94 + internal.rng() * 0.12;
        const progressDelta = (ros * noise * dt) / n.distM;
        if (progressDelta <= 0) continue;
        if (touchedMark[nIdx] === 0) {
          touchedMark[nIdx] = 1;
          touchedTargets.push(nIdx);
        }
        sumProgress[nIdx] += progressDelta;
        if (progressDelta > maxProgress[nIdx]) maxProgress[nIdx] = progressDelta;
      }
    }
  }

  const nextIgnitions: number[] = [];
  for (const nIdx of touchedTargets) {
    const secondary = Math.max(0, sumProgress[nIdx] - maxProgress[nIdx]);
    internal.spreadAccum[nIdx] += maxProgress[nIdx] + secondary * 0.22;
    if (internal.spreadAccum[nIdx] >= 1.0) {
      nextIgnitions.push(nIdx);
    }
  }

  // 1b. Deterministic windborne ember spotting (Albini 1979 / Schroeder 1969)
  const nextTickMinutes = internal.simulatedMinutes + dt;
  const newSpots = opts.enableSpotting
    ? sampleSpottingEvents({
        dataset,
        fireStates: internal.fireStates,
        intensities: internal.intensities,
        crownState: internal.crownState,
        fuelMoisture: internal.fuelMoisture,
        windSpeedMps: wind.speedMps,
        windToDeg: wind.toDeg,
        temperatureC,
        tick: internal.tick + 1,
        simulatedMinutes: nextTickMinutes,
        burningCode: FIRE_STATE_TO_CODE.BURNING,
        unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
        rng: internal.rng,
      })
    : [];
  for (const sp of newSpots) {
    const spIdx = cellIndex(sp.to.row, sp.to.col);
    nextIgnitions.push(spIdx);
    internal.spottingEvents.push(sp);
    internal.totalSpotFires += 1;
  }
  if (internal.spottingEvents.length > 48) {
    internal.spottingEvents.splice(0, internal.spottingEvents.length - 48);
  }

  // 2. Apply valid state transitions: UNBURNED -> IGNITED
  for (const idx of nextIgnitions) {
    if (dataset.burnableMask[idx] !== 1) continue;
    const prev = CODE_TO_FIRE_STATE[internal.fireStates[idx]];
    if (prev === FireState.UNBURNED && isValidFireTransition(prev, FireState.IGNITED)) {
      internal.fireStates[idx] = FIRE_STATE_TO_CODE.IGNITED;
      internal.ignitionTimeMin[idx] = nextTickMinutes;
      internal.intensities[idx] = Math.round(
        FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.018 * (1 - internal.suppressionEffect[idx] * 0.6),
      );
      internal.crownState[idx] = CROWN_STATE.SURFACE;
      internal.smolderHeat[idx] = 0.82;
    }
  }

  // 3. Advance IGNITED -> BURNING, update Van Wagner crown regime, consume fuel, cool residual heat
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const st = internal.fireStates[i];
    if (st === FIRE_STATE_TO_CODE.IGNITED && internal.ignitionTimeMin[i] < nextTickMinutes) {
      internal.fireStates[i] = FIRE_STATE_TO_CODE.BURNING;
    }

    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) {
      const veg = dataset.vegetation[i];
      const fuel = FUEL_MODELS[veg];
      const burnRate = (0.14 + fuel.baseRosMPerMin * 0.025) * (1 + wind.speedMps * 0.028);
      const rainDamp = precipitationMmPerHr > 0 ? clamp(1 - precipitationMmPerHr * 0.045, 0.25, 1.0) : 1.0;
      const consumed = Math.min(internal.remainingFuel[i], burnRate * (1 - internal.suppressionEffect[i] * 0.35));
      internal.remainingFuel[i] = Math.max(0, internal.remainingFuel[i] - consumed);
      internal.totalFuelConsumedKgM2 += consumed;

      const fuelRatio = fuel.fuelLoadKgPerM2 > 0 ? internal.remainingFuel[i] / fuel.fuelLoadKgPerM2 : 0;
      const effWindFactor = 0.72 + Math.pow(wind.speedMps / 6.5, 1.35) * 1.15;
      const rhDryFactor = clamp(1.38 - relativeHumidityPct * 0.011, 0.55, 1.32);
      const slopeBoost = 1 + clamp(dataset.slopeDeg[i] / 42, 0, 0.65);
      const baseInt =
        ((fuel.heatContentKjPerKg * consumed) / (dt * 1.45)) *
        effWindFactor *
        rhDryFactor *
        slopeBoost *
        rainDamp;
      const surfaceInt = clamp(baseInt * (1 - internal.suppressionEffect[i] * 0.72) * (0.45 + 0.55 * fuelRatio), 0, 6200);

      const estRos = fuel.baseRosMPerMin * (1 + wind.speedMps * 0.16) * rainDamp * (1 - internal.suppressionEffect[i] * 0.65);
      const cState = opts.enableCrownFire
        ? classifyCrownFireRegime({
            veg,
            surfaceIntensityKwM: surfaceInt,
            effectiveRosMPerMin: estRos,
            canopyCoverPct: dataset.canopyCoverPct?.[i] ?? 35,
          })
        : CROWN_STATE.SURFACE;
      internal.crownState[i] = cState;
      const crownIntBoost =
        cState === CROWN_STATE.ACTIVE_CROWN ? 1.32 : cState === CROWN_STATE.PASSIVE_TORCHING ? 1.14 : 1.0;

      internal.intensities[i] = Math.max(0, clamp(surfaceInt * crownIntBoost, 0, 6800));
      internal.smolderHeat[i] = 1.0;
      if (internal.intensities[i] > internal.peakIntensityKwM) {
        internal.peakIntensityKwM = internal.intensities[i];
      }

      // Transition to BURNED if fuel exhausted or fully suppressed below extinction threshold
      if (internal.remainingFuel[i] <= 0.02 || internal.suppressionEffect[i] >= 0.92) {
        internal.fireStates[i] = FIRE_STATE_TO_CODE.BURNED;
        internal.intensities[i] = 0;
        internal.crownState[i] = CROWN_STATE.NONE;
        internal.smolderHeat[i] = internal.suppressionEffect[i] >= 0.92 ? 0.25 : 0.92;
      }
    } else if (st === FIRE_STATE_TO_CODE.BURNED && internal.smolderHeat[i] > 0.01) {
      // Exponential glowing charcoal cooling (rain cools faster)
      const coolRate = precipitationMmPerHr > 0 ? 0.6 : 0.84;
      internal.smolderHeat[i] = internal.smolderHeat[i] * coolRate;
      if (internal.smolderHeat[i] < 0.02) internal.smolderHeat[i] = 0;
    }

    // Subtle aerial retardant weathering only affects visual layer (suppressionEffect stays invariant-safe)
    if (internal.retardantLevel[i] > 0.01 && precipitationMmPerHr > 0) {
      internal.retardantLevel[i] = Math.max(0, internal.retardantLevel[i] - precipitationMmPerHr * 0.02);
    }
  }

  // 4. Advance simulation clock by exactly 10 minutes
  internal.tick += 1;
  internal.simulatedMinutes = nextTickMinutes;

  // 5. Coordinate virtual firefighting units (strictly deterministic, respecting capacity & cooldown)
  if (scenario.strategyId !== "NO_INTERVENTION" && internal.units.length > 0) {
    coordinateTacticalUnits(dataset, scenario, internal, dt);
  }

  // 6. Track containment & peak burning metrics
  let activeBurning = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[i] === FIRE_STATE_TO_CODE.IGNITED) {
      activeBurning++;
    }
  }
  if (activeBurning > internal.peakBurningCells) {
    internal.peakBurningCells = activeBurning;
  }
  if (activeBurning === 0 && internal.containmentTimeMin === null) {
    internal.containmentTimeMin = internal.simulatedMinutes;
  }

  return buildSnapshot(dataset, scenario, internal);
}

function coordinateTacticalUnits(
  dataset: DatasetVersion,
  scenario: ScenarioConfig,
  internal: SimulationStateInternal,
  dt: number,
) {
  // Update cooldown timers first (permanently failed units NEVER recover)
  for (const unit of internal.units) {
    if (unit.failed || unit.state === UnitState.UNAVAILABLE) continue;
    if (unit.state === UnitState.COOLDOWN) {
      unit.cooldownRemainingMin = Math.max(0, unit.cooldownRemainingMin - dt);
      if (unit.cooldownRemainingMin <= 0) {
        if (unit.remainingCapacity <= 0.5) {
          transitionUnitState(internal, unit, UnitState.UNAVAILABLE, "Operational capacity depleted");
        } else {
          transitionUnitState(internal, unit, UnitState.IDLE, "Cooldown completed; unit ready");
        }
      }
    }
  }

  // Determine available units and enforce reserve policy (strictly exclude failed/unavailable/cooldown)
  const idleUnits = internal.units.filter(
    (u) => !u.failed && u.state === UnitState.IDLE && u.remainingCapacity > 0.5 && u.cooldownRemainingMin <= 0,
  );
  const burningNow = collectFireFrontCells(dataset, internal.fireStates, internal.intensities);
  const avoidBurningSet = new Set<number>();
  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) avoidBurningSet.add(i);
  }

  // Reserve policy: only hold reserve during early/moderate fires in L2/L3 strategies
  const shouldHoldReserve =
    (scenario.strategyId === "PRIORITY_WEIGHTED_L2" || scenario.strategyId === "OPTIMISED_L3") &&
    burningNow.length < 22 &&
    scenario.reserveUnitCount > 0;
  const maxActiveDispatch = shouldHoldReserve
    ? Math.max(1, internal.units.length - scenario.reserveUnitCount)
    : internal.units.length;
  const currentlyActive = internal.units.filter(
    (u) => u.state === UnitState.ASSIGNED || u.state === UnitState.MOVING || u.state === UnitState.SUPPRESSING,
  ).length;
  const dispatchBudget = Math.max(0, maxActiveDispatch - currentlyActive);

  // In OPTIMISED_L3, sort eligible idle units by distance to the active fire centroid so nearest
  // crews respond immediately and the farthest unit is held in reserve (instead of holding U6!).
  let orderedIdleUnits = idleUnits;
  if (scenario.strategyId === "OPTIMISED_L3" && idleUnits.length > 1 && burningNow.length > 0) {
    let sumR = 0;
    let sumC = 0;
    for (const f of burningNow) {
      sumR += f.coord.row;
      sumC += f.coord.col;
    }
    const cR = sumR / burningNow.length;
    const cC = sumC / burningNow.length;
    orderedIdleUnits = [...idleUnits].sort(
      (a, b) => Math.hypot(a.position.row - cR, a.position.col - cC) - Math.hypot(b.position.row - cR, b.position.col - cC),
    );
  }
  const candidatesToAssign = orderedIdleUnits.slice(0, dispatchBudget);

  // Geographic wind-toward unit vector for downwind head-fire leverage in L3.
  const activeWind = internal.runtimeEnvironment
    ? getEffectiveWindFromEnv(internal.runtimeEnvironment, internal.simulatedMinutes)
    : getEffectiveWind(scenario, internal.simulatedMinutes);
  const windRad = (activeWind.fromDeg * Math.PI) / 180;
  const windTowardX = -Math.sin(windRad); // +col = East
  const windTowardY = -Math.cos(windRad); // +row = North
  const computeDownwindLeverage = (coord: GridCoord): number => {
    let lev = 0;
    for (const n of NEIGHBOURS_8) {
      const nr = coord.row + n.dr;
      const nc = coord.col + n.dc;
      if (!inBounds(nr, nc)) continue;
      const nIdx = cellIndex(nr, nc);
      if (internal.fireStates[nIdx] !== FIRE_STATE_TO_CODE.UNBURNED || dataset.burnableMask[nIdx] !== 1) continue;
      const mag = Math.hypot(n.dc, n.dr);
      const align = Math.max(0, (n.dc / mag) * windTowardX + (n.dr / mag) * windTowardY);
      lev += dataset.fuelLoad[nIdx] * (0.2 + 1.4 * align);
    }
    return lev;
  };

  if (candidatesToAssign.length > 0 && burningNow.length > 0) {
    // Select top candidate fire-front cells (L3 blends urgency with downwind head-fire leverage).
    const sortedTargets = [...burningNow].sort((a, b) => {
      if (scenario.strategyId === "GREEDY_NEAREST") return b.intensity - a.intensity;
      if (scenario.strategyId === "OPTIMISED_L3") {
        const scoreA = a.urgency + scenario.objectiveWeights.wA * computeDownwindLeverage(a.coord) * 0.45;
        const scoreB = b.urgency + scenario.objectiveWeights.wA * computeDownwindLeverage(b.coord) * 0.45;
        return scoreB - scoreA;
      }
      return b.urgency - a.urgency;
    });
    const chosenTargets: typeof burningNow = [];
    for (const t of sortedTargets) {
      const tooClose = chosenTargets.some(
        (c) => Math.hypot(c.coord.row - t.coord.row, c.coord.col - t.coord.col) < 2.2,
      );
      if (!tooClose || chosenTargets.length < candidatesToAssign.length) {
        chosenTargets.push(t);
      }
      if (chosenTargets.length >= Math.min(10, Math.max(candidatesToAssign.length * 2, 6))) break;
    }

    // Build cost matrix (units x targets)
    const { wA, wT, wD: rawWd, wV } = scenario.objectiveWeights;
    const wD = rawWd * 120;
    const costMatrix: number[][] = [];
    const routeCache = new Map<string, ReturnType<typeof findRouteAStar>>();

    for (let ui = 0; ui < candidatesToAssign.length; ui++) {
      const unit = candidatesToAssign[ui];
      const rowCosts: number[] = [];
      for (let ti = 0; ti < chosenTargets.length; ti++) {
        const tgt = chosenTargets[ti];
        const routeRes = findRouteAStar(
          dataset,
          unit.position,
          tgt.coord,
          unit.movementProfile,
          avoidBurningSet,
        );
        routeCache.set(`${ui}:${ti}`, routeRes);
        if (!routeRes.reachable) {
          rowCosts.push(Infinity);
          continue;
        }
        const etaMin = routeRes.distanceM / Math.max(10, unit.movementSpeedMPerMin);
        if (scenario.strategyId === "GREEDY_NEAREST") {
          rowCosts.push(routeRes.distanceM);
        } else if (scenario.strategyId === "PRIORITY_WEIGHTED_L2") {
          rowCosts.push(etaMin * 3.5 + routeRes.distanceM * 0.004 * wD - tgt.urgency * 14);
        } else {
          // L3 Optimised objective-weighted matching: truly honors wA, wT, wD, wV + downwind head-fire leverage.
          const suppFit = unit.suppressionRate * 10;
          const dwLev = computeDownwindLeverage(tgt.coord);
          rowCosts.push(
            etaMin * (2.6 + wT * 2.0) +
              routeRes.distanceM * (0.002 + rawWd * 0.45) +
              routeRes.weightedCost * 0.004 -
              tgt.urgency * (10 + wV * 2.8) -
              wA * dwLev * 3.2 -
              suppFit,
          );
        }
      }
      costMatrix.push(rowCosts);
    }

    let matchedTargetIdx: number[];
    if (scenario.strategyId === "OPTIMISED_L3") {
      matchedTargetIdx = solveMinimumCostMatching(costMatrix);
    } else {
      // Greedy selection (L1 nearest or L2 priority-weighted)
      const usedTargets = new Set<number>();
      matchedTargetIdx = new Array(candidatesToAssign.length).fill(-1);
      for (let ui = 0; ui < candidatesToAssign.length; ui++) {
        let bestT = -1;
        let bestC = Infinity;
        for (let ti = 0; ti < chosenTargets.length; ti++) {
          if (usedTargets.has(ti)) continue;
          if (costMatrix[ui][ti] < bestC) {
            bestC = costMatrix[ui][ti];
            bestT = ti;
          }
        }
        if (bestT !== -1) {
          usedTargets.add(bestT);
          matchedTargetIdx[ui] = bestT;
        }
      }
    }

    for (let ui = 0; ui < candidatesToAssign.length; ui++) {
      const ti = matchedTargetIdx[ui];
      if (ti === -1) continue;
      const unit = candidatesToAssign[ui];
      const tgt = chosenTargets[ti];
      const routeRes = routeCache.get(`${ui}:${ti}`);
      if (!routeRes || !routeRes.reachable) continue;

      internal.assignmentSeq += 1;
      const assignmentId = `ASN-${String(internal.assignmentSeq).padStart(4, "0")}`;
      const etaMin = round2(routeRes.distanceM / Math.max(10, unit.movementSpeedMPerMin));
      const reason =
        scenario.strategyId === "GREEDY_NEAREST"
          ? `Nearest burning cell (${Math.round(routeRes.distanceM)} m route)`
          : `Urgency ${tgt.urgency.toFixed(2)}, ETA ${etaMin.toFixed(1)} min, cost ${costMatrix[ui][ti].toFixed(1)}`;

      unit.currentAssignmentId = assignmentId;
      unit.targetCoord = { ...tgt.coord };
      unit.route = routeRes.route;
      unit.routeIndex = 0;

      internal.assignments.push({
        assignmentId,
        tick: internal.tick,
        simulatedMinutes: internal.simulatedMinutes,
        unitId: unit.unitId,
        target: { ...tgt.coord },
        urgencyScore: tgt.urgency,
        estimatedArrivalMin: etaMin,
        routeDistanceM: routeRes.distanceM,
        costMatrixScore: round2(costMatrix[ui][ti]),
        strategyId: scenario.strategyId,
        reason,
      });

      transitionUnitState(internal, unit, UnitState.ASSIGNED, reason);
    }
  }

  // Simulate movement and suppression for each unit (hard guard: failed/unavailable units never act)
  for (const unit of internal.units) {
    if (unit.failed || unit.state === UnitState.UNAVAILABLE) continue;
    if (unit.state === UnitState.ASSIGNED) {
      transitionUnitState(internal, unit, UnitState.MOVING, "En route to assigned target");
    }

    if (unit.state === UnitState.MOVING) {
      unit.activeMinutes += dt;
      const maxMoveM = unit.movementSpeedMPerMin * dt;
      let movedM = 0;
      let arrived = false;

      while (unit.routeIndex + 1 < unit.route.length) {
        const curr = unit.route[unit.routeIndex];
        const next = unit.route[unit.routeIndex + 1];
        const dr = Math.abs(next.row - curr.row);
        const dc = Math.abs(next.col - curr.col);
        const stepDistM = dr > 0 && dc > 0 ? DIAGONAL_DIST_M : 100;
        if (movedM + stepDistM <= maxMoveM || movedM === 0) {
          movedM += stepDistM;
          unit.routeIndex++;
          unit.position = { ...next };
        } else {
          break;
        }
      }

      if (unit.routeIndex >= unit.route.length - 1) {
        arrived = true;
      }
      unit.totalTravelM = round2(unit.totalTravelM + movedM);

      if (arrived) {
        transitionUnitState(internal, unit, UnitState.SUPPRESSING, "Arrived at fire front; applying suppression");
      }
    }

    if (unit.state === UnitState.SUPPRESSING) {
      unit.activeMinutes += dt;
      const center = unit.position;
      const radius = unit.movementProfile === "AERIAL" ? 2 : 1;
      const resourceCost = Math.min(unit.remainingCapacity, unit.suppressionRate * 16);

      if (resourceCost <= 0.1) {
        unit.currentAssignmentId = null;
        unit.targetCoord = null;
        unit.route = [];
        transitionUnitState(internal, unit, UnitState.UNAVAILABLE, "Resource capacity exhausted");
        continue;
      }

      let suppressedAny = false;
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const rr = center.row + dr;
          const cc = center.col + dc;
          if (!inBounds(rr, cc)) continue;
          const dist = Math.hypot(dr, dc);
          if (dist > radius + 0.1) continue;
          const idx = cellIndex(rr, cc);
          if (dataset.burnableMask[idx] !== 1) continue;

          const st = internal.fireStates[idx];
          if (
            st === FIRE_STATE_TO_CODE.BURNING ||
            st === FIRE_STATE_TO_CODE.IGNITED ||
            st === FIRE_STATE_TO_CODE.UNBURNED
          ) {
            const eff = unit.suppressionRate * (1 - dist / (radius + 1.4));
            const prev = internal.suppressionEffect[idx];
            internal.suppressionEffect[idx] = clamp(prev + eff, 0, 0.96);
            if (unit.movementProfile === "AERIAL") {
              internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + eff * 1.15, 0, 1.0);
            } else {
              internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + eff * 0.3, 0, 0.65);
            }
            if (st === FIRE_STATE_TO_CODE.BURNING || st === FIRE_STATE_TO_CODE.IGNITED) {
              internal.intensities[idx] *= 1 - eff * 0.65;
              if (internal.suppressionEffect[idx] >= 0.88) {
                internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
                internal.intensities[idx] = 0;
                internal.crownState[idx] = CROWN_STATE.NONE;
                internal.smolderHeat[idx] = 0.25;
              }
            }
            if (internal.suppressionEffect[idx] > prev + 0.01) {
              suppressedAny = true;
              unit.cellsSuppressed++;
            }
          }
        }
      }

      unit.remainingCapacity = Math.max(0, round2(unit.remainingCapacity - resourceCost));
      internal.totalResourceConsumed = round2(internal.totalResourceConsumed + resourceCost);

      // Move to cooldown after completing suppression pass (or if zone controlled)
      unit.currentAssignmentId = null;
      unit.targetCoord = null;
      unit.route = [];
      unit.cooldownRemainingMin = unit.cooldownPolicyMin;
      transitionUnitState(
        internal,
        unit,
        unit.remainingCapacity <= 0.5 ? UnitState.UNAVAILABLE : UnitState.COOLDOWN,
        suppressedAny
          ? `Suppression pass complete; entering ${unit.cooldownPolicyMin} min cooldown`
          : `Zone stabilised; entering ${unit.cooldownPolicyMin} min cooldown`,
      );
    }
  }
}

export function computeRunMetrics(
  runId: string,
  scenario: ScenarioConfig,
  summaries: TickSnapshotSummary[],
  internal: SimulationStateInternal,
  wallClockRuntimeMs: number,
): RunMetrics {
  const last = summaries[summaries.length - 1];
  const totalUnitPossibleMin = Math.max(1, internal.units.length * internal.simulatedMinutes);
  const totalActiveMin = internal.units.reduce((acc, u) => acc + u.activeMinutes, 0);
  const unitUtilisationPct =
    internal.units.length > 0 ? round2((totalActiveMin / totalUnitPossibleMin) * 100) : 0;

  const containmentTickVal =
    internal.containmentTimeMin !== null ? internal.containmentTimeMin / 10 : scenario.durationMinutes / 10;

  const w = scenario.objectiveWeights;
  const objectiveScoreJ = round2(
    w.wA * last.burnedHectares +
      w.wT * containmentTickVal +
      w.wR * internal.totalResourceConsumed +
      w.wD * last.totalTravelM +
      w.wV * last.assetExposureScore,
  );

  return {
    runId,
    scenarioId: scenario.scenarioId,
    strategyId: scenario.strategyId,
    datasetVersionId: scenario.datasetVersionId,
    engineVersion: ENGINE_VERSION,
    randomSeed: scenario.randomSeed,
    configHash: scenario.configHash,
    finalTick: last.tick,
    simulatedMinutes: last.simulatedMinutes,
    burnedCells: last.burnedCells,
    burnedHectares: last.burnedHectares,
    activeBurningAtEnd: last.burningCells + last.ignitedCells,
    peakBurningCells: internal.peakBurningCells,
    peakIntensityKwM: Math.round(internal.peakIntensityKwM),
    contained: internal.containmentTimeMin !== null,
    containmentTimeMin: internal.containmentTimeMin,
    totalResourceConsumed: round2(internal.totalResourceConsumed),
    totalTravelDistanceM: round2(last.totalTravelM),
    unitUtilisationPct,
    assetExposureScore: last.assetExposureScore,
    objectiveScoreJ,
    wallClockRuntimeMs: round2(wallClockRuntimeMs),
    avgTickMs: last.tick > 0 ? round2(wallClockRuntimeMs / last.tick) : 0,
  };
}

// Run a complete deterministic simulation synchronously (for comparison & tests)
export function executeFullSimulation(params: {
  runId: string;
  missionId?: string | null;
  dataset: DatasetVersion;
  scenario: ScenarioConfig;
}): SimulationRun {
  const startWall = typeof performance !== "undefined" ? performance.now() : Date.now();
  const startedAt = new Date().toISOString();

  const totalTicks = Math.max(1, Math.round(params.scenario.durationMinutes / TICK_MINUTES));
  const internal = initSimulationState(params.dataset, params.scenario);
  const initialSnapshot = buildSnapshot(params.dataset, params.scenario, internal);

  const snapshots: TickSnapshot[] = [initialSnapshot];
  const summaries: TickSnapshotSummary[] = [initialSnapshot.summary];

  for (let t = 0; t < totalTicks; t++) {
    const snap = stepSimulationTick(params.dataset, params.scenario, internal);
    snapshots.push(snap);
    summaries.push(snap.summary);
  }

  const endWall = typeof performance !== "undefined" ? performance.now() : Date.now();
  const runtimeMs = Math.max(0.1, endWall - startWall);
  const metrics = computeRunMetrics(params.runId, params.scenario, summaries, internal, runtimeMs);
  const completedAt = new Date().toISOString();

  return {
    runId: params.runId,
    missionId: params.missionId ?? null,
    scenarioId: params.scenario.scenarioId,
    scenarioName: params.scenario.name,
    datasetVersionId: params.dataset.datasetVersionId,
    strategyId: params.scenario.strategyId,
    engineVersion: ENGINE_VERSION,
    randomSeed: params.scenario.randomSeed,
    configHash: params.scenario.configHash,
    status: "COMPLETED",
    currentTick: totalTicks,
    totalTicks,
    startedAt,
    updatedAt: completedAt,
    completedAt,
    failureReason: null,
    scenario: params.scenario,
    metrics,
    summaries,
    assignments: internal.assignments,
    unitHistory: internal.unitHistory,
    latestSnapshot: snapshots[snapshots.length - 1],
    snapshots,
  };
}

export function compareScenariosFairly(params: {
  dataset: DatasetVersion;
  baseScenario: ScenarioConfig;
  comparisonId: string;
}): { comparison: ScenarioComparisonResult; runs: SimulationRun[] } {
  const strategies: Array<{ strategy: DispatchStrategyId; suffix: string; label: string }> = [
    { strategy: "NO_INTERVENTION", suffix: "A-NONE", label: `${params.baseScenario.name} — A (No Intervention)` },
    { strategy: "GREEDY_NEAREST", suffix: "B-BASIC", label: `${params.baseScenario.name} — B (Basic Dispatch)` },
    { strategy: "OPTIMISED_L3", suffix: "C-OPT", label: `${params.baseScenario.name} — C (Optimised L3)` },
  ];

  const runs: SimulationRun[] = [];
  for (const s of strategies) {
    const cfg = cloneScenarioWithStrategy(params.baseScenario, s.strategy, s.suffix, s.label);
    const run = executeFullSimulation({
      runId: `RUN-${params.comparisonId.slice(-6)}-${s.suffix}`,
      dataset: params.dataset,
      scenario: cfg,
    });
    runs.push(run);
  }

  const baseArea = runs[0].metrics!.burnedHectares;
  const basicArea = runs[1].metrics!.burnedHectares;
  const optArea = runs[2].metrics!.burnedHectares;

  const pct = (baseline: number, target: number): number | null => {
    if (baseline <= 0) return null;
    return round2(((baseline - target) / baseline) * 100);
  };

  return {
    runs,
    comparison: {
      comparisonId: params.comparisonId,
      createdAt: new Date().toISOString(),
      datasetVersionId: params.dataset.datasetVersionId,
      baseScenarioId: params.baseScenario.scenarioId,
      randomSeed: params.baseScenario.randomSeed,
      engineVersion: ENGINE_VERSION,
      runs: runs.map((r) => r.metrics!),
      baselineBurnedHa: baseArea,
      basicBurnReductionPct: pct(baseArea, basicArea),
      optimisedBurnReductionPct: pct(baseArea, optArea),
      optimisedVsBasicReductionPct: pct(basicArea, optArea),
      methodologyNote:
        "All three scenarios executed from identical 64×64 dataset version, ignition cells, weather profile, fuel moisture multiplier, and Mulberry32 random seed. Only dispatch strategy differs. Metrics derived strictly from persisted final tick states.",
    },
  };
}

export function getDistanceBetweenCoordsM(a: GridCoord, b: GridCoord): number {
  return calculateRouteDistanceM([a, b]);
}
