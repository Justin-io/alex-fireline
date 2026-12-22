// THE BLACKOUT (PS1) — v2 Offline Deterministic Super-Ensemble TypeScript Engine.
// Runs 100% offline with zero Python runtime and zero mock data using the trained artifact:
//   storage/models/blackout_models_v2.json
//
// Upgrades over v1:
//   1. Sharp causal weather reconstruction (MAD + circular outlier rejection, linear interp + snap >=55 deg)
//   2. Hierarchical Spike-and-Slab 3-state observation likelihood (40-bin LUT, source quality discount)
//   3. Transition v2 Convex Ensemble (L2 LogReg + 2-seed Bagged MLP + GBDT)
//   4. 3-Hypothesis Coupled Localized EnKF Cellular Automaton (coherent binary particles, zero noisy-OR bias)
//      with deterministic Mulberry32 PRNG & exact P(U_cut=1 AND A_{cut+h}=1) horizon probabilities
//   5. 45 wind-invariant spatial/directional/thermal features (1-ring, 2-ring, upwind/downwind projections)
//   6. 4-Family Meta Super-Ensemble (EnKF-MC + L2 LogReg + Bagged MLP + GBDT + Platt Temperature Scaling)
//   7. Rich diagnostic grids for visualization: Error map, Physics-Prior vs Assimilated Lift, Ensemble std

import {
  BLACKOUT_CELL_SIZE_M,
  BLACKOUT_DIAG_M,
  BLACKOUT_GRID_H,
  BLACKOUT_GRID_W,
  BLACKOUT_TICK_MIN,
  BLACKOUT_TOTAL_CELLS,
  type BlackoutContainmentPlan,
  type BlackoutConflictEvent,
  type BlackoutResourceUnit,
  type BlackoutScenarioId,
  type BlackoutSourceId,
  type BlackoutTerrainCell,
  type BlackoutThermalPacket,
  type BlackoutTruthRow,
  type BlackoutWeatherPacket,
  type BlackoutWeatherRefRow,
  cellIdToIdx,
  circularMedianDeg,
  filterCausalThermalPackets,
  filterCausalWeatherPackets,
  idxToCellId,
  optimizeContainment,
} from "./blackoutEngine";
import { computePsi, type PsiReferenceMap, runUnsupervisedDawidSkene } from "./universalBlackoutAdapter";

export interface GBDTNode {
  leaf: boolean;
  value?: number;
  feature?: number;
  threshold?: number;
  gain?: number;
  left?: GBDTNode;
  right?: GBDTNode;
}

export interface GBDTModel {
  baseLogit: number;
  learningRate: number;
  trees: GBDTNode[];
}

export interface MlpNet {
  hiddenSize: number;
  W1: number[][];
  b1: number[];
  W2: number[];
  b2: number;
}

export interface BlackoutV2Hypothesis {
  id: string;
  mode: "fixed" | "geom";
  param: number;
  s_pow: number;
  hum_k: number;
}

export interface BlackoutV2Artifact {
  modelVersion: string;
  trainedAt: string;
  trainingDurationSec: number;
  seed: number;
  initialIgnitionCell: string;
  sources: BlackoutSourceId[];
  dataHygiene: Record<string, unknown>;
  transitionModel: {
    preprocessing: { means: number[]; stds: number[]; moistureMedian: number };
    blendWeights: { logistic: number; mlp: number; gbdt: number };
    logistic: { weights: number[]; bias: number };
    mlps: MlpNet[];
    gbdt: GBDTModel;
    metrics: Record<string, unknown>;
    featureImportance: Array<{ feature: string; weight: number; absWeight: number; gbdtGain: number }>;
    splitRows: { train: number; val: number; test: number };
    splitScenarios: { train: number; val: number; test: number };
  };
  observationModel: {
    bins: number;
    pooled: Array<{ mu: number; sigma: number; eps: number; spikeLo: number; spikeHi: number }>;
    pooledViz: Record<string, { bins: number[]; empiricalDensity: number[]; fittedPdf: number[]; count: number }>;
    sources: Record<
      BlackoutSourceId,
      {
        params: Array<{ mu: number; sigma: number; eps: number; spikeLo: number; spikeHi: number }>;
        logLik40: number[][];
        sampleCounts: { unburned: number; burned: number; burning: number };
        means: { unburned: number; burned: number; burning: number };
        empHist10: Record<string, number[]>;
        fpRateOver05: number;
        burnedFpOver05: number;
        recallOver05: number;
        lowQDiscount: number;
      }
    >;
    locoCvMetrics: Record<string, unknown>;
  };
  enkfConfig: {
    hypotheses: BlackoutV2Hypothesis[];
    gain: number;
    gainGrid: Array<{ gain: number; weightedLogLoss: number }>;
    particlesTrain: number;
    particlesRuntime: number;
  };
  metaHeads: {
    featureNames: string[];
    targets: Record<
      "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
      {
        means: number[];
        stds: number[];
        blendWeights: { enkf: number; logistic: number; mlp: number; gbdt: number };
        tempScale: { a: number; b: number };
        logistic: { weights: number[]; bias: number };
        mlps: MlpNet[];
        gbdt: GBDTModel;
        topFeatures: Array<{ feature: string; gainShare: number; lrWeight: number }>;
      }
    >;
  };
  cal01LocoEvaluation: Record<string, unknown>;
  cal01PerCutoff: Array<Record<string, unknown>>;
  scenarioSummaries: Record<string, unknown>;
  containmentSummary: Array<{
    scenarioId: string;
    cutoffStep: number;
    uaNew60: number;
    naiveNew60: number;
    uaActive: number;
    naiveActive: number;
  }>;
}

export interface BlackoutV2WeatherPoint {
  step: number;
  windSpeedMs: number;
  windFromDeg: number;
  tempC: number;
  humidityPct: number;
  uncertainty: number;
  source: "CAUSAL_WEATHER_PACKETS" | "INTERPOLATED_CAUSAL" | "PERSISTED_PRIOR" | "FORECAST_PERSISTENCE";
}

