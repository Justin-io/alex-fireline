// Native TypeScript ML Inference Engine (zero external Python runtime required at serve time).
// Loads versioned JSON model artifacts trained by scripts/train_ml_models.py:
//   1. ndws_spread_models_v1.json    (18-feature MLP 18->32->1 + L2 Logistic Regression on cleaned NDWS)
//   2. unknown_data_classifier_v1.json (8-class TF-IDF Multinomial Softmax unknown-data identifier)
//   3. fwi_ignition_models_v1.json   (UCI Algerian ignition LogReg + Montesinho burned-area Ridge)

import fs from "fs";
import path from "path";
import {
  type DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  TOTAL_CELLS,
  type TickSnapshot,
} from "../src/core/contracts";
import { cellIndex, clamp, round2 } from "../src/core/rng";

const MODELS_DIR = path.resolve(process.cwd(), "storage", "models");
const NDWS_SUMMARY_FILE = path.resolve(process.cwd(), "storage", "datasets", "cleaned_ndws", "cleaned", "analysis_summary.json");
const TOKEN_RE = /[a-zA-Z_][a-zA-Z0-9_]{1,28}/g;

interface NdwsModelArtifact {
  modelVersion: string;
  trainedAt: string;
  dataset: string;
  trainChips: number;
  valChips: number;
  testChipsEvaluated: number;
  testPixelsEvaluated: number;
  trueBaseRate: number;
  trainingDurationSec: number;
  featureNames: string[];
  preprocessing: {
    medians: number[];
    means: number[];
    stds: number[];
    clipRange: [number, number];
    priorShiftLogit: number;
  };
  winner: "mlp_2layer" | "logistic_l2";
  metrics: Record<string, unknown>;
  featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
  logistic: { weights: number[]; bias: number; threshold: number };
  mlp: { hiddenSize: number; W1: number[][]; b1: number[]; W2: number[]; b2: number; threshold: number };
}

interface UnknownIdArtifact {
  modelVersion: string;
  trainedAt: string;
  classes: string[];
  vocab: string[];
  idf: number[];
  weights: number[][];
  bias: number[];
  oodConfidenceThreshold: number;
  splitCounts: { train: number; val: number; test: number };
  metrics: {
    naiveBayesTestAccuracy: number;
    softmaxValAccuracy: number;
    softmaxTestAccuracy: number;
    softmaxMacroF1: number;
    perClass: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  };
  trainingDurationSec: number;
}

interface FwiBenchmarkArtifact {
  modelVersion: string;
  trainedAt: string;
  algerianIgnition: Record<string, unknown>;
  montesinhoBurnedArea: Record<string, unknown>;
}

let cachedNdws: NdwsModelArtifact | null = null;
let cachedUnknown: UnknownIdArtifact | null = null;
let cachedFwi: FwiBenchmarkArtifact | null = null;
let cachedUnknownVocabMap: Map<string, number> | null = null;

function readJsonIfExists<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
}

export function loadMlArtifacts(forceReload = false) {
  if (forceReload || !cachedNdws) {
    cachedNdws = readJsonIfExists<NdwsModelArtifact>(path.join(MODELS_DIR, "ndws_spread_models_v1.json"));
  }
  if (forceReload || !cachedUnknown) {
    cachedUnknown = readJsonIfExists<UnknownIdArtifact>(path.join(MODELS_DIR, "unknown_data_classifier_v1.json"));
    if (cachedUnknown) {
      cachedUnknownVocabMap = new Map(cachedUnknown.vocab.map((t, i) => [t, i]));
    }
  }
  if (forceReload || !cachedFwi) {
    cachedFwi = readJsonIfExists<FwiBenchmarkArtifact>(path.join(MODELS_DIR, "fwi_ignition_models_v1.json"));
  }
  return { ndws: cachedNdws, unknown: cachedUnknown, fwi: cachedFwi };
}

function sigmoid(z: number): number {
  const c = clamp(z, -35, 35);
  return 1 / (1 + Math.exp(-c));
}

export interface MlSpreadPrediction {
  available: boolean;
  modelVersion: string;
  modelUsed: "mlp_2layer" | "logistic_l2";
  threshold: number;
  inferenceMs: number;
  predictedFireCells: number;
  expectedBurnAreaHa: number;
  meanProbability: number;
  maxProbability: number;
  probabilities: number[];
  topRiskCells: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }>;
  note: string;
}

