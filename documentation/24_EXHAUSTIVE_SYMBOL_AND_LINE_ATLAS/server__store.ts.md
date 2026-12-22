# Line-by-Line Atlas: `server/store.ts`

- **File**: [`server/store.ts`](../../server/store.ts)
- **Total Lines**: `1308`
- **Imports**: `12` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `7` · **Constants**: `3`



## Imports
- `L5–L5`: `import crypto from "crypto";`
- `L6–L6`: `import fs from "fs";`
- `L7–L7`: `import path from "path";`
- `L8–L22`: `import {   AgentTaskRecord,   AuditLogEntry,   DatasetVersion,   DomainEvent,   MissionRecord,   ScenarioComparisonResult,   ScenarioConfig,   Si`
- `L23–L27`: `import {   compareScenariosFairly,   computeStaticRiskLayer,   executeFullSimulation, } from "../src/core/physics";`
- `L28–L38`: `import {   type SimulationSession,   WIND_SHIFT_DEFAULT_DURATION_MIN,   applyWindShiftDisruption,   createWindShiftSession,   evaluateLiveMission`
- `L39–L39`: `import { buildAnalystExamplesFromRuns, AdaptionDatasetBundle } from "../src/core/adaption";`
- `L40–L40`: `import { snapScenarioToDataset } from "../src/core/presets";`
- `L41–L41`: `import type { CleanedDatasetRecord } from "../src/core/dataCleaner";`
- `L42–L42`: `import { loadCachedRealDatasets } from "./realGeoIngest";`
- `L43–L48`: `import {   DEFAULT_TRIGGER_POLICY,   evaluateProactiveIntelligence,   type ProactiveIntelligenceReport,   type TriggerPolicyConfig, } from "../sr`
- `L49–L49`: `import type { AutonomousDispatchPlan } from "../src/core/dispatch";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L79–L79` | `STORAGE_ROOT` | `const STORAGE_ROOT = path.resolve(process.cwd(), "storage");` |
| `L80–L80` | `STATE_FILE` | `const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");` |
| `L1307–L1307` | `export store` | `export const store = new FirelineStore();` |

## Types, Interfaces & Enums
### export interface `TriggerHistoryEntry` (`L51–L64`)
- **Body (12 lines)**: `evalId: string;`, `evaluatedAt: string;`, `runId: string;`, `tick: number;`, `threatScore: number;`, `threatLevel: string;`, `firedCount: number;`, `criticalCount: number;`, `warningCount: number;`, `highestSeverity: string;`, `firedIds: string[];`, `escalationMissionId: string \| null;`

