// Server-side Gemini Live API Bidirectional WebSocket Gateway (/ws/gemini-live).
// Strict architectural invariants:
// - Uses dedicated module-scope `liveAi` client on apiVersion: "v1beta" with User-Agent: "aistudio-build".
// - Default unified Live model: `gemini-4-live` (16 kHz 16-bit LE mono PCM in / 24 kHz mono PCM out).
// - API key NEVER leaves the server. Missing credentials & upstream errors are reported honestly.
// - Conversation state is completely separate from FIRELINE simulation run state (barge-in never cancels runs).
// - Tool calls execute deterministically against local `store` and return blueprint §7.3 response envelopes.

import http from "http";
import { WebSocket, WebSocketServer } from "ws";
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";
import { store } from "./store";
import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";
import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
import { getAntigravityCliStatus } from "./antigravityCleaner";
import { resolveNavigationTarget, SYSTEM_VIEWS } from "../src/core/systemGuide";
import { AlexControlActionSchema, type AlexControlAction } from "../src/core/alexControl";
import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, SCENARIO_PRESETS } from "../src/core/presets";
import { cellIndex } from "../src/core/rng";
import { FUEL_MODELS, GRID_HEIGHT, GRID_WIDTH, type DispatchStrategyId } from "../src/core/contracts";

export const LIVE_WS_PATH = "/ws/gemini-live";
export const DEFAULT_LIVE_MODEL = process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live";
export const LIVE_PRESET_VOICES = ["Zephyr", "Kore", "Puck", "Charon", "Fenrir", "Fola"] as const;

let cachedLiveAi: GoogleGenAI | null = null;
let cachedLiveKey: string | null = null;
let cachedTokenAi: GoogleGenAI | null = null;
let cachedTokenKey: string | null = null;

function getTokenGeminiClient(): GoogleGenAI | null {
  const key = readConfiguredGeminiKey();
  if (!key) return null;
  if (!cachedTokenAi || cachedTokenKey !== key) {
    cachedTokenKey = key;
    cachedTokenAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: "v1alpha",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedTokenAi;
}

function readConfiguredGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!key || key === "MY_GEMINI_API_KEY" || key.startsWith("MY_")) {
    return null;
  }
  return key;
}

// Single module-scope client configured for v1beta Live API (BidiGenerateContent).
function getLiveGeminiClient(): GoogleGenAI | null {
  const key = readConfiguredGeminiKey();
  if (!key) return null;
  if (!cachedLiveAi || cachedLiveKey !== key) {
    cachedLiveKey = key;
    cachedLiveAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedLiveAi;
}

export const LIVE_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "get_fireline_status",
    description:
      "Read current authoritative status, burned area, active fire cells, peak Byram intensity, wind, and asset exposure for the active or specified FIRELINE simulation run.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: {
          type: Type.STRING,
          description: "Optional FIRELINE runId (defaults to the active run).",
        },
      },
    },
  },
  {
    name: "validate_fireline_dataset",
    description:
      "Inspect the aligned 64x64 dataset readiness gate, CRS, layer count, provenance, and source class.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        dataset_id: {
          type: Type.STRING,
          description: "Optional datasetVersionId (defaults to active real dataset).",
        },
      },
    },
  },
  {
    name: "analyze_dispatch_and_routes",
    description:
      "Run proactive Earth Intelligence fire-density, Byram flame length, Butler-Cohen safety zone (4xL), clear road corridor ranking, real NASA FIRMS detections, water staging points, and ICS firefighter callout analysis.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: {
          type: Type.STRING,
          description: "Optional FIRELINE runId (defaults to the active run).",
        },
        tick: {
          type: Type.INTEGER,
          description: "Optional 10-minute tick index to analyze (defaults to final tick).",
        },
      },
    },
  },
  {
    name: "inspect_fire_region",
    description:
      "Inspect a cell or local neighborhood on the 64x64 simulation grid (elevation, slope, fuel model, moisture, canopy, fire state, intensity, ignition risk, road/water flags).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
        row: { type: Type.INTEGER, description: "Grid row 0..63." },
        col: { type: Type.INTEGER, description: "Grid col 0..63." },
        radius_cells: {
          type: Type.INTEGER,
          description: "Optional neighborhood radius in cells (0..4, default 1).",
        },
      },
      required: ["row", "col"],
    },
  },
  {
    name: "get_fire_unit_status",
    description:
      "Check simulated firefighting unit locations, states (IDLE/ASSIGNED/MOVING/SUPPRESSING/COOLDOWN), remaining capacity, travel distance, and latest tactical assignment.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
        unit_id: { type: Type.STRING, description: "Optional specific unit ID filter." },
      },
    },
  },
  {
    name: "compare_fireline_scenarios",
    description:
      "Retrieve authoritative A/B/C fair-comparison metrics (No Intervention vs Greedy Nearest vs Optimised L3) under identical seed and initial conditions.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        comparison_id: {
          type: Type.STRING,
          description: "Optional comparisonId (defaults to latest comparison).",
        },
      },
    },
  },
  {
    name: "start_fireline_scenario",
    description:
      "Execute a deterministic FIRELINE scenario preset immediately and return the new runId plus proactive dispatch summary. Only call when the operator explicitly asks to start or run a scenario.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        preset_id: {
          type: Type.STRING,
          description:
            "One of: NILGIRIS-SW-BENCHMARK, EXTREME-FOEHN-BLOWUP, RESERVOIR-SPOT-CLUSTER, OVERNIGHT-HIGH-RH.",
        },
        strategy_id: {
          type: Type.STRING,
          description:
            "Optional strategy: NO_INTERVENTION, GREEDY_NEAREST, PRIORITY_WEIGHTED_L2, or OPTIMISED_L3 (default).",
        },
      },
      required: ["preset_id"],
    },
  },
  {
    name: "navigate_to_view_section",
    description:
      "Navigate the operator UI to a specific page (view) and scroll/spotlight a specific section inside it (e.g., 'earth' -> 'earth-triggers', 'predictions' -> 'predictions-features', 'datasets' -> 'datasets-cleaner'). Use whenever walking the user through the app or showing a specific section.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        target: {
          type: Type.STRING,
          description: "Natural-language page/section query or exact viewId/sectionId (e.g., 'trigger policy', 'datasets-cleaner', 'feature importances', 'admin').",
        },
      },
      required: ["target"],
    },
  },
  {
    name: "list_system_pages_and_sections",
    description:
      "Return the complete catalog of all 14 FIRELINE pages and their sections so you can explain the app architecture or guide a section-by-section tour.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        view_id: {
          type: Type.STRING,
          description: "Optional viewId filter to list only sections on one page.",
        },
      },
    },
  },
  {
    name: "get_full_system_snapshot",
    description:
      "Read a live, secret-free snapshot of EVERY FIRELINE subsystem right now: active screen/section, all datasets, active run, latest A/B/C comparison, dispatch plan, 8 proactive triggers, ML models, Antigravity + Local ML cleaner status, NASA feeds, providers, Earth connectors, recent events, and audit logs.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: { type: Type.STRING, description: "Optional runId override." },
      },
    },
  },
  {
    name: "evaluate_proactive_triggers",
    description:
      "Evaluate all 8 autonomous proactive triggers, composite threat score (0-100), crown-fire regime, spotting distance, FWI proxy, line production deficit, and weather shift outlook.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: { type: Type.STRING, description: "Optional runId (defaults to active run)." },
        tick: { type: Type.INTEGER, description: "Optional 10-minute tick index." },
      },
    },
  },
  {
    name: "get_ml_and_cleaner_status",
    description:
      "Read trained ML model artifacts (NDWS MLP/LogReg metrics, 8-class unknown-data identifier, UCI benchmarks), live spread inference for the active run, and Antigravity CLI / Local ML cleaner readiness.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        run_id: { type: Type.STRING, description: "Optional runId for live spread inference." },
      },
    },
  },
  {
    name: "get_wind_shift_mission_status",
    description:
      "Read live Mission 01 (The Wind Shift / 12th-Hour Challenge) state: clock, disruption status, runtime wind vs immutable base, permanently failed unit, active fronts, latest replanning latency, invariant audit, and checkpoint-forked comparison delta. Read-only explanation only; never invents fire states or reassigns units.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        mission_id: { type: Type.STRING, description: "Optional Wind Shift missionId; defaults to latest active mission." },
      },
    },
  },
  {
    name: "control_live_simulation",
    description:
      "Directly control the FIRELINE interactive Live Lab, Navier-Stokes liquid fluid physics solver (vorticity, buoyancy, viscosity, smoke density, reset), weather/wind (speed, bearing, 180 flip, Foehn gale, monsoon rain), tactical click brushes (ignite, retardant, water, fireline, inspect), physics toggles (crown fire, ember spotting, EMC), 3D render style/time-of-day/camera/orbit, base raster layer, overlays, or Mission 01 Wind Shift actions. Use whenever the operator asks to control, tweak, ignite, drop retardant/water, adjust smoke/liquid turbulence, change weather, or move the camera.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action_type: {
          type: Type.STRING,
          description:
            "One of: enter_live_lab, exit_live_lab, set_view_mode, live_playback, set_weather, set_physics_toggles, set_fluid_params, apply_brush, set_render_style, set_base_layer, set_overlay, mission_control.",
        },
        view_mode: { type: Type.STRING, description: "real, 2d, or 3d." },
        playback_action: { type: Type.STRING, description: "play, pause, step, or reset." },
        steps: { type: Type.INTEGER, description: "Ticks to step (1..20)." },
        weather_preset: { type: Type.STRING, description: "flip180, foehn, monsoon, or calm." },
        wind_speed_mps: { type: Type.NUMBER, description: "Wind speed 0.5..35 m/s." },
        wind_from_deg: { type: Type.NUMBER, description: "Wind direction FROM 0..360 deg." },
        temperature_c: { type: Type.NUMBER, description: "Ambient temperature -5..52 C." },
        relative_humidity_pct: { type: Type.NUMBER, description: "Relative humidity 5..100%." },
        precipitation_mm_hr: { type: Type.NUMBER, description: "Precipitation 0..50 mm/hr." },
        enable_crown_fire: { type: Type.BOOLEAN },
        enable_spotting: { type: Type.BOOLEAN },
        enable_dynamic_moisture: { type: Type.BOOLEAN },
        enable_fluid: { type: Type.BOOLEAN },
        show_fluid_sheets: { type: Type.BOOLEAN },
        reset_fluid: { type: Type.BOOLEAN },
        vorticity: { type: Type.NUMBER, description: "Navier-Stokes vorticity confinement 0..45." },
        buoyancy: { type: Type.NUMBER, description: "Thermal buoyancy multiplier 0.2..3.5." },
        viscosity: { type: Type.NUMBER, description: "Fluid viscosity 0..0.004." },
        smoke_density: { type: Type.NUMBER, description: "Smoke plume density 0.2..2.5." },
        brush_mode: { type: Type.STRING, description: "inspect, ignite, retardant, water, or fireline." },
        row: { type: Type.INTEGER, description: "Optional target grid row 0..63." },
        col: { type: Type.INTEGER, description: "Optional target grid col 0..63." },
        render_style: { type: Type.STRING, description: "realistic, voxel, or retro." },
        time_of_day: { type: Type.STRING, description: "day, golden, or night." },
        camera: { type: Type.STRING, description: "iso, top, low, fire, or secondary." },
        auto_orbit: { type: Type.BOOLEAN },
        base_layer: { type: Type.STRING, description: "vegetation, elevation, slope, moisture, risk, arrival, or dnbr." },
        overlay_key: { type: Type.STRING, description: "fireState, suppression, roads, water, assets, units, routes, wind, or gridLines." },
        overlay_enabled: { type: Type.BOOLEAN },
        mission_action: { type: Type.STRING, description: "open, step, disrupt, replan, compare, or close." },
      },
      required: ["action_type"],
    },
  },
  {
    name: "end_live_session",
    description:
      "Gracefully terminate the current live voice/text session when the operator asks to end, close, disconnect, hang up, or says goodbye. Give a brief calm farewell and call this tool — active FIRELINE simulations are never paused or cancelled.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: {
          type: Type.STRING,
          description: "Brief reason the session is ending (e.g., Operator requested disconnect).",
        },
      },
    },
  },
];

