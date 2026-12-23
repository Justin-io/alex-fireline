import {
  AgentTaskRecord,
  AuditLogEntry,
  DatasetVersion,
  DomainEvent,
  MissionRecord,
  ProviderDescriptor,
  ScenarioComparisonResult,
  ScenarioConfig,
  SimulationRun,
  TickSnapshot,
  WindShiftComparisonResult,
  WindShiftEvaluationMetrics,
  WindShiftMissionState,
} from "../core/contracts";
import type { DatasetInspectResult } from "../core/dataset";
import type {
  CleanRoutingDecision,
  CleanedDatasetRecord,
  UnknownDataMlClassificationSummary,
} from "../core/dataCleaner";
import type { AutonomousDispatchPlan } from "../core/dispatch";
import type {
  ProactiveIntelligenceReport,
  ProactiveTrigger,
  TriggerPolicyConfig,
} from "../core/proactiveIntel";

export type {
  AutonomousDispatchPlan,
  CleanRoutingDecision,
  CleanedDatasetRecord,
  ProactiveIntelligenceReport,
  ProactiveTrigger,
  TriggerPolicyConfig,
  UnknownDataMlClassificationSummary,
};

export interface TriggerHistoryItem {
  evalId: string;
  evaluatedAt: string;
  runId: string;
  tick: number;
  threatScore: number;
  threatLevel: string;
  firedCount: number;
  criticalCount: number;
  warningCount: number;
  highestSeverity: string;
  firedIds: string[];
  escalationMissionId: string | null;
}

export interface NasaSummaryPayload {
  available: boolean;
  eonetTotal: number;
  eonetOpen: number;
  recentOpenEvents: Array<{
    id: string;
    title: string;
    status: "open" | "closed";
    date: string | null;
    lat: number | null;
    lon: number | null;
  }>;
  powerHourlyCount: number;
  powerDailyCount: number;
  nasaPowerDatasetVersionId: string | null;
  syncedAt: string | null;
  nasaApiKeyConfigured?: boolean;
  firmsMapKeyConfigured?: boolean;
}

export interface MlModelMetricsBlock {
  threshold: number;
  rocAuc: number;
  prAuc: number;
  f1: number;
  precision: number;
  recall: number;
  balancedAccuracy: number;
  brierScore: number;
  confusionMatrix: { tp: number; fp: number; fn: number; tn: number };
}

export interface MlStatusPayload {
  ready: boolean;
  ndwsSpreadModel: {
    modelVersion: string;
    trainedAt: string;
    dataset: string;
    trainChips: number;
    valChips: number;
    testChipsEvaluated: number;
    testPixelsEvaluated: number;
    trueBaseRate: number;
    winner: "mlp_2layer" | "logistic_l2";
    metrics: {
      persistenceBaseline: MlModelMetricsBlock;
      logisticL2: MlModelMetricsBlock;
      mlp2Layer: MlModelMetricsBlock;
      mlpTestBootstrap95CI: { rocAuc: [number, number]; prAuc: [number, number] };
      slices: Record<string, MlModelMetricsBlock>;
    };
    featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
  } | null;
  unknownDataClassifier: {
    modelVersion: string;
    trainedAt: string;
    classes: string[];
    splitCounts: { train: number; val: number; test: number };
    oodConfidenceThreshold: number;
    metrics: {
      naiveBayesTestAccuracy: number;
      softmaxValAccuracy: number;
      softmaxTestAccuracy: number;
      softmaxMacroF1: number;
      perClass: Record<string, { precision: number; recall: number; f1: number; support: number }>;
    };
  } | null;
  fwiBenchmarks: {
    modelVersion: string;
    algerianIgnition: {
      rows: number;
      majorityBaselineAccuracy: number;
      testMetrics: MlModelMetricsBlock;
    };
    montesinhoBurnedArea: {
      rows: number;
      target: string;
      testMaeLogHa: number;
      testRmseLogHa: number;
      meanBaselineRmseLogHa: number;
      testR2: number;
    };
  } | null;
  ndwsCleaningAudit: { evalUsableChips?: number; testUsableChips?: number; source: string };
}

