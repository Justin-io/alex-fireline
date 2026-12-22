# Line-by-Line Atlas: `server.ts`

- **File**: [`server.ts`](../../server.ts)
- **Total Lines**: `1842`
- **Imports**: `27` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `2`
- **Express Routes**: `72`


## Imports
- `L1–L1`: `import "dotenv/config";`
- `L2–L2`: `import express from "express";`
- `L3–L3`: `import fs from "fs";`
- `L4–L4`: `import http from "http";`
- `L5–L5`: `import path from "path";`
- `L6–L6`: `import { z } from "zod";`
- `L7–L7`: `import { createServer as createViteServer } from "vite";`
- `L8–L8`: `import { store, sha256Hex } from "./server/store";`
- `L9–L9`: `import { attachGeminiLiveGateway, getLiveGatewayStatus } from "./server/liveGateway";`
- `L10–L15`: `import {   generateFirelineAnalystReport,   getProviderDescriptors,   processAlexCommand,   rankProvidersForCapability, } from "./server/provider`
- `L16–L16`: `import { inspectRawDatasetText } from "./src/core/dataset";`
- `L17–L17`: `import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "./src/core/presets";`
- `L18–L18`: `import { buildAnalystExamplesFromRuns } from "./src/core/adaption";`
- `L19–L19`: `import { cellIndex } from "./src/core/rng";`
- `L20–L20`: `import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH } from "./src/core/contracts";`
- `L21–L21`: `import { analyzeFireIntelligenceAndDispatch } from "./src/core/dispatch";`
- `L22–L25`: `import {   DEFAULT_WIND_SHIFT_CONFIG,   WIND_SHIFT_DEFAULT_DURATION_MIN, } from "./src/core/windShiftMission";`
- `L26–L26`: `import { buildEarthIntelBundle, getEarthConnectorStatuses } from "./server/earthIntel";`
- `L27–L31`: `import {   ensureNasaPowerDatasetInStore,   loadNasaLocalSummary,   syncNasaFeedsFromApi, } from "./server/nasaFeeds";`
- `L32–L32`: `import { ingestRealWorldDataset, loadRealBenchmarksSummary } from "./server/realGeoIngest";`
- `L33–L33`: `import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "./server/mlEngine";`
- `L34–L42`: `import {   getBlackoutCheckpoint,   getBlackoutForecastCsvPath,   getBlackoutStatus,   getBlackoutTerrainGrids,   getRealNdwsSampleChips,   inges`
- `L43–L43`: `import type { BlackoutScenarioId } from "./src/core/blackoutEngine";`
- `L44–L44`: `import { buildFullSystemContext } from "./server/systemContext";`
- `L45–L50`: `import {   getAntigravityCliStatus,   readCleanedArtifact,   runAntigravityDataCleaner,   writeCleanedArtifact, } from "./server/antigravityClean`
- `L51–L51`: `import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./server/localMlCleaner";`
- `L52–L61`: `import {   ANTIGRAVITY_MAX_INPUT_BYTES,   applyCleanedDataToDataset,   buildCleanedFileName,   type AntigravityCleanOutput,   type CleanedDataset`

