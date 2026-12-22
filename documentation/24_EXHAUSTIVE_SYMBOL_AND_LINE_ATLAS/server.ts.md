# Line-by-Line Atlas: `server.ts`

- **File**: [`server.ts`](../../server.ts)
- **Total Lines**: `1819`
- **Imports**: `27` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `2`
- **Express Routes**: `71`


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
| `L79–L81` | `GET` | `/health` |
| `L83–L90` | `GET` | `/ready` |
| `L92–L109` | `GET` | `/v1/system/status` |
| `L111–L140` | `POST` | `/v1/system/offline-mode` |
| `L142–L144` | `GET` | `/v1/system/audit` |
| `L146–L152` | `GET` | `/v1/system/telemetry` |
| `L154–L156` | `GET` | `/v1/missions` |
| `L159–L161` | `GET` | `/v1/missions/wind-shift` |
| `L163–L262` | `POST` | `/v1/missions/wind-shift/start` |
| `L264–L270` | `GET` | `/v1/missions/:missionId/state` |
| `L272–L284` | `POST` | `/v1/missions/:missionId/advance` |
| `L286–L330` | `POST` | `/v1/missions/:missionId/disrupt` |
| `L332–L338` | `POST` | `/v1/missions/:missionId/replan` |
| `L340–L360` | `POST` | `/v1/missions/:missionId/environment` |
| `L362–L368` | `GET` | `/v1/missions/:missionId/evaluation` |
| `L370–L377` | `GET` | `/v1/missions/:missionId/comparison` |
| `L379–L381` | `GET` | `/v1/agents/tasks` |
| `L384–L386` | `GET` | `/v1/events` |
| `L388–L406` | `GET` | `/v1/events/stream` |
| `L409–L421` | `GET` | `/v1/datasets` |
| `L423–L429` | `GET` | `/v1/datasets/antigravity/status` |
| `L431–L433` | `GET` | `/v1/datasets/cleaned` |
| `L435–L441` | `GET` | `/v1/datasets/nasa/summary` |
| `L443–L460` | `POST` | `/v1/datasets/nasa/sync` |
| `L462–L464` | `GET` | `/v1/ml/status` |
| `L466–L489` | `POST` | `/v1/ml/predict-spread` |
| `L491–L503` | `POST` | `/v1/ml/identify` |
| `L505–L507` | `GET` | `/v1/datasets/benchmarks` |
| `L509–L596` | `POST` | `/v1/datasets/real/ingest` |
| `L598–L610` | `GET` | `/v1/datasets/catalog` |
| `L612–L629` | `GET` | `/v1/datasets/cleaned/:cleanedId/download` |
| `L631–L714` | `POST` | `/v1/datasets/cleaned/:cleanedId/apply` |
| `L716–L957` | `POST` | `/v1/datasets/antigravity/clean` |
| `L959–L966` | `GET` | `/v1/datasets/:datasetId` |
| `L968–L975` | `GET` | `/v1/datasets/:datasetId/readiness` |
| `L977–L990` | `GET` | `/v1/datasets/:datasetId/manifest` |
| `L992–L1015` | `POST` | `/v1/datasets/inspect` |
| `L1018–L1020` | `GET` | `/v1/scenarios` |
| `L1022–L1083` | `POST` | `/v1/scenarios` |
| `L1085–L1087` | `GET` | `/v1/comparisons` |
| `L1089–L1202` | `POST` | `/v1/scenarios/compare` |
| `L1205–L1210` | `GET` | `/v1/runs` |
| `L1212–L1267` | `POST` | `/v1/runs` |
| `L1269–L1276` | `GET` | `/v1/runs/:runId` |
| `L1278–L1285` | `GET` | `/v1/runs/:runId/metrics` |
| `L1287–L1303` | `GET` | `/v1/runs/:runId/risk` |
| `L1305–L1316` | `POST` | `/v1/runs/:runId/step` |
| `L1318–L1325` | `POST` | `/v1/runs/:runId/pause` |
| `L1327–L1334` | `POST` | `/v1/runs/:runId/resume` |
| `L1336–L1382` | `GET` | `/v1/runs/:runId/cells/:row/:col` |
| `L1385–L1387` | `GET` | `/v1/live/status` |
| `L1390–L1399` | `GET` | `/v1/providers` |
| `L1402–L1423` | `GET` | `/v1/earth-intel/:runId` |
| `L1425–L1427` | `GET` | `/v1/proactive/config` |
| `L1429–L1461` | `POST` | `/v1/proactive/config` |
| `L1463–L1474` | `GET` | `/v1/proactive/intel/:runId` |
| `L1476–L1499` | `POST` | `/v1/proactive/evaluate` |
| `L1501–L1572` | `POST` | `/v1/proactive/dispatch` |
| `L1575–L1600` | `GET` | `/v1/adaption/status` |
| `L1602–L1618` | `POST` | `/v1/adaption/datasets/prepare` |
| `L1620–L1630` | `GET` | `/v1/adaption/datasets/:datasetId/export` |
| `L1633–L1662` | `POST` | `/v1/alex/analyst` |
| `L1664–L1672` | `GET` | `/v1/alex/system-context` |
| `L1674–L1697` | `POST` | `/v1/alex/command` |
| `L1700–L1706` | `GET` | `/v1/blackout/status` |
| `L1708–L1714` | `GET` | `/v1/blackout/terrain` |
| `L1716–L1733` | `GET` | `/v1/blackout/checkpoint` |
| `L1735–L1747` | `GET` | `/v1/blackout/export/:scenario` |
| `L1749–L1755` | `GET` | `/v1/blackout/unknown-samples` |
| `L1757–L1769` | `POST` | `/v1/blackout/run-sample/:name` |
| `L1771–L1787` | `POST` | `/v1/blackout/ingest-unknown` |

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L63–L63` | `PORT` | `const PORT = Number(process.env.PORT ?? "3000") \|\| 3000;` |
| `L64–L64` | `app` | `const app = express();` |

## Function, Class & Component Breakdown
### async function `startServer` (`L1790–L1813`, 24 lines)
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
  71 | // Security response headers (iframe-friendly, no X-Frame-Options blocking AI Studio preview)
  72 | app.use((_req, res, next) => {
  73 |   res.setHeader("X-Content-Type-Options", "nosniff");
  74 |   res.setHeader("Referrer-Policy", "no-referrer");
  75 |   next();
  76 | });
  77 | 
  78 | // ---- Health & System Endpoints ----
  79 | app.get("/health", (_req, res) => {
  80 |   res.json({ status: "ok", service: "alex-fireline-api", offlineMode: store.offlineMode });
  81 | });
  82 | 
  83 | app.get("/ready", (_req, res) => {
  84 |   res.json({
  85 |     ready: store.datasets.size > 0,
  86 |     datasets: store.datasets.size,
  87 |     runs: store.runs.size,
  88 |     comparisons: store.comparisons.size,
  89 |   });
  90 | });
  91 | 
  92 | app.get("/v1/system/status", (_req, res) => {
  93 |   const datasets = Array.from(store.datasets.values());
  94 |   const runs = Array.from(store.runs.values());
  95 |   const activeRun = runs[runs.length - 1] ?? null;
  96 |   res.json({
  97 |     offlineMode: store.offlineMode,
  98 |     dailyBudgetUsd: store.dailyBudgetUsd,
  99 |     spentTodayUsd: store.spentTodayUsd,
 100 |     datasetCount: datasets.length,
 101 |     scenarioCount: store.scenarios.size,
 102 |     runCount: runs.length,
 103 |     comparisonCount: store.comparisons.size,
 104 |     missionCount: store.missions.size,
 105 |     activeRunId: activeRun?.runId ?? null,
 106 |     engineVersion: "fireline-physics-1.0.0",
 107 |     gridSpec: { width: GRID_WIDTH, height: GRID_HEIGHT, cellSizeM: 100, totalCells: 4096 },
 108 |   });
 109 | });
 110 | 
 111 | app.post("/v1/system/offline-mode", (req, res) => {
 112 |   const schema = z.object({ offlineMode: z.boolean() });
 113 |   const parsed = schema.safeParse(req.body);
 114 |   if (!parsed.success) {
 115 |     res.status(400).json({ error: "Invalid offlineMode flag" });
 116 |     return;
 117 |   }
 118 |   store.offlineMode = parsed.data.offlineMode;
 119 |   store.emitEvent({
 120 |     eventType: "provider.health.changed",
 121 |     sourceService: "alex-control-plane",
 122 |     traceId: `tr-mode-${Date.now()}`,
 123 |     missionId: null,
 124 |     scenarioId: null,
 125 |     runId: null,
 126 |     idempotencyKey: `MODE:${store.offlineMode}:${Date.now()}`,
 127 |     payload: { offlineMode: store.offlineMode },
 128 |     evidenceRefs: [],
 129 |   });
 130 |   store.recordAudit({
 131 |     actor: "operator",
 132 |     role: "ADMIN",
 133 |     tier: "EXECUTE",
 134 |     action: "SET_OFFLINE_MODE",
 135 |     target: "runtime",
 136 |     outcome: "COMPLETED",
 137 |     detail: `Offline mode set to ${store.offlineMode}`,
 138 |   });
 139 |   res.json({ offlineMode: store.offlineMode });
 140 | });
 141 | 
 142 | app.get("/v1/system/audit", (_req, res) => {
 143 |   res.json({ items: [...store.auditLogs].reverse() });
 144 | });
 145 | 
 146 | app.get("/v1/system/telemetry", (_req, res) => {
 147 |   res.json({
 148 |     dailyBudgetUsd: store.dailyBudgetUsd,
 149 |     spentTodayUsd: store.spentTodayUsd,
 150 |     items: [...store.telemetry].reverse(),
 151 |   });
 152 | });
 153 | 
 154 | app.get("/v1/missions", (_req, res) => {
 155 |   res.json({ items: Array.from(store.missions.values()).reverse() });
 156 | });
 157 | 
 158 | // ---- Mission 01: The Wind Shift (Stateful Mid-Run Disruption & Adaptive Replanning) ----
 159 | app.get("/v1/missions/wind-shift", (_req, res) => {
 160 |   res.json({ items: store.listWindShiftMissions() });
 161 | });
 162 | 
 163 | app.post("/v1/missions/wind-shift/start", (req, res) => {
 164 |   const schema = z.object({
 165 |     title: z.string().min(2).max(120).optional(),
 166 |     datasetVersionId: z.string().min(1).optional(),
 167 |     name: z.string().min(2).max(120).optional(),
 168 |     ignitionRow: z.number().int().min(0).max(63).optional(),
 169 |     ignitionCol: z.number().int().min(0).max(63).optional(),
 170 |     ignitionCells: z
 171 |       .array(z.object({ row: z.number().int().min(0).max(63), col: z.number().int().min(0).max(63) }))
 172 |       .min(1)
 173 |       .max(20)
 174 |       .optional(),
 175 |     durationMinutes: z.number().int().min(60).max(1440).optional(),
 176 |     eventAtMinute: z.number().int().min(10).max(1400).optional(),
 177 |     windSpeedMps: z.number().min(0.5).max(40).optional(),
 178 |     windFromDeg: z.number().min(0).max(360).optional(),
 179 |     windDirectionDeltaDeg: z.number().min(-360).max(360).optional(),
 180 |     windSpeedMultiplier: z.number().min(0.5).max(4.0).optional(),
 181 |     temperatureC: z.number().min(-10).max(55).optional(),
 182 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
 183 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
 184 |     strategyId: z
 185 |       .enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"])
 186 |       .optional(),
 187 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
 188 |     randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
 189 |     failedUnitId: z.string().min(1).max(40).optional(),
 190 |     secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
 191 |     secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
 192 |     autoAdvanceToTick: z.number().int().min(0).max(144).optional(),
 193 |   });
 194 |   const parsed = schema.safeParse(req.body ?? {});
 195 |   if (!parsed.success) {
 196 |     res.status(400).json({ error: "Invalid Wind Shift start parameters", issues: parsed.error.issues });
 197 |     return;
 198 |   }
 199 | 
 200 |   const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset()?.datasetVersionId;
 201 |   const ds = dsId ? store.datasets.get(dsId) : undefined;
 202 |   if (!ds) {
 203 |     res.status(404).json({ error: "Dataset version not found" });
 204 |     return;
 205 |   }
 206 | 
 207 |   const durationMinutes = parsed.data.durationMinutes ?? WIND_SHIFT_DEFAULT_DURATION_MIN;
 208 |   const scenario = snapScenarioToDataset(
 209 |     ds,
 210 |     createScenarioConfig({
 211 |       scenarioId: `SCN-WMS-${Date.now().toString(36).toUpperCase()}`,
 212 |       name: parsed.data.name ?? "Mission 01 — 12th-Hour Wind Shift",
 213 |       datasetVersionId: ds.datasetVersionId,
 214 |       ignitionCells:
 215 |         parsed.data.ignitionCells && parsed.data.ignitionCells.length > 0
 216 |           ? parsed.data.ignitionCells
 217 |           : [
 218 |               { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
 219 |               { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
 220 |             ],
 221 |       durationMinutes,
 222 |       weather: {
 223 |         windSpeedMps: parsed.data.windSpeedMps ?? 7.5,
 224 |         windFromDeg: parsed.data.windFromDeg ?? 225,
 225 |         temperatureC: parsed.data.temperatureC ?? 33,
 226 |         relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
 227 |         precipitationMmPerHr: 0,
 228 |         windShiftPerHourDeg: 0,
 229 |       },
 230 |       fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
 231 |       strategyId: parsed.data.strategyId ?? "PRIORITY_WEIGHTED_L2",
 232 |       reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
 233 |       randomSeed: parsed.data.randomSeed ?? 41027,
 234 |       objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
 235 |     }),
 236 |   );
 237 | 
 238 |   try {
 239 |     let state = store.startWindShiftMission(
 240 |       scenario,
 241 |       {
 242 |         eventAtMinute: Math.min(durationMinutes - 10, parsed.data.eventAtMinute ?? DEFAULT_WIND_SHIFT_CONFIG.eventAtMinute),
 243 |         wind: {
 244 |           directionDeltaDeg: parsed.data.windDirectionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
 245 |           speedMultiplier: parsed.data.windSpeedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
 246 |         },
 247 |         failedUnitId: parsed.data.failedUnitId ?? DEFAULT_WIND_SHIFT_CONFIG.failedUnitId,
 248 |         secondaryIgnition: {
 249 |           row: parsed.data.secondaryIgnitionRow ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.row,
 250 |           col: parsed.data.secondaryIgnitionCol ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.col,
 251 |         },
 252 |       },
 253 |       parsed.data.title,
 254 |     );
 255 |     if (parsed.data.autoAdvanceToTick && parsed.data.autoAdvanceToTick > 0) {
 256 |       state = store.advanceWindShiftMission(state.missionId, parsed.data.autoAdvanceToTick);
 257 |     }
 258 |     res.status(201).json(state);
 259 |   } catch (err) {
 260 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to start Wind Shift mission" });
 261 |   }
 262 | });
 263 | 
 264 | app.get("/v1/missions/:missionId/state", (req, res) => {
 265 |   try {
 266 |     res.json(store.getWindShiftMissionState(req.params.missionId));
 267 |   } catch (err) {
 268 |     res.status(404).json({ error: err instanceof Error ? err.message : "Mission not found" });
 269 |   }
 270 | });
 271 | 
 272 | app.post("/v1/missions/:missionId/advance", (req, res) => {
 273 |   const schema = z.object({ targetTick: z.number().int().min(1).max(144) });
 274 |   const parsed = schema.safeParse(req.body ?? {});
 275 |   if (!parsed.success) {
 276 |     res.status(400).json({ error: "Invalid targetTick", issues: parsed.error.issues });
 277 |     return;
 278 |   }
 279 |   try {
 280 |     res.json(store.advanceWindShiftMission(req.params.missionId, parsed.data.targetTick));
 281 |   } catch (err) {
 282 |     res.status(404).json({ error: err instanceof Error ? err.message : "Advance failed" });
 283 |   }
 284 | });
 285 | 
 286 | app.post("/v1/missions/:missionId/disrupt", (req, res) => {
 287 |   const schema = z.object({
 288 |     directionDeltaDeg: z.number().min(-360).max(360).optional(),
 289 |     speedMultiplier: z.number().min(0.5).max(4.0).optional(),
 290 |     failedUnitId: z.string().min(1).max(40).optional(),
 291 |     secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
 292 |     secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
 293 |   });
 294 |   const parsed = schema.safeParse(req.body ?? {});
 295 |   if (!parsed.success) {
 296 |     res.status(400).json({ error: "Invalid disruption payload", issues: parsed.error.issues });
 297 |     return;
 298 |   }
 299 |   try {
 300 |     const override =
 301 |       parsed.data.directionDeltaDeg !== undefined ||
 302 |       parsed.data.speedMultiplier !== undefined ||
 303 |       parsed.data.failedUnitId !== undefined ||
 304 |       (parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined)
 305 |         ? {
 306 |             ...(parsed.data.directionDeltaDeg !== undefined || parsed.data.speedMultiplier !== undefined
 307 |               ? {
 308 |                   wind: {
 309 |                     directionDeltaDeg:
 310 |                       parsed.data.directionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
 311 |                     speedMultiplier: parsed.data.speedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
 312 |                   },
 313 |                 }
 314 |               : {}),
 315 |             ...(parsed.data.failedUnitId ? { failedUnitId: parsed.data.failedUnitId } : {}),
 316 |             ...(parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined
 317 |               ? {
 318 |                   secondaryIgnition: {
 319 |                     row: parsed.data.secondaryIgnitionRow,
 320 |                     col: parsed.data.secondaryIgnitionCol,
 321 |                   },
 322 |                 }
 323 |               : {}),
 324 |           }
 325 |         : undefined;
 326 |     res.json(store.disruptWindShiftMission(req.params.missionId, override));
 327 |   } catch (err) {
 328 |     res.status(400).json({ error: err instanceof Error ? err.message : "Disruption failed" });
 329 |   }
 330 | });
 331 | 
 332 | app.post("/v1/missions/:missionId/replan", (req, res) => {
 333 |   try {
 334 |     res.json(store.replanWindShiftMission(req.params.missionId));
 335 |   } catch (err) {
 336 |     res.status(400).json({ error: err instanceof Error ? err.message : "Replan failed" });
 337 |   }
 338 | });
 339 | 
 340 | app.post("/v1/missions/:missionId/environment", (req, res) => {
 341 |   const schema = z.object({
 342 |     windSpeedMps: z.number().min(0.5).max(45).optional(),
 343 |     windFromDeg: z.number().min(0).max(360).optional(),
 344 |     windShiftPerHourDeg: z.number().min(-90).max(90).optional(),
 345 |     temperatureC: z.number().min(-10).max(55).optional(),
 346 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
 347 |     precipitationMmPerHr: z.number().min(0).max(30).optional(),
 348 |     note: z.string().min(1).max(180).optional(),
 349 |   });
 350 |   const parsed = schema.safeParse(req.body ?? {});
 351 |   if (!parsed.success) {
 352 |     res.status(400).json({ error: "Invalid environment parameters", issues: parsed.error.issues });
 353 |     return;
 354 |   }
 355 |   try {
 356 |     res.json(store.updateWindShiftEnvironment(req.params.missionId, parsed.data));
 357 |   } catch (err) {
 358 |     res.status(404).json({ error: err instanceof Error ? err.message : "Environment update failed" });
 359 |   }
 360 | });
 361 | 
 362 | app.get("/v1/missions/:missionId/evaluation", (req, res) => {
 363 |   try {
 364 |     res.json(store.getWindShiftEvaluation(req.params.missionId));
 365 |   } catch (err) {
 366 |     res.status(404).json({ error: err instanceof Error ? err.message : "Evaluation not found" });
 367 |   }
 368 | });
 369 | 
 370 | app.get("/v1/missions/:missionId/comparison", (req, res) => {
 371 |   try {
 372 |     const recompute = req.query.recompute === "true";
 373 |     res.json(store.getWindShiftComparison(req.params.missionId, recompute));
 374 |   } catch (err) {
 375 |     res.status(404).json({ error: err instanceof Error ? err.message : "Comparison not found" });
 376 |   }
 377 | });
 378 | 
 379 | app.get("/v1/agents/tasks", (_req, res) => {
 380 |   res.json({ items: store.agentTasks });
 381 | });
 382 | 
 383 | // ---- Real-Time Events (List + SSE Stream) ----
 384 | app.get("/v1/events", (_req, res) => {
 385 |   res.json({ items: [...store.events].reverse().slice(0, 100) });
 386 | });
 387 | 
 388 | app.get("/v1/events/stream", (req, res) => {
 389 |   res.setHeader("Content-Type", "text/event-stream");
 390 |   res.setHeader("Cache-Control", "no-cache");
 391 |   res.setHeader("Connection", "keep-alive");
 392 |   res.flushHeaders?.();
 393 | 
 394 |   const unsubscribe = store.subscribe((evt) => {
 395 |     res.write(`data: ${JSON.stringify(evt)}\n\n`);
 396 |   });
 397 | 
 398 |   const keepAlive = setInterval(() => {
 399 |     res.write(": heartbeat\n\n");
 400 |   }, 20000);
 401 | 
 402 |   req.on("close", () => {
 403 |     clearInterval(keepAlive);
 404 |     unsubscribe();
 405 |   });
 406 | });
 407 | 
 408 | // ---- Dataset Endpoints ----
 409 | app.get("/v1/datasets", (_req, res) => {
 410 |   const list = Array.from(store.datasets.values()).map((d) => ({
 411 |     datasetVersionId: d.datasetVersionId,
 412 |     name: d.name,
 413 |     description: d.description,
 414 |     sourceClass: d.sourceClass,
 415 |     createdAt: d.createdAt,
 416 |     gridSpec: d.gridSpec,
 417 |     readiness: d.readiness,
 418 |     assetCount: d.assets.length,
 419 |   }));
 420 |   res.json({ items: list });
 421 | });
 422 | 
 423 | app.get("/v1/datasets/antigravity/status", (_req, res) => {
 424 |   res.json({
 425 |     ...getAntigravityCliStatus(),
 426 |     cleanedCount: store.cleanedDatasets.length,
 427 |     cleanedDatasets: [...store.cleanedDatasets].reverse(),
 428 |   });
 429 | });
 430 | 
 431 | app.get("/v1/datasets/cleaned", (_req, res) => {
 432 |   res.json({ items: [...store.cleanedDatasets].reverse() });
 433 | });
 434 | 
 435 | app.get("/v1/datasets/nasa/summary", (_req, res) => {
 436 |   res.json({
 437 |     ...loadNasaLocalSummary(),
 438 |     nasaApiKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
 439 |     firmsMapKeyConfigured: Boolean(process.env.NASA_FIRMS_MAP_KEY?.trim()),
 440 |   });
 441 | });
 442 | 
 443 | app.post("/v1/datasets/nasa/sync", async (_req, res) => {
 444 |   try {
 445 |     const summary = await syncNasaFeedsFromApi();
 446 |     store.recordAudit({
 447 |       actor: "operator",
 448 |       role: "DATA_ENGINEER",
 449 |       tier: "EXECUTE",
 450 |       action: "SYNC_NASA_FEEDS",
 451 |       target: "NASA-EONET+POWER",
 452 |       outcome: "COMPLETED",
 453 |       detail: `Synced ${summary.eonetTotal} EONET events (${summary.eonetOpen} open), ${summary.powerHourlyCount}h/${summary.powerDailyCount}d POWER slices.`,
 454 |     });
 455 |     res.json(summary);
 456 |   } catch (err) {
 457 |     const msg = err instanceof Error ? err.message : "NASA sync failed";
 458 |     res.status(502).json({ error: msg });
 459 |   }
 460 | });
 461 | 
 462 | app.get("/v1/ml/status", (_req, res) => {
 463 |   res.json(getMlStatus());
 464 | });
 465 | 
 466 | app.post("/v1/ml/predict-spread", (req, res) => {
 467 |   const schema = z.object({
 468 |     runId: z.string().min(1),
 469 |     tick: z.number().int().min(0).max(200).optional(),
 470 |     modelChoice: z.enum(["mlp_2layer", "logistic_l2"]).optional(),
 471 |   });
 472 |   const parsed = schema.safeParse(req.body);
 473 |   if (!parsed.success) {
 474 |     res.status(400).json({ error: "Invalid predict-spread request", issues: parsed.error.issues });
 475 |     return;
 476 |   }
 477 |   const run = store.runs.get(parsed.data.runId);
 478 |   if (!run) {
 479 |     res.status(404).json({ error: "Run not found" });
 480 |     return;
 481 |   }
 482 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
 483 |   const snap =
 484 |     parsed.data.tick !== undefined
 485 |       ? run.snapshots[Math.min(parsed.data.tick, run.snapshots.length - 1)]
 486 |       : run.latestSnapshot;
 487 |   const pred = predictNextDaySpreadMl(ds, snap, parsed.data.modelChoice, run.scenario.weather);
 488 |   res.json(pred);
 489 | });
 490 | 
 491 | app.post("/v1/ml/identify", (req, res) => {
 492 |   const schema = z.object({
 493 |     fileName: z.string().min(1).max(200),
 494 |     content: z.string().min(1).max(500_000),
 495 |   });
 496 |   const parsed = schema.safeParse(req.body);
 497 |   if (!parsed.success) {
 498 |     res.status(400).json({ error: "Invalid identify request", issues: parsed.error.issues });
 499 |     return;
 500 |   }
 501 |   const safeName = sanitizeUploadFileName(parsed.data.fileName);
 502 |   res.json(identifyUnknownDatasetMl(safeName, parsed.data.content));
 503 | });
 504 | 
 505 | app.get("/v1/datasets/benchmarks", (_req, res) => {
 506 |   res.json({ items: loadRealBenchmarksSummary() });
 507 | });
 508 | 
 509 | app.post("/v1/datasets/real/ingest", async (req, res) => {
 510 |   const schema = z.object({
 511 |     lat: z.number().min(-70).max(75).optional(),
 512 |     lon: z.number().min(-180).max(180).optional(),
 513 |     name: z.string().min(2).max(120).optional(),
 514 |     runComparison: z.boolean().optional(),
 515 |   });
 516 |   const parsed = schema.safeParse(req.body ?? {});
 517 |   if (!parsed.success) {
 518 |     res.status(400).json({ error: "Invalid real ingest payload", issues: parsed.error.issues });
 519 |     return;
 520 |   }
 521 |   if (store.offlineMode) {
 522 |     res.status(503).json({ error: "Offline mode enabled; disable Offline mode to ingest live terrain/OSM/weather." });
 523 |     return;
 524 |   }
 525 |   try {
 526 |     const t0 = Date.now();
 527 |     const ds = await ingestRealWorldDataset({
 528 |       lat: parsed.data.lat,
 529 |       lon: parsed.data.lon,
 530 |       name: parsed.data.name,
 531 |     });
 532 |     store.datasets.set(ds.datasetVersionId, ds);
 533 | 
 534 |     let cmpResult: ReturnType<typeof store.runFairComparison> | null = null;
 535 |     if (parsed.data.runComparison !== false) {
 536 |       const peakWx = [...(ds.weatherSeries ?? [])].sort((a, b) => b.vpdKpa - a.vpdKpa)[0];
 537 |       const baseScenario = snapScenarioToDataset(
 538 |         ds,
 539 |         createScenarioConfig({
 540 |           scenarioId: `SCN-${ds.datasetVersionId}`,
 541 |           name: `${ds.name} — Containment Evaluation`,
 542 |           datasetVersionId: ds.datasetVersionId,
 543 |           ignitionCells: [
 544 |             { row: 32, col: 32 },
 545 |             { row: 33, col: 33 },
 546 |           ],
 547 |           durationMinutes: 180,
 548 |           weather: {
 549 |             windSpeedMps: Math.max(8, peakWx?.windSpeedMps ?? 9),
 550 |             windFromDeg: peakWx?.windFromDeg ?? 225,
 551 |             temperatureC: Math.max(28, peakWx?.temperatureC ?? 31),
 552 |             relativeHumidityPct: Math.min(35, peakWx?.relativeHumidityPct ?? 26),
 553 |             precipitationMmPerHr: 0,
 554 |             windShiftPerHourDeg: 3,
 555 |           },
 556 |           fuelMoistureMultiplier: 0.78,
 557 |           randomSeed: 41027,
 558 |           strategyId: "OPTIMISED_L3",
 559 |         }),
 560 |       );
 561 |       store.scenarios.set(baseScenario.scenarioId, baseScenario);
 562 |       cmpResult = store.runFairComparison(baseScenario, "operator:real-ingest");
 563 |     }
 564 | 
 565 |     store.agentTasks.unshift({
 566 |       taskId: `TSK-GEO-${Date.now().toString(36).toUpperCase()}`,
 567 |       role: "Data Intelligence Worker",
 568 |       status: "COMPLETED",
 569 |       providerId: "local-deterministic",
 570 |       modelId: "real-geo-ingest-1.0",
 571 |       latencyMs: Date.now() - t0,
 572 |       estimatedCostUsd: 0,
 573 |       summary: `Ingested real ${ds.name}: DEM ${Math.min(...ds.elevation).toFixed(0)}–${Math.max(...ds.elevation).toFixed(0)} m, ${ds.roads.filter((v) => v === 1).length} road cells, ${ds.assets.length} OSM assets, ${ds.weatherSeries?.length ?? 0} live weather hours.`,
 574 |       evidenceRefs: [ds.datasetVersionId, ...(cmpResult ? [cmpResult.comparison.comparisonId] : [])],
 575 |       createdAt: new Date().toISOString(),
 576 |     });
 577 |     store.recordAudit({
 578 |       actor: "operator",
 579 |       role: "DATA_ENGINEER",
 580 |       tier: "EXECUTE",
 581 |       action: "INGEST_REAL_DATASET",
 582 |       target: ds.datasetVersionId,
 583 |       outcome: "COMPLETED",
 584 |       detail: ds.provenanceSources?.join(" | ") ?? ds.name,
 585 |     });
 586 |     store.persist();
 587 | 
 588 |     res.status(201).json({
 589 |       datasetVersion: ds,
 590 |       comparison: cmpResult?.comparison ?? null,
 591 |       runs: cmpResult?.runs.map((r) => store.summarizeRunForList(r)) ?? [],
 592 |     });
 593 |   } catch (err) {
 594 |     res.status(502).json({ error: err instanceof Error ? err.message : "Real dataset ingestion failed" });
 595 |   }
 596 | });
 597 | 
 598 | app.get("/v1/datasets/catalog", (_req, res) => {
 599 |   const catalogPath = path.resolve(process.cwd(), "storage", "datasets", "imported", "fireline_catalog.json");
 600 |   if (!fs.existsSync(catalogPath)) {
 601 |     res.json({ imported: false, gridSpecs: [], sources: [], assets: [], note: "No imported catalog found." });
 602 |     return;
 603 |   }
 604 |   try {
 605 |     const data = JSON.parse(fs.readFileSync(catalogPath, "utf-8")) as Record<string, unknown>;
 606 |     res.json({ imported: true, ...data });
 607 |   } catch {
 608 |     res.status(500).json({ error: "Failed to read imported catalog JSON" });
 609 |   }
 610 | });
 611 | 
 612 | app.get("/v1/datasets/cleaned/:cleanedId/download", (req, res) => {
 613 |   const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
 614 |   if (!record) {
 615 |     res.status(404).json({ error: "Cleaned dataset not found" });
 616 |     return;
 617 |   }
 618 |   const content = readCleanedArtifact(`${record.cleanedId}-${record.cleanedFileName}`) ?? record.analysis.cleanedContent;
 619 |   const contentType =
 620 |     record.analysis.cleanedFormat === "CSV"
 621 |       ? "text/csv; charset=utf-8"
 622 |       : record.analysis.cleanedFormat === "GEOJSON"
 623 |         ? "application/geo+json; charset=utf-8"
 624 |         : "application/json; charset=utf-8";
 625 |   const safeDownload = sanitizeUploadFileName(record.cleanedFileName);
 626 |   res.setHeader("Content-Type", contentType);
 627 |   res.setHeader("Content-Disposition", `attachment; filename="${safeDownload}"`);
 628 |   res.send(content);
 629 | });
 630 | 
 631 | app.post("/v1/datasets/cleaned/:cleanedId/apply", (req, res) => {
 632 |   const schema = z.object({
 633 |     baseDatasetVersionId: z.string().min(1).max(120).optional(),
 634 |   });
 635 |   const parsed = schema.safeParse(req.body ?? {});
 636 |   if (!parsed.success) {
 637 |     res.status(400).json({ error: "Invalid apply payload" });
 638 |     return;
 639 |   }
 640 |   const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
 641 |   if (!record) {
 642 |     res.status(404).json({ error: "Cleaned dataset not found" });
 643 |     return;
 644 |   }
 645 |   const recordRouting = record.routing;
 646 |   const isMetadataOnly = recordRouting
 647 |     ? recordRouting.targetSection === "metadataOnly" || !recordRouting.autoApply
 648 |     : record.analysis.domainCategory === "UNKNOWN";
 649 |   if (isMetadataOnly) {
 650 |     res.status(422).json({
 651 |       error:
 652 |         recordRouting?.reason ??
 653 |         "Cleaned artifact is metadata-only and cannot modify an active FIRELINE dataset.",
 654 |       routing: recordRouting ?? null,
 655 |     });
 656 |     return;
 657 |   }
 658 | 
 659 |   const base =
 660 |     (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
 661 |     store.getPrimaryDataset();
 662 |   if (!base) {
 663 |     res.status(404).json({ error: "No base dataset available" });
 664 |     return;
 665 |   }
 666 | 
 667 |   const newDatasetVersionId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
 668 |   const applied = applyCleanedDataToDataset(base, record.analysis, record.originalFileName, newDatasetVersionId);
 669 |   if (applied.appliedSection === "metadataOnly") {
 670 |     res.status(422).json({
 671 |       error: "Cleaned artifact did not pass FIRELINE layer schema validation; active dataset unchanged.",
 672 |       routing: recordRouting ?? null,
 673 |     });
 674 |     return;
 675 |   }
 676 |   store.datasets.set(applied.dataset.datasetVersionId, applied.dataset);
 677 |   record.appliedDatasetVersionId = applied.dataset.datasetVersionId;
 678 |   record.appliedSection = applied.appliedSection;
 679 |   if (record.routing) record.routing.applied = true;
 680 | 
 681 |   store.recordAudit({
 682 |     actor: "operator",
 683 |     role: "DATA_ENGINEER",
 684 |     tier: "EXECUTE",
 685 |     action: "APPLY_CLEANED_DATASET",
 686 |     target: applied.dataset.datasetVersionId,
 687 |     outcome: "COMPLETED",
 688 |     detail: applied.summary,
 689 |   });
 690 |   store.emitEvent({
 691 |     eventType: "dataset.validation.completed",
 692 |     sourceService: "unknown-data-cleaner",
 693 |     traceId: `tr-cln-apply-${Date.now()}`,
 694 |     missionId: null,
 695 |     scenarioId: null,
 696 |     runId: null,
 697 |     idempotencyKey: `APPLY:${record.cleanedId}:${applied.dataset.datasetVersionId}`,
 698 |     payload: {
 699 |       cleanedId: record.cleanedId,
 700 |       datasetVersionId: applied.dataset.datasetVersionId,
 701 |       appliedSection: applied.appliedSection,
 702 |       providerId: record.providerId,
 703 |     },
 704 |     evidenceRefs: [record.cleanedId, applied.dataset.datasetVersionId],
 705 |   });
 706 |   store.persist();
 707 | 
 708 |   res.status(201).json({
 709 |     record,
 710 |     datasetVersion: applied.dataset,
 711 |     appliedSection: applied.appliedSection,
 712 |     summary: applied.summary,
 713 |   });
 714 | });
 715 | 
 716 | app.post("/v1/datasets/antigravity/clean", async (req, res) => {
 717 |   const schema = z.object({
 718 |     fileName: z.string().min(1).max(200),
 719 |     content: z.string().min(1).max(500_000),
 720 |     applyToActiveDataset: z.boolean().optional(),
 721 |     baseDatasetVersionId: z.string().min(1).max(120).optional(),
 722 |   });
 723 |   const parsed = schema.safeParse(req.body);
 724 |   if (!parsed.success) {
 725 |     res.status(400).json({ error: "Invalid clean request payload", issues: parsed.error.issues });
 726 |     return;
 727 |   }
 728 | 
 729 |   const safeName = sanitizeUploadFileName(parsed.data.fileName);
 730 |   const rawBytes = Buffer.byteLength(parsed.data.content, "utf-8");
 731 |   const cliStatus = getAntigravityCliStatus();
 732 |   if (!cliStatus.available) {
 733 |     res.status(503).json({ error: cliStatus.note });
 734 |     return;
 735 |   }
 736 |   if (rawBytes > cliStatus.maxInputBytes) {
 737 |     res.status(413).json({
 738 |       error: `Payload exceeds ${Math.round(cliStatus.maxInputBytes / 1000)} KB local cleaner input limit (${Math.round(rawBytes / 1000)} KB received).`,
 739 |     });
 740 |     return;
 741 |   }
 742 | 
 743 |   const beforeInspect = inspectRawDatasetText(safeName, parsed.data.content);
 744 |   const traceId = `tr-cln-${Date.now()}`;
 745 |   const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
 746 |   const preferCli = cliStatus.cliAvailable && rawBytes <= ANTIGRAVITY_MAX_INPUT_BYTES;
 747 | 
 748 |   try {
 749 |     let usedCli = preferCli;
 750 |     let cliFallbackReason: string | null = null;
 751 |     let analysis: AntigravityCleanOutput | null = null;
 752 |     let conversationId: string | null = null;
 753 |     let durationMs = 0;
 754 |     let routing: CleanRoutingDecision | null = null;
 755 | 
 756 |     if (preferCli) {
 757 |       try {
 758 |         const result = await runAntigravityDataCleaner({
 759 |           fileName: safeName,
 760 |           content: parsed.data.content,
 761 |           inspectReport: beforeInspect,
 762 |         });
 763 |         analysis = result.analysis;
 764 |         conversationId = result.conversationId;
 765 |         durationMs = result.durationMs;
 766 |         routing = routeCleanedAnalysis(result.analysis, mlIdentification);
 767 |       } catch (err) {
 768 |         if (!cliStatus.localMlAvailable) throw err;
 769 |         cliFallbackReason = err instanceof Error ? err.message.slice(0, 200) : "Antigravity CLI execution failed";
 770 |         usedCli = false;
 771 |         const local = cleanUnknownDataLocally({
 772 |           fileName: safeName,
 773 |           content: parsed.data.content,
 774 |           mlIdentification,
 775 |           inspectReport: beforeInspect,
 776 |         });
 777 |         analysis = local.analysis;
 778 |         durationMs = local.durationMs;
 779 |         routing = local.routing;
 780 |       }
 781 |     } else {
 782 |       const local = cleanUnknownDataLocally({
 783 |         fileName: safeName,
 784 |         content: parsed.data.content,
 785 |         mlIdentification,
 786 |         inspectReport: beforeInspect,
 787 |       });
 788 |       analysis = local.analysis;
 789 |       durationMs = local.durationMs;
 790 |       routing = local.routing;
 791 |     }
 792 | 
 793 |     if (!analysis || !routing) {
 794 |       throw new Error("Unknown-data cleaner returned no analysis.");
 795 |     }
 796 |     if (cliFallbackReason) {
 797 |       routing.reason = `Antigravity CLI failed (${cliFallbackReason}); built-in local ML cleaner used instead. ${routing.reason}`.slice(0, 600);
 798 |     }
 799 | 
 800 |     const providerId: CleanedDatasetRecord["providerId"] = usedCli ? "antigravity-cli" : "local-ml-cleaner";
 801 |     const modelId = usedCli ? "local-agy-cli" : mlIdentification.modelVersion;
 802 |     const cleanedId = `CLN-${Date.now().toString(36).toUpperCase()}`;
 803 |     const cleanedFileName = buildCleanedFileName(safeName, analysis.cleanedFormat);
 804 |     const afterInspect = inspectRawDatasetText(cleanedFileName, analysis.cleanedContent);
 805 |     writeCleanedArtifact(`${cleanedId}-${cleanedFileName}`, analysis.cleanedContent);
 806 | 
 807 |     let appliedDatasetVersion: ReturnType<typeof applyCleanedDataToDataset> | null = null;
 808 |     const shouldApply =
 809 |       parsed.data.applyToActiveDataset !== false &&
 810 |       routing.autoApply &&
 811 |       routing.targetSection !== "metadataOnly";
 812 |     if (shouldApply) {
 813 |       const base =
 814 |         (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
 815 |         store.getPrimaryDataset();
 816 |       if (base) {
 817 |         const newId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
 818 |         const candidate = applyCleanedDataToDataset(base, analysis, safeName, newId);
 819 |         if (candidate.appliedSection !== "metadataOnly") {
 820 |           appliedDatasetVersion = candidate;
 821 |           store.datasets.set(candidate.dataset.datasetVersionId, candidate.dataset);
 822 |           routing.applied = true;
 823 |         } else {
 824 |           routing.autoApply = false;
 825 |           routing.reason = `${routing.reason} No FIRELINE layer was modified because the cleaned rows did not pass layer schema validation; artifact archived.`.slice(0, 600);
 826 |         }
 827 |       }
 828 |     }
 829 | 
 830 |     const mlSummary: UnknownDataMlClassificationSummary = {
 831 |       available: mlIdentification.available,
 832 |       modelVersion: mlIdentification.modelVersion,
 833 |       predictedClass: mlIdentification.predictedClass,
 834 |       confidence: mlIdentification.confidence,
 835 |       isOutOfDistribution: mlIdentification.isOutOfDistribution,
 836 |       top3: mlIdentification.top3,
 837 |       detectedFormat: mlIdentification.detectedFormat,
 838 |       qualityHints: mlIdentification.qualityHints,
 839 |       recommendedAction: mlIdentification.recommendedAction,
 840 |       suggestedSection: routing.targetSection,
 841 |       sortKeys: routing.sortKeys,
 842 |       inferenceMs: mlIdentification.inferenceMs,
 843 |     };
 844 | 
 845 |     const record: CleanedDatasetRecord = {
 846 |       cleanedId,
 847 |       originalFileName: safeName,
 848 |       cleanedFileName,
 849 |       createdAt: new Date().toISOString(),
 850 |       providerId,
 851 |       durationMs,
 852 |       conversationId,
 853 |       analysis,
 854 |       rawByteSize: rawBytes,
 855 |       cleanedByteSize: Buffer.byteLength(analysis.cleanedContent, "utf-8"),
 856 |       appliedDatasetVersionId: appliedDatasetVersion?.dataset.datasetVersionId ?? null,
 857 |       appliedSection: appliedDatasetVersion?.appliedSection ?? null,
 858 |       beforeReadiness: beforeInspect.readinessEstimate,
 859 |       afterReadiness: afterInspect.readinessEstimate,
 860 |       beforeDuplicates: beforeInspect.duplicateRows,
 861 |       afterDuplicates: afterInspect.duplicateRows,
 862 |       beforeMissing: beforeInspect.missingValues,
 863 |       afterMissing: afterInspect.missingValues,
 864 |       mlIdentification: mlSummary,
 865 |       routing,
 866 |     };
 867 | 
 868 |     store.cleanedDatasets.push(record);
 869 |     store.agentTasks.unshift({
 870 |       taskId: `TSK-CLN-${Date.now().toString(36).toUpperCase()}`,
 871 |       role: "Data Intelligence Worker",
 872 |       status: "COMPLETED",
 873 |       providerId,
 874 |       modelId,
 875 |       latencyMs: durationMs,
 876 |       estimatedCostUsd: 0,
 877 |       summary: `Cleaned ${safeName} via ${usedCli ? "Antigravity CLI" : "local ML cleaner"} (${analysis.dataType} / ${analysis.domainCategory}, ${analysis.inputCondition}): ${beforeInspect.readinessEstimate} → ${afterInspect.readinessEstimate} (${analysis.rowCountBefore}→${analysis.rowCountAfter} rows), routed to ${routing.targetSection}${routing.applied ? " (applied)" : " (archived)"}.`,
 878 |       evidenceRefs: [cleanedId, ...(appliedDatasetVersion ? [appliedDatasetVersion.dataset.datasetVersionId] : [])],
 879 |       createdAt: record.createdAt,
 880 |     });
 881 |     store.recordTelemetry({
 882 |       traceId,
 883 |       providerId,
 884 |       modelId,
 885 |       taskType: "UNKNOWN_DATA_CLEANING",
 886 |       latencyMs: durationMs,
 887 |       estimatedCostUsd: 0,
 888 |       status: "OK",
 889 |       ...(cliFallbackReason ? { fallbackReason: cliFallbackReason } : {}),
 890 |     });
 891 |     store.recordAudit({
 892 |       actor: "operator",
 893 |       role: "DATA_ENGINEER",
 894 |       tier: "EXECUTE",
 895 |       action: "CLEAN_UNKNOWN_DATA",
 896 |       target: safeName,
 897 |       outcome: "COMPLETED",
 898 |       detail: `${analysis.dataType} (${analysis.inputCondition}) → ${cleanedFileName} via ${usedCli ? "antigravity-cli" : "local-ml-cleaner"} [${analysis.cleaningActions.length} actions, route=${routing.targetSection}${routing.applied ? ", applied" : ", archived"}]`,
 899 |     });
 900 |     store.emitEvent({
 901 |       eventType: "dataset.validation.completed",
 902 |       sourceService: "unknown-data-cleaner",
 903 |       traceId,
 904 |       missionId: null,
 905 |       scenarioId: null,
 906 |       runId: null,
 907 |       idempotencyKey: `CLEAN:${cleanedId}`,
 908 |       payload: {
 909 |         cleanedId,
 910 |         originalFileName: safeName,
 911 |         cleanedFileName,
 912 |         providerId,
 913 |         mlClass: routing.mlClass,
 914 |         isOutOfDistribution: routing.isOutOfDistribution,
 915 |         targetSection: routing.targetSection,
 916 |         domainCategory: analysis.domainCategory,
 917 |         inputCondition: analysis.inputCondition,
 918 |         appliedDatasetVersionId: record.appliedDatasetVersionId,
 919 |       },
 920 |       evidenceRefs: [cleanedId, ...(record.appliedDatasetVersionId ? [record.appliedDatasetVersionId] : [])],
 921 |     });
 922 |     store.persist();
 923 | 
 924 |     res.status(201).json({
 925 |       record,
 926 |       datasetVersion: appliedDatasetVersion?.dataset ?? null,
 927 |       appliedSection: appliedDatasetVersion?.appliedSection ?? null,
 928 |       appliedSummary: appliedDatasetVersion?.summary ?? null,
 929 |       routing,
 930 |       mlIdentification: mlSummary,
 931 |       beforeInspect,
 932 |       afterInspect,
 933 |     });
 934 |   } catch (err) {
 935 |     const message = err instanceof Error ? err.message : "Unknown-data cleaning failed";
 936 |     store.recordTelemetry({
 937 |       traceId,
 938 |       providerId: "unknown-data-cleaner",
 939 |       modelId: "cleaner",
 940 |       taskType: "UNKNOWN_DATA_CLEANING",
 941 |       latencyMs: 0,
 942 |       estimatedCostUsd: 0,
 943 |       status: "ERROR",
 944 |       fallbackReason: message.slice(0, 200),
 945 |     });
 946 |     store.recordAudit({
 947 |       actor: "operator",
 948 |       role: "DATA_ENGINEER",
 949 |       tier: "EXECUTE",
 950 |       action: "CLEAN_UNKNOWN_DATA",
 951 |       target: safeName,
 952 |       outcome: "FAILED",
 953 |       detail: message.slice(0, 200),
 954 |     });
 955 |     res.status(502).json({ error: message });
 956 |   }
 957 | });
 958 | 
 959 | app.get("/v1/datasets/:datasetId", (req, res) => {
 960 |   const ds = store.datasets.get(req.params.datasetId);
 961 |   if (!ds) {
 962 |     res.status(404).json({ error: "Dataset not found" });
 963 |     return;
 964 |   }
 965 |   res.json(ds);
 966 | });
 967 | 
 968 | app.get("/v1/datasets/:datasetId/readiness", (req, res) => {
 969 |   const ds = store.datasets.get(req.params.datasetId);
 970 |   if (!ds) {
 971 |     res.status(404).json({ error: "Dataset not found" });
 972 |     return;
 973 |   }
 974 |   res.json(ds.readiness);
 975 | });
 976 | 
 977 | app.get("/v1/datasets/:datasetId/manifest", (req, res) => {
 978 |   const ds = store.datasets.get(req.params.datasetId);
 979 |   if (!ds) {
 980 |     res.status(404).json({ error: "Dataset not found" });
 981 |     return;
 982 |   }
 983 |   const manifest = {
 984 |     datasetVersionId: ds.datasetVersionId,
 985 |     gridSpec: ds.gridSpec,
 986 |     readinessStatus: ds.readiness.status,
 987 |     layers: ds.readiness.layerStats,
 988 |   };
 989 |   res.json({ ...manifest, sha256: sha256Hex(JSON.stringify(manifest)) });
 990 | });
 991 | 
 992 | app.post("/v1/datasets/inspect", (req, res) => {
 993 |   const schema = z.object({
 994 |     fileName: z.string().min(1).max(200),
 995 |     content: z.string().max(5_000_000),
 996 |   });
 997 |   const parsed = schema.safeParse(req.body);
 998 |   if (!parsed.success) {
 999 |     res.status(400).json({ error: "Invalid inspect payload", issues: parsed.error.issues });
1000 |     return;
1001 |   }
1002 |   const safeName = path.basename(parsed.data.fileName);
1003 |   const report = inspectRawDatasetText(safeName, parsed.data.content);
1004 |   const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
1005 |   store.recordAudit({
1006 |     actor: "operator",
1007 |     role: "DATA_ENGINEER",
1008 |     tier: "SUGGEST",
1009 |     action: "INSPECT_DATASET",
1010 |     target: safeName,
1011 |     outcome: "COMPLETED",
1012 |     detail: `Format ${report.format}, rows ${report.rowCount}, readiness ${report.readinessEstimate}, ML=${mlIdentification.predictedClass} (${Math.round(mlIdentification.confidence * 100)}%)`,
1013 |   });
1014 |   res.json({ ...report, mlIdentification });
1015 | });
1016 | 
1017 | // ---- Scenarios & Fair Comparison ----
1018 | app.get("/v1/scenarios", (_req, res) => {
1019 |   res.json({ items: Array.from(store.scenarios.values()).reverse() });
1020 | });
1021 | 
1022 | app.post("/v1/scenarios", (req, res) => {
1023 |   const schema = z.object({
1024 |     name: z.string().min(2).max(120),
1025 |     datasetVersionId: z.string().min(1),
1026 |     ignitionRow: z.number().int().min(0).max(63),
1027 |     ignitionCol: z.number().int().min(0).max(63),
1028 |     durationMinutes: z.number().int().min(20).max(1440),
1029 |     windSpeedMps: z.number().min(0).max(40),
1030 |     windFromDeg: z.number().min(0).max(360),
1031 |     temperatureC: z.number().min(-10).max(55),
1032 |     relativeHumidityPct: z.number().min(5).max(100),
1033 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0),
1034 |     strategyId: z.enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"]),
1035 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
1036 |     randomSeed: z.number().int().min(1).max(2_147_483_647),
1037 |     objectiveWeights: z
1038 |       .object({
1039 |         wA: z.number().min(0).max(20),
1040 |         wT: z.number().min(0).max(20),
1041 |         wR: z.number().min(0).max(20),
1042 |         wD: z.number().min(0).max(1),
1043 |         wV: z.number().min(0).max(20),
1044 |       })
1045 |       .optional(),
1046 |   });
1047 |   const parsed = schema.safeParse(req.body);
1048 |   if (!parsed.success) {
1049 |     res.status(400).json({ error: "Invalid scenario parameters", issues: parsed.error.issues });
1050 |     return;
1051 |   }
1052 |   const ds = store.datasets.get(parsed.data.datasetVersionId);
1053 |   if (!ds) {
1054 |     res.status(404).json({ error: "Dataset version not found" });
1055 |     return;
1056 |   }
1057 |   const scenario = snapScenarioToDataset(ds, createScenarioConfig({
1058 |     scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
1059 |     name: parsed.data.name,
1060 |     datasetVersionId: ds.datasetVersionId,
1061 |     ignitionCells: [
1062 |       { row: parsed.data.ignitionRow, col: parsed.data.ignitionCol },
1063 |       { row: Math.min(63, parsed.data.ignitionRow + 1), col: parsed.data.ignitionCol },
1064 |     ],
1065 |     durationMinutes: parsed.data.durationMinutes,
1066 |     weather: {
1067 |       windSpeedMps: parsed.data.windSpeedMps,
1068 |       windFromDeg: parsed.data.windFromDeg,
1069 |       temperatureC: parsed.data.temperatureC,
1070 |       relativeHumidityPct: parsed.data.relativeHumidityPct,
1071 |       precipitationMmPerHr: 0,
1072 |       windShiftPerHourDeg: 4,
1073 |     },
1074 |     fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier,
1075 |     strategyId: parsed.data.strategyId,
1076 |     reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
1077 |     randomSeed: parsed.data.randomSeed,
1078 |     objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
1079 |   }));
1080 |   store.scenarios.set(scenario.scenarioId, scenario);
1081 |   store.persist();
1082 |   res.status(201).json(scenario);
1083 | });
1084 | 
1085 | app.get("/v1/comparisons", (_req, res) => {
1086 |   res.json({ items: Array.from(store.comparisons.values()).reverse() });
1087 | });
1088 | 
1089 | app.post("/v1/scenarios/compare", (req, res) => {
1090 |   const schema = z.object({
1091 |     scenarioId: z.string().min(1).optional(),
1092 |     datasetVersionId: z.string().min(1).optional(),
1093 |     name: z.string().min(2).max(120).optional(),
1094 |     ignitionRow: z.number().int().min(0).max(63).optional(),
1095 |     ignitionCol: z.number().int().min(0).max(63).optional(),
1096 |     durationMinutes: z.number().int().min(30).max(1440).optional(),
1097 |     windSpeedMps: z.number().min(0).max(40).optional(),
1098 |     windFromDeg: z.number().min(0).max(360).optional(),
1099 |     temperatureC: z.number().min(-10).max(55).optional(),
1100 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
1101 |     fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
1102 |     reserveUnitCount: z.number().int().min(0).max(4).optional(),
1103 |     randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
1104 |     objectiveWeights: z
1105 |       .object({
1106 |         wA: z.number().min(0).max(20),
1107 |         wT: z.number().min(0).max(20),
1108 |         wR: z.number().min(0).max(20),
1109 |         wD: z.number().min(0).max(1),
1110 |         wV: z.number().min(0).max(20),
1111 |       })
1112 |       .optional(),
1113 |   });
1114 |   const parsed = schema.safeParse(req.body ?? {});
1115 |   if (!parsed.success) {
1116 |     res.status(400).json({ error: "Invalid comparison request", issues: parsed.error.issues });
1117 |     return;
1118 |   }
1119 | 
1120 |   let baseScenario = parsed.data.scenarioId ? store.scenarios.get(parsed.data.scenarioId) : undefined;
1121 |   if (!baseScenario) {
1122 |     const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset().datasetVersionId;
1123 |     const ds = store.datasets.get(dsId);
1124 |     if (!ds) {
1125 |       res.status(404).json({ error: "Dataset version not found" });
1126 |       return;
1127 |     }
1128 |     baseScenario = snapScenarioToDataset(ds, createScenarioConfig({
1129 |       scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
1130 |       name: parsed.data.name ?? "Custom Fair Comparison",
1131 |       datasetVersionId: ds.datasetVersionId,
1132 |       ignitionCells: [
1133 |         { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
1134 |         { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
1135 |       ],
1136 |       durationMinutes: parsed.data.durationMinutes ?? 180,
1137 |       weather: {
1138 |         windSpeedMps: parsed.data.windSpeedMps ?? 9.2,
1139 |         windFromDeg: parsed.data.windFromDeg ?? 225,
1140 |         temperatureC: parsed.data.temperatureC ?? 33,
1141 |         relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
1142 |         precipitationMmPerHr: 0,
1143 |         windShiftPerHourDeg: 4,
1144 |       },
1145 |       fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
1146 |       reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
1147 |       randomSeed: parsed.data.randomSeed ?? 41027,
1148 |       objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
1149 |     }));
1150 |   } else {
1151 |     baseScenario = snapScenarioToDataset(store.datasets.get(baseScenario.datasetVersionId)!, baseScenario);
1152 |   }
1153 | 
1154 |   try {
1155 |     const result = store.runFairComparison(baseScenario);
1156 |     const optRun = result.runs[result.runs.length - 1];
1157 |     const optDs = optRun ? store.datasets.get(optRun.datasetVersionId) : undefined;
1158 |     let proactiveSummary: {
1159 |       nwcgClass: string;
1160 |       totalPersonnel: number;
1161 |       primaryRoute: string;
1162 |       affectedAreaHa: number;
1163 |       potentially120mHa: number;
1164 |     } | null = null;
1165 |     if (optRun && optDs) {
1166 |       const plan = analyzeFireIntelligenceAndDispatch(optDs, optRun);
1167 |       proactiveSummary = {
1168 |         nwcgClass: plan.nwcgClass,
1169 |         totalPersonnel: plan.totalPersonnel,
1170 |         primaryRoute: plan.corridors[0]?.label ?? "None",
1171 |         affectedAreaHa: plan.affectedAreaHa,
1172 |         potentially120mHa: plan.potentially120mHa,
1173 |       };
1174 |       store.emitEvent({
1175 |         eventType: "fire.region.risk_changed",
1176 |         sourceService: "fireline-proactive-intel",
1177 |         traceId: `tr-dispatch-${Date.now()}`,
1178 |         missionId: optRun.missionId,
1179 |         scenarioId: optRun.scenarioId,
1180 |         runId: optRun.runId,
1181 |         idempotencyKey: `PROACTIVE:${optRun.runId}:TICK:${plan.tick}`,
1182 |         payload: {
1183 |           mode: "PROACTIVE_DISPATCH_BRIEF",
1184 |           nwcgClass: plan.nwcgClass,
1185 |           affectedAreaHa: plan.affectedAreaHa,
1186 |           potentially120mHa: plan.potentially120mHa,
1187 |           totalPersonnel: plan.totalPersonnel,
1188 |           primaryRoute: plan.corridors[0]?.label ?? "None",
1189 |           byramFlameLengthM: plan.byramFlameLengthM,
1190 |         },
1191 |         evidenceRefs: [optRun.runId, optRun.datasetVersionId],
1192 |       });
1193 |     }
1194 |     res.status(201).json({
1195 |       comparison: result.comparison,
1196 |       runs: result.runs.map((r) => store.summarizeRunForList(r)),
1197 |       proactiveDispatch: proactiveSummary,
1198 |     });
1199 |   } catch (err) {
1200 |     res.status(400).json({ error: err instanceof Error ? err.message : "Comparison failed" });
1201 |   }
1202 | });
1203 | 
1204 | // ---- Simulation Runs Endpoints ----
1205 | app.get("/v1/runs", (_req, res) => {
1206 |   const list = Array.from(store.runs.values())
1207 |     .reverse()
1208 |     .map((r) => store.summarizeRunForList(r));
1209 |   res.json({ items: list });
1210 | });
1211 | 
1212 | app.post("/v1/runs", (req, res) => {
1213 |   const schema = z.object({ scenarioId: z.string().min(1) });
1214 |   const parsed = schema.safeParse(req.body);
1215 |   if (!parsed.success) {
1216 |     res.status(400).json({ error: "scenarioId required" });
1217 |     return;
1218 |   }
1219 |   const sc = store.scenarios.get(parsed.data.scenarioId);
1220 |   if (!sc) {
1221 |     res.status(404).json({ error: "Scenario not found" });
1222 |     return;
1223 |   }
1224 |   try {
1225 |     const run = store.createAndExecuteRun(sc);
1226 |     const ds = store.datasets.get(run.datasetVersionId);
1227 |     let proactiveDispatch: {
1228 |       nwcgClass: string;
1229 |       totalPersonnel: number;
1230 |       primaryRoute: string;
1231 |       affectedAreaHa: number;
1232 |       potentially120mHa: number;
1233 |     } | null = null;
1234 |     if (ds) {
1235 |       const plan = analyzeFireIntelligenceAndDispatch(ds, run);
1236 |       proactiveDispatch = {
1237 |         nwcgClass: plan.nwcgClass,
1238 |         totalPersonnel: plan.totalPersonnel,
1239 |         primaryRoute: plan.corridors[0]?.label ?? "None",
1240 |         affectedAreaHa: plan.affectedAreaHa,
1241 |         potentially120mHa: plan.potentially120mHa,
1242 |       };
1243 |       store.emitEvent({
1244 |         eventType: "fire.region.risk_changed",
1245 |         sourceService: "fireline-proactive-intel",
1246 |         traceId: `tr-dispatch-${Date.now()}`,
1247 |         missionId: run.missionId,
1248 |         scenarioId: run.scenarioId,
1249 |         runId: run.runId,
1250 |         idempotencyKey: `PROACTIVE:${run.runId}:TICK:${plan.tick}`,
1251 |         payload: {
1252 |           mode: "PROACTIVE_DISPATCH_BRIEF",
1253 |           nwcgClass: plan.nwcgClass,
1254 |           affectedAreaHa: plan.affectedAreaHa,
1255 |           potentially120mHa: plan.potentially120mHa,
1256 |           totalPersonnel: plan.totalPersonnel,
1257 |           primaryRoute: plan.corridors[0]?.label ?? "None",
1258 |           byramFlameLengthM: plan.byramFlameLengthM,
1259 |         },
1260 |         evidenceRefs: [run.runId, run.datasetVersionId],
1261 |       });
1262 |     }
1263 |     res.status(201).json({ ...store.summarizeRunForList(run), proactiveDispatch });
1264 |   } catch (err) {
1265 |     res.status(400).json({ error: err instanceof Error ? err.message : "Run execution failed" });
1266 |   }
1267 | });
1268 | 
1269 | app.get("/v1/runs/:runId", (req, res) => {
1270 |   const run = store.runs.get(req.params.runId);
1271 |   if (!run) {
1272 |     res.status(404).json({ error: "Run not found" });
1273 |     return;
1274 |   }
1275 |   res.json(run);
1276 | });
1277 | 
1278 | app.get("/v1/runs/:runId/metrics", (req, res) => {
1279 |   const run = store.runs.get(req.params.runId);
1280 |   if (!run) {
1281 |     res.status(404).json({ error: "Run not found" });
1282 |     return;
1283 |   }
1284 |   res.json({ metrics: run.metrics, summaries: run.summaries });
1285 | });
1286 | 
1287 | app.get("/v1/runs/:runId/risk", (req, res) => {
1288 |   const run = store.runs.get(req.params.runId);
1289 |   if (!run) {
1290 |     res.status(404).json({ error: "Run not found" });
1291 |     return;
1292 |   }
1293 |   const hasSession = store.sessions.has(run.runId);
1294 |   const risk = store.getStaticRiskForRun(run);
1295 |   res.json({
1296 |     runId: run.runId,
1297 |     datasetVersionId: run.datasetVersionId,
1298 |     label: hasSession
1299 |       ? "Dynamic Runtime Ignition Risk Score (live runtime wind + downwind plume exposure)"
1300 |       : "Deterministic Static Ignition Risk Score (distinct from physical burning fire state)",
1301 |     risk,
1302 |   });
1303 | });
1304 | 
1305 | app.post("/v1/runs/:runId/step", (req, res) => {
1306 |   try {
1307 |     const result = store.stepRun(req.params.runId);
1308 |     res.json({
1309 |       run: store.summarizeRunForList(result.run),
1310 |       snapshot: result.snapshot,
1311 |       checkpointCreated: result.checkpointCreated,
1312 |     });
1313 |   } catch (err) {
1314 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to step run" });
1315 |   }
1316 | });
1317 | 
1318 | app.post("/v1/runs/:runId/pause", (req, res) => {
1319 |   try {
1320 |     const run = store.pauseRun(req.params.runId);
1321 |     res.json(store.summarizeRunForList(run));
1322 |   } catch (err) {
1323 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to pause run" });
1324 |   }
1325 | });
1326 | 
1327 | app.post("/v1/runs/:runId/resume", (req, res) => {
1328 |   try {
1329 |     const run = store.resumeRun(req.params.runId);
1330 |     res.json(store.summarizeRunForList(run));
1331 |   } catch (err) {
1332 |     res.status(400).json({ error: err instanceof Error ? err.message : "Failed to resume run" });
1333 |   }
1334 | });
1335 | 
1336 | app.get("/v1/runs/:runId/cells/:row/:col", (req, res) => {
1337 |   const run = store.runs.get(req.params.runId);
1338 |   if (!run) {
1339 |     res.status(404).json({ error: "Run not found" });
1340 |     return;
1341 |   }
1342 |   const row = Number(req.params.row);
1343 |   const col = Number(req.params.col);
1344 |   if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
1345 |     res.status(400).json({ error: "Row/col out of 0..63 bounds" });
1346 |     return;
1347 |   }
1348 |   const ds = store.datasets.get(run.datasetVersionId);
1349 |   if (!ds) {
1350 |     res.status(404).json({ error: "Dataset not found" });
1351 |     return;
1352 |   }
1353 |   const idx = cellIndex(row, col);
1354 |   const risk = store.getStaticRiskForRun(run)[idx];
1355 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : run.snapshots.length - 1;
1356 |   const snap = run.snapshots[Math.max(0, Math.min(run.snapshots.length - 1, tickParam))];
1357 |   const veg = ds.vegetation[idx];
1358 |   res.json({
1359 |     cellId: `R${String(row).padStart(2, "0")}C${String(col).padStart(2, "0")}`,
1360 |     row,
1361 |     col,
1362 |     projectedX: ds.gridSpec.bounds[0] + col * 100 + 50,
1363 |     projectedY: ds.gridSpec.bounds[3] - row * 100 - 50,
1364 |     crs: ds.gridSpec.crs,
1365 |     elevationM: ds.elevation[idx],
1366 |     slopeDeg: ds.slopeDeg[idx],
1367 |     aspectDeg: ds.aspectDeg[idx],
1368 |     fuelClass: FUEL_MODELS[veg].name,
1369 |     burnable: ds.burnableMask[idx] === 1,
1370 |     isRoad: ds.roads[idx] === 1,
1371 |     isWaterSource: ds.waterSources[idx] === 1,
1372 |     fuelLoadKgM2: ds.fuelLoad[idx],
1373 |     remainingFuelKgM2: snap.remainingFuel[idx],
1374 |     fuelMoisture: ds.fuelMoisture[idx],
1375 |     fireStateCode: snap.fireStates[idx],
1376 |     fireIntensityKwM: snap.intensities[idx],
1377 |     suppressionEffectPct: snap.suppressionEffect[idx],
1378 |     predictedArrivalMin: snap.arrivalTimeMin[idx],
1379 |     ignitionRisk: risk,
1380 |     sourceProvenance: ds.provenanceSources?.join(" · ") ?? ds.name,
1381 |   });
1382 | });
1383 | 
1384 | // ---- Gemini Live 2-Way Gateway Status ----
1385 | app.get("/v1/live/status", (_req, res) => {
1386 |   res.json(getLiveGatewayStatus());
1387 | });
1388 | 
1389 | // ---- Providers & Routing Endpoints ----
1390 | app.get("/v1/providers", (_req, res) => {
1391 |   res.json({
1392 |     offlineMode: store.offlineMode,
1393 |     providers: getProviderDescriptors(),
1394 |     earthConnectors: getEarthConnectorStatuses(),
1395 |     routingExampleText: rankProvidersForCapability("structured_json"),
1396 |     routingExampleVoice: rankProvidersForCapability("voice_live"),
1397 |     routingExamplePhysics: rankProvidersForCapability("physics"),
1398 |   });
1399 | });
1400 | 
1401 | // ---- Google Earth Intelligence & Proactive Autonomous Dispatch ----
1402 | app.get("/v1/earth-intel/:runId", async (req, res) => {
1403 |   const run = store.runs.get(req.params.runId);
1404 |   if (!run) {
1405 |     res.status(404).json({ error: "Run not found" });
1406 |     return;
1407 |   }
1408 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
1409 |   const safeTick =
1410 |     tickParam !== undefined && Number.isFinite(tickParam) ? Math.round(tickParam) : undefined;
1411 |   const bbox =
1412 |     typeof req.query.bbox === "string" && req.query.bbox.trim().length > 0
1413 |       ? req.query.bbox.trim()
1414 |       : "76.60,11.30,76.82,11.52";
1415 |   try {
1416 |     const bundle = await buildEarthIntelBundle(run, safeTick, bbox);
1417 |     res.json(bundle);
1418 |   } catch (err) {
1419 |     res.status(500).json({
1420 |       error: err instanceof Error ? err.message : "Failed to compute Earth Intelligence bundle",
1421 |     });
1422 |   }
1423 | });
1424 | 
1425 | app.get("/v1/proactive/config", (_req, res) => {
1426 |   res.json({ policy: store.triggerPolicy, history: store.triggerHistory });
1427 | });
1428 | 
1429 | app.post("/v1/proactive/config", (req, res) => {
1430 |   const schema = z.object({
1431 |     autoEvaluateOnRun: z.boolean().optional(),
1432 |     autoCreateMissionOnCritical: z.boolean().optional(),
1433 |     intensityWarningKwM: z.number().min(200).max(5000).optional(),
1434 |     intensityCriticalKwM: z.number().min(500).max(8000).optional(),
1435 |     evacBufferMultiplier: z.number().min(1.0).max(4.0).optional(),
1436 |     spottingWindThresholdMps: z.number().min(3).max(30).optional(),
1437 |     corridorClearanceMinM: z.number().min(100).max(1500).optional(),
1438 |     windShiftThresholdDeg: z.number().min(5).max(120).optional(),
1439 |     threatAlertThreshold: z.number().min(10).max(100).optional(),
1440 |   });
1441 |   const parsed = schema.safeParse(req.body);
1442 |   if (!parsed.success) {
1443 |     res.status(400).json({ error: "Invalid trigger policy", issues: parsed.error.issues });
1444 |     return;
1445 |   }
1446 |   store.triggerPolicy = { ...store.triggerPolicy, ...parsed.data };
1447 |   if (store.triggerPolicy.intensityCriticalKwM < store.triggerPolicy.intensityWarningKwM) {
1448 |     store.triggerPolicy.intensityCriticalKwM = store.triggerPolicy.intensityWarningKwM + 250;
1449 |   }
1450 |   store.recordAudit({
1451 |     actor: "operator",
1452 |     role: "TACTICAL_COORDINATOR",
1453 |     tier: "EXECUTE",
1454 |     action: "UPDATE_TRIGGER_POLICY",
1455 |     target: "proactive-triggers",
1456 |     outcome: "COMPLETED",
1457 |     detail: JSON.stringify(store.triggerPolicy),
1458 |   });
1459 |   store.persist();
1460 |   res.json({ policy: store.triggerPolicy });
1461 | });
1462 | 
1463 | app.get("/v1/proactive/intel/:runId", (req, res) => {
1464 |   const run = store.runs.get(req.params.runId);
1465 |   if (!run) {
1466 |     res.status(404).json({ error: "Run not found" });
1467 |     return;
1468 |   }
1469 |   const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
1470 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1471 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, Number.isFinite(tickParam) ? tickParam : undefined);
1472 |   const { report } = store.evaluateAndRecordTriggers(ds, run, plan, "operator:inspect");
1473 |   res.json({ report, history: store.triggerHistory.slice(0, 15) });
1474 | });
1475 | 
1476 | app.post("/v1/proactive/evaluate", (req, res) => {
1477 |   const schema = z.object({
1478 |     runId: z.string().min(1),
1479 |     tick: z.number().int().min(0).max(200).optional(),
1480 |   });
1481 |   const parsed = schema.safeParse(req.body);
1482 |   if (!parsed.success) {
1483 |     res.status(400).json({ error: "Invalid evaluate request", issues: parsed.error.issues });
1484 |     return;
1485 |   }
1486 |   const run = store.runs.get(parsed.data.runId);
1487 |   if (!run) {
1488 |     res.status(404).json({ error: "Run not found" });
1489 |     return;
1490 |   }
1491 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1492 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
1493 |   const result = store.evaluateAndRecordTriggers(ds, run, plan, "operator:manual-eval");
1494 |   res.json({
1495 |     ...result,
1496 |     dispatchPlan: plan,
1497 |     history: store.triggerHistory.slice(0, 15),
1498 |   });
1499 | });
1500 | 
1501 | app.post("/v1/proactive/dispatch", (req, res) => {
1502 |   const schema = z.object({
1503 |     runId: z.string().min(1),
1504 |     tick: z.number().int().min(0).max(200).optional(),
1505 |     autoBroadcast: z.boolean().optional(),
1506 |   });
1507 |   const parsed = schema.safeParse(req.body);
1508 |   if (!parsed.success) {
1509 |     res.status(400).json({ error: "Invalid dispatch request", issues: parsed.error.issues });
1510 |     return;
1511 |   }
1512 |   const run = store.runs.get(parsed.data.runId);
1513 |   if (!run) {
1514 |     res.status(404).json({ error: "Run not found" });
1515 |     return;
1516 |   }
1517 |   const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
1518 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
1519 |   const triggerEval = store.triggerPolicy.autoEvaluateOnRun
1520 |     ? store.evaluateAndRecordTriggers(ds, run, plan, parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator")
1521 |     : null;
1522 | 
1523 |   store.recordAudit({
1524 |     actor: parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator",
1525 |     role: "TACTICAL_COORDINATOR",
1526 |     tier: "PREPARE",
1527 |     action: "GENERATE_AUTONOMOUS_DISPATCH",
1528 |     target: run.runId,
1529 |     outcome: "COMPLETED",
1530 |     detail: `${plan.nwcgClass} intensity · ${plan.totalPersonnel} personnel · ${plan.corridors[0]?.label ?? "No route"} (${plan.sourceMode})`,
1531 |   });
1532 | 
1533 |   store.agentTasks.unshift({
1534 |     taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
1535 |     role: "Tactical Planning Worker",
1536 |     status: "COMPLETED",
1537 |     providerId: "local-deterministic",
1538 |     modelId: "fireline-ics-dispatch-1.0",
1539 |     latencyMs: 12,
1540 |     estimatedCostUsd: 0,
1541 |     summary: `Prepared ${plan.nwcgClass} callout (${plan.totalPersonnel} personnel), ${plan.corridors.filter((c) => c.status !== "BLOCKED").length} clear corridors, SSD ${plan.butlerCohenSsdM} m.`,
1542 |     evidenceRefs: [run.runId, run.datasetVersionId, `TICK:${plan.tick}`],
1543 |     createdAt: new Date().toISOString(),
1544 |   });
1545 | 
1546 |   store.emitEvent({
1547 |     eventType: "fire.region.risk_changed",
1548 |     sourceService: "fireline-proactive-intel",
1549 |     traceId: `tr-pro-${Date.now()}`,
1550 |     missionId: run.missionId,
1551 |     scenarioId: run.scenarioId,
1552 |     runId: run.runId,
1553 |     idempotencyKey: `DISPATCH:${run.runId}:${plan.tick}:${Date.now()}`,
1554 |     payload: {
1555 |       mode: parsed.data.autoBroadcast ? "AUTO_DISPATCH_BRIEF" : "MANUAL_DISPATCH_BRIEF",
1556 |       nwcgClass: plan.nwcgClass,
1557 |       affectedAreaHa: plan.affectedAreaHa,
1558 |       potentially120mHa: plan.potentially120mHa,
1559 |       totalPersonnel: plan.totalPersonnel,
1560 |       primaryRoute: plan.corridors[0]?.label ?? "None",
1561 |       byramFlameLengthM: plan.byramFlameLengthM,
1562 |       butlerCohenSsdM: plan.butlerCohenSsdM,
1563 |     },
1564 |     evidenceRefs: [run.runId, run.datasetVersionId],
1565 |   });
1566 | 
1567 |   res.status(201).json({
1568 |     ...plan,
1569 |     proactiveIntel: triggerEval?.report ?? null,
1570 |     escalationMissionId: triggerEval?.escalationMissionId ?? null,
1571 |   });
1572 | });
1573 | 
1574 | // ---- Adaption Lab Endpoints ----
1575 | app.get("/v1/adaption/status", (_req, res) => {
1576 |   const configured = Boolean(process.env.ADAPTION_API_KEY && process.env.ADAPTION_API_KEY.trim().length > 4);
1577 |   res.json({
1578 |     configured,
1579 |     status: configured ? "CONNECTED" : "AWAITING_CREDENTIALS",
1580 |     envVar: "ADAPTION_API_KEY",
1581 |     sftMinimumRows: 1000,
1582 |     dpoMinimumPairs: 12000,
1583 |     bundles: store.adaptionBundles.map((b) => ({
1584 |       datasetId: b.datasetId,
1585 |       createdAt: b.createdAt,
1586 |       checksum: b.checksum,
1587 |       totalRows: b.totalRows,
1588 |       sftReady: b.sftReady,
1589 |       dpoReady: b.dpoReady,
1590 |       sourceClassBreakdown: b.sourceClassBreakdown,
1591 |       splitBreakdown: b.splitBreakdown,
1592 |       taskTypeBreakdown: b.taskTypeBreakdown,
1593 |       lineageNote: b.lineageNote,
1594 |       sampleExamples: b.examples.slice(0, 6),
1595 |     })),
1596 |     note: configured
1597 |       ? "ADAPTION_API_KEY present. Verify live list_models() and credit estimate before submitting AutoScientist jobs."
1598 |       : "ADAPTION_API_KEY is not configured in this environment. Real simulator-grounded JSONL datasets can be built and exported below, but live Adaptive Data / AutoScientist jobs require credentials.",
1599 |   });
1600 | });
1601 | 
1602 | app.post("/v1/adaption/datasets/prepare", (_req, res) => {
1603 |   const runs = Array.from(store.runs.values());
1604 |   const ds = store.getPrimaryDataset();
1605 |   const bundle = buildAnalystExamplesFromRuns(ds, runs);
1606 |   store.adaptionBundles.push(bundle);
1607 |   store.recordAudit({
1608 |     actor: "operator",
1609 |     role: "ML_ENGINEER",
1610 |     tier: "PREPARE",
1611 |     action: "PREPARE_ADAPTION_DATASET",
1612 |     target: bundle.datasetId,
1613 |     outcome: "COMPLETED",
1614 |     detail: `Built ${bundle.totalRows} rows with event-level split (checksum ${bundle.checksum})`,
1615 |   });
1616 |   store.persist();
1617 |   res.status(201).json(bundle);
1618 | });
1619 | 
1620 | app.get("/v1/adaption/datasets/:datasetId/export", (req, res) => {
1621 |   const bundle = store.adaptionBundles.find((b) => b.datasetId === req.params.datasetId);
1622 |   if (!bundle) {
1623 |     res.status(404).json({ error: "Adaption dataset bundle not found" });
1624 |     return;
1625 |   }
1626 |   const jsonl = bundle.examples.map((e) => JSON.stringify(e)).join("\n");
1627 |   res.setHeader("Content-Type", "application/x-ndjson");
1628 |   res.setHeader("Content-Disposition", `attachment; filename="${bundle.datasetId}.jsonl"`);
1629 |   res.send(jsonl);
1630 | });
1631 | 
1632 | // ---- ALEX Command Assistant & Fireline Analyst ----
1633 | app.post("/v1/alex/analyst", async (req, res) => {
1634 |   const schema = z.object({
1635 |     runId: z.string().min(1),
1636 |     question: z.string().min(2).max(500),
1637 |   });
1638 |   const parsed = schema.safeParse(req.body);
1639 |   if (!parsed.success) {
1640 |     res.status(400).json({ error: "Invalid analyst request" });
1641 |     return;
1642 |   }
1643 |   const run = store.runs.get(parsed.data.runId);
1644 |   if (!run) {
1645 |     res.status(404).json({ error: "Run not found" });
1646 |     return;
1647 |   }
1648 |   const report = await generateFirelineAnalystReport(run, parsed.data.question);
1649 |   store.agentTasks.unshift({
1650 |     taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
1651 |     role: "Fire Behaviour Analyst",
1652 |     status: report.fallbackUsed ? "DEGRADED" : "COMPLETED",
1653 |     providerId: report.providerUsed,
1654 |     modelId: report.modelId,
1655 |     latencyMs: report.latencyMs,
1656 |     estimatedCostUsd: report.fallbackUsed ? 0 : 0.0008,
1657 |     summary: report.explanation.slice(0, 180),
1658 |     evidenceRefs: report.evidenceRefs,
1659 |     createdAt: new Date().toISOString(),
1660 |   });
1661 |   res.json(report);
1662 | });
1663 | 
1664 | app.get("/v1/alex/system-context", (req, res) => {
1665 |   const ctx = buildFullSystemContext({
1666 |     activeRunId: typeof req.query.runId === "string" ? req.query.runId : null,
1667 |     activeDatasetId: typeof req.query.datasetId === "string" ? req.query.datasetId : null,
1668 |     currentView: typeof req.query.view === "string" ? req.query.view : null,
1669 |     currentSection: typeof req.query.section === "string" ? req.query.section : null,
1670 |   });
1671 |   res.json(ctx);
1672 | });
1673 | 
1674 | app.post("/v1/alex/command", async (req, res) => {
1675 |   const schema = z.object({
1676 |     message: z.string().min(1).max(600),
1677 |     activeRunId: z.string().nullable().optional(),
1678 |     activeDatasetId: z.string().nullable().optional(),
1679 |     currentView: z.string().nullable().optional(),
1680 |     currentSection: z.string().nullable().optional(),
1681 |     tourStep: z.number().int().min(0).max(200).nullable().optional(),
1682 |   });
1683 |   const parsed = schema.safeParse(req.body);
1684 |   if (!parsed.success) {
1685 |     res.status(400).json({ error: "Invalid command message" });
1686 |     return;
1687 |   }
1688 |   const result = await processAlexCommand({
1689 |     message: parsed.data.message,
1690 |     activeRunId: parsed.data.activeRunId ?? null,
1691 |     activeDatasetId: parsed.data.activeDatasetId ?? null,
1692 |     currentView: parsed.data.currentView ?? null,
1693 |     currentSection: parsed.data.currentSection ?? null,
1694 |     tourStep: parsed.data.tourStep ?? null,
1695 |   });
1696 |   res.json(result);
1697 | });
1698 | 
1699 | // ---- THE BLACKOUT (PS1 Bonus Mission — Offline Causal ML) ----
1700 | app.get("/v1/blackout/status", (_req, res) => {
1701 |   try {
1702 |     res.json(getBlackoutStatus());
1703 |   } catch (err) {
1704 |     res.status(503).json({ error: err instanceof Error ? err.message : "Blackout runtime unavailable" });
1705 |   }
1706 | });
1707 | 
1708 | app.get("/v1/blackout/terrain", (_req, res) => {
1709 |   try {
1710 |     res.json(getBlackoutTerrainGrids());
1711 |   } catch (err) {
1712 |     res.status(503).json({ error: err instanceof Error ? err.message : "Blackout terrain unavailable" });
1713 |   }
1714 | });
1715 | 
1716 | app.get("/v1/blackout/checkpoint", (req, res) => {
1717 |   const schema = z.object({
1718 |     scenario: z.enum(["CAL01", "BLIND01", "BLIND02"]),
1719 |     cutoff: z.coerce.number().int().refine((v) => [18, 30, 42, 54, 66].includes(v), {
1720 |       message: "cutoff must be one of 18, 30, 42, 54, 66",
1721 |     }),
1722 |   });
1723 |   const parsed = schema.safeParse({ scenario: req.query.scenario, cutoff: req.query.cutoff });
1724 |   if (!parsed.success) {
1725 |     res.status(400).json({ error: "Invalid scenario or cutoff", issues: parsed.error.issues });
1726 |     return;
1727 |   }
1728 |   try {
1729 |     res.json(getBlackoutCheckpoint(parsed.data.scenario as BlackoutScenarioId, parsed.data.cutoff));
1730 |   } catch (err) {
1731 |     res.status(500).json({ error: err instanceof Error ? err.message : "Blackout inference failed" });
1732 |   }
1733 | });
1734 | 
1735 | app.get("/v1/blackout/export/:scenario", (req, res) => {
1736 |   const parsed = z.enum(["CAL01", "BLIND01", "BLIND02"]).safeParse(req.params.scenario);
1737 |   if (!parsed.success) {
1738 |     res.status(400).json({ error: "Invalid scenario id" });
1739 |     return;
1740 |   }
1741 |   const csvPath = getBlackoutForecastCsvPath(parsed.data);
1742 |   if (!csvPath) {
1743 |     res.status(404).json({ error: "Forecast export not found" });
1744 |     return;
1745 |   }
1746 |   res.download(csvPath, `${parsed.data}_forecasts.csv`);
1747 | });
1748 | 
1749 | app.get("/v1/blackout/unknown-samples", (_req, res) => {
1750 |   try {
1751 |     res.json({ items: getRealNdwsSampleChips() });
1752 |   } catch (err) {
1753 |     res.status(500).json({ error: err instanceof Error ? err.message : "Failed to list sample chips" });
1754 |   }
1755 | });
1756 | 
1757 | app.post("/v1/blackout/run-sample/:name", (req, res) => {
1758 |   const allowed = getRealNdwsSampleChips();
1759 |   const safeName = path.basename(req.params.name);
1760 |   if (!allowed.includes(safeName)) {
1761 |     res.status(404).json({ error: "Unknown real sample chip" });
1762 |     return;
1763 |   }
1764 |   try {
1765 |     res.json(runUnknownSampleByName(safeName));
1766 |   } catch (err) {
1767 |     res.status(500).json({ error: err instanceof Error ? err.message : "Failed to analyze sample chip" });
1768 |   }
1769 | });
1770 | 
1771 | app.post("/v1/blackout/ingest-unknown", (req, res) => {
1772 |   const schema = z.object({
1773 |     fileName: z.string().min(1).max(160),
1774 |     content: z.string().min(1).max(6_000_000),
1775 |   });
1776 |   const parsed = schema.safeParse(req.body);
1777 |   if (!parsed.success) {
1778 |     res.status(400).json({ error: "Invalid unknown dataset payload", issues: parsed.error.issues });
1779 |     return;
1780 |   }
1781 |   try {
1782 |     const safeName = path.basename(parsed.data.fileName).replace(/[^\w.\-]/g, "_");
1783 |     res.json(ingestUnknownBlackoutDataset(safeName, parsed.data.content));
1784 |   } catch (err) {
1785 |     res.status(422).json({ error: err instanceof Error ? err.message : "Unable to parse unknown dataset" });
1786 |   }
1787 | });
1788 | 
1789 | // ---- Mount Vite Dev Middleware or Static Production Build ----
1790 | async function startServer() {
1791 |   const isProd = process.env.NODE_ENV === "production";
1792 |   const distDir = path.resolve(process.cwd(), "dist");
1793 | 
1794 |   if (!isProd) {
1795 |     const vite = await createViteServer({
1796 |       server: { middlewareMode: true },
1797 |       appType: "spa",
1798 |     });
1799 |     app.use(vite.middlewares);
1800 |   } else if (fs.existsSync(distDir)) {
1801 |     app.use(express.static(distDir));
1802 |     app.get("*", (_req, res) => {
1803 |       res.sendFile(path.resolve(distDir, "index.html"));
1804 |     });
1805 |   }
1806 | 
1807 |   const httpServer = http.createServer(app);
1808 |   attachGeminiLiveGateway(httpServer);
1809 | 
1810 |   httpServer.listen(PORT, "0.0.0.0", () => {
1811 |     console.log(`ALEX x FIRELINE server listening on http://localhost:${PORT} (Live WS: /ws/gemini-live)`);
1812 |   });
1813 | }
1814 | 
1815 | startServer().catch((err) => {
1816 |   console.error("Failed to start server:", err);
1817 |   process.exit(1);
1818 | });
1819 | 
```
