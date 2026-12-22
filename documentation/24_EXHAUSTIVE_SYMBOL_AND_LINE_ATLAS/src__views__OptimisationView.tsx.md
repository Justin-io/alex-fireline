# Line-by-Line Atlas: `src/views/OptimisationView.tsx`

- **File**: [`src/views/OptimisationView.tsx`](../../src/views/OptimisationView.tsx)
- **Total Lines**: `482`
- **Imports**: `4` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `2` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useState } from "react";`
- `L2–L2`: `import { Download, ShieldCheck, Sliders, Wind } from "lucide-react";`
- `L3–L3`: `import { EChartBox } from "../components/EChartBox";`
- `L4–L4`: `import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";`

## Types, Interfaces & Enums
### interface `MetricStat` (`L6–L11`)
- **Body (4 lines)**: `mean: number;`, `std: number;`, `min?: number;`, `max?: number;`

### interface `CoreBenchmarkReport` (`L13–L77`)
- **Body (63 lines)**: `generatedAt: string;`, `datasetId: string;`, `gridSpec: string;`, `durationMinutes: number;`, `ignitionCell: string;`, `unitCount: number;`, `seeds: number[];`, `strategies: Record<`, `string,`, `{`, `nSeeds: number;`, `containedRuns: number;`, `burnedHa: MetricStat;`, `containmentMin: MetricStat;`, `travelDistanceM: MetricStat;`, `assetExposure: MetricStat;`, `objectiveJ: MetricStat;`, `}`

### interface `OptimisationViewProps` (`L79–L85`)
- **Body (5 lines)**: `datasetVersionId: string;`, `dark: boolean;`, `availableDatasetIds?: string[];`, `onSelectDataset?: (id: string) => void;`, `onRunComparisonWithWeights: (payload: Record<string, unknown`

## Function, Class & Component Breakdown
### function `downloadBlob` (`L87–L97`, 11 lines)
```ts
function downloadBlob(fileName: string, content: string, mime: string)
```
- **Calls**: `Blob`, `appendChild`, `click`, `createElement`, `createObjectURL`, `remove`, `revokeObjectURL`

