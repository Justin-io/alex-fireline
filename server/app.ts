import express from "express";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { store, sha256Hex } from "./store";
import {
  LIVE_PRESET_VOICES,
  LIVE_TOOL_NAMES,
  createLiveEphemeralToken,
  executeLiveToolCall,
  getLiveGatewayStatus,
} from "./liveGateway";
import {
  generateFirelineAnalystReport,
  getProviderDescriptors,
  processAlexCommand,
  rankProvidersForCapability,
} from "./providers";
import { inspectRawDatasetText } from "../src/core/dataset";
import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "../src/core/presets";
import { buildAnalystExamplesFromRuns } from "../src/core/adaption";
import { cellIndex } from "../src/core/rng";
import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH } from "../src/core/contracts";
import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
import {
  DEFAULT_WIND_SHIFT_CONFIG,
  WIND_SHIFT_DEFAULT_DURATION_MIN,
} from "../src/core/windShiftMission";
import { buildEarthIntelBundle, getEarthConnectorStatuses } from "./earthIntel";
import {
  ensureNasaPowerDatasetInStore,
  loadNasaLocalSummary,
  syncNasaFeedsFromApi,
} from "./nasaFeeds";
import { ingestRealWorldDataset, loadRealBenchmarksSummary } from "./realGeoIngest";
import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "./mlEngine";
import {
  getBlackoutCheckpoint,
  getBlackoutForecastCsvPath,
  getBlackoutStatus,
  getBlackoutTerrainGrids,
  getRealNdwsSampleChips,
  ingestUnknownBlackoutDataset,
  runUnknownSampleByName,
} from "./blackoutService";
import type { BlackoutScenarioId } from "../src/core/blackoutEngine";
import { buildFullSystemContext } from "./systemContext";
import {
  getAntigravityCliStatus,
  readCleanedArtifact,
  runAntigravityDataCleaner,
  writeCleanedArtifact,
} from "./antigravityCleaner";
import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./localMlCleaner";
import {
  ANTIGRAVITY_MAX_INPUT_BYTES,
  applyCleanedDataToDataset,
  buildCleanedFileName,
  type AntigravityCleanOutput,
  type CleanedDatasetRecord,
  type CleanRoutingDecision,
  type UnknownDataMlClassificationSummary,
  sanitizeUploadFileName,
} from "../src/core/dataCleaner";

export const app = express();

// Hydrate NASA LaRC POWER Ooty dataset from cached live slices if available.
ensureNasaPowerDatasetInStore();

app.use(express.json({ limit: "8mb" }));

// Security response headers (iframe-friendly, CSP allows Vite/React/Three/ECharts/WS offline-first)
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' ws: wss: https:; worker-src 'self' blob:; frame-ancestors 'self' *;",
  );
  next();
});

// ---- Health & System Endpoints ----
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "alex-fireline-api", offlineMode: store.offlineMode });
});

app.get("/ready", (_req, res) => {
  res.json({
    ready: store.datasets.size > 0,
    datasets: store.datasets.size,
    runs: store.runs.size,
    comparisons: store.comparisons.size,
  });
});

app.get("/v1/system/status", (_req, res) => {
  const datasets = Array.from(store.datasets.values());
  const runs = Array.from(store.runs.values());
  const activeRun = runs[runs.length - 1] ?? null;
  res.json({
    offlineMode: store.offlineMode,
    dailyBudgetUsd: store.dailyBudgetUsd,
    spentTodayUsd: store.spentTodayUsd,
    datasetCount: datasets.length,
    scenarioCount: store.scenarios.size,
    runCount: runs.length,
    comparisonCount: store.comparisons.size,
    missionCount: store.missions.size,
    activeRunId: activeRun?.runId ?? null,
    engineVersion: "fireline-physics-1.0.0",
    gridSpec: { width: GRID_WIDTH, height: GRID_HEIGHT, cellSizeM: 100, totalCells: 4096 },
  });
});

