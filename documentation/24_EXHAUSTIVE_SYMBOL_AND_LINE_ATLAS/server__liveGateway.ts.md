# Line-by-Line Atlas: `server/liveGateway.ts`

- **File**: [`server/liveGateway.ts`](../../server/liveGateway.ts)
- **Total Lines**: `1628`
- **Imports**: `14` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `7` · **Constants**: `4`



## Imports
- `L9–L9`: `import http from "http";`
- `L10–L10`: `import { WebSocket, WebSocketServer } from "ws";`
- `L11–L17`: `import {   GoogleGenAI,   Modality,   Type,   type FunctionDeclaration,   type LiveServerMessage, } from "@google/genai";`
- `L18–L18`: `import { store } from "./store";`
- `L19–L19`: `import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";`
- `L20–L20`: `import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";`
- `L21–L21`: `import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";`
- `L22–L22`: `import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";`
- `L23–L23`: `import { getAntigravityCliStatus } from "./antigravityCleaner";`
- `L24–L24`: `import { resolveNavigationTarget, SYSTEM_VIEWS } from "../src/core/systemGuide";`
- `L25–L25`: `import { AlexControlActionSchema, type AlexControlAction } from "../src/core/alexControl";`
- `L26–L26`: `import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, SCENARIO_PRESETS } from "../src/core/presets";`
- `L27–L27`: `import { cellIndex } from "../src/core/rng";`
- `L28–L28`: `import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH, type DispatchStrategyId } from "../src/core/contracts";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L30–L30` | `export LIVE_WS_PATH` | `export const LIVE_WS_PATH = "/ws/gemini-live";` |
| `L31–L31` | `export DEFAULT_LIVE_MODEL` | `export const DEFAULT_LIVE_MODEL = process.env.ALEX_LIVE_MODEL_ID \|\| "gemini-4-live";` |
| `L32–L32` | `export LIVE_PRESET_VOICES` | `export const LIVE_PRESET_VOICES = ["Zephyr", "Kore", "Puck", "Charon", "Fenrir", "Fola"] as const;` |
| `L64–L78` | `export LIVE_TOOL_DECLARATIONS` | `export const LIVE_TOOL_DECLARATIONS: FunctionDeclaration[] = [` |

## Types, Interfaces & Enums
### export interface `LiveGatewayStatus` (`L312–L326`)
- **Body (13 lines)**: `modelId: string;`, `wsPath: string;`, `configured: boolean;`, `offlineMode: boolean;`, `status: "READY" \| "AWAITING_CREDENTIALS" \| "OFFLINE";`, `audioSpec: {`, `inputFormat: string;`, `outputFormat: string;`, `chunkRecommendationMs: string;`, `};`, `voices: readonly string[];`, `tools: Array<{ name: string; description: string }>;`, `sessionCount: number;`

### interface `LiveScreenState` (`L353–L358`)
- **Body (4 lines)**: `activeRunId: string \| null;`, `activeDatasetId: string \| null;`, `currentView: string \| null;`, `currentSection: string \| null;`

### interface `ToolEnvelope` (`L385–L397`)
- **Body (11 lines)**: `status: "ok" \| "no_results" \| "invalid_argument" \| "faile`, `retryable: boolean;`, `message: string;`, `run_id?: string;`, `suggestedView?: string;`, `suggestedSection?: string;`, `sectionTitle?: string;`, `headingMatch?: string;`, `controlActions?: AlexControlAction[];`, `data: Record<string, unknown>;`, `evidence_refs: string[];`

## Function, Class & Component Breakdown
### function `readConfiguredGeminiKey` (`L37–L43`, 7 lines)
```ts
function readConfiguredGeminiKey(): string | null
```
- **Calls**: `startsWith`, `trim`

### function `getLiveGeminiClient` (`L46–L62`, 17 lines)
```ts
function getLiveGeminiClient(): GoogleGenAI | null
```
- **Comment**: Single module-scope client configured for v1beta Live API (BidiGenerateContent).
- **Calls**: `GoogleGenAI`, `readConfiguredGeminiKey`

### export function `getLiveGatewayStatus` (`L330–L351`, 22 lines)
```ts
export function getLiveGatewayStatus(): LiveGatewayStatus
```
- **Calls**: `PCM`, `map`, `readConfiguredGeminiKey`

### function `buildSystemInstruction` (`L360–L383`, 24 lines)
```ts
function buildSystemInstruction(screen: LiveScreenState): string
```
- **Calls**: `FIRELINE`, `buildFullSystemContext`, `cleaner`, `credentials`, `formatSystemContextForLlm`, `join`, `off`, `page`, `tactical`

### function `executeLiveTool` (`L399–L1142`, 744 lines)
```ts
function executeLiveTool(
  name: string,
  args: Record<string, unknown>,
  screen: LiveScreenState,
): ToolEnvelope
```
- **Calls**: `Benchmark`, `Cell`, `PASS`, `analyzeFireIntelligenceAndDispatch`, `buildFullSystemContext`, `cellIndex`, `createAndExecuteRun`, `createScenarioConfig`, `emitEvent`, `evaluateProactiveIntelligence`, `filter`, `find`, `fired`, `formatSystemContextForLlm`, `get`, `getAntigravityCliStatus`, `getMlStatus`, `getPrimaryDataset`, `groups`, `ha`, `includes`, `intensity`, `isFinite`, `isInteger`

### function `sendJson` (`L1144–L1148`, 5 lines)
```ts
function sendJson(ws: WebSocket, payload: Record<string, unknown>)
```
- **Calls**: `send`, `stringify`