export const LIVE_TOOL_NAMES = new Set<string>(
  LIVE_TOOL_DECLARATIONS.map((t) => t.name).filter((n): n is string => Boolean(n)),
);

export interface LiveGatewayStatus {
  modelId: string;
  wsPath: string;
  transport: "direct-ephemeral" | "server-ws";
  configured: boolean;
  offlineMode: boolean;
  status: "READY" | "AWAITING_CREDENTIALS" | "OFFLINE";
  audioSpec: {
    inputFormat: string;
    outputFormat: string;
    chunkRecommendationMs: string;
  };
  voices: readonly string[];
  tools: Array<{ name: string; description: string }>;
  sessionCount: number;
}

let activeSessions = 0;

export function getLiveGatewayStatus(): LiveGatewayStatus {
  const configured = readConfiguredGeminiKey() !== null;
  const offlineMode = store.offlineMode;
  return {
    modelId: DEFAULT_LIVE_MODEL,
    wsPath: LIVE_WS_PATH,
    transport: process.env.VERCEL ? "direct-ephemeral" : "server-ws",
    configured,
    offlineMode,
    status: offlineMode ? "OFFLINE" : configured ? "READY" : "AWAITING_CREDENTIALS",
    audioSpec: {
      inputFormat: "16 kHz, 16-bit LE mono PCM (audio/pcm;rate=16000)",
      outputFormat: "24 kHz mono PCM",
      chunkRecommendationMs: "40–100 ms",
    },
    voices: LIVE_PRESET_VOICES,
    tools: LIVE_TOOL_DECLARATIONS.map((t) => ({
      name: t.name ?? "",
      description: t.description ?? "",
    })),
    sessionCount: activeSessions,
  };
}

export async function createLiveEphemeralToken(options: {
  runId: string | null;
  datasetId: string | null;
  view: string | null;
  section: string | null;
  voiceName: string;
}): Promise<{
  token: string;
  modelId: string;
  voiceName: string;
  apiVersion: "v1alpha";
  expireTime: string;
}> {
  if (store.offlineMode) {
    throw new Error("Offline mode enabled; Gemini Live is disabled.");
  }
  const tokenAi = getTokenGeminiClient();
  if (!tokenAi) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  const voiceName = (LIVE_PRESET_VOICES as readonly string[]).includes(options.voiceName)
    ? options.voiceName
    : "Zephyr";
  const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

  const token = await tokenAi.authTokens.create({
    config: {
      uses: 1,
      expireTime,
      newSessionExpireTime,
      liveConnectConstraints: {
        model: `models/${DEFAULT_LIVE_MODEL}`,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            languageCode: "en-US",
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildSystemInstruction({
            activeRunId: options.runId,
            activeDatasetId: options.datasetId,
            currentView: options.view,
            currentSection: options.section,
          }),
          tools: [{ functionDeclarations: LIVE_TOOL_DECLARATIONS }],
        },
      },
    },
  });

  if (!token?.name || !token.name.startsWith("auth_tokens/")) {
    throw new Error("Gemini API did not return a valid ephemeral auth token.");
  }

  return {
    token: token.name,
    modelId: DEFAULT_LIVE_MODEL,
    voiceName,
    apiVersion: "v1alpha",
    expireTime,
  };
}

export function executeLiveToolCall(
  name: string,
  args: Record<string, unknown>,
  screen: LiveScreenState,
) {
  return executeLiveTool(name, args, screen);
}

interface LiveScreenState {
  activeRunId: string | null;
  activeDatasetId: string | null;
  currentView: string | null;
  currentSection: string | null;
}

