# Line-by-Line Atlas: `src/views/EarthIntelView.tsx`

- **File**: [`src/views/EarthIntelView.tsx`](../../src/views/EarthIntelView.tsx)
- **Total Lines**: `1201`
- **Imports**: `8` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useState } from "react";`
- `L2–L14`: `import {   Check,   Copy,   Radio,   RefreshCw,   Route,   Satellite,   ShieldAlert,   Sliders,   Volume2,   VolumeX,   Zap, } from "lucide-react`
- `L15–L15`: `import { DatasetVersion, GridCoord, SimulationRun } from "../core/contracts";`
- `L16–L22`: `import {   api,   type EarthIntelBundle,   type ProactiveIntelligenceReport,   type TriggerHistoryItem,   type TriggerPolicyConfig, } from "../li`
- `L23–L23`: `import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";`
- `L24–L24`: `import { RealGeoMap } from "../components/RealGeoMap";`
- `L25–L25`: `import { EChartBox } from "../components/EChartBox";`
- `L26–L26`: `import { ToggleSwitch } from "../components/ToggleSwitch";`

## Types, Interfaces & Enums
### interface `EarthIntelViewProps` (`L28–L38`)
- **Body (9 lines)**: `dataset: DatasetVersion;`, `run: SimulationRun;`, `riskLayer: number[];`, `dark: boolean;`, `offlineMode?: boolean;`, `autoDispatch: boolean;`, `onToggleAutoDispatch: (v: boolean) => void;`, `onDispatchCreated: () => void;`, `onIngestRealLocation?: (lat: number, lng: number) => Promise`