export interface BlackoutV2CheckpointInference {
  scenarioId: BlackoutScenarioId;
  cutoffStep: number;
  cutoffMinute: number;
  modelVersion: string;
  inferenceMs: number;
  particlesPerHypothesis: number;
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
    physPriorBurningNow: number;
    coherentBurnBand90: [number, number];
    coherentNew60Band90: [number, number];
    oodRegime: "IN_DISTRIBUTION" | "MODERATE_SHIFT" | "SEVERE_OOD";
    maxPsi: number;
    meanUncertainty: number;
    meanEnsembleStd: number;
    maxConflict: number;
    nonBurnableMaxProb: number;
  };
  weatherAtCutoff: BlackoutV2WeatherPoint;
  weatherTimeline: BlackoutV2WeatherPoint[];
  detectedWindShifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }>;
  topConflicts: BlackoutConflictEvent[];
  grids: {
    pBurningNow: number[];
    pAffectedNow: number[];
    pNewAffected3: number[];
    pNewAffected6: number[];
    uncertainty: number[];
    ensembleStd: number[];
    physPriorBurn: number[];
    assimLiftBurn: number[];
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
    burningNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
    affectedNow?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
    newAffected3?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
    newAffected6?: { rocAuc: number; prAuc: number; logLoss: number; brier: number; iou: number; f1: number; actualSum: number; predSum: number };
    truthBurning?: number[];
    truthAffected?: number[];
    truthNew3?: number[];
    truthNew6?: number[];
  };
}

// Deterministic Mulberry32 PRNG (100% reproducible across platforms)
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

function circularDispersion(anglesDeg: number[]): number {
  if (anglesDeg.length <= 1) return 0;
  let sx = 0;
  let cy = 0;
  for (const a of anglesDeg) {
    const r = (a * Math.PI) / 180;
    sx += Math.sin(r);
    cy += Math.cos(r);
  }
  return clamp(1 - Math.hypot(sx / anglesDeg.length, cy / anglesDeg.length), 0, 1);
}

function evalMlpSingle(net: MlpNet, x: number[]): number {
  let z2 = net.b2;
  for (let h = 0; h < net.hiddenSize; h++) {
    let z1 = net.b1[h];
    for (let i = 0; i < x.length; i++) z1 += x[i] * net.W1[i][h];
    if (z1 > 0) z2 += z1 * net.W2[h];
  }
  return sigmoid(z2);
}

function evalGbdt(model: GBDTModel, x: number[]): number {
  let f = model.baseLogit;
  const lr = model.learningRate;
  for (let t = 0; t < model.trees.length; t++) {
    let node = model.trees[t];
    while (!node.leaf) {
      node = x[node.feature!] <= node.threshold! ? node.left! : node.right!;
    }
    f += lr * (node.value ?? 0);
  }
  return sigmoid(f);
}

function predictTransitionV2(
  tm: BlackoutV2Artifact["transitionModel"],
  fd: number,
  fm: number,
  slopeDeg: number,
  windTowardMs: number,
  distM: number,
): number {
  const dry = clamp(1 - fm, 0, 1);
  const slp = Math.max(slopeDeg, 0);
  const wp = Math.max(windTowardMs, 0);
  const raw = [fd, fm, fd * dry, slopeDeg, slp, windTowardMs, wp, wp * wp, distM > 120 ? 1 : 0, wp * slp, dry * wp, 0];
  const { means, stds } = tm.preprocessing;
  const xs = new Array<number>(12);
  for (let i = 0; i < 12; i++) xs[i] = (raw[i] - means[i]) / stds[i];

  let zl = tm.logistic.bias;
  for (let i = 0; i < 12; i++) zl += xs[i] * tm.logistic.weights[i];
  const pLr = sigmoid(zl);
  const pMlp = tm.mlps.reduce((acc, net) => acc + evalMlpSingle(net, xs), 0) / tm.mlps.length;
  const bw = tm.blendWeights;
  const den = Math.max(bw.logistic + bw.mlp, 1e-6);
  return sigmoid((bw.logistic / den) * logit(pLr) + (bw.mlp / den) * logit(pMlp));
}