export interface MlSpreadPredictionPayload {
  available: boolean;
  modelVersion: string;
  modelUsed: "mlp_2layer" | "logistic_l2";
  threshold: number;
  inferenceMs: number;
  predictedFireCells: number;
  expectedBurnAreaHa: number;
  meanProbability: number;
  maxProbability: number;
  probabilities: number[];
  topRiskCells: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }>;
  note: string;
}

export interface UnknownDataMlIdPayload {
  available: boolean;
  modelVersion: string;
  predictedClass: string;
  confidence: number;
  isOutOfDistribution: boolean;
  top3: Array<{ className: string; probability: number }>;
  detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
  qualityHints: string[];
  recommendedAction: string;
  inferenceMs: number;
}

export interface BenchmarkSummaryItem {
  id: string;
  name: string;
  source: string;
  rows: number;
  columns: string[];
  sampleRows: Array<Record<string, string>>;
}

export interface RealIngestResponse {
  datasetVersion: DatasetVersion;
  comparison: ScenarioComparisonResult | null;
  runs: RunSummaryItem[];
}

export interface ImportedCatalogPayload {
  imported: boolean;
  importedFrom?: string;
  note?: string;
  gridSpecs: Array<{
    grid_spec_id: string;
    name: string;
    width: number;
    height: number;
    cell_size_m: number;
    center_lat: number | null;
    center_lon: number | null;
    notes: string | null;
  }>;
  sources: Array<{
    source_id: string;
    provider: string;
    collection_name: string;
    category: string;
    source_url: string;
    download_status: string;
    total_remote_size_note: string | null;
    downloaded_bytes: number | null;
    native_resolution: string | null;
    licence: string | null;
    blueprint_role: string | null;
    notes: string | null;
  }>;
  assets: Array<{
    asset_id: string;
    source_id: string;
    filename: string;
    local_path: string | null;
    size_bytes: number | null;
    checksum_sha256: string | null;
    file_format: string | null;
  }>;
}

export interface AntigravityStatusPayload {
  available: boolean;
  cliAvailable: boolean;
  localMlAvailable: boolean;
  effectiveMode: "antigravity-cli" | "local-ml-cleaner" | "unavailable";
  binaryName: string | null;
  status: "LOCAL_CLI_READY" | "LOCAL_ML_FALLBACK_READY" | "UNAVAILABLE";
  maxInputBytes: number;
  cliMaxInputBytes: number;
  localMlMaxInputBytes: number;
  localMlModelVersion: string | null;
  note: string;
  cleanedCount: number;
  cleanedDatasets: CleanedDatasetRecord[];
}

export interface AntigravityCleanResponse {
  record: CleanedDatasetRecord;
  datasetVersion: DatasetVersion | null;
  appliedSection: string | null;
  appliedSummary: string | null;
  routing: CleanRoutingDecision;
  mlIdentification: UnknownDataMlClassificationSummary;
  beforeInspect: DatasetInspectResult;
  afterInspect: DatasetInspectResult;
}

export interface EarthConnectorStatus {
  connectorId:
    | "google-earth-engine"
    | "nasa-firms-viirs"
    | "nasa-open-api"
    | "nasa-eonet-power"
    | "sentinel-2-dnbr"
    | "gemini-live-voice";
  name: string;
  endpoint: string;
  envVar: string;
  configured: boolean;
  status: "CONNECTED" | "AWAITING_CREDENTIALS" | "OFFLINE";
  resolution: string;
  dataset: string;
  notes: string;
}

export interface FirmsHotspot {
  latitude: number;
  longitude: number;
  brightTi4: number;
  frpMw: number;
  confidence: string;
  acqDate: string;
  acqTime: string;
  satellite: string;
}

export interface EarthIntelBundle {
  checkedAt: string;
  offlineMode: boolean;
  connectors: EarthConnectorStatus[];
  liveHotspotsCount: number | null;
  liveHotspots: FirmsHotspot[];
  liveQueryError: string | null;
  earthEngineComputeSpec: {
    endpoint: string;
    dataset: string;
    formula: string;
    readyToExecute: boolean;
  };
  nasaFeeds?: NasaSummaryPayload;
  proactiveIntel?: ProactiveIntelligenceReport;
  dispatchPlan: AutonomousDispatchPlan;
}

export interface ProactiveDispatchSummary {
  nwcgClass: string;
  totalPersonnel: number;
  primaryRoute: string;
  affectedAreaHa: number;
  potentially120mHa: number;
}

