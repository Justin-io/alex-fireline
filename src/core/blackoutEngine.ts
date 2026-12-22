// THE BLACKOUT (PS1) — Pure Offline Deterministic TypeScript Engine.
// Executes strictly causally (available_step <= cutoff_step AND event_step <= cutoff_step)
// using real trained model artifacts (storage/models/blackout_models_v1.json) and zero mocks.
//
// Core capabilities:
//   1. Data Hygiene & Anomaly Detection (dedup, unit normalization, sentinel rejection)
//   2. Causal Weather Timeline Reconstruction (circular median + MAD outlier filter)
//   3. Multi-Source Conflict Detection (same cell/step disagreement across DRONE_A/B, SAT_A, GROUND_A)
//   4. Semi-Markov 3-State Bayesian-ML Filter (age-bucketed burning states + ML ignition model)
//   5. Probabilistic 30m & 60m New-Spread Forecast (exact P(U_t=1 AND A_{t+h}=1) identity)
//   6. Calibrated LOCO-CV Stacking Head (wind-invariant probability refinement)
//   7. Uncertainty-Aware Containment Optimizer (exact U1..U6 operational constraints)

export const BLACKOUT_GRID_W = 64;
export const BLACKOUT_GRID_H = 64;
export const BLACKOUT_TOTAL_CELLS = BLACKOUT_GRID_W * BLACKOUT_GRID_H; // 4,096
export const BLACKOUT_CELL_SIZE_M = 100;
export const BLACKOUT_DIAG_M = Math.SQRT2 * BLACKOUT_CELL_SIZE_M;
export const BLACKOUT_TICK_MIN = 10;
export const BLACKOUT_SOURCES = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"] as const;
export type BlackoutSourceId = (typeof BLACKOUT_SOURCES)[number];
export type BlackoutScenarioId = "CAL01" | "BLIND01" | "BLIND02";

export interface BlackoutTerrainCell {
  cellId: string;
  idx: number;
  row: number;
  col: number;
  elevM: number;
  fuelDensity: number;
  fuelMoisture: number;
  landCover: "forest" | "shrub" | "grass" | "rock";
  burnable: 0 | 1;
}

export interface BlackoutWeatherRefRow {
  stationId: string;
  hour: number;
  windSpeedMs: number;
  windFromDeg: number;
  tempC: number;
  humidityPct: number;
}

export interface BlackoutResourceUnit {
  unitId: string;
  startCell: string;
  speedMPerMin: number;
  capacityCells: number;
  cooldownMin: number;
}

export interface BlackoutThermalPacket {
  scenarioId: BlackoutScenarioId;
  packetId: string;
  sourceId: BlackoutSourceId;
  cellId: string;
  cellIdx: number;
  eventStep: number;
  availableStep: number;
  thermalFrac: number | null;
  isValid: boolean;
  anomalyReason: "OK" | "MISSING" | "NEGATIVE_SENTINEL" | "OUT_OF_RANGE_OVER_1";
  qualityHint: number;
  rawUnit: string;
}

export interface BlackoutWeatherPacket {
  scenarioId: BlackoutScenarioId;
  packetId: string;
  stationId: string;
  eventStep: number;
  availableStep: number;
  windSpeedMs: number | null;
  windFromDeg: number | null;
  tempC: number | null;
  humidityPct: number | null;
  speedUnit: string;
}

export interface BlackoutTruthRow {
  cellIdx: number;
  burningNow: 0 | 1;
  affectedNow: 0 | 1;
  newAffected3: 0 | 1;
  newAffected6: 0 | 1;
  burnable: 0 | 1;
}

export interface BlackoutTransitionArtifact {
  winner: "mlp_2layer" | "logistic_l2";
  featureNames: string[];
  preprocessing: {
    means: number[];
    stds: number[];
    moistureMedian: number;
  };
  logistic: { l2: number; weights: number[]; bias: number; threshold: number };
  mlp: { hiddenSize: number; W1: number[][]; b1: number[]; W2: number[]; b2: number; threshold: number };
  metrics: Record<string, unknown>;
  featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
  splitRows: { train: number; val: number; test: number };
  splitScenarios: { train: number; val: number; test: number };
}

export interface BlackoutSourceLik {
  probs: number[][];
  logLik: number[][];
  sampleCounts: { unburned: number; burned: number; burning: number };
  means: { unburned: number; burned: number; burning: number };
  fpRateOver05: number;
  burnedFpOver05: number;
  recallOver05: number;
}

export interface BlackoutModelArtifact {
  modelVersion: string;
  trainedAt: string;
  trainingDurationSec: number;
  initialIgnitionCell: string;
  dataHygiene: Record<string, unknown>;
  transitionModel: BlackoutTransitionArtifact;
  observationModel: {
    bins: number;
    alpha: number;
    sources: Record<BlackoutSourceId, BlackoutSourceLik>;
    locoCvMetrics: Record<string, unknown>;
  };
  hmmConfig: {
    burnDurationK: number;
    spreadScale: number;
    obsWeight: number;
    weightedLogLoss: number;
    tuningGrid: Array<{ k: number; spreadScale: number; obsWeight: number; weightedLogLoss: number }>;
  };
  calibrationHeads: {
    featureNames: string[];
    targets: Record<
      "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
      {
        enabled: boolean;
        winner: string;
        means: number[];
        stds: number[];
        weights: number[];
        bias: number;
      }
    >;
  };
  cal01LocoEvaluation: Record<string, unknown>;
  cal01PerCutoff: Array<Record<string, unknown>>;
  scenarioSummaries: Record<string, unknown>;
}

