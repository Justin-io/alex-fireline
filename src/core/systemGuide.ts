// Canonical ALEX System Guide & Section-by-Section Navigation Map.
// Single source of truth shared across frontend (App, AlexPanel) and backend
// (providers, liveGateway, server) so ALEX knows every page, section, control,
// endpoint, and tour stop without drift.

export type SystemViewId =
  | "overview"
  | "map"
  | "earth"
  | "scenarios"
  | "tactical"
  | "optimisation"
  | "datasets"
  | "predictions"
  | "runs"
  | "comparisons"
  | "agents"
  | "adaption"
  | "providers"
  | "admin";

export interface SystemSectionSpec {
  sectionId: string;
  title: string;
  headingMatch: string;
  summary: string;
  keywords: string[];
}

export interface SystemViewSpec {
  viewId: SystemViewId;
  label: string;
  group: "Operations" | "Science & Data" | "Intelligence & System";
  purpose: string;
  aliases: string[];
  endpoints: string[];
  sections: SystemSectionSpec[];
}

export const SYSTEM_VIEWS: SystemViewSpec[] = [
  {
    viewId: "overview",
    label: "Overview",
    group: "Operations",
    purpose: "Executive mission KPIs, real-world provenance banner, impact & A/B/C charts, live domain event stream, and mission lifecycle log.",
    aliases: ["overview", "home", "dashboard", "summary", "executive"],
    endpoints: ["/v1/system/status", "/v1/events", "/v1/missions", "/v1/comparisons"],
    sections: [
      {
        sectionId: "overview-header",
        title: "Mission Overview Header",
        headingMatch: "Mission Overview",
        summary: "Active run ID, dataset readiness, live/offline mode, and quick launch buttons for Earth Intel, Scenarios, and Command Map.",
        keywords: ["header", "kpi", "readiness", "mission overview"],
      },
      {
        sectionId: "overview-area-chart",
        title: "Impacted Area & Active Burning Trend",
        headingMatch: "Impacted Area",
        summary: "Time-series chart tracking cumulative burned hectares and active burning cell count across 10-minute ticks.",
        keywords: ["area chart", "burning trend", "burned chart", "growth chart"],
      },
      {
        sectionId: "overview-compare-bar",
        title: "Strategy Comparison Bar",
        headingMatch: "Strategy Comparison",
        summary: "Side-by-side burned area bars for A: No Intervention, B: Greedy Basic, and C: Optimised L3.",
        keywords: ["strategy bar", "compare bar", "a/b/c overview"],
      },
      {
        sectionId: "overview-events",
        title: "Live Domain Event Feed",
        headingMatch: "Recent Domain Events",
        summary: "Real-time SSE event feed including dataset validations, simulation completions, and critical trigger.alert.fired events.",
        keywords: ["event feed", "domain events", "sse", "live events"],
      },
      {
        sectionId: "overview-missions",
        title: "Active Missions",
        headingMatch: "Missions",
        summary: "Mission state machine tracking seeded containment evaluations and auto-proposed CRITICAL trigger escalations.",
        keywords: ["missions", "mission state", "escalation mission"],
      },
    ],
  },
  {
    viewId: "map",
    label: "Command Map",
    group: "Operations",
    purpose: "Interactive real-world satellite map (free Esri/OSM/Topo/Dark + optional Google Maps), 2D tactical grid, 3D WebGL terrain, Live GPS, Simulate Here, NASA EONET markers, and cell inspector.",
    aliases: ["command map", "map", "terrain", "3d", "gps", "satellite map", "live location"],
    endpoints: [
      "/v1/runs/:runId/cells/:row/:col",
      "/v1/runs/:runId/step",
      "/v1/datasets/real/ingest",
      "/v1/datasets/nasa/summary",
      "/v1/missions/wind-shift/start",
    ],
    sections: [
      {
        sectionId: "map-header",
        title: "Command Map Controls",
        headingMatch: "Command Map",
        summary: "Switches between Real Map (Leaflet satellite/terrain/topo/street/dark or Google Maps), 2D Grid, and 3D Terrain.",
        keywords: ["map mode", "2d", "3d", "real map", "basemap", "satellite"],
      },
      {
        sectionId: "map-layers",
        title: "Base Layer & Overlay Toggles",
        headingMatch: "Base Layer",
        summary: "Controls elevation, slope, fuel, moisture, risk, fire state, suppression, roads, water, assets, units, routes, and wind vector.",
        keywords: ["base layer", "overlays", "layers", "wind vector", "roads overlay"],
      },
      {
        sectionId: "map-playback",
        title: "Simulation Playback & Live GPS",
        headingMatch: "Playback",
        summary: "Step or play through 10-minute ticks, enable Live GPS tracking, toggle NASA EONET open wildfires, or click Simulate Here.",
        keywords: ["playback", "timeline", "gps", "live location", "eonet", "simulate here"],
      },
      {
        sectionId: "map-inspector",
        title: "Cell Inspector Panel",
        headingMatch: "Cell Inspector",
        summary: "Click any grid cell to inspect real elevation, slope, aspect, fuel class, moisture, fire state, intensity, arrival ETA, and provenance.",
        keywords: ["cell inspector", "inspect cell", "cell detail", "elevation cell"],
      },
    ],
  },
  {
    viewId: "earth",
    label: "Earth Intel",
    group: "Operations",
    purpose: "Satellite connectors (NASA FIRMS/Open API/EONET/POWER, GEE, Sentinel-2 dNBR, Gemini Live), dNBR severity, clear ingress/egress corridors, LCES, ICS callout order, and the 8-trigger Proactive Fire Behaviour engine.",
    aliases: ["earth intel", "earth", "dispatch", "corridors", "dnbr", "frp", "lces", "callout", "triggers", "proactive", "alerts", "behaviour", "behavior"],
    endpoints: [
      "/v1/earth-intel/:runId",
      "/v1/proactive/config",
      "/v1/proactive/intel/:runId",
      "/v1/proactive/evaluate",
      "/v1/proactive/dispatch",
    ],
    sections: [
      {
        sectionId: "earth-header",
        title: "Earth Intelligence & Autonomous Dispatch",
        headingMatch: "Earth Intel",
        summary: "Top controls for Auto-Dispatch, tick selector, Real/Grid toggle, and manual ICS dispatch brief generation.",
        keywords: ["earth header", "auto dispatch", "autonomous dispatch"],
      },
      {
        sectionId: "earth-dnbr",
        title: "dNBR Burn Severity & Energy",
        headingMatch: "dNBR",
        summary: "USGS Key & Benson burn severity breakdown (Low/Mod-Low/Mod-High/High) alongside Byram flame length, FRP, and Butler-Cohen SSD.",
        keywords: ["dnbr", "burn severity", "byram", "flame length", "frp", "ssd"],
      },
      {
        sectionId: "earth-corridors",
        title: "Clear Corridors & LCES Safety",
        headingMatch: "Clear Access Corridors",
        summary: "Primary, backup, and evacuation A* routes avoiding active fire and steep traps, plus LCES (Lookouts, Comms, Escape, Safety Zone).",
        keywords: ["corridors", "clear route", "safe route", "lces", "escape route", "safety zone"],
      },
      {
        sectionId: "earth-callout",
        title: "ICS Autonomous Callout Order",
        headingMatch: "ICS Autonomous Callout Order",
        summary: "Structured initial dispatch order text with voice broadcast and copy buttons.",
        keywords: ["callout", "ics", "dispatch order", "broadcast"],
      },
      {
        sectionId: "earth-triggers",
        title: "Proactive Fire Behaviour & 8 Autonomous Triggers",
        headingMatch: "Proactive Fire Behaviour",
        summary: "Composite Threat Score (0–100), Van Wagner crown regime, Albini spotting distance, FWI proxy, line-production balance, trend, live weather shift, 8 triggers, and editable Trigger Policy sliders.",
        keywords: ["triggers", "proactive", "threat score", "crown", "spotting", "fwi", "policy", "watch out", "wind shift", "line balance"],
      },
      {
        sectionId: "earth-connectors",
        title: "Earth Intelligence & Voice Connectors",
        headingMatch: "Earth Intelligence & Voice Connectors",
        summary: "Live configuration status of Google Earth Engine, NASA FIRMS VIIRS, NASA Open API, NASA EONET+POWER, Sentinel-2 dNBR, and Gemini Live.",
        keywords: ["connectors", "firms", "earth engine", "sentinel", "nasa connector"],
      },
      {
        sectionId: "earth-clusters",
        title: "Detected Active Fire Clusters",
        headingMatch: "Detected Active Fire Clusters",
        summary: "Spatially grouped burning clusters with centroids, cell counts, FRP (MW), and density ratings.",
        keywords: ["clusters", "fire clusters", "density rating"],
      },
    ],
  },
  {
    viewId: "scenarios",
    label: "Scenarios",
    group: "Operations",
    purpose: "Configure ignition cells, weather profiles, fuel moisture, strategy (L0–L3), random seed, and launch single runs or fair A/B/C comparisons.",
    aliases: ["scenarios", "scenario builder", "new scenario", "presets", "launch run"],
    endpoints: ["/v1/scenarios", "/v1/scenarios/compare", "/v1/runs"],
    sections: [
      {
        sectionId: "scenarios-builder",
        title: "Scenario Builder Form",
        headingMatch: "Scenario Builder",
        summary: "Set presets, ignition row/col, duration, wind speed/direction, temperature, RH, moisture multiplier, reserve units, and dispatch strategy.",
        keywords: ["builder", "create scenario", "weather config", "ignition config"],
      },
      {
        sectionId: "scenarios-list",
        title: "Saved Scenarios",
        headingMatch: "Saved Scenarios",
        summary: "List of immutable hashed scenario configurations across real and uploaded datasets.",
        keywords: ["saved scenarios", "scenario list", "config hash"],
      },
    ],
  },
  {
    viewId: "tactical",
    label: "Tactical",
    group: "Operations",
    purpose: "Unit fleet positions, capacity utilization, movement profiles, assignment rationale, and dispatch timelines.",
    aliases: ["tactical", "units", "fleet", "assignments", "crew", "engines"],
    endpoints: ["/v1/runs/:runId"],
    sections: [
      {
        sectionId: "tactical-fleet",
        title: "Unit Fleet Status",
        headingMatch: "Unit Fleet Status",
        summary: "Live state (IDLE/ASSIGNED/MOVING/SUPPRESSING/COOLDOWN), remaining capacity, crew size, and distance travelled per unit.",
        keywords: ["fleet", "unit status", "units", "engines"],
      },
      {
        sectionId: "tactical-capacity",
        title: "Resource Capacity",
        headingMatch: "Resource Capacity",
        summary: "Chart comparing remaining vs consumed suppression capacity across all deployed units.",
        keywords: ["capacity", "resource chart"],
      },
    ],
  },
  {
    viewId: "optimisation",
    label: "Optimisation",
    group: "Operations",
    purpose: "Objective weights (wA, wT, wR, wD, wV) and L0–L3 solver maturity ladder comparing reactive vs globally optimised assignment.",
    aliases: ["optimisation", "optimization", "weights", "solver", "objective", "ladder"],
    endpoints: ["/v1/scenarios/compare"],
    sections: [
      {
        sectionId: "optimisation-ladder",
        title: "Optimisation Maturity Ladder",
        headingMatch: "Optimisation Maturity Ladder",
        summary: "Explains L0 No Intervention, L1 Greedy Nearest, L2 Priority-Weighted, and L3 Global Optimised Assignment with reserves.",
        keywords: ["ladder", "l0", "l1", "l2", "l3", "maturity"],
      },
    ],
  },
  {
    viewId: "datasets",
    label: "Data Engine",
    group: "Science & Data",
    purpose: "Dataset selector, SHA-256 manifest verification, real-location ingestion (DEM+OSM+Open-Meteo), NASA live feeds, UCI benchmarks, Fireline catalog, unknown-data ML identifier (<1 ms), dual cleaner (Antigravity CLI + built-in Local ML Cleaner with layer routing), and layer audit.",
    aliases: ["datasets", "data engine", "data", "cleaner", "unknown data", "antigravity", "local ml cleaner", "nasa feeds", "catalog", "benchmarks", "real location"],
    endpoints: [
      "/v1/datasets",
      "/v1/datasets/inspect",
      "/v1/datasets/antigravity/status",
      "/v1/datasets/antigravity/clean",
      "/v1/datasets/cleaned",
      "/v1/datasets/real/ingest",
      "/v1/datasets/nasa/summary",
      "/v1/datasets/nasa/sync",
      "/v1/datasets/benchmarks",
      "/v1/datasets/catalog",
    ],
    sections: [
      {
        sectionId: "datasets-header",
        title: "Dataset Intelligence & Switcher",
        headingMatch: "Dataset Intelligence",
        summary: "Active dataset selector (NILGIRIS, Bandipur, NDWS chips, NASA POWER, cleaned uploads), SHA-256 manifest check, and file upload.",
        keywords: ["dataset switcher", "manifest", "sha256", "upload"],
      },
      {
        sectionId: "datasets-inspection",
        title: "Inspection Report",
        headingMatch: "Inspection Report",
        summary: "Heuristic format, row count, duplicate, missingness, CRS, and readiness estimate for the uploaded file.",
        keywords: ["inspection report", "inspect file", "duplicates", "missing values"],
      },
      {
        sectionId: "datasets-cleaner",
        title: "Unknown Data Analyser & Dual Cleaner",
        headingMatch: "Antigravity CLI",
        summary: "Instant <1 ms ML schema identifier + dual cleaner (device Antigravity CLI with built-in local ML cleaner fallback) with sorting, normalization, routing decisions, preview, download, and persisted cleaned history.",
        keywords: ["cleaner", "unknown data", "antigravity", "local ml cleaner", "routing", "cleaned datasets"],
      },
      {
        sectionId: "datasets-real-ingest",
        title: "Ingest Real Location (DEM + OSM + Open-Meteo)",
        headingMatch: "Ingest Real Location",
        summary: "Builds a real 64×64 dataset anywhere on Earth from AWS Terrarium DEM, OpenStreetMap v0.6, and Open-Meteo hourly weather, then auto-runs A/B/C comparison.",
        keywords: ["real location", "ingest real", "terrarium", "osm", "open-meteo", "presets"],
      },
      {
        sectionId: "datasets-nasa",
        title: "NASA Live Feeds & Key Status",
        headingMatch: "NASA Live Feeds",
        summary: "Displays live NASA EONET wildfire count, NASA LaRC POWER Ooty hourly/daily slices, FIRMS/NASA key flags, and Sync button.",
        keywords: ["nasa", "eonet", "power", "sync nasa", "firms key"],
      },
      {
        sectionId: "datasets-benchmarks",
        title: "Real Historical Wildfire Benchmarks",
        headingMatch: "Real Historical Wildfire Benchmarks",
        summary: "Local UCI Forest Fires (517 rows) and UCI Algerian Forest Fires (244 rows) summary table.",
        keywords: ["benchmarks", "uci", "montesinho", "algerian"],
      },
      {
        sectionId: "datasets-catalog",
        title: "Imported Fireline Catalog",
        headingMatch: "Imported Fireline Catalog",
        summary: "Metadata catalog imported from fireline_catalog.db (12 sources, 32 asset references, canonical grid spec).",
        keywords: ["catalog", "sqlite", "inventory"],
      },
      {
        sectionId: "datasets-layers",
        title: "Layer Bundle Provenance & Quality Audit",
        headingMatch: "Layer Bundle Provenance",
        summary: "Per-layer stats across all 4,096 cells: source class, resampling method, min/max range, missing/invalid counts, and checksum.",
        keywords: ["layer bundle", "layer stats", "provenance", "checksum"],
      },
    ],
  },
  {
    viewId: "predictions",
    label: "Predictions",
    group: "Science & Data",
    purpose: "Supervised ML lab (NDWS 18-feature MLP 18→32→1 vs L2 LogReg vs Persistence, 95% CIs, feature importances, slice errors, Unknown-Data 8-class ML Identifier, UCI benchmarks), live 4,096-cell spread inference, risk histogram, and Gemini Analyst.",
    aliases: ["predictions", "ml", "ml lab", "models", "ndws", "roc", "pr-auc", "analyst", "feature importance"],
    endpoints: ["/v1/ml/status", "/v1/ml/predict-spread", "/v1/ml/identify", "/v1/alex/analyst"],
    sections: [
      {
        sectionId: "predictions-live-ml",
        title: "Live ML Next-Day Spread Inference",
        headingMatch: "Live ML Next-Day Spread Inference",
        summary: "Scores all 4,096 cells using the trained MLP 18→32→1 or LogReg L2 model with live scenario weather and Bayes prior-shift calibration.",
        keywords: ["live ml", "spread inference", "mlp", "logreg", "score cells"],
      },
      {
        sectionId: "predictions-benchmark",
        title: "Held-Out Test Benchmark (NDWS)",
        headingMatch: "Held-Out Test Benchmark",
        summary: "Strict leakage-free NDWS test comparison (PR-AUC, ROC-AUC, F1, P/R, Brier, 95% bootstrap CI, slice error breakdown).",
        keywords: ["benchmark", "pr-auc", "roc-auc", "brier", "confidence interval", "slices"],
      },
      {
        sectionId: "predictions-features",
        title: "Standardized Feature Importances",
        headingMatch: "Standardized Feature Importances",
        summary: "Top standardized Logistic Regression β weights (e.g. neighbor5_fire_frac, tmmx, sph, erc, log_population).",
        keywords: ["feature importance", "weights", "drivers", "beta"],
      },
      {
        sectionId: "predictions-unknown-id",
        title: "Unknown Dataset ML Identifier",
        headingMatch: "Unknown Dataset ML Identifier",
        summary: "8-class TF-IDF Multinomial Softmax schema identifier metrics, per-class F1, and OOD confidence threshold.",
        keywords: ["unknown identifier", "schema classifier", "macro f1", "ood"],
      },
      {
        sectionId: "predictions-uci",
        title: "UCI Historical Wildfire Benchmarks",
        headingMatch: "UCI Historical Wildfire Benchmarks",
        summary: "Algerian ignition classifier and Montesinho burned-area Ridge regression metrics.",
        keywords: ["uci benchmarks", "algerian model", "montesinho model", "ridge"],
      },
      {
        sectionId: "predictions-histogram",
        title: "Spatial Ignition-Risk Distribution",
        headingMatch: "Spatial Ignition-Risk Distribution",
        summary: "Histogram of deterministic ignition-risk scores across all 4,096 grid cells.",
        keywords: ["histogram", "risk distribution"],
      },
      {
        sectionId: "predictions-analyst",
        title: "Fireline Analyst (Schema-Constrained Gemini)",
        headingMatch: "Fireline Analyst",
        summary: "Evidence-grounded explanation endpoint powered by server-side Gemini Interactions API with deterministic offline fallback.",
        keywords: ["analyst", "gemini analyst", "explanation"],
      },
    ],
  },
  {
    viewId: "runs",
    label: "Runs",
    group: "Science & Data",
    purpose: "Historical ledger of all completed and interactive simulation runs with strategy, burned area, peak intensity, and click-to-inspect.",
    aliases: ["runs", "simulation runs", "run history", "ledger"],
    endpoints: ["/v1/runs", "/v1/runs/:runId", "/v1/runs/:runId/metrics"],
    sections: [
      {
        sectionId: "runs-table",
        title: "Simulation Runs Table",
        headingMatch: "Simulation Runs",
        summary: "Browse every simulation run across REAL-NILGIRIS-2026, Bandipur, NDWS chips, and custom scenarios.",
        keywords: ["runs table", "run list", "select run"],
      },
    ],
  },
  {
    viewId: "comparisons",
    label: "Comparisons",
    group: "Science & Data",
    purpose: "Fair identically seeded A/B/C scenario comparisons (No Intervention vs Greedy Nearest vs Optimised L3) with burn-reduction percentages.",
    aliases: ["comparisons", "compare", "a/b/c", "fair comparison", "burn reduction"],
    endpoints: ["/v1/comparisons", "/v1/scenarios/compare"],
    sections: [
      {
        sectionId: "comparisons-header",
        title: "Fair A/B/C Comparison Summary",
        headingMatch: "Comparison",
        summary: "Identical-seed comparison deltas showing how much burned area and exposure L2/L3 containment saved.",
        keywords: ["comparison summary", "savings", "reduction"],
      },
    ],
  },
  {
    viewId: "agents",
    label: "Agent Intel",
    group: "Intelligence & System",
    purpose: "Live log of cognitive worker tasks (Data Intelligence, Fire Behaviour Analyst, Tactical Planning, Evaluation) and mission state history.",
    aliases: ["agent intel", "agents", "worker tasks", "cognitive workers", "mission log"],
    endpoints: ["/v1/agents/tasks", "/v1/missions"],
    sections: [
      {
        sectionId: "agents-tasks",
        title: "Cognitive Worker Tasks",
        headingMatch: "Agent Intelligence",
        summary: "Every executed task across local deterministic engine, Antigravity CLI, Local ML Cleaner, trigger engine, and Gemini.",
        keywords: ["agent tasks", "worker log", "latency"],
      },
    ],
  },
  {
    viewId: "adaption",
    label: "Adaption Lab",
    group: "Intelligence & System",
    purpose: "Prepares event-level split JSONL datasets grounded in real simulation runs for Adaption AI SFT/DPO fine-tuning.",
    aliases: ["adaption", "adaption lab", "sft", "dpo", "jsonl", "fine-tuning"],
    endpoints: ["/v1/adaption/status", "/v1/adaption/datasets/prepare", "/v1/adaption/datasets/:datasetId/export"],
    sections: [
      {
        sectionId: "adaption-status",
        title: "Adaption Lab Status & JSONL Bundles",
        headingMatch: "Adaption Lab",
        summary: "Tracks ADAPTION_API_KEY readiness, 1,000-row SFT threshold, split breakdowns, checksums, and downloadable JSONL bundles.",
        keywords: ["sft bundles", "jsonl export", "adaption status"],
      },
    ],
  },
  {
    viewId: "providers",
    label: "Providers",
    group: "Intelligence & System",
    purpose: "Capability-based multi-provider AI router scoring Gemini, Gemini Live, Groq, OpenRouter, Adaption, Antigravity CLI, Local ML Cleaner, and deterministic engine.",
    aliases: ["providers", "provider router", "router", "telemetry", "api keys", "models status"],
    endpoints: ["/v1/providers", "/v1/live/status", "/v1/system/telemetry"],
    sections: [
      {
        sectionId: "providers-router",
        title: "Provider Router & Health Matrix",
        headingMatch: "Provider Router",
        summary: "Health, capabilities, configured flag, and weighted routing scores across all cloud and local providers (no secret values exposed).",
        keywords: ["provider health", "routing scores", "configured"],
      },
    ],
  },
  {
    viewId: "admin",
    label: "Administration",
    group: "Intelligence & System",
    purpose: "Offline mode toggle, daily budget guardrails, live immutable audit logs, and runtime governance.",
    aliases: ["admin", "administration", "governance", "audit", "audit logs", "offline mode", "budget"],
    endpoints: ["/v1/system/offline-mode", "/v1/system/audit", "/v1/system/telemetry"],
    sections: [
      {
        sectionId: "admin-governance",
        title: "Administration & Governance",
        headingMatch: "Administration & Governance",
        summary: "Toggle offline-only runtime, inspect daily USD budget cap vs spent, and audit every mutating action with role/tier/outcome.",
        keywords: ["audit log", "offline toggle", "budget cap", "governance"],
      },
    ],
  },
];

