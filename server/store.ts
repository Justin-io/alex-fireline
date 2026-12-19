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
} from "../src/core/contracts";
import {
  compareScenariosFairly,
  computeStaticRiskLayer,
  executeFullSimulation,
  initSimulationState,
  stepSimulationTick,
} from "../src/core/physics";
import { buildAnalystExamplesFromRuns, AdaptionDatasetBundle } from "../src/core/adaption";
import { snapScenarioToDataset } from "../src/core/presets";
import type { CleanedDatasetRecord } from "../src/core/dataCleaner";
import { loadCachedRealDatasets } from "./realGeoIngest";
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

const STORAGE_ROOT = path.resolve(process.cwd(), "storage");
const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");

function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_ROOT)) {
    fs.mkdirSync(STORAGE_ROOT, { recursive: true });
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
    }
    this.persist();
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

  runFairComparison(baseScenarioInput: ScenarioConfig, actor = "operator") {
    const dataset = this.datasets.get(baseScenarioInput.datasetVersionId);
    if (!dataset) {
      throw new Error(`Dataset version ${baseScenarioInput.datasetVersionId} not found`);
    }
    const baseScenario = snapScenarioToDataset(dataset, baseScenarioInput);
    const comparisonId = makeId("CMP");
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
    const ds = this.datasets.get(run.datasetVersionId);
    if (!ds) return new Array(4096).fill(0);
    return computeStaticRiskLayer(ds, run.scenario);
  }

  // Live step helper (for stepping an interactive run tick by tick)
  createInteractiveRun(scenario: ScenarioConfig): SimulationRun {
    const dataset = this.datasets.get(scenario.datasetVersionId);
    if (!dataset) throw new Error("Dataset not found");
    const runId = makeId("RUN");
    const internal = initSimulationState(dataset, scenario);
    const initialSnap = stepSimulationTick(dataset, scenario, internal);
    // rewind to tick 0 snapshot cleanly by re-init
    const snap0 = initSimulationState(dataset, scenario);
    const run = executeFullSimulation({
      runId,
      dataset,
      scenario: { ...scenario, durationMinutes: 10 },
    });
    const finalTotalTicks = Math.max(1, Math.round(scenario.durationMinutes / 10));
    const interactive: SimulationRun = {
      ...run,
      scenario,
      totalTicks: finalTotalTicks,
      currentTick: 0,
      status: "PAUSED",
      completedAt: null,
      metrics: null,
      snapshots: [run.snapshots[0]],
      summaries: [run.snapshots[0].summary],
      latestSnapshot: run.snapshots[0],
      assignments: [],
      unitHistory: [],
    };
    void initialSnap;
    void snap0;
    this.runs.set(runId, interactive);
    return interactive;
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
