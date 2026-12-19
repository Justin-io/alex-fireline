// Capability-Based Multi-Provider AI Router & Server-Side Gemini Integration.
// All API keys stay strictly on the server via process.env — NEVER exposed to browser.
// External providers (Groq, OpenRouter, Adaption) honestly report
// AWAITING_CREDENTIALS when their env vars are absent. No fabricated API results.

import { GoogleGenAI } from "@google/genai";
import { ProviderDescriptor, SimulationRun } from "../src/core/contracts";
import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
import { getAntigravityCliStatus } from "./antigravityCleaner";
import { buildFullSystemContext, formatSystemContextForLlm } from "./systemContext";
import {
  getSectionSpec,
  getViewSpec,
  resolveNavigationTarget,
  SYSTEM_TOUR_STEPS,
  SYSTEM_VIEWS,
} from "../src/core/systemGuide";
import { parseAlexControlCommands, type AlexControlAction } from "../src/core/alexControl";
import { store } from "./store";

let cachedGeminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
    return null;
  }
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedGeminiClient;
}

function isKeyConfigured(envName: string): boolean {
  const val = process.env[envName];
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith("MY_")) return false;
  return true;
}

export function getProviderDescriptors(): ProviderDescriptor[] {
  const offline = store.offlineMode;
  const geminiOk = isKeyConfigured("GEMINI_API_KEY");
  const groqOk = isKeyConfigured("GROQ_API_KEY");
  const openRouterOk = isKeyConfigured("OPENROUTER_API_KEY");
  const adaptionOk = isKeyConfigured("ADAPTION_API_KEY");
  const agyStatus = getAntigravityCliStatus();

  return [
    {
      providerId: "gemini",
      name: "Google Gemini",
      role: "Structured reasoning, analyst explanations & validated tool calling",
      capabilities: ["text", "structured_json", "tools", "vision"],
      modalitiesIn: ["text", "image", "document"],
      modalitiesOut: ["text", "json"],
      configured: geminiOk,
      envVarName: "GEMINI_API_KEY",
      health: offline ? "OFFLINE" : geminiOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
      defaultModel: "gemini-helium",
      contextLimit: 1000000,
      qualityScore: 0.94,
      latencyScore: 0.85,
      costScore: 0.88,
      reliabilityScore: 0.96,
      regionFitScore: 0.92,
      region: process.env.GOOGLE_CLOUD_LOCATION || "global",
      notes: "Server-side @google/genai Interactions API (store: false). Never computes fire physics.",
    },
    {
      providerId: "gemini-live",
      name: "Gemini Live Voice Gateway",
      role: "Two-way real-time voice communication (16 kHz in / 24 kHz out PCM)",
      capabilities: ["voice_live", "streaming", "tools", "barge_in"],
      modalitiesIn: ["audio", "text", "video"],
      modalitiesOut: ["audio", "text"],
      configured: geminiOk,
      envVarName: "ALEX_LIVE_MODEL_ID / GEMINI_API_KEY",
      health: offline ? "OFFLINE" : geminiOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
      defaultModel: process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live",
      contextLimit: 128000,
      qualityScore: 0.93,
      latencyScore: 0.94,
      costScore: 0.72,
      reliabilityScore: 0.92,
      regionFitScore: 0.9,
      region: process.env.ALEX_LIVE_REGION || "us-central1",
      notes: "Conversation state decoupled from mission state; interrupting audio never cancels a run.",
    },
    {
      providerId: "groq",
      name: "Groq Inference",
      role: "Low-latency text inference, STT & supported batch jobs",
      capabilities: ["text", "stt", "batch", "tools"],
      modalitiesIn: ["text", "audio"],
      modalitiesOut: ["text"],
      configured: groqOk,
      envVarName: "GROQ_API_KEY",
      health: offline ? "OFFLINE" : groqOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
      defaultModel: "llama-3.3-70b-versatile",
      contextLimit: 131072,
      qualityScore: 0.84,
      latencyScore: 0.98,
      costScore: 0.9,
      reliabilityScore: 0.91,
      regionFitScore: 0.8,
      region: "us",
      notes: "Optional low-latency provider; falls back to Gemini or local deterministic analyst when unset.",
    },
    {
      providerId: "openrouter",
      name: "OpenRouter Gateway",
      role: "Model diversity & cross-provider fallback routing",
      capabilities: ["text", "structured_json", "tools"],
      modalitiesIn: ["text"],
      modalitiesOut: ["text", "json"],
      configured: openRouterOk,
      envVarName: "OPENROUTER_API_KEY",
      health: offline ? "OFFLINE" : openRouterOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
      defaultModel: "auto-capability-matched",
      contextLimit: 128000,
      qualityScore: 0.86,
      latencyScore: 0.78,
      costScore: 0.82,
      reliabilityScore: 0.88,
      regionFitScore: 0.75,
      region: "multi-region",
      notes: "Queries live model compatibility before routing structured JSON or tool workloads.",
    },
    {
      providerId: "adaption",
      name: "Adaption AI",
      role: "Adaptive Data preparation & AutoScientist specialist SFT training",
      capabilities: ["dataset_adaptation", "augmentation", "sft_training", "evaluation"],
      modalitiesIn: ["jsonl", "csv"],
      modalitiesOut: ["checkpoint", "metrics"],
      configured: adaptionOk,
      envVarName: "ADAPTION_API_KEY",
      health: offline ? "OFFLINE" : adaptionOk ? "HEALTHY" : "AWAITING_CREDENTIALS",
      defaultModel: "fireline-analyst-sft-candidate",
      contextLimit: null,
      qualityScore: 0.9,
      latencyScore: 0.4,
      costScore: 0.76,
      reliabilityScore: 0.9,
      regionFitScore: 0.85,
      region: "cloud",
      notes: "Trains Fireline Analyst for evidence-backed explanations; requires >=1,000 effective SFT rows.",
    },
    {
      providerId: "antigravity-cli",
      name: "Unknown Data Cleaner (Antigravity CLI / Local ML)",
      role: "Device-local agent + trained ML classifier for unknown data detection, sorting, anomaly audit & automated cleaning",
      capabilities: ["data_cleaning", "unknown_data_analysis", "ml_classification", "sorting", "structured_json", "text"],
      modalitiesIn: ["text", "csv", "json", "geojson"],
      modalitiesOut: ["json", "csv", "geojson"],
      configured: agyStatus.available,
      envVarName: "ANTIGRAVITY_CLI_PATH (optional; auto-detects agy)",
      health: agyStatus.available ? "LOCAL_READY" : "OFFLINE",
      defaultModel:
        agyStatus.effectiveMode === "antigravity-cli"
          ? "local-agy-cli"
          : agyStatus.localMlAvailable
            ? agyStatus.localMlModelVersion ?? "local-ml-cleaner"
            : "local-agy-cli",
      contextLimit: agyStatus.maxInputBytes,
      qualityScore: 0.91,
      latencyScore: 0.72,
      costScore: 1.0,
      reliabilityScore: 0.92,
      regionFitScore: 1.0,
      region: "local-device",
      notes: agyStatus.note,
    },
    {
      providerId: "local-deterministic",
      name: "Local Deterministic Engine",
      role: "Offline fire physics, A* routing, L0-L3 optimisation & template analyst",
      capabilities: ["physics", "routing", "optimisation", "structured_json", "text"],
      modalitiesIn: ["grid", "json", "text"],
      modalitiesOut: ["grid", "json", "text"],
      configured: true,
      envVarName: "(built-in local runtime)",
      health: "LOCAL_READY",
      defaultModel: "fireline-physics-1.0.0",
      contextLimit: null,
      qualityScore: 1.0,
      latencyScore: 1.0,
      costScore: 1.0,
      reliabilityScore: 1.0,
      regionFitScore: 1.0,
      region: "local-offline",
      notes: "Zero-network dependency. Authoritative source for all spread rates, ignitions, routes, and metrics.",
    },
  ];
}