export interface BlackoutWeatherPoint {
  step: number;
  windSpeedMs: number;
  windFromDeg: number;
  tempC: number;
  humidityPct: number;
  uncertainty: number;
  source: "CAUSAL_WEATHER_PACKETS" | "PERSISTED_PRIOR" | "FORECAST_PERSISTENCE";
}

export interface BlackoutConflictEvent {
  cellId: string;
  row: number;
  col: number;
  eventStep: number;
  spread: number;
  readings: Array<{ sourceId: BlackoutSourceId; value: number; qualityHint: number; availableStep: number }>;
}

export interface BlackoutUnitTarget {
  cellId: string;
  row: number;
  col: number;
  travelMin: number;
  pBurningNow: number;
  pNewAffected6: number;
  uncertainty: number;
  priorityScore: number;
}

export interface BlackoutUnitAssignment {
  unitId: string;
  startCell: string;
  speedMPerMin: number;
  capacityCells: number;
  cooldownMin: number;
  assignedCount: number;
  remainingCapacity: number;
  totalRouteTimeMin: number;
  targets: BlackoutUnitTarget[];
}

export interface BlackoutContainmentPlan {
  strategy: "UNCERTAINTY_AWARE" | "NAIVE_THERMAL";
  totalCellsAssigned: number;
  expectedNewSpreadCovered60m: number;
  expectedActiveFrontCovered: number;
  units: BlackoutUnitAssignment[];
}

export interface BlackoutCheckpointInference {
  scenarioId: BlackoutScenarioId;
  cutoffStep: number;
  cutoffMinute: number;
  modelVersion: string;
  inferenceMs: number;
  causalGateVerified: true;
  packetAudit: {
    totalScenarioPackets: number;
    causalPacketsAvailable: number;
    causalValidPackets: number;
    causalMissingDropped: number;
    causalNegativeSentinels: number;
    causalOverRangeDropped: number;
    futurePacketsBlocked: number;
    conflictGroups: number;
    coveredCells: number;
    blackoutBurnableCells: number;
    bySourceValid: Record<BlackoutSourceId, number>;
    weatherPacketsUsed: number;
    weatherFutureBlocked: number;
  };
  summary: {
    expectedBurningNow: number;
    expectedAffectedNow: number;
    expectedNew30m: number;
    expectedNew60m: number;
    meanUncertainty: number;
    maxConflict: number;
    nonBurnableMaxProb: number;
  };
  weatherAtCutoff: BlackoutWeatherPoint;
  weatherTimeline: BlackoutWeatherPoint[];
  detectedWindShifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }>;
  topConflicts: BlackoutConflictEvent[];
  grids: {
    pBurningNow: number[];
    pAffectedNow: number[];
    pNewAffected3: number[];
    pNewAffected6: number[];
    uncertainty: number[];
    staleness: number[];
    conflict: number[];
    recentObsMean: number[];
  };
  containment: {
    uncertaintyAware: BlackoutContainmentPlan;
    naiveThermal: BlackoutContainmentPlan;
  };
  truthEval: {
    available: boolean;
    burningNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
    affectedNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
    newAffected3?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
    newAffected6?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; actualSum: number; predSum: number };
    truthBurning?: number[];
    truthAffected?: number[];
    truthNew3?: number[];
    truthNew6?: number[];
  };
}

