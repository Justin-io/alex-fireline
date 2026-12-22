# Line-by-Line Atlas: `src/views/ComparisonsView.tsx`

- **File**: [`src/views/ComparisonsView.tsx`](../../src/views/ComparisonsView.tsx)
- **Total Lines**: `306`
- **Imports**: `4` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useMemo, useState } from "react";`
- `L2–L2`: `import { PlayCircle } from "lucide-react";`
- `L3–L3`: `import { ScenarioComparisonResult, SimulationRun, WindShiftComparisonResult } from "../core/contracts";`
- `L4–L4`: `import { EChartBox } from "../components/EChartBox";`

## Types, Interfaces & Enums
### interface `ComparisonsViewProps` (`L6–L13`)
- **Body (6 lines)**: `comparisons: ScenarioComparisonResult[];`, `runs: SimulationRun[];`, `dark: boolean;`, `onRunNewComparison: () => Promise<void>;`, `onSelectRun: (runId: string) => void;`, `windShiftComparison?: WindShiftComparisonResult \| null;`

## Function, Class & Component Breakdown
### export function `ComparisonsView` (`L15–L22`, 8 lines)
```ts
export function ComparisonsView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useMemo, useState } from "react";
   2 | import { PlayCircle } from "lucide-react";
   3 | import { ScenarioComparisonResult, SimulationRun, WindShiftComparisonResult } from "../core/contracts";
   4 | import { EChartBox } from "../components/EChartBox";
   5 | 
   6 | interface ComparisonsViewProps {
   7 |   comparisons: ScenarioComparisonResult[];
   8 |   runs: SimulationRun[];
   9 |   dark: boolean;
  10 |   onRunNewComparison: () => Promise<void>;
  11 |   onSelectRun: (runId: string) => void;
  12 |   windShiftComparison?: WindShiftComparisonResult | null;
  13 | }
  14 | 
  15 | export function ComparisonsView({
  16 |   comparisons,
  17 |   runs,
  18 |   dark,
  19 |   onRunNewComparison,
  20 |   onSelectRun,
  21 |   windShiftComparison = null,
  22 | }: ComparisonsViewProps) {
  23 |   const [selectedIdx, setSelectedIdx] = useState(0);
  24 |   const [running, setRunning] = useState(false);
  25 |   const cmp = comparisons[selectedIdx] ?? comparisons[0];
  26 | 
  27 |   const handleRerun = async () => {
  28 |     setRunning(true);
  29 |     try {
  30 |       await onRunNewComparison();
  31 |       setSelectedIdx(0);
  32 |     } finally {
  33 |       setRunning(false);
  34 |     }
  35 |   };
  36 | 
  37 |   const burnedBarOption = useMemo(() => {
  38 |     if (!cmp) return {};
  39 |     return {
  40 |       grid: { left: 48, right: 16, top: 48, bottom: 32 },
  41 |       tooltip: { trigger: "axis" },
  42 |       legend: { top: 0, left: "center", textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
  43 |       xAxis: { type: "category", data: ["A: None", "B: Basic", "C: Opt L3"] },
  44 |       yAxis: {
  45 |         type: "value",
  46 |         name: "value",
  47 |         nameGap: 10,
  48 |         nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
  49 |       },
  50 |       series: [
  51 |         {
  52 |           name: "Burned Hectares",
  53 |           type: "bar",
  54 |           data: cmp.runs.map((r) => r.burnedHectares),
  55 |           itemStyle: { color: dark ? "#f97316" : "#ea580c" },
  56 |         },
  57 |         {
  58 |           name: "Asset Exposure (×10)",
  59 |           type: "bar",
  60 |           data: cmp.runs.map((r) => Math.round(r.assetExposureScore * 100) / 10),
  61 |           itemStyle: { color: dark ? "#848d82" : "#656d64" },
  62 |         },
  63 |         {
  64 |           name: "Resource Used",
  65 |           type: "bar",
  66 |           data: cmp.runs.map((r) => r.totalResourceConsumed),
  67 |           itemStyle: { color: dark ? "#f4f4f0" : "#0a0b0a" },
  68 |         },
  69 |       ],
  70 |     };
  71 |   }, [cmp, dark]);
  72 | 
  73 |   const curvesOption = useMemo(() => {
  74 |     if (!cmp) return {};
  75 |     const matched = cmp.runs
  76 |       .map((m) => runs.find((r) => r.runId === m.runId))
  77 |       .filter((r): r is SimulationRun => Boolean(r));
  78 |     if (matched.length === 0) return {};
  79 |     const labels = matched[0].summaries.map((s) => `${s.simulatedMinutes}m`);
  80 |     const colors = [dark ? "#f97316" : "#ea580c", dark ? "#8aa288" : "#4a5e49", dark ? "#f4f4f0" : "#0a0b0a"];
  81 |     const names = ["Scenario A (None)", "Scenario B (Basic)", "Scenario C (Opt L3)"];
  82 |     return {
  83 |       grid: { left: 48, right: 16, top: 48, bottom: 32 },
  84 |       tooltip: { trigger: "axis" },
  85 |       legend: { top: 0, left: "center", textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
  86 |       xAxis: { type: "category", data: labels },
  87 |       yAxis: {
  88 |         type: "value",
  89 |         name: "ha",
  90 |         nameGap: 10,
  91 |         nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
  92 |       },
  93 |       series: matched.map((r, i) => ({
  94 |         name: names[i] ?? r.strategyId,
  95 |         type: "line",
  96 |         smooth: true,
  97 |         data: r.summaries.map((s) => s.burnedHectares),
  98 |         lineStyle: { color: colors[i] ?? "#64748b", width: 2.2 },
  99 |         itemStyle: { color: colors[i] ?? "#64748b" },
 100 |       })),
 101 |     };
 102 |   }, [cmp, runs, dark]);
 103 | 
 104 |   if (!cmp) {
 105 |     return (
 106 |       <div className="p-8 text-center surface">
 107 |         <p className="text-sm text-[var(--ink-muted)]">No scenario comparisons recorded yet.</p>
 108 |         <button
 109 |           type="button"
 110 |           onClick={handleRerun}
 111 |           className="mt-3 px-4 py-2 text-xs font-medium bg-[var(--fire)] text-white cursor-pointer"
 112 |         >
 113 |           Run Fair A/B/C Comparison
 114 |         </button>
 115 |       </div>
 116 |     );
 117 |   }
 118 | 
 119 |   return (
 120 |     <div className="space-y-6">
 121 |       <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
 122 |         <div>
 123 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">
 124 |             Fair Scenario Comparison
 125 |           </h1>
 126 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 127 |             {cmp.comparisonId} · Dataset <span className="font-mono text-[var(--ink)]">{cmp.datasetVersionId}</span> · Seed{" "}
 128 |             <span className="font-mono text-[var(--ink)]">{cmp.randomSeed}</span>
 129 |           </p>
 130 |         </div>
 131 |         <div className="flex items-center gap-2">
 132 |           {comparisons.length > 1 && (
 133 |             <select
 134 |               value={selectedIdx}
 135 |               onChange={(e) => setSelectedIdx(Number(e.target.value))}
 136 |               className="px-2.5 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)]"
 137 |             >
 138 |               {comparisons.map((c, idx) => (
 139 |                 <option key={c.comparisonId} value={idx}>
 140 |                   {c.comparisonId} (seed {c.randomSeed})
 141 |                 </option>
 142 |               ))}
 143 |             </select>
 144 |           )}
 145 |           <button
 146 |             type="button"
 147 |             disabled={running}
 148 |             onClick={handleRerun}
 149 |             className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
 150 |           >
 151 |             <PlayCircle className="w-3.5 h-3.5" />
 152 |             {running ? "Running A/B/C..." : "Re-Run Fair A/B/C"}
 153 |           </button>
 154 |         </div>
 155 |       </div>
 156 | 
 157 |       <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--rule)]">
 158 |         <div className="p-4">
 159 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 160 |             Baseline A Burned Area
 161 |           </p>
 162 |           <p className="text-2xl font-display font-bold tnum text-[var(--fire)] mt-1">
 163 |             {cmp.baselineBurnedHa} ha
 164 |           </p>
 165 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 166 |             No suppression intervention (L0)
 167 |           </p>
 168 |         </div>
 169 |         <div className="p-4">
 170 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 171 |             Basic Dispatch B vs A
 172 |           </p>
 173 |           <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
 174 |             {cmp.basicBurnReductionPct !== null ? `${cmp.basicBurnReductionPct}%` : "N/A"}
 175 |           </p>
 176 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 177 |             {cmp.runs[1]?.burnedHectares} ha final impacted
 178 |           </p>
 179 |         </div>
 180 |         <div className="p-4">
 181 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 182 |             Optimised L3 C vs A
 183 |           </p>
 184 |           <p className="text-2xl font-display font-bold tnum text-[var(--sage-strong)] mt-1">
 185 |             {cmp.optimisedBurnReductionPct !== null ? `${cmp.optimisedBurnReductionPct}%` : "N/A"}
 186 |           </p>
 187 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 188 |             {cmp.runs[2]?.burnedHectares} ha final · {cmp.optimisedVsBasicReductionPct ?? "N/A"}% vs B
 189 |           </p>
 190 |         </div>
 191 |       </div>
 192 | 
 193 |       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 194 |         <section className="surface p-4">
 195 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
 196 |             Burned Area Trajectory (A vs B vs C)
 197 |           </h2>
 198 |           <EChartBox option={curvesOption} height={260} dark={dark} />
 199 |         </section>
 200 |         <section className="surface p-4">
 201 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
 202 |             Raw Metric Trade-Offs
 203 |           </h2>
 204 |           <EChartBox option={burnedBarOption} height={260} dark={dark} />
 205 |         </section>
 206 |       </div>
 207 | 
 208 |       <section className="surface p-4 overflow-x-auto">
 209 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 210 |           Persisted Raw Metrics
 211 |         </h2>
 212 |         <table className="w-full text-xs font-mono tnum">
 213 |           <thead>
 214 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
 215 |               <th className="py-2 font-medium">Run / Strategy</th>
 216 |               <th className="py-2 font-medium text-right">Burned (ha)</th>
 217 |               <th className="py-2 font-medium text-right">Contained</th>
 218 |               <th className="py-2 font-medium text-right">Resources</th>
 219 |               <th className="py-2 font-medium text-right">Travel (m)</th>
 220 |               <th className="py-2 font-medium text-right">Utilisation</th>
 221 |               <th className="py-2 font-medium text-right">Asset Exp.</th>
 222 |               <th className="py-2 font-medium text-right">Objective J</th>
 223 |               <th className="py-2 font-medium text-right">Runtime (ms)</th>
 224 |             </tr>
 225 |           </thead>
 226 |           <tbody className="divide-y divide-[var(--rule)]">
 227 |             {cmp.runs.map((m) => (
 228 |               <tr key={m.runId} className="hover:bg-[var(--bg-subtle)] transition-colors">
 229 |                 <td className="py-2.5 font-sans">
 230 |                   <button
 231 |                     type="button"
 232 |                     onClick={() => onSelectRun(m.runId)}
 233 |                     className="text-left text-[var(--fire)] hover:underline font-medium cursor-pointer"
 234 |                   >
 235 |                     {m.strategyId}
 236 |                   </button>
 237 |                   <div className="text-[10px] font-mono text-[var(--ink-muted)]">{m.runId}</div>
 238 |                 </td>
 239 |                 <td className="py-2.5 text-right">{m.burnedHectares}</td>
 240 |                 <td className="py-2.5 text-right">{m.contained ? `Yes (${m.containmentTimeMin}m)` : "Active"}</td>
 241 |                 <td className="py-2.5 text-right">{m.totalResourceConsumed}</td>
 242 |                 <td className="py-2.5 text-right">{Math.round(m.totalTravelDistanceM)}</td>
 243 |                 <td className="py-2.5 text-right">{m.unitUtilisationPct}%</td>
 244 |                 <td className="py-2.5 text-right">{m.assetExposureScore}</td>
 245 |                 <td className="py-2.5 text-right font-semibold">{m.objectiveScoreJ}</td>
 246 |                 <td className="py-2.5 text-right">{m.wallClockRuntimeMs}</td>
 247 |               </tr>
 248 |             ))}
 249 |           </tbody>
 250 |         </table>
 251 |         <p className="mt-3 text-[11px] text-[var(--ink-muted)]">{cmp.methodologyNote}</p>
 252 |       </section>
 253 | 
 254 |       {windShiftComparison && (
 255 |         <section className="surface p-4 space-y-3 border-l-2 border-l-[var(--fire)]">
 256 |           <div className="flex flex-wrap items-center justify-between gap-2">
 257 |             <div>
 258 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 259 |                 Mission 01 Checkpoint Fork — Original Static vs Dynamic Adapted
 260 |               </h2>
 261 |               <p className="text-[11px] font-mono text-[var(--ink-muted)]">
 262 |                 {windShiftComparison.comparisonId} · Forked @ T+{windShiftComparison.checkpointMinutes}m (tick{" "}
 263 |                 {windShiftComparison.checkpointTick}) · Hash {windShiftComparison.checkpointHash.slice(0, 10)}
 264 |               </p>
 265 |             </div>
 266 |             <span className="text-[11px] font-mono text-[var(--sage-strong)]">
 267 |               {windShiftComparison.fairnessVerified ? "FAIRNESS VERIFIED" : "CHECK INVARIANTS"}
 268 |             </span>
 269 |           </div>
 270 |           <div className="overflow-x-auto">
 271 |             <table className="w-full text-xs font-mono tnum">
 272 |               <thead>
 273 |                 <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
 274 |                   <th className="py-2 font-medium">Branch</th>
 275 |                   <th className="py-2 font-medium text-right">+Δ Burned (ha)</th>
 276 |                   <th className="py-2 font-medium text-right">Replan (ms)</th>
 277 |                   <th className="py-2 font-medium text-right">Δ Resource</th>
 278 |                   <th className="py-2 font-medium text-right">Δ Travel (m)</th>
 279 |                   <th className="py-2 font-medium text-right">Util %</th>
 280 |                   <th className="py-2 font-medium text-right">Front Cov</th>
 281 |                   <th className="py-2 font-medium text-right">Obj J</th>
 282 |                 </tr>
 283 |               </thead>
 284 |               <tbody className="divide-y divide-[var(--rule)]">
 285 |                 {[windShiftComparison.baselineBranch, windShiftComparison.adaptiveBranch].map((b) => (
 286 |                   <tr key={b.branchId}>
 287 |                     <td className="py-2 font-sans font-medium text-[var(--ink)]">{b.label}</td>
 288 |                     <td className="py-2 text-right">{b.metrics.additionalBurnedHectares}</td>
 289 |                     <td className="py-2 text-right">{b.metrics.replanningLatencyMs}</td>
 290 |                     <td className="py-2 text-right">{b.metrics.resourceConsumptionDelta}</td>
 291 |                     <td className="py-2 text-right">{Math.round(b.metrics.totalAdditionalTravelM)}</td>
 292 |                     <td className="py-2 text-right">{b.metrics.unitUtilisationPct}%</td>
 293 |                     <td className="py-2 text-right">{b.metrics.frontCoveragePct}%</td>
 294 |                     <td className="py-2 text-right font-semibold">{b.metrics.objectiveScoreJ}</td>
 295 |                   </tr>
 296 |                 ))}
 297 |               </tbody>
 298 |             </table>
 299 |           </div>
 300 |           <p className="text-[11px] text-[var(--ink-muted)]">{windShiftComparison.methodologyNote}</p>
 301 |         </section>
 302 |       )}
 303 |     </div>
 304 |   );
 305 | }
 306 | 
```