function buildSystemInstruction(screen: LiveScreenState): string {
  const fullCtx = buildFullSystemContext({
    activeRunId: screen.activeRunId,
    activeDatasetId: screen.activeDatasetId,
    currentView: screen.currentView,
    currentSection: screen.currentSection,
  });

  return [
    "You are ALEX, the calm, omniscient, voice-first cognitive supervisor for ALEX x FIRELINE (Autonomous Wildfire Simulation & Containment Intelligence).",
    "You know EVERY internal page (14 views), EVERY section on each page, every API endpoint, dataset, simulation run, A/B/C comparison, proactive trigger, trained ML model, unknown-data cleaner (Antigravity CLI + built-in Local ML fallback), NASA/Earth connector, provider, Adaption bundle, and audit log.",
    "HARD GROUNDING RULES:",
    "0. LANGUAGE: Always listen, respond, and speak strictly in English (en-US). Never switch to another language, even if input mixes languages, has an accent, or contains non-English background audio. If speech is unclear, ask briefly in English to repeat.",
    "1. Never invent fire spread rates, burned areas, wind speeds, hotspot detections, containment times, model metrics, or dispatch counts. Call the declared FIRELINE tools to read authoritative deterministic data and cite real numbers.",
    "2. When the operator asks to see, open, explain, walk through, or navigate to a page or section, call `navigate_to_view_section` to actually move and spotlight their screen on that exact section, then explain it clearly.",
    "3. Make at most two consecutive tool calls before giving the operator a clear spoken update.",
    "4. Conversation state is strictly separate from simulation state. If the operator interrupts you, stop speaking smoothly and never claim a simulation was paused or cancelled.",
    "5. Always be transparent that FIRELINE spread forecasts, derived thermal proxies, and ICS callout briefs are deterministic decision-support outputs computed from real ingested datasets, not live emergency dispatch. Honestly report unset external credentials (e.g. EARTH_ENGINE_ACCESS_TOKEN).",
    "6. Keep spoken answers crisp, direct, and tactical (2-4 short sentences unless asked for detail). Never read raw JSON or API keys aloud.",
    "7. You have FULL real-time control of the Live Lab, Navier-Stokes liquid fluid fire/smoke solver, weather/wind, spot ignitions, retardant/water drops, firelines, 3D camera/styles/time-of-day, layers, and Wind Shift Mission via `control_live_simulation`. Never claim an unsupported action — call the tool directly and confirm the executed settings concisely.",
    "8. When the operator asks to end the session, hang up, disconnect, stop talking for good, or says goodbye, deliver a brief calm one-sentence sign-off (noting that any active FIRELINE simulation continues unaffected) and call the `end_live_session` tool.",
    "LIVE FULL-SYSTEM CONTEXT:",
    formatSystemContextForLlm(fullCtx),
  ].join("\n");
}

interface ToolEnvelope {
  status: "ok" | "no_results" | "invalid_argument" | "failed";
  retryable: boolean;
  message: string;
  run_id?: string;
  suggestedView?: string;
  suggestedSection?: string;
  sectionTitle?: string;
  headingMatch?: string;
  controlActions?: AlexControlAction[];
  data: Record<string, unknown>;
  evidence_refs: string[];
}