app.post("/v1/system/offline-mode", (req, res) => {
  const schema = z.object({ offlineMode: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid offlineMode flag" });
    return;
  }
  store.offlineMode = parsed.data.offlineMode;
  store.emitEvent({
    eventType: "provider.health.changed",
    sourceService: "alex-control-plane",
    traceId: `tr-mode-${Date.now()}`,
    missionId: null,
    scenarioId: null,
    runId: null,
    idempotencyKey: `MODE:${store.offlineMode}:${Date.now()}`,
    payload: { offlineMode: store.offlineMode },
    evidenceRefs: [],
  });
  store.recordAudit({
    actor: "operator",
    role: "ADMIN",
    tier: "EXECUTE",
    action: "SET_OFFLINE_MODE",
    target: "runtime",
    outcome: "COMPLETED",
    detail: `Offline mode set to ${store.offlineMode}`,
  });
  res.json({ offlineMode: store.offlineMode });
});

app.get("/v1/system/audit", (_req, res) => {
  res.json({ items: [...store.auditLogs].reverse() });
});

app.get("/v1/system/telemetry", (_req, res) => {
  res.json({
    dailyBudgetUsd: store.dailyBudgetUsd,
    spentTodayUsd: store.spentTodayUsd,
    items: [...store.telemetry].reverse(),
  });
});

app.get("/v1/missions", (_req, res) => {
  res.json({ items: Array.from(store.missions.values()).reverse() });
});

// ---- Mission 01: The Wind Shift (Stateful Mid-Run Disruption & Adaptive Replanning) ----
app.get("/v1/missions/wind-shift", (_req, res) => {
  res.json({ items: store.listWindShiftMissions() });
});

app.post("/v1/missions/wind-shift/start", (req, res) => {
  const schema = z.object({
    title: z.string().min(2).max(120).optional(),
    datasetVersionId: z.string().min(1).optional(),
    name: z.string().min(2).max(120).optional(),
    ignitionRow: z.number().int().min(0).max(63).optional(),
    ignitionCol: z.number().int().min(0).max(63).optional(),
    ignitionCells: z
      .array(z.object({ row: z.number().int().min(0).max(63), col: z.number().int().min(0).max(63) }))
      .min(1)
      .max(20)
      .optional(),
    durationMinutes: z.number().int().min(60).max(1440).optional(),
    eventAtMinute: z.number().int().min(10).max(1400).optional(),
    windSpeedMps: z.number().min(0.5).max(40).optional(),
    windFromDeg: z.number().min(0).max(360).optional(),
    windDirectionDeltaDeg: z.number().min(-360).max(360).optional(),
    windSpeedMultiplier: z.number().min(0.5).max(4.0).optional(),
    temperatureC: z.number().min(-10).max(55).optional(),
    relativeHumidityPct: z.number().min(5).max(100).optional(),
    fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
    strategyId: z
      .enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"])
      .optional(),
    reserveUnitCount: z.number().int().min(0).max(4).optional(),
    randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
    failedUnitId: z.string().min(1).max(40).optional(),
    secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
    secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
    autoAdvanceToTick: z.number().int().min(0).max(144).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid Wind Shift start parameters", issues: parsed.error.issues });
    return;
  }

  const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset()?.datasetVersionId;
  const ds = dsId ? store.datasets.get(dsId) : undefined;
  if (!ds) {
    res.status(404).json({ error: "Dataset version not found" });
    return;
  }

  const durationMinutes = parsed.data.durationMinutes ?? WIND_SHIFT_DEFAULT_DURATION_MIN;
  const scenario = snapScenarioToDataset(
    ds,
    createScenarioConfig({
      scenarioId: `SCN-WMS-${Date.now().toString(36).toUpperCase()}`,
      name: parsed.data.name ?? "Mission 01 — 12th-Hour Wind Shift",
      datasetVersionId: ds.datasetVersionId,
      ignitionCells:
        parsed.data.ignitionCells && parsed.data.ignitionCells.length > 0
          ? parsed.data.ignitionCells
          : [
              { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
              { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
            ],
      durationMinutes,
      weather: {
        windSpeedMps: parsed.data.windSpeedMps ?? 7.5,
        windFromDeg: parsed.data.windFromDeg ?? 225,
        temperatureC: parsed.data.temperatureC ?? 33,
        relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
        precipitationMmPerHr: 0,
        windShiftPerHourDeg: 0,
      },
      fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
      strategyId: parsed.data.strategyId ?? "PRIORITY_WEIGHTED_L2",
      reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
      randomSeed: parsed.data.randomSeed ?? 41027,
      objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
    }),
  );

  try {
    let state = store.startWindShiftMission(
      scenario,
      {
        eventAtMinute: Math.min(durationMinutes - 10, parsed.data.eventAtMinute ?? DEFAULT_WIND_SHIFT_CONFIG.eventAtMinute),
        wind: {
          directionDeltaDeg: parsed.data.windDirectionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
          speedMultiplier: parsed.data.windSpeedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
        },
        failedUnitId: parsed.data.failedUnitId ?? DEFAULT_WIND_SHIFT_CONFIG.failedUnitId,
        secondaryIgnition: {
          row: parsed.data.secondaryIgnitionRow ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.row,
          col: parsed.data.secondaryIgnitionCol ?? DEFAULT_WIND_SHIFT_CONFIG.secondaryIgnition.col,
        },
      },
      parsed.data.title,
    );
    if (parsed.data.autoAdvanceToTick && parsed.data.autoAdvanceToTick > 0) {
      state = store.advanceWindShiftMission(state.missionId, parsed.data.autoAdvanceToTick);
    }
    res.status(201).json(state);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to start Wind Shift mission" });
  }
});

app.get("/v1/missions/:missionId/state", (req, res) => {
  try {
    res.json(store.getWindShiftMissionState(req.params.missionId));
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Mission not found" });
  }
});

app.post("/v1/missions/:missionId/advance", (req, res) => {
  const schema = z.object({ targetTick: z.number().int().min(1).max(144) });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid targetTick", issues: parsed.error.issues });
    return;
  }
  try {
    res.json(store.advanceWindShiftMission(req.params.missionId, parsed.data.targetTick));
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Advance failed" });
  }
});

app.post("/v1/missions/:missionId/disrupt", (req, res) => {
  const schema = z.object({
    directionDeltaDeg: z.number().min(-360).max(360).optional(),
    speedMultiplier: z.number().min(0.5).max(4.0).optional(),
    failedUnitId: z.string().min(1).max(40).optional(),
    secondaryIgnitionRow: z.number().int().min(0).max(63).optional(),
    secondaryIgnitionCol: z.number().int().min(0).max(63).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid disruption payload", issues: parsed.error.issues });
    return;
  }
  try {
    const override =
      parsed.data.directionDeltaDeg !== undefined ||
      parsed.data.speedMultiplier !== undefined ||
      parsed.data.failedUnitId !== undefined ||
      (parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined)
        ? {
            ...(parsed.data.directionDeltaDeg !== undefined || parsed.data.speedMultiplier !== undefined
              ? {
                  wind: {
                    directionDeltaDeg:
                      parsed.data.directionDeltaDeg ?? DEFAULT_WIND_SHIFT_CONFIG.wind.directionDeltaDeg,
                    speedMultiplier: parsed.data.speedMultiplier ?? DEFAULT_WIND_SHIFT_CONFIG.wind.speedMultiplier,
                  },
                }
              : {}),
            ...(parsed.data.failedUnitId ? { failedUnitId: parsed.data.failedUnitId } : {}),
            ...(parsed.data.secondaryIgnitionRow !== undefined && parsed.data.secondaryIgnitionCol !== undefined
              ? {
                  secondaryIgnition: {
                    row: parsed.data.secondaryIgnitionRow,
                    col: parsed.data.secondaryIgnitionCol,
                  },
                }
              : {}),
          }
        : undefined;
    res.json(store.disruptWindShiftMission(req.params.missionId, override));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Disruption failed" });
  }
});

app.post("/v1/missions/:missionId/replan", (req, res) => {
  try {
    res.json(store.replanWindShiftMission(req.params.missionId));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Replan failed" });
  }
});

app.post("/v1/missions/:missionId/environment", (req, res) => {
  const schema = z.object({
    windSpeedMps: z.number().min(0.5).max(45).optional(),
    windFromDeg: z.number().min(0).max(360).optional(),
    windShiftPerHourDeg: z.number().min(-90).max(90).optional(),
    temperatureC: z.number().min(-10).max(55).optional(),
    relativeHumidityPct: z.number().min(5).max(100).optional(),
    precipitationMmPerHr: z.number().min(0).max(30).optional(),
    note: z.string().min(1).max(180).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid environment parameters", issues: parsed.error.issues });
    return;
  }
  try {
    res.json(store.updateWindShiftEnvironment(req.params.missionId, parsed.data));
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Environment update failed" });
  }
});

app.get("/v1/missions/:missionId/evaluation", (req, res) => {
  try {
    res.json(store.getWindShiftEvaluation(req.params.missionId));
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Evaluation not found" });
  }
});

app.get("/v1/missions/:missionId/comparison", (req, res) => {
  try {
    const recompute = req.query.recompute === "true";
    res.json(store.getWindShiftComparison(req.params.missionId, recompute));
  } catch (err) {
    res.status(404).json({ error: err instanceof Error ? err.message : "Comparison not found" });
  }
});

app.get("/v1/agents/tasks", (_req, res) => {
  res.json({ items: store.agentTasks });
});

// ---- Real-Time Events (List + SSE Stream) ----
app.get("/v1/events", (_req, res) => {
  res.json({ items: [...store.events].reverse().slice(0, 100) });
});

app.get("/v1/events/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  if (process.env.VERCEL) {
    res.write("retry: 60000\n: serverless-snapshot\n\n");
    res.end();
    return;
  }

  const unsubscribe = store.subscribe((evt) => {
    res.write(`data: ${JSON.stringify(evt)}\n\n`);
  });

  const keepAlive = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 20000);

  req.on("close", () => {
    clearInterval(keepAlive);
    unsubscribe();
  });
});

// ---- Dataset Endpoints ----
app.get("/v1/datasets", (_req, res) => {
  const list = Array.from(store.datasets.values()).map((d) => ({
    datasetVersionId: d.datasetVersionId,
    name: d.name,
    description: d.description,
    sourceClass: d.sourceClass,
    createdAt: d.createdAt,
    gridSpec: d.gridSpec,
    readiness: d.readiness,
    assetCount: d.assets.length,
  }));
  res.json({ items: list });
});

app.get("/v1/datasets/antigravity/status", (_req, res) => {
  res.json({
    ...getAntigravityCliStatus(),
    cleanedCount: store.cleanedDatasets.length,
    cleanedDatasets: [...store.cleanedDatasets].reverse(),
  });
});

app.get("/v1/datasets/cleaned", (_req, res) => {
  res.json({ items: [...store.cleanedDatasets].reverse() });
});

app.get("/v1/datasets/nasa/summary", (_req, res) => {
  res.json({
    ...loadNasaLocalSummary(),
    nasaApiKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
    firmsMapKeyConfigured: Boolean(process.env.NASA_FIRMS_MAP_KEY?.trim()),
  });
});

app.post("/v1/datasets/nasa/sync", async (_req, res) => {
  try {
    const summary = await syncNasaFeedsFromApi();
    store.recordAudit({
      actor: "operator",
      role: "DATA_ENGINEER",
      tier: "EXECUTE",
      action: "SYNC_NASA_FEEDS",
      target: "NASA-EONET+POWER",
      outcome: "COMPLETED",
      detail: `Synced ${summary.eonetTotal} EONET events (${summary.eonetOpen} open), ${summary.powerHourlyCount}h/${summary.powerDailyCount}d POWER slices.`,
    });
    res.json(summary);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "NASA sync failed";
    res.status(502).json({ error: msg });
  }
});

app.get("/v1/ml/status", (_req, res) => {
  res.json(getMlStatus());
});

app.post("/v1/ml/predict-spread", (req, res) => {
  const schema = z.object({
    runId: z.string().min(1),
    tick: z.number().int().min(0).max(200).optional(),
    modelChoice: z.enum(["mlp_2layer", "logistic_l2"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid predict-spread request", issues: parsed.error.issues });
    return;
  }
  const run = store.runs.get(parsed.data.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
  const snap =
    parsed.data.tick !== undefined
      ? run.snapshots[Math.min(parsed.data.tick, run.snapshots.length - 1)]
      : run.latestSnapshot;
  const pred = predictNextDaySpreadMl(ds, snap, parsed.data.modelChoice, run.scenario.weather);
  res.json(pred);
});

app.post("/v1/ml/identify", (req, res) => {
  const schema = z.object({
    fileName: z.string().min(1).max(200),
    content: z.string().min(1).max(500_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid identify request", issues: parsed.error.issues });
    return;
  }
  const safeName = sanitizeUploadFileName(parsed.data.fileName);
  res.json(identifyUnknownDatasetMl(safeName, parsed.data.content));
});

app.get("/v1/datasets/benchmarks", (_req, res) => {
  res.json({ items: loadRealBenchmarksSummary() });
});

app.post("/v1/datasets/real/ingest", async (req, res) => {
  const schema = z.object({
    lat: z.number().min(-70).max(75).optional(),
    lon: z.number().min(-180).max(180).optional(),
    name: z.string().min(2).max(120).optional(),
    runComparison: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid real ingest payload", issues: parsed.error.issues });
    return;
  }
  if (store.offlineMode) {
    res.status(503).json({ error: "Offline mode enabled; disable Offline mode to ingest live terrain/OSM/weather." });
    return;
  }
  try {
    const t0 = Date.now();
    const ds = await ingestRealWorldDataset({
      lat: parsed.data.lat,
      lon: parsed.data.lon,
      name: parsed.data.name,
    });
    store.datasets.set(ds.datasetVersionId, ds);

    let cmpResult: ReturnType<typeof store.runFairComparison> | null = null;
    if (parsed.data.runComparison !== false) {
      const peakWx = [...(ds.weatherSeries ?? [])].sort((a, b) => b.vpdKpa - a.vpdKpa)[0];
      const baseScenario = snapScenarioToDataset(
        ds,
        createScenarioConfig({
          scenarioId: `SCN-${ds.datasetVersionId}`,
          name: `${ds.name} — Containment Evaluation`,
          datasetVersionId: ds.datasetVersionId,
          ignitionCells: [
            { row: 32, col: 32 },
            { row: 33, col: 33 },
          ],
          durationMinutes: 180,
          weather: {
            windSpeedMps: Math.max(8, peakWx?.windSpeedMps ?? 9),
            windFromDeg: peakWx?.windFromDeg ?? 225,
            temperatureC: Math.max(28, peakWx?.temperatureC ?? 31),
            relativeHumidityPct: Math.min(35, peakWx?.relativeHumidityPct ?? 26),
            precipitationMmPerHr: 0,
            windShiftPerHourDeg: 3,
          },
          fuelMoistureMultiplier: 0.78,
          randomSeed: 41027,
          strategyId: "OPTIMISED_L3",
        }),
      );
      store.scenarios.set(baseScenario.scenarioId, baseScenario);
      cmpResult = store.runFairComparison(baseScenario, "operator:real-ingest");
    }

    store.agentTasks.unshift({
      taskId: `TSK-GEO-${Date.now().toString(36).toUpperCase()}`,
      role: "Data Intelligence Worker",
      status: "COMPLETED",
      providerId: "local-deterministic",
      modelId: "real-geo-ingest-1.0",
      latencyMs: Date.now() - t0,
      estimatedCostUsd: 0,
      summary: `Ingested real ${ds.name}: DEM ${Math.min(...ds.elevation).toFixed(0)}–${Math.max(...ds.elevation).toFixed(0)} m, ${ds.roads.filter((v) => v === 1).length} road cells, ${ds.assets.length} OSM assets, ${ds.weatherSeries?.length ?? 0} live weather hours.`,
      evidenceRefs: [ds.datasetVersionId, ...(cmpResult ? [cmpResult.comparison.comparisonId] : [])],
      createdAt: new Date().toISOString(),
    });
    store.recordAudit({
      actor: "operator",
      role: "DATA_ENGINEER",
      tier: "EXECUTE",
      action: "INGEST_REAL_DATASET",
      target: ds.datasetVersionId,
      outcome: "COMPLETED",
      detail: ds.provenanceSources?.join(" | ") ?? ds.name,
    });
    store.persist();

    res.status(201).json({
      datasetVersion: ds,
      comparison: cmpResult?.comparison ?? null,
      runs: cmpResult?.runs.map((r) => store.summarizeRunForList(r)) ?? [],
    });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : "Real dataset ingestion failed" });
  }
});

app.get("/v1/datasets/catalog", (_req, res) => {
  const catalogPath = path.resolve(process.cwd(), "storage", "datasets", "imported", "fireline_catalog.json");
  if (!fs.existsSync(catalogPath)) {
    res.json({ imported: false, gridSpecs: [], sources: [], assets: [], note: "No imported catalog found." });
    return;
  }
  try {
    const data = JSON.parse(fs.readFileSync(catalogPath, "utf-8")) as Record<string, unknown>;
    res.json({ imported: true, ...data });
  } catch {
    res.status(500).json({ error: "Failed to read imported catalog JSON" });
  }
});

app.get("/v1/datasets/cleaned/:cleanedId/download", (req, res) => {
  const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
  if (!record) {
    res.status(404).json({ error: "Cleaned dataset not found" });
    return;
  }
  const content = readCleanedArtifact(`${record.cleanedId}-${record.cleanedFileName}`) ?? record.analysis.cleanedContent;
  const contentType =
    record.analysis.cleanedFormat === "CSV"
      ? "text/csv; charset=utf-8"
      : record.analysis.cleanedFormat === "GEOJSON"
        ? "application/geo+json; charset=utf-8"
        : "application/json; charset=utf-8";
  const safeDownload = sanitizeUploadFileName(record.cleanedFileName);
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", `attachment; filename="${safeDownload}"`);
  res.send(content);
});

app.post("/v1/datasets/cleaned/:cleanedId/apply", (req, res) => {
  const schema = z.object({
    baseDatasetVersionId: z.string().min(1).max(120).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid apply payload" });
    return;
  }
  const record = store.cleanedDatasets.find((r) => r.cleanedId === req.params.cleanedId);
  if (!record) {
    res.status(404).json({ error: "Cleaned dataset not found" });
    return;
  }
  const recordRouting = record.routing;
  const isMetadataOnly = recordRouting
    ? recordRouting.targetSection === "metadataOnly" || !recordRouting.autoApply
    : record.analysis.domainCategory === "UNKNOWN";
  if (isMetadataOnly) {
    res.status(422).json({
      error:
        recordRouting?.reason ??
        "Cleaned artifact is metadata-only and cannot modify an active FIRELINE dataset.",
      routing: recordRouting ?? null,
    });
    return;
  }

  const base =
    (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
    store.getPrimaryDataset();
  if (!base) {
    res.status(404).json({ error: "No base dataset available" });
    return;
  }

  const newDatasetVersionId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
  const applied = applyCleanedDataToDataset(base, record.analysis, record.originalFileName, newDatasetVersionId);
  if (applied.appliedSection === "metadataOnly") {
    res.status(422).json({
      error: "Cleaned artifact did not pass FIRELINE layer schema validation; active dataset unchanged.",
      routing: recordRouting ?? null,
    });
    return;
  }
  store.datasets.set(applied.dataset.datasetVersionId, applied.dataset);
  record.appliedDatasetVersionId = applied.dataset.datasetVersionId;
  record.appliedSection = applied.appliedSection;
  if (record.routing) record.routing.applied = true;

  store.recordAudit({
    actor: "operator",
    role: "DATA_ENGINEER",
    tier: "EXECUTE",
    action: "APPLY_CLEANED_DATASET",
    target: applied.dataset.datasetVersionId,
    outcome: "COMPLETED",
    detail: applied.summary,
  });
  store.emitEvent({
    eventType: "dataset.validation.completed",
    sourceService: "unknown-data-cleaner",
    traceId: `tr-cln-apply-${Date.now()}`,
    missionId: null,
    scenarioId: null,
    runId: null,
    idempotencyKey: `APPLY:${record.cleanedId}:${applied.dataset.datasetVersionId}`,
    payload: {
      cleanedId: record.cleanedId,
      datasetVersionId: applied.dataset.datasetVersionId,
      appliedSection: applied.appliedSection,
      providerId: record.providerId,
    },
    evidenceRefs: [record.cleanedId, applied.dataset.datasetVersionId],
  });
  store.persist();

  res.status(201).json({
    record,
    datasetVersion: applied.dataset,
    appliedSection: applied.appliedSection,
    summary: applied.summary,
  });
});

app.post("/v1/datasets/antigravity/clean", async (req, res) => {
  const schema = z.object({
    fileName: z.string().min(1).max(200),
    content: z.string().min(1).max(500_000),
    applyToActiveDataset: z.boolean().optional(),
    baseDatasetVersionId: z.string().min(1).max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid clean request payload", issues: parsed.error.issues });
    return;
  }

  const safeName = sanitizeUploadFileName(parsed.data.fileName);
  const rawBytes = Buffer.byteLength(parsed.data.content, "utf-8");
  const cliStatus = getAntigravityCliStatus();
  if (!cliStatus.available) {
    res.status(503).json({ error: cliStatus.note });
    return;
  }
  if (rawBytes > cliStatus.maxInputBytes) {
    res.status(413).json({
      error: `Payload exceeds ${Math.round(cliStatus.maxInputBytes / 1000)} KB local cleaner input limit (${Math.round(rawBytes / 1000)} KB received).`,
    });
    return;
  }

  const beforeInspect = inspectRawDatasetText(safeName, parsed.data.content);
  const traceId = `tr-cln-${Date.now()}`;
  const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
  const preferCli = cliStatus.cliAvailable && rawBytes <= ANTIGRAVITY_MAX_INPUT_BYTES;

  try {
    let usedCli = preferCli;
    let cliFallbackReason: string | null = null;
    let analysis: AntigravityCleanOutput | null = null;
    let conversationId: string | null = null;
    let durationMs = 0;
    let routing: CleanRoutingDecision | null = null;

    if (preferCli) {
      try {
        const result = await runAntigravityDataCleaner({
          fileName: safeName,
          content: parsed.data.content,
          inspectReport: beforeInspect,
        });
        analysis = result.analysis;
        conversationId = result.conversationId;
        durationMs = result.durationMs;
        routing = routeCleanedAnalysis(result.analysis, mlIdentification);
      } catch (err) {
        if (!cliStatus.localMlAvailable) throw err;
        cliFallbackReason = err instanceof Error ? err.message.slice(0, 200) : "Antigravity CLI execution failed";
        usedCli = false;
        const local = cleanUnknownDataLocally({
          fileName: safeName,
          content: parsed.data.content,
          mlIdentification,
          inspectReport: beforeInspect,
        });
        analysis = local.analysis;
        durationMs = local.durationMs;
        routing = local.routing;
      }
    } else {
      const local = cleanUnknownDataLocally({
        fileName: safeName,
        content: parsed.data.content,
        mlIdentification,
        inspectReport: beforeInspect,
      });
      analysis = local.analysis;
      durationMs = local.durationMs;
      routing = local.routing;
    }

    if (!analysis || !routing) {
      throw new Error("Unknown-data cleaner returned no analysis.");
    }
    if (cliFallbackReason) {
      routing.reason = `Antigravity CLI failed (${cliFallbackReason}); built-in local ML cleaner used instead. ${routing.reason}`.slice(0, 600);
    }

    const providerId: CleanedDatasetRecord["providerId"] = usedCli ? "antigravity-cli" : "local-ml-cleaner";
    const modelId = usedCli ? "local-agy-cli" : mlIdentification.modelVersion;
    const cleanedId = `CLN-${Date.now().toString(36).toUpperCase()}`;
    const cleanedFileName = buildCleanedFileName(safeName, analysis.cleanedFormat);
    const afterInspect = inspectRawDatasetText(cleanedFileName, analysis.cleanedContent);
    writeCleanedArtifact(`${cleanedId}-${cleanedFileName}`, analysis.cleanedContent);

    let appliedDatasetVersion: ReturnType<typeof applyCleanedDataToDataset> | null = null;
    const shouldApply =
      parsed.data.applyToActiveDataset !== false &&
      routing.autoApply &&
      routing.targetSection !== "metadataOnly";
    if (shouldApply) {
      const base =
        (parsed.data.baseDatasetVersionId ? store.datasets.get(parsed.data.baseDatasetVersionId) : undefined) ??
        store.getPrimaryDataset();
      if (base) {
        const newId = `CLN-DSV-${Date.now().toString(36).toUpperCase()}`;
        const candidate = applyCleanedDataToDataset(base, analysis, safeName, newId);
        if (candidate.appliedSection !== "metadataOnly") {
          appliedDatasetVersion = candidate;
          store.datasets.set(candidate.dataset.datasetVersionId, candidate.dataset);
          routing.applied = true;
        } else {
          routing.autoApply = false;
          routing.reason = `${routing.reason} No FIRELINE layer was modified because the cleaned rows did not pass layer schema validation; artifact archived.`.slice(0, 600);
        }
      }
    }

    const mlSummary: UnknownDataMlClassificationSummary = {
      available: mlIdentification.available,
      modelVersion: mlIdentification.modelVersion,
      predictedClass: mlIdentification.predictedClass,
      confidence: mlIdentification.confidence,
      isOutOfDistribution: mlIdentification.isOutOfDistribution,
      top3: mlIdentification.top3,
      detectedFormat: mlIdentification.detectedFormat,
      qualityHints: mlIdentification.qualityHints,
      recommendedAction: mlIdentification.recommendedAction,
      suggestedSection: routing.targetSection,
      sortKeys: routing.sortKeys,
      inferenceMs: mlIdentification.inferenceMs,
    };

    const record: CleanedDatasetRecord = {
      cleanedId,
      originalFileName: safeName,
      cleanedFileName,
      createdAt: new Date().toISOString(),
      providerId,
      durationMs,
      conversationId,
      analysis,
      rawByteSize: rawBytes,
      cleanedByteSize: Buffer.byteLength(analysis.cleanedContent, "utf-8"),
      appliedDatasetVersionId: appliedDatasetVersion?.dataset.datasetVersionId ?? null,
      appliedSection: appliedDatasetVersion?.appliedSection ?? null,
      beforeReadiness: beforeInspect.readinessEstimate,
      afterReadiness: afterInspect.readinessEstimate,
      beforeDuplicates: beforeInspect.duplicateRows,
      afterDuplicates: afterInspect.duplicateRows,
      beforeMissing: beforeInspect.missingValues,
      afterMissing: afterInspect.missingValues,
      mlIdentification: mlSummary,
      routing,
    };

    store.cleanedDatasets.push(record);
    store.agentTasks.unshift({
      taskId: `TSK-CLN-${Date.now().toString(36).toUpperCase()}`,
      role: "Data Intelligence Worker",
      status: "COMPLETED",
      providerId,
      modelId,
      latencyMs: durationMs,
      estimatedCostUsd: 0,
      summary: `Cleaned ${safeName} via ${usedCli ? "Antigravity CLI" : "local ML cleaner"} (${analysis.dataType} / ${analysis.domainCategory}, ${analysis.inputCondition}): ${beforeInspect.readinessEstimate} → ${afterInspect.readinessEstimate} (${analysis.rowCountBefore}→${analysis.rowCountAfter} rows), routed to ${routing.targetSection}${routing.applied ? " (applied)" : " (archived)"}.`,
      evidenceRefs: [cleanedId, ...(appliedDatasetVersion ? [appliedDatasetVersion.dataset.datasetVersionId] : [])],
      createdAt: record.createdAt,
    });
    store.recordTelemetry({
      traceId,
      providerId,
      modelId,
      taskType: "UNKNOWN_DATA_CLEANING",
      latencyMs: durationMs,
      estimatedCostUsd: 0,
      status: "OK",
      ...(cliFallbackReason ? { fallbackReason: cliFallbackReason } : {}),
    });
    store.recordAudit({
      actor: "operator",
      role: "DATA_ENGINEER",
      tier: "EXECUTE",
      action: "CLEAN_UNKNOWN_DATA",
      target: safeName,
      outcome: "COMPLETED",
      detail: `${analysis.dataType} (${analysis.inputCondition}) → ${cleanedFileName} via ${usedCli ? "antigravity-cli" : "local-ml-cleaner"} [${analysis.cleaningActions.length} actions, route=${routing.targetSection}${routing.applied ? ", applied" : ", archived"}]`,
    });
    store.emitEvent({
      eventType: "dataset.validation.completed",
      sourceService: "unknown-data-cleaner",
      traceId,
      missionId: null,
      scenarioId: null,
      runId: null,
      idempotencyKey: `CLEAN:${cleanedId}`,
      payload: {
        cleanedId,
        originalFileName: safeName,
        cleanedFileName,
        providerId,
        mlClass: routing.mlClass,
        isOutOfDistribution: routing.isOutOfDistribution,
        targetSection: routing.targetSection,
        domainCategory: analysis.domainCategory,
        inputCondition: analysis.inputCondition,
        appliedDatasetVersionId: record.appliedDatasetVersionId,
      },
      evidenceRefs: [cleanedId, ...(record.appliedDatasetVersionId ? [record.appliedDatasetVersionId] : [])],
    });
    store.persist();

    res.status(201).json({
      record,
      datasetVersion: appliedDatasetVersion?.dataset ?? null,
      appliedSection: appliedDatasetVersion?.appliedSection ?? null,
      appliedSummary: appliedDatasetVersion?.summary ?? null,
      routing,
      mlIdentification: mlSummary,
      beforeInspect,
      afterInspect,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown-data cleaning failed";
    store.recordTelemetry({
      traceId,
      providerId: "unknown-data-cleaner",
      modelId: "cleaner",
      taskType: "UNKNOWN_DATA_CLEANING",
      latencyMs: 0,
      estimatedCostUsd: 0,
      status: "ERROR",
      fallbackReason: message.slice(0, 200),
    });
    store.recordAudit({
      actor: "operator",
      role: "DATA_ENGINEER",
      tier: "EXECUTE",
      action: "CLEAN_UNKNOWN_DATA",
      target: safeName,
      outcome: "FAILED",
      detail: message.slice(0, 200),
    });
    res.status(502).json({ error: message });
  }
});

app.get("/v1/datasets/:datasetId", (req, res) => {
  const ds = store.datasets.get(req.params.datasetId);
  if (!ds) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  res.json(ds);
});

app.get("/v1/datasets/:datasetId/readiness", (req, res) => {
  const ds = store.datasets.get(req.params.datasetId);
  if (!ds) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  res.json(ds.readiness);
});

app.get("/v1/datasets/:datasetId/manifest", (req, res) => {
  const ds = store.datasets.get(req.params.datasetId);
  if (!ds) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  const manifest = {
    datasetVersionId: ds.datasetVersionId,
    gridSpec: ds.gridSpec,
    readinessStatus: ds.readiness.status,
    layers: ds.readiness.layerStats,
  };
  res.json({ ...manifest, sha256: sha256Hex(JSON.stringify(manifest)) });
});

app.post("/v1/datasets/inspect", (req, res) => {
  const schema = z.object({
    fileName: z.string().min(1).max(200),
    content: z.string().max(5_000_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid inspect payload", issues: parsed.error.issues });
    return;
  }
  const safeName = path.basename(parsed.data.fileName);
  const report = inspectRawDatasetText(safeName, parsed.data.content);
  const mlIdentification = identifyUnknownDatasetMl(safeName, parsed.data.content);
  store.recordAudit({
    actor: "operator",
    role: "DATA_ENGINEER",
    tier: "SUGGEST",
    action: "INSPECT_DATASET",
    target: safeName,
    outcome: "COMPLETED",
    detail: `Format ${report.format}, rows ${report.rowCount}, readiness ${report.readinessEstimate}, ML=${mlIdentification.predictedClass} (${Math.round(mlIdentification.confidence * 100)}%)`,
  });
  res.json({ ...report, mlIdentification });
});

// ---- Scenarios & Fair Comparison ----
app.get("/v1/scenarios", (_req, res) => {
  res.json({ items: Array.from(store.scenarios.values()).reverse() });
});

app.post("/v1/scenarios", (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(120),
    datasetVersionId: z.string().min(1),
    ignitionRow: z.number().int().min(0).max(63),
    ignitionCol: z.number().int().min(0).max(63),
    durationMinutes: z.number().int().min(20).max(1440),
    windSpeedMps: z.number().min(0).max(40),
    windFromDeg: z.number().min(0).max(360),
    temperatureC: z.number().min(-10).max(55),
    relativeHumidityPct: z.number().min(5).max(100),
    fuelMoistureMultiplier: z.number().min(0.3).max(2.0),
    strategyId: z.enum(["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"]),
    reserveUnitCount: z.number().int().min(0).max(4).optional(),
    randomSeed: z.number().int().min(1).max(2_147_483_647),
    objectiveWeights: z
      .object({
        wA: z.number().min(0).max(20),
        wT: z.number().min(0).max(20),
        wR: z.number().min(0).max(20),
        wD: z.number().min(0).max(1),
        wV: z.number().min(0).max(20),
      })
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid scenario parameters", issues: parsed.error.issues });
    return;
  }
  const ds = store.datasets.get(parsed.data.datasetVersionId);
  if (!ds) {
    res.status(404).json({ error: "Dataset version not found" });
    return;
  }
  const scenario = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
    name: parsed.data.name,
    datasetVersionId: ds.datasetVersionId,
    ignitionCells: [
      { row: parsed.data.ignitionRow, col: parsed.data.ignitionCol },
      { row: Math.min(63, parsed.data.ignitionRow + 1), col: parsed.data.ignitionCol },
    ],
    durationMinutes: parsed.data.durationMinutes,
    weather: {
      windSpeedMps: parsed.data.windSpeedMps,
      windFromDeg: parsed.data.windFromDeg,
      temperatureC: parsed.data.temperatureC,
      relativeHumidityPct: parsed.data.relativeHumidityPct,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 4,
    },
    fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier,
    strategyId: parsed.data.strategyId,
    reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
    randomSeed: parsed.data.randomSeed,
    objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
  }));
  store.scenarios.set(scenario.scenarioId, scenario);
  store.persist();
  res.status(201).json(scenario);
});

app.get("/v1/comparisons", (_req, res) => {
  res.json({ items: Array.from(store.comparisons.values()).reverse() });
});

app.post("/v1/scenarios/compare", (req, res) => {
  const schema = z.object({
    scenarioId: z.string().min(1).optional(),
    datasetVersionId: z.string().min(1).optional(),
    name: z.string().min(2).max(120).optional(),
    ignitionRow: z.number().int().min(0).max(63).optional(),
    ignitionCol: z.number().int().min(0).max(63).optional(),
    durationMinutes: z.number().int().min(30).max(1440).optional(),
    windSpeedMps: z.number().min(0).max(40).optional(),
    windFromDeg: z.number().min(0).max(360).optional(),
    temperatureC: z.number().min(-10).max(55).optional(),
    relativeHumidityPct: z.number().min(5).max(100).optional(),
    fuelMoistureMultiplier: z.number().min(0.3).max(2.0).optional(),
    reserveUnitCount: z.number().int().min(0).max(4).optional(),
    randomSeed: z.number().int().min(1).max(2_147_483_647).optional(),
    objectiveWeights: z
      .object({
        wA: z.number().min(0).max(20),
        wT: z.number().min(0).max(20),
        wR: z.number().min(0).max(20),
        wD: z.number().min(0).max(1),
        wV: z.number().min(0).max(20),
      })
      .optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid comparison request", issues: parsed.error.issues });
    return;
  }

  let baseScenario = parsed.data.scenarioId ? store.scenarios.get(parsed.data.scenarioId) : undefined;
  if (!baseScenario) {
    const dsId = parsed.data.datasetVersionId ?? store.getPrimaryDataset().datasetVersionId;
    const ds = store.datasets.get(dsId);
    if (!ds) {
      res.status(404).json({ error: "Dataset version not found" });
      return;
    }
    baseScenario = snapScenarioToDataset(ds, createScenarioConfig({
      scenarioId: `SCN-${Date.now().toString(36).toUpperCase()}`,
      name: parsed.data.name ?? "Custom Fair Comparison",
      datasetVersionId: ds.datasetVersionId,
      ignitionCells: [
        { row: parsed.data.ignitionRow ?? 34, col: parsed.data.ignitionCol ?? 36 },
        { row: Math.min(63, (parsed.data.ignitionRow ?? 34) + 1), col: parsed.data.ignitionCol ?? 36 },
      ],
      durationMinutes: parsed.data.durationMinutes ?? 180,
      weather: {
        windSpeedMps: parsed.data.windSpeedMps ?? 9.2,
        windFromDeg: parsed.data.windFromDeg ?? 225,
        temperatureC: parsed.data.temperatureC ?? 33,
        relativeHumidityPct: parsed.data.relativeHumidityPct ?? 24,
        precipitationMmPerHr: 0,
        windShiftPerHourDeg: 4,
      },
      fuelMoistureMultiplier: parsed.data.fuelMoistureMultiplier ?? 0.85,
      reserveUnitCount: parsed.data.reserveUnitCount ?? 1,
      randomSeed: parsed.data.randomSeed ?? 41027,
      objectiveWeights: parsed.data.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
    }));
  } else {
    baseScenario = snapScenarioToDataset(store.datasets.get(baseScenario.datasetVersionId)!, baseScenario);
  }

  try {
    const result = store.runFairComparison(baseScenario);
    const optRun = result.runs[result.runs.length - 1];
    const optDs = optRun ? store.datasets.get(optRun.datasetVersionId) : undefined;
    let proactiveSummary: {
      nwcgClass: string;
      totalPersonnel: number;
      primaryRoute: string;
      affectedAreaHa: number;
      potentially120mHa: number;
    } | null = null;
    if (optRun && optDs) {
      const plan = analyzeFireIntelligenceAndDispatch(optDs, optRun);
      proactiveSummary = {
        nwcgClass: plan.nwcgClass,
        totalPersonnel: plan.totalPersonnel,
        primaryRoute: plan.corridors[0]?.label ?? "None",
        affectedAreaHa: plan.affectedAreaHa,
        potentially120mHa: plan.potentially120mHa,
      };
      store.emitEvent({
        eventType: "fire.region.risk_changed",
        sourceService: "fireline-proactive-intel",
        traceId: `tr-dispatch-${Date.now()}`,
        missionId: optRun.missionId,
        scenarioId: optRun.scenarioId,
        runId: optRun.runId,
        idempotencyKey: `PROACTIVE:${optRun.runId}:TICK:${plan.tick}`,
        payload: {
          mode: "PROACTIVE_DISPATCH_BRIEF",
          nwcgClass: plan.nwcgClass,
          affectedAreaHa: plan.affectedAreaHa,
          potentially120mHa: plan.potentially120mHa,
          totalPersonnel: plan.totalPersonnel,
          primaryRoute: plan.corridors[0]?.label ?? "None",
          byramFlameLengthM: plan.byramFlameLengthM,
        },
        evidenceRefs: [optRun.runId, optRun.datasetVersionId],
      });
    }
    res.status(201).json({
      comparison: result.comparison,
      runs: result.runs.map((r) => store.summarizeRunForList(r)),
      proactiveDispatch: proactiveSummary,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Comparison failed" });
  }
});

// ---- Simulation Runs Endpoints ----
app.get("/v1/runs", (_req, res) => {
  const list = Array.from(store.runs.values())
    .reverse()
    .map((r) => store.summarizeRunForList(r));
  res.json({ items: list });
});

app.post("/v1/runs", (req, res) => {
  const schema = z.object({ scenarioId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "scenarioId required" });
    return;
  }
  const sc = store.scenarios.get(parsed.data.scenarioId);
  if (!sc) {
    res.status(404).json({ error: "Scenario not found" });
    return;
  }
  try {
    const run = store.createAndExecuteRun(sc);
    const ds = store.datasets.get(run.datasetVersionId);
    let proactiveDispatch: {
      nwcgClass: string;
      totalPersonnel: number;
      primaryRoute: string;
      affectedAreaHa: number;
      potentially120mHa: number;
    } | null = null;
    if (ds) {
      const plan = analyzeFireIntelligenceAndDispatch(ds, run);
      proactiveDispatch = {
        nwcgClass: plan.nwcgClass,
        totalPersonnel: plan.totalPersonnel,
        primaryRoute: plan.corridors[0]?.label ?? "None",
        affectedAreaHa: plan.affectedAreaHa,
        potentially120mHa: plan.potentially120mHa,
      };
      store.emitEvent({
        eventType: "fire.region.risk_changed",
        sourceService: "fireline-proactive-intel",
        traceId: `tr-dispatch-${Date.now()}`,
        missionId: run.missionId,
        scenarioId: run.scenarioId,
        runId: run.runId,
        idempotencyKey: `PROACTIVE:${run.runId}:TICK:${plan.tick}`,
        payload: {
          mode: "PROACTIVE_DISPATCH_BRIEF",
          nwcgClass: plan.nwcgClass,
          affectedAreaHa: plan.affectedAreaHa,
          potentially120mHa: plan.potentially120mHa,
          totalPersonnel: plan.totalPersonnel,
          primaryRoute: plan.corridors[0]?.label ?? "None",
          byramFlameLengthM: plan.byramFlameLengthM,
        },
        evidenceRefs: [run.runId, run.datasetVersionId],
      });
    }
    res.status(201).json({ ...store.summarizeRunForList(run), proactiveDispatch });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Run execution failed" });
  }
});

app.get("/v1/runs/:runId", (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  res.json(run);
});

app.get("/v1/runs/:runId/metrics", (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  res.json({ metrics: run.metrics, summaries: run.summaries });
});

app.get("/v1/runs/:runId/risk", (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const hasSession = store.sessions.has(run.runId);
  const risk = store.getStaticRiskForRun(run);
  res.json({
    runId: run.runId,
    datasetVersionId: run.datasetVersionId,
    label: hasSession
      ? "Dynamic Runtime Ignition Risk Score (live runtime wind + downwind plume exposure)"
      : "Deterministic Static Ignition Risk Score (distinct from physical burning fire state)",
    risk,
  });
});

app.post("/v1/runs/:runId/step", (req, res) => {
  try {
    const result = store.stepRun(req.params.runId);
    res.json({
      run: store.summarizeRunForList(result.run),
      snapshot: result.snapshot,
      checkpointCreated: result.checkpointCreated,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to step run" });
  }
});

app.post("/v1/runs/:runId/pause", (req, res) => {
  try {
    const run = store.pauseRun(req.params.runId);
    res.json(store.summarizeRunForList(run));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to pause run" });
  }
});

app.post("/v1/runs/:runId/resume", (req, res) => {
  try {
    const run = store.resumeRun(req.params.runId);
    res.json(store.summarizeRunForList(run));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Failed to resume run" });
  }
});

app.get("/v1/runs/:runId/cells/:row/:col", (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const row = Number(req.params.row);
  const col = Number(req.params.col);
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
    res.status(400).json({ error: "Row/col out of 0..63 bounds" });
    return;
  }
  const ds = store.datasets.get(run.datasetVersionId);
  if (!ds) {
    res.status(404).json({ error: "Dataset not found" });
    return;
  }
  const idx = cellIndex(row, col);
  const risk = store.getStaticRiskForRun(run)[idx];
  const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : run.snapshots.length - 1;
  const snap = run.snapshots[Math.max(0, Math.min(run.snapshots.length - 1, tickParam))];
  const veg = ds.vegetation[idx];
  res.json({
    cellId: `R${String(row).padStart(2, "0")}C${String(col).padStart(2, "0")}`,
    row,
    col,
    projectedX: ds.gridSpec.bounds[0] + col * 100 + 50,
    projectedY: ds.gridSpec.bounds[3] - row * 100 - 50,
    crs: ds.gridSpec.crs,
    elevationM: ds.elevation[idx],
    slopeDeg: ds.slopeDeg[idx],
    aspectDeg: ds.aspectDeg[idx],
    fuelClass: FUEL_MODELS[veg].name,
    burnable: ds.burnableMask[idx] === 1,
    isRoad: ds.roads[idx] === 1,
    isWaterSource: ds.waterSources[idx] === 1,
    fuelLoadKgM2: ds.fuelLoad[idx],
    remainingFuelKgM2: snap.remainingFuel[idx],
    fuelMoisture: ds.fuelMoisture[idx],
    fireStateCode: snap.fireStates[idx],
    fireIntensityKwM: snap.intensities[idx],
    suppressionEffectPct: snap.suppressionEffect[idx],
    predictedArrivalMin: snap.arrivalTimeMin[idx],
    ignitionRisk: risk,
    sourceProvenance: ds.provenanceSources?.join(" · ") ?? ds.name,
  });
});

// ---- Gemini Live 2-Way Gateway Status ----
app.get("/v1/live/status", (_req, res) => {
  res.json(getLiveGatewayStatus());
});

app.post("/v1/live/token", async (req, res) => {
  const schema = z.object({
    runId: z.string().max(120).nullable().optional(),
    datasetId: z.string().max(120).nullable().optional(),
    view: z.string().max(64).nullable().optional(),
    section: z.string().max(120).nullable().optional(),
    voice: z.enum(LIVE_PRESET_VOICES).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid live token request", issues: parsed.error.issues });
    return;
  }
  const status = getLiveGatewayStatus();
  if (status.offlineMode) {
    res.status(503).json({ error: "Offline mode enabled; Gemini Live is disabled." });
    return;
  }
  if (!status.configured) {
    res.status(503).json({ error: "GEMINI_API_KEY is not configured on the server." });
    return;
  }
  try {
    const tokenPayload = await createLiveEphemeralToken({
      runId: parsed.data.runId ?? null,
      datasetId: parsed.data.datasetId ?? null,
      view: parsed.data.view ?? null,
      section: parsed.data.section ?? null,
      voiceName: parsed.data.voice ?? "Zephyr",
    });
    res.setHeader("Cache-Control", "no-store");
    res.json(tokenPayload);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : "Failed to mint Gemini Live ephemeral token",
    });
  }
});

app.post("/v1/live/tool", (req, res) => {
  const schema = z.object({
    id: z.string().max(120).optional(),
    name: z.string().min(1).max(80),
    args: z.record(z.string(), z.unknown()).optional(),
    runId: z.string().max(120).nullable().optional(),
    datasetId: z.string().max(120).nullable().optional(),
    view: z.string().max(64).nullable().optional(),
    section: z.string().max(120).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid live tool request", issues: parsed.error.issues });
    return;
  }
  if (!LIVE_TOOL_NAMES.has(parsed.data.name)) {
    res.status(400).json({ error: `Unknown live tool: ${parsed.data.name}` });
    return;
  }
  const env = executeLiveToolCall(parsed.data.name, parsed.data.args ?? {}, {
    activeRunId: parsed.data.runId ?? null,
    activeDatasetId: parsed.data.datasetId ?? null,
    currentView: parsed.data.view ?? null,
    currentSection: parsed.data.section ?? null,
  });
  res.json({
    id: parsed.data.id ?? "",
    name: parsed.data.name,
    status: env.status,
    retryable: env.retryable,
    message: env.message,
    runId: env.run_id ?? null,
    suggestedView: env.suggestedView ?? null,
    suggestedSection: env.suggestedSection ?? null,
    sectionTitle: env.sectionTitle ?? null,
    headingMatch: env.headingMatch ?? null,
    controlActions: env.controlActions ?? null,
    data: env.data,
    evidenceRefs: env.evidence_refs,
  });
});

// ---- Providers & Routing Endpoints ----
app.get("/v1/providers", (_req, res) => {
  res.json({
    offlineMode: store.offlineMode,
    providers: getProviderDescriptors(),
    earthConnectors: getEarthConnectorStatuses(),
    routingExampleText: rankProvidersForCapability("structured_json"),
    routingExampleVoice: rankProvidersForCapability("voice_live"),
    routingExamplePhysics: rankProvidersForCapability("physics"),
  });
});

// ---- Google Earth Intelligence & Proactive Autonomous Dispatch ----
app.get("/v1/earth-intel/:runId", async (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
  const safeTick =
    tickParam !== undefined && Number.isFinite(tickParam) ? Math.round(tickParam) : undefined;
  const bbox =
    typeof req.query.bbox === "string" && req.query.bbox.trim().length > 0
      ? req.query.bbox.trim()
      : "76.60,11.30,76.82,11.52";
  try {
    const bundle = await buildEarthIntelBundle(run, safeTick, bbox);
    res.json(bundle);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to compute Earth Intelligence bundle",
    });
  }
});

app.get("/v1/proactive/config", (_req, res) => {
  res.json({ policy: store.triggerPolicy, history: store.triggerHistory });
});

app.post("/v1/proactive/config", (req, res) => {
  const schema = z.object({
    autoEvaluateOnRun: z.boolean().optional(),
    autoCreateMissionOnCritical: z.boolean().optional(),
    intensityWarningKwM: z.number().min(200).max(5000).optional(),
    intensityCriticalKwM: z.number().min(500).max(8000).optional(),
    evacBufferMultiplier: z.number().min(1.0).max(4.0).optional(),
    spottingWindThresholdMps: z.number().min(3).max(30).optional(),
    corridorClearanceMinM: z.number().min(100).max(1500).optional(),
    windShiftThresholdDeg: z.number().min(5).max(120).optional(),
    threatAlertThreshold: z.number().min(10).max(100).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid trigger policy", issues: parsed.error.issues });
    return;
  }
  store.triggerPolicy = { ...store.triggerPolicy, ...parsed.data };
  if (store.triggerPolicy.intensityCriticalKwM < store.triggerPolicy.intensityWarningKwM) {
    store.triggerPolicy.intensityCriticalKwM = store.triggerPolicy.intensityWarningKwM + 250;
  }
  store.recordAudit({
    actor: "operator",
    role: "TACTICAL_COORDINATOR",
    tier: "EXECUTE",
    action: "UPDATE_TRIGGER_POLICY",
    target: "proactive-triggers",
    outcome: "COMPLETED",
    detail: JSON.stringify(store.triggerPolicy),
  });
  store.persist();
  res.json({ policy: store.triggerPolicy });
});

app.get("/v1/proactive/intel/:runId", (req, res) => {
  const run = store.runs.get(req.params.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const tickParam = req.query.tick !== undefined ? Number(req.query.tick) : undefined;
  const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
  const plan = analyzeFireIntelligenceAndDispatch(ds, run, Number.isFinite(tickParam) ? tickParam : undefined);
  const { report } = store.evaluateAndRecordTriggers(ds, run, plan, "operator:inspect");
  res.json({ report, history: store.triggerHistory.slice(0, 15) });
});

app.post("/v1/proactive/evaluate", (req, res) => {
  const schema = z.object({
    runId: z.string().min(1),
    tick: z.number().int().min(0).max(200).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid evaluate request", issues: parsed.error.issues });
    return;
  }
  const run = store.runs.get(parsed.data.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
  const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
  const result = store.evaluateAndRecordTriggers(ds, run, plan, "operator:manual-eval");
  res.json({
    ...result,
    dispatchPlan: plan,
    history: store.triggerHistory.slice(0, 15),
  });
});

app.post("/v1/proactive/dispatch", (req, res) => {
  const schema = z.object({
    runId: z.string().min(1),
    tick: z.number().int().min(0).max(200).optional(),
    autoBroadcast: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid dispatch request", issues: parsed.error.issues });
    return;
  }
  const run = store.runs.get(parsed.data.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
  const plan = analyzeFireIntelligenceAndDispatch(ds, run, parsed.data.tick);
  const triggerEval = store.triggerPolicy.autoEvaluateOnRun
    ? store.evaluateAndRecordTriggers(ds, run, plan, parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator")
    : null;

  store.recordAudit({
    actor: parsed.data.autoBroadcast ? "alex-proactive-auto" : "operator",
    role: "TACTICAL_COORDINATOR",
    tier: "PREPARE",
    action: "GENERATE_AUTONOMOUS_DISPATCH",
    target: run.runId,
    outcome: "COMPLETED",
    detail: `${plan.nwcgClass} intensity · ${plan.totalPersonnel} personnel · ${plan.corridors[0]?.label ?? "No route"} (${plan.sourceMode})`,
  });

  store.agentTasks.unshift({
    taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
    role: "Tactical Planning Worker",
    status: "COMPLETED",
    providerId: "local-deterministic",
    modelId: "fireline-ics-dispatch-1.0",
    latencyMs: 12,
    estimatedCostUsd: 0,
    summary: `Prepared ${plan.nwcgClass} callout (${plan.totalPersonnel} personnel), ${plan.corridors.filter((c) => c.status !== "BLOCKED").length} clear corridors, SSD ${plan.butlerCohenSsdM} m.`,
    evidenceRefs: [run.runId, run.datasetVersionId, `TICK:${plan.tick}`],
    createdAt: new Date().toISOString(),
  });

  store.emitEvent({
    eventType: "fire.region.risk_changed",
    sourceService: "fireline-proactive-intel",
    traceId: `tr-pro-${Date.now()}`,
    missionId: run.missionId,
    scenarioId: run.scenarioId,
    runId: run.runId,
    idempotencyKey: `DISPATCH:${run.runId}:${plan.tick}:${Date.now()}`,
    payload: {
      mode: parsed.data.autoBroadcast ? "AUTO_DISPATCH_BRIEF" : "MANUAL_DISPATCH_BRIEF",
      nwcgClass: plan.nwcgClass,
      affectedAreaHa: plan.affectedAreaHa,
      potentially120mHa: plan.potentially120mHa,
      totalPersonnel: plan.totalPersonnel,
      primaryRoute: plan.corridors[0]?.label ?? "None",
      byramFlameLengthM: plan.byramFlameLengthM,
      butlerCohenSsdM: plan.butlerCohenSsdM,
    },
    evidenceRefs: [run.runId, run.datasetVersionId],
  });

  res.status(201).json({
    ...plan,
    proactiveIntel: triggerEval?.report ?? null,
    escalationMissionId: triggerEval?.escalationMissionId ?? null,
  });
});

// ---- Adaption Lab Endpoints ----
app.get("/v1/adaption/status", (_req, res) => {
  const configured = Boolean(process.env.ADAPTION_API_KEY && process.env.ADAPTION_API_KEY.trim().length > 4);
  res.json({
    configured,
    status: configured ? "CONNECTED" : "AWAITING_CREDENTIALS",
    envVar: "ADAPTION_API_KEY",
    sftMinimumRows: 1000,
    dpoMinimumPairs: 12000,
    bundles: store.adaptionBundles.map((b) => ({
      datasetId: b.datasetId,
      createdAt: b.createdAt,
      checksum: b.checksum,
      totalRows: b.totalRows,
      sftReady: b.sftReady,
      dpoReady: b.dpoReady,
      sourceClassBreakdown: b.sourceClassBreakdown,
      splitBreakdown: b.splitBreakdown,
      taskTypeBreakdown: b.taskTypeBreakdown,
      lineageNote: b.lineageNote,
      sampleExamples: b.examples.slice(0, 6),
    })),
    note: configured
      ? "ADAPTION_API_KEY present. Verify live list_models() and credit estimate before submitting AutoScientist jobs."
      : "ADAPTION_API_KEY is not configured in this environment. Real simulator-grounded JSONL datasets can be built and exported below, but live Adaptive Data / AutoScientist jobs require credentials.",
  });
});

app.post("/v1/adaption/datasets/prepare", (_req, res) => {
  const runs = Array.from(store.runs.values());
  const ds = store.getPrimaryDataset();
  const bundle = buildAnalystExamplesFromRuns(ds, runs);
  store.adaptionBundles.push(bundle);
  store.recordAudit({
    actor: "operator",
    role: "ML_ENGINEER",
    tier: "PREPARE",
    action: "PREPARE_ADAPTION_DATASET",
    target: bundle.datasetId,
    outcome: "COMPLETED",
    detail: `Built ${bundle.totalRows} rows with event-level split (checksum ${bundle.checksum})`,
  });
  store.persist();
  res.status(201).json(bundle);
});

app.get("/v1/adaption/datasets/:datasetId/export", (req, res) => {
  const bundle = store.adaptionBundles.find((b) => b.datasetId === req.params.datasetId);
  if (!bundle) {
    res.status(404).json({ error: "Adaption dataset bundle not found" });
    return;
  }
  const jsonl = bundle.examples.map((e) => JSON.stringify(e)).join("\n");
  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Content-Disposition", `attachment; filename="${bundle.datasetId}.jsonl"`);
  res.send(jsonl);
});

// ---- ALEX Command Assistant & Fireline Analyst ----
app.post("/v1/alex/analyst", async (req, res) => {
  const schema = z.object({
    runId: z.string().min(1),
    question: z.string().min(2).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid analyst request" });
    return;
  }
  const run = store.runs.get(parsed.data.runId);
  if (!run) {
    res.status(404).json({ error: "Run not found" });
    return;
  }
  const report = await generateFirelineAnalystReport(run, parsed.data.question);
  store.agentTasks.unshift({
    taskId: `TSK-${Date.now().toString(36).toUpperCase()}`,
    role: "Fire Behaviour Analyst",
    status: report.fallbackUsed ? "DEGRADED" : "COMPLETED",
    providerId: report.providerUsed,
    modelId: report.modelId,
    latencyMs: report.latencyMs,
    estimatedCostUsd: report.fallbackUsed ? 0 : 0.0008,
    summary: report.explanation.slice(0, 180),
    evidenceRefs: report.evidenceRefs,
    createdAt: new Date().toISOString(),
  });
  res.json(report);
});

app.get("/v1/alex/system-context", (req, res) => {
  const ctx = buildFullSystemContext({
    activeRunId: typeof req.query.runId === "string" ? req.query.runId : null,
    activeDatasetId: typeof req.query.datasetId === "string" ? req.query.datasetId : null,
    currentView: typeof req.query.view === "string" ? req.query.view : null,
    currentSection: typeof req.query.section === "string" ? req.query.section : null,
  });
  res.json(ctx);
});

app.post("/v1/alex/command", async (req, res) => {
  const schema = z.object({
    message: z.string().min(1).max(600),
    activeRunId: z.string().nullable().optional(),
    activeDatasetId: z.string().nullable().optional(),
    currentView: z.string().nullable().optional(),
    currentSection: z.string().nullable().optional(),
    tourStep: z.number().int().min(0).max(200).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid command message" });
    return;
  }
  const result = await processAlexCommand({
    message: parsed.data.message,
    activeRunId: parsed.data.activeRunId ?? null,
    activeDatasetId: parsed.data.activeDatasetId ?? null,
    currentView: parsed.data.currentView ?? null,
    currentSection: parsed.data.currentSection ?? null,
    tourStep: parsed.data.tourStep ?? null,
  });
  res.json(result);
});

// ---- THE BLACKOUT (PS1 Bonus Mission — Offline Causal ML) ----
app.get("/v1/blackout/status", (_req, res) => {
  try {
    res.json(getBlackoutStatus());
  } catch (err) {
    res.status(503).json({ error: err instanceof Error ? err.message : "Blackout runtime unavailable" });
  }
});

app.get("/v1/blackout/terrain", (_req, res) => {
  try {
    res.json(getBlackoutTerrainGrids());
  } catch (err) {
    res.status(503).json({ error: err instanceof Error ? err.message : "Blackout terrain unavailable" });
  }
});

app.get("/v1/blackout/checkpoint", (req, res) => {
  const schema = z.object({
    scenario: z.enum(["CAL01", "BLIND01", "BLIND02"]),
    cutoff: z.coerce.number().int().refine((v) => [18, 30, 42, 54, 66].includes(v), {
      message: "cutoff must be one of 18, 30, 42, 54, 66",
    }),
  });
  const parsed = schema.safeParse({ scenario: req.query.scenario, cutoff: req.query.cutoff });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid scenario or cutoff", issues: parsed.error.issues });
    return;
  }
  try {
    res.json(getBlackoutCheckpoint(parsed.data.scenario as BlackoutScenarioId, parsed.data.cutoff));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Blackout inference failed" });
  }
});

app.get("/v1/blackout/export/:scenario", (req, res) => {
  const parsed = z.enum(["CAL01", "BLIND01", "BLIND02"]).safeParse(req.params.scenario);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid scenario id" });
    return;
  }
  const csvPath = getBlackoutForecastCsvPath(parsed.data);
  if (!csvPath) {
    res.status(404).json({ error: "Forecast export not found" });
    return;
  }
  res.download(csvPath, `${parsed.data}_forecasts.csv`);
});

app.get("/v1/blackout/unknown-samples", (_req, res) => {
  try {
    res.json({ items: getRealNdwsSampleChips() });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to list sample chips" });
  }
});

app.post("/v1/blackout/run-sample/:name", (req, res) => {
  const allowed = getRealNdwsSampleChips();
  const safeName = path.basename(req.params.name);
  if (!allowed.includes(safeName)) {
    res.status(404).json({ error: "Unknown real sample chip" });
    return;
  }
  try {
    res.json(runUnknownSampleByName(safeName));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to analyze sample chip" });
  }
});

app.post("/v1/blackout/ingest-unknown", (req, res) => {
  const schema = z.object({
    fileName: z.string().min(1).max(160),
    content: z.string().min(1).max(6_000_000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid unknown dataset payload", issues: parsed.error.issues });
    return;
  }
  try {
    const safeName = path.basename(parsed.data.fileName).replace(/[^\w.\-]/g, "_");
    res.json(ingestUnknownBlackoutDataset(safeName, parsed.data.content));
  } catch (err) {
    res.status(422).json({ error: err instanceof Error ? err.message : "Unable to parse unknown dataset" });
  }
});

// ---- Core Multi-Seed Benchmark Report (CORE-BLACKOUT-64X64) ----
app.get("/v1/benchmarks/core", (_req, res) => {
  const reportPath = path.resolve(process.cwd(), "storage", "datasets", "blackout", "outputs", "core_benchmark_report.json");
  if (!fs.existsSync(reportPath)) {
    res.status(404).json({ error: "Core benchmark report not generated yet. Run scripts/benchmark_core_strategies.ts." });
    return;
  }
  try {
    res.json(JSON.parse(fs.readFileSync(reportPath, "utf-8")));
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load core benchmark report" });
  }
});

// Reject unknown /v1/* routes with structured JSON 404 instead of SPA index.html
app.all("/v1/*", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
});

export default app;