export interface RoutingCandidate {
  providerId: string;
  name: string;
  eligible: boolean;
  score: number;
  ineligibleReason?: string;
}

// Canonical weighted capability scoring formula from the blueprint
export function rankProvidersForCapability(requiredCapability: string): RoutingCandidate[] {
  const descriptors = getProviderDescriptors();
  return descriptors
    .map((p) => {
      if (!p.capabilities.includes(requiredCapability)) {
        return {
          providerId: p.providerId,
          name: p.name,
          eligible: false,
          score: 0,
          ineligibleReason: `Missing capability: ${requiredCapability}`,
        };
      }
      if (p.health === "OFFLINE") {
        return {
          providerId: p.providerId,
          name: p.name,
          eligible: false,
          score: 0,
          ineligibleReason: "Offline mode enabled",
        };
      }
      if (p.health === "AWAITING_CREDENTIALS") {
        return {
          providerId: p.providerId,
          name: p.name,
          eligible: false,
          score: 0,
          ineligibleReason: `Missing server secret: ${p.envVarName}`,
        };
      }
      const contextFit = p.contextLimit ? Math.min(1, p.contextLimit / 128000) : 0.85;
      const toolFit = p.capabilities.includes("tools") || p.providerId === "local-deterministic" ? 1.0 : 0.4;
      const score =
        0.3 * p.qualityScore +
        0.2 * p.latencyScore +
        0.15 * p.costScore +
        0.1 * contextFit +
        0.1 * toolFit +
        0.1 * p.reliabilityScore +
        0.05 * p.regionFitScore;

      return {
        providerId: p.providerId,
        name: p.name,
        eligible: true,
        score: Math.round(score * 1000) / 1000,
      };
    })
    .sort((a, b) => b.score - a.score);
}

// Budget gate check (application-level cost guard)
export function checkBudgetGate(estimatedCostUsd: number): boolean {
  return store.spentTodayUsd + estimatedCostUsd <= store.dailyBudgetUsd;
}