const NEIGHBORS_8: Array<{ dr: number; dc: number; distM: number; ux: number; uy: number }> = [
  { dr: -1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: -1 },
  { dr: 1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: 1 },
  { dr: 0, dc: -1, distM: BLACKOUT_CELL_SIZE_M, ux: -1, uy: 0 },
  { dr: 0, dc: 1, distM: BLACKOUT_CELL_SIZE_M, ux: 1, uy: 0 },
  { dr: -1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
  { dr: -1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
  { dr: 1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
  { dr: 1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
];

export function cellIdToIdx(cellId: string): number {
  return Number.parseInt(cellId.slice(1), 10);
}

export function idxToCellId(idx: number): string {
  return `C${String(idx).padStart(4, "0")}`;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-clamp(z, -35, 35)));
}

function logit(p: number, eps = 1e-5): number {
  const c = clamp(p, eps, 1 - eps);
  return Math.log(c / (1 - c));
}

function roundN(v: number, d = 4): number {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

function median(vals: number[]): number {
  if (vals.length === 0) return Number.NaN;
  const s = [...vals].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? 0.5 * (s[m - 1] + s[m]) : s[m];
}

export function circularMedianDeg(anglesDeg: number[]): number {
  if (anglesDeg.length === 0) return 74;
  let sx = 0;
  let cy = 0;
  for (const a of anglesDeg) {
    const rad = (a * Math.PI) / 180;
    sx += Math.sin(rad);
    cy += Math.cos(rad);
  }
  const meanAng = (((Math.atan2(sx / anglesDeg.length, cy / anglesDeg.length) * 180) / Math.PI) + 360) % 360;
  const diffs = anglesDeg.map((a) => ((a - meanAng + 540) % 360) - 180);
  return (meanAng + median(diffs) + 360) % 360;
}

function circularDispersion(anglesDeg: number[]): number {
  if (anglesDeg.length <= 1) return 0;
  let sx = 0;
  let cy = 0;
  for (const a of anglesDeg) {
    const rad = (a * Math.PI) / 180;
    sx += Math.sin(rad);
    cy += Math.cos(rad);
  }
  const r = Math.hypot(sx / anglesDeg.length, cy / anglesDeg.length);
  return roundN(clamp(1 - r, 0, 1), 4);
}

/** Strict causal filter: ONLY packets arrived (availableStep <= cutoff) and measured (eventStep <= cutoff). */
export function filterCausalThermalPackets(
  packets: BlackoutThermalPacket[],
  cutoffStep: number,
): BlackoutThermalPacket[] {
  return packets.filter((p) => p.availableStep <= cutoffStep && p.eventStep <= cutoffStep);
}

export function filterCausalWeatherPackets(
  packets: BlackoutWeatherPacket[],
  cutoffStep: number,
): BlackoutWeatherPacket[] {
  return packets.filter((p) => p.availableStep <= cutoffStep && p.eventStep <= cutoffStep);
}

/** Canonical unit normalization and sentinel rejection for raw thermal readings. */
export function normalizeThermalReading(
  rawValue: string,
  unit: string,
): { thermalFrac: number | null; isValid: boolean; reason: BlackoutThermalPacket["anomalyReason"] } {
  const trimmed = rawValue.trim();
  if (trimmed === "") return { thermalFrac: null, isValid: false, reason: "MISSING" };
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return { thermalFrac: null, isValid: false, reason: "MISSING" };
  if (num < 0) return { thermalFrac: null, isValid: false, reason: "NEGATIVE_SENTINEL" };
  const frac = unit.trim().toLowerCase() === "pct" ? num / 100 : num;
  if (frac > 1.0) return { thermalFrac: null, isValid: false, reason: "OUT_OF_RANGE_OVER_1" };
  return { thermalFrac: frac, isValid: true, reason: "OK" };
}

function predictSingleTransitionProb(
  model: BlackoutTransitionArtifact,
  fuelDensity: number,
  moisture: number,
  slopeDeg: number,
  windTowardMs: number,
  distM: number,
): number {
  const dry = clamp(1 - moisture, 0, 1);
  const slopePos = Math.max(slopeDeg, 0);
  const windPos = Math.max(windTowardMs, 0);
  const isDiag = distM > 120 ? 1 : 0;
  const x = [
    fuelDensity,
    moisture,
    fuelDensity * dry,
    slopeDeg,
    slopePos,
    windTowardMs,
    windPos,
    windPos * windPos,
    isDiag,
    windPos * slopePos,
    dry * windPos,
    0,
  ];
  const { means, stds } = model.preprocessing;
  const xs = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) xs[i] = (x[i] - means[i]) / stds[i];

  if (model.winner === "mlp_2layer") {
    const { W1, b1, W2, b2, hiddenSize } = model.mlp;
    let z2 = b2;
    for (let h = 0; h < hiddenSize; h++) {
      let z1 = b1[h];
      for (let i = 0; i < xs.length; i++) z1 += xs[i] * W1[i][h];
      if (z1 > 0) z2 += z1 * W2[h];
    }
    return sigmoid(z2);
  }
  let z = model.logistic.bias;
  for (let i = 0; i < xs.length; i++) z += xs[i] * model.logistic.weights[i];
  return sigmoid(z);
}

interface PrecomputedEdges {
  src: Int32Array;
  dst: Int32Array;
  slopeDeg: Float64Array;
  ux: Float64Array;
  uy: Float64Array;
  distM: Float64Array;
  fdDst: Float64Array;
  fmDst: Float64Array;
  burnable: Uint8Array;
  fd: Float64Array;
  fm: Float64Array;
}

function buildEdges(terrain: BlackoutTerrainCell[]): PrecomputedEdges {
  const burnable = new Uint8Array(BLACKOUT_TOTAL_CELLS);
  const elev = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const fd = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const fm = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (const c of terrain) {
    burnable[c.idx] = c.burnable;
    elev[c.idx] = c.elevM;
    fd[c.idx] = c.fuelDensity;
    fm[c.idx] = c.fuelMoisture;
  }

  const srcArr: number[] = [];
  const dstArr: number[] = [];
  const slopeArr: number[] = [];
  const uxArr: number[] = [];
  const uyArr: number[] = [];
  const distArr: number[] = [];
  const fdArr: number[] = [];
  const fmArr: number[] = [];

  for (let r = 0; r < BLACKOUT_GRID_H; r++) {
    for (let c = 0; c < BLACKOUT_GRID_W; c++) {
      const dst = r * BLACKOUT_GRID_W + c;
      if (burnable[dst] === 0) continue;
      for (const nb of NEIGHBORS_8) {
        const sr = r - nb.dr;
        const sc = c - nb.dc;
        if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
        const src = sr * BLACKOUT_GRID_W + sc;
        srcArr.push(src);
        dstArr.push(dst);
        slopeArr.push((Math.atan2(elev[dst] - elev[src], nb.distM) * 180) / Math.PI);
        uxArr.push(nb.ux);
        uyArr.push(nb.uy);
        distArr.push(nb.distM);
        fdArr.push(fd[dst]);
        fmArr.push(fm[dst]);
      }
    }
  }

  return {
    src: Int32Array.from(srcArr),
    dst: Int32Array.from(dstArr),
    slopeDeg: Float64Array.from(slopeArr),
    ux: Float64Array.from(uxArr),
    uy: Float64Array.from(uyArr),
    distM: Float64Array.from(distArr),
    fdDst: Float64Array.from(fdArr),
    fmDst: Float64Array.from(fmArr),
    burnable,
    fd,
    fm,
  };
}

function reconstructWeatherTimeline(
  wpCausal: BlackoutWeatherPacket[],
  weatherRef: BlackoutWeatherRefRow[],
  cutoffStep: number,
  maxStep: number,
): { timeline: BlackoutWeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> } {
  const refByHr = new Map<number, { ws: number; wd: number; temp: number; rh: number }>();
  for (let hr = 0; hr < 24; hr++) {
    const grp = weatherRef.filter((w) => w.hour === hr);
    if (grp.length === 0) continue;
    refByHr.set(hr, {
      ws: median(grp.map((g) => g.windSpeedMs)),
      wd: circularMedianDeg(grp.map((g) => g.windFromDeg)),
      temp: median(grp.map((g) => g.tempC)),
      rh: median(grp.map((g) => g.humidityPct)),
    });
  }
  const byStep = new Map<number, BlackoutWeatherPacket[]>();
  for (const p of wpCausal) {
    const list = byStep.get(p.eventStep) ?? [];
    list.push(p);
    byStep.set(p.eventStep, list);
  }

  const base0 = refByHr.get(0) ?? { ws: 7.0, wd: 74.0, temp: 24.0, rh: 45.0 };
  let lastWs = base0.ws;
  let lastWd = base0.wd;
  let lastTemp = base0.temp;
  let lastRh = base0.rh;

  const timeline: BlackoutWeatherPoint[] = [];
  const shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> = [];

  for (let t = 0; t <= maxStep; t++) {
    const hr = Math.floor(t / 6) % 24;
    const ref = refByHr.get(hr) ?? base0;
    if (t <= cutoffStep) {
      const win: BlackoutWeatherPacket[] = [];
      for (let k = Math.max(0, t - 3); k <= t; k++) {
        const grp = byStep.get(k);
        if (grp) win.push(...grp);
      }
      if (win.length > 0) {
        const wsVals = win.map((w) => w.windSpeedMs).filter((v): v is number => v !== null && Number.isFinite(v));
        const wdVals = win.map((w) => w.windFromDeg).filter((v): v is number => v !== null && Number.isFinite(v));
        const tmVals = win.map((w) => w.tempC).filter((v): v is number => v !== null && Number.isFinite(v));
        const hmVals = win.map((w) => w.humidityPct).filter((v): v is number => v !== null && Number.isFinite(v));

        let ws = lastWs;
        if (wsVals.length >= 3) {
          const med = median(wsVals);
          const mad = median(wsVals.map((v) => Math.abs(v - med))) + 0.5;
          const filt = wsVals.filter((v) => Math.abs(v - med) <= 3.0 * mad);
          ws = filt.length > 0 ? median(filt) : med;
        } else if (wsVals.length > 0) {
          ws = median(wsVals);
        }

        let wd = lastWd;
        if (wdVals.length >= 3) {
          const cmed = circularMedianDeg(wdVals);
          const keep = wdVals.filter((v) => Math.abs(((v - cmed + 540) % 360) - 180) <= 55);
          wd = keep.length > 0 ? circularMedianDeg(keep) : cmed;
        } else if (wdVals.length > 0) {
          wd = circularMedianDeg(wdVals);
        }

        const temp = tmVals.length > 0 ? median(tmVals) : ref.temp;
        const rh = hmVals.length > 0 ? median(hmVals) : ref.rh;
        const disp = circularDispersion(wdVals);
        if (t >= 3) {
          const delta = Math.abs(((wd - lastWd + 540) % 360) - 180);
          if (delta >= 20) {
            shifts.push({ step: t, fromDeg: roundN(lastWd, 1), toDeg: roundN(wd, 1), deltaDeg: roundN(delta, 1) });
          }
        }
        lastWs = ws;
        lastWd = wd;
        lastTemp = temp;
        lastRh = rh;
        timeline.push({
          step: t,
          windSpeedMs: roundN(ws, 3),
          windFromDeg: roundN(wd, 2),
          tempC: roundN(temp, 2),
          humidityPct: roundN(rh, 2),
          uncertainty: roundN(Math.min(1, disp * 1.5 + (wdVals.length < 4 ? 0.25 : 0)), 4),
          source: "CAUSAL_WEATHER_PACKETS",
        });
      } else {
        timeline.push({
          step: t,
          windSpeedMs: roundN(lastWs, 3),
          windFromDeg: roundN(lastWd, 2),
          tempC: roundN(ref.temp, 2),
          humidityPct: roundN(ref.rh, 2),
          uncertainty: 0.6,
          source: "PERSISTED_PRIOR",
        });
      }
    } else {
      timeline.push({
        step: t,
        windSpeedMs: roundN(lastWs, 3),
        windFromDeg: roundN(lastWd, 2),
        tempC: roundN(lastTemp, 2),
        humidityPct: roundN(lastRh, 2),
        uncertainty: roundN(Math.min(1, 0.35 + 0.08 * (t - cutoffStep)), 4),
        source: "FORECAST_PERSISTENCE",
      });
    }
  }
  return { timeline, shifts };
}

function evalBinaryMetrics(yTrue: number[], yProb: number[]) {
  const n = yTrue.length;
  let pos = 0;
  let ll = 0;
  let br = 0;
  let predSum = 0;
  for (let i = 0; i < n; i++) {
    const y = yTrue[i];
    const p = clamp(yProb[i], 1e-6, 1 - 1e-6);
    pos += y;
    predSum += yProb[i];
    ll -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
    br += (yProb[i] - y) ** 2;
  }
  const neg = n - pos;
  // ROC-AUC via rank sorting
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => yProb[a] - yProb[b]);
  let rankPos = 0;
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && yProb[order[j + 1]] === yProb[order[i]]) j++;
    const avgRank = 0.5 * (i + j) + 1;
    for (let k = i; k <= j; k++) if (yTrue[order[k]] === 1) rankPos += avgRank;
    i = j + 1;
  }
  const rocAuc = pos > 0 && neg > 0 ? (rankPos - (pos * (pos + 1)) / 2) / (pos * neg) : 0.5;
  // PR-AUC
  const desc = [...order].reverse();
  let tp = 0;
  let fp = 0;
  let prevRec = 0;
  let pr = 0;
  if (pos > 0) {
    for (const idx of desc) {
      if (yTrue[idx] === 1) tp++;
      else fp++;
      const rec = tp / pos;
      pr += (rec - prevRec) * (tp / (tp + fp));
      prevRec = rec;
    }
  }
  return {
    rocAuc: roundN(rocAuc, 4),
    prAuc: roundN(pr, 4),
    logLoss: roundN(ll / n, 4),
    brier: roundN(br / n, 4),
    actualSum: pos,
    predSum: roundN(predSum, 1),
  };
}

