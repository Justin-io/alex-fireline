# Line-by-Line Atlas: `server/earthIntel.ts`

- **File**: [`server/earthIntel.ts`](../../server/earthIntel.ts)
- **Total Lines**: `237`
- **Imports**: `5` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `4` · **Constants**: `0`



## Imports
- `L7–L7`: `import { store } from "./store";`
- `L8–L8`: `import { analyzeFireIntelligenceAndDispatch, AutonomousDispatchPlan } from "../src/core/dispatch";`
- `L9–L9`: `import type { SimulationRun } from "../src/core/contracts";`
- `L10–L10`: `import { loadNasaLocalSummary, type NasaLocalSummary } from "./nasaFeeds";`
- `L11–L14`: `import {   evaluateProactiveIntelligence,   type ProactiveIntelligenceReport, } from "../src/core/proactiveIntel";`

## Types, Interfaces & Enums
### export interface `EarthConnectorStatus` (`L16–L32`)
- **Body (15 lines)**: `connectorId:`, `\| "google-earth-engine"`, `\| "nasa-firms-viirs"`, `\| "nasa-open-api"`, `\| "nasa-eonet-power"`, `\| "sentinel-2-dnbr"`, `\| "gemini-live-voice";`, `name: string;`, `endpoint: string;`, `envVar: string;`, `configured: boolean;`, `status: "CONNECTED" \| "AWAITING_CREDENTIALS" \| "OFFLINE";`, `resolution: string;`, `dataset: string;`, `notes: string;`

### export interface `FirmsHotspot` (`L34–L43`)
- **Body (8 lines)**: `latitude: number;`, `longitude: number;`, `brightTi4: number;`, `frpMw: number;`, `confidence: string;`, `acqDate: string;`, `acqTime: string;`, `satellite: string;`

### export interface `EarthIntelBundle` (`L45–L61`)
- **Body (15 lines)**: `checkedAt: string;`, `offlineMode: boolean;`, `connectors: EarthConnectorStatus[];`, `liveHotspotsCount: number \| null;`, `liveHotspots: FirmsHotspot[];`, `liveQueryError: string \| null;`, `earthEngineComputeSpec: {`, `endpoint: string;`, `dataset: string;`, `formula: string;`, `readyToExecute: boolean;`, `};`, `nasaFeeds?: NasaLocalSummary;`, `proactiveIntel?: ProactiveIntelligenceReport;`, `dispatchPlan: AutonomousDispatchPlan;`

## Function, Class & Component Breakdown
### function `isEnvSet` (`L63–L66`, 4 lines)
```ts
function isEnvSet(name: string): boolean
```
- **Calls**: `startsWith`, `trim`

### export function `getEarthConnectorStatuses` (`L68–L144`, 77 lines)
```ts
export function getEarthConnectorStatuses(): EarthConnectorStatus[]
```
- **Calls**: `FIRMS`, `Power`, `S2_SR_HARMONIZED`, `Severity`, `gov`, `isEnvSet`, `loadNasaLocalSummary`, `thresholds`, `wildfires`

### export async function `fetchLiveFirmsHotspots` (`L147–L150`, 4 lines)
```ts
export async function fetchLiveFirmsHotspots(bbox: string): Promise<
```
- **Comment**: Optional live NASA FIRMS VIIRS 375 m CSV fetch (runs ONLY when NASA_FIRMS_MAP_KEY is configured)
- **Calls**: *(none)*