export interface AnalystStructuredReport {
  schemaVersion: "1.0";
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

// Generate an evidence-backed explanation for a simulation run.
// Uses server-side Gemini (ai.interactions.create) when online & configured,
// otherwise falls back explicitly to the local deterministic analyst.
export async function generateFirelineAnalystReport(
  run: SimulationRun,
  question: string,
): Promise<AnalystStructuredReport> {
  const start = Date.now();
  const last = run.summaries[run.summaries.length - 1];
  const dataset = store.datasets.get(run.datasetVersionId);
  const evidenceRefs = [
    run.runId,
    run.configHash,
    `${run.runId}:TICK:${last.tick}`,
    last.stateHash,
    run.datasetVersionId,
  ];

  const riskClass: AnalystStructuredReport["riskClass"] =
    last.burnedHectares >= 180 || last.assetExposureScore >= 2.0
      ? "CRITICAL"
      : last.burnedHectares >= 90 || last.peakIntensityKwM >= 2200
        ? "HIGH"
        : last.burnedHectares >= 35
          ? "MODERATE"
          : "LOW";

  const localFallback = (reason: string): AnalystStructuredReport => {
    const latencyMs = Math.max(1, Date.now() - start);
    store.recordTelemetry({
      traceId: `tr-anl-${Date.now()}`,
      providerId: "local-deterministic",
      modelId: "fireline-template-analyst-1.0",
      taskType: "SPREAD_EXPLANATION",
      latencyMs,
      estimatedCostUsd: 0,
      status: "FALLBACK_LOCAL",
      fallbackReason: reason,
    });
    return {
      schemaVersion: "1.0",
      taskType: "SPREAD_EXPLANATION",
      providerUsed: "local-deterministic",
      modelId: "fireline-template-analyst-1.0",
      riskClass,
      primaryFactors: [
        `wind_${last.windSpeedMps}mps_from_${last.windFromDeg}deg`,
        `moisture_multiplier_${run.scenario.fuelMoistureMultiplier}`,
        `strategy_${run.strategyId}`,
      ],
      explanation: `Run ${run.runId} (${run.strategyId}) processed ${last.tick} ten-minute ticks (${last.simulatedMinutes} min) on ${run.datasetVersionId}. Final impacted area is ${last.burnedHectares} ha (${last.burningCells} active burning, ${last.activeFireFrontCells} front cells, peak intensity ${last.peakIntensityKwM} kW/m). Operational units travelled ${Math.round(last.totalTravelM)} m, consumed ${last.resourceConsumed} resource units, and asset exposure score reached ${last.assetExposureScore}. ${
        run.assignments.length > 0
          ? `Latest solver dispatch: ${run.assignments[run.assignments.length - 1].unitId} → (${run.assignments[run.assignments.length - 1].target.row}, ${run.assignments[run.assignments.length - 1].target.col}) — ${run.assignments[run.assignments.length - 1].reason}.`
          : "No suppression units dispatched under this strategy."
      } [${reason}]`,
      limitations: [
        "Rothermel-informed proxy approximation (class-based fuel parameters)",
        "100 m spatial cell resolution limits sub-100 m road/firebreak fidelity",
        `Authoritative dataset: ${dataset?.name ?? run.datasetVersionId} (${dataset?.sourceClass ?? "LIVE_INGESTED"})`,
        "Decision-support output only — not certified emergency dispatch",
      ],
      evidenceRefs,
      fallbackUsed: true,
      latencyMs,
    };
  };

  if (store.offlineMode) {
    return localFallback("Offline mode enabled; remote inference disabled");
  }

  const ai = getGeminiClient();
  if (!ai) {
    return localFallback("GEMINI_API_KEY not configured on server");
  }

  if (!checkBudgetGate(0.002)) {
    store.recordTelemetry({
      traceId: `tr-anl-${Date.now()}`,
      providerId: "gemini",
      modelId: "gemini-helium",
      taskType: "SPREAD_EXPLANATION",
      latencyMs: Date.now() - start,
      estimatedCostUsd: 0,
      status: "BUDGET_BLOCKED",
      fallbackReason: "Daily budget threshold reached",
    });
    return localFallback("Daily application budget cap reached");
  }

  const groundedContext = {
    runId: run.runId,
    strategyId: run.strategyId,
    datasetVersionId: run.datasetVersionId,
    datasetSourceClass: dataset?.sourceClass ?? null,
    simulatedMinutes: last.simulatedMinutes,
    burnedHectares: last.burnedHectares,
    activeBurningCells: last.burningCells,
    activeFireFrontCells: last.activeFireFrontCells,
    peakIntensityKwM: last.peakIntensityKwM,
    windSpeedMps: last.windSpeedMps,
    windFromDeg: last.windFromDeg,
    assetExposureScore: last.assetExposureScore,
    totalTravelM: last.totalTravelM,
    resourceConsumed: last.resourceConsumed,
    assignmentCount: run.assignments.length,
    sampleAssignments: run.assignments.slice(-4),
    evidenceRefs,
  };

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction:
        "You are the ALEX × FIRELINE Specialist Analyst. Explain wildfire simulation results strictly from the provided JSON evidence. NEVER invent probabilities, spread rates, burned areas, or containment times not present in the context. Note assumptions and limitations clearly. Return JSON matching the requested schema.",
      input: `Operator question: ${question}\n\nAuthoritative simulation evidence JSON:\n${JSON.stringify(groundedContext)}`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            riskClass: { type: "string", enum: ["LOW", "MODERATE", "HIGH", "CRITICAL"] },
            primaryFactors: { type: "array", items: { type: "string" } },
            explanation: { type: "string" },
            limitations: { type: "array", items: { type: "string" } },
          },
          required: ["riskClass", "primaryFactors", "explanation", "limitations"],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || "{}";
    const parsed = JSON.parse(rawText) as {
      riskClass: AnalystStructuredReport["riskClass"];
      primaryFactors: string[];
      explanation: string;
      limitations: string[];
    };
    const latencyMs = Date.now() - start;

    store.recordTelemetry({
      traceId: `tr-anl-${Date.now()}`,
      providerId: "gemini",
      modelId: "gemini-helium",
      taskType: "SPREAD_EXPLANATION",
      latencyMs,
      estimatedCostUsd: 0.0008,
      status: "OK",
    });

    return {
      schemaVersion: "1.0",
      taskType: "SPREAD_EXPLANATION",
      providerUsed: "gemini",
      modelId: "gemini-helium",
      riskClass: parsed.riskClass ?? riskClass,
      primaryFactors: Array.isArray(parsed.primaryFactors) ? parsed.primaryFactors : [],
      explanation: parsed.explanation ?? "",
      limitations: Array.isArray(parsed.limitations) ? parsed.limitations : [],
      evidenceRefs,
      fallbackUsed: false,
      latencyMs,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upstream Gemini error";
    return localFallback(`Gemini unavailable (${msg.slice(0, 80)})`);
  }
}

// Deterministic ALEX Command Interpreter & Tool Executor.
// Conversation state is completely separate from simulation execution state.
export interface AlexCommandResult {
  replyText: string;
  toolInvoked: string | null;
  providerUsed: string;
  evidenceRefs: string[];
  suggestedView?: string;
  suggestedSection?: string;
  sectionTitle?: string;
  headingMatch?: string;
  tourStep?: number;
  controlActions?: AlexControlAction[];
  data?: Record<string, unknown>;
}

