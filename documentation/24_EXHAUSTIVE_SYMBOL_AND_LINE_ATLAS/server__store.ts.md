# Line-by-Line Atlas: `server/store.ts`

- **File**: [`server/store.ts`](../../server/store.ts)
- **Total Lines**: `1313`
- **Imports**: `13` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `7` · **Constants**: `3`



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
- `L43–L43`: `import { loadCoreBlackoutDataset } from "./coreDataset";`
- `L44–L49`: `import {   DEFAULT_TRIGGER_POLICY,   evaluateProactiveIntelligence,   type ProactiveIntelligenceReport,   type TriggerPolicyConfig, } from "../sr`
- `L50–L50`: `import type { AutonomousDispatchPlan } from "../src/core/dispatch";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L80–L80` | `STORAGE_ROOT` | `const STORAGE_ROOT = path.resolve(process.cwd(), "storage");` |
| `L81–L81` | `STATE_FILE` | `const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");` |
| `L1312–L1312` | `export store` | `export const store = new FirelineStore();` |

## Types, Interfaces & Enums
### export interface `TriggerHistoryEntry` (`L52–L65`)
- **Body (12 lines)**: `evalId: string;`, `evaluatedAt: string;`, `runId: string;`, `tick: number;`, `threatScore: number;`, `threatLevel: string;`, `firedCount: number;`, `criticalCount: number;`, `warningCount: number;`, `highestSeverity: string;`, `firedIds: string[];`, `escalationMissionId: string \| null;`

