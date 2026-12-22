# Line-by-Line Atlas: `src/views/PredictionsView.tsx`

- **File**: [`src/views/PredictionsView.tsx`](../../src/views/PredictionsView.tsx)
- **Total Lines**: `410`
- **Imports**: `5` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useState } from "react";`
- `L2–L2`: `import { Brain, Cpu, Sparkles } from "lucide-react";`
- `L3–L3`: `import { SimulationRun } from "../core/contracts";`
- `L4–L4`: `import { EChartBox } from "../components/EChartBox";`
- `L5–L10`: `import {   AnalystReport,   api,   type MlSpreadPredictionPayload,   type MlStatusPayload, } from "../lib/api";`

## Types, Interfaces & Enums
### interface `PredictionsViewProps` (`L12–L16`)
- **Body (3 lines)**: `activeRun: SimulationRun;`, `riskLayer: number[];`, `dark: boolean;`

## Function, Class & Component Breakdown
### export function `PredictionsView` (`L18–L18`, 1 lines)
```ts
export function PredictionsView({ activeRun, riskLayer, dark }: PredictionsViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useState } from "react";
   2 | import { Brain, Cpu, Sparkles } from "lucide-react";
   3 | import { SimulationRun } from "../core/contracts";
   4 | import { EChartBox } from "../components/EChartBox";
   5 | import {
   6 |   AnalystReport,
   7 |   api,
   8 |   type MlSpreadPredictionPayload,
   9 |   type MlStatusPayload,
  10 | } from "../lib/api";
  11 | 
  12 | interface PredictionsViewProps {
  13 |   activeRun: SimulationRun;
  14 |   riskLayer: number[];
  15 |   dark: boolean;
  16 | }
  17 | 
  18 | export function PredictionsView({ activeRun, riskLayer, dark }: PredictionsViewProps) {
  19 |   const [question, setQuestion] = useState(
  20 |     "Which zones show the highest ignition risk and why did the fire front propagate north-east?",
  21 |   );
  22 |   const [report, setReport] = useState<AnalystReport | null>(null);
  23 |   const [loading, setLoading] = useState(false);
  24 | 
  25 |   const [mlStatus, setMlStatus] = useState<MlStatusPayload | null>(null);
  26 |   const [mlPred, setMlPred] = useState<MlSpreadPredictionPayload | null>(null);
  27 |   const [modelChoice, setModelChoice] = useState<"mlp_2layer" | "logistic_l2">("mlp_2layer");
  28 |   const [runningMl, setRunningMl] = useState(false);
  29 | 
  30 |   useEffect(() => {
  31 |     api
  32 |       .getMlStatus()
  33 |       .then((res) => setMlStatus(res))
  34 |       .catch(() => setMlStatus(null));
  35 |   }, []);
  36 | 
  37 |   const runLiveMl = async (choice = modelChoice) => {
  38 |     setRunningMl(true);
  39 |     try {
  40 |       const pred = await api.predictSpreadMl(activeRun.runId, undefined, choice);
  41 |       setMlPred(pred);
  42 |     } catch {
  43 |       setMlPred(null);
  44 |     } finally {
  45 |       setRunningMl(false);
  46 |     }
  47 |   };
  48 | 
  49 |   useEffect(() => {
  50 |     void runLiveMl(modelChoice);
  51 |     // eslint-disable-next-line react-hooks/exhaustive-deps
  52 |   }, [activeRun.runId, modelChoice]);
  53 | 
  54 |   const histogramOption = useMemo(() => {
  55 |     const bins = new Array<number>(10).fill(0);
  56 |     for (const r of riskLayer) {
  57 |       const b = Math.min(9, Math.max(0, Math.floor(r * 10)));
  58 |       bins[b]++;
  59 |     }
  60 |     return {
  61 |       grid: { left: 48, right: 16, top: 24, bottom: 30 },
  62 |       tooltip: { trigger: "axis" },
  63 |       xAxis: {
  64 |         type: "category",
  65 |         data: ["0–10%", "10–20%", "20–30%", "30–40%", "40–50%", "50–60%", "60–70%", "70–80%", "80–90%", "90–100%"],
  66 |       },
  67 |       yAxis: { type: "value", name: "cells", nameGap: 8 },
  68 |       series: [
  69 |         {
  70 |           name: "Cells",
  71 |           type: "bar",
  72 |           data: bins.map((v, i) => ({
  73 |             value: v,
  74 |             itemStyle: {
  75 |               color:
  76 |                 i >= 7
  77 |                   ? dark
  78 |                     ? "#f97316"
  79 |                     : "#ea580c"
  80 |                   : i >= 4
  81 |                     ? dark
  82 |                       ? "#8aa288"
  83 |                       : "#4a5e49"
  84 |                     : dark
  85 |                       ? "#3f463e"
  86 |                       : "#b8bdb2",
  87 |             },
  88 |           })),
  89 |         },
  90 |       ],
  91 |     };
  92 |   }, [riskLayer, dark]);
  93 | 
  94 |   const featImportanceOption = useMemo(() => {
  95 |     const items = (mlStatus?.ndwsSpreadModel?.featureImportance ?? []).slice(0, 10).reverse();
  96 |     if (!items.length) return {};
  97 |     return {
  98 |       grid: { left: 132, right: 20, top: 16, bottom: 26 },
  99 |       tooltip: { trigger: "axis" },
 100 |       xAxis: { type: "value", name: "β weight", nameGap: 8 },
 101 |       yAxis: {
 102 |         type: "category",
 103 |         data: items.map((i) => i.feature),
 104 |         axisLabel: { fontSize: 10, color: dark ? "#a8b0a5" : "#444" },
 105 |       },
 106 |       series: [
 107 |         {
 108 |           type: "bar",
 109 |           barWidth: "56%",
 110 |           data: items.map((i) => ({
 111 |             value: i.weight,
 112 |             itemStyle: {
 113 |               color: i.weight >= 0 ? (dark ? "#f97316" : "#ea580c") : dark ? "#6e946c" : "#4a6b48",
 114 |             },
 115 |           })),
 116 |         },
 117 |       ],
 118 |     };
 119 |   }, [mlStatus, dark]);
 120 | 
 121 |   const highRiskCount = riskLayer.filter((v) => v >= 0.7).length;
 122 |   const modRiskCount = riskLayer.filter((v) => v >= 0.4 && v < 0.7).length;
 123 |   const reachableCells = activeRun.latestSnapshot.arrivalTimeMin.filter((v) => v !== null).length;
 124 |   const ndws = mlStatus?.ndwsSpreadModel;
 125 |   const unk = mlStatus?.unknownDataClassifier;
 126 |   const fwi = mlStatus?.fwiBenchmarks;
 127 | 
 128 |   const askAnalyst = async () => {
 129 |     setLoading(true);
 130 |     try {
 131 |       const res = await api.askAnalyst(activeRun.runId, question);
 132 |       setReport(res);
 133 |     } finally {
 134 |       setLoading(false);
 135 |     }
 136 |   };
 137 | 
 138 |   return (
 139 |     <div className="space-y-6">
 140 |       <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--rule)] pb-4">
 141 |         <div>
 142 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Predictive Intelligence &amp; ML Models</h1>
 143 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 144 |             Calibrated supervised ML trained on cleaned NDWS satellite wildfire chips + real UCI benchmarks + deterministic ignition/arrival physics.
 145 |           </p>
 146 |         </div>
 147 |         <div className="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[11px] font-mono">
 148 |           {(["mlp_2layer", "logistic_l2"] as const).map((m) => (
 149 |             <button
 150 |               key={m}
 151 |               type="button"
 152 |               onClick={() => setModelChoice(m)}
 153 |               className={`px-2.5 py-1 rounded-full cursor-pointer ${
 154 |                 modelChoice === m
 155 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold"
 156 |                   : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
 157 |               }`}
 158 |             >
 159 |               {m === "mlp_2layer" ? "MLP 18→32→1" : "LogReg L2"}
 160 |             </button>
 161 |           ))}
 162 |         </div>
 163 |       </div>
 164 | 
 165 |       <div className="grid grid-cols-1 sm:grid-cols-4 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--rule)]">
 166 |         <div className="p-4">
 167 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">High Ignition Risk (≥70%)</p>
 168 |           <p className="text-2xl font-display font-bold tnum text-[var(--fire)] mt-1">{highRiskCount} ha</p>
 169 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Deterministic score</p>
 170 |         </div>
 171 |         <div className="p-4">
 172 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Moderate Risk (40–70%)</p>
 173 |           <p className="text-2xl font-display font-bold tnum text-[var(--sage-strong)] mt-1">{modRiskCount} ha</p>
 174 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Fuel &amp; slope weighted</p>
 175 |         </div>
 176 |         <div className="p-4">
 177 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">180 min Arrival Cone</p>
 178 |           <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">{reachableCells} ha</p>
 179 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Physics Dijkstra forecast</p>
 180 |         </div>
 181 |         <div className="p-4">
 182 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Supervised ML Status</p>
 183 |           <p className={`text-sm font-mono font-semibold mt-2 ${mlStatus?.ready ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
 184 |             {mlStatus?.ready ? "TRAINED · NDWS + UCI" : "NOT TRAINED"}
 185 |           </p>
 186 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 187 |             {ndws
 188 |               ? `${ndws.trainChips} train / ${ndws.testChipsEvaluated} test chips (${ndws.testPixelsEvaluated.toLocaleString()} px)`
 189 |               : "Run scripts/train_ml_models.py"}
 190 |           </p>
 191 |         </div>
 192 |       </div>
 193 | 
 194 |       {/* Live ML Spread Inference on Active Run */}
 195 |       {mlPred?.available && (
 196 |         <section className="surface p-4 space-y-3">
 197 |           <div className="flex flex-wrap items-center justify-between gap-2">
 198 |             <div>
 199 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
 200 |                 <Brain className="w-4 h-4 text-[var(--fire)]" />
 201 |                 Live ML Next-Day Spread Inference — {activeRun.runId}
 202 |               </h2>
 203 |               <p className="text-[11px] text-[var(--ink-muted)] font-mono mt-0.5">
 204 |                 {mlPred.modelVersion} · {mlPred.modelUsed} · thr={mlPred.threshold} · {mlPred.inferenceMs} ms native TS
 205 |               </p>
 206 |             </div>
 207 |             <button
 208 |               type="button"
 209 |               onClick={() => void runLiveMl(modelChoice)}
 210 |               disabled={runningMl}
 211 |               className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
 212 |             >
 213 |               {runningMl ? "Scoring…" : "Re-score 4,096 Cells"}
 214 |             </button>
 215 |           </div>
 216 |           <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
 217 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 218 |               <span className="text-[10px] text-[var(--ink-muted)] block">PREDICTED FIRE CELLS</span>
 219 |               <span className="text-lg font-bold text-[var(--fire)]">{mlPred.predictedFireCells}</span>
 220 |             </div>
 221 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 222 |               <span className="text-[10px] text-[var(--ink-muted)] block">EXPECTED BURN (Σp)</span>
 223 |               <span className="text-lg font-bold text-[var(--ink)]">{mlPred.expectedBurnAreaHa} ha</span>
 224 |             </div>
 225 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 226 |               <span className="text-[10px] text-[var(--ink-muted)] block">PEAK PIXEL PROB</span>
 227 |               <span className="text-lg font-bold text-[var(--ink)]">{(mlPred.maxProbability * 100).toFixed(1)}%</span>
 228 |             </div>
 229 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 230 |               <span className="text-[10px] text-[var(--ink-muted)] block">MEAN GRID PROB</span>
 231 |               <span className="text-lg font-bold text-[var(--sage-strong)]">{(mlPred.meanProbability * 100).toFixed(2)}%</span>
 232 |             </div>
 233 |           </div>
 234 |           <p className="text-[10px] text-[var(--ink-muted)]">{mlPred.note}</p>
 235 |         </section>
 236 |       )}
 237 | 
 238 |       {/* Held-Out NDWS Model Comparison + Feature Importance */}
 239 |       {ndws && (
 240 |         <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
 241 |           <div className="xl:col-span-7 surface p-4 space-y-3 overflow-x-auto">
 242 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
 243 |               <Cpu className="w-4 h-4 text-[var(--sage)]" />
 244 |               Held-Out Test Benchmark (NDWS, -1 Masked, Deduped)
 245 |             </h2>
 246 |             <table className="w-full text-[11px] font-mono">
 247 |               <thead>
 248 |                 <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase text-[var(--ink-muted)]">
 249 |                   <th className="py-1.5 pr-2">Model</th>
 250 |                   <th className="py-1.5 pr-2 text-right">PR-AUC</th>
 251 |                   <th className="py-1.5 pr-2 text-right">ROC-AUC</th>
 252 |                   <th className="py-1.5 pr-2 text-right">F1</th>
 253 |                   <th className="py-1.5 pr-2 text-right">P / R</th>
 254 |                   <th className="py-1.5 text-right">Brier</th>
 255 |                 </tr>
 256 |               </thead>
 257 |               <tbody className="divide-y divide-[var(--rule)] tnum">
 258 |                 {[
 259 |                   { name: "Persistence Baseline", m: ndws.metrics.persistenceBaseline },
 260 |                   { name: "LogReg L2 (18 feat)", m: ndws.metrics.logisticL2 },
 261 |                   { name: "MLP 18→32→1 (winner)", m: ndws.metrics.mlp2Layer },
 262 |                 ].map((row) => (
 263 |                   <tr key={row.name}>
 264 |                     <td className="py-2 pr-2 font-sans font-medium text-[var(--ink)]">{row.name}</td>
 265 |                     <td className="py-2 pr-2 text-right text-[var(--fire)] font-semibold">{row.m.prAuc.toFixed(4)}</td>
 266 |                     <td className="py-2 pr-2 text-right text-[var(--ink)]">{row.m.rocAuc.toFixed(4)}</td>
 267 |                     <td className="py-2 pr-2 text-right text-[var(--sage-strong)]">{row.m.f1.toFixed(4)}</td>
 268 |                     <td className="py-2 pr-2 text-right text-[var(--ink-secondary)]">
 269 |                       {row.m.precision.toFixed(2)} / {row.m.recall.toFixed(2)}
 270 |                     </td>
 271 |                     <td className="py-2 text-right text-[var(--ink-muted)]">{row.m.brierScore.toFixed(5)}</td>
 272 |                   </tr>
 273 |                 ))}
 274 |               </tbody>
 275 |             </table>
 276 |             <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 277 |               MLP 95% Bootstrap CI — PR-AUC [{ndws.metrics.mlpTestBootstrap95CI.prAuc.join(", ")}] · ROC-AUC [{ndws.metrics.mlpTestBootstrap95CI.rocAuc.join(", ")}] · True base rate {(ndws.trueBaseRate * 100).toFixed(2)}%
 278 |             </p>
 279 |             <div className="pt-2 border-t border-[var(--rule)] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono">
 280 |               {Object.entries(ndws.metrics.slices).map(([sliceName, sm]) => (
 281 |                 <div key={sliceName} className="p-2 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 282 |                   <div className="text-[var(--ink-muted)] truncate">{sliceName}</div>
 283 |                   <div className="text-[var(--ink)] mt-0.5">PR {sm.prAuc.toFixed(3)} · F1 {sm.f1.toFixed(3)}</div>
 284 |                 </div>
 285 |               ))}
 286 |             </div>
 287 |           </div>
 288 | 
 289 |           <div className="xl:col-span-5 surface p-4">
 290 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
 291 |               Standardized Feature Importances (LogReg β)
 292 |             </h2>
 293 |             <EChartBox option={featImportanceOption} height={240} dark={dark} />
 294 |           </div>
 295 |         </section>
 296 |       )}
 297 | 
 298 |       {/* Unknown Dataset Identifier & UCI Historical Benchmarks */}
 299 |       {(unk || fwi) && (
 300 |         <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
 301 |           {unk && (
 302 |             <div className="xl:col-span-7 surface p-4 space-y-2 text-xs">
 303 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 304 |                 Unknown Dataset ML Identifier ({unk.classes.length} classes · {unk.modelVersion})
 305 |               </h2>
 306 |               <p className="text-[11px] font-mono text-[var(--ink-muted)]">
 307 |                 Split: {unk.splitCounts.train} train / {unk.splitCounts.val} val / {unk.splitCounts.test} test · Naive Bayes Acc: {(unk.metrics.naiveBayesTestAccuracy * 100).toFixed(1)}% · Softmax Acc: {(unk.metrics.softmaxTestAccuracy * 100).toFixed(1)}% · Macro-F1: {unk.metrics.softmaxMacroF1.toFixed(4)}
 308 |               </p>
 309 |               <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
 310 |                 {Object.entries(unk.metrics.perClass).map(([cls, m]) => (
 311 |                   <div key={cls} className="p-2 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 312 |                     <div className="text-[var(--ink)] truncate" title={cls}>{cls}</div>
 313 |                     <div className="text-[var(--sage-strong)] mt-0.5">F1 {m.f1.toFixed(2)} (n={m.support})</div>
 314 |                   </div>
 315 |                 ))}
 316 |               </div>
 317 |             </div>
 318 |           )}
 319 | 
 320 |           {fwi && (
 321 |             <div className="xl:col-span-5 surface p-4 space-y-2 text-xs">
 322 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 323 |                 UCI Historical Wildfire Benchmarks
 324 |               </h2>
 325 |               <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)] font-mono text-[11px] space-y-0.5">
 326 |                 <div className="font-sans font-semibold text-[var(--ink)]">
 327 |                   Algerian Ignition Classifier ({fwi.algerianIgnition.rows} rows)
 328 |                 </div>
 329 |                 <div className="text-[var(--sage-strong)]">
 330 |                   ROC-AUC {fwi.algerianIgnition.testMetrics.rocAuc.toFixed(3)} · F1 {fwi.algerianIgnition.testMetrics.f1.toFixed(3)}
 331 |                 </div>
 332 |                 <div className="text-[10px] text-[var(--ink-muted)]">
 333 |                   Majority baseline acc: {(fwi.algerianIgnition.majorityBaselineAccuracy * 100).toFixed(1)}%
 334 |                 </div>
 335 |               </div>
 336 |               <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)] font-mono text-[11px] space-y-0.5">
 337 |                 <div className="font-sans font-semibold text-[var(--ink)]">
 338 |                   Montesinho Burned Area Ridge ({fwi.montesinhoBurnedArea.rows} rows)
 339 |                 </div>
 340 |                 <div className="text-[var(--ink)]">
 341 |                   RMSE {fwi.montesinhoBurnedArea.testRmseLogHa} log-ha (base {fwi.montesinhoBurnedArea.meanBaselineRmseLogHa}) · MAE {fwi.montesinhoBurnedArea.testMaeLogHa}
 342 |                 </div>
 343 |                 <div className="text-[10px] text-[var(--ink-muted)]">
 344 |                   R² {fwi.montesinhoBurnedArea.testR2} (reflects known heavy-tail skew)
 345 |                 </div>
 346 |               </div>
 347 |             </div>
 348 |           )}
 349 |         </section>
 350 |       )}
 351 | 
 352 |       <section className="surface p-4">
 353 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
 354 |           Spatial Ignition-Risk Distribution (4,096 cells)
 355 |         </h2>
 356 |         <EChartBox option={histogramOption} height={220} dark={dark} />
 357 |       </section>
 358 | 
 359 |       <section className="surface p-4 space-y-3">
 360 |         <div>
 361 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 362 |             Fireline Analyst (Schema-Constrained Explanation)
 363 |           </h2>
 364 |           <p className="text-[11px] text-[var(--ink-muted)]">
 365 |             Routes to server-side Gemini Interactions API when configured; falls back explicitly to local deterministic analyst offline. Never alters physics state.
 366 |           </p>
 367 |         </div>
 368 | 
 369 |         <div className="flex flex-col sm:flex-row gap-2">
 370 |           <input
 371 |             type="text"
 372 |             value={question}
 373 |             onChange={(e) => setQuestion(e.target.value)}
 374 |             className="flex-1 px-3 py-2 text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 375 |           />
 376 |           <button
 377 |             type="button"
 378 |             disabled={loading}
 379 |             onClick={askAnalyst}
 380 |             className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer whitespace-nowrap"
 381 |           >
 382 |             <Sparkles className="w-3.5 h-3.5" />
 383 |             {loading ? "Analysing..." : "Generate Explanation"}
 384 |           </button>
 385 |         </div>
 386 | 
 387 |         {report && (
 388 |           <div className="surface-subtle p-4 space-y-2 text-xs">
 389 |             <div className="flex flex-wrap items-center justify-between gap-2">
 390 |               <span className="font-semibold text-[var(--ink)]">
 391 |                 Risk Class: <span className="font-mono text-[var(--fire)]">{report.riskClass}</span>
 392 |               </span>
 393 |               <span className="font-mono text-[11px] text-[var(--ink-muted)]">
 394 |                 {report.providerUsed} · {report.modelId} · {report.latencyMs} ms
 395 |                 {report.fallbackUsed ? " · fallback" : ""}
 396 |               </span>
 397 |             </div>
 398 |             <p className="text-[var(--ink)] leading-relaxed">{report.explanation}</p>
 399 |             <div className="text-[11px] text-[var(--ink-muted)] space-y-0.5 pt-1">
 400 |               <p>Factors: {report.primaryFactors.join(", ")}</p>
 401 |               <p>Limitations: {report.limitations.join(" · ")}</p>
 402 |               <p className="font-mono">Evidence Refs: {report.evidenceRefs.join(", ")}</p>
 403 |             </div>
 404 |           </div>
 405 |         )}
 406 |       </section>
 407 |     </div>
 408 |   );
 409 | }
 410 | 
```