function summarizeViewLive(
  viewId: string,
  ctx: ReturnType<typeof buildFullSystemContext>,
): string {
  switch (viewId) {
    case "overview":
      return `Run ${ctx.activeRun?.runId ?? "none"} (${ctx.activeRun?.burnedHectares ?? 0} ha burned, ${ctx.activeRun?.peakIntensityKwM ?? 0} kW/m). A/B/C: ${ctx.latestComparison ? `${ctx.latestComparison.baselineBurnedHa} ha → ${ctx.latestComparison.optimisedBurnedHa} ha (${ctx.latestComparison.optimisedBurnReductionPct}% cut)` : "none"}. Events: ${ctx.runtime.eventCount}, Missions: ${ctx.runtime.missionCount}.`;
    case "map":
      return `Active dataset ${ctx.activeDatasetId} (${ctx.datasets.find((d) => d.datasetVersionId === ctx.activeDatasetId)?.readiness ?? "READY"}). Supports free satellite/terrain/topo/street/dark Leaflet + optional Google Maps, 2D grid, 3D terrain, Live GPS, Simulate Here, and ${ctx.nasa.eonetOpen} open NASA EONET wildfire markers.`;
    case "earth":
      return ctx.proactiveIntel
        ? `Threat ${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel}), ${ctx.proactiveIntel.crownFireRegime} regime, spotting ${ctx.proactiveIntel.maxSpotDistanceM} m, ${ctx.proactiveIntel.firedCount}/8 triggers fired (${ctx.proactiveIntel.criticalCount} CRITICAL). Dispatch: ${ctx.dispatch?.totalPersonnel ?? 0} personnel via ${ctx.dispatch?.primaryCorridor ?? "none"}.`
        : "Earth Intelligence connectors & dispatch ready.";
    case "datasets":
      return `${ctx.runtime.datasetCount} active datasets (primary: ${ctx.activeDatasetId}). Cleaners: agy CLI=${ctx.cleaners.cliAvailable ? "READY" : "OFF"}, Local ML=${ctx.cleaners.localMlAvailable ? "READY" : "OFF"}, ${ctx.cleaners.cleanedCount} cleaned artifacts. NASA: EONET ${ctx.nasa.eonetTotal} (${ctx.nasa.eonetOpen} open), POWER ${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d.`;
    case "predictions":
      return `ML Engine ${ctx.ml.ready ? "TRAINED" : "OFF"}: ${ctx.ml.spreadModelVersion} (winner=${ctx.ml.winner}, test PR-AUC=${ctx.ml.mlpPrAuc}, ROC=${ctx.ml.mlpRocAuc}). Live inference: ${ctx.ml.liveInference ? `${ctx.ml.liveInference.predictedFireCells} cells, ${ctx.ml.liveInference.expectedBurnAreaHa} ha expected` : "n/a"}. Unknown-ID: ${ctx.ml.unknownDataClasses} classes, Macro-F1=${ctx.ml.unknownDataMacroF1}.`;
    case "tactical":
      return `Active run ${ctx.activeRun?.runId ?? "none"} has ${ctx.activeRun?.unitCount ?? 0} deployed units and ${ctx.activeRun?.assignmentCount ?? 0} A* assignments.`;
    case "comparisons":
      return ctx.latestComparison
        ? `Comparison ${ctx.latestComparison.comparisonId}: A=${ctx.latestComparison.baselineBurnedHa} ha, B=${ctx.latestComparison.basicBurnedHa} ha (${ctx.latestComparison.basicBurnReductionPct}%), C=${ctx.latestComparison.optimisedBurnedHa} ha (${ctx.latestComparison.optimisedBurnReductionPct}%).`
        : "No comparisons recorded yet.";
    case "runs":
      return `${ctx.runtime.runCount} simulation runs across ${ctx.runtime.datasetCount} datasets.`;
    case "scenarios":
      return `${ctx.runtime.scenarioCount} saved immutable scenario configs.`;
    case "agents":
      return `${ctx.runtime.agentTaskCount} cognitive worker tasks logged; ${ctx.runtime.missionCount} missions tracked.`;
    case "adaption":
      return `${ctx.runtime.adaptionBundleCount} Adaption JSONL bundles prepared.`;
    case "providers":
      return `Providers: ${ctx.providers.map((p) => `${p.id}=${p.health}`).join(", ")}.`;
    case "admin":
      return `Offline mode=${ctx.runtime.offlineMode}, budget=$${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, ${ctx.runtime.auditCount} audit entries.`;
    default:
      return ctx.screen.currentViewPurpose;
  }
}