export interface RunSummaryItem extends Omit<SimulationRun, "snapshots"> {
  snapshotCount: number;
}

export interface SystemStatus {
  offlineMode: boolean;
  dailyBudgetUsd: number;
  spentTodayUsd: number;
  datasetCount: number;
  scenarioCount: number;
  runCount: number;
  comparisonCount: number;
  missionCount: number;
  activeRunId: string | null;
  engineVersion: string;
  gridSpec: { width: number; height: number; cellSizeM: number; totalCells: number };
}

export interface LiveGatewayStatusPayload {
  modelId: string;
  wsPath: string;
  transport?: "direct-ephemeral" | "server-ws";
  configured: boolean;
  offlineMode: boolean;
  status: "READY" | "AWAITING_CREDENTIALS" | "OFFLINE";
  audioSpec: {
    inputFormat: string;
    outputFormat: string;
    chunkRecommendationMs: string;
  };
  voices: string[];
  tools: Array<{ name: string; description: string }>;
  sessionCount: number;
}

export interface LiveEphemeralTokenPayload {
  token: string;
  modelId: string;
  voiceName: string;
  apiVersion: "v1alpha";
  expireTime: string;
}

export interface LiveToolResultPayload {
  id: string;
  name: string;
  status: string;
  retryable: boolean;
  message: string;
  runId: string | null;
  suggestedView: string | null;
  suggestedSection: string | null;
  sectionTitle: string | null;
  headingMatch: string | null;
  controlActions: import("../core/alexControl").AlexControlAction[] | null;
  data: Record<string, unknown>;
  evidenceRefs: string[];
}

export interface ProvidersPayload {
  offlineMode: boolean;
  providers: ProviderDescriptor[];
  routingExampleText: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
  routingExampleVoice: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
  routingExamplePhysics: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
}

export interface AdaptionStatusPayload {
  configured: boolean;
  status: string;
  envVar: string;
  sftMinimumRows: number;
  dpoMinimumPairs: number;
  bundles: Array<{
    datasetId: string;
    createdAt: string;
    checksum: string;
    totalRows: number;
    sftReady: boolean;
    dpoReady: boolean;
    sourceClassBreakdown: Record<string, number>;
    splitBreakdown: Record<string, number>;
    taskTypeBreakdown: Record<string, number>;
    lineageNote: string;
    sampleExamples: Array<{
      exampleId: string;
      taskType: string;
      split: string;
      sourceClass: string;
      prompt: string;
      evidenceRefs: string[];
    }>;
  }>;
  note: string;
}

export interface CellDetailPayload {
  cellId: string;
  row: number;
  col: number;
  projectedX: number;
  projectedY: number;
  crs: string;
  elevationM: number;
  slopeDeg: number;
  aspectDeg: number;
  fuelClass: string;
  burnable: boolean;
  isRoad: boolean;
  isWaterSource: boolean;
  fuelLoadKgM2: number;
  remainingFuelKgM2: number;
  fuelMoisture: number;
  fireStateCode: number;
  fireIntensityKwM: number;
  suppressionEffectPct: number;
  predictedArrivalMin: number | null;
  ignitionRisk: number;
  sourceProvenance: string;
}

export interface AnalystReport {
  schemaVersion: string;
  taskType: string;
  providerUsed: string;
  modelId: string;
  riskClass: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  primaryFactors: string[];
  explanation: string;
  limitations: string[];
  evidenceRefs: string[];
  fallbackUsed: boolean;
  latencyMs: number;
}

export interface TelemetryPayload {
  dailyBudgetUsd: number;
  spentTodayUsd: number;
  items: Array<{
    requestId: string;
    traceId: string;
    providerId: string;
    modelId: string;
    taskType: string;
    latencyMs: number;
    estimatedCostUsd: number;
    status: string;
    fallbackReason?: string;
    occurredAt: string;
  }>;
}