### export function `attachGeminiLiveGateway` (`L1150–L1627`, 478 lines)
```ts
export function attachGeminiLiveGateway(httpServer: http.Server): WebSocketServer
```
- **Calls**: `Gate`, `URL`, `WebSocketServer`, `async`, `buildSystemInstruction`, `cleanup`, `clearTimeout`, `close`, `closed`, `connect`, `destroy`, `emit`, `executeLiveTool`, `get`, `getLiveGeminiClient`, `handleUpgrade`, `includes`, `interrupted`, `map`, `max`, `messages`, `now`, `on`, `parse`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Server-side Gemini Live API Bidirectional WebSocket Gateway (/ws/gemini-live).
   2 | // Strict architectural invariants:
   3 | // - Uses dedicated module-scope `liveAi` client on apiVersion: "v1beta" with User-Agent: "aistudio-build".
   4 | // - Default unified Live model: `gemini-4-live` (16 kHz 16-bit LE mono PCM in / 24 kHz mono PCM out).
   5 | // - API key NEVER leaves the server. Missing credentials & upstream errors are reported honestly.
   6 | // - Conversation state is completely separate from FIRELINE simulation run state (barge-in never cancels runs).
   7 | // - Tool calls execute deterministically against local `store` and return blueprint §7.3 response envelopes.
   8 | 
   9 | import http from "http";
  10 | import { WebSocket, WebSocketServer } from "ws";
  11 | import {
  12 |   GoogleGenAI,
  13 |   Modality,
  14 |   Type,
  15 |   type FunctionDeclaration,
  16 |   type LiveServerMessage,
  17 | } from "@google/genai";
  18 | import { store } from "./store";
  19 | import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
  20 | import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
  21 | import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";
  22 | import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
  23 | import { getAntigravityCliStatus } from "./antigravityCleaner";
  24 | import { resolveNavigationTarget, SYSTEM_VIEWS } from "../src/core/systemGuide";
  25 | import { AlexControlActionSchema, type AlexControlAction } from "../src/core/alexControl";
  26 | import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, SCENARIO_PRESETS } from "../src/core/presets";
  27 | import { cellIndex } from "../src/core/rng";
  28 | import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH, type DispatchStrategyId } from "../src/core/contracts";
  29 | 
  30 | export const LIVE_WS_PATH = "/ws/gemini-live";
  31 | export const DEFAULT_LIVE_MODEL = process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live";
  32 | export const LIVE_PRESET_VOICES = ["Zephyr", "Kore", "Puck", "Charon", "Fenrir", "Fola"] as const;
  33 | 
  34 | let cachedLiveAi: GoogleGenAI | null = null;
  35 | let cachedLiveKey: string | null = null;
  36 | 
  37 | function readConfiguredGeminiKey(): string | null {
  38 |   const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  39 |   if (!key || key === "MY_GEMINI_API_KEY" || key.startsWith("MY_")) {
  40 |     return null;
  41 |   }
  42 |   return key;
  43 | }
  44 | 
  45 | // Single module-scope client configured for v1beta Live API (BidiGenerateContent).
  46 | function getLiveGeminiClient(): GoogleGenAI | null {
  47 |   const key = readConfiguredGeminiKey();
  48 |   if (!key) return null;
  49 |   if (!cachedLiveAi || cachedLiveKey !== key) {
  50 |     cachedLiveKey = key;
  51 |     cachedLiveAi = new GoogleGenAI({
  52 |       apiKey: key,
  53 |       apiVersion: "v1beta",
  54 |       httpOptions: {
  55 |         headers: {
  56 |           "User-Agent": "aistudio-build",
  57 |         },
  58 |       },
  59 |     });
  60 |   }
  61 |   return cachedLiveAi;
  62 | }
  63 | 
  64 | export const LIVE_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  65 |   {
  66 |     name: "get_fireline_status",
  67 |     description:
  68 |       "Read current authoritative status, burned area, active fire cells, peak Byram intensity, wind, and asset exposure for the active or specified FIRELINE simulation run.",
  69 |     parameters: {
  70 |       type: Type.OBJECT,
  71 |       properties: {
  72 |         run_id: {
  73 |           type: Type.STRING,
  74 |           description: "Optional FIRELINE runId (defaults to the active run).",
  75 |         },
  76 |       },
  77 |     },
  78 |   },
  79 |   {
  80 |     name: "validate_fireline_dataset",
  81 |     description:
  82 |       "Inspect the aligned 64x64 dataset readiness gate, CRS, layer count, provenance, and source class.",
  83 |     parameters: {
  84 |       type: Type.OBJECT,
  85 |       properties: {
  86 |         dataset_id: {
  87 |           type: Type.STRING,
  88 |           description: "Optional datasetVersionId (defaults to active real dataset).",
  89 |         },
  90 |       },
  91 |     },
  92 |   },
  93 |   {
  94 |     name: "analyze_dispatch_and_routes",
  95 |     description:
  96 |       "Run proactive Earth Intelligence fire-density, Byram flame length, Butler-Cohen safety zone (4xL), clear road corridor ranking, real NASA FIRMS detections, water staging points, and ICS firefighter callout analysis.",
  97 |     parameters: {
  98 |       type: Type.OBJECT,
  99 |       properties: {
 100 |         run_id: {
 101 |           type: Type.STRING,
 102 |           description: "Optional FIRELINE runId (defaults to the active run).",
 103 |         },
 104 |         tick: {
 105 |           type: Type.INTEGER,
 106 |           description: "Optional 10-minute tick index to analyze (defaults to final tick).",
 107 |         },
 108 |       },
 109 |     },
 110 |   },
 111 |   {
 112 |     name: "inspect_fire_region",
 113 |     description:
 114 |       "Inspect a cell or local neighborhood on the 64x64 simulation grid (elevation, slope, fuel model, moisture, canopy, fire state, intensity, ignition risk, road/water flags).",
 115 |     parameters: {
 116 |       type: Type.OBJECT,
 117 |       properties: {
 118 |         run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
 119 |         row: { type: Type.INTEGER, description: "Grid row 0..63." },
 120 |         col: { type: Type.INTEGER, description: "Grid col 0..63." },
 121 |         radius_cells: {
 122 |           type: Type.INTEGER,
 123 |           description: "Optional neighborhood radius in cells (0..4, default 1).",
 124 |         },
 125 |       },
 126 |       required: ["row", "col"],
 127 |     },
 128 |   },
 129 |   {
 130 |     name: "get_fire_unit_status",
 131 |     description:
 132 |       "Check simulated firefighting unit locations, states (IDLE/ASSIGNED/MOVING/SUPPRESSING/COOLDOWN), remaining capacity, travel distance, and latest tactical assignment.",
 133 |     parameters: {
 134 |       type: Type.OBJECT,
 135 |       properties: {
 136 |         run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
 137 |         unit_id: { type: Type.STRING, description: "Optional specific unit ID filter." },
 138 |       },
 139 |     },
 140 |   },
 141 |   {
 142 |     name: "compare_fireline_scenarios",
 143 |     description:
 144 |       "Retrieve authoritative A/B/C fair-comparison metrics (No Intervention vs Greedy Nearest vs Optimised L3) under identical seed and initial conditions.",
 145 |     parameters: {
 146 |       type: Type.OBJECT,
 147 |       properties: {
 148 |         comparison_id: {
 149 |           type: Type.STRING,
 150 |           description: "Optional comparisonId (defaults to latest comparison).",
 151 |         },
 152 |       },
 153 |     },
 154 |   },
 155 |   {
 156 |     name: "start_fireline_scenario",
 157 |     description:
 158 |       "Execute a deterministic FIRELINE scenario preset immediately and return the new runId plus proactive dispatch summary. Only call when the operator explicitly asks to start or run a scenario.",
 159 |     parameters: {
 160 |       type: Type.OBJECT,
 161 |       properties: {
 162 |         preset_id: {
 163 |           type: Type.STRING,
 164 |           description:
 165 |             "One of: NILGIRIS-SW-BENCHMARK, EXTREME-FOEHN-BLOWUP, RESERVOIR-SPOT-CLUSTER, OVERNIGHT-HIGH-RH.",
 166 |         },
 167 |         strategy_id: {
 168 |           type: Type.STRING,
 169 |           description:
 170 |             "Optional strategy: NO_INTERVENTION, GREEDY_NEAREST, PRIORITY_WEIGHTED_L2, or OPTIMISED_L3 (default).",
 171 |         },
 172 |       },
 173 |       required: ["preset_id"],
 174 |     },
 175 |   },
 176 |   {
 177 |     name: "navigate_to_view_section",
 178 |     description:
 179 |       "Navigate the operator UI to a specific page (view) and scroll/spotlight a specific section inside it (e.g., 'earth' -> 'earth-triggers', 'predictions' -> 'predictions-features', 'datasets' -> 'datasets-cleaner'). Use whenever walking the user through the app or showing a specific section.",
 180 |     parameters: {
 181 |       type: Type.OBJECT,
 182 |       properties: {
 183 |         target: {
 184 |           type: Type.STRING,
 185 |           description: "Natural-language page/section query or exact viewId/sectionId (e.g., 'trigger policy', 'datasets-cleaner', 'feature importances', 'admin').",
 186 |         },
 187 |       },
 188 |       required: ["target"],
 189 |     },
 190 |   },
 191 |   {
 192 |     name: "list_system_pages_and_sections",
 193 |     description:
 194 |       "Return the complete catalog of all 14 FIRELINE pages and their sections so you can explain the app architecture or guide a section-by-section tour.",
 195 |     parameters: {
 196 |       type: Type.OBJECT,
 197 |       properties: {
 198 |         view_id: {
 199 |           type: Type.STRING,
 200 |           description: "Optional viewId filter to list only sections on one page.",
 201 |         },
 202 |       },
 203 |     },
 204 |   },
 205 |   {
 206 |     name: "get_full_system_snapshot",
 207 |     description:
 208 |       "Read a live, secret-free snapshot of EVERY FIRELINE subsystem right now: active screen/section, all datasets, active run, latest A/B/C comparison, dispatch plan, 8 proactive triggers, ML models, Antigravity + Local ML cleaner status, NASA feeds, providers, Earth connectors, recent events, and audit logs.",
 209 |     parameters: {
 210 |       type: Type.OBJECT,
 211 |       properties: {
 212 |         run_id: { type: Type.STRING, description: "Optional runId override." },
 213 |       },
 214 |     },
 215 |   },
 216 |   {
 217 |     name: "evaluate_proactive_triggers",
 218 |     description:
 219 |       "Evaluate all 8 autonomous proactive triggers, composite threat score (0-100), crown-fire regime, spotting distance, FWI proxy, line production deficit, and weather shift outlook.",
 220 |     parameters: {
 221 |       type: Type.OBJECT,
 222 |       properties: {
 223 |         run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
 224 |         tick: { type: Type.INTEGER, description: "Optional 10-minute tick index." },
 225 |       },
 226 |     },
 227 |   },
 228 |   {
 229 |     name: "get_ml_and_cleaner_status",
 230 |     description:
 231 |       "Read trained ML model artifacts (NDWS MLP/LogReg metrics, 8-class unknown-data identifier, UCI benchmarks), live spread inference for the active run, and Antigravity CLI / Local ML cleaner readiness.",
 232 |     parameters: {
 233 |       type: Type.OBJECT,
 234 |       properties: {
 235 |         run_id: { type: Type.STRING, description: "Optional runId for live spread inference." },
 236 |       },
 237 |     },
 238 |   },
 239 |   {
 240 |     name: "get_wind_shift_mission_status",
 241 |     description:
 242 |       "Read live Mission 01 (The Wind Shift / 12th-Hour Challenge) state: clock, disruption status, runtime wind vs immutable base, permanently failed unit, active fronts, latest replanning latency, invariant audit, and checkpoint-forked comparison delta. Read-only explanation only; never invents fire states or reassigns units.",
 243 |     parameters: {
 244 |       type: Type.OBJECT,
 245 |       properties: {
 246 |         mission_id: { type: Type.STRING, description: "Optional Wind Shift missionId; defaults to latest active mission." },
 247 |       },
 248 |     },
 249 |   },
 250 |   {
 251 |     name: "control_live_simulation",
 252 |     description:
 253 |       "Directly control the FIRELINE interactive Live Lab, Navier-Stokes liquid fluid physics solver (vorticity, buoyancy, viscosity, smoke density, reset), weather/wind (speed, bearing, 180 flip, Foehn gale, monsoon rain), tactical click brushes (ignite, retardant, water, fireline, inspect), physics toggles (crown fire, ember spotting, EMC), 3D render style/time-of-day/camera/orbit, base raster layer, overlays, or Mission 01 Wind Shift actions. Use whenever the operator asks to control, tweak, ignite, drop retardant/water, adjust smoke/liquid turbulence, change weather, or move the camera.",
 254 |     parameters: {
 255 |       type: Type.OBJECT,
 256 |       properties: {
 257 |         action_type: {
 258 |           type: Type.STRING,
 259 |           description:
 260 |             "One of: enter_live_lab, exit_live_lab, set_view_mode, live_playback, set_weather, set_physics_toggles, set_fluid_params, apply_brush, set_render_style, set_base_layer, set_overlay, mission_control.",
 261 |         },
 262 |         view_mode: { type: Type.STRING, description: "real, 2d, or 3d." },
 263 |         playback_action: { type: Type.STRING, description: "play, pause, step, or reset." },
 264 |         steps: { type: Type.INTEGER, description: "Ticks to step (1..20)." },
 265 |         weather_preset: { type: Type.STRING, description: "flip180, foehn, monsoon, or calm." },
 266 |         wind_speed_mps: { type: Type.NUMBER, description: "Wind speed 0.5..35 m/s." },
 267 |         wind_from_deg: { type: Type.NUMBER, description: "Wind direction FROM 0..360 deg." },
 268 |         temperature_c: { type: Type.NUMBER, description: "Ambient temperature -5..52 C." },
 269 |         relative_humidity_pct: { type: Type.NUMBER, description: "Relative humidity 5..100%." },
 270 |         precipitation_mm_hr: { type: Type.NUMBER, description: "Precipitation 0..50 mm/hr." },
 271 |         enable_crown_fire: { type: Type.BOOLEAN },
 272 |         enable_spotting: { type: Type.BOOLEAN },
 273 |         enable_dynamic_moisture: { type: Type.BOOLEAN },
 274 |         enable_fluid: { type: Type.BOOLEAN },
 275 |         show_fluid_sheets: { type: Type.BOOLEAN },
 276 |         reset_fluid: { type: Type.BOOLEAN },
 277 |         vorticity: { type: Type.NUMBER, description: "Navier-Stokes vorticity confinement 0..45." },
 278 |         buoyancy: { type: Type.NUMBER, description: "Thermal buoyancy multiplier 0.2..3.5." },
 279 |         viscosity: { type: Type.NUMBER, description: "Fluid viscosity 0..0.004." },
 280 |         smoke_density: { type: Type.NUMBER, description: "Smoke plume density 0.2..2.5." },
 281 |         brush_mode: { type: Type.STRING, description: "inspect, ignite, retardant, water, or fireline." },
 282 |         row: { type: Type.INTEGER, description: "Optional target grid row 0..63." },
 283 |         col: { type: Type.INTEGER, description: "Optional target grid col 0..63." },
 284 |         render_style: { type: Type.STRING, description: "realistic, voxel, or retro." },
 285 |         time_of_day: { type: Type.STRING, description: "day, golden, or night." },
 286 |         camera: { type: Type.STRING, description: "iso, top, low, fire, or secondary." },
 287 |         auto_orbit: { type: Type.BOOLEAN },
 288 |         base_layer: { type: Type.STRING, description: "vegetation, elevation, slope, moisture, risk, arrival, or dnbr." },
 289 |         overlay_key: { type: Type.STRING, description: "fireState, suppression, roads, water, assets, units, routes, wind, or gridLines." },
 290 |         overlay_enabled: { type: Type.BOOLEAN },
 291 |         mission_action: { type: Type.STRING, description: "open, step, disrupt, replan, compare, or close." },
 292 |       },
 293 |       required: ["action_type"],
 294 |     },
 295 |   },
 296 |   {
 297 |     name: "end_live_session",
 298 |     description:
 299 |       "Gracefully terminate the current live voice/text session when the operator asks to end, close, disconnect, hang up, or says goodbye. Give a brief calm farewell and call this tool — active FIRELINE simulations are never paused or cancelled.",
 300 |     parameters: {
 301 |       type: Type.OBJECT,
 302 |       properties: {
 303 |         reason: {
 304 |           type: Type.STRING,
 305 |           description: "Brief reason the session is ending (e.g., Operator requested disconnect).",
 306 |         },
 307 |       },
 308 |     },
 309 |   },
 310 | ];
 311 | 
 312 | export interface LiveGatewayStatus {
 313 |   modelId: string;
 314 |   wsPath: string;
 315 |   configured: boolean;
 316 |   offlineMode: boolean;
 317 |   status: "READY" | "AWAITING_CREDENTIALS" | "OFFLINE";
 318 |   audioSpec: {
 319 |     inputFormat: string;
 320 |     outputFormat: string;
 321 |     chunkRecommendationMs: string;
 322 |   };
 323 |   voices: readonly string[];
 324 |   tools: Array<{ name: string; description: string }>;
 325 |   sessionCount: number;
 326 | }
 327 | 
 328 | let activeSessions = 0;
 329 | 
 330 | export function getLiveGatewayStatus(): LiveGatewayStatus {
 331 |   const configured = readConfiguredGeminiKey() !== null;
 332 |   const offlineMode = store.offlineMode;
 333 |   return {
 334 |     modelId: DEFAULT_LIVE_MODEL,
 335 |     wsPath: LIVE_WS_PATH,
 336 |     configured,
 337 |     offlineMode,
 338 |     status: offlineMode ? "OFFLINE" : configured ? "READY" : "AWAITING_CREDENTIALS",
 339 |     audioSpec: {
 340 |       inputFormat: "16 kHz, 16-bit LE mono PCM (audio/pcm;rate=16000)",
 341 |       outputFormat: "24 kHz mono PCM",
 342 |       chunkRecommendationMs: "40–100 ms",
 343 |     },
 344 |     voices: LIVE_PRESET_VOICES,
 345 |     tools: LIVE_TOOL_DECLARATIONS.map((t) => ({
 346 |       name: t.name ?? "",
 347 |       description: t.description ?? "",
 348 |     })),
 349 |     sessionCount: activeSessions,
 350 |   };
 351 | }
 352 | 
 353 | interface LiveScreenState {
 354 |   activeRunId: string | null;
 355 |   activeDatasetId: string | null;
 356 |   currentView: string | null;
 357 |   currentSection: string | null;
 358 | }
 359 | 
 360 | function buildSystemInstruction(screen: LiveScreenState): string {
 361 |   const fullCtx = buildFullSystemContext({
 362 |     activeRunId: screen.activeRunId,
 363 |     activeDatasetId: screen.activeDatasetId,
 364 |     currentView: screen.currentView,
 365 |     currentSection: screen.currentSection,
 366 |   });
 367 | 
 368 |   return [
 369 |     "You are ALEX, the calm, omniscient, voice-first cognitive supervisor for ALEX x FIRELINE (Autonomous Wildfire Simulation & Containment Intelligence).",
 370 |     "You know EVERY internal page (14 views), EVERY section on each page, every API endpoint, dataset, simulation run, A/B/C comparison, proactive trigger, trained ML model, unknown-data cleaner (Antigravity CLI + built-in Local ML fallback), NASA/Earth connector, provider, Adaption bundle, and audit log.",
 371 |     "HARD GROUNDING RULES:",
 372 |     "1. Never invent fire spread rates, burned areas, wind speeds, hotspot detections, containment times, model metrics, or dispatch counts. Call the declared FIRELINE tools to read authoritative deterministic data and cite real numbers.",
 373 |     "2. When the operator asks to see, open, explain, walk through, or navigate to a page or section, call `navigate_to_view_section` to actually move and spotlight their screen on that exact section, then explain it clearly.",
 374 |     "3. Make at most two consecutive tool calls before giving the operator a clear spoken update.",
 375 |     "4. Conversation state is strictly separate from simulation state. If the operator interrupts you, stop speaking smoothly and never claim a simulation was paused or cancelled.",
 376 |     "5. Always be transparent that FIRELINE spread forecasts, derived thermal proxies, and ICS callout briefs are deterministic decision-support outputs computed from real ingested datasets, not live emergency dispatch. Honestly report unset external credentials (e.g. EARTH_ENGINE_ACCESS_TOKEN).",
 377 |     "6. Keep spoken answers crisp, direct, and tactical (2-4 short sentences unless asked for detail). Never read raw JSON or API keys aloud.",
 378 |     "7. You have FULL real-time control of the Live Lab, Navier-Stokes liquid fluid fire/smoke solver, weather/wind, spot ignitions, retardant/water drops, firelines, 3D camera/styles/time-of-day, layers, and Wind Shift Mission via `control_live_simulation`. Never claim an unsupported action — call the tool directly and confirm the executed settings concisely.",
 379 |     "8. When the operator asks to end the session, hang up, disconnect, stop talking for good, or says goodbye, deliver a brief calm one-sentence sign-off (noting that any active FIRELINE simulation continues unaffected) and call the `end_live_session` tool.",
 380 |     "LIVE FULL-SYSTEM CONTEXT:",
 381 |     formatSystemContextForLlm(fullCtx),
 382 |   ].join("\n");
 383 | }
 384 | 
 385 | interface ToolEnvelope {
 386 |   status: "ok" | "no_results" | "invalid_argument" | "failed";
 387 |   retryable: boolean;
 388 |   message: string;
 389 |   run_id?: string;
 390 |   suggestedView?: string;
 391 |   suggestedSection?: string;
 392 |   sectionTitle?: string;
 393 |   headingMatch?: string;
 394 |   controlActions?: AlexControlAction[];
 395 |   data: Record<string, unknown>;
 396 |   evidence_refs: string[];
 397 | }
 398 | 
 399 | function executeLiveTool(
 400 |   name: string,
 401 |   args: Record<string, unknown>,
 402 |   screen: LiveScreenState,
 403 | ): ToolEnvelope {
 404 |   const defaultRunId = screen.activeRunId;
 405 |   const resolveRun = (requested?: unknown) => {
 406 |     const id = typeof requested === "string" && requested.trim() ? requested.trim() : defaultRunId;
 407 |     return (id ? store.runs.get(id) : undefined) ?? Array.from(store.runs.values()).pop() ?? null;
 408 |   };
 409 | 
 410 |   try {
 411 |     switch (name) {
 412 |       case "get_fireline_status": {
 413 |         const run = resolveRun(args.run_id);
 414 |         if (!run) {
 415 |           return {
 416 |             status: "no_results",
 417 |             retryable: false,
 418 |             message: "No simulation runs are available in local storage.",
 419 |             data: {},
 420 |             evidence_refs: [],
 421 |           };
 422 |         }
 423 |         const s = run.latestSnapshot.summary;
 424 |         const m = run.metrics;
 425 |         return {
 426 |           status: "ok",
 427 |           retryable: false,
 428 |           message: `Run ${run.runId} (${run.strategyId}): ${s.burnedHectares} ha burned, ${s.burningCells} burning cells, peak ${m?.peakIntensityKwM ?? s.peakIntensityKwM} kW/m.`,
 429 |           run_id: run.runId,
 430 |           suggestedView: "overview",
 431 |           data: {
 432 |             runId: run.runId,
 433 |             strategyId: run.strategyId,
 434 |             simulatedMinutes: s.simulatedMinutes,
 435 |             tick: s.tick,
 436 |             totalTicks: run.totalTicks,
 437 |             burnedHectares: s.burnedHectares,
 438 |             burningCells: s.burningCells,
 439 |             activeFireFrontCells: s.activeFireFrontCells,
 440 |             peakIntensityKwM: m?.peakIntensityKwM ?? s.peakIntensityKwM,
 441 |             windSpeedMps: s.windSpeedMps,
 442 |             windFromDeg: s.windFromDeg,
 443 |             assetExposureScore: s.assetExposureScore,
 444 |             containmentTimeMin: m?.containmentTimeMin ?? null,
 445 |             resourceConsumed: m?.totalResourceConsumed ?? s.resourceConsumed,
 446 |             totalTravelM: Math.round(m?.totalTravelDistanceM ?? s.totalTravelM),
 447 |           },
 448 |           evidence_refs: [run.runId, run.configHash, s.stateHash],
 449 |         };
 450 |       }
 451 | 
 452 |       case "validate_fireline_dataset": {
 453 |         const dsId =
 454 |           typeof args.dataset_id === "string" && args.dataset_id.trim()
 455 |             ? args.dataset_id.trim()
 456 |             : store.getPrimaryDataset().datasetVersionId;
 457 |         const ds = store.datasets.get(dsId) ?? Array.from(store.datasets.values())[0];
 458 |         if (!ds) {
 459 |           return {
 460 |             status: "no_results",
 461 |             retryable: false,
 462 |             message: "No datasets found.",
 463 |             data: {},
 464 |             evidence_refs: [],
 465 |           };
 466 |         }
 467 |         return {
 468 |           status: "ok",
 469 |           retryable: false,
 470 |           message: `Dataset ${ds.datasetVersionId} is ${ds.readiness.status} (${ds.readiness.layerStats.length} layers, ${ds.assets.length} protected assets).`,
 471 |           suggestedView: "datasets",
 472 |           data: {
 473 |             datasetVersionId: ds.datasetVersionId,
 474 |             name: ds.name,
 475 |             readinessStatus: ds.readiness.status,
 476 |             sourceClass: ds.sourceClass,
 477 |             crs: ds.gridSpec.crs,
 478 |             grid: `${ds.gridSpec.width}x${ds.gridSpec.height} @ ${ds.gridSpec.cellSizeM}m`,
 479 |             layerCount: ds.readiness.layerStats.length,
 480 |             assetCount: ds.assets.length,
 481 |             waterStagingCount: ds.waterStagingPoints?.length ?? 0,
 482 |             weatherSliceCount: ds.weatherSeries?.length ?? 0,
 483 |           },
 484 |           evidence_refs: [ds.datasetVersionId, ds.gridSpec.gridSpecId],
 485 |         };
 486 |       }
 487 | 
 488 |       case "analyze_dispatch_and_routes": {
 489 |         const run = resolveRun(args.run_id);
 490 |         if (!run) {
 491 |           return {
 492 |             status: "no_results",
 493 |             retryable: false,
 494 |             message: "No simulation run available to analyze.",
 495 |             data: {},
 496 |             evidence_refs: [],
 497 |           };
 498 |         }
 499 |         const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
 500 |         const tickArg = typeof args.tick === "number" && Number.isFinite(args.tick) ? Math.round(args.tick) : undefined;
 501 |         const plan = analyzeFireIntelligenceAndDispatch(ds, run, tickArg);
 502 |         const topRoutes = plan.corridors.slice(0, 3).map((c) => ({
 503 |           label: c.label,
 504 |           status: c.status,
 505 |           distanceM: c.distanceM,
 506 |           etaMinutes: c.etaMinutes,
 507 |           pavedPct: c.pavedPct,
 508 |           gravelPct: c.gravelPct,
 509 |         }));
 510 |         return {
 511 |           status: "ok",
 512 |           retryable: false,
 513 |           message: `${plan.nwcgClass} intensity (${plan.peakIntensityKwM} kW/m, flame ${plan.byramFlameLengthM} m, SSD ${plan.butlerCohenSsdM} m). Dispatching ${plan.totalPersonnel} personnel via ${topRoutes[0]?.label ?? "none"}.`,
 514 |           run_id: run.runId,
 515 |           suggestedView: "earth",
 516 |           data: {
 517 |             sourceMode: plan.sourceMode,
 518 |             nwcgClass: plan.nwcgClass,
 519 |             peakIntensityKwM: plan.peakIntensityKwM,
 520 |             byramFlameLengthM: plan.byramFlameLengthM,
 521 |             butlerCohenSsdM: plan.butlerCohenSsdM,
 522 |             totalEstimatedFrpMw: plan.totalEstimatedFrpMw,
 523 |             affectedAreaHa: plan.affectedAreaHa,
 524 |             potentially120mHa: plan.potentially120mHa,
 525 |             totalPersonnel: plan.totalPersonnel,
 526 |             totalPopulationAtRisk: plan.totalPopulationAtRisk,
 527 |             latAirTankerTriggered: plan.latAirTankerTriggered,
 528 |             topRoutes,
 529 |             firmsDetectionCount: plan.firmsDetections?.length ?? 0,
 530 |             waterStagingCount: plan.waterStagingPoints?.length ?? 0,
 531 |             microMet: plan.microMet,
 532 |             resources: plan.resources.map((r) => ({
 533 |               type: r.resourceType,
 534 |               qty: r.quantity,
 535 |               personnel: r.personnelPerUnit * r.quantity,
 536 |             })),
 537 |           },
 538 |           evidence_refs: [run.runId, ds.datasetVersionId, `TICK:${plan.tick}`],
 539 |         };
 540 |       }
 541 | 
 542 |       case "inspect_fire_region": {
 543 |         const run = resolveRun(args.run_id);
 544 |         if (!run) {
 545 |           return {
 546 |             status: "no_results",
 547 |             retryable: false,
 548 |             message: "No simulation run available.",
 549 |             data: {},
 550 |             evidence_refs: [],
 551 |           };
 552 |         }
 553 |         const row = Number(args.row);
 554 |         const col = Number(args.col);
 555 |         if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
 556 |           return {
 557 |             status: "invalid_argument",
 558 |             retryable: false,
 559 |             message: `Row and col must be integers between 0 and ${GRID_HEIGHT - 1}.`,
 560 |             data: {},
 561 |             evidence_refs: [],
 562 |           };
 563 |         }
 564 |         const radius = Math.max(0, Math.min(4, Number.isFinite(Number(args.radius_cells)) ? Math.round(Number(args.radius_cells)) : 1));
 565 |         const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
 566 |         const snap = run.latestSnapshot;
 567 |         const centerIdx = cellIndex(row, col);
 568 |         let maxIntensity = 0;
 569 |         let burningInRegion = 0;
 570 |         let roadCells = 0;
 571 |         let waterCells = 0;
 572 |         let totalCells = 0;
 573 |         for (let r = Math.max(0, row - radius); r <= Math.min(GRID_HEIGHT - 1, row + radius); r++) {
 574 |           for (let c = Math.max(0, col - radius); c <= Math.min(GRID_WIDTH - 1, col + radius); c++) {
 575 |             const idx = cellIndex(r, c);
 576 |             totalCells++;
 577 |             if (snap.intensities[idx] > maxIntensity) maxIntensity = snap.intensities[idx];
 578 |             if (snap.fireStates[idx] === 2) burningInRegion++;
 579 |             if (ds.roads[idx] === 1) roadCells++;
 580 |             if (ds.waterSources[idx] === 1) waterCells++;
 581 |           }
 582 |         }
 583 |         const veg = ds.vegetation[centerIdx];
 584 |         return {
 585 |           status: "ok",
 586 |           retryable: false,
 587 |           message: `Cell (${row}, ${col}) is ${FUEL_MODELS[veg].name} at ${Math.round(ds.elevation[centerIdx])} m, slope ${ds.slopeDeg[centerIdx].toFixed(1)}°, ${burningInRegion}/${totalCells} burning cells in radius ${radius}.`,
 588 |           run_id: run.runId,
 589 |           suggestedView: "map",
 590 |           data: {
 591 |             row,
 592 |             col,
 593 |             radiusCells: radius,
 594 |             elevationM: Math.round(ds.elevation[centerIdx]),
 595 |             slopeDeg: Number(ds.slopeDeg[centerIdx].toFixed(1)),
 596 |             fuelClass: FUEL_MODELS[veg].name,
 597 |             burnable: ds.burnableMask[centerIdx] === 1,
 598 |             fuelMoisture: ds.fuelMoisture[centerIdx],
 599 |             centerIntensityKwM: Math.round(snap.intensities[centerIdx]),
 600 |             maxRegionIntensityKwM: Math.round(maxIntensity),
 601 |             burningInRegion,
 602 |             roadCells,
 603 |             waterCells,
 604 |             totalCells,
 605 |           },
 606 |           evidence_refs: [run.runId, `CELL:R${row}C${col}`],
 607 |         };
 608 |       }
 609 | 
 610 |       case "get_fire_unit_status": {
 611 |         const run = resolveRun(args.run_id);
 612 |         if (!run) {
 613 |           return {
 614 |             status: "no_results",
 615 |             retryable: false,
 616 |             message: "No simulation run available.",
 617 |             data: {},
 618 |             evidence_refs: [],
 619 |           };
 620 |         }
 621 |         const filterId = typeof args.unit_id === "string" && args.unit_id.trim() ? args.unit_id.trim().toUpperCase() : null;
 622 |         const units = run.latestSnapshot.units.filter((u) => !filterId || u.unitId.toUpperCase().includes(filterId));
 623 |         return {
 624 |           status: units.length > 0 ? "ok" : "no_results",
 625 |           retryable: false,
 626 |           message:
 627 |             units.length > 0
 628 |               ? `${units.length} unit(s) reported for ${run.runId}.`
 629 |               : `No matching units found for ${run.runId} (strategy ${run.strategyId}).`,
 630 |           run_id: run.runId,
 631 |           suggestedView: "tactical",
 632 |           data: {
 633 |             unitCount: units.length,
 634 |             units: units.map((u) => ({
 635 |               unitId: u.unitId,
 636 |               callsign: u.callsign,
 637 |               state: u.state,
 638 |               remainingCapacity: Math.round(u.remainingCapacity),
 639 |               operationalCapacity: u.operationalCapacity,
 640 |               totalTravelM: Math.round(u.totalTravelM),
 641 |               row: u.position.row,
 642 |               col: u.position.col,
 643 |             })),
 644 |             recentAssignments: run.assignments.slice(-3).map((a) => ({
 645 |               unitId: a.unitId,
 646 |               target: a.target,
 647 |               reason: a.reason,
 648 |             })),
 649 |           },
 650 |           evidence_refs: [run.runId, ...run.assignments.slice(-2).map((a) => a.assignmentId)],
 651 |         };
 652 |       }
 653 | 
 654 |       case "compare_fireline_scenarios": {
 655 |         const cmpId = typeof args.comparison_id === "string" && args.comparison_id.trim() ? args.comparison_id.trim() : null;
 656 |         const cmp = (cmpId ? store.comparisons.get(cmpId) : undefined) ?? Array.from(store.comparisons.values()).pop();
 657 |         if (!cmp) {
 658 |           return {
 659 |             status: "no_results",
 660 |             retryable: false,
 661 |             message: "No A/B/C scenario comparisons stored yet.",
 662 |             data: {},
 663 |             evidence_refs: [],
 664 |           };
 665 |         }
 666 |         return {
 667 |           status: "ok",
 668 |           retryable: false,
 669 |           message: `Comparison ${cmp.comparisonId}: A=${cmp.baselineBurnedHa} ha, B=${cmp.runs[1]?.burnedHectares ?? "N/A"} ha (${cmp.basicBurnReductionPct ?? "N/A"}% saved), C=${cmp.runs[2]?.burnedHectares ?? "N/A"} ha (${cmp.optimisedBurnReductionPct ?? "N/A"}% saved).`,
 670 |           suggestedView: "comparisons",
 671 |           data: {
 672 |             comparisonId: cmp.comparisonId,
 673 |             randomSeed: cmp.randomSeed,
 674 |             baselineBurnedHa: cmp.baselineBurnedHa,
 675 |             basicBurnReductionPct: cmp.basicBurnReductionPct,
 676 |             optimisedBurnReductionPct: cmp.optimisedBurnReductionPct,
 677 |             runs: cmp.runs.map((r) => ({
 678 |               runId: r.runId,
 679 |               strategyId: r.strategyId,
 680 |               burnedHectares: r.burnedHectares,
 681 |               containmentTimeMin: r.containmentTimeMin,
 682 |               totalTravelM: Math.round(r.totalTravelDistanceM),
 683 |               resourceConsumed: r.totalResourceConsumed,
 684 |             })),
 685 |           },
 686 |           evidence_refs: [cmp.comparisonId, ...cmp.runs.map((r) => r.runId)],
 687 |         };
 688 |       }
 689 | 
 690 |       case "start_fireline_scenario": {
 691 |         const presetId = typeof args.preset_id === "string" ? args.preset_id.trim() : "";
 692 |         const preset = SCENARIO_PRESETS.find((p) => p.presetId === presetId);
 693 |         if (!preset) {
 694 |           return {
 695 |             status: "invalid_argument",
 696 |             retryable: false,
 697 |             message: `Unknown preset_id "${presetId}". Choose one of: ${SCENARIO_PRESETS.map((p) => p.presetId).join(", ")}.`,
 698 |             data: {},
 699 |             evidence_refs: [],
 700 |           };
 701 |         }
 702 |         const allowedStrategies: DispatchStrategyId[] = [
 703 |           "NO_INTERVENTION",
 704 |           "GREEDY_NEAREST",
 705 |           "PRIORITY_WEIGHTED_L2",
 706 |           "OPTIMISED_L3",
 707 |         ];
 708 |         const requestedStrategy = typeof args.strategy_id === "string" ? args.strategy_id.trim() : "OPTIMISED_L3";
 709 |         const strategyId = allowedStrategies.includes(requestedStrategy as DispatchStrategyId)
 710 |           ? (requestedStrategy as DispatchStrategyId)
 711 |           : "OPTIMISED_L3";
 712 |         const ds = store.getPrimaryDataset();
 713 |         const scenario = createScenarioConfig({
 714 |           scenarioId: `SCN-LIVE-${Date.now().toString(36).toUpperCase()}`,
 715 |           name: `${preset.label} (Voice Initiated)`,
 716 |           datasetVersionId: ds.datasetVersionId,
 717 |           ignitionCells: preset.ignitionCells,
 718 |           durationMinutes: preset.durationMinutes,
 719 |           weather: {
 720 |             windSpeedMps: preset.windSpeedMps,
 721 |             windFromDeg: preset.windFromDeg,
 722 |             temperatureC: preset.temperatureC,
 723 |             relativeHumidityPct: preset.relativeHumidityPct,
 724 |             precipitationMmPerHr: 0,
 725 |             windShiftPerHourDeg: 4,
 726 |           },
 727 |           fuelMoistureMultiplier: preset.fuelMoistureMultiplier,
 728 |           strategyId,
 729 |           reserveUnitCount: preset.reserveUnitCount,
 730 |           randomSeed: preset.randomSeed,
 731 |           objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
 732 |         });
 733 |         store.scenarios.set(scenario.scenarioId, scenario);
 734 |         const run = store.createAndExecuteRun(scenario);
 735 |         const plan = analyzeFireIntelligenceAndDispatch(ds, run);
 736 |         store.emitEvent({
 737 |           eventType: "fire.region.risk_changed",
 738 |           sourceService: "alex-live-gateway",
 739 |           traceId: `tr-live-${Date.now()}`,
 740 |           missionId: run.missionId,
 741 |           scenarioId: run.scenarioId,
 742 |           runId: run.runId,
 743 |           idempotencyKey: `LIVE:${run.runId}:${plan.tick}`,
 744 |           payload: {
 745 |             mode: "PROACTIVE_DISPATCH_BRIEF",
 746 |             nwcgClass: plan.nwcgClass,
 747 |             affectedAreaHa: plan.affectedAreaHa,
 748 |             potentially120mHa: plan.potentially120mHa,
 749 |             totalPersonnel: plan.totalPersonnel,
 750 |             primaryRoute: plan.corridors[0]?.label ?? "None",
 751 |           },
 752 |           evidenceRefs: [run.runId, ds.datasetVersionId],
 753 |         });
 754 |         const runMetrics = run.metrics;
 755 |         const burnedHa = runMetrics?.burnedHectares ?? run.latestSnapshot.summary.burnedHectares;
 756 |         const peakKwM = runMetrics?.peakIntensityKwM ?? run.latestSnapshot.summary.peakIntensityKwM;
 757 |         return {
 758 |           status: "ok",
 759 |           retryable: false,
 760 |           message: `Started ${preset.label} as ${run.runId} (${strategyId}). Final burned area: ${burnedHa} ha, peak intensity: ${peakKwM} kW/m (${plan.nwcgClass}).`,
 761 |           run_id: run.runId,
 762 |           suggestedView: "earth",
 763 |           data: {
 764 |             runId: run.runId,
 765 |             presetId: preset.presetId,
 766 |             strategyId,
 767 |             burnedHectares: burnedHa,
 768 |             peakIntensityKwM: peakKwM,
 769 |             nwcgClass: plan.nwcgClass,
 770 |             totalPersonnel: plan.totalPersonnel,
 771 |             primaryRoute: plan.corridors[0]?.label ?? "None",
 772 |           },
 773 |           evidence_refs: [run.runId, scenario.scenarioId, ds.datasetVersionId],
 774 |         };
 775 |       }
 776 | 
 777 |       case "control_live_simulation": {
 778 |         const at = String(args.action_type ?? "");
 779 |         const candidate: Record<string, unknown> = { type: at };
 780 |         if (at === "enter_live_lab" || at === "set_view_mode") {
 781 |           if (args.view_mode !== undefined) candidate.viewMode = args.view_mode;
 782 |         } else if (at === "live_playback") {
 783 |           candidate.action = args.playback_action ?? "play";
 784 |           if (args.steps !== undefined) candidate.steps = Number(args.steps);
 785 |         } else if (at === "set_weather") {
 786 |           if (args.weather_preset !== undefined) candidate.preset = args.weather_preset;
 787 |           if (args.wind_speed_mps !== undefined) candidate.windSpeedMps = Number(args.wind_speed_mps);
 788 |           if (args.wind_from_deg !== undefined) candidate.windFromDeg = Number(args.wind_from_deg);
 789 |           if (args.temperature_c !== undefined) candidate.temperatureC = Number(args.temperature_c);
 790 |           if (args.relative_humidity_pct !== undefined) candidate.relativeHumidityPct = Number(args.relative_humidity_pct);
 791 |           if (args.precipitation_mm_hr !== undefined) candidate.precipitationMmPerHr = Number(args.precipitation_mm_hr);
 792 |         } else if (at === "set_physics_toggles") {
 793 |           if (typeof args.enable_crown_fire === "boolean") candidate.enableCrownFire = args.enable_crown_fire;
 794 |           if (typeof args.enable_spotting === "boolean") candidate.enableSpotting = args.enable_spotting;
 795 |           if (typeof args.enable_dynamic_moisture === "boolean") candidate.enableDynamicMoisture = args.enable_dynamic_moisture;
 796 |           if (typeof args.enable_fluid === "boolean") candidate.enableFluid = args.enable_fluid;
 797 |         } else if (at === "set_fluid_params") {
 798 |           if (typeof args.enable_fluid === "boolean") candidate.enableFluid = args.enable_fluid;
 799 |           if (typeof args.show_fluid_sheets === "boolean") candidate.showFluidSheets = args.show_fluid_sheets;
 800 |           if (typeof args.reset_fluid === "boolean") candidate.resetFluid = args.reset_fluid;
 801 |           if (args.vorticity !== undefined) candidate.vorticity = Number(args.vorticity);
 802 |           if (args.buoyancy !== undefined) candidate.buoyancy = Number(args.buoyancy);
 803 |           if (args.viscosity !== undefined) candidate.viscosity = Number(args.viscosity);
 804 |           if (args.smoke_density !== undefined) candidate.smokeDensityScale = Number(args.smoke_density);
 805 |         } else if (at === "apply_brush") {
 806 |           candidate.mode = args.brush_mode ?? "ignite";
 807 |           if (args.row !== undefined) candidate.row = Number(args.row);
 808 |           if (args.col !== undefined) candidate.col = Number(args.col);
 809 |         } else if (at === "set_render_style") {
 810 |           if (args.render_style !== undefined) candidate.style = args.render_style;
 811 |           if (args.time_of_day !== undefined) candidate.timeOfDay = args.time_of_day;
 812 |           if (args.camera !== undefined) candidate.camera = args.camera;
 813 |           if (typeof args.auto_orbit === "boolean") candidate.autoOrbit = args.auto_orbit;
 814 |         } else if (at === "set_base_layer") {
 815 |           candidate.baseLayer = args.base_layer ?? "vegetation";
 816 |         } else if (at === "set_overlay") {
 817 |           candidate.overlay = args.overlay_key ?? "fireState";
 818 |           candidate.enabled = Boolean(args.overlay_enabled ?? true);
 819 |         } else if (at === "mission_control") {
 820 |           candidate.action = args.mission_action ?? "open";
 821 |           if (args.steps !== undefined) candidate.steps = Number(args.steps);
 822 |         }
 823 | 
 824 |         const parsed = AlexControlActionSchema.safeParse(candidate);
 825 |         if (!parsed.success) {
 826 |           return {
 827 |             status: "invalid_argument",
 828 |             retryable: false,
 829 |             message: `Invalid control directive: ${parsed.error.issues[0]?.message ?? "schema mismatch"}`,
 830 |             data: {},
 831 |             evidence_refs: [],
 832 |           };
 833 |         }
 834 |         return {
 835 |           status: "ok",
 836 |           retryable: false,
 837 |           message: `Executed control directive: ${parsed.data.type}.`,
 838 |           suggestedView: parsed.data.type === "mission_control" ? undefined : "map",
 839 |           controlActions: [parsed.data],
 840 |           data: { action: parsed.data },
 841 |           evidence_refs: [`CTRL:${parsed.data.type}`],
 842 |         };
 843 |       }
 844 | 
 845 |       case "end_live_session": {
 846 |         const reason =
 847 |           typeof args.reason === "string" && args.reason.trim()
 848 |             ? args.reason.trim()
 849 |             : "Operator requested end of live session";
 850 |         return {
 851 |           status: "ok",
 852 |           retryable: false,
 853 |           message: `Ending live session (${reason}). Active FIRELINE simulations continue unaffected.`,
 854 |           data: {
 855 |             ending: true,
 856 |             endedBy: "model",
 857 |             reason,
 858 |           },
 859 |           evidence_refs: ["LIVE_SESSION:END"],
 860 |         };
 861 |       }
 862 | 
 863 |       case "navigate_to_view_section": {
 864 |         const target = typeof args.target === "string" ? args.target.trim() : "";
 865 |         const resolved = resolveNavigationTarget(target);
 866 |         if (!resolved) {
 867 |           return {
 868 |             status: "no_results",
 869 |             retryable: false,
 870 |             message: `No matching page or section found for "${target}". Available views: ${SYSTEM_VIEWS.map((v) => v.viewId).join(", ")}.`,
 871 |             data: { availableViews: SYSTEM_VIEWS.map((v) => v.viewId) },
 872 |             evidence_refs: [],
 873 |           };
 874 |         }
 875 |         const sec = resolved.section;
 876 |         return {
 877 |           status: "ok",
 878 |           retryable: false,
 879 |           message: sec
 880 |             ? `Navigated to ${resolved.view.label} → ${sec.title}: ${sec.summary}`
 881 |             : `Navigated to ${resolved.view.label}: ${resolved.view.purpose}`,
 882 |           suggestedView: resolved.view.viewId,
 883 |           suggestedSection: sec?.sectionId,
 884 |           sectionTitle: sec?.title,
 885 |           headingMatch: sec?.headingMatch,
 886 |           data: {
 887 |             viewId: resolved.view.viewId,
 888 |             viewLabel: resolved.view.label,
 889 |             purpose: resolved.view.purpose,
 890 |             sectionId: sec?.sectionId ?? null,
 891 |             sectionTitle: sec?.title ?? null,
 892 |             sectionSummary: sec?.summary ?? null,
 893 |             availableSections: resolved.view.sections.map((s) => ({
 894 |               sectionId: s.sectionId,
 895 |               title: s.title,
 896 |             })),
 897 |           },
 898 |           evidence_refs: [`VIEW:${resolved.view.viewId}`, ...(sec ? [`SECTION:${sec.sectionId}`] : [])],
 899 |         };
 900 |       }
 901 | 
 902 |       case "list_system_pages_and_sections": {
 903 |         const filterView = typeof args.view_id === "string" && args.view_id.trim() ? args.view_id.trim().toLowerCase() : null;
 904 |         const matched = filterView
 905 |           ? SYSTEM_VIEWS.filter((v) => v.viewId === filterView || v.label.toLowerCase() === filterView)
 906 |           : SYSTEM_VIEWS;
 907 |         return {
 908 |           status: matched.length > 0 ? "ok" : "no_results",
 909 |           retryable: false,
 910 |           message: filterView
 911 |             ? matched.length > 0
 912 |               ? `${matched[0].label} has ${matched[0].sections.length} sections.`
 913 |               : `Unknown view "${filterView}".`
 914 |             : `FIRELINE has ${SYSTEM_VIEWS.length} pages across 3 groups (${SYSTEM_VIEWS.reduce((n, v) => n + v.sections.length, 0)} sections total).`,
 915 |           data: {
 916 |             views: matched.map((v) => ({
 917 |               viewId: v.viewId,
 918 |               label: v.label,
 919 |               group: v.group,
 920 |               purpose: v.purpose,
 921 |               endpoints: v.endpoints,
 922 |               sections: v.sections.map((s) => ({ sectionId: s.sectionId, title: s.title, summary: s.summary })),
 923 |             })),
 924 |           },
 925 |           evidence_refs: ["SYSTEM_GUIDE:V1"],
 926 |         };
 927 |       }
 928 | 
 929 |       case "get_full_system_snapshot": {
 930 |         const reqRun = typeof args.run_id === "string" && args.run_id.trim() ? args.run_id.trim() : screen.activeRunId;
 931 |         const ctx = buildFullSystemContext({
 932 |           activeRunId: reqRun,
 933 |           activeDatasetId: screen.activeDatasetId,
 934 |           currentView: screen.currentView,
 935 |           currentSection: screen.currentSection,
 936 |         });
 937 |         return {
 938 |           status: "ok",
 939 |           retryable: false,
 940 |           message: `Snapshot: ${ctx.runtime.datasetCount} datasets, ${ctx.runtime.runCount} runs, ${ctx.runtime.comparisonCount} comparisons, ${ctx.runtime.missionCount} missions, threat ${ctx.proactiveIntel ? `${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel})` : "n/a"}, ML ${ctx.ml.ready ? "ready" : "unavailable"}, cleaners: cli=${ctx.cleaners.cliAvailable}, localMl=${ctx.cleaners.localMlAvailable}.`,
 941 |           run_id: ctx.activeRun?.runId,
 942 |           data: {
 943 |             summaryText: formatSystemContextForLlm(ctx),
 944 |             runtime: ctx.runtime,
 945 |             screen: ctx.screen,
 946 |             activeRun: ctx.activeRun,
 947 |             proactiveIntel: ctx.proactiveIntel,
 948 |             mlReady: ctx.ml.ready,
 949 |             cleaners: ctx.cleaners,
 950 |             nasa: ctx.nasa,
 951 |           },
 952 |           evidence_refs: [
 953 |             ctx.activeDatasetId,
 954 |             ...(ctx.activeRun ? [ctx.activeRun.runId] : []),
 955 |             `VIEW:${ctx.screen.currentView}`,
 956 |           ],
 957 |         };
 958 |       }
 959 | 
 960 |       case "evaluate_proactive_triggers": {
 961 |         const run = resolveRun(args.run_id);
 962 |         if (!run) {
 963 |           return {
 964 |             status: "no_results",
 965 |             retryable: false,
 966 |             message: "No simulation run available for trigger evaluation.",
 967 |             data: {},
 968 |             evidence_refs: [],
 969 |           };
 970 |         }
 971 |         const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
 972 |         const tickArg = typeof args.tick === "number" && Number.isFinite(args.tick) ? Math.round(args.tick) : undefined;
 973 |         const plan = analyzeFireIntelligenceAndDispatch(ds, run, tickArg);
 974 |         const intel = evaluateProactiveIntelligence({
 975 |           dataset: ds,
 976 |           run,
 977 |           plan,
 978 |           policy: store.triggerPolicy,
 979 |         });
 980 |         const fired = intel.triggers.filter((t) => t.fired);
 981 |         return {
 982 |           status: "ok",
 983 |           retryable: false,
 984 |           message: `Threat ${intel.behavior.threatScore}/100 (${intel.behavior.threatLevel}). ${fired.length}/${intel.triggers.length} triggers fired (${intel.criticalCount} critical, ${intel.warningCount} warning). Crown regime: ${intel.behavior.crownFireRegime}, spotting ${intel.behavior.maxSpotDistanceM} m.`,
 985 |           run_id: run.runId,
 986 |           suggestedView: "earth",
 987 |           suggestedSection: "earth-triggers",
 988 |           sectionTitle: "Proactive Intelligence & 8 Autonomous Triggers",
 989 |           headingMatch: "Proactive Intelligence",
 990 |           data: {
 991 |             threatScore: intel.behavior.threatScore,
 992 |             threatLevel: intel.behavior.threatLevel,
 993 |             behavior: intel.behavior,
 994 |             weatherOutlook: intel.behavior.weatherOutlook,
 995 |             firedCount: intel.firedCount,
 996 |             criticalCount: intel.criticalCount,
 997 |             warningCount: intel.warningCount,
 998 |             triggers: intel.triggers.map((t) => ({
 999 |               id: t.triggerId,
1000 |               title: t.title,
1001 |               fired: t.fired,
1002 |               severity: t.severity,
1003 |               metricValue: t.metricValue,
1004 |               thresholdLabel: t.thresholdLabel,
1005 |               recommendedAction: t.recommendedAction,
1006 |             })),
1007 |           },
1008 |           evidence_refs: [run.runId, `THREAT:${intel.behavior.threatScore}`, ...fired.map((t) => t.triggerId)],
1009 |         };
1010 |       }
1011 | 
1012 |       case "get_ml_and_cleaner_status": {
1013 |         const ml = getMlStatus();
1014 |         const ndwsMetrics = (ml.ndwsSpreadModel?.metrics ?? {}) as Record<string, Record<string, number>>;
1015 |         const cleaner = getAntigravityCliStatus();
1016 |         const run = resolveRun(args.run_id);
1017 |         const ds = run ? store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset() : null;
1018 |         const pred =
1019 |           run && ds
1020 |             ? predictNextDaySpreadMl(ds, run.latestSnapshot, undefined, run.scenario.weather)
1021 |             : null;
1022 |         return {
1023 |           status: "ok",
1024 |           retryable: false,
1025 |           message: `ML ${ml.ready ? `ready (${ml.ndwsSpreadModel?.winner}, test PR-AUC ${ndwsMetrics.mlp2Layer?.prAuc ?? "n/a"})` : "not trained"}. Live spread: ${pred?.available ? `${pred.predictedFireCells} cells / ${pred.expectedBurnAreaHa} ha expected` : "n/a"}. Cleaner: ${cleaner.effectiveMode} (${store.cleanedDatasets.length} cleaned records).`,
1026 |           suggestedView: "predictions",
1027 |           suggestedSection: "predictions-benchmark",
1028 |           sectionTitle: "Held-Out Test Benchmark (NDWS)",
1029 |           headingMatch: "Held-Out Test Benchmark",
1030 |           data: {
1031 |             mlReady: ml.ready,
1032 |             ndwsModel: ml.ndwsSpreadModel
1033 |               ? {
1034 |                   version: ml.ndwsSpreadModel.modelVersion,
1035 |                   winner: ml.ndwsSpreadModel.winner,
1036 |                   mlpPrAuc: ndwsMetrics.mlp2Layer?.prAuc ?? null,
1037 |                   mlpRocAuc: ndwsMetrics.mlp2Layer?.rocAuc ?? null,
1038 |                   logregPrAuc: ndwsMetrics.logisticL2?.prAuc ?? null,
1039 |                   persistencePrAuc: ndwsMetrics.persistenceBaseline?.prAuc ?? null,
1040 |                   topFeatures: ml.ndwsSpreadModel.featureImportance.slice(0, 5),
1041 |                 }
1042 |               : null,
1043 |             unknownClassifier: ml.unknownDataClassifier
1044 |               ? {
1045 |                   version: ml.unknownDataClassifier.modelVersion,
1046 |                   classes: ml.unknownDataClassifier.classes,
1047 |                   softmaxMacroF1: ml.unknownDataClassifier.metrics.softmaxMacroF1,
1048 |                   oodThreshold: ml.unknownDataClassifier.oodConfidenceThreshold,
1049 |                 }
1050 |               : null,
1051 |             liveSpreadPrediction: pred?.available
1052 |               ? {
1053 |                   modelUsed: pred.modelUsed,
1054 |                   predictedFireCells: pred.predictedFireCells,
1055 |                   expectedBurnAreaHa: pred.expectedBurnAreaHa,
1056 |                   maxProbability: pred.maxProbability,
1057 |                   inferenceMs: pred.inferenceMs,
1058 |                 }
1059 |               : null,
1060 |             cleaner: {
1061 |               available: cleaner.available,
1062 |               cliAvailable: cleaner.cliAvailable,
1063 |               localMlAvailable: cleaner.localMlAvailable,
1064 |               effectiveMode: cleaner.effectiveMode,
1065 |               localMlModelVersion: cleaner.localMlModelVersion,
1066 |               cleanedCount: store.cleanedDatasets.length,
1067 |             },
1068 |           },
1069 |           evidence_refs: [
1070 |             ml.ndwsSpreadModel?.modelVersion ?? "ML:NONE",
1071 |             `CLEANER:${cleaner.effectiveMode}`,
1072 |           ],
1073 |         };
1074 |       }
1075 | 
1076 |       case "get_wind_shift_mission_status": {
1077 |         const list = store.listWindShiftMissions();
1078 |         const target = args.mission_id
1079 |           ? list.find((m) => m.missionId === args.mission_id)
1080 |           : list[0];
1081 |         if (!target) {
1082 |           return {
1083 |             status: "no_results",
1084 |             retryable: false,
1085 |             message: "No active Mission 01 (Wind Shift) session exists yet. Open Mission 01: Wind Shift in the sidebar to start one.",
1086 |             data: { missionsCount: list.length },
1087 |             evidence_refs: [],
1088 |           };
1089 |         }
1090 |         const latestReplan = target.replanHistory[target.replanHistory.length - 1] ?? null;
1091 |         return {
1092 |           status: "ok",
1093 |           retryable: false,
1094 |           message: `Mission ${target.missionId} (${target.phase}) is at T+${target.currentSimulatedMinutes}m (tick ${target.currentTick}/${target.totalTicks}). Runtime wind ${target.runtimeEnvironment.windSpeedMps} m/s from ${target.runtimeEnvironment.windFromDeg}°${target.runtimeEnvironment.previousWindFromDeg !== null ? ` (was ${target.runtimeEnvironment.previousWindSpeedMps} m/s from ${target.runtimeEnvironment.previousWindFromDeg}°)` : ""}. Active fronts: ${target.activeFronts.length}. Failed unit: ${target.failedUnitId ?? "none"}. Latest replan: ${latestReplan ? `${latestReplan.strategySelected} in ${latestReplan.replanningTimeMs} ms` : "pending"}. Invariants: ${target.invariants.passed ? "PASS (0 violations)" : "VIOLATION"}.`,
1095 |           suggestedView: "comparisons",
1096 |           data: {
1097 |             missionId: target.missionId,
1098 |             runId: target.runId,
1099 |             phase: target.phase,
1100 |             currentTick: target.currentTick,
1101 |             totalTicks: target.totalTicks,
1102 |             simulatedMinutes: target.currentSimulatedMinutes,
1103 |             disruptionApplied: target.disruptionApplied,
1104 |             runtimeEnvironment: target.runtimeEnvironment,
1105 |             immutableScenarioWeather: target.immutableScenarioWeather,
1106 |             failedUnitId: target.failedUnitId,
1107 |             appliedSecondaryIgnition: target.appliedSecondaryIgnition,
1108 |             activeFronts: target.activeFronts,
1109 |             latestReplan,
1110 |             invariants: target.invariants,
1111 |             comparisonSummary: target.comparison
1112 |               ? {
1113 |                   comparisonId: target.comparison.comparisonId,
1114 |                   deltaBurnedHaSaved: target.comparison.deltaBurnedHaSaved,
1115 |                   deltaBurnedPct: target.comparison.deltaBurnedPct,
1116 |                   fairnessVerified: target.comparison.fairnessVerified,
1117 |                 }
1118 |               : null,
1119 |           },
1120 |           evidence_refs: [target.missionId, target.runId],
1121 |         };
1122 |       }
1123 | 
1124 |       default:
1125 |         return {
1126 |           status: "invalid_argument",
1127 |           retryable: false,
1128 |           message: `Unknown tool "${name}".`,
1129 |           data: {},
1130 |           evidence_refs: [],
1131 |         };
1132 |     }
1133 |   } catch (err) {
1134 |     return {
1135 |       status: "failed",
1136 |       retryable: false,
1137 |       message: err instanceof Error ? err.message : "Tool execution failed",
1138 |       data: {},
1139 |       evidence_refs: [],
1140 |     };
1141 |   }
1142 | }
1143 | 
1144 | function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
1145 |   if (ws.readyState === WebSocket.OPEN) {
1146 |     ws.send(JSON.stringify(payload));
1147 |   }
1148 | }
1149 | 
1150 | export function attachGeminiLiveGateway(httpServer: http.Server): WebSocketServer {
1151 |   const wss = new WebSocketServer({ noServer: true });
1152 | 
1153 |   httpServer.on("upgrade", (req, socket, head) => {
1154 |     try {
1155 |       const host = req.headers.host ?? "localhost:3000";
1156 |       const parsedUrl = new URL(req.url ?? "/", `http://${host}`);
1157 |       if (parsedUrl.pathname !== LIVE_WS_PATH) {
1158 |         return;
1159 |       }
1160 |       wss.handleUpgrade(req, socket, head, (ws) => {
1161 |         wss.emit("connection", ws, req, parsedUrl);
1162 |       });
1163 |     } catch {
1164 |       socket.destroy();
1165 |     }
1166 |   });
1167 | 
1168 |   wss.on("connection", async (clientWs: WebSocket, _req: http.IncomingMessage, parsedUrl: URL) => {
1169 |     activeSessions++;
1170 |     const sessionStartMs = Date.now();
1171 |     let currentRunId: string | null = parsedUrl.searchParams.get("runId");
1172 |     let currentDatasetId: string | null = parsedUrl.searchParams.get("datasetId");
1173 |     let currentView: string | null = parsedUrl.searchParams.get("view") ?? "overview";
1174 |     let currentSection: string | null = parsedUrl.searchParams.get("section");
1175 |     const requestedVoice = parsedUrl.searchParams.get("voice") ?? "Zephyr";
1176 |     const voiceName = (LIVE_PRESET_VOICES as readonly string[]).includes(requestedVoice)
1177 |       ? requestedVoice
1178 |       : "Zephyr";
1179 | 
1180 |     let closed = false;
1181 |     let modelEndingTimer: NodeJS.Timeout | null = null;
1182 |     let modelEndingReason: string | null = null;
1183 |     let audioFramesIn = 0;
1184 |     let audioFramesOut = 0;
1185 |     let liveSession: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null = null;
1186 | 
1187 |     const cleanup = (
1188 |       telemetryStatus: "OK" | "FALLBACK_LOCAL" | "AWAITING_CREDENTIALS" | "BUDGET_BLOCKED" | "ERROR",
1189 |       errorNote?: string,
1190 |     ) => {
1191 |       if (closed) return;
1192 |       closed = true;
1193 |       if (modelEndingTimer) {
1194 |         clearTimeout(modelEndingTimer);
1195 |         modelEndingTimer = null;
1196 |       }
1197 |       activeSessions = Math.max(0, activeSessions - 1);
1198 |       if (liveSession) {
1199 |         try {
1200 |           liveSession.close();
1201 |         } catch {
1202 |           // ignore close errors
1203 |         }
1204 |         liveSession = null;
1205 |       }
1206 |       const durationMs = Math.max(1, Date.now() - sessionStartMs);
1207 |       store.recordTelemetry({
1208 |         traceId: `tr-live-${Date.now()}`,
1209 |         providerId: "gemini-live",
1210 |         modelId: DEFAULT_LIVE_MODEL,
1211 |         taskType: "LIVE_VOICE_SESSION",
1212 |         latencyMs: durationMs,
1213 |         estimatedCostUsd: Number(((audioFramesIn * 0.08 + audioFramesOut * 0.04) * 0.0001).toFixed(4)),
1214 |         status: telemetryStatus,
1215 |         fallbackReason: errorNote,
1216 |       });
1217 |     };
1218 | 
1219 |     clientWs.on("close", () => cleanup("OK"));
1220 |     clientWs.on("error", () => cleanup("ERROR", "Client WebSocket error"));
1221 | 
1222 |     // 1. Honest Offline Mode Gate
1223 |     if (store.offlineMode) {
1224 |       sendJson(clientWs, {
1225 |         type: "status",
1226 |         state: "OFFLINE",
1227 |         modelId: DEFAULT_LIVE_MODEL,
1228 |         message: "Offline local mode is enabled. Disable offline mode in Administration to open a Gemini Live session.",
1229 |       });
1230 |       sendJson(clientWs, {
1231 |         type: "error",
1232 |         code: "OFFLINE_MODE",
1233 |         retryable: false,
1234 |         message: "Offline local mode is active — remote Gemini Live WebSocket connections are disabled. Use Command mode for offline local tools.",
1235 |       });
1236 |       cleanup("FALLBACK_LOCAL", "Offline mode enabled");
1237 |       clientWs.close(1000, "Offline mode active");
1238 |       return;
1239 |     }
1240 | 
1241 |     // 2. Honest Credential Gate (never fabricate silent LLM replies)
1242 |     const liveAi = getLiveGeminiClient();
1243 |     if (!liveAi) {
1244 |       sendJson(clientWs, {
1245 |         type: "status",
1246 |         state: "AWAITING_CREDENTIALS",
1247 |         modelId: DEFAULT_LIVE_MODEL,
1248 |         message: "GEMINI_API_KEY is not configured on the server.",
1249 |       });
1250 |       sendJson(clientWs, {
1251 |         type: "error",
1252 |         code: "GEMINI_API_KEY_MISSING",
1253 |         retryable: false,
1254 |         message: "GEMINI_API_KEY is missing on the server. Configure it in AI Studio Secrets to enable live 2-way voice via gemini-4-live, or switch to Command mode for deterministic local tools.",
1255 |       });
1256 |       cleanup("AWAITING_CREDENTIALS", "GEMINI_API_KEY not configured");
1257 |       clientWs.close(1000, "GEMINI_API_KEY missing");
1258 |       return;
1259 |     }
1260 | 
1261 |     sendJson(clientWs, {
1262 |       type: "status",
1263 |       state: "CONNECTING",
1264 |       modelId: DEFAULT_LIVE_MODEL,
1265 |       voiceName,
1266 |       message: `Opening Gemini Live session (${DEFAULT_LIVE_MODEL}, voice ${voiceName})...`,
1267 |     });
1268 | 
1269 |     try {
1270 |       const session = await liveAi.live.connect({
1271 |         model: DEFAULT_LIVE_MODEL,
1272 |         config: {
1273 |           responseModalities: [Modality.AUDIO],
1274 |           speechConfig: {
1275 |             voiceConfig: {
1276 |               prebuiltVoiceConfig: { voiceName },
1277 |             },
1278 |           },
1279 |           inputAudioTranscription: {},
1280 |           outputAudioTranscription: {},
1281 |           systemInstruction: buildSystemInstruction({
1282 |             activeRunId: currentRunId,
1283 |             activeDatasetId: currentDatasetId,
1284 |             currentView,
1285 |             currentSection,
1286 |           }),
1287 |           tools: [{ functionDeclarations: LIVE_TOOL_DECLARATIONS }],
1288 |         },
1289 |         callbacks: {
1290 |           onopen: () => {
1291 |             // Authoritative CONNECTED status (including declared tools) is emitted once
1292 |             // liveAi.live.connect() resolves below.
1293 |           },
1294 |           onmessage: (message: LiveServerMessage) => {
1295 |             if (closed || clientWs.readyState !== WebSocket.OPEN) return;
1296 | 
1297 |             const content = message.serverContent;
1298 |             if (content?.interimInputTranscription?.text) {
1299 |               sendJson(clientWs, {
1300 |                 type: "transcript_in_interim",
1301 |                 text: content.interimInputTranscription.text,
1302 |               });
1303 |             }
1304 |             if (content?.inputTranscription?.text) {
1305 |               sendJson(clientWs, {
1306 |                 type: "transcript_in",
1307 |                 text: content.inputTranscription.text,
1308 |               });
1309 |             }
1310 |             if (content?.outputTranscription?.text) {
1311 |               sendJson(clientWs, {
1312 |                 type: "transcript_out",
1313 |                 text: content.outputTranscription.text,
1314 |               });
1315 |             }
1316 | 
1317 |             const parts = content?.modelTurn?.parts ?? [];
1318 |             for (const part of parts) {
1319 |               if (part.inlineData?.data) {
1320 |                 audioFramesOut++;
1321 |                 sendJson(clientWs, {
1322 |                   type: "audio",
1323 |                   data: part.inlineData.data,
1324 |                   sampleRate: 24000,
1325 |                 });
1326 |               } else if (part.text) {
1327 |                 sendJson(clientWs, {
1328 |                   type: "transcript_out",
1329 |                   text: part.text,
1330 |                 });
1331 |               }
1332 |             }
1333 | 
1334 |             if (content?.interrupted) {
1335 |               sendJson(clientWs, {
1336 |                 type: "interrupted",
1337 |                 message: "Audio output interrupted (active FIRELINE simulation unaffected).",
1338 |               });
1339 |             }
1340 | 
1341 |             if (content?.turnComplete) {
1342 |               sendJson(clientWs, { type: "turn_complete" });
1343 |             }
1344 | 
1345 |             if (message.goAway) {
1346 |               sendJson(clientWs, {
1347 |                 type: "status",
1348 |                 state: "RECONNECTING",
1349 |                 message: "Gemini Live session window ending soon (GoAway received). Reconnect to continue.",
1350 |               });
1351 |             }
1352 | 
1353 |             const calls = message.toolCall?.functionCalls ?? [];
1354 |             if (calls.length > 0 && liveSession) {
1355 |               const responses = calls.map((call) => {
1356 |                 const callName = call.name ?? "unknown";
1357 |                 const callArgs = (call.args ?? {}) as Record<string, unknown>;
1358 |                 sendJson(clientWs, {
1359 |                   type: "tool_call",
1360 |                   id: call.id,
1361 |                   name: callName,
1362 |                   args: callArgs,
1363 |                 });
1364 |                 const env = executeLiveTool(callName, callArgs, {
1365 |                   activeRunId: currentRunId,
1366 |                   activeDatasetId: currentDatasetId,
1367 |                   currentView,
1368 |                   currentSection,
1369 |                 });
1370 |                 if (env.run_id) {
1371 |                   currentRunId = env.run_id;
1372 |                 }
1373 |                 if (env.suggestedView) {
1374 |                   currentView = env.suggestedView;
1375 |                 }
1376 |                 if (env.suggestedSection) {
1377 |                   currentSection = env.suggestedSection;
1378 |                 }
1379 |                 sendJson(clientWs, {
1380 |                   type: "tool_result",
1381 |                   id: call.id,
1382 |                   name: callName,
1383 |                   status: env.status,
1384 |                   message: env.message,
1385 |                   suggestedView: env.suggestedView,
1386 |                   suggestedSection: env.suggestedSection,
1387 |                   sectionTitle: env.sectionTitle,
1388 |                   headingMatch: env.headingMatch,
1389 |                   controlActions: env.controlActions,
1390 |                   runId: env.run_id,
1391 |                   evidenceRefs: env.evidence_refs,
1392 |                 });
1393 |                 if (callName === "end_live_session" && env.status === "ok") {
1394 |                   modelEndingReason =
1395 |                     typeof env.data.reason === "string"
1396 |                       ? env.data.reason
1397 |                       : "Operator requested end of live session";
1398 |                   sendJson(clientWs, {
1399 |                     type: "session_ending",
1400 |                     by: "model",
1401 |                     reason: modelEndingReason,
1402 |                     message: "ALEX is closing the live session after completing its sign-off.",
1403 |                   });
1404 |                   if (modelEndingTimer) clearTimeout(modelEndingTimer);
1405 |                   modelEndingTimer = setTimeout(() => {
1406 |                     if (!closed) {
1407 |                       sendJson(clientWs, {
1408 |                         type: "session_ended",
1409 |                         by: "model",
1410 |                         reason: modelEndingReason ?? "Model ended session",
1411 |                       });
1412 |                       cleanup("OK", `Model ended session: ${modelEndingReason ?? "sign-off"}`);
1413 |                       if (clientWs.readyState === WebSocket.OPEN) {
1414 |                         clientWs.close(1000, "Ended by model");
1415 |                       }
1416 |                     }
1417 |                   }, 10000);
1418 |                 }
1419 |                 return {
1420 |                   id: call.id,
1421 |                   name: callName,
1422 |                   response: {
1423 |                     status: env.status,
1424 |                     retryable: env.retryable,
1425 |                     message: env.message,
1426 |                     run_id: env.run_id,
1427 |                     data: env.data,
1428 |                     evidence_refs: env.evidence_refs,
1429 |                   },
1430 |                 };
1431 |               });
1432 |               try {
1433 |                 liveSession.sendToolResponse({ functionResponses: responses });
1434 |               } catch (toolErr) {
1435 |                 sendJson(clientWs, {
1436 |                   type: "error",
1437 |                   code: "TOOL_RESPONSE_FAILED",
1438 |                   retryable: true,
1439 |                   message: toolErr instanceof Error ? toolErr.message : "Failed sending tool response",
1440 |                 });
1441 |               }
1442 |             }
1443 |           },
1444 |           onerror: (err: { message?: string }) => {
1445 |             const msg = err?.message || "Upstream Gemini Live WebSocket error";
1446 |             sendJson(clientWs, {
1447 |               type: "error",
1448 |               code: "UPSTREAM_LIVE_ERROR",
1449 |               retryable: true,
1450 |               message: msg,
1451 |             });
1452 |             cleanup("ERROR", msg);
1453 |           },
1454 |           onclose: (ev: { code?: number; reason?: string }) => {
1455 |             if (!closed) {
1456 |               sendJson(clientWs, {
1457 |                 type: "status",
1458 |                 state: "CLOSED",
1459 |                 message: ev?.reason
1460 |                   ? `Live session closed (${ev.code ?? 1000}): ${ev.reason}`
1461 |                   : "Live session closed.",
1462 |               });
1463 |               cleanup("OK", ev?.reason);
1464 |               if (clientWs.readyState === WebSocket.OPEN) {
1465 |                 clientWs.close(1000, "Upstream closed");
1466 |               }
1467 |             }
1468 |           },
1469 |         },
1470 |       });
1471 | 
1472 |       if (closed) {
1473 |         try {
1474 |           session.close();
1475 |         } catch {
1476 |           // ignore
1477 |         }
1478 |         return;
1479 |       }
1480 | 
1481 |       liveSession = session;
1482 | 
1483 |       sendJson(clientWs, {
1484 |         type: "status",
1485 |         state: "CONNECTED",
1486 |         modelId: DEFAULT_LIVE_MODEL,
1487 |         voiceName,
1488 |         tools: LIVE_TOOL_DECLARATIONS.map((t) => t.name),
1489 |         message: `Connected to ${DEFAULT_LIVE_MODEL}. Mic ready for 2-way voice or send live text below.`,
1490 |       });
1491 | 
1492 |       // Handle incoming client messages (16 kHz PCM audio, live text, context updates, barge-in).
1493 |       clientWs.on("message", (raw) => {
1494 |         if (closed || !liveSession) return;
1495 |         let msg: Record<string, unknown>;
1496 |         try {
1497 |           msg = JSON.parse(raw.toString()) as Record<string, unknown>;
1498 |         } catch {
1499 |           sendJson(clientWs, {
1500 |             type: "error",
1501 |             code: "INVALID_JSON",
1502 |             retryable: false,
1503 |             message: "Malformed JSON message received by Live Gateway.",
1504 |           });
1505 |           return;
1506 |         }
1507 | 
1508 |         const msgType = String(msg.type ?? "");
1509 |         if (msgType === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
1510 |           audioFramesIn++;
1511 |           try {
1512 |             liveSession.sendRealtimeInput({
1513 |               audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
1514 |             });
1515 |           } catch (err) {
1516 |             sendJson(clientWs, {
1517 |               type: "error",
1518 |               code: "AUDIO_SEND_FAILED",
1519 |               retryable: true,
1520 |               message: err instanceof Error ? err.message : "Failed sending audio chunk",
1521 |             });
1522 |           }
1523 |           return;
1524 |         }
1525 | 
1526 |         if (msgType === "text" && typeof msg.text === "string" && msg.text.trim()) {
1527 |           try {
1528 |             liveSession.sendRealtimeInput({ text: msg.text.trim() });
1529 |           } catch (err) {
1530 |             sendJson(clientWs, {
1531 |               type: "error",
1532 |               code: "TEXT_SEND_FAILED",
1533 |               retryable: true,
1534 |               message: err instanceof Error ? err.message : "Failed sending live text",
1535 |             });
1536 |           }
1537 |           return;
1538 |         }
1539 | 
1540 |         if (msgType === "context") {
1541 |           const nextRunId = typeof msg.runId === "string" && msg.runId.trim() ? msg.runId.trim() : currentRunId;
1542 |           const nextDatasetId = typeof msg.datasetId === "string" && msg.datasetId.trim() ? msg.datasetId.trim() : currentDatasetId;
1543 |           const nextView = typeof msg.view === "string" && msg.view.trim() ? msg.view.trim() : currentView;
1544 |           const nextSection = typeof msg.section === "string" && msg.section.trim() ? msg.section.trim() : msg.section === null ? null : currentSection;
1545 |           const changed =
1546 |             nextRunId !== currentRunId ||
1547 |             nextDatasetId !== currentDatasetId ||
1548 |             nextView !== currentView ||
1549 |             nextSection !== currentSection;
1550 |           if (changed) {
1551 |             currentRunId = nextRunId;
1552 |             currentDatasetId = nextDatasetId;
1553 |             currentView = nextView;
1554 |             currentSection = nextSection;
1555 |             try {
1556 |               liveSession.sendContextUpdate({
1557 |                 systemInstruction: buildSystemInstruction({
1558 |                   activeRunId: currentRunId,
1559 |                   activeDatasetId: currentDatasetId,
1560 |                   currentView,
1561 |                   currentSection,
1562 |                 }),
1563 |               });
1564 |               sendJson(clientWs, {
1565 |                 type: "status",
1566 |                 state: "CONNECTED",
1567 |                 message: `Context synced: ${currentView ?? "overview"}${currentSection ? ` → ${currentSection}` : ""} · run ${currentRunId ?? "none"}.`,
1568 |               });
1569 |             } catch {
1570 |               // Some model builds ignore or disallow mid-session context updates; safe non-fatal fallback.
1571 |             }
1572 |           }
1573 |           return;
1574 |         }
1575 | 
1576 |         if (msgType === "interrupt") {
1577 |           sendJson(clientWs, {
1578 |             type: "interrupted",
1579 |             message: "Playback interrupted locally — active FIRELINE simulation continues unaffected.",
1580 |           });
1581 |           return;
1582 |         }
1583 | 
1584 |         if (msgType === "ping") {
1585 |           sendJson(clientWs, { type: "pong", ts: Date.now() });
1586 |           return;
1587 |         }
1588 | 
1589 |         if (msgType === "end_session" || msgType === "close") {
1590 |           const reason =
1591 |             typeof msg.reason === "string" && msg.reason.trim()
1592 |               ? msg.reason.trim()
1593 |               : msgType === "end_session"
1594 |                 ? "Ended by operator"
1595 |                 : modelEndingReason ?? "Session closed";
1596 |           const by = modelEndingReason && msgType === "close" ? "model" : "operator";
1597 |           sendJson(clientWs, {
1598 |             type: "session_ended",
1599 |             by,
1600 |             reason,
1601 |           });
1602 |           cleanup("OK", `${by}: ${reason}`);
1603 |           clientWs.close(1000, by === "model" ? "Ended by model" : "Ended by operator");
1604 |         }
1605 |       });
1606 |     } catch (err) {
1607 |       const msg = err instanceof Error ? err.message : "Failed to connect to Gemini Live API";
1608 |       sendJson(clientWs, {
1609 |         type: "error",
1610 |         code: "LIVE_CONNECT_FAILED",
1611 |         retryable: true,
1612 |         message: msg,
1613 |       });
1614 |       sendJson(clientWs, {
1615 |         type: "status",
1616 |         state: "ERROR",
1617 |         message: msg,
1618 |       });
1619 |       cleanup("ERROR", msg);
1620 |       if (clientWs.readyState === WebSocket.OPEN) {
1621 |         clientWs.close(1011, "Live connect failed");
1622 |       }
1623 |     }
1624 |   });
1625 | 
1626 |   return wss;
1627 | }
1628 | 
```