export async function processAlexCommand(params: {
  message: string;
  activeRunId: string | null;
  activeDatasetId?: string | null;
  currentView?: string | null;
  currentSection?: string | null;
  tourStep?: number | null;
}): Promise<AlexCommandResult> {
  const lower = params.message.toLowerCase().trim();
  const ctx = buildFullSystemContext({
    activeRunId: params.activeRunId,
    activeDatasetId: params.activeDatasetId,
    currentView: params.currentView,
    currentSection: params.currentSection,
  });
  const activeRun =
    (params.activeRunId ? store.runs.get(params.activeRunId) : undefined) ??
    Array.from(store.runs.values()).pop();
  const dataset =
    (params.activeDatasetId ? store.datasets.get(params.activeDatasetId) : undefined) ??
    store.getPrimaryDataset();

  // 0. Direct full-control directives (Live Lab, fluid CFD, brushes, weather, camera, layers, mission)
  const parsedControl = parseAlexControlCommands(params.message);
  if (parsedControl.actions.length > 0) {
    const opensMission = parsedControl.actions.some((a) => a.type === "mission_control");
    return {
      toolInvoked: "alex_full_control",
      providerUsed: "local-deterministic",
      suggestedView: opensMission ? undefined : "map",
      evidenceRefs: parsedControl.actions.map((a) => `CTRL:${a.type}`),
      controlActions: parsedControl.actions,
      replyText: `Executed ${parsedControl.actions.length} control directive(s): ${parsedControl.summary ?? parsedControl.actions.map((a) => a.type).join(", ")}.`,
    };
  }

  // 1. Section-by-section guided tour (start / next / prev / next page / prev page)
  const wantsTourStart =
    lower.includes("tour") ||
    lower.includes("walk me through") ||
    lower.includes("walkthrough") ||
    lower.includes("guide me") ||
    lower.includes("show everything");
  const wantsNextSec =
    lower === "next" ||
    lower.includes("next section") ||
    lower.includes("next step") ||
    lower.includes("continue tour");
  const wantsPrevSec =
    lower === "prev" ||
    lower === "previous" ||
    lower.includes("previous section") ||
    lower.includes("prev section") ||
    lower.includes("previous step") ||
    lower.includes("go back");
  const wantsNextPage = lower.includes("next page") || lower.includes("next view");
  const wantsPrevPage = lower.includes("previous page") || lower.includes("prev page");

  if (wantsTourStart || wantsNextSec || wantsPrevSec || wantsNextPage || wantsPrevPage) {
    const total = SYSTEM_TOUR_STEPS.length;
    const curStepFromScreen = SYSTEM_TOUR_STEPS.findIndex(
      (s) => s.viewId === ctx.screen.currentView && (!ctx.screen.currentSection || s.sectionId === ctx.screen.currentSection),
    );
    let idx = typeof params.tourStep === "number" ? params.tourStep : curStepFromScreen >= 0 ? curStepFromScreen : 0;

    if (wantsTourStart) {
      idx = 0;
    } else if (wantsNextSec) {
      idx = (idx + 1) % total;
    } else if (wantsPrevSec) {
      idx = (idx - 1 + total) % total;
    } else if (wantsNextPage || wantsPrevPage) {
      const curViewIdx = Math.max(0, SYSTEM_VIEWS.findIndex((v) => v.viewId === ctx.screen.currentView));
      const targetViewIdx = wantsNextPage
        ? (curViewIdx + 1) % SYSTEM_VIEWS.length
        : (curViewIdx - 1 + SYSTEM_VIEWS.length) % SYSTEM_VIEWS.length;
      const targetViewId = SYSTEM_VIEWS[targetViewIdx].viewId;
      idx = Math.max(0, SYSTEM_TOUR_STEPS.findIndex((s) => s.viewId === targetViewId));
    }

    const step = SYSTEM_TOUR_STEPS[idx];
    const liveNote = summarizeViewLive(step.viewId, ctx);
    return {
      toolInvoked: "guided_section_tour",
      providerUsed: "local-deterministic",
      suggestedView: step.viewId,
      suggestedSection: step.sectionId,
      sectionTitle: step.sectionTitle,
      headingMatch: step.headingMatch,
      tourStep: idx,
      evidenceRefs: [`TOUR:${idx + 1}/${total}`, step.viewId, step.sectionId],
      replyText: `Tour Step ${idx + 1}/${total} — ${step.viewLabel} › ${step.sectionTitle}\n${step.summary}\nLive state: ${liveNote}\nSay "next" or "previous" to keep stepping, or ask about any page/section.`,
    };
  }

  // 2. Self-awareness of current screen & full page directory
  if (
    lower.includes("where am i") ||
    lower.includes("what is on this page") ||
    lower.includes("whats on this page") ||
    lower.includes("explain this page") ||
    lower.includes("this section") ||
    lower.includes("describe this page")
  ) {
    const view = getViewSpec(ctx.screen.currentView) ?? SYSTEM_VIEWS[0];
    const sec = getSectionSpec(view.viewId, ctx.screen.currentSection);
    const sectionList = view.sections.map((s, i) => `${i + 1}. ${s.title} — ${s.summary}`).join("\n");
    return {
      toolInvoked: "explain_current_page",
      providerUsed: "local-deterministic",
      suggestedView: view.viewId,
      suggestedSection: sec?.sectionId ?? view.sections[0]?.sectionId,
      sectionTitle: sec?.title ?? view.sections[0]?.title,
      headingMatch: sec?.headingMatch ?? view.sections[0]?.headingMatch,
      evidenceRefs: [view.viewId, ...(sec ? [sec.sectionId] : [])],
      replyText: `You are on ${view.label} (${view.group})${sec ? ` › ${sec.title}` : ""}.\nPurpose: ${view.purpose}\nLive snapshot: ${summarizeViewLive(view.viewId, ctx)}\nSections on this page (${view.sections.length}):\n${sectionList}`,
    };
  }

  if (lower.includes("list pages") || lower.includes("all pages") || lower.includes("site map") || lower.includes("sitemap")) {
    const pagesSummary = SYSTEM_VIEWS.map((v) => `• ${v.label} (${v.viewId}, ${v.sections.length} sections)`).join("\n");
    return {
      toolInvoked: "list_system_pages",
      providerUsed: "local-deterministic",
      evidenceRefs: [`PAGES:${SYSTEM_VIEWS.length}`],
      replyText: `ALEX knows all ${SYSTEM_VIEWS.length} pages (${SYSTEM_TOUR_STEPS.length} sections total):\n${pagesSummary}\nSay "open <page>", "show <section>", or "tour" to step through section-by-section.`,
    };
  }

  // 3. Full in-depth system status across EVERY subsystem
  if (
    lower.includes("full status") ||
    lower.includes("system status") ||
    lower.includes("status of everything") ||
    lower.includes("everything") ||
    lower.includes("all datasets") ||
    lower.includes("audit log") ||
    lower.includes("what is loaded")
  ) {
    return {
      toolInvoked: "get_full_system_snapshot",
      providerUsed: "local-deterministic",
      suggestedView: lower.includes("audit") ? "admin" : lower.includes("dataset") ? "datasets" : ctx.screen.currentView,
      suggestedSection: lower.includes("audit") ? "admin-governance" : lower.includes("dataset") ? "datasets-header" : undefined,
      headingMatch: lower.includes("audit") ? "Administration & Governance" : lower.includes("dataset") ? "Dataset Intelligence" : undefined,
      evidenceRefs: [ctx.activeDatasetId, ...(ctx.activeRun ? [ctx.activeRun.runId] : [])],
      replyText: `Full System Snapshot (${ctx.capturedAt.slice(11, 19)} UTC):\n• Screen: ${ctx.screen.currentViewLabel}${ctx.screen.currentSectionTitle ? ` › ${ctx.screen.currentSectionTitle}` : ""}\n• Runtime: offline=${ctx.runtime.offlineMode}, budget $${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, ${ctx.runtime.runCount} runs, ${ctx.runtime.missionCount} missions, ${ctx.runtime.eventCount} events, ${ctx.runtime.auditCount} audits\n• Datasets (${ctx.runtime.datasetCount}): ${ctx.datasets.map((d) => `${d.datasetVersionId} [${d.sourceClass}/${d.readiness}]`).join(", ")}\n• Active Run: ${ctx.activeRun ? `${ctx.activeRun.runId} (${ctx.activeRun.strategyId}, ${ctx.activeRun.burnedHectares} ha, ${ctx.activeRun.peakIntensityKwM} kW/m)` : "none"}\n• Proactive Intel: ${ctx.proactiveIntel ? `Threat ${ctx.proactiveIntel.threatScore}/100 (${ctx.proactiveIntel.threatLevel}), ${ctx.proactiveIntel.crownFireRegime}, spot ${ctx.proactiveIntel.maxSpotDistanceM} m, ${ctx.proactiveIntel.firedCount}/8 fired` : "n/a"}\n• ML Models: ${ctx.ml.spreadModelVersion} (PR-AUC ${ctx.ml.mlpPrAuc}, ROC ${ctx.ml.mlpRocAuc}); Unknown-ID ${ctx.ml.unknownDataClasses} cls (F1 ${ctx.ml.unknownDataMacroF1})\n• Cleaners: agy CLI=${ctx.cleaners.cliAvailable ? "READY" : "OFF"}, Local ML=${ctx.cleaners.localMlAvailable ? "READY" : "OFF"}, ${ctx.cleaners.cleanedCount} cleaned\n• NASA: EONET ${ctx.nasa.eonetTotal} (${ctx.nasa.eonetOpen} open), POWER ${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d, NASA_KEY=${ctx.nasa.nasaApiKeyConfigured}, FIRMS=${ctx.nasa.firmsMapKeyConfigured}\n• Providers: ${ctx.providers.map((p) => `${p.id}:${p.health}`).join(", ")}`,
    };
  }

  // 4. Explicit navigation intents ("go to ...", "open ...", "show ...", "jump to ...", "scroll to ...", "navigate to ...", "take me to ...")
  const navVerb = /\b(go to|open|show me|show|jump to|scroll to|navigate to|take me to|focus on|highlight)\b/.test(lower);
  if (navVerb) {
    const resolved = resolveNavigationTarget(lower, ctx.screen.currentView);
    if (resolved) {
      const targetStepIdx = resolved.section
        ? SYSTEM_TOUR_STEPS.findIndex((s) => s.sectionId === resolved.section!.sectionId)
        : SYSTEM_TOUR_STEPS.findIndex((s) => s.viewId === resolved.view.viewId);
      const secText = resolved.section ? ` › ${resolved.section.title}` : "";
      return {
        toolInvoked: "navigate_to_view_section",
        providerUsed: "local-deterministic",
        suggestedView: resolved.view.viewId,
        suggestedSection: resolved.section?.sectionId,
        sectionTitle: resolved.section?.title,
        headingMatch: resolved.section?.headingMatch,
        tourStep: targetStepIdx >= 0 ? targetStepIdx : undefined,
        evidenceRefs: [resolved.view.viewId, ...(resolved.section ? [resolved.section.sectionId] : [])],
        replyText: `Navigating to ${resolved.view.label}${secText}.\n${resolved.section ? resolved.section.summary : resolved.view.purpose}\nLive state: ${summarizeViewLive(resolved.view.viewId, ctx)}`,
      };
    }
  }

  // Trained ML spread model & unknown-data identifier metrics/predictions
  if (
    lower.includes("ml ") ||
    lower.includes("model") ||
    lower.includes("roc") ||
    lower.includes("pr-auc") ||
    lower.includes("f1") ||
    lower.includes("ndws") ||
    lower.includes("probability") ||
    lower.includes("neural")
  ) {
    const ml = getMlStatus();
    if (ml.ready && ml.ndwsSpreadModel && activeRun) {
      const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
      const pred = predictNextDaySpreadMl(ds, activeRun.latestSnapshot, undefined, activeRun.scenario.weather);
      const m = ml.ndwsSpreadModel.metrics as Record<string, Record<string, number>>;
      return {
        toolInvoked: "ml_spread_prediction",
        providerUsed: "local-deterministic",
        suggestedView: "predictions",
        evidenceRefs: [activeRun.runId, ml.ndwsSpreadModel.modelVersion, ml.unknownDataClassifier?.modelVersion ?? ""],
        replyText: `Trained ML Engine (${ml.ndwsSpreadModel.modelVersion}, winner=${ml.ndwsSpreadModel.winner}) on ${ml.ndwsSpreadModel.trainChips} cleaned NDWS chips (${ml.ndwsSpreadModel.testPixelsEvaluated.toLocaleString()} held-out test px). Test PR-AUC=${m.mlp2Layer?.prAuc}, ROC-AUC=${m.mlp2Layer?.rocAuc}, F1=${m.mlp2Layer?.f1} vs persistence PR-AUC=${m.persistenceBaseline?.prAuc}. Live inference on ${activeRun.runId} (${pred.inferenceMs} ms): ${pred.predictedFireCells} cells above threshold, expected burn area ${pred.expectedBurnAreaHa} ha, peak prob ${Math.round(pred.maxProbability * 100)}%. Unknown-data ML identifier (${ml.unknownDataClassifier?.modelVersion}): Macro-F1=${ml.unknownDataClassifier?.metrics.softmaxMacroF1}.`,
      };
    }
  }

  // Deep fire behaviour, proactive triggers, watch-out alerts, spotting & escalation
  if (
    lower.includes("trigger") ||
    lower.includes("alert") ||
    lower.includes("watch out") ||
    lower.includes("threat") ||
    lower.includes("spotting") ||
    lower.includes("crown fire") ||
    lower.includes("behaviour") ||
    lower.includes("behavior") ||
    lower.includes("wind shift") ||
    lower.includes("escalat") ||
    lower.includes("proactive")
  ) {
    if (activeRun) {
      const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
      const plan = analyzeFireIntelligenceAndDispatch(ds, activeRun);
      const intel = evaluateProactiveIntelligence({
        dataset: ds,
        run: activeRun,
        plan,
        policy: store.triggerPolicy,
      });
      const firedList = intel.triggers.filter((t) => t.fired);
      const topRecs = intel.recommendations.map((r) => `[P${r.priority}] ${r.title}: ${r.rationale}`).join(" ");
      return {
        toolInvoked: "evaluate_proactive_triggers",
        providerUsed: "local-deterministic",
        suggestedView: "earth",
        evidenceRefs: [activeRun.runId, ds.datasetVersionId, ...firedList.map((t) => t.triggerId)],
        replyText: `Proactive Intel (${activeRun.runId}): Threat ${intel.behavior.threatScore}/100 (${intel.behavior.threatLevel}) · Regime: ${intel.behavior.crownFireRegime} · Trend: ${intel.behavior.escalationTrend} (${intel.behavior.areaGrowthRateHaPerHr} ha/hr) · Ember spotting: ${intel.behavior.maxSpotDistanceM} m · FWI proxy: ${intel.behavior.fwiProxy} (${intel.behavior.fwiRating}) · Line-prod: ${intel.behavior.deployedLineProdMPerHr}/${plan.requiredLineProdMPerHr} m/hr${intel.behavior.lineProdDeficitMPerHr > 0 ? ` (deficit ${intel.behavior.lineProdDeficitMPerHr} m/hr)` : ""}. Fired ${intel.firedCount}/8 triggers (${intel.criticalCount} CRITICAL, ${intel.warningCount} WARNING): ${firedList.length > 0 ? firedList.map((t) => `${t.triggerId} [${t.severity}]`).join(", ") : "None"}. ${topRecs}`,
        data: {
          threatScore: intel.behavior.threatScore,
          threatLevel: intel.behavior.threatLevel,
          crownFireRegime: intel.behavior.crownFireRegime,
          firedCount: intel.firedCount,
          criticalCount: intel.criticalCount,
        },
      };
    }
  }

  // Proactive Earth Intelligence, Density, Safe Routes & Autonomous Firefighter Dispatch
  if (
    lower.includes("earth") ||
    lower.includes("density") ||
    lower.includes("clear route") ||
    lower.includes("safe route") ||
    lower.includes("corridor") ||
    lower.includes("dispatch") ||
    lower.includes("firefighter") ||
    lower.includes("callout") ||
    lower.includes("call ") ||
    lower.includes("dnbr") ||
    lower.includes("frp")
  ) {
    if (activeRun) {
      const ds = store.datasets.get(activeRun.datasetVersionId) ?? dataset;
      const plan = analyzeFireIntelligenceAndDispatch(ds, activeRun);
      const topRoute = plan.corridors[0];
      return {
        toolInvoked: "generate_autonomous_dispatch",
        providerUsed: "local-deterministic",
        suggestedView: "earth",
        evidenceRefs: [activeRun.runId, ds.datasetVersionId, `TICK:${plan.tick}`],
        replyText: `Autonomous Dispatch Brief [${plan.sourceMode}] for ${activeRun.runId}: ${plan.nwcgClass} intensity (peak ${plan.peakIntensityKwM} kW/m, Byram flame ${plan.byramFlameLengthM} m, FRP ${plan.totalEstimatedFrpMw} MW). Affected: ${plan.affectedAreaHa} ha · Potentially affected (120m): ${plan.potentially120mHa} ha. Primary clear corridor: ${topRoute?.label ?? "None"} (${topRoute?.distanceM ?? 0} m, ETA ${topRoute?.etaMinutes ?? 0} min, ${topRoute?.status ?? "BLOCKED"}). Safety zone (Butler-Cohen 4×L): ${plan.butlerCohenSsdM} m. Resource callout: ${plan.totalPersonnel} personnel across ${plan.resources.map((r) => `${r.quantity}× ${r.resourceType}`).join(", ")}.`,
        data: {
          nwcgClass: plan.nwcgClass,
          totalPersonnel: plan.totalPersonnel,
          primaryRoute: topRoute?.label,
          butlerCohenSsdM: plan.butlerCohenSsdM,
        },
      };
    }
  }

  // Unknown / raw data cleaning via device Antigravity CLI
  if (
    lower.includes("unknown data") ||
    (lower.includes("clean") && (lower.includes("data") || lower.includes("raw") || lower.includes("csv") || lower.includes("json"))) ||
    lower.includes("antigravity")
  ) {
    const agyStatus = getAntigravityCliStatus();
    const latestCleaned = store.cleanedDatasets[store.cleanedDatasets.length - 1];
    const latestSuffix = latestCleaned
      ? ` Latest cleaned artifact: ${latestCleaned.cleanedFileName} (${latestCleaned.analysis.domainCategory}, ${latestCleaned.analysis.inputCondition} → ${latestCleaned.afterReadiness}${latestCleaned.appliedDatasetVersionId ? `, applied as ${latestCleaned.appliedDatasetVersionId}` : ""}).`
      : "";
    const replyText = agyStatus.cliAvailable
      ? `Device Antigravity CLI (${agyStatus.binaryName}) is ready with built-in local ML fallback (${agyStatus.localMlModelVersion ?? "ML classifier"}). Use the "Analyse Unknown Data" button right here or in Data Engine to send raw or unverified CSV/JSON/GeoJSON/text to the cleaner for type detection, anomaly audit, sorting, cleaning, and layer routing.${latestSuffix}`
      : agyStatus.localMlAvailable
        ? `Built-in local ML cleaner (${agyStatus.localMlModelVersion ?? "unknown-data classifier"}) is ready on this device; Antigravity CLI (agy) is not installed. Use the "Analyse Unknown Data" button right here or in Data Engine to classify, sort, normalize, and route raw CSV/JSON/GeoJSON/text without external tools.${latestSuffix}`
        : `No unknown-data cleaner is available on this host: ${agyStatus.note}`;
    return {
      toolInvoked: "analyze_unknown_data_antigravity",
      providerUsed: agyStatus.cliAvailable ? "antigravity-cli" : agyStatus.localMlAvailable ? "local-ml-cleaner" : "local-deterministic",
      suggestedView: "datasets",
      evidenceRefs: latestCleaned ? [latestCleaned.cleanedId, ...(latestCleaned.appliedDatasetVersionId ? [latestCleaned.appliedDatasetVersionId] : [])] : [],
      replyText,
    };
  }

  // Deterministic intent & tool routing (zero LLM shell/SQL execution)
  if (lower.includes("inspect") && (lower.includes("data") || lower.includes("dataset"))) {
    return {
      toolInvoked: "validate_fireline_dataset",
      providerUsed: "local-deterministic",
      suggestedView: "datasets",
      evidenceRefs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
      replyText: `Dataset ${dataset.datasetVersionId} readiness is ${dataset.readiness.status}. Spatial grid is exact ${dataset.gridSpec.width}×${dataset.gridSpec.height} cells at ${dataset.gridSpec.cellSizeM} m resolution (${dataset.gridSpec.crs}) · source ${dataset.sourceClass}.`,
    };
  }

  if (lower.includes("compare") || lower.includes("three scenario") || lower.includes("a/b/c")) {
    const latestCmp = Array.from(store.comparisons.values()).pop();
    if (latestCmp) {
      return {
        toolInvoked: "compare_fireline_scenarios",
        providerUsed: "local-deterministic",
        suggestedView: "comparisons",
        evidenceRefs: [latestCmp.comparisonId, ...latestCmp.runs.map((r) => r.runId)],
        replyText: `Comparison ${latestCmp.comparisonId} (seed ${latestCmp.randomSeed}): Scenario A No Intervention burned ${latestCmp.baselineBurnedHa} ha, Scenario B Basic Dispatch burned ${latestCmp.runs[1]?.burnedHectares} ha (${latestCmp.basicBurnReductionPct ?? "N/A"}% reduction), and Scenario C Optimised L3 burned ${latestCmp.runs[2]?.burnedHectares} ha (${latestCmp.optimisedBurnReductionPct ?? "N/A"}% reduction).`,
      };
    }
  }

  if (lower.includes("unit") || lower.includes("where") || lower.includes("assign") || lower.includes("why")) {
    if (activeRun) {
      const units = activeRun.latestSnapshot.units;
      const summary = units.length
        ? units
            .map(
              (u) =>
                `${u.unitId} (${u.state}, ${u.remainingCapacity.toFixed(0)}/${u.operationalCapacity} cap, ${Math.round(u.totalTravelM)} m travelled)`,
            )
            .join("; ")
        : "No units deployed under NO_INTERVENTION strategy.";
      const lastAsn = activeRun.assignments[activeRun.assignments.length - 1];
      return {
        toolInvoked: "get_fire_unit_status",
        providerUsed: "local-deterministic",
        suggestedView: "tactical",
        evidenceRefs: [activeRun.runId, ...(lastAsn ? [lastAsn.assignmentId] : [])],
        replyText: `Active run ${activeRun.runId} unit status: ${summary}.${
          lastAsn
            ? ` Most recent assignment ${lastAsn.assignmentId}: ${lastAsn.unitId} → (${lastAsn.target.row}, ${lastAsn.target.col}) — ${lastAsn.reason}.`
            : ""
        }`,
      };
    }
  }

  if (lower.includes("status") || lower.includes("condition") || lower.includes("wind") || lower.includes("summary")) {
    if (activeRun) {
      const s = activeRun.latestSnapshot.summary;
      return {
        toolInvoked: "get_fireline_status",
        providerUsed: "local-deterministic",
        suggestedView: "map",
        evidenceRefs: [activeRun.runId, s.stateHash],
        replyText: `Run ${activeRun.runId} (${activeRun.strategyId}) is at ${s.simulatedMinutes} simulated minutes (tick ${s.tick}/${activeRun.totalTicks}). Burned area: ${s.burnedHectares} ha, active burning: ${s.burningCells} cells, wind: ${s.windSpeedMps} m/s from ${s.windFromDeg}°, asset exposure: ${s.assetExposureScore}.`,
      };
    }
  }

  // Otherwise route in-depth open-ended system questions to server-side Gemini with full live context
  const systemBrief = formatSystemContextForLlm(ctx);
  if (!store.offlineMode && checkBudgetGate(0.002)) {
    const ai = getGeminiClient();
    if (ai) {
      try {
        const t0 = Date.now();
        const interaction = await ai.interactions.create({
          model: "gemini-helium",
          system_instruction: [
            "You are ALEX, the in-depth full-system AI supervisor inside ALEX x FIRELINE.",
            "You have complete authoritative live context of every page, section, dataset, run, ML model, trigger, cleaner, NASA feed, provider, mission, and audit log.",
            "Rules:",
            "1. Answer strictly from the provided LIVE SYSTEM CONTEXT. Never invent numbers, metrics, datasets, or API statuses.",
            "2. Reference exact page/section names when guiding the operator (e.g. Earth Intel › Proactive Fire Behaviour, Data Engine › Antigravity CLI).",
            "3. Never reveal or fabricate API keys/secrets.",
            "4. Keep answers crisp, structured, and actionable (2-6 short sentences).",
          ].join("\n"),
          input: `Operator question: ${params.message}\n\nLIVE SYSTEM CONTEXT:\n${systemBrief}`,
          store: false,
        });
        const text = interaction.output_text?.trim();
        if (text) {
          const latencyMs = Date.now() - t0;
          store.recordTelemetry({
            traceId: `tr-alex-ctx-${Date.now()}`,
            providerId: "gemini",
            modelId: "gemini-helium",
            taskType: "SYSTEM_AWARE_QA",
            latencyMs,
            estimatedCostUsd: 0.0008,
            status: "OK",
          });
          const navHint = resolveNavigationTarget(params.message, ctx.screen.currentView);
          return {
            toolInvoked: "system_aware_gemini_qa",
            providerUsed: "gemini",
            suggestedView: navHint?.view.viewId,
            suggestedSection: navHint?.section?.sectionId,
            sectionTitle: navHint?.section?.title,
            headingMatch: navHint?.section?.headingMatch,
            evidenceRefs: [ctx.screen.currentView, ctx.activeDatasetId, ...(ctx.activeRun ? [ctx.activeRun.runId] : [])],
            replyText: text,
          };
        }
      } catch {
        // Fall through cleanly to local grounded explanation
      }
    }
  }

  // Deterministic offline fallback grounded in active run + screen context
  if (activeRun) {
    const report = await generateFirelineAnalystReport(activeRun, params.message);
    return {
      toolInvoked: "explain_fireline_run",
      providerUsed: report.providerUsed,
      evidenceRefs: report.evidenceRefs,
      replyText: report.explanation,
      data: { riskClass: report.riskClass, limitations: report.limitations },
    };
  }

  return {
    toolInvoked: null,
    providerUsed: "local-deterministic",
    evidenceRefs: [],
    replyText:
      "ALEX knows every page and section. Try: 'Start tour', 'Where am I?', 'Show trigger policy', 'Show ML benchmark', 'Full status', or 'Open Data Engine'.",
  };
}
