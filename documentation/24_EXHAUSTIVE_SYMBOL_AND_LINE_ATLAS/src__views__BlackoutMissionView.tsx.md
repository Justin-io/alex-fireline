# Line-by-Line Atlas: `src/views/BlackoutMissionView.tsx`

- **File**: [`src/views/BlackoutMissionView.tsx`](../../src/views/BlackoutMissionView.tsx)
- **Total Lines**: `1242`
- **Imports**: `6` · **Types/Interfaces/Enums**: `8` · **Functions/Classes/Components**: `4` · **Constants**: `2`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useRef, useState } from "react";`
- `L2–L17`: `import {   Activity,   AlertTriangle,   BarChart3,   CheckCircle2,   Columns2,   Compass,   Download,   EyeOff,   Flame,   Layers,   Shield,   Si`
- `L18–L18`: `import type { BlackoutScenarioId, BlackoutSourceId } from "../core/blackoutEngine";`
- `L19–L19`: `import type { BlackoutV2CheckpointInference } from "../core/blackoutEngineV2";`
- `L20–L20`: `import { EChartBox } from "../components/EChartBox";`
- `L21–L21`: `import { UnknownDatasetLabPanel } from "../components/UnknownDatasetLabPanel";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L184–L184` | `UNIT_COLORS` | `const UNIT_COLORS = ["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#eab308", "#ec4899"];` |
| `L185–L190` | `TARGET_LABELS` | `const TARGET_LABELS: Record<TargetKey, string> = {` |

## Types, Interfaces & Enums
### type `TargetKey` (`L23–L23`)
```ts
type TargetKey = "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6";
```

### type `MetricKey` (`L24–L24`)
```ts
type MetricKey = "logLoss" | "brier" | "rocAuc" | "prAuc" | "f1" | "iou";
```

### type `LabTab` (`L25–L25`)
```ts
type LabTab = "evolution" | "calibration" | "trajectory" | "sensors" | "unknown";
```

### type `LayerKey` (`L26–L38`)
```ts
type LayerKey =
  | "burning"
  | "affected"
  | "new3"
  | "new6"
  | "error"
```

### interface `MetricRow` (`L40–L58`)
- **Body (17 lines)**: `n: number;`, `positives: number;`, `expectedSum: number;`, `rocAuc: number;`, `prAuc: number;`, `logLoss: number;`, `brier: number;`, `ece: number;`, `f1: number;`, `iou: number;`, `threshold: number;`, `precision: number;`, `recall: number;`, `tp: number;`, `fp: number;`, `fn: number;`, `tn: number;`

### interface `TargetEval` (`L60–L83`)
- **Body (22 lines)**: `winner: string;`, `v1Reference?: MetricRow;`, `v2Reference?: MetricRow;`, `v3LeakyReference?: MetricRow;`, `physicsMcOnly: MetricRow;`, `enkfMcEnsemble: MetricRow;`, `logisticL2: MetricRow;`, `mlp2Layer: MetricRow;`, `gbdt: MetricRow;`, `superEnsembleV2?: MetricRow;`, `superEnsembleV3?: MetricRow;`, `superEnsembleV4Nested?: MetricRow;`, `murphyDecomposition?: { brier: number; reliability: number; `, `bssVsPhysics?: number;`, `fssByScale?: { w1: number; w3: number; w5: number; w7: numbe`, `areaCrps?: { meanCrpsHa: number; areaCov90Pct: number; avgCo`, `bayesFloor?: { nullLogLoss: number; estimatedIrreducibleLogL`, `winnerCalibration: Array<{ binLo: number; binHi: number; cou`

### interface `BlackoutV2StatusPayload` (`L88–L176`)
- **Body (87 lines)**: `available: boolean;`, `offlineReady: boolean;`, `modelVersion: string;`, `trainedAt: string;`, `trainingDurationSec: number;`, `researchBasis?: string[];`, `inverseCalibration?: { s_pow: number; p_out: number; wind_mu`, `dawidSkeneBenchmark?: {`, `clean: { sources: Record<string, { tpr: number; fpr: number;`, `rogueInvertedDroneB: { rogueSourcesDetected: string[]; sourc`, `} \| null;`, `conformalSummary?: Record<string, Record<string, { q90Residu`, `futureExtrapolation?: Record<string, { enkfOnly: { rocAuc: n`, `oodStressTests?: Record<string, unknown> \| null;`, `scenarioOodChecks?: Record<string, { maxPsi: number; regime:`, `resources: Array<{ unitId: string; startCell: string; speedM`, `dataHygiene: {`, `core: { terrain: Record<string, number>; weatherRef: Record<`

### interface `TerrainGrids` (`L178–L182`)
- **Body (3 lines)**: `elevationM: number[];`, `fuelDensity: number[];`, `burnable: number[];`

## Function, Class & Component Breakdown
### const fn `getSuper` (`L85–L86`, 2 lines)
- **Calls**: *(none)*

### function `colorForValue` (`L192–L241`, 50 lines)
```ts
function colorForValue(v: number, layer: LayerKey, dark: boolean): [number, number, number]
```
- **Calls**: `FN`, `FP`, `abs`, `max`, `min`

### function `GridCanvas` (`L243–L252`, 10 lines)
```ts
function GridCanvas(
```
- **Calls**: *(none)*

### export function `BlackoutMissionView` (`L424–L424`, 1 lines)
```ts
export function BlackoutMissionView({ dark }: { dark: boolean })
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useRef, useState } from "react";
   2 | import {
   3 |   Activity,
   4 |   AlertTriangle,
   5 |   BarChart3,
   6 |   CheckCircle2,
   7 |   Columns2,
   8 |   Compass,
   9 |   Download,
  10 |   EyeOff,
  11 |   Flame,
  12 |   Layers,
  13 |   Shield,
  14 |   SignalZero,
  15 |   Sparkles,
  16 |   Wind,
  17 | } from "lucide-react";
  18 | import type { BlackoutScenarioId, BlackoutSourceId } from "../core/blackoutEngine";
  19 | import type { BlackoutV2CheckpointInference } from "../core/blackoutEngineV2";
  20 | import { EChartBox } from "../components/EChartBox";
  21 | import { UnknownDatasetLabPanel } from "../components/UnknownDatasetLabPanel";
  22 | 
  23 | type TargetKey = "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6";
  24 | type MetricKey = "logLoss" | "brier" | "rocAuc" | "prAuc" | "f1" | "iou";
  25 | type LabTab = "evolution" | "calibration" | "trajectory" | "sensors" | "unknown";
  26 | type LayerKey =
  27 |   | "burning"
  28 |   | "affected"
  29 |   | "new3"
  30 |   | "new6"
  31 |   | "error"
  32 |   | "truth"
  33 |   | "assimLift"
  34 |   | "ensStd"
  35 |   | "uncertainty"
  36 |   | "staleness"
  37 |   | "conflict"
  38 |   | "terrain";
  39 | 
  40 | interface MetricRow {
  41 |   n: number;
  42 |   positives: number;
  43 |   expectedSum: number;
  44 |   rocAuc: number;
  45 |   prAuc: number;
  46 |   logLoss: number;
  47 |   brier: number;
  48 |   ece: number;
  49 |   f1: number;
  50 |   iou: number;
  51 |   threshold: number;
  52 |   precision: number;
  53 |   recall: number;
  54 |   tp: number;
  55 |   fp: number;
  56 |   fn: number;
  57 |   tn: number;
  58 | }
  59 | 
  60 | interface TargetEval {
  61 |   winner: string;
  62 |   v1Reference?: MetricRow;
  63 |   v2Reference?: MetricRow;
  64 |   v3LeakyReference?: MetricRow;
  65 |   physicsMcOnly: MetricRow;
  66 |   enkfMcEnsemble: MetricRow;
  67 |   logisticL2: MetricRow;
  68 |   mlp2Layer: MetricRow;
  69 |   gbdt: MetricRow;
  70 |   superEnsembleV2?: MetricRow;
  71 |   superEnsembleV3?: MetricRow;
  72 |   superEnsembleV4Nested?: MetricRow;
  73 |   murphyDecomposition?: { brier: number; reliability: number; resolution: number; uncertainty: number; bssVsClimatology: number };
  74 |   bssVsPhysics?: number;
  75 |   fssByScale?: { w1: number; w3: number; w5: number; w7: number };
  76 |   areaCrps?: { meanCrpsHa: number; areaCov90Pct: number; avgCoherentToNaiveStdRatio: number };
  77 |   bayesFloor?: { nullLogLoss: number; estimatedIrreducibleLogLoss: number; estimatedIrreducibleBrier: number; explainedDeviancePct: number };
  78 |   winnerCalibration: Array<{ binLo: number; binHi: number; count: number; meanPred: number; meanTrue: number }>;
  79 |   prF1Sweep: Array<{ th: number; precision: number; recall: number; f1: number; iou: number; tp: number; fp: number; fn: number; tn: number }>;
  80 |   blendWeights: { enkf: number; logistic: number; mlp: number; gbdt: number };
  81 |   tempScale: { a: number; b: number };
  82 |   topFeatures: Array<{ feature: string; gainShare: number; lrWeight: number }>;
  83 | }
  84 | 
  85 | const getSuper = (ev: TargetEval): MetricRow =>
  86 |   ev.superEnsembleV4Nested ?? ev.superEnsembleV3 ?? ev.superEnsembleV2 ?? ev.enkfMcEnsemble;
  87 | 
  88 | interface BlackoutV2StatusPayload {
  89 |   available: boolean;
  90 |   offlineReady: boolean;
  91 |   modelVersion: string;
  92 |   trainedAt: string;
  93 |   trainingDurationSec: number;
  94 |   researchBasis?: string[];
  95 |   inverseCalibration?: { s_pow: number; p_out: number; wind_mult: number; hum_k: number; loss: number } | null;
  96 |   dawidSkeneBenchmark?: {
  97 |     clean: { sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  98 |     rogueInvertedDroneB: { rogueSourcesDetected: string[]; sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  99 |   } | null;
 100 |   conformalSummary?: Record<string, Record<string, { q90Residual: number; empiricalCov90Set: number; empiricalCov90Interval: number }>> | null;
 101 |   futureExtrapolation?: Record<string, { enkfOnly: { rocAuc: number; logLoss: number }; causalBlend: { rocAuc: number; logLoss: number } }> | null;
 102 |   oodStressTests?: Record<string, unknown> | null;
 103 |   scenarioOodChecks?: Record<string, { maxPsi: number; regime: string; psiWind: number; psiHumidity: number; psiThermal: number }> | null;
 104 |   resources: Array<{ unitId: string; startCell: string; speedMPerMin: number; capacityCells: number; cooldownMin: number }>;
 105 |   dataHygiene: {
 106 |     core: { terrain: Record<string, number>; weatherRef: Record<string, number> };
 107 |     packets: {
 108 |       thermal: {
 109 |         rawRows: number;
 110 |         uniqueRows: number;
 111 |         duplicatesDropped: number;
 112 |         pctConverted: number;
 113 |         missingDropped: number;
 114 |         negativeSentinelsDropped: number;
 115 |         overRangeDropped: number;
 116 |         validRows: number;
 117 |         meanLatencySteps: number;
 118 |         maxLatencySteps: number;
 119 |         bySource: Record<BlackoutSourceId, { total: number; valid: number; missing: number; negative: number; overRange: number; meanLatency: number }>;
 120 |       };
 121 |       weather: Record<string, number>;
 122 |     };
 123 |   };
 124 |   transitionModel: {
 125 |     blendWeights: { logistic: number; mlp: number; gbdt: number };
 126 |     splitRows: { train: number; val: number; test: number };
 127 |     splitScenarios: { train: number; val: number; test: number };
 128 |     metrics: Record<string, MetricRow>;
 129 |     featureImportance: Array<{ feature: string; weight: number; absWeight: number; gbdtGain: number }>;
 130 |   };
 131 |   observationModel: {
 132 |     bins: number;
 133 |     pooledViz: Record<string, { bins: number[]; empiricalDensity: number[]; fittedPdf: number[]; count: number }>;
 134 |     sources: Record<
 135 |       BlackoutSourceId,
 136 |       {
 137 |         sampleCounts: { unburned: number; burned: number; burning: number };
 138 |         means: { unburned: number; burned: number; burning: number };
 139 |         fpRateOver05: number;
 140 |         burnedFpOver05: number;
 141 |         recallOver05: number;
 142 |         lowQDiscount: number;
 143 |       }
 144 |     >;
 145 |     locoCvMetrics: { spikeSlabBayes: MetricRow; rawThermalValue: MetricRow };
 146 |   };
 147 |   enkfConfig: {
 148 |     hypotheses: Array<{ id: string; mode: string; param: number; s_pow: number; hum_k: number }>;
 149 |     gain: number;
 150 |     gainGrid: Array<{ gain: number; weightedLogLoss: number }>;
 151 |     particlesTrain: number;
 152 |     particlesRuntime: number;
 153 |   };
 154 |   cal01LocoEvaluation: Record<TargetKey, TargetEval>;
 155 |   cal01PerCutoff: Array<{
 156 |     cutoffStep: number;
 157 |     target: TargetKey;
 158 |     trueSum: number;
 159 |     predSum: number;
 160 |     physSum: number;
 161 |     enkfSum: number;
 162 |     super: MetricRow;
 163 |     enkf: MetricRow;
 164 |     physOnly: MetricRow;
 165 |   }>;
 166 |   containmentSummary: Array<{
 167 |     scenarioId: string;
 168 |     cutoffStep: number;
 169 |     uaNew60: number;
 170 |     naiveNew60: number;
 171 |     uaActive?: number;
 172 |     naiveActive?: number;
 173 |     cfSaved60?: number;
 174 |     naiveSaved60?: number;
 175 |   }>;
 176 | }
 177 | 
 178 | interface TerrainGrids {
 179 |   elevationM: number[];
 180 |   fuelDensity: number[];
 181 |   burnable: number[];
 182 | }
 183 | 
 184 | const UNIT_COLORS = ["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#eab308", "#ec4899"];
 185 | const TARGET_LABELS: Record<TargetKey, string> = {
 186 |   burning_now: "Active Burning",
 187 |   affected_now: "Cumulative Affected",
 188 |   new_affected_3: "New Spread +30m",
 189 |   new_affected_6: "New Spread +60m",
 190 | };
 191 | 
 192 | function colorForValue(v: number, layer: LayerKey, dark: boolean): [number, number, number] {
 193 |   if (layer === "error") {
 194 |     // v in [-1, 1]: FP (pred > truth) = red/orange, FN (truth > pred) = cyan/blue, exact = dark slate
 195 |     const d = Math.max(-1, Math.min(1, v));
 196 |     const a = Math.abs(d);
 197 |     if (d > 0) return [30 + a * 225, 36 + (1 - a) * 16, 40 * (1 - a)];
 198 |     return [24 * (1 - a), 42 + a * 185, 58 + a * 197];
 199 |   }
 200 |   if (layer === "assimLift") {
 201 |     // v in [-0.6, +0.6]
 202 |     const d = Math.max(-1, Math.min(1, v * 1.8));
 203 |     const a = Math.abs(d);
 204 |     if (d > 0) return [24 + a * 30, 42 + a * 200, 44 + a * 85];
 205 |     return [36 + a * 215, 30 + (1 - a) * 16, 46 + a * 120];
 206 |   }
 207 |   const t = Math.max(0, Math.min(1, v));
 208 |   if (layer === "burning") {
 209 |     if (t < 0.25) return [22 + t * 230, 20 + t * 80, 30];
 210 |     if (t < 0.6) {
 211 |       const k = (t - 0.25) / 0.35;
 212 |       return [80 + k * 170, 40 + k * 78, 28];
 213 |     }
 214 |     const k = (t - 0.6) / 0.4;
 215 |     return [252, 118 + k * 130, 30 + k * 110];
 216 |   }
 217 |   if (layer === "affected" || layer === "truth") {
 218 |     return [22 + t * 224, 30 + t * 72, 36 + (1 - t) * 20];
 219 |   }
 220 |   if (layer === "new3" || layer === "new6") {
 221 |     if (t < 0.5) {
 222 |       const k = t * 2;
 223 |       return [18 + k * 210, 42 + k * 126, 66 - k * 20];
 224 |     }
 225 |     const k = (t - 0.5) * 2;
 226 |     return [228 + k * 27, 168 - k * 96, 46 - k * 20];
 227 |   }
 228 |   if (layer === "ensStd") {
 229 |     return [20 + t * 235, 32 + t * 185, 58 - t * 25];
 230 |   }
 231 |   if (layer === "uncertainty") {
 232 |     return [24 + t * 146, 36 + t * 62, 66 + t * 184];
 233 |   }
 234 |   if (layer === "conflict") {
 235 |     return [26 + t * 225, 28 + (1 - t) * 14, 42 + t * 180];
 236 |   }
 237 |   if (layer === "terrain") {
 238 |     return dark ? [30 + t * 85, 55 + t * 115, 38 + t * 40] : [175 - t * 85, 195 - t * 75, 155 - t * 85];
 239 |   }
 240 |   return [22 + t * 105, 38 + t * 90, 50 + t * 115];
 241 | }
 242 | 
 243 | function GridCanvas({
 244 |   canvasLayer,
 245 |   data,
 246 |   terrain,
 247 |   showUnits,
 248 |   dark,
 249 |   hoverIdx,
 250 |   onHover,
 251 |   label,
 252 | }: {
 253 |   canvasLayer: LayerKey;
 254 |   data: BlackoutV2CheckpointInference;
 255 |   terrain: TerrainGrids;
 256 |   showUnits: boolean;
 257 |   dark: boolean;
 258 |   hoverIdx: number | null;
 259 |   onHover: (idx: number | null) => void;
 260 |   label?: string;
 261 | }) {
 262 |   const ref = useRef<HTMLCanvasElement>(null);
 263 | 
 264 |   useEffect(() => {
 265 |     const canvas = ref.current;
 266 |     if (!canvas) return;
 267 |     const ctx = canvas.getContext("2d");
 268 |     if (!ctx) return;
 269 |     const scale = 8;
 270 |     const size = 64 * scale;
 271 |     canvas.width = size;
 272 |     canvas.height = size;
 273 | 
 274 |     const getVal = (idx: number): number => {
 275 |       if (canvasLayer === "burning") return data.grids.pBurningNow[idx] ?? 0;
 276 |       if (canvasLayer === "affected") return data.grids.pAffectedNow[idx] ?? 0;
 277 |       if (canvasLayer === "new3") return data.grids.pNewAffected3[idx] ?? 0;
 278 |       if (canvasLayer === "new6") return data.grids.pNewAffected6[idx] ?? 0;
 279 |       if (canvasLayer === "uncertainty") return data.grids.uncertainty[idx] ?? 0;
 280 |       if (canvasLayer === "ensStd") return Math.min(1, (data.grids.ensembleStd[idx] ?? 0) * 3.0);
 281 |       if (canvasLayer === "assimLift") return data.grids.assimLiftBurn[idx] ?? 0;
 282 |       if (canvasLayer === "conflict") return data.grids.conflict[idx] ?? 0;
 283 |       if (canvasLayer === "staleness") return data.grids.staleness[idx] ?? 0;
 284 |       if (canvasLayer === "terrain") return terrain.fuelDensity[idx] ?? 0;
 285 |       if (canvasLayer === "truth") return data.truthEval.truthAffected?.[idx] ?? 0;
 286 |       if (canvasLayer === "error") {
 287 |         const pred = data.grids.pAffectedNow[idx] ?? 0;
 288 |         const truth = data.truthEval.truthAffected?.[idx] ?? 0;
 289 |         return pred - truth;
 290 |       }
 291 |       return 0;
 292 |     };
 293 | 
 294 |     const img = ctx.createImageData(size, size);
 295 |     const buf = img.data;
 296 |     for (let r = 0; r < 64; r++) {
 297 |       for (let c = 0; c < 64; c++) {
 298 |         const idx = r * 64 + c;
 299 |         let R: number, G: number, B: number;
 300 |         if (terrain.burnable[idx] === 0 && canvasLayer !== "terrain") {
 301 |           R = dark ? 44 : 155;
 302 |           G = dark ? 48 : 160;
 303 |           B = dark ? 54 : 166;
 304 |         } else {
 305 |           [R, G, B] = colorForValue(getVal(idx), canvasLayer, dark);
 306 |         }
 307 |         const dy = (63 - r) * scale;
 308 |         const dx = c * scale;
 309 |         for (let py = 0; py < scale; py++) {
 310 |           for (let px = 0; px < scale; px++) {
 311 |             const p = ((dy + py) * size + (dx + px)) * 4;
 312 |             buf[p] = R;
 313 |             buf[p + 1] = G;
 314 |             buf[p + 2] = B;
 315 |             buf[p + 3] = 255;
 316 |           }
 317 |         }
 318 |       }
 319 |     }
 320 |     ctx.putImageData(img, 0, 0);
 321 | 
 322 |     // 8x8 sector grid
 323 |     ctx.strokeStyle = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
 324 |     ctx.lineWidth = 1;
 325 |     for (let i = 8; i < 64; i += 8) {
 326 |       ctx.beginPath(); ctx.moveTo(i * scale, 0); ctx.lineTo(i * scale, size); ctx.stroke();
 327 |       ctx.beginPath(); ctx.moveTo(0, i * scale); ctx.lineTo(size, i * scale); ctx.stroke();
 328 |     }
 329 | 
 330 |     // Ignition origin C2015
 331 |     const ix = 31 * scale + scale / 2;
 332 |     const iy = (63 - 31) * scale + scale / 2;
 333 |     ctx.strokeStyle = "#ffffff";
 334 |     ctx.lineWidth = 1.5;
 335 |     ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.stroke();
 336 | 
 337 |     // U1..U6 containment routes
 338 |     if (showUnits) {
 339 |       data.containment.uncertaintyAware.units.forEach((u, ui) => {
 340 |         const color = UNIT_COLORS[ui % UNIT_COLORS.length];
 341 |         const sIdx = Number.parseInt(u.startCell.slice(1), 10);
 342 |         const sx = (sIdx % 64) * scale + scale / 2;
 343 |         const sy = (63 - Math.floor(sIdx / 64)) * scale + scale / 2;
 344 |         if (u.targets.length > 0) {
 345 |           ctx.strokeStyle = color;
 346 |           ctx.lineWidth = 1.5;
 347 |           ctx.setLineDash([4, 3]);
 348 |           ctx.beginPath();
 349 |           ctx.moveTo(sx, sy);
 350 |           u.targets.forEach((t) => ctx.lineTo(t.col * scale + scale / 2, (63 - t.row) * scale + scale / 2));
 351 |           ctx.stroke();
 352 |           ctx.setLineDash([]);
 353 |           u.targets.forEach((t) => {
 354 |             ctx.fillStyle = color;
 355 |             ctx.beginPath();
 356 |             ctx.arc(t.col * scale + scale / 2, (63 - t.row) * scale + scale / 2, 2.8, 0, Math.PI * 2);
 357 |             ctx.fill();
 358 |           });
 359 |         }
 360 |         ctx.fillStyle = color;
 361 |         ctx.strokeStyle = "#0a0b0a";
 362 |         ctx.lineWidth = 1;
 363 |         ctx.fillRect(sx - 5, sy - 5, 10, 10);
 364 |         ctx.strokeRect(sx - 5, sy - 5, 10, 10);
 365 |         ctx.fillStyle = "#ffffff";
 366 |         ctx.font = "bold 9px monospace";
 367 |         ctx.fillText(u.unitId, Math.min(size - 18, Math.max(2, sx - 6)), Math.max(10, sy - 7));
 368 |       });
 369 |     }
 370 | 
 371 |     // Wind arrow (TOWARD vector)
 372 |     const th = (data.weatherAtCutoff.windFromDeg * Math.PI) / 180;
 373 |     const vx = -Math.sin(th);
 374 |     const vy = Math.cos(th);
 375 |     const cx = size - 40;
 376 |     const cy = 40;
 377 |     ctx.fillStyle = "rgba(8,10,12,0.72)";
 378 |     ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
 379 |     ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5;
 380 |     ctx.beginPath(); ctx.moveTo(cx - vx * 12, cy - vy * 12); ctx.lineTo(cx + vx * 15, cy + vy * 15); ctx.stroke();
 381 |     ctx.fillStyle = "#38bdf8";
 382 |     ctx.beginPath(); ctx.arc(cx + vx * 15, cy + vy * 15, 3, 0, Math.PI * 2); ctx.fill();
 383 |     ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
 384 |     ctx.fillText(`${data.weatherAtCutoff.windSpeedMs.toFixed(1)}m/s`, cx, cy + 34);
 385 |     ctx.textAlign = "left";
 386 | 
 387 |     // Synchronized crosshair
 388 |     if (hoverIdx !== null) {
 389 |       const hr = Math.floor(hoverIdx / 64);
 390 |       const hc = hoverIdx % 64;
 391 |       ctx.strokeStyle = "rgba(255,255,255,0.75)";
 392 |       ctx.lineWidth = 1;
 393 |       ctx.strokeRect(hc * scale, (63 - hr) * scale, scale, scale);
 394 |     }
 395 |   }, [canvasLayer, data, terrain, showUnits, dark, hoverIdx]);
 396 | 
 397 |   const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
 398 |     const rect = e.currentTarget.getBoundingClientRect();
 399 |     const x = (e.clientX - rect.left) / rect.width;
 400 |     const y = (e.clientY - rect.top) / rect.height;
 401 |     const col = Math.min(63, Math.max(0, Math.floor(x * 64)));
 402 |     const row = Math.min(63, Math.max(0, 63 - Math.floor(y * 64)));
 403 |     onHover(row * 64 + col);
 404 |   };
 405 | 
 406 |   return (
 407 |     <div className="relative rounded-[14px] overflow-hidden border border-[var(--rule)] bg-[#0b0d0c] flex flex-col items-center justify-center">
 408 |       {label && (
 409 |         <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-mono text-white border border-white/15">
 410 |           {label}
 411 |         </div>
 412 |       )}
 413 |       <canvas
 414 |         ref={ref}
 415 |         onMouseMove={onMove}
 416 |         onMouseLeave={() => onHover(null)}
 417 |         className="w-full aspect-square cursor-crosshair"
 418 |         style={{ imageRendering: "pixelated" }}
 419 |       />
 420 |     </div>
 421 |   );
 422 | }
 423 | 
 424 | export function BlackoutMissionView({ dark }: { dark: boolean }) {
 425 |   const [status, setStatus] = useState<BlackoutV2StatusPayload | null>(null);
 426 |   const [terrain, setTerrain] = useState<TerrainGrids | null>(null);
 427 |   const [scenarioId, setScenarioId] = useState<BlackoutScenarioId>("CAL01");
 428 |   const [cutoffStep, setCutoffStep] = useState<number>(42);
 429 |   const [data, setData] = useState<BlackoutV2CheckpointInference | null>(null);
 430 |   const [layer, setLayer] = useState<LayerKey>("burning");
 431 |   const [splitMode, setSplitMode] = useState(true);
 432 |   const [showUnits, setShowUnits] = useState(true);
 433 |   const [hoverIdx, setHoverIdx] = useState<number | null>(null);
 434 |   const [loading, setLoading] = useState(true);
 435 |   const [error, setError] = useState<string | null>(null);
 436 |   const [labTab, setLabTab] = useState<LabTab>("evolution");
 437 |   const [targetKey, setTargetKey] = useState<TargetKey>("burning_now");
 438 |   const [metricKey, setMetricKey] = useState<MetricKey>("logLoss");
 439 |   const [sweepIdx, setSweepIdx] = useState<number>(8);
 440 | 
 441 |   useEffect(() => {
 442 |     let active = true;
 443 |     Promise.all([
 444 |       fetch("/v1/blackout/status").then((r) => {
 445 |         if (!r.ok) throw new Error(`HTTP ${r.status}`);
 446 |         return r.json();
 447 |       }),
 448 |       fetch("/v1/blackout/terrain").then((r) => {
 449 |         if (!r.ok) throw new Error(`HTTP ${r.status}`);
 450 |         return r.json();
 451 |       }),
 452 |     ])
 453 |       .then(([st, tr]) => {
 454 |         if (!active) return;
 455 |         setStatus(st);
 456 |         setTerrain(tr);
 457 |       })
 458 |       .catch((e) => active && setError(e instanceof Error ? e.message : String(e)));
 459 |     return () => { active = false; };
 460 |   }, []);
 461 | 
 462 |   useEffect(() => {
 463 |     let active = true;
 464 |     setLoading(true);
 465 |     setError(null);
 466 |     fetch(`/v1/blackout/checkpoint?scenario=${scenarioId}&cutoff=${cutoffStep}`)
 467 |       .then((r) => {
 468 |         if (!r.ok) throw new Error(`HTTP ${r.status}`);
 469 |         return r.json();
 470 |       })
 471 |       .then((payload: BlackoutV2CheckpointInference) => {
 472 |         if (!active) return;
 473 |         setData(payload);
 474 |         if (scenarioId !== "CAL01" && (layer === "truth" || layer === "error")) setLayer("burning");
 475 |       })
 476 |       .catch((e) => active && setError(e instanceof Error ? e.message : String(e)))
 477 |       .finally(() => active && setLoading(false));
 478 |     return () => { active = false; };
 479 |   }, [scenarioId, cutoffStep]);
 480 | 
 481 |   const windOption = useMemo(() => {
 482 |     if (!data) return {};
 483 |     return {
 484 |       grid: { left: 42, right: 44, top: 28, bottom: 26 },
 485 |       tooltip: { trigger: "axis" },
 486 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 487 |       xAxis: { type: "category", data: data.weatherTimeline.map((w) => `t=${w.step}`) },
 488 |       yAxis: [
 489 |         { type: "value", name: "m/s", min: 0, max: 16, axisLabel: { fontSize: 10 } },
 490 |         { type: "value", name: "deg", min: 0, max: 360, axisLabel: { fontSize: 10 } },
 491 |       ],
 492 |       series: [
 493 |         {
 494 |           name: "Wind Speed (m/s)",
 495 |           type: "line",
 496 |           smooth: true,
 497 |           showSymbol: false,
 498 |           data: data.weatherTimeline.map((w) => w.windSpeedMs),
 499 |           lineStyle: { color: "#f97316", width: 2 },
 500 |           areaStyle: { color: "rgba(249,115,22,0.12)" },
 501 |         },
 502 |         {
 503 |           name: "Wind From (°)",
 504 |           type: "line",
 505 |           yAxisIndex: 1,
 506 |           showSymbol: false,
 507 |           data: data.weatherTimeline.map((w) => w.windFromDeg),
 508 |           lineStyle: { color: "#38bdf8", width: 2 },
 509 |         },
 510 |       ],
 511 |     };
 512 |   }, [data, dark]);
 513 | 
 514 |   const evolutionOption = useMemo(() => {
 515 |     if (!status) return {};
 516 |     const ev = status.cal01LocoEvaluation[targetKey];
 517 |     const items: Array<{ label: string; val: number; color: string }> = [];
 518 |     if (ev.v1Reference) items.push({ label: "v1 HMM", val: ev.v1Reference[metricKey], color: "#64748b" });
 519 |     if (ev.v3LeakyReference) items.push({ label: "v3(leaky)", val: ev.v3LeakyReference[metricKey], color: "#475569" });
 520 |     else if (ev.v2Reference) items.push({ label: "v2 Super", val: ev.v2Reference[metricKey], color: "#475569" });
 521 |     items.push({ label: "Phys-MC", val: ev.physicsMcOnly[metricKey], color: "#94a3b8" });
 522 |     items.push({ label: "EnKF-MC", val: ev.enkfMcEnsemble[metricKey], color: "#38bdf8" });
 523 |     items.push({ label: "LogReg", val: ev.logisticL2[metricKey], color: "#a855f7" });
 524 |     items.push({ label: "MLP-Bag", val: ev.mlp2Layer[metricKey], color: "#eab308" });
 525 |     items.push({ label: "GBDT", val: ev.gbdt[metricKey], color: "#f97316" });
 526 |     items.push({ label: status.modelVersion.includes("v4") ? "v4 Nested" : status.modelVersion.includes("v3") ? "Super-v3" : "Super-v2", val: getSuper(ev)[metricKey], color: "#10b981" });
 527 |     return {
 528 |       grid: { left: 52, right: 18, top: 26, bottom: 34 },
 529 |       tooltip: { trigger: "axis" },
 530 |       xAxis: { type: "category", data: items.map((i) => i.label) },
 531 |       yAxis: { type: "value", name: metricKey },
 532 |       series: [{
 533 |         type: "bar",
 534 |         barWidth: "56%",
 535 |         data: items.map((i) => ({ value: Number(i.val.toFixed(4)), itemStyle: { color: i.color, borderRadius: [6, 6, 0, 0] } })),
 536 |         label: { show: true, position: "top", fontSize: 10, color: dark ? "#e2e8f0" : "#0f172a" },
 537 |       }],
 538 |     };
 539 |   }, [status, targetKey, metricKey, dark]);
 540 | 
 541 |   const calibrationOption = useMemo(() => {
 542 |     if (!status) return {};
 543 |     const pts = status.cal01LocoEvaluation[targetKey].winnerCalibration;
 544 |     return {
 545 |       grid: { left: 46, right: 18, top: 24, bottom: 32 },
 546 |       tooltip: { trigger: "item" },
 547 |       xAxis: { type: "value", min: 0, max: 1, name: "Predicted Prob", nameLocation: "middle", nameGap: 20 },
 548 |       yAxis: { type: "value", min: 0, max: 1, name: "Observed Freq" },
 549 |       series: [
 550 |         { name: "Ideal y=x", type: "line", showSymbol: false, data: [[0, 0], [1, 1]], lineStyle: { color: "#64748b", type: "dashed", width: 1.5 } },
 551 |         { name: "Super-v2", type: "line", data: pts.map((p) => [p.meanPred, p.meanTrue]), lineStyle: { color: "#10b981", width: 2 }, itemStyle: { color: "#10b981" }, symbolSize: 8 },
 552 |       ],
 553 |     };
 554 |   }, [status, targetKey]);
 555 | 
 556 |   const prSweepOption = useMemo(() => {
 557 |     if (!status) return {};
 558 |     const sw = status.cal01LocoEvaluation[targetKey].prF1Sweep;
 559 |     return {
 560 |       grid: { left: 44, right: 18, top: 28, bottom: 28 },
 561 |       tooltip: { trigger: "axis" },
 562 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 563 |       xAxis: { type: "category", data: sw.map((s) => s.th.toFixed(2)) },
 564 |       yAxis: { type: "value", min: 0, max: 1 },
 565 |       series: [
 566 |         { name: "Precision", type: "line", showSymbol: false, data: sw.map((s) => s.precision), lineStyle: { color: "#38bdf8", width: 2 } },
 567 |         { name: "Recall", type: "line", showSymbol: false, data: sw.map((s) => s.recall), lineStyle: { color: "#f97316", width: 2 } },
 568 |         { name: "F1", type: "line", showSymbol: false, data: sw.map((s) => s.f1), lineStyle: { color: "#10b981", width: 2.5 } },
 569 |         { name: "IoU", type: "line", showSymbol: false, data: sw.map((s) => s.iou), lineStyle: { color: "#a855f7", width: 2, type: "dashed" } },
 570 |       ],
 571 |     };
 572 |   }, [status, targetKey, dark]);
 573 | 
 574 |   const trajOption = useMemo(() => {
 575 |     if (!status) return {};
 576 |     const rows = status.cal01PerCutoff.filter((r) => r.target === targetKey);
 577 |     return {
 578 |       grid: { left: 48, right: 18, top: 28, bottom: 28 },
 579 |       tooltip: { trigger: "axis" },
 580 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 581 |       xAxis: { type: "category", data: rows.map((r) => `t=${r.cutoffStep}`) },
 582 |       yAxis: { type: "value", name: "ha (cells)" },
 583 |       series: [
 584 |         { name: "Ground Truth", type: "line", data: rows.map((r) => r.trueSum), lineStyle: { color: "#ffffff", width: 2.5 }, itemStyle: { color: "#ffffff" }, symbolSize: 8 },
 585 |         { name: "Super-v2 Pred", type: "line", data: rows.map((r) => r.predSum), lineStyle: { color: "#10b981", width: 2.2 }, itemStyle: { color: "#10b981" } },
 586 |         { name: "EnKF-MC", type: "line", data: rows.map((r) => r.enkfSum), lineStyle: { color: "#38bdf8", width: 1.8, type: "dashed" } },
 587 |         { name: "Phys Prior", type: "line", data: rows.map((r) => r.physSum), lineStyle: { color: "#94a3b8", width: 1.5, type: "dotted" } },
 588 |       ],
 589 |     };
 590 |   }, [status, targetKey, dark]);
 591 | 
 592 |   const cutoffLlOption = useMemo(() => {
 593 |     if (!status) return {};
 594 |     const rows = status.cal01PerCutoff.filter((r) => r.target === targetKey);
 595 |     return {
 596 |       grid: { left: 48, right: 48, top: 28, bottom: 28 },
 597 |       tooltip: { trigger: "axis" },
 598 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 599 |       xAxis: { type: "category", data: rows.map((r) => `t=${r.cutoffStep}`) },
 600 |       yAxis: [
 601 |         { type: "value", name: "LogLoss" },
 602 |         { type: "value", name: "AUC", min: 0.75, max: 1.0 },
 603 |       ],
 604 |       series: [
 605 |         { name: "Super-v2 LL", type: "bar", data: rows.map((r) => r.super.logLoss), itemStyle: { color: "#10b981" } },
 606 |         { name: "Phys-Only LL", type: "bar", data: rows.map((r) => r.physOnly.logLoss), itemStyle: { color: "#64748b" } },
 607 |         { name: "Super-v2 AUC", type: "line", yAxisIndex: 1, data: rows.map((r) => r.super.rocAuc), lineStyle: { color: "#f97316", width: 2.5 }, itemStyle: { color: "#f97316" } },
 608 |       ],
 609 |     };
 610 |   }, [status, targetKey, dark]);
 611 | 
 612 |   const containmentOption = useMemo(() => {
 613 |     if (!status) return {};
 614 |     const rows = status.containmentSummary;
 615 |     const hasCf = rows.some((r) => typeof r.cfSaved60 === "number");
 616 |     return {
 617 |       grid: { left: 46, right: 18, top: 28, bottom: 40 },
 618 |       tooltip: { trigger: "axis" },
 619 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 620 |       xAxis: { type: "category", data: rows.map((r) => `${r.scenarioId.replace("BLIND", "B")}:${r.cutoffStep}`), axisLabel: { rotate: 35, fontSize: 9 } },
 621 |       yAxis: { type: "value", name: hasCf ? "Saved 60m ha" : "E[60m ha]" },
 622 |       series: hasCf
 623 |         ? [
 624 |             { name: "Counterfactual Cascade UA", type: "bar", data: rows.map((r) => r.cfSaved60 ?? 0), itemStyle: { color: "#10b981" } },
 625 |             { name: "Naive Latest-Thermal", type: "bar", data: rows.map((r) => r.naiveSaved60 ?? 0), itemStyle: { color: "#64748b" } },
 626 |           ]
 627 |         : [
 628 |             { name: "Uncertainty-Aware ML", type: "bar", data: rows.map((r) => r.uaNew60), itemStyle: { color: "#10b981" } },
 629 |             { name: "Naive Latest-Thermal", type: "bar", data: rows.map((r) => r.naiveNew60), itemStyle: { color: "#64748b" } },
 630 |           ],
 631 |     };
 632 |   }, [status, dark]);
 633 | 
 634 |   const spikeSlabOption = useMemo(() => {
 635 |     if (!status) return {};
 636 |     const pv = status.observationModel.pooledViz;
 637 |     const bins = pv.unburned.bins.map((b) => b.toFixed(2));
 638 |     return {
 639 |       grid: { left: 42, right: 16, top: 28, bottom: 26 },
 640 |       tooltip: { trigger: "axis" },
 641 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 642 |       xAxis: { type: "category", data: bins },
 643 |       yAxis: { type: "value", name: "Density" },
 644 |       series: [
 645 |         { name: "Unburned Emp", type: "bar", data: pv.unburned.empiricalDensity, itemStyle: { color: "rgba(56,189,248,0.35)" } },
 646 |         { name: "Unburned PDF", type: "line", smooth: true, showSymbol: false, data: pv.unburned.fittedPdf, lineStyle: { color: "#38bdf8", width: 2 } },
 647 |         { name: "Burned PDF", type: "line", smooth: true, showSymbol: false, data: pv.burned.fittedPdf, lineStyle: { color: "#a855f7", width: 2 } },
 648 |         { name: "Burning Emp", type: "bar", data: pv.burning.empiricalDensity, itemStyle: { color: "rgba(249,115,22,0.35)" } },
 649 |         { name: "Burning PDF", type: "line", smooth: true, showSymbol: false, data: pv.burning.fittedPdf, lineStyle: { color: "#f97316", width: 2.5 } },
 650 |       ],
 651 |     };
 652 |   }, [status, dark]);
 653 | 
 654 |   const featImpOption = useMemo(() => {
 655 |     if (!status) return {};
 656 |     const top = [...status.cal01LocoEvaluation[targetKey].topFeatures].slice(0, 12).reverse();
 657 |     return {
 658 |       grid: { left: 118, right: 20, top: 14, bottom: 24 },
 659 |       tooltip: { trigger: "axis" },
 660 |       xAxis: { type: "value", name: "GBDT Gain Share" },
 661 |       yAxis: { type: "category", data: top.map((f) => f.feature), axisLabel: { fontSize: 10 } },
 662 |       series: [{ type: "bar", data: top.map((f) => f.gainShare), itemStyle: { color: "#f97316", borderRadius: [0, 5, 5, 0] } }],
 663 |     };
 664 |   }, [status, targetKey]);
 665 | 
 666 |   const anomalyOption = useMemo(() => {
 667 |     if (!status) return {};
 668 |     const bs = status.dataHygiene.packets.thermal.bySource;
 669 |     const srcs: BlackoutSourceId[] = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"];
 670 |     return {
 671 |       grid: { left: 52, right: 16, top: 28, bottom: 26 },
 672 |       tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
 673 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 674 |       xAxis: { type: "category", data: srcs },
 675 |       yAxis: { type: "value" },
 676 |       series: [
 677 |         { name: "Valid", type: "bar", stack: "a", data: srcs.map((s) => bs[s].valid), itemStyle: { color: "#10b981" } },
 678 |         { name: "Negative (-999)", type: "bar", stack: "a", data: srcs.map((s) => bs[s].negative), itemStyle: { color: "#ef4444" } },
 679 |         { name: "Over-Range", type: "bar", stack: "a", data: srcs.map((s) => bs[s].overRange), itemStyle: { color: "#f59e0b" } },
 680 |         { name: "Missing NA", type: "bar", stack: "a", data: srcs.map((s) => bs[s].missing), itemStyle: { color: "#64748b" } },
 681 |       ],
 682 |     };
 683 |   }, [status, dark]);
 684 | 
 685 |   const hoverInfo = useMemo(() => {
 686 |     if (hoverIdx === null || !data || !terrain) return null;
 687 |     const row = Math.floor(hoverIdx / 64);
 688 |     const col = hoverIdx % 64;
 689 |     return {
 690 |       cellId: `C${String(hoverIdx).padStart(4, "0")}`,
 691 |       row, col,
 692 |       burnable: terrain.burnable[hoverIdx] === 1,
 693 |       elevM: terrain.elevationM[hoverIdx],
 694 |       fuel: terrain.fuelDensity[hoverIdx],
 695 |       pb: data.grids.pBurningNow[hoverIdx],
 696 |       pa: data.grids.pAffectedNow[hoverIdx],
 697 |       n3: data.grids.pNewAffected3[hoverIdx],
 698 |       n6: data.grids.pNewAffected6[hoverIdx],
 699 |       physB: data.grids.physPriorBurn[hoverIdx],
 700 |       std: data.grids.ensembleStd[hoverIdx],
 701 |       unc: data.grids.uncertainty[hoverIdx],
 702 |       stale: data.grids.staleness[hoverIdx],
 703 |       conf: data.grids.conflict[hoverIdx],
 704 |       truthA: data.truthEval.truthAffected?.[hoverIdx],
 705 |       truthB: data.truthEval.truthBurning?.[hoverIdx],
 706 |     };
 707 |   }, [hoverIdx, data, terrain]);
 708 | 
 709 |   const activeSweep = status?.cal01LocoEvaluation[targetKey].prF1Sweep[Math.min(sweepIdx, (status?.cal01LocoEvaluation[targetKey].prF1Sweep.length ?? 1) - 1)];
 710 | 
 711 |   if (error && !status) {
 712 |     return (
 713 |       <div className="p-6 rounded-[18px] border border-[var(--fire)] bg-[var(--fire-soft)] text-xs font-mono">
 714 |         Failed to load Blackout v2 runtime: {error}
 715 |       </div>
 716 |     );
 717 |   }
 718 | 
 719 |   const rightSplitLayer: LayerKey = scenarioId === "CAL01" ? "error" : "assimLift";
 720 |   const rightSplitLabel = scenarioId === "CAL01" ? "Error Map (Red=FP, Blue=FN)" : "Assimilation Lift (EnKF − Phys)";
 721 | 
 722 |   return (
 723 |     <div className="space-y-5">
 724 |       {/* Header */}
 725 |       <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
 726 |         <div className="space-y-1">
 727 |           <div className="flex flex-wrap items-center gap-2">
 728 |             <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
 729 |               <Sparkles className="w-3 h-3" /> Scientific v4 (Nested CV)
 730 |             </span>
 731 |             <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--fire-soft)] text-[var(--fire)] border border-[var(--fire)]/40">
 732 |               <CheckCircle2 className="w-3 h-3" /> Causal Gate Verified
 733 |             </span>
 734 |             {status && (
 735 |               <span className="text-[10px] font-mono text-[var(--ink-muted)]">
 736 |                 {status.modelVersion} · 3-Hyp EnKF ({status.enkfConfig.particlesRuntime}p×3) + LogReg + MLP + GBDT
 737 |               </span>
 738 |             )}
 739 |           </div>
 740 |           <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight">
 741 |             THE BLACKOUT — Universal EnKF, Dawid-Skene & Conformal Intelligence
 742 |           </h1>
 743 |           <p className="text-xs text-[var(--ink-muted)]">
 744 |             Zero mock data · offline native TypeScript inference · strictly causal (<span className="font-mono text-[var(--ink)]">available_step ≤ cutoff</span>).
 745 |           </p>
 746 |         </div>
 747 | 
 748 |         <div className="flex flex-wrap items-center gap-2">
 749 |           <div className="inline-flex rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
 750 |             {(["CAL01", "BLIND01", "BLIND02"] as BlackoutScenarioId[]).map((sc) => (
 751 |               <button
 752 |                 key={sc}
 753 |                 type="button"
 754 |                 onClick={() => setScenarioId(sc)}
 755 |                 className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
 756 |                   scenarioId === sc ? "bg-[var(--fire)] text-white font-semibold" : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 757 |                 }`}
 758 |               >
 759 |                 {sc}
 760 |               </button>
 761 |             ))}
 762 |           </div>
 763 |           <div className="inline-flex rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
 764 |             {[18, 30, 42, 54, 66].map((cp) => (
 765 |               <button
 766 |                 key={cp}
 767 |                 type="button"
 768 |                 onClick={() => setCutoffStep(cp)}
 769 |                 className={`px-2.5 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
 770 |                   cutoffStep === cp ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
 771 |                 }`}
 772 |               >
 773 |                 t={cp}
 774 |               </button>
 775 |             ))}
 776 |           </div>
 777 |           <button
 778 |             type="button"
 779 |             onClick={() => setSplitMode((v) => !v)}
 780 |             className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono border cursor-pointer ${
 781 |               splitMode ? "bg-sky-500/20 border-sky-500/50 text-sky-300" : "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
 782 |             }`}
 783 |           >
 784 |             <Columns2 className="w-3.5 h-3.5" /> Split
 785 |           </button>
 786 |           <a
 787 |             href={`/v1/blackout/export/${scenarioId}`}
 788 |             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)]"
 789 |           >
 790 |             <Download className="w-3.5 h-3.5" /> CSV
 791 |           </a>
 792 |         </div>
 793 |       </div>
 794 | 
 795 |       {/* KPI Strip */}
 796 |       {data && (
 797 |         <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
 798 |           {[
 799 |             { label: "E[Burning]", value: `${data.summary.expectedBurningNow} ha`, icon: Flame, tone: "text-[var(--fire)]" },
 800 |             { label: "Burn 90% Coh", value: data.summary.coherentBurnBand90 ? `${data.summary.coherentBurnBand90[0]}–${data.summary.coherentBurnBand90[1]}` : "—", icon: Activity, tone: "text-rose-300" },
 801 |             { label: "E[Affected]", value: `${data.summary.expectedAffectedNow} ha`, icon: Layers, tone: "text-amber-400" },
 802 |             { label: "New +30m", value: `${data.summary.expectedNew30m} ha`, icon: Compass, tone: "text-sky-400" },
 803 |             { label: "New +60m", value: `${data.summary.expectedNew60m} ha`, icon: Compass, tone: "text-orange-400" },
 804 |             { label: "New60 90%", value: data.summary.coherentNew60Band90 ? `${data.summary.coherentNew60Band90[0]}–${data.summary.coherentNew60Band90[1]}` : "—", icon: BarChart3, tone: "text-violet-400" },
 805 |             { label: "Blackout", value: `${data.packetAudit.blackoutBurnableCells}`, icon: SignalZero, tone: "text-indigo-400" },
 806 |             { label: "OOD / Blocked", value: `${data.summary.oodRegime ? (data.summary.oodRegime === "IN_DISTRIBUTION" ? "ID" : "OOD") : "ID"} · ${data.packetAudit.futurePacketsBlocked}`, icon: EyeOff, tone: "text-emerald-400" },
 807 |           ].map((k) => {
 808 |             const Icon = k.icon;
 809 |             return (
 810 |               <div key={k.label} className="rounded-[15px] border border-[var(--rule)] bg-[var(--bg-surface)] p-3">
 811 |                 <div className="flex items-center justify-between text-[10px] font-mono text-[var(--ink-muted)] mb-0.5">
 812 |                   <span>{k.label}</span>
 813 |                   <Icon className={`w-3.5 h-3.5 ${k.tone}`} />
 814 |                 </div>
 815 |                 <div className={`text-base font-mono font-semibold ${k.tone}`}>{k.value}</div>
 816 |               </div>
 817 |             );
 818 |           })}
 819 |         </div>
 820 |       )}
 821 | 
 822 |       {/* Map Workspace + Wind & Containment */}
 823 |       <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
 824 |         <div className="xl:col-span-8 rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-3">
 825 |           <div className="flex flex-wrap items-center justify-between gap-2">
 826 |             <div className="flex flex-wrap gap-1">
 827 |               {(
 828 |                 [
 829 |                   ["burning", "P(Burn)"],
 830 |                   ["affected", "P(Aff)"],
 831 |                   ["new3", "New +30m"],
 832 |                   ["new6", "New +60m"],
 833 |                   ["assimLift", "EnKF Lift"],
 834 |                   ["ensStd", "Ens σ"],
 835 |                   ["uncertainty", "Uncertainty"],
 836 |                   ["staleness", "Blackout"],
 837 |                   ["conflict", "Conflicts"],
 838 |                   ["terrain", "Fuel"],
 839 |                   ...(scenarioId === "CAL01" ? [["truth", "Truth"], ["error", "Error Map"]] : []),
 840 |                 ] as Array<[LayerKey, string]>
 841 |               ).map(([k, lbl]) => (
 842 |                 <button
 843 |                   key={k}
 844 |                   type="button"
 845 |                   onClick={() => setLayer(k)}
 846 |                   className={`px-2 py-1 rounded-full text-[10px] font-mono cursor-pointer border ${
 847 |                     layer === k ? "bg-[var(--fire)] border-[var(--fire)] text-white" : "border-[var(--rule)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
 848 |                   }`}
 849 |                 >
 850 |                   {lbl}
 851 |                 </button>
 852 |               ))}
 853 |             </div>
 854 |             <label className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[var(--ink-secondary)] cursor-pointer">
 855 |               <input type="checkbox" checked={showUnits} onChange={(e) => setShowUnits(e.target.checked)} />
 856 |               U1–U6 Routes
 857 |             </label>
 858 |           </div>
 859 | 
 860 |           {loading && !data ? (
 861 |             <div className="h-[420px] flex items-center justify-center text-xs font-mono text-[var(--ink-muted)]">
 862 |               Running 3-hypothesis Localized EnKF + Super-Ensemble…
 863 |             </div>
 864 |           ) : data && terrain ? (
 865 |             <div className={`grid gap-3 ${splitMode ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-[540px] mx-auto"}`}>
 866 |               <GridCanvas
 867 |                 canvasLayer={layer}
 868 |                 data={data}
 869 |                 terrain={terrain}
 870 |                 showUnits={showUnits}
 871 |                 dark={dark}
 872 |                 hoverIdx={hoverIdx}
 873 |                 onHover={setHoverIdx}
 874 |                 label={`${scenarioId} t=${cutoffStep} · ${layer}`}
 875 |               />
 876 |               {splitMode && (
 877 |                 <GridCanvas
 878 |                   canvasLayer={rightSplitLayer}
 879 |                   data={data}
 880 |                   terrain={terrain}
 881 |                   showUnits={false}
 882 |                   dark={dark}
 883 |                   hoverIdx={hoverIdx}
 884 |                   onHover={setHoverIdx}
 885 |                   label={rightSplitLabel}
 886 |                 />
 887 |               )}
 888 |             </div>
 889 |           ) : null}
 890 | 
 891 |           <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)] min-h-[20px]">
 892 |             {hoverInfo ? (
 893 |               <span className="text-[var(--ink)]">
 894 |                 <strong className="text-[var(--fire)]">{hoverInfo.cellId}</strong> ({hoverInfo.row},{hoverInfo.col}) {!hoverInfo.burnable && "[ROCK]"} ·
 895 |                 elev={hoverInfo.elevM}m fuel={hoverInfo.fuel} · burn={(hoverInfo.pb * 100).toFixed(1)}% (phys {(hoverInfo.physB * 100).toFixed(1)}%) ·
 896 |                 aff={(hoverInfo.pa * 100).toFixed(1)}% · +30m={(hoverInfo.n3 * 100).toFixed(1)}% · +60m={(hoverInfo.n6 * 100).toFixed(1)}% ·
 897 |                 σ={(hoverInfo.std * 100).toFixed(1)}% · conf={(hoverInfo.conf * 100).toFixed(0)}%
 898 |                 {hoverInfo.truthA !== undefined && ` · TRUTH[B=${hoverInfo.truthB}, A=${hoverInfo.truthA}]`}
 899 |               </span>
 900 |             ) : data ? (
 901 |               <span>
 902 |                 Origin: C2015 · Inference: {data.inferenceMs}ms (offline TS, {data.particlesPerHypothesis}×3 particles) ·
 903 |                 Valid causal packets: {data.packetAudit.causalValidPackets}/{data.packetAudit.causalPacketsAvailable}
 904 |               </span>
 905 |             ) : null}
 906 |             {data?.truthEval.available && data.truthEval.affectedNow && data.truthEval.burningNow && (
 907 |               <span className="text-emerald-400">
 908 |                 TRUTH · Burn AUC={data.truthEval.burningNow.rocAuc} IoU={data.truthEval.burningNow.iou} · Aff AUC={data.truthEval.affectedNow.rocAuc} LL={data.truthEval.affectedNow.logLoss}
 909 |               </span>
 910 |             )}
 911 |           </div>
 912 |         </div>
 913 | 
 914 |         {/* Right: Wind + Containment */}
 915 |         <div className="xl:col-span-4 space-y-4">
 916 |           <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4">
 917 |             <div className="flex items-center justify-between mb-1">
 918 |               <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
 919 |                 <Wind className="w-3.5 h-3.5 text-sky-400" />
 920 |                 Sharp Causal Wind Timeline
 921 |               </div>
 922 |               {data && (
 923 |                 <span className="text-[10px] font-mono text-[var(--ink-muted)]">
 924 |                   {data.weatherAtCutoff.windSpeedMs.toFixed(1)}m/s @ {data.weatherAtCutoff.windFromDeg.toFixed(0)}°
 925 |                 </span>
 926 |               )}
 927 |             </div>
 928 |             <EChartBox option={windOption} height={180} dark={dark} />
 929 |             {data && data.detectedWindShifts.length > 0 && (
 930 |               <div className="mt-2 flex flex-wrap gap-1">
 931 |                 {data.detectedWindShifts.slice(-4).map((s) => (
 932 |                   <span key={`${s.step}-${s.toDeg}`} className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
 933 |                     t={s.step}: {s.fromDeg}°→{s.toDeg}°
 934 |                   </span>
 935 |                 ))}
 936 |               </div>
 937 |             )}
 938 |           </div>
 939 | 
 940 |           {data && (
 941 |             <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-2.5">
 942 |               <div className="flex items-center justify-between">
 943 |                 <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
 944 |                   <Shield className="w-3.5 h-3.5 text-emerald-400" />
 945 |                   Containment (U1–U6)
 946 |                 </div>
 947 |                 <span className="text-[10px] font-mono text-emerald-400">
 948 |                   +{(data.containment.uncertaintyAware.expectedNewSpreadCovered60m - data.containment.naiveThermal.expectedNewSpreadCovered60m).toFixed(2)} ha vs Naive
 949 |                 </span>
 950 |               </div>
 951 |               <div className="overflow-x-auto">
 952 |                 <table className="w-full text-[10px] font-mono">
 953 |                   <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
 954 |                     <tr>
 955 |                       <th className="text-left py-1">Unit</th>
 956 |                       <th className="text-right py-1">Spd</th>
 957 |                       <th className="text-right py-1">Load</th>
 958 |                       <th className="text-right py-1">Route</th>
 959 |                       <th className="text-right py-1">CD</th>
 960 |                       <th className="text-left py-1 pl-2">Lead</th>
 961 |                     </tr>
 962 |                   </thead>
 963 |                   <tbody>
 964 |                     {data.containment.uncertaintyAware.units.map((u, i) => (
 965 |                       <tr key={u.unitId} className="border-b border-[var(--rule)]/40">
 966 |                         <td className="py-1 font-semibold" style={{ color: UNIT_COLORS[i % UNIT_COLORS.length] }}>{u.unitId}</td>
 967 |                         <td className="py-1 text-right">{u.speedMPerMin}</td>
 968 |                         <td className="py-1 text-right">{u.assignedCount}/{u.capacityCells}</td>
 969 |                         <td className="py-1 text-right">{u.totalRouteTimeMin}m</td>
 970 |                         <td className="py-1 text-right">{u.cooldownMin}m</td>
 971 |                         <td className="py-1 pl-2 text-[var(--ink-muted)]">{u.targets[0]?.cellId ?? "—"}</td>
 972 |                       </tr>
 973 |                     ))}
 974 |                   </tbody>
 975 |                 </table>
 976 |               </div>
 977 |             </div>
 978 |           )}
 979 |         </div>
 980 |       </div>
 981 | 
 982 |       {/* ML LAB DIAGNOSTIC SUITE */}
 983 |       {status && (
 984 |         <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
 985 |           <div className="flex flex-wrap items-center justify-between gap-3">
 986 |             <div className="inline-flex flex-wrap gap-1 rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
 987 |               {(
 988 |                 [
 989 |                   ["evolution", "Model Evolution"],
 990 |                   ["calibration", "Calibration & PR/F1"],
 991 |                   ["trajectory", "Trajectories & Lift"],
 992 |                   ["sensors", "Sensors & Features"],
 993 |                   ["unknown", "Unknown Data & OOD"],
 994 |                 ] as Array<[LabTab, string]>
 995 |               ).map(([k, lbl]) => (
 996 |                 <button
 997 |                   key={k}
 998 |                   type="button"
 999 |                   onClick={() => setLabTab(k)}
1000 |                   className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
1001 |                     labTab === k ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
1002 |                   }`}
1003 |                 >
1004 |                   {lbl}
1005 |                 </button>
1006 |               ))}
1007 |             </div>
1008 | 
1009 |             <div className="flex flex-wrap items-center gap-2">
1010 |               <select
1011 |                 value={targetKey}
1012 |                 onChange={(e) => setTargetKey(e.target.value as TargetKey)}
1013 |                 className="px-3 py-1 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
1014 |               >
1015 |                 {(Object.keys(TARGET_LABELS) as TargetKey[]).map((k) => (
1016 |                   <option key={k} value={k}>{TARGET_LABELS[k]}</option>
1017 |                 ))}
1018 |               </select>
1019 |               {labTab === "evolution" && (
1020 |                 <select
1021 |                   value={metricKey}
1022 |                   onChange={(e) => setMetricKey(e.target.value as MetricKey)}
1023 |                   className="px-3 py-1 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
1024 |                 >
1025 |                   <option value="logLoss">LogLoss (↓ better)</option>
1026 |                   <option value="brier">Brier (↓ better)</option>
1027 |                   <option value="rocAuc">ROC-AUC (↑ better)</option>
1028 |                   <option value="prAuc">PR-AUC (↑ better)</option>
1029 |                   <option value="f1">F1 Score (↑ better)</option>
1030 |                   <option value="iou">IoU / CSI (↑ better)</option>
1031 |                 </select>
1032 |               )}
1033 |             </div>
1034 |           </div>
1035 | 
1036 |           {labTab === "evolution" && (
1037 |             <div className="space-y-4">
1038 |               <EChartBox option={evolutionOption} height={260} dark={dark} />
1039 |               <div className="overflow-x-auto">
1040 |                 <table className="w-full text-[11px] font-mono">
1041 |                   <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
1042 |                     <tr>
1043 |                       <th className="text-left py-1.5">Target</th>
1044 |                       <th className="text-right py-1.5">v1 LL</th>
1045 |                       <th className="text-right py-1.5">v2 Phys</th>
1046 |                       <th className="text-right py-1.5">v2 EnKF</th>
1047 |                       <th className="text-right py-1.5">Super LL</th>
1048 |                       <th className="text-right py-1.5">BSS(clim)</th>
1049 |                       <th className="text-right py-1.5">FSS(300m)</th>
1050 |                       <th className="text-right py-1.5">CRPS(ha)</th>
1051 |                       <th className="text-right py-1.5">Coh/Ind</th>
1052 |                       <th className="text-right py-1.5">Δ vs v1</th>
1053 |                       <th className="text-right py-1.5">ROC-AUC</th>
1054 |                       <th className="text-right py-1.5">PR-AUC</th>
1055 |                       <th className="text-right py-1.5">Brier</th>
1056 |                       <th className="text-right py-1.5">ECE</th>
1057 |                       <th className="text-right py-1.5">IoU</th>
1058 |                       <th className="text-left py-1.5 pl-3">Blend (E/L/M/G)</th>
1059 |                     </tr>
1060 |                   </thead>
1061 |                   <tbody>
1062 |                     {(Object.keys(TARGET_LABELS) as TargetKey[]).map((t) => {
1063 |                       const ev = status.cal01LocoEvaluation[t];
1064 |                       const sup = getSuper(ev);
1065 |                       const v1ll = ev.v1Reference?.logLoss ?? sup.logLoss;
1066 |                       const drop = (1 - sup.logLoss / v1ll) * 100;
1067 |                       const bw = ev.blendWeights;
1068 |                       return (
1069 |                         <tr
1070 |                           key={t}
1071 |                           onClick={() => setTargetKey(t)}
1072 |                           className={`border-b border-[var(--rule)]/40 cursor-pointer ${targetKey === t ? "bg-[var(--fire-soft)]" : "hover:bg-[var(--bg-subtle)]"}`}
1073 |                         >
1074 |                           <td className="py-1.5 font-semibold">{t}</td>
1075 |                           <td className="py-1.5 text-right text-[var(--ink-muted)]">{ev.v1Reference ? ev.v1Reference.logLoss.toFixed(4) : "—"}</td>
1076 |                           <td className="py-1.5 text-right">{ev.physicsMcOnly.logLoss.toFixed(4)}</td>
1077 |                           <td className="py-1.5 text-right text-sky-400">{ev.enkfMcEnsemble.logLoss.toFixed(4)}</td>
1078 |                           <td className="py-1.5 text-right text-emerald-400 font-semibold">{sup.logLoss.toFixed(4)}</td>
1079 |                           <td className="py-1.5 text-right text-sky-300">{ev.murphyDecomposition ? ev.murphyDecomposition.bssVsClimatology.toFixed(3) : "—"}</td>
1080 |                           <td className="py-1.5 text-right text-violet-300">{ev.fssByScale ? ev.fssByScale.w3.toFixed(3) : "—"}</td>
1081 |                           <td className="py-1.5 text-right">{ev.areaCrps ? ev.areaCrps.meanCrpsHa.toFixed(1) : "—"}</td>
1082 |                           <td className="py-1.5 text-right text-amber-300">{ev.areaCrps ? `${ev.areaCrps.avgCoherentToNaiveStdRatio.toFixed(1)}×` : "—"}</td>
1083 |                           <td className={`py-1.5 text-right font-semibold ${drop >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
1084 |                             {drop >= 0 ? `-${drop.toFixed(1)}%` : `+${Math.abs(drop).toFixed(1)}%`}
1085 |                           </td>
1086 |                           <td className="py-1.5 text-right">{sup.rocAuc.toFixed(4)}</td>
1087 |                           <td className="py-1.5 text-right">{sup.prAuc.toFixed(4)}</td>
1088 |                           <td className="py-1.5 text-right">{sup.brier.toFixed(4)}</td>
1089 |                           <td className="py-1.5 text-right">{sup.ece.toFixed(4)}</td>
1090 |                           <td className="py-1.5 text-right">{sup.iou.toFixed(4)}</td>
1091 |                           <td className="py-1.5 pl-3 text-[10px] text-[var(--ink-muted)]">
1092 |                             {bw.enkf.toFixed(2)}/{bw.logistic.toFixed(2)}/{bw.mlp.toFixed(2)}/{bw.gbdt.toFixed(2)}
1093 |                           </td>
1094 |                         </tr>
1095 |                       );
1096 |                     })}
1097 |                   </tbody>
1098 |                 </table>
1099 |               </div>
1100 |             </div>
1101 |           )}
1102 | 
1103 |           {labTab === "calibration" && (
1104 |             <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
1105 |               <div className="lg:col-span-4 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1106 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Reliability Curve — {TARGET_LABELS[targetKey]}</div>
1107 |                 <EChartBox option={calibrationOption} height={240} dark={dark} />
1108 |               </div>
1109 |               <div className="lg:col-span-5 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1110 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Precision / Recall / F1 / IoU Sweep</div>
1111 |                 <EChartBox option={prSweepOption} height={240} dark={dark} />
1112 |               </div>
1113 |               <div className="lg:col-span-3 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-2.5">
1114 |                 <div className="flex items-center justify-between text-[11px] font-mono">
1115 |                   <span>Threshold</span>
1116 |                   <span className="text-[var(--fire)] font-semibold">{activeSweep?.th.toFixed(2)}</span>
1117 |                 </div>
1118 |                 <input
1119 |                   type="range"
1120 |                   min={0}
1121 |                   max={Math.max(0, (status.cal01LocoEvaluation[targetKey].prF1Sweep.length || 1) - 1)}
1122 |                   value={sweepIdx}
1123 |                   onChange={(e) => setSweepIdx(Number(e.target.value))}
1124 |                   className="w-full"
1125 |                 />
1126 |                 {activeSweep && (
1127 |                   <>
1128 |                     <div className="grid grid-cols-2 gap-1.5 text-center text-[11px] font-mono">
1129 |                       <div className="rounded-[10px] bg-emerald-500/20 border border-emerald-500/40 p-2">
1130 |                         <div className="text-[9px] text-emerald-300">TP</div>
1131 |                         <div className="font-bold">{activeSweep.tp}</div>
1132 |                       </div>
1133 |                       <div className="rounded-[10px] bg-rose-500/20 border border-rose-500/40 p-2">
1134 |                         <div className="text-[9px] text-rose-300">FP</div>
1135 |                         <div className="font-bold">{activeSweep.fp}</div>
1136 |                       </div>
1137 |                       <div className="rounded-[10px] bg-sky-500/20 border border-sky-500/40 p-2">
1138 |                         <div className="text-[9px] text-sky-300">FN</div>
1139 |                         <div className="font-bold">{activeSweep.fn}</div>
1140 |                       </div>
1141 |                       <div className="rounded-[10px] bg-slate-500/20 border border-slate-500/40 p-2">
1142 |                         <div className="text-[9px] text-slate-300">TN</div>
1143 |                         <div className="font-bold">{activeSweep.tn}</div>
1144 |                       </div>
1145 |                     </div>
1146 |                     <div className="text-[10px] font-mono text-[var(--ink-muted)] space-y-0.5">
1147 |                       <div>Precision: <strong className="text-[var(--ink)]">{(activeSweep.precision * 100).toFixed(1)}%</strong></div>
1148 |                       <div>Recall: <strong className="text-[var(--ink)]">{(activeSweep.recall * 100).toFixed(1)}%</strong></div>
1149 |                       <div>F1: <strong className="text-emerald-400">{activeSweep.f1.toFixed(4)}</strong> · IoU: <strong className="text-violet-400">{activeSweep.iou.toFixed(4)}</strong></div>
1150 |                     </div>
1151 |                   </>
1152 |                 )}
1153 |               </div>
1154 |             </div>
1155 |           )}
1156 | 
1157 |           {labTab === "trajectory" && (
1158 |             <div className="space-y-4">
1159 |               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
1160 |                 <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1161 |                   <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">CAL01 True vs Predicted Area — {TARGET_LABELS[targetKey]}</div>
1162 |                   <EChartBox option={trajOption} height={240} dark={dark} />
1163 |                 </div>
1164 |                 <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1165 |                   <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Per-Checkpoint LogLoss & ROC-AUC — {TARGET_LABELS[targetKey]}</div>
1166 |                   <EChartBox option={cutoffLlOption} height={240} dark={dark} />
1167 |                 </div>
1168 |               </div>
1169 |               <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1170 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Containment Lift Across All 15 Scenario × Checkpoint Plans (U1–U6 Fixed)</div>
1171 |                 <EChartBox option={containmentOption} height={220} dark={dark} />
1172 |               </div>
1173 |             </div>
1174 |           )}
1175 | 
1176 |           {labTab === "sensors" && (
1177 |             <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
1178 |               <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1179 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Spike-and-Slab Thermal Likelihood PDFs</div>
1180 |                 <EChartBox option={spikeSlabOption} height={250} dark={dark} />
1181 |               </div>
1182 |               <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1183 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Meta GBDT Feature Importance — {TARGET_LABELS[targetKey]}</div>
1184 |                 <EChartBox option={featImpOption} height={250} dark={dark} />
1185 |               </div>
1186 |               <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
1187 |                 <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Multi-Source Packet Hygiene Breakdown</div>
1188 |                 <EChartBox option={anomalyOption} height={250} dark={dark} />
1189 |               </div>
1190 |             </div>
1191 |           )}
1192 | 
1193 |           {labTab === "unknown" && (
1194 |             <UnknownDatasetLabPanel
1195 |               dark={dark}
1196 |               oodStressTests={status.oodStressTests ?? null}
1197 |               conformalSummary={status.conformalSummary ?? null}
1198 |               dawidSkeneBenchmark={status.dawidSkeneBenchmark ?? null}
1199 |               futureExtrapolation={status.futureExtrapolation ?? null}
1200 |               scenarioOodChecks={status.scenarioOodChecks ?? null}
1201 |             />
1202 |           )}
1203 |         </div>
1204 |       )}
1205 | 
1206 |       {/* Conflicts Table */}
1207 |       {data && data.topConflicts.length > 0 && (
1208 |         <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-2">
1209 |           <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
1210 |             <AlertTriangle className="w-3.5 h-3.5 text-fuchsia-400" />
1211 |             Detected Multi-Source Conflicts (Causal Window ≤ t={cutoffStep})
1212 |           </div>
1213 |           <div className="overflow-x-auto">
1214 |             <table className="w-full text-[10px] font-mono">
1215 |               <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
1216 |                 <tr>
1217 |                   <th className="text-left py-1">Cell</th>
1218 |                   <th className="text-right py-1">Event Step</th>
1219 |                   <th className="text-right py-1">Spread</th>
1220 |                   <th className="text-left py-1 pl-3">Conflicting Sensor Readings</th>
1221 |                 </tr>
1222 |               </thead>
1223 |               <tbody>
1224 |                 {data.topConflicts.slice(0, 10).map((cf) => (
1225 |                   <tr key={`${cf.cellId}-${cf.eventStep}`} className="border-b border-[var(--rule)]/40">
1226 |                     <td className="py-1 font-semibold text-fuchsia-400">{cf.cellId} ({cf.row},{cf.col})</td>
1227 |                     <td className="py-1 text-right">t={cf.eventStep}</td>
1228 |                     <td className="py-1 text-right">{(cf.spread * 100).toFixed(1)}%</td>
1229 |                     <td className="py-1 pl-3 text-[var(--ink-secondary)]">
1230 |                       {cf.readings.map((r) => `${r.sourceId}:${(r.value * 100).toFixed(0)}%(q=${r.qualityHint.toFixed(2)},av=${r.availableStep})`).join("  vs  ")}
1231 |                     </td>
1232 |                   </tr>
1233 |                 ))}
1234 |               </tbody>
1235 |             </table>
1236 |           </div>
1237 |         </div>
1238 |       )}
1239 |     </div>
1240 |   );
1241 | }
1242 | 
```
