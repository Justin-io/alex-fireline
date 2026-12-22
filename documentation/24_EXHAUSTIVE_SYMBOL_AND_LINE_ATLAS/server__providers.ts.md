# Line-by-Line Atlas: `server/providers.ts`

- **File**: [`server/providers.ts`](../../server/providers.ts)
- **Total Lines**: `945`
- **Imports**: `10` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `8` · **Constants**: `0`



## Imports
- `L6–L6`: `import { GoogleGenAI } from "@google/genai";`
- `L7–L7`: `import { ProviderDescriptor, SimulationRun } from "../src/core/contracts";`
- `L8–L8`: `import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";`
- `L9–L9`: `import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";`
- `L10–L10`: `import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";`
- `L11–L11`: `import { getAntigravityCliStatus } from "./antigravityCleaner";`
- `L12–L12`: `import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";`
- `L13–L19`: `import {   getSectionSpec,   getViewSpec,   resolveNavigationTarget,   SYSTEM_TOUR_STEPS,   SYSTEM_VIEWS, } from "../src/core/systemGuide";`
- `L20–L20`: `import { parseAlexControlCommands, type AlexControlAction } from "../src/core/alexControl";`
- `L21–L21`: `import { store } from "./store";`

## Types, Interfaces & Enums
### export interface `RoutingCandidate` (`L204–L210`)
- **Body (5 lines)**: `providerId: string;`, `name: string;`, `eligible: boolean;`, `score: number;`, `ineligibleReason?: string;`

### export interface `AnalystStructuredReport` (`L270–L282`)
- **Body (11 lines)**: `schemaVersion: "1.0";`, `taskType: string;`, `providerUsed: string;`, `modelId: string;`, `riskClass: "LOW" \| "MODERATE" \| "HIGH" \| "CRITICAL";`, `primaryFactors: string[];`, `explanation: string;`, `limitations: string[];`, `evidenceRefs: string[];`, `fallbackUsed: boolean;`, `latencyMs: number;`

### export interface `AlexCommandResult` (`L457–L469`)
- **Comment**: Deterministic ALEX Command Interpreter & Tool Executor. Conversation state is completely separate from simulation execution state.
- **Body (11 lines)**: `replyText: string;`, `toolInvoked: string \| null;`, `providerUsed: string;`, `evidenceRefs: string[];`, `suggestedView?: string;`, `suggestedSection?: string;`, `sectionTitle?: string;`, `headingMatch?: string;`, `tourStep?: number;`, `controlActions?: AlexControlAction[];`, `data?: Record<string, unknown>;`

## Function, Class & Component Breakdown
### function `getGeminiClient` (`L25–L37`, 13 lines)
```ts
function getGeminiClient(): GoogleGenAI | null
```
- **Calls**: `GoogleGenAI`, `trim`

### function `isKeyConfigured` (`L39–L45`, 7 lines)
```ts
function isKeyConfigured(envName: string): boolean
```
- **Calls**: `startsWith`, `trim`

### export function `getProviderDescriptors` (`L47–L202`, 156 lines)
```ts
export function getProviderDescriptors(): ProviderDescriptor[]
```
- **Calls**: `ANTIGRAVITY_CLI_PATH`, `API`, `Cleaner`, `communication`, `getAntigravityCliStatus`, `isKeyConfigured`

### export function `rankProvidersForCapability` (`L213–L263`, 51 lines)
```ts
export function rankProvidersForCapability(requiredCapability: string): RoutingCandidate[]
```
- **Comment**: Canonical weighted capability scoring formula from the blueprint
- **Calls**: `getProviderDescriptors`, `includes`, `map`, `min`, `round`, `sort`

### export function `checkBudgetGate` (`L266–L268`, 3 lines)
```ts
export function checkBudgetGate(estimatedCostUsd: number): boolean
```
- **Comment**: Budget gate check (application-level cost guard)
- **Calls**: *(none)*

### export async function `generateFirelineAnalystReport` (`L287–L453`, 167 lines)
```ts
export async function generateFirelineAnalystReport(
  run: SimulationRun,
  question: string,
): Promise<AnalystStructuredReport>
```
- **Comment**: Generate an evidence-backed explanation for a simulation run. Uses server-side Gemini (ai.interactions.create) when online & configured, otherwise falls back explicitly to the local deterministic analyst.
- **Calls**: `approximation`, `checkBudgetGate`, `create`, `get`, `getGeminiClient`, `ha`, `isArray`, `localFallback`, `max`, `now`, `parse`, `recordTelemetry`, `round`, `slice`, `stringify`, `ticks`, `trim`, `unavailable`

### function `summarizeViewLive` (`L471–L509`, 39 lines)
```ts
function summarizeViewLive(
  viewId: string,
  ctx: ReturnType<typeof buildFullSystemContext>,
): string
```
- **Calls**: `datasets`, `find`, `fired`, `ha`, `join`, `map`, `toFixed`

