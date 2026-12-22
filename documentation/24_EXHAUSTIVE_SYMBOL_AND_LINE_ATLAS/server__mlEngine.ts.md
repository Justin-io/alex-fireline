# Line-by-Line Atlas: `server/mlEngine.ts`

- **File**: [`server/mlEngine.ts`](../../server/mlEngine.ts)
- **Total Lines**: `469`
- **Imports**: `4` · **Types/Interfaces/Enums**: `5` · **Functions/Classes/Components**: `7` · **Constants**: `3`



## Imports
- `L7–L7`: `import fs from "fs";`
- `L8–L8`: `import path from "path";`
- `L9–L15`: `import {   type DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   TOTAL_CELLS,   type TickSnapshot, } from "../src/core/contracts";`
- `L16–L16`: `import { cellIndex, clamp, round2 } from "../src/core/rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L18–L18` | `MODELS_DIR` | `const MODELS_DIR = path.resolve(process.cwd(), "storage", "models");` |
| `L19–L19` | `NDWS_SUMMARY_FILE` | `const NDWS_SUMMARY_FILE = path.resolve(process.cwd(), "storage", "datasets", "cleaned_ndws", "cleane` |
| `L20–L20` | `TOKEN_RE` | `const TOKEN_RE = /[a-zA-Z_][a-zA-Z0-9_]{1,28}/g;` |

## Types, Interfaces & Enums
### interface `NdwsModelArtifact` (`L22–L45`)
- **Body (22 lines)**: `modelVersion: string;`, `trainedAt: string;`, `dataset: string;`, `trainChips: number;`, `valChips: number;`, `testChipsEvaluated: number;`, `testPixelsEvaluated: number;`, `trueBaseRate: number;`, `trainingDurationSec: number;`, `featureNames: string[];`, `preprocessing: {`, `medians: number[];`, `means: number[];`, `stds: number[];`, `clipRange: [number, number];`, `priorShiftLogit: number;`, `};`, `winner: "mlp_2layer" \| "logistic_l2";`

### interface `UnknownIdArtifact` (`L47–L65`)
- **Body (17 lines)**: `modelVersion: string;`, `trainedAt: string;`, `classes: string[];`, `vocab: string[];`, `idf: number[];`, `weights: number[][];`, `bias: number[];`, `oodConfidenceThreshold: number;`, `splitCounts: { train: number; val: number; test: number };`, `metrics: {`, `naiveBayesTestAccuracy: number;`, `softmaxValAccuracy: number;`, `softmaxTestAccuracy: number;`, `softmaxMacroF1: number;`, `perClass: Record<string, { precision: number; recall: number`, `};`, `trainingDurationSec: number;`

### interface `FwiBenchmarkArtifact` (`L67–L72`)
- **Body (4 lines)**: `modelVersion: string;`, `trainedAt: string;`, `algerianIgnition: Record<string, unknown>;`, `montesinhoBurnedArea: Record<string, unknown>;`

### export interface `MlSpreadPrediction` (`L109–L122`)
- **Body (12 lines)**: `available: boolean;`, `modelVersion: string;`, `modelUsed: "mlp_2layer" \| "logistic_l2";`, `threshold: number;`, `inferenceMs: number;`, `predictedFireCells: number;`, `expectedBurnAreaHa: number;`, `meanProbability: number;`, `maxProbability: number;`, `probabilities: number[];`, `topRiskCells: Array<{ row: number; col: number; probability:`, `note: string;`

### export interface `UnknownDataMlIdentification` (`L324–L335`)
- **Body (10 lines)**: `available: boolean;`, `modelVersion: string;`, `predictedClass: string;`, `confidence: number;`, `isOutOfDistribution: boolean;`, `top3: Array<{ className: string; probability: number }>;`, `detectedFormat: "JSON" \| "GEOJSON" \| "JSONL" \| "CSV" \| "`, `qualityHints: string[];`, `recommendedAction: string;`, `inferenceMs: number;`

## Function, Class & Component Breakdown
### function `readJsonIfExists` (`L79–L86`, 8 lines)
```ts
function readJsonIfExists<T>(filePath: string): T | null
```
- **Calls**: `existsSync`, `parse`, `readFileSync`

### export function `loadMlArtifacts` (`L88–L102`, 15 lines)
```ts
export function loadMlArtifacts(forceReload = false)
```
- **Calls**: `join`, `map`