### export function `OptimisationView` (`L99–L105`, 7 lines)
```ts
export function OptimisationView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useState } from "react";
   2 | import { Download, ShieldCheck, Sliders, Wind } from "lucide-react";
   3 | import { EChartBox } from "../components/EChartBox";
   4 | import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";
   5 | 
   6 | interface MetricStat {
   7 |   mean: number;
   8 |   std: number;
   9 |   min?: number;
  10 |   max?: number;
  11 | }
  12 | 
  13 | interface CoreBenchmarkReport {
  14 |   generatedAt: string;
  15 |   datasetId: string;
  16 |   gridSpec: string;
  17 |   durationMinutes: number;
  18 |   ignitionCell: string;
  19 |   unitCount: number;
  20 |   seeds: number[];
  21 |   strategies: Record<
  22 |     string,
  23 |     {
  24 |       nSeeds: number;
  25 |       containedRuns: number;
  26 |       burnedHa: MetricStat;
  27 |       containmentMin: MetricStat;
  28 |       travelDistanceM: MetricStat;
  29 |       assetExposure: MetricStat;
  30 |       objectiveJ: MetricStat;
  31 |     }
  32 |   >;
  33 |   deltas: {
  34 |     l3VsL0BurnReductionPct: number;
  35 |     l3VsL1BurnReductionPct: number;
  36 |     l3VsL0ContainmentReductionPct: number;
  37 |     l3VsL1ContainmentReductionPct: number;
  38 |     l3VsL1TravelReductionPct: number;
  39 |     l3VsL0ExposureReductionPct: number;
  40 |     l3VsL1ExposureReductionPct: number;
  41 |     l3WinsVsL0: number;
  42 |     l3WinsVsL1: number;
  43 |   };
  44 |   windShiftAdaptability: {
  45 |     nSeeds: number;
  46 |     avgBurnReductionPct: number;
  47 |     avgBaselineBurnedHa: number;
  48 |     avgAdaptiveBurnedHa: number;
  49 |     allInvariantsPassed: boolean;
  50 |     rows: Array<{
  51 |       seed: number;
  52 |       baselineBurnedHa: number;
  53 |       adaptiveBurnedHa: number;
  54 |       burnedReductionPct: number;
  55 |       baselineTravelM: number;
  56 |       adaptiveTravelM: number;
  57 |       objectiveImprovement: number;
  58 |       invariantsPassed: boolean;
  59 |     }>;
  60 |   };
  61 |   paretoFrontier: Array<{
  62 |     label: string;
  63 |     burnedHa: number;
  64 |     containmentMin: number;
  65 |     travelDistanceKm: number;
  66 |     assetExposure: number;
  67 |     objectiveJ: number;
  68 |   }>;
  69 |   units: Array<{
  70 |     unitId: string;
  71 |     callsign: string;
  72 |     startCell: string;
  73 |     speedMPerMin: number;
  74 |     capacityCells: number;
  75 |     cooldownMin: number;
  76 |   }>;
  77 | }
  78 | 
  79 | interface OptimisationViewProps {
  80 |   datasetVersionId: string;
  81 |   dark: boolean;
  82 |   availableDatasetIds?: string[];
  83 |   onSelectDataset?: (id: string) => void;
  84 |   onRunComparisonWithWeights: (payload: Record<string, unknown>) => Promise<void>;
  85 | }
  86 | 
  87 | function downloadBlob(fileName: string, content: string, mime: string) {
  88 |   const blob = new Blob([content], { type: mime });
  89 |   const url = URL.createObjectURL(blob);
  90 |   const a = document.createElement("a");
  91 |   a.href = url;
  92 |   a.download = fileName;
  93 |   document.body.appendChild(a);
  94 |   a.click();
  95 |   a.remove();
  96 |   URL.revokeObjectURL(url);
  97 | }
  98 | 
  99 | export function OptimisationView({
 100 |   datasetVersionId,
 101 |   dark,
 102 |   availableDatasetIds = [],
 103 |   onSelectDataset,
 104 |   onRunComparisonWithWeights,
 105 | }: OptimisationViewProps) {
 106 |   const [weights, setWeights] = useState({ ...DEFAULT_OBJECTIVE_WEIGHTS });
 107 |   const [reserveUnitCount, setReserveUnitCount] = useState(1);
 108 |   const [busy, setBusy] = useState(false);
 109 |   const [bench, setBench] = useState<CoreBenchmarkReport | null>(null);
 110 |   const [benchError, setBenchError] = useState<string | null>(null);
 111 | 
 112 |   useEffect(() => {
 113 |     let active = true;
 114 |     fetch("/v1/benchmarks/core")
 115 |       .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
 116 |       .then((d: CoreBenchmarkReport) => {
 117 |         if (active) setBench(d);
 118 |       })
 119 |       .catch((err) => {
 120 |         if (active) setBenchError(err instanceof Error ? err.message : "Benchmark unavailable");
 121 |       });
 122 |     return () => {
 123 |       active = false;
 124 |     };
 125 |   }, []);
 126 | 
 127 |   const handleRun = async () => {
 128 |     setBusy(true);
 129 |     try {
 130 |       await onRunComparisonWithWeights({
 131 |         name: "Custom Weight Optimisation Sweep",
 132 |         datasetVersionId,
 133 |         reserveUnitCount,
 134 |         objectiveWeights: weights,
 135 |         randomSeed: 41027,
 136 |       });
 137 |     } finally {
 138 |       setBusy(false);
 139 |     }
 140 |   };
 141 | 
 142 |   const strategyChartOption = useMemo(() => {
 143 |     if (!bench) return {};
 144 |     const keys = ["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"];
 145 |     const labels = ["L0 None", "L1 Greedy", "L2 Priority", "L3 Optimised"];
 146 |     return {
 147 |       backgroundColor: "transparent",
 148 |       tooltip: { trigger: "axis" },
 149 |       legend: { top: 0, textStyle: { color: dark ? "#d4d4d8" : "#27272a", fontSize: 11 } },
 150 |       grid: { left: 48, right: 48, top: 36, bottom: 32 },
 151 |       xAxis: {
 152 |         type: "category",
 153 |         data: labels,
 154 |         axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 11 },
 155 |       },
 156 |       yAxis: [
 157 |         {
 158 |           type: "value",
 159 |           name: "Burned (ha)",
 160 |           nameTextStyle: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 161 |           axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 162 |           splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
 163 |         },
 164 |         {
 165 |           type: "value",
 166 |           name: "Travel (km)",
 167 |           nameTextStyle: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 168 |           axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 169 |           splitLine: { show: false },
 170 |         },
 171 |       ],
 172 |       series: [
 173 |         {
 174 |           name: "Mean Burned (ha)",
 175 |           type: "bar",
 176 |           data: keys.map((k) => bench.strategies[k]?.burnedHa.mean ?? 0),
 177 |           itemStyle: { color: "#ea580c", borderRadius: [3, 3, 0, 0] },
 178 |         },
 179 |         {
 180 |           name: "Mean Travel (km)",
 181 |           type: "line",
 182 |           yAxisIndex: 1,
 183 |           smooth: true,
 184 |           symbolSize: 8,
 185 |           data: keys.map((k) => Number(((bench.strategies[k]?.travelDistanceM.mean ?? 0) / 1000).toFixed(2))),
 186 |           lineStyle: { color: "#38bdf8", width: 2.5 },
 187 |           itemStyle: { color: "#38bdf8" },
 188 |         },
 189 |       ],
 190 |     };
 191 |   }, [bench, dark]);
 192 | 
 193 |   const paretoOption = useMemo(() => {
 194 |     if (!bench) return {};
 195 |     return {
 196 |       backgroundColor: "transparent",
 197 |       tooltip: {
 198 |         trigger: "item",
 199 |         formatter: (p: { data: { label: string; value: number[] } }) =>
 200 |           `${p.data.label}<br/>Travel: ${p.data.value[0]} km<br/>Burned: ${p.data.value[1]} ha<br/>Containment: ${p.data.value[2]} min`,
 201 |       },
 202 |       grid: { left: 48, right: 20, top: 24, bottom: 38 },
 203 |       xAxis: {
 204 |         type: "value",
 205 |         name: "Travel (km)",
 206 |         nameLocation: "middle",
 207 |         nameGap: 24,
 208 |         axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 209 |         splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
 210 |       },
 211 |       yAxis: {
 212 |         type: "value",
 213 |         name: "Burned (ha)",
 214 |         axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
 215 |         splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
 216 |       },
 217 |       series: [
 218 |         {
 219 |           type: "scatter",
 220 |           symbolSize: (val: number[]) => Math.max(12, Math.min(34, (val[2] ?? 120) / 7)),
 221 |           data: bench.paretoFrontier.map((pt) => ({
 222 |             label: pt.label,
 223 |             value: [pt.travelDistanceKm, pt.burnedHa, pt.containmentMin],
 224 |           })),
 225 |           label: {
 226 |             show: true,
 227 |             position: "top",
 228 |             formatter: (p: { data: { label: string } }) => p.data.label,
 229 |             color: dark ? "#e4e4e7" : "#27272a",
 230 |             fontSize: 10,
 231 |           },
 232 |           itemStyle: { color: "#10b981", borderColor: dark ? "#0f172a" : "#ffffff", borderWidth: 1.5 },
 233 |         },
 234 |       ],
 235 |     };
 236 |   }, [bench, dark]);
 237 | 
 238 |   const exportCsv = () => {
 239 |     if (!bench) return;
 240 |     const header = "strategy,n_seeds,burned_mean_ha,burned_std_ha,contain_mean_min,travel_mean_m,exposure_mean,objective_j";
 241 |     const rows = Object.entries(bench.strategies).map(([k, v]) =>
 242 |       [k, v.nSeeds, v.burnedHa.mean, v.burnedHa.std, v.containmentMin.mean, v.travelDistanceM.mean, v.assetExposure.mean, v.objectiveJ.mean].join(","),
 243 |     );
 244 |     downloadBlob("core_benchmark_summary.csv", [header, ...rows].join("\n"), "text/csv;charset=utf-8");
 245 |   };
 246 | 
 247 |   return (
 248 |     <div className="space-y-6">
 249 |       <div className="border-b border-[var(--rule)] pb-4 flex flex-wrap items-end justify-between gap-3">
 250 |         <div>
 251 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Optimisation &amp; Core Benchmark Lab</h1>
 252 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 253 |             Objective <span className="font-mono text-[var(--ink)]">J = wA·A_burned + wT·T_contain + wR·R_used + wD·D_travel + wV·V_exposure</span>
 254 |             {" · "}Active dataset: <span className="font-mono text-[var(--fire)]">{datasetVersionId}</span>
 255 |           </p>
 256 |         </div>
 257 |         <div className="flex flex-wrap gap-2">
 258 |           {onSelectDataset && availableDatasetIds.includes("CORE-BLACKOUT-64X64") && datasetVersionId !== "CORE-BLACKOUT-64X64" && (
 259 |             <button
 260 |               type="button"
 261 |               onClick={() => onSelectDataset("CORE-BLACKOUT-64X64")}
 262 |               className="px-3 py-1.5 text-[11px] font-mono border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white transition-colors cursor-pointer"
 263 |             >
 264 |               Switch to CORE-BLACKOUT-64X64
 265 |             </button>
 266 |           )}
 267 |           {bench && (
 268 |             <>
 269 |               <button
 270 |                 type="button"
 271 |                 onClick={exportCsv}
 272 |                 className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
 273 |               >
 274 |                 <Download className="w-3.5 h-3.5" /> CSV
 275 |               </button>
 276 |               <button
 277 |                 type="button"
 278 |                 onClick={() => downloadBlob("core_benchmark_report.json", JSON.stringify(bench, null, 2), "application/json")}
 279 |                 className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
 280 |               >
 281 |                 <Download className="w-3.5 h-3.5" /> JSON
 282 |               </button>
 283 |             </>
 284 |           )}
 285 |         </div>
 286 |       </div>
 287 | 
 288 |       {bench && (
 289 |         <>
 290 |           <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
 291 |             <div className="surface p-4">
 292 |               <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs No-Action Burned</p>
 293 |               <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
 294 |                 {bench.deltas.l3VsL0BurnReductionPct >= 0 ? "-" : "+"}
 295 |                 {Math.abs(bench.deltas.l3VsL0BurnReductionPct).toFixed(1)}%
 296 |               </p>
 297 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 298 |                 {bench.strategies.OPTIMISED_L3.burnedHa.mean} vs {bench.strategies.NO_INTERVENTION.burnedHa.mean} ha ({bench.deltas.l3WinsVsL0}/{bench.seeds.length} wins)
 299 |               </p>
 300 |             </div>
 301 |             <div className="surface p-4">
 302 |               <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs Greedy Travel</p>
 303 |               <p className="text-xl font-bold font-mono text-sky-400 mt-1">
 304 |                 {bench.deltas.l3VsL1TravelReductionPct >= 0 ? "-" : "+"}
 305 |                 {Math.abs(bench.deltas.l3VsL1TravelReductionPct).toFixed(1)}%
 306 |               </p>
 307 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 308 |                 {(bench.strategies.OPTIMISED_L3.travelDistanceM.mean / 1000).toFixed(2)} vs {(bench.strategies.GREEDY_NEAREST.travelDistanceM.mean / 1000).toFixed(2)} km
 309 |               </p>
 310 |             </div>
 311 |             <div className="surface p-4">
 312 |               <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs No-Action Exposure</p>
 313 |               <p className="text-xl font-bold font-mono text-amber-400 mt-1">
 314 |                 {bench.deltas.l3VsL0ExposureReductionPct >= 0 ? "-" : "+"}
 315 |                 {Math.abs(bench.deltas.l3VsL0ExposureReductionPct).toFixed(1)}%
 316 |               </p>
 317 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 318 |                 {bench.strategies.OPTIMISED_L3.assetExposure.mean} vs {bench.strategies.NO_INTERVENTION.assetExposure.mean} risk score
 319 |               </p>
 320 |             </div>
 321 |             <div className="surface p-4">
 322 |               <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Wind-Shift Adaptive (N={bench.windShiftAdaptability.nSeeds})</p>
 323 |               <p className="text-xl font-bold font-mono text-violet-400 mt-1">
 324 |                 {bench.windShiftAdaptability.avgBurnReductionPct >= 0 ? "-" : "+"}
 325 |                 {Math.abs(bench.windShiftAdaptability.avgBurnReductionPct).toFixed(1)}%
 326 |               </p>
 327 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1">
 328 |                 <ShieldCheck className="w-3 h-3 text-emerald-400" />
 329 |                 {bench.windShiftAdaptability.allInvariantsPassed ? "All invariants passed" : "Check invariants"}
 330 |               </p>
 331 |             </div>
 332 |           </div>
 333 | 
 334 |           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 335 |             <section className="surface p-5 space-y-2">
 336 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 337 |                 Core Multi-Seed Benchmark ({bench.datasetId}, N={bench.seeds.length} seeds, {bench.durationMinutes}m)
 338 |               </h2>
 339 |               <EChartBox option={strategyChartOption} height={260} dark={dark} />
 340 |             </section>
 341 |             <section className="surface p-5 space-y-2">
 342 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 343 |                 Pareto Frontier (Travel km vs. Burned ha · Bubble = Containment min)
 344 |               </h2>
 345 |               <EChartBox option={paretoOption} height={260} dark={dark} />
 346 |             </section>
 347 |           </div>
 348 |         </>
 349 |       )}
 350 | 
 351 |       {benchError && !bench && (
 352 |         <div className="surface p-3 text-xs font-mono text-[var(--ink-muted)]">
 353 |           Core multi-seed benchmark unavailable ({benchError}). Run <span className="text-[var(--ink)]">npx tsx scripts/benchmark_core_strategies.ts</span> to generate.
 354 |         </div>
 355 |       )}
 356 | 
 357 |       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 358 |         <section className="surface p-5 space-y-4">
 359 |           <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)]">
 360 |             <Sliders className="w-4 h-4 text-[var(--fire)]" />
 361 |             Objective Function Weights
 362 |           </h2>
 363 |           {(
 364 |             [
 365 |               ["wA", "Burned Area Weight (wA)", 0, 5, 0.1],
 366 |               ["wT", "Containment Time Weight (wT)", 0, 3, 0.05],
 367 |               ["wR", "Resource Consumption Weight (wR)", 0, 2, 0.05],
 368 |               ["wD", "Travel Distance Weight (wD)", 0, 0.05, 0.002],
 369 |               ["wV", "Asset Exposure Weight (wV)", 0, 8, 0.2],
 370 |             ] as Array<[keyof typeof weights, string, number, number, number]>
 371 |           ).map(([key, label, min, max, step]) => (
 372 |             <label key={key} className="block space-y-1.5 text-xs">
 373 |               <div className="flex justify-between">
 374 |                 <span className="text-[var(--ink-secondary)]">{label}</span>
 375 |                 <span className="font-mono tnum text-[var(--fire)] font-semibold">{weights[key]}</span>
 376 |               </div>
 377 |               <input
 378 |                 type="range"
 379 |                 min={min}
 380 |                 max={max}
 381 |                 step={step}
 382 |                 value={weights[key]}
 383 |                 onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
 384 |                 className="w-full"
 385 |               />
 386 |             </label>
 387 |           ))}
 388 | 
 389 |           <label className="block space-y-1.5 text-xs pt-3 border-t border-[var(--rule)]">
 390 |             <div className="flex justify-between">
 391 |               <span className="text-[var(--ink-secondary)]">Reserve Units Held (Early Fire)</span>
 392 |               <span className="font-mono tnum text-[var(--fire)] font-semibold">{reserveUnitCount}</span>
 393 |             </div>
 394 |             <input
 395 |               type="range"
 396 |               min={0}
 397 |               max={3}
 398 |               step={1}
 399 |               value={reserveUnitCount}
 400 |               onChange={(e) => setReserveUnitCount(Number(e.target.value))}
 401 |               className="w-full"
 402 |             />
 403 |           </label>
 404 | 
 405 |           <button
 406 |             type="button"
 407 |             disabled={busy}
 408 |             onClick={handleRun}
 409 |             className="w-full py-2.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
 410 |           >
 411 |             {busy ? "Evaluating A/B/C..." : "Re-Run Optimised Comparison with Weights"}
 412 |           </button>
 413 |         </section>
 414 | 
 415 |         <section className="surface p-5 space-y-3">
 416 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)]">Optimisation Maturity Ladder</h2>
 417 |           <div className="space-y-2.5 text-xs">
 418 |             {Object.entries(STRATEGY_METADATA).map(([id, meta]) => (
 419 |               <div key={id} className="p-3 border border-[var(--rule)] bg-[var(--bg-subtle)]">
 420 |                 <div className="flex items-center justify-between">
 421 |                   <span className="font-semibold text-[var(--ink)]">
 422 |                     {meta.level} · {meta.label}
 423 |                   </span>
 424 |                   <span className="font-mono text-[10px] text-[var(--sage-strong)]">IMPLEMENTED</span>
 425 |                 </div>
 426 |                 <p className="text-[var(--ink-muted)] mt-1">{meta.description}</p>
 427 |               </div>
 428 |             ))}
 429 |             <div className="p-3 border border-[var(--rule)] bg-[var(--bg-subtle)]">
 430 |               <div className="flex items-center justify-between">
 431 |                 <span className="font-semibold text-[var(--ink)]">
 432 |                   L4 · Barrier-Free A* Submodular Counterfactual Portfolio (Blackout v4.1)
 433 |                 </span>
 434 |                 <span className="font-mono text-[10px] text-emerald-400">IMPLEMENTED</span>
 435 |               </div>
 436 |               <p className="text-[var(--ink-muted)] mt-1">
 437 |                 Exact 8-neighbor rock-avoiding A* routing + phantom-free counterfactual rollout over 60m feasible horizon for U1–U6.
 438 |               </p>
 439 |             </div>
 440 |           </div>
 441 |         </section>
 442 |       </div>
 443 | 
 444 |       {bench && (
 445 |         <section className="surface p-5 space-y-3">
 446 |           <div className="flex items-center justify-between">
 447 |             <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)]">
 448 |               <Wind className="w-4 h-4 text-[var(--fire)]" />
 449 |               Core Fleet Constraints (resources.csv · U1–U6)
 450 |             </h2>
 451 |             <span className="text-[10px] font-mono text-[var(--ink-muted)]">Generated {bench.generatedAt.slice(0, 19)}Z</span>
 452 |           </div>
 453 |           <div className="overflow-x-auto">
 454 |             <table className="w-full text-xs font-mono">
 455 |               <thead>
 456 |                 <tr className="border-b border-[var(--rule)] text-[var(--ink-muted)] text-left">
 457 |                   <th className="py-1.5 pr-3">Unit</th>
 458 |                   <th className="py-1.5 pr-3">Start Cell</th>
 459 |                   <th className="py-1.5 pr-3">Speed (m/min)</th>
 460 |                   <th className="py-1.5 pr-3">Capacity (cells)</th>
 461 |                   <th className="py-1.5">Cooldown (min)</th>
 462 |                 </tr>
 463 |               </thead>
 464 |               <tbody>
 465 |                 {bench.units.map((u) => (
 466 |                   <tr key={u.unitId} className="border-b border-[var(--rule)]/50">
 467 |                     <td className="py-1.5 pr-3 font-semibold text-[var(--ink)]">{u.unitId}</td>
 468 |                     <td className="py-1.5 pr-3">{u.startCell}</td>
 469 |                     <td className="py-1.5 pr-3">{u.speedMPerMin}</td>
 470 |                     <td className="py-1.5 pr-3">{u.capacityCells}</td>
 471 |                     <td className="py-1.5">{u.cooldownMin}</td>
 472 |                   </tr>
 473 |                 ))}
 474 |               </tbody>
 475 |             </table>
 476 |           </div>
 477 |         </section>
 478 |       )}
 479 |     </div>
 480 |   );
 481 | }
 482 | 
```