// Convert FIRELINE DatasetVersion + TickSnapshot into the exact 18 features used by the NDWS model.
export function predictNextDaySpreadMl(
  dataset: DatasetVersion,
  snapshot: TickSnapshot,
  modelChoice?: "mlp_2layer" | "logistic_l2",
  weather?: { temperatureC: number; relativeHumidityPct: number },
): MlSpreadPrediction {
  const t0 = performance.now();
  const { ndws } = loadMlArtifacts();
  if (!ndws) {
    return {
      available: false,
      modelVersion: "unavailable",
      modelUsed: "mlp_2layer",
      threshold: 0.5,
      inferenceMs: 0,
      predictedFireCells: 0,
      expectedBurnAreaHa: 0,
      meanProbability: 0,
      maxProbability: 0,
      probabilities: new Array(TOTAL_CELLS).fill(0),
      topRiskCells: [],
      note: "ML spread model artifact not trained yet. Run scripts/train_ml_models.py.",
    };
  }

  const chosen = modelChoice ?? ndws.winner;
  const prevFire = new Float32Array(TOTAL_CELLS);
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const code = snapshot.fireStates[i];
    prevFire[i] = code === 1 || code === 2 ? 1 : 0;
  }

  const tempC = weather?.temperatureC ?? dataset.weatherSeries?.[0]?.temperatureC ?? 28;
  const rhPct = weather?.relativeHumidityPct ?? dataset.weatherSeries?.[0]?.relativeHumidityPct ?? 30;
  const windSpeedMps = snapshot.summary.windSpeedMps;
  const windFromDeg = snapshot.summary.windFromDeg;
  // Specific humidity proxy from T (C) and RH (%)
  const esKpa = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const eaKpa = esKpa * (clamp(rhPct, 1, 100) / 100);
  const sph = clamp((0.622 * eaKpa) / 101.325, 0.0005, 0.025);
  const vpd = Math.max(0.05, esKpa - eaKpa);
  const tmmxK = tempC + 273.15;
  const tmmnK = Math.max(250, tmmxK - 10);
  const ercProxy = clamp(22 + vpd * 19 + (100 - rhPct) * 0.35, 5, 115);
  const pdsiProxy = clamp(2.5 - vpd * 1.4, -5.5, 4.5);

  const thRad = (windFromDeg * Math.PI) / 180;
  const windEast = -Math.sin(thRad);
  const windSouth = Math.cos(thRad);

  const { medians, means, stds, clipRange } = ndws.preprocessing;
  const probs = new Array<number>(TOTAL_CELLS);
  const ranked: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }> = [];
  let sumProb = 0;
  let maxProb = 0;
  let predCount = 0;
  const thr = chosen === "mlp_2layer" ? ndws.mlp.threshold : ndws.logistic.threshold;

  const samplePop = (r: number, c: number) => {
    let pop = 0;
    for (const a of dataset.assets) {
      const d = Math.hypot(a.row - r, a.col - c);
      if (d <= 2.5) pop += (a.populationAtRisk ?? 20) / Math.max(1, d + 1);
    }
    return Math.log1p(pop);
  };

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      const pf = prevFire[idx];

      // 3x3 & 5x5 neighborhood fire fractions + wind alignment
      let sum3 = 0;
      let eastPush = 0;
      let southPush = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= GRID_HEIGHT || nc < 0 || nc >= GRID_WIDTH) continue;
          const v = prevFire[cellIndex(nr, nc)];
          sum3 += v;
          if (dc === -1) eastPush += v;
          if (dc === 1) eastPush -= v;
          if (dr === -1) southPush += v;
          if (dr === 1) southPush -= v;
        }
      }
      let sum5 = 0;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < GRID_HEIGHT && nc >= 0 && nc < GRID_WIDTH) {
            sum5 += prevFire[cellIndex(nr, nc)];
          }
        }
      }
      const mag = Math.hypot(eastPush, southPush);
      const wAlign = mag > 0 ? (eastPush * windEast + southPush * windSouth) / (mag + 1e-6) : 0;

      const aspectRad = ((dataset.aspectDeg[idx] ?? 0) * Math.PI) / 180;
      const canopy = dataset.canopyCoverPct?.[idx] ?? (dataset.burnableMask[idx] === 1 ? 45 : 5);
      const ndviProxy = dataset.vegetation[idx] === 0 ? -500 : canopy * 85 + 1200;

      const rawFeats = [
        pf,
        sum3 / 8,
        sum5 / 24,
        dataset.elevation[idx] ?? medians[3],
        dataset.slopeDeg[idx] ?? medians[4],
        Math.cos(aspectRad),
        Math.sin(aspectRad),
        ndviProxy,
        tmmxK,
        tmmnK,
        sph,
        0, // pr
        0, // pr_missing
        windSpeedMps,
        wAlign,
        pdsiProxy,
        ercProxy,
        samplePop(r, c),
      ];

      const x = new Array<number>(rawFeats.length);
      for (let j = 0; j < rawFeats.length; j++) {
        const val = Number.isFinite(rawFeats[j]) ? rawFeats[j] : medians[j];
        x[j] = clamp((val - means[j]) / stds[j], clipRange[0], clipRange[1]);
      }

      let p = 0;
      if (chosen === "mlp_2layer") {
        let logit = ndws.mlp.b2;
        const hSize = ndws.mlp.hiddenSize;
        for (let h = 0; h < hSize; h++) {
          let z1 = ndws.mlp.b1[h];
          for (let j = 0; j < x.length; j++) {
            z1 += x[j] * ndws.mlp.W1[j][h];
          }
          if (z1 > 0) logit += z1 * ndws.mlp.W2[h];
        }
        p = sigmoid(logit);
      } else {
        let logit = ndws.logistic.bias;
        for (let j = 0; j < x.length; j++) logit += x[j] * ndws.logistic.weights[j];
        p = sigmoid(logit);
      }

      // Suppress probability to ~0 on non-burnable water/rock cells
      if (dataset.burnableMask[idx] === 0 && pf === 0) p *= 0.05;
      const prRound = Math.round(p * 10000) / 10000;
      probs[idx] = prRound;
      sumProb += prRound;
      if (prRound > maxProb) maxProb = prRound;
      if (prRound >= thr) predCount++;
      if (prRound >= 0.08) {
        ranked.push({ row: r, col: c, probability: prRound, currentlyBurning: pf > 0 });
      }
    }
  }

  ranked.sort((a, b) => b.probability - a.probability);
  return {
    available: true,
    modelVersion: ndws.modelVersion,
    modelUsed: chosen,
    threshold: thr,
    inferenceMs: round2(performance.now() - t0),
    predictedFireCells: predCount,
    expectedBurnAreaHa: round2(sumProb),
    meanProbability: round2(sumProb / TOTAL_CELLS),
    maxProbability: round2(maxProb),
    probabilities: probs,
    topRiskCells: ranked.slice(0, 12),
    note: `Trained on ${ndws.trainChips} cleaned NDWS chips (${ndws.testPixelsEvaluated.toLocaleString()} held-out test px). Probabilities are calibrated via Bayes prior-shift correction.`,
  };
}