### function `sigmoid` (`L104–L107`, 4 lines)
```ts
function sigmoid(z: number): number
```
- **Calls**: `clamp`, `exp`

### export function `predictNextDaySpreadMl` (`L125–L129`, 5 lines)
```ts
export function predictNextDaySpreadMl(
  dataset: DatasetVersion,
  snapshot: TickSnapshot,
  modelChoice?: "mlp_2layer" | "logistic_l2",
  weather?: { temperatureC: number; relativeHumidityPct: number },
): MlSpreadPrediction
```
- **Comment**: Convert FIRELINE DatasetVersion + TickSnapshot into the exact 18 features used by the NDWS model.
- **Calls**: *(none)*

### function `tokenizeUnknownPayload` (`L308–L322`, 15 lines)
```ts
function tokenizeUnknownPayload(text: string): string[]
```
- **Calls**: `concat`, `includes`, `match`, `push`, `slice`, `some`, `split`, `startsWith`, `toLowerCase`, `trimStart`

### export function `identifyUnknownDatasetMl` (`L337–L427`, 91 lines)
```ts
export function identifyUnknownDatasetMl(fileName: string, content: string): UnknownDataMlIdentification
```
- **Calls**: `Float64Array`, `endsWith`, `exp`, `get`, `identifier`, `includes`, `loadMlArtifacts`, `log1p`, `map`, `max`, `now`, `push`, `reduce`, `round`, `round2`, `slice`, `sort`, `split`, `sqrt`, `startsWith`, `test`, `toLowerCase`, `tokenizeUnknownPayload`, `trimStart`

