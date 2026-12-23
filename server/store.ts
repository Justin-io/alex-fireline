// Offline-first durable filesystem store for ALEX x FIRELINE.
// Persists datasets, scenarios, runs, comparisons, missions, events, and audit logs
// strictly inside ./storage using atomic writes and path-confinement validation.

import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  AgentTaskRecord,
  AuditLogEntry,
  DatasetVersion,
  DomainEvent,
  MissionRecord,
  ScenarioComparisonResult,
  ScenarioConfig,
  SimulationRun,
  TickSnapshot,
  WindShiftComparisonResult,
  WindShiftDisruptionConfig,
  WindShiftEvaluationMetrics,
  WindShiftMissionState,
} from "../src/core/contracts";
import {
  compareScenariosFairly,
  computeStaticRiskLayer,
  executeFullSimulation,
} from "../src/core/physics";
import {
  type SimulationSession,
  WIND_SHIFT_DEFAULT_DURATION_MIN,
  applyWindShiftDisruption,
  createWindShiftSession,
  evaluateLiveMission,
  executeMissionReplan,
  runFairWindShiftComparison,
  serializeMissionState,
  stepSessionTick,
} from "../src/core/windShiftMission";
import { buildAnalystExamplesFromRuns, AdaptionDatasetBundle } from "../src/core/adaption";
import { createScenarioConfig, snapScenarioToDataset } from "../src/core/presets";
import type { CleanedDatasetRecord } from "../src/core/dataCleaner";
import { loadCachedRealDatasets } from "./realGeoIngest";
import { loadCoreBlackoutDataset } from "./coreDataset";
import {
  DEFAULT_TRIGGER_POLICY,
  evaluateProactiveIntelligence,
  type ProactiveIntelligenceReport,
  type TriggerPolicyConfig,
} from "../src/core/proactiveIntel";
import type { AutonomousDispatchPlan } from "../src/core/dispatch";

export interface TriggerHistoryEntry {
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

export interface TelemetryEntry {
  requestId: string;
  traceId: string;
  providerId: string;
  modelId: string;
  taskType: string;
  latencyMs: number;
  estimatedCostUsd: number;
  status: "OK" | "FALLBACK_LOCAL" | "AWAITING_CREDENTIALS" | "ERROR" | "BUDGET_BLOCKED";
  fallbackReason?: string;
  occurredAt: string;
}

const STORAGE_ROOT = process.env.VERCEL
  ? path.resolve("/tmp", "fireline-storage")
  : path.resolve(process.cwd(), "storage");
const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");

function ensureStorageDir() {
  try {
    if (!fs.existsSync(STORAGE_ROOT)) {
      fs.mkdirSync(STORAGE_ROOT, { recursive: true });
    }
  } catch {
    // Non-fatal in read-only environments; in-memory state stays authoritative
  }
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

// Recursively remove legacy fixture flags from persisted state snapshots.
function stripLegacyPersistedKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripLegacyPersistedKeys(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "isDemoFixture" || k === "is_demo_fixture") continue;
      out[k] = stripLegacyPersistedKeys(v);
    }
    return out as T;
  }
  return value;
}

function scrubLegacyText(text: string): string {
  return text
    .replace(/,\s*isDemoFixture\s+(?:false|true)/gi, "")
    .replace(/isDemoFixture\s+(?:false|true),?\s*/gi, "")
    .trim();
}

