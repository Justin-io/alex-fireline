# Line-by-Line Atlas: `src/views/DatasetsView.tsx`

- **File**: [`src/views/DatasetsView.tsx`](../../src/views/DatasetsView.tsx)
- **Total Lines**: `951`
- **Imports**: `5` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `1`



## Imports
- `L1–L1`: `import React, { useEffect, useState } from "react";`
- `L2–L11`: `import {   AlertTriangle,   CheckCircle2,   Download,   Loader2,   Sparkles,   Terminal,   Upload,   XCircle, } from "lucide-react";`
- `L12–L12`: `import { DatasetVersion } from "../core/contracts";`
- `L13–L13`: `import type { DatasetInspectResult } from "../core/dataset";`
- `L14–L24`: `import {   api,   type AntigravityCleanResponse,   type AntigravityStatusPayload,   type BenchmarkSummaryItem,   type CleanedDatasetRecord,   typ`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L34–L35` | `REAL_LOCATION_PRESETS` | `const REAL_LOCATION_PRESETS = [` |

## Types, Interfaces & Enums
### interface `DatasetsViewProps` (`L26–L32`)
- **Body (5 lines)**: `dataset: DatasetVersion;`, `availableDatasets?: Array<{ datasetVersionId: string; name: `, `onSelectDataset?: (datasetVersionId: string) => void;`, `onDatasetCreated?: (dataset: DatasetVersion, note?: string) `, `onIngestRealLocation?: (lat?: number, lon?: number, name?: s`

## Function, Class & Component Breakdown
### export function `DatasetsView` (`L41–L47`, 7 lines)
```ts
export function DatasetsView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useState } from "react";
   2 | import {
   3 |   AlertTriangle,
   4 |   CheckCircle2,
   5 |   Download,
   6 |   Loader2,
   7 |   Sparkles,
   8 |   Terminal,
   9 |   Upload,
  10 |   XCircle,
  11 | } from "lucide-react";
  12 | import { DatasetVersion } from "../core/contracts";
  13 | import type { DatasetInspectResult } from "../core/dataset";
  14 | import {
  15 |   api,
  16 |   type AntigravityCleanResponse,
  17 |   type AntigravityStatusPayload,
  18 |   type BenchmarkSummaryItem,
  19 |   type CleanedDatasetRecord,
  20 |   type ImportedCatalogPayload,
  21 |   type NasaSummaryPayload,
  22 |   type RealIngestResponse,
  23 |   type UnknownDataMlIdPayload,
  24 | } from "../lib/api";
  25 | 
  26 | interface DatasetsViewProps {
  27 |   dataset: DatasetVersion;
  28 |   availableDatasets?: Array<{ datasetVersionId: string; name: string; sourceClass: string }>;
  29 |   onSelectDataset?: (datasetVersionId: string) => void;
  30 |   onDatasetCreated?: (dataset: DatasetVersion, note?: string) => void;
  31 |   onIngestRealLocation?: (lat?: number, lon?: number, name?: string) => Promise<RealIngestResponse>;
  32 | }
  33 | 
  34 | const REAL_LOCATION_PRESETS = [
  35 |   { label: "Nilgiris / Ooty", lat: 11.4162, lon: 76.6914 },
  36 |   { label: "Bandipur Reserve", lat: 11.6664, lon: 76.6292 },
  37 |   { label: "Pacific Palisades CA", lat: 34.0489, lon: -118.526 },
  38 |   { label: "Blue Mountains NSW", lat: -33.715, lon: 150.312 },
  39 | ];
  40 | 
  41 | export function DatasetsView({
  42 |   dataset,
  43 |   availableDatasets = [],
  44 |   onSelectDataset,
  45 |   onDatasetCreated,
  46 |   onIngestRealLocation,
  47 | }: DatasetsViewProps) {
  48 |   const [inspectResult, setInspectResult] = useState<DatasetInspectResult | null>(null);
  49 |   const [inspectError, setInspectError] = useState<string | null>(null);
  50 |   const [manifestSha, setManifestSha] = useState<string | null>(null);
  51 | 
  52 |   // Raw / Unknown data buffer + unknown-data cleaner state
  53 |   const [rawFileName, setRawFileName] = useState<string>("unknown-data.txt");
  54 |   const [rawContent, setRawContent] = useState<string>("");
  55 |   const [agyStatus, setAgyStatus] = useState<AntigravityStatusPayload | null>(null);
  56 |   const [cleaning, setCleaning] = useState<boolean>(false);
  57 |   const [cleanError, setCleanError] = useState<string | null>(null);
  58 |   const [cleanResult, setCleanResult] = useState<AntigravityCleanResponse | null>(null);
  59 |   const [mlIdResult, setMlIdResult] = useState<UnknownDataMlIdPayload | null>(null);
  60 |   const [identifyingMl, setIdentifyingMl] = useState<boolean>(false);
  61 |   const [applyingId, setApplyingId] = useState<string | null>(null);
  62 |   const [applyNotice, setApplyNotice] = useState<string | null>(null);
  63 |   const [importedCatalog, setImportedCatalog] = useState<ImportedCatalogPayload | null>(null);
  64 |   const [nasaSummary, setNasaSummary] = useState<NasaSummaryPayload | null>(null);
  65 |   const [syncingNasa, setSyncingNasa] = useState<boolean>(false);
  66 |   const [benchmarks, setBenchmarks] = useState<BenchmarkSummaryItem[]>([]);
  67 |   const [ingestLat, setIngestLat] = useState<string>("11.4162");
  68 |   const [ingestLon, setIngestLon] = useState<string>("76.6914");
  69 |   const [ingestName, setIngestName] = useState<string>("Nilgiris / Ooty Real Terrain");
  70 |   const [ingestingReal, setIngestingReal] = useState<boolean>(false);
  71 | 
  72 |   const refreshAgyStatus = async () => {
  73 |     try {
  74 |       const [status, catalog, nasa, bench] = await Promise.all([
  75 |         api.getAntigravityStatus(),
  76 |         api.getImportedCatalog().catch(() => null),
  77 |         api.getNasaSummary().catch(() => null),
  78 |         api.getBenchmarks().catch(() => null),
  79 |       ]);
  80 |       setAgyStatus(status);
  81 |       if (catalog) setImportedCatalog(catalog);
  82 |       if (nasa) setNasaSummary(nasa);
  83 |       if (bench) setBenchmarks(bench.items);
  84 |     } catch {
  85 |       setAgyStatus(null);
  86 |     }
  87 |   };
  88 | 
  89 |   const handleIngestReal = async (latVal?: number, lonVal?: number, labelVal?: string) => {
  90 |     if (!onIngestRealLocation) return;
  91 |     const lat = latVal ?? Number(ingestLat);
  92 |     const lon = lonVal ?? Number(ingestLon);
  93 |     if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
  94 |       setCleanError("Enter valid latitude and longitude coordinates.");
  95 |       return;
  96 |     }
  97 |     setIngestingReal(true);
  98 |     setCleanError(null);
  99 |     setApplyNotice(null);
 100 |     try {
 101 |       const res = await onIngestRealLocation(lat, lon, labelVal ?? (ingestName.trim() || undefined));
 102 |       setApplyNotice(
 103 |         `Ingested ${res.datasetVersion.datasetVersionId} (real DEM + OSM + Open-Meteo)${
 104 |           res.comparison ? ` & ran A/B/C: ${res.comparison.baselineBurnedHa} ha → ${res.comparison.runs[2]?.burnedHectares} ha` : ""
 105 |         }.`,
 106 |       );
 107 |     } catch (err) {
 108 |       setCleanError(err instanceof Error ? err.message : "Failed to ingest real location");
 109 |     } finally {
 110 |       setIngestingReal(false);
 111 |     }
 112 |   };
 113 | 
 114 |   const handleSyncNasa = async () => {
 115 |     setSyncingNasa(true);
 116 |     setCleanError(null);
 117 |     try {
 118 |       const res = await api.syncNasaFeeds();
 119 |       setNasaSummary((prev) => ({ ...(prev ?? res), ...res }));
 120 |       if (res.nasaPowerDatasetVersionId && onSelectDataset) {
 121 |         onSelectDataset(res.nasaPowerDatasetVersionId);
 122 |         setApplyNotice(`Synced NASA EONET (${res.eonetTotal} events) + POWER (${res.powerHourlyCount}h) → ${res.nasaPowerDatasetVersionId}.`);
 123 |       }
 124 |     } catch (err) {
 125 |       setCleanError(err instanceof Error ? err.message : "Failed to sync NASA feeds");
 126 |     } finally {
 127 |       setSyncingNasa(false);
 128 |     }
 129 |   };
 130 | 
 131 |   useEffect(() => {
 132 |     void refreshAgyStatus();
 133 |   }, []);
 134 | 
 135 |   const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
 136 |     setInspectError(null);
 137 |     setCleanError(null);
 138 |     setCleanResult(null);
 139 |     setApplyNotice(null);
 140 |     const file = e.target.files?.[0];
 141 |     if (!file) return;
 142 |     if (file.size > 4_000_000) {
 143 |       setInspectError("File exceeds 4 MB inspection limit in browser.");
 144 |       return;
 145 |     }
 146 |     const text = await file.text();
 147 |     setRawFileName(file.name);
 148 |     setRawContent(text);
 149 |     try {
 150 |       const res = await api.inspectDataset(file.name, text);
 151 |       setInspectResult(res);
 152 |       if (res.mlIdentification) setMlIdResult(res.mlIdentification);
 153 |     } catch (err) {
 154 |       setInspectError(err instanceof Error ? err.message : "Failed to inspect file");
 155 |     }
 156 |   };
 157 | 
 158 |   const handleAnalyzeWithAntigravity = async () => {
 159 |     const trimmed = rawContent.trim();
 160 |     if (!trimmed) {
 161 |       setCleanError("Upload a file or paste unknown/raw data first.");
 162 |       return;
 163 |     }
 164 |     setCleanError(null);
 165 |     setApplyNotice(null);
 166 |     setCleaning(true);
 167 |     try {
 168 |       const res = await api.cleanUnknownDataWithAntigravity({
 169 |         fileName: rawFileName.trim() || "unknown-data.txt",
 170 |         content: rawContent,
 171 |         applyToActiveDataset: true,
 172 |         baseDatasetVersionId: dataset.datasetVersionId,
 173 |       });
 174 |       setCleanResult(res);
 175 |       setInspectResult(res.afterInspect);
 176 |       if (res.datasetVersion) {
 177 |         onDatasetCreated?.(
 178 |           res.datasetVersion,
 179 |           res.appliedSummary ?? `Switched active dataset to ${res.datasetVersion.datasetVersionId}`,
 180 |         );
 181 |         setApplyNotice(res.appliedSummary ?? `Active dataset switched to ${res.datasetVersion.datasetVersionId}.`);
 182 |       }
 183 |       await refreshAgyStatus();
 184 |     } catch (err) {
 185 |       setCleanError(err instanceof Error ? err.message : "Unknown-data cleaner failed");
 186 |     } finally {
 187 |       setCleaning(false);
 188 |     }
 189 |   };
 190 | 
 191 |   const handleApplyCleanedRecord = async (rec: CleanedDatasetRecord) => {
 192 |     setApplyingId(rec.cleanedId);
 193 |     setCleanError(null);
 194 |     setApplyNotice(null);
 195 |     try {
 196 |       const res = await api.applyCleanedDataset(rec.cleanedId, dataset.datasetVersionId);
 197 |       onDatasetCreated?.(res.datasetVersion, res.summary);
 198 |       setApplyNotice(res.summary);
 199 |       await refreshAgyStatus();
 200 |     } catch (err) {
 201 |       setCleanError(err instanceof Error ? err.message : "Failed to apply cleaned dataset");
 202 |     } finally {
 203 |       setApplyingId(null);
 204 |     }
 205 |   };
 206 | 
 207 |   const handleManifest = async () => {
 208 |     const res = await api.getDatasetManifest(dataset.datasetVersionId);
 209 |     setManifestSha(String(res.sha256 ?? ""));
 210 |   };
 211 | 
 212 |   const isSuspiciousOrUnknown = Boolean(
 213 |     inspectResult &&
 214 |       (inspectResult.format === "UNKNOWN" ||
 215 |         inspectResult.readinessEstimate !== "READY" ||
 216 |         inspectResult.duplicateRows > 0 ||
 217 |         inspectResult.missingValues > 0),
 218 |   );
 219 | 
 220 |   const readiness = dataset.readiness;
 221 | 
 222 |   return (
 223 |     <div className="space-y-6">
 224 |       <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
 225 |         <div>
 226 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Dataset Intelligence</h1>
 227 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 228 |             {dataset.datasetVersionId} · {dataset.gridSpec.width}×{dataset.gridSpec.height} · {dataset.gridSpec.cellSizeM} m · {dataset.gridSpec.crs}
 229 |           </p>
 230 |         </div>
 231 |         <div className="flex flex-wrap items-center gap-2">
 232 |           {availableDatasets.length > 1 && onSelectDataset && (
 233 |             <select
 234 |               aria-label="Active dataset version"
 235 |               value={dataset.datasetVersionId}
 236 |               onChange={(e) => onSelectDataset(e.target.value)}
 237 |               className="px-2.5 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 238 |             >
 239 |               {availableDatasets.map((d) => (
 240 |                 <option key={d.datasetVersionId} value={d.datasetVersionId}>
 241 |                   {d.datasetVersionId} ({d.sourceClass})
 242 |                 </option>
 243 |               ))}
 244 |             </select>
 245 |           )}
 246 |           <button
 247 |             type="button"
 248 |             onClick={handleManifest}
 249 |             className="px-3 py-2 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
 250 |           >
 251 |             Verify SHA-256 Manifest
 252 |           </button>
 253 |           <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white transition-colors cursor-pointer">
 254 |             <Upload className="w-3.5 h-3.5" />
 255 |             Inspect CSV / JSON / Unknown
 256 |             <input type="file" accept=".csv,.json,.geojson,.txt,.tsv,.ndjson,.log" onChange={handleFile} className="hidden" />
 257 |           </label>
 258 |         </div>
 259 |       </div>
 260 | 
 261 |       <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
 262 |         <div className="p-4">
 263 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Readiness Gate Status</p>
 264 |           <div className="flex items-center gap-2 mt-1.5">
 265 |             {readiness.status === "READY" ? (
 266 |               <CheckCircle2 className="w-5 h-5 text-[var(--sage)]" />
 267 |             ) : readiness.status === "DEGRADED" ? (
 268 |               <AlertTriangle className="w-5 h-5 text-[var(--fire)]" />
 269 |             ) : (
 270 |               <XCircle className="w-5 h-5 text-[var(--fire)]" />
 271 |             )}
 272 |             <span className="text-xl font-bold font-mono text-[var(--ink)]">{readiness.status}</span>
 273 |           </div>
 274 |           <p className="text-[11px] text-[var(--ink-muted)] mt-1">
 275 |             {dataset.sourceClass === "LIVE_INGESTED"
 276 |               ? "LIVE_INGESTED · real-world ingested data"
 277 |               : "UPLOADED · validated dataset"}
 278 |           </p>
 279 |         </div>
 280 | 
 281 |         <div className="p-4">
 282 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Spatial Footprint &amp; Hash</p>
 283 |           <p className="text-lg font-mono font-semibold text-[var(--ink)] mt-1.5">
 284 |             6.4 × 6.4 km (40.96 km²)
 285 |           </p>
 286 |           <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-1">
 287 |             gridHash: {dataset.gridSpec.gridHash}
 288 |           </p>
 289 |         </div>
 290 | 
 291 |         <div className="p-4">
 292 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Alignment &amp; Offline Ready</p>
 293 |           <p className="text-sm font-mono text-[var(--ink)] mt-1.5">
 294 |             {dataset.gridSpec.alignmentPolicy}
 295 |           </p>
 296 |           <p className="text-[11px] text-[var(--sage-strong)] mt-1">
 297 |             Cached locally · Zero network required
 298 |           </p>
 299 |         </div>
 300 |       </div>
 301 | 
 302 |       {manifestSha && (
 303 |         <div className="px-4 py-2.5 border border-[var(--sage)] bg-[var(--sage-soft)] text-xs font-mono text-[var(--sage-strong)] break-all">
 304 |           Verified Manifest SHA-256: {manifestSha}
 305 |         </div>
 306 |       )}
 307 | 
 308 |       {inspectError && (
 309 |         <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
 310 |           {inspectError}
 311 |         </div>
 312 |       )}
 313 | 
 314 |       {inspectResult && (
 315 |         <section className={`surface p-4 space-y-3 text-xs ${isSuspiciousOrUnknown ? "border-[var(--fire)]" : ""}`}>
 316 |           <div className="flex flex-wrap items-center justify-between gap-2">
 317 |             <h2 className="font-semibold text-[var(--ink)]">
 318 |               Inspection Report: {inspectResult.fileName}
 319 |             </h2>
 320 |             <div className="flex items-center gap-2">
 321 |               <span className="font-mono text-[var(--fire)]">{inspectResult.readinessEstimate}</span>
 322 |               <button
 323 |                 type="button"
 324 |                 onClick={() => void handleAnalyzeWithAntigravity()}
 325 |                 disabled={cleaning || !agyStatus?.available || !rawContent.trim()}
 326 |                 className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white transition-colors cursor-pointer"
 327 |               >
 328 |                 {cleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
 329 |                 {cleaning ? "Cleaning unknown data…" : "Analyse Unknown Data"}
 330 |               </button>
 331 |             </div>
 332 |           </div>
 333 |           <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[var(--ink-secondary)]">
 334 |             <div>Format: {inspectResult.format}</div>
 335 |             <div>Rows: {inspectResult.rowCount}</div>
 336 |             <div>Duplicates: {inspectResult.duplicateRows}</div>
 337 |             <div>Missing: {inspectResult.missingValues}</div>
 338 |           </div>
 339 |           <p className="text-[var(--ink-muted)]">CRS: {inspectResult.crsDetected ?? "Not detected"}</p>
 340 |           <ul className="list-disc pl-5 text-[var(--ink-secondary)] space-y-0.5">
 341 |             {inspectResult.notes.map((n, i) => (
 342 |               <li key={i}>{n}</li>
 343 |             ))}
 344 |           </ul>
 345 |         </section>
 346 |       )}
 347 | 
 348 |       {/* Unknown-data cleaner: Antigravity CLI with built-in local ML fallback */}
 349 |       <section className="surface p-4 space-y-3">
 350 |         <div className="flex flex-wrap items-start justify-between gap-3">
 351 |           <div>
 352 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
 353 |               <Terminal className="w-4 h-4 text-[var(--fire)]" />
 354 |               Antigravity CLI / Local ML — Unknown Data Analyser &amp; Cleaner
 355 |             </h2>
 356 |             <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 357 |               Uses this device&apos;s sandboxed <code className="font-mono">agy</code> agent when available, otherwise the built-in local ML classifier, cleaner, sorter, and router (no API key or external tools required). Routes raw, malformed, or already-cleaned data to the matching FIRELINE layer or archives it as metadata.
 358 |             </p>
 359 |           </div>
 360 |           <span
 361 |             className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider border ${
 362 |               agyStatus?.available
 363 |                 ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 364 |                 : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 365 |             }`}
 366 |           >
 367 |             {!agyStatus?.available
 368 |               ? "CLEANER UNAVAILABLE"
 369 |               : agyStatus.effectiveMode === "antigravity-cli"
 370 |                 ? `CLI READY · ${agyStatus.binaryName}`
 371 |                 : `LOCAL ML READY · ${agyStatus.localMlModelVersion ?? agyStatus.effectiveMode}`}
 372 |           </span>
 373 |         </div>
 374 | 
 375 |         <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
 376 |           <div className="md:col-span-4 space-y-2">
 377 |             <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 378 |               File Name
 379 |             </label>
 380 |             <input
 381 |               type="text"
 382 |               value={rawFileName}
 383 |               onChange={(e) => setRawFileName(e.target.value)}
 384 |               placeholder="raw_weather_dump.txt"
 385 |               className="w-full px-3 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 386 |             />
 387 |             <p className="text-[10px] text-[var(--ink-muted)]">
 388 |               Max inline size: {Math.round((agyStatus?.maxInputBytes ?? 85000) / 1000)} KB. Accepts CSV, JSON, GeoJSON, TSV, NDJSON, logs, or raw text.
 389 |             </p>
 390 |           </div>
 391 |           <div className="md:col-span-8 space-y-2">
 392 |             <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 393 |               Raw / Unknown Data Payload
 394 |             </label>
 395 |             <textarea
 396 |               value={rawContent}
 397 |               onChange={(e) => setRawContent(e.target.value)}
 398 |               rows={5}
 399 |               placeholder="Paste raw CSV/JSON/GeoJSON/unstructured records here, or upload a file above…"
 400 |               className="w-full px-3 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 401 |             />
 402 |           </div>
 403 |         </div>
 404 | 
 405 |         <div className="flex flex-wrap items-center justify-between gap-2">
 406 |           <p className="text-[11px] text-[var(--ink-muted)] font-mono">
 407 |             {rawContent ? `${new TextEncoder().encode(rawContent).length.toLocaleString()} bytes staged` : "No payload staged"}
 408 |           </p>
 409 |           <button
 410 |             type="button"
 411 |             onClick={async () => {
 412 |               if (!rawContent.trim()) return;
 413 |               setIdentifyingMl(true);
 414 |               setCleanError(null);
 415 |               try {
 416 |                 const res = await api.identifyUnknownDataMl(rawFileName.trim() || "unknown-data.txt", rawContent);
 417 |                 setMlIdResult(res);
 418 |               } catch (err) {
 419 |                 setCleanError(err instanceof Error ? err.message : "ML identification failed");
 420 |               } finally {
 421 |                 setIdentifyingMl(false);
 422 |               }
 423 |             }}
 424 |             disabled={identifyingMl || !rawContent.trim()}
 425 |             className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] hover:opacity-90 disabled:opacity-45 transition-colors cursor-pointer"
 426 |           >
 427 |             {identifyingMl ? "Identifying…" : "Identify with ML (<1 ms)"}
 428 |           </button>
 429 |           <button
 430 |             type="button"
 431 |             onClick={() => void handleAnalyzeWithAntigravity()}
 432 |             disabled={cleaning || !agyStatus?.available || !rawContent.trim()}
 433 |             className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white transition-colors cursor-pointer"
 434 |           >
 435 |             {cleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
 436 |             {cleaning ? "Running unknown-data cleaner…" : "Analyse & Clean Unknown Data"}
 437 |           </button>
 438 |         </div>
 439 | 
 440 |         {mlIdResult && (
 441 |           <div className={`px-3 py-2.5 border text-xs space-y-1.5 ${
 442 |             mlIdResult.isOutOfDistribution
 443 |               ? "border-amber-500 bg-[var(--bg-terrain)]"
 444 |               : "border-[var(--sage)] bg-[var(--sage-soft)]"
 445 |           }`}>
 446 |             <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
 447 |               <span className="font-semibold text-[var(--ink)]">
 448 |                 ML Identifier: {mlIdResult.predictedClass} ({Math.round(mlIdResult.confidence * 100)}%)
 449 |                 {mlIdResult.isOutOfDistribution ? " · OOD" : ""}
 450 |               </span>
 451 |               <span className="text-[10px] text-[var(--ink-muted)]">
 452 |                 {mlIdResult.detectedFormat} · {mlIdResult.modelVersion} · {mlIdResult.inferenceMs} ms
 453 |               </span>
 454 |             </div>
 455 |             <div className="flex flex-wrap gap-2 font-mono text-[10px] text-[var(--ink-secondary)]">
 456 |               {mlIdResult.top3.map((c) => (
 457 |                 <span key={c.className} className="px-1.5 py-0.5 border border-[var(--rule)] bg-[var(--bg-surface)]">
 458 |                   {c.className}: {(c.probability * 100).toFixed(1)}%
 459 |                 </span>
 460 |               ))}
 461 |             </div>
 462 |             <p className="text-[11px] text-[var(--ink-secondary)]">{mlIdResult.recommendedAction}</p>
 463 |             {mlIdResult.qualityHints.length > 0 && (
 464 |               <p className="text-[10px] font-mono text-[var(--fire)]">Signals: {mlIdResult.qualityHints.join(" · ")}</p>
 465 |             )}
 466 |           </div>
 467 |         )}
 468 | 
 469 |         {cleanError && (
 470 |           <div className="px-3 py-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
 471 |             {cleanError}
 472 |           </div>
 473 |         )}
 474 | 
 475 |         {applyNotice && (
 476 |           <div className="px-3 py-2 border border-[var(--sage)] bg-[var(--sage-soft)] text-xs text-[var(--sage-strong)]">
 477 |             {applyNotice}
 478 |           </div>
 479 |         )}
 480 | 
 481 |         {cleanResult && (
 482 |           <div className="border border-[var(--sage)] bg-[var(--bg-canvas)] p-4 space-y-3 text-xs">
 483 |             <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
 484 |               <div>
 485 |                 <p className="font-semibold text-[var(--ink)]">
 486 |                   Cleaned Output: {cleanResult.record.cleanedFileName}
 487 |                 </p>
 488 |                 <p className="text-[11px] text-[var(--ink-muted)] font-mono mt-0.5">
 489 |                   {cleanResult.record.analysis.dataType} · {cleanResult.record.analysis.domainCategory} · {cleanResult.record.analysis.inputCondition} · {Math.round(cleanResult.record.analysis.confidence * 100)}% conf · {cleanResult.record.durationMs} ms
 490 |                 </p>
 491 |               </div>
 492 |               <div className="flex items-center gap-2">
 493 |                 <a
 494 |                   href={api.getCleanedDatasetDownloadUrl(cleanResult.record.cleanedId)}
 495 |                   className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
 496 |                 >
 497 |                   <Download className="w-3 h-3" />
 498 |                   Download
 499 |                 </a>
 500 |                 <button
 501 |                   type="button"
 502 |                   onClick={() => void handleApplyCleanedRecord(cleanResult.record)}
 503 |                   disabled={
 504 |                     applyingId === cleanResult.record.cleanedId ||
 505 |                     cleanResult.routing.targetSection === "metadataOnly" ||
 506 |                     !cleanResult.routing.autoApply
 507 |                   }
 508 |                   title={
 509 |                     cleanResult.routing.targetSection === "metadataOnly" || !cleanResult.routing.autoApply
 510 |                       ? cleanResult.routing.reason
 511 |                       : "Apply cleaned data to the active dataset"
 512 |                   }
 513 |                   className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--sage-strong)] text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
 514 |                 >
 515 |                   {applyingId === cleanResult.record.cleanedId ? "Applying…" : "Re-Apply to App"}
 516 |                 </button>
 517 |               </div>
 518 |             </div>
 519 | 
 520 |             <p className="text-[var(--ink-secondary)] leading-relaxed">{cleanResult.record.analysis.summary}</p>
 521 |             <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 522 |               ML route: {cleanResult.routing.mlClass} ({Math.round(cleanResult.routing.mlConfidence * 100)}%) → {cleanResult.routing.targetSection}
 523 |               {cleanResult.routing.sortKeys.length > 0 ? ` · sorted by ${cleanResult.routing.sortKeys.join(", ")}` : ""} · {cleanResult.routing.reason}
 524 |             </p>
 525 | 
 526 |             <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
 527 |               <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
 528 |                 <span className="text-[var(--ink-muted)] block text-[10px]">READINESS</span>
 529 |                 {cleanResult.record.beforeReadiness} → <span className="text-[var(--sage-strong)]">{cleanResult.record.afterReadiness}</span>
 530 |               </div>
 531 |               <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
 532 |                 <span className="text-[var(--ink-muted)] block text-[10px]">ROWS</span>
 533 |                 {cleanResult.record.analysis.rowCountBefore} → {cleanResult.record.analysis.rowCountAfter}
 534 |               </div>
 535 |               <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
 536 |                 <span className="text-[var(--ink-muted)] block text-[10px]">DUPLICATES</span>
 537 |                 {cleanResult.record.beforeDuplicates} → {cleanResult.record.afterDuplicates}
 538 |               </div>
 539 |               <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
 540 |                 <span className="text-[var(--ink-muted)] block text-[10px]">MISSING</span>
 541 |                 {cleanResult.record.beforeMissing} → {cleanResult.record.afterMissing}
 542 |               </div>
 543 |             </div>
 544 | 
 545 |             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
 546 |               <div>
 547 |                 <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Issues Found</p>
 548 |                 <ul className="list-disc pl-4 text-[11px] text-[var(--ink-secondary)] space-y-0.5">
 549 |                   {(cleanResult.record.analysis.issuesFound.length > 0
 550 |                     ? cleanResult.record.analysis.issuesFound
 551 |                     : ["No anomalies detected; canonical verification completed."]
 552 |                   ).map((issue, idx) => (
 553 |                     <li key={idx}>{issue}</li>
 554 |                   ))}
 555 |                 </ul>
 556 |               </div>
 557 |               <div>
 558 |                 <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Cleaning Actions</p>
 559 |                 <ul className="list-disc pl-4 text-[11px] text-[var(--ink-secondary)] space-y-0.5">
 560 |                   {(cleanResult.record.analysis.cleaningActions.length > 0
 561 |                     ? cleanResult.record.analysis.cleaningActions
 562 |                     : ["Verified structure and formatting."]
 563 |                   ).map((action, idx) => (
 564 |                     <li key={idx}>{action}</li>
 565 |                   ))}
 566 |                 </ul>
 567 |               </div>
 568 |             </div>
 569 | 
 570 |             <div>
 571 |               <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">
 572 |                 Cleaned Data Preview ({cleanResult.record.analysis.cleanedFormat})
 573 |               </p>
 574 |               <pre className="p-2.5 max-h-56 overflow-auto text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-surface)] text-[var(--ink)] whitespace-pre-wrap">
 575 |                 {cleanResult.record.analysis.cleanedContent.slice(0, 4000)}
 576 |                 {cleanResult.record.analysis.cleanedContent.length > 4000 ? "\n…(truncated in preview; download for full file)" : ""}
 577 |               </pre>
 578 |             </div>
 579 |           </div>
 580 |         )}
 581 | 
 582 |         {agyStatus && agyStatus.cleanedDatasets.length > 0 && (
 583 |           <div className="pt-2 border-t border-[var(--rule)] overflow-x-auto">
 584 |             <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
 585 |               Persisted Cleaned Datasets ({agyStatus.cleanedDatasets.length})
 586 |             </p>
 587 |             <table className="w-full text-[11px]">
 588 |               <thead>
 589 |                 <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 590 |                   <th className="py-1.5 pr-2 font-medium">File</th>
 591 |                   <th className="py-1.5 pr-2 font-medium">Type / Domain</th>
 592 |                   <th className="py-1.5 pr-2 font-medium">Condition</th>
 593 |                   <th className="py-1.5 pr-2 font-medium">Applied As</th>
 594 |                   <th className="py-1.5 text-right font-medium">Actions</th>
 595 |                 </tr>
 596 |               </thead>
 597 |               <tbody className="divide-y divide-[var(--rule)] font-mono">
 598 |                 {agyStatus.cleanedDatasets.map((rec) => (
 599 |                   <tr key={rec.cleanedId}>
 600 |                     <td className="py-2 pr-2 text-[var(--ink)]">{rec.cleanedFileName}</td>
 601 |                     <td className="py-2 pr-2 text-[var(--ink-secondary)]">
 602 |                       {rec.analysis.dataType} / {rec.analysis.domainCategory}
 603 |                     </td>
 604 |                     <td className="py-2 pr-2 text-[var(--fire)]">{rec.analysis.inputCondition}</td>
 605 |                     <td className="py-2 pr-2 text-[var(--sage-strong)]">
 606 |                       {rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply)
 607 |                         ? `metadata only (${rec.routing.targetSection})`
 608 |                         : rec.appliedDatasetVersionId ?? rec.routing?.targetSection ?? "stored"}
 609 |                     </td>
 610 |                     <td className="py-2 text-right whitespace-nowrap space-x-2">
 611 |                       <a
 612 |                         href={api.getCleanedDatasetDownloadUrl(rec.cleanedId)}
 613 |                         className="underline text-[var(--ink-secondary)] hover:text-[var(--fire)]"
 614 |                       >
 615 |                         Download
 616 |                       </a>
 617 |                       <button
 618 |                         type="button"
 619 |                         onClick={() => void handleApplyCleanedRecord(rec)}
 620 |                         disabled={
 621 |                           applyingId === rec.cleanedId ||
 622 |                           Boolean(rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply))
 623 |                         }
 624 |                         title={
 625 |                           rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply)
 626 |                             ? rec.routing.reason
 627 |                             : "Apply cleaned data to the active dataset"
 628 |                         }
 629 |                         className="underline text-[var(--sage-strong)] hover:text-[var(--fire)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
 630 |                       >
 631 |                         Use in App
 632 |                       </button>
 633 |                     </td>
 634 |                   </tr>
 635 |                 ))}
 636 |               </tbody>
 637 |             </table>
 638 |           </div>
 639 |         )}
 640 |       </section>
 641 | 
 642 |       {onIngestRealLocation && (
 643 |         <section className="surface p-4 space-y-3">
 644 |           <div className="flex flex-wrap items-start justify-between gap-2">
 645 |             <div>
 646 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 647 |                 Ingest Real Location (DEM + OpenStreetMap + Open-Meteo)
 648 |               </h2>
 649 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 650 |                 Build a real 64×64 wildfire grid for anywhere on Earth using AWS Terrarium SRTM elevation, live OpenStreetMap roads/water/assets, and Open-Meteo hourly weather — then auto-run A/B/C containment comparison.
 651 |               </p>
 652 |             </div>
 653 |             <div className="flex flex-wrap gap-1.5">
 654 |               {REAL_LOCATION_PRESETS.map((p) => (
 655 |                 <button
 656 |                   key={p.label}
 657 |                   type="button"
 658 |                   disabled={ingestingReal}
 659 |                   onClick={() => {
 660 |                     setIngestLat(String(p.lat));
 661 |                     setIngestLon(String(p.lon));
 662 |                     setIngestName(p.label);
 663 |                     void handleIngestReal(p.lat, p.lon, p.label);
 664 |                   }}
 665 |                   className="px-2 py-1 text-[10px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] cursor-pointer disabled:opacity-45"
 666 |                 >
 667 |                   {p.label}
 668 |                 </button>
 669 |               ))}
 670 |             </div>
 671 |           </div>
 672 |           <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
 673 |             <div className="sm:col-span-3">
 674 |               <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">LAT</label>
 675 |               <input
 676 |                 type="text"
 677 |                 value={ingestLat}
 678 |                 onChange={(e) => setIngestLat(e.target.value)}
 679 |                 className="w-full px-2.5 py-1.5 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
 680 |               />
 681 |             </div>
 682 |             <div className="sm:col-span-3">
 683 |               <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">LON</label>
 684 |               <input
 685 |                 type="text"
 686 |                 value={ingestLon}
 687 |                 onChange={(e) => setIngestLon(e.target.value)}
 688 |                 className="w-full px-2.5 py-1.5 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
 689 |               />
 690 |             </div>
 691 |             <div className="sm:col-span-4">
 692 |               <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">SECTOR NAME</label>
 693 |               <input
 694 |                 type="text"
 695 |                 value={ingestName}
 696 |                 onChange={(e) => setIngestName(e.target.value)}
 697 |                 className="w-full px-2.5 py-1.5 text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
 698 |               />
 699 |             </div>
 700 |             <div className="sm:col-span-2">
 701 |               <button
 702 |                 type="button"
 703 |                 disabled={ingestingReal}
 704 |                 onClick={() => void handleIngestReal()}
 705 |                 className="w-full px-3 py-1.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white cursor-pointer"
 706 |               >
 707 |                 {ingestingReal ? "Ingesting…" : "Ingest Real"}
 708 |               </button>
 709 |             </div>
 710 |           </div>
 711 |         </section>
 712 |       )}
 713 | 
 714 |       {nasaSummary && (
 715 |         <section className="surface p-4 space-y-3">
 716 |           <div className="flex flex-wrap items-center justify-between gap-2">
 717 |             <div>
 718 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 719 |                 NASA Live Feeds &amp; Key Status
 720 |               </h2>
 721 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono">
 722 |                 EONET: {nasaSummary.eonetTotal} wildfires ({nasaSummary.eonetOpen} open) · POWER Ooty: {nasaSummary.powerHourlyCount}h / {nasaSummary.powerDailyCount}d
 723 |                 {nasaSummary.nasaApiKeyConfigured ? " · NASA_API_KEY SET" : ""}
 724 |                 {nasaSummary.firmsMapKeyConfigured ? " · FIRMS_MAP_KEY SET" : ""}
 725 |               </p>
 726 |             </div>
 727 |             <div className="flex items-center gap-2">
 728 |               {nasaSummary.nasaPowerDatasetVersionId && onSelectDataset && (
 729 |                 <button
 730 |                   type="button"
 731 |                   onClick={() => onSelectDataset(nasaSummary.nasaPowerDatasetVersionId!)}
 732 |                   className="px-2.5 py-1.5 text-[11px] font-medium border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] cursor-pointer hover:opacity-90"
 733 |                 >
 734 |                   Use {nasaSummary.nasaPowerDatasetVersionId}
 735 |                 </button>
 736 |               )}
 737 |               <button
 738 |                 type="button"
 739 |                 onClick={() => void handleSyncNasa()}
 740 |                 disabled={syncingNasa}
 741 |                 className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
 742 |               >
 743 |                 {syncingNasa ? "Syncing NASA…" : "Sync NASA Feeds"}
 744 |               </button>
 745 |             </div>
 746 |           </div>
 747 |           {nasaSummary.recentOpenEvents.length > 0 && (
 748 |             <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] font-mono text-[var(--ink-secondary)]">
 749 |               {nasaSummary.recentOpenEvents.slice(0, 6).map((ev) => (
 750 |                 <div key={ev.id} className="px-2.5 py-1.5 border border-[var(--rule)] bg-[var(--bg-canvas)] truncate">
 751 |                   <span className="text-[var(--fire)]">OPEN</span> · {ev.title}
 752 |                 </div>
 753 |               ))}
 754 |             </div>
 755 |           )}
 756 |         </section>
 757 |       )}
 758 | 
 759 |       {benchmarks.length > 0 && (
 760 |         <section className="surface p-4 space-y-2 overflow-x-auto">
 761 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 762 |             Real Historical Wildfire Benchmarks (Local CSVs)
 763 |           </h2>
 764 |           <table className="w-full text-[11px]">
 765 |             <thead>
 766 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 767 |                 <th className="py-1.5 pr-2 font-medium">Dataset</th>
 768 |                 <th className="py-1.5 pr-2 font-medium">Source</th>
 769 |                 <th className="py-1.5 text-right font-medium">Rows</th>
 770 |               </tr>
 771 |             </thead>
 772 |             <tbody className="divide-y divide-[var(--rule)]">
 773 |               {benchmarks.map((b) => (
 774 |                 <tr key={b.id}>
 775 |                   <td className="py-1.5 pr-2 font-medium text-[var(--ink)]">{b.name}</td>
 776 |                   <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--ink-muted)]">{b.source}</td>
 777 |                   <td className="py-1.5 text-right font-mono tnum text-[var(--sage-strong)]">{b.rows}</td>
 778 |                 </tr>
 779 |               ))}
 780 |             </tbody>
 781 |           </table>
 782 |         </section>
 783 |       )}
 784 | 
 785 |       {importedCatalog?.imported && importedCatalog.sources.length > 0 && (
 786 |         <section className="surface p-4 space-y-3 overflow-x-auto">
 787 |           <div className="flex flex-wrap items-start justify-between gap-2">
 788 |             <div>
 789 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
 790 |                 Imported Fireline Catalog ({importedCatalog.sources.length} sources · {importedCatalog.assets.length} asset refs)
 791 |               </h2>
 792 |               <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
 793 |                 {importedCatalog.importedFrom} · Canonical grid:{" "}
 794 |                 {importedCatalog.gridSpecs[0]
 795 |                   ? `${importedCatalog.gridSpecs[0].grid_spec_id} (${importedCatalog.gridSpecs[0].width}×${importedCatalog.gridSpecs[0].height}, ${importedCatalog.gridSpecs[0].cell_size_m} m)`
 796 |                   : "N/A"}
 797 |               </p>
 798 |             </div>
 799 |             <span className="px-2 py-1 text-[10px] font-mono border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]">
 800 |               METADATA ONLY — RAW FILES NOT IN ZIP
 801 |             </span>
 802 |           </div>
 803 |           {importedCatalog.note && (
 804 |             <p className="text-[11px] text-[var(--ink-secondary)] border-l-2 border-[var(--fire)] pl-2.5">
 805 |               {importedCatalog.note}
 806 |             </p>
 807 |           )}
 808 |           <table className="w-full text-xs">
 809 |             <thead>
 810 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 811 |                 <th className="py-1.5 pr-2 font-medium">Source ID</th>
 812 |                 <th className="py-1.5 pr-2 font-medium">Provider / Collection</th>
 813 |                 <th className="py-1.5 pr-2 font-medium">Status</th>
 814 |                 <th className="py-1.5 pr-2 font-medium">Resolution</th>
 815 |                 <th className="py-1.5 font-medium">Role</th>
 816 |               </tr>
 817 |             </thead>
 818 |             <tbody className="divide-y divide-[var(--rule)] text-[11px]">
 819 |               {importedCatalog.sources.map((s) => (
 820 |                 <tr key={s.source_id}>
 821 |                   <td className="py-1.5 pr-2 font-mono text-[var(--ink)] whitespace-nowrap">{s.source_id}</td>
 822 |                   <td className="py-1.5 pr-2">
 823 |                     <div className="font-medium text-[var(--ink)]">{s.provider}</div>
 824 |                     <div className="text-[10px] text-[var(--ink-muted)]">{s.collection_name}</div>
 825 |                   </td>
 826 |                   <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--fire)] whitespace-nowrap">
 827 |                     {s.download_status}
 828 |                   </td>
 829 |                   <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--ink-secondary)] whitespace-nowrap">
 830 |                     {s.native_resolution ?? "—"}
 831 |                   </td>
 832 |                   <td className="py-1.5 text-[var(--ink-secondary)]">{s.blueprint_role ?? s.notes ?? "—"}</td>
 833 |                 </tr>
 834 |               ))}
 835 |             </tbody>
 836 |           </table>
 837 |         </section>
 838 |       )}
 839 | 
 840 |       {readiness.warnings.length > 0 && (
 841 |         <section className="surface-terrain p-4 text-xs text-[var(--ink-secondary)] space-y-1">
 842 |           <h2 className="font-semibold text-[var(--ink)]">Readiness Warnings</h2>
 843 |           {readiness.warnings.map((w, i) => (
 844 |             <p key={i}>• {w}</p>
 845 |           ))}
 846 |         </section>
 847 |       )}
 848 | 
 849 |       <section className="surface p-4 overflow-x-auto">
 850 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 851 |           Layer Bundle Provenance &amp; Quality Audit (4,096 cells each)
 852 |         </h2>
 853 |         <table className="w-full text-xs">
 854 |           <thead>
 855 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 856 |               <th className="py-2 font-medium">Layer</th>
 857 |               <th className="py-2 font-medium">Source Class</th>
 858 |               <th className="py-2 font-medium">Resampling / Method</th>
 859 |               <th className="py-2 font-medium text-right">Range</th>
 860 |               <th className="py-2 font-medium text-right">Missing / Inv.</th>
 861 |               <th className="py-2 font-medium text-right">Checksum</th>
 862 |             </tr>
 863 |           </thead>
 864 |           <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
 865 |             {readiness.layerStats.map((l) => (
 866 |               <tr key={l.layerName}>
 867 |                 <td className="py-2 font-semibold text-[var(--ink)]">{l.layerName}</td>
 868 |                 <td className="py-2 text-[var(--fire)]">{l.sourceClass}</td>
 869 |                 <td className="py-2 font-sans text-[var(--ink-secondary)]">{l.method}</td>
 870 |                 <td className="py-2 text-right tnum text-[var(--ink)]">
 871 |                   {l.minVal} – {l.maxVal} {l.units}
 872 |                 </td>
 873 |                 <td className="py-2 text-right tnum text-[var(--ink-secondary)]">
 874 |                   {l.missingCount} / {l.invalidCount}
 875 |                 </td>
 876 |                 <td className="py-2 text-right text-[var(--ink-muted)]">{l.checksum.slice(0, 10)}</td>
 877 |               </tr>
 878 |             ))}
 879 |           </tbody>
 880 |         </table>
 881 |       </section>
 882 | 
 883 |       {/* Protected Assets & Evacuation Telemetry */}
 884 |       <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
 885 |         <div className="xl:col-span-7 surface p-4 overflow-x-auto">
 886 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 887 |             Protected Assets &amp; Evacuation Inventory ({dataset.assets.length})
 888 |           </h2>
 889 |           <table className="w-full text-xs">
 890 |             <thead>
 891 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 892 |                 <th className="py-1.5 font-medium">Asset</th>
 893 |                 <th className="py-1.5 font-medium">Type</th>
 894 |                 <th className="py-1.5 font-medium text-right">Pop.</th>
 895 |                 <th className="py-1.5 font-medium text-right">Struct.</th>
 896 |                 <th className="py-1.5 font-medium text-right">Evac ETA</th>
 897 |                 <th className="py-1.5 font-medium text-right">Access</th>
 898 |               </tr>
 899 |             </thead>
 900 |             <tbody className="divide-y divide-[var(--rule)] text-[11px]">
 901 |               {dataset.assets.map((a) => (
 902 |                 <tr key={a.assetId}>
 903 |                   <td className="py-2 pr-2">
 904 |                     <div className="font-medium text-[var(--ink)]">{a.name}</div>
 905 |                     <div className="text-[10px] text-[var(--ink-muted)]">{a.notes}</div>
 906 |                   </td>
 907 |                   <td className="py-2 font-mono text-[10px] text-[var(--ink-muted)] whitespace-nowrap">{a.type}</td>
 908 |                   <td className="py-2 text-right font-mono tnum text-[var(--ink)] whitespace-nowrap">{a.populationAtRisk ?? 0}</td>
 909 |                   <td className="py-2 text-right font-mono tnum text-[var(--ink-secondary)] whitespace-nowrap">{a.structuresCount ?? 0}</td>
 910 |                   <td className="py-2 text-right font-mono tnum text-[var(--fire)] whitespace-nowrap">{a.evacuationTimeMin ?? 0}m</td>
 911 |                   <td className="py-2 pl-2 text-right font-mono text-[10px] text-[var(--sage-strong)] whitespace-nowrap">
 912 |                     {(a.accessRoadClass ?? "TRAIL").replace("_", " ")}
 913 |                   </td>
 914 |                 </tr>
 915 |               ))}
 916 |             </tbody>
 917 |           </table>
 918 |         </div>
 919 | 
 920 |         <div className="xl:col-span-5 surface p-4 overflow-x-auto">
 921 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 922 |             Weather Telemetry ({dataset.weatherSeries?.length ?? 0} slices)
 923 |           </h2>
 924 |           <table className="w-full text-xs">
 925 |             <thead>
 926 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 927 |                 <th className="py-1.5 font-medium">Time</th>
 928 |                 <th className="py-1.5 font-medium text-right">Wind / Gust</th>
 929 |                 <th className="py-1.5 font-medium text-right">Temp / RH</th>
 930 |                 <th className="py-1.5 font-medium text-right">VPD</th>
 931 |                 <th className="py-1.5 font-medium text-right">Haines</th>
 932 |               </tr>
 933 |             </thead>
 934 |             <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
 935 |               {(dataset.weatherSeries ?? []).filter((_, i) => i % 2 === 0).map((w) => (
 936 |                 <tr key={w.tick}>
 937 |                   <td className="py-1.5 text-[var(--ink)]">T+{w.simulatedMinutes}m</td>
 938 |                   <td className="py-1.5 text-right text-[var(--ink-secondary)]">{w.windSpeedMps} / {w.windGustMps} m/s</td>
 939 |                   <td className="py-1.5 text-right text-[var(--ink-secondary)]">{w.temperatureC}°C / {w.relativeHumidityPct}%</td>
 940 |                   <td className="py-1.5 text-right text-[var(--fire)]">{w.vpdKpa} kPa</td>
 941 |                   <td className="py-1.5 text-right text-[var(--ink)]">{w.hainesIndex}/6</td>
 942 |                 </tr>
 943 |               ))}
 944 |             </tbody>
 945 |           </table>
 946 |         </div>
 947 |       </section>
 948 |     </div>
 949 |   );
 950 | }
 951 | 
```