## Express Route Handlers
| Lines | Method | Path |
|---|---|---|
| `L83–L85` | `GET` | `/health` |
| `L87–L94` | `GET` | `/ready` |
| `L96–L113` | `GET` | `/v1/system/status` |
| `L115–L144` | `POST` | `/v1/system/offline-mode` |
| `L146–L148` | `GET` | `/v1/system/audit` |
| `L150–L156` | `GET` | `/v1/system/telemetry` |
| `L158–L160` | `GET` | `/v1/missions` |
| `L163–L165` | `GET` | `/v1/missions/wind-shift` |
| `L167–L266` | `POST` | `/v1/missions/wind-shift/start` |
| `L268–L274` | `GET` | `/v1/missions/:missionId/state` |
| `L276–L288` | `POST` | `/v1/missions/:missionId/advance` |
| `L290–L334` | `POST` | `/v1/missions/:missionId/disrupt` |
| `L336–L342` | `POST` | `/v1/missions/:missionId/replan` |
| `L344–L364` | `POST` | `/v1/missions/:missionId/environment` |
| `L366–L372` | `GET` | `/v1/missions/:missionId/evaluation` |
| `L374–L381` | `GET` | `/v1/missions/:missionId/comparison` |
| `L383–L385` | `GET` | `/v1/agents/tasks` |
| `L388–L390` | `GET` | `/v1/events` |
| `L392–L410` | `GET` | `/v1/events/stream` |
| `L413–L425` | `GET` | `/v1/datasets` |
| `L427–L433` | `GET` | `/v1/datasets/antigravity/status` |
| `L435–L437` | `GET` | `/v1/datasets/cleaned` |
| `L439–L445` | `GET` | `/v1/datasets/nasa/summary` |
| `L447–L464` | `POST` | `/v1/datasets/nasa/sync` |
| `L466–L468` | `GET` | `/v1/ml/status` |
| `L470–L493` | `POST` | `/v1/ml/predict-spread` |
| `L495–L507` | `POST` | `/v1/ml/identify` |
| `L509–L511` | `GET` | `/v1/datasets/benchmarks` |
| `L513–L600` | `POST` | `/v1/datasets/real/ingest` |
| `L602–L614` | `GET` | `/v1/datasets/catalog` |
| `L616–L633` | `GET` | `/v1/datasets/cleaned/:cleanedId/download` |
| `L635–L718` | `POST` | `/v1/datasets/cleaned/:cleanedId/apply` |
| `L720–L961` | `POST` | `/v1/datasets/antigravity/clean` |
| `L963–L970` | `GET` | `/v1/datasets/:datasetId` |
| `L972–L979` | `GET` | `/v1/datasets/:datasetId/readiness` |
| `L981–L994` | `GET` | `/v1/datasets/:datasetId/manifest` |
| `L996–L1019` | `POST` | `/v1/datasets/inspect` |
| `L1022–L1024` | `GET` | `/v1/scenarios` |
| `L1026–L1087` | `POST` | `/v1/scenarios` |
| `L1089–L1091` | `GET` | `/v1/comparisons` |
| `L1093–L1206` | `POST` | `/v1/scenarios/compare` |
| `L1209–L1214` | `GET` | `/v1/runs` |
| `L1216–L1271` | `POST` | `/v1/runs` |
| `L1273–L1280` | `GET` | `/v1/runs/:runId` |
| `L1282–L1289` | `GET` | `/v1/runs/:runId/metrics` |
| `L1291–L1307` | `GET` | `/v1/runs/:runId/risk` |
| `L1309–L1320` | `POST` | `/v1/runs/:runId/step` |
| `L1322–L1329` | `POST` | `/v1/runs/:runId/pause` |
| `L1331–L1338` | `POST` | `/v1/runs/:runId/resume` |
| `L1340–L1386` | `GET` | `/v1/runs/:runId/cells/:row/:col` |
| `L1389–L1391` | `GET` | `/v1/live/status` |
| `L1394–L1403` | `GET` | `/v1/providers` |
| `L1406–L1427` | `GET` | `/v1/earth-intel/:runId` |
| `L1429–L1431` | `GET` | `/v1/proactive/config` |
| `L1433–L1465` | `POST` | `/v1/proactive/config` |
| `L1467–L1478` | `GET` | `/v1/proactive/intel/:runId` |
| `L1480–L1503` | `POST` | `/v1/proactive/evaluate` |
| `L1505–L1576` | `POST` | `/v1/proactive/dispatch` |
| `L1579–L1604` | `GET` | `/v1/adaption/status` |
| `L1606–L1622` | `POST` | `/v1/adaption/datasets/prepare` |
| `L1624–L1634` | `GET` | `/v1/adaption/datasets/:datasetId/export` |
| `L1637–L1666` | `POST` | `/v1/alex/analyst` |
| `L1668–L1676` | `GET` | `/v1/alex/system-context` |
| `L1678–L1701` | `POST` | `/v1/alex/command` |
| `L1704–L1710` | `GET` | `/v1/blackout/status` |
| `L1712–L1718` | `GET` | `/v1/blackout/terrain` |
| `L1720–L1737` | `GET` | `/v1/blackout/checkpoint` |
| `L1739–L1751` | `GET` | `/v1/blackout/export/:scenario` |
| `L1753–L1759` | `GET` | `/v1/blackout/unknown-samples` |
| `L1761–L1773` | `POST` | `/v1/blackout/run-sample/:name` |
| `L1775–L1791` | `POST` | `/v1/blackout/ingest-unknown` |
| `L1794–L1805` | `GET` | `/v1/benchmarks/core` |

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L63–L63` | `PORT` | `const PORT = Number(process.env.PORT ?? "3000") \|\| 3000;` |
| `L64–L64` | `app` | `const app = express();` |

## Function, Class & Component Breakdown
### async function `startServer` (`L1813–L1836`, 24 lines)
```ts
async function startServer()
```
- **Comment**: ---- Mount Vite Dev Middleware or Static Production Build ----
- **Calls**: `attachGeminiLiveGateway`, `createServer`, `createViteServer`, `cwd`, `existsSync`, `get`, `listen`, `log`, `resolve`, `sendFile`, `static`, `use`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import "dotenv/config";
   2 | import express from "express";
   3 | import fs from "fs";
   4 | import http from "http";
   5 | import path from "path";
   6 | import { z } from "zod";
   7 | import { createServer as createViteServer } from "vite";
   8 | import { store, sha256Hex } from "./server/store";
   9 | import { attachGeminiLiveGateway, getLiveGatewayStatus } from "./server/liveGateway";
  10 | import {
  11 |   generateFirelineAnalystReport,
  12 |   getProviderDescriptors,
  13 |   processAlexCommand,
  14 |   rankProvidersForCapability,
  15 | } from "./server/providers";
  16 | import { inspectRawDatasetText } from "./src/core/dataset";
  17 | import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "./src/core/presets";
  18 | import { buildAnalystExamplesFromRuns } from "./src/core/adaption";
  19 | import { cellIndex } from "./src/core/rng";
  20 | import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH } from "./src/core/contracts";
  21 | import { analyzeFireIntelligenceAndDispatch } from "./src/core/dispatch";
  22 | import {
  23 |   DEFAULT_WIND_SHIFT_CONFIG,
  24 |   WIND_SHIFT_DEFAULT_DURATION_MIN,
  25 | } from "./src/core/windShiftMission";
  26 | import { buildEarthIntelBundle, getEarthConnectorStatuses } from "./server/earthIntel";
  27 | import {
  28 |   ensureNasaPowerDatasetInStore,
  29 |   loadNasaLocalSummary,
  30 |   syncNasaFeedsFromApi,
  31 | } from "./server/nasaFeeds";
  32 | import { ingestRealWorldDataset, loadRealBenchmarksSummary } from "./server/realGeoIngest";
  33 | import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "./server/mlEngine";
  34 | import {
  35 |   getBlackoutCheckpoint,
  36 |   getBlackoutForecastCsvPath,
  37 |   getBlackoutStatus,
  38 |   getBlackoutTerrainGrids,
  39 |   getRealNdwsSampleChips,
  40 |   ingestUnknownBlackoutDataset,
  41 |   runUnknownSampleByName,
  42 | } from "./server/blackoutService";
  43 | import type { BlackoutScenarioId } from "./src/core/blackoutEngine";
  44 | import { buildFullSystemContext } from "./server/systemContext";
  45 | import {
  46 |   getAntigravityCliStatus,
  47 |   readCleanedArtifact,
  48 |   runAntigravityDataCleaner,
  49 |   writeCleanedArtifact,
  50 | } from "./server/antigravityCleaner";
  51 | import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./server/localMlCleaner";
  52 | import {
  53 |   ANTIGRAVITY_MAX_INPUT_BYTES,
  54 |   applyCleanedDataToDataset,
  55 |   buildCleanedFileName,
  56 |   type AntigravityCleanOutput,
  57 |   type CleanedDatasetRecord,
  58 |   type CleanRoutingDecision,
  59 |   type UnknownDataMlClassificationSummary,
  60 |   sanitizeUploadFileName,
  61 | } from "./src/core/dataCleaner";
  62 | 
  63 | const PORT = Number(process.env.PORT ?? "3000") || 3000;
  64 | const app = express();
  65 | 
  66 | // Hydrate NASA LaRC POWER Ooty dataset from cached live slices if available.
  67 | ensureNasaPowerDatasetInStore();
  68 | 
  69 | app.use(express.json({ limit: "8mb" }));
  70 | 
  71 | // Security response headers (iframe-friendly, CSP allows Vite/React/Three/ECharts/WS offline-first)
  72 | app.use((_req, res, next) => {
  73 |   res.setHeader("X-Content-Type-Options", "nosniff");
  74 |   res.setHeader("Referrer-Policy", "no-referrer");
  75 |   res.setHeader(
  76 |     "Content-Security-Policy",
  77 |     "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' ws: wss: https:; worker-src 'self' blob:; frame-ancestors 'self' *;",
  78 |   );
  79 |   next();
  80 | });
  81 | 
  82 | // ---- Health & System Endpoints ----
  83 | app.get("/health", (_req, res) => {
  84 |   res.json({ status: "ok", service: "alex-fireline-api", offlineMode: store.offlineMode });
  85 | });
  86 | 
  87 | app.get("/ready", (_req, res) => {
  88 |   res.json({
  89 |     ready: store.datasets.size > 0,
  90 |     datasets: store.datasets.size,
  91 |     runs: store.runs.size,
  92 |     comparisons: store.comparisons.size,
  93 |   });
  94 | });
  95 | 
  96 | app.get("/v1/system/status", (_req, res) => {
  97 |   const datasets = Array.from(store.datasets.values());
  98 |   const runs = Array.from(store.runs.values());
  99 |   const activeRun = runs[runs.length - 1] ?? null;
 100 |   res.json({
 101 |     offlineMode: store.offlineMode,
 102 |     dailyBudgetUsd: store.dailyBudgetUsd,
 103 |     spentTodayUsd: store.spentTodayUsd,
 104 |     datasetCount: datasets.length,
 105 |     scenarioCount: store.scenarios.size,
 106 |     runCount: runs.length,
 107 |     comparisonCount: store.comparisons.size,
 108 |     missionCount: store.missions.size,
 109 |     activeRunId: activeRun?.runId ?? null,
 110 |     engineVersion: "fireline-physics-1.0.0",
 111 |     gridSpec: { width: GRID_WIDTH, height: GRID_HEIGHT, cellSizeM: 100, totalCells: 4096 },
 112 |   });
 113 | });
 114 | 
 115 | app.post("/v1/system/offline-mode", (req, res) => {
 116 |   const schema = z.object({ offlineMode: z.boolean() });
 117 |   const parsed = schema.safeParse(req.body);
 118 |   if (!parsed.success) {
 119 |     res.status(400).json({ error: "Invalid offlineMode flag" });
 120 |     return;
 121 |   }
 122 |   store.offlineMode = parsed.data.offlineMode;
 123 |   store.emitEvent({
 124 |     eventType: "provider.health.changed",
 125 |     sourceService: "alex-control-plane",
 126 |     traceId: `tr-mode-${Date.now()}`,
 127 |     missionId: null,
 128 |     scenarioId: null,
 129 |     runId: null,
 130 |     idempotencyKey: `MODE:${store.offlineMode}:${Date.now()}`,
 131 |     payload: { offlineMode: store.offlineMode },
 132 |     evidenceRefs: [],
 133 |   });
 134 |   store.recordAudit({
 135 |     actor: "operator",
 136 |     role: "ADMIN",
 137 |     tier: "EXECUTE",
 138 |     action: "SET_OFFLINE_MODE",
 139 |     target: "runtime",
 140 |     outcome: "COMPLETED",
 141 |     detail: `Offline mode set to ${store.offlineMode}`,
 142 |   });
 143 |   res.json({ offlineMode: store.offlineMode });
 144 | });
 145 | 
 146 | app.get("/v1/system/audit", (_req, res) => {
 147 |   res.json({ items: [...store.auditLogs].reverse() });
 148 | });
 149 | 
 150 | app.get("/v1/system/telemetry", (_req, res) => {
 151 |   res.json({
 152 |     dailyBudgetUsd: store.dailyBudgetUsd,
 153 |     spentTodayUsd: store.spentTodayUsd,
 154 |     items: [...store.telemetry].reverse(),
 155 |   });
 156 | });
 157 | 
 158 | app.get("/v1/missions", (_req, res) => {
 159 |   res.json({ items: Array.from(store.missions.values()).reverse() });
 160 | });
 161 | 
 162 | // ---- Mission 01: The Wind Shift (Stateful Mid-Run Disruption & Adaptive Replanning) ----
 163 | app.get("/v1/missions/wind-shift", (_req, res) => {
 164 |   res.json({ items: store.listWindShiftMissions() });
 165 | });
 166 | 
 167 | app.post("/v1/missions/wind-shift/start", (req, res) => {
 168 |   const schema = z.object({
 169 |     title: z.string().min(2).max(120).optional(),
 170 |     datasetVersionId: z.string().min(1).optional(),
 171 |     name: z.string().min(2).max(120).optional(),
 172 |     ignitionRow: z.number().int().min(0).max(63).optional(),
 173 |     ignitionCol: z.number().int().min(0).max(63).optional(),
 174 |     ignitionCells: z
 175 |       .array(z.object({ row: z.number().int().min(0).max(63), col: z.number().int().min(0).max(63) }))
 176 |       .min(1)
 177 |       .max(20)
 178 |       .optional(),
 179 |     durationMinutes: z.number().int().min(60).max(1440).optional(),
 180 |     eventAtMinute: z.number().int().min(10).max(1400).optional(),
 181 |     windSpeedMps: z.number().min(0.5).max(40).optional(),
 182 |     windFromDeg: z.number().min(0).max(360).optional(),
 183 |     windDirectionDeltaDeg: z.number().min(-360).max(360).optional(),
 184 |     windSpeedMultiplier: z.number().min(0.5).max(4.0).optional(),
 185 |     temperatureC: z.number().min(-10).max(55).optional(),
 186 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
 187 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
 188 |     strategyId: z
 189 |       .enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"])
 190 |       .optional(),
 191 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
 192 |     randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
 193 |     failedUnitId: z.string().min(1).max(40).optional(),
 194 |     secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
 195 |     secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
 196 |     autoAdvanceToTick: z.number().int().min(0).max(144).optional(),
 197 |   });
 198 |   const parsed = schema.safeParse(req.body ?? {});
 199 |   if (!parsed.success) {
 200 |     res.status(400).json({ error: "Invalid Wind Shift start parameters", issues: parsed.error.issues });
 201 |     return;
 202 |   }
 203 | 
 204 |   const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset()?.datasetVersionId;
 205 |   const ds = dsId ? store.datasets.get(dsId) : undefined;
 206 |   if (!ds) {
 207 |     res.status(404).json({ error: "Dataset version not found" });
 208 |     return;
 209 |   }
 210 | 
 211 |   const durationMinutes = parsed.data.durationMinutes ?? WIND_SHIFT_DEFAULT_DURATION_MIN;
 212 |   const scenario = snapScenarioToDataset(
 213 |     ds,
 214 |     createScenarioConfig({
 215 |       scenarioId: `SCN-WMS-${Date.now().toString(36).toUpperCase()}`,
 216 |       name: parsed.data.name ?? "Mission 01 — 12th-Hour Wind Shift",
 217 |       datasetVersionId: ds.datasetVersionId,
 218 |       ignitionCells:
 219 |         parsed.data.ignitionCells && parsed.data.ignitionCells.length > 0
 220 |           ? parsed.data.ignitionCells
 221 |           : [
 222 |               { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
 223 |               { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
 224 |             ],
 225 |       durationMinutes,
 226 |       weather: {
 227 |         windSpeedMps: parsed.data.windSpeedMps ?? 7.5,
 228 |         windFromDeg: parsed.data.windFromDeg ?? 225,
 229 |         temperatureC: parsed.data.temperatureC ?? 33,
 230 |         relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
 231 |         precipitationMmPerHr: 0,
 232 |         windShiftPerHourDeg: 0,
 233 |       },
 234 |       fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
 235 |       strategyId: parsed.data.strategyId ?? "PRIORITY_WEIGHTED_L2",
 236 |       reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
 237 |       randomSeed: parsed.data.randomSeed ?? 41027,
 238 |       objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
 239 |     }),
 240 |   );
 241 | 
 242 |   try {
 243 |     let state = store.startWindShiftMission(
 244 |       scenario,
 245 |       {
 246 |         eventAtMinute: Math.min(durationMinutes - 10, parsed.data.eventAtMinute ?? DEFAULT_WIND_SHIFT_CONFIG.eventAtMinute),
 247 |         wind: {
 248 |           directionDeltaDeg: parsed.data.windDirectionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
 249 |           speedMultiplier: parsed.data.windSpeedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
 250 |         },
 251 |         failedUnitId: parsed.data.failedUnitId ?? DEFAULT_WIND_SHIFT_CONFIG.failedUnitId,
 252 |         secondaryIgnition: {
 253 |           row: parsed.data.secondaryIgnitionRow ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.row,
 254 |           col: parsed.data.secondaryIgnitionCol ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.col,
 255 |         },
 256 |       },
 257 |       parsed.data.title,
 258 |     );
 259 |     if (parsed.data.autoAdvanceToTick && parsed.data.autoAdvanceToTick > 0) {
 260 |       state = store.advanceWindShiftMission(state.missionId, parsed.data.autoAdvanceToTick);
 261 |     }
 262 |     res.status(201).json(state);
 263 |   } catch (err) {
 264 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to start Wind Shift mission" });
 265 |   }
 266 | });
 267 | 
 268 | app.get("/v1/missions/:missionId/state", (req, res) => {
 269 |   try {
 270 |     res.json(store.getWindShiftMissionState(req.params.missionId));
 271 |   } catch (err) {
 272 |     res.status(404).json({ error: err instanceof Error ? err.message : "Mission not found" });
 273 |   }
 274 | });
 275 | 
 276 | app.post("/v1/missions/:missionId/advance", (req, res) => {
 277 |   const schema = z.object({ targetTick: z.number().int().min(1).max(144) });
 278 |   const parsed = schema.safeParse(req.body ?? {});
 279 |   if (!parsed.success) {
 280 |     res.status(400).json({ error: "Invalid targetTick", issues: parsed.error.issues });
 281 |     return;
 282 |   }
 283 |   try {
 284 |     res.json(store.advanceWindShiftMission(req.params.missionId, parsed.data.targetTick));
 285 |   } catch (err) {
 286 |     res.status(404).json({ error: err instanceof Error ? err.message : "Advance failed" });
 287 |   }
 288 | });
 289 | 
 290 | app.post("/v1/missions/:missionId/disrupt", (req, res) => {
 291 |   const schema = z.object({
 292 |     directionDeltaDeg: z.number().min(-360).max(360).optional(),
 293 |     speedMultiplier: z.number().min(0.5).max(4.0).optional(),
 294 |     failedUnitId: z.string().min(1).max(40).optional(),
 295 |     secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
 296 |     secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
 297 |   });
 298 |   const parsed = schema.safeParse(req.body ?? {});
 299 |   if (!parsed.success) {
 300 |     res.status(400).json({ error: "Invalid disruption payload", issues: parsed.error.issues });
 301 |     return;
 302 |   }
 303 |   try {
 304 |     const override =
 305 |       parsed.data.directionDeltaDeg !== undefined ||
 306 |       parsed.data.speedMultiplier !== undefined ||
 307 |       parsed.data.failedUnitId !== undefined ||
 308 |       (parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined)
 309 |         ? {
 310 |             ...(parsed.data.directionDeltaDeg !== undefined || parsed.data.speedMultiplier !== undefined
 311 |               ? {
 312 |                   wind: {
 313 |                     directionDeltaDeg:
 314 |                       parsed.data.directionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
 315 |                     speedMultiplier: parsed.data.speedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
 316 |                   },
 317 |                 }
 318 |               : {}),
 319 |             ...(parsed.data.failedUnitId ? { failedUnitId: parsed.data.failedUnitId } : {}),
 320 |             ...(parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined
 321 |               ? {
 322 |                   secondaryIgnition: {
 323 |                     row: parsed.data.secondaryIgnitionRow,
 324 |                     col: parsed.data.secondaryIgnitionCol,
 325 |                   },
 326 |                 }
 327 |               : {}),
 328 |           }
 329 |         : undefined;
 330 |     res.json(store.disruptWindShiftMission(req.params.missionId, override));
 331 |   } catch (err) {
 332 |     res.status(400).json({ error: err instanceof Error ? err.message : "Disruption failed" });
 333 |   }
 334 | });
 335 | 
 336 | app.post("/v1/missions/:missionId/replan", (req, res) => {
 337 |   try {
 338 |     res.json(store.replanWindShiftMission(req.params.missionId));
 339 |   } catch (err) {
 340 |     res.status(400).json({ error: err instanceof Error ? err.message : "Replan failed" });
 341 |   }
 342 | });
 343 | 
 344 | app.post("/v1/missions/:missionId/environment", (req, res) => {
 345 |   const schema = z.object({
 346 |     windSpeedMps: z.number().min(0.5).max(45).optional(),
 347 |     windFromDeg: z.number().min(0).max(360).optional(),
 348 |     windShiftPerHourDeg: z.number().min(-90).max(90).optional(),
 349 |     temperatureC: z.number().min(-10).max(55).optional(),
 350 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
 351 |     precipitationMmPerHr: z.number().min(0).max(30).optional(),
 352 |     note: z.string().min(1).max(180).optional(),
 353 |   });
 354 |   const parsed = schema.safeParse(req.body ?? {});
 355 |   if (!parsed.success) {
 356 |     res.status(400).json({ error: "Invalid environment parameters", issues: parsed.error.issues });
 357 |     return;
 358 |   }
 359 |   try {
 360 |     res.json(store.updateWindShiftEnvironment(req.params.missionId, parsed.data));
 361 |   } catch (err) {
 362 |     res.status(404).json({ error: err instanceof Error ? err.message : "Environment update failed" });
 363 |   }
 364 | });
 365 | 
 366 | app.get("/v1/missions/:missionId/evaluation", (req, res) => {
 367 |   try {
 368 |     res.json(store.getWindShiftEvaluation(req.params.missionId));
 369 |   } catch (err) {
 370 |     res.status(404).json({ error: err instanceof Error ? err.message : "Evaluation not found" });
 371 |   }
 372 | });
 373 | 
 374 | app.get("/v1/missions/:missionId/comparison", (req, res) => {
 375 |   try {
 376 |     const recompute = req.query.recompute === "true";
 377 |     res.json(store.getWindShiftComparison(req.params.missionId, recompute));
 378 |   } catch (err) {
 379 |     res.status(404).json({ error: err instanceof Error ? err.message : "Comparison not found" });
 380 |   }
 381 | });
 382 | 
 383 | app.get("/v1/agents/tasks", (_req, res) => {
 384 |   res.json({ items: store.agentTasks });
 385 | });
 386 | 
 387 | // ---- Real-Time Events (List + SSE Stream) ----
 388 | app.get("/v1/events", (_req, res) => {
 389 |   res.json({ items: [...store.events].reverse().slice(0, 100) });
 390 | });
 391 | 
 392 | app.get("/v1/events/stream", (req, res) => {
 393 |   res.setHeader("Content-Type", "text/event-stream");
 394 |   res.setHeader("Cache-Control", "no-cache");
 395 |   res.setHeader("Connection", "keep-alive");
 396 |   res.flushHeaders?.();
 397 | 
 398 |   const unsubscribe = store.subscribe((evt) => {
 399 |     res.write(`data: ${JSON.stringify(evt)}\n\n`);
 400 |   });
 401 | 
 402 |   const keepAlive = setInterval(() => {
 403 |     res.write(": heartbeat\n\n");
 404 |   }, 20000);
 405 | 
 406 |   req.on("close", () => {
 407 |     clearInterval(keepAlive);
 408 |     unsubscribe();
 409 |   });
 410 | });
 411 | 
 412 | // ---- Dataset Endpoints ----
 413 | app.get("/v1/datasets", (_req, res) => {
 414 |   const list = Array.from(store.datasets.values()).map((d) => ({
 415 |     datasetVersionId: d.datasetVersionId,
 416 |     name: d.name,
 417 |     description: d.description,
 418 |     sourceClass: d.sourceClass,
 419 |     createdAt: d.createdAt,
 420 |     gridSpec: d.gridSpec,
 421 |     readiness: d.readiness,
 422 |     assetCount: d.assets.length,
 423 |   }));
 424 |   res.json({ items: list });
 425 | });
 426 | 
 427 | app.get("/v1/datasets/antigravity/status", (_req, res) => {
 428 |   res.json({
 429 |     ...getAntigravityCliStatus(),
 430 |     cleanedCount: store.cleanedDatasets.length,
 431 |     cleanedDatasets: [...store.cleanedDatasets].reverse(),
 432 |   });
 433 | });
 434 | 
 435 | app.get("/v1/datasets/cleaned", (_req, res) => {
 436 |   res.json({ items: [...store.cleanedDatasets].reverse() });
 437 | });
 438 | 
 439 | app.get("/v1/datasets/nasa/summary", (_req, res) => {
 440 |   res.json({
 441 |     ...loadNasaLocalSummary(),
 442 |     nasaApiKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
 443 |     firmsMapKeyConfigured: Boolean(process.env.NASA_FIRMS_MAP_KEY?.trim()),
 444 |   });
 445 | });
 446 | 
 447 | app.post("/v1/datasets/nasa/sync", async (_req, res) => {
 448 |   try {
 449 |     const summary = await syncNasaFeedsFromApi();
 450 |     store.recordAudit({
 451 |       actor: "operator",
 452 |       role: "DATA_ENGINEER",
 453 |       tier: "EXECUTE",
 454 |       action: "SYNC_NASA_FEEDS",
 455 |       target: "NASA-EONET+POWER",
 456 |       outcome: "COMPLETED",
 457 |       detail: `Synced ${summary.eonetTotal} EONET events (${summary.eonetOpen} open), ${summary.powerHourlyCount}h/${summary.powerDailyCount}d POWER slices.`,
 458 |     });
 459 |     res.json(summary);
 460 |   } catch (err) {
 461 |     const msg = err instanceof Error ? err.message : "NASA sync failed";
 462 |     res.status(502).json({ error: msg });
 463 |   }
 464 | });
 465 | 
 466 | app.get("/v1/ml/status", (_req, res) => {
 467 |   res.json(getMlStatus());
 468 | });
 469 | 
 470 | app.post("/v1/ml/predict-spread", (req, res) => {
 471 |   const schema = z.object({
 472 |     runId: z.string().min(1),
 473 |     tick: z.number().int().min(0).max(200).optional(),
 474 |     modelChoice: z.enum(["mlp_2layer", "logistic_l2"]).optional(),
 475 |   });
 476 |   const parsed = schema.safeParse(req.body);
 477 |   if (!parsed.success) {
 478 |     res.status(400).json({ error: "Invalid predict-spread request", issues: parsed.error.issues });
 479 |     return;
 480 |   }
 481 |   const run = store.runs.get(parsed.data.runId);
 482 |   if (!run) {
 483 |     res.status(404).json({ error: "Run not found" });
 484 |     return;
 485 |   }
 486 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
 487 |   const snap =
 488 |     parsed.data.tick !== undefined
 489 |       ? run.snapshots[Math.min(parsed.data.tick, run.snapshots.length - 1)]
 490 |       : run.latestSnapshot;
 491 |   const pred = predictNextDaySpreadMl(ds, snap, parsed.data.modelChoice, run.scenario.weather);
 492 |   res.json(pred);
 493 | });
 494 | 
 495 | app.post("/v1/ml/identify", (req, res) => {
 496 |   const schema = z.object({
 497 |     fileName: z.string().min(1).max(200),
 498 |     content: z.string().min(1).max(500_000),
 499 |   });
 500 |   const parsed = schema.safeParse(req.body);
 501 |   if (!parsed.success) {
 502 |     res.status(400).json({ error: "Invalid identify request", issues: parsed.error.issues });
 503 |     return;
 504 |   }
 505 |   const safeName = sanitizeUploadFileName(parsed.data.fileName);
 506 |   res.json(identifyUnknownDatasetMl(safeName, parsed.data.content));
 507 | });
 508 | 
 509 | app.get("/v1/datasets/benchmarks", (_req, res) => {
 510 |   res.json({ items: loadRealBenchmarksSummary() });
 511 | });
 512 | 
 513 | app.post("/v1/datasets/real/ingest", async (req, res) => {
 514 |   const schema = z.object({
 515 |     lat: z.number().min(-70).max(75).optional(),
 516 |     lon: z.number().min(-180).max(180).optional(),
 517 |     name: z.string().min(2).max(120).optional(),
 518 |     runComparison: z.boolean().optional(),
 519 |   });
 520 |   const parsed = schema.safeParse(req.body ?? {});
 521 |   if (!parsed.success) {
 522 |     res.status(400).json({ error: "Invalid real ingest payload", issues: parsed.error.issues });
 523 |     return;
 524 |   }
 525 |   if (store.offlineMode) {
 526 |     res.status(503).json({ error: "Offline mode enabled; disable Offline mode to ingest live terrain/OSM/weather." });
 527 |     return;
 528 |   }
 529 |   try {
 530 |     const t0 = Date.now();
 531 |     const ds = await ingestRealWorldDataset({
 532 |       lat: parsed.data.lat,
 533 |       lon: parsed.data.lon,
 534 |       name: parsed.data.name,
 535 |     });
 536 |     store.datasets.set(ds.datasetVersionId, ds);
 537 | 
 538 |     let cmpResult: ReturnType<typeof store.runFairComparison> | null = null;
 539 |     if (parsed.data.runComparison !== false) {
 540 |       const peakWx = [...(ds.weatherSeries ?? [])].sort((a, b) => b.vpdKpa - a.vpdKpa)[0];
 541 |       const baseScenario = snapScenarioToDataset(
 542 |         ds,
 543 |         createScenarioConfig({
 544 |           scenarioId: `SCN-${ds.datasetVersionId}`,
 545 |           name: `${ds.name} — Containment Evaluation`,
 546 |           datasetVersionId: ds.datasetVersionId,
 547 |           ignitionCells: [
 548 |             { row: 32, col: 32 },
 549 |             { row: 33, col: 33 },
 550 |           ],
 551 |           durationMinutes: 180,
 552 |           weather: {
 553 |             windSpeedMps: Math.max(8, peakWx?.windSpeedMps ?? 9),
 554 |             windFromDeg: peakWx?.windFromDeg ?? 225,
 555 |             temperatureC: Math.max(28, peakWx?.temperatureC ?? 31),
 556 |             relativeHumidityPct: Math.min(35, peakWx?.relativeHumidityPct ?? 26),
 557 |             precipitationMmPerHr: 0,
 558 |             windShiftPerHourDeg: 3,
 559 |           },
 560 |           fuelMoistureMultiplier: 0.78,
 561 |           randomSeed: 41027,
 562 |           strategyId: "OPTIMISED_L3",
 563 |         }),
 564 |       );
 565 |       store.scenarios.set(baseScenario.scenarioId, baseScenario);
 566 |       cmpResult = store.runFairComparison(baseScenario, "operator:real-ingest");
 567 |     }
 568 | 
 569 |     store.agentTasks.unshift({
 570 |       taskId: `TSK-GEO-${Date.now().toString(36).toUpperCase()}`,
 571 |       role: "Data Intelligence Worker",
 572 |       status: "COMPLETED",
 573 |       providerId: "local-deterministic",
 574 |       modelId: "real-geo-ingest-1.0",
 575 |       latencyMs: Date.now() - t0,
 576 |       estimatedCostUsd: 0,
 577 |       summary: `Ingested real ${ds.name}: DEM ${Math.min(...ds.elevation).toFixed(0)}–${Math.max(...ds.elevation).toFixed(0)} m, ${ds.roads.filter((v) => v === 1).length} road cells, ${ds.assets.length} OSM assets, ${ds.weatherSeries?.length ?? 0} live weather hours.`,
 578 |       evidenceRefs: [ds.datasetVersionId, ...(cmpResult ? [cmpResult.comparison.comparisonId] : [])],
 579 |       createdAt: new Date().toISOString(),
 580 |     });
 581 |     store.recordAudit({
 582 |       actor: "operator",
 583 |       role: "DATA_ENGINEER",
 584 |       tier: "EXECUTE",
 585 |       action: "INGEST_REAL_DATASET",
 586 |       target: ds.datasetVersionId,
 587 |       outcome: "COMPLETED",
 588 |       detail: ds.provenanceSources?.join(" | ") ?? ds.name,
 589 |     });
 590 |     store.persist();
 591 | 
 592 |     res.status(201).json({
 593 |       datasetVersion: ds,
 594 |       comparison: cmpResult?.comparison ?? null,
 595 |       runs: cmpResult?.runs.map((r) => store.summarizeRunForList(r)) ?? [],
 596 |     });
 597 |   } catch (err) {
 598 |     res.status(502).json({ error: err instanceof Error ? err.message : "Real dataset ingestion failed" });
 599 |   }
 600 | });
 601 | 
 602 | app.get("/v1/datasets/catalog", (_req, res) => {
 603 |   const catalogPath = path.resolve(process.cwd(), "storage", "datasets", "imported", "fireline_catalog.json");
 604 |   if (!fs.existsSync(catalogPath)) {
 605 |     res.json({ imported: false, gridSpecs: [], sources: [], assets: [], note: "No imported catalog found." });
 606 |     return;
 607 |   }
 608 |   try {
 609 |     const data = JSON.parse(fs.readFileSync(catalogPath, "utf-8")) as Record<string, unknown>;
 610 |     res.json({ imported: true, ...data });
 611 |   } catch {
 612 |     res.status(500).json({ error: "Failed to read imported catalog JSON" });
 613 |   }
 614 | });
 615 | 
 616 | app.get("/v1/datasets/cleaned/:cleanedId/download", (req, res) => {
 617 |   const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
 618 |   if (!record) {
 619 |     res.status(404).json({ error: "Cleaned dataset not found" });
 620 |     return;
 621 |   }
 622 |   const content = readCleanedArtifact(`${record.cleanedId}-${record.cleanedFileName}`) ?? record.analysis.cleanedContent;
 623 |   const contentType =
 624 |     record.analysis.cleanedFormat === "CSV"
 625 |       ? "text/csv; charset=utf-8"
 626 |       : record.analysis.cleanedFormat === "GEOJSON"
 627 |         ? "application/geo+json; charset=utf-8"
 628 |         : "application/json; charset=utf-8";
 629 |   const safeDownload = sanitizeUploadFileName(record.cleanedFileName);
 630 |   res.setHeader("Content-Type", contentType);
 631 |   res.setHeader("Content-Disposition", `attachment; filename="${safeDownload}"`);
 632 |   res.send(content);
 633 | });
 634 | 
 635 | app.post("/v1/datasets/cleaned/:cleanedId/apply", (req, res) => {
 636 |   const schema = z.object({
 637 |     baseDatasetVersionId: z.string().min(1).max(120).optional(),
 638 |   });
 639 |   const parsed = schema.safeParse(req.body ?? {});
 640 |   if (!parsed.success) {
 641 |     res.status(400).json({ error: "Invalid apply payload" });
 642 |     return;
 643 |   }
 644 |   const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
 645 |   if (!record) {
 646 |     res.status(404).json({ error: "Cleaned dataset not found" });
 647 |     return;
 648 |   }
 649 |   const recordRouting = record.routing;
 650 |   const isMetadataOnly = recordRouting
 651 |     ? recordRouting.targetSection === "metadataOnly" || !recordRouting.autoApply
 652 |     : record.analysis.domainCategory === "UNKNOWN";
 653 |   if (isMetadataOnly) {
 654 |     res.status(422).json({
 655 |       error:
 656 |         recordRouting?.reason ??
 657 |         "Cleaned artifact is metadata-only and cannot modify an active FIRELINE dataset.",
 658 |       routing: recordRouting ?? null,
 659 |     });
 660 |     return;
 661 |   }
 662 | 
 663 |   const base =
 664 |     (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
 665 |     store.getPrimaryDataset();
 666 |   if (!base) {
 667 |     res.status(404).json({ error: "No base dataset available" });
 668 |     return;
 669 |   }
 670 | 
 671 |   const newDatasetVersionId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
 672 |   const applied = applyCleanedDataToDataset(base, record.analysis, record.originalFileName, newDatasetVersionId);
 673 |   if (applied.appliedSection === "metadataOnly") {
 674 |     res.status(422).json({
 675 |       error: "Cleaned artifact did not pass FIRELINE layer schema validation; active dataset unchanged.",
 676 |       routing: recordRouting ?? null,
 677 |     });
 678 |     return;
 679 |   }
 680 |   store.datasets.set(applied.dataset.datasetVersionId, applied.dataset);
 681 |   record.appliedDatasetVersionId = applied.dataset.datasetVersionId;
 682 |   record.appliedSection = applied.appliedSection;
 683 |   if (record.routing) record.routing.applied = true;
 684 | 
 685 |   store.recordAudit({
 686 |     actor: "operator",
 687 |     role: "DATA_ENGINEER",
 688 |     tier: "EXECUTE",
 689 |     action: "APPLY_CLEANED_DATASET",
 690 |     target: applied.dataset.datasetVersionId,
 691 |     outcome: "COMPLETED",
 692 |     detail: applied.summary,
 693 |   });
 694 |   store.emitEvent({
 695 |     eventType: "dataset.validation.completed",
 696 |     sourceService: "unknown-data-cleaner",
 697 |     traceId: `tr-cln-apply-${Date.now()}`,
 698 |     missionId: null,
 699 |     scenarioId: null,
 700 |     runId: null,
 701 |     idempotencyKey: `APPLY:${record.cleanedId}:${applied.dataset.datasetVersionId}`,
 702 |     payload: {
 703 |       cleanedId: record.cleanedId,
 704 |       datasetVersionId: applied.dataset.datasetVersionId,
 705 |       appliedSection: applied.appliedSection,
 706 |       providerId: record.providerId,
 707 |     },
 708 |     evidenceRefs: [record.cleanedId, applied.dataset.datasetVersionId],
 709 |   });
 710 |   store.persist();
 711 | 
 712 |   res.status(201).json({
 713 |     record,
 714 |     datasetVersion: applied.dataset,
 715 |     appliedSection: applied.appliedSection,
 716 |     summary: applied.summary,
 717 |   });
 718 | });
 719 | 
 720 | app.post("/v1/datasets/antigravity/clean", async (req, res) => {
 721 |   const schema = z.object({
 722 |     fileName: z.string().min(1).max(200),
 723 |     content: z.string().min(1).max(500_000),
 724 |     applyToActiveDataset: z.boolean().optional(),
 725 |     baseDatasetVersionId: z.string().min(1).max(120).optional(),
 726 |   });
 727 |   const parsed = schema.safeParse(req.body);
 728 |   if (!parsed.success) {
 729 |     res.status(400).json({ error: "Invalid clean request payload", issues: parsed.error.issues });
 730 |     return;
 731 |   }
 732 | 
 733 |   const safeName = sanitizeUploadFileName(parsed.data.fileName);
 734 |   const rawBytes = Buffer.byteLength(parsed.data.content, "utf-8");
 735 |   const cliStatus = getAntigravityCliStatus();
 736 |   if (!cliStatus.available) {
 737 |     res.status(503).json({ error: cliStatus.note });
 738 |     return;
 739 |   }
 740 |   if (rawBytes > cliStatus.maxInputBytes) {
 741 |     res.status(413).json({
 742 |       error: `Payload exceeds ${Math.round(cliStatus.maxInputBytes / 1000)} KB local cleaner input limit (${Math.round(rawBytes / 1000)} KB received).`,
 743 |     });
 744 |     return;
 745 |   }
 746 | 
 747 |   const beforeInspect = inspectRawDatasetText(safeName, parsed.data.content);
 748 |   const traceId = `tr-cln-${Date.now()}`;
 749 |   const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
 750 |   const preferCli = cliStatus.cliAvailable && rawBytes <= ANTIGRAVITY_MAX_INPUT_BYTES;
 751 | 
 752 |   try {
 753 |     let usedCli = preferCli;
 754 |     let cliFallbackReason: string | null = null;
 755 |     let analysis: AntigravityCleanOutput | null = null;
 756 |     let conversationId: string | null = null;
 757 |     let durationMs = 0;
 758 |     let routing: CleanRoutingDecision | null = null;
 759 | 
 760 |     if (preferCli) {
 761 |       try {
 762 |         const result = await runAntigravityDataCleaner({
 763 |           fileName: safeName,
 764 |           content: parsed.data.content,
 765 |           inspectReport: beforeInspect,
 766 |         });
 767 |         analysis = result.analysis;
 768 |         conversationId = result.conversationId;
 769 |         durationMs = result.durationMs;
 770 |         routing = routeCleanedAnalysis(result.analysis, mlIdentification);
 771 |       } catch (err) {
 772 |         if (!cliStatus.localMlAvailable) throw err;
 773 |         cliFallbackReason = err instanceof Error ? err.message.slice(0, 200) : "Antigravity CLI execution failed";
 774 |         usedCli = false;
 775 |         const local = cleanUnknownDataLocally({
 776 |           fileName: safeName,
 777 |           content: parsed.data.content,
 778 |           mlIdentification,
 779 |           inspectReport: beforeInspect,
 780 |         });
 781 |         analysis = local.analysis;
 782 |         durationMs = local.durationMs;
 783 |         routing = local.routing;
 784 |       }
 785 |     } else {
 786 |       const local = cleanUnknownDataLocally({
 787 |         fileName: safeName,
 788 |         content: parsed.data.content,
 789 |         mlIdentification,
 790 |         inspectReport: beforeInspect,
 791 |       });
 792 |       analysis = local.analysis;
 793 |       durationMs = local.durationMs;
 794 |       routing = local.routing;
 795 |     }
 796 | 
 797 |     if (!analysis || !routing) {
 798 |       throw new Error("Unknown-data cleaner returned no analysis.");
 799 |     }
 800 |     if (cliFallbackReason) {
 801 |       routing.reason = `Antigravity CLI failed (${cliFallbackReason}); built-in local ML cleaner used instead. ${routing.reason}`.slice(0, 600);
 802 |     }
 803 | 
 804 |     const providerId: CleanedDatasetRecord["providerId"] = usedCli ? "antigravity-cli" : "local-ml-cleaner";
 805 |     const modelId = usedCli ? "local-agy-cli" : mlIdentification.modelVersion;
 806 |     const cleanedId = `CLN-${Date.now().toString(36).toUpperCase()}`;
 807 |     const cleanedFileName = buildCleanedFileName(safeName, analysis.cleanedFormat);
 808 |     const afterInspect = inspectRawDatasetText(cleanedFileName, analysis.cleanedContent);
 809 |     writeCleanedArtifact(`${cleanedId}-${cleanedFileName}`, analysis.cleanedContent);
 810 | 
 811 |     let appliedDatasetVersion: ReturnType<typeof applyCleanedDataToDataset> | null = null;
 812 |     const shouldApply =
 813 |       parsed.data.applyToActiveDataset !== false &&
 814 |       routing.autoApply &&
 815 |       routing.targetSection !== "metadataOnly";
 816 |     if (shouldApply) {
 817 |       const base =
 818 |         (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
 819 |         store.getPrimaryDataset();
 820 |       if (base) {
 821 |         const newId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
 822 |         const candidate = applyCleanedDataToDataset(base, analysis, safeName, newId);
 823 |         if (candidate.appliedSection !== "metadataOnly") {
 824 |           appliedDatasetVersion = candidate;
 825 |           store.datasets.set(candidate.dataset.datasetVersionId, candidate.dataset);
 826 |           routing.applied = true;
 827 |         } else {
 828 |           routing.autoApply = false;
 829 |           routing.reason = `${routing.reason} No FIRELINE layer was modified because the cleaned rows did not pass layer schema validation; artifact archived.`.slice(0, 600);
 830 |         }
 831 |       }
 832 |     }
 833 | 
 834 |     const mlSummary: UnknownDataMlClassificationSummary = {
 835 |       available: mlIdentification.available,
 836 |       modelVersion: mlIdentification.modelVersion,
 837 |       predictedClass: mlIdentification.predictedClass,
 838 |       confidence: mlIdentification.confidence,
 839 |       isOutOfDistribution: mlIdentification.isOutOfDistribution,
 840 |       top3: mlIdentification.top3,
 841 |       detectedFormat: mlIdentification.detectedFormat,
 842 |       qualityHints: mlIdentification.qualityHints,
 843 |       recommendedAction: mlIdentification.recommendedAction,
 844 |       suggestedSection: routing.targetSection,
 845 |       sortKeys: routing.sortKeys,
 846 |       inferenceMs: mlIdentification.inferenceMs,
 847 |     };
 848 | 
 849 |     const record: CleanedDatasetRecord = {
 850 |       cleanedId,
 851 |       originalFileName: safeName,
 852 |       cleanedFileName,
 853 |       createdAt: new Date().toISOString(),
 854 |       providerId,
 855 |       durationMs,
 856 |       conversationId,
 857 |       analysis,
 858 |       rawByteSize: rawBytes,
 859 |       cleanedByteSize: Buffer.byteLength(analysis.cleanedContent, "utf-8"),
 860 |       appliedDatasetVersionId: appliedDatasetVersion?.dataset.datasetVersionId ?? null,
 861 |       appliedSection: appliedDatasetVersion?.appliedSection ?? null,
 862 |       beforeReadiness: beforeInspect.readinessEstimate,
 863 |       afterReadiness: afterInspect.readinessEstimate,
 864 |       beforeDuplicates: beforeInspect.duplicateRows,
 865 |       afterDuplicates: afterInspect.duplicateRows,
 866 |       beforeMissing: beforeInspect.missingValues,
 867 |       afterMissing: afterInspect.missingValues,
 868 |       mlIdentification: mlSummary,
 869 |       routing,
 870 |     };
 871 | 
 872 |     store.cleanedDatasets.push(record);
 873 |     store.agentTasks.unshift({
 874 |       taskId: `TSK-CLN-${Date.now().toString(36).toUpperCase()}`,
 875 |       role: "Data Intelligence Worker",
 876 |       status: "COMPLETED",
 877 |       providerId,
 878 |       modelId,
 879 |       latencyMs: durationMs,
 880 |       estimatedCostUsd: 0,
 881 |       summary: `Cleaned ${safeName} via ${usedCli ? "Antigravity CLI" : "local ML cleaner"} (${analysis.dataType} / ${analysis.domainCategory}, ${analysis.inputCondition}): ${beforeInspect.readinessEstimate} → ${afterInspect.readinessEstimate} (${analysis.rowCountBefore}→${analysis.rowCountAfter} rows), routed to ${routing.targetSection}${routing.applied ? " (applied)" : " (archived)"}.`,
 882 |       evidenceRefs: [cleanedId, ...(appliedDatasetVersion ? [appliedDatasetVersion.dataset.datasetVersionId] : [])],
 883 |       createdAt: record.createdAt,
 884 |     });
 885 |     store.recordTelemetry({
 886 |       traceId,
 887 |       providerId,
 888 |       modelId,
 889 |       taskType: "UNKNOWN_DATA_CLEANING",
 890 |       latencyMs: durationMs,
 891 |       estimatedCostUsd: 0,
 892 |       status: "OK",
 893 |       ...(cliFallbackReason ? { fallbackReason: cliFallbackReason } : {}),
 894 |     });
 895 |     store.recordAudit({
 896 |       actor: "operator",
 897 |       role: "DATA_ENGINEER",
 898 |       tier: "EXECUTE",
 899 |       action: "CLEAN_UNKNOWN_DATA",
 900 |       target: safeName,
 901 |       outcome: "COMPLETED",
 902 |       detail: `${analysis.dataType} (${analysis.inputCondition}) → ${cleanedFileName} via ${usedCli ? "antigravity-cli" : "local-ml-cleaner"} [${analysis.cleaningActions.length} actions, route=${routing.targetSection}${routing.applied ? ", applied" : ", archived"}]`,
 903 |     });
 904 |     store.emitEvent({
 905 |       eventType: "dataset.validation.completed",
 906 |       sourceService: "unknown-data-cleaner",
 907 |       traceId,
 908 |       missionId: null,
 909 |       scenarioId: null,
 910 |       runId: null,
 911 |       idempotencyKey: `CLEAN:${cleanedId}`,
 912 |       payload: {
 913 |         cleanedId,
 914 |         originalFileName: safeName,
 915 |         cleanedFileName,
 916 |         providerId,
 917 |         mlClass: routing.mlClass,
 918 |         isOutOfDistribution: routing.isOutOfDistribution,
 919 |         targetSection: routing.targetSection,
 920 |         domainCategory: analysis.domainCategory,
 921 |         inputCondition: analysis.inputCondition,
 922 |         appliedDatasetVersionId: record.appliedDatasetVersionId,
 923 |       },
 924 |       evidenceRefs: [cleanedId, ...(record.appliedDatasetVersionId ? [record.appliedDatasetVersionId] : [])],
 925 |     });
 926 |     store.persist();
 927 | 
 928 |     res.status(201).json({
 929 |       record,
 930 |       datasetVersion: appliedDatasetVersion?.dataset ?? null,
 931 |       appliedSection: appliedDatasetVersion?.appliedSection ?? null,
 932 |       appliedSummary: appliedDatasetVersion?.summary ?? null,
 933 |       routing,
 934 |       mlIdentification: mlSummary,
 935 |       beforeInspect,
 936 |       afterInspect,
 937 |     });
 938 |   } catch (err) {
 939 |     const message = err instanceof Error ? err.message : "Unknown-data cleaning failed";
 940 |     store.recordTelemetry({
 941 |       traceId,
 942 |       providerId: "unknown-data-cleaner",
 943 |       modelId: "cleaner",
 944 |       taskType: "UNKNOWN_DATA_CLEANING",
 945 |       latencyMs: 0,
 946 |       estimatedCostUsd: 0,
 947 |       status: "ERROR",
 948 |       fallbackReason: message.slice(0, 200),
 949 |     });
 950 |     store.recordAudit({
 951 |       actor: "operator",
 952 |       role: "DATA_ENGINEER",
 953 |       tier: "EXECUTE",
 954 |       action: "CLEAN_UNKNOWN_DATA",
 955 |       target: safeName,
 956 |       outcome: "FAILED",
 957 |       detail: message.slice(0, 200),
 958 |     });
 959 |     res.status(502).json({ error: message });
 960 |   }
 961 | });
 962 | 
 963 | app.get("/v1/datasets/:datasetId", (req, res) => {
 964 |   const ds = store.datasets.get(req.params.datasetId);
 965 |   if (!ds) {
 966 |     res.status(404).json({ error: "Dataset not found" });
 967 |     return;
 968 |   }
 969 |   res.json(ds);
 970 | });
 971 | 
 972 | app.get("/v1/datasets/:datasetId/readiness", (req, res) => {
 973 |   const ds = store.datasets.get(req.params.datasetId);
 974 |   if (!ds) {
 975 |     res.status(404).json({ error: "Dataset not found" });
 976 |     return;
 977 |   }
 978 |   res.json(ds.readiness);
 979 | });
 980 | 
 981 | app.get("/v1/datasets/:datasetId/manifest", (req, res) => {
 982 |   const ds = store.datasets.get(req.params.datasetId);
 983 |   if (!ds) {
 984 |     res.status(404).json({ error: "Dataset not found" });
 985 |     return;
 986 |   }
 987 |   const manifest = {
 988 |     datasetVersionId: ds.datasetVersionId,
 989 |     gridSpec: ds.gridSpec,
 990 |     readinessStatus: ds.readiness.status,
 991 |     layers: ds.readiness.layerStats,
 992 |   };
 993 |   res.json({ ...manifest, sha256: sha256Hex(JSON.stringify(manifest)) });
 994 | });
 995 | 
 996 | app.post("/v1/datasets/inspect", (req, res) => {
 997 |   const schema = z.object({
 998 |     fileName: z.string().min(1).max(200),
 999 |     content: z.string().max(5_000_000),
1000 |   });
1001 |   const parsed = schema.safeParse(req.body);
1002 |   if (!parsed.success) {
1003 |     res.status(400).json({ error: "Invalid inspect payload", issues: parsed.error.issues });
1004 |     return;
1005 |   }
1006 |   const safeName = path.basename(parsed.data.fileName);
1007 |   const report = inspectRawDatasetText(safeName, parsed.data.content);
1008 |   const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
1009 |   store.recordAudit({
1010 |     actor: "operator",
1011 |     role: "DATA_ENGINEER",
1012 |     tier: "SUGGEST",
1013 |     action: "INSPECT_DATASET",
1014 |     target: safeName,
1015 |     outcome: "COMPLETED",
1016 |     detail: `Format ${report.format}, rows ${report.rowCount}, readiness ${report.readinessEstimate}, ML=${mlIdentification.predictedClass} (${Math.round(mlIdentification.confidence * 100)}%)`,
1017 |   });
1018 |   res.json({ ...report, mlIdentification });
1019 | });
1020 | 
1021 | // ---- Scenarios & Fair Comparison ----
1022 | app.get("/v1/scenarios", (_req, res) => {
1023 |   res.json({ items: Array.from(store.scenarios.values()).reverse() });
1024 | });
1025 | 
1026 | app.post("/v1/scenarios", (req, res) => {
1027 |   const schema = z.object({
1028 |     name: z.string().min(2).max(120),
1029 |     datasetVersionId: z.string().min(1),
1030 |     ignitionRow: z.number().int().min(0).max(63),
1031 |     ignitionCol: z.number().int().min(0).max(63),
1032 |     durationMinutes: z.number().int().min(20).max(1440),
1033 |     windSpeedMps: z.number().min(0).max(40),
1034 |     windFromDeg: z.number().min(0).max(360),
1035 |     temperatureC: z.number().min(-10).max(55),
1036 |     relativeHumidityPct: z.number().min(5).max(100),
1037 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0),
1038 |     strategyId: z.enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"]),
1039 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
1040 |     randomSeed: z.number().int().min(1).max(2_147_483_647),
1041 |     objectiveWeights: z
1042 |       .object({
1043 |         wA: z.number().min(0).max(20),
1044 |         wT: z.number().min(0).max(20),
1045 |         wR: z.number().min(0).max(20),
1046 |         wD: z.number().min(0).max(1),
1047 |         wV: z.number().min(0).max(20),
1048 |       })
1049 |       .optional(),
1050 |   });
1051 |   const parsed = schema.safeParse(req.body);
1052 |   if (!parsed.success) {
1053 |     res.status(400).json({ error: "Invalid scenario parameters", issues: parsed.error.issues });
1054 |     return;
1055 |   }
1056 |   const ds = store.datasets.get(parsed.data.datasetVersionId);
1057 |   if (!ds) {
1058 |     res.status(404).json({ error: "Dataset version not found" });
1059 |     return;
1060 |   }
1061 |   const scenario = snapScenarioToDataset(ds, createScenarioConfig({
1062 |     scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
1063 |     name: parsed.data.name,
1064 |     datasetVersionId: ds.datasetVersionId,
1065 |     ignitionCells: [
1066 |       { row: parsed.data.ignitionRow, col: parsed.data.ignitionCol },
1067 |       { row: Math.min(63, parsed.data.ignitionRow + 1), col: parsed.data.ignitionCol },
1068 |     ],
1069 |     durationMinutes: parsed.data.durationMinutes,
1070 |     weather: {
1071 |       windSpeedMps: parsed.data.windSpeedMps,
1072 |       windFromDeg: parsed.data.windFromDeg,
1073 |       temperatureC: parsed.data.temperatureC,
1074 |       relativeHumidityPct: parsed.data.relativeHumidityPct,
1075 |       precipitationMmPerHr: 0,
1076 |       windShiftPerHourDeg: 4,
1077 |     },
1078 |     fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier,
1079 |     strategyId: parsed.data.strategyId,
1080 |     reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
1081 |     randomSeed: parsed.data.randomSeed,
1082 |     objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
1083 |   }));
1084 |   store.scenarios.set(scenario.scenarioId, scenario);
1085 |   store.persist();
1086 |   res.status(201).json(scenario);
1087 | });
1088 | 
1089 | app.get("/v1/comparisons", (_req, res) => {
1090 |   res.json({ items: Array.from(store.comparisons.values()).reverse() });
1091 | });
1092 | 
1093 | app.post("/v1/scenarios/compare", (req, res) => {
1094 |   const schema = z.object({
1095 |     scenarioId: z.string().min(1).optional(),
1096 |     datasetVersionId: z.string().min(1).optional(),
1097 |     name: z.string().min(2).max(120).optional(),
1098 |     ignitionRow: z.number().int().min(0).max(63).optional(),
1099 |     ignitionCol: z.number().int().min(0).max(63).optional(),
1100 |     durationMinutes: z.number().int().min(30).max(1440).optional(),
1101 |     windSpeedMps: z.number().min(0).max(40).optional(),
1102 |     windFromDeg: z.number().min(0).max(360).optional(),
1103 |     temperatureC: z.number().min(-10).max(55).optional(),
1104 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
1105 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
1106 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
1107 |     randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
1108 |     objectiveWeights: z
1109 |       .object({
1110 |         wA: z.number().min(0).max(20),
1111 |         wT: z.number().min(0).max(20),
1112 |         wR: z.number().min(0).max(20),
1113 |         wD: z.number().min(0).max(1),
1114 |         wV: z.number().min(0).max(20),
1115 |       })
1116 |       .optional(),
1117 |   });
1118 |   const parsed = schema.safeParse(req.body ?? {});
1119 |   if (!parsed.success) {
1120 |     res.status(400).json({ error: "Invalid comparison request", issues: parsed.error.issues });
1121 |     return;
1122 |   }
1123 | 
1124 |   let baseScenario = parsed.data.scenarioId ? store.scenarios.get(parsed.data.scenarioId) : undefined;
1125 |   if (!baseScenario) {
1126 |     const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset().datasetVersionId;
1127 |     const ds = store.datasets.get(dsId);
1128 |     if (!ds) {
1129 |       res.status(404).json({ error: "Dataset version not found" });
1130 |       return;
1131 |     }
1132 |     baseScenario = snapScenarioToDataset(ds, createScenarioConfig({
1133 |       scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
1134 |       name: parsed.data.name ?? "Custom Fair Comparison",
1135 |       datasetVersionId: ds.datasetVersionId,
1136 |       ignitionCells: [
1137 |         { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
1138 |         { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
1139 |       ],
1140 |       durationMinutes: parsed.data.durationMinutes ?? 180,
1141 |       weather: {
1142 |         windSpeedMps: parsed.data.windSpeedMps ?? 9.2,
1143 |         windFromDeg: parsed.data.windFromDeg ?? 225,
1144 |         temperatureC: parsed.data.temperatureC ?? 33,
1145 |         relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
1146 |         precipitationMmPerHr: 0,
1147 |         windShiftPerHourDeg: 4,
1148 |       },
1149 |       fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
1150 |       reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
1151 |       randomSeed: parsed.data.randomSeed ?? 41027,
1152 |       objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
1153 |     }));
1154 |   } else {
1155 |     baseScenario = snapScenarioToDataset(store.datasets.get(baseScenario.datasetVersionId)!, baseScenario);
1156 |   }
1157 | 
1158 |   try {
1159 |     const result = store.runFairComparison(baseScenario);
1160 |     const optRun = result.runs[result.runs.length - 1];
1161 |     const optDs = optRun ? store.datasets.get(optRun.datasetVersionId) : undefined;
1162 |     let proactiveSummary: {
1163 |       nwcgClass: string;
1164 |       totalPersonnel: number;
1165 |       primaryRoute: string;
1166 |       affectedAreaHa: number;
1167 |       potentially120mHa: number;
1168 |     } | null = null;
1169 |     if (optRun && optDs) {
1170 |       const plan = analyzeFireIntelligenceAndDispatch(optDs, optRun);
1171 |       proactiveSummary = {
1172 |         nwcgClass: plan.nwcgClass,
1173 |         totalPersonnel: plan.totalPersonnel,
1174 |         primaryRoute: plan.corridors[0]?.label ?? "None",
1175 |         affectedAreaHa: plan.affectedAreaHa,
1176 |         potentially120mHa: plan.potentially120mHa,
1177 |       };
1178 |       store.emitEvent({
1179 |         eventType: "fire.region.risk_changed",
1180 |         sourceService: "fireline-proactive-intel",
1181 |         traceId: `tr-dispatch-${Date.now()}`,
1182 |         missionId: optRun.missionId,
1183 |         scenarioId: optRun.scenarioId,
1184 |         runId: optRun.runId,
1185 |         idempotencyKey: `PROACTIVE:${optRun.runId}:TICK:${plan.tick}`,
1186 |         payload: {
1187 |           mode: "PROACTIVE_DISPATCH_BRIEF",
1188 |           nwcgClass: plan.nwcgClass,
1189 |           affectedAreaHa: plan.affectedAreaHa,
1190 |           potentially120mHa: plan.potentially120mHa,
1191 |           totalPersonnel: plan.totalPersonnel,
1192 |           primaryRoute: plan.corridors[0]?.label ?? "None",
1193 |           byramFlameLengthM: plan.byramFlameLengthM,
1194 |         },
1195 |         evidenceRefs: [optRun.runId, optRun.datasetVersionId],
1196 |       });
1197 |     }
1198 |     res.status(201).json({
1199 |       comparison: result.comparison,
1200 |       runs: result.runs.map((r) => store.summarizeRunForList(r)),
1201 |       proactiveDispatch: proactiveSummary,
1202 |     });
1203 |   } catch (err) {
1204 |     res.status(400).json({ error: err instanceof Error ? err.message : "Comparison failed" });
1205 |   }
1206 | });
1207 | 
1208 | // ---- Simulation Runs Endpoints ----
1209 | app.get("/v1/runs", (_req, res) => {
1210 |   const list = Array.from(store.runs.values())
1211 |     .reverse()
1212 |     .map((r) => store.summarizeRunForList(r));
1213 |   res.json({ items: list });
1214 | });
1215 | 
1216 | app.post("/v1/runs", (req, res) => {
1217 |   const schema = z.object({ scenarioId: z.string().min(1) });
1218 |   const parsed = schema.safeParse(req.body);
1219 |   if (!parsed.success) {
1220 |     res.status(400).json({ error: "scenarioId required" });
1221 |     return;
1222 |   }
1223 |   const sc = store.scenarios.get(parsed.data.scenarioId);
1224 |   if (!sc) {
1225 |     res.status(404).json({ error: "Scenario not found" });
1226 |     return;
1227 |   }
1228 |   try {
1229 |     const run = store.createAndExecuteRun(sc);
1230 |     const ds = store.datasets.get(run.datasetVersionId);
1231 |     let proactiveDispatch: {
1232 |       nwcgClass: string;
1233 |       totalPersonnel: number;
1234 |       primaryRoute: string;
1235 |       affectedAreaHa: number;
1236 |       potentially120mHa: number;
1237 |     } | null = null;
1238 |     if (ds) {
1239 |       const plan = analyzeFireIntelligenceAndDispatch(ds, run);
1240 |       proactiveDispatch = {
1241 |         nwcgClass: plan.nwcgClass,
1242 |         totalPersonnel: plan.totalPersonnel,
1243 |         primaryRoute: plan.corridors[0]?.label ?? "None",
1244 |         affectedAreaHa: plan.affectedAreaHa,
1245 |         potentially120mHa: plan.potentially120mHa,
1246 |       };
1247 |       store.emitEvent({
1248 |         eventType: "fire.region.risk_changed",
1249 |         sourceService: "fireline-proactive-intel",
1250 |         traceId: `tr-dispatch-${Date.now()}`,
1251 |         missionId: run.missionId,
1252 |         scenarioId: run.scenarioId,
1253 |         runId: run.runId,
1254 |         idempotencyKey: `PROACTIVE:${run.runId}:TICK:${plan.tick}`,
1255 |         payload: {
1256 |           mode: "PROACTIVE_DISPATCH_BRIEF",
1257 |           nwcgClass: plan.nwcgClass,
1258 |           affectedAreaHa: plan.affectedAreaHa,
1259 |           potentially120mHa: plan.potentially120mHa,
1260 |           totalPersonnel: plan.totalPersonnel,
1261 |           primaryRoute: plan.corridors[0]?.label ?? "None",
1262 |           byramFlameLengthM: plan.byramFlameLengthM,
1263 |         },
1264 |         evidenceRefs: [run.runId, run.datasetVersionId],
1265 |       });
1266 |     }
1267 |     res.status(201).json({ ...store.summarizeRunForList(run), proactiveDispatch });
1268 |   } catch (err) {
1269 |     res.status(400).json({ error: err instanceof Error ? err.message : "Run execution failed" });
1270 |   }
1271 | });
1272 | 
1273 | app.get("/v1/runs/:runId", (req, res) => {
1274 |   const run = store.runs.get(req.params.runId);
1275 |   if (!run) {
1276 |     res.status(404).json({ error: "Run not found" });
1277 |     return;
1278 |   }
1279 |   res.json(run);
1280 | });
1281 | 
1282 | app.get("/v1/runs/:runId/metrics", (req, res) => {
1283 |   const run = store.runs.get(req.params.runId);
1284 |   if (!run) {
1285 |     res.status(404).json({ error: "Run not found" });
1286 |     return;
1287 |   }
1288 |   res.json({ metrics: run.metrics, summaries: run.summaries });
1289 | });
1290 | 
1291 | app.get("/v1/runs/:runId/risk", (req, res) => {
1292 |   const run = store.runs.get(req.params.runId);
1293 |   if (!run) {
1294 |     res.status(404).json({ error: "Run not found" });
1295 |     return;
1296 |   }
1297 |   const hasSession = store.sessions.has(run.runId);
1298 |   const risk = store.getStaticRiskForRun(run);
1299 |   res.json({
1300 |     runId: run.runId,
1301 |     datasetVersionId: run.datasetVersionId,
1302 |     label: hasSession
1303 |       ? "Dynamic Runtime Ignition Risk Score (live runtime wind + downwind plume exposure)"
1304 |       : "Deterministic Static Ignition Risk Score (distinct from physical burning fire state)",
1305 |     risk,
1306 |   });
1307 | });
1308 | 
1309 | app.post("/v1/runs/:runId/step", (req, res) => {
1310 |   try {
1311 |     const result = store.stepRun(req.params.runId);
1312 |     res.json({
1313 |       run: store.summarizeRunForList(result.run),
1314 |       snapshot: result.snapshot,
1315 |       checkpointCreated: result.checkpointCreated,
1316 |     });
1317 |   } catch (err) {
1318 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to step run" });
1319 |   }
1320 | });
1321 | 
1322 | app.post("/v1/runs/:runId/pause", (req, res) => {
1323 |   try {
1324 |     const run = store.pauseRun(req.params.runId);
1325 |     res.json(store.summarizeRunForList(run));
1326 |   } catch (err) {
1327 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to pause run" });
1328 |   }
1329 | });
1330 | 
1331 | app.post("/v1/runs/:runId/resume", (req, res) => {
1332 |   try {
1333 |     const run = store.resumeRun(req.params.runId);
1334 |     res.json(store.summarizeRunForList(run));
1335 |   } catch (err) {
1336 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to resume run" });
1337 |   }
1338 | });
1339 | 
1340 | app.get("/v1/runs/:runId/cells/:row/:col", (req, res) => {
1341 |   const run = store.runs.get(req.params.runId);
1342 |   if (!run) {
1343 |     res.status(404).json({ error: "Run not found" });
1344 |     return;
1345 |   }
1346 |   const row = Number(req.params.row);
1347 |   const col = Number(req.params.col);
1348 |   if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
1349 |     res.status(400).json({ error: "Row/col out of 0..63 bounds" });
1350 |     return;
1351 |   }
1352 |   const ds = store.datasets.get(run.datasetVersionId);
1353 |   if (!ds) {
1354 |     res.status(404).json({ error: "Dataset not found" });
1355 |     return;
1356 |   }
1357 |   const idx = cellIndex(row, col);
1358 |   const risk = store.getStaticRiskForRun(run)[idx];
1359 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : run.snapshots.length - 1;
1360 |   const snap = run.snapshots[Math.max(0, Math.min(run.snapshots.length - 1, tickParam))];
1361 |   const veg = ds.vegetation[idx];
1362 |   res.json({
1363 |     cellId: `R${String(row).padStart(2, "0")}C${String(col).padStart(2, "0")}`,
1364 |     row,
1365 |     col,
1366 |     projectedX: ds.gridSpec.bounds[0] + col * 100 + 50,
1367 |     projectedY: ds.gridSpec.bounds[3] - row * 100 - 50,
1368 |     crs: ds.gridSpec.crs,
1369 |     elevationM: ds.elevation[idx],
1370 |     slopeDeg: ds.slopeDeg[idx],
1371 |     aspectDeg: ds.aspectDeg[idx],
1372 |     fuelClass: FUEL_MODELS[veg].name,
1373 |     burnable: ds.burnableMask[idx] === 1,
1374 |     isRoad: ds.roads[idx] === 1,
1375 |     isWaterSource: ds.waterSources[idx] === 1,
1376 |     fuelLoadKgM2: ds.fuelLoad[idx],
1377 |     remainingFuelKgM2: snap.remainingFuel[idx],
1378 |     fuelMoisture: ds.fuelMoisture[idx],
1379 |     fireStateCode: snap.fireStates[idx],
1380 |     fireIntensityKwM: snap.intensities[idx],
1381 |     suppressionEffectPct: snap.suppressionEffect[idx],
1382 |     predictedArrivalMin: snap.arrivalTimeMin[idx],
1383 |     ignitionRisk: risk,
1384 |     sourceProvenance: ds.provenanceSources?.join(" · ") ?? ds.name,
1385 |   });
1386 | });
1387 | 
1388 | // ---- Gemini Live 2-Way Gateway Status ----
1389 | app.get("/v1/live/status", (_req, res) => {
1390 |   res.json(getLiveGatewayStatus());
1391 | });
1392 | 
1393 | // ---- Providers & Routing Endpoints ----
1394 | app.get("/v1/providers", (_req, res) => {
1395 |   res.json({
1396 |     offlineMode: store.offlineMode,
1397 |     providers: getProviderDescriptors(),
1398 |     earthConnectors: getEarthConnectorStatuses(),
1399 |     routingExampleText: rankProvidersForCapability("structured_json"),
1400 |     routingExampleVoice: rankProvidersForCapability("voice_live"),
1401 |     routingExamplePhysics: rankProvidersForCapability("physics"),
1402 |   });
1403 | });
1404 | 
1405 | // ---- Google Earth Intelligence & Proactive Autonomous Dispatch ----
1406 | app.get("/v1/earth-intel/:runId", async (req, res) => {
1407 |   const run = store.runs.get(req.params.runId);
1408 |   if (!run) {
1409 |     res.status(404).json({ error: "Run not found" });
1410 |     return;
1411 |   }
1412 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
1413 |   const safeTick =
1414 |     tickParam !== undefined && Number.isFinite(tickParam) ? Math.round(tickParam) : undefined;
1415 |   const bbox =
1416 |     typeof req.query.bbox === "string" && req.query.bbox.trim().length > 0
1417 |       ? req.query.bbox.trim()
1418 |       : "76.60,11.30,76.82,11.52";
1419 |   try {
1420 |     const bundle = await buildEarthIntelBundle(run, safeTick, bbox);
1421 |     res.json(bundle);
1422 |   } catch (err) {
1423 |     res.status(500).json({
1424 |       error: err instanceof Error ? err.message : "Failed to compute Earth Intelligence bundle",
1425 |     });
1426 |   }
1427 | });
1428 | 
1429 | app.get("/v1/proactive/config", (_req, res) => {
1430 |   res.json({ policy: store.triggerPolicy, history: store.triggerHistory });
1431 | });
1432 | 
1433 | app.post("/v1/proactive/config", (req, res) => {
1434 |   const schema = z.object({
1435 |     autoEvaluateOnRun: z.boolean().optional(),
1436 |     autoCreateMissionOnCritical: z.boolean().optional(),
1437 |     intensityWarningKwM: z.number().min(200).max(5000).optional(),
1438 |     intensityCriticalKwM: z.number().min(500).max(8000).optional(),
1439 |     evacBufferMultiplier: z.number().min(1.0).max(4.0).optional(),
1440 |     spottingWindThresholdMps: z.number().min(3).max(30).optional(),
1441 |     corridorClearanceMinM: z.number().min(100).max(1500).optional(),
1442 |     windShiftThresholdDeg: z.number().min(5).max(120).optional(),
1443 |     threatAlertThreshold: z.number().min(10).max(100).optional(),
1444 |   });
1445 |   const parsed = schema.safeParse(req.body);
1446 |   if (!parsed.success) {
1447 |     res.status(400).json({ error: "Invalid trigger policy", issues: parsed.error.issues });
1448 |     return;
1449 |   }
1450 |   store.triggerPolicy = { ...store.triggerPolicy, ...parsed.data };
1451 |   if (store.triggerPolicy.intensityCriticalKwM < store.triggerPolicy.intensityWarningKwM) {
1452 |     store.triggerPolicy.intensityCriticalKwM = store.triggerPolicy.intensityWarningKwM + 250;
1453 |   }
1454 |   store.recordAudit({
1455 |     actor: "operator",
1456 |     role: "TACTICAL_COORDINATOR",
1457 |     tier: "EXECUTE",
1458 |     action: "UPDATE_TRIGGER_POLICY",
1459 |     target: "proactive-triggers",
1460 |     outcome: "COMPLETED",
1461 |     detail: JSON.stringify(store.triggerPolicy),
1462 |   });
1463 |   store.persist();
1464 |   res.json({ policy: store.triggerPolicy });
1465 | });
1466 | 
1467 | app.get("/v1/proactive/intel/:runId", (req, res) => {
1468 |   const run = store.runs.get(req.params.runId);
1469 |   if (!run) {
1470 |     res.status(404).json({ error: "Run not found" });
1471 |     return;
1472 |   }
1473 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
1474 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1475 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, Number.isFinite(tickParam) ? tickParam : undefined);
1476 |   const { report } = store.evaluateAndRecordTriggers(ds, run, plan, "operator:inspect");
1477 |   res.json({ report, history: store.triggerHistory.slice(0, 15) });
1478 | });
1479 | 
1480 | app.post("/v1/proactive/evaluate", (req, res) => {
1481 |   const schema = z.object({
1482 |     runId: z.string().min(1),
1483 |     tick: z.number().int().min(0).max(200).optional(),
1484 |   });
1485 |   const parsed = schema.safeParse(req.body);
1486 |   if (!parsed.success) {
1487 |     res.status(400).json({ error: "Invalid evaluate request", issues: parsed.error.issues });
1488 |     return;
1489 |   }
1490 |   const run = store.runs.get(parsed.data.runId);
1491 |   if (!run) {
1492 |     res.status(404).json({ error: "Run not found" });
1493 |     return;
1494 |   }
1495 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1496 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
1497 |   const result = store.evaluateAndRecordTriggers(ds, run, plan, "operator:manual-eval");
1498 |   res.json({
1499 |     ...result,
1500 |     dispatchPlan: plan,
1501 |     history: store.triggerHistory.slice(0, 15),
1502 |   });
1503 | });
1504 | 
1505 | app.post("/v1/proactive/dispatch", (req, res) => {
1506 |   const schema = z.object({
1507 |     runId: z.string().min(1),
1508 |     tick: z.number().int().min(0).max(200).optional(),
1509 |     autoBroadcast: z.boolean().optional(),
1510 |   });
1511 |   const parsed = schema.safeParse(req.body);
1512 |   if (!parsed.success) {
1513 |     res.status(400).json({ error: "Invalid dispatch request", issues: parsed.error.issues });
1514 |     return;
1515 |   }
1516 |   const run = store.runs.get(parsed.data.runId);
1517 |   if (!run) {
1518 |     res.status(404).json({ error: "Run not found" });
1519 |     return;
1520 |   }
1521 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1522 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
1523 |   const triggerEval = store.triggerPolicy.autoEvaluateOnRun
1524 |     ? store.evaluateAndRecordTriggers(ds, run, plan, parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator")
1525 |     : null;
1526 | 
1527 |   store.recordAudit({
1528 |     actor: parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator",
1529 |     role: "TACTICAL_COORDINATOR",
1530 |     tier: "PREPARE",
1531 |     action: "GENERATE_AUTONOMOUS_DISPATCH",
1532 |     target: run.runId,
1533 |     outcome: "COMPLETED",
1534 |     detail: `${plan.nwcgClass} intensity · ${plan.totalPersonnel} personnel · ${plan.corridors[0]?.label ?? "No route"} (${plan.sourceMode})`,
1535 |   });
1536 | 
1537 |   store.agentTasks.unshift({
1538 |     taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
1539 |     role: "Tactical Planning Worker",
1540 |     status: "COMPLETED",
1541 |     providerId: "local-deterministic",
1542 |     modelId: "fireline-ics-dispatch-1.0",
1543 |     latencyMs: 12,
1544 |     estimatedCostUsd: 0,
1545 |     summary: `Prepared ${plan.nwcgClass} callout (${plan.totalPersonnel} personnel), ${plan.corridors.filter((c) => c.status !== "BLOCKED").length} clear corridors, SSD ${plan.butlerCohenSsdM} m.`,
1546 |     evidenceRefs: [run.runId, run.datasetVersionId, `TICK:${plan.tick}`],
1547 |     createdAt: new Date().toISOString(),
1548 |   });
1549 | 
1550 |   store.emitEvent({
1551 |     eventType: "fire.region.risk_changed",
1552 |     sourceService: "fireline-proactive-intel",
1553 |     traceId: `tr-pro-${Date.now()}`,
1554 |     missionId: run.missionId,
1555 |     scenarioId: run.scenarioId,
1556 |     runId: run.runId,
1557 |     idempotencyKey: `DISPATCH:${run.runId}:${plan.tick}:${Date.now()}`,
1558 |     payload: {
1559 |       mode: parsed.data.autoBroadcast ? "AUTO_DISPATCH_BRIEF" : "MANUAL_DISPATCH_BRIEF",
1560 |       nwcgClass: plan.nwcgClass,
1561 |       affectedAreaHa: plan.affectedAreaHa,
1562 |       potentially120mHa: plan.potentially120mHa,
1563 |       totalPersonnel: plan.totalPersonnel,
1564 |       primaryRoute: plan.corridors[0]?.label ?? "None",
1565 |       byramFlameLengthM: plan.byramFlameLengthM,
1566 |       butlerCohenSsdM: plan.butlerCohenSsdM,
1567 |     },
1568 |     evidenceRefs: [run.runId, run.datasetVersionId],
1569 |   });
1570 | 
1571 |   res.status(201).json({
1572 |     ...plan,
1573 |     proactiveIntel: triggerEval?.report ?? null,
1574 |     escalationMissionId: triggerEval?.escalationMissionId ?? null,
1575 |   });
1576 | });
1577 | 
1578 | // ---- Adaption Lab Endpoints ----
1579 | app.get("/v1/adaption/status", (_req, res) => {
1580 |   const configured = Boolean(process.env.ADAPTION_API_KEY && process.env.ADAPTION_API_KEY.trim().length > 4);
1581 |   res.json({
1582 |     configured,
1583 |     status: configured ? "CONNECTED" : "AWAITING_CREDENTIALS",
1584 |     envVar: "ADAPTION_API_KEY",
1585 |     sftMinimumRows: 1000,
1586 |     dpoMinimumPairs: 12000,
1587 |     bundles: store.adaptionBundles.map((b) => ({
1588 |       datasetId: b.datasetId,
1589 |       createdAt: b.createdAt,
1590 |       checksum: b.checksum,
1591 |       totalRows: b.totalRows,
1592 |       sftReady: b.sftReady,
1593 |       dpoReady: b.dpoReady,
1594 |       sourceClassBreakdown: b.sourceClassBreakdown,
1595 |       splitBreakdown: b.splitBreakdown,
1596 |       taskTypeBreakdown: b.taskTypeBreakdown,
1597 |       lineageNote: b.lineageNote,
1598 |       sampleExamples: b.examples.slice(0, 6),
1599 |     })),
1600 |     note: configured
1601 |       ? "ADAPTION_API_KEY present. Verify live list_models() and credit estimate before submitting AutoScientist jobs."
1602 |       : "ADAPTION_API_KEY is not configured in this environment. Real simulator-grounded JSONL datasets can be built and exported below, but live Adaptive Data / AutoScientist jobs require credentials.",
1603 |   });
1604 | });
1605 | 
1606 | app.post("/v1/adaption/datasets/prepare", (_req, res) => {
1607 |   const runs = Array.from(store.runs.values());
1608 |   const ds = store.getPrimaryDataset();
1609 |   const bundle = buildAnalystExamplesFromRuns(ds, runs);
1610 |   store.adaptionBundles.push(bundle);
1611 |   store.recordAudit({
1612 |     actor: "operator",
1613 |     role: "ML_ENGINEER",
1614 |     tier: "PREPARE",
1615 |     action: "PREPARE_ADAPTION_DATASET",
1616 |     target: bundle.datasetId,
1617 |     outcome: "COMPLETED",
1618 |     detail: `Built ${bundle.totalRows} rows with event-level split (checksum ${bundle.checksum})`,
1619 |   });
1620 |   store.persist();
1621 |   res.status(201).json(bundle);
1622 | });
1623 | 
1624 | app.get("/v1/adaption/datasets/:datasetId/export", (req, res) => {
1625 |   const bundle = store.adaptionBundles.find((b) => b.datasetId === req.params.datasetId);
1626 |   if (!bundle) {
1627 |     res.status(404).json({ error: "Adaption dataset bundle not found" });
1628 |     return;
1629 |   }
1630 |   const jsonl = bundle.examples.map((e) => JSON.stringify(e)).join("\n");
1631 |   res.setHeader("Content-Type", "application/x-ndjson");
1632 |   res.setHeader("Content-Disposition", `attachment; filename="${bundle.datasetId}.jsonl"`);
1633 |   res.send(jsonl);
1634 | });
1635 | 
1636 | // ---- ALEX Command Assistant & Fireline Analyst ----
1637 | app.post("/v1/alex/analyst", async (req, res) => {
1638 |   const schema = z.object({
1639 |     runId: z.string().min(1),
1640 |     question: z.string().min(2).max(500),
1641 |   });
1642 |   const parsed = schema.safeParse(req.body);
1643 |   if (!parsed.success) {
1644 |     res.status(400).json({ error: "Invalid analyst request" });
1645 |     return;
1646 |   }
1647 |   const run = store.runs.get(parsed.data.runId);
1648 |   if (!run) {
1649 |     res.status(404).json({ error: "Run not found" });
1650 |     return;
1651 |   }
1652 |   const report = await generateFirelineAnalystReport(run, parsed.data.question);
1653 |   store.agentTasks.unshift({
1654 |     taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
1655 |     role: "Fire Behaviour Analyst",
1656 |     status: report.fallbackUsed ? "DEGRADED" : "COMPLETED",
1657 |     providerId: report.providerUsed,
1658 |     modelId: report.modelId,
1659 |     latencyMs: report.latencyMs,
1660 |     estimatedCostUsd: report.fallbackUsed ? 0 : 0.0008,
1661 |     summary: report.explanation.slice(0, 180),
1662 |     evidenceRefs: report.evidenceRefs,
1663 |     createdAt: new Date().toISOString(),
1664 |   });
1665 |   res.json(report);
1666 | });
1667 | 
1668 | app.get("/v1/alex/system-context", (req, res) => {
1669 |   const ctx = buildFullSystemContext({
1670 |     activeRunId: typeof req.query.runId === "string" ? req.query.runId : null,
1671 |     activeDatasetId: typeof req.query.datasetId === "string" ? req.query.datasetId : null,
1672 |     currentView: typeof req.query.view === "string" ? req.query.view : null,
1673 |     currentSection: typeof req.query.section === "string" ? req.query.section : null,
1674 |   });
1675 |   res.json(ctx);
1676 | });
1677 | 
1678 | app.post("/v1/alex/command", async (req, res) => {
1679 |   const schema = z.object({
1680 |     message: z.string().min(1).max(600),
1681 |     activeRunId: z.string().nullable().optional(),
1682 |     activeDatasetId: z.string().nullable().optional(),
1683 |     currentView: z.string().nullable().optional(),
1684 |     currentSection: z.string().nullable().optional(),
1685 |     tourStep: z.number().int().min(0).max(200).nullable().optional(),
1686 |   });
1687 |   const parsed = schema.safeParse(req.body);
1688 |   if (!parsed.success) {
1689 |     res.status(400).json({ error: "Invalid command message" });
1690 |     return;
1691 |   }
1692 |   const result = await processAlexCommand({
1693 |     message: parsed.data.message,
1694 |     activeRunId: parsed.data.activeRunId ?? null,
1695 |     activeDatasetId: parsed.data.activeDatasetId ?? null,
1696 |     currentView: parsed.data.currentView ?? null,
1697 |     currentSection: parsed.data.currentSection ?? null,
1698 |     tourStep: parsed.data.tourStep ?? null,
1699 |   });
1700 |   res.json(result);
1701 | });
1702 | 
1703 | // ---- THE BLACKOUT (PS1 Bonus Mission — Offline Causal ML) ----
1704 | app.get("/v1/blackout/status", (_req, res) => {
1705 |   try {
1706 |     res.json(getBlackoutStatus());
1707 |   } catch (err) {
1708 |     res.status(503).json({ error: err instanceof Error ? err.message : "Blackout runtime unavailable" });
1709 |   }
1710 | });
1711 | 
1712 | app.get("/v1/blackout/terrain", (_req, res) => {
1713 |   try {
1714 |     res.json(getBlackoutTerrainGrids());
1715 |   } catch (err) {
1716 |     res.status(503).json({ error: err instanceof Error ? err.message : "Blackout terrain unavailable" });
1717 |   }
1718 | });
1719 | 
1720 | app.get("/v1/blackout/checkpoint", (req, res) => {
1721 |   const schema = z.object({
1722 |     scenario: z.enum(["CAL01", "BLIND01", "BLIND02"]),
1723 |     cutoff: z.coerce.number().int().refine((v) => [18, 30, 42, 54, 66].includes(v), {
1724 |       message: "cutoff must be one of 18, 30, 42, 54, 66",
1725 |     }),
1726 |   });
1727 |   const parsed = schema.safeParse({ scenario: req.query.scenario, cutoff: req.query.cutoff });
1728 |   if (!parsed.success) {
1729 |     res.status(400).json({ error: "Invalid scenario or cutoff", issues: parsed.error.issues });
1730 |     return;
1731 |   }
1732 |   try {
1733 |     res.json(getBlackoutCheckpoint(parsed.data.scenario as BlackoutScenarioId, parsed.data.cutoff));
1734 |   } catch (err) {
1735 |     res.status(500).json({ error: err instanceof Error ? err.message : "Blackout inference failed" });
1736 |   }
1737 | });
1738 | 
1739 | app.get("/v1/blackout/export/:scenario", (req, res) => {
1740 |   const parsed = z.enum(["CAL01", "BLIND01", "BLIND02"]).safeParse(req.params.scenario);
1741 |   if (!parsed.success) {
1742 |     res.status(400).json({ error: "Invalid scenario id" });
1743 |     return;
1744 |   }
1745 |   const csvPath = getBlackoutForecastCsvPath(parsed.data);
1746 |   if (!csvPath) {
1747 |     res.status(404).json({ error: "Forecast export not found" });
1748 |     return;
1749 |   }
1750 |   res.download(csvPath, `${parsed.data}_forecasts.csv`);
1751 | });
1752 | 
1753 | app.get("/v1/blackout/unknown-samples", (_req, res) => {
1754 |   try {
1755 |     res.json({ items: getRealNdwsSampleChips() });
1756 |   } catch (err) {
1757 |     res.status(500).json({ error: err instanceof Error ? err.message : "Failed to list sample chips" });
1758 |   }
1759 | });
1760 | 
1761 | app.post("/v1/blackout/run-sample/:name", (req, res) => {
1762 |   const allowed = getRealNdwsSampleChips();
1763 |   const safeName = path.basename(req.params.name);
1764 |   if (!allowed.includes(safeName)) {
1765 |     res.status(404).json({ error: "Unknown real sample chip" });
1766 |     return;
1767 |   }
1768 |   try {
1769 |     res.json(runUnknownSampleByName(safeName));
1770 |   } catch (err) {
1771 |     res.status(500).json({ error: err instanceof Error ? err.message : "Failed to analyze sample chip" });
1772 |   }
1773 | });
1774 | 
1775 | app.post("/v1/blackout/ingest-unknown", (req, res) => {
1776 |   const schema = z.object({
1777 |     fileName: z.string().min(1).max(160),
1778 |     content: z.string().min(1).max(6_000_000),
1779 |   });
1780 |   const parsed = schema.safeParse(req.body);
1781 |   if (!parsed.success) {
1782 |     res.status(400).json({ error: "Invalid unknown dataset payload", issues: parsed.error.issues });
1783 |     return;
1784 |   }
1785 |   try {
1786 |     const safeName = path.basename(parsed.data.fileName).replace(/[^\w.\-]/g, "_");
1787 |     res.json(ingestUnknownBlackoutDataset(safeName, parsed.data.content));
1788 |   } catch (err) {
1789 |     res.status(422).json({ error: err instanceof Error ? err.message : "Unable to parse unknown dataset" });
1790 |   }
1791 | });
1792 | 
1793 | // ---- Core Multi-Seed Benchmark Report (CORE-BLACKOUT-64X64) ----
1794 | app.get("/v1/benchmarks/core", (_req, res) => {
1795 |   const reportPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "core_benchmark_report.json");
1796 |   if (!fs.existsSync(reportPath)) {
1797 |     res.status(404).json({ error: "Core benchmark report not generated yet. Run scripts/benchmark_core_strategies.ts." });
1798 |     return;
1799 |   }
1800 |   try {
1801 |     res.json(JSON.parse(fs.readFileSync(reportPath, "utf-8")));
1802 |   } catch (err) {
1803 |     res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load core benchmark report" });
1804 |   }
1805 | });
1806 | 
1807 | // Reject unknown /v1/* routes with structured JSON 404 instead of SPA index.html
1808 | app.all("/v1/*", (req, res) => {
1809 |   res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
1810 | });
1811 | 
1812 | // ---- Mount Vite Dev Middleware or Static Production Build ----
1813 | async function startServer() {
1814 |   const isProd = process.env.NODE_ENV === "production";
1815 |   const distDir = path.resolve(process.cwd(), "dist");
1816 | 
1817 |   if (!isProd) {
1818 |     const vite = await createViteServer({
1819 |       server: { middlewareMode: true },
1820 |       appType: "spa",
1821 |     });
1822 |     app.use(vite.middlewares);
1823 |   } else if (fs.existsSync(distDir)) {
1824 |     app.use(express.static(distDir));
1825 |     app.get("*", (_req, res) => {
1826 |       res.sendFile(path.resolve(distDir, "index.html"));
1827 |     });
1828 |   }
1829 | 
1830 |   const httpServer = http.createServer(app);
1831 |   attachGeminiLiveGateway(httpServer);
1832 | 
1833 |   httpServer.listen(PORT, "0.0.0.0", () => {
1834 |     console.log(`ALEX x FIRELINE server listening on http://localhost:${PORT} (Live WS: /ws/gemini-live)`);
1835 |   });
1836 | }
1837 | 
1838 | startServer().catch((err) => {
1839 |   console.error("Failed to start server:", err);
1840 |   process.exit(1);
1841 | });
1842 | 
```