### export interface `TelemetryEntry` (`L66–L77`)
- **Body (10 lines)**: `requestId: string;`, `traceId: string;`, `providerId: string;`, `modelId: string;`, `taskType: string;`, `latencyMs: number;`, `estimatedCostUsd: number;`, `status: "OK" \| "FALLBACK_LOCAL" \| "AWAITING_CREDENTIALS" \`, `fallbackReason?: string;`, `occurredAt: string;`

## Function, Class & Component Breakdown
### function `ensureStorageDir` (`L82–L86`, 5 lines)
```ts
function ensureStorageDir()
```
- **Calls**: `existsSync`, `mkdirSync`

### export function `sha256Hex` (`L88–L90`, 3 lines)
```ts
export function sha256Hex(input: string): string
```
- **Calls**: `createHash`, `digest`, `update`

### function `stripLegacyPersistedKeys` (`L93–L106`, 14 lines)
```ts
function stripLegacyPersistedKeys<T>(value: T): T
```
- **Comment**: Recursively remove legacy fixture flags from persisted state snapshots.
- **Calls**: `entries`, `isArray`, `map`, `stripLegacyPersistedKeys`

### function `scrubLegacyText` (`L108–L113`, 6 lines)
```ts
function scrubLegacyText(text: string): string
```
- **Calls**: `replace`, `trim`

### function `isLegacyDemoAudit` (`L115–L124`, 10 lines)
```ts
function isLegacyDemoAudit(entry: AuditLogEntry): boolean
```
- **Calls**: `startsWith`, `test`

### function `makeId` (`L126–L128`, 3 lines)
```ts
function makeId(prefix: string): string
```
- **Calls**: `randomBytes`, `toString`, `toUpperCase`

### export class `FirelineStore` (`L130–L1305`, 1176 lines)


## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Offline-first durable filesystem store for ALEX x FIRELINE.
   2 | // Persists datasets, scenarios, runs, comparisons, missions, events, and audit logs
   3 | // strictly inside ./storage using atomic writes and path-confinement validation.
   4 | 
   5 | import crypto from "crypto";
   6 | import fs from "fs";
   7 | import path from "path";
   8 | import {
   9 |   AgentTaskRecord,
  10 |   AuditLogEntry,
  11 |   DatasetVersion,
  12 |   DomainEvent,
  13 |   MissionRecord,
  14 |   ScenarioComparisonResult,
  15 |   ScenarioConfig,
  16 |   SimulationRun,
  17 |   TickSnapshot,
  18 |   WindShiftComparisonResult,
  19 |   WindShiftDisruptionConfig,
  20 |   WindShiftEvaluationMetrics,
  21 |   WindShiftMissionState,
  22 | } from "../src/core/contracts";
  23 | import {
  24 |   compareScenariosFairly,
  25 |   computeStaticRiskLayer,
  26 |   executeFullSimulation,
  27 | } from "../src/core/physics";
  28 | import {
  29 |   type SimulationSession,
  30 |   WIND_SHIFT_DEFAULT_DURATION_MIN,
  31 |   applyWindShiftDisruption,
  32 |   createWindShiftSession,
  33 |   evaluateLiveMission,
  34 |   executeMissionReplan,
  35 |   runFairWindShiftComparison,
  36 |   serializeMissionState,
  37 |   stepSessionTick,
  38 | } from "../src/core/windShiftMission";
  39 | import { buildAnalystExamplesFromRuns, AdaptionDatasetBundle } from "../src/core/adaption";
  40 | import { snapScenarioToDataset } from "../src/core/presets";
  41 | import type { CleanedDatasetRecord } from "../src/core/dataCleaner";
  42 | import { loadCachedRealDatasets } from "./realGeoIngest";
  43 | import {
  44 |   DEFAULT_TRIGGER_POLICY,
  45 |   evaluateProactiveIntelligence,
  46 |   type ProactiveIntelligenceReport,
  47 |   type TriggerPolicyConfig,
  48 | } from "../src/core/proactiveIntel";
  49 | import type { AutonomousDispatchPlan } from "../src/core/dispatch";
  50 | 
  51 | export interface TriggerHistoryEntry {
  52 |   evalId: string;
  53 |   evaluatedAt: string;
  54 |   runId: string;
  55 |   tick: number;
  56 |   threatScore: number;
  57 |   threatLevel: string;
  58 |   firedCount: number;
  59 |   criticalCount: number;
  60 |   warningCount: number;
  61 |   highestSeverity: string;
  62 |   firedIds: string[];
  63 |   escalationMissionId: string | null;
  64 | }
  65 | 
  66 | export interface TelemetryEntry {
  67 |   requestId: string;
  68 |   traceId: string;
  69 |   providerId: string;
  70 |   modelId: string;
  71 |   taskType: string;
  72 |   latencyMs: number;
  73 |   estimatedCostUsd: number;
  74 |   status: "OK" | "FALLBACK_LOCAL" | "AWAITING_CREDENTIALS" | "ERROR" | "BUDGET_BLOCKED";
  75 |   fallbackReason?: string;
  76 |   occurredAt: string;
  77 | }
  78 | 
  79 | const STORAGE_ROOT = path.resolve(process.cwd(), "storage");
  80 | const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");
  81 | 
  82 | function ensureStorageDir() {
  83 |   if (!fs.existsSync(STORAGE_ROOT)) {
  84 |     fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  85 |   }
  86 | }
  87 | 
  88 | export function sha256Hex(input: string): string {
  89 |   return crypto.createHash("sha256").update(input).digest("hex");
  90 | }
  91 | 
  92 | // Recursively remove legacy fixture flags from persisted state snapshots.
  93 | function stripLegacyPersistedKeys<T>(value: T): T {
  94 |   if (Array.isArray(value)) {
  95 |     return value.map((v) => stripLegacyPersistedKeys(v)) as unknown as T;
  96 |   }
  97 |   if (value && typeof value === "object") {
  98 |     const out: Record<string, unknown> = {};
  99 |     for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
 100 |       if (k === "isDemoFixture" || k === "is_demo_fixture") continue;
 101 |       out[k] = stripLegacyPersistedKeys(v);
 102 |     }
 103 |     return out as T;
 104 |   }
 105 |   return value;
 106 | }
 107 | 
 108 | function scrubLegacyText(text: string): string {
 109 |   return text
 110 |     .replace(/,\s*isDemoFixture\s+(?:false|true)/gi, "")
 111 |     .replace(/isDemoFixture\s+(?:false|true),?\s*/gi, "")
 112 |     .trim();
 113 | }
 114 | 
 115 | function isLegacyDemoAudit(entry: AuditLogEntry): boolean {
 116 |   const action = String(entry?.action ?? "");
 117 |   const detail = String(entry?.detail ?? "");
 118 |   const target = String(entry?.target ?? "");
 119 |   return (
 120 |     action.startsWith("SEED_DEMO") ||
 121 |     target.startsWith("DEMO-") ||
 122 |     /demo fixture|simulated demo|DEMO-DSV/i.test(detail)
 123 |   );
 124 | }
 125 | 
 126 | function makeId(prefix: string): string {
 127 |   return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
 128 | }
 129 | 
 130 | export class FirelineStore {
 131 |   datasets = new Map<string, DatasetVersion>();
 132 |   scenarios = new Map<string, ScenarioConfig>();
 133 |   runs = new Map<string, SimulationRun>();
 134 |   sessions = new Map<string, SimulationSession>();
 135 |   windShiftSessions = new Map<string, SimulationSession>();
 136 |   comparisons = new Map<string, ScenarioComparisonResult>();
 137 |   missions = new Map<string, MissionRecord>();
 138 |   agentTasks: AgentTaskRecord[] = [];
 139 |   events: DomainEvent[] = [];
 140 |   telemetry: TelemetryEntry[] = [];
 141 |   auditLogs: AuditLogEntry[] = [];
 142 |   adaptionBundles: AdaptionDatasetBundle[] = [];
 143 |   cleanedDatasets: CleanedDatasetRecord[] = [];
 144 |   triggerPolicy: TriggerPolicyConfig = { ...DEFAULT_TRIGGER_POLICY };
 145 |   triggerHistory: TriggerHistoryEntry[] = [];
 146 |   dailyBudgetUsd = Number(process.env.ALEX_DAILY_BUDGET_USD ?? "10") || 10;
 147 |   spentTodayUsd = 0;
 148 |   offlineMode = false;
 149 |   private eventSeqByRun = new Map<string, number>();
 150 |   private globalSeq = 0;
 151 |   private listeners = new Set<(evt: DomainEvent) => void>();
 152 | 
 153 |   constructor() {
 154 |     ensureStorageDir();
 155 |     this.bootstrap();
 156 |   }
 157 | 
 158 |   getPrimaryDataset(): DatasetVersion {
 159 |     const all = Array.from(this.datasets.values());
 160 |     const realNilgiris = this.datasets.get("REAL-NILGIRIS-2026");
 161 |     if (realNilgiris) return realNilgiris;
 162 |     const anyLive = all.find((d) => d.sourceClass === "LIVE_INGESTED");
 163 |     if (anyLive) return anyLive;
 164 |     return all[0];
 165 |   }
 166 | 
 167 |   private bootstrap() {
 168 |     const cachedReal = loadCachedRealDatasets();
 169 |     const isLegacyDemo = (d: unknown): boolean => {
 170 |       if (!d || typeof d !== "object") return true;
 171 |       const rec = d as { datasetVersionId?: unknown; isDemoFixture?: unknown };
 172 |       return (
 173 |         typeof rec.datasetVersionId !== "string" ||
 174 |         rec.datasetVersionId.length === 0 ||
 175 |         rec.datasetVersionId.startsWith("DEMO-") ||
 176 |         rec.isDemoFixture === true
 177 |       );
 178 |     };
 179 |     const stripLegacyFlag = (d: DatasetVersion): DatasetVersion => {
 180 |       const { isDemoFixture: _legacy, ...clean } = d as DatasetVersion & { isDemoFixture?: unknown };
 181 |       void _legacy;
 182 |       return clean as DatasetVersion;
 183 |     };
 184 | 
 185 |     // Load persisted snapshot if present (schemaRevision 3). Legacy demo fixtures are discarded.
 186 |     if (fs.existsSync(STATE_FILE)) {
 187 |       try {
 188 |         const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
 189 |         if (raw && raw.schemaRevision === 3 && Array.isArray(raw.datasets)) {
 190 |           for (const d of raw.datasets as DatasetVersion[]) {
 191 |             if (!isLegacyDemo(d)) {
 192 |               const clean = stripLegacyFlag(d);
 193 |               this.datasets.set(clean.datasetVersionId, clean);
 194 |             }
 195 |           }
 196 |           // Real on-disk datasets under storage/datasets/ are authoritative for cached entries.
 197 |           for (const rds of cachedReal) {
 198 |             if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
 199 |           }
 200 | 
 201 |           if (this.datasets.size > 0) {
 202 |             this.cleanedDatasets = (Array.isArray(raw.cleanedDatasets) ? raw.cleanedDatasets : []).map(
 203 |               (r: CleanedDatasetRecord) => stripLegacyPersistedKeys(r),
 204 |             );
 205 |             if (raw.triggerPolicy && typeof raw.triggerPolicy === "object") {
 206 |               this.triggerPolicy = { ...DEFAULT_TRIGGER_POLICY, ...raw.triggerPolicy };
 207 |             }
 208 |             this.triggerHistory = (Array.isArray(raw.triggerHistory) ? raw.triggerHistory.slice(-50) : []).map(
 209 |               (h: TriggerHistoryEntry) => stripLegacyPersistedKeys(h),
 210 |             );
 211 |             this.auditLogs = (raw.auditLogs ?? [])
 212 |               .filter((a: AuditLogEntry) => !isLegacyDemoAudit(a))
 213 |               .slice(-200)
 214 |               .map((a: AuditLogEntry) => {
 215 |                 const clean = stripLegacyPersistedKeys(a);
 216 |                 return { ...clean, detail: scrubLegacyText(clean.detail) };
 217 |               });
 218 |             this.telemetry = (raw.telemetry ?? []).slice(-200).map((t: TelemetryEntry) => stripLegacyPersistedKeys(t));
 219 | 
 220 |             const validDatasetIds = new Set(this.datasets.keys());
 221 |             for (const s of raw.scenarios ?? []) {
 222 |               if (s && validDatasetIds.has(s.datasetVersionId)) this.scenarios.set(s.scenarioId, stripLegacyPersistedKeys(s));
 223 |             }
 224 |             const savedRuns = (raw.runs ?? []) as SimulationRun[];
 225 |             for (const r of savedRuns) {
 226 |               if (r && validDatasetIds.has(r.datasetVersionId)) this.runs.set(r.runId, stripLegacyPersistedKeys(r));
 227 |             }
 228 |             for (const c of raw.comparisons ?? []) {
 229 |               if (c && validDatasetIds.has(c.datasetVersionId)) this.comparisons.set(c.comparisonId, stripLegacyPersistedKeys(c));
 230 |             }
 231 |             for (const m of raw.missions ?? []) this.missions.set(m.missionId, stripLegacyPersistedKeys(m));
 232 |             this.agentTasks = (raw.agentTasks ?? [])
 233 |               .map((t: AgentTaskRecord) => {
 234 |                 const clean = stripLegacyPersistedKeys(t);
 235 |                 return { ...clean, summary: scrubLegacyText(clean.summary) };
 236 |               })
 237 |               .filter((t: AgentTaskRecord) => Boolean(t.taskId));
 238 |             this.events = (raw.events ?? []).slice(-300).map((e: DomainEvent) => stripLegacyPersistedKeys(e));
 239 |             this.adaptionBundles = (raw.adaptionBundles ?? []).map((b: AdaptionDatasetBundle) =>
 240 |               stripLegacyPersistedKeys(b),
 241 |             );
 242 |             this.globalSeq = this.events.length;
 243 |             return;
 244 |           }
 245 |         }
 246 |       } catch {
 247 |         // Corrupt or outdated state file — fall back to on-disk real datasets below.
 248 |       }
 249 |     }
 250 | 
 251 |     // Fresh boot: load real datasets from storage/datasets only. No demo/synthetic seeding.
 252 |     for (const rds of cachedReal) {
 253 |       if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
 254 |     }
 255 |     if (this.datasets.size > 0) {
 256 |       this.recordAudit({
 257 |         actor: "system:bootstrap",
 258 |         role: "SYSTEM",
 259 |         tier: "EXECUTE",
 260 |         action: "LOAD_REAL_DATASETS",
 261 |         target: Array.from(this.datasets.keys()).join(", "),
 262 |         outcome: "COMPLETED",
 263 |         detail: `Loaded ${this.datasets.size} dataset(s) from storage/datasets.`,
 264 |       });
 265 |     }
 266 |     this.persist();
 267 |   }
 268 | 
 269 |   persist() {
 270 |     try {
 271 |       ensureStorageDir();
 272 |       const tmp = `${STATE_FILE}.tmp`;
 273 |       const payload = {
 274 |         schemaRevision: 3,
 275 |         savedAt: new Date().toISOString(),
 276 |         datasets: Array.from(this.datasets.values()),
 277 |         scenarios: Array.from(this.scenarios.values()),
 278 |         runs: Array.from(this.runs.values()).slice(-15),
 279 |         comparisons: Array.from(this.comparisons.values()).slice(-12),
 280 |         missions: Array.from(this.missions.values()).slice(-20),
 281 |         agentTasks: this.agentTasks.slice(-50),
 282 |         events: this.events.slice(-200),
 283 |         auditLogs: this.auditLogs.slice(-150),
 284 |         telemetry: this.telemetry.slice(-150),
 285 |         adaptionBundles: this.adaptionBundles.slice(-5),
 286 |         cleanedDatasets: this.cleanedDatasets.slice(-30),
 287 |         triggerPolicy: this.triggerPolicy,
 288 |         triggerHistory: this.triggerHistory.slice(-50),
 289 |       };
 290 |       fs.writeFileSync(tmp, JSON.stringify(payload), "utf-8");
 291 |       fs.renameSync(tmp, STATE_FILE);
 292 |     } catch {
 293 |       // Non-fatal in read-only environments; in-memory state stays authoritative
 294 |     }
 295 |   }
 296 | 
 297 |   subscribe(listener: (evt: DomainEvent) => void): () => void {
 298 |     this.listeners.add(listener);
 299 |     return () => this.listeners.delete(listener);
 300 |   }
 301 | 
 302 |   emitEvent(params: {
 303 |     eventType: DomainEvent["eventType"];
 304 |     sourceService: string;
 305 |     traceId: string;
 306 |     missionId: string | null;
 307 |     scenarioId: string | null;
 308 |     runId: string | null;
 309 |     idempotencyKey: string;
 310 |     payload: Record<string, unknown>;
 311 |     evidenceRefs: string[];
 312 |   }): DomainEvent {
 313 |     const key = params.runId ?? "__global__";
 314 |     const nextSeq = params.runId ? (this.eventSeqByRun.get(key) ?? 0) + 1 : ++this.globalSeq;
 315 |     if (params.runId) this.eventSeqByRun.set(key, nextSeq);
 316 | 
 317 |     const evt: DomainEvent = {
 318 |       eventId: makeId("EVT"),
 319 |       eventType: params.eventType,
 320 |       schemaVersion: "1.0",
 321 |       occurredAt: new Date().toISOString(),
 322 |       sourceService: params.sourceService,
 323 |       traceId: params.traceId,
 324 |       missionId: params.missionId,
 325 |       scenarioId: params.scenarioId,
 326 |       runId: params.runId,
 327 |       sequenceNo: nextSeq,
 328 |       idempotencyKey: params.idempotencyKey,
 329 |       payload: params.payload,
 330 |       evidenceRefs: params.evidenceRefs,
 331 |     };
 332 |     this.events.push(evt);
 333 |     if (this.events.length > 400) this.events.shift();
 334 |     for (const l of this.listeners) {
 335 |       try {
 336 |         l(evt);
 337 |       } catch {
 338 |         // Ignore disconnected stream listeners
 339 |       }
 340 |     }
 341 |     return evt;
 342 |   }
 343 | 
 344 |   recordAudit(entry: Omit<AuditLogEntry, "auditId" | "at">): AuditLogEntry {
 345 |     const log: AuditLogEntry = {
 346 |       auditId: makeId("AUD"),
 347 |       at: new Date().toISOString(),
 348 |       ...entry,
 349 |     };
 350 |     this.auditLogs.push(log);
 351 |     if (this.auditLogs.length > 250) this.auditLogs.shift();
 352 |     return log;
 353 |   }
 354 | 
 355 |   recordTelemetry(entry: Omit<TelemetryEntry, "requestId" | "occurredAt">): TelemetryEntry {
 356 |     const t: TelemetryEntry = {
 357 |       requestId: makeId("REQ"),
 358 |       occurredAt: new Date().toISOString(),
 359 |       ...entry,
 360 |     };
 361 |     this.telemetry.push(t);
 362 |     this.spentTodayUsd = Math.round((this.spentTodayUsd + t.estimatedCostUsd) * 10000) / 10000;
 363 |     if (this.telemetry.length > 250) this.telemetry.shift();
 364 |     return t;
 365 |   }
 366 | 
 367 |   createAndExecuteRun(scenario: ScenarioConfig, actor = "operator"): SimulationRun {
 368 |     const dataset = this.datasets.get(scenario.datasetVersionId);
 369 |     if (!dataset) {
 370 |       throw new Error(`Dataset version ${scenario.datasetVersionId} not found`);
 371 |     }
 372 |     if (dataset.readiness.status === "BLOCKED") {
 373 |       throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED: ${dataset.readiness.blockers.join("; ")}`);
 374 |     }
 375 | 
 376 |     const runId = makeId("RUN");
 377 |     const missionId = makeId("MIS");
 378 |     const traceId = `tr-${runId.toLowerCase()}`;
 379 |     const snapped = snapScenarioToDataset(dataset, scenario);
 380 |     const run = executeFullSimulation({ runId, missionId, dataset, scenario: snapped });
 381 |     this.scenarios.set(snapped.scenarioId, snapped);
 382 |     this.runs.set(run.runId, run);
 383 | 
 384 |     this.missions.set(missionId, {
 385 |       missionId,
 386 |       title: `Run: ${scenario.name}`,
 387 |       intent: `Execute ${scenario.strategyId} simulation for ${scenario.durationMinutes} min`,
 388 |       state: "COMPLETED",
 389 |       runId,
 390 |       actor,
 391 |       createdAt: run.startedAt,
 392 |       updatedAt: run.completedAt ?? run.startedAt,
 393 |       history: [
 394 |         { at: run.startedAt, from: "PROPOSED", to: "RUNNING", actor, reason: "Scenario validated", traceId },
 395 |         {
 396 |           at: run.completedAt ?? run.startedAt,
 397 |           from: "RUNNING",
 398 |           to: "COMPLETED",
 399 |           actor: "fireline-worker",
 400 |           reason: `Completed ${run.totalTicks} ticks (${run.metrics?.burnedHectares} ha impacted)`,
 401 |           traceId,
 402 |         },
 403 |       ],
 404 |     });
 405 | 
 406 |     this.emitEvent({
 407 |       eventType: "simulation.run.completed",
 408 |       sourceService: "fireline-sim-worker",
 409 |       traceId,
 410 |       missionId,
 411 |       scenarioId: scenario.scenarioId,
 412 |       runId,
 413 |       idempotencyKey: `${runId}:COMPLETE`,
 414 |       payload: {
 415 |         burnedHectares: run.metrics?.burnedHectares,
 416 |         contained: run.metrics?.contained,
 417 |         wallClockRuntimeMs: run.metrics?.wallClockRuntimeMs,
 418 |       },
 419 |       evidenceRefs: [runId, scenario.configHash],
 420 |     });
 421 | 
 422 |     this.recordAudit({
 423 |       actor,
 424 |       role: "OPERATOR",
 425 |       tier: "EXECUTE",
 426 |       action: "RUN_SIMULATION",
 427 |       target: runId,
 428 |       outcome: "COMPLETED",
 429 |       detail: `${scenario.strategyId}, seed ${scenario.randomSeed}, ${run.metrics?.burnedHectares} ha`,
 430 |     });
 431 | 
 432 |     this.persist();
 433 |     return run;
 434 |   }
 435 | 
 436 |   runFairComparison(baseScenarioInput: ScenarioConfig, actor = "operator") {
 437 |     const dataset = this.datasets.get(baseScenarioInput.datasetVersionId);
 438 |     if (!dataset) {
 439 |       throw new Error(`Dataset version ${baseScenarioInput.datasetVersionId} not found`);
 440 |     }
 441 |     const baseScenario = snapScenarioToDataset(dataset, baseScenarioInput);
 442 |     const comparisonId = makeId("CMP");
 443 |     const { comparison, runs } = compareScenariosFairly({
 444 |       dataset,
 445 |       baseScenario,
 446 |       comparisonId,
 447 |     });
 448 |     this.scenarios.set(baseScenario.scenarioId, baseScenario);
 449 |     for (const r of runs) {
 450 |       this.runs.set(r.runId, r);
 451 |       this.scenarios.set(r.scenario.scenarioId, r.scenario);
 452 |     }
 453 |     this.comparisons.set(comparisonId, comparison);
 454 | 
 455 |     const bundle = buildAnalystExamplesFromRuns(dataset, runs);
 456 |     this.adaptionBundles.push(bundle);
 457 | 
 458 |     this.agentTasks.unshift({
 459 |       taskId: makeId("TSK"),
 460 |       role: "Evaluation Worker",
 461 |       status: "COMPLETED",
 462 |       providerId: "local-deterministic",
 463 |       modelId: "fireline-evaluator-1.0",
 464 |       latencyMs: Math.round(runs.reduce((a, r) => a + (r.metrics?.wallClockRuntimeMs ?? 0), 0)),
 465 |       estimatedCostUsd: 0,
 466 |       summary: `Fair comparison ${comparisonId}: baseline ${comparison.baselineBurnedHa} ha, optimised ${runs[2].metrics?.burnedHectares} ha (${comparison.optimisedBurnReductionPct ?? "N/A"}% reduction).`,
 467 |       evidenceRefs: [comparisonId, ...runs.map((r) => r.runId)],
 468 |       createdAt: new Date().toISOString(),
 469 |     });
 470 | 
 471 |     this.emitEvent({
 472 |       eventType: "scenario.comparison.completed",
 473 |       sourceService: "fireline-evaluator",
 474 |       traceId: `tr-${comparisonId.toLowerCase()}`,
 475 |       missionId: null,
 476 |       scenarioId: baseScenario.scenarioId,
 477 |       runId: runs[2].runId,
 478 |       idempotencyKey: `${comparisonId}:COMPLETE`,
 479 |       payload: {
 480 |         comparisonId,
 481 |         baselineBurnedHa: comparison.baselineBurnedHa,
 482 |         basicBurnReductionPct: comparison.basicBurnReductionPct,
 483 |         optimisedBurnReductionPct: comparison.optimisedBurnReductionPct,
 484 |       },
 485 |       evidenceRefs: [comparisonId],
 486 |     });
 487 | 
 488 |     this.recordAudit({
 489 |       actor,
 490 |       role: "OPERATOR",
 491 |       tier: "EXECUTE",
 492 |       action: "COMPARE_SCENARIOS_ABC",
 493 |       target: comparisonId,
 494 |       outcome: "COMPLETED",
 495 |       detail: `Baseline ${comparison.baselineBurnedHa} ha vs Optimised ${runs[2].metrics?.burnedHectares} ha`,
 496 |     });
 497 | 
 498 |     this.persist();
 499 |     return { comparison, runs };
 500 |   }
 501 | 
 502 |   getStaticRiskForRun(run: SimulationRun): number[] {
 503 |     const activeSession = this.sessions.get(run.runId) ?? Array.from(this.windShiftSessions.values()).find((s) => s.runId === run.runId);
 504 |     if (activeSession) {
 505 |       return activeSession.dynamicRiskLayer;
 506 |     }
 507 |     const ds = this.datasets.get(run.datasetVersionId);
 508 |     if (!ds) return new Array(4096).fill(0);
 509 |     return computeStaticRiskLayer(ds, run.scenario);
 510 |   }
 511 | 
 512 |   // Persistent stateful interactive run session (retains SimulationStateInternal & runtimeEnvironment)
 513 |   createInteractiveRun(scenarioInput: ScenarioConfig, actor = "operator"): SimulationRun {
 514 |     const dataset = this.datasets.get(scenarioInput.datasetVersionId);
 515 |     if (!dataset) throw new Error("Dataset not found");
 516 |     const scenario = snapScenarioToDataset(dataset, scenarioInput);
 517 |     const runId = makeId("RUN");
 518 |     const missionId = makeId("MIS");
 519 |     const session = createWindShiftSession({
 520 |       missionId,
 521 |       runId,
 522 |       title: `Interactive: ${scenario.name}`,
 523 |       dataset,
 524 |       scenario,
 525 |     });
 526 |     this.scenarios.set(scenario.scenarioId, scenario);
 527 |     this.sessions.set(runId, session);
 528 |     this.runs.set(runId, session.run);
 529 | 
 530 |     this.missions.set(missionId, {
 531 |       missionId,
 532 |       title: `Interactive Run: ${scenario.name}`,
 533 |       intent: `Step-by-step execution (${scenario.strategyId}, ${scenario.durationMinutes} min)`,
 534 |       state: "PAUSED",
 535 |       runId,
 536 |       actor,
 537 |       createdAt: session.createdAt,
 538 |       updatedAt: session.updatedAt,
 539 |       history: [
 540 |         {
 541 |           at: session.createdAt,
 542 |           from: "PROPOSED",
 543 |           to: "PAUSED",
 544 |           actor,
 545 |           reason: "Persistent stateful simulation session initialized",
 546 |           traceId: `tr-${runId.toLowerCase()}`,
 547 |         },
 548 |       ],
 549 |     });
 550 |     this.persist();
 551 |     return session.run;
 552 |   }
 553 | 
 554 |   stepRun(runId: string, actor = "operator"): { run: SimulationRun; snapshot: TickSnapshot; checkpointCreated: boolean } {
 555 |     const session = this.sessions.get(runId);
 556 |     if (!session) {
 557 |       throw new Error(`No active stateful simulation session for run ${runId}`);
 558 |     }
 559 |     const dataset = this.datasets.get(session.datasetVersionId);
 560 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 561 | 
 562 |     const prevUnits = new Map(session.internalState.units.map((u) => [u.unitId, { state: u.state, assign: u.currentAssignmentId }]));
 563 |     const { snapshot, checkpointCreated } = stepSessionTick(dataset, session);
 564 |     this.runs.set(runId, session.run);
 565 |     const traceId = `tr-step-${runId.toLowerCase()}-t${session.currentTick}`;
 566 | 
 567 |     this.emitEvent({
 568 |       eventType: "simulation.step.completed",
 569 |       sourceService: "fireline-sim-worker",
 570 |       traceId,
 571 |       missionId: session.missionId,
 572 |       scenarioId: session.scenario.scenarioId,
 573 |       runId,
 574 |       idempotencyKey: `${runId}:STEP:${session.currentTick}`,
 575 |       payload: {
 576 |         tick: session.currentTick,
 577 |         simulatedMinutes: session.currentSimulatedMinutes,
 578 |         burnedHectares: snapshot.summary.burnedHectares,
 579 |         burningCells: snapshot.summary.burningCells,
 580 |         windSpeedMps: snapshot.summary.windSpeedMps,
 581 |         windFromDeg: snapshot.summary.windFromDeg,
 582 |         invariantsPassed: session.lastInvariantAudit.passed,
 583 |       },
 584 |       evidenceRefs: [runId, snapshot.summary.stateHash],
 585 |     });
 586 | 
 587 |     for (const u of session.internalState.units) {
 588 |       const prev = prevUnits.get(u.unitId);
 589 |       if (prev && prev.state !== u.state) {
 590 |         this.emitEvent({
 591 |           eventType: "unit.state.changed",
 592 |           sourceService: "fireline-sim-worker",
 593 |           traceId,
 594 |           missionId: session.missionId,
 595 |           scenarioId: session.scenario.scenarioId,
 596 |           runId,
 597 |           idempotencyKey: `${runId}:USTATE:${session.currentTick}:${u.unitId}:${u.state}`,
 598 |           payload: { unitId: u.unitId, from: prev.state, to: u.state, position: u.position, failed: Boolean(u.failed) },
 599 |           evidenceRefs: [runId, u.unitId],
 600 |         });
 601 |       }
 602 |       if (prev && prev.assign !== u.currentAssignmentId && u.currentAssignmentId) {
 603 |         this.emitEvent({
 604 |           eventType: "unit.assignment.changed",
 605 |           sourceService: "fireline-sim-worker",
 606 |           traceId,
 607 |           missionId: session.missionId,
 608 |           scenarioId: session.scenario.scenarioId,
 609 |           runId,
 610 |           idempotencyKey: `${runId}:UASN:${session.currentTick}:${u.unitId}:${u.currentAssignmentId}`,
 611 |           payload: { unitId: u.unitId, assignmentId: u.currentAssignmentId, target: u.targetCoord, frontId: u.frontId ?? null },
 612 |           evidenceRefs: [runId, u.unitId, u.currentAssignmentId],
 613 |         });
 614 |       }
 615 |     }
 616 | 
 617 |     if (checkpointCreated) {
 618 |       this.emitEvent({
 619 |         eventType: "mission.checkpoint.created",
 620 |         sourceService: "fireline-wind-shift",
 621 |         traceId,
 622 |         missionId: session.missionId,
 623 |         scenarioId: session.scenario.scenarioId,
 624 |         runId,
 625 |         idempotencyKey: `${session.missionId}:CHK:${checkpointCreated.tick}`,
 626 |         payload: {
 627 |           checkpointId: checkpointCreated.checkpointId,
 628 |           tick: checkpointCreated.tick,
 629 |           simulatedMinutes: checkpointCreated.simulatedMinutes,
 630 |           stateHash: checkpointCreated.stateHash,
 631 |           burnedHectares: checkpointCreated.burnedHectares,
 632 |         },
 633 |         evidenceRefs: [runId, checkpointCreated.checkpointId],
 634 |       });
 635 |     }
 636 | 
 637 |     if (session.status === "COMPLETED") {
 638 |       const m = this.missions.get(session.missionId);
 639 |       if (m) {
 640 |         m.state = "COMPLETED";
 641 |         m.updatedAt = session.updatedAt;
 642 |       }
 643 |       this.recordAudit({
 644 |         actor,
 645 |         role: "OPERATOR",
 646 |         tier: "EXECUTE",
 647 |         action: "COMPLETE_STATEFUL_RUN",
 648 |         target: runId,
 649 |         outcome: "COMPLETED",
 650 |         detail: `Reached T+${session.currentSimulatedMinutes}m (${snapshot.summary.burnedHectares} ha)`,
 651 |       });
 652 |     }
 653 | 
 654 |     return { run: session.run, snapshot, checkpointCreated: Boolean(checkpointCreated) };
 655 |   }
 656 | 
 657 |   pauseRun(runId: string, actor = "operator"): SimulationRun {
 658 |     const session = this.sessions.get(runId);
 659 |     if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
 660 |     if (session.status !== "COMPLETED") {
 661 |       session.status = "PAUSED";
 662 |       session.run.status = "PAUSED";
 663 |       session.updatedAt = new Date().toISOString();
 664 |       session.run.updatedAt = session.updatedAt;
 665 |       this.emitEvent({
 666 |         eventType: "simulation.run.paused",
 667 |         sourceService: "fireline-sim-worker",
 668 |         traceId: `tr-pause-${runId.toLowerCase()}`,
 669 |         missionId: session.missionId,
 670 |         scenarioId: session.scenario.scenarioId,
 671 |         runId,
 672 |         idempotencyKey: `${runId}:PAUSE:${Date.now()}`,
 673 |         payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
 674 |         evidenceRefs: [runId],
 675 |       });
 676 |       this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "PAUSE_RUN", target: runId, outcome: "COMPLETED", detail: `Paused at tick ${session.currentTick}` });
 677 |     }
 678 |     return session.run;
 679 |   }
 680 | 
 681 |   resumeRun(runId: string, actor = "operator"): SimulationRun {
 682 |     const session = this.sessions.get(runId);
 683 |     if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
 684 |     if (session.status !== "COMPLETED") {
 685 |       session.status = "RUNNING";
 686 |       session.run.status = "RUNNING";
 687 |       session.updatedAt = new Date().toISOString();
 688 |       session.run.updatedAt = session.updatedAt;
 689 |       this.emitEvent({
 690 |         eventType: "simulation.run.resumed",
 691 |         sourceService: "fireline-sim-worker",
 692 |         traceId: `tr-resume-${runId.toLowerCase()}`,
 693 |         missionId: session.missionId,
 694 |         scenarioId: session.scenario.scenarioId,
 695 |         runId,
 696 |         idempotencyKey: `${runId}:RESUME:${Date.now()}`,
 697 |         payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
 698 |         evidenceRefs: [runId],
 699 |       });
 700 |       this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "RESUME_RUN", target: runId, outcome: "COMPLETED", detail: `Resumed at tick ${session.currentTick}` });
 701 |     }
 702 |     return session.run;
 703 |   }
 704 | 
 705 |   startWindShiftMission(
 706 |     scenarioInput: ScenarioConfig,
 707 |     disruptionConfig?: Partial<WindShiftDisruptionConfig>,
 708 |     title?: string,
 709 |     actor = "operator",
 710 |   ): WindShiftMissionState {
 711 |     const dataset = this.datasets.get(scenarioInput.datasetVersionId);
 712 |     if (!dataset) throw new Error(`Dataset ${scenarioInput.datasetVersionId} not found`);
 713 |     if (dataset.readiness.status === "BLOCKED") {
 714 |       throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED`);
 715 |     }
 716 |     const longScenario = snapScenarioToDataset(dataset, {
 717 |       ...scenarioInput,
 718 |       durationMinutes: Math.max(scenarioInput.durationMinutes, WIND_SHIFT_DEFAULT_DURATION_MIN),
 719 |     });
 720 |     const missionId = makeId("WMS");
 721 |     const runId = makeId("RUN");
 722 |     const session = createWindShiftSession({
 723 |       missionId,
 724 |       runId,
 725 |       title: title ?? "Mission 01: The Wind Shift (12th-Hour Challenge)",
 726 |       dataset,
 727 |       scenario: longScenario,
 728 |       disruptionConfig,
 729 |     });
 730 | 
 731 |     this.scenarios.set(longScenario.scenarioId, longScenario);
 732 |     this.sessions.set(runId, session);
 733 |     this.windShiftSessions.set(missionId, session);
 734 |     this.runs.set(runId, session.run);
 735 | 
 736 |     this.missions.set(missionId, {
 737 |       missionId,
 738 |       title: session.title,
 739 |       intent: `Run ${longScenario.durationMinutes}m stateful simulation with scheduled disruption at T+${session.disruptionConfig.eventAtMinute}m`,
 740 |       state: "READY",
 741 |       runId,
 742 |       actor,
 743 |       createdAt: session.createdAt,
 744 |       updatedAt: session.updatedAt,
 745 |       history: [
 746 |         {
 747 |           at: session.createdAt,
 748 |           from: "PROPOSED",
 749 |           to: "READY",
 750 |           actor,
 751 |           reason: "Mission 01 stateful session created",
 752 |           traceId: `tr-${missionId.toLowerCase()}`,
 753 |         },
 754 |       ],
 755 |     });
 756 | 
 757 |     this.emitEvent({
 758 |       eventType: "simulation.run.started",
 759 |       sourceService: "fireline-wind-shift",
 760 |       traceId: `tr-${missionId.toLowerCase()}`,
 761 |       missionId,
 762 |       scenarioId: longScenario.scenarioId,
 763 |       runId,
 764 |       idempotencyKey: `${missionId}:START`,
 765 |       payload: {
 766 |         missionType: "WIND_SHIFT",
 767 |         totalTicks: session.totalTicks,
 768 |         durationMinutes: longScenario.durationMinutes,
 769 |         disruptionAtMinute: session.disruptionConfig.eventAtMinute,
 770 |       },
 771 |       evidenceRefs: [missionId, runId, longScenario.configHash],
 772 |     });
 773 | 
 774 |     this.recordAudit({
 775 |       actor,
 776 |       role: "OPERATOR",
 777 |       tier: "EXECUTE",
 778 |       action: "START_WIND_SHIFT_MISSION",
 779 |       target: missionId,
 780 |       outcome: "COMPLETED",
 781 |       detail: `${runId}, duration ${longScenario.durationMinutes}m, disruption @ T+${session.disruptionConfig.eventAtMinute}m`,
 782 |     });
 783 | 
 784 |     return serializeMissionState(dataset, session);
 785 |   }
 786 | 
 787 |   getWindShiftMissionState(missionId: string): WindShiftMissionState {
 788 |     const session = this.windShiftSessions.get(missionId);
 789 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 790 |     const dataset = this.datasets.get(session.datasetVersionId);
 791 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 792 |     return serializeMissionState(dataset, session);
 793 |   }
 794 | 
 795 |   updateWindShiftEnvironment(
 796 |     missionId: string,
 797 |     patch: {
 798 |       windSpeedMps?: number;
 799 |       windFromDeg?: number;
 800 |       windShiftPerHourDeg?: number;
 801 |       temperatureC?: number;
 802 |       relativeHumidityPct?: number;
 803 |       precipitationMmPerHr?: number;
 804 |       note?: string;
 805 |     },
 806 |     actor = "operator",
 807 |   ): WindShiftMissionState {
 808 |     const session = this.windShiftSessions.get(missionId);
 809 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 810 |     const dataset = this.datasets.get(session.datasetVersionId);
 811 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 812 | 
 813 |     const env = session.runtimeEnvironment;
 814 |     const prevFrom = env.windFromDeg;
 815 |     const prevSpeed = env.windSpeedMps;
 816 |     env.previousWindFromDeg = prevFrom;
 817 |     env.previousWindSpeedMps = prevSpeed;
 818 | 
 819 |     if (patch.windSpeedMps !== undefined) env.windSpeedMps = Math.max(0.5, Math.min(45, Math.round(patch.windSpeedMps * 100) / 100));
 820 |     if (patch.windFromDeg !== undefined) env.windFromDeg = Math.round((((patch.windFromDeg % 360) + 360) % 360) * 100) / 100;
 821 |     if (patch.windShiftPerHourDeg !== undefined) env.windShiftPerHourDeg = Math.max(-90, Math.min(90, patch.windShiftPerHourDeg));
 822 |     if (patch.temperatureC !== undefined) env.temperatureC = Math.max(-10, Math.min(55, patch.temperatureC));
 823 |     if (patch.relativeHumidityPct !== undefined) env.relativeHumidityPct = Math.max(5, Math.min(100, patch.relativeHumidityPct));
 824 |     if (patch.precipitationMmPerHr !== undefined) env.precipitationMmPerHr = Math.max(0, Math.min(30, patch.precipitationMmPerHr));
 825 | 
 826 |     env.overrideActive = true;
 827 |     env.updatedAtTick = session.currentTick;
 828 |     env.updatedAtMin = session.currentSimulatedMinutes;
 829 |     env.history.push({
 830 |       tick: session.currentTick,
 831 |       simulatedMinutes: session.currentSimulatedMinutes,
 832 |       windSpeedMps: env.windSpeedMps,
 833 |       windFromDeg: env.windFromDeg,
 834 |       temperatureC: env.temperatureC,
 835 |       relativeHumidityPct: env.relativeHumidityPct,
 836 |       precipitationMmPerHr: env.precipitationMmPerHr,
 837 |       source: "OPERATOR_UPDATE",
 838 |       note: patch.note ?? `Operator updated environment: ${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s`,
 839 |     });
 840 |     session.internalState.runtimeEnvironment = env;
 841 |     session.updatedAt = new Date().toISOString();
 842 | 
 843 |     // Recompute current snapshot summary wind & dynamic risk without altering burned history or clock
 844 |     const lastSnap = session.run.latestSnapshot;
 845 |     if (lastSnap) {
 846 |       lastSnap.summary.windSpeedMps = env.windSpeedMps;
 847 |       lastSnap.summary.windFromDeg = env.windFromDeg;
 848 |     }
 849 |     session.interventionHistory.push({
 850 |       interventionId: `INT-ENV-${session.currentTick}-${Date.now().toString(36).slice(-4)}`,
 851 |       kind: Math.abs(env.windFromDeg - prevFrom) > 1 ? "WIND_REVERSAL" : "WIND_SPEED_SPIKE",
 852 |       tick: session.currentTick,
 853 |       simulatedMinutes: session.currentSimulatedMinutes,
 854 |       appliedAt: session.updatedAt,
 855 |       detail: patch.note ?? `Live environment: ${env.windSpeedMps} m/s from ${env.windFromDeg}°, ${env.temperatureC}°C, ${env.relativeHumidityPct}% RH, rain ${env.precipitationMmPerHr} mm/hr`,
 856 |       before: { windFromDeg: prevFrom, windSpeedMps: prevSpeed },
 857 |       after: {
 858 |         windFromDeg: env.windFromDeg,
 859 |         windSpeedMps: env.windSpeedMps,
 860 |         temperatureC: env.temperatureC,
 861 |         relativeHumidityPct: env.relativeHumidityPct,
 862 |         precipitationMmPerHr: env.precipitationMmPerHr,
 863 |       },
 864 |     });
 865 | 
 866 |     this.emitEvent({
 867 |       eventType: "mission.wind.changed",
 868 |       sourceService: "fireline-wind-control",
 869 |       traceId: `tr-env-${missionId.toLowerCase()}-${Date.now()}`,
 870 |       missionId,
 871 |       scenarioId: session.scenario.scenarioId,
 872 |       runId: session.runId,
 873 |       idempotencyKey: `${missionId}:ENV:${Date.now()}`,
 874 |       payload: {
 875 |         previousWindFromDeg: prevFrom,
 876 |         windFromDeg: env.windFromDeg,
 877 |         previousWindSpeedMps: prevSpeed,
 878 |         windSpeedMps: env.windSpeedMps,
 879 |         temperatureC: env.temperatureC,
 880 |         relativeHumidityPct: env.relativeHumidityPct,
 881 |         precipitationMmPerHr: env.precipitationMmPerHr,
 882 |       },
 883 |       evidenceRefs: [missionId, session.runId],
 884 |     });
 885 |     this.recordAudit({
 886 |       actor,
 887 |       role: "OPERATOR",
 888 |       tier: "EXECUTE",
 889 |       action: "UPDATE_RUNTIME_ENVIRONMENT",
 890 |       target: missionId,
 891 |       outcome: "COMPLETED",
 892 |       detail: `${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s, rain ${env.precipitationMmPerHr}mm/hr`,
 893 |     });
 894 | 
 895 |     return serializeMissionState(dataset, session);
 896 |   }
 897 | 
 898 |   listWindShiftMissions(): WindShiftMissionState[] {
 899 |     return Array.from(this.windShiftSessions.values())
 900 |       .reverse()
 901 |       .map((s) => {
 902 |         const ds = this.datasets.get(s.datasetVersionId);
 903 |         if (!ds) return null;
 904 |         return serializeMissionState(ds, s);
 905 |       })
 906 |       .filter((x): x is WindShiftMissionState => x !== null);
 907 |   }
 908 | 
 909 |   advanceWindShiftMission(missionId: string, targetTick: number, actor = "operator"): WindShiftMissionState {
 910 |     const session = this.windShiftSessions.get(missionId);
 911 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 912 |     const dataset = this.datasets.get(session.datasetVersionId);
 913 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 914 |     const clampedTarget = Math.min(session.totalTicks, Math.max(session.currentTick, targetTick));
 915 |     const traceId = `tr-adv-${missionId.toLowerCase()}`;
 916 |     while (session.currentTick < clampedTarget) {
 917 |       const { checkpointCreated } = stepSessionTick(dataset, session);
 918 |       if (checkpointCreated) {
 919 |         this.emitEvent({
 920 |           eventType: "mission.checkpoint.created",
 921 |           sourceService: "fireline-wind-shift",
 922 |           traceId,
 923 |           missionId,
 924 |           scenarioId: session.scenario.scenarioId,
 925 |           runId: session.runId,
 926 |           idempotencyKey: `${missionId}:CHK:${checkpointCreated.tick}`,
 927 |           payload: {
 928 |             checkpointId: checkpointCreated.checkpointId,
 929 |             tick: checkpointCreated.tick,
 930 |             simulatedMinutes: checkpointCreated.simulatedMinutes,
 931 |             stateHash: checkpointCreated.stateHash,
 932 |             burnedHectares: checkpointCreated.burnedHectares,
 933 |           },
 934 |           evidenceRefs: [missionId, session.runId, checkpointCreated.checkpointId],
 935 |         });
 936 |       }
 937 |     }
 938 |     this.emitEvent({
 939 |       eventType: "simulation.step.completed",
 940 |       sourceService: "fireline-wind-shift",
 941 |       traceId,
 942 |       missionId,
 943 |       scenarioId: session.scenario.scenarioId,
 944 |       runId: session.runId,
 945 |       idempotencyKey: `${session.runId}:ADV:${session.currentTick}`,
 946 |       payload: {
 947 |         tick: session.currentTick,
 948 |         simulatedMinutes: session.currentSimulatedMinutes,
 949 |         burnedHectares: session.run.latestSnapshot.summary.burnedHectares,
 950 |         invariantsPassed: session.lastInvariantAudit.passed,
 951 |       },
 952 |       evidenceRefs: [session.runId, session.run.latestSnapshot.summary.stateHash],
 953 |     });
 954 |     this.recordAudit({
 955 |       actor,
 956 |       role: "OPERATOR",
 957 |       tier: "EXECUTE",
 958 |       action: "ADVANCE_WIND_SHIFT_MISSION",
 959 |       target: missionId,
 960 |       outcome: "COMPLETED",
 961 |       detail: `Advanced to tick ${session.currentTick} (T+${session.currentSimulatedMinutes}m)`,
 962 |     });
 963 |     return serializeMissionState(dataset, session);
 964 |   }
 965 | 
 966 |   disruptWindShiftMission(
 967 |     missionId: string,
 968 |     overrideConfig?: Partial<WindShiftDisruptionConfig>,
 969 |     actor = "operator",
 970 |   ): WindShiftMissionState {
 971 |     const session = this.windShiftSessions.get(missionId);
 972 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 973 |     const dataset = this.datasets.get(session.datasetVersionId);
 974 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 975 | 
 976 |     const res = applyWindShiftDisruption(dataset, session, overrideConfig, true);
 977 |     const traceId = `tr-disrupt-${missionId.toLowerCase()}-t${session.currentTick}`;
 978 | 
 979 |     this.emitEvent({
 980 |       eventType: "mission.checkpoint.created",
 981 |       sourceService: "fireline-wind-shift",
 982 |       traceId,
 983 |       missionId,
 984 |       scenarioId: session.scenario.scenarioId,
 985 |       runId: session.runId,
 986 |       idempotencyKey: `${missionId}:CHK:${res.checkpoint.tick}`,
 987 |       payload: { checkpointId: res.checkpoint.checkpointId, tick: res.checkpoint.tick, stateHash: res.checkpoint.stateHash },
 988 |       evidenceRefs: [missionId, res.checkpoint.checkpointId],
 989 |     });
 990 |     this.emitEvent({
 991 |       eventType: "mission.wind.changed",
 992 |       sourceService: "fireline-wind-shift",
 993 |       traceId,
 994 |       missionId,
 995 |       scenarioId: session.scenario.scenarioId,
 996 |       runId: session.runId,
 997 |       idempotencyKey: `${missionId}:WIND:${session.currentTick}`,
 998 |       payload: {
 999 |         previousWindFromDeg: session.runtimeEnvironment.previousWindFromDeg,
1000 |         windFromDeg: session.runtimeEnvironment.windFromDeg,
1001 |         previousWindSpeedMps: session.runtimeEnvironment.previousWindSpeedMps,
1002 |         windSpeedMps: session.runtimeEnvironment.windSpeedMps,
1003 |       },
1004 |       evidenceRefs: [missionId, session.runId],
1005 |     });
1006 |     if (res.failedUnitId) {
1007 |       this.emitEvent({
1008 |         eventType: "unit.state.changed",
1009 |         sourceService: "fireline-wind-shift",
1010 |         traceId,
1011 |         missionId,
1012 |         scenarioId: session.scenario.scenarioId,
1013 |         runId: session.runId,
1014 |         idempotencyKey: `${missionId}:FAIL:${res.failedUnitId}`,
1015 |         payload: { unitId: res.failedUnitId, newState: "UNAVAILABLE", failed: true, reason: "WIND_SHIFT_FAILURE" },
1016 |         evidenceRefs: [missionId, session.runId, res.failedUnitId],
1017 |       });
1018 |     }
1019 |     this.emitEvent({
1020 |       eventType: "mission.ignition.created",
1021 |       sourceService: "fireline-wind-shift",
1022 |       traceId,
1023 |       missionId,
1024 |       scenarioId: session.scenario.scenarioId,
1025 |       runId: session.runId,
1026 |       idempotencyKey: `${missionId}:IGN2:${res.secondaryIgnition.row},${res.secondaryIgnition.col}`,
1027 |       payload: { coord: res.secondaryIgnition, simulatedMinutes: session.currentSimulatedMinutes },
1028 |       evidenceRefs: [missionId, session.runId],
1029 |     });
1030 |     this.emitEvent({
1031 |       eventType: "mission.disruption.applied",
1032 |       sourceService: "fireline-wind-shift",
1033 |       traceId,
1034 |       missionId,
1035 |       scenarioId: session.scenario.scenarioId,
1036 |       runId: session.runId,
1037 |       idempotencyKey: `${missionId}:DISRUPT:${session.currentTick}`,
1038 |       payload: {
1039 |         tick: session.currentTick,
1040 |         simulatedMinutes: session.currentSimulatedMinutes,
1041 |         failedUnitId: res.failedUnitId,
1042 |         secondaryIgnition: res.secondaryIgnition,
1043 |         invariantsPassed: res.invariants.passed,
1044 |       },
1045 |       evidenceRefs: [missionId, session.runId],
1046 |     });
1047 | 
1048 |     this.recordAudit({
1049 |       actor,
1050 |       role: "OPERATOR",
1051 |       tier: "EXECUTE",
1052 |       action: "APPLY_WIND_SHIFT_DISRUPTION",
1053 |       target: missionId,
1054 |       outcome: "COMPLETED",
1055 |       detail: `Wind ${session.runtimeEnvironment.windFromDeg}°/${session.runtimeEnvironment.windSpeedMps} m/s, failed ${res.failedUnitId}, 2nd ign (${res.secondaryIgnition.row},${res.secondaryIgnition.col})`,
1056 |     });
1057 | 
1058 |     return serializeMissionState(dataset, session);
1059 |   }
1060 | 
1061 |   replanWindShiftMission(missionId: string, actor = "alex-adaptive-dispatch"): WindShiftMissionState {
1062 |     const session = this.windShiftSessions.get(missionId);
1063 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1064 |     const dataset = this.datasets.get(session.datasetVersionId);
1065 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1066 | 
1067 |     const res = executeMissionReplan(dataset, session);
1068 |     const traceId = `tr-replan-${missionId.toLowerCase()}-t${session.currentTick}`;
1069 | 
1070 |     for (const asn of res.record.assignmentsCreated) {
1071 |       this.emitEvent({
1072 |         eventType: "unit.assignment.changed",
1073 |         sourceService: "fireline-adaptive-dispatch",
1074 |         traceId,
1075 |         missionId,
1076 |         scenarioId: session.scenario.scenarioId,
1077 |         runId: session.runId,
1078 |         idempotencyKey: `${missionId}:ASN:${asn.assignmentId}`,
1079 |         payload: {
1080 |           unitId: asn.unitId,
1081 |           assignmentId: asn.assignmentId,
1082 |           target: asn.target,
1083 |           routeDistanceM: asn.routeDistanceM,
1084 |           strategyId: asn.strategyId,
1085 |         },
1086 |         evidenceRefs: [missionId, session.runId, asn.assignmentId],
1087 |       });
1088 |     }
1089 | 
1090 |     this.emitEvent({
1091 |       eventType: "simulation.replan.completed",
1092 |       sourceService: "fireline-adaptive-dispatch",
1093 |       traceId,
1094 |       missionId,
1095 |       scenarioId: session.scenario.scenarioId,
1096 |       runId: session.runId,
1097 |       idempotencyKey: `${missionId}:RPL:${res.record.replanId}`,
1098 |       payload: {
1099 |         replanId: res.record.replanId,
1100 |         strategySelected: res.record.strategySelected,
1101 |         replanningTimeMs: res.record.replanningTimeMs,
1102 |         objectiveScoreJ: res.record.objectiveScoreJ,
1103 |         assignmentsCount: res.record.assignmentsCreated.length,
1104 |         reassignedCount: res.record.reassignedUnitIds.length,
1105 |         uncoveredFronts: res.record.resourceDeficits.uncoveredFrontIds,
1106 |       },
1107 |       evidenceRefs: [missionId, session.runId, res.record.replanId],
1108 |     });
1109 | 
1110 |     this.recordAudit({
1111 |       actor,
1112 |       role: "TACTICAL_AI",
1113 |       tier: "EXECUTE",
1114 |       action: "AUTONOMOUS_REPLAN",
1115 |       target: missionId,
1116 |       outcome: "COMPLETED",
1117 |       detail: `${res.record.strategySelected} in ${res.record.replanningTimeMs} ms (${res.record.assignmentsCreated.length} assigned, ${res.record.reassignedUnitIds.length} retargeted)`,
1118 |     });
1119 | 
1120 |     return serializeMissionState(dataset, session);
1121 |   }
1122 | 
1123 |   getWindShiftEvaluation(missionId: string): WindShiftEvaluationMetrics {
1124 |     const session = this.windShiftSessions.get(missionId);
1125 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1126 |     const dataset = this.datasets.get(session.datasetVersionId);
1127 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1128 |     const metrics = evaluateLiveMission(dataset, session);
1129 |     this.emitEvent({
1130 |       eventType: "mission.evaluation.updated",
1131 |       sourceService: "fireline-evaluator",
1132 |       traceId: `tr-eval-${missionId.toLowerCase()}`,
1133 |       missionId,
1134 |       scenarioId: session.scenario.scenarioId,
1135 |       runId: session.runId,
1136 |       idempotencyKey: `${missionId}:EVAL:${session.currentTick}`,
1137 |       payload: {
1138 |         additionalBurnedHectares: metrics.additionalBurnedHectares,
1139 |         replanningLatencyMs: metrics.replanningLatencyMs,
1140 |         frontCoveragePct: metrics.frontCoveragePct,
1141 |         invariantsPassed: metrics.invariants.passed,
1142 |       },
1143 |       evidenceRefs: [missionId, session.runId],
1144 |     });
1145 |     return metrics;
1146 |   }
1147 | 
1148 |   getWindShiftComparison(missionId: string, recompute = false): WindShiftComparisonResult {
1149 |     const session = this.windShiftSessions.get(missionId);
1150 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1151 |     const dataset = this.datasets.get(session.datasetVersionId);
1152 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1153 |     const result =
1154 |       !recompute && session.comparison
1155 |         ? session.comparison
1156 |         : runFairWindShiftComparison(dataset, session);
1157 |     this.emitEvent({
1158 |       eventType: "mission.evaluation.updated",
1159 |       sourceService: "fireline-evaluator",
1160 |       traceId: `tr-wcmp-${missionId.toLowerCase()}`,
1161 |       missionId,
1162 |       scenarioId: session.scenario.scenarioId,
1163 |       runId: session.runId,
1164 |       idempotencyKey: `${missionId}:WCMP:${result.comparisonId}`,
1165 |       payload: {
1166 |         comparisonId: result.comparisonId,
1167 |         deltaBurnedHaSaved: result.deltaBurnedHaSaved,
1168 |         deltaBurnedPct: result.deltaBurnedPct,
1169 |         fairnessVerified: result.fairnessVerified,
1170 |       },
1171 |       evidenceRefs: [missionId, result.comparisonId, result.checkpointId],
1172 |     });
1173 |     return result;
1174 |   }
1175 | 
1176 |   summarizeRunForList(run: SimulationRun): Omit<SimulationRun, "snapshots"> & { snapshotCount: number; latestSnapshot: TickSnapshot } {
1177 |     const { snapshots, ...rest } = run;
1178 |     return {
1179 |       ...rest,
1180 |       snapshotCount: snapshots.length,
1181 |     };
1182 |   }
1183 | 
1184 |   evaluateAndRecordTriggers(
1185 |     dataset: DatasetVersion,
1186 |     run: SimulationRun,
1187 |     plan: AutonomousDispatchPlan,
1188 |     actor = "alex-trigger-engine",
1189 |   ): { report: ProactiveIntelligenceReport; historyEntry: TriggerHistoryEntry; escalationMissionId: string | null } {
1190 |     const report = evaluateProactiveIntelligence({
1191 |       dataset,
1192 |       run,
1193 |       plan,
1194 |       policy: this.triggerPolicy,
1195 |     });
1196 |     const traceId = `tr-trg-${Date.now().toString(36)}`;
1197 |     let escalationMissionId: string | null = null;
1198 |     const fired = report.triggers.filter((t) => t.fired);
1199 |     const highAlerts = fired.filter((t) => t.severity === "CRITICAL" || t.severity === "WARNING");
1200 | 
1201 |     if (report.criticalCount > 0 && this.triggerPolicy.autoCreateMissionOnCritical) {
1202 |       const existing = Array.from(this.missions.values()).find(
1203 |         (m) => m.runId === run.runId && m.actor === "alex-trigger-engine" && m.state === "PROPOSED",
1204 |       );
1205 |       if (existing) {
1206 |         escalationMissionId = existing.missionId;
1207 |       } else {
1208 |         escalationMissionId = makeId("MIS");
1209 |         const now = new Date().toISOString();
1210 |         const critTitles = fired
1211 |           .filter((t) => t.severity === "CRITICAL")
1212 |           .map((t) => t.title)
1213 |           .join(", ");
1214 |         this.missions.set(escalationMissionId, {
1215 |           missionId: escalationMissionId,
1216 |           title: `CRITICAL Trigger Escalation — ${run.runId}`,
1217 |           intent: `Autonomous trigger escalation (${report.behavior.threatScore}/100 ${report.behavior.threatLevel}): ${critTitles}.`,
1218 |           state: "PROPOSED",
1219 |           runId: run.runId,
1220 |           actor: "alex-trigger-engine",
1221 |           createdAt: now,
1222 |           updatedAt: now,
1223 |           history: [
1224 |             {
1225 |               at: now,
1226 |               from: "PROPOSED",
1227 |               to: "PROPOSED",
1228 |               actor,
1229 |               reason: `Auto-proposed on ${report.criticalCount} CRITICAL trigger(s)`,
1230 |               traceId,
1231 |             },
1232 |           ],
1233 |         });
1234 |       }
1235 |     }
1236 | 
1237 |     for (const trg of highAlerts) {
1238 |       this.emitEvent({
1239 |         eventType: "trigger.alert.fired",
1240 |         sourceService: "fireline-proactive-triggers",
1241 |         traceId,
1242 |         missionId: escalationMissionId,
1243 |         scenarioId: run.scenario.scenarioId,
1244 |         runId: run.runId,
1245 |         idempotencyKey: `TRG:${run.runId}:${report.tick}:${trg.triggerId}:${trg.severity}`,
1246 |         payload: {
1247 |           triggerId: trg.triggerId,
1248 |           title: trg.title,
1249 |           severity: trg.severity,
1250 |           metricValue: trg.metricValue,
1251 |           thresholdLabel: trg.thresholdLabel,
1252 |           recommendedAction: trg.recommendedAction,
1253 |           actionType: trg.actionType,
1254 |           threatScore: report.behavior.threatScore,
1255 |         },
1256 |         evidenceRefs: [run.runId, `${run.runId}:TICK:${report.tick}`, trg.triggerId],
1257 |       });
1258 |     }
1259 | 
1260 |     const historyEntry: TriggerHistoryEntry = {
1261 |       evalId: makeId("TRG"),
1262 |       evaluatedAt: report.evaluatedAt,
1263 |       runId: run.runId,
1264 |       tick: report.tick,
1265 |       threatScore: report.behavior.threatScore,
1266 |       threatLevel: report.behavior.threatLevel,
1267 |       firedCount: report.firedCount,
1268 |       criticalCount: report.criticalCount,
1269 |       warningCount: report.warningCount,
1270 |       highestSeverity: report.highestSeverity,
1271 |       firedIds: fired.map((t) => t.triggerId),
1272 |       escalationMissionId,
1273 |     };
1274 |     this.triggerHistory.unshift(historyEntry);
1275 |     this.triggerHistory = this.triggerHistory.slice(0, 50);
1276 | 
1277 |     if (highAlerts.length > 0 || report.escalationRequired) {
1278 |       this.agentTasks.unshift({
1279 |         taskId: makeId("TSK"),
1280 |         role: "Tactical Planning Worker",
1281 |         status: report.criticalCount > 0 ? "DEGRADED" : "COMPLETED",
1282 |         providerId: "local-deterministic",
1283 |         modelId: "fireline-proactive-triggers-1.0",
1284 |         latencyMs: 3,
1285 |         estimatedCostUsd: 0,
1286 |         summary: `Threat ${report.behavior.threatScore}/100 (${report.behavior.threatLevel}) · ${report.firedCount} trigger(s) fired (${report.criticalCount} CRITICAL, ${report.warningCount} WARNING) · ${report.behavior.crownFireRegime} regime, spot ${report.behavior.maxSpotDistanceM} m.`,
1287 |         evidenceRefs: [run.runId, historyEntry.evalId, ...fired.map((t) => t.triggerId)],
1288 |         createdAt: report.evaluatedAt,
1289 |       });
1290 |     }
1291 | 
1292 |     this.recordAudit({
1293 |       actor,
1294 |       role: "TACTICAL_AI",
1295 |       tier: escalationMissionId ? "EXECUTE" : "SUGGEST",
1296 |       action: "EVALUATE_PROACTIVE_TRIGGERS",
1297 |       target: run.runId,
1298 |       outcome: "COMPLETED",
1299 |       detail: `Threat ${report.behavior.threatScore}/100, fired ${report.firedCount} (${report.criticalCount} CRIT, ${report.warningCount} WARN)${escalationMissionId ? ` → ${escalationMissionId}` : ""}`,
1300 |     });
1301 | 
1302 |     this.persist();
1303 |     return { report, historyEntry, escalationMissionId };
1304 |   }
1305 | }
1306 | 
1307 | export const store = new FirelineStore();
1308 | 
```