### export async function `buildEarthIntelBundle` (`L201–L236`, 36 lines)
```ts
export async function buildEarthIntelBundle(
  run: SimulationRun,
  tickIndex?: number,
  bbox = "76.60,11.30,76.82,11.52", // Nilgiris region bounding box
): Promise<EarthIntelBundle>
```
- **Calls**: `Date`, `analyzeFireIntelligenceAndDispatch`, `evaluateProactiveIntelligence`, `fetchLiveFirmsHotspots`, `get`, `getEarthConnectorStatuses`, `isEnvSet`, `loadNasaLocalSummary`, `toISOString`, `values`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Google Earth Intelligence API & NASA FIRMS Satellite Adapter.
   2 | // Strictly honest credential boundaries:
   3 | //   - Live calls run ONLY when server-side env vars are configured and offline mode is false.
   4 | //   - Missing credentials report AWAITING_CREDENTIALS; no external satellite data is fabricated.
   5 | //   - Local simulation proxy produces real deterministic FRP/dNBR/density metrics from 64x64 physics.
   6 | 
   7 | import { store } from "./store";
   8 | import { analyzeFireIntelligenceAndDispatch, AutonomousDispatchPlan } from "../src/core/dispatch";
   9 | import type { SimulationRun } from "../src/core/contracts";
  10 | import { loadNasaLocalSummary, type NasaLocalSummary } from "./nasaFeeds";
  11 | import {
  12 |   evaluateProactiveIntelligence,
  13 |   type ProactiveIntelligenceReport,
  14 | } from "../src/core/proactiveIntel";
  15 | 
  16 | export interface EarthConnectorStatus {
  17 |   connectorId:
  18 |     | "google-earth-engine"
  19 |     | "nasa-firms-viirs"
  20 |     | "nasa-open-api"
  21 |     | "nasa-eonet-power"
  22 |     | "sentinel-2-dnbr"
  23 |     | "gemini-live-voice";
  24 |   name: string;
  25 |   endpoint: string;
  26 |   envVar: string;
  27 |   configured: boolean;
  28 |   status: "CONNECTED" | "AWAITING_CREDENTIALS" | "OFFLINE";
  29 |   resolution: string;
  30 |   dataset: string;
  31 |   notes: string;
  32 | }
  33 | 
  34 | export interface FirmsHotspot {
  35 |   latitude: number;
  36 |   longitude: number;
  37 |   brightTi4: number;
  38 |   frpMw: number;
  39 |   confidence: string;
  40 |   acqDate: string;
  41 |   acqTime: string;
  42 |   satellite: string;
  43 | }
  44 | 
  45 | export interface EarthIntelBundle {
  46 |   checkedAt: string;
  47 |   offlineMode: boolean;
  48 |   connectors: EarthConnectorStatus[];
  49 |   liveHotspotsCount: number | null;
  50 |   liveHotspots: FirmsHotspot[];
  51 |   liveQueryError: string | null;
  52 |   earthEngineComputeSpec: {
  53 |     endpoint: string;
  54 |     dataset: string;
  55 |     formula: string;
  56 |     readyToExecute: boolean;
  57 |   };
  58 |   nasaFeeds?: NasaLocalSummary;
  59 |   proactiveIntel?: ProactiveIntelligenceReport;
  60 |   dispatchPlan: AutonomousDispatchPlan;
  61 | }
  62 | 
  63 | function isEnvSet(name: string): boolean {
  64 |   const val = process.env[name];
  65 |   return Boolean(val && val.trim().length > 4 && !val.trim().startsWith("MY_"));
  66 | }
  67 | 
  68 | export function getEarthConnectorStatuses(): EarthConnectorStatus[] {
  69 |   const offline = store.offlineMode;
  70 |   const geeOk = isEnvSet("EARTH_ENGINE_ACCESS_TOKEN") && isEnvSet("GOOGLE_CLOUD_PROJECT");
  71 |   const firmsOk = isEnvSet("NASA_FIRMS_MAP_KEY");
  72 |   const nasaKeyOk = isEnvSet("NASA_API_KEY");
  73 |   const geminiOk = isEnvSet("GEMINI_API_KEY");
  74 |   const nasaLocal = loadNasaLocalSummary();
  75 | 
  76 |   return [
  77 |     {
  78 |       connectorId: "google-earth-engine",
  79 |       name: "Google Earth Engine REST API",
  80 |       endpoint: "POST https://earthengine.googleapis.com/v1/projects/{project}/image:computePixels",
  81 |       envVar: "EARTH_ENGINE_ACCESS_TOKEN + GOOGLE_CLOUD_PROJECT",
  82 |       configured: geeOk,
  83 |       status: offline ? "OFFLINE" : geeOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
  84 |       resolution: "10–20 m / 1 km",
  85 |       dataset: "FIRMS (T21 thermal) + COPERNICUS/S2_SR_HARMONIZED",
  86 |       notes: "Server-side pixel compute for multi-temporal burn severity and fire frequency density.",
  87 |     },
  88 |     {
  89 |       connectorId: "nasa-firms-viirs",
  90 |       name: "NASA FIRMS VIIRS 375 m NRT",
  91 |       endpoint: "GET https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/VIIRS_SNPP_NRT/{bbox}/1",
  92 |       envVar: "NASA_FIRMS_MAP_KEY",
  93 |       configured: firmsOk,
  94 |       status: offline ? "OFFLINE" : firmsOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
  95 |       resolution: "375 m I-band",
  96 |       dataset: "VIIRS_SNPP_NRT / VIIRS_NOAA20_NRT",
  97 |       notes: "Near-real-time active fire detections with Fire Radiative Power (FRP, MW).",
  98 |     },
  99 |     {
 100 |       connectorId: "nasa-open-api",
 101 |       name: "NASA Open APIs",
 102 |       endpoint: "GET https://api.nasa.gov/",
 103 |       envVar: "NASA_API_KEY",
 104 |       configured: nasaKeyOk,
 105 |       status: offline ? "OFFLINE" : nasaKeyOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
 106 |       resolution: "Imagery & Earth metadata",
 107 |       dataset: "api.nasa.gov (key configured server-side)",
 108 |       notes: "General NASA Open API key loaded in server .env for Earth/imagery endpoints.",
 109 |     },
 110 |     {
 111 |       connectorId: "nasa-eonet-power",
 112 |       name: "NASA EONET v3 + LaRC POWER",
 113 |       endpoint: "eonet.gsfc.nasa.gov + power.larc.nasa.gov",
 114 |       envVar: "(public NASA feeds — no key required)",
 115 |       configured: nasaLocal.available,
 116 |       status: offline && !nasaLocal.available ? "OFFLINE" : nasaLocal.available ? "CONNECTED" : "AWAITING_CREDENTIALS",
 117 |       resolution: "Global events + 0.5° Ooty weather",
 118 |       dataset: `${nasaLocal.eonetTotal} EONET wildfires (${nasaLocal.eonetOpen} open) · ${nasaLocal.powerHourlyCount}h/${nasaLocal.powerDailyCount}d POWER`,
 119 |       notes: "Cached offline snapshots powering NASA-POWER-OOTY-2025 weather driver series.",
 120 |     },
 121 |     {
 122 |       connectorId: "sentinel-2-dnbr",
 123 |       name: "Sentinel-2 Burn Severity (dNBR)",
 124 |       endpoint: "COPERNICUS/S2_SR_HARMONIZED (Bands B8 NIR / B12 SWIR2)",
 125 |       envVar: "EARTH_ENGINE_ACCESS_TOKEN",
 126 |       configured: geeOk,
 127 |       status: offline ? "OFFLINE" : geeOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
 128 |       resolution: "20 m SWIR",
 129 |       dataset: "USGS Key & Benson dNBR thresholds (0.10 / 0.27 / 0.44 / 0.66)",
 130 |       notes: "Computes NBR_pre - NBR_post. Local proxy derives dNBR directly from simulated fuel loss.",
 131 |     },
 132 |     {
 133 |       connectorId: "gemini-live-voice",
 134 |       name: "Gemini Live Voice Dispatch",
 135 |       endpoint: "wss://generativelanguage.googleapis.com/v1beta/interactions/live",
 136 |       envVar: "GEMINI_API_KEY",
 137 |       configured: geminiOk,
 138 |       status: offline ? "OFFLINE" : geminiOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
 139 |       resolution: "16 kHz in / 24 kHz out PCM",
 140 |       dataset: process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live",
 141 |       notes: "Real-time bidirectional voice briefings & tool calls; decoupled from simulation state.",
 142 |     },
 143 |   ];
 144 | }
 145 | 
 146 | // Optional live NASA FIRMS VIIRS 375 m CSV fetch (runs ONLY when NASA_FIRMS_MAP_KEY is configured)
 147 | export async function fetchLiveFirmsHotspots(bbox: string): Promise<{
 148 |   hotspots: FirmsHotspot[];
 149 |   error: string | null;
 150 | }> {
 151 |   const key = process.env.NASA_FIRMS_MAP_KEY?.trim();
 152 |   if (!key || store.offlineMode || key.startsWith("MY_")) {
 153 |     return { hotspots: [], error: null };
 154 |   }
 155 |   const safeBbox = bbox.replace(/[^0-9.,-]/g, "");
 156 |   const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/VIIRS_SNPP_NRT/${safeBbox}/1`;
 157 |   try {
 158 |     const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
 159 |     if (!res.ok) {
 160 |       return { hotspots: [], error: `NASA FIRMS responded ${res.status}` };
 161 |     }
 162 |     const text = await res.text();
 163 |     const lines = text.trim().split(/\r?\n/);
 164 |     if (lines.length < 2) return { hotspots: [], error: null };
 165 |     const headers = lines[0].split(",");
 166 |     const idxLat = headers.indexOf("latitude");
 167 |     const idxLon = headers.indexOf("longitude");
 168 |     const idxBr = headers.indexOf("bright_ti4");
 169 |     const idxFrp = headers.indexOf("frp");
 170 |     const idxConf = headers.indexOf("confidence");
 171 |     const idxDate = headers.indexOf("acq_date");
 172 |     const idxTime = headers.indexOf("acq_time");
 173 |     const idxSat = headers.indexOf("satellite");
 174 | 
 175 |     const parsed: FirmsHotspot[] = [];
 176 |     for (let i = 1; i < Math.min(lines.length, 61); i++) {
 177 |       const cols = lines[i].split(",");
 178 |       const lat = Number(cols[idxLat]);
 179 |       const lon = Number(cols[idxLon]);
 180 |       if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
 181 |       parsed.push({
 182 |         latitude: lat,
 183 |         longitude: lon,
 184 |         brightTi4: Number(cols[idxBr] ?? 0),
 185 |         frpMw: Number(cols[idxFrp] ?? 0),
 186 |         confidence: String(cols[idxConf] ?? "n"),
 187 |         acqDate: String(cols[idxDate] ?? ""),
 188 |         acqTime: String(cols[idxTime] ?? ""),
 189 |         satellite: String(cols[idxSat] ?? "VIIRS"),
 190 |       });
 191 |     }
 192 |     return { hotspots: parsed, error: null };
 193 |   } catch (err) {
 194 |     return {
 195 |       hotspots: [],
 196 |       error: err instanceof Error ? err.message : "Failed to reach NASA FIRMS API",
 197 |     };
 198 |   }
 199 | }
 200 | 
 201 | export async function buildEarthIntelBundle(
 202 |   run: SimulationRun,
 203 |   tickIndex?: number,
 204 |   bbox = "76.60,11.30,76.82,11.52", // Nilgiris region bounding box
 205 | ): Promise<EarthIntelBundle> {
 206 |   const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
 207 |   const connectors = getEarthConnectorStatuses();
 208 |   const dispatchPlan = analyzeFireIntelligenceAndDispatch(ds, run, tickIndex);
 209 |   const firmsResult = await fetchLiveFirmsHotspots(bbox);
 210 | 
 211 |   const projectId = process.env.GOOGLE_CLOUD_PROJECT || "YOUR_GCP_PROJECT_ID";
 212 |   const geeReady = isEnvSet("EARTH_ENGINE_ACCESS_TOKEN") && isEnvSet("GOOGLE_CLOUD_PROJECT") && !store.offlineMode;
 213 | 
 214 |   return {
 215 |     checkedAt: new Date().toISOString(),
 216 |     offlineMode: store.offlineMode,
 217 |     connectors,
 218 |     liveHotspotsCount: isEnvSet("NASA_FIRMS_MAP_KEY") && !store.offlineMode ? firmsResult.hotspots.length : null,
 219 |     liveHotspots: firmsResult.hotspots,
 220 |     liveQueryError: firmsResult.error,
 221 |     earthEngineComputeSpec: {
 222 |       endpoint: `https://earthengine.googleapis.com/v1/projects/${projectId}/image:computePixels`,
 223 |       dataset: "COPERNICUS/S2_SR_HARMONIZED + FIRMS",
 224 |       formula: "NBR = (B8 - B12) / (B8 + B12); dNBR = NBR_pre - NBR_post",
 225 |       readyToExecute: geeReady,
 226 |     },
 227 |     nasaFeeds: loadNasaLocalSummary(),
 228 |     proactiveIntel: evaluateProactiveIntelligence({
 229 |       dataset: ds,
 230 |       run,
 231 |       plan: dispatchPlan,
 232 |       policy: store.triggerPolicy,
 233 |     }),
 234 |     dispatchPlan,
 235 |   };
 236 | }
 237 | 
```
