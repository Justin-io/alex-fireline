# Line-by-Line Atlas: `src/components/UnknownDatasetLabPanel.tsx`

- **File**: [`src/components/UnknownDatasetLabPanel.tsx`](../../src/components/UnknownDatasetLabPanel.tsx)
- **Total Lines**: `394`
- **Imports**: `4` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `3` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useRef, useState } from "react";`
- `L2–L2`: `import { AlertTriangle, CheckCircle2, FileUp, ShieldAlert, Sparkles } from "lucide-react";`
- `L3–L3`: `import type { UniversalUnknownAnalysis } from "../core/universalBlackoutAdapter";`
- `L4–L4`: `import { EChartBox } from "./EChartBox";`

## Types, Interfaces & Enums
### interface `UnknownPanelProps` (`L6–L16`)
- **Body (9 lines)**: `dark: boolean;`, `oodStressTests: Record<string, unknown> \| null;`, `conformalSummary: Record<string, Record<string, { q90Residua`, `dawidSkeneBenchmark: {`, `clean: { sources: Record<string, { tpr: number; fpr: number;`, `rogueInvertedDroneB: { rogueSourcesDetected: string[]; sourc`, `} \| null;`, `futureExtrapolation: Record<string, { enkfOnly: { rocAuc: nu`, `scenarioOodChecks: Record<string, { maxPsi: number; regime: `

## Function, Class & Component Breakdown
### const fn `DEMO_MESSY_CSV` (`L18–L34`, 17 lines)
- **Calls**: `join`, `push`

### function `MiniGridCanvas` (`L36–L36`, 1 lines)
```ts
function MiniGridCanvas({ grid, label, colorMode }: { grid: number[]; label: string; colorMode: "fire" | "new" | "unc" })
```
- **Calls**: *(none)*

### export function `UnknownDatasetLabPanel` (`L76–L83`, 8 lines)
```ts
export function UnknownDatasetLabPanel(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useRef, useState } from "react";
   2 | import { AlertTriangle, CheckCircle2, FileUp, ShieldAlert, Sparkles } from "lucide-react";
   3 | import type { UniversalUnknownAnalysis } from "../core/universalBlackoutAdapter";
   4 | import { EChartBox } from "./EChartBox";
   5 | 
   6 | interface UnknownPanelProps {
   7 |   dark: boolean;
   8 |   oodStressTests: Record<string, unknown> | null;
   9 |   conformalSummary: Record<string, Record<string, { q90Residual: number; empiricalCov90Set: number; empiricalCov90Interval: number }>> | null;
  10 |   dawidSkeneBenchmark: {
  11 |     clean: { sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  12 |     rogueInvertedDroneB: { rogueSourcesDetected: string[]; sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  13 |   } | null;
  14 |   futureExtrapolation: Record<string, { enkfOnly: { rocAuc: number; logLoss: number }; causalBlend: { rocAuc: number; logLoss: number } }> | null;
  15 |   scenarioOodChecks: Record<string, { maxPsi: number; regime: string; psiWind: number; psiHumidity: number; psiThermal: number }> | null;
  16 | }
  17 | 
  18 | const DEMO_MESSY_CSV = (() => {
  19 |   const rows = ["sensor_id,grid_id,obs_step,heat_pct,wind_mph,temp_fahrenheit,alt_ft"];
  20 |   for (let i = 0; i < 42; i++) {
  21 |     const hot = i % 3 === 0;
  22 |     const cid = `C${2000 + i}`;
  23 |     rows.push(`UAV_NEW_1,${cid},20,${hot ? 84 + (i % 8) : 14 + (i % 9)},${18 + (i % 6)},${82 + (i % 5)},6200`);
  24 |     rows.push(`SAT_EXT_2,${cid},20,${hot ? 79 + (i % 10) : 18 + (i % 10)},${19 + (i % 5)},${83 + (i % 4)},6210`);
  25 |     rows.push(`TWR_EXT_3,${cid},20,${hot ? 88 + (i % 7) : 10 + (i % 8)},${17 + (i % 5)},${81 + (i % 5)},6195`);
  26 |     // Rogue unseen sensor emits inverted signal!
  27 |     rows.push(`ROGUE_SEN_X,${cid},20,${hot ? 9 + (i % 7) : 87 + (i % 8)},${18 + (i % 6)},${82 + (i % 4)},6205`);
  28 |   }
  29 |   rows.push("UAV_NEW_1,C2000,20,-999,20,84,6200");
  30 |   rows.push("SAT_EXT_2,C2001,20,165,20,84,6200");
  31 |   rows.push("TWR_EXT_3,C2002,20,NA,20,84,6200");
  32 |   rows.push("UAV_NEW_1,C2000,20,84,18,82,6200");
  33 |   return rows.join("\n");
  34 | })();
  35 | 
  36 | function MiniGridCanvas({ grid, label, colorMode }: { grid: number[]; label: string; colorMode: "fire" | "new" | "unc" }) {
  37 |   const ref = useRef<HTMLCanvasElement>(null);
  38 |   useEffect(() => {
  39 |     const canvas = ref.current;
  40 |     if (!canvas) return;
  41 |     const ctx = canvas.getContext("2d");
  42 |     if (!ctx) return;
  43 |     const scale = 4;
  44 |     const size = 64 * scale;
  45 |     canvas.width = size;
  46 |     canvas.height = size;
  47 |     const img = ctx.createImageData(size, size);
  48 |     const buf = img.data;
  49 |     for (let r = 0; r < 64; r++) {
  50 |       for (let c = 0; c < 64; c++) {
  51 |         const t = Math.max(0, Math.min(1, grid[r * 64 + c] ?? 0));
  52 |         let R = 20, G = 24, B = 32;
  53 |         if (colorMode === "fire") { R = 20 + t * 235; G = 22 + t * 130; B = 28 + (1 - t) * 16; }
  54 |         else if (colorMode === "new") { R = 18 + t * 235; G = 38 + t * 135; B = 58 - t * 28; }
  55 |         else { R = 24 + t * 155; G = 34 + t * 70; B = 64 + t * 185; }
  56 |         const dy = (63 - r) * scale;
  57 |         const dx = c * scale;
  58 |         for (let py = 0; py < scale; py++) {
  59 |           for (let px = 0; px < scale; px++) {
  60 |             const p = ((dy + py) * size + (dx + px)) * 4;
  61 |             buf[p] = R; buf[p + 1] = G; buf[p + 2] = B; buf[p + 3] = 255;
  62 |           }
  63 |         }
  64 |       }
  65 |     }
  66 |     ctx.putImageData(img, 0, 0);
  67 |   }, [grid, colorMode]);
  68 |   return (
  69 |     <div className="relative rounded-[12px] overflow-hidden border border-[var(--rule)] bg-[#0b0d0c]">
  70 |       <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/75 text-[9px] font-mono text-white">{label}</div>
  71 |       <canvas ref={ref} className="w-full aspect-square" style={{ imageRendering: "pixelated" }} />
  72 |     </div>
  73 |   );
  74 | }
  75 | 
  76 | export function UnknownDatasetLabPanel({
  77 |   dark,
  78 |   oodStressTests,
  79 |   conformalSummary,
  80 |   dawidSkeneBenchmark,
  81 |   futureExtrapolation,
  82 |   scenarioOodChecks,
  83 | }: UnknownPanelProps) {
  84 |   const [samples, setSamples] = useState<string[]>([]);
  85 |   const [result, setResult] = useState<UniversalUnknownAnalysis | null>(null);
  86 |   const [busy, setBusy] = useState(false);
  87 |   const [err, setErr] = useState<string | null>(null);
  88 | 
  89 |   useEffect(() => {
  90 |     fetch("/v1/blackout/unknown-samples")
  91 |       .then((r) => (r.ok ? r.json() : { items: [] }))
  92 |       .then((j) => setSamples(j.items ?? []))
  93 |       .catch(() => {});
  94 |   }, []);
  95 | 
  96 |   const submitRaw = async (fileName: string, content: string) => {
  97 |     setBusy(true);
  98 |     setErr(null);
  99 |     try {
 100 |       const r = await fetch("/v1/blackout/ingest-unknown", {
 101 |         method: "POST",
 102 |         headers: { "Content-Type": "application/json" },
 103 |         body: JSON.stringify({ fileName, content }),
 104 |       });
 105 |       const j = await r.json();
 106 |       if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
 107 |       setResult(j as UniversalUnknownAnalysis);
 108 |     } catch (e) {
 109 |       setErr(e instanceof Error ? e.message : String(e));
 110 |     } finally {
 111 |       setBusy(false);
 112 |     }
 113 |   };
 114 | 
 115 |   const runRealSample = async (name: string) => {
 116 |     setBusy(true);
 117 |     setErr(null);
 118 |     try {
 119 |       const r = await fetch(`/v1/blackout/run-sample/${encodeURIComponent(name)}`, { method: "POST" });
 120 |       const j = await r.json();
 121 |       if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
 122 |       setResult(j as UniversalUnknownAnalysis);
 123 |     } catch (e) {
 124 |       setErr(e instanceof Error ? e.message : String(e));
 125 |     } finally {
 126 |       setBusy(false);
 127 |     }
 128 |   };
 129 | 
 130 |   const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
 131 |     const file = e.target.files?.[0];
 132 |     if (!file) return;
 133 |     const reader = new FileReader();
 134 |     reader.onload = () => {
 135 |       if (typeof reader.result === "string") void submitRaw(file.name, reader.result);
 136 |     };
 137 |     reader.readAsText(file);
 138 |   };
 139 | 
 140 |   const dsBarOption = useMemo(() => {
 141 |     if (!result?.dawidSkene.active) return {};
 142 |     const srcs = result.dawidSkene.sources;
 143 |     return {
 144 |       grid: { left: 95, right: 18, top: 18, bottom: 26 },
 145 |       tooltip: { trigger: "axis" },
 146 |       xAxis: { type: "value", min: 0, max: 1, name: "Trust" },
 147 |       yAxis: { type: "category", data: srcs.map((s) => s.sourceId) },
 148 |       series: [{
 149 |         type: "bar",
 150 |         data: srcs.map((s) => ({
 151 |           value: s.trust,
 152 |           itemStyle: { color: s.inverted ? "#ef4444" : s.trust > 0.7 ? "#10b981" : "#f59e0b" },
 153 |         })),
 154 |         label: { show: true, position: "right", fontSize: 10, color: dark ? "#e2e8f0" : "#0f172a" },
 155 |       }],
 156 |     };
 157 |   }, [result, dark]);
 158 | 
 159 |   const dsBenchOption = useMemo(() => {
 160 |     if (!dawidSkeneBenchmark) return {};
 161 |     const keys = Object.keys(dawidSkeneBenchmark.clean.sources);
 162 |     return {
 163 |       grid: { left: 48, right: 16, top: 28, bottom: 26 },
 164 |       tooltip: { trigger: "axis" },
 165 |       legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
 166 |       xAxis: { type: "category", data: keys },
 167 |       yAxis: { type: "value", min: 0, max: 1 },
 168 |       series: [
 169 |         { name: "Clean CAL01 Trust", type: "bar", data: keys.map((k) => dawidSkeneBenchmark.clean.sources[k]?.trust ?? 0), itemStyle: { color: "#10b981" } },
 170 |         { name: "Rogue Inverted DRONE_B", type: "bar", data: keys.map((k) => dawidSkeneBenchmark.rogueInvertedDroneB.sources[k]?.trust ?? 0), itemStyle: { color: "#ef4444" } },
 171 |       ],
 172 |     };
 173 |   }, [dawidSkeneBenchmark, dark]);
 174 | 
 175 |   const extBlack = oodStressTests?.extremeBlackout_CAL01_t42 as { packetsRetainedPct?: number; burning?: { rocAuc: number }; affected?: { rocAuc: number }; new60?: { rocAuc: number } } | undefined;
 176 |   const rogueT = oodStressTests?.rogueInvertedDroneB_CAL01_t42 as { rogueSourcesDetected?: string[]; droneBTrust?: number; burning?: { rocAuc: number }; affected?: { rocAuc: number } } | undefined;
 177 | 
 178 |   return (
 179 |     <div className="space-y-4">
 180 |       {/* v3 OOD & Generalization Proof Strip */}
 181 |       <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
 182 |         <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
 183 |           <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
 184 |             <ShieldAlert className="w-3.5 h-3.5" /> Zero-Label Dawid-Skene Rogue Proof
 185 |           </div>
 186 |           {dawidSkeneBenchmark ? (
 187 |             <EChartBox option={dsBenchOption} height={155} dark={dark} />
 188 |           ) : (
 189 |             <div className="text-[var(--ink-muted)]">Available after v3 training artifact loads.</div>
 190 |           )}
 191 |         </div>
 192 | 
 193 |         <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
 194 |           <div className="text-sky-400 font-semibold">OOD Stress Tests (Zero Fake Truth)</div>
 195 |           {extBlack && (
 196 |             <div>
 197 |               <strong className="text-[var(--ink)]">Extreme Blackout (-60% + SE wipe):</strong>{" "}
 198 |               {extBlack.packetsRetainedPct}% pkt kept → Burn AUC={extBlack.burning?.rocAuc.toFixed(4)}, Aff AUC={extBlack.affected?.rocAuc.toFixed(4)}, New60 AUC={extBlack.new60?.rocAuc.toFixed(4)}
 199 |             </div>
 200 |           )}
 201 |           {rogueT && (
 202 |             <div>
 203 |               <strong className="text-[var(--ink)]">Rogue Inverted DRONE_B:</strong>{" "}
 204 |               detected [{rogueT.rogueSourcesDetected?.join(", ")}] (trust={rogueT.droneBTrust}) → Burn AUC={rogueT.burning?.rocAuc.toFixed(4)}, Aff AUC={rogueT.affected?.rocAuc.toFixed(4)}
 205 |             </div>
 206 |           )}
 207 |           {futureExtrapolation && (
 208 |             <div>
 209 |               <strong className="text-[var(--ink)]">Future Extrap (Train t≤42 → 54,66):</strong>{" "}
 210 |               Burn AUC={futureExtrapolation.burning_now?.causalBlend.rocAuc.toFixed(4)}, Aff AUC={futureExtrapolation.affected_now?.causalBlend.rocAuc.toFixed(4)}, New60 AUC={futureExtrapolation.new_affected_6?.causalBlend.rocAuc.toFixed(4)}
 211 |             </div>
 212 |           )}
 213 |           {scenarioOodChecks && (
 214 |             <div className="pt-1 border-t border-[var(--rule)]/50 text-[var(--ink-muted)]">
 215 |               PSI Checks:{" "}
 216 |               {Object.entries(scenarioOodChecks)
 217 |                 .map(([k, v]) => `${k}=${v.maxPsi.toFixed(3)}(${v.regime.replace("_DISTRIBUTION", "").replace("_SHIFT", "")})`)
 218 |                 .join(" · ")}
 219 |             </div>
 220 |           )}
 221 |         </div>
 222 | 
 223 |         <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
 224 |           <div className="text-violet-400 font-semibold">Spatial Conformal Guarantees (STACI 90%)</div>
 225 |           {conformalSummary ? (
 226 |             <table className="w-full">
 227 |               <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
 228 |                 <tr>
 229 |                   <th className="text-left py-0.5">Target</th>
 230 |                   <th className="text-right py-0.5">Perim q90</th>
 231 |                   <th className="text-right py-0.5">Blk q90</th>
 232 |                   <th className="text-right py-0.5">Cov90</th>
 233 |                 </tr>
 234 |               </thead>
 235 |               <tbody>
 236 |                 {(["burning_now", "affected_now", "new_affected_3", "new_affected_6"] as const).map((t) => (
 237 |                   <tr key={t} className="border-b border-[var(--rule)]/30">
 238 |                     <td className="py-0.5">{t.replace("affected_", "aff_")}</td>
 239 |                     <td className="py-0.5 text-right">{conformalSummary[t]?.perimeter?.q90Residual.toFixed(3)}</td>
 240 |                     <td className="py-0.5 text-right">{conformalSummary[t]?.blackout?.q90Residual.toFixed(3)}</td>
 241 |                     <td className="py-0.5 text-right text-emerald-400">{((conformalSummary[t]?.global?.empiricalCov90Set ?? 0) * 100).toFixed(1)}%</td>
 242 |                   </tr>
 243 |                 ))}
 244 |               </tbody>
 245 |             </table>
 246 |           ) : (
 247 |             <div className="text-[var(--ink-muted)]">Conformal bounds load with v3 artifact.</div>
 248 |           )}
 249 |         </div>
 250 |       </div>
 251 | 
 252 |       {/* Universal Unknown-Dataset Dropzone */}
 253 |       <div className="rounded-[14px] border border-dashed border-[var(--rule-strong)] bg-[var(--bg-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
 254 |         <div className="space-y-0.5">
 255 |           <div className="flex items-center gap-2 text-xs font-mono font-semibold">
 256 |             <Sparkles className="w-3.5 h-3.5 text-[var(--fire)]" />
 257 |             Test Any Unknown Dataset (Offline Schema-Agnostic Adapter)
 258 |           </div>
 259 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 260 |             Upload any CSV / JSON / GeoJSON / 64×64 chip — auto-infers columns, normalizes mixed units (`ft/mph/°F/K/pct`), strips `-999/NA`, detects rogue sensors via Dawid-Skene EM, checks PSI OOD shift.
 261 |           </p>
 262 |         </div>
 263 |         <div className="flex flex-wrap items-center gap-2">
 264 |           <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono bg-[var(--fire)] text-white cursor-pointer hover:opacity-90">
 265 |             <FileUp className="w-3.5 h-3.5" /> Upload File
 266 |             <input type="file" accept=".csv,.tsv,.json,.geojson,.txt" onChange={handleFile} className="hidden" />
 267 |           </label>
 268 |           <button
 269 |             type="button"
 270 |             disabled={busy}
 271 |             onClick={() => void submitRaw("stress_rogue_messy.csv", DEMO_MESSY_CSV)}
 272 |             className="px-3 py-1.5 rounded-full text-[11px] font-mono border border-rose-500/50 bg-rose-500/15 text-rose-300 cursor-pointer"
 273 |           >
 274 |             Run Messy + Rogue CSV
 275 |           </button>
 276 |           {samples.map((s) => (
 277 |             <button
 278 |               key={s}
 279 |               type="button"
 280 |               disabled={busy}
 281 |               onClick={() => void runRealSample(s)}
 282 |               className="px-3 py-1.5 rounded-full text-[11px] font-mono border border-sky-500/50 bg-sky-500/15 text-sky-300 cursor-pointer"
 283 |             >
 284 |               {s.replace("NDWS-REAL-", "").replace(".json", "")}
 285 |             </button>
 286 |           ))}
 287 |         </div>
 288 |       </div>
 289 | 
 290 |       {err && (
 291 |         <div className="p-3 rounded-[12px] border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-300">{err}</div>
 292 |       )}
 293 |       {busy && <div className="text-xs font-mono text-[var(--ink-muted)]">Running universal adapter + Dawid-Skene EM + PSI check…</div>}
 294 | 
 295 |       {result && (
 296 |         <div className="space-y-3 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4">
 297 |           <div className="flex flex-wrap items-center justify-between gap-2">
 298 |             <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
 299 |               <span className="font-semibold text-[var(--ink)]">{result.fileName}</span>
 300 |               <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">{result.detectedFormat}</span>
 301 |               <span
 302 |                 className={`px-2 py-0.5 rounded-full border ${
 303 |                   result.oodCheck.regime === "IN_DISTRIBUTION"
 304 |                     ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
 305 |                     : result.oodCheck.regime === "MODERATE_SHIFT"
 306 |                       ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
 307 |                       : "bg-rose-500/15 text-rose-300 border-rose-500/30"
 308 |                 }`}
 309 |               >
 310 |                 {result.oodCheck.regime} (PSI={result.oodCheck.maxPsi.toFixed(3)})
 311 |               </span>
 312 |               <span className="text-[var(--ink-muted)]">
 313 |                 {result.cleanRecordCount}/{result.rawRecordCount} clean · {result.duplicatesDropped} dup · {result.sentinelsRemoved} sentinel · {result.outliersFlagged} MAD outliers
 314 |               </span>
 315 |             </div>
 316 |           </div>
 317 | 
 318 |           {result.recommendations.length > 0 && (
 319 |             <div className="space-y-1 text-[10px] font-mono">
 320 |               {result.recommendations.map((rec, i) => (
 321 |                 <div key={i} className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
 322 |                   {rec.toLowerCase().includes("rogue") || rec.toLowerCase().includes("severe") ? (
 323 |                     <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
 324 |                   ) : (
 325 |                     <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
 326 |                   )}
 327 |                   <span>{rec}</span>
 328 |                 </div>
 329 |               ))}
 330 |             </div>
 331 |           )}
 332 | 
 333 |           {result.zeroShotGrid && (
 334 |             <div className="space-y-2">
 335 |               <div className="text-[11px] font-mono text-[var(--ink-secondary)]">
 336 |                 Zero-Shot 64×64 Forecast: {result.zeroShotGrid.activePrevCells} active → +{result.zeroShotGrid.expectedNew30m} ha (30m) / +{result.zeroShotGrid.expectedNew60m} ha (60m) @ {result.zeroShotGrid.windSpeedMs} m/s from {result.zeroShotGrid.windFromDeg}°
 337 |               </div>
 338 |               <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
 339 |                 <MiniGridCanvas grid={result.zeroShotGrid.pPrevActive} label="Active Input" colorMode="fire" />
 340 |                 <MiniGridCanvas grid={result.zeroShotGrid.pNew30m} label="Zero-Shot +30m" colorMode="new" />
 341 |                 <MiniGridCanvas grid={result.zeroShotGrid.pNew60m} label="Zero-Shot +60m" colorMode="new" />
 342 |                 <MiniGridCanvas grid={result.zeroShotGrid.uncertainty} label="Uncertainty" colorMode="unc" />
 343 |               </div>
 344 |             </div>
 345 |           )}
 346 | 
 347 |           <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
 348 |             {result.columnProfiles.length > 0 && (
 349 |               <div className="lg:col-span-7 overflow-x-auto">
 350 |                 <table className="w-full text-[10px] font-mono">
 351 |                   <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
 352 |                     <tr>
 353 |                       <th className="text-left py-1">Column</th>
 354 |                       <th className="text-left py-1">Inferred Role</th>
 355 |                       <th className="text-left py-1">Unit Fix</th>
 356 |                       <th className="text-right py-1">NA</th>
 357 |                       <th className="text-right py-1">Sent</th>
 358 |                       <th className="text-right py-1">MAD</th>
 359 |                       <th className="text-right py-1">Range</th>
 360 |                     </tr>
 361 |                   </thead>
 362 |                   <tbody>
 363 |                     {result.columnProfiles.map((cp) => (
 364 |                       <tr key={cp.rawName} className="border-b border-[var(--rule)]/30">
 365 |                         <td className="py-1 font-semibold">{cp.rawName}</td>
 366 |                         <td className="py-1 text-sky-400">{cp.inferredRole}</td>
 367 |                         <td className="py-1 text-emerald-400">{cp.unitDetected ?? "—"}</td>
 368 |                         <td className="py-1 text-right">{cp.missingCount}</td>
 369 |                         <td className="py-1 text-right">{cp.sentinelCount}</td>
 370 |                         <td className="py-1 text-right">{cp.outlierCount}</td>
 371 |                         <td className="py-1 text-right text-[var(--ink-muted)]">
 372 |                           {cp.min !== null && cp.max !== null ? `${cp.min}..${cp.max}` : "text"}
 373 |                         </td>
 374 |                       </tr>
 375 |                     ))}
 376 |                   </tbody>
 377 |                 </table>
 378 |               </div>
 379 |             )}
 380 |             {result.dawidSkene.active && (
 381 |               <div className="lg:col-span-5 rounded-[12px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-2.5">
 382 |                 <div className="text-[10px] font-mono text-[var(--ink-secondary)] mb-1">
 383 |                   Unsupervised Dawid-Skene Trust ({result.dawidSkene.multiSourceGroups} groups)
 384 |                 </div>
 385 |                 <EChartBox option={dsBarOption} height={175} dark={dark} />
 386 |               </div>
 387 |             )}
 388 |           </div>
 389 |         </div>
 390 |       )}
 391 |     </div>
 392 |   );
 393 | }
 394 | 
```