export interface TourStep {
  index: number;
  viewId: SystemViewId;
  viewLabel: string;
  sectionId: string;
  sectionTitle: string;
  headingMatch: string;
  summary: string;
}

export const SYSTEM_TOUR_STEPS: TourStep[] = SYSTEM_VIEWS.flatMap((v) =>
  v.sections.map((s) => ({
    index: 0,
    viewId: v.viewId,
    viewLabel: v.label,
    sectionId: s.sectionId,
    sectionTitle: s.title,
    headingMatch: s.headingMatch,
    summary: s.summary,
  })),
).map((step, idx) => ({ ...step, index: idx }));

export function getViewSpec(viewId?: string | null): SystemViewSpec | null {
  if (!viewId) return null;
  return SYSTEM_VIEWS.find((v) => v.viewId === viewId) ?? null;
}

export function getSectionSpec(
  viewId: string | null | undefined,
  sectionId: string | null | undefined,
): SystemSectionSpec | null {
  const view = getViewSpec(viewId);
  if (!view || !sectionId) return null;
  return view.sections.find((s) => s.sectionId === sectionId) ?? null;
}

export interface NavigationResolution {
  view: SystemViewSpec;
  section: SystemSectionSpec | null;
  matchType: "section" | "view";
}

export function resolveNavigationTarget(query: string, currentView?: string | null): NavigationResolution | null {
  const lower = query.toLowerCase().trim();
  if (!lower) return null;

  // 1. Try exact section keyword match first (preferring current view on tie)
  let bestSec: { view: SystemViewSpec; section: SystemSectionSpec; score: number } | null = null;
  for (const view of SYSTEM_VIEWS) {
    for (const sec of view.sections) {
      let score = 0;
      if (lower.includes(sec.sectionId.toLowerCase())) score += 100;
      if (lower.includes(sec.title.toLowerCase())) score += 50;
      if (lower.includes(sec.headingMatch.toLowerCase())) score += 35;
      for (const kw of sec.keywords) {
        if (lower.includes(kw.toLowerCase())) {
          score += 12 + kw.length * 0.2;
        }
      }
      if (score > 0 && currentView === view.viewId) score += 4;
      if (score > 0 && (!bestSec || score > bestSec.score)) {
        bestSec = { view, section: sec, score };
      }
    }
  }
  if (bestSec && bestSec.score >= 12) {
    return { view: bestSec.view, section: bestSec.section, matchType: "section" };
  }

  // 2. Fall back to page/view alias match
  let bestView: { view: SystemViewSpec; score: number } | null = null;
  for (const view of SYSTEM_VIEWS) {
    let score = 0;
    if (lower.includes(view.viewId)) score += 20;
    if (lower.includes(view.label.toLowerCase())) score += 30;
    for (const alias of view.aliases) {
      if (lower.includes(alias.toLowerCase())) {
        score += 14 + alias.length * 0.25;
      }
    }
    if (score > 0 && (!bestView || score > bestView.score)) {
      bestView = { view, score };
    }
  }
  if (bestView) {
    return { view: bestView.view, section: bestView.view.sections[0] ?? null, matchType: "view" };
  }

  return null;
}
