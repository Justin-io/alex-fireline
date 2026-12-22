# Line-by-Line Atlas: `src/views/ScenariosView.tsx`

- **File**: [`src/views/ScenariosView.tsx`](../../src/views/ScenariosView.tsx)
- **Total Lines**: `285`
- **Imports**: `4` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useState } from "react";`
- `L2–L2`: `import { Play, GitCompare } from "lucide-react";`
- `L3–L3`: `import { DispatchStrategyId, ScenarioConfig } from "../core/contracts";`
- `L4–L4`: `import { SCENARIO_PRESETS, ScenarioPresetSpec, STRATEGY_METADATA } from "../core/presets";`

## Types, Interfaces & Enums
### interface `ScenariosViewProps` (`L6–L11`)
- **Body (4 lines)**: `datasetVersionId: string;`, `scenarios: ScenarioConfig[];`, `onRunSingle: (payload: Record<string, unknown>) => Promise<v`, `onRunCompare: (payload: Record<string, unknown>) => Promise<`

## Function, Class & Component Breakdown
### export function `ScenariosView` (`L13–L18`, 6 lines)
```ts
export function ScenariosView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useState } from "react";
   2 | import { Play, GitCompare } from "lucide-react";
   3 | import { DispatchStrategyId, ScenarioConfig } from "../core/contracts";
   4 | import { SCENARIO_PRESETS, ScenarioPresetSpec, STRATEGY_METADATA } from "../core/presets";
   5 | 
   6 | interface ScenariosViewProps {
   7 |   datasetVersionId: string;
   8 |   scenarios: ScenarioConfig[];
   9 |   onRunSingle: (payload: Record<string, unknown>) => Promise<void>;
  10 |   onRunCompare: (payload: Record<string, unknown>) => Promise<void>;
  11 | }
  12 | 
  13 | export function ScenariosView({
  14 |   datasetVersionId,
  15 |   scenarios,
  16 |   onRunSingle,
  17 |   onRunCompare,
  18 | }: ScenariosViewProps) {
  19 |   const [name, setName] = useState("Dry NE Ridge Wind Event");
  20 |   const [ignitionRow, setIgnitionRow] = useState(34);
  21 |   const [ignitionCol, setIgnitionCol] = useState(36);
  22 |   const [durationMinutes, setDurationMinutes] = useState(180);
  23 |   const [windSpeedMps, setWindSpeedMps] = useState(10.5);
  24 |   const [windFromDeg, setWindFromDeg] = useState(225);
  25 |   const [temperatureC, setTemperatureC] = useState(34);
  26 |   const [relativeHumidityPct, setRelativeHumidityPct] = useState(22);
  27 |   const [fuelMoistureMultiplier, setFuelMoistureMultiplier] = useState(0.82);
  28 |   const [strategyId, setStrategyId] = useState<DispatchStrategyId>("OPTIMISED_L3");
  29 |   const [reserveUnitCount, setReserveUnitCount] = useState(1);
  30 |   const [randomSeed, setRandomSeed] = useState(41027);
  31 |   const [busy, setBusy] = useState(false);
  32 |   const [error, setError] = useState<string | null>(null);
  33 |   const [activePresetId, setActivePresetId] = useState<string>(SCENARIO_PRESETS[0].presetId);
  34 | 
  35 |   const applyPreset = (p: ScenarioPresetSpec) => {
  36 |     setActivePresetId(p.presetId);
  37 |     setName(p.label);
  38 |     setIgnitionRow(p.ignitionCells[0].row);
  39 |     setIgnitionCol(p.ignitionCells[0].col);
  40 |     setDurationMinutes(p.durationMinutes);
  41 |     setWindSpeedMps(p.windSpeedMps);
  42 |     setWindFromDeg(p.windFromDeg);
  43 |     setTemperatureC(p.temperatureC);
  44 |     setRelativeHumidityPct(p.relativeHumidityPct);
  45 |     setFuelMoistureMultiplier(p.fuelMoistureMultiplier);
  46 |     setReserveUnitCount(p.reserveUnitCount);
  47 |     setRandomSeed(p.randomSeed);
  48 |   };
  49 | 
  50 |   const buildPayload = () => ({
  51 |     name: name.trim(),
  52 |     datasetVersionId,
  53 |     ignitionRow: Number(ignitionRow),
  54 |     ignitionCol: Number(ignitionCol),
  55 |     durationMinutes: Number(durationMinutes),
  56 |     windSpeedMps: Number(windSpeedMps),
  57 |     windFromDeg: Number(windFromDeg),
  58 |     temperatureC: Number(temperatureC),
  59 |     relativeHumidityPct: Number(relativeHumidityPct),
  60 |     fuelMoistureMultiplier: Number(fuelMoistureMultiplier),
  61 |     strategyId,
  62 |     reserveUnitCount: Number(reserveUnitCount),
  63 |     randomSeed: Number(randomSeed),
  64 |   });
  65 | 
  66 |   const handleSingle = async () => {
  67 |     setError(null);
  68 |     if (name.trim().length < 2) {
  69 |       setError("Scenario name must be at least 2 characters.");
  70 |       return;
  71 |     }
  72 |     setBusy(true);
  73 |     try {
  74 |       await onRunSingle(buildPayload());
  75 |     } catch (err) {
  76 |       setError(err instanceof Error ? err.message : "Failed to run scenario");
  77 |     } finally {
  78 |       setBusy(false);
  79 |     }
  80 |   };
  81 | 
  82 |   const handleCompare = async () => {
  83 |     setError(null);
  84 |     if (name.trim().length < 2) {
  85 |       setError("Scenario name must be at least 2 characters.");
  86 |       return;
  87 |     }
  88 |     setBusy(true);
  89 |     try {
  90 |       await onRunCompare(buildPayload());
  91 |     } catch (err) {
  92 |       setError(err instanceof Error ? err.message : "Failed to run comparison");
  93 |     } finally {
  94 |       setBusy(false);
  95 |     }
  96 |   };
  97 | 
  98 |   const inputClass =
  99 |     "w-full px-3 py-2 font-mono text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]";
 100 | 
 101 |   return (
 102 |     <div className="space-y-6">
 103 |       <div className="border-b border-[var(--rule)] pb-4">
 104 |         <h1 className="text-xl font-bold font-display text-[var(--ink)]">Scenario Builder</h1>
 105 |         <p className="text-xs text-[var(--ink-muted)] mt-1">
 106 |           Configure immutable simulation parameters bound to{" "}
 107 |           <span className="font-mono text-[var(--ink)]">{datasetVersionId}</span>. Firing a scenario automatically triggers proactive Earth Intelligence &amp; firefighter dispatch sizing when Auto-Dispatch is enabled.
 108 |         </p>
 109 |       </div>
 110 | 
 111 |       {error && (
 112 |         <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
 113 |           {error}
 114 |         </div>
 115 |       )}
 116 | 
 117 |       {/* Hyper-Detailed Incident Scenario Presets */}
 118 |       <section className="space-y-2">
 119 |         <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 120 |           <span>Incident Scenario Presets (4 Profiles)</span>
 121 |           <span>8 NWCG Units · 10 Assets · 5 Water Staging Nodes</span>
 122 |         </div>
 123 |         <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
 124 |           {SCENARIO_PRESETS.map((p) => {
 125 |             const active = activePresetId === p.presetId;
 126 |             return (
 127 |               <button
 128 |                 key={p.presetId}
 129 |                 type="button"
 130 |                 onClick={() => applyPreset(p)}
 131 |                 className={`text-left p-3.5 border transition-colors cursor-pointer ${
 132 |                   active
 133 |                     ? "border-[var(--fire)] bg-[var(--fire-soft)]"
 134 |                     : "border-[var(--rule)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
 135 |                 }`}
 136 |               >
 137 |                 <div className="flex items-center justify-between gap-2">
 138 |                   <span className="text-xs font-semibold font-display text-[var(--ink)]">
 139 |                     {p.label}
 140 |                   </span>
 141 |                   <span
 142 |                     className={`font-mono text-[10px] px-1.5 py-0.5 border shrink-0 ${
 143 |                       p.severityTag === "EXTREME" || p.severityTag === "HIGH"
 144 |                         ? "border-[var(--fire)] text-[var(--fire)]"
 145 |                         : p.severityTag === "LOW"
 146 |                           ? "border-[var(--sage)] text-[var(--sage-strong)]"
 147 |                           : "border-[var(--rule-strong)] text-[var(--ink-secondary)]"
 148 |                     }`}
 149 |                   >
 150 |                     {p.severityTag}
 151 |                   </span>
 152 |                 </div>
 153 |                 <p className="text-[11px] text-[var(--ink-muted)] mt-1.5 leading-snug">
 154 |                   {p.description}
 155 |                 </p>
 156 |                 <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono tnum text-[var(--ink-secondary)]">
 157 |                   <span>{p.windSpeedMps} m/s</span>
 158 |                   <span>{p.relativeHumidityPct}% RH</span>
 159 |                   <span>{p.temperatureC}°C</span>
 160 |                   <span>{p.ignitionCells.length} ign</span>
 161 |                 </div>
 162 |               </button>
 163 |             );
 164 |           })}
 165 |         </div>
 166 |       </section>
 167 | 
 168 |       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
 169 |         <section className="lg:col-span-2 surface p-5 space-y-4">
 170 |           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
 171 |             <label className="sm:col-span-2 space-y-1">
 172 |               <span className="text-[var(--ink-muted)]">Scenario Name</span>
 173 |               <input
 174 |                 type="text"
 175 |                 value={name}
 176 |                 onChange={(e) => setName(e.target.value)}
 177 |                 className="w-full px-3 py-2 border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 178 |               />
 179 |             </label>
 180 | 
 181 |             <label className="space-y-1">
 182 |               <span className="text-[var(--ink-muted)]">Ignition Row (0–63)</span>
 183 |               <input type="number" min={0} max={63} value={ignitionRow} onChange={(e) => setIgnitionRow(Number(e.target.value))} className={inputClass} />
 184 |             </label>
 185 |             <label className="space-y-1">
 186 |               <span className="text-[var(--ink-muted)]">Ignition Column (0–63)</span>
 187 |               <input type="number" min={0} max={63} value={ignitionCol} onChange={(e) => setIgnitionCol(Number(e.target.value))} className={inputClass} />
 188 |             </label>
 189 | 
 190 |             <label className="space-y-1">
 191 |               <span className="text-[var(--ink-muted)]">Wind Speed (m/s)</span>
 192 |               <input type="number" min={0} max={40} step={0.5} value={windSpeedMps} onChange={(e) => setWindSpeedMps(Number(e.target.value))} className={inputClass} />
 193 |             </label>
 194 |             <label className="space-y-1">
 195 |               <span className="text-[var(--ink-muted)]">Wind From Bearing (° · 225=SW)</span>
 196 |               <input type="number" min={0} max={360} value={windFromDeg} onChange={(e) => setWindFromDeg(Number(e.target.value))} className={inputClass} />
 197 |             </label>
 198 | 
 199 |             <label className="space-y-1">
 200 |               <span className="text-[var(--ink-muted)]">Temperature (°C)</span>
 201 |               <input type="number" min={-10} max={55} value={temperatureC} onChange={(e) => setTemperatureC(Number(e.target.value))} className={inputClass} />
 202 |             </label>
 203 |             <label className="space-y-1">
 204 |               <span className="text-[var(--ink-muted)]">Relative Humidity (%)</span>
 205 |               <input type="number" min={5} max={100} value={relativeHumidityPct} onChange={(e) => setRelativeHumidityPct(Number(e.target.value))} className={inputClass} />
 206 |             </label>
 207 | 
 208 |             <label className="space-y-1">
 209 |               <span className="text-[var(--ink-muted)]">Duration (minutes, up to 1440 / 24h)</span>
 210 |               <input type="number" min={30} max={1440} step={10} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className={inputClass} />
 211 |             </label>
 212 |             <label className="space-y-1">
 213 |               <span className="text-[var(--ink-muted)]">Fuel Moisture Multiplier</span>
 214 |               <input type="number" min={0.3} max={2.0} step={0.05} value={fuelMoistureMultiplier} onChange={(e) => setFuelMoistureMultiplier(Number(e.target.value))} className={inputClass} />
 215 |             </label>
 216 | 
 217 |             <label className="space-y-1">
 218 |               <span className="text-[var(--ink-muted)]">Dispatch Strategy</span>
 219 |               <select value={strategyId} onChange={(e) => setStrategyId(e.target.value as DispatchStrategyId)} className={inputClass}>
 220 |                 {Object.entries(STRATEGY_METADATA).map(([id, meta]) => (
 221 |                   <option key={id} value={id}>
 222 |                     {meta.level} — {meta.label}
 223 |                   </option>
 224 |                 ))}
 225 |               </select>
 226 |             </label>
 227 |             <label className="space-y-1">
 228 |               <span className="text-[var(--ink-muted)]">Reserve Units (L2/L3)</span>
 229 |               <input type="number" min={0} max={3} value={reserveUnitCount} onChange={(e) => setReserveUnitCount(Number(e.target.value))} className={inputClass} />
 230 |             </label>
 231 | 
 232 |             <label className="space-y-1 sm:col-span-2">
 233 |               <span className="text-[var(--ink-muted)]">Deterministic Random Seed</span>
 234 |               <input type="number" min={1} value={randomSeed} onChange={(e) => setRandomSeed(Number(e.target.value))} className={inputClass} />
 235 |             </label>
 236 |           </div>
 237 | 
 238 |           <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--rule)]">
 239 |             <button
 240 |               type="button"
 241 |               disabled={busy}
 242 |               onClick={handleSingle}
 243 |               className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
 244 |             >
 245 |               <Play className="w-3.5 h-3.5" />
 246 |               {busy ? "Executing..." : "Fire Scenario Quest"}
 247 |             </button>
 248 |             <button
 249 |               type="button"
 250 |               disabled={busy}
 251 |               onClick={handleCompare}
 252 |               className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--bg-terrain)] disabled:opacity-50 transition-colors cursor-pointer"
 253 |             >
 254 |               <GitCompare className="w-3.5 h-3.5" />
 255 |               Run Fair A / B / C Comparison
 256 |             </button>
 257 |           </div>
 258 |         </section>
 259 | 
 260 |         <section className="surface p-4">
 261 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 262 |             Saved Configurations ({scenarios.length})
 263 |           </h2>
 264 |           <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
 265 |             {scenarios.map((s) => (
 266 |               <div
 267 |                 key={s.scenarioId}
 268 |                 className="p-2.5 border border-[var(--rule)] bg-[var(--bg-subtle)] text-xs"
 269 |               >
 270 |                 <p className="font-medium text-[var(--ink)]">{s.name}</p>
 271 |                 <p className="text-[10px] font-mono text-[var(--ink-muted)] mt-1">
 272 |                   {s.strategyId} · {s.durationMinutes}m · seed {s.randomSeed}
 273 |                 </p>
 274 |                 <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 275 |                   hash {s.configHash.slice(0, 12)} · ({s.ignitionCells[0]?.row},{s.ignitionCells[0]?.col})
 276 |                 </p>
 277 |               </div>
 278 |             ))}
 279 |           </div>
 280 |         </section>
 281 |       </div>
 282 |     </div>
 283 |   );
 284 | }
 285 | 
```