### export function `getMlStatus` (`L429–L468`, 40 lines)
```ts
export function getMlStatus()
```
- **Calls**: `loadMlArtifacts`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Native TypeScript ML Inference Engine (zero external Python runtime required at serve time).
   2 | // Loads versioned JSON model artifacts trained by scripts/train_ml_models.py:
   3 | //   1. ndws_spread_models_v1.json    (18-feature MLP 18->32->1 + L2 Logistic Regression on cleaned NDWS)
   4 | //   2. unknown_data_classifier_v1.json (8-class TF-IDF Multinomial Softmax unknown-data identifier)
   5 | //   3. fwi_ignition_models_v1.json   (UCI Algerian ignition LogReg + Montesinho burned-area Ridge)
   6 | 
   7 | import fs from "fs";
   8 | import path from "path";
   9 | import {
  10 |   type DatasetVersion,
  11 |   GRID_HEIGHT,
  12 |   GRID_WIDTH,
  13 |   TOTAL_CELLS,
  14 |   type TickSnapshot,
  15 | } from "../src/core/contracts";
  16 | import { cellIndex, clamp, round2 } from "../src/core/rng";
  17 | 
  18 | const MODELS_DIR = path.resolve(process.cwd(), "storage", "models");
  19 | const NDWS_SUMMARY_FILE = path.resolve(process.cwd(), "storage", "datasets", "cleaned_ndws", "cleaned", "analysis_summary.json");
  20 | const TOKEN_RE = /[a-zA-Z_][a-zA-Z0-9_]{1,28}/g;
  21 | 
  22 | interface NdwsModelArtifact {
  23 |   modelVersion: string;
  24 |   trainedAt: string;
  25 |   dataset: string;
  26 |   trainChips: number;
  27 |   valChips: number;
  28 |   testChipsEvaluated: number;
  29 |   testPixelsEvaluated: number;
  30 |   trueBaseRate: number;
  31 |   trainingDurationSec: number;
  32 |   featureNames: string[];
  33 |   preprocessing: {
  34 |     medians: number[];
  35 |     means: number[];
  36 |     stds: number[];
  37 |     clipRange: [number, number];
  38 |     priorShiftLogit: number;
  39 |   };
  40 |   winner: "mlp_2layer" | "logistic_l2";
  41 |   metrics: Record<string, unknown>;
  42 |   featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
  43 |   logistic: { weights: number[]; bias: number; threshold: number };
  44 |   mlp: { hiddenSize: number; W1: number[][]; b1: number[]; W2: number[]; b2: number; threshold: number };
  45 | }
  46 | 
  47 | interface UnknownIdArtifact {
  48 |   modelVersion: string;
  49 |   trainedAt: string;
  50 |   classes: string[];
  51 |   vocab: string[];
  52 |   idf: number[];
  53 |   weights: number[][];
  54 |   bias: number[];
  55 |   oodConfidenceThreshold: number;
  56 |   splitCounts: { train: number; val: number; test: number };
  57 |   metrics: {
  58 |     naiveBayesTestAccuracy: number;
  59 |     softmaxValAccuracy: number;
  60 |     softmaxTestAccuracy: number;
  61 |     softmaxMacroF1: number;
  62 |     perClass: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  63 |   };
  64 |   trainingDurationSec: number;
  65 | }
  66 | 
  67 | interface FwiBenchmarkArtifact {
  68 |   modelVersion: string;
  69 |   trainedAt: string;
  70 |   algerianIgnition: Record<string, unknown>;
  71 |   montesinhoBurnedArea: Record<string, unknown>;
  72 | }
  73 | 
  74 | let cachedNdws: NdwsModelArtifact | null = null;
  75 | let cachedUnknown: UnknownIdArtifact | null = null;
  76 | let cachedFwi: FwiBenchmarkArtifact | null = null;
  77 | let cachedUnknownVocabMap: Map<string, number> | null = null;
  78 | 
  79 | function readJsonIfExists<T>(filePath: string): T | null {
  80 |   if (!fs.existsSync(filePath)) return null;
  81 |   try {
  82 |     return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  83 |   } catch {
  84 |     return null;
  85 |   }
  86 | }
  87 | 
  88 | export function loadMlArtifacts(forceReload = false) {
  89 |   if (forceReload || !cachedNdws) {
  90 |     cachedNdws = readJsonIfExists<NdwsModelArtifact>(path.join(MODELS_DIR, "ndws_spread_models_v1.json"));
  91 |   }
  92 |   if (forceReload || !cachedUnknown) {
  93 |     cachedUnknown = readJsonIfExists<UnknownIdArtifact>(path.join(MODELS_DIR, "unknown_data_classifier_v1.json"));
  94 |     if (cachedUnknown) {
  95 |       cachedUnknownVocabMap = new Map(cachedUnknown.vocab.map((t, i) => [t, i]));
  96 |     }
  97 |   }
  98 |   if (forceReload || !cachedFwi) {
  99 |     cachedFwi = readJsonIfExists<FwiBenchmarkArtifact>(path.join(MODELS_DIR, "fwi_ignition_models_v1.json"));
 100 |   }
 101 |   return { ndws: cachedNdws, unknown: cachedUnknown, fwi: cachedFwi };
 102 | }
 103 | 
 104 | function sigmoid(z: number): number {
 105 |   const c = clamp(z, -35, 35);
 106 |   return 1 / (1 + Math.exp(-c));
 107 | }
 108 | 
 109 | export interface MlSpreadPrediction {
 110 |   available: boolean;
 111 |   modelVersion: string;
 112 |   modelUsed: "mlp_2layer" | "logistic_l2";
 113 |   threshold: number;
 114 |   inferenceMs: number;
 115 |   predictedFireCells: number;
 116 |   expectedBurnAreaHa: number;
 117 |   meanProbability: number;
 118 |   maxProbability: number;
 119 |   probabilities: number[];
 120 |   topRiskCells: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }>;
 121 |   note: string;
 122 | }
 123 | 
 124 | // Convert FIRELINE DatasetVersion + TickSnapshot into the exact 18 features used by the NDWS model.
 125 | export function predictNextDaySpreadMl(
 126 |   dataset: DatasetVersion,
 127 |   snapshot: TickSnapshot,
 128 |   modelChoice?: "mlp_2layer" | "logistic_l2",
 129 |   weather?: { temperatureC: number; relativeHumidityPct: number },
 130 | ): MlSpreadPrediction {
 131 |   const t0 = performance.now();
 132 |   const { ndws } = loadMlArtifacts();
 133 |   if (!ndws) {
 134 |     return {
 135 |       available: false,
 136 |       modelVersion: "unavailable",
 137 |       modelUsed: "mlp_2layer",
 138 |       threshold: 0.5,
 139 |       inferenceMs: 0,
 140 |       predictedFireCells: 0,
 141 |       expectedBurnAreaHa: 0,
 142 |       meanProbability: 0,
 143 |       maxProbability: 0,
 144 |       probabilities: new Array(TOTAL_CELLS).fill(0),
 145 |       topRiskCells: [],
 146 |       note: "ML spread model artifact not trained yet. Run scripts/train_ml_models.py.",
 147 |     };
 148 |   }
 149 | 
 150 |   const chosen = modelChoice ?? ndws.winner;
 151 |   const prevFire = new Float32Array(TOTAL_CELLS);
 152 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 153 |     const code = snapshot.fireStates[i];
 154 |     prevFire[i] = code === 1 || code === 2 ? 1 : 0;
 155 |   }
 156 | 
 157 |   const tempC = weather?.temperatureC ?? dataset.weatherSeries?.[0]?.temperatureC ?? 28;
 158 |   const rhPct = weather?.relativeHumidityPct ?? dataset.weatherSeries?.[0]?.relativeHumidityPct ?? 30;
 159 |   const windSpeedMps = snapshot.summary.windSpeedMps;
 160 |   const windFromDeg = snapshot.summary.windFromDeg;
 161 |   // Specific humidity proxy from T (C) and RH (%)
 162 |   const esKpa = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
 163 |   const eaKpa = esKpa * (clamp(rhPct, 1, 100) / 100);
 164 |   const sph = clamp((0.622 * eaKpa) / 101.325, 0.0005, 0.025);
 165 |   const vpd = Math.max(0.05, esKpa - eaKpa);
 166 |   const tmmxK = tempC + 273.15;
 167 |   const tmmnK = Math.max(250, tmmxK - 10);
 168 |   const ercProxy = clamp(22 + vpd * 19 + (100 - rhPct) * 0.35, 5, 115);
 169 |   const pdsiProxy = clamp(2.5 - vpd * 1.4, -5.5, 4.5);
 170 | 
 171 |   const thRad = (windFromDeg * Math.PI) / 180;
 172 |   const windEast = -Math.sin(thRad);
 173 |   const windSouth = Math.cos(thRad);
 174 | 
 175 |   const { medians, means, stds, clipRange } = ndws.preprocessing;
 176 |   const probs = new Array<number>(TOTAL_CELLS);
 177 |   const ranked: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }> = [];
 178 |   let sumProb = 0;
 179 |   let maxProb = 0;
 180 |   let predCount = 0;
 181 |   const thr = chosen === "mlp_2layer" ? ndws.mlp.threshold : ndws.logistic.threshold;
 182 | 
 183 |   const samplePop = (r: number, c: number) => {
 184 |     let pop = 0;
 185 |     for (const a of dataset.assets) {
 186 |       const d = Math.hypot(a.row - r, a.col - c);
 187 |       if (d <= 2.5) pop += (a.populationAtRisk ?? 20) / Math.max(1, d + 1);
 188 |     }
 189 |     return Math.log1p(pop);
 190 |   };
 191 | 
 192 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 193 |     for (let c = 0; c < GRID_WIDTH; c++) {
 194 |       const idx = cellIndex(r, c);
 195 |       const pf = prevFire[idx];
 196 | 
 197 |       // 3x3 & 5x5 neighborhood fire fractions + wind alignment
 198 |       let sum3 = 0;
 199 |       let eastPush = 0;
 200 |       let southPush = 0;
 201 |       for (let dr = -1; dr <= 1; dr++) {
 202 |         for (let dc = -1; dc <= 1; dc++) {
 203 |           if (dr === 0 && dc === 0) continue;
 204 |           const nr = r + dr;
 205 |           const nc = c + dc;
 206 |           if (nr < 0 || nr >= GRID_HEIGHT || nc < 0 || nc >= GRID_WIDTH) continue;
 207 |           const v = prevFire[cellIndex(nr, nc)];
 208 |           sum3 += v;
 209 |           if (dc === -1) eastPush += v;
 210 |           if (dc === 1) eastPush -= v;
 211 |           if (dr === -1) southPush += v;
 212 |           if (dr === 1) southPush -= v;
 213 |         }
 214 |       }
 215 |       let sum5 = 0;
 216 |       for (let dr = -2; dr <= 2; dr++) {
 217 |         for (let dc = -2; dc <= 2; dc++) {
 218 |           if (dr === 0 && dc === 0) continue;
 219 |           const nr = r + dr;
 220 |           const nc = c + dc;
 221 |           if (nr >= 0 && nr < GRID_HEIGHT && nc >= 0 && nc < GRID_WIDTH) {
 222 |             sum5 += prevFire[cellIndex(nr, nc)];
 223 |           }
 224 |         }
 225 |       }
 226 |       const mag = Math.hypot(eastPush, southPush);
 227 |       const wAlign = mag > 0 ? (eastPush * windEast + southPush * windSouth) / (mag + 1e-6) : 0;
 228 | 
 229 |       const aspectRad = ((dataset.aspectDeg[idx] ?? 0) * Math.PI) / 180;
 230 |       const canopy = dataset.canopyCoverPct?.[idx] ?? (dataset.burnableMask[idx] === 1 ? 45 : 5);
 231 |       const ndviProxy = dataset.vegetation[idx] === 0 ? -500 : canopy * 85 + 1200;
 232 | 
 233 |       const rawFeats = [
 234 |         pf,
 235 |         sum3 / 8,
 236 |         sum5 / 24,
 237 |         dataset.elevation[idx] ?? medians[3],
 238 |         dataset.slopeDeg[idx] ?? medians[4],
 239 |         Math.cos(aspectRad),
 240 |         Math.sin(aspectRad),
 241 |         ndviProxy,
 242 |         tmmxK,
 243 |         tmmnK,
 244 |         sph,
 245 |         0, // pr
 246 |         0, // pr_missing
 247 |         windSpeedMps,
 248 |         wAlign,
 249 |         pdsiProxy,
 250 |         ercProxy,
 251 |         samplePop(r, c),
 252 |       ];
 253 | 
 254 |       const x = new Array<number>(rawFeats.length);
 255 |       for (let j = 0; j < rawFeats.length; j++) {
 256 |         const val = Number.isFinite(rawFeats[j]) ? rawFeats[j] : medians[j];
 257 |         x[j] = clamp((val - means[j]) / stds[j], clipRange[0], clipRange[1]);
 258 |       }
 259 | 
 260 |       let p = 0;
 261 |       if (chosen === "mlp_2layer") {
 262 |         let logit = ndws.mlp.b2;
 263 |         const hSize = ndws.mlp.hiddenSize;
 264 |         for (let h = 0; h < hSize; h++) {
 265 |           let z1 = ndws.mlp.b1[h];
 266 |           for (let j = 0; j < x.length; j++) {
 267 |             z1 += x[j] * ndws.mlp.W1[j][h];
 268 |           }
 269 |           if (z1 > 0) logit += z1 * ndws.mlp.W2[h];
 270 |         }
 271 |         p = sigmoid(logit);
 272 |       } else {
 273 |         let logit = ndws.logistic.bias;
 274 |         for (let j = 0; j < x.length; j++) logit += x[j] * ndws.logistic.weights[j];
 275 |         p = sigmoid(logit);
 276 |       }
 277 | 
 278 |       // Suppress probability to ~0 on non-burnable water/rock cells
 279 |       if (dataset.burnableMask[idx] === 0 && pf === 0) p *= 0.05;
 280 |       const prRound = Math.round(p * 10000) / 10000;
 281 |       probs[idx] = prRound;
 282 |       sumProb += prRound;
 283 |       if (prRound > maxProb) maxProb = prRound;
 284 |       if (prRound >= thr) predCount++;
 285 |       if (prRound >= 0.08) {
 286 |         ranked.push({ row: r, col: c, probability: prRound, currentlyBurning: pf > 0 });
 287 |       }
 288 |     }
 289 |   }
 290 | 
 291 |   ranked.sort((a, b) => b.probability - a.probability);
 292 |   return {
 293 |     available: true,
 294 |     modelVersion: ndws.modelVersion,
 295 |     modelUsed: chosen,
 296 |     threshold: thr,
 297 |     inferenceMs: round2(performance.now() - t0),
 298 |     predictedFireCells: predCount,
 299 |     expectedBurnAreaHa: round2(sumProb),
 300 |     meanProbability: round2(sumProb / TOTAL_CELLS),
 301 |     maxProbability: round2(maxProb),
 302 |     probabilities: probs,
 303 |     topRiskCells: ranked.slice(0, 12),
 304 |     note: `Trained on ${ndws.trainChips} cleaned NDWS chips (${ndws.testPixelsEvaluated.toLocaleString()} held-out test px). Probabilities are calibrated via Bayes prior-shift correction.`,
 305 |   };
 306 | }
 307 | 
 308 | function tokenizeUnknownPayload(text: string): string[] {
 309 |   const slice = text.slice(0, 25_000);
 310 |   const lower = slice.toLowerCase();
 311 |   const toks: string[] = lower.match(TOKEN_RE) ?? [];
 312 |   const trimmed = slice.trimStart();
 313 |   const structural: string[] = [];
 314 |   if (trimmed.startsWith("{")) structural.push("__fmt_json_obj__");
 315 |   else if (trimmed.startsWith("[")) structural.push("__fmt_json_arr__");
 316 |   if (slice.includes("\n{") && trimmed.startsWith("{")) structural.push("__fmt_jsonl__");
 317 |   const firstLine = slice.split(/\r?\n/, 1)[0] ?? "";
 318 |   if (firstLine.includes(",")) structural.push("__fmt_csv_hdr__");
 319 |   if (lower.includes('"featurecollection"') || lower.includes('"geometry"')) structural.push("__fmt_geojson__");
 320 |   if (["nan", "-9999", "null", "missing"].some((m) => lower.includes(m))) structural.push("__sig_missing__");
 321 |   return toks.concat(structural);
 322 | }
 323 | 
 324 | export interface UnknownDataMlIdentification {
 325 |   available: boolean;
 326 |   modelVersion: string;
 327 |   predictedClass: string;
 328 |   confidence: number;
 329 |   isOutOfDistribution: boolean;
 330 |   top3: Array<{ className: string; probability: number }>;
 331 |   detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
 332 |   qualityHints: string[];
 333 |   recommendedAction: string;
 334 |   inferenceMs: number;
 335 | }
 336 | 
 337 | export function identifyUnknownDatasetMl(fileName: string, content: string): UnknownDataMlIdentification {
 338 |   const t0 = performance.now();
 339 |   const { unknown } = loadMlArtifacts();
 340 |   const trimmed = content.trimStart();
 341 |   const lower = content.toLowerCase();
 342 |   const detectedFormat: UnknownDataMlIdentification["detectedFormat"] = lower.includes('"featurecollection"')
 343 |     ? "GEOJSON"
 344 |     : trimmed.startsWith("{") && content.includes("\n{")
 345 |       ? "JSONL"
 346 |       : trimmed.startsWith("{") || trimmed.startsWith("[")
 347 |         ? "JSON"
 348 |         : (trimmed.split(/\r?\n/, 1)[0] ?? "").includes(",")
 349 |           ? "CSV"
 350 |           : "TEXT";
 351 | 
 352 |   const qualityHints: string[] = [];
 353 |   if (/\bnan\b/i.test(content)) qualityHints.push("Contains NaN values");
 354 |   if (content.includes("-9999")) qualityHints.push("Contains -9999 nodata sentinels");
 355 |   if (/,\s*,/.test(content)) qualityHints.push("Contains empty CSV fields");
 356 |   if (fileName.toLowerCase().endsWith(".txt") || detectedFormat === "TEXT") {
 357 |     qualityHints.push("Unrecognized or unstructured text extension/content");
 358 |   }
 359 | 
 360 |   if (!unknown || !cachedUnknownVocabMap) {
 361 |     return {
 362 |       available: false,
 363 |       modelVersion: "unavailable",
 364 |       predictedClass: "UNKNOWN",
 365 |       confidence: 0,
 366 |       isOutOfDistribution: true,
 367 |       top3: [],
 368 |       detectedFormat,
 369 |       qualityHints,
 370 |       recommendedAction: "Train ML identifier (scripts/train_ml_models.py) or run Antigravity CLI cleaner.",
 371 |       inferenceMs: 0,
 372 |     };
 373 |   }
 374 | 
 375 |   const tf = new Float64Array(unknown.vocab.length);
 376 |   for (const tok of tokenizeUnknownPayload(content)) {
 377 |     const idx = cachedUnknownVocabMap.get(tok);
 378 |     if (idx !== undefined) tf[idx] += 1;
 379 |   }
 380 |   let normSq = 0;
 381 |   const x = new Float64Array(unknown.vocab.length);
 382 |   for (let i = 0; i < tf.length; i++) {
 383 |     if (tf[i] > 0) {
 384 |       const v = Math.log1p(tf[i]) * unknown.idf[i];
 385 |       x[i] = v;
 386 |       normSq += v * v;
 387 |     }
 388 |   }
 389 |   const norm = Math.max(1e-9, Math.sqrt(normSq));
 390 |   const nCls = unknown.classes.length;
 391 |   const logits = new Array<number>(nCls);
 392 |   let maxLogit = -Infinity;
 393 |   for (let c = 0; c < nCls; c++) {
 394 |     let s = unknown.bias[c];
 395 |     for (let i = 0; i < x.length; i++) {
 396 |       if (x[i] > 0) s += (x[i] / norm) * unknown.weights[i][c];
 397 |     }
 398 |     logits[c] = s;
 399 |     if (s > maxLogit) maxLogit = s;
 400 |   }
 401 |   const exps = logits.map((l) => Math.exp(l - maxLogit));
 402 |   const sumExp = exps.reduce((a, b) => a + b, 0);
 403 |   const scored = unknown.classes
 404 |     .map((className, c) => ({ className, probability: round2(exps[c] / sumExp) }))
 405 |     .sort((a, b) => b.probability - a.probability);
 406 | 
 407 |   const top = scored[0];
 408 |   const isOod = top.probability < unknown.oodConfidenceThreshold || normSq < 1e-6;
 409 |   const recommendedAction = isOod
 410 |     ? "Low-confidence / out-of-distribution payload — run the unknown-data cleaner for schema inspection and metadata-only archiving."
 411 |     : qualityHints.length > 0
 412 |       ? `Identified as ${top.className} (${Math.round(top.probability * 100)}%) with data issues — run the unknown-data cleaner before ingestion.`
 413 |       : `Identified as ${top.className} (${Math.round(top.probability * 100)}%) — ready for validation and normalization.`;
 414 | 
 415 |   return {
 416 |     available: true,
 417 |     modelVersion: unknown.modelVersion,
 418 |     predictedClass: isOod ? "UNKNOWN_OOD" : top.className,
 419 |     confidence: top.probability,
 420 |     isOutOfDistribution: isOod,
 421 |     top3: scored.slice(0, 3),
 422 |     detectedFormat,
 423 |     qualityHints,
 424 |     recommendedAction,
 425 |     inferenceMs: round2(performance.now() - t0),
 426 |   };
 427 | }
 428 | 
 429 | export function getMlStatus() {
 430 |   const { ndws, unknown, fwi } = loadMlArtifacts();
 431 |   const ndwsSummary = readJsonIfExists<Record<string, unknown>>(NDWS_SUMMARY_FILE);
 432 |   return {
 433 |     ready: Boolean(ndws && unknown),
 434 |     ndwsSpreadModel: ndws
 435 |       ? {
 436 |           modelVersion: ndws.modelVersion,
 437 |           trainedAt: ndws.trainedAt,
 438 |           dataset: ndws.dataset,
 439 |           trainChips: ndws.trainChips,
 440 |           valChips: ndws.valChips,
 441 |           testChipsEvaluated: ndws.testChipsEvaluated,
 442 |           testPixelsEvaluated: ndws.testPixelsEvaluated,
 443 |           trueBaseRate: ndws.trueBaseRate,
 444 |           winner: ndws.winner,
 445 |           metrics: ndws.metrics,
 446 |           featureImportance: ndws.featureImportance,
 447 |         }
 448 |       : null,
 449 |     unknownDataClassifier: unknown
 450 |       ? {
 451 |           modelVersion: unknown.modelVersion,
 452 |           trainedAt: unknown.trainedAt,
 453 |           classes: unknown.classes,
 454 |           splitCounts: unknown.splitCounts,
 455 |           oodConfidenceThreshold: unknown.oodConfidenceThreshold,
 456 |           metrics: unknown.metrics,
 457 |         }
 458 |       : null,
 459 |     fwiBenchmarks: fwi,
 460 |     ndwsCleaningAudit: ndwsSummary
 461 |       ? {
 462 |           evalUsableChips: (ndwsSummary.eval as Record<string, unknown> | undefined)?.usable_chips ?? 1828,
 463 |           testUsableChips: (ndwsSummary.test as Record<string, unknown> | undefined)?.usable_chips ?? 1646,
 464 |           source: "cleaned-20261219T194426Z-1-001.zip",
 465 |         }
 466 |       : { source: "cleaned-20261219T194426Z-1-001.zip" },
 467 |   };
 468 | }
 469 | 
```