### export interface `TelemetryEntry` (`L67–L78`)
- **Body (10 lines)**: `requestId: string;`, `traceId: string;`, `providerId: string;`, `modelId: string;`, `taskType: string;`, `latencyMs: number;`, `estimatedCostUsd: number;`, `status: "OK" \| "FALLBACK_LOCAL" \| "AWAITING_CREDENTIALS" \`, `fallbackReason?: string;`, `occurredAt: string;`

## Function, Class & Component Breakdown
### function `ensureStorageDir` (`L83–L87`, 5 lines)
```ts
function ensureStorageDir()
```
- **Calls**: `existsSync`, `mkdirSync`

### export function `sha256Hex` (`L89–L91`, 3 lines)
```ts
export function sha256Hex(input: string): string
```
- **Calls**: `createHash`, `digest`, `update`

### function `stripLegacyPersistedKeys` (`L94–L107`, 14 lines)
```ts
function stripLegacyPersistedKeys<T>(value: T): T
```
- **Comment**: Recursively remove legacy fixture flags from persisted state snapshots.
- **Calls**: `entries`, `isArray`, `map`, `stripLegacyPersistedKeys`

### function `scrubLegacyText` (`L109–L114`, 6 lines)
```ts
function scrubLegacyText(text: string): string
```
- **Calls**: `replace`, `trim`

### function `isLegacyDemoAudit` (`L116–L125`, 10 lines)
```ts
function isLegacyDemoAudit(entry: AuditLogEntry): boolean
```
- **Calls**: `startsWith`, `test`

### function `makeId` (`L127–L129`, 3 lines)
```ts
function makeId(prefix: string): string
```
- **Calls**: `randomBytes`, `toString`, `toUpperCase`

### export class `FirelineStore` (`L131–L1310`, 1180 lines)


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
  43 | import { loadCoreBlackoutDataset } from "./coreDataset";
  44 | import {
  45 |   DEFAULT_TRIGGER_POLICY,
  46 |   evaluateProactiveIntelligence,
  47 |   type ProactiveIntelligenceReport,
  48 |   type TriggerPolicyConfig,
  49 | } from "../src/core/proactiveIntel";
  50 | import type { AutonomousDispatchPlan } from "../src/core/dispatch";
  51 | 
  52 | export interface TriggerHistoryEntry {
  53 |   evalId: string;
  54 |   evaluatedAt: string;
  55 |   runId: string;
  56 |   tick: number;
  57 |   threatScore: number;
  58 |   threatLevel: string;
  59 |   firedCount: number;
  60 |   criticalCount: number;
  61 |   warningCount: number;
  62 |   highestSeverity: string;
  63 |   firedIds: string[];
  64 |   escalationMissionId: string | null;
  65 | }
  66 | 
  67 | export interface TelemetryEntry {
  68 |   requestId: string;
  69 |   traceId: string;
  70 |   providerId: string;
  71 |   modelId: string;
  72 |   taskType: string;
  73 |   latencyMs: number;
  74 |   estimatedCostUsd: number;
  75 |   status: "OK" | "FALLBACK_LOCAL" | "AWAITING_CREDENTIALS" | "ERROR" | "BUDGET_BLOCKED";
  76 |   fallbackReason?: string;
  77 |   occurredAt: string;
  78 | }
  79 | 
  80 | const STORAGE_ROOT = path.resolve(process.cwd(), "storage");
  81 | const STATE_FILE = path.resolve(STORAGE_ROOT, "fireline-state.json");
  82 | 
  83 | function ensureStorageDir() {
  84 |   if (!fs.existsSync(STORAGE_ROOT)) {
  85 |     fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  86 |   }
  87 | }
  88 | 
  89 | export function sha256Hex(input: string): string {
  90 |   return crypto.createHash("sha256").update(input).digest("hex");
  91 | }
  92 | 
  93 | // Recursively remove legacy fixture flags from persisted state snapshots.
  94 | function stripLegacyPersistedKeys<T>(value: T): T {
  95 |   if (Array.isArray(value)) {
  96 |     return value.map((v) => stripLegacyPersistedKeys(v)) as unknown as T;
  97 |   }
  98 |   if (value && typeof value === "object") {
  99 |     const out: Record<string, unknown> = {};
 100 |     for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
 101 |       if (k === "isDemoFixture" || k === "is_demo_fixture") continue;
 102 |       out[k] = stripLegacyPersistedKeys(v);
 103 |     }
 104 |     return out as T;
 105 |   }
 106 |   return value;
 107 | }
 108 | 
 109 | function scrubLegacyText(text: string): string {
 110 |   return text
 111 |     .replace(/,\s*isDemoFixture\s+(?:false|true)/gi, "")
 112 |     .replace(/isDemoFixture\s+(?:false|true),?\s*/gi, "")
 113 |     .trim();
 114 | }
 115 | 
 116 | function isLegacyDemoAudit(entry: AuditLogEntry): boolean {
 117 |   const action = String(entry?.action ?? "");
 118 |   const detail = String(entry?.detail ?? "");
 119 |   const target = String(entry?.target ?? "");
 120 |   return (
 121 |     action.startsWith("SEED_DEMO") ||
 122 |     target.startsWith("DEMO-") ||
 123 |     /demo fixture|simulated demo|DEMO-DSV/i.test(detail)
 124 |   );
 125 | }
 126 | 
 127 | function makeId(prefix: string): string {
 128 |   return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
 129 | }
 130 | 
 131 | export class FirelineStore {
 132 |   datasets = new Map<string, DatasetVersion>();
 133 |   scenarios = new Map<string, ScenarioConfig>();
 134 |   runs = new Map<string, SimulationRun>();
 135 |   sessions = new Map<string, SimulationSession>();
 136 |   windShiftSessions = new Map<string, SimulationSession>();
 137 |   comparisons = new Map<string, ScenarioComparisonResult>();
 138 |   missions = new Map<string, MissionRecord>();
 139 |   agentTasks: AgentTaskRecord[] = [];
 140 |   events: DomainEvent[] = [];
 141 |   telemetry: TelemetryEntry[] = [];
 142 |   auditLogs: AuditLogEntry[] = [];
 143 |   adaptionBundles: AdaptionDatasetBundle[] = [];
 144 |   cleanedDatasets: CleanedDatasetRecord[] = [];
 145 |   triggerPolicy: TriggerPolicyConfig = { ...DEFAULT_TRIGGER_POLICY };
 146 |   triggerHistory: TriggerHistoryEntry[] = [];
 147 |   dailyBudgetUsd = Number(process.env.ALEX_DAILY_BUDGET_USD ?? "10") || 10;
 148 |   spentTodayUsd = 0;
 149 |   offlineMode = false;
 150 |   private eventSeqByRun = new Map<string, number>();
 151 |   private globalSeq = 0;
 152 |   private listeners = new Set<(evt: DomainEvent) => void>();
 153 | 
 154 |   constructor() {
 155 |     ensureStorageDir();
 156 |     this.bootstrap();
 157 |   }
 158 | 
 159 |   getPrimaryDataset(): DatasetVersion {
 160 |     const all = Array.from(this.datasets.values());
 161 |     const realNilgiris = this.datasets.get("REAL-NILGIRIS-2026");
 162 |     if (realNilgiris) return realNilgiris;
 163 |     const anyLive = all.find((d) => d.sourceClass === "LIVE_INGESTED");
 164 |     if (anyLive) return anyLive;
 165 |     return all[0];
 166 |   }
 167 | 
 168 |   private bootstrap() {
 169 |     const cachedReal = loadCachedRealDatasets();
 170 |     const isLegacyDemo = (d: unknown): boolean => {
 171 |       if (!d || typeof d !== "object") return true;
 172 |       const rec = d as { datasetVersionId?: unknown; isDemoFixture?: unknown };
 173 |       return (
 174 |         typeof rec.datasetVersionId !== "string" ||
 175 |         rec.datasetVersionId.length === 0 ||
 176 |         rec.datasetVersionId.startsWith("DEMO-") ||
 177 |         rec.isDemoFixture === true
 178 |       );
 179 |     };
 180 |     const stripLegacyFlag = (d: DatasetVersion): DatasetVersion => {
 181 |       const { isDemoFixture: _legacy, ...clean } = d as DatasetVersion & { isDemoFixture?: unknown };
 182 |       void _legacy;
 183 |       return clean as DatasetVersion;
 184 |     };
 185 | 
 186 |     // Load persisted snapshot if present (schemaRevision 3). Legacy demo fixtures are discarded.
 187 |     if (fs.existsSync(STATE_FILE)) {
 188 |       try {
 189 |         const raw = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
 190 |         if (raw && raw.schemaRevision === 3 && Array.isArray(raw.datasets)) {
 191 |           for (const d of raw.datasets as DatasetVersion[]) {
 192 |             if (!isLegacyDemo(d)) {
 193 |               const clean = stripLegacyFlag(d);
 194 |               this.datasets.set(clean.datasetVersionId, clean);
 195 |             }
 196 |           }
 197 |           // Real on-disk datasets under storage/datasets/ are authoritative for cached entries.
 198 |           for (const rds of cachedReal) {
 199 |             if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
 200 |           }
 201 |           const coreDs = loadCoreBlackoutDataset();
 202 |           if (coreDs) this.datasets.set(coreDs.datasetVersionId, coreDs);
 203 | 
 204 |           if (this.datasets.size > 0) {
 205 |             this.cleanedDatasets = (Array.isArray(raw.cleanedDatasets) ? raw.cleanedDatasets : []).map(
 206 |               (r: CleanedDatasetRecord) => stripLegacyPersistedKeys(r),
 207 |             );
 208 |             if (raw.triggerPolicy && typeof raw.triggerPolicy === "object") {
 209 |               this.triggerPolicy = { ...DEFAULT_TRIGGER_POLICY, ...raw.triggerPolicy };
 210 |             }
 211 |             this.triggerHistory = (Array.isArray(raw.triggerHistory) ? raw.triggerHistory.slice(-50) : []).map(
 212 |               (h: TriggerHistoryEntry) => stripLegacyPersistedKeys(h),
 213 |             );
 214 |             this.auditLogs = (raw.auditLogs ?? [])
 215 |               .filter((a: AuditLogEntry) => !isLegacyDemoAudit(a))
 216 |               .slice(-200)
 217 |               .map((a: AuditLogEntry) => {
 218 |                 const clean = stripLegacyPersistedKeys(a);
 219 |                 return { ...clean, detail: scrubLegacyText(clean.detail) };
 220 |               });
 221 |             this.telemetry = (raw.telemetry ?? []).slice(-200).map((t: TelemetryEntry) => stripLegacyPersistedKeys(t));
 222 | 
 223 |             const validDatasetIds = new Set(this.datasets.keys());
 224 |             for (const s of raw.scenarios ?? []) {
 225 |               if (s && validDatasetIds.has(s.datasetVersionId)) this.scenarios.set(s.scenarioId, stripLegacyPersistedKeys(s));
 226 |             }
 227 |             const savedRuns = (raw.runs ?? []) as SimulationRun[];
 228 |             for (const r of savedRuns) {
 229 |               if (r && validDatasetIds.has(r.datasetVersionId)) this.runs.set(r.runId, stripLegacyPersistedKeys(r));
 230 |             }
 231 |             for (const c of raw.comparisons ?? []) {
 232 |               if (c && validDatasetIds.has(c.datasetVersionId)) this.comparisons.set(c.comparisonId, stripLegacyPersistedKeys(c));
 233 |             }
 234 |             for (const m of raw.missions ?? []) this.missions.set(m.missionId, stripLegacyPersistedKeys(m));
 235 |             this.agentTasks = (raw.agentTasks ?? [])
 236 |               .map((t: AgentTaskRecord) => {
 237 |                 const clean = stripLegacyPersistedKeys(t);
 238 |                 return { ...clean, summary: scrubLegacyText(clean.summary) };
 239 |               })
 240 |               .filter((t: AgentTaskRecord) => Boolean(t.taskId));
 241 |             this.events = (raw.events ?? []).slice(-300).map((e: DomainEvent) => stripLegacyPersistedKeys(e));
 242 |             this.adaptionBundles = (raw.adaptionBundles ?? []).map((b: AdaptionDatasetBundle) =>
 243 |               stripLegacyPersistedKeys(b),
 244 |             );
 245 |             this.globalSeq = this.events.length;
 246 |             return;
 247 |           }
 248 |         }
 249 |       } catch {
 250 |         // Corrupt or outdated state file — fall back to on-disk real datasets below.
 251 |       }
 252 |     }
 253 | 
 254 |     // Fresh boot: load real datasets from storage/datasets only. No demo/synthetic seeding.
 255 |     for (const rds of cachedReal) {
 256 |       if (!isLegacyDemo(rds)) this.datasets.set(rds.datasetVersionId, stripLegacyFlag(rds));
 257 |     }
 258 |     const coreDs = loadCoreBlackoutDataset();
 259 |     if (coreDs) this.datasets.set(coreDs.datasetVersionId, coreDs);
 260 |     if (this.datasets.size > 0) {
 261 |       this.recordAudit({
 262 |         actor: "system:bootstrap",
 263 |         role: "SYSTEM",
 264 |         tier: "EXECUTE",
 265 |         action: "LOAD_REAL_DATASETS",
 266 |         target: Array.from(this.datasets.keys()).join(", "),
 267 |         outcome: "COMPLETED",
 268 |         detail: `Loaded ${this.datasets.size} dataset(s) from storage/datasets.`,
 269 |       });
 270 |     }
 271 |     this.persist();
 272 |   }
 273 | 
 274 |   persist() {
 275 |     try {
 276 |       ensureStorageDir();
 277 |       const tmp = `${STATE_FILE}.tmp`;
 278 |       const payload = {
 279 |         schemaRevision: 3,
 280 |         savedAt: new Date().toISOString(),
 281 |         datasets: Array.from(this.datasets.values()),
 282 |         scenarios: Array.from(this.scenarios.values()),
 283 |         runs: Array.from(this.runs.values()).slice(-15),
 284 |         comparisons: Array.from(this.comparisons.values()).slice(-12),
 285 |         missions: Array.from(this.missions.values()).slice(-20),
 286 |         agentTasks: this.agentTasks.slice(-50),
 287 |         events: this.events.slice(-200),
 288 |         auditLogs: this.auditLogs.slice(-150),
 289 |         telemetry: this.telemetry.slice(-150),
 290 |         adaptionBundles: this.adaptionBundles.slice(-5),
 291 |         cleanedDatasets: this.cleanedDatasets.slice(-30),
 292 |         triggerPolicy: this.triggerPolicy,
 293 |         triggerHistory: this.triggerHistory.slice(-50),
 294 |       };
 295 |       fs.writeFileSync(tmp, JSON.stringify(payload), "utf-8");
 296 |       fs.renameSync(tmp, STATE_FILE);
 297 |     } catch {
 298 |       // Non-fatal in read-only environments; in-memory state stays authoritative
 299 |     }
 300 |   }
 301 | 
 302 |   subscribe(listener: (evt: DomainEvent) => void): () => void {
 303 |     this.listeners.add(listener);
 304 |     return () => this.listeners.delete(listener);
 305 |   }
 306 | 
 307 |   emitEvent(params: {
 308 |     eventType: DomainEvent["eventType"];
 309 |     sourceService: string;
 310 |     traceId: string;
 311 |     missionId: string | null;
 312 |     scenarioId: string | null;
 313 |     runId: string | null;
 314 |     idempotencyKey: string;
 315 |     payload: Record<string, unknown>;
 316 |     evidenceRefs: string[];
 317 |   }): DomainEvent {
 318 |     const key = params.runId ?? "__global__";
 319 |     const nextSeq = params.runId ? (this.eventSeqByRun.get(key) ?? 0) + 1 : ++this.globalSeq;
 320 |     if (params.runId) this.eventSeqByRun.set(key, nextSeq);
 321 | 
 322 |     const evt: DomainEvent = {
 323 |       eventId: makeId("EVT"),
 324 |       eventType: params.eventType,
 325 |       schemaVersion: "1.0",
 326 |       occurredAt: new Date().toISOString(),
 327 |       sourceService: params.sourceService,
 328 |       traceId: params.traceId,
 329 |       missionId: params.missionId,
 330 |       scenarioId: params.scenarioId,
 331 |       runId: params.runId,
 332 |       sequenceNo: nextSeq,
 333 |       idempotencyKey: params.idempotencyKey,
 334 |       payload: params.payload,
 335 |       evidenceRefs: params.evidenceRefs,
 336 |     };
 337 |     this.events.push(evt);
 338 |     if (this.events.length > 400) this.events.shift();
 339 |     for (const l of this.listeners) {
 340 |       try {
 341 |         l(evt);
 342 |       } catch {
 343 |         // Ignore disconnected stream listeners
 344 |       }
 345 |     }
 346 |     return evt;
 347 |   }
 348 | 
 349 |   recordAudit(entry: Omit<AuditLogEntry, "auditId" | "at">): AuditLogEntry {
 350 |     const log: AuditLogEntry = {
 351 |       auditId: makeId("AUD"),
 352 |       at: new Date().toISOString(),
 353 |       ...entry,
 354 |     };
 355 |     this.auditLogs.push(log);
 356 |     if (this.auditLogs.length > 250) this.auditLogs.shift();
 357 |     return log;
 358 |   }
 359 | 
 360 |   recordTelemetry(entry: Omit<TelemetryEntry, "requestId" | "occurredAt">): TelemetryEntry {
 361 |     const t: TelemetryEntry = {
 362 |       requestId: makeId("REQ"),
 363 |       occurredAt: new Date().toISOString(),
 364 |       ...entry,
 365 |     };
 366 |     this.telemetry.push(t);
 367 |     this.spentTodayUsd = Math.round((this.spentTodayUsd + t.estimatedCostUsd) * 10000) / 10000;
 368 |     if (this.telemetry.length > 250) this.telemetry.shift();
 369 |     return t;
 370 |   }
 371 | 
 372 |   createAndExecuteRun(scenario: ScenarioConfig, actor = "operator"): SimulationRun {
 373 |     const dataset = this.datasets.get(scenario.datasetVersionId);
 374 |     if (!dataset) {
 375 |       throw new Error(`Dataset version ${scenario.datasetVersionId} not found`);
 376 |     }
 377 |     if (dataset.readiness.status === "BLOCKED") {
 378 |       throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED: ${dataset.readiness.blockers.join("; ")}`);
 379 |     }
 380 | 
 381 |     const runId = makeId("RUN");
 382 |     const missionId = makeId("MIS");
 383 |     const traceId = `tr-${runId.toLowerCase()}`;
 384 |     const snapped = snapScenarioToDataset(dataset, scenario);
 385 |     const run = executeFullSimulation({ runId, missionId, dataset, scenario: snapped });
 386 |     this.scenarios.set(snapped.scenarioId, snapped);
 387 |     this.runs.set(run.runId, run);
 388 | 
 389 |     this.missions.set(missionId, {
 390 |       missionId,
 391 |       title: `Run: ${scenario.name}`,
 392 |       intent: `Execute ${scenario.strategyId} simulation for ${scenario.durationMinutes} min`,
 393 |       state: "COMPLETED",
 394 |       runId,
 395 |       actor,
 396 |       createdAt: run.startedAt,
 397 |       updatedAt: run.completedAt ?? run.startedAt,
 398 |       history: [
 399 |         { at: run.startedAt, from: "PROPOSED", to: "RUNNING", actor, reason: "Scenario validated", traceId },
 400 |         {
 401 |           at: run.completedAt ?? run.startedAt,
 402 |           from: "RUNNING",
 403 |           to: "COMPLETED",
 404 |           actor: "fireline-worker",
 405 |           reason: `Completed ${run.totalTicks} ticks (${run.metrics?.burnedHectares} ha impacted)`,
 406 |           traceId,
 407 |         },
 408 |       ],
 409 |     });
 410 | 
 411 |     this.emitEvent({
 412 |       eventType: "simulation.run.completed",
 413 |       sourceService: "fireline-sim-worker",
 414 |       traceId,
 415 |       missionId,
 416 |       scenarioId: scenario.scenarioId,
 417 |       runId,
 418 |       idempotencyKey: `${runId}:COMPLETE`,
 419 |       payload: {
 420 |         burnedHectares: run.metrics?.burnedHectares,
 421 |         contained: run.metrics?.contained,
 422 |         wallClockRuntimeMs: run.metrics?.wallClockRuntimeMs,
 423 |       },
 424 |       evidenceRefs: [runId, scenario.configHash],
 425 |     });
 426 | 
 427 |     this.recordAudit({
 428 |       actor,
 429 |       role: "OPERATOR",
 430 |       tier: "EXECUTE",
 431 |       action: "RUN_SIMULATION",
 432 |       target: runId,
 433 |       outcome: "COMPLETED",
 434 |       detail: `${scenario.strategyId}, seed ${scenario.randomSeed}, ${run.metrics?.burnedHectares} ha`,
 435 |     });
 436 | 
 437 |     this.persist();
 438 |     return run;
 439 |   }
 440 | 
 441 |   runFairComparison(baseScenarioInput: ScenarioConfig, actor = "operator") {
 442 |     const dataset = this.datasets.get(baseScenarioInput.datasetVersionId);
 443 |     if (!dataset) {
 444 |       throw new Error(`Dataset version ${baseScenarioInput.datasetVersionId} not found`);
 445 |     }
 446 |     const baseScenario = snapScenarioToDataset(dataset, baseScenarioInput);
 447 |     const comparisonId = makeId("CMP");
 448 |     const { comparison, runs } = compareScenariosFairly({
 449 |       dataset,
 450 |       baseScenario,
 451 |       comparisonId,
 452 |     });
 453 |     this.scenarios.set(baseScenario.scenarioId, baseScenario);
 454 |     for (const r of runs) {
 455 |       this.runs.set(r.runId, r);
 456 |       this.scenarios.set(r.scenario.scenarioId, r.scenario);
 457 |     }
 458 |     this.comparisons.set(comparisonId, comparison);
 459 | 
 460 |     const bundle = buildAnalystExamplesFromRuns(dataset, runs);
 461 |     this.adaptionBundles.push(bundle);
 462 | 
 463 |     this.agentTasks.unshift({
 464 |       taskId: makeId("TSK"),
 465 |       role: "Evaluation Worker",
 466 |       status: "COMPLETED",
 467 |       providerId: "local-deterministic",
 468 |       modelId: "fireline-evaluator-1.0",
 469 |       latencyMs: Math.round(runs.reduce((a, r) => a + (r.metrics?.wallClockRuntimeMs ?? 0), 0)),
 470 |       estimatedCostUsd: 0,
 471 |       summary: `Fair comparison ${comparisonId}: baseline ${comparison.baselineBurnedHa} ha, optimised ${runs[2].metrics?.burnedHectares} ha (${comparison.optimisedBurnReductionPct ?? "N/A"}% reduction).`,
 472 |       evidenceRefs: [comparisonId, ...runs.map((r) => r.runId)],
 473 |       createdAt: new Date().toISOString(),
 474 |     });
 475 | 
 476 |     this.emitEvent({
 477 |       eventType: "scenario.comparison.completed",
 478 |       sourceService: "fireline-evaluator",
 479 |       traceId: `tr-${comparisonId.toLowerCase()}`,
 480 |       missionId: null,
 481 |       scenarioId: baseScenario.scenarioId,
 482 |       runId: runs[2].runId,
 483 |       idempotencyKey: `${comparisonId}:COMPLETE`,
 484 |       payload: {
 485 |         comparisonId,
 486 |         baselineBurnedHa: comparison.baselineBurnedHa,
 487 |         basicBurnReductionPct: comparison.basicBurnReductionPct,
 488 |         optimisedBurnReductionPct: comparison.optimisedBurnReductionPct,
 489 |       },
 490 |       evidenceRefs: [comparisonId],
 491 |     });
 492 | 
 493 |     this.recordAudit({
 494 |       actor,
 495 |       role: "OPERATOR",
 496 |       tier: "EXECUTE",
 497 |       action: "COMPARE_SCENARIOS_ABC",
 498 |       target: comparisonId,
 499 |       outcome: "COMPLETED",
 500 |       detail: `Baseline ${comparison.baselineBurnedHa} ha vs Optimised ${runs[2].metrics?.burnedHectares} ha`,
 501 |     });
 502 | 
 503 |     this.persist();
 504 |     return { comparison, runs };
 505 |   }
 506 | 
 507 |   getStaticRiskForRun(run: SimulationRun): number[] {
 508 |     const activeSession = this.sessions.get(run.runId) ?? Array.from(this.windShiftSessions.values()).find((s) => s.runId === run.runId);
 509 |     if (activeSession) {
 510 |       return activeSession.dynamicRiskLayer;
 511 |     }
 512 |     const ds = this.datasets.get(run.datasetVersionId);
 513 |     if (!ds) return new Array(4096).fill(0);
 514 |     return computeStaticRiskLayer(ds, run.scenario);
 515 |   }
 516 | 
 517 |   // Persistent stateful interactive run session (retains SimulationStateInternal & runtimeEnvironment)
 518 |   createInteractiveRun(scenarioInput: ScenarioConfig, actor = "operator"): SimulationRun {
 519 |     const dataset = this.datasets.get(scenarioInput.datasetVersionId);
 520 |     if (!dataset) throw new Error("Dataset not found");
 521 |     const scenario = snapScenarioToDataset(dataset, scenarioInput);
 522 |     const runId = makeId("RUN");
 523 |     const missionId = makeId("MIS");
 524 |     const session = createWindShiftSession({
 525 |       missionId,
 526 |       runId,
 527 |       title: `Interactive: ${scenario.name}`,
 528 |       dataset,
 529 |       scenario,
 530 |     });
 531 |     this.scenarios.set(scenario.scenarioId, scenario);
 532 |     this.sessions.set(runId, session);
 533 |     this.runs.set(runId, session.run);
 534 | 
 535 |     this.missions.set(missionId, {
 536 |       missionId,
 537 |       title: `Interactive Run: ${scenario.name}`,
 538 |       intent: `Step-by-step execution (${scenario.strategyId}, ${scenario.durationMinutes} min)`,
 539 |       state: "PAUSED",
 540 |       runId,
 541 |       actor,
 542 |       createdAt: session.createdAt,
 543 |       updatedAt: session.updatedAt,
 544 |       history: [
 545 |         {
 546 |           at: session.createdAt,
 547 |           from: "PROPOSED",
 548 |           to: "PAUSED",
 549 |           actor,
 550 |           reason: "Persistent stateful simulation session initialized",
 551 |           traceId: `tr-${runId.toLowerCase()}`,
 552 |         },
 553 |       ],
 554 |     });
 555 |     this.persist();
 556 |     return session.run;
 557 |   }
 558 | 
 559 |   stepRun(runId: string, actor = "operator"): { run: SimulationRun; snapshot: TickSnapshot; checkpointCreated: boolean } {
 560 |     const session = this.sessions.get(runId);
 561 |     if (!session) {
 562 |       throw new Error(`No active stateful simulation session for run ${runId}`);
 563 |     }
 564 |     const dataset = this.datasets.get(session.datasetVersionId);
 565 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 566 | 
 567 |     const prevUnits = new Map(session.internalState.units.map((u) => [u.unitId, { state: u.state, assign: u.currentAssignmentId }]));
 568 |     const { snapshot, checkpointCreated } = stepSessionTick(dataset, session);
 569 |     this.runs.set(runId, session.run);
 570 |     const traceId = `tr-step-${runId.toLowerCase()}-t${session.currentTick}`;
 571 | 
 572 |     this.emitEvent({
 573 |       eventType: "simulation.step.completed",
 574 |       sourceService: "fireline-sim-worker",
 575 |       traceId,
 576 |       missionId: session.missionId,
 577 |       scenarioId: session.scenario.scenarioId,
 578 |       runId,
 579 |       idempotencyKey: `${runId}:STEP:${session.currentTick}`,
 580 |       payload: {
 581 |         tick: session.currentTick,
 582 |         simulatedMinutes: session.currentSimulatedMinutes,
 583 |         burnedHectares: snapshot.summary.burnedHectares,
 584 |         burningCells: snapshot.summary.burningCells,
 585 |         windSpeedMps: snapshot.summary.windSpeedMps,
 586 |         windFromDeg: snapshot.summary.windFromDeg,
 587 |         invariantsPassed: session.lastInvariantAudit.passed,
 588 |       },
 589 |       evidenceRefs: [runId, snapshot.summary.stateHash],
 590 |     });
 591 | 
 592 |     for (const u of session.internalState.units) {
 593 |       const prev = prevUnits.get(u.unitId);
 594 |       if (prev && prev.state !== u.state) {
 595 |         this.emitEvent({
 596 |           eventType: "unit.state.changed",
 597 |           sourceService: "fireline-sim-worker",
 598 |           traceId,
 599 |           missionId: session.missionId,
 600 |           scenarioId: session.scenario.scenarioId,
 601 |           runId,
 602 |           idempotencyKey: `${runId}:USTATE:${session.currentTick}:${u.unitId}:${u.state}`,
 603 |           payload: { unitId: u.unitId, from: prev.state, to: u.state, position: u.position, failed: Boolean(u.failed) },
 604 |           evidenceRefs: [runId, u.unitId],
 605 |         });
 606 |       }
 607 |       if (prev && prev.assign !== u.currentAssignmentId && u.currentAssignmentId) {
 608 |         this.emitEvent({
 609 |           eventType: "unit.assignment.changed",
 610 |           sourceService: "fireline-sim-worker",
 611 |           traceId,
 612 |           missionId: session.missionId,
 613 |           scenarioId: session.scenario.scenarioId,
 614 |           runId,
 615 |           idempotencyKey: `${runId}:UASN:${session.currentTick}:${u.unitId}:${u.currentAssignmentId}`,
 616 |           payload: { unitId: u.unitId, assignmentId: u.currentAssignmentId, target: u.targetCoord, frontId: u.frontId ?? null },
 617 |           evidenceRefs: [runId, u.unitId, u.currentAssignmentId],
 618 |         });
 619 |       }
 620 |     }
 621 | 
 622 |     if (checkpointCreated) {
 623 |       this.emitEvent({
 624 |         eventType: "mission.checkpoint.created",
 625 |         sourceService: "fireline-wind-shift",
 626 |         traceId,
 627 |         missionId: session.missionId,
 628 |         scenarioId: session.scenario.scenarioId,
 629 |         runId,
 630 |         idempotencyKey: `${session.missionId}:CHK:${checkpointCreated.tick}`,
 631 |         payload: {
 632 |           checkpointId: checkpointCreated.checkpointId,
 633 |           tick: checkpointCreated.tick,
 634 |           simulatedMinutes: checkpointCreated.simulatedMinutes,
 635 |           stateHash: checkpointCreated.stateHash,
 636 |           burnedHectares: checkpointCreated.burnedHectares,
 637 |         },
 638 |         evidenceRefs: [runId, checkpointCreated.checkpointId],
 639 |       });
 640 |     }
 641 | 
 642 |     if (session.status === "COMPLETED") {
 643 |       const m = this.missions.get(session.missionId);
 644 |       if (m) {
 645 |         m.state = "COMPLETED";
 646 |         m.updatedAt = session.updatedAt;
 647 |       }
 648 |       this.recordAudit({
 649 |         actor,
 650 |         role: "OPERATOR",
 651 |         tier: "EXECUTE",
 652 |         action: "COMPLETE_STATEFUL_RUN",
 653 |         target: runId,
 654 |         outcome: "COMPLETED",
 655 |         detail: `Reached T+${session.currentSimulatedMinutes}m (${snapshot.summary.burnedHectares} ha)`,
 656 |       });
 657 |     }
 658 | 
 659 |     return { run: session.run, snapshot, checkpointCreated: Boolean(checkpointCreated) };
 660 |   }
 661 | 
 662 |   pauseRun(runId: string, actor = "operator"): SimulationRun {
 663 |     const session = this.sessions.get(runId);
 664 |     if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
 665 |     if (session.status !== "COMPLETED") {
 666 |       session.status = "PAUSED";
 667 |       session.run.status = "PAUSED";
 668 |       session.updatedAt = new Date().toISOString();
 669 |       session.run.updatedAt = session.updatedAt;
 670 |       this.emitEvent({
 671 |         eventType: "simulation.run.paused",
 672 |         sourceService: "fireline-sim-worker",
 673 |         traceId: `tr-pause-${runId.toLowerCase()}`,
 674 |         missionId: session.missionId,
 675 |         scenarioId: session.scenario.scenarioId,
 676 |         runId,
 677 |         idempotencyKey: `${runId}:PAUSE:${Date.now()}`,
 678 |         payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
 679 |         evidenceRefs: [runId],
 680 |       });
 681 |       this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "PAUSE_RUN", target: runId, outcome: "COMPLETED", detail: `Paused at tick ${session.currentTick}` });
 682 |     }
 683 |     return session.run;
 684 |   }
 685 | 
 686 |   resumeRun(runId: string, actor = "operator"): SimulationRun {
 687 |     const session = this.sessions.get(runId);
 688 |     if (!session) throw new Error(`No active stateful simulation session for run ${runId}`);
 689 |     if (session.status !== "COMPLETED") {
 690 |       session.status = "RUNNING";
 691 |       session.run.status = "RUNNING";
 692 |       session.updatedAt = new Date().toISOString();
 693 |       session.run.updatedAt = session.updatedAt;
 694 |       this.emitEvent({
 695 |         eventType: "simulation.run.resumed",
 696 |         sourceService: "fireline-sim-worker",
 697 |         traceId: `tr-resume-${runId.toLowerCase()}`,
 698 |         missionId: session.missionId,
 699 |         scenarioId: session.scenario.scenarioId,
 700 |         runId,
 701 |         idempotencyKey: `${runId}:RESUME:${Date.now()}`,
 702 |         payload: { tick: session.currentTick, simulatedMinutes: session.currentSimulatedMinutes },
 703 |         evidenceRefs: [runId],
 704 |       });
 705 |       this.recordAudit({ actor, role: "OPERATOR", tier: "EXECUTE", action: "RESUME_RUN", target: runId, outcome: "COMPLETED", detail: `Resumed at tick ${session.currentTick}` });
 706 |     }
 707 |     return session.run;
 708 |   }
 709 | 
 710 |   startWindShiftMission(
 711 |     scenarioInput: ScenarioConfig,
 712 |     disruptionConfig?: Partial<WindShiftDisruptionConfig>,
 713 |     title?: string,
 714 |     actor = "operator",
 715 |   ): WindShiftMissionState {
 716 |     const dataset = this.datasets.get(scenarioInput.datasetVersionId);
 717 |     if (!dataset) throw new Error(`Dataset ${scenarioInput.datasetVersionId} not found`);
 718 |     if (dataset.readiness.status === "BLOCKED") {
 719 |       throw new Error(`Dataset ${dataset.datasetVersionId} is BLOCKED`);
 720 |     }
 721 |     const longScenario = snapScenarioToDataset(dataset, {
 722 |       ...scenarioInput,
 723 |       durationMinutes: Math.max(scenarioInput.durationMinutes, WIND_SHIFT_DEFAULT_DURATION_MIN),
 724 |     });
 725 |     const missionId = makeId("WMS");
 726 |     const runId = makeId("RUN");
 727 |     const session = createWindShiftSession({
 728 |       missionId,
 729 |       runId,
 730 |       title: title ?? "Mission 01: The Wind Shift (12th-Hour Challenge)",
 731 |       dataset,
 732 |       scenario: longScenario,
 733 |       disruptionConfig,
 734 |     });
 735 | 
 736 |     this.scenarios.set(longScenario.scenarioId, longScenario);
 737 |     this.sessions.set(runId, session);
 738 |     this.windShiftSessions.set(missionId, session);
 739 |     this.runs.set(runId, session.run);
 740 | 
 741 |     this.missions.set(missionId, {
 742 |       missionId,
 743 |       title: session.title,
 744 |       intent: `Run ${longScenario.durationMinutes}m stateful simulation with scheduled disruption at T+${session.disruptionConfig.eventAtMinute}m`,
 745 |       state: "READY",
 746 |       runId,
 747 |       actor,
 748 |       createdAt: session.createdAt,
 749 |       updatedAt: session.updatedAt,
 750 |       history: [
 751 |         {
 752 |           at: session.createdAt,
 753 |           from: "PROPOSED",
 754 |           to: "READY",
 755 |           actor,
 756 |           reason: "Mission 01 stateful session created",
 757 |           traceId: `tr-${missionId.toLowerCase()}`,
 758 |         },
 759 |       ],
 760 |     });
 761 | 
 762 |     this.emitEvent({
 763 |       eventType: "simulation.run.started",
 764 |       sourceService: "fireline-wind-shift",
 765 |       traceId: `tr-${missionId.toLowerCase()}`,
 766 |       missionId,
 767 |       scenarioId: longScenario.scenarioId,
 768 |       runId,
 769 |       idempotencyKey: `${missionId}:START`,
 770 |       payload: {
 771 |         missionType: "WIND_SHIFT",
 772 |         totalTicks: session.totalTicks,
 773 |         durationMinutes: longScenario.durationMinutes,
 774 |         disruptionAtMinute: session.disruptionConfig.eventAtMinute,
 775 |       },
 776 |       evidenceRefs: [missionId, runId, longScenario.configHash],
 777 |     });
 778 | 
 779 |     this.recordAudit({
 780 |       actor,
 781 |       role: "OPERATOR",
 782 |       tier: "EXECUTE",
 783 |       action: "START_WIND_SHIFT_MISSION",
 784 |       target: missionId,
 785 |       outcome: "COMPLETED",
 786 |       detail: `${runId}, duration ${longScenario.durationMinutes}m, disruption @ T+${session.disruptionConfig.eventAtMinute}m`,
 787 |     });
 788 | 
 789 |     return serializeMissionState(dataset, session);
 790 |   }
 791 | 
 792 |   getWindShiftMissionState(missionId: string): WindShiftMissionState {
 793 |     const session = this.windShiftSessions.get(missionId);
 794 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 795 |     const dataset = this.datasets.get(session.datasetVersionId);
 796 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 797 |     return serializeMissionState(dataset, session);
 798 |   }
 799 | 
 800 |   updateWindShiftEnvironment(
 801 |     missionId: string,
 802 |     patch: {
 803 |       windSpeedMps?: number;
 804 |       windFromDeg?: number;
 805 |       windShiftPerHourDeg?: number;
 806 |       temperatureC?: number;
 807 |       relativeHumidityPct?: number;
 808 |       precipitationMmPerHr?: number;
 809 |       note?: string;
 810 |     },
 811 |     actor = "operator",
 812 |   ): WindShiftMissionState {
 813 |     const session = this.windShiftSessions.get(missionId);
 814 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 815 |     const dataset = this.datasets.get(session.datasetVersionId);
 816 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 817 | 
 818 |     const env = session.runtimeEnvironment;
 819 |     const prevFrom = env.windFromDeg;
 820 |     const prevSpeed = env.windSpeedMps;
 821 |     env.previousWindFromDeg = prevFrom;
 822 |     env.previousWindSpeedMps = prevSpeed;
 823 | 
 824 |     if (patch.windSpeedMps !== undefined) env.windSpeedMps = Math.max(0.5, Math.min(45, Math.round(patch.windSpeedMps * 100) / 100));
 825 |     if (patch.windFromDeg !== undefined) env.windFromDeg = Math.round((((patch.windFromDeg % 360) + 360) % 360) * 100) / 100;
 826 |     if (patch.windShiftPerHourDeg !== undefined) env.windShiftPerHourDeg = Math.max(-90, Math.min(90, patch.windShiftPerHourDeg));
 827 |     if (patch.temperatureC !== undefined) env.temperatureC = Math.max(-10, Math.min(55, patch.temperatureC));
 828 |     if (patch.relativeHumidityPct !== undefined) env.relativeHumidityPct = Math.max(5, Math.min(100, patch.relativeHumidityPct));
 829 |     if (patch.precipitationMmPerHr !== undefined) env.precipitationMmPerHr = Math.max(0, Math.min(30, patch.precipitationMmPerHr));
 830 | 
 831 |     env.overrideActive = true;
 832 |     env.updatedAtTick = session.currentTick;
 833 |     env.updatedAtMin = session.currentSimulatedMinutes;
 834 |     env.history.push({
 835 |       tick: session.currentTick,
 836 |       simulatedMinutes: session.currentSimulatedMinutes,
 837 |       windSpeedMps: env.windSpeedMps,
 838 |       windFromDeg: env.windFromDeg,
 839 |       temperatureC: env.temperatureC,
 840 |       relativeHumidityPct: env.relativeHumidityPct,
 841 |       precipitationMmPerHr: env.precipitationMmPerHr,
 842 |       source: "OPERATOR_UPDATE",
 843 |       note: patch.note ?? `Operator updated environment: ${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s`,
 844 |     });
 845 |     session.internalState.runtimeEnvironment = env;
 846 |     session.updatedAt = new Date().toISOString();
 847 | 
 848 |     // Recompute current snapshot summary wind & dynamic risk without altering burned history or clock
 849 |     const lastSnap = session.run.latestSnapshot;
 850 |     if (lastSnap) {
 851 |       lastSnap.summary.windSpeedMps = env.windSpeedMps;
 852 |       lastSnap.summary.windFromDeg = env.windFromDeg;
 853 |     }
 854 |     session.interventionHistory.push({
 855 |       interventionId: `INT-ENV-${session.currentTick}-${Date.now().toString(36).slice(-4)}`,
 856 |       kind: Math.abs(env.windFromDeg - prevFrom) > 1 ? "WIND_REVERSAL" : "WIND_SPEED_SPIKE",
 857 |       tick: session.currentTick,
 858 |       simulatedMinutes: session.currentSimulatedMinutes,
 859 |       appliedAt: session.updatedAt,
 860 |       detail: patch.note ?? `Live environment: ${env.windSpeedMps} m/s from ${env.windFromDeg}°, ${env.temperatureC}°C, ${env.relativeHumidityPct}% RH, rain ${env.precipitationMmPerHr} mm/hr`,
 861 |       before: { windFromDeg: prevFrom, windSpeedMps: prevSpeed },
 862 |       after: {
 863 |         windFromDeg: env.windFromDeg,
 864 |         windSpeedMps: env.windSpeedMps,
 865 |         temperatureC: env.temperatureC,
 866 |         relativeHumidityPct: env.relativeHumidityPct,
 867 |         precipitationMmPerHr: env.precipitationMmPerHr,
 868 |       },
 869 |     });
 870 | 
 871 |     this.emitEvent({
 872 |       eventType: "mission.wind.changed",
 873 |       sourceService: "fireline-wind-control",
 874 |       traceId: `tr-env-${missionId.toLowerCase()}-${Date.now()}`,
 875 |       missionId,
 876 |       scenarioId: session.scenario.scenarioId,
 877 |       runId: session.runId,
 878 |       idempotencyKey: `${missionId}:ENV:${Date.now()}`,
 879 |       payload: {
 880 |         previousWindFromDeg: prevFrom,
 881 |         windFromDeg: env.windFromDeg,
 882 |         previousWindSpeedMps: prevSpeed,
 883 |         windSpeedMps: env.windSpeedMps,
 884 |         temperatureC: env.temperatureC,
 885 |         relativeHumidityPct: env.relativeHumidityPct,
 886 |         precipitationMmPerHr: env.precipitationMmPerHr,
 887 |       },
 888 |       evidenceRefs: [missionId, session.runId],
 889 |     });
 890 |     this.recordAudit({
 891 |       actor,
 892 |       role: "OPERATOR",
 893 |       tier: "EXECUTE",
 894 |       action: "UPDATE_RUNTIME_ENVIRONMENT",
 895 |       target: missionId,
 896 |       outcome: "COMPLETED",
 897 |       detail: `${prevFrom}°/${prevSpeed}m/s → ${env.windFromDeg}°/${env.windSpeedMps}m/s, rain ${env.precipitationMmPerHr}mm/hr`,
 898 |     });
 899 | 
 900 |     return serializeMissionState(dataset, session);
 901 |   }
 902 | 
 903 |   listWindShiftMissions(): WindShiftMissionState[] {
 904 |     return Array.from(this.windShiftSessions.values())
 905 |       .reverse()
 906 |       .map((s) => {
 907 |         const ds = this.datasets.get(s.datasetVersionId);
 908 |         if (!ds) return null;
 909 |         return serializeMissionState(ds, s);
 910 |       })
 911 |       .filter((x): x is WindShiftMissionState => x !== null);
 912 |   }
 913 | 
 914 |   advanceWindShiftMission(missionId: string, targetTick: number, actor = "operator"): WindShiftMissionState {
 915 |     const session = this.windShiftSessions.get(missionId);
 916 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 917 |     const dataset = this.datasets.get(session.datasetVersionId);
 918 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 919 |     const clampedTarget = Math.min(session.totalTicks, Math.max(session.currentTick, targetTick));
 920 |     const traceId = `tr-adv-${missionId.toLowerCase()}`;
 921 |     while (session.currentTick < clampedTarget) {
 922 |       const { checkpointCreated } = stepSessionTick(dataset, session);
 923 |       if (checkpointCreated) {
 924 |         this.emitEvent({
 925 |           eventType: "mission.checkpoint.created",
 926 |           sourceService: "fireline-wind-shift",
 927 |           traceId,
 928 |           missionId,
 929 |           scenarioId: session.scenario.scenarioId,
 930 |           runId: session.runId,
 931 |           idempotencyKey: `${missionId}:CHK:${checkpointCreated.tick}`,
 932 |           payload: {
 933 |             checkpointId: checkpointCreated.checkpointId,
 934 |             tick: checkpointCreated.tick,
 935 |             simulatedMinutes: checkpointCreated.simulatedMinutes,
 936 |             stateHash: checkpointCreated.stateHash,
 937 |             burnedHectares: checkpointCreated.burnedHectares,
 938 |           },
 939 |           evidenceRefs: [missionId, session.runId, checkpointCreated.checkpointId],
 940 |         });
 941 |       }
 942 |     }
 943 |     this.emitEvent({
 944 |       eventType: "simulation.step.completed",
 945 |       sourceService: "fireline-wind-shift",
 946 |       traceId,
 947 |       missionId,
 948 |       scenarioId: session.scenario.scenarioId,
 949 |       runId: session.runId,
 950 |       idempotencyKey: `${session.runId}:ADV:${session.currentTick}`,
 951 |       payload: {
 952 |         tick: session.currentTick,
 953 |         simulatedMinutes: session.currentSimulatedMinutes,
 954 |         burnedHectares: session.run.latestSnapshot.summary.burnedHectares,
 955 |         invariantsPassed: session.lastInvariantAudit.passed,
 956 |       },
 957 |       evidenceRefs: [session.runId, session.run.latestSnapshot.summary.stateHash],
 958 |     });
 959 |     this.recordAudit({
 960 |       actor,
 961 |       role: "OPERATOR",
 962 |       tier: "EXECUTE",
 963 |       action: "ADVANCE_WIND_SHIFT_MISSION",
 964 |       target: missionId,
 965 |       outcome: "COMPLETED",
 966 |       detail: `Advanced to tick ${session.currentTick} (T+${session.currentSimulatedMinutes}m)`,
 967 |     });
 968 |     return serializeMissionState(dataset, session);
 969 |   }
 970 | 
 971 |   disruptWindShiftMission(
 972 |     missionId: string,
 973 |     overrideConfig?: Partial<WindShiftDisruptionConfig>,
 974 |     actor = "operator",
 975 |   ): WindShiftMissionState {
 976 |     const session = this.windShiftSessions.get(missionId);
 977 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
 978 |     const dataset = this.datasets.get(session.datasetVersionId);
 979 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
 980 | 
 981 |     const res = applyWindShiftDisruption(dataset, session, overrideConfig, true);
 982 |     const traceId = `tr-disrupt-${missionId.toLowerCase()}-t${session.currentTick}`;
 983 | 
 984 |     this.emitEvent({
 985 |       eventType: "mission.checkpoint.created",
 986 |       sourceService: "fireline-wind-shift",
 987 |       traceId,
 988 |       missionId,
 989 |       scenarioId: session.scenario.scenarioId,
 990 |       runId: session.runId,
 991 |       idempotencyKey: `${missionId}:CHK:${res.checkpoint.tick}`,
 992 |       payload: { checkpointId: res.checkpoint.checkpointId, tick: res.checkpoint.tick, stateHash: res.checkpoint.stateHash },
 993 |       evidenceRefs: [missionId, res.checkpoint.checkpointId],
 994 |     });
 995 |     this.emitEvent({
 996 |       eventType: "mission.wind.changed",
 997 |       sourceService: "fireline-wind-shift",
 998 |       traceId,
 999 |       missionId,
1000 |       scenarioId: session.scenario.scenarioId,
1001 |       runId: session.runId,
1002 |       idempotencyKey: `${missionId}:WIND:${session.currentTick}`,
1003 |       payload: {
1004 |         previousWindFromDeg: session.runtimeEnvironment.previousWindFromDeg,
1005 |         windFromDeg: session.runtimeEnvironment.windFromDeg,
1006 |         previousWindSpeedMps: session.runtimeEnvironment.previousWindSpeedMps,
1007 |         windSpeedMps: session.runtimeEnvironment.windSpeedMps,
1008 |       },
1009 |       evidenceRefs: [missionId, session.runId],
1010 |     });
1011 |     if (res.failedUnitId) {
1012 |       this.emitEvent({
1013 |         eventType: "unit.state.changed",
1014 |         sourceService: "fireline-wind-shift",
1015 |         traceId,
1016 |         missionId,
1017 |         scenarioId: session.scenario.scenarioId,
1018 |         runId: session.runId,
1019 |         idempotencyKey: `${missionId}:FAIL:${res.failedUnitId}`,
1020 |         payload: { unitId: res.failedUnitId, newState: "UNAVAILABLE", failed: true, reason: "WIND_SHIFT_FAILURE" },
1021 |         evidenceRefs: [missionId, session.runId, res.failedUnitId],
1022 |       });
1023 |     }
1024 |     this.emitEvent({
1025 |       eventType: "mission.ignition.created",
1026 |       sourceService: "fireline-wind-shift",
1027 |       traceId,
1028 |       missionId,
1029 |       scenarioId: session.scenario.scenarioId,
1030 |       runId: session.runId,
1031 |       idempotencyKey: `${missionId}:IGN2:${res.secondaryIgnition.row},${res.secondaryIgnition.col}`,
1032 |       payload: { coord: res.secondaryIgnition, simulatedMinutes: session.currentSimulatedMinutes },
1033 |       evidenceRefs: [missionId, session.runId],
1034 |     });
1035 |     this.emitEvent({
1036 |       eventType: "mission.disruption.applied",
1037 |       sourceService: "fireline-wind-shift",
1038 |       traceId,
1039 |       missionId,
1040 |       scenarioId: session.scenario.scenarioId,
1041 |       runId: session.runId,
1042 |       idempotencyKey: `${missionId}:DISRUPT:${session.currentTick}`,
1043 |       payload: {
1044 |         tick: session.currentTick,
1045 |         simulatedMinutes: session.currentSimulatedMinutes,
1046 |         failedUnitId: res.failedUnitId,
1047 |         secondaryIgnition: res.secondaryIgnition,
1048 |         invariantsPassed: res.invariants.passed,
1049 |       },
1050 |       evidenceRefs: [missionId, session.runId],
1051 |     });
1052 | 
1053 |     this.recordAudit({
1054 |       actor,
1055 |       role: "OPERATOR",
1056 |       tier: "EXECUTE",
1057 |       action: "APPLY_WIND_SHIFT_DISRUPTION",
1058 |       target: missionId,
1059 |       outcome: "COMPLETED",
1060 |       detail: `Wind ${session.runtimeEnvironment.windFromDeg}°/${session.runtimeEnvironment.windSpeedMps} m/s, failed ${res.failedUnitId}, 2nd ign (${res.secondaryIgnition.row},${res.secondaryIgnition.col})`,
1061 |     });
1062 | 
1063 |     return serializeMissionState(dataset, session);
1064 |   }
1065 | 
1066 |   replanWindShiftMission(missionId: string, actor = "alex-adaptive-dispatch"): WindShiftMissionState {
1067 |     const session = this.windShiftSessions.get(missionId);
1068 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1069 |     const dataset = this.datasets.get(session.datasetVersionId);
1070 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1071 | 
1072 |     const res = executeMissionReplan(dataset, session);
1073 |     const traceId = `tr-replan-${missionId.toLowerCase()}-t${session.currentTick}`;
1074 | 
1075 |     for (const asn of res.record.assignmentsCreated) {
1076 |       this.emitEvent({
1077 |         eventType: "unit.assignment.changed",
1078 |         sourceService: "fireline-adaptive-dispatch",
1079 |         traceId,
1080 |         missionId,
1081 |         scenarioId: session.scenario.scenarioId,
1082 |         runId: session.runId,
1083 |         idempotencyKey: `${missionId}:ASN:${asn.assignmentId}`,
1084 |         payload: {
1085 |           unitId: asn.unitId,
1086 |           assignmentId: asn.assignmentId,
1087 |           target: asn.target,
1088 |           routeDistanceM: asn.routeDistanceM,
1089 |           strategyId: asn.strategyId,
1090 |         },
1091 |         evidenceRefs: [missionId, session.runId, asn.assignmentId],
1092 |       });
1093 |     }
1094 | 
1095 |     this.emitEvent({
1096 |       eventType: "simulation.replan.completed",
1097 |       sourceService: "fireline-adaptive-dispatch",
1098 |       traceId,
1099 |       missionId,
1100 |       scenarioId: session.scenario.scenarioId,
1101 |       runId: session.runId,
1102 |       idempotencyKey: `${missionId}:RPL:${res.record.replanId}`,
1103 |       payload: {
1104 |         replanId: res.record.replanId,
1105 |         strategySelected: res.record.strategySelected,
1106 |         replanningTimeMs: res.record.replanningTimeMs,
1107 |         objectiveScoreJ: res.record.objectiveScoreJ,
1108 |         assignmentsCount: res.record.assignmentsCreated.length,
1109 |         reassignedCount: res.record.reassignedUnitIds.length,
1110 |         uncoveredFronts: res.record.resourceDeficits.uncoveredFrontIds,
1111 |       },
1112 |       evidenceRefs: [missionId, session.runId, res.record.replanId],
1113 |     });
1114 | 
1115 |     this.recordAudit({
1116 |       actor,
1117 |       role: "TACTICAL_AI",
1118 |       tier: "EXECUTE",
1119 |       action: "AUTONOMOUS_REPLAN",
1120 |       target: missionId,
1121 |       outcome: "COMPLETED",
1122 |       detail: `${res.record.strategySelected} in ${res.record.replanningTimeMs} ms (${res.record.assignmentsCreated.length} assigned, ${res.record.reassignedUnitIds.length} retargeted)`,
1123 |     });
1124 | 
1125 |     return serializeMissionState(dataset, session);
1126 |   }
1127 | 
1128 |   getWindShiftEvaluation(missionId: string): WindShiftEvaluationMetrics {
1129 |     const session = this.windShiftSessions.get(missionId);
1130 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1131 |     const dataset = this.datasets.get(session.datasetVersionId);
1132 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1133 |     const metrics = evaluateLiveMission(dataset, session);
1134 |     this.emitEvent({
1135 |       eventType: "mission.evaluation.updated",
1136 |       sourceService: "fireline-evaluator",
1137 |       traceId: `tr-eval-${missionId.toLowerCase()}`,
1138 |       missionId,
1139 |       scenarioId: session.scenario.scenarioId,
1140 |       runId: session.runId,
1141 |       idempotencyKey: `${missionId}:EVAL:${session.currentTick}`,
1142 |       payload: {
1143 |         additionalBurnedHectares: metrics.additionalBurnedHectares,
1144 |         replanningLatencyMs: metrics.replanningLatencyMs,
1145 |         frontCoveragePct: metrics.frontCoveragePct,
1146 |         invariantsPassed: metrics.invariants.passed,
1147 |       },
1148 |       evidenceRefs: [missionId, session.runId],
1149 |     });
1150 |     return metrics;
1151 |   }
1152 | 
1153 |   getWindShiftComparison(missionId: string, recompute = false): WindShiftComparisonResult {
1154 |     const session = this.windShiftSessions.get(missionId);
1155 |     if (!session) throw new Error(`Wind Shift mission ${missionId} not found`);
1156 |     const dataset = this.datasets.get(session.datasetVersionId);
1157 |     if (!dataset) throw new Error(`Dataset ${session.datasetVersionId} not found`);
1158 |     const result =
1159 |       !recompute && session.comparison
1160 |         ? session.comparison
1161 |         : runFairWindShiftComparison(dataset, session);
1162 |     this.emitEvent({
1163 |       eventType: "mission.evaluation.updated",
1164 |       sourceService: "fireline-evaluator",
1165 |       traceId: `tr-wcmp-${missionId.toLowerCase()}`,
1166 |       missionId,
1167 |       scenarioId: session.scenario.scenarioId,
1168 |       runId: session.runId,
1169 |       idempotencyKey: `${missionId}:WCMP:${result.comparisonId}`,
1170 |       payload: {
1171 |         comparisonId: result.comparisonId,
1172 |         deltaBurnedHaSaved: result.deltaBurnedHaSaved,
1173 |         deltaBurnedPct: result.deltaBurnedPct,
1174 |         fairnessVerified: result.fairnessVerified,
1175 |       },
1176 |       evidenceRefs: [missionId, result.comparisonId, result.checkpointId],
1177 |     });
1178 |     return result;
1179 |   }
1180 | 
1181 |   summarizeRunForList(run: SimulationRun): Omit<SimulationRun, "snapshots"> & { snapshotCount: number; latestSnapshot: TickSnapshot } {
1182 |     const { snapshots, ...rest } = run;
1183 |     return {
1184 |       ...rest,
1185 |       snapshotCount: snapshots.length,
1186 |     };
1187 |   }
1188 | 
1189 |   evaluateAndRecordTriggers(
1190 |     dataset: DatasetVersion,
1191 |     run: SimulationRun,
1192 |     plan: AutonomousDispatchPlan,
1193 |     actor = "alex-trigger-engine",
1194 |   ): { report: ProactiveIntelligenceReport; historyEntry: TriggerHistoryEntry; escalationMissionId: string | null } {
1195 |     const report = evaluateProactiveIntelligence({
1196 |       dataset,
1197 |       run,
1198 |       plan,
1199 |       policy: this.triggerPolicy,
1200 |     });
1201 |     const traceId = `tr-trg-${Date.now().toString(36)}`;
1202 |     let escalationMissionId: string | null = null;
1203 |     const fired = report.triggers.filter((t) => t.fired);
1204 |     const highAlerts = fired.filter((t) => t.severity === "CRITICAL" || t.severity === "WARNING");
1205 | 
1206 |     if (report.criticalCount > 0 && this.triggerPolicy.autoCreateMissionOnCritical) {
1207 |       const existing = Array.from(this.missions.values()).find(
1208 |         (m) => m.runId === run.runId && m.actor === "alex-trigger-engine" && m.state === "PROPOSED",
1209 |       );
1210 |       if (existing) {
1211 |         escalationMissionId = existing.missionId;
1212 |       } else {
1213 |         escalationMissionId = makeId("MIS");
1214 |         const now = new Date().toISOString();
1215 |         const critTitles = fired
1216 |           .filter((t) => t.severity === "CRITICAL")
1217 |           .map((t) => t.title)
1218 |           .join(", ");
1219 |         this.missions.set(escalationMissionId, {
1220 |           missionId: escalationMissionId,
1221 |           title: `CRITICAL Trigger Escalation — ${run.runId}`,
1222 |           intent: `Autonomous trigger escalation (${report.behavior.threatScore}/100 ${report.behavior.threatLevel}): ${critTitles}.`,
1223 |           state: "PROPOSED",
1224 |           runId: run.runId,
1225 |           actor: "alex-trigger-engine",
1226 |           createdAt: now,
1227 |           updatedAt: now,
1228 |           history: [
1229 |             {
1230 |               at: now,
1231 |               from: "PROPOSED",
1232 |               to: "PROPOSED",
1233 |               actor,
1234 |               reason: `Auto-proposed on ${report.criticalCount} CRITICAL trigger(s)`,
1235 |               traceId,
1236 |             },
1237 |           ],
1238 |         });
1239 |       }
1240 |     }
1241 | 
1242 |     for (const trg of highAlerts) {
1243 |       this.emitEvent({
1244 |         eventType: "trigger.alert.fired",
1245 |         sourceService: "fireline-proactive-triggers",
1246 |         traceId,
1247 |         missionId: escalationMissionId,
1248 |         scenarioId: run.scenario.scenarioId,
1249 |         runId: run.runId,
1250 |         idempotencyKey: `TRG:${run.runId}:${report.tick}:${trg.triggerId}:${trg.severity}`,
1251 |         payload: {
1252 |           triggerId: trg.triggerId,
1253 |           title: trg.title,
1254 |           severity: trg.severity,
1255 |           metricValue: trg.metricValue,
1256 |           thresholdLabel: trg.thresholdLabel,
1257 |           recommendedAction: trg.recommendedAction,
1258 |           actionType: trg.actionType,
1259 |           threatScore: report.behavior.threatScore,
1260 |         },
1261 |         evidenceRefs: [run.runId, `${run.runId}:TICK:${report.tick}`, trg.triggerId],
1262 |       });
1263 |     }
1264 | 
1265 |     const historyEntry: TriggerHistoryEntry = {
1266 |       evalId: makeId("TRG"),
1267 |       evaluatedAt: report.evaluatedAt,
1268 |       runId: run.runId,
1269 |       tick: report.tick,
1270 |       threatScore: report.behavior.threatScore,
1271 |       threatLevel: report.behavior.threatLevel,
1272 |       firedCount: report.firedCount,
1273 |       criticalCount: report.criticalCount,
1274 |       warningCount: report.warningCount,
1275 |       highestSeverity: report.highestSeverity,
1276 |       firedIds: fired.map((t) => t.triggerId),
1277 |       escalationMissionId,
1278 |     };
1279 |     this.triggerHistory.unshift(historyEntry);
1280 |     this.triggerHistory = this.triggerHistory.slice(0, 50);
1281 | 
1282 |     if (highAlerts.length > 0 || report.escalationRequired) {
1283 |       this.agentTasks.unshift({
1284 |         taskId: makeId("TSK"),
1285 |         role: "Tactical Planning Worker",
1286 |         status: report.criticalCount > 0 ? "DEGRADED" : "COMPLETED",
1287 |         providerId: "local-deterministic",
1288 |         modelId: "fireline-proactive-triggers-1.0",
1289 |         latencyMs: 3,
1290 |         estimatedCostUsd: 0,
1291 |         summary: `Threat ${report.behavior.threatScore}/100 (${report.behavior.threatLevel}) · ${report.firedCount} trigger(s) fired (${report.criticalCount} CRITICAL, ${report.warningCount} WARNING) · ${report.behavior.crownFireRegime} regime, spot ${report.behavior.maxSpotDistanceM} m.`,
1292 |         evidenceRefs: [run.runId, historyEntry.evalId, ...fired.map((t) => t.triggerId)],
1293 |         createdAt: report.evaluatedAt,
1294 |       });
1295 |     }
1296 | 
1297 |     this.recordAudit({
1298 |       actor,
1299 |       role: "TACTICAL_AI",
1300 |       tier: escalationMissionId ? "EXECUTE" : "SUGGEST",
1301 |       action: "EVALUATE_PROACTIVE_TRIGGERS",
1302 |       target: run.runId,
1303 |       outcome: "COMPLETED",
1304 |       detail: `Threat ${report.behavior.threatScore}/100, fired ${report.firedCount} (${report.criticalCount} CRIT, ${report.warningCount} WARN)${escalationMissionId ? ` → ${escalationMissionId}` : ""}`,
1305 |     });
1306 | 
1307 |     this.persist();
1308 |     return { report, historyEntry, escalationMissionId };
1309 |   }
1310 | }
1311 | 
1312 | export const store = new FirelineStore();
1313 | 
```
