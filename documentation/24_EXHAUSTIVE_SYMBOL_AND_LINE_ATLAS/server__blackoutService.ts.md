# Line-by-Line Atlas: `server/blackoutService.ts`

- **File**: [`server/blackoutService.ts`](../../server/blackoutService.ts)
- **Total Lines**: `361`
- **Imports**: `5` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `12` · **Constants**: `6`



## Imports
- `L6–L6`: `import fs from "fs";`
- `L7–L7`: `import path from "path";`
- `L8–L20`: `import {   type BlackoutResourceUnit,   type BlackoutScenarioId,   type BlackoutSourceId,   type BlackoutTerrainCell,   type BlackoutThermalPacke`
- `L21–L25`: `import {   type BlackoutV2Artifact,   type BlackoutV2CheckpointInference,   runBlackoutV2CheckpointInference, } from "../src/core/blackoutEngineV`
- `L26–L30`: `import {   type PsiReferenceMap,   type UniversalUnknownAnalysis,   analyzeUnknownWildfireDataset, } from "../src/core/universalBlackoutAdapter";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L32–L32` | `BLACKOUT_DIR` | `const BLACKOUT_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout");` |
| `L33–L33` | `CLEAN_DIR` | `const CLEAN_DIR = path.join(BLACKOUT_DIR, "cleaned");` |
| `L34–L34` | `OUT_DIR` | `const OUT_DIR = path.join(BLACKOUT_DIR, "outputs");` |
| `L35–L35` | `MODEL_V4_PATH` | `const MODEL_V4_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v4.json");` |
| `L36–L36` | `MODEL_V3_PATH` | `const MODEL_V3_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v3.json");` |
| `L37–L37` | `MODEL_V2_PATH` | `const MODEL_V2_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v2.json");` |

## Types, Interfaces & Enums
### interface `BlackoutLoadedData` (`L78–L88`)
- **Body (9 lines)**: `model: BlackoutV2Artifact;`, `terrain: BlackoutTerrainCell[];`, `weatherRef: BlackoutWeatherRefRow[];`, `resources: BlackoutResourceUnit[];`, `checkpoints: Array<{ scenarioId: BlackoutScenarioId; cutoffS`, `thermalByScenario: Record<BlackoutScenarioId, BlackoutTherma`, `weatherByScenario: Record<BlackoutScenarioId, BlackoutWeathe`, `truthByCutoff: Map<number, BlackoutTruthRow[]>;`, `cache: Map<string, BlackoutV2CheckpointInference>;`

## Function, Class & Component Breakdown
### function `parseCsvRows` (`L39–L52`, 14 lines)
```ts
function parseCsvRows(filePath: string): Array<Record<string, string>>
```
- **Calls**: `filter`, `push`, `readFileSync`, `split`, `splitCsvLine`, `trim`

### function `splitCsvLine` (`L54–L76`, 23 lines)
```ts
function splitCsvLine(line: string): string[]
```
- **Calls**: `push`

### function `isSourceId` (`L92–L94`, 3 lines)
```ts
function isSourceId(s: string): s is BlackoutSourceId
```
- **Calls**: `includes`

### function `loadBlackoutData` (`L96–L230`, 135 lines)
```ts
function loadBlackoutData(force = false): BlackoutLoadedData
```
- **Calls**: `Error`, `add`, `cellIdToIdx`, `existsSync`, `get`, `has`, `isFinite`, `isSourceId`, `join`, `map`, `normalizeThermalReading`, `parse`, `parseCsvRows`, `parseInt`, `push`, `readFileSync`, `set`, `trim`

### export function `getBlackoutStatus` (`L232–L293`, 62 lines)
```ts
export function getBlackoutStatus()
```
- **Calls**: `entries`, `filter`, `fromEntries`, `loadBlackoutData`, `map`

### export function `ingestUnknownBlackoutDataset` (`L295–L303`, 9 lines)
```ts
export function ingestUnknownBlackoutDataset(fileName: string, content: string): UniversalUnknownAnalysis
```
- **Calls**: `analyzeUnknownWildfireDataset`, `loadBlackoutData`

