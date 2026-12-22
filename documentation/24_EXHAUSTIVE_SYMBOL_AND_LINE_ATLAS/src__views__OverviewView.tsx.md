# Line-by-Line Atlas: `src/views/OverviewView.tsx`

- **File**: [`src/views/OverviewView.tsx`](../../src/views/OverviewView.tsx)
- **Total Lines**: `373`
- **Imports**: `4` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useMemo } from "react";`
- `L2–L2`: `import { ArrowRight, Play, Satellite, ShieldAlert } from "lucide-react";`
- `L3–L9`: `import {   DomainEvent,   MissionRecord,   ProviderDescriptor,   ScenarioComparisonResult,   SimulationRun, } from "../core/contracts";`
- `L10–L10`: `import { EChartBox } from "../components/EChartBox";`

## Types, Interfaces & Enums
### interface `OverviewViewProps` (`L12–L22`)
- **Body (9 lines)**: `activeRun: SimulationRun \| null;`, `comparison: ScenarioComparisonResult \| null;`, `events: DomainEvent[];`, `missions: MissionRecord[];`, `providers: ProviderDescriptor[];`, `datasetReadiness: string;`, `offlineMode: boolean;`, `dark: boolean;`, `onNavigate: (view: string) => void;`

## Function, Class & Component Breakdown
### export function `OverviewView` (`L24–L34`, 11 lines)
```ts
export function OverviewView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useMemo } from "react";
   2 | import { ArrowRight, Play, Satellite, ShieldAlert } from "lucide-react";
   3 | import {
   4 |   DomainEvent,
   5 |   MissionRecord,
   6 |   ProviderDescriptor,
   7 |   ScenarioComparisonResult,
   8 |   SimulationRun,
   9 | } from "../core/contracts";
  10 | import { EChartBox } from "../components/EChartBox";
  11 | 
  12 | interface OverviewViewProps {
  13 |   activeRun: SimulationRun | null;
  14 |   comparison: ScenarioComparisonResult | null;
  15 |   events: DomainEvent[];
  16 |   missions: MissionRecord[];
  17 |   providers: ProviderDescriptor[];
  18 |   datasetReadiness: string;
  19 |   offlineMode: boolean;
  20 |   dark: boolean;
  21 |   onNavigate: (view: string) => void;
  22 | }
  23 | 
  24 | export function OverviewView({
  25 |   activeRun,
  26 |   comparison,
  27 |   events,
  28 |   missions,
  29 |   providers,
  30 |   datasetReadiness,
  31 |   offlineMode,
  32 |   dark,
  33 |   onNavigate,
  34 | }: OverviewViewProps) {
  35 |   const last = activeRun?.summaries[activeRun.summaries.length - 1];
  36 | 
  37 |   const areaChartOption = useMemo(() => {
  38 |     const sums = activeRun?.summaries ?? [];
  39 |     return {
  40 |       grid: { left: 48, right: 16, top: 48, bottom: 28 },
  41 |       tooltip: { trigger: "axis" },
  42 |       legend: {
  43 |         top: 0,
  44 |         left: "center",
  45 |         textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 },
  46 |       },
  47 |       xAxis: {
  48 |         type: "category",
  49 |         data: sums.map((s) => `${s.simulatedMinutes}m`),
  50 |       },
  51 |       yAxis: {
  52 |         type: "value",
  53 |         name: "ha / cells",
  54 |         nameGap: 10,
  55 |         nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
  56 |       },
  57 |       series: [
  58 |         {
  59 |           name: "Impacted Area (ha)",
  60 |           type: "line",
  61 |           smooth: true,
  62 |           data: sums.map((s) => s.burnedHectares),
  63 |           lineStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", width: 2 },
  64 |           itemStyle: { color: dark ? "#f4f4f0" : "#0a0b0a" },
  65 |           areaStyle: { color: dark ? "rgba(138,162,136,0.12)" : "rgba(74,94,73,0.1)" },
  66 |         },
  67 |         {
  68 |           name: "Active Burning",
  69 |           type: "line",
  70 |           smooth: true,
  71 |           data: sums.map((s) => s.burningCells),
  72 |           lineStyle: { color: dark ? "#f97316" : "#ea580c", width: 2 },
  73 |           itemStyle: { color: dark ? "#f97316" : "#ea580c" },
  74 |         },
  75 |       ],
  76 |     };
  77 |   }, [activeRun, dark]);
  78 | 
  79 |   const compareBarOption = useMemo(() => {
  80 |     if (!comparison) return {};
  81 |     return {
  82 |       grid: { left: 44, right: 16, top: 36, bottom: 28 },
  83 |       tooltip: { trigger: "axis" },
  84 |       xAxis: {
  85 |         type: "category",
  86 |         data: ["A: None", "B: Basic", "C: Opt L3"],
  87 |       },
  88 |       yAxis: { type: "value", name: "ha", nameGap: 10 },
  89 |       series: [
  90 |         {
  91 |           type: "bar",
  92 |           barWidth: 38,
  93 |           data: comparison.runs.map((r, i) => ({
  94 |             value: r.burnedHectares,
  95 |             itemStyle: {
  96 |               color:
  97 |                 i === 0
  98 |                   ? dark
  99 |                     ? "#f97316"
 100 |                     : "#ea580c"
 101 |                   : i === 1
 102 |                     ? dark
 103 |                       ? "#848d82"
 104 |                       : "#656d64"
 105 |                     : dark
 106 |                       ? "#f4f4f0"
 107 |                       : "#0a0b0a",
 108 |             },
 109 |           })),
 110 |         },
 111 |       ],
 112 |     };
 113 |   }, [comparison, dark]);
 114 | 
 115 |   return (
 116 |     <div className="space-y-6">
 117 |       {/* Executive Header */}
 118 |       <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
 119 |         <div>
 120 |           <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 121 |             Mission Overview · 64×64 Grid · 100 m · 10 min Intervals
 122 |           </p>
 123 |           <h1 className="text-2xl font-bold font-display text-[var(--ink)] mt-1">
 124 |             {activeRun?.scenarioName ?? "Wildfire Containment Console"}
 125 |           </h1>
 126 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 127 |             Run <span className="font-mono text-[var(--ink)]">{activeRun?.runId ?? "—"}</span>
 128 |             {" · "}Readiness{" "}
 129 |             <span className="font-mono text-[var(--ink)]">{datasetReadiness}</span>
 130 |             {" · "}Runtime: {offlineMode ? "Offline Local Only" : "Local+Cloud"}
 131 |           </p>
 132 |         </div>
 133 | 
 134 |         <div className="flex flex-wrap items-center gap-2 shrink-0">
 135 |           <button
 136 |             type="button"
 137 |             onClick={() => onNavigate("earth")}
 138 |             className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
 139 |           >
 140 |             <Satellite className="w-3.5 h-3.5" />
 141 |             Earth Intel &amp; Dispatch
 142 |           </button>
 143 |           <button
 144 |             type="button"
 145 |             onClick={() => onNavigate("scenarios")}
 146 |             className="px-3.5 py-2 rounded-full text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] whitespace-nowrap cursor-pointer"
 147 |           >
 148 |             New Scenario
 149 |           </button>
 150 |           <button
 151 |             type="button"
 152 |             onClick={() => onNavigate("map")}
 153 |             className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
 154 |           >
 155 |             <Play className="w-3.5 h-3.5" />
 156 |             Open Command Map
 157 |           </button>
 158 |         </div>
 159 |       </div>
 160 | 
 161 |       <div className="flex items-start gap-3 px-4 py-3 surface-terrain text-xs text-[var(--ink-secondary)]">
 162 |         <Satellite className="w-4 h-4 shrink-0 mt-0.5 text-[var(--sage-strong)]" />
 163 |         <p>
 164 |           Authoritative dataset active (<span className="font-mono text-[var(--ink)]">{activeRun?.datasetVersionId ?? "REAL-NILGIRIS-2026"}</span>): real terrain, roads, water &amp; assets ingested from storage/datasets. All spread physics &amp; A/B/C optimisation metrics are computed deterministically.
 165 |         </p>
 166 |       </div>
 167 | 
 168 |       {/* Primary KPI Strip */}
 169 |       <div className="grid grid-cols-2 lg:grid-cols-5 rounded-[18px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
 170 |         <div className="p-4">
 171 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 172 |             Impacted Area
 173 |           </p>
 174 |           <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 175 |             {last?.burnedHectares ?? 0}
 176 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
 177 |           </p>
 178 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 179 |             {last?.burnedCells ?? 0} / 4,096 cells
 180 |           </p>
 181 |         </div>
 182 |         <div className="p-4">
 183 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 184 |             Burn Reduction (C vs A)
 185 |           </p>
 186 |           <p className="text-2xl font-bold font-display tnum text-[var(--sage-strong)] mt-1">
 187 |             {comparison?.optimisedBurnReductionPct !== null &&
 188 |             comparison?.optimisedBurnReductionPct !== undefined
 189 |               ? `${comparison.optimisedBurnReductionPct}%`
 190 |               : "N/A"}
 191 |           </p>
 192 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 193 |             {comparison
 194 |               ? `${comparison.baselineBurnedHa} ha → ${comparison.runs[2]?.burnedHectares} ha`
 195 |               : "Run comparison"}
 196 |           </p>
 197 |         </div>
 198 |         <div className="p-4">
 199 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 200 |             Peak Intensity
 201 |           </p>
 202 |           <p className="text-2xl font-bold font-display tnum text-[var(--fire)] mt-1">
 203 |             {activeRun?.metrics?.peakIntensityKwM ?? last?.peakIntensityKwM ?? 0}
 204 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">kW/m</span>
 205 |           </p>
 206 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 207 |             End: {last?.peakIntensityKwM ?? 0} kW/m · {last?.activeFireFrontCells ?? 0} active
 208 |           </p>
 209 |         </div>
 210 |         <div className="p-4">
 211 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 212 |             Unit Travel
 213 |           </p>
 214 |           <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 215 |             {last ? (last.totalTravelM / 1000).toFixed(2) : "0.00"}
 216 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">km</span>
 217 |           </p>
 218 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 219 |             {last?.resourceConsumed ?? 0} capacity used
 220 |           </p>
 221 |         </div>
 222 |         <div className="p-4 col-span-2 lg:col-span-1">
 223 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 224 |             Horizon
 225 |           </p>
 226 |           <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 227 |             {last?.simulatedMinutes ?? 0}
 228 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">min</span>
 229 |           </p>
 230 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
 231 |             Tick {last?.tick ?? 0} · Seed {activeRun?.randomSeed ?? "—"}
 232 |           </p>
 233 |         </div>
 234 |       </div>
 235 | 
 236 |       {/* Main Analytics Split */}
 237 |       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
 238 |         <section className="lg:col-span-2 surface p-4">
 239 |           <div className="flex items-center justify-between mb-2">
 240 |             <div>
 241 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 242 |                 Fire Progression Curve
 243 |               </h2>
 244 |               <p className="text-[11px] text-[var(--ink-muted)]">
 245 |                 Persisted 10-minute snapshots for {activeRun?.runId}
 246 |               </p>
 247 |             </div>
 248 |             <button
 249 |               type="button"
 250 |               onClick={() => onNavigate("map")}
 251 |               className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
 252 |             >
 253 |               Inspect Grid <ArrowRight className="w-3 h-3" />
 254 |             </button>
 255 |           </div>
 256 |           <EChartBox option={areaChartOption} height={240} dark={dark} />
 257 |         </section>
 258 | 
 259 |         <section className="surface p-4">
 260 |           <div className="flex items-center justify-between mb-2">
 261 |             <div>
 262 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 263 |                 A / B / C Burned Area
 264 |               </h2>
 265 |               <p className="text-[11px] text-[var(--ink-muted)]">
 266 |                 Identical seed {comparison?.randomSeed ?? "—"}
 267 |               </p>
 268 |             </div>
 269 |             <button
 270 |               type="button"
 271 |               onClick={() => onNavigate("comparisons")}
 272 |               className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
 273 |             >
 274 |               Details <ArrowRight className="w-3 h-3" />
 275 |             </button>
 276 |           </div>
 277 |           <EChartBox option={compareBarOption} height={240} dark={dark} />
 278 |         </section>
 279 |       </div>
 280 | 
 281 |       {/* Bottom Split: Provider Readiness + Recent Events */}
 282 |       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 283 |         <section className="surface p-4">
 284 |           <div className="flex items-center justify-between mb-3">
 285 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 286 |               Provider Readiness
 287 |             </h2>
 288 |             <button
 289 |               type="button"
 290 |               onClick={() => onNavigate("providers")}
 291 |               className="text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors cursor-pointer"
 292 |             >
 293 |               Open Router
 294 |             </button>
 295 |           </div>
 296 |           <div className="overflow-x-auto">
 297 |             <table className="w-full text-xs">
 298 |               <thead>
 299 |                 <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 300 |                   <th className="py-2 font-medium">Provider</th>
 301 |                   <th className="py-2 font-medium">Model</th>
 302 |                   <th className="py-2 font-medium text-right">Status</th>
 303 |                 </tr>
 304 |               </thead>
 305 |               <tbody className="divide-y divide-[var(--rule)]">
 306 |                 {providers.map((p) => (
 307 |                   <tr key={p.providerId}>
 308 |                     <td className="py-2 font-medium text-[var(--ink)]">{p.name}</td>
 309 |                     <td className="py-2 font-mono text-[11px] text-[var(--ink-muted)]">
 310 |                       {p.defaultModel}
 311 |                     </td>
 312 |                     <td className="py-2 text-right font-mono text-[10px]">
 313 |                       <span
 314 |                         className={`px-2 py-0.5 rounded-full border ${
 315 |                           p.health === "HEALTHY" || p.health === "LOCAL_READY"
 316 |                             ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 317 |                             : p.health === "OFFLINE"
 318 |                               ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
 319 |                               : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 320 |                         }`}
 321 |                       >
 322 |                         {p.health}
 323 |                       </span>
 324 |                     </td>
 325 |                   </tr>
 326 |                 ))}
 327 |               </tbody>
 328 |             </table>
 329 |           </div>
 330 |         </section>
 331 | 
 332 |         <section className="surface p-4">
 333 |           <div className="flex items-center justify-between mb-3">
 334 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 335 |               Recent Missions &amp; Events
 336 |             </h2>
 337 |             <span className="text-[11px] font-mono text-[var(--ink-muted)]">
 338 |               {missions.length} mission(s)
 339 |             </span>
 340 |           </div>
 341 |           <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
 342 |             {events.slice(0, 8).map((ev) => (
 343 |               <div
 344 |                 key={ev.eventId}
 345 |                 className="flex items-start justify-between gap-3 border-b border-[var(--rule)] pb-2 text-xs last:border-b-0"
 346 |               >
 347 |                 <div className="min-w-0">
 348 |                   <p
 349 |                     className={`font-mono text-[11px] truncate ${
 350 |                       ev.eventType === "fire.region.risk_changed"
 351 |                         ? "text-[var(--fire)] font-semibold"
 352 |                         : "text-[var(--ink)]"
 353 |                     }`}
 354 |                   >
 355 |                     {ev.eventType}
 356 |                   </p>
 357 |                   <p className="text-[11px] text-[var(--ink-muted)] truncate">
 358 |                     {ev.sourceService} · seq {ev.sequenceNo}
 359 |                     {ev.runId ? ` · ${ev.runId}` : ""}
 360 |                   </p>
 361 |                 </div>
 362 |                 <span className="text-[10px] font-mono tnum text-[var(--ink-muted)] shrink-0">
 363 |                   {new Date(ev.occurredAt).toLocaleTimeString()}
 364 |                 </span>
 365 |               </div>
 366 |             ))}
 367 |           </div>
 368 |         </section>
 369 |       </div>
 370 |     </div>
 371 |   );
 372 | }
 373 | 
```