### export async function `processAlexCommand` (`L511–L518`, 8 lines)
```ts
export async function processAlexCommand(params:
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Capability-Based Multi-Provider AI Router & Server-Side Gemini Integration.
   2 | // All API keys stay strictly on the server via process.env — NEVER exposed to browser.
   3 | // External providers (Groq, OpenRouter, Adaption) honestly report
   4 | // AWAITING_CREDENTIALS when their env vars are absent. No fabricated API results.
   5 | 
   6 | import { GoogleGenAI } from "@google/genai";
   7 | import { ProviderDescriptor, SimulationRun } from "../src/core/contracts";
   8 | import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
   9 | import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
  10 | import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
  11 | import { getAntigravityCliStatus } from "./antigravityCleaner";
  12 | import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";
  13 | import {
  14 |   getSectionSpec,
  15 |   getViewSpec,
  16 |   resolveNavigationTarget,
  17 |   SYSTEM_TOUR_STEPS,
  18 |   SYSTEM_VIEWS,
  19 | } from "../src/core/systemGuide";
  20 | import { parseAlexControlCommands, type AlexControlAction } from "../src/core/alexControl";
  21 | import { store } from "./store";
  22 | 
  23 | let cachedGeminiClient: GoogleGenAI | null = null;
  24 | 
  25 | function getGeminiClient(): GoogleGenAI | null {
  26 |   const key = process.env.GEMINI_API_KEY;
  27 |   if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
  28 |     return null;
  29 |   }
  30 |   if (!cachedGeminiClient) {
  31 |     cachedGeminiClient = new GoogleGenAI({
  32 |       apiKey: key,
  33 |       httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  34 |     });
  35 |   }
  36 |   return cachedGeminiClient;
  37 | }
  38 | 
  39 | function isKeyConfigured(envName: string): boolean {
  40 |   const val = process.env[envName];
  41 |   if (!val) return false;
  42 |   const trimmed = val.trim();
  43 |   if (!trimmed || trimmed.startsWith("MY_")) return false;
  44 |   return true;
  45 | }
  46 | 
  47 | export function getProviderDescriptors(): ProviderDescriptor[] {
  48 |   const offline = store.offlineMode;
  49 |   const geminiOk = isKeyConfigured("GEMINI_API_KEY");
  50 |   const groqOk = isKeyConfigured("GROQ_API_KEY");
  51 |   const openRouterOk = isKeyConfigured("OPENROUTER_API_KEY");
  52 |   const adaptionOk = isKeyConfigured("ADAPTION_API_KEY");
  53 |   const agyStatus = getAntigravityCliStatus();
  54 | 
  55 |   return [
  56 |     {
  57 |       providerId: "gemini",
  58 |       name: "Google Gemini",
  59 |       role: "Structured reasoning, analyst explanations & validated tool calling",
  60 |       capabilities: ["text", "structured_json", "tools", "vision"],
  61 |       modalitiesIn: ["text", "image", "document"],
  62 |       modalitiesOut: ["text", "json"],
  63 |       configured: geminiOk,
  64 |       envVarName: "GEMINI_API_KEY",
  65 |       health: offline ? "OFFLINE" : geminiOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
  66 |       defaultModel: "gemini-helium",
  67 |       contextLimit: 1000000,
  68 |       qualityScore: 0.94,
  69 |       latencyScore: 0.85,
  70 |       costScore: 0.88,
  71 |       reliabilityScore: 0.96,
  72 |       regionFitScore: 0.92,
  73 |       region: process.env.GOOGLE_CLOUD_LOCATION || "global",
  74 |       notes: "Server-side @google/genai Interactions API (store: false). Never computes fire physics.",
  75 |     },
  76 |     {
  77 |       providerId: "gemini-live",
  78 |       name: "Gemini Live Voice Gateway",
  79 |       role: "Two-way real-time voice communication (16 kHz in / 24 kHz out PCM)",
  80 |       capabilities: ["voice_live", "streaming", "tools", "barge_in"],
  81 |       modalitiesIn: ["audio", "text", "video"],
  82 |       modalitiesOut: ["audio", "text"],
  83 |       configured: geminiOk,
  84 |       envVarName: "ALEX_LIVE_MODEL_ID / GEMINI_API_KEY",
  85 |       health: offline ? "OFFLINE" : geminiOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
  86 |       defaultModel: process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live",
  87 |       contextLimit: 128000,
  88 |       qualityScore: 0.93,
  89 |       latencyScore: 0.94,
  90 |       costScore: 0.72,
  91 |       reliabilityScore: 0.92,
  92 |       regionFitScore: 0.9,
  93 |       region: process.env.ALEX_LIVE_REGION || "us-central1",
  94 |       notes: "Conversation state decoupled from mission state; interrupting audio never cancels a run.",
  95 |     },
  96 |     {
  97 |       providerId: "groq",
  98 |       name: "Groq Inference",
  99 |       role: "Low-latency text inference, STT & supported batch jobs",
 100 |       capabilities: ["text", "stt", "batch", "tools"],
 101 |       modalitiesIn: ["text", "audio"],
 102 |       modalitiesOut: ["text"],
 103 |       configured: groqOk,
 104 |       envVarName: "GROQ_API_KEY",
 105 |       health: offline ? "OFFLINE" : groqOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
 106 |       defaultModel: "llama-3.3-70b-versatile",
 107 |       contextLimit: 131072,
 108 |       qualityScore: 0.84,
 109 |       latencyScore: 0.98,
 110 |       costScore: 0.9,
 111 |       reliabilityScore: 0.91,
 112 |       regionFitScore: 0.8,
 113 |       region: "us",
 114 |       notes: "Optional low-latency provider; falls back to Gemini or local deterministic analyst when unset.",
 115 |     },
 116 |     {
 117 |       providerId: "openrouter",
 118 |       name: "OpenRouter Gateway",
 119 |       role: "Model diversity & cross-provider fallback routing",
 120 |       capabilities: ["text", "structured_json", "tools"],
 121 |       modalitiesIn: ["text"],
 122 |       modalitiesOut: ["text", "json"],
 123 |       configured: openRouterOk,
 124 |       envVarName: "OPENROUTER_API_KEY",
 125 |       health: offline ? "OFFLINE" : openRouterOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
 126 |       defaultModel: "auto-capability-matched",
 127 |       contextLimit: 128000,
 128 |       qualityScore: 0.86,
 129 |       latencyScore: 0.78,
 130 |       costScore: 0.82,
 131 |       reliabilityScore: 0.88,
 132 |       regionFitScore: 0.75,
 133 |       region: "multi-region",
 134 |       notes: "Queries live model compatibility before routing structured JSON or tool workloads.",
 135 |     },
 136 |     {
 137 |       providerId: "adaption",
 138 |       name: "Adaption AI",
 139 |       role: "Adaptive Data preparation & AutoScientist specialist SFT training",
 140 |       capabilities: ["dataset_adaptation", "augmentation", "sft_training", "evaluation"],
 141 |       modalitiesIn: ["jsonl", "csv"],
 142 |       modalitiesOut: ["checkpoint", "metrics"],
 143 |       configured: adaptionOk,
 144 |       envVarName: "ADAPTION_API_KEY",
 145 |       health: offline ? "OFFLINE" : adaptionOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
 146 |       defaultModel: "fireline-analyst-sft-candidate",
 147 |       contextLimit: null,
 148 |       qualityScore: 0.9,
 149 |       latencyScore: 0.4,
 150 |       costScore: 0.76,
 151 |       reliabilityScore: 0.9,
 152 |       regionFitScore: 0.85,
 153 |       region: "cloud",
 154 |       notes: "Trains Fireline Analyst for evidence-backed explanations; requires >=1,000 effective SFT rows.",
 155 |     },
 156 |     {
 157 |       providerId: "antigravity-cli",
 158 |       name: "Unknown Data Cleaner (Antigravity CLI / Local ML)",
 159 |       role: "Device-local agent + trained ML classifier for unknown data detection, sorting, anomaly audit & automated cleaning",
 160 |       capabilities: ["data_cleaning", "unknown_data_analysis", "ml_classification", "sorting", "structured_json", "text"],
 161 |       modalitiesIn: ["text", "csv", "json", "geojson"],
 162 |       modalitiesOut: ["json", "csv", "geojson"],
 163 |       configured: agyStatus.available,
 164 |       envVarName: "ANTIGRAVITY_CLI_PATH (optional; auto-detects agy)",
 165 |       health: agyStatus.available ? "LOCAL_READY" : "OFFLINE",
 166 |       defaultModel:
 167 |         agyStatus.effectiveMode === "antigravity-cli"
 168 |           ? "local-agy-cli"
 169 |           : agyStatus.localMlAvailable
 170 |             ? agyStatus.localMlModelVersion ?? "local-ml-cleaner"
 171 |             : "local-agy-cli",
 172 |       contextLimit: agyStatus.maxInputBytes,
 173 |       qualityScore: 0.91,
 174 |       latencyScore: 0.72,
 175 |       costScore: 1.0,
 176 |       reliabilityScore: 0.92,
 177 |       regionFitScore: 1.0,
 178 |       region: "local-device",
 179 |       notes: agyStatus.note,
 180 |     },
 181 |     {
 182 |       providerId: "local-deterministic",
 183 |       name: "Local Deterministic Engine",
 184 |       role: "Offline fire physics, A* routing, L0-L3 optimisation & template analyst",
 185 |       capabilities: ["physics", "routing", "optimisation", "structured_json", "text"],
 186 |       modalitiesIn: ["grid", "json", "text"],
 187 |       modalitiesOut: ["grid", "json", "text"],
 188 |       configured: true,
 189 |       envVarName: "(built-in local runtime)",
 190 |       health: "LOCAL_READY",
 191 |       defaultModel: "fireline-physics-1.0.0",
 192 |       contextLimit: null,
 193 |       qualityScore: 1.0,
 194 |       latencyScore: 1.0,
 195 |       costScore: 1.0,
 196 |       reliabilityScore: 1.0,
 197 |       regionFitScore: 1.0,
 198 |       region: "local-offline",
 199 |       notes: "Zero-network dependency. Authoritative source for all spread rates, ignitions, routes, and metrics.",
 200 |     },
 201 |   ];
 202 | }
 203 | 
 204 | export interface RoutingCandidate {
 205 |   providerId: string;
 206 |   name: string;
 207 |   eligible: boolean;
 208 |   score: number;
 209 |   ineligibleReason?: string;
 210 | }
 211 | 
 212 | // Canonical weighted capability scoring formula from the blueprint
 213 | export function rankProvidersForCapability(requiredCapability: string): RoutingCandidate[] {
 214 |   const descriptors = getProviderDescriptors();
 215 |   return descriptors
 216 |     .map((p) => {
 217 |       if (!p.capabilities.includes(requiredCapability)) {
 218 |         return {
 219 |           providerId: p.providerId,
 220 |           name: p.name,
 221 |           eligible: false,
 222 |           score: 0,
 223 |           ineligibleReason: `Missing capability: ${requiredCapability}`,
 224 |         };
 225 |       }
 226 |       if (p.health === "OFFLINE") {
 227 |         return {
 228 |           providerId: p.providerId,
 229 |           name: p.name,
 230 |           eligible: false,
 231 |           score: 0,
 232 |           ineligibleReason: "Offline mode enabled",
 233 |         };
 234 |       }
 235 |       if (p.health === "AWAITING_CREDENTIALS") {
 236 |         return {
 237 |           providerId: p.providerId,
 238 |           name: p.name,
 239 |           eligible: false,
 240 |           score: 0,
 241 |           ineligibleReason: `Missing server secret: ${p.envVarName}`,
 242 |         };
 243 |       }
 244 |       const contextFit = p.contextLimit ? Math.min(1, p.contextLimit / 128000) : 0.85;
 245 |       const toolFit = p.capabilities.includes("tools") || p.providerId === "local-deterministic" ? 1.0 : 0.4;
 246 |       const score =
 247 |         0.3 * p.qualityScore +
 248 |         0.2 * p.latencyScore +
 249 |         0.15 * p.costScore +
 250 |         0.1 * contextFit +
 251 |         0.1 * toolFit +
 252 |         0.1 * p.reliabilityScore +
 253 |         0.05 * p.regionFitScore;
 254 | 
 255 |       return {
 256 |         providerId: p.providerId,
 257 |         name: p.name,
 258 |         eligible: true,
 259 |         score: Math.round(score * 1000) / 1000,
 260 |       };
 261 |     })
 262 |     .sort((a, b) => b.score - a.score);
 263 | }
 264 | 
 265 | // Budget gate check (application-level cost guard)
 266 | export function checkBudgetGate(estimatedCostUsd: number): boolean {
 267 |   return store.spentTodayUsd + estimatedCostUsd <= store.dailyBudgetUsd;
 268 | }
 269 | 
 270 | export interface AnalystStructuredReport {
 271 |   schemaVersion: "1.0";
 272 |   taskType: string;
 273 |   providerUsed: string;
 274 |   modelId: string;
 275 |   riskClass: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
 276 |   primaryFactors: string[];
 277 |   explanation: string;
 278 |   limitations: string[];
 279 |   evidenceRefs: string[];
 280 |   fallbackUsed: boolean;
 281 |   latencyMs: number;
 282 | }
 283 | 
 284 | // Generate an evidence-backed explanation for a simulation run.
 285 | // Uses server-side Gemini (ai.interactions.create) when online & configured,
 286 | // otherwise falls back explicitly to the local deterministic analyst.
 287 | export async function generateFirelineAnalystReport(
 288 |   run: SimulationRun,
 289 |   question: string,
 290 | ): Promise<AnalystStructuredReport> {
 291 |   const start = Date.now();
 292 |   const last = run.summaries[run.summaries.length - 1];
 293 |   const dataset = store.datasets.get(run.datasetVersionId);
 294 |   const evidenceRefs = [
 295 |     run.runId,
 296 |     run.configHash,
 297 |     `${run.runId}:TICK:${last.tick}`,
 298 |     last.stateHash,
 299 |     run.datasetVersionId,
 300 |   ];
 301 | 
 302 |   const riskClass: AnalystStructuredReport["riskClass"] =
 303 |     last.burnedHectares >= 180 || last.assetExposureScore >= 2.0
 304 |       ? "CRITICAL"
 305 |       : last.burnedHectares >= 90 || last.peakIntensityKwM >= 2200
 306 |         ? "HIGH"
 307 |         : last.burnedHectares >= 35
 308 |           ? "MODERATE"
 309 |           : "LOW";
 310 | 
 311 |   const localFallback = (reason: string): AnalystStructuredReport => {
 312 |     const latencyMs = Math.max(1, Date.now() - start);
 313 |     store.recordTelemetry({
 314 |       traceId: `tr-anl-${Date.now()}`,
 315 |       providerId: "local-deterministic",
 316 |       modelId: "fireline-template-analyst-1.0",
 317 |       taskType: "SPREAD_EXPLANATION",
 318 |       latencyMs,
 319 |       estimatedCostUsd: 0,
 320 |       status: "FALLBACK_LOCAL",
 321 |       fallbackReason: reason,
 322 |     });
 323 |     return {
 324 |       schemaVersion: "1.0",
 325 |       taskType: "SPREAD_EXPLANATION",
 326 |       providerUsed: "local-deterministic",
 327 |       modelId: "fireline-template-analyst-1.0",
 328 |       riskClass,
 329 |       primaryFactors: [
 330 |         `wind_${last.windSpeedMps}mps_from_${last.windFromDeg}deg`,
 331 |         `moisture_multiplier_${run.scenario.fuelMoistureMultiplier}`,
 332 |         `strategy_${run.strategyId}`,
 333 |       ],
 334 |       explanation: `Run ${run.runId} (${run.strategyId}) processed ${last.tick} ten-minute ticks (${last.simulatedMinutes} min) on ${run.datasetVersionId}. Final impacted area is ${last.burnedHectares} ha (${last.burningCells} active burning, ${last.activeFireFrontCells} front cells, peak intensity ${last.peakIntensityKwM} kW/m). Operational units travelled ${Math.round(last.totalTravelM)} m, consumed ${last.resourceConsumed} resource units, and asset exposure score reached ${last.assetExposureScore}. ${
 335 |         run.assignments.length > 0
 336 |           ? `Latest solver dispatch: ${run.assignments[run.assignments.length - 1].unitId} → (${run.assignments[run.assignments.length - 1].target.row}, ${run.assignments[run.assignments.length - 1].target.col}) — ${run.assignments[run.assignments.length - 1].reason}.`
 337 |           : "No suppression units dispatched under this strategy."
 338 |       } [${reason}]`,
 339 |       limitations: [
 340 |         "Rothermel-informed proxy approximation (class-based fuel parameters)",
 341 |         "100 m spatial cell resolution limits sub-100 m road/firebreak fidelity",
 342 |         `Authoritative dataset: ${dataset?.name ?? run.datasetVersionId} (${dataset?.sourceClass ?? "LIVE_INGESTED"})`,
 343 |         "Decision-support output only — not certified emergency dispatch",
 344 |       ],
 345 |       evidenceRefs,
 346 |       fallbackUsed: true,
 347 |       latencyMs,
 348 |     };
 349 |   };
 350 | 
 351 |   if (store.offlineMode) {
 352 |     return localFallback("Offline mode enabled; remote inference disabled");
 353 |   }
 354 | 
 355 |   const ai = getGeminiClient();
 356 |   if (!ai) {
 357 |     return localFallback("GEMINI_API_KEY not configured on server");
 358 |   }
 359 | 
 360 |   if (!checkBudgetGate(0.002)) {
 361 |     store.recordTelemetry({
 362 |       traceId: `tr-anl-${Date.now()}`,
 363 |       providerId: "gemini",
 364 |       modelId: "gemini-helium",
 365 |       taskType: "SPREAD_EXPLANATION",
 366 |       latencyMs: Date.now() - start,
 367 |       estimatedCostUsd: 0,
 368 |       status: "BUDGET_BLOCKED",
 369 |       fallbackReason: "Daily budget threshold reached",
 370 |     });
 371 |     return localFallback("Daily application budget cap reached");
 372 |   }
 373 | 
 374 |   const groundedContext = {
 375 |     runId: run.runId,
 376 |     strategyId: run.strategyId,
 377 |     datasetVersionId: run.datasetVersionId,
 378 |     datasetSourceClass: dataset?.sourceClass ?? null,
 379 |     simulatedMinutes: last.simulatedMinutes,
 380 |     burnedHectares: last.burnedHectares,
 381 |     activeBurningCells: last.burningCells,
 382 |     activeFireFrontCells: last.activeFireFrontCells,
 383 |     peakIntensityKwM: last.peakIntensityKwM,
 384 |     windSpeedMps: last.windSpeedMps,
 385 |     windFromDeg: last.windFromDeg,
 386 |     assetExposureScore: last.assetExposureScore,
 387 |     totalTravelM: last.totalTravelM,
 388 |     resourceConsumed: last.resourceConsumed,
 389 |     assignmentCount: run.assignments.length,
 390 |     sampleAssignments: run.assignments.slice(-4),
 391 |     evidenceRefs,
 392 |   };
 393 | 
 394 |   try {
 395 |     const interaction = await ai.interactions.create({
 396 |       model: "gemini-helium",
 397 |       system_instruction:
 398 |         "You are the ALEX × FIRELINE Specialist Analyst. Explain wildfire simulation results strictly from the provided JSON evidence. NEVER invent probabilities, spread rates, burned areas, or containment times not present in the context. Note assumptions and limitations clearly. Return JSON matching the requested schema.",
 399 |       input: `Operator question: ${question}\n\nAuthoritative simulation evidence JSON:\n${JSON.stringify(groundedContext)}`,
 400 |       store: false,
 401 |       response_format: {
 402 |         type: "text",
 403 |         mime_type: "application/json",
 404 |         schema: {
 405 |           type: "object",
 406 |           properties: {
 407 |             riskClass: { type: "string", enum: ["LOW", "MODERATE", "HIGH", "CRITICAL"] },
 408 |             primaryFactors: { type: "array", items: { type: "string" } },
 409 |             explanation: { type: "string" },
 410 |             limitations: { type: "array", items: { type: "string" } },
 411 |           },
 412 |           required: ["riskClass", "primaryFactors", "explanation", "limitations"],
 413 |         },
 414 |       },
 415 |     });
 416 | 
 417 |     const rawText = interaction.output_text?.trim() || "{}";
 418 |     const parsed = JSON.parse(rawText) as {
 419 |       riskClass: AnalystStructuredReport["riskClass"];
 420 |       primaryFactors: string[];
 421 |       explanation: string;
 422 |       limitations: string[];
 423 |     };
 424 |     const latencyMs = Date.now() - start;
 425 | 
 426 |     store.recordTelemetry({
 427 |       traceId: `tr-anl-${Date.now()}`,
 428 |       providerId: "gemini",
 429 |       modelId: "gemini-helium",
 430 |       taskType: "SPREAD_EXPLANATION",
 431 |       latencyMs,
 432 |       estimatedCostUsd: 0.0008,
 433 |       status: "OK",
 434 |     });
 435 | 
 436 |     return {
 437 |       schemaVersion: "1.0",
 438 |       taskType: "SPREAD_EXPLANATION",
 439 |       providerUsed: "gemini",
 440 |       modelId: "gemini-helium",
 441 |       riskClass: parsed.riskClass ?? riskClass,
 442 |       primaryFactors: Array.isArray(parsed.primaryFactors) ? parsed.primaryFactors : [],
 443 |       explanation: parsed.explanation ?? "",
 444 |       limitations: Array.isArray(parsed.limitations) ? parsed.limitations : [],
 445 |       evidenceRefs,
 446 |       fallbackUsed: false,
 447 |       latencyMs,
 448 |     };
 449 |   } catch (err) {
 450 |     const msg = err instanceof Error ? err.message : "Upstream Gemini error";
 451 |     return localFallback(`Gemini unavailable (${msg.slice(0, 80)})`);
 452 |   }
 453 | }
 454 | 
 455 | // Deterministic ALEX Command Interpreter & Tool Executor.
 456 | // Conversation state is completely separate from simulation execution state.
 457 | export interface AlexCommandResult {
 458 |   replyText: string;
 459 |   toolInvoked: string | null;
 460 |   providerUsed: string;
 461 |   evidenceRefs: string[];
 462 |   suggestedView?: string;
 463 |   suggestedSection?: string;
 464 |   sectionTitle?: string;
 465 |   headingMatch?: string;
 466 |   tourStep?: number;
 467 |   controlActions?: AlexControlAction[];
 468 |   data?: Record<string, unknown>;
 469 | }
 470 | 
 471 | function summarizeViewLive(
 472 |   viewId: string,
 473 |   ctx: ReturnType<typeof buildFullSystemContext>,
 474 | ): string {
 475 |   switch (viewId) {
 476 |     case "overview":
 477 |       return `Run ${ctx.activeRun?.runId ?? "none"} (${ctx.activeRun?.burnedHectares ?? 0} ha burned, ${ctx.activeRun?.peakIntensityKwM ?? 0} kW/m). A/B/C: ${ctx.latestComparison ? `${ctx.latestComparison.baselineBurnedHa} ha → ${ctx.latestComparison.optimisedBurnedHa} ha (${ctx.latestComparison.optimisedBurnReductionPct}% cut)` : "none"}. Events: ${ctx.runtime.eventCount}, Missions: ${ctx.runtime.missionCount}.`;
 478 |     case "map":
 479 |       return `Active dataset ${ctx.activeDatasetId} (${ctx.datasets.find((d) => d.datasetVersionId === ctx.activeDatasetId)?.readiness ?? "READY"}). Supports free satellite/terrain/topo/street/dark Leaflet + optional Google Maps, 2D grid, 3D terrain, Live GPS, Simulate Here, and ${ctx.nasa.eonetOpen} open NASA EONET wildfire markers.`;
 480 |     case "earth":
 481 |       return ctx.proactiveIntel
 482 |         ? `Threat ${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel}), ${ctx.proactiveIntel.crownFireRegime} regime, spotting ${ctx.proactiveIntel.maxSpotDistanceM} m, ${ctx.proactiveIntel.firedCount}/8 triggers fired (${ctx.proactiveIntel.criticalCount} CRITICAL). Dispatch: ${ctx.dispatch?.totalPersonnel ?? 0} personnel via ${ctx.dispatch?.primaryCorridor ?? "none"}.`
 483 |         : "Earth Intelligence connectors & dispatch ready.";
 484 |     case "datasets":
 485 |       return `${ctx.runtime.datasetCount} active datasets (primary: ${ctx.activeDatasetId}). Cleaners: agy CLI=${ctx.cleaners.cliAvailable ? "READY" : "OFF"}, Local ML=${ctx.cleaners.localMlAvailable ? "READY" : "OFF"}, ${ctx.cleaners.cleanedCount} cleaned artifacts. NASA: EONET ${ctx.nasa.eonetTotal} (${ctx.nasa.eonetOpen} open), POWER ${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d.`;
 486 |     case "predictions":
 487 |       return `ML Engine ${ctx.ml.ready ? "TRAINED" : "OFF"}: ${ctx.ml.spreadModelVersion} (winner=${ctx.ml.winner}, test PR-AUC=${ctx.ml.mlpPrAuc}, ROC=${ctx.ml.mlpRocAuc}). Live inference: ${ctx.ml.liveInference ? `${ctx.ml.liveInference.predictedFireCells} cells, ${ctx.ml.liveInference.expectedBurnAreaHa} ha expected` : "n/a"}. Unknown-ID: ${ctx.ml.unknownDataClasses} classes, Macro-F1=${ctx.ml.unknownDataMacroF1}.`;
 488 |     case "tactical":
 489 |       return `Active run ${ctx.activeRun?.runId ?? "none"} has ${ctx.activeRun?.unitCount ?? 0} deployed units and ${ctx.activeRun?.assignmentCount ?? 0} A* assignments.`;
 490 |     case "comparisons":
 491 |       return ctx.latestComparison
 492 |         ? `Comparison ${ctx.latestComparison.comparisonId}: A=${ctx.latestComparison.baselineBurnedHa} ha, B=${ctx.latestComparison.basicBurnedHa} ha (${ctx.latestComparison.basicBurnReductionPct}%), C=${ctx.latestComparison.optimisedBurnedHa} ha (${ctx.latestComparison.optimisedBurnReductionPct}%).`
 493 |         : "No comparisons recorded yet.";
 494 |     case "runs":
 495 |       return `${ctx.runtime.runCount} simulation runs across ${ctx.runtime.datasetCount} datasets.`;
 496 |     case "scenarios":
 497 |       return `${ctx.runtime.scenarioCount} saved immutable scenario configs.`;
 498 |     case "agents":
 499 |       return `${ctx.runtime.agentTaskCount} cognitive worker tasks logged; ${ctx.runtime.missionCount} missions tracked.`;
 500 |     case "adaption":
 501 |       return `${ctx.runtime.adaptionBundleCount} Adaption JSONL bundles prepared.`;
 502 |     case "providers":
 503 |       return `Providers: ${ctx.providers.map((p) => `${p.id}=${p.health}`).join(", ")}.`;
 504 |     case "admin":
 505 |       return `Offline mode=${ctx.runtime.offlineMode}, budget=$${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, ${ctx.runtime.auditCount} audit entries.`;
 506 |     default:
 507 |       return ctx.screen.currentViewPurpose;
 508 |   }
 509 | }
 510 | 
 511 | export async function processAlexCommand(params: {
 512 |   message: string;
 513 |   activeRunId: string | null;
 514 |   activeDatasetId?: string | null;
 515 |   currentView?: string | null;
 516 |   currentSection?: string | null;
 517 |   tourStep?: number | null;
 518 | }): Promise<AlexCommandResult> {
 519 |   const lower = params.message.toLowerCase().trim();
 520 |   const ctx = buildFullSystemContext({
 521 |     activeRunId: params.activeRunId,
 522 |     activeDatasetId: params.activeDatasetId,
 523 |     currentView: params.currentView,
 524 |     currentSection: params.currentSection,
 525 |   });
 526 |   const activeRun =
 527 |     (params.activeRunId ? store.runs.get(params.activeRunId) : undefined) ??
 528 |     Array.from(store.runs.values()).pop();
 529 |   const dataset =
 530 |     (params.activeDatasetId ? store.datasets.get(params.activeDatasetId) : undefined) ??
 531 |     store.getPrimaryDataset();
 532 | 
 533 |   // 0. Direct full-control directives (Live Lab, fluid CFD, brushes, weather, camera, layers, mission)
 534 |   const parsedControl = parseAlexControlCommands(params.message);
 535 |   if (parsedControl.actions.length > 0) {
 536 |     const opensMission = parsedControl.actions.some((a) => a.type === "mission_control");
 537 |     return {
 538 |       toolInvoked: "alex_full_control",
 539 |       providerUsed: "local-deterministic",
 540 |       suggestedView: opensMission ? undefined : "map",
 541 |       evidenceRefs: parsedControl.actions.map((a) => `CTRL:${a.type}`),
 542 |       controlActions: parsedControl.actions,
 543 |       replyText: `Executed ${parsedControl.actions.length} control directive(s): ${parsedControl.summary ?? parsedControl.actions.map((a) => a.type).join(", ")}.`,
 544 |     };
 545 |   }
 546 | 
 547 |   // 1. Section-by-section guided tour (start / next / prev / next page / prev page)
 548 |   const wantsTourStart =
 549 |     lower.includes("tour") ||
 550 |     lower.includes("walk me through") ||
 551 |     lower.includes("walkthrough") ||
 552 |     lower.includes("guide me") ||
 553 |     lower.includes("show everything");
 554 |   const wantsNextSec =
 555 |     lower === "next" ||
 556 |     lower.includes("next section") ||
 557 |     lower.includes("next step") ||
 558 |     lower.includes("continue tour");
 559 |   const wantsPrevSec =
 560 |     lower === "prev" ||
 561 |     lower === "previous" ||
 562 |     lower.includes("previous section") ||
 563 |     lower.includes("prev section") ||
 564 |     lower.includes("previous step") ||
 565 |     lower.includes("go back");
 566 |   const wantsNextPage = lower.includes("next page") || lower.includes("next view");
 567 |   const wantsPrevPage = lower.includes("previous page") || lower.includes("prev page");
 568 | 
 569 |   if (wantsTourStart || wantsNextSec || wantsPrevSec || wantsNextPage || wantsPrevPage) {
 570 |     const total = SYSTEM_TOUR_STEPS.length;
 571 |     const curStepFromScreen = SYSTEM_TOUR_STEPS.findIndex(
 572 |       (s) => s.viewId === ctx.screen.currentView && (!ctx.screen.currentSection || s.sectionId === ctx.screen.currentSection),
 573 |     );
 574 |     let idx = typeof params.tourStep === "number" ? params.tourStep : curStepFromScreen >= 0 ? curStepFromScreen : 0;
 575 | 
 576 |     if (wantsTourStart) {
 577 |       idx = 0;
 578 |     } else if (wantsNextSec) {
 579 |       idx = (idx + 1) % total;
 580 |     } else if (wantsPrevSec) {
 581 |       idx = (idx - 1 + total) % total;
 582 |     } else if (wantsNextPage || wantsPrevPage) {
 583 |       const curViewIdx = Math.max(0, SYSTEM_VIEWS.findIndex((v) => v.viewId === ctx.screen.currentView));
 584 |       const targetViewIdx = wantsNextPage
 585 |         ? (curViewIdx + 1) % SYSTEM_VIEWS.length
 586 |         : (curViewIdx - 1 + SYSTEM_VIEWS.length) % SYSTEM_VIEWS.length;
 587 |       const targetViewId = SYSTEM_VIEWS[targetViewIdx].viewId;
 588 |       idx = Math.max(0, SYSTEM_TOUR_STEPS.findIndex((s) => s.viewId === targetViewId));
 589 |     }
 590 | 
 591 |     const step = SYSTEM_TOUR_STEPS[idx];
 592 |     const liveNote = summarizeViewLive(step.viewId, ctx);
 593 |     return {
 594 |       toolInvoked: "guided_section_tour",
 595 |       providerUsed: "local-deterministic",
 596 |       suggestedView: step.viewId,
 597 |       suggestedSection: step.sectionId,
 598 |       sectionTitle: step.sectionTitle,
 599 |       headingMatch: step.headingMatch,
 600 |       tourStep: idx,
 601 |       evidenceRefs: [`TOUR:${idx + 1}/${total}`, step.viewId, step.sectionId],
 602 |       replyText: `Tour Step ${idx + 1}/${total} — ${step.viewLabel} › ${step.sectionTitle}\n${step.summary}\nLive state: ${liveNote}\nSay "next" or "previous" to keep stepping, or ask about any page/section.`,
 603 |     };
 604 |   }
 605 | 
 606 |   // 2. Self-awareness of current screen & full page directory
 607 |   if (
 608 |     lower.includes("where am i") ||
 609 |     lower.includes("what is on this page") ||
 610 |     lower.includes("whats on this page") ||
 611 |     lower.includes("explain this page") ||
 612 |     lower.includes("this section") ||
 613 |     lower.includes("describe this page")
 614 |   ) {
 615 |     const view = getViewSpec(ctx.screen.currentView) ?? SYSTEM_VIEWS[0];
 616 |     const sec = getSectionSpec(view.viewId, ctx.screen.currentSection);
 617 |     const sectionList = view.sections.map((s, i) => `${i + 1}. ${s.title} — ${s.summary}`).join("\n");
 618 |     return {
 619 |       toolInvoked: "explain_current_page",
 620 |       providerUsed: "local-deterministic",
 621 |       suggestedView: view.viewId,
 622 |       suggestedSection: sec?.sectionId ?? view.sections[0]?.sectionId,
 623 |       sectionTitle: sec?.title ?? view.sections[0]?.title,
 624 |       headingMatch: sec?.headingMatch ?? view.sections[0]?.headingMatch,
 625 |       evidenceRefs: [view.viewId, ...(sec ? [sec.sectionId] : [])],
 626 |       replyText: `You are on ${view.label} (${view.group})${sec ? ` › ${sec.title}` : ""}.\nPurpose: ${view.purpose}\nLive snapshot: ${summarizeViewLive(view.viewId, ctx)}\nSections on this page (${view.sections.length}):\n${sectionList}`,
 627 |     };
 628 |   }
 629 | 
 630 |   if (lower.includes("list pages") || lower.includes("all pages") || lower.includes("site map") || lower.includes("sitemap")) {
 631 |     const pagesSummary = SYSTEM_VIEWS.map((v) => `• ${v.label} (${v.viewId}, ${v.sections.length} sections)`).join("\n");
 632 |     return {
 633 |       toolInvoked: "list_system_pages",
 634 |       providerUsed: "local-deterministic",
 635 |       evidenceRefs: [`PAGES:${SYSTEM_VIEWS.length}`],
 636 |       replyText: `ALEX knows all ${SYSTEM_VIEWS.length} pages (${SYSTEM_TOUR_STEPS.length} sections total):\n${pagesSummary}\nSay "open <page>", "show <section>", or "tour" to step through section-by-section.`,
 637 |     };
 638 |   }
 639 | 
 640 |   // 3. Full in-depth system status across EVERY subsystem
 641 |   if (
 642 |     lower.includes("full status") ||
 643 |     lower.includes("system status") ||
 644 |     lower.includes("status of everything") ||
 645 |     lower.includes("everything") ||
 646 |     lower.includes("all datasets") ||
 647 |     lower.includes("audit log") ||
 648 |     lower.includes("what is loaded")
 649 |   ) {
 650 |     return {
 651 |       toolInvoked: "get_full_system_snapshot",
 652 |       providerUsed: "local-deterministic",
 653 |       suggestedView: lower.includes("audit") ? "admin" : lower.includes("dataset") ? "datasets" : ctx.screen.currentView,
 654 |       suggestedSection: lower.includes("audit") ? "admin-governance" : lower.includes("dataset") ? "datasets-header" : undefined,
 655 |       headingMatch: lower.includes("audit") ? "Administration & Governance" : lower.includes("dataset") ? "Dataset Intelligence" : undefined,
 656 |       evidenceRefs: [ctx.activeDatasetId, ...(ctx.activeRun ? [ctx.activeRun.runId] : [])],
 657 |       replyText: `Full System Snapshot (${ctx.capturedAt.slice(11, 19)} UTC):\n• Screen: ${ctx.screen.currentViewLabel}${ctx.screen.currentSectionTitle ? ` › ${ctx.screen.currentSectionTitle}` : ""}\n• Runtime: offline=${ctx.runtime.offlineMode}, budget $${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, ${ctx.runtime.runCount} runs, ${ctx.runtime.missionCount} missions, ${ctx.runtime.eventCount} events, ${ctx.runtime.auditCount} audits\n• Datasets (${ctx.runtime.datasetCount}): ${ctx.datasets.map((d) => `${d.datasetVersionId} [${d.sourceClass}/${d.readiness}]`).join(", ")}\n• Active Run: ${ctx.activeRun ? `${ctx.activeRun.runId} (${ctx.activeRun.strategyId}, ${ctx.activeRun.burnedHectares} ha, ${ctx.activeRun.peakIntensityKwM} kW/m)` : "none"}\n• Proactive Intel: ${ctx.proactiveIntel ? `Threat ${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel}), ${ctx.proactiveIntel.crownFireRegime}, spot ${ctx.proactiveIntel.maxSpotDistanceM} m, ${ctx.proactiveIntel.firedCount}/8 fired` : "n/a"}\n• ML Models: ${ctx.ml.spreadModelVersion} (PR-AUC ${ctx.ml.mlpPrAuc}, ROC ${ctx.ml.mlpRocAuc}); Unknown-ID ${ctx.ml.unknownDataClasses} cls (F1 ${ctx.ml.unknownDataMacroF1})\n• Cleaners: agy CLI=${ctx.cleaners.cliAvailable ? "READY" : "OFF"}, Local ML=${ctx.cleaners.localMlAvailable ? "READY" : "OFF"}, ${ctx.cleaners.cleanedCount} cleaned\n• NASA: EONET ${ctx.nasa.eonetTotal} (${ctx.nasa.eonetOpen} open), POWER ${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d, NASA_KEY=${ctx.nasa.nasaApiKeyConfigured}, FIRMS=${ctx.nasa.firmsMapKeyConfigured}\n• Providers: ${ctx.providers.map((p) => `${p.id}:${p.health}`).join(", ")}`,
 658 |     };
 659 |   }
 660 | 
 661 |   // 4. Explicit navigation intents ("go to ...", "open ...", "show ...", "jump to ...", "scroll to ...", "navigate to ...", "take me to ...")
 662 |   const navVerb = /\b(go to|open|show me|show|jump to|scroll to|navigate to|take me to|focus on|highlight)\b/.test(lower);
 663 |   if (navVerb) {
 664 |     const resolved = resolveNavigationTarget(lower, ctx.screen.currentView);
 665 |     if (resolved) {
 666 |       const targetStepIdx = resolved.section
 667 |         ? SYSTEM_TOUR_STEPS.findIndex((s) => s.sectionId === resolved.section!.sectionId)
 668 |         : SYSTEM_TOUR_STEPS.findIndex((s) => s.viewId === resolved.view.viewId);
 669 |       const secText = resolved.section ? ` › ${resolved.section.title}` : "";
 670 |       return {
 671 |         toolInvoked: "navigate_to_view_section",
 672 |         providerUsed: "local-deterministic",
 673 |         suggestedView: resolved.view.viewId,
 674 |         suggestedSection: resolved.section?.sectionId,
 675 |         sectionTitle: resolved.section?.title,
 676 |         headingMatch: resolved.section?.headingMatch,
 677 |         tourStep: targetStepIdx >= 0 ? targetStepIdx : undefined,
 678 |         evidenceRefs: [resolved.view.viewId, ...(resolved.section ? [resolved.section.sectionId] : [])],
 679 |         replyText: `Navigating to ${resolved.view.label}${secText}.\n${resolved.section ? resolved.section.summary : resolved.view.purpose}\nLive state: ${summarizeViewLive(resolved.view.viewId, ctx)}`,
 680 |       };
 681 |     }
 682 |   }
 683 | 
 684 |   // Trained ML spread model & unknown-data identifier metrics/predictions
 685 |   if (
 686 |     lower.includes("ml ") ||
 687 |     lower.includes("model") ||
 688 |     lower.includes("roc") ||
 689 |     lower.includes("pr-auc") ||
 690 |     lower.includes("f1") ||
 691 |     lower.includes("ndws") ||
 692 |     lower.includes("probability") ||
 693 |     lower.includes("neural")
 694 |   ) {
 695 |     const ml = getMlStatus();
 696 |     if (ml.ready && ml.ndwsSpreadModel && activeRun) {
 697 |       const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
 698 |       const pred = predictNextDaySpreadMl(ds, activeRun.latestSnapshot, undefined, activeRun.scenario.weather);
 699 |       const m = ml.ndwsSpreadModel.metrics as Record<string, Record<string, number>>;
 700 |       return {
 701 |         toolInvoked: "ml_spread_prediction",
 702 |         providerUsed: "local-deterministic",
 703 |         suggestedView: "predictions",
 704 |         evidenceRefs: [activeRun.runId, ml.ndwsSpreadModel.modelVersion, ml.unknownDataClassifier?.modelVersion ?? ""],
 705 |         replyText: `Trained ML Engine (${ml.ndwsSpreadModel.modelVersion}, winner=${ml.ndwsSpreadModel.winner}) on ${ml.ndwsSpreadModel.trainChips} cleaned NDWS chips (${ml.ndwsSpreadModel.testPixelsEvaluated.toLocaleString()} held-out test px). Test PR-AUC=${m.mlp2Layer?.prAuc}, ROC-AUC=${m.mlp2Layer?.rocAuc}, F1=${m.mlp2Layer?.f1} vs persistence PR-AUC=${m.persistenceBaseline?.prAuc}. Live inference on ${activeRun.runId} (${pred.inferenceMs} ms): ${pred.predictedFireCells} cells above threshold, expected burn area ${pred.expectedBurnAreaHa} ha, peak prob ${Math.round(pred.maxProbability * 100)}%. Unknown-data ML identifier (${ml.unknownDataClassifier?.modelVersion}): Macro-F1=${ml.unknownDataClassifier?.metrics.softmaxMacroF1}.`,
 706 |       };
 707 |     }
 708 |   }
 709 | 
 710 |   // Deep fire behaviour, proactive triggers, watch-out alerts, spotting & escalation
 711 |   if (
 712 |     lower.includes("trigger") ||
 713 |     lower.includes("alert") ||
 714 |     lower.includes("watch out") ||
 715 |     lower.includes("threat") ||
 716 |     lower.includes("spotting") ||
 717 |     lower.includes("crown fire") ||
 718 |     lower.includes("behaviour") ||
 719 |     lower.includes("behavior") ||
 720 |     lower.includes("wind shift") ||
 721 |     lower.includes("escalat") ||
 722 |     lower.includes("proactive")
 723 |   ) {
 724 |     if (activeRun) {
 725 |       const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
 726 |       const plan = analyzeFireIntelligenceAndDispatch(ds, activeRun);
 727 |       const intel = evaluateProactiveIntelligence({
 728 |         dataset: ds,
 729 |         run: activeRun,
 730 |         plan,
 731 |         policy: store.triggerPolicy,
 732 |       });
 733 |       const firedList = intel.triggers.filter((t) => t.fired);
 734 |       const topRecs = intel.recommendations.map((r) => `[P${r.priority}] ${r.title}: ${r.rationale}`).join(" ");
 735 |       return {
 736 |         toolInvoked: "evaluate_proactive_triggers",
 737 |         providerUsed: "local-deterministic",
 738 |         suggestedView: "earth",
 739 |         evidenceRefs: [activeRun.runId, ds.datasetVersionId, ...firedList.map((t) => t.triggerId)],
 740 |         replyText: `Proactive Intel (${activeRun.runId}): Threat ${intel.behavior.threatScore}/100 (${intel.behavior.threatLevel}) · Regime: ${intel.behavior.crownFireRegime} · Trend: ${intel.behavior.escalationTrend} (${intel.behavior.areaGrowthRateHaPerHr} ha/hr) · Ember spotting: ${intel.behavior.maxSpotDistanceM} m · FWI proxy: ${intel.behavior.fwiProxy} (${intel.behavior.fwiRating}) · Line-prod: ${intel.behavior.deployedLineProdMPerHr}/${plan.requiredLineProdMPerHr} m/hr${intel.behavior.lineProdDeficitMPerHr > 0 ? ` (deficit ${intel.behavior.lineProdDeficitMPerHr} m/hr)` : ""}. Fired ${intel.firedCount}/8 triggers (${intel.criticalCount} CRITICAL, ${intel.warningCount} WARNING): ${firedList.length > 0 ? firedList.map((t) => `${t.triggerId} [${t.severity}]`).join(", ") : "None"}. ${topRecs}`,
 741 |         data: {
 742 |           threatScore: intel.behavior.threatScore,
 743 |           threatLevel: intel.behavior.threatLevel,
 744 |           crownFireRegime: intel.behavior.crownFireRegime,
 745 |           firedCount: intel.firedCount,
 746 |           criticalCount: intel.criticalCount,
 747 |         },
 748 |       };
 749 |     }
 750 |   }
 751 | 
 752 |   // Proactive Earth Intelligence, Density, Safe Routes & Autonomous Firefighter Dispatch
 753 |   if (
 754 |     lower.includes("earth") ||
 755 |     lower.includes("density") ||
 756 |     lower.includes("clear route") ||
 757 |     lower.includes("safe route") ||
 758 |     lower.includes("corridor") ||
 759 |     lower.includes("dispatch") ||
 760 |     lower.includes("firefighter") ||
 761 |     lower.includes("callout") ||
 762 |     lower.includes("call ") ||
 763 |     lower.includes("dnbr") ||
 764 |     lower.includes("frp")
 765 |   ) {
 766 |     if (activeRun) {
 767 |       const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
 768 |       const plan = analyzeFireIntelligenceAndDispatch(ds, activeRun);
 769 |       const topRoute = plan.corridors[0];
 770 |       return {
 771 |         toolInvoked: "generate_autonomous_dispatch",
 772 |         providerUsed: "local-deterministic",
 773 |         suggestedView: "earth",
 774 |         evidenceRefs: [activeRun.runId, ds.datasetVersionId, `TICK:${plan.tick}`],
 775 |         replyText: `Autonomous Dispatch Brief [${plan.sourceMode}] for ${activeRun.runId}: ${plan.nwcgClass} intensity (peak ${plan.peakIntensityKwM} kW/m, Byram flame ${plan.byramFlameLengthM} m, FRP ${plan.totalEstimatedFrpMw} MW). Affected: ${plan.affectedAreaHa} ha · Potentially affected (120m): ${plan.potentially120mHa} ha. Primary clear corridor: ${topRoute?.label ?? "None"} (${topRoute?.distanceM ?? 0} m, ETA ${topRoute?.etaMinutes ?? 0} min, ${topRoute?.status ?? "BLOCKED"}). Safety zone (Butler-Cohen 4×L): ${plan.butlerCohenSsdM} m. Resource callout: ${plan.totalPersonnel} personnel across ${plan.resources.map((r) => `${r.quantity}× ${r.resourceType}`).join(", ")}.`,
 776 |         data: {
 777 |           nwcgClass: plan.nwcgClass,
 778 |           totalPersonnel: plan.totalPersonnel,
 779 |           primaryRoute: topRoute?.label,
 780 |           butlerCohenSsdM: plan.butlerCohenSsdM,
 781 |         },
 782 |       };
 783 |     }
 784 |   }
 785 | 
 786 |   // Unknown / raw data cleaning via device Antigravity CLI
 787 |   if (
 788 |     lower.includes("unknown data") ||
 789 |     (lower.includes("clean") && (lower.includes("data") || lower.includes("raw") || lower.includes("csv") || lower.includes("json"))) ||
 790 |     lower.includes("antigravity")
 791 |   ) {
 792 |     const agyStatus = getAntigravityCliStatus();
 793 |     const latestCleaned = store.cleanedDatasets[store.cleanedDatasets.length - 1];
 794 |     const latestSuffix = latestCleaned
 795 |       ? ` Latest cleaned artifact: ${latestCleaned.cleanedFileName} (${latestCleaned.analysis.domainCategory}, ${latestCleaned.analysis.inputCondition} → ${latestCleaned.afterReadiness}${latestCleaned.appliedDatasetVersionId ? `, applied as ${latestCleaned.appliedDatasetVersionId}` : ""}).`
 796 |       : "";
 797 |     const replyText = agyStatus.cliAvailable
 798 |       ? `Device Antigravity CLI (${agyStatus.binaryName}) is ready with built-in local ML fallback (${agyStatus.localMlModelVersion ?? "ML classifier"}). Use the "Analyse Unknown Data" button right here or in Data Engine to send raw or unverified CSV/JSON/GeoJSON/text to the cleaner for type detection, anomaly audit, sorting, cleaning, and layer routing.${latestSuffix}`
 799 |       : agyStatus.localMlAvailable
 800 |         ? `Built-in local ML cleaner (${agyStatus.localMlModelVersion ?? "unknown-data classifier"}) is ready on this device; Antigravity CLI (agy) is not installed. Use the "Analyse Unknown Data" button right here or in Data Engine to classify, sort, normalize, and route raw CSV/JSON/GeoJSON/text without external tools.${latestSuffix}`
 801 |         : `No unknown-data cleaner is available on this host: ${agyStatus.note}`;
 802 |     return {
 803 |       toolInvoked: "analyze_unknown_data_antigravity",
 804 |       providerUsed: agyStatus.cliAvailable ? "antigravity-cli" : agyStatus.localMlAvailable ? "local-ml-cleaner" : "local-deterministic",
 805 |       suggestedView: "datasets",
 806 |       evidenceRefs: latestCleaned ? [latestCleaned.cleanedId, ...(latestCleaned.appliedDatasetVersionId ? [latestCleaned.appliedDatasetVersionId] : [])] : [],
 807 |       replyText,
 808 |     };
 809 |   }
 810 | 
 811 |   // Deterministic intent & tool routing (zero LLM shell/SQL execution)
 812 |   if (lower.includes("inspect") && (lower.includes("data") || lower.includes("dataset"))) {
 813 |     return {
 814 |       toolInvoked: "validate_fireline_dataset",
 815 |       providerUsed: "local-deterministic",
 816 |       suggestedView: "datasets",
 817 |       evidenceRefs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
 818 |       replyText: `Dataset ${dataset.datasetVersionId} readiness is ${dataset.readiness.status}. Spatial grid is exact ${dataset.gridSpec.width}×${dataset.gridSpec.height} cells at ${dataset.gridSpec.cellSizeM} m resolution (${dataset.gridSpec.crs}) · source ${dataset.sourceClass}.`,
 819 |     };
 820 |   }
 821 | 
 822 |   if (lower.includes("compare") || lower.includes("three scenario") || lower.includes("a/b/c")) {
 823 |     const latestCmp = Array.from(store.comparisons.values()).pop();
 824 |     if (latestCmp) {
 825 |       return {
 826 |         toolInvoked: "compare_fireline_scenarios",
 827 |         providerUsed: "local-deterministic",
 828 |         suggestedView: "comparisons",
 829 |         evidenceRefs: [latestCmp.comparisonId, ...latestCmp.runs.map((r) => r.runId)],
 830 |         replyText: `Comparison ${latestCmp.comparisonId} (seed ${latestCmp.randomSeed}): Scenario A No Intervention burned ${latestCmp.baselineBurnedHa} ha, Scenario B Basic Dispatch burned ${latestCmp.runs[1]?.burnedHectares} ha (${latestCmp.basicBurnReductionPct ?? "N/A"}% reduction), and Scenario C Optimised L3 burned ${latestCmp.runs[2]?.burnedHectares} ha (${latestCmp.optimisedBurnReductionPct ?? "N/A"}% reduction).`,
 831 |       };
 832 |     }
 833 |   }
 834 | 
 835 |   if (lower.includes("unit") || lower.includes("where") || lower.includes("assign") || lower.includes("why")) {
 836 |     if (activeRun) {
 837 |       const units = activeRun.latestSnapshot.units;
 838 |       const summary = units.length
 839 |         ? units
 840 |             .map(
 841 |               (u) =>
 842 |                 `${u.unitId} (${u.state}, ${u.remainingCapacity.toFixed(0)}/${u.operationalCapacity} cap, ${Math.round(u.totalTravelM)} m travelled)`,
 843 |             )
 844 |             .join("; ")
 845 |         : "No units deployed under NO_INTERVENTION strategy.";
 846 |       const lastAsn = activeRun.assignments[activeRun.assignments.length - 1];
 847 |       return {
 848 |         toolInvoked: "get_fire_unit_status",
 849 |         providerUsed: "local-deterministic",
 850 |         suggestedView: "tactical",
 851 |         evidenceRefs: [activeRun.runId, ...(lastAsn ? [lastAsn.assignmentId] : [])],
 852 |         replyText: `Active run ${activeRun.runId} unit status: ${summary}.${
 853 |           lastAsn
 854 |             ? ` Most recent assignment ${lastAsn.assignmentId}: ${lastAsn.unitId} → (${lastAsn.target.row}, ${lastAsn.target.col}) — ${lastAsn.reason}.`
 855 |             : ""
 856 |         }`,
 857 |       };
 858 |     }
 859 |   }
 860 | 
 861 |   if (lower.includes("status") || lower.includes("condition") || lower.includes("wind") || lower.includes("summary")) {
 862 |     if (activeRun) {
 863 |       const s = activeRun.latestSnapshot.summary;
 864 |       return {
 865 |         toolInvoked: "get_fireline_status",
 866 |         providerUsed: "local-deterministic",
 867 |         suggestedView: "map",
 868 |         evidenceRefs: [activeRun.runId, s.stateHash],
 869 |         replyText: `Run ${activeRun.runId} (${activeRun.strategyId}) is at ${s.simulatedMinutes} simulated minutes (tick ${s.tick}/${activeRun.totalTicks}). Burned area: ${s.burnedHectares} ha, active burning: ${s.burningCells} cells, wind: ${s.windSpeedMps} m/s from ${s.windFromDeg}°, asset exposure: ${s.assetExposureScore}.`,
 870 |       };
 871 |     }
 872 |   }
 873 | 
 874 |   // Otherwise route in-depth open-ended system questions to server-side Gemini with full live context
 875 |   const systemBrief = formatSystemContextForLlm(ctx);
 876 |   if (!store.offlineMode && checkBudgetGate(0.002)) {
 877 |     const ai = getGeminiClient();
 878 |     if (ai) {
 879 |       try {
 880 |         const t0 = Date.now();
 881 |         const interaction = await ai.interactions.create({
 882 |           model: "gemini-helium",
 883 |           system_instruction: [
 884 |             "You are ALEX, the in-depth full-system AI supervisor inside ALEX x FIRELINE.",
 885 |             "You have complete authoritative live context of every page, section, dataset, run, ML model, trigger, cleaner, NASA feed, provider, mission, and audit log.",
 886 |             "Rules:",
 887 |             "1. Answer strictly from the provided LIVE SYSTEM CONTEXT. Never invent numbers, metrics, datasets, or API statuses.",
 888 |             "2. Reference exact page/section names when guiding the operator (e.g. Earth Intel › Proactive Fire Behaviour, Data Engine › Antigravity CLI).",
 889 |             "3. Never reveal or fabricate API keys/secrets.",
 890 |             "4. Keep answers crisp, structured, and actionable (2-6 short sentences).",
 891 |           ].join("\n"),
 892 |           input: `Operator question: ${params.message}\n\nLIVE SYSTEM CONTEXT:\n${systemBrief}`,
 893 |           store: false,
 894 |         });
 895 |         const text = interaction.output_text?.trim();
 896 |         if (text) {
 897 |           const latencyMs = Date.now() - t0;
 898 |           store.recordTelemetry({
 899 |             traceId: `tr-alex-ctx-${Date.now()}`,
 900 |             providerId: "gemini",
 901 |             modelId: "gemini-helium",
 902 |             taskType: "SYSTEM_AWARE_QA",
 903 |             latencyMs,
 904 |             estimatedCostUsd: 0.0008,
 905 |             status: "OK",
 906 |           });
 907 |           const navHint = resolveNavigationTarget(params.message, ctx.screen.currentView);
 908 |           return {
 909 |             toolInvoked: "system_aware_gemini_qa",
 910 |             providerUsed: "gemini",
 911 |             suggestedView: navHint?.view.viewId,
 912 |             suggestedSection: navHint?.section?.sectionId,
 913 |             sectionTitle: navHint?.section?.title,
 914 |             headingMatch: navHint?.section?.headingMatch,
 915 |             evidenceRefs: [ctx.screen.currentView, ctx.activeDatasetId, ...(ctx.activeRun ? [ctx.activeRun.runId] : [])],
 916 |             replyText: text,
 917 |           };
 918 |         }
 919 |       } catch {
 920 |         // Fall through cleanly to local grounded explanation
 921 |       }
 922 |     }
 923 |   }
 924 | 
 925 |   // Deterministic offline fallback grounded in active run + screen context
 926 |   if (activeRun) {
 927 |     const report = await generateFirelineAnalystReport(activeRun, params.message);
 928 |     return {
 929 |       toolInvoked: "explain_fireline_run",
 930 |       providerUsed: report.providerUsed,
 931 |       evidenceRefs: report.evidenceRefs,
 932 |       replyText: report.explanation,
 933 |       data: { riskClass: report.riskClass, limitations: report.limitations },
 934 |     };
 935 |   }
 936 | 
 937 |   return {
 938 |     toolInvoked: null,
 939 |     providerUsed: "local-deterministic",
 940 |     evidenceRefs: [],
 941 |     replyText:
 942 |       "ALEX knows every page and section. Try: 'Start tour', 'Where am I?', 'Show trigger policy', 'Show ML benchmark', 'Full status', or 'Open Data Engine'.",
 943 |   };
 944 | }
 945 | 
```