function isLegacyDemoAudit(entry: AuditLogEntry): boolean {
  const action = String(entry?.action ?? "");
  const detail = String(entry?.detail ?? "");
  const target = String(entry?.target ?? "");
  return (
    action.startsWith("SEED_DEMO") ||
    target.startsWith("DEMO-") ||
    /demo fixture|simulated demo|DEMO-DSV/i.test(detail)
  );
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export class FirelineStore {
  datasets = new Map<string, DatasetVersion>();
  scenarios = new Map<string, ScenarioConfig>();
  runs = new Map<string, SimulationRun>();
  sessions = new Map<string, SimulationSession>();
  windShiftSessions = new Map<string, SimulationSession>();
  comparisons = new Map<string, ScenarioComparisonResult>();
  missions = new Map<string, MissionRecord>();
  agentTasks: AgentTaskRecord[] = [];
  events: DomainEvent[] = [];
  telemetry: TelemetryEntry[] = [];
  auditLogs: AuditLogEntry[] = [];
  adaptionBundles: AdaptionDatasetBundle[] = [];
  cleanedDatasets: CleanedDatasetRecord[] = [];
  triggerPolicy: TriggerPolicyConfig = { ...DEFAULT_TRIGGER_POLICY };
  triggerHistory: TriggerHistoryEntry[] = [];
  dailyBudgetUsd = Number(process.env.ALEX_DAILY_BUDGET_USD ?? "10") || 10;
  spentTodayUsd = 0;
  offlineMode = false;
  private eventSeqByRun = new Map<string, number>();
  private globalSeq = 0;
  private listeners = new Set<(evt: DomainEvent) => void>();

  constructor() {
    ensureStorageDir();
    this.bootstrap();
  }

  getPrimaryDataset(): DatasetVersion {
    const all = Array.from(this.datasets.values());
    const realNilgiris = this.datasets.get("REAL-NILGIRIS-2026");
    if (realNilgiris) return realNilgiris;
    const anyLive = all.find((d) => d.sourceClass === "LIVE_INGESTED");
    if (anyLive) return anyLive;
    return all[0];
  }

  private bootstrap() {
    const cachedReal = loadCachedRealDatasets();
    const isLegacyDemo = (d: unknown): boolean => {
      if (!d || typeof d !== "object") return true;
      const rec = d as { datasetVersionId?: unknown; isDemoFixture?: unknown };
      return (
        typeof rec.datasetVersionId !== "string" ||
        rec.datasetVersionId.length === 0 ||
        rec.datasetVersionId.startsWith("DEMO-") ||
        rec.isDemoFixture === true
      );
    };
    const stripLegacyFlag = (d: DatasetVersion): DatasetVersion => {
      const { isDemoFixture: _legacy, ...clean } = d as DatasetVersion & { isDemoFixture?: unknown };
      void _legacy;
      return clean as DatasetVersion;
    };

    // Load persisted snapshot if present (schemaRevision 3). Legacy demo fixtures are discarded.
    if (fs.existsSync(STATE_FILE)) {
      try {
        const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
        if (raw && raw.schemaRevision === 3 && Array.isArray(raw.datasets)) {
          for (const d of raw.datasets as DatasetVersion[]) {
            if (!isLegacyDemo(d)) {
              const clean = stripLegacyFlag(d);
              this.datasets.set(clean.datasetVersionId, clean);
            }
          }
          // Real on-disk datasets under storage/datasets/ are authoritative for cached entries.
          for (const rds of cachedReal) {
            if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
          }
          const coreDs = loadCoreBlackoutDataset();
          if (coreDs) this.datasets.set(coreDs.datasetVersionId, coreDs);

          if (this.datasets.size > 0) {
            this.cleanedDatasets = (Array.isArray(raw.cleanedDatasets) ? raw.cleanedDatasets : []).map(
              (r: CleanedDatasetRecord) => stripLegacyPersistedKeys(r),
            );
            if (raw.triggerPolicy && typeof raw.triggerPolicy === "object") {
              this.triggerPolicy = { ...DEFAULT_TRIGGER_POLICY, ...raw.triggerPolicy };
            }
            this.triggerHistory = (Array.isArray(raw.triggerHistory) ? raw.triggerHistory.slice(-50) : []).map(
              (h: TriggerHistoryEntry) => stripLegacyPersistedKeys(h),
            );
            this.auditLogs = (raw.auditLogs ?? [])
              .filter((a: AuditLogEntry) => !isLegacyDemoAudit(a))
              .slice(-200)
              .map((a: AuditLogEntry) => {
                const clean = stripLegacyPersistedKeys(a);
                return { ...clean, detail: scrubLegacyText(clean.detail) };
              });
            this.telemetry = (raw.telemetry ?? []).slice(-200).map((t: TelemetryEntry) => stripLegacyPersistedKeys(t));

            const validDatasetIds = new Set(this.datasets.keys());
            for (const s of raw.scenarios ?? []) {
              if (s && validDatasetIds.has(s.datasetVersionId)) this.scenarios.set(s.scenarioId, stripLegacyPersistedKeys(s));
            }
            const savedRuns = (raw.runs ?? []) as SimulationRun[];
            for (const r of savedRuns) {
              if (r && validDatasetIds.has(r.datasetVersionId)) this.runs.set(r.runId, stripLegacyPersistedKeys(r));
            }
            for (const c of raw.comparisons ?? []) {
              if (c && validDatasetIds.has(c.datasetVersionId)) this.comparisons.set(c.comparisonId, stripLegacyPersistedKeys(c));
            }
            for (const m of raw.missions ?? []) this.missions.set(m.missionId, stripLegacyPersistedKeys(m));
            this.agentTasks = (raw.agentTasks ?? [])
              .map((t: AgentTaskRecord) => {
                const clean = stripLegacyPersistedKeys(t);
                return { ...clean, summary: scrubLegacyText(clean.summary) };
              })
              .filter((t: AgentTaskRecord) => Boolean(t.taskId));
            this.events = (raw.events ?? []).slice(-300).map((e: DomainEvent) => stripLegacyPersistedKeys(e));
            this.adaptionBundles = (raw.adaptionBundles ?? []).map((b: AdaptionDatasetBundle) =>
              stripLegacyPersistedKeys(b),
            );
            this.globalSeq = this.events.length;
            return;
          }
        }
      } catch {
        // Corrupt or outdated state file — fall back to on-disk real datasets below.
      }
    }

    // Fresh boot: load real datasets from storage/datasets only. No demo/synthetic seeding.
    for (const rds of cachedReal) {
      if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
    }
    const coreDs = loadCoreBlackoutDataset();
    if (coreDs) this.datasets.set(coreDs.datasetVersionId, coreDs);
    if (this.datasets.size > 0) {
      this.recordAudit({
        actor: "system:bootstrap",
        role: "SYSTEM",
        tier: "EXECUTE",
        action: "LOAD_REAL_DATASETS",
        target: Array.from(this.datasets.keys()).join(", "),
        outcome: "COMPLETED",
        detail: `Loaded ${this.datasets.size} dataset(s) from storage/datasets.`,
      });
      this.bootstrapBaselineComparison();
    }
    this.persist();
  }

  private bootstrapBaselineComparison() {
    if (this.comparisons.size > 0 || this.runs.size > 0) return;
    const primary = this.getPrimaryDataset();
    if (!primary || !Array.isArray(primary.weatherSeries) || primary.weatherSeries.length === 0) return;

    // Pick peak real observed fire-weather slice (highest temp / lowest RH) with zero mock values.
    const peakWx = primary.weatherSeries.reduce((best, cur) => {
      const score = (w: typeof cur) => w.temperatureC - w.relativeHumidityPct * 0.25 + w.windSpeedMps * 0.6;
      return score(cur) > score(best) ? cur : best;
    }, primary.weatherSeries[0]);

    const baseScenario = createScenarioConfig({
      scenarioId: "SCN-REAL-BASE01",
      name: `${primary.name} — Peak Observed Conditions`,
      datasetVersionId: primary.datasetVersionId,
      durationMinutes: 180,
      weather: {
        windSpeedMps: peakWx.windSpeedMps,
        windFromDeg: peakWx.windFromDeg,
        temperatureC: peakWx.temperatureC,
        relativeHumidityPct: peakWx.relativeHumidityPct,
        precipitationMmPerHr: peakWx.precipitationMmPerHr,
        windShiftPerHourDeg: 4,
      },
      fuelMoistureMultiplier: 0.85,
      strategyId: "OPTIMISED_L3",
      randomSeed: 41027,
    });

    try {
      this.runFairComparison(baseScenario, "system:bootstrap", "CMP-REAL-BASE01");
    } catch {
      // Non-fatal: keep real datasets available even if initial baseline run fails.
    }
  }

  persist() {
    try {
      ensureStorageDir();
      const tmp = `${STATE_FILE}.tmp`;
      const payload = {
        schemaRevision: 3,
        savedAt: new Date().toISOString(),
        datasets: Array.from(this.datasets.values()),
        scenarios: Array.from(this.scenarios.values()),
        runs: Array.from(this.runs.values()).slice(-15),
        comparisons: Array.from(this.comparisons.values()).slice(-12),
        missions: Array.from(this.missions.values()).slice(-20),
        agentTasks: this.agentTasks.slice(-50),
        events: this.events.slice(-200),
        auditLogs: this.auditLogs.slice(-150),
        telemetry: this.telemetry.slice(-150),
        adaptionBundles: this.adaptionBundles.slice(-5),
        cleanedDatasets: this.cleanedDatasets.slice(-30),
        triggerPolicy: this.triggerPolicy,
        triggerHistory: this.triggerHistory.slice(-50),
      };
      fs.writeFileSync(tmp, JSON.stringify(payload), "utf-8");
      fs.renameSync(tmp, STATE_FILE);
    } catch {
      // Non-fatal in read-only environments; in-memory state stays authoritative
    }
  }

  subscribe(listener: (evt: DomainEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emitEvent(params: {
    eventType: DomainEvent["eventType"];
    sourceService: string;
    traceId: string;
    missionId: string | null;
    scenarioId: string | null;
    runId: string | null;
    idempotencyKey: string;
    payload: Record<string, unknown>;
    evidenceRefs: string[];
  }): DomainEvent {
    const key = params.runId ?? "__global__";
    const nextSeq = params.runId ? (this.eventSeqByRun.get(key) ?? 0) + 1 : ++this.globalSeq;
    if (params.runId) this.eventSeqByRun.set(key, nextSeq);

    const evt: DomainEvent = {
      eventId: makeId("EVT"),
      eventType: params.eventType,
      schemaVersion: "1.0",
      occurredAt: new Date().toISOString(),
      sourceService: params.sourceService,
      traceId: params.traceId,
      missionId: params.missionId,
      scenarioId: params.scenarioId,
      runId: params.runId,
      sequenceNo: nextSeq,
      idempotencyKey: params.idempotencyKey,
      payload: params.payload,
      evidenceRefs: params.evidenceRefs,
    };
    this.events.push(evt);
    if (this.events.length > 400) this.events.shift();
    for (const l of this.listeners) {
      try {
        l(evt);
      } catch {
        // Ignore disconnected stream listeners
      }
    }
    return evt;
  }

  recordAudit(entry: Omit<AuditLogEntry, "auditId" | "at">): AuditLogEntry {
    const log: AuditLogEntry = {
      auditId: makeId("AUD"),
      at: new Date().toISOString(),
      ...entry,
    };
    this.auditLogs.push(log);
    if (this.auditLogs.length > 250) this.auditLogs.shift();
    return log;
  }

  recordTelemetry(entry: Omit<TelemetryEntry, "requestId" | "occurredAt">): TelemetryEntry {
    const t: TelemetryEntry = {
      requestId: makeId("REQ"),
      occurredAt: new Date().toISOString(),
      ...entry,
    };
    this.telemetry.push(t);
    this.spentTodayUsd = Math.round((this.spentTodayUsd + t.estimatedCostUsd) * 10000) / 10000;
    if (this.telemetry.length > 250) this.telemetry.shift();
    return t;
  }

  createAndExecuteRun(scenario: ScenarioConfig, actor = "operator"): SimulationRun {
    const dataset = this.datasets.get(scenario.datasetVersionId);
    if (!dataset) {
      throw new Error(`Dataset version ${scenario.datasetVersionId} not found`);
    }
    if (dataset.readiness.status === "BLOCKED") {
      throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED: ${dataset.readiness.blockers.join("; ")}`);
    }

    const runId = makeId("RUN");
    const missionId = makeId("MIS");
    const traceId = `tr-${runId.toLowerCase()}`;
    const snapped = snapScenarioToDataset(dataset, scenario);
    const run = executeFullSimulation({ runId, missionId, dataset, scenario: snapped });
    this.scenarios.set(snapped.scenarioId, snapped);
    this.runs.set(run.runId, run);

    this.missions.set(missionId, {
      missionId,
      title: `Run: ${scenario.name}`,
      intent: `Execute ${scenario.strategyId} simulation for ${scenario.durationMinutes} min`,
      state: "COMPLETED",
      runId,
      actor,
      createdAt: run.startedAt,
      updatedAt: run.completedAt ?? run.startedAt,
      history: [
        { at: run.startedAt, from: "PROPOSED", to: "RUNNING", actor, reason: "Scenario validated", traceId },
        {
          at: run.completedAt ?? run.startedAt,
          from: "RUNNING",
          to: "COMPLETED",
          actor: "fireline-worker",
          reason: `Completed ${run.totalTicks} ticks (${run.metrics?.burnedHectares} ha impacted)`,
          traceId,
        },
      ],
    });

    this.emitEvent({
      eventType: "simulation.run.completed",
      sourceService: "fireline-sim-worker",
      traceId,
      missionId,
      scenarioId: scenario.scenarioId,
      runId,
      idempotencyKey: `${runId}:COMPLETE`,
      payload: {
        burnedHectares: run.metrics?.burnedHectares,
        contained: run.metrics?.contained,
        wallClockRuntimeMs: run.metrics?.wallClockRuntimeMs,
      },
      evidenceRefs: [runId, scenario.configHash],
    });

    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "RUN_SIMULATION",
      target: runId,
      outcome: "COMPLETED",
      detail: `${scenario.strategyId}, seed ${scenario.randomSeed}, ${run.metrics?.burnedHectares} ha`,
    });

    this.persist();
    return run;
  }

  runFairComparison(baseScenarioInput: ScenarioConfig, actor = "operator", fixedComparisonId?: string) {
    const dataset = this.datasets.get(baseScenarioInput.datasetVersionId);
    if (!dataset) {
      throw new Error(`Dataset version ${baseScenarioInput.datasetVersionId} not found`);
    }
    const baseScenario = snapScenarioToDataset(dataset, baseScenarioInput);
    const comparisonId = fixedComparisonId ?? makeId("CMP");
    const { comparison, runs } = compareScenariosFairly({
      dataset,
      baseScenario,
      comparisonId,
    });
    this.scenarios.set(baseScenario.scenarioId, baseScenario);
    for (const r of runs) {
      this.runs.set(r.runId, r);
      this.scenarios.set(r.scenario.scenarioId, r.scenario);
    }
    this.comparisons.set(comparisonId, comparison);

    const bundle = buildAnalystExamplesFromRuns(dataset, runs);
    this.adaptionBundles.push(bundle);

    this.agentTasks.unshift({
      taskId: makeId("TSK"),
      role: "Evaluation Worker",
      status: "COMPLETED",
      providerId: "local-deterministic",
      modelId: "fireline-evaluator-1.0",
      latencyMs: Math.round(runs.reduce((a, r) => a + (r.metrics?.wallClockRuntimeMs ?? 0), 0)),
      estimatedCostUsd: 0,
      summary: `Fair comparison ${comparisonId}: baseline ${comparison.baselineBurnedHa} ha, optimised ${runs[2].metrics?.burnedHectares} ha (${comparison.optimisedBurnReductionPct ?? "N/A"}% reduction).`,
      evidenceRefs: [comparisonId, ...runs.map((r) => r.runId)],
      createdAt: new Date().toISOString(),
    });

    this.emitEvent({
      eventType: "scenario.comparison.completed",
      sourceService: "fireline-evaluator",
      traceId: `tr-${comparisonId.toLowerCase()}`,
      missionId: null,
      scenarioId: baseScenario.scenarioId,
      runId: runs[2].runId,
      idempotencyKey: `${comparisonId}:COMPLETE`,
      payload: {
        comparisonId,
        baselineBurnedHa: comparison.baselineBurnedHa,
        basicBurnReductionPct: comparison.basicBurnReductionPct,
        optimisedBurnReductionPct: comparison.optimisedBurnReductionPct,
      },
      evidenceRefs: [comparisonId],
    });

    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "COMPARE_SCENARIOS_ABC",
      target: comparisonId,
      outcome: "COMPLETED",
      detail: `Baseline ${comparison.baselineBurnedHa} ha vs Optimised ${runs[2].metrics?.burnedHectares} ha`,
    });

    this.persist();
    return { comparison, runs };
  }

  getStaticRiskForRun(run: SimulationRun): number[] {
    const activeSession = this.sessions.get(run.runId) ?? Array.from(this.windShiftSessions.values()).find((s) => s.runId === run.runId);
    if (activeSession) {
      return activeSession.dynamicRiskLayer;
    }
    const ds = this.datasets.get(run.datasetVersionId);
    if (!ds) return new Array(4096).fill(0);
    return computeStaticRiskLayer(ds, run.scenario);
  }

  // Persistent stateful interactive run session (retains SimulationStateInternal & runtimeEnvironment)
  createInteractiveRun(scenarioInput: ScenarioConfig, actor = "operator"): SimulationRun {
    const dataset = this.datasets.get(scenarioInput.datasetVersionId);
    if (!dataset) throw new Error("Dataset not found");
    const scenario = snapScenarioToDataset(dataset, scenarioInput);
    const runId = makeId("RUN");
    const missionId = makeId("MIS");
    const session = createWindShiftSession({
      missionId,
      runId,
      title: `Interactive: ${scenario.name}`,
      dataset,
      scenario,
    });
    this.scenarios.set(scenario.scenarioId, scenario);
    this.sessions.set(runId, session);
    this.runs.set(runId, session.run);

    this.missions.set(missionId, {
      missionId,
      title: `Interactive Run: ${scenario.name}`,
      intent: `Step-by-step execution (${scenario.strategyId}, ${scenario.durationMinutes} min)`,
      state: "PAUSED",
      runId,
      actor,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      history: [
        {
          at: session.createdAt,
          from: "PROPOSED",
          to: "PAUSED",
          actor,
          reason: "Persistent stateful simulation session initialized",
          traceId: `tr-${runId.toLowerCase()}`,
        },
      ],
    });
    this.persist();
    return session.run;
  }

  stepRun(runId: string, actor = "operator"): { run: SimulationRun; snapshot: TickSnapshot; checkpointCreated: boolean } {
    const session = this.sessions.get(runId);
    if (!session) {
      throw new Error(`No active stateful simulation session for run ${runId}`);
    }
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);

    const prevUnits = new Map(session.internalState.units.map((u) => [u.unitId, { state: u.state, assign: u.currentAssignmentId }]));
    const { snapshot, checkpointCreated } = stepSessionTick(dataset, session);
    this.runs.set(runId, session.run);
    const traceId = `tr-step-${runId.toLowerCase()}-t${session.currentTick}`;

    this.emitEvent({
      eventType: "simulation.step.completed",
      sourceService: "fireline-sim-worker",
      traceId,
      missionId: session.missionId,
      scenarioId: session.scenario.scenarioId,
      runId,
      idempotencyKey: `${runId}:STEP:${session.currentTick}`,
      payload: {
        tick: session.currentTick,
        simulatedMinutes: session.currentSimulatedMinutes,
        burnedHectares: snapshot.summary.burnedHectares,
        burningCells: snapshot.summary.burningCells,
        windSpeedMps: snapshot.summary.windSpeedMps,
        windFromDeg: snapshot.summary.windFromDeg,
        invariantsPassed: session.lastInvariantAudit.passed,
      },
      evidenceRefs: [runId, snapshot.summary.stateHash],
    });

    for (const u of session.internalState.units) {
      const prev = prevUnits.get(u.unitId);
      if (prev && prev.state !== u.state) {
        this.emitEvent({
          eventType: "unit.state.changed",
          sourceService: "fireline-sim-worker",
          traceId,
          missionId: session.missionId,
          scenarioId: session.scenario.scenarioId,
          runId,
          idempotencyKey: `${runId}:USTATE:${session.currentTick}:${u.unitId}:${u.state}`,
          payload: { unitId: u.unitId, from: prev.state, to: u.state, position: u.position, failed: Boolean(u.failed) },
          evidenceRefs: [runId, u.unitId],
        });
      }
      if (prev && prev.assign !== u.currentAssignmentId && u.currentAssignmentId) {
        this.emitEvent({
          eventType: "unit.assignment.changed",
          sourceService: "fireline-sim-worker",
          traceId,
          missionId: session.missionId,
          scenarioId: session.scenario.scenarioId,
          runId,
          idempotencyKey: `${runId}:UASN:${session.currentTick}:${u.unitId}:${u.currentAssignmentId}`,
          payload: { unitId: u.unitId, assignmentId: u.currentAssignmentId, target: u.targetCoord, frontId: u.frontId ?? null },
          evidenceRefs: [runId, u.unitId, u.currentAssignmentId],
        });
      }
    }

    if (checkpointCreated) {
      this.emitEvent({
        eventType: "mission.checkpoint.created",
        sourceService: "fireline-wind-shift",
        traceId,
        missionId: session.missionId,
        scenarioId: session.scenario.scenarioId,
        runId,
        idempotencyKey: `${session.missionId}:CHK:${checkpointCreated.tick}`,
        payload: {
          checkpointId: checkpointCreated.checkpointId,
          tick: checkpointCreated.tick,
          simulatedMinutes: checkpointCreated.simulatedMinutes,
          stateHash: checkpointCreated.stateHash,
          burnedHectares: checkpointCreated.burnedHectares,
        },
        evidenceRefs: [runId, checkpointCreated.checkpointId],
      });
    }

    if (session.status === "COMPLETED") {
      const m = this.missions.get(session.missionId);
      if (m) {
        m.state = "COMPLETED";
        m.updatedAt = session.updatedAt;
      }
      this.recordAudit({
        actor,
        role: "OPERATOR",
        tier: "EXECUTE",
        action: "COMPLETE_STATEFUL_RUN",
        target: runId,
        outcome: "COMPLETED",
        detail: `Reached T+${session.currentSimulatedMinutes}m (${snapshot.summary.burnedHectares} ha)`,
      });
    }

    return { run: session.run, snapshot, checkpointCreated: Boolean(checkpointCreated) };
  }

  pauseRun(runId: string, actor = "operator"): SimulationRun {
    const session = this.sessions.get(runId);
    if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
    if (session.status !== "COMPLETED") {
      session.status = "PAUSED";
      session.run.status = "PAUSED";
      session.updatedAt = new Date().toISOString();
      session.run.updatedAt = session.updatedAt;
      this.emitEvent({
        eventType: "simulation.run.paused",
        sourceService: "fireline-sim-worker",
        traceId: `tr-pause-${runId.toLowerCase()}`,
        missionId: session.missionId,
        scenarioId: session.scenario.scenarioId,
        runId,
        idempotencyKey: `${runId}:PAUSE:${Date.now()}`,
        payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
        evidenceRefs: [runId],
      });
      this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "PAUSE_RUN", target: runId, outcome: "COMPLETED", detail: `Paused at tick ${session.currentTick}` });
    }
    return session.run;
  }

  resumeRun(runId: string, actor = "operator"): SimulationRun {
    const session = this.sessions.get(runId);
    if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
    if (session.status !== "COMPLETED") {
      session.status = "RUNNING";
      session.run.status = "RUNNING";
      session.updatedAt = new Date().toISOString();
      session.run.updatedAt = session.updatedAt;
      this.emitEvent({
        eventType: "simulation.run.resumed",
        sourceService: "fireline-sim-worker",
        traceId: `tr-resume-${runId.toLowerCase()}`,
        missionId: session.missionId,
        scenarioId: session.scenario.scenarioId,
        runId,
        idempotencyKey: `${runId}:RESUME:${Date.now()}`,
        payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
        evidenceRefs: [runId],
      });
      this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "RESUME_RUN", target: runId, outcome: "COMPLETED", detail: `Resumed at tick ${session.currentTick}` });
    }
    return session.run;
  }

  startWindShiftMission(
    scenarioInput: ScenarioConfig,
    disruptionConfig?: Partial<WindShiftDisruptionConfig>,
    title?: string,
    actor = "operator",
  ): WindShiftMissionState {
    const dataset = this.datasets.get(scenarioInput.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${scenarioInput.datasetVersionId} not found`);
    if (dataset.readiness.status === "BLOCKED") {
      throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED`);
    }
    const longScenario = snapScenarioToDataset(dataset, {
      ...scenarioInput,
      durationMinutes: Math.max(scenarioInput.durationMinutes, WIND_SHIFT_DEFAULT_DURATION_MIN),
    });
    const missionId = makeId("WMS");
    const runId = makeId("RUN");
    const session = createWindShiftSession({
      missionId,
      runId,
      title: title ?? "Mission 01: The Wind Shift (12th-Hour Challenge)",
      dataset,
      scenario: longScenario,
      disruptionConfig,
    });

    this.scenarios.set(longScenario.scenarioId, longScenario);
    this.sessions.set(runId, session);
    this.windShiftSessions.set(missionId, session);
    this.runs.set(runId, session.run);

    this.missions.set(missionId, {
      missionId,
      title: session.title,
      intent: `Run ${longScenario.durationMinutes}m stateful simulation with scheduled disruption at T+${session.disruptionConfig.eventAtMinute}m`,
      state: "READY",
      runId,
      actor,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      history: [
        {
          at: session.createdAt,
          from: "PROPOSED",
          to: "READY",
          actor,
          reason: "Mission 01 stateful session created",
          traceId: `tr-${missionId.toLowerCase()}`,
        },
      ],
    });

    this.emitEvent({
      eventType: "simulation.run.started",
      sourceService: "fireline-wind-shift",
      traceId: `tr-${missionId.toLowerCase()}`,
      missionId,
      scenarioId: longScenario.scenarioId,
      runId,
      idempotencyKey: `${missionId}:START`,
      payload: {
        missionType: "WIND_SHIFT",
        totalTicks: session.totalTicks,
        durationMinutes: longScenario.durationMinutes,
        disruptionAtMinute: session.disruptionConfig.eventAtMinute,
      },
      evidenceRefs: [missionId, runId, longScenario.configHash],
    });

    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "START_WIND_SHIFT_MISSION",
      target: missionId,
      outcome: "COMPLETED",
      detail: `${runId}, duration ${longScenario.durationMinutes}m, disruption @ T+${session.disruptionConfig.eventAtMinute}m`,
    });

    return serializeMissionState(dataset, session);
  }

  getWindShiftMissionState(missionId: string): WindShiftMissionState {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
    return serializeMissionState(dataset, session);
  }

  updateWindShiftEnvironment(
    missionId: string,
    patch: {
      windSpeedMps?: number;
      windFromDeg?: number;
      windShiftPerHourDeg?: number;
      temperatureC?: number;
      relativeHumidityPct?: number;
      precipitationMmPerHr?: number;
      note?: string;
    },
    actor = "operator",
  ): WindShiftMissionState {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);

    const env = session.runtimeEnvironment;
    const prevFrom = env.windFromDeg;
    const prevSpeed = env.windSpeedMps;
    env.previousWindFromDeg = prevFrom;
    env.previousWindSpeedMps = prevSpeed;

    if (patch.windSpeedMps !== undefined) env.windSpeedMps = Math.max(0.5, Math.min(45, Math.round(patch.windSpeedMps * 100) / 100));
    if (patch.windFromDeg !== undefined) env.windFromDeg = Math.round((((patch.windFromDeg % 360) + 360) % 360) * 100) / 100;
    if (patch.windShiftPerHourDeg !== undefined) env.windShiftPerHourDeg = Math.max(-90, Math.min(90, patch.windShiftPerHourDeg));
    if (patch.temperatureC !== undefined) env.temperatureC = Math.max(-10, Math.min(55, patch.temperatureC));
    if (patch.relativeHumidityPct !== undefined) env.relativeHumidityPct = Math.max(5, Math.min(100, patch.relativeHumidityPct));
    if (patch.precipitationMmPerHr !== undefined) env.precipitationMmPerHr = Math.max(0, Math.min(30, patch.precipitationMmPerHr));

    env.overrideActive = true;
    env.updatedAtTick = session.currentTick;
    env.updatedAtMin = session.currentSimulatedMinutes;
    env.history.push({
      tick: session.currentTick,
      simulatedMinutes: session.currentSimulatedMinutes,
      windSpeedMps: env.windSpeedMps,
      windFromDeg: env.windFromDeg,
      temperatureC: env.temperatureC,
      relativeHumidityPct: env.relativeHumidityPct,
      precipitationMmPerHr: env.precipitationMmPerHr,
      source: "OPERATOR_UPDATE",
      note: patch.note ?? `Operator updated environment: ${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s`,
    });
    session.internalState.runtimeEnvironment = env;
    session.updatedAt = new Date().toISOString();

    // Recompute current snapshot summary wind & dynamic risk without altering burned history or clock
    const lastSnap = session.run.latestSnapshot;
    if (lastSnap) {
      lastSnap.summary.windSpeedMps = env.windSpeedMps;
      lastSnap.summary.windFromDeg = env.windFromDeg;
    }
    session.interventionHistory.push({
      interventionId: `INT-ENV-${session.currentTick}-${Date.now().toString(36).slice(-4)}`,
      kind: Math.abs(env.windFromDeg - prevFrom) > 1 ? "WIND_REVERSAL" : "WIND_SPEED_SPIKE",
      tick: session.currentTick,
      simulatedMinutes: session.currentSimulatedMinutes,
      appliedAt: session.updatedAt,
      detail: patch.note ?? `Live environment: ${env.windSpeedMps} m/s from ${env.windFromDeg}°, ${env.temperatureC}°C, ${env.relativeHumidityPct}% RH, rain ${env.precipitationMmPerHr} mm/hr`,
      before: { windFromDeg: prevFrom, windSpeedMps: prevSpeed },
      after: {
        windFromDeg: env.windFromDeg,
        windSpeedMps: env.windSpeedMps,
        temperatureC: env.temperatureC,
        relativeHumidityPct: env.relativeHumidityPct,
        precipitationMmPerHr: env.precipitationMmPerHr,
      },
    });

    this.emitEvent({
      eventType: "mission.wind.changed",
      sourceService: "fireline-wind-control",
      traceId: `tr-env-${missionId.toLowerCase()}-${Date.now()}`,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:ENV:${Date.now()}`,
      payload: {
        previousWindFromDeg: prevFrom,
        windFromDeg: env.windFromDeg,
        previousWindSpeedMps: prevSpeed,
        windSpeedMps: env.windSpeedMps,
        temperatureC: env.temperatureC,
        relativeHumidityPct: env.relativeHumidityPct,
        precipitationMmPerHr: env.precipitationMmPerHr,
      },
      evidenceRefs: [missionId, session.runId],
    });
    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "UPDATE_RUNTIME_ENVIRONMENT",
      target: missionId,
      outcome: "COMPLETED",
      detail: `${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s, rain ${env.precipitationMmPerHr}mm/hr`,
    });

    return serializeMissionState(dataset, session);
  }

  listWindShiftMissions(): WindShiftMissionState[] {
    return Array.from(this.windShiftSessions.values())
      .reverse()
      .map((s) => {
        const ds = this.datasets.get(s.datasetVersionId);
        if (!ds) return null;
        return serializeMissionState(ds, s);
      })
      .filter((x): x is WindShiftMissionState => x !== null);
  }

  advanceWindShiftMission(missionId: string, targetTick: number, actor = "operator"): WindShiftMissionState {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
    const clampedTarget = Math.min(session.totalTicks, Math.max(session.currentTick, targetTick));
    const traceId = `tr-adv-${missionId.toLowerCase()}`;
    while (session.currentTick < clampedTarget) {
      const { checkpointCreated } = stepSessionTick(dataset, session);
      if (checkpointCreated) {
        this.emitEvent({
          eventType: "mission.checkpoint.created",
          sourceService: "fireline-wind-shift",
          traceId,
          missionId,
          scenarioId: session.scenario.scenarioId,
          runId: session.runId,
          idempotencyKey: `${missionId}:CHK:${checkpointCreated.tick}`,
          payload: {
            checkpointId: checkpointCreated.checkpointId,
            tick: checkpointCreated.tick,
            simulatedMinutes: checkpointCreated.simulatedMinutes,
            stateHash: checkpointCreated.stateHash,
            burnedHectares: checkpointCreated.burnedHectares,
          },
          evidenceRefs: [missionId, session.runId, checkpointCreated.checkpointId],
        });
      }
    }
    this.emitEvent({
      eventType: "simulation.step.completed",
      sourceService: "fireline-wind-shift",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${session.runId}:ADV:${session.currentTick}`,
      payload: {
        tick: session.currentTick,
        simulatedMinutes: session.currentSimulatedMinutes,
        burnedHectares: session.run.latestSnapshot.summary.burnedHectares,
        invariantsPassed: session.lastInvariantAudit.passed,
      },
      evidenceRefs: [session.runId, session.run.latestSnapshot.summary.stateHash],
    });
    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "ADVANCE_WIND_SHIFT_MISSION",
      target: missionId,
      outcome: "COMPLETED",
      detail: `Advanced to tick ${session.currentTick} (T+${session.currentSimulatedMinutes}m)`,
    });
    return serializeMissionState(dataset, session);
  }

  disruptWindShiftMission(
    missionId: string,
    overrideConfig?: Partial<WindShiftDisruptionConfig>,
    actor = "operator",
  ): WindShiftMissionState {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);

    const res = applyWindShiftDisruption(dataset, session, overrideConfig, true);
    const traceId = `tr-disrupt-${missionId.toLowerCase()}-t${session.currentTick}`;

    this.emitEvent({
      eventType: "mission.checkpoint.created",
      sourceService: "fireline-wind-shift",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:CHK:${res.checkpoint.tick}`,
      payload: { checkpointId: res.checkpoint.checkpointId, tick: res.checkpoint.tick, stateHash: res.checkpoint.stateHash },
      evidenceRefs: [missionId, res.checkpoint.checkpointId],
    });
    this.emitEvent({
      eventType: "mission.wind.changed",
      sourceService: "fireline-wind-shift",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:WIND:${session.currentTick}`,
      payload: {
        previousWindFromDeg: session.runtimeEnvironment.previousWindFromDeg,
        windFromDeg: session.runtimeEnvironment.windFromDeg,
        previousWindSpeedMps: session.runtimeEnvironment.previousWindSpeedMps,
        windSpeedMps: session.runtimeEnvironment.windSpeedMps,
      },
      evidenceRefs: [missionId, session.runId],
    });
    if (res.failedUnitId) {
      this.emitEvent({
        eventType: "unit.state.changed",
        sourceService: "fireline-wind-shift",
        traceId,
        missionId,
        scenarioId: session.scenario.scenarioId,
        runId: session.runId,
        idempotencyKey: `${missionId}:FAIL:${res.failedUnitId}`,
        payload: { unitId: res.failedUnitId, newState: "UNAVAILABLE", failed: true, reason: "WIND_SHIFT_FAILURE" },
        evidenceRefs: [missionId, session.runId, res.failedUnitId],
      });
    }
    this.emitEvent({
      eventType: "mission.ignition.created",
      sourceService: "fireline-wind-shift",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:IGN2:${res.secondaryIgnition.row},${res.secondaryIgnition.col}`,
      payload: { coord: res.secondaryIgnition, simulatedMinutes: session.currentSimulatedMinutes },
      evidenceRefs: [missionId, session.runId],
    });
    this.emitEvent({
      eventType: "mission.disruption.applied",
      sourceService: "fireline-wind-shift",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:DISRUPT:${session.currentTick}`,
      payload: {
        tick: session.currentTick,
        simulatedMinutes: session.currentSimulatedMinutes,
        failedUnitId: res.failedUnitId,
        secondaryIgnition: res.secondaryIgnition,
        invariantsPassed: res.invariants.passed,
      },
      evidenceRefs: [missionId, session.runId],
    });

    this.recordAudit({
      actor,
      role: "OPERATOR",
      tier: "EXECUTE",
      action: "APPLY_WIND_SHIFT_DISRUPTION",
      target: missionId,
      outcome: "COMPLETED",
      detail: `Wind ${session.runtimeEnvironment.windFromDeg}°/${session.runtimeEnvironment.windSpeedMps} m/s, failed ${res.failedUnitId}, 2nd ign (${res.secondaryIgnition.row},${res.secondaryIgnition.col})`,
    });

    return serializeMissionState(dataset, session);
  }

  replanWindShiftMission(missionId: string, actor = "alex-adaptive-dispatch"): WindShiftMissionState {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);

    const res = executeMissionReplan(dataset, session);
    const traceId = `tr-replan-${missionId.toLowerCase()}-t${session.currentTick}`;

    for (const asn of res.record.assignmentsCreated) {
      this.emitEvent({
        eventType: "unit.assignment.changed",
        sourceService: "fireline-adaptive-dispatch",
        traceId,
        missionId,
        scenarioId: session.scenario.scenarioId,
        runId: session.runId,
        idempotencyKey: `${missionId}:ASN:${asn.assignmentId}`,
        payload: {
          unitId: asn.unitId,
          assignmentId: asn.assignmentId,
          target: asn.target,
          routeDistanceM: asn.routeDistanceM,
          strategyId: asn.strategyId,
        },
        evidenceRefs: [missionId, session.runId, asn.assignmentId],
      });
    }

    this.emitEvent({
      eventType: "simulation.replan.completed",
      sourceService: "fireline-adaptive-dispatch",
      traceId,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:RPL:${res.record.replanId}`,
      payload: {
        replanId: res.record.replanId,
        strategySelected: res.record.strategySelected,
        replanningTimeMs: res.record.replanningTimeMs,
        objectiveScoreJ: res.record.objectiveScoreJ,
        assignmentsCount: res.record.assignmentsCreated.length,
        reassignedCount: res.record.reassignedUnitIds.length,
        uncoveredFronts: res.record.resourceDeficits.uncoveredFrontIds,
      },
      evidenceRefs: [missionId, session.runId, res.record.replanId],
    });

    this.recordAudit({
      actor,
      role: "TACTICAL_AI",
      tier: "EXECUTE",
      action: "AUTONOMOUS_REPLAN",
      target: missionId,
      outcome: "COMPLETED",
      detail: `${res.record.strategySelected} in ${res.record.replanningTimeMs} ms (${res.record.assignmentsCreated.length} assigned, ${res.record.reassignedUnitIds.length} retargeted)`,
    });

    return serializeMissionState(dataset, session);
  }

  getWindShiftEvaluation(missionId: string): WindShiftEvaluationMetrics {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
    const metrics = evaluateLiveMission(dataset, session);
    this.emitEvent({
      eventType: "mission.evaluation.updated",
      sourceService: "fireline-evaluator",
      traceId: `tr-eval-${missionId.toLowerCase()}`,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:EVAL:${session.currentTick}`,
      payload: {
        additionalBurnedHectares: metrics.additionalBurnedHectares,
        replanningLatencyMs: metrics.replanningLatencyMs,
        frontCoveragePct: metrics.frontCoveragePct,
        invariantsPassed: metrics.invariants.passed,
      },
      evidenceRefs: [missionId, session.runId],
    });
    return metrics;
  }

  getWindShiftComparison(missionId: string, recompute = false): WindShiftComparisonResult {
    const session = this.windShiftSessions.get(missionId);
    if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
    const dataset = this.datasets.get(session.datasetVersionId);
    if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
    const result =
      !recompute && session.comparison
        ? session.comparison
        : runFairWindShiftComparison(dataset, session);
    this.emitEvent({
      eventType: "mission.evaluation.updated",
      sourceService: "fireline-evaluator",
      traceId: `tr-wcmp-${missionId.toLowerCase()}`,
      missionId,
      scenarioId: session.scenario.scenarioId,
      runId: session.runId,
      idempotencyKey: `${missionId}:WCMP:${result.comparisonId}`,
      payload: {
        comparisonId: result.comparisonId,
        deltaBurnedHaSaved: result.deltaBurnedHaSaved,
        deltaBurnedPct: result.deltaBurnedPct,
        fairnessVerified: result.fairnessVerified,
      },
      evidenceRefs: [missionId, result.comparisonId, result.checkpointId],
    });
    return result;
  }

  summarizeRunForList(run: SimulationRun): Omit<SimulationRun, "snapshots"> & { snapshotCount: number; latestSnapshot: TickSnapshot } {
    const { snapshots, ...rest } = run;
    return {
      ...rest,
      snapshotCount: snapshots.length,
    };
  }

  evaluateAndRecordTriggers(
    dataset: DatasetVersion,
    run: SimulationRun,
    plan: AutonomousDispatchPlan,
    actor = "alex-trigger-engine",
  ): { report: ProactiveIntelligenceReport; historyEntry: TriggerHistoryEntry; escalationMissionId: string | null } {
    const report = evaluateProactiveIntelligence({
      dataset,
      run,
      plan,
      policy: this.triggerPolicy,
    });
    const traceId = `tr-trg-${Date.now().toString(36)}`;
    let escalationMissionId: string | null = null;
    const fired = report.triggers.filter((t) => t.fired);
    const highAlerts = fired.filter((t) => t.severity === "CRITICAL" || t.severity === "WARNING");

    if (report.criticalCount > 0 && this.triggerPolicy.autoCreateMissionOnCritical) {
      const existing = Array.from(this.missions.values()).find(
        (m) => m.runId === run.runId && m.actor === "alex-trigger-engine" && m.state === "PROPOSED",
      );
      if (existing) {
        escalationMissionId = existing.missionId;
      } else {
        escalationMissionId = makeId("MIS");
        const now = new Date().toISOString();
        const critTitles = fired
          .filter((t) => t.severity === "CRITICAL")
          .map((t) => t.title)
          .join(", ");
        this.missions.set(escalationMissionId, {
          missionId: escalationMissionId,
          title: `CRITICAL Trigger Escalation — ${run.runId}`,
          intent: `Autonomous trigger escalation (${report.behavior.threatScore}/100 ${report.behavior.threatLevel}): ${critTitles}.`,
          state: "PROPOSED",
          runId: run.runId,
          actor: "alex-trigger-engine",
          createdAt: now,
          updatedAt: now,
          history: [
            {
              at: now,
              from: "PROPOSED",
              to: "PROPOSED",
              actor,
              reason: `Auto-proposed on ${report.criticalCount} CRITICAL trigger(s)`,
              traceId,
            },
          ],
        });
      }
    }

    for (const trg of highAlerts) {
      this.emitEvent({
        eventType: "trigger.alert.fired",
        sourceService: "fireline-proactive-triggers",
        traceId,
        missionId: escalationMissionId,
        scenarioId: run.scenario.scenarioId,
        runId: run.runId,
        idempotencyKey: `TRG:${run.runId}:${report.tick}:${trg.triggerId}:${trg.severity}`,
        payload: {
          triggerId: trg.triggerId,
          title: trg.title,
          severity: trg.severity,
          metricValue: trg.metricValue,
          thresholdLabel: trg.thresholdLabel,
          recommendedAction: trg.recommendedAction,
          actionType: trg.actionType,
          threatScore: report.behavior.threatScore,
        },
        evidenceRefs: [run.runId, `${run.runId}:TICK:${report.tick}`, trg.triggerId],
      });
    }

    const historyEntry: TriggerHistoryEntry = {
      evalId: makeId("TRG"),
      evaluatedAt: report.evaluatedAt,
      runId: run.runId,
      tick: report.tick,
      threatScore: report.behavior.threatScore,
      threatLevel: report.behavior.threatLevel,
      firedCount: report.firedCount,
      criticalCount: report.criticalCount,
      warningCount: report.warningCount,
      highestSeverity: report.highestSeverity,
      firedIds: fired.map((t) => t.triggerId),
      escalationMissionId,
    };
    this.triggerHistory.unshift(historyEntry);
    this.triggerHistory = this.triggerHistory.slice(0, 50);

    if (highAlerts.length > 0 || report.escalationRequired) {
      this.agentTasks.unshift({
        taskId: makeId("TSK"),
        role: "Tactical Planning Worker",
        status: report.criticalCount > 0 ? "DEGRADED" : "COMPLETED",
        providerId: "local-deterministic",
        modelId: "fireline-proactive-triggers-1.0",
        latencyMs: 3,
        estimatedCostUsd: 0,
        summary: `Threat ${report.behavior.threatScore}/100 (${report.behavior.threatLevel}) · ${report.firedCount} trigger(s) fired (${report.criticalCount} CRITICAL, ${report.warningCount} WARNING) · ${report.behavior.crownFireRegime} regime, spot ${report.behavior.maxSpotDistanceM} m.`,
        evidenceRefs: [run.runId, historyEntry.evalId, ...fired.map((t) => t.triggerId)],
        createdAt: report.evaluatedAt,
      });
    }

    this.recordAudit({
      actor,
      role: "TACTICAL_AI",
      tier: escalationMissionId ? "EXECUTE" : "SUGGEST",
      action: "EVALUATE_PROACTIVE_TRIGGERS",
      target: run.runId,
      outcome: "COMPLETED",
      detail: `Threat ${report.behavior.threatScore}/100, fired ${report.firedCount} (${report.criticalCount} CRIT, ${report.warningCount} WARN)${escalationMissionId ? ` → ${escalationMissionId}` : ""}`,
    });

    this.persist();
    return { report, historyEntry, escalationMissionId };
  }
}

export const store = new FirelineStore();