## Function, Class & Component Breakdown
### export function `EarthIntelView` (`L40–L50`, 11 lines)
```ts
export function EarthIntelView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useState } from "react";
   2 | import {
   3 |   Check,
   4 |   Copy,
   5 |   Radio,
   6 |   RefreshCw,
   7 |   Route,
   8 |   Satellite,
   9 |   ShieldAlert,
  10 |   Sliders,
  11 |   Volume2,
  12 |   VolumeX,
  13 |   Zap,
  14 | } from "lucide-react";
  15 | import { DatasetVersion, GridCoord, SimulationRun } from "../core/contracts";
  16 | import {
  17 |   api,
  18 |   type EarthIntelBundle,
  19 |   type ProactiveIntelligenceReport,
  20 |   type TriggerHistoryItem,
  21 |   type TriggerPolicyConfig,
  22 | } from "../lib/api";
  23 | import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";
  24 | import { RealGeoMap } from "../components/RealGeoMap";
  25 | import { EChartBox } from "../components/EChartBox";
  26 | import { ToggleSwitch } from "../components/ToggleSwitch";
  27 | 
  28 | interface EarthIntelViewProps {
  29 |   dataset: DatasetVersion;
  30 |   run: SimulationRun;
  31 |   riskLayer: number[];
  32 |   dark: boolean;
  33 |   offlineMode?: boolean;
  34 |   autoDispatch: boolean;
  35 |   onToggleAutoDispatch: (v: boolean) => void;
  36 |   onDispatchCreated: () => void;
  37 |   onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
  38 | }
  39 | 
  40 | export function EarthIntelView({
  41 |   dataset,
  42 |   run,
  43 |   riskLayer,
  44 |   dark,
  45 |   offlineMode = false,
  46 |   autoDispatch,
  47 |   onToggleAutoDispatch,
  48 |   onDispatchCreated,
  49 |   onIngestRealLocation,
  50 | }: EarthIntelViewProps) {
  51 |   const [bundle, setBundle] = useState<EarthIntelBundle | null>(null);
  52 |   const [loading, setLoading] = useState(false);
  53 |   const [dispatching, setDispatching] = useState(false);
  54 |   const [tickIdx, setTickIdx] = useState<number>(Math.max(0, run.snapshots.length - 1));
  55 |   const [mapLayer, setMapLayer] = useState<BaseLayerType>("dnbr");
  56 |   const [mapMode, setMapMode] = useState<"real" | "grid">("real");
  57 |   const [showCorridors, setShowCorridors] = useState(true);
  58 |   const [showFireState, setShowFireState] = useState(true);
  59 |   const [showAssets, setShowAssets] = useState(true);
  60 |   const [selectedCell, setSelectedCell] = useState<GridCoord | null>(null);
  61 |   const [copied, setCopied] = useState(false);
  62 |   const [speaking, setSpeaking] = useState(false);
  63 |   const [lastStatusMsg, setLastStatusMsg] = useState<string | null>(null);
  64 |   const [triggerPolicy, setTriggerPolicy] = useState<TriggerPolicyConfig | null>(null);
  65 |   const [triggerHistory, setTriggerHistory] = useState<TriggerHistoryItem[]>([]);
  66 |   const [evaluatingTriggers, setEvaluatingTriggers] = useState(false);
  67 |   const [showPolicyEditor, setShowPolicyEditor] = useState(false);
  68 |   const [proactiveOverride, setProactiveOverride] = useState<ProactiveIntelligenceReport | null>(null);
  69 | 
  70 |   useEffect(() => {
  71 |     setTickIdx(Math.max(0, run.snapshots.length - 1));
  72 |     setProactiveOverride(null);
  73 |   }, [run.runId, run.snapshots.length]);
  74 | 
  75 |   useEffect(() => {
  76 |     api
  77 |       .getProactiveConfig()
  78 |       .then((res) => {
  79 |         setTriggerPolicy(res.policy);
  80 |         setTriggerHistory(res.history ?? []);
  81 |       })
  82 |       .catch(() => {
  83 |         // Non-fatal
  84 |       });
  85 |   }, []);
  86 | 
  87 |   const loadBundle = async (tick: number) => {
  88 |     setLoading(true);
  89 |     try {
  90 |       const res = await api.getEarthIntel(run.runId, tick);
  91 |       setBundle(res);
  92 |       setProactiveOverride(null);
  93 |     } catch (err) {
  94 |       setLastStatusMsg(err instanceof Error ? err.message : "Failed to load Earth intelligence");
  95 |     } finally {
  96 |       setLoading(false);
  97 |     }
  98 |   };
  99 | 
 100 |   useEffect(() => {
 101 |     void loadBundle(tickIdx);
 102 |     // eslint-disable-next-line react-hooks/exhaustive-deps
 103 |   }, [run.runId, tickIdx]);
 104 | 
 105 |   const handleEvaluateTriggers = async () => {
 106 |     setEvaluatingTriggers(true);
 107 |     setLastStatusMsg(null);
 108 |     try {
 109 |       const res = await api.evaluateProactiveTriggers(run.runId, tickIdx);
 110 |       setProactiveOverride(res.report);
 111 |       setTriggerHistory(res.history);
 112 |       setLastStatusMsg(
 113 |         `Triggers evaluated: Threat ${res.report.behavior.threatScore}/100 (${res.report.behavior.threatLevel}) · ${res.report.firedCount}/8 fired (${res.report.criticalCount} CRITICAL)${
 114 |           res.escalationMissionId ? ` · Auto-mission ${res.escalationMissionId}` : ""
 115 |         }`,
 116 |       );
 117 |       onDispatchCreated();
 118 |     } catch (err) {
 119 |       setLastStatusMsg(err instanceof Error ? err.message : "Trigger evaluation failed");
 120 |     } finally {
 121 |       setEvaluatingTriggers(false);
 122 |     }
 123 |   };
 124 | 
 125 |   const handleSavePolicy = async (patch: Partial<TriggerPolicyConfig>) => {
 126 |     try {
 127 |       const res = await api.updateProactiveConfig(patch);
 128 |       setTriggerPolicy(res.policy);
 129 |       await handleEvaluateTriggers();
 130 |     } catch (err) {
 131 |       setLastStatusMsg(err instanceof Error ? err.message : "Failed to update trigger policy");
 132 |     }
 133 |   };
 134 | 
 135 |   const plan = bundle?.dispatchPlan ?? null;
 136 |   const intel = proactiveOverride ?? bundle?.proactiveIntel ?? null;
 137 |   const snap = run.snapshots[Math.min(tickIdx, run.snapshots.length - 1)] ?? run.latestSnapshot;
 138 | 
 139 |   const dnbrChartOption = useMemo(() => {
 140 |     if (!plan) return {};
 141 |     const vals = [
 142 |       plan.dnbrBreakdownHa.LOW,
 143 |       plan.dnbrBreakdownHa.MODERATE_LOW,
 144 |       plan.dnbrBreakdownHa.MODERATE_HIGH,
 145 |       plan.dnbrBreakdownHa.HIGH,
 146 |     ];
 147 |     return {
 148 |       grid: { top: 24, right: 16, bottom: 28, left: 44 },
 149 |       tooltip: { trigger: "axis" },
 150 |       xAxis: {
 151 |         type: "category",
 152 |         data: ["Low\n0.10–0.27", "Mod-Low\n0.27–0.44", "Mod-High\n0.44–0.66", "High\n>0.66"],
 153 |         axisLabel: { fontSize: 10, color: dark ? "#848d82" : "#565f55", interval: 0 },
 154 |       },
 155 |       yAxis: {
 156 |         type: "value",
 157 |         name: "ha",
 158 |         nameGap: 8,
 159 |         nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
 160 |       },
 161 |       series: [
 162 |         {
 163 |           type: "bar",
 164 |           barWidth: "46%",
 165 |           data: [
 166 |             { value: vals[0], itemStyle: { color: dark ? "#6e7e6a" : "#7a8c76" } },
 167 |             { value: vals[1], itemStyle: { color: dark ? "#a68c72" : "#9c8064" } },
 168 |             { value: vals[2], itemStyle: { color: "#d4682a" } },
 169 |             { value: vals[3], itemStyle: { color: dark ? "#f97316" : "#ea580c" } },
 170 |           ],
 171 |         },
 172 |       ],
 173 |     };
 174 |   }, [plan, dark]);
 175 | 
 176 |   const handleTriggerDispatch = async () => {
 177 |     setDispatching(true);
 178 |     setLastStatusMsg(null);
 179 |     try {
 180 |       const updated = await api.triggerProactiveDispatch(run.runId, tickIdx, false);
 181 |       setBundle((prev) => (prev ? { ...prev, dispatchPlan: updated } : prev));
 182 |       setLastStatusMsg(
 183 |         `Dispatch brief recorded: ${updated.nwcgClass} · ${updated.totalPersonnel} personnel · Primary: ${updated.corridors[0]?.label ?? "None"}`,
 184 |       );
 185 |       onDispatchCreated();
 186 |     } catch (err) {
 187 |       setLastStatusMsg(err instanceof Error ? err.message : "Dispatch failed");
 188 |     } finally {
 189 |       setDispatching(false);
 190 |     }
 191 |   };
 192 | 
 193 |   const handleCopyCallout = async () => {
 194 |     if (!plan) return;
 195 |     try {
 196 |       await navigator.clipboard.writeText(plan.calloutOrderText);
 197 |       setCopied(true);
 198 |       setTimeout(() => setCopied(false), 2000);
 199 |     } catch {
 200 |       setLastStatusMsg("Clipboard permission unavailable");
 201 |     }
 202 |   };
 203 | 
 204 |   const toggleSpeakBrief = () => {
 205 |     if (typeof window === "undefined" || !("speechSynthesis" in window) || !plan) return;
 206 |     if (speaking) {
 207 |       window.speechSynthesis.cancel();
 208 |       setSpeaking(false);
 209 |       return;
 210 |     }
 211 |     window.speechSynthesis.cancel();
 212 |     const topRoute = plan.corridors[0];
 213 |     const spoken = `Fireline autonomous dispatch brief for ${plan.runId}. Intensity class ${plan.nwcgClass}. ${plan.affectedAreaHa} hectares affected, ${plan.potentially120mHa} hectares potentially affected within 120 minutes. Peak intensity ${plan.peakIntensityKwM} kilowatts per meter. Byram flame length ${plan.byramFlameLengthM} meters. Butler Cohen safety zone radius ${plan.butlerCohenSsdM} meters. Primary clear route is ${topRoute?.label ?? "unavailable"}, ETA ${topRoute?.etaMinutes ?? 0} minutes. Requesting ${plan.totalPersonnel} personnel. Decision-support model output only.`;
 214 |     const utter = new SpeechSynthesisUtterance(spoken);
 215 |     utter.rate = 1.02;
 216 |     utter.onend = () => setSpeaking(false);
 217 |     utter.onerror = () => setSpeaking(false);
 218 |     setSpeaking(true);
 219 |     window.speechSynthesis.speak(utter);
 220 |   };
 221 | 
 222 |   const lineProdTotal = plan
 223 |     ? plan.resources.reduce((acc, r) => acc + r.lineProdRateMPerHr, 0)
 224 |     : 0;
 225 |   const lineProdCoveragePct =
 226 |     plan && plan.requiredLineProdMPerHr > 0
 227 |       ? Math.min(100, Math.round((lineProdTotal / plan.requiredLineProdMPerHr) * 100))
 228 |       : 100;
 229 | 
 230 |   return (
 231 |     <div className="space-y-5">
 232 |       {/* Header Control Bar */}
 233 |       <div className="surface p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
 234 |         <div className="min-w-0">
 235 |           <div className="flex items-start gap-2.5">
 236 |             <span
 237 |               className={`w-2 h-2 mt-2 shrink-0 rounded-full bg-[var(--fire)] ${
 238 |                 plan && (plan.nwcgClass === "HIGH" || plan.nwcgClass === "EXTREME")
 239 |                   ? "dispatch-pulse"
 240 |                   : ""
 241 |               }`}
 242 |             />
 243 |             <h1 className="text-lg font-bold font-display text-[var(--ink)]">
 244 |               Google Earth Intelligence &amp; Autonomous Dispatch
 245 |             </h1>
 246 |           </div>
 247 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 248 |             Byram (1959) flame length · Butler-Cohen (1998) safety zones · NWCG hauling thresholds · USGS dNBR burn severity · A* safe ingress corridors
 249 |           </p>
 250 |         </div>
 251 | 
 252 |         <div className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-3">
 253 |           <ToggleSwitch
 254 |             id="auto-dispatch-switch"
 255 |             checked={autoDispatch}
 256 |             onChange={onToggleAutoDispatch}
 257 |             tone="fire"
 258 |             size="sm"
 259 |             label="Auto-Dispatch"
 260 |           />
 261 |           <button
 262 |             type="button"
 263 |             onClick={() => void loadBundle(tickIdx)}
 264 |             disabled={loading}
 265 |             className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)] cursor-pointer"
 266 |           >
 267 |             <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
 268 |             Refresh
 269 |           </button>
 270 |           <button
 271 |             type="button"
 272 |             onClick={() => void handleTriggerDispatch()}
 273 |             disabled={dispatching || !plan}
 274 |             className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white cursor-pointer"
 275 |           >
 276 |             <Radio className="w-3.5 h-3.5" />
 277 |             {dispatching ? "Dispatching..." : "Issue Dispatch Brief"}
 278 |           </button>
 279 |         </div>
 280 |       </div>
 281 | 
 282 |       {lastStatusMsg && (
 283 |         <div className="toast-enter surface-subtle px-3.5 py-2 border-l-2 border-l-[var(--fire)] text-xs text-[var(--ink)] flex items-center justify-between gap-2">
 284 |           <span>{lastStatusMsg}</span>
 285 |           <button
 286 |             type="button"
 287 |             onClick={() => setLastStatusMsg(null)}
 288 |             className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
 289 |           >
 290 |             Dismiss
 291 |           </button>
 292 |         </div>
 293 |       )}
 294 | 
 295 |       {/* Time Slice Scrubber */}
 296 |       <div className="surface px-4 py-2.5 flex flex-wrap items-center gap-4">
 297 |         <div className="text-[11px] font-mono tnum text-[var(--ink-secondary)]">
 298 |           RUN <strong className="text-[var(--ink)]">{run.runId}</strong> · T+
 299 |           {snap.simulatedMinutes}m (tick {snap.tick}/{run.totalTicks})
 300 |         </div>
 301 |         <input
 302 |           type="range"
 303 |           min={0}
 304 |           max={Math.max(0, run.snapshots.length - 1)}
 305 |           value={tickIdx}
 306 |           onChange={(e) => setTickIdx(Number(e.target.value))}
 307 |           className="flex-1 min-w-[160px]"
 308 |           aria-label="Inspect dispatch at simulation tick"
 309 |         />
 310 |         <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[var(--rule-strong)] text-[var(--ink-muted)]">
 311 |           {plan?.sourceMode ?? "LOCAL_DETERMINISTIC_ENGINE"}
 312 |         </span>
 313 |       </div>
 314 | 
 315 |       {/* KPI Energy & Density Strip */}
 316 |       <div className="grid grid-cols-2 md:grid-cols-5 rounded-[18px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
 317 |         <div className="p-3.5">
 318 |           <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 319 |             Affected Area
 320 |           </div>
 321 |           <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 322 |             {plan ? `${plan.affectedAreaHa}` : "—"}
 323 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
 324 |           </div>
 325 |           <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
 326 |             {plan ? `${plan.burningCells} burn · ${plan.ignitedCells} ign · ${plan.burnedCells} char` : ""}
 327 |           </div>
 328 |         </div>
 329 | 
 330 |         <div className="p-3.5">
 331 |           <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 332 |             At Risk (120 min)
 333 |           </div>
 334 |           <div className="text-2xl font-bold font-display tnum text-[var(--fire)] mt-1">
 335 |             {plan ? `${plan.potentially120mHa}` : "—"}
 336 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
 337 |           </div>
 338 |           <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
 339 |             {plan ? `60m: ${plan.potentially60mHa} · 180m: ${plan.potentially180mHa} ha` : ""}
 340 |           </div>
 341 |         </div>
 342 | 
 343 |         <div className="p-3.5">
 344 |           <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 345 |             Fire Density (FRP)
 346 |           </div>
 347 |           <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 348 |             {plan ? `${plan.totalEstimatedFrpMw}` : "—"}
 349 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">MW</span>
 350 |           </div>
 351 |           <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
 352 |             {plan ? `${plan.peakIntensityKwM} kW/m · ${plan.frpDensityMwPerHa} MW/ha` : ""}
 353 |           </div>
 354 |         </div>
 355 | 
 356 |         <div className="p-3.5">
 357 |           <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 358 |             Byram Flame · NWCG
 359 |           </div>
 360 |           <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 361 |             {plan ? `${plan.byramFlameLengthM}` : "—"}
 362 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">m</span>
 363 |           </div>
 364 |           <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--fire)] font-semibold mt-1">
 365 |             {plan?.nwcgClass ?? "—"}
 366 |           </div>
 367 |         </div>
 368 | 
 369 |         <div className="p-3.5 col-span-2 md:col-span-1">
 370 |           <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 371 |             Butler-Cohen SSD
 372 |           </div>
 373 |           <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
 374 |             {plan ? `${plan.butlerCohenSsdM}` : "—"}
 375 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">m</span>
 376 |           </div>
 377 |           <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
 378 |             {plan?.slopeConvectiveWarning ? "Slope >15° margin active" : "Flat 4×L radiative rule"}
 379 |           </div>
 380 |         </div>
 381 |       </div>
 382 | 
 383 |       {/* Micro-Meteorology & Fuel Telemetry Strip */}
 384 |       {plan?.microMet && (
 385 |         <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-[1.15fr_1.45fr_0.82fr_0.75fr_0.88fr_0.75fr] rounded-[16px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-subtle)] divide-y min-[480px]:divide-y-0 sm:divide-x divide-[var(--rule)] text-[11px] font-mono tnum">
 386 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 387 |             <span className="text-[var(--ink-muted)]">TEMP / RH</span>
 388 |             <span className="text-[var(--ink)] font-semibold">
 389 |               {plan.microMet.temperatureC.toFixed(1)}°C / {plan.microMet.relativeHumidityPct}%
 390 |             </span>
 391 |           </div>
 392 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 393 |             <span className="text-[var(--ink-muted)]">WIND / GUST</span>
 394 |             <span className="text-[var(--ink)] font-semibold">
 395 |               {plan.microMet.windSpeedMps.toFixed(1)} / {plan.microMet.windGustMps.toFixed(1)} m/s
 396 |             </span>
 397 |           </div>
 398 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 399 |             <span className="text-[var(--ink-muted)]">VPD</span>
 400 |             <span className={plan.microMet.vpdKpa >= 3.5 ? "text-[var(--fire)] font-semibold" : "text-[var(--ink)] font-semibold"}>
 401 |               {plan.microMet.vpdKpa.toFixed(2)} kPa
 402 |             </span>
 403 |           </div>
 404 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 405 |             <span className="text-[var(--ink-muted)]">HAINES</span>
 406 |             <span className={plan.microMet.hainesIndex >= 5 ? "text-[var(--fire)] font-semibold" : "text-[var(--ink)] font-semibold"}>
 407 |               {plan.microMet.hainesIndex} / 6
 408 |             </span>
 409 |           </div>
 410 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 411 |             <span className="text-[var(--ink-muted)]">1-HR DFM</span>
 412 |             <span className="text-[var(--ink)] font-semibold">
 413 |               {plan.microMet.avgDeadFuelMoisture1hPct.toFixed(1)}%
 414 |             </span>
 415 |           </div>
 416 |           <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
 417 |             <span className="text-[var(--ink-muted)]">CANOPY</span>
 418 |             <span className="text-[var(--sage-strong)] font-semibold">
 419 |               {Math.round(plan.microMet.avgCanopyCoverPct)}%
 420 |             </span>
 421 |           </div>
 422 |         </div>
 423 |       )}
 424 | 
 425 |       {/* Map + Corridors & dNBR */}
 426 |       <div className="grid grid-cols-1 xl:grid-cols-12 items-start gap-5">
 427 |         {/* Left: Real Google/Open-Source Map or Cartographic Grid */}
 428 |         <div className="xl:col-span-5 space-y-2.5 xl:sticky xl:top-5">
 429 |           <div className="surface px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
 430 |             <div className="flex items-center gap-1 flex-wrap">
 431 |               {(["dnbr", "vegetation", "arrival", "risk"] as BaseLayerType[]).map((l) => (
 432 |                 <button
 433 |                   key={l}
 434 |                   type="button"
 435 |                   onClick={() => setMapLayer(l)}
 436 |                   className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
 437 |                     mapLayer === l
 438 |                       ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] border-[var(--invert-bg)]"
 439 |                       : "bg-transparent text-[var(--ink-muted)] border-transparent hover:text-[var(--ink)]"
 440 |                   }`}
 441 |                 >
 442 |                   {l}
 443 |                 </button>
 444 |               ))}
 445 |             </div>
 446 |             <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[10px] font-mono">
 447 |               <button
 448 |                 type="button"
 449 |                 onClick={() => setMapMode("real")}
 450 |                 className={`px-2 py-0.5 rounded-full cursor-pointer ${
 451 |                   mapMode === "real"
 452 |                     ? "bg-[var(--fire)] text-white font-semibold"
 453 |                     : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
 454 |                 }`}
 455 |               >
 456 |                 Real Map
 457 |               </button>
 458 |               <button
 459 |                 type="button"
 460 |                 onClick={() => setMapMode("grid")}
 461 |                 className={`px-2 py-0.5 rounded-full cursor-pointer ${
 462 |                   mapMode === "grid"
 463 |                     ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold"
 464 |                     : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
 465 |                 }`}
 466 |               >
 467 |                 Grid
 468 |               </button>
 469 |             </div>
 470 |             <div className="flex items-center gap-3">
 471 |               <ToggleSwitch
 472 |                 size="sm"
 473 |                 tone="sage"
 474 |                 checked={showCorridors}
 475 |                 onChange={setShowCorridors}
 476 |                 label="Corridors"
 477 |               />
 478 |               <ToggleSwitch
 479 |                 size="sm"
 480 |                 tone="fire"
 481 |                 checked={showFireState}
 482 |                 onChange={setShowFireState}
 483 |                 label="Fire"
 484 |               />
 485 |               <ToggleSwitch
 486 |                 size="sm"
 487 |                 tone="ink"
 488 |                 checked={showAssets}
 489 |                 onChange={setShowAssets}
 490 |                 label="Assets"
 491 |               />
 492 |             </div>
 493 |           </div>
 494 | 
 495 |           {mapMode === "real" ? (
 496 |             <RealGeoMap
 497 |               dataset={dataset}
 498 |               snapshot={snap}
 499 |               riskLayer={riskLayer}
 500 |               baseLayer={mapLayer}
 501 |               overlays={{
 502 |                 fireState: showFireState,
 503 |                 suppression: true,
 504 |                 roads: true,
 505 |                 water: true,
 506 |                 assets: showAssets,
 507 |                 units: true,
 508 |                 routes: false,
 509 |                 wind: false,
 510 |                 gridLines: true,
 511 |                 corridors: showCorridors,
 512 |               }}
 513 |               selectedCell={selectedCell}
 514 |               onSelectCell={setSelectedCell}
 515 |               dark={dark}
 516 |               offlineMode={offlineMode}
 517 |               onIngestRealLocation={onIngestRealLocation}
 518 |               corridors={plan?.corridors}
 519 |               dnbrGrid={plan?.dnbrGrid}
 520 |               heightClass="h-[460px]"
 521 |             />
 522 |           ) : (
 523 |             <FirelineMap2D
 524 |               dataset={dataset}
 525 |               snapshot={snap}
 526 |               riskLayer={riskLayer}
 527 |               baseLayer={mapLayer}
 528 |               overlays={{
 529 |                 fireState: showFireState,
 530 |                 suppression: true,
 531 |                 roads: true,
 532 |                 water: true,
 533 |                 assets: showAssets,
 534 |                 units: true,
 535 |                 routes: false,
 536 |                 wind: false,
 537 |                 gridLines: true,
 538 |                 corridors: showCorridors,
 539 |               }}
 540 |               selectedCell={selectedCell}
 541 |               onSelectCell={setSelectedCell}
 542 |               dark={dark}
 543 |               corridors={plan?.corridors}
 544 |               dnbrGrid={plan?.dnbrGrid}
 545 |               maxWidthClass="max-w-[460px]"
 546 |             />
 547 |           )}
 548 |         </div>
 549 | 
 550 |         {/* Right: Clear Firefighter Access Corridors + dNBR Breakdown Chart */}
 551 |         <div className="xl:col-span-7 space-y-5">
 552 |           {/* Clear Access Routes */}
 553 |           <div className="surface p-4">
 554 |             <div className="flex items-center justify-between gap-2 mb-3">
 555 |               <div className="flex items-center gap-2">
 556 |                 <Route className="w-4 h-4 text-[var(--sage)]" />
 557 |                 <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 558 |                   Clear Firefighter Access &amp; Egress Corridors
 559 |                 </h2>
 560 |               </div>
 561 |               <span className="text-[11px] font-mono tnum text-[var(--ink-muted)]">
 562 |                 {plan ? `${plan.corridors.filter((c) => c.status !== "BLOCKED").length}/3 passable` : "—"}
 563 |               </span>
 564 |             </div>
 565 | 
 566 |             <div className="overflow-x-auto">
 567 |               <table className="w-full text-xs border-collapse">
 568 |                 <thead>
 569 |                   <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 570 |                     <th className="py-2 text-left font-medium">Corridor</th>
 571 |                     <th className="py-2 text-left font-medium">Role</th>
 572 |                     <th className="py-2 text-right font-medium">Dist</th>
 573 |                     <th className="py-2 text-right font-medium">ETA</th>
 574 |                     <th className="py-2 text-right font-medium">Road</th>
 575 |                     <th className="py-2 text-right font-medium">Slope</th>
 576 |                     <th className="py-2 text-right font-medium">Clear</th>
 577 |                     <th className="py-2 text-right font-medium">Status</th>
 578 |                   </tr>
 579 |                 </thead>
 580 |                 <tbody className="divide-y divide-[var(--rule)]">
 581 |                   {(plan?.corridors ?? []).map((c) => (
 582 |                     <tr key={c.corridorId} className="hover:bg-[var(--bg-subtle)] transition-colors">
 583 |                       <td className="py-2.5 pr-2">
 584 |                         <div className="font-medium text-[var(--ink)]">{c.label}</div>
 585 |                         <div className="text-[10px] text-[var(--ink-muted)]">
 586 |                           {c.stagingName} · {c.pavedPct}% paved / {c.gravelPct}% gravel / {c.offroadPct}% off-road
 587 |                         </div>
 588 |                       </td>
 589 |                       <td className="py-2.5 pr-2 font-mono text-[10px] whitespace-nowrap text-[var(--ink-muted)]">
 590 |                         {c.role}
 591 |                       </td>
 592 |                       <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
 593 |                         {c.distanceM} m
 594 |                       </td>
 595 |                       <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink)] font-semibold">
 596 |                         {c.etaMinutes}m
 597 |                       </td>
 598 |                       <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
 599 |                         {c.roadCoveragePct}%
 600 |                       </td>
 601 |                       <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
 602 |                         {c.maxSlopeDeg}°
 603 |                       </td>
 604 |                       <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
 605 |                         {c.minFireClearanceM} m
 606 |                       </td>
 607 |                       <td className="py-2.5 pl-2 text-right whitespace-nowrap">
 608 |                         <span
 609 |                           className={`font-mono text-[10px] px-2 py-0.5 rounded-full border inline-block ${
 610 |                             c.status === "CLEAR"
 611 |                               ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 612 |                               : c.status === "CAUTION"
 613 |                                 ? "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
 614 |                                 : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 615 |                           }`}
 616 |                         >
 617 |                           {c.status}
 618 |                         </span>
 619 |                       </td>
 620 |                     </tr>
 621 |                   ))}
 622 |                 </tbody>
 623 |               </table>
 624 |             </div>
 625 |           </div>
 626 | 
 627 |           {/* USGS dNBR Burn Severity */}
 628 |           <div className="surface p-4">
 629 |             <div className="flex items-center justify-between mb-1">
 630 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 631 |                 USGS dNBR Burn Severity Distribution
 632 |               </h2>
 633 |               <span className="text-[10px] font-mono text-[var(--ink-muted)]">
 634 |                 B8 NIR / B12 SWIR2 proxy
 635 |               </span>
 636 |             </div>
 637 |             <p className="text-[11px] text-[var(--ink-muted)] mb-2">
 638 |               Unburned baseline: <span className="font-mono tnum text-[var(--ink)]">{plan?.dnbrBreakdownHa.UNBURNED ?? 0} ha</span> of 4,096 ha total.
 639 |             </p>
 640 |             <EChartBox option={dnbrChartOption} height={190} dark={dark} />
 641 |           </div>
 642 | 
 643 |           {/* Exposed Assets Priority */}
 644 |           <div className="surface p-4">
 645 |             <div className="flex items-center justify-between mb-2">
 646 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 647 |                 Potentially Affected Assets
 648 |               </h2>
 649 |               <span className="text-[10px] font-mono text-[var(--ink-muted)]">
 650 |                 Sorted by arrival ETA · {plan?.totalPopulationAtRisk ?? 0} pop in horizon
 651 |               </span>
 652 |             </div>
 653 |             <div className="space-y-1.5">
 654 |               {(plan?.exposedAssets ?? []).slice(0, 7).map((a) => (
 655 |                 <div
 656 |                   key={a.assetId}
 657 |                   className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--rule)] last:border-b-0 text-xs"
 658 |                 >
 659 |                   <div>
 660 |                     <div className="font-medium text-[var(--ink)]">{a.name}</div>
 661 |                     <div className="text-[10px] font-mono text-[var(--ink-muted)]">
 662 |                       ({a.coord.row}, {a.coord.col}) · {a.distanceToFireM} m · {a.populationAtRisk} pop · {a.structuresCount} struct · evac ~{a.evacuationTimeMin}m
 663 |                     </div>
 664 |                   </div>
 665 |                   <div className="flex items-center gap-3 shrink-0">
 666 |                     <span className="font-mono tnum text-[11px] text-[var(--ink-secondary)]">
 667 |                       {a.etaMinutes !== null ? `ETA ${a.etaMinutes}m` : ">180m"}
 668 |                     </span>
 669 |                     <span
 670 |                       className={`font-mono text-[10px] px-1.5 py-0.5 border ${
 671 |                         a.action === "IMMEDIATE_EVAC"
 672 |                           ? "border-[var(--fire)] bg-[var(--fire)] text-white"
 673 |                           : a.action === "STRUCTURE_DEFENSE"
 674 |                             ? "border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)]"
 675 |                             : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
 676 |                       }`}
 677 |                     >
 678 |                       {a.action.replace("_", " ")}
 679 |                     </span>
 680 |                   </div>
 681 |                 </div>
 682 |               ))}
 683 |             </div>
 684 |           </div>
 685 |         </div>
 686 |       </div>
 687 | 
 688 |       {/* NWCG Resource Sizing + Autonomous ICS Callout Order */}
 689 |       <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
 690 |         <div className="xl:col-span-7 surface p-4">
 691 |           <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
 692 |             <div>
 693 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 694 |                 NWCG Resource Sizing &amp; Tactical Callout
 695 |               </h2>
 696 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 697 |                 {plan?.attackPosture}
 698 |               </p>
 699 |             </div>
 700 |             <div className="text-right font-mono tnum">
 701 |               <div className="text-lg font-bold text-[var(--ink)]">{plan?.totalPersonnel ?? 0}</div>
 702 |               <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">Personnel</div>
 703 |             </div>
 704 |           </div>
 705 | 
 706 |           <div className="mb-3 p-2.5 bg-[var(--bg-subtle)] border border-[var(--rule)]">
 707 |             <div className="flex items-center justify-between text-[11px] font-mono tnum mb-1">
 708 |               <span className="text-[var(--ink-muted)]">
 709 |                 Line Production Rate vs. Perimeter Growth (1.25× safety factor)
 710 |               </span>
 711 |               <span className="text-[var(--ink)] font-semibold">
 712 |                 {lineProdTotal} / {plan?.requiredLineProdMPerHr ?? 0} m/hr
 713 |               </span>
 714 |             </div>
 715 |             <div className="h-1.5 w-full bg-[var(--rule)] overflow-hidden">
 716 |               <div
 717 |                 className="meter-fill h-full bg-[var(--fire)]"
 718 |                 style={{ width: `${lineProdCoveragePct}%` }}
 719 |               />
 720 |             </div>
 721 |           </div>
 722 | 
 723 |           <div className="overflow-x-auto">
 724 |             <table className="w-full text-xs border-collapse">
 725 |               <thead>
 726 |                 <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 727 |                   <th className="py-2 text-left font-medium">Resource Type</th>
 728 |                   <th className="py-2 text-right font-medium">Qty</th>
 729 |                   <th className="py-2 text-right font-medium">Crew</th>
 730 |                   <th className="py-2 text-right font-medium">Line/hr</th>
 731 |                   <th className="py-2 text-left font-medium pl-3">Trigger Rationale</th>
 732 |                 </tr>
 733 |               </thead>
 734 |               <tbody className="divide-y divide-[var(--rule)]">
 735 |                 {(plan?.resources ?? []).map((r) => (
 736 |                   <tr key={r.resourceType}>
 737 |                     <td className="py-2.5 font-medium text-[var(--ink)]">{r.resourceType}</td>
 738 |                     <td className="py-2.5 text-right font-mono tnum font-semibold text-[var(--fire)]">
 739 |                       {r.quantity}×
 740 |                     </td>
 741 |                     <td className="py-2.5 text-right font-mono tnum text-[var(--ink-secondary)]">
 742 |                       {r.totalPersonnel}
 743 |                     </td>
 744 |                     <td className="py-2.5 text-right font-mono tnum text-[var(--ink-secondary)]">
 745 |                       {r.lineProdRateMPerHr} m
 746 |                     </td>
 747 |                     <td className="py-2.5 pl-3 text-[11px] text-[var(--ink-muted)]">
 748 |                       {r.triggerReason}
 749 |                     </td>
 750 |                   </tr>
 751 |                 ))}
 752 |               </tbody>
 753 |             </table>
 754 |           </div>
 755 | 
 756 |           {/* LCES Verification Row */}
 757 |           {plan && (
 758 |             <div className="mt-4 pt-3 border-t border-[var(--rule)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
 759 |               <div className="flex items-start gap-2">
 760 |                 <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
 761 |                 <div>
 762 |                   <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">L · Lookouts</div>
 763 |                   <div className="text-[var(--ink-secondary)]">{plan.lces.lookouts}</div>
 764 |                 </div>
 765 |               </div>
 766 |               <div className="flex items-start gap-2">
 767 |                 <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
 768 |                 <div>
 769 |                   <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">C · Communications</div>
 770 |                   <div className="text-[var(--ink-secondary)]">{plan.lces.communications}</div>
 771 |                 </div>
 772 |               </div>
 773 |               <div className="flex items-start gap-2">
 774 |                 <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
 775 |                 <div>
 776 |                   <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">E · Escape Routes</div>
 777 |                   <div className="text-[var(--ink-secondary)]">
 778 |                     {plan.lces.escapeRoutesCount} verified corridors outside hazard buffer
 779 |                   </div>
 780 |                 </div>
 781 |               </div>
 782 |               <div className="flex items-start gap-2">
 783 |                 <ShieldAlert className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 mt-0.5" />
 784 |                 <div>
 785 |                   <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">S · Safety Zone</div>
 786 |                   <div className="text-[var(--ink-secondary)]">
 787 |                     {plan.lces.safetyZoneRadiusM} m radius — {plan.lces.safetyZoneNote}
 788 |                   </div>
 789 |                 </div>
 790 |               </div>
 791 |             </div>
 792 |           )}
 793 |         </div>
 794 | 
 795 |         {/* Autonomous ICS Callout Brief */}
 796 |         <div className="xl:col-span-5 surface p-4 flex flex-col">
 797 |           <div className="flex items-center justify-between gap-2 mb-3">
 798 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 799 |               ICS Autonomous Callout Order
 800 |             </h2>
 801 |             <div className="flex items-center gap-1.5">
 802 |               <button
 803 |                 type="button"
 804 |                 onClick={toggleSpeakBrief}
 805 |                 className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:border-[var(--fire)] hover:text-[var(--fire)] text-[var(--ink)] transition-colors cursor-pointer"
 806 |               >
 807 |                 {speaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
 808 |                 {speaking ? "Stop" : "Broadcast"}
 809 |               </button>
 810 |               <button
 811 |                 type="button"
 812 |                 onClick={() => void handleCopyCallout()}
 813 |                 className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)] transition-colors cursor-pointer"
 814 |               >
 815 |                 {copied ? <Check className="w-3 h-3 text-[var(--sage)]" /> : <Copy className="w-3 h-3" />}
 816 |                 {copied ? "Copied" : "Copy"}
 817 |               </button>
 818 |             </div>
 819 |           </div>
 820 | 
 821 |           <pre className="flex-1 p-3.5 bg-[var(--bg-terrain)] border border-[var(--rule)] text-[11px] font-mono leading-relaxed text-[var(--ink)] whitespace-pre-wrap overflow-x-auto">
 822 |             {plan?.calloutOrderText ?? "Computing autonomous dispatch brief..."}
 823 |           </pre>
 824 | 
 825 |           <p className="mt-2.5 text-[11px] text-[var(--ink-muted)]">
 826 |             Decision-support model output only. Not connected to live emergency dispatch or physical fire apparatus.
 827 |           </p>
 828 |         </div>
 829 |       </div>
 830 | 
 831 |       {/* Autonomous Fire Behaviour & Proactive Triggers */}
 832 |       {intel && (
 833 |         <section className="surface p-4 space-y-4">
 834 |           <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
 835 |             <div>
 836 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
 837 |                 <Zap className="w-4 h-4 text-[var(--fire)]" />
 838 |                 Proactive Fire Behaviour &amp; Autonomous Triggers ({intel.firedCount}/8 fired)
 839 |               </h2>
 840 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono">
 841 |                 {intel.behavior.weatherOutlook.summary}
 842 |               </p>
 843 |             </div>
 844 |             <div className="flex flex-wrap items-center gap-2">
 845 |               <button
 846 |                 type="button"
 847 |                 onClick={() => setShowPolicyEditor((v) => !v)}
 848 |                 className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:border-[var(--fire)] cursor-pointer"
 849 |               >
 850 |                 <Sliders className="w-3 h-3" />
 851 |                 Trigger Policy
 852 |               </button>
 853 |               <button
 854 |                 type="button"
 855 |                 onClick={() => void handleEvaluateTriggers()}
 856 |                 disabled={evaluatingTriggers}
 857 |                 className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-45"
 858 |               >
 859 |                 <Zap className="w-3 h-3" />
 860 |                 {evaluatingTriggers ? "Evaluating…" : "Evaluate Triggers Now"}
 861 |               </button>
 862 |             </div>
 863 |           </div>
 864 | 
 865 |           <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
 866 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 867 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Threat Score</span>
 868 |               <span className="text-lg font-bold font-display tnum text-[var(--fire)]">
 869 |                 {intel.behavior.threatScore}
 870 |                 <span className="text-[11px] font-normal text-[var(--ink-muted)]">/100</span>
 871 |               </span>
 872 |               <span className="block text-[10px] font-mono text-[var(--ink-secondary)]">{intel.behavior.threatLevel}</span>
 873 |             </div>
 874 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 875 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Crown Regime</span>
 876 |               <span className="text-sm font-bold font-mono text-[var(--ink)]">{intel.behavior.crownFireRegime}</span>
 877 |               <span className="block text-[10px] font-mono text-[var(--ink-muted)]">Van Wagner proxy</span>
 878 |             </div>
 879 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 880 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Max Spotting</span>
 881 |               <span className="text-lg font-bold font-display tnum text-[var(--ink)]">
 882 |                 {intel.behavior.maxSpotDistanceM}
 883 |                 <span className="text-[11px] font-normal text-[var(--ink-muted)]"> m</span>
 884 |               </span>
 885 |               <span className="block text-[10px] font-mono text-[var(--ink-muted)]">Albini ember proxy</span>
 886 |             </div>
 887 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 888 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">FWI Proxy</span>
 889 |               <span className="text-lg font-bold font-display tnum text-[var(--ink)]">{intel.behavior.fwiProxy}</span>
 890 |               <span className="block text-[10px] font-mono text-[var(--fire)]">{intel.behavior.fwiRating}</span>
 891 |             </div>
 892 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 893 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Line Balance</span>
 894 |               <span className="text-sm font-bold font-mono tnum text-[var(--ink)]">
 895 |                 {intel.behavior.suppressionEffectivenessPct}%
 896 |               </span>
 897 |               <span className="block text-[10px] font-mono text-[var(--ink-muted)]">
 898 |                 {intel.behavior.lineProdDeficitMPerHr > 0
 899 |                   ? `-${intel.behavior.lineProdDeficitMPerHr} m/hr`
 900 |                   : "Surplus"}
 901 |               </span>
 902 |             </div>
 903 |             <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
 904 |               <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Trend</span>
 905 |               <span className="text-sm font-bold font-mono text-[var(--ink)]">{intel.behavior.escalationTrend}</span>
 906 |               <span className="block text-[10px] font-mono tnum text-[var(--ink-muted)]">
 907 |                 {intel.behavior.areaGrowthRateHaPerHr} ha/hr
 908 |               </span>
 909 |             </div>
 910 |           </div>
 911 | 
 912 |           {showPolicyEditor && triggerPolicy && (
 913 |             <div className="p-3 border border-[var(--rule-strong)] bg-[var(--bg-terrain)] grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
 914 |               <label className="space-y-1">
 915 |                 <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
 916 |                   INTENSITY WARN ({triggerPolicy.intensityWarningKwM} kW/m)
 917 |                 </span>
 918 |                 <input
 919 |                   type="range"
 920 |                   min={250}
 921 |                   max={3500}
 922 |                   step={50}
 923 |                   value={triggerPolicy.intensityWarningKwM}
 924 |                   onChange={(e) => void handleSavePolicy({ intensityWarningKwM: Number(e.target.value) })}
 925 |                   className="w-full"
 926 |                 />
 927 |               </label>
 928 |               <label className="space-y-1">
 929 |                 <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
 930 |                   SPOTTING WIND ({triggerPolicy.spottingWindThresholdMps} m/s)
 931 |                 </span>
 932 |                 <input
 933 |                   type="range"
 934 |                   min={4}
 935 |                   max={22}
 936 |                   step={0.5}
 937 |                   value={triggerPolicy.spottingWindThresholdMps}
 938 |                   onChange={(e) => void handleSavePolicy({ spottingWindThresholdMps: Number(e.target.value) })}
 939 |                   className="w-full"
 940 |                 />
 941 |               </label>
 942 |               <label className="space-y-1">
 943 |                 <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
 944 |                   WIND SHIFT ({triggerPolicy.windShiftThresholdDeg}°)
 945 |                 </span>
 946 |                 <input
 947 |                   type="range"
 948 |                   min={10}
 949 |                   max={90}
 950 |                   step={5}
 951 |                   value={triggerPolicy.windShiftThresholdDeg}
 952 |                   onChange={(e) => void handleSavePolicy({ windShiftThresholdDeg: Number(e.target.value) })}
 953 |                   className="w-full"
 954 |                 />
 955 |               </label>
 956 |               <label className="flex items-center gap-2 self-center font-mono text-[10px] text-[var(--ink)] cursor-pointer">
 957 |                 <input
 958 |                   type="checkbox"
 959 |                   checked={triggerPolicy.autoCreateMissionOnCritical}
 960 |                   onChange={(e) => void handleSavePolicy({ autoCreateMissionOnCritical: e.target.checked })}
 961 |                 />
 962 |                 Auto-propose mission on CRITICAL
 963 |               </label>
 964 |             </div>
 965 |           )}
 966 | 
 967 |           <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
 968 |             {intel.triggers.map((trg) => (
 969 |               <div
 970 |                 key={trg.triggerId}
 971 |                 className={`p-3 border text-xs space-y-1 ${
 972 |                   trg.fired
 973 |                     ? trg.severity === "CRITICAL"
 974 |                       ? "border-[var(--fire)] bg-[var(--fire-soft)]"
 975 |                       : "border-amber-500/60 bg-[var(--bg-terrain)]"
 976 |                     : "border-[var(--rule)] bg-[var(--bg-canvas)] opacity-85"
 977 |                 }`}
 978 |               >
 979 |                 <div className="flex items-center justify-between gap-2">
 980 |                   <span className="font-semibold text-[var(--ink)]">{trg.title}</span>
 981 |                   <span
 982 |                     className={`font-mono text-[10px] px-1.5 py-0.5 border shrink-0 ${
 983 |                       trg.fired && trg.severity === "CRITICAL"
 984 |                         ? "border-[var(--fire)] bg-[var(--fire)] text-white"
 985 |                         : trg.fired
 986 |                           ? "border-amber-500 text-amber-500"
 987 |                           : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
 988 |                     }`}
 989 |                   >
 990 |                     {trg.fired ? `FIRED · ${trg.severity}` : "CLEAR"}
 991 |                   </span>
 992 |                 </div>
 993 |                 <div className="font-mono text-[10px] text-[var(--ink-secondary)]">
 994 |                   {trg.metricLabel}: <span className="text-[var(--ink)]">{trg.metricValue}</span> · {trg.thresholdLabel}
 995 |                 </div>
 996 |                 <p className="text-[11px] text-[var(--ink-secondary)]">{trg.detail}</p>
 997 |                 {trg.fired && (
 998 |                   <p className="text-[10px] font-mono text-[var(--sage-strong)]">
 999 |                     → {trg.recommendedAction}
1000 |                   </p>
1001 |                 )}
1002 |               </div>
1003 |             ))}
1004 |           </div>
1005 | 
1006 |           {triggerHistory.length > 0 && (
1007 |             <div className="pt-2 border-t border-[var(--rule)] text-[10px] font-mono text-[var(--ink-muted)] flex flex-wrap gap-2">
1008 |               <span className="uppercase">Recent Evaluations:</span>
1009 |               {triggerHistory.slice(0, 4).map((h) => (
1010 |                 <span key={h.evalId} className="px-2 py-0.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
1011 |                   {h.runId} T{h.tick}: {h.threatScore}/100 ({h.firedCount} fired{h.escalationMissionId ? ` → ${h.escalationMissionId}` : ""})
1012 |                 </span>
1013 |               ))}
1014 |             </div>
1015 |           )}
1016 |         </section>
1017 |       )}
1018 | 
1019 |       {/* Satellite Connectors & Active Fire Clusters */}
1020 |       <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
1021 |         <div className="xl:col-span-7 surface p-4">
1022 |           <div className="flex items-center gap-2 mb-3">
1023 |             <Satellite className="w-4 h-4 text-[var(--sage)]" />
1024 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
1025 |               Earth Intelligence &amp; Voice Connectors
1026 |             </h2>
1027 |           </div>
1028 |           <div className="divide-y divide-[var(--rule)]">
1029 |             {(bundle?.connectors ?? []).map((conn) => (
1030 |               <div key={conn.connectorId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
1031 |                 <div className="min-w-0">
1032 |                   <div className="font-medium text-[var(--ink)]">{conn.name}</div>
1033 |                   <div className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
1034 |                     {conn.dataset} · {conn.resolution}
1035 |                   </div>
1036 |                   <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">{conn.envVar}</div>
1037 |                 </div>
1038 |                 <span
1039 |                   className={`shrink-0 font-mono text-[10px] px-2.5 py-0.5 rounded-full border self-start sm:self-center ${
1040 |                     conn.status === "CONNECTED"
1041 |                       ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
1042 |                       : conn.status === "OFFLINE"
1043 |                         ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
1044 |                         : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
1045 |                   }`}
1046 |                 >
1047 |                   {conn.status}
1048 |                 </span>
1049 |               </div>
1050 |             ))}
1051 |           </div>
1052 |         </div>
1053 | 
1054 |         <div className="xl:col-span-5 surface p-4">
1055 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
1056 |             Detected Active Fire Clusters
1057 |           </h2>
1058 |           {plan && plan.fireClusters.length > 0 ? (
1059 |             <table className="w-full text-xs border-collapse">
1060 |               <thead>
1061 |                 <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
1062 |                   <th className="py-1.5 text-left font-medium">Cluster</th>
1063 |                   <th className="py-1.5 text-right font-medium">Centroid</th>
1064 |                   <th className="py-1.5 text-right font-medium">Cells</th>
1065 |                   <th className="py-1.5 text-right font-medium">FRP</th>
1066 |                   <th className="py-1.5 text-right font-medium">Density</th>
1067 |                 </tr>
1068 |               </thead>
1069 |               <tbody className="divide-y divide-[var(--rule)]">
1070 |                 {plan.fireClusters.map((cl) => (
1071 |                   <tr key={cl.clusterId}>
1072 |                     <td className="py-2 font-mono text-[var(--ink)]">{cl.clusterId}</td>
1073 |                     <td className="py-2 text-right font-mono tnum text-[var(--ink-muted)]">
1074 |                       ({cl.centroid.row}, {cl.centroid.col})
1075 |                     </td>
1076 |                     <td className="py-2 text-right font-mono tnum text-[var(--ink-secondary)]">
1077 |                       {cl.cellCount}
1078 |                     </td>
1079 |                     <td className="py-2 text-right font-mono tnum text-[var(--ink)]">
1080 |                       {cl.estimatedFrpMw} MW
1081 |                     </td>
1082 |                     <td className="py-2 text-right">
1083 |                       <span
1084 |                         className={`font-mono text-[10px] px-1.5 py-0.5 border ${
1085 |                           cl.densityRating === "CRITICAL" || cl.densityRating === "HIGH"
1086 |                             ? "border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)]"
1087 |                             : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
1088 |                         }`}
1089 |                       >
1090 |                         {cl.densityRating}
1091 |                       </span>
1092 |                     </td>
1093 |                   </tr>
1094 |                 ))}
1095 |               </tbody>
1096 |             </table>
1097 |           ) : (
1098 |             <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
1099 |               No active burning clusters at tick {snap.tick}. Scrub timeline earlier to inspect peak fire density.
1100 |             </p>
1101 |           )}
1102 |         </div>
1103 |       </div>
1104 | 
1105 |       {/* NASA FIRMS 375 m Thermal Detections + Water Staging / Hydrant Drafting Nodes */}
1106 |       <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
1107 |         <div className="xl:col-span-7 surface p-4 overflow-x-auto">
1108 |           <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
1109 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
1110 |               VIIRS 375 m Thermal Hotspots (NASA FIRMS)
1111 |             </h2>
1112 |             <span className="text-[10px] font-mono px-1.5 py-0.5 border border-[var(--rule-strong)] text-[var(--ink-muted)]">
1113 |               {(plan?.firmsDetections ?? [])[0]?.provenance ?? "FIRMS"}
1114 |             </span>
1115 |           </div>
1116 |           <table className="w-full text-xs border-collapse">
1117 |             <thead>
1118 |               <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
1119 |                 <th className="py-1.5 text-left font-medium">ID</th>
1120 |                 <th className="py-1.5 text-left font-medium">Sensor</th>
1121 |                 <th className="py-1.5 text-right font-medium">Lat / Lon</th>
1122 |                 <th className="py-1.5 text-right font-medium">TI4 / TI5</th>
1123 |                 <th className="py-1.5 text-right font-medium">FRP</th>
1124 |                 <th className="py-1.5 text-right font-medium">Pixel</th>
1125 |                 <th className="py-1.5 text-right font-medium">Conf.</th>
1126 |               </tr>
1127 |             </thead>
1128 |             <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
1129 |               {(plan?.firmsDetections ?? []).slice(0, 8).map((hs) => (
1130 |                 <tr key={hs.detectionId} className="hover:bg-[var(--bg-subtle)]">
1131 |                   <td className="py-1.5 text-[var(--ink)] whitespace-nowrap">{hs.detectionId}</td>
1132 |                   <td className="py-1.5 text-[var(--ink-muted)] whitespace-nowrap">{hs.sensor}</td>
1133 |                   <td className="py-1.5 text-right text-[var(--ink-secondary)] whitespace-nowrap">
1134 |                     {hs.lat.toFixed(4)}, {hs.lon.toFixed(4)}
1135 |                   </td>
1136 |                   <td className="py-1.5 text-right text-[var(--ink-secondary)] whitespace-nowrap">
1137 |                     {hs.brightTi4K}K / {hs.brightTi5K}K
1138 |                   </td>
1139 |                   <td className="py-1.5 text-right text-[var(--fire)] font-semibold whitespace-nowrap">
1140 |                     {hs.frpMw} MW
1141 |                   </td>
1142 |                   <td className="py-1.5 text-right text-[var(--ink-muted)] whitespace-nowrap">
1143 |                     {hs.scanM}×{hs.trackM}m
1144 |                   </td>
1145 |                   <td className="py-1.5 text-right uppercase text-[10px] whitespace-nowrap">
1146 |                     <span
1147 |                       className={
1148 |                         hs.confidence === "high"
1149 |                           ? "text-[var(--fire)] font-semibold"
1150 |                           : "text-[var(--ink-muted)]"
1151 |                       }
1152 |                     >
1153 |                       {hs.confidence}
1154 |                     </span>
1155 |                   </td>
1156 |                 </tr>
1157 |               ))}
1158 |             </tbody>
1159 |           </table>
1160 |           {(plan?.firmsDetections ?? []).length === 0 && (
1161 |             <p className="text-xs text-[var(--ink-muted)] py-4 text-center">
1162 |               No NASA FIRMS thermal-anomaly detections attached to this dataset. Only real ingested FIRMS rows are shown here.
1163 |             </p>
1164 |           )}
1165 |         </div>
1166 | 
1167 |         <div className="xl:col-span-5 surface p-4 overflow-x-auto">
1168 |           <div className="flex items-center justify-between gap-2 mb-3">
1169 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
1170 |               Water Staging &amp; Drafting Points
1171 |             </h2>
1172 |             <span className="text-[10px] font-mono text-[var(--ink-muted)]">
1173 |               Sorted by proximity
1174 |             </span>
1175 |           </div>
1176 |           <div className="divide-y divide-[var(--rule)] text-xs">
1177 |             {(plan?.waterStagingPoints ?? []).map((pt) => (
1178 |               <div key={pt.pointId} className="py-2 flex items-start justify-between gap-3">
1179 |                 <div className="min-w-0">
1180 |                   <div className="font-medium text-[var(--ink)] truncate">{pt.name}</div>
1181 |                   <div className="text-[10px] font-mono text-[var(--ink-muted)]">
1182 |                     {pt.kind.replace("_", " ")} · ({pt.row}, {pt.col}) · {pt.elevationM} m elev
1183 |                   </div>
1184 |                 </div>
1185 |                 <div className="text-right font-mono tnum shrink-0">
1186 |                   <div className="text-[11px] font-semibold text-[var(--sage-strong)]">
1187 |                     {pt.flowRateLpm.toLocaleString()} L/min
1188 |                   </div>
1189 |                   <div className="text-[10px] text-[var(--ink-muted)]">
1190 |                     {(pt.capacityLiters / 1000).toFixed(0)}k L · {pt.distanceToFireM} m
1191 |                   </div>
1192 |                 </div>
1193 |               </div>
1194 |             ))}
1195 |           </div>
1196 |         </div>
1197 |       </div>
1198 |     </div>
1199 |   );
1200 | }
1201 | 
```