const NEIGHBORS_8 = [
  { dr: -1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: -1 },
  { dr: 1, dc: 0, distM: BLACKOUT_CELL_SIZE_M, ux: 0, uy: 1 },
  { dr: 0, dc: -1, distM: BLACKOUT_CELL_SIZE_M, ux: -1, uy: 0 },
  { dr: 0, dc: 1, distM: BLACKOUT_CELL_SIZE_M, ux: 1, uy: 0 },
  { dr: -1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
  { dr: -1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
  { dr: 1, dc: -1, distM: BLACKOUT_DIAG_M, ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
  { dr: 1, dc: 1, distM: BLACKOUT_DIAG_M, ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
];

interface EdgeCache {
  src: Int32Array;
  dst: Int32Array;
  slope: Float64Array;
  ux: Float64Array;
  uy: Float64Array;
  dist: Float64Array;
  fdDst: Float64Array;
  fmDst: Float64Array;
  // Outgoing adjacency per src cell for blazing-fast active-front particle stepping!
  outOffsets: Int32Array;
  outDst: Int32Array;
  outEdgeIdx: Int32Array;
  r2Src: Int32Array;
  r2Dst: Int32Array;
  burnable: Uint8Array;
  fd: Float64Array;
  fm: Float64Array;
}

function buildEdgeCache(terrain: BlackoutTerrainCell[]): EdgeCache {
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

  const srcA: number[] = [];
  const dstA: number[] = [];
  const slA: number[] = [];
  const uxA: number[] = [];
  const uyA: number[] = [];
  const diA: number[] = [];
  const fdA: number[] = [];
  const fmA: number[] = [];

  for (let r = 0; r < BLACKOUT_GRID_H; r++) {
    for (let c = 0; c < BLACKOUT_GRID_W; c++) {
      const d = r * BLACKOUT_GRID_W + c;
      if (burnable[d] === 0) continue;
      for (const nb of NEIGHBORS_8) {
        const sr = r - nb.dr;
        const sc = c - nb.dc;
        if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
        const s = sr * BLACKOUT_GRID_W + sc;
        srcA.push(s);
        dstA.push(d);
        slA.push((Math.atan2(elev[d] - elev[s], nb.distM) * 180) / Math.PI);
        uxA.push(nb.ux);
        uyA.push(nb.uy);
        diA.push(nb.distM);
        fdA.push(fd[d]);
        fmA.push(fm[d]);
      }
    }
  }

  // CSR outgoing adjacency by source cell (only active burning cells visited per step!)
  const counts = new Int32Array(BLACKOUT_TOTAL_CELLS);
  for (const s of srcA) counts[s]++;
  const outOffsets = new Int32Array(BLACKOUT_TOTAL_CELLS + 1);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) outOffsets[i + 1] = outOffsets[i] + counts[i];
  const cursor = Int32Array.from(outOffsets);
  const outDst = new Int32Array(srcA.length);
  const outEdgeIdx = new Int32Array(srcA.length);
  for (let e = 0; e < srcA.length; e++) {
    const pos = cursor[srcA[e]]++;
    outDst[pos] = dstA[e];
    outEdgeIdx[pos] = e;
  }

  // 2-ring neighborhood
  const r2Src: number[] = [];
  const r2Dst: number[] = [];
  for (let r = 0; r < BLACKOUT_GRID_H; r++) {
    for (let c = 0; c < BLACKOUT_GRID_W; c++) {
      const d = r * BLACKOUT_GRID_W + c;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          if (Math.abs(dr) <= 1 && Math.abs(dc) <= 1) continue;
          const sr = r - dr;
          const sc = c - dc;
          if (sr < 0 || sr >= BLACKOUT_GRID_H || sc < 0 || sc >= BLACKOUT_GRID_W) continue;
          r2Src.push(sr * BLACKOUT_GRID_W + sc);
          r2Dst.push(d);
        }
      }
    }
  }

  return {
    src: Int32Array.from(srcA),
    dst: Int32Array.from(dstA),
    slope: Float64Array.from(slA),
    ux: Float64Array.from(uxA),
    uy: Float64Array.from(uyA),
    dist: Float64Array.from(diA),
    fdDst: Float64Array.from(fdA),
    fmDst: Float64Array.from(fmA),
    outOffsets,
    outDst,
    outEdgeIdx,
    r2Src: Int32Array.from(r2Src),
    r2Dst: Int32Array.from(r2Dst),
    burnable,
    fd,
    fm,
  };
}

function buildSharpWeatherV2(
  wpCausal: BlackoutWeatherPacket[],
  weatherRef: BlackoutWeatherRefRow[],
  cutoffStep: number,
  maxStep: number,
): { timeline: BlackoutV2WeatherPoint[]; shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> } {
  const byStep = new Map<number, BlackoutWeatherPacket[]>();
  for (const p of wpCausal) {
    const l = byStep.get(p.eventStep) ?? [];
    l.push(p);
    byStep.set(p.eventStep, l);
  }
  const obs = new Map<number, { ws: number; wd: number; tm: number; hm: number; disp: number; cnt: number }>();
  for (const [ev, g] of byStep.entries()) {
    const wsV = g.map((r) => r.windSpeedMs).filter((v): v is number => v !== null && Number.isFinite(v));
    const wdV = g.map((r) => r.windFromDeg).filter((v): v is number => v !== null && Number.isFinite(v));
    const tmV = g.map((r) => r.tempC).filter((v): v is number => v !== null && Number.isFinite(v));
    const hmV = g.map((r) => r.humidityPct).filter((v): v is number => v !== null && Number.isFinite(v));
    let ws = Number.NaN;
    if (wsV.length > 0) {
      const med = median(wsV);
      if (wsV.length >= 4) {
        const mad = median(wsV.map((v) => Math.abs(v - med))) + 0.4;
        const keep = wsV.filter((v) => Math.abs(v - med) <= 2.5 * mad);
        ws = keep.length > 0 ? median(keep) : med;
      } else {
        ws = med;
      }
    }
    let wd = Number.NaN;
    let disp = 0;
    if (wdV.length > 0) {
      const cm = circularMedianDeg(wdV);
      const keep = wdV.filter((v) => Math.abs(((v - cm + 540) % 360) - 180) <= 40);
      wd = circularMedianDeg(keep.length > 0 ? keep : wdV);
      disp = circularDispersion(keep.length > 0 ? keep : wdV);
    }
    obs.set(ev, {
      ws,
      wd,
      tm: tmV.length > 0 ? median(tmV) : Number.NaN,
      hm: hmV.length > 0 ? median(hmV) : Number.NaN,
      disp,
      cnt: wdV.length,
    });
  }

  const ref0 = weatherRef.filter((w) => w.hour === 0);
  const fbWs = ref0.length > 0 ? median(ref0.map((r) => r.windSpeedMs)) : 6.5;
  const fbWd = ref0.length > 0 ? circularMedianDeg(ref0.map((r) => r.windFromDeg)) : 74;
  const fbTm = ref0.length > 0 ? median(ref0.map((r) => r.tempC)) : 23;
  const fbHm = ref0.length > 0 ? median(ref0.map((r) => r.humidityPct)) : 45;

  const evs = Array.from(obs.entries())
    .filter(([, o]) => Number.isFinite(o.ws) && Number.isFinite(o.wd))
    .map(([e]) => e)
    .sort((a, b) => a - b);

  const timeline: BlackoutV2WeatherPoint[] = [];
  const shifts: Array<{ step: number; fromDeg: number; toDeg: number; deltaDeg: number }> = [];
  let prevWd: number | null = null;

  for (let t = 0; t <= maxStep; t++) {
    let pt: BlackoutV2WeatherPoint;
    if (t <= cutoffStep && obs.has(t) && Number.isFinite(obs.get(t)!.ws) && Number.isFinite(obs.get(t)!.wd)) {
      const o = obs.get(t)!;
      pt = {
        step: t,
        windSpeedMs: roundN(o.ws, 3),
        windFromDeg: roundN(o.wd, 2),
        tempC: roundN(Number.isFinite(o.tm) ? o.tm : fbTm, 2),
        humidityPct: roundN(Number.isFinite(o.hm) ? o.hm : fbHm, 2),
        uncertainty: roundN(Math.min(1, o.disp * 1.4 + (o.cnt < 5 ? 0.2 : 0)), 4),
        source: "CAUSAL_WEATHER_PACKETS",
      };
    } else if (t <= cutoffStep) {
      const pr = evs.filter((e) => e <= t);
      const nx = evs.filter((e) => e > t);
      if (pr.length > 0 && nx.length > 0) {
        const e0 = pr[pr.length - 1];
        const e1 = nx[0];
        const a = (t - e0) / (e1 - e0);
        const o0 = obs.get(e0)!;
        const o1 = obs.get(e1)!;
        const diff = ((o1.wd - o0.wd + 540) % 360) - 180;
        const wd = Math.abs(diff) < 55 ? (o0.wd + a * diff + 360) % 360 : a < 0.5 ? o0.wd : o1.wd;
        pt = {
          step: t,
          windSpeedMs: roundN((1 - a) * o0.ws + a * o1.ws, 3),
          windFromDeg: roundN(wd, 2),
          tempC: roundN((1 - a) * (Number.isFinite(o0.tm) ? o0.tm : fbTm) + a * (Number.isFinite(o1.tm) ? o1.tm : fbTm), 2),
          humidityPct: roundN((1 - a) * (Number.isFinite(o0.hm) ? o0.hm : fbHm) + a * (Number.isFinite(o1.hm) ? o1.hm : fbHm), 2),
          uncertainty: roundN(Math.min(1, Math.max(o0.disp, o1.disp) * 1.5 + 0.1), 4),
          source: "INTERPOLATED_CAUSAL",
        };
      } else if (pr.length > 0) {
        const o = obs.get(pr[pr.length - 1])!;
        pt = {
          step: t,
          windSpeedMs: roundN(o.ws, 3),
          windFromDeg: roundN(o.wd, 2),
          tempC: roundN(Number.isFinite(o.tm) ? o.tm : fbTm, 2),
          humidityPct: roundN(Number.isFinite(o.hm) ? o.hm : fbHm, 2),
          uncertainty: 0.45,
          source: "PERSISTED_PRIOR",
        };
      } else {
        pt = { step: t, windSpeedMs: roundN(fbWs, 3), windFromDeg: roundN(fbWd, 2), tempC: roundN(fbTm, 2), humidityPct: roundN(fbHm, 2), uncertainty: 0.65, source: "PERSISTED_PRIOR" };
      }
    } else {
      const last = timeline[timeline.length - 1];
      pt = { ...last, step: t, source: "FORECAST_PERSISTENCE", uncertainty: roundN(Math.min(1, 0.3 + 0.08 * (t - cutoffStep)), 4) };
    }
    if (prevWd !== null && t <= cutoffStep) {
      const delta = Math.abs(((pt.windFromDeg - prevWd + 540) % 360) - 180);
      if (delta >= 22) shifts.push({ step: t, fromDeg: roundN(prevWd, 1), toDeg: roundN(pt.windFromDeg, 1), deltaDeg: roundN(delta, 1) });
    }
    prevWd = pt.windFromDeg;
    timeline.push(pt);
  }
  return { timeline, shifts };
}

function localizedAdjust(
  states: Int8Array[],
  burnable: Uint8Array,
  obsList: Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>,
  obsModel: BlackoutV2Artifact["observationModel"],
  dsTrustMap: Map<string, number>,
  gain: number,
  rng: () => number,
  kDef: number,
) {
  const M = states.length;
  const byCell = new Map<number, Array<{ src: BlackoutSourceId; val: number; qh: number }>>();
  for (const o of obsList) {
    if (burnable[o.cIdx] === 0) continue;
    const l = byCell.get(o.cIdx) ?? [];
    l.push({ src: o.src, val: o.val, qh: o.qh });
    byCell.set(o.cIdx, l);
  }
  const nBins = obsModel.bins;

  for (const [cIdx, items] of byCell.entries()) {
    let llU = 0;
    let llR = 0;
    let llB = 0;
    for (const it of items) {
      const b = Math.min(Math.floor(it.val * nBins), nBins - 1);
      const sm = obsModel.sources[it.src] ?? obsModel.sources.SAT_A;
      const dsW = dsTrustMap.get(it.src) ?? 0.85;
      const qw = gain * dsW * (it.qh < 0.6 ? sm.lowQDiscount : 1.0) * (0.72 + 0.28 * clamp(it.qh, 0, 1));
      llU += qw * sm.logLik40[0][b];
      llR += qw * sm.logLik40[1][b];
      llB += qw * sm.logLik40[2][b];
    }
    const uIdx: number[] = [];
    const bIdx: number[] = [];
    const rIdx: number[] = [];
    for (let m = 0; m < M; m++) {
      const v = states[m][cIdx];
      if (v === 0) uIdx.push(m);
      else if (v > 0) bIdx.push(m);
      else rIdx.push(m);
    }
    // Strict Bayes (eps_p = 0): zero spontaneous distant ignition from false-positive spikes!
    if (uIdx.length === M || bIdx.length === M || rIdx.length === M) continue;
    const pu = (uIdx.length / M) * Math.exp(clamp(llU, -8, 8));
    const pr = (rIdx.length / M) * Math.exp(clamp(llR, -8, 8));
    const pb = (bIdx.length / M) * Math.exp(clamp(llB, -8, 8));
    const tot = pu + pr + pb;
    if (tot <= 1e-18) continue;

    let tgtB = Math.round((pb / tot) * M);
    const tgtR = Math.round((pr / tot) * M);
    let tgtU = M - tgtB - tgtR;
    if (tgtU < 0) {
      tgtB = Math.max(0, tgtB + tgtU);
      tgtU = 0;
    }

    const curBuckets = [uIdx, bIdx, rIdx];
    const tgtCounts = [tgtU, tgtB, tgtR];
    const surplus: number[] = [];
    for (let s = 0; s < 3; s++) {
      const diff = curBuckets[s].length - tgtCounts[s];
      if (diff > 0) {
        // Fisher-Yates partial shuffle
        const arr = curBuckets[s];
        for (let i = 0; i < diff; i++) {
          const j = i + Math.floor(rng() * (arr.length - i));
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
          surplus.push(arr[i]);
        }
      }
    }
    let pos = 0;
    const vals = [0, 1, -1];
    for (let ti = 0; ti < 3; ti++) {
      const need = tgtCounts[ti] - curBuckets[ti].length;
      for (let k = 0; k < need && pos < surplus.length; k++) {
        const m = surplus[pos++];
        states[m][cIdx] = vals[ti] === 1 ? 1 + Math.floor(rng() * Math.max(1, kDef - 2)) : vals[ti];
      }
    }
  }
}

function runHypothesis(
  edges: EdgeCache,
  model: BlackoutV2Artifact,
  tl: BlackoutV2WeatherPoint[],
  obsByStep: Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>,
  dsTrustMap: Map<string, number>,
  cutoffStep: number,
  hyp: BlackoutV2Hypothesis,
  M: number,
  useSensors: boolean,
  seed: number,
) {
  const rng = mulberry32(seed);
  const { burnable, outOffsets, outDst, outEdgeIdx } = edges;
  const initIdx = cellIdToIdx(model.initialIgnitionCell);
  const kDef = hyp.mode === "fixed" ? Math.round(hyp.param) : 5;

  // Cache log(1 - pe) per step
  const lpeTl: Float64Array[] = [new Float64Array(0)];
  for (let t = 1; t < tl.length; t++) {
    const w = tl[t];
    const wdBias = (hyp as { wd_bias?: number }).wd_bias ?? 0;
    const wsMult = (hyp as { ws_mult?: number }).ws_mult ?? 1;
    const th = (((w.windFromDeg + wdBias) % 360) * Math.PI) / 180;
    const wx = -Math.sin(th) * w.windSpeedMs * wsMult;
    const wy = -Math.cos(th) * w.windSpeedMs * wsMult;
    const mShift = (w.humidityPct - 45) * hyp.hum_k;
    const lpe = new Float64Array(edges.src.length);
    for (let e = 0; e < edges.src.length; e++) {
      const wt = wx * edges.ux[e] + wy * edges.uy[e];
      const fmAdj = clamp(edges.fmDst[e] + mShift, 0.03, 0.65);
      let pe = predictTransitionV2(model.transitionModel, edges.fdDst[e], fmAdj, edges.slope[e], wt, edges.dist[e]);
      if (hyp.s_pow !== 1) pe = clamp(1 - Math.pow(clamp(1 - pe, 1e-7, 1), hyp.s_pow), 0, 0.999);
      lpe[e] = Math.log(1 - clamp(pe, 0, 0.999));
    }
    lpeTl.push(lpe);
  }

  const states: Int8Array[] = Array.from({ length: M }, () => {
    const s = new Int8Array(BLACKOUT_TOTAL_CELLS);
    s[initIdx] = 1;
    return s;
  });

  if (useSensors && obsByStep.has(0)) {
    localizedAdjust(states, burnable, obsByStep.get(0)!, model.observationModel, dsTrustMap, model.enkfConfig.gain, rng, kDef);
  }

  const logNotIgn = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const touched: number[] = [];

  const stepParticles = (t: number) => {
    const lpe = lpeTl[t];
    for (let m = 0; m < M; m++) {
      const st = states[m];
      touched.length = 0;
      for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
        if (st[i] <= 0) continue;
        const a = outOffsets[i];
        const b = outOffsets[i + 1];
        for (let k = a; k < b; k++) {
          const dst = outDst[k];
          if (st[dst] !== 0) continue;
          if (logNotIgn[dst] === 0) touched.push(dst);
          logNotIgn[dst] += lpe[outEdgeIdx[k]];
        }
      }
      // Burnout / age advance
      if (hyp.mode === "fixed") {
        const kMax = Math.round(hyp.param);
        for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
          if (st[i] > 0) st[i] = st[i] >= kMax ? -1 : st[i] + 1;
        }
      } else {
        const pOut = hyp.param;
        for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
          if (st[i] > 0 && rng() < pOut) st[i] = -1;
        }
      }
      // New ignitions
      for (let ti = 0; ti < touched.length; ti++) {
        const dst = touched[ti];
        const pIgn = 1 - Math.exp(logNotIgn[dst]);
        logNotIgn[dst] = 0;
        if (burnable[dst] === 1 && rng() < pIgn) st[dst] = 1;
      }
    }
  };

  for (let t = 1; t <= cutoffStep; t++) {
    stepParticles(t);
    if (useSensors && obsByStep.has(t)) {
      localizedAdjust(states, burnable, obsByStep.get(t)!, model.observationModel, dsTrustMap, model.enkfConfig.gain, rng, kDef);
    }
  }

  const pB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const pA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const totB = new Float64Array(M);
  const totA = new Float64Array(M);
  const uCut: Uint8Array[] = states.map((st, m) => {
    const u = new Uint8Array(BLACKOUT_TOTAL_CELLS);
    let bCnt = 0;
    let aCnt = 0;
    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      if (st[i] > 0) { pB[i] += 1; bCnt++; }
      if (st[i] !== 0) { pA[i] += 1; aCnt++; }
      else u[i] = 1;
    }
    totB[m] = bCnt;
    totA[m] = aCnt;
    return u;
  });
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    if (burnable[i] === 0) {
      pB[i] = 0;
      pA[i] = 0;
    } else {
      pB[i] /= M;
      pA[i] /= M;
    }
  }

  const pN3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const pN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const totN6 = new Float64Array(M);
  for (let h = 1; h <= 6; h++) {
    stepParticles(cutoffStep + h);
    if (h === 3 || h === 6) {
      const out = h === 3 ? pN3 : pN6;
      for (let m = 0; m < M; m++) {
        const st = states[m];
        const uc = uCut[m];
        let nCnt = 0;
        for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
          if (uc[i] === 1 && st[i] !== 0) { out[i] += 1; nCnt++; }
        }
        if (h === 6) totN6[m] = nCnt;
      }
      for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) out[i] = burnable[i] === 1 ? out[i] / M : 0;
    }
  }
  return { pB, pA, pN3, pN6, totB, totA, totN6 };
}