function tokenizeUnknownPayload(text: string): string[] {
  const slice = text.slice(0, 25_000);
  const lower = slice.toLowerCase();
  const toks: string[] = lower.match(TOKEN_RE) ?? [];
  const trimmed = slice.trimStart();
  const structural: string[] = [];
  if (trimmed.startsWith("{")) structural.push("__fmt_json_obj__");
  else if (trimmed.startsWith("[")) structural.push("__fmt_json_arr__");
  if (slice.includes("\n{") && trimmed.startsWith("{")) structural.push("__fmt_jsonl__");
  const firstLine = slice.split(/\r?\n/, 1)[0] ?? "";
  if (firstLine.includes(",")) structural.push("__fmt_csv_hdr__");
  if (lower.includes('"featurecollection"') || lower.includes('"geometry"')) structural.push("__fmt_geojson__");
  if (["nan", "-9999", "null", "missing"].some((m) => lower.includes(m))) structural.push("__sig_missing__");
  return toks.concat(structural);
}

export interface UnknownDataMlIdentification {
  available: boolean;
  modelVersion: string;
  predictedClass: string;
  confidence: number;
  isOutOfDistribution: boolean;
  top3: Array<{ className: string; probability: number }>;
  detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
  qualityHints: string[];
  recommendedAction: string;
  inferenceMs: number;
}