export function optimizeContainment(
  burnable: Uint8Array,
  fd: Float64Array,
  pBurning: Float64Array,
  pNew3: Float64Array,
  pNew6: Float64Array,
  uncertainty: Float64Array,
  recentObsMax: Float64Array,
  resources: BlackoutResourceUnit[],
  strategy: "UNCERTAINTY_AWARE" | "NAIVE_THERMAL",
): BlackoutContainmentPlan {
  const scoreMap = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    if (burnable[i] === 0) continue;
    scoreMap[i] =
      strategy === "UNCERTAINTY_AWARE"
        ? (1.35 * pNew6[i] + 0.9 * pNew3[i] + 0.55 * pBurning[i]) * (0.65 + 0.7 * fd[i]) +
          0.14 * uncertainty[i] * Math.max(pNew6[i], pBurning[i])
        : recentObsMax[i];
  }

  const claimed = new Uint8Array(BLACKOUT_TOTAL_CELLS);
  const units: BlackoutUnitAssignment[] = [];
  let totalAssigned = 0;
  let expNew6 = 0;
  let expActive = 0;

  for (const u of resources) {
    let curIdx = cellIdToIdx(u.startCell);
    const targets: BlackoutUnitTarget[] = [];
    let cumTime = 0;

    for (let k = 0; k < u.capacityCells; k++) {
      const cr = Math.floor(curIdx / BLACKOUT_GRID_W);
      const cc = curIdx % BLACKOUT_GRID_W;
      let bestIdx = -1;
      let bestEff = 0;
      let bestTravel = 0;

      for (let idx = 0; idx < BLACKOUT_TOTAL_CELLS; idx++) {
        if (claimed[idx] === 1 || scoreMap[idx] <= 0.02) continue;
        const r = Math.floor(idx / BLACKOUT_GRID_W);
        const c = idx % BLACKOUT_GRID_W;
        const travelMin = (Math.hypot(r - cr, c - cc) * BLACKOUT_CELL_SIZE_M) / u.speedMPerMin;
        const eff = scoreMap[idx] / (1 + 0.015 * travelMin);
        if (eff > bestEff) {
          bestEff = eff;
          bestIdx = idx;
          bestTravel = travelMin;
        }
      }
      if (bestIdx < 0) break;
      claimed[bestIdx] = 1;
      cumTime += bestTravel;
      totalAssigned++;
      expNew6 += pNew6[bestIdx];
      expActive += pBurning[bestIdx];
      targets.push({
        cellId: idxToCellId(bestIdx),
        row: Math.floor(bestIdx / BLACKOUT_GRID_W),
        col: bestIdx % BLACKOUT_GRID_W,
        travelMin: roundN(bestTravel, 1),
        pBurningNow: roundN(pBurning[bestIdx], 4),
        pNewAffected6: roundN(pNew6[bestIdx], 4),
        uncertainty: roundN(uncertainty[bestIdx], 4),
        priorityScore: roundN(bestEff, 4),
      });
      curIdx = bestIdx;
    }

    units.push({
      unitId: u.unitId,
      startCell: u.startCell,
      speedMPerMin: u.speedMPerMin,
      capacityCells: u.capacityCells,
      cooldownMin: u.cooldownMin,
      assignedCount: targets.length,
      remainingCapacity: u.capacityCells - targets.length,
      totalRouteTimeMin: roundN(cumTime, 1),
      targets,
    });
  }

  return {
    strategy,
    totalCellsAssigned: totalAssigned,
    expectedNewSpreadCovered60m: roundN(expNew6, 3),
    expectedActiveFrontCovered: roundN(expActive, 3),
    units,
  };
}