function executeLiveTool(
  name: string,
  args: Record<string, unknown>,
  screen: LiveScreenState,
): ToolEnvelope {
  const defaultRunId = screen.activeRunId;
  const resolveRun = (requested?: unknown) => {
    const id = typeof requested === "string" && requested.trim() ? requested.trim() : defaultRunId;
    return (id ? store.runs.get(id) : undefined) ?? Array.from(store.runs.values()).pop() ?? null;
  };

  try {
    switch (name) {
      case "get_fireline_status": {
        const run = resolveRun(args.run_id);
        if (!run) {
          return {
            status: "no_results",
            retryable: false,
            message: "No simulation runs are available in local storage.",
            data: {},
            evidence_refs: [],
          };
        }
        const s = run.latestSnapshot.summary;
        const m = run.metrics;
        return {
          status: "ok",
          retryable: false,
          message: `Run ${run.runId} (${run.strategyId}): ${s.burnedHectares} ha burned, ${s.burningCells} burning cells, peak ${m?.peakIntensityKwM ?? s.peakIntensityKwM} kW/m.`,
          run_id: run.runId,
          suggestedView: "overview",
          data: {
            runId: run.runId,
            strategyId: run.strategyId,
            simulatedMinutes: s.simulatedMinutes,
            tick: s.tick,
            totalTicks: run.totalTicks,
            burnedHectares: s.burnedHectares,
            burningCells: s.burningCells,
            activeFireFrontCells: s.activeFireFrontCells,
            peakIntensityKwM: m?.peakIntensityKwM ?? s.peakIntensityKwM,
            windSpeedMps: s.windSpeedMps,
            windFromDeg: s.windFromDeg,
            assetExposureScore: s.assetExposureScore,
            containmentTimeMin: m?.containmentTimeMin ?? null,
            resourceConsumed: m?.totalResourceConsumed ?? s.resourceConsumed,
            totalTravelM: Math.round(m?.totalTravelDistanceM ?? s.totalTravelM),
          },
          evidence_refs: [run.runId, run.configHash, s.stateHash],
        };
      }

      case "validate_fireline_dataset": {
        const dsId =
          typeof args.dataset_id === "string" && args.dataset_id.trim()
            ? args.dataset_id.trim()
            : store.getPrimaryDataset().datasetVersionId;
        const ds = store.datasets.get(dsId) ?? Array.from(store.datasets.values())[0];
        if (!ds) {
          return {
            status: "no_results",
            retryable: false,
            message: "No datasets found.",
            data: {},
            evidence_refs: [],
          };
        }
        return {
          status: "ok",
          retryable: false,
          message: `Dataset ${ds.datasetVersionId} is ${ds.readiness.status} (${ds.readiness.layerStats.length} layers, ${ds.assets.length} protected assets).`,
          suggestedView: "datasets",
          data: {
            datasetVersionId: ds.datasetVersionId,
            name: ds.name,
            readinessStatus: ds.readiness.status,
            sourceClass: ds.sourceClass,
            crs: ds.gridSpec.crs,
            grid: `${ds.gridSpec.width}x${ds.gridSpec.height} @ ${ds.gridSpec.cellSizeM}m`,
            layerCount: ds.readiness.layerStats.length,
            assetCount: ds.assets.length,
            waterStagingCount: ds.waterStagingPoints?.length ?? 0,
            weatherSliceCount: ds.weatherSeries?.length ?? 0,
          },
          evidence_refs: [ds.datasetVersionId, ds.gridSpec.gridSpecId],
        };
      }

      case "analyze_dispatch_and_routes": {
        const run = resolveRun(args.run_id);
        if (!run) {
          return {
            status: "no_results",
            retryable: false,
            message: "No simulation run available to analyze.",
            data: {},
            evidence_refs: [],
          };
        }
        const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
        const tickArg = typeof args.tick === "number" && Number.isFinite(args.tick) ? Math.round(args.tick) : undefined;
        const plan = analyzeFireIntelligenceAndDispatch(ds, run, tickArg);
        const topRoutes = plan.corridors.slice(0, 3).map((c) => ({
          label: c.label,
          status: c.status,
          distanceM: c.distanceM,
          etaMinutes: c.etaMinutes,
          pavedPct: c.pavedPct,
          gravelPct: c.gravelPct,
        }));
        return {
          status: "ok",
          retryable: false,
          message: `${plan.nwcgClass} intensity (${plan.peakIntensityKwM} kW/m, flame ${plan.byramFlameLengthM} m, SSD ${plan.butlerCohenSsdM} m). Dispatching ${plan.totalPersonnel} personnel via ${topRoutes[0]?.label ?? "none"}.`,
          run_id: run.runId,
          suggestedView: "earth",
          data: {
            sourceMode: plan.sourceMode,
            nwcgClass: plan.nwcgClass,
            peakIntensityKwM: plan.peakIntensityKwM,
            byramFlameLengthM: plan.byramFlameLengthM,
            butlerCohenSsdM: plan.butlerCohenSsdM,
            totalEstimatedFrpMw: plan.totalEstimatedFrpMw,
            affectedAreaHa: plan.affectedAreaHa,
            potentially120mHa: plan.potentially120mHa,
            totalPersonnel: plan.totalPersonnel,
            totalPopulationAtRisk: plan.totalPopulationAtRisk,
            latAirTankerTriggered: plan.latAirTankerTriggered,
            topRoutes,
            firmsDetectionCount: plan.firmsDetections?.length ?? 0,
            waterStagingCount: plan.waterStagingPoints?.length ?? 0,
            microMet: plan.microMet,
            resources: plan.resources.map((r) => ({
              type: r.resourceType,
              qty: r.quantity,
              personnel: r.personnelPerUnit * r.quantity,
            })),
          },
          evidence_refs: [run.runId, ds.datasetVersionId, `TICK:${plan.tick}`],
        };
      }

      case "inspect_fire_region": {
        const run = resolveRun(args.run_id);
        if (!run) {
          return {
            status: "no_results",
            retryable: false,
            message: "No simulation run available.",
            data: {},
            evidence_refs: [],
          };
        }
        const row = Number(args.row);
        const col = Number(args.col);
        if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
          return {
            status: "invalid_argument",
            retryable: false,
            message: `Row and col must be integers between 0 and ${GRID_HEIGHT - 1}.`,
            data: {},
            evidence_refs: [],
          };
        }
        const radius = Math.max(0, Math.min(4, Number.isFinite(Number(args.radius_cells)) ? Math.round(Number(args.radius_cells)) : 1));
        const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
        const snap = run.latestSnapshot;
        const centerIdx = cellIndex(row, col);
        let maxIntensity = 0;
        let burningInRegion = 0;
        let roadCells = 0;
        let waterCells = 0;
        let totalCells = 0;
        for (let r = Math.max(0, row - radius); r <= Math.min(GRID_HEIGHT - 1, row + radius); r++) {
          for (let c = Math.max(0, col - radius); c <= Math.min(GRID_WIDTH - 1, col + radius); c++) {
            const idx = cellIndex(r, c);
            totalCells++;
            if (snap.intensities[idx] > maxIntensity) maxIntensity = snap.intensities[idx];
            if (snap.fireStates[idx] === 2) burningInRegion++;
            if (ds.roads[idx] === 1) roadCells++;
            if (ds.waterSources[idx] === 1) waterCells++;
          }
        }
        const veg = ds.vegetation[centerIdx];
        return {
          status: "ok",
          retryable: false,
          message: `Cell (${row}, ${col}) is ${FUEL_MODELS[veg].name} at ${Math.round(ds.elevation[centerIdx])} m, slope ${ds.slopeDeg[centerIdx].toFixed(1)}°, ${burningInRegion}/${totalCells} burning cells in radius ${radius}.`,
          run_id: run.runId,
          suggestedView: "map",
          data: {
            row,
            col,
            radiusCells: radius,
            elevationM: Math.round(ds.elevation[centerIdx]),
            slopeDeg: Number(ds.slopeDeg[centerIdx].toFixed(1)),
            fuelClass: FUEL_MODELS[veg].name,
            burnable: ds.burnableMask[centerIdx] === 1,
            fuelMoisture: ds.fuelMoisture[centerIdx],
            centerIntensityKwM: Math.round(snap.intensities[centerIdx]),
            maxRegionIntensityKwM: Math.round(maxIntensity),
            burningInRegion,
            roadCells,
            waterCells,
            totalCells,
          },
          evidence_refs: [run.runId, `CELL:R${row}C${col}`],
        };
      }

      case "get_fire_unit_status": {
        const run = resolveRun(args.run_id);
        if (!run) {
          return {
            status: "no_results",
            retryable: false,
            message: "No simulation run available.",
            data: {},
            evidence_refs: [],
          };
        }
        const filterId = typeof args.unit_id === "string" && args.unit_id.trim() ? args.unit_id.trim().toUpperCase() : null;
        const units = run.latestSnapshot.units.filter((u) => !filterId || u.unitId.toUpperCase().includes(filterId));
        return {
          status: units.length > 0 ? "ok" : "no_results",
          retryable: false,
          message:
            units.length > 0
              ? `${units.length} unit(s) reported for ${run.runId}.`
              : `No matching units found for ${run.runId} (strategy ${run.strategyId}).`,
          run_id: run.runId,
          suggestedView: "tactical",
          data: {
            unitCount: units.length,
            units: units.map((u) => ({
              unitId: u.unitId,
              callsign: u.callsign,
              state: u.state,
              remainingCapacity: Math.round(u.remainingCapacity),
              operationalCapacity: u.operationalCapacity,
              totalTravelM: Math.round(u.totalTravelM),
              row: u.position.row,
              col: u.position.col,
            })),
            recentAssignments: run.assignments.slice(-3).map((a) => ({
              unitId: a.unitId,
              target: a.target,
              reason: a.reason,
            })),
          },
          evidence_refs: [run.runId, ...run.assignments.slice(-2).map((a) => a.assignmentId)],
        };
      }

      case "compare_fireline_scenarios": {
        const cmpId = typeof args.comparison_id === "string" && args.comparison_id.trim() ? args.comparison_id.trim() : null;
        const cmp = (cmpId ? store.comparisons.get(cmpId) : undefined) ?? Array.from(store.comparisons.values()).pop();
        if (!cmp) {
          return {
            status: "no_results",
            retryable: false,
            message: "No A/B/C scenario comparisons stored yet.",
            data: {},
            evidence_refs: [],
          };
        }
        return {
          status: "ok",
          retryable: false,
          message: `Comparison ${cmp.comparisonId}: A=${cmp.baselineBurnedHa} ha, B=${cmp.runs[1]?.burnedHectares ?? "N/A"} ha (${cmp.basicBurnReductionPct ?? "N/A"}% saved), C=${cmp.runs[2]?.burnedHectares ?? "N/A"} ha (${cmp.optimisedBurnReductionPct ?? "N/A"}% saved).`,
          suggestedView: "comparisons",
          data: {
            comparisonId: cmp.comparisonId,
            randomSeed: cmp.randomSeed,
            baselineBurnedHa: cmp.baselineBurnedHa,
            basicBurnReductionPct: cmp.basicBurnReductionPct,
            optimisedBurnReductionPct: cmp.optimisedBurnReductionPct,
            runs: cmp.runs.map((r) => ({
              runId: r.runId,
              strategyId: r.strategyId,
              burnedHectares: r.burnedHectares,
              containmentTimeMin: r.containmentTimeMin,
              totalTravelM: Math.round(r.totalTravelDistanceM),
              resourceConsumed: r.totalResourceConsumed,
            })),
          },
          evidence_refs: [cmp.comparisonId, ...cmp.runs.map((r) => r.runId)],
        };
      }

      case "start_fireline_scenario": {
        const presetId = typeof args.preset_id === "string" ? args.preset_id.trim() : "";
        const preset = SCENARIO_PRESETS.find((p) => p.presetId === presetId);
        if (!preset) {
          return {
            status: "invalid_argument",
            retryable: false,
            message: `Unknown preset_id "${presetId}". Choose one of: ${SCENARIO_PRESETS.map((p) => p.presetId).join(", ")}.`,
            data: {},
            evidence_refs: [],
          };
        }
        const allowedStrategies: DispatchStrategyId[] = [
          "NO_INTERVENTION",
          "GREEDY_NEAREST",
          "PRIORITY_WEIGHTED_L2",
          "OPTIMISED_L3",
        ];
        const requestedStrategy = typeof args.strategy_id === "string" ? args.strategy_id.trim() : "OPTIMISED_L3";
        const strategyId = allowedStrategies.includes(requestedStrategy as DispatchStrategyId)
          ? (requestedStrategy as DispatchStrategyId)
          : "OPTIMISED_L3";
        const ds = store.getPrimaryDataset();
        const scenario = createScenarioConfig({
          scenarioId: `SCN-LIVE-${Date.now().toString(36).toUpperCase()}`,
          name: `${preset.label} (Voice Initiated)`,
          datasetVersionId: ds.datasetVersionId,
          ignitionCells: preset.ignitionCells,
          durationMinutes: preset.durationMinutes,
          weather: {
            windSpeedMps: preset.windSpeedMps,
            windFromDeg: preset.windFromDeg,
            temperatureC: preset.temperatureC,
            relativeHumidityPct: preset.relativeHumidityPct,
            precipitationMmPerHr: 0,
            windShiftPerHourDeg: 4,
          },
          fuelMoistureMultiplier: preset.fuelMoistureMultiplier,
          strategyId,
          reserveUnitCount: preset.reserveUnitCount,
          randomSeed: preset.randomSeed,
          objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
        });
        store.scenarios.set(scenario.scenarioId, scenario);
        const run = store.createAndExecuteRun(scenario);
        const plan = analyzeFireIntelligenceAndDispatch(ds, run);
        store.emitEvent({
          eventType: "fire.region.risk_changed",
          sourceService: "alex-live-gateway",
          traceId: `tr-live-${Date.now()}`,
          missionId: run.missionId,
          scenarioId: run.scenarioId,
          runId: run.runId,
          idempotencyKey: `LIVE:${run.runId}:${plan.tick}`,
          payload: {
            mode: "PROACTIVE_DISPATCH_BRIEF",
            nwcgClass: plan.nwcgClass,
            affectedAreaHa: plan.affectedAreaHa,
            potentially120mHa: plan.potentially120mHa,
            totalPersonnel: plan.totalPersonnel,
            primaryRoute: plan.corridors[0]?.label ?? "None",
          },
          evidenceRefs: [run.runId, ds.datasetVersionId],
        });
        const runMetrics = run.metrics;
        const burnedHa = runMetrics?.burnedHectares ?? run.latestSnapshot.summary.burnedHectares;
        const peakKwM = runMetrics?.peakIntensityKwM ?? run.latestSnapshot.summary.peakIntensityKwM;
        return {
          status: "ok",
          retryable: false,
          message: `Started ${preset.label} as ${run.runId} (${strategyId}). Final burned area: ${burnedHa} ha, peak intensity: ${peakKwM} kW/m (${plan.nwcgClass}).`,
          run_id: run.runId,
          suggestedView: "earth",
          data: {
            runId: run.runId,
            presetId: preset.presetId,
            strategyId,
            burnedHectares: burnedHa,
            peakIntensityKwM: peakKwM,
            nwcgClass: plan.nwcgClass,
            totalPersonnel: plan.totalPersonnel,
            primaryRoute: plan.corridors[0]?.label ?? "None",
          },
          evidence_refs: [run.runId, scenario.scenarioId, ds.datasetVersionId],
        };
      }

      case "control_live_simulation": {
        const at = String(args.action_type ?? "");
        const candidate: Record<string, unknown> = { type: at };
        if (at === "enter_live_lab" || at === "set_view_mode") {
          if (args.view_mode !== undefined) candidate.viewMode = args.view_mode;
        } else if (at === "live_playback") {
          candidate.action = args.playback_action ?? "play";
          if (args.steps !== undefined) candidate.steps = Number(args.steps);
        } else if (at === "set_weather") {
          if (args.weather_preset !== undefined) candidate.preset = args.weather_preset;
          if (args.wind_speed_mps !== undefined) candidate.windSpeedMps = Number(args.wind_speed_mps);
          if (args.wind_from_deg !== undefined) candidate.windFromDeg = Number(args.wind_from_deg);
          if (args.temperature_c !== undefined) candidate.temperatureC = Number(args.temperature_c);
          if (args.relative_humidity_pct !== undefined) candidate.relativeHumidityPct = Number(args.relative_humidity_pct);
          if (args.precipitation_mm_hr !== undefined) candidate.precipitationMmPerHr = Number(args.precipitation_mm_hr);
        } else if (at === "set_physics_toggles") {
          if (typeof args.enable_crown_fire === "boolean") candidate.enableCrownFire = args.enable_crown_fire;
          if (typeof args.enable_spotting === "boolean") candidate.enableSpotting = args.enable_spotting;
          if (typeof args.enable_dynamic_moisture === "boolean") candidate.enableDynamicMoisture = args.enable_dynamic_moisture;
          if (typeof args.enable_fluid === "boolean") candidate.enableFluid = args.enable_fluid;
        } else if (at === "set_fluid_params") {
          if (typeof args.enable_fluid === "boolean") candidate.enableFluid = args.enable_fluid;
          if (typeof args.show_fluid_sheets === "boolean") candidate.showFluidSheets = args.show_fluid_sheets;
          if (typeof args.reset_fluid === "boolean") candidate.resetFluid = args.reset_fluid;
          if (args.vorticity !== undefined) candidate.vorticity = Number(args.vorticity);
          if (args.buoyancy !== undefined) candidate.buoyancy = Number(args.buoyancy);
          if (args.viscosity !== undefined) candidate.viscosity = Number(args.viscosity);
          if (args.smoke_density !== undefined) candidate.smokeDensityScale = Number(args.smoke_density);
        } else if (at === "apply_brush") {
          candidate.mode = args.brush_mode ?? "ignite";
          if (args.row !== undefined) candidate.row = Number(args.row);
          if (args.col !== undefined) candidate.col = Number(args.col);
        } else if (at === "set_render_style") {
          if (args.render_style !== undefined) candidate.style = args.render_style;
          if (args.time_of_day !== undefined) candidate.timeOfDay = args.time_of_day;
          if (args.camera !== undefined) candidate.camera = args.camera;
          if (typeof args.auto_orbit === "boolean") candidate.autoOrbit = args.auto_orbit;
        } else if (at === "set_base_layer") {
          candidate.baseLayer = args.base_layer ?? "vegetation";
        } else if (at === "set_overlay") {
          candidate.overlay = args.overlay_key ?? "fireState";
          candidate.enabled = Boolean(args.overlay_enabled ?? true);
        } else if (at === "mission_control") {
          candidate.action = args.mission_action ?? "open";
          if (args.steps !== undefined) candidate.steps = Number(args.steps);
        }

        const parsed = AlexControlActionSchema.safeParse(candidate);
        if (!parsed.success) {
          return {
            status: "invalid_argument",
            retryable: false,
            message: `Invalid control directive: ${parsed.error.issues[0]?.message ?? "schema mismatch"}`,
            data: {},
            evidence_refs: [],
          };
        }
        return {
          status: "ok",
          retryable: false,
          message: `Executed control directive: ${parsed.data.type}.`,
          suggestedView: parsed.data.type === "mission_control" ? undefined : "map",
          controlActions: [parsed.data],
          data: { action: parsed.data },
          evidence_refs: [`CTRL:${parsed.data.type}`],
        };
      }

      case "end_live_session": {
        const reason =
          typeof args.reason === "string" && args.reason.trim()
            ? args.reason.trim()
            : "Operator requested end of live session";
        return {
          status: "ok",
          retryable: false,
          message: `Ending live session (${reason}). Active FIRELINE simulations continue unaffected.`,
          data: {
            ending: true,
            endedBy: "model",
            reason,
          },
          evidence_refs: ["LIVE_SESSION:END"],
        };
      }

      case "navigate_to_view_section": {
        const target = typeof args.target === "string" ? args.target.trim() : "";
        const resolved = resolveNavigationTarget(target);
        if (!resolved) {
          return {
            status: "no_results",
            retryable: false,
            message: `No matching page or section found for "${target}". Available views: ${SYSTEM_VIEWS.map((v) => v.viewId).join(", ")}.`,
            data: { availableViews: SYSTEM_VIEWS.map((v) => v.viewId) },
            evidence_refs: [],
          };
        }
        const sec = resolved.section;
        return {
          status: "ok",
          retryable: false,
          message: sec
            ? `Navigated to ${resolved.view.label} → ${sec.title}: ${sec.summary}`
            : `Navigated to ${resolved.view.label}: ${resolved.view.purpose}`,
          suggestedView: resolved.view.viewId,
          suggestedSection: sec?.sectionId,
          sectionTitle: sec?.title,
          headingMatch: sec?.headingMatch,
          data: {
            viewId: resolved.view.viewId,
            viewLabel: resolved.view.label,
            purpose: resolved.view.purpose,
            sectionId: sec?.sectionId ?? null,
            sectionTitle: sec?.title ?? null,
            sectionSummary: sec?.summary ?? null,
            availableSections: resolved.view.sections.map((s) => ({
              sectionId: s.sectionId,
              title: s.title,
            })),
          },
          evidence_refs: [`VIEW:${resolved.view.viewId}`, ...(sec ? [`SECTION:${sec.sectionId}`] : [])],
        };
      }

      case "list_system_pages_and_sections": {
        const filterView = typeof args.view_id === "string" && args.view_id.trim() ? args.view_id.trim().toLowerCase() : null;
        const matched = filterView
          ? SYSTEM_VIEWS.filter((v) => v.viewId === filterView || v.label.toLowerCase() === filterView)
          : SYSTEM_VIEWS;
        return {
          status: matched.length > 0 ? "ok" : "no_results",
          retryable: false,
          message: filterView
            ? matched.length > 0
              ? `${matched[0].label} has ${matched[0].sections.length} sections.`
              : `Unknown view "${filterView}".`
            : `FIRELINE has ${SYSTEM_VIEWS.length} pages across 3 groups (${SYSTEM_VIEWS.reduce((n, v) => n + v.sections.length, 0)} sections total).`,
          data: {
            views: matched.map((v) => ({
              viewId: v.viewId,
              label: v.label,
              group: v.group,
              purpose: v.purpose,
              endpoints: v.endpoints,
              sections: v.sections.map((s) => ({ sectionId: s.sectionId, title: s.title, summary: s.summary })),
            })),
          },
          evidence_refs: ["SYSTEM_GUIDE:V1"],
        };
      }

      case "get_full_system_snapshot": {
        const reqRun = typeof args.run_id === "string" && args.run_id.trim() ? args.run_id.trim() : screen.activeRunId;
        const ctx = buildFullSystemContext({
          activeRunId: reqRun,
          activeDatasetId: screen.activeDatasetId,
          currentView: screen.currentView,
          currentSection: screen.currentSection,
        });
        return {
          status: "ok",
          retryable: false,
          message: `Snapshot: ${ctx.runtime.datasetCount} datasets, ${ctx.runtime.runCount} runs, ${ctx.runtime.comparisonCount} comparisons, ${ctx.runtime.missionCount} missions, threat ${ctx.proactiveIntel ? `${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel})` : "n/a"}, ML ${ctx.ml.ready ? "ready" : "unavailable"}, cleaners: cli=${ctx.cleaners.cliAvailable}, localMl=${ctx.cleaners.localMlAvailable}.`,
          run_id: ctx.activeRun?.runId,
          data: {
            summaryText: formatSystemContextForLlm(ctx),
            runtime: ctx.runtime,
            screen: ctx.screen,
            activeRun: ctx.activeRun,
            proactiveIntel: ctx.proactiveIntel,
            mlReady: ctx.ml.ready,
            cleaners: ctx.cleaners,
            nasa: ctx.nasa,
          },
          evidence_refs: [
            ctx.activeDatasetId,
            ...(ctx.activeRun ? [ctx.activeRun.runId] : []),
            `VIEW:${ctx.screen.currentView}`,
          ],
        };
      }

      case "evaluate_proactive_triggers": {
        const run = resolveRun(args.run_id);
        if (!run) {
          return {
            status: "no_results",
            retryable: false,
            message: "No simulation run available for trigger evaluation.",
            data: {},
            evidence_refs: [],
          };
        }
        const ds = store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset();
        const tickArg = typeof args.tick === "number" && Number.isFinite(args.tick) ? Math.round(args.tick) : undefined;
        const plan = analyzeFireIntelligenceAndDispatch(ds, run, tickArg);
        const intel = evaluateProactiveIntelligence({
          dataset: ds,
          run,
          plan,
          policy: store.triggerPolicy,
        });
        const fired = intel.triggers.filter((t) => t.fired);
        return {
          status: "ok",
          retryable: false,
          message: `Threat ${intel.behavior.threatScore}/100 (${intel.behavior.threatLevel}). ${fired.length}/${intel.triggers.length} triggers fired (${intel.criticalCount} critical, ${intel.warningCount} warning). Crown regime: ${intel.behavior.crownFireRegime}, spotting ${intel.behavior.maxSpotDistanceM} m.`,
          run_id: run.runId,
          suggestedView: "earth",
          suggestedSection: "earth-triggers",
          sectionTitle: "Proactive Intelligence & 8 Autonomous Triggers",
          headingMatch: "Proactive Intelligence",
          data: {
            threatScore: intel.behavior.threatScore,
            threatLevel: intel.behavior.threatLevel,
            behavior: intel.behavior,
            weatherOutlook: intel.behavior.weatherOutlook,
            firedCount: intel.firedCount,
            criticalCount: intel.criticalCount,
            warningCount: intel.warningCount,
            triggers: intel.triggers.map((t) => ({
              id: t.triggerId,
              title: t.title,
              fired: t.fired,
              severity: t.severity,
              metricValue: t.metricValue,
              thresholdLabel: t.thresholdLabel,
              recommendedAction: t.recommendedAction,
            })),
          },
          evidence_refs: [run.runId, `THREAT:${intel.behavior.threatScore}`, ...fired.map((t) => t.triggerId)],
        };
      }

      case "get_ml_and_cleaner_status": {
        const ml = getMlStatus();
        const ndwsMetrics = (ml.ndwsSpreadModel?.metrics ?? {}) as Record<string, Record<string, number>>;
        const cleaner = getAntigravityCliStatus();
        const run = resolveRun(args.run_id);
        const ds = run ? store.datasets.get(run.datasetVersionId) ?? store.getPrimaryDataset() : null;
        const pred =
          run && ds
            ? predictNextDaySpreadMl(ds, run.latestSnapshot, undefined, run.scenario.weather)
            : null;
        return {
          status: "ok",
          retryable: false,
          message: `ML ${ml.ready ? `ready (${ml.ndwsSpreadModel?.winner}, test PR-AUC ${ndwsMetrics.mlp2Layer?.prAuc ?? "n/a"})` : "not trained"}. Live spread: ${pred?.available ? `${pred.predictedFireCells} cells / ${pred.expectedBurnAreaHa} ha expected` : "n/a"}. Cleaner: ${cleaner.effectiveMode} (${store.cleanedDatasets.length} cleaned records).`,
          suggestedView: "predictions",
          suggestedSection: "predictions-benchmark",
          sectionTitle: "Held-Out Test Benchmark (NDWS)",
          headingMatch: "Held-Out Test Benchmark",
          data: {
            mlReady: ml.ready,
            ndwsModel: ml.ndwsSpreadModel
              ? {
                  version: ml.ndwsSpreadModel.modelVersion,
                  winner: ml.ndwsSpreadModel.winner,
                  mlpPrAuc: ndwsMetrics.mlp2Layer?.prAuc ?? null,
                  mlpRocAuc: ndwsMetrics.mlp2Layer?.rocAuc ?? null,
                  logregPrAuc: ndwsMetrics.logisticL2?.prAuc ?? null,
                  persistencePrAuc: ndwsMetrics.persistenceBaseline?.prAuc ?? null,
                  topFeatures: ml.ndwsSpreadModel.featureImportance.slice(0, 5),
                }
              : null,
            unknownClassifier: ml.unknownDataClassifier
              ? {
                  version: ml.unknownDataClassifier.modelVersion,
                  classes: ml.unknownDataClassifier.classes,
                  softmaxMacroF1: ml.unknownDataClassifier.metrics.softmaxMacroF1,
                  oodThreshold: ml.unknownDataClassifier.oodConfidenceThreshold,
                }
              : null,
            liveSpreadPrediction: pred?.available
              ? {
                  modelUsed: pred.modelUsed,
                  predictedFireCells: pred.predictedFireCells,
                  expectedBurnAreaHa: pred.expectedBurnAreaHa,
                  maxProbability: pred.maxProbability,
                  inferenceMs: pred.inferenceMs,
                }
              : null,
            cleaner: {
              available: cleaner.available,
              cliAvailable: cleaner.cliAvailable,
              localMlAvailable: cleaner.localMlAvailable,
              effectiveMode: cleaner.effectiveMode,
              localMlModelVersion: cleaner.localMlModelVersion,
              cleanedCount: store.cleanedDatasets.length,
            },
          },
          evidence_refs: [
            ml.ndwsSpreadModel?.modelVersion ?? "ML:NONE",
            `CLEANER:${cleaner.effectiveMode}`,
          ],
        };
      }

      case "get_wind_shift_mission_status": {
        const list = store.listWindShiftMissions();
        const target = args.mission_id
          ? list.find((m) => m.missionId === args.mission_id)
          : list[0];
        if (!target) {
          return {
            status: "no_results",
            retryable: false,
            message: "No active Mission 01 (Wind Shift) session exists yet. Open Mission 01: Wind Shift in the sidebar to start one.",
            data: { missionsCount: list.length },
            evidence_refs: [],
          };
        }
        const latestReplan = target.replanHistory[target.replanHistory.length - 1] ?? null;
        return {
          status: "ok",
          retryable: false,
          message: `Mission ${target.missionId} (${target.phase}) is at T+${target.currentSimulatedMinutes}m (tick ${target.currentTick}/${target.totalTicks}). Runtime wind ${target.runtimeEnvironment.windSpeedMps} m/s from ${target.runtimeEnvironment.windFromDeg}°${target.runtimeEnvironment.previousWindFromDeg !== null ? ` (was ${target.runtimeEnvironment.previousWindSpeedMps} m/s from ${target.runtimeEnvironment.previousWindFromDeg}°)` : ""}. Active fronts: ${target.activeFronts.length}. Failed unit: ${target.failedUnitId ?? "none"}. Latest replan: ${latestReplan ? `${latestReplan.strategySelected} in ${latestReplan.replanningTimeMs} ms` : "pending"}. Invariants: ${target.invariants.passed ? "PASS (0 violations)" : "VIOLATION"}.`,
          suggestedView: "comparisons",
          data: {
            missionId: target.missionId,
            runId: target.runId,
            phase: target.phase,
            currentTick: target.currentTick,
            totalTicks: target.totalTicks,
            simulatedMinutes: target.currentSimulatedMinutes,
            disruptionApplied: target.disruptionApplied,
            runtimeEnvironment: target.runtimeEnvironment,
            immutableScenarioWeather: target.immutableScenarioWeather,
            failedUnitId: target.failedUnitId,
            appliedSecondaryIgnition: target.appliedSecondaryIgnition,
            activeFronts: target.activeFronts,
            latestReplan,
            invariants: target.invariants,
            comparisonSummary: target.comparison
              ? {
                  comparisonId: target.comparison.comparisonId,
                  deltaBurnedHaSaved: target.comparison.deltaBurnedHaSaved,
                  deltaBurnedPct: target.comparison.deltaBurnedPct,
                  fairnessVerified: target.comparison.fairnessVerified,
                }
              : null,
          },
          evidence_refs: [target.missionId, target.runId],
        };
      }

      default:
        return {
          status: "invalid_argument",
          retryable: false,
          message: `Unknown tool "${name}".`,
          data: {},
          evidence_refs: [],
        };
    }
  } catch (err) {
    return {
      status: "failed",
      retryable: false,
      message: err instanceof Error ? err.message : "Tool execution failed",
      data: {},
      evidence_refs: [],
    };
  }
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function attachGeminiLiveGateway(httpServer: http.Server): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (req, socket, head) => {
    try {
      const host = req.headers.host ?? "localhost:3000";
      const parsedUrl = new URL(req.url ?? "/", `http://${host}`);
      if (parsedUrl.pathname !== LIVE_WS_PATH) {
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req, parsedUrl);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs: WebSocket, _req: http.IncomingMessage, parsedUrl: URL) => {
    activeSessions++;
    const sessionStartMs = Date.now();
    let currentRunId: string | null = parsedUrl.searchParams.get("runId");
    let currentDatasetId: string | null = parsedUrl.searchParams.get("datasetId");
    let currentView: string | null = parsedUrl.searchParams.get("view") ?? "overview";
    let currentSection: string | null = parsedUrl.searchParams.get("section");
    const requestedVoice = parsedUrl.searchParams.get("voice") ?? "Zephyr";
    const voiceName = (LIVE_PRESET_VOICES as readonly string[]).includes(requestedVoice)
      ? requestedVoice
      : "Zephyr";

    let closed = false;
    let modelEndingTimer: NodeJS.Timeout | null = null;
    let modelEndingReason: string | null = null;
    let audioFramesIn = 0;
    let audioFramesOut = 0;
    let liveSession: Awaited<ReturnType<GoogleGenAI["live"]["connect"]>> | null = null;

    const cleanup = (
      telemetryStatus: "OK" | "FALLBACK_LOCAL" | "AWAITING_CREDENTIALS" | "BUDGET_BLOCKED" | "ERROR",
      errorNote?: string,
    ) => {
      if (closed) return;
      closed = true;
      if (modelEndingTimer) {
        clearTimeout(modelEndingTimer);
        modelEndingTimer = null;
      }
      activeSessions = Math.max(0, activeSessions - 1);
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
      const durationMs = Math.max(1, Date.now() - sessionStartMs);
      store.recordTelemetry({
        traceId: `tr-live-${Date.now()}`,
        providerId: "gemini-live",
        modelId: DEFAULT_LIVE_MODEL,
        taskType: "LIVE_VOICE_SESSION",
        latencyMs: durationMs,
        estimatedCostUsd: Number(((audioFramesIn * 0.08 + audioFramesOut * 0.04) * 0.0001).toFixed(4)),
        status: telemetryStatus,
        fallbackReason: errorNote,
      });
    };

    clientWs.on("close", () => cleanup("OK"));
    clientWs.on("error", () => cleanup("ERROR", "Client WebSocket error"));

    // 1. Honest Offline Mode Gate
    if (store.offlineMode) {
      sendJson(clientWs, {
        type: "status",
        state: "OFFLINE",
        modelId: DEFAULT_LIVE_MODEL,
        message: "Offline local mode is enabled. Disable offline mode in Administration to open a Gemini Live session.",
      });
      sendJson(clientWs, {
        type: "error",
        code: "OFFLINE_MODE",
        retryable: false,
        message: "Offline local mode is active — remote Gemini Live WebSocket connections are disabled. Use Command mode for offline local tools.",
      });
      cleanup("FALLBACK_LOCAL", "Offline mode enabled");
      clientWs.close(1000, "Offline mode active");
      return;
    }

    // 2. Honest Credential Gate (never fabricate silent LLM replies)
    const liveAi = getLiveGeminiClient();
    if (!liveAi) {
      sendJson(clientWs, {
        type: "status",
        state: "AWAITING_CREDENTIALS",
        modelId: DEFAULT_LIVE_MODEL,
        message: "GEMINI_API_KEY is not configured on the server.",
      });
      sendJson(clientWs, {
        type: "error",
        code: "GEMINI_API_KEY_MISSING",
        retryable: false,
        message: "GEMINI_API_KEY is missing on the server. Configure it in AI Studio Secrets to enable live 2-way voice via gemini-4-live, or switch to Command mode for deterministic local tools.",
      });
      cleanup("AWAITING_CREDENTIALS", "GEMINI_API_KEY not configured");
      clientWs.close(1000, "GEMINI_API_KEY missing");
      return;
    }

    sendJson(clientWs, {
      type: "status",
      state: "CONNECTING",
      modelId: DEFAULT_LIVE_MODEL,
      voiceName,
      message: `Opening Gemini Live session (${DEFAULT_LIVE_MODEL}, voice ${voiceName})...`,
    });

    try {
      const session = await liveAi.live.connect({
        model: DEFAULT_LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            languageCode: "en-US",
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: buildSystemInstruction({
            activeRunId: currentRunId,
            activeDatasetId: currentDatasetId,
            currentView,
            currentSection,
          }),
          tools: [{ functionDeclarations: LIVE_TOOL_DECLARATIONS }],
        },
        callbacks: {
          onopen: () => {
            // Authoritative CONNECTED status (including declared tools) is emitted once
            // liveAi.live.connect() resolves below.
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed || clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.interimInputTranscription?.text) {
              sendJson(clientWs, {
                type: "transcript_in_interim",
                text: content.interimInputTranscription.text,
              });
            }
            if (content?.inputTranscription?.text) {
              sendJson(clientWs, {
                type: "transcript_in",
                text: content.inputTranscription.text,
              });
            }
            if (content?.outputTranscription?.text) {
              sendJson(clientWs, {
                type: "transcript_out",
                text: content.outputTranscription.text,
              });
            }

            const parts = content?.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                audioFramesOut++;
                sendJson(clientWs, {
                  type: "audio",
                  data: part.inlineData.data,
                  sampleRate: 24000,
                });
              } else if (part.text) {
                sendJson(clientWs, {
                  type: "transcript_out",
                  text: part.text,
                });
              }
            }

            if (content?.interrupted) {
              sendJson(clientWs, {
                type: "interrupted",
                message: "Audio output interrupted (active FIRELINE simulation unaffected).",
              });
            }

            if (content?.turnComplete) {
              sendJson(clientWs, { type: "turn_complete" });
            }

            if (message.goAway) {
              sendJson(clientWs, {
                type: "status",
                state: "RECONNECTING",
                message: "Gemini Live session window ending soon (GoAway received). Reconnect to continue.",
              });
            }

            const calls = message.toolCall?.functionCalls ?? [];
            if (calls.length > 0 && liveSession) {
              const responses = calls.map((call) => {
                const callName = call.name ?? "unknown";
                const callArgs = (call.args ?? {}) as Record<string, unknown>;
                sendJson(clientWs, {
                  type: "tool_call",
                  id: call.id,
                  name: callName,
                  args: callArgs,
                });
                const env = executeLiveTool(callName, callArgs, {
                  activeRunId: currentRunId,
                  activeDatasetId: currentDatasetId,
                  currentView,
                  currentSection,
                });
                if (env.run_id) {
                  currentRunId = env.run_id;
                }
                if (env.suggestedView) {
                  currentView = env.suggestedView;
                }
                if (env.suggestedSection) {
                  currentSection = env.suggestedSection;
                }
                sendJson(clientWs, {
                  type: "tool_result",
                  id: call.id,
                  name: callName,
                  status: env.status,
                  message: env.message,
                  suggestedView: env.suggestedView,
                  suggestedSection: env.suggestedSection,
                  sectionTitle: env.sectionTitle,
                  headingMatch: env.headingMatch,
                  controlActions: env.controlActions,
                  runId: env.run_id,
                  evidenceRefs: env.evidence_refs,
                });
                if (callName === "end_live_session" && env.status === "ok") {
                  modelEndingReason =
                    typeof env.data.reason === "string"
                      ? env.data.reason
                      : "Operator requested end of live session";
                  sendJson(clientWs, {
                    type: "session_ending",
                    by: "model",
                    reason: modelEndingReason,
                    message: "ALEX is closing the live session after completing its sign-off.",
                  });
                  if (modelEndingTimer) clearTimeout(modelEndingTimer);
                  modelEndingTimer = setTimeout(() => {
                    if (!closed) {
                      sendJson(clientWs, {
                        type: "session_ended",
                        by: "model",
                        reason: modelEndingReason ?? "Model ended session",
                      });
                      cleanup("OK", `Model ended session: ${modelEndingReason ?? "sign-off"}`);
                      if (clientWs.readyState === WebSocket.OPEN) {
                        clientWs.close(1000, "Ended by model");
                      }
                    }
                  }, 10000);
                }
                return {
                  id: call.id,
                  name: callName,
                  response: {
                    status: env.status,
                    retryable: env.retryable,
                    message: env.message,
                    run_id: env.run_id,
                    data: env.data,
                    evidence_refs: env.evidence_refs,
                  },
                };
              });
              try {
                liveSession.sendToolResponse({ functionResponses: responses });
              } catch (toolErr) {
                sendJson(clientWs, {
                  type: "error",
                  code: "TOOL_RESPONSE_FAILED",
                  retryable: true,
                  message: toolErr instanceof Error ? toolErr.message : "Failed sending tool response",
                });
              }
            }
          },
          onerror: (err: { message?: string }) => {
            const msg = err?.message || "Upstream Gemini Live WebSocket error";
            sendJson(clientWs, {
              type: "error",
              code: "UPSTREAM_LIVE_ERROR",
              retryable: true,
              message: msg,
            });
            cleanup("ERROR", msg);
          },
          onclose: (ev: { code?: number; reason?: string }) => {
            if (!closed) {
              sendJson(clientWs, {
                type: "status",
                state: "CLOSED",
                message: ev?.reason
                  ? `Live session closed (${ev.code ?? 1000}): ${ev.reason}`
                  : "Live session closed.",
              });
              cleanup("OK", ev?.reason);
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close(1000, "Upstream closed");
              }
            }
          },
        },
      });

      if (closed) {
        try {
          session.close();
        } catch {
          // ignore
        }
        return;
      }

      liveSession = session;

      sendJson(clientWs, {
        type: "status",
        state: "CONNECTED",
        modelId: DEFAULT_LIVE_MODEL,
        voiceName,
        tools: LIVE_TOOL_DECLARATIONS.map((t) => t.name),
        message: `Connected to ${DEFAULT_LIVE_MODEL}. Mic ready for 2-way voice or send live text below.`,
      });

      // Handle incoming client messages (16 kHz PCM audio, live text, context updates, barge-in).
      clientWs.on("message", (raw) => {
        if (closed || !liveSession) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(raw.toString()) as Record<string, unknown>;
        } catch {
          sendJson(clientWs, {
            type: "error",
            code: "INVALID_JSON",
            retryable: false,
            message: "Malformed JSON message received by Live Gateway.",
          });
          return;
        }

        const msgType = String(msg.type ?? "");
        if (msgType === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
          audioFramesIn++;
          try {
            liveSession.sendRealtimeInput({
              audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
            });
          } catch (err) {
            sendJson(clientWs, {
              type: "error",
              code: "AUDIO_SEND_FAILED",
              retryable: true,
              message: err instanceof Error ? err.message : "Failed sending audio chunk",
            });
          }
          return;
        }

        if (msgType === "text" && typeof msg.text === "string" && msg.text.trim()) {
          try {
            liveSession.sendRealtimeInput({ text: msg.text.trim() });
          } catch (err) {
            sendJson(clientWs, {
              type: "error",
              code: "TEXT_SEND_FAILED",
              retryable: true,
              message: err instanceof Error ? err.message : "Failed sending live text",
            });
          }
          return;
        }

        if (msgType === "context") {
          const nextRunId = typeof msg.runId === "string" && msg.runId.trim() ? msg.runId.trim() : currentRunId;
          const nextDatasetId = typeof msg.datasetId === "string" && msg.datasetId.trim() ? msg.datasetId.trim() : currentDatasetId;
          const nextView = typeof msg.view === "string" && msg.view.trim() ? msg.view.trim() : currentView;
          const nextSection = typeof msg.section === "string" && msg.section.trim() ? msg.section.trim() : msg.section === null ? null : currentSection;
          const changed =
            nextRunId !== currentRunId ||
            nextDatasetId !== currentDatasetId ||
            nextView !== currentView ||
            nextSection !== currentSection;
          if (changed) {
            currentRunId = nextRunId;
            currentDatasetId = nextDatasetId;
            currentView = nextView;
            currentSection = nextSection;
            try {
              liveSession.sendContextUpdate({
                systemInstruction: buildSystemInstruction({
                  activeRunId: currentRunId,
                  activeDatasetId: currentDatasetId,
                  currentView,
                  currentSection,
                }),
              });
              sendJson(clientWs, {
                type: "status",
                state: "CONNECTED",
                message: `Context synced: ${currentView ?? "overview"}${currentSection ? ` → ${currentSection}` : ""} · run ${currentRunId ?? "none"}.`,
              });
            } catch {
              // Some model builds ignore or disallow mid-session context updates; safe non-fatal fallback.
            }
          }
          return;
        }

        if (msgType === "interrupt") {
          sendJson(clientWs, {
            type: "interrupted",
            message: "Playback interrupted locally — active FIRELINE simulation continues unaffected.",
          });
          return;
        }

        if (msgType === "ping") {
          sendJson(clientWs, { type: "pong", ts: Date.now() });
          return;
        }

        if (msgType === "end_session" || msgType === "close") {
          const reason =
            typeof msg.reason === "string" && msg.reason.trim()
              ? msg.reason.trim()
              : msgType === "end_session"
                ? "Ended by operator"
                : modelEndingReason ?? "Session closed";
          const by = modelEndingReason && msgType === "close" ? "model" : "operator";
          sendJson(clientWs, {
            type: "session_ended",
            by,
            reason,
          });
          cleanup("OK", `${by}: ${reason}`);
          clientWs.close(1000, by === "model" ? "Ended by model" : "Ended by operator");
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to connect to Gemini Live API";
      sendJson(clientWs, {
        type: "error",
        code: "LIVE_CONNECT_FAILED",
        retryable: true,
        message: msg,
      });
      sendJson(clientWs, {
        type: "status",
        state: "ERROR",
        message: msg,
      });
      cleanup("ERROR", msg);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close(1011, "Live connect failed");
      }
    }
  });

  return wss;
}