### export function `getRealNdwsSampleChips` (`L305–L309`, 5 lines)
```ts
export function getRealNdwsSampleChips(): string[]
```
- **Calls**: `cwd`, `endsWith`, `existsSync`, `filter`, `readdirSync`, `resolve`, `startsWith`

### export function `runUnknownSampleByName` (`L311–L318`, 8 lines)
```ts
export function runUnknownSampleByName(name: string): UniversalUnknownAnalysis
```
- **Calls**: `Error`, `basename`, `cwd`, `existsSync`, `ingestUnknownBlackoutDataset`, `readFileSync`, `resolve`

### export function `getBlackoutTerrainGrids` (`L320–L331`, 12 lines)
```ts
export function getBlackoutTerrainGrids()
```
- **Calls**: `loadBlackoutData`, `round`

### export function `getBlackoutCheckpoint` (`L333–L351`, 19 lines)
```ts
export function getBlackoutCheckpoint(scenarioId: BlackoutScenarioId, cutoffStep: number): BlackoutV2CheckpointInference
```
- **Calls**: `get`, `loadBlackoutData`, `runBlackoutV2CheckpointInference`, `set`

### export function `getBlackoutForecastCsvPath` (`L353–L356`, 4 lines)
```ts
export function getBlackoutForecastCsvPath(scenarioId: BlackoutScenarioId): string | null
```
- **Calls**: `existsSync`, `join`