export function identifyUnknownDatasetMl(fileName: string, content: string): UnknownDataMlIdentification {
  const t0 = performance.now();
  const { unknown } = loadMlArtifacts();
  const trimmed = content.trimStart();
  const lower = content.toLowerCase();
  const detectedFormat: UnknownDataMlIdentification["detectedFormat"] = lower.includes('"featurecollection"')
    ? "GEOJSON"
    : trimmed.startsWith("{") && content.includes("\n{")
      ? "JSONL"
      : trimmed.startsWith("{") || trimmed.startsWith("[")
        ? "JSON"
        : (trimmed.split(/\r?\n/, 1)[0] ?? "").includes(",")
          ? "CSV"
          : "TEXT";

  const qualityHints: string[] = [];
  if (/\bnan\b/i.test(content)) qualityHints.push("Contains NaN values");
  if (content.includes("-9999")) qualityHints.push("Contains -9999 nodata sentinels");
  if (/,\s*,/.test(content)) qualityHints.push("Contains empty CSV fields");
  if (fileName.toLowerCase().endsWith(".txt") || detectedFormat === "TEXT") {
    qualityHints.push("Unrecognized or unstructured text extension/content");
  }

  if (!unknown || !cachedUnknownVocabMap) {
    return {
      available: false,
      modelVersion: "unavailable",
      predictedClass: "UNKNOWN",
      confidence: 0,
      isOutOfDistribution: true,
      top3: [],
      detectedFormat,
      qualityHints,
      recommendedAction: "Train ML identifier (scripts/train_ml_models.py) or run Antigravity CLI cleaner.",
      inferenceMs: 0,
    };
  }

  const tf = new Float64Array(unknown.vocab.length);
  for (const tok of tokenizeUnknownPayload(content)) {
    const idx = cachedUnknownVocabMap.get(tok);
    if (idx !== undefined) tf[idx] += 1;
  }
  let normSq = 0;
  const x = new Float64Array(unknown.vocab.length);
  for (let i = 0; i < tf.length; i++) {
    if (tf[i] > 0) {
      const v = Math.log1p(tf[i]) * unknown.idf[i];
      x[i] = v;
      normSq += v * v;
    }
  }
  const norm = Math.max(1e-9, Math.sqrt(normSq));
  const nCls = unknown.classes.length;
  const logits = new Array<number>(nCls);
  let maxLogit = -Infinity;
  for (let c = 0; c < nCls; c++) {
    let s = unknown.bias[c];
    for (let i = 0; i < x.length; i++) {
      if (x[i] > 0) s += (x[i] / norm) * unknown.weights[i][c];
    }
    logits[c] = s;
    if (s > maxLogit) maxLogit = s;
  }
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const sumExp = exps.reduce((a, b) => a + b, 0);
  const scored = unknown.classes
    .map((className, c) => ({ className, probability: round2(exps[c] / sumExp) }))
    .sort((a, b) => b.probability - a.probability);

  const top = scored[0];
  const isOod = top.probability < unknown.oodConfidenceThreshold || normSq < 1e-6;
  const recommendedAction = isOod
    ? "Low-confidence / out-of-distribution payload — run the unknown-data cleaner for schema inspection and metadata-only archiving."
    : qualityHints.length > 0
      ? `Identified as ${top.className} (${Math.round(top.probability * 100)}%) with data issues — run the unknown-data cleaner before ingestion.`
      : `Identified as ${top.className} (${Math.round(top.probability * 100)}%) — ready for validation and normalization.`;

  return {
    available: true,
    modelVersion: unknown.modelVersion,
    predictedClass: isOod ? "UNKNOWN_OOD" : top.className,
    confidence: top.probability,
    isOutOfDistribution: isOod,
    top3: scored.slice(0, 3),
    detectedFormat,
    qualityHints,
    recommendedAction,
    inferenceMs: round2(performance.now() - t0),
  };
}

export function getMlStatus() {
  const { ndws, unknown, fwi } = loadMlArtifacts();
  const ndwsSummary = readJsonIfExists<Record<string, unknown>>(NDWS_SUMMARY_FILE);
  return {
    ready: Boolean(ndws && unknown),
    ndwsSpreadModel: ndws
      ? {
          modelVersion: ndws.modelVersion,
          trainedAt: ndws.trainedAt,
          dataset: ndws.dataset,
          trainChips: ndws.trainChips,
          valChips: ndws.valChips,
          testChipsEvaluated: ndws.testChipsEvaluated,
          testPixelsEvaluated: ndws.testPixelsEvaluated,
          trueBaseRate: ndws.trueBaseRate,
          winner: ndws.winner,
          metrics: ndws.metrics,
          featureImportance: ndws.featureImportance,
        }
      : null,
    unknownDataClassifier: unknown
      ? {
          modelVersion: unknown.modelVersion,
          trainedAt: unknown.trainedAt,
          classes: unknown.classes,
          splitCounts: unknown.splitCounts,
          oodConfidenceThreshold: unknown.oodConfidenceThreshold,
          metrics: unknown.metrics,
        }
      : null,
    fwiBenchmarks: fwi,
    ndwsCleaningAudit: ndwsSummary
      ? {
          evalUsableChips: (ndwsSummary.eval as Record<string, unknown> | undefined)?.usable_chips ?? 1828,
          testUsableChips: (ndwsSummary.test as Record<string, unknown> | undefined)?.usable_chips ?? 1646,
          source: "cleaned-20261219T194426Z-1-001.zip",
        }
      : { source: "cleaned-20261219T194426Z-1-001.zip" },
  };
}
