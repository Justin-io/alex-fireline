# Line-by-Line Atlas: `src/components/WindControlPanel.tsx`

- **File**: [`src/components/WindControlPanel.tsx`](../../src/components/WindControlPanel.tsx)
- **Total Lines**: `336`
- **Imports**: `2` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `1` · **Constants**: `1`



## Imports
- `L1–L1`: `import React, { useRef, useState } from "react";`
- `L2–L2`: `import { CloudRain, Flame, RotateCcw, Send, Wind } from "lucide-react";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L23–L24` | `COMPASS_DIRS` | `const COMPASS_DIRS = [` |

## Types, Interfaces & Enums
### export interface `LiveWeatherControls` (`L4–L11`)
- **Body (6 lines)**: `windSpeedMps: number;`, `windFromDeg: number;`, `windShiftPerHourDeg: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `precipitationMmPerHr: number;`

### interface `WindControlPanelProps` (`L13–L21`)
- **Body (7 lines)**: `value: LiveWeatherControls;`, `onChange: (next: LiveWeatherControls) => void;`, `onApplyToPhysics?: (next: LiveWeatherControls, note?: string`, `baseWindFromDeg?: number;`, `baseWindSpeedMps?: number;`, `applying?: boolean;`, `disabled?: boolean;`

## Function, Class & Component Breakdown
### export function `WindControlPanel` (`L34–L42`, 9 lines)
```ts
export function WindControlPanel(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useRef, useState } from "react";
   2 | import { CloudRain, Flame, RotateCcw, Send, Wind } from "lucide-react";
   3 | 
   4 | export interface LiveWeatherControls {
   5 |   windSpeedMps: number;
   6 |   windFromDeg: number;
   7 |   windShiftPerHourDeg: number;
   8 |   temperatureC: number;
   9 |   relativeHumidityPct: number;
  10 |   precipitationMmPerHr: number;
  11 | }
  12 | 
  13 | interface WindControlPanelProps {
  14 |   value: LiveWeatherControls;
  15 |   onChange: (next: LiveWeatherControls) => void;
  16 |   onApplyToPhysics?: (next: LiveWeatherControls, note?: string) => Promise<void>;
  17 |   baseWindFromDeg?: number;
  18 |   baseWindSpeedMps?: number;
  19 |   applying?: boolean;
  20 |   disabled?: boolean;
  21 | }
  22 | 
  23 | const COMPASS_DIRS = [
  24 |   { label: "N", deg: 0 },
  25 |   { label: "NE", deg: 45 },
  26 |   { label: "E", deg: 90 },
  27 |   { label: "SE", deg: 135 },
  28 |   { label: "S", deg: 180 },
  29 |   { label: "SW", deg: 225 },
  30 |   { label: "W", deg: 270 },
  31 |   { label: "NW", deg: 315 },
  32 | ];
  33 | 
  34 | export function WindControlPanel({
  35 |   value,
  36 |   onChange,
  37 |   onApplyToPhysics,
  38 |   baseWindFromDeg,
  39 |   baseWindSpeedMps,
  40 |   applying = false,
  41 |   disabled = false,
  42 | }: WindControlPanelProps) {
  43 |   const dialRef = useRef<SVGSVGElement>(null);
  44 |   const [dragging, setDragging] = useState(false);
  45 | 
  46 |   const setBearingFromPointer = (clientX: number, clientY: number) => {
  47 |     const svg = dialRef.current;
  48 |     if (!svg) return;
  49 |     const rect = svg.getBoundingClientRect();
  50 |     const cx = rect.left + rect.width / 2;
  51 |     const cy = rect.top + rect.height / 2;
  52 |     const dx = clientX - cx;
  53 |     const dy = clientY - cy;
  54 |     const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  55 |     onChange({ ...value, windFromDeg: Math.round(deg) });
  56 |   };
  57 | 
  58 |   const toDeg = Math.round((value.windFromDeg + 180) % 360);
  59 |   const arrowRad = ((toDeg - 90) * Math.PI) / 180;
  60 |   const fromRad = ((value.windFromDeg - 90) * Math.PI) / 180;
  61 |   const ax = 60 + Math.cos(arrowRad) * 34;
  62 |   const ay = 60 + Math.sin(arrowRad) * 34;
  63 |   const fx = 60 + Math.cos(fromRad) * 38;
  64 |   const fy = 60 + Math.sin(fromRad) * 38;
  65 | 
  66 |   const applyPreset = (patch: Partial<LiveWeatherControls>, note: string) => {
  67 |     const next = { ...value, ...patch };
  68 |     onChange(next);
  69 |     if (onApplyToPhysics && !disabled) {
  70 |       void onApplyToPhysics(next, note);
  71 |     }
  72 |   };
  73 | 
  74 |   return (
  75 |     <div className="surface p-3.5 space-y-3 text-xs">
  76 |       <div className="flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
  77 |         <span className="inline-flex items-center gap-1.5 font-display font-semibold text-[var(--ink)]">
  78 |           <Wind className="w-3.5 h-3.5 text-[var(--fire)]" />
  79 |           Live Wind &amp; Atmosphere Studio
  80 |         </span>
  81 |         <span className="font-mono text-[10px] tnum text-[var(--fire)]">
  82 |           {value.windSpeedMps.toFixed(1)} m/s · {Math.round(value.windFromDeg)}°→{toDeg}°
  83 |         </span>
  84 |       </div>
  85 | 
  86 |       {/* Interactive Compass Dial + Quick Cardinal Controls */}
  87 |       <div className="flex items-center gap-3">
  88 |         <svg
  89 |           ref={dialRef}
  90 |           viewBox="0 0 120 120"
  91 |           className="w-24 h-24 shrink-0 cursor-grab active:cursor-grabbing select-none touch-none"
  92 |           onPointerDown={(e) => {
  93 |             setDragging(true);
  94 |             (e.target as Element).setPointerCapture?.(e.pointerId);
  95 |             setBearingFromPointer(e.clientX, e.clientY);
  96 |           }}
  97 |           onPointerMove={(e) => {
  98 |             if (!dragging) return;
  99 |             setBearingFromPointer(e.clientX, e.clientY);
 100 |           }}
 101 |           onPointerUp={() => setDragging(false)}
 102 |           onPointerCancel={() => setDragging(false)}
 103 |         >
 104 |           <circle cx="60" cy="60" r="52" fill="var(--bg-subtle)" stroke="var(--rule-strong)" strokeWidth="1.5" />
 105 |           <circle cx="60" cy="60" r="38" fill="none" stroke="var(--rule)" strokeWidth="1" strokeDasharray="2 3" />
 106 |           {/* Cardinal labels */}
 107 |           <text x="60" y="17" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">N</text>
 108 |           <text x="104" y="63" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">E</text>
 109 |           <text x="60" y="109" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">S</text>
 110 |           <text x="16" y="63" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">W</text>
 111 | 
 112 |           {/* Base wind ghost line */}
 113 |           {typeof baseWindFromDeg === "number" && (
 114 |             <line
 115 |               x1="60"
 116 |               y1="60"
 117 |               x2={60 + Math.cos((((baseWindFromDeg + 180) - 90) * Math.PI) / 180) * 34}
 118 |               y2={60 + Math.sin((((baseWindFromDeg + 180) - 90) * Math.PI) / 180) * 34}
 119 |               stroke="#94a3b8"
 120 |               strokeWidth="1.5"
 121 |               strokeDasharray="3 3"
 122 |             />
 123 |           )}
 124 | 
 125 |           {/* Wind shaft blowing FROM -> TOWARD */}
 126 |           <line x1={fx} y1={fy} x2={ax} y2={ay} stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
 127 |           <circle cx={fx} cy={fy} r="4.5" fill="var(--bg-canvas)" stroke="#f97316" strokeWidth="2" />
 128 |           <circle cx={ax} cy={ay} r="3.5" fill="#f97316" />
 129 |           <circle cx="60" cy="60" r="2.2" fill="var(--ink)" />
 130 |         </svg>
 131 | 
 132 |         <div className="flex-1 space-y-2">
 133 |           <div className="grid grid-cols-4 gap-1">
 134 |             {COMPASS_DIRS.map((d) => (
 135 |               <button
 136 |                 key={d.label}
 137 |                 type="button"
 138 |                 onClick={() => onChange({ ...value, windFromDeg: d.deg })}
 139 |                 className={`py-0.5 text-[10px] font-mono border cursor-pointer ${
 140 |                   Math.abs(((value.windFromDeg - d.deg + 540) % 360) - 180) <= 15
 141 |                     ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] font-semibold"
 142 |                     : "border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 143 |                 }`}
 144 |               >
 145 |                 {d.label}
 146 |               </button>
 147 |             ))}
 148 |           </div>
 149 |           <div className="flex gap-1.5">
 150 |             <button
 151 |               type="button"
 152 |               onClick={() =>
 153 |                 applyPreset(
 154 |                   { windFromDeg: (value.windFromDeg + 180) % 360 },
 155 |                   `Instant 180° wind reversal to ${(value.windFromDeg + 180) % 360}°`,
 156 |                 )
 157 |               }
 158 |               className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 text-[10px] font-mono font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer"
 159 |             >
 160 |               <RotateCcw className="w-3 h-3" />
 161 |               +180° Flip
 162 |             </button>
 163 |             <button
 164 |               type="button"
 165 |               onClick={() =>
 166 |                 applyPreset(
 167 |                   {
 168 |                     windSpeedMps: 28,
 169 |                     relativeHumidityPct: 10,
 170 |                     temperatureC: 42,
 171 |                     precipitationMmPerHr: 0,
 172 |                   },
 173 |                   "Gale ember storm preset applied",
 174 |                 )
 175 |               }
 176 |               className="py-1 px-2 text-[10px] font-mono border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire-soft)] cursor-pointer"
 177 |               title="Gale ember storm (28 m/s, 42°C, 10% RH)"
 178 |             >
 179 |               <Flame className="w-3 h-3" />
 180 |             </button>
 181 |             <button
 182 |               type="button"
 183 |               onClick={() =>
 184 |                 applyPreset(
 185 |                   { precipitationMmPerHr: value.precipitationMmPerHr > 0 ? 0 : 12, relativeHumidityPct: 78 },
 186 |                   value.precipitationMmPerHr > 0 ? "Rain cleared" : "Heavy rain front (12 mm/hr)",
 187 |                 )
 188 |               }
 189 |               className={`py-1 px-2 text-[10px] font-mono border cursor-pointer ${
 190 |                 value.precipitationMmPerHr > 0
 191 |                   ? "border-sky-400 bg-sky-500/20 text-sky-400"
 192 |                   : "border-[var(--rule-strong)] text-[var(--ink-secondary)]"
 193 |               }`}
 194 |               title="Toggle heavy rain squall"
 195 |             >
 196 |               <CloudRain className="w-3 h-3" />
 197 |             </button>
 198 |           </div>
 199 |         </div>
 200 |       </div>
 201 | 
 202 |       {/* Sliders */}
 203 |       <div className="space-y-2 text-[10px] font-mono tnum">
 204 |         <label className="block space-y-0.5">
 205 |           <div className="flex justify-between text-[var(--ink-muted)]">
 206 |             <span>WIND SPEED</span>
 207 |             <span className="text-[var(--ink)]">
 208 |               {value.windSpeedMps.toFixed(1)} m/s ({(value.windSpeedMps * 3.6).toFixed(0)} km/h)
 209 |             </span>
 210 |           </div>
 211 |           <input
 212 |             type="range"
 213 |             min={0.5}
 214 |             max={40}
 215 |             step={0.5}
 216 |             value={value.windSpeedMps}
 217 |             onChange={(e) => onChange({ ...value, windSpeedMps: Number(e.target.value) })}
 218 |             className="w-full"
 219 |           />
 220 |         </label>
 221 | 
 222 |         <label className="block space-y-0.5">
 223 |           <div className="flex justify-between text-[var(--ink-muted)]">
 224 |             <span>BEARING (FROM)</span>
 225 |             <span className="text-[var(--ink)]">{Math.round(value.windFromDeg)}°</span>
 226 |           </div>
 227 |           <input
 228 |             type="range"
 229 |             min={0}
 230 |             max={359}
 231 |             step={1}
 232 |             value={Math.round(value.windFromDeg)}
 233 |             onChange={(e) => onChange({ ...value, windFromDeg: Number(e.target.value) })}
 234 |             className="w-full"
 235 |           />
 236 |         </label>
 237 | 
 238 |         <div className="grid grid-cols-2 gap-2">
 239 |           <label className="block space-y-0.5">
 240 |             <div className="flex justify-between text-[var(--ink-muted)]">
 241 |               <span>DRIFT/HR</span>
 242 |               <span className="text-[var(--ink)]">{value.windShiftPerHourDeg}°</span>
 243 |             </div>
 244 |             <input
 245 |               type="range"
 246 |               min={-45}
 247 |               max={45}
 248 |               step={1}
 249 |               value={value.windShiftPerHourDeg}
 250 |               onChange={(e) => onChange({ ...value, windShiftPerHourDeg: Number(e.target.value) })}
 251 |               className="w-full"
 252 |             />
 253 |           </label>
 254 |           <label className="block space-y-0.5">
 255 |             <div className="flex justify-between text-[var(--ink-muted)]">
 256 |               <span>RAIN</span>
 257 |               <span className="text-[var(--ink)]">{value.precipitationMmPerHr.toFixed(1)} mm/h</span>
 258 |             </div>
 259 |             <input
 260 |               type="range"
 261 |               min={0}
 262 |               max={25}
 263 |               step={0.5}
 264 |               value={value.precipitationMmPerHr}
 265 |               onChange={(e) => onChange({ ...value, precipitationMmPerHr: Number(e.target.value) })}
 266 |               className="w-full"
 267 |             />
 268 |           </label>
 269 |         </div>
 270 | 
 271 |         <div className="grid grid-cols-2 gap-2">
 272 |           <label className="block space-y-0.5">
 273 |             <div className="flex justify-between text-[var(--ink-muted)]">
 274 |               <span>TEMP</span>
 275 |               <span className="text-[var(--ink)]">{value.temperatureC}°C</span>
 276 |             </div>
 277 |             <input
 278 |               type="range"
 279 |               min={5}
 280 |               max={52}
 281 |               step={1}
 282 |               value={value.temperatureC}
 283 |               onChange={(e) => onChange({ ...value, temperatureC: Number(e.target.value) })}
 284 |               className="w-full"
 285 |             />
 286 |           </label>
 287 |           <label className="block space-y-0.5">
 288 |             <div className="flex justify-between text-[var(--ink-muted)]">
 289 |               <span>HUMIDITY</span>
 290 |               <span className="text-[var(--ink)]">{value.relativeHumidityPct}%</span>
 291 |             </div>
 292 |             <input
 293 |               type="range"
 294 |               min={5}
 295 |               max={98}
 296 |               step={1}
 297 |               value={value.relativeHumidityPct}
 298 |               onChange={(e) => onChange({ ...value, relativeHumidityPct: Number(e.target.value) })}
 299 |               className="w-full"
 300 |             />
 301 |           </label>
 302 |         </div>
 303 |       </div>
 304 | 
 305 |       {onApplyToPhysics && (
 306 |         <div className="flex items-center gap-2 pt-1">
 307 |           <button
 308 |             type="button"
 309 |             disabled={disabled || applying}
 310 |             onClick={() => void onApplyToPhysics(value)}
 311 |             className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-40"
 312 |           >
 313 |             <Send className="w-3 h-3" />
 314 |             {applying ? "Applying..." : "Apply to Live Physics"}
 315 |           </button>
 316 |           {typeof baseWindFromDeg === "number" && typeof baseWindSpeedMps === "number" && (
 317 |             <button
 318 |               type="button"
 319 |               disabled={disabled || applying}
 320 |               onClick={() =>
 321 |                 applyPreset(
 322 |                   { windFromDeg: baseWindFromDeg, windSpeedMps: baseWindSpeedMps, precipitationMmPerHr: 0 },
 323 |                   "Restored wind to base scenario values",
 324 |                 )
 325 |               }
 326 |               className="py-1.5 px-2.5 text-[10px] font-mono border border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
 327 |             >
 328 |               Base
 329 |             </button>
 330 |           )}
 331 |         </div>
 332 |       )}
 333 |     </div>
 334 |   );
 335 | }
 336 | 
```