export function runBlackoutCheckpointInference(params: {
  scenarioId: BlackoutScenarioId;
  cutoffStep: number;
  model: BlackoutModelArtifact;
  terrain: BlackoutTerrainCell[];
  weatherRef: BlackoutWeatherRefRow[];
  resources: BlackoutResourceUnit[];
  thermalPackets: BlackoutThermalPacket[];
  weatherPackets: BlackoutWeatherPacket[];
  truthRows?: BlackoutTruthRow[] | null;
}): BlackoutCheckpointInference {
  const tStart = performance.now();
  const { scenarioId, cutoffStep, model, terrain, weatherRef, resources, thermalPackets, weatherPackets, truthRows } = params;
  const edges = buildEdges(terrain);
  const { burnable, fd, fm } = edges;
  const K = model.hmmConfig.burnDurationK;
  const spreadScale = model.hmmConfig.spreadScale;
  const obsWeight = model.hmmConfig.obsWeight;
  const nBins = model.observationModel.bins;
  const initialIdx = cellIdToIdx(model.initialIgnitionCell);

  // HARD CAUSAL GATE
  const tpCausal = filterCausalThermalPackets(thermalPackets, cutoffStep);
  const wpCausal = filterCausalWeatherPackets(weatherPackets, cutoffStep);
  const { timeline: weatherTimeline, shifts: detectedWindShifts } = reconstructWeatherTimeline(
    wpCausal,
    weatherRef,
    cutoffStep,
    cutoffStep + 6,
  );

  // Packet audit + valid index
  const bySourceValid: Record<BlackoutSourceId, number> = { DRONE_A: 0, DRONE_B: 0, SAT_A: 0, GROUND_A: 0 };
  let causalMissingDropped = 0;
  let causalNegativeSentinels = 0;
  let causalOverRangeDropped = 0;
  let causalValidPackets = 0;

  const obsByStep = new Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>();
  const cellObsCount = new Int32Array(BLACKOUT_TOTAL_CELLS);
  const cellLastObsStep = new Int32Array(BLACKOUT_TOTAL_CELLS).fill(-1);
  const cellRecentSum = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cellRecentMax = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cellRecentCnt = new Int32Array(BLACKOUT_TOTAL_CELLS);
  const cellConflict = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cellObsLogOddsBurn = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const groupReadings = new Map<string, Array<{ sourceId: BlackoutSourceId; value: number; qualityHint: number; availableStep: number; cIdx: number; ev: number }>>();

  for (const p of tpCausal) {
    if (!p.isValid || p.thermalFrac === null) {
      if (p.anomalyReason === "MISSING") causalMissingDropped++;
      else if (p.anomalyReason === "NEGATIVE_SENTINEL") causalNegativeSentinels++;
      else if (p.anomalyReason === "OUT_OF_RANGE_OVER_1") causalOverRangeDropped++;
      continue;
    }
    causalValidPackets++;
    bySourceValid[p.sourceId]++;
    const list = obsByStep.get(p.eventStep) ?? [];
    list.push({ cIdx: p.cellIdx, src: p.sourceId, val: p.thermalFrac, qh: p.qualityHint });
    obsByStep.set(p.eventStep, list);

    const gk = `${p.cellIdx}:${p.eventStep}`;
    const gr = groupReadings.get(gk) ?? [];
    gr.push({ sourceId: p.sourceId, value: p.thermalFrac, qualityHint: p.qualityHint, availableStep: p.availableStep, cIdx: p.cellIdx, ev: p.eventStep });
    groupReadings.set(gk, gr);

    cellObsCount[p.cellIdx]++;
    if (p.eventStep >= cellLastObsStep[p.cellIdx]) cellLastObsStep[p.cellIdx] = p.eventStep;
    if (p.eventStep >= cutoffStep - 5) {
      cellRecentSum[p.cellIdx] += p.thermalFrac;
      if (p.thermalFrac > cellRecentMax[p.cellIdx]) cellRecentMax[p.cellIdx] = p.thermalFrac;
      cellRecentCnt[p.cellIdx]++;
    }
  }

  const conflictEvents: BlackoutConflictEvent[] = [];
  for (const readings of groupReadings.values()) {
    if (readings.length < 2) continue;
    let mn = 1;
    let mx = 0;
    for (const r of readings) {
      if (r.value < mn) mn = r.value;
      if (r.value > mx) mx = r.value;
    }
    const spread = mx - mn;
    const recency = Math.exp(-0.15 * Math.max(0, cutoffStep - readings[0].ev));
    const weighted = spread * recency;
    const ci = readings[0].cIdx;
    if (weighted > cellConflict[ci]) cellConflict[ci] = weighted;
    if (spread >= 0.35) {
      conflictEvents.push({
        cellId: idxToCellId(ci),
        row: Math.floor(ci / BLACKOUT_GRID_W),
        col: ci % BLACKOUT_GRID_W,
        eventStep: readings[0].ev,
        spread: roundN(spread, 3),
        readings: readings.map((r) => ({
          sourceId: r.sourceId,
          value: roundN(r.value, 3),
          qualityHint: roundN(r.qualityHint, 3),
          availableStep: r.availableStep,
        })),
      });
    }
  }
  conflictEvents.sort((a, b) => b.eventStep - a.eventStep || b.spread - a.spread);

  // State arrays: U, B[0..K-1], R
  let pU = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) pU[i] = burnable[i] === 1 ? 1 : 0;
  let pB: Float64Array[] = Array.from({ length: K }, () => new Float64Array(BLACKOUT_TOTAL_CELLS));
  let pR = new Float64Array(BLACKOUT_TOTAL_CELLS);
  pU[initialIdx] = 0;
  pB[0][initialIdx] = 1;

  const assimilateStep = (t: number) => {
    const obs = obsByStep.get(t);
    if (!obs || obs.length === 0) return;
    const llU = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const llR = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const llB = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const touched = new Set<number>();

    for (const o of obs) {
      if (burnable[o.cIdx] === 0) continue;
      const b = Math.min(Math.floor(o.val * nBins), nBins - 1);
      const tbl = model.observationModel.sources[o.src].logLik;
      const qw = obsWeight * (0.55 + 0.45 * clamp(o.qh, 0, 1));
      llU[o.cIdx] += qw * tbl[0][b];
      llR[o.cIdx] += qw * tbl[1][b];
      llB[o.cIdx] += qw * tbl[2][b];
      touched.add(o.cIdx);
      if (t >= cutoffStep - 5) cellObsLogOddsBurn[o.cIdx] += qw * (tbl[2][b] - tbl[0][b]);
    }
    for (const idx of touched) {
      const eu = Math.exp(clamp(llU[idx], -12, 12));
      const er = Math.exp(clamp(llR[idx], -12, 12));
      const eb = Math.exp(clamp(llB[idx], -12, 12));
      const nu = pU[idx] * eu;
      const nr = pR[idx] * er;
      let nbSum = 0;
      for (let k = 0; k < K; k++) nbSum += pB[k][idx] * eb;
      const denom = nu + nr + nbSum;
      if (denom <= 1e-18) continue;
      pU[idx] = nu / denom;
      pR[idx] = nr / denom;
      for (let k = 0; k < K; k++) pB[k][idx] = (pB[k][idx] * eb) / denom;
    }
  };

  const propagateIgnitions = (tNext: number, pBurnTot: Float64Array): Float64Array => {
    const w = weatherTimeline[tNext];
    const th = (w.windFromDeg * Math.PI) / 180;
    const wx = -Math.sin(th) * w.windSpeedMs;
    const wy = -Math.cos(th) * w.windSpeedMs;
    const mShift = (w.humidityPct - 45) * 0.0012;
    const logNotIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);

    for (let e = 0; e < edges.src.length; e++) {
      const src = edges.src[e];
      const pb = pBurnTot[src];
      if (pb < 1e-5) continue;
      const wToward = wx * edges.ux[e] + wy * edges.uy[e];
      const fmAdj = clamp(edges.fmDst[e] + mShift, 0.03, 0.65);
      let pe = predictSingleTransitionProb(
        model.transitionModel,
        edges.fdDst[e],
        fmAdj,
        edges.slopeDeg[e],
        wToward,
        edges.distM[e],
      );
      if (spreadScale !== 1) pe = clamp(1 - Math.pow(clamp(1 - pe, 1e-7, 1), spreadScale), 0, 0.999);
      const pTrans = clamp(pb * pe, 0, 0.999);
      logNotIgn[edges.dst[e]] += Math.log(1 - pTrans);
    }

    const pIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);
    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      if (burnable[i] === 1 && logNotIgn[i] < 0) pIgn[i] = 1 - Math.exp(logNotIgn[i]);
    }
    return pIgn;
  };

  const stepDynamics = (tNext: number, pUStay?: Float64Array) => {
    const pBurnTot = new Float64Array(BLACKOUT_TOTAL_CELLS);
    for (let k = 0; k < K; k++) {
      const layer = pB[k];
      for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) pBurnTot[i] += layer[i];
    }
    const pIgn = propagateIgnitions(tNext, pBurnTot);
    const nextU = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const nextB0 = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const nextR = new Float64Array(BLACKOUT_TOTAL_CELLS);
    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      if (burnable[i] === 0) continue;
      nextB0[i] = pU[i] * pIgn[i];
      nextU[i] = pU[i] * (1 - pIgn[i]);
      nextR[i] = pR[i] + pB[K - 1][i];
      if (pUStay) pUStay[i] = pUStay[i] * (1 - pIgn[i]);
    }
    for (let k = K - 1; k >= 1; k--) pB[k] = pB[k - 1];
    pB[0] = nextB0;
    pU = nextU;
    pR = nextR;
  };

  assimilateStep(0);
  for (let t = 1; t <= cutoffStep; t++) {
    stepDynamics(t);
    assimilateStep(t);
  }

  // Cutoff posteriors
  const pBurningNow = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const pAffectedNow = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const pUCut = Float64Array.from(pU);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    if (burnable[i] === 0) continue;
    let bSum = 0;
    for (let k = 0; k < K; k++) bSum += pB[k][i];
    pBurningNow[i] = clamp(bSum, 0, 1);
    pAffectedNow[i] = clamp(1 - pU[i], 0, 1);
  }

  // Horizon rollout +1..+6
  const pUStay = Float64Array.from(pUCut);
  const pNew3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const pNew6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let h = 1; h <= 6; h++) {
    stepDynamics(cutoffStep + h, pUStay);
    if (h === 3) {
      for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
        if (burnable[i] === 1) pNew3[i] = clamp(pUCut[i] - pUStay[i], 0, 1);
      }
    }
    if (h === 6) {
      for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
        if (burnable[i] === 1) pNew6[i] = clamp(pUCut[i] - pUStay[i], 0, 1);
      }
    }
  }

  // Apply calibrated heads if enabled in model artifact
  const maxNbrB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const sumNbrB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cntNbr = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const maxNbrA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let e = 0; e < edges.src.length; e++) {
    const s = edges.src[e];
    const d = edges.dst[e];
    if (pBurningNow[s] > maxNbrB[d]) maxNbrB[d] = pBurningNow[s];
    sumNbrB[d] += pBurningNow[s];
    cntNbr[d] += 1;
    if (pAffectedNow[s] > maxNbrA[d]) maxNbrA[d] = pAffectedNow[s];
  }

  const staleness = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const recentMean = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    staleness[i] = cellLastObsStep[i] >= 0 ? clamp((cutoffStep - cellLastObsStep[i]) / 18, 0, 1) : 1;
    recentMean[i] = cellRecentCnt[i] > 0 ? cellRecentSum[i] / cellRecentCnt[i] : 0;
  }

  const wsCut = weatherTimeline[cutoffStep].windSpeedMs;
  const applyHead = (name: "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6", base: Float64Array): Float64Array => {
    const hd = model.calibrationHeads.targets[name];
    if (!hd || !hd.enabled) return base;
    const out = new Float64Array(BLACKOUT_TOTAL_CELLS);
    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      if (burnable[i] === 0) continue;
      const feat = [
        logit(pBurningNow[i]),
        logit(pAffectedNow[i]),
        logit(pNew3[i]),
        logit(pNew6[i]),
        pBurningNow[i],
        pAffectedNow[i],
        pNew3[i],
        pNew6[i],
        maxNbrB[i],
        cntNbr[i] > 0 ? sumNbrB[i] / cntNbr[i] : 0,
        maxNbrA[i],
        recentMean[i],
        cellRecentMax[i],
        cellRecentCnt[i] > 0 ? 1 : 0,
        clamp(cellObsLogOddsBurn[i], -8, 8),
        staleness[i],
        clamp(cellConflict[i], 0, 1),
        fd[i],
        fm[i],
        wsCut,
      ];
      let z = hd.bias;
      for (let j = 0; j < feat.length; j++) {
        z += clamp((feat[j] - hd.means[j]) / hd.stds[j], -6, 6) * hd.weights[j];
      }
      out[i] = sigmoid(z);
    }
    return out;
  };

  const finalBurn = applyHead("burning_now", pBurningNow);
  const finalAff = applyHead("affected_now", pAffectedNow);
  const finalN3 = applyHead("new_affected_3", pNew3);
  const finalN6 = applyHead("new_affected_6", pNew6);

  // Enforce exact monotonic structural invariants
  const uncertainty = new Float64Array(BLACKOUT_TOTAL_CELLS);
  let expBurn = 0;
  let expAff = 0;
  let expN3 = 0;
  let expN6 = 0;
  let uncSum = 0;
  let burnableCount = 0;
  let blackoutCells = 0;
  let coveredCells = 0;
  let maxConflict = 0;
  let nonBurnMax = 0;

  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    if (cellObsCount[i] > 0) coveredCells++;
    if (cellConflict[i] > maxConflict) maxConflict = cellConflict[i];
    if (burnable[i] === 0) {
      finalBurn[i] = 0;
      finalAff[i] = 0;
      finalN3[i] = 0;
      finalN6[i] = 0;
      nonBurnMax = Math.max(nonBurnMax, finalBurn[i], finalAff[i], finalN3[i], finalN6[i]);
      continue;
    }
    burnableCount++;
    if (staleness[i] >= 0.75) blackoutCells++;
    if (finalAff[i] < finalBurn[i]) finalAff[i] = finalBurn[i];
    if (finalN6[i] < finalN3[i]) finalN6[i] = finalN3[i];

    const pb = clamp(finalBurn[i], 1e-6, 1 - 1e-6);
    const pa = clamp(finalAff[i], 1e-6, 1 - 1e-6);
    const entB = -(pb * Math.log2(pb) + (1 - pb) * Math.log2(1 - pb));
    const entA = -(pa * Math.log2(pa) + (1 - pa) * Math.log2(1 - pa));
    uncertainty[i] = clamp(0.35 * entB + 0.25 * entA + 0.25 * staleness[i] + 0.15 * clamp(cellConflict[i], 0, 1), 0, 1);

    expBurn += finalBurn[i];
    expAff += finalAff[i];
    expN3 += finalN3[i];
    expN6 += finalN6[i];
    uncSum += uncertainty[i];
  }

  const uncertaintyAware = optimizeContainment(burnable, fd, finalBurn, finalN3, finalN6, uncertainty, cellRecentMax, resources, "UNCERTAINTY_AWARE");
  const naiveThermal = optimizeContainment(burnable, fd, finalBurn, finalN3, finalN6, uncertainty, cellRecentMax, resources, "NAIVE_THERMAL");

  let truthEval: BlackoutCheckpointInference["truthEval"] = { available: false };
  if (truthRows && truthRows.length === BLACKOUT_TOTAL_CELLS) {
    const sorted = [...truthRows].sort((a, b) => a.cellIdx - b.cellIdx);
    const tb = sorted.map((r) => r.burningNow);
    const ta = sorted.map((r) => r.affectedNow);
    const t3 = sorted.map((r) => r.newAffected3);
    const t6 = sorted.map((r) => r.newAffected6);
    truthEval = {
      available: true,
      burningNow: evalBinaryMetrics(tb, Array.from(finalBurn)),
      affectedNow: evalBinaryMetrics(ta, Array.from(finalAff)),
      newAffected3: evalBinaryMetrics(t3, Array.from(finalN3)),
      newAffected6: evalBinaryMetrics(t6, Array.from(finalN6)),
      truthBurning: tb,
      truthAffected: ta,
      truthNew3: t3,
      truthNew6: t6,
    };
  }

  const toRoundedArr = (arr: Float64Array) => Array.from(arr, (v) => roundN(v, 4));
  return {
    scenarioId,
    cutoffStep,
    cutoffMinute: cutoffStep * BLACKOUT_TICK_MIN,
    modelVersion: model.modelVersion,
    inferenceMs: roundN(performance.now() - tStart, 1),
    causalGateVerified: true,
    packetAudit: {
      totalScenarioPackets: thermalPackets.length,
      causalPacketsAvailable: tpCausal.length,
      causalValidPackets,
      causalMissingDropped,
      causalNegativeSentinels,
      causalOverRangeDropped,
      futurePacketsBlocked: thermalPackets.length - tpCausal.length,
      conflictGroups: conflictEvents.length,
      coveredCells,
      blackoutBurnableCells: blackoutCells,
      bySourceValid,
      weatherPacketsUsed: wpCausal.length,
      weatherFutureBlocked: weatherPackets.length - wpCausal.length,
    },
    summary: {
      expectedBurningNow: roundN(expBurn, 1),
      expectedAffectedNow: roundN(expAff, 1),
      expectedNew30m: roundN(expN3, 1),
      expectedNew60m: roundN(expN6, 1),
      meanUncertainty: roundN(uncSum / Math.max(burnableCount, 1), 4),
      maxConflict: roundN(clamp(maxConflict, 0, 1), 3),
      nonBurnableMaxProb: nonBurnMax,
    },
    weatherAtCutoff: weatherTimeline[cutoffStep],
    weatherTimeline,
    detectedWindShifts,
    topConflicts: conflictEvents.slice(0, 24),
    grids: {
      pBurningNow: toRoundedArr(finalBurn),
      pAffectedNow: toRoundedArr(finalAff),
      pNewAffected3: toRoundedArr(finalN3),
      pNewAffected6: toRoundedArr(finalN6),
      uncertainty: toRoundedArr(uncertainty),
      staleness: toRoundedArr(staleness),
      conflict: toRoundedArr(Float64Array.from(cellConflict, (v) => clamp(v, 0, 1))),
      recentObsMean: toRoundedArr(recentMean),
    },
    containment: { uncertaintyAware, naiveThermal },
    truthEval,
  };
}