### export function `clearBlackoutCache` (`L358–L360`, 3 lines)
```ts
export function clearBlackoutCache()
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Offline Server Service for THE BLACKOUT (PS1) — v2 Super-Ensemble + v1 fallback.
   2 | // Loads real cleaned core_reference data, real packet streams, CAL01 ground truth,
   3 | // and the trained JSON artifact (storage/models/blackout_models_v2.json).
   4 | // Zero external API calls, zero mock data, deterministic causal inference.
   5 | 
   6 | import fs from "fs";
   7 | import path from "path";
   8 | import {
   9 |   type BlackoutResourceUnit,
  10 |   type BlackoutScenarioId,
  11 |   type BlackoutSourceId,
  12 |   type BlackoutTerrainCell,
  13 |   type BlackoutThermalPacket,
  14 |   type BlackoutTruthRow,
  15 |   type BlackoutWeatherPacket,
  16 |   type BlackoutWeatherRefRow,
  17 |   BLACKOUT_SOURCES,
  18 |   cellIdToIdx,
  19 |   normalizeThermalReading,
  20 | } from "../src/core/blackoutEngine";
  21 | import {
  22 |   type BlackoutV2Artifact,
  23 |   type BlackoutV2CheckpointInference,
  24 |   runBlackoutV2CheckpointInference,
  25 | } from "../src/core/blackoutEngineV2";
  26 | import {
  27 |   type PsiReferenceMap,
  28 |   type UniversalUnknownAnalysis,
  29 |   analyzeUnknownWildfireDataset,
  30 | } from "../src/core/universalBlackoutAdapter";
  31 | 
  32 | const BLACKOUT_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout");
  33 | const CLEAN_DIR = path.join(BLACKOUT_DIR, "cleaned");
  34 | const OUT_DIR = path.join(BLACKOUT_DIR, "outputs");
  35 | const MODEL_V4_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v4.json");
  36 | const MODEL_V3_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v3.json");
  37 | const MODEL_V2_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v2.json");
  38 | 
  39 | function parseCsvRows(filePath: string): Array<Record<string, string>> {
  40 |   const raw = fs.readFileSync(filePath, "utf-8");
  41 |   const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  42 |   if (lines.length === 0) return [];
  43 |   const header = splitCsvLine(lines[0]);
  44 |   const rows: Array<Record<string, string>> = [];
  45 |   for (let i = 1; i < lines.length; i++) {
  46 |     const cols = splitCsvLine(lines[i]);
  47 |     const rec: Record<string, string> = {};
  48 |     for (let c = 0; c < header.length; c++) rec[header[c]] = cols[c] ?? "";
  49 |     rows.push(rec);
  50 |   }
  51 |   return rows;
  52 | }
  53 | 
  54 | function splitCsvLine(line: string): string[] {
  55 |   const out: string[] = [];
  56 |   let cur = "";
  57 |   let inQuotes = false;
  58 |   for (let i = 0; i < line.length; i++) {
  59 |     const ch = line[i];
  60 |     if (ch === '"') {
  61 |       if (inQuotes && line[i + 1] === '"') {
  62 |         cur += '"';
  63 |         i++;
  64 |       } else {
  65 |         inQuotes = !inQuotes;
  66 |       }
  67 |     } else if (ch === "," && !inQuotes) {
  68 |       out.push(cur);
  69 |       cur = "";
  70 |     } else {
  71 |       cur += ch;
  72 |     }
  73 |   }
  74 |   out.push(cur);
  75 |   return out;
  76 | }
  77 | 
  78 | interface BlackoutLoadedData {
  79 |   model: BlackoutV2Artifact;
  80 |   terrain: BlackoutTerrainCell[];
  81 |   weatherRef: BlackoutWeatherRefRow[];
  82 |   resources: BlackoutResourceUnit[];
  83 |   checkpoints: Array<{ scenarioId: BlackoutScenarioId; cutoffStep: number; cutoffMinute: number; h1: number; h2: number }>;
  84 |   thermalByScenario: Record<BlackoutScenarioId, BlackoutThermalPacket[]>;
  85 |   weatherByScenario: Record<BlackoutScenarioId, BlackoutWeatherPacket[]>;
  86 |   truthByCutoff: Map<number, BlackoutTruthRow[]>;
  87 |   cache: Map<string, BlackoutV2CheckpointInference>;
  88 | }
  89 | 
  90 | let cached: BlackoutLoadedData | null = null;
  91 | 
  92 | function isSourceId(s: string): s is BlackoutSourceId {
  93 |   return (BLACKOUT_SOURCES as readonly string[]).includes(s);
  94 | }
  95 | 
  96 | function loadBlackoutData(force = false): BlackoutLoadedData {
  97 |   if (cached && !force) return cached;
  98 |   const activePath = fs.existsSync(MODEL_V4_PATH)
  99 |     ? MODEL_V4_PATH
 100 |     : fs.existsSync(MODEL_V3_PATH)
 101 |       ? MODEL_V3_PATH
 102 |       : MODEL_V2_PATH;
 103 |   if (!fs.existsSync(activePath)) {
 104 |     throw new Error(`Missing trained Blackout model artifact at ${activePath}. Run scripts/train_blackout_v4.py.`);
 105 |   }
 106 |   const model = JSON.parse(fs.readFileSync(activePath, "utf-8")) as BlackoutV2Artifact;
 107 | 
 108 |   const terrain: BlackoutTerrainCell[] = parseCsvRows(path.join(CLEAN_DIR, "terrain_clean.csv")).map((r) => ({
 109 |     cellId: r.cell_id,
 110 |     idx: Number.parseInt(r.idx, 10),
 111 |     row: Number.parseInt(r.row, 10),
 112 |     col: Number.parseInt(r.col, 10),
 113 |     elevM: Number(r.elev_m),
 114 |     fuelDensity: Number(r.fuel_density),
 115 |     fuelMoisture: Number(r.fuel_moisture),
 116 |     landCover: (r.land_cover as BlackoutTerrainCell["landCover"]) || "grass",
 117 |     burnable: Number(r.burnable) === 1 ? 1 : 0,
 118 |   }));
 119 | 
 120 |   const weatherRef: BlackoutWeatherRefRow[] = parseCsvRows(path.join(CLEAN_DIR, "weather_ref_clean.csv")).map((r) => ({
 121 |     stationId: r.station_id,
 122 |     hour: Number.parseInt(r.hour, 10),
 123 |     windSpeedMs: Number(r.wind_speed_ms),
 124 |     windFromDeg: Number(r.wind_from_deg),
 125 |     tempC: Number(r.temp_c),
 126 |     humidityPct: Number(r.humidity_pct),
 127 |   }));
 128 | 
 129 |   const resources: BlackoutResourceUnit[] = parseCsvRows(path.join(CLEAN_DIR, "resources.csv")).map((r) => ({
 130 |     unitId: r.unit_id,
 131 |     startCell: r.start_cell,
 132 |     speedMPerMin: Number(r.speed_m_per_min),
 133 |     capacityCells: Number.parseInt(r.capacity_cells, 10),
 134 |     cooldownMin: Number(r.cooldown_min),
 135 |   }));
 136 | 
 137 |   const checkpoints = parseCsvRows(path.join(BLACKOUT_DIR, "checkpoints.csv")).map((r) => ({
 138 |     scenarioId: r.scenario_id as BlackoutScenarioId,
 139 |     cutoffStep: Number.parseInt(r.cutoff_step, 10),
 140 |     cutoffMinute: Number.parseInt(r.cutoff_minute, 10),
 141 |     h1: Number.parseInt(r.forecast_horizon_steps_1, 10),
 142 |     h2: Number.parseInt(r.forecast_horizon_steps_2, 10),
 143 |   }));
 144 | 
 145 |   const thermalByScenario: Record<BlackoutScenarioId, BlackoutThermalPacket[]> = {
 146 |     CAL01: [],
 147 |     BLIND01: [],
 148 |     BLIND02: [],
 149 |   };
 150 |   const seenTp = new Set<string>();
 151 |   for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "thermal_packets.csv"))) {
 152 |     if (seenTp.has(r.packet_id)) continue;
 153 |     seenTp.add(r.packet_id);
 154 |     const sc = r.scenario_id as BlackoutScenarioId;
 155 |     if (!(sc in thermalByScenario) || !isSourceId(r.source_id)) continue;
 156 |     const norm = normalizeThermalReading(r.thermal_value, r.thermal_unit);
 157 |     thermalByScenario[sc].push({
 158 |       scenarioId: sc,
 159 |       packetId: r.packet_id,
 160 |       sourceId: r.source_id,
 161 |       cellId: r.cell_id,
 162 |       cellIdx: cellIdToIdx(r.cell_id),
 163 |       eventStep: Number.parseInt(r.event_step, 10),
 164 |       availableStep: Number.parseInt(r.available_step, 10),
 165 |       thermalFrac: norm.thermalFrac,
 166 |       isValid: norm.isValid,
 167 |       anomalyReason: norm.reason,
 168 |       qualityHint: Number.isFinite(Number(r.quality_hint)) ? Number(r.quality_hint) : 0.7,
 169 |       rawUnit: r.thermal_unit,
 170 |     });
 171 |   }
 172 | 
 173 |   const weatherByScenario: Record<BlackoutScenarioId, BlackoutWeatherPacket[]> = {
 174 |     CAL01: [],
 175 |     BLIND01: [],
 176 |     BLIND02: [],
 177 |   };
 178 |   const seenWp = new Set<string>();
 179 |   for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "weather_packets.csv"))) {
 180 |     if (seenWp.has(r.packet_id)) continue;
 181 |     seenWp.add(r.packet_id);
 182 |     const sc = r.scenario_id as BlackoutScenarioId;
 183 |     if (!(sc in weatherByScenario)) continue;
 184 |     const wsRaw = r.wind_speed.trim() === "" ? Number.NaN : Number(r.wind_speed);
 185 |     const wsMs = r.speed_unit === "km/h" ? wsRaw / 3.6 : wsRaw;
 186 |     const wdRaw = r.wind_from_deg.trim() === "" ? Number.NaN : Number(r.wind_from_deg);
 187 |     const tmRaw = r.temp_c.trim() === "" ? Number.NaN : Number(r.temp_c);
 188 |     const hmRaw = r.humidity_pct.trim() === "" ? Number.NaN : Number(r.humidity_pct);
 189 |     weatherByScenario[sc].push({
 190 |       scenarioId: sc,
 191 |       packetId: r.packet_id,
 192 |       stationId: r.station_id,
 193 |       eventStep: Number.parseInt(r.event_step, 10),
 194 |       availableStep: Number.parseInt(r.available_step, 10),
 195 |       windSpeedMs: Number.isFinite(wsMs) && wsMs >= 0 && wsMs <= 40 ? wsMs : null,
 196 |       windFromDeg: Number.isFinite(wdRaw) && wdRaw >= 0 && wdRaw <= 360 ? wdRaw : null,
 197 |       tempC: Number.isFinite(tmRaw) && tmRaw >= -20 && tmRaw <= 60 ? tmRaw : null,
 198 |       humidityPct: Number.isFinite(hmRaw) && hmRaw >= 0 && hmRaw <= 100 ? hmRaw : null,
 199 |       speedUnit: r.speed_unit,
 200 |     });
 201 |   }
 202 | 
 203 |   const truthByCutoff = new Map<number, BlackoutTruthRow[]>();
 204 |   for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "calibration_truth.csv"))) {
 205 |     const cut = Number.parseInt(r.cutoff_step, 10);
 206 |     const list = truthByCutoff.get(cut) ?? [];
 207 |     list.push({
 208 |       cellIdx: cellIdToIdx(r.cell_id),
 209 |       burningNow: r.burning_now === "1" ? 1 : 0,
 210 |       affectedNow: r.affected_now === "1" ? 1 : 0,
 211 |       newAffected3: r.new_affected_3 === "1" ? 1 : 0,
 212 |       newAffected6: r.new_affected_6 === "1" ? 1 : 0,
 213 |       burnable: r.burnable === "1" ? 1 : 0,
 214 |     });
 215 |     truthByCutoff.set(cut, list);
 216 |   }
 217 | 
 218 |   cached = {
 219 |     model,
 220 |     terrain,
 221 |     weatherRef,
 222 |     resources,
 223 |     checkpoints,
 224 |     thermalByScenario,
 225 |     weatherByScenario,
 226 |     truthByCutoff,
 227 |     cache: new Map(),
 228 |   };
 229 |   return cached;
 230 | }
 231 | 
 232 | export function getBlackoutStatus() {
 233 |   const data = loadBlackoutData();
 234 |   const extra = data.model as unknown as Record<string, unknown>;
 235 |   return {
 236 |     available: true,
 237 |     offlineReady: true,
 238 |     modelVersion: data.model.modelVersion,
 239 |     trainedAt: data.model.trainedAt,
 240 |     trainingDurationSec: data.model.trainingDurationSec,
 241 |     researchBasis: extra.researchBasis ?? extra.auditFixesApplied ?? [],
 242 |     auditFixesApplied: extra.auditFixesApplied ?? [],
 243 |     areaCrpsSummary: extra.areaCrpsSummary ?? null,
 244 |     inverseCalibration: extra.inverseCalibration ?? null,
 245 |     dawidSkeneBenchmark: extra.dawidSkeneBenchmark ?? null,
 246 |     conformalSummary: extra.conformalSummary ?? null,
 247 |     futureExtrapolation: extra.futureExtrapolation ?? null,
 248 |     oodStressTests: extra.oodStressTests ?? null,
 249 |     scenarioOodChecks: extra.scenarioOodChecks ?? null,
 250 |     gridSpec: { width: 64, height: 64, cellSizeM: 100, tickMinutes: 10, totalCells: 4096 },
 251 |     scenarios: (["CAL01", "BLIND01", "BLIND02"] as BlackoutScenarioId[]).map((id) => ({
 252 |       scenarioId: id,
 253 |       split: id === "CAL01" ? "calibration" : "blind",
 254 |       checkpoints: data.checkpoints.filter((c) => c.scenarioId === id).map((c) => c.cutoffStep),
 255 |       totalThermalPackets: data.thermalByScenario[id].length,
 256 |       totalWeatherPackets: data.weatherByScenario[id].length,
 257 |     })),
 258 |     resources: data.resources,
 259 |     dataHygiene: data.model.dataHygiene,
 260 |     transitionModel: {
 261 |       blendWeights: data.model.transitionModel.blendWeights,
 262 |       splitRows: data.model.transitionModel.splitRows,
 263 |       splitScenarios: data.model.transitionModel.splitScenarios,
 264 |       metrics: data.model.transitionModel.metrics,
 265 |       featureImportance: data.model.transitionModel.featureImportance,
 266 |     },
 267 |     observationModel: {
 268 |       bins: data.model.observationModel.bins,
 269 |       pooledViz: data.model.observationModel.pooledViz,
 270 |       sources: Object.fromEntries(
 271 |         Object.entries(data.model.observationModel.sources).map(([k, v]) => [
 272 |           k,
 273 |           {
 274 |             params: v.params,
 275 |             sampleCounts: v.sampleCounts,
 276 |             means: v.means,
 277 |             empHist10: v.empHist10,
 278 |             fpRateOver05: v.fpRateOver05,
 279 |             burnedFpOver05: v.burnedFpOver05,
 280 |             recallOver05: v.recallOver05,
 281 |             lowQDiscount: v.lowQDiscount,
 282 |           },
 283 |         ]),
 284 |       ),
 285 |       locoCvMetrics: data.model.observationModel.locoCvMetrics,
 286 |     },
 287 |     enkfConfig: data.model.enkfConfig,
 288 |     cal01LocoEvaluation: data.model.cal01LocoEvaluation,
 289 |     cal01PerCutoff: data.model.cal01PerCutoff,
 290 |     scenarioSummaries: data.model.scenarioSummaries,
 291 |     containmentSummary: data.model.containmentSummary,
 292 |   };
 293 | }
 294 | 
 295 | export function ingestUnknownBlackoutDataset(fileName: string, content: string): UniversalUnknownAnalysis {
 296 |   const data = loadBlackoutData();
 297 |   const extra = data.model as unknown as { psiReference?: PsiReferenceMap };
 298 |   return analyzeUnknownWildfireDataset({
 299 |     fileName,
 300 |     content,
 301 |     psiRef: extra.psiReference ?? null,
 302 |   });
 303 | }
 304 | 
 305 | export function getRealNdwsSampleChips(): string[] {
 306 |   const realDir = path.resolve(process.cwd(), "storage", "datasets", "real");
 307 |   if (!fs.existsSync(realDir)) return [];
 308 |   return fs.readdirSync(realDir).filter((f) => f.startsWith("NDWS-REAL-") && f.endsWith(".json"));
 309 | }
 310 | 
 311 | export function runUnknownSampleByName(name: string): UniversalUnknownAnalysis {
 312 |   const safe = path.basename(name);
 313 |   const full = path.resolve(process.cwd(), "storage", "datasets", "real", safe);
 314 |   if (!fs.existsSync(full)) {
 315 |     throw new Error(`Sample chip not found: ${safe}`);
 316 |   }
 317 |   return ingestUnknownBlackoutDataset(safe, fs.readFileSync(full, "utf-8"));
 318 | }
 319 | 
 320 | export function getBlackoutTerrainGrids() {
 321 |   const data = loadBlackoutData();
 322 |   const elev = new Array<number>(4096);
 323 |   const fuel = new Array<number>(4096);
 324 |   const burnable = new Array<number>(4096);
 325 |   for (const c of data.terrain) {
 326 |     elev[c.idx] = Math.round(c.elevM * 10) / 10;
 327 |     fuel[c.idx] = Math.round(c.fuelDensity * 1000) / 1000;
 328 |     burnable[c.idx] = c.burnable;
 329 |   }
 330 |   return { elevationM: elev, fuelDensity: fuel, burnable };
 331 | }
 332 | 
 333 | export function getBlackoutCheckpoint(scenarioId: BlackoutScenarioId, cutoffStep: number): BlackoutV2CheckpointInference {
 334 |   const data = loadBlackoutData();
 335 |   const key = `${scenarioId}:${cutoffStep}`;
 336 |   const hit = data.cache.get(key);
 337 |   if (hit) return hit;
 338 |   const out = runBlackoutV2CheckpointInference({
 339 |     scenarioId,
 340 |     cutoffStep,
 341 |     model: data.model,
 342 |     terrain: data.terrain,
 343 |     weatherRef: data.weatherRef,
 344 |     resources: data.resources,
 345 |     thermalPackets: data.thermalByScenario[scenarioId],
 346 |     weatherPackets: data.weatherByScenario[scenarioId],
 347 |     truthRows: scenarioId === "CAL01" ? data.truthByCutoff.get(cutoffStep) ?? null : null,
 348 |   });
 349 |   data.cache.set(key, out);
 350 |   return out;
 351 | }
 352 | 
 353 | export function getBlackoutForecastCsvPath(scenarioId: BlackoutScenarioId): string | null {
 354 |   const p = path.join(OUT_DIR, `${scenarioId}_forecasts.csv`);
 355 |   return fs.existsSync(p) ? p : null;
 356 | }
 357 | 
 358 | export function clearBlackoutCache() {
 359 |   cached = null;
 360 | }
 361 | 
```