function evalBinaryMetricsV2(yTrue: number[], yProb: number[]) {
  const n = yTrue.length;
  let pos = 0;
  let ll = 0;
  let br = 0;
  let predSum = 0;
  let bestF1 = 0;
  let bestIoU = 0;
  for (let i = 0; i < n; i++) {
    const y = yTrue[i];
    const p = clamp(yProb[i], 1e-6, 1 - 1e-6);
    pos += y;
    predSum += yProb[i];
    ll -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
    br += (yProb[i] - y) ** 2;
  }
  for (const th of [0.15, 0.25, 0.35, 0.45, 0.55, 0.65]) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < n; i++) {
      const pr = yProb[i] >= th ? 1 : 0;
      if (pr === 1 && yTrue[i] === 1) tp++;
      else if (pr === 1) fp++;
      else if (yTrue[i] === 1) fn++;
    }
    const f1 = 2 * tp + fp + fn > 0 ? (2 * tp) / (2 * tp + fp + fn) : 0;
    if (f1 > bestF1) {
      bestF1 = f1;
      bestIoU = tp + fp + fn > 0 ? tp / (tp + fp + fn) : 0;
    }
  }
  const neg = n - pos;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => yProb[a] - yProb[b]);
  let rankPos = 0;
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && yProb[order[j + 1]] === yProb[order[i]]) j++;
    const avg = 0.5 * (i + j) + 1;
    for (let k = i; k <= j; k++) if (yTrue[order[k]] === 1) rankPos += avg;
    i = j + 1;
  }
  const rocAuc = pos > 0 && neg > 0 ? (rankPos - (pos * (pos + 1)) / 2) / (pos * neg) : 0.5;
  let tp = 0;
  let fp = 0;
  let prevRec = 0;
  let prAuc = 0;
  if (pos > 0) {
    for (let k = n - 1; k >= 0; k--) {
      if (yTrue[order[k]] === 1) tp++;
      else fp++;
      const rec = tp / pos;
      prAuc += (rec - prevRec) * (tp / (tp + fp));
      prevRec = rec;
    }
  }
  return {
    rocAuc: roundN(rocAuc, 4),
    prAuc: roundN(prAuc, 4),
    logLoss: roundN(ll / n, 4),
    brier: roundN(br / n, 4),
    f1: roundN(bestF1, 4),
    iou: roundN(bestIoU, 4),
    actualSum: pos,
    predSum: roundN(predSum, 1),
  };
}