async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getSystemStatus: () => reqJson<SystemStatus>("/v1/system/status"),
  setOfflineMode: (offlineMode: boolean) =>
    reqJson<{ offlineMode: boolean }>("/v1/system/offline-mode", {
      method: "POST",
      body: JSON.stringify({ offlineMode }),
    }),
  getDatasets: () => reqJson<{ items: Array<Omit<DatasetVersion, "elevation" | "slopeDeg" | "aspectDeg" | "vegetation" | "fuelLoad" | "fuelMoisture" | "roads" | "waterSources" | "burnableMask" | "assets"> & { assetCount: number }> }>("/v1/datasets"),
  getDataset: (id: string) => reqJson<DatasetVersion>(`/v1/datasets/${encodeURIComponent(id)}`),
  getDatasetManifest: (id: string) => reqJson<Record<string, unknown>>(`/v1/datasets/${encodeURIComponent(id)}/manifest`),
  inspectDataset: (fileName: string, content: string) =>
    reqJson<DatasetInspectResult & { mlIdentification?: UnknownDataMlIdPayload }>("/v1/datasets/inspect", {
      method: "POST",
      body: JSON.stringify({ fileName, content }),
    }),
  getMlStatus: () => reqJson<MlStatusPayload>("/v1/ml/status"),
  predictSpreadMl: (runId: string, tick?: number, modelChoice?: "mlp_2layer" | "logistic_l2") =>
    reqJson<MlSpreadPredictionPayload>("/v1/ml/predict-spread", {
      method: "POST",
      body: JSON.stringify({ runId, tick, modelChoice }),
    }),
  identifyUnknownDataMl: (fileName: string, content: string) =>
    reqJson<UnknownDataMlIdPayload>("/v1/ml/identify", {
      method: "POST",
      body: JSON.stringify({ fileName, content }),
    }),
  getAntigravityStatus: () => reqJson<AntigravityStatusPayload>("/v1/datasets/antigravity/status"),
  getImportedCatalog: () => reqJson<ImportedCatalogPayload>("/v1/datasets/catalog"),
  getNasaSummary: () => reqJson<NasaSummaryPayload>("/v1/datasets/nasa/summary"),
  syncNasaFeeds: () => reqJson<NasaSummaryPayload>("/v1/datasets/nasa/sync", { method: "POST" }),
  getBenchmarks: () => reqJson<{ items: BenchmarkSummaryItem[] }>("/v1/datasets/benchmarks"),
  ingestRealDataset: (payload: { lat?: number; lon?: number; name?: string; runComparison?: boolean }) =>
    reqJson<RealIngestResponse>("/v1/datasets/real/ingest", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cleanUnknownDataWithAntigravity: (payload: {
    fileName: string;
    content: string;
    applyToActiveDataset?: boolean;
    baseDatasetVersionId?: string;
  }) =>
    reqJson<AntigravityCleanResponse>("/v1/datasets/antigravity/clean", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  applyCleanedDataset: (cleanedId: string, baseDatasetVersionId?: string) =>
    reqJson<{
      record: CleanedDatasetRecord;
      datasetVersion: DatasetVersion;
      appliedSection: string;
      summary: string;
    }>(`/v1/datasets/cleaned/${encodeURIComponent(cleanedId)}/apply`, {
      method: "POST",
      body: JSON.stringify({ baseDatasetVersionId }),
    }),
  getCleanedDatasetDownloadUrl: (cleanedId: string) =>
    `/v1/datasets/cleaned/${encodeURIComponent(cleanedId)}/download`,
  getScenarios: () => reqJson<{ items: ScenarioConfig[] }>("/v1/scenarios"),
  createScenario: (payload: Record<string, unknown>) =>
    reqJson<ScenarioConfig>("/v1/scenarios", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getRuns: () => reqJson<{ items: RunSummaryItem[] }>("/v1/runs"),
  getRun: (runId: string) => reqJson<SimulationRun>(`/v1/runs/${encodeURIComponent(runId)}`),
  startRun: (scenarioId: string) =>
    reqJson<RunSummaryItem & { proactiveDispatch?: ProactiveDispatchSummary | null }>("/v1/runs", {
      method: "POST",
      body: JSON.stringify({ scenarioId }),
    }),
  getRunRisk: (runId: string) =>
    reqJson<{ runId: string; label: string; risk: number[] }>(`/v1/runs/${encodeURIComponent(runId)}/risk`),
  getCellDetail: (runId: string, row: number, col: number, tick: number) =>
    reqJson<CellDetailPayload>(`/v1/runs/${encodeURIComponent(runId)}/cells/${row}/${col}?tick=${tick}`),
  getEarthIntel: (runId: string, tick?: number) =>
    reqJson<EarthIntelBundle>(
      `/v1/earth-intel/${encodeURIComponent(runId)}${tick !== undefined ? `?tick=${tick}` : ""}`,
    ),
  triggerProactiveDispatch: (runId: string, tick?: number, autoBroadcast = false) =>
    reqJson<AutonomousDispatchPlan & { proactiveIntel?: ProactiveIntelligenceReport | null; escalationMissionId?: string | null }>("/v1/proactive/dispatch", {
      method: "POST",
      body: JSON.stringify({ runId, tick, autoBroadcast }),
    }),
  getProactiveConfig: () =>
    reqJson<{ policy: TriggerPolicyConfig; history: TriggerHistoryItem[] }>("/v1/proactive/config"),
  updateProactiveConfig: (patch: Partial<TriggerPolicyConfig>) =>
    reqJson<{ policy: TriggerPolicyConfig }>("/v1/proactive/config", {
      method: "POST",
      body: JSON.stringify(patch),
    }),
  evaluateProactiveTriggers: (runId: string, tick?: number) =>
    reqJson<{
      report: ProactiveIntelligenceReport;
      historyEntry: TriggerHistoryItem;
      escalationMissionId: string | null;
      dispatchPlan: AutonomousDispatchPlan;
      history: TriggerHistoryItem[];
    }>("/v1/proactive/evaluate", {
      method: "POST",
      body: JSON.stringify({ runId, tick }),
    }),
  getComparisons: () => reqJson<{ items: ScenarioComparisonResult[] }>("/v1/comparisons"),
  runComparison: (payload: Record<string, unknown>) =>
    reqJson<{
      comparison: ScenarioComparisonResult;
      runs: RunSummaryItem[];
      proactiveDispatch?: ProactiveDispatchSummary | null;
    }>("/v1/scenarios/compare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getMissions: () => reqJson<{ items: MissionRecord[] }>("/v1/missions"),
  listWindShiftMissions: () =>
    reqJson<{ items: WindShiftMissionState[] }>("/v1/missions/wind-shift"),
  startWindShiftMission: (payload?: {
    title?: string;
    datasetVersionId?: string;
    name?: string;
    ignitionRow?: number;
    ignitionCol?: number;
    ignitionCells?: Array<{ row: number; col: number }>;
    durationMinutes?: number;
    eventAtMinute?: number;
    windSpeedMps?: number;
    windFromDeg?: number;
    windDirectionDeltaDeg?: number;
    windSpeedMultiplier?: number;
    temperatureC?: number;
    relativeHumidityPct?: number;
    fuelMoistureMultiplier?: number;
    strategyId?: "NO_INTERVENTION" | "GREEDY_NEAREST" | "PRIORITY_WEIGHTED_L2" | "OPTIMISED_L3";
    reserveUnitCount?: number;
    randomSeed?: number;
    failedUnitId?: string;
    secondaryIgnitionRow?: number;
    secondaryIgnitionCol?: number;
    autoAdvanceToTick?: number;
  }) =>
    reqJson<WindShiftMissionState>("/v1/missions/wind-shift/start", {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),
  getWindShiftMissionState: (missionId: string) =>
    reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/state`),
  advanceWindShiftMission: (missionId: string, targetTick: number) =>
    reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/advance`, {
      method: "POST",
      body: JSON.stringify({ targetTick }),
    }),
  disruptWindShiftMission: (
    missionId: string,
    payload?: {
      directionDeltaDeg?: number;
      speedMultiplier?: number;
      failedUnitId?: string;
      secondaryIgnitionRow?: number;
      secondaryIgnitionCol?: number;
    },
  ) =>
    reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/disrupt`, {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    }),
  replanWindShiftMission: (missionId: string) =>
    reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/replan`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  updateMissionEnvironment: (
    missionId: string,
    payload: {
      windSpeedMps?: number;
      windFromDeg?: number;
      windShiftPerHourDeg?: number;
      temperatureC?: number;
      relativeHumidityPct?: number;
      precipitationMmPerHr?: number;
      note?: string;
    },
  ) =>
    reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/environment`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getWindShiftEvaluation: (missionId: string) =>
    reqJson<WindShiftEvaluationMetrics>(`/v1/missions/${encodeURIComponent(missionId)}/evaluation`),
  getWindShiftComparison: (missionId: string, recompute = false) =>
    reqJson<WindShiftComparisonResult>(
      `/v1/missions/${encodeURIComponent(missionId)}/comparison${recompute ? "?recompute=true" : ""}`,
    ),
  stepRun: (runId: string) =>
    reqJson<{ run: RunSummaryItem; snapshot: TickSnapshot; checkpointCreated: boolean }>(
      `/v1/runs/${encodeURIComponent(runId)}/step`,
      { method: "POST", body: JSON.stringify({}) },
    ),
  pauseRun: (runId: string) =>
    reqJson<RunSummaryItem>(`/v1/runs/${encodeURIComponent(runId)}/pause`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  resumeRun: (runId: string) =>
    reqJson<RunSummaryItem>(`/v1/runs/${encodeURIComponent(runId)}/resume`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
  getAgentTasks: () => reqJson<{ items: AgentTaskRecord[] }>("/v1/agents/tasks"),
  getEvents: () => reqJson<{ items: DomainEvent[] }>("/v1/events"),
  getProviders: () => reqJson<ProvidersPayload>("/v1/providers"),
  getLiveStatus: () => reqJson<LiveGatewayStatusPayload>("/v1/live/status"),
  createLiveToken: (payload: {
    runId?: string | null;
    datasetId?: string | null;
    view?: string | null;
    section?: string | null;
    voice?: string;
  }) =>
    reqJson<LiveEphemeralTokenPayload>("/v1/live/token", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  executeLiveTool: (payload: {
    id?: string;
    name: string;
    args?: Record<string, unknown>;
    runId?: string | null;
    datasetId?: string | null;
    view?: string | null;
    section?: string | null;
  }) =>
    reqJson<LiveToolResultPayload>("/v1/live/tool", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getAdaptionStatus: () => reqJson<AdaptionStatusPayload>("/v1/adaption/status"),
  prepareAdaptionDataset: () =>
    reqJson<Record<string, unknown>>("/v1/adaption/datasets/prepare", { method: "POST" }),
  getAuditLogs: () => reqJson<{ items: AuditLogEntry[] }>("/v1/system/audit"),
  getTelemetry: () => reqJson<TelemetryPayload>("/v1/system/telemetry"),
  askAnalyst: (runId: string, question: string) =>
    reqJson<AnalystReport>("/v1/alex/analyst", {
      method: "POST",
      body: JSON.stringify({ runId, question }),
    }),
  getAlexSystemContext: (params?: {
    runId?: string | null;
    datasetId?: string | null;
    view?: string | null;
    section?: string | null;
  }) => {
    const q = new URLSearchParams();
    if (params?.runId) q.set("runId", params.runId);
    if (params?.datasetId) q.set("datasetId", params.datasetId);
    if (params?.view) q.set("view", params.view);
    if (params?.section) q.set("section", params.section);
    const qs = q.toString();
    return reqJson<Record<string, unknown>>(`/v1/alex/system-context${qs ? `?${qs}` : ""}`);
  },
  sendAlexCommand: (
    message: string,
    activeRunId: string | null,
    context?: {
      activeDatasetId?: string | null;
      currentView?: string | null;
      currentSection?: string | null;
      tourStep?: number | null;
    },
  ) =>
    reqJson<{
      replyText: string;
      toolInvoked: string | null;
      providerUsed: string;
      evidenceRefs: string[];
      suggestedView?: string;
      suggestedSection?: string;
      sectionTitle?: string;
      headingMatch?: string;
      tourStep?: number | null;
      controlActions?: import("../core/alexControl").AlexControlAction[];
    }>("/v1/alex/command", {
      method: "POST",
      body: JSON.stringify({
        message,
        activeRunId,
        ...(context?.activeDatasetId ? { activeDatasetId: context.activeDatasetId } : {}),
        ...(context?.currentView ? { currentView: context.currentView } : {}),
        ...(context?.currentSection ? { currentSection: context.currentSection } : {}),
        ...(typeof context?.tourStep === "number" ? { tourStep: context.tourStep } : {}),
      }),
    }),
};