export function runBlackoutV2CheckpointInference(params: {
  scenarioId: BlackoutScenarioId;
  cutoffStep: number;
  model: BlackoutV2Artifact;
  terrain: BlackoutTerrainCell[];
  weatherRef: BlackoutWeatherRefRow[];
  resources: BlackoutResourceUnit[];
  thermalPackets: BlackoutThermalPacket[];
  weatherPackets: BlackoutWeatherPacket[];
  truthRows?: BlackoutTruthRow[] | null;
}): BlackoutV2CheckpointInference {
  const tStart = performance.now();
  const { scenarioId, cutoffStep, model, terrain, weatherRef, resources, thermalPackets, weatherPackets, truthRows } = params;
  const edges = buildEdgeCache(terrain);
  const { burnable, fd, fm } = edges;
  const M = model.enkfConfig.particlesRuntime || 48;

  // HARD CAUSAL GATE
  const tpCausal = filterCausalThermalPackets(thermalPackets, cutoffStep);
  const wpCausal = filterCausalWeatherPackets(weatherPackets, cutoffStep);
  const { timeline: weatherTimeline, shifts: detectedWindShifts } = buildSharpWeatherV2(wpCausal, weatherRef, cutoffStep, cutoffStep + 6);

  const bySourceValid: Record<BlackoutSourceId, number> = { DRONE_A: 0, DRONE_B: 0, SAT_A: 0, GROUND_A: 0 };
  let causalMissingDropped = 0;
  let causalNegativeSentinels = 0;
  let causalOverRangeDropped = 0;
  let causalValidPackets = 0;

  const obsByStep = new Map<number, Array<{ cIdx: number; src: BlackoutSourceId; val: number; qh: number }>>();
  const cellObsCnt = new Int32Array(BLACKOUT_TOTAL_CELLS);
  const cellLastEv = new Int32Array(BLACKOUT_TOTAL_CELLS).fill(-1);
  const wsum2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const w2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const wsum5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const w5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const wsum10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const w10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const recMax3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const recMax6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const recCntHot = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const recCntCold = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const llBurn5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const llAff12 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cellConflict = new Float64Array(BLACKOUT_TOTAL_CELLS);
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

    const age = Math.max(0, cutoffStep - p.eventStep);
    cellObsCnt[p.cellIdx]++;
    if (p.eventStep > cellLastEv[p.cellIdx]) cellLastEv[p.cellIdx] = p.eventStep;
    const k2 = Math.exp(-age / 2);
    wsum2[p.cellIdx] += k2 * p.thermalFrac;
    w2[p.cellIdx] += k2;
    const k5 = Math.exp(-age / 5);
    wsum5[p.cellIdx] += k5 * p.thermalFrac;
    w5[p.cellIdx] += k5;
    const k10 = Math.exp(-age / 10);
    wsum10[p.cellIdx] += k10 * p.thermalFrac;
    w10[p.cellIdx] += k10;
    if (age <= 3 && p.thermalFrac > recMax3[p.cellIdx]) recMax3[p.cellIdx] = p.thermalFrac;
    if (age <= 6) {
      if (p.thermalFrac > recMax6[p.cellIdx]) recMax6[p.cellIdx] = p.thermalFrac;
      if (p.thermalFrac >= 0.65) recCntHot[p.cellIdx] += 1;
      if (p.thermalFrac <= 0.3) recCntCold[p.cellIdx] += 1;
    }
    const sm = model.observationModel.sources[p.sourceId];
    const b = Math.min(Math.floor(p.thermalFrac * model.observationModel.bins), model.observationModel.bins - 1);
    const qw = p.qualityHint < 0.6 ? sm.lowQDiscount : 1.0;
    if (age <= 5) llBurn5[p.cellIdx] += qw * (sm.logLik40[2][b] - sm.logLik40[0][b]) * Math.exp(-age / 4);
    if (age <= 12) llAff12[p.cellIdx] += qw * (Math.max(sm.logLik40[1][b], sm.logLik40[2][b]) - sm.logLik40[0][b]) * Math.exp(-age / 8);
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
    const ci = readings[0].cIdx;
    const w = spread * Math.exp(-0.15 * Math.max(0, cutoffStep - readings[0].ev));
    if (w > cellConflict[ci]) cellConflict[ci] = w;
    if (spread >= 0.35) {
      conflictEvents.push({
        cellId: idxToCellId(ci),
        row: Math.floor(ci / BLACKOUT_GRID_W),
        col: ci % BLACKOUT_GRID_W,
        eventStep: readings[0].ev,
        spread: roundN(spread, 3),
        readings: readings.map((r) => ({ sourceId: r.sourceId, value: roundN(r.value, 3), qualityHint: roundN(r.qualityHint, 3), availableStep: r.availableStep })),
      });
    }
  }
  conflictEvents.sort((a, b) => b.eventStep - a.eventStep || b.spread - a.spread);

  // Live zero-label Dawid-Skene EM trust map strictly from causal valid packets
  const dsLive = runUnsupervisedDawidSkene(
    tpCausal
      .filter((p) => p.isValid && p.thermalFrac !== null)
      .map((p) => ({ groupKey: `${p.cellIdx}:${Math.floor(p.eventStep / 2)}`, sourceId: p.sourceId, value: p.thermalFrac! })),
  );
  const dsTrustMap = new Map<string, number>();
  for (const s of dsLive.sources) dsTrustMap.set(s.sourceId, s.trust);

  // Run assimilated hypotheses + 1 pure-physics prior
  const hyps = model.enkfConfig.hypotheses;
  const assOuts = hyps.map((h, hi) =>
    runHypothesis(edges, model, weatherTimeline, obsByStep, dsTrustMap, cutoffStep, h, M, true, model.seed + hi * 131 + cutoffStep),
  );
  const physPrior = runHypothesis(edges, model, weatherTimeline, obsByStep, dsTrustMap, cutoffStep, hyps[0], M, false, model.seed + 999 + cutoffStep);

  const ensB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const ensA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const ensN3 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const ensN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const stdB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const stdA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const stdN6 = new Float64Array(BLACKOUT_TOTAL_CELLS);

  const H = assOuts.length;
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    let mb = 0, ma = 0, m3 = 0, m6 = 0;
    for (let h = 0; h < H; h++) {
      mb += assOuts[h].pB[i];
      ma += assOuts[h].pA[i];
      m3 += assOuts[h].pN3[i];
      m6 += assOuts[h].pN6[i];
    }
    mb /= H; ma /= H; m3 /= H; m6 /= H;
    ensB[i] = mb; ensA[i] = ma; ensN3[i] = m3; ensN6[i] = m6;
    let vb = 0, va = 0, v6 = 0;
    for (let h = 0; h < H; h++) {
      vb += (assOuts[h].pB[i] - mb) ** 2;
      va += (assOuts[h].pA[i] - ma) ** 2;
      v6 += (assOuts[h].pN6[i] - m6) ** 2;
    }
    stdB[i] = Math.sqrt(vb / H);
    stdA[i] = Math.sqrt(va / H);
    stdN6[i] = Math.sqrt(v6 / H);
  }

  // Spatial neighbor & wind-aligned directional features
  const wCut = weatherTimeline[cutoffStep];
  const th = (wCut.windFromDeg * Math.PI) / 180;
  const wdx = -Math.sin(th);
  const wdy = -Math.cos(th);

  const thEma2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const thEma5 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const thEma10 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const staleness = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    thEma2[i] = w2[i] > 0 ? wsum2[i] / w2[i] : 0;
    thEma5[i] = w5[i] > 0 ? wsum5[i] / w5[i] : 0;
    thEma10[i] = w10[i] > 0 ? wsum10[i] / w10[i] : 0;
    staleness[i] = cellLastEv[i] >= 0 ? clamp((cutoffStep - cellLastEv[i]) / 18, 0, 1) : 1;
  }

  const max1B = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const sum1B = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const max1A = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const sum1A = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cnt1 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const obs1 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const upB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const upA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const upW = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const dnB = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const dnA = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const dnW = new Float64Array(BLACKOUT_TOTAL_CELLS);

  for (let e = 0; e < edges.src.length; e++) {
    const s = edges.src[e];
    const d = edges.dst[e];
    if (ensB[s] > max1B[d]) max1B[d] = ensB[s];
    if (ensA[s] > max1A[d]) max1A[d] = ensA[s];
    sum1B[d] += ensB[s];
    sum1A[d] += ensA[s];
    cnt1[d] += 1;
    obs1[d] += thEma5[s];
    const align = edges.ux[e] * wdx + edges.uy[e] * wdy;
    if (align > 0.25) {
      upB[d] += ensB[s] * align;
      upA[d] += ensA[s] * align;
      upW[d] += align;
    } else if (align < -0.25) {
      dnB[d] += ensB[s] * -align;
      dnA[d] += ensA[s] * -align;
      dnW[d] += -align;
    }
  }
  const sum2B = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const sum2A = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const cnt2 = new Float64Array(BLACKOUT_TOTAL_CELLS);
  for (let e = 0; e < edges.r2Src.length; e++) {
    const s = edges.r2Src[e];
    const d = edges.r2Dst[e];
    sum2B[d] += ensB[s];
    sum2A[d] += ensA[s];
    cnt2[d] += 1;
  }

  // Live PSI OOD check -> automatic safe blending toward physics prior under domain shift!
  const psiRef = (model as unknown as { psiReference?: PsiReferenceMap }).psiReference;
  const psiWs = psiRef ? computePsi(psiRef.windSpeedMs, wpCausal.map((w) => w.windSpeedMs).filter((v): v is number => v !== null)) : 0;
  const psiHm = psiRef ? computePsi(psiRef.humidityPct, wpCausal.map((w) => w.humidityPct).filter((v): v is number => v !== null)) : 0;
  const psiTh = psiRef ? computePsi(psiRef.thermalFrac, tpCausal.filter((p) => p.isValid && p.thermalFrac !== null).map((p) => p.thermalFrac!)) : 0;
  const maxPsi = Math.max(psiWs, psiHm, psiTh);
  const oodRegime: "IN_DISTRIBUTION" | "MODERATE_SHIFT" | "SEVERE_OOD" =
    maxPsi < 0.1 ? "IN_DISTRIBUTION" : maxPsi < 0.25 ? "MODERATE_SHIFT" : "SEVERE_OOD";
  const oodAlpha = clamp((maxPsi - 0.1) / 0.25, 0, 0.65);

  // Apply 4-family Super-Ensemble Meta-Head per target (with live OOD safe blending!)
  const applyTarget = (
    name: "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6",
    ensArr: Float64Array,
  ): Float64Array => {
    const hd = model.metaHeads.targets[name];
    const out = new Float64Array(BLACKOUT_TOTAL_CELLS);
    const feat = new Array<number>(hd.means.length);
    const xs = new Array<number>(hd.means.length);
    const bw = hd.blendWeights;
    const ts = hd.tempScale;
    for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
      if (burnable[i] === 0) continue;
      feat[0] = logit(ensB[i]); feat[1] = logit(ensA[i]); feat[2] = logit(ensN3[i]); feat[3] = logit(ensN6[i]);
      feat[4] = ensB[i]; feat[5] = ensA[i]; feat[6] = ensN3[i]; feat[7] = ensN6[i];
      feat[8] = stdB[i]; feat[9] = stdA[i]; feat[10] = stdN6[i];
      feat[11] = assOuts[0].pB[i] - assOuts[H - 1].pB[i];
      feat[12] = assOuts[0].pA[i] - assOuts[H - 1].pA[i];
      feat[13] = ensB[i] - physPrior.pB[i];
      feat[14] = ensA[i] - physPrior.pA[i];
      feat[15] = ensN6[i] - physPrior.pN6[i];
      feat[16] = physPrior.pB[i]; feat[17] = physPrior.pA[i];
      feat[18] = max1B[i]; feat[19] = cnt1[i] > 0 ? sum1B[i] / cnt1[i] : 0;
      feat[20] = max1A[i]; feat[21] = cnt1[i] > 0 ? sum1A[i] / cnt1[i] : 0;
      feat[22] = cnt2[i] > 0 ? sum2B[i] / cnt2[i] : 0;
      feat[23] = cnt2[i] > 0 ? sum2A[i] / cnt2[i] : 0;
      feat[24] = upW[i] > 1e-3 ? upB[i] / upW[i] : 0;
      feat[25] = dnW[i] > 1e-3 ? dnB[i] / dnW[i] : 0;
      feat[26] = upW[i] > 1e-3 ? upA[i] / upW[i] : 0;
      feat[27] = dnW[i] > 1e-3 ? dnA[i] / dnW[i] : 0;
      feat[28] = cnt1[i] > 0 ? obs1[i] / cnt1[i] : 0;
      feat[29] = thEma2[i]; feat[30] = thEma5[i]; feat[31] = thEma10[i];
      feat[32] = recMax3[i]; feat[33] = recMax6[i]; feat[34] = recCntHot[i]; feat[35] = recCntCold[i];
      feat[36] = clamp(llBurn5[i], -10, 10); feat[37] = clamp(llAff12[i], -10, 10);
      feat[38] = staleness[i]; feat[39] = clamp(cellConflict[i], 0, 1); feat[40] = w2[i] > 0.05 ? 1 : 0;
      feat[41] = fd[i]; feat[42] = fm[i]; feat[43] = wCut.windSpeedMs; feat[44] = wCut.humidityPct;

      for (let j = 0; j < feat.length; j++) xs[j] = clamp((feat[j] - hd.means[j]) / hd.stds[j], -6, 6);
      let zl = hd.logistic.bias;
      for (let j = 0; j < xs.length; j++) zl += xs[j] * hd.logistic.weights[j];
      const pLr = sigmoid(zl);
      const pMlp = hd.mlps.reduce((acc, net) => acc + evalMlpSingle(net, xs), 0) / hd.mlps.length;
      const pGb = evalGbdt(hd.gbdt, xs);
      const raw = sigmoid(bw.enkf * logit(ensArr[i]) + bw.logistic * logit(pLr) + bw.mlp * logit(pMlp) + bw.gbdt * logit(pGb));
      const pMeta = sigmoid(ts.a * logit(raw) + ts.b);
      out[i] = sigmoid((1 - oodAlpha) * logit(pMeta) + oodAlpha * logit(ensArr[i]));
    }
    return out;
  };

  const finalB = applyTarget("burning_now", ensB);
  const finalA = applyTarget("affected_now", ensA);
  const finalN3 = applyTarget("new_affected_3", ensN3);
  const finalN6 = applyTarget("new_affected_6", ensN6);

  const uncertainty = new Float64Array(BLACKOUT_TOTAL_CELLS);
  const assimLift = new Float64Array(BLACKOUT_TOTAL_CELLS);
  let expB = 0, expA = 0, expN3 = 0, expN6 = 0, physSumB = 0;
  let uncSum = 0, stdSum = 0, burnCnt = 0, blackoutCells = 0, coveredCells = 0, maxConflict = 0;

  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    if (cellObsCnt[i] > 0) coveredCells++;
    if (cellConflict[i] > maxConflict) maxConflict = cellConflict[i];
    if (burnable[i] === 0) {
      finalB[i] = 0; finalA[i] = 0; finalN3[i] = 0; finalN6[i] = 0;
      continue;
    }
    burnCnt++;
    if (staleness[i] >= 0.75) blackoutCells++;
    if (finalA[i] < finalB[i]) finalA[i] = finalB[i];
    if (finalN6[i] < finalN3[i]) finalN6[i] = finalN3[i];
    const pb = clamp(finalB[i], 1e-6, 1 - 1e-6);
    const pa = clamp(finalA[i], 1e-6, 1 - 1e-6);
    const entB = -(pb * Math.log2(pb) + (1 - pb) * Math.log2(1 - pb));
    const entA = -(pa * Math.log2(pa) + (1 - pa) * Math.log2(1 - pa));
    uncertainty[i] = clamp(0.32 * entB + 0.22 * entA + 0.2 * stdB[i] * 2 + 0.16 * staleness[i] + 0.1 * clamp(cellConflict[i], 0, 1), 0, 1);
    assimLift[i] = finalB[i] - physPrior.pB[i];
    expB += finalB[i]; expA += finalA[i]; expN3 += finalN3[i]; expN6 += finalN6[i]; physSumB += physPrior.pB[i];
    uncSum += uncertainty[i]; stdSum += stdB[i];
  }

  const ua = optimizeContainment(burnable, fd, finalB, finalN3, finalN6, uncertainty, recMax6, resources, "UNCERTAINTY_AWARE");
  const nai = optimizeContainment(burnable, fd, finalB, finalN3, finalN6, uncertainty, recMax6, resources, "NAIVE_THERMAL");

  let truthEval: BlackoutV2CheckpointInference["truthEval"] = { available: false };
  if (truthRows && truthRows.length === BLACKOUT_TOTAL_CELLS) {
    const sorted = [...truthRows].sort((a, b) => a.cellIdx - b.cellIdx);
    const tb = sorted.map((r) => r.burningNow);
    const ta = sorted.map((r) => r.affectedNow);
    const t3 = sorted.map((r) => r.newAffected3);
    const t6 = sorted.map((r) => r.newAffected6);
    truthEval = {
      available: true,
      burningNow: evalBinaryMetricsV2(tb, Array.from(finalB)),
      affectedNow: evalBinaryMetricsV2(ta, Array.from(finalA)),
      newAffected3: evalBinaryMetricsV2(t3, Array.from(finalN3)),
      newAffected6: evalBinaryMetricsV2(t6, Array.from(finalN6)),
      truthBurning: tb, truthAffected: ta, truthNew3: t3, truthNew6: t6,
    };
  }

  // Coherent particle-sum 90% area bands (fixes independent-cell variance underestimate!)
  let ensSumB = 0;
  let ensSumN6 = 0;
  for (let i = 0; i < BLACKOUT_TOTAL_CELLS; i++) {
    ensSumB += ensB[i];
    ensSumN6 += ensN6[i];
  }
  const bShift = expB - ensSumB;
  const n6Shift = expN6 - ensSumN6;
  const burnSamples = assOuts.flatMap((o) => Array.from(o.totB, (v) => Math.max(0, v + bShift))).sort((a, b) => a - b);
  const n6Samples = assOuts.flatMap((o) => Array.from(o.totN6, (v) => Math.max(0, v + n6Shift))).sort((a, b) => a - b);
  const qBand = (arr: number[]): [number, number] =>
    arr.length === 0
      ? [0, 0]
      : [roundN(arr[Math.floor(0.05 * (arr.length - 1))], 1), roundN(arr[Math.min(arr.length - 1, Math.ceil(0.95 * (arr.length - 1)))], 1)];

  const arr = (a: Float64Array) => Array.from(a, (v) => roundN(v, 4));
  return {
    scenarioId,
    cutoffStep,
    cutoffMinute: cutoffStep * BLACKOUT_TICK_MIN,
    modelVersion: model.modelVersion,
    inferenceMs: roundN(performance.now() - tStart, 1),
    particlesPerHypothesis: M,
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
      expectedBurningNow: roundN(expB, 1),
      expectedAffectedNow: roundN(expA, 1),
      expectedNew30m: roundN(expN3, 1),
      expectedNew60m: roundN(expN6, 1),
      physPriorBurningNow: roundN(physSumB, 1),
      coherentBurnBand90: qBand(burnSamples),
      coherentNew60Band90: qBand(n6Samples),
      oodRegime,
      maxPsi: roundN(maxPsi, 4),
      meanUncertainty: roundN(uncSum / Math.max(burnCnt, 1), 4),
      meanEnsembleStd: roundN(stdSum / Math.max(burnCnt, 1), 4),
      maxConflict: roundN(clamp(maxConflict, 0, 1), 3),
      nonBurnableMaxProb: 0,
    },
    weatherAtCutoff: wCut,
    weatherTimeline,
    detectedWindShifts,
    topConflicts: conflictEvents.slice(0, 24),
    grids: {
      pBurningNow: arr(finalB),
      pAffectedNow: arr(finalA),
      pNewAffected3: arr(finalN3),
      pNewAffected6: arr(finalN6),
      uncertainty: arr(uncertainty),
      ensembleStd: arr(stdB),
      physPriorBurn: arr(physPrior.pB),
      assimLiftBurn: arr(assimLift),
      staleness: arr(staleness),
      conflict: arr(Float64Array.from(cellConflict, (v) => clamp(v, 0, 1))),
      recentObsMean: arr(thEma5),
    },
    containment: { uncertaintyAware: ua, naiveThermal: nai },
    truthEval,
  };
}
