# Line-by-Line Atlas: `src/core/systemGuide.ts`

- **File**: [`src/core/systemGuide.ts`](../../src/core/systemGuide.ts)
- **Total Lines**: `590`
- **Imports**: `0` · **Types/Interfaces/Enums**: `5` · **Functions/Classes/Components**: `4` · **Constants**: `1`



## Imports
*(none)*

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L40–L85` | `export SYSTEM_VIEWS` | `export const SYSTEM_VIEWS: SystemViewSpec[] = [` |

## Types, Interfaces & Enums
### export type `SystemViewId` (`L6–L20`)
- **Comment**: Canonical ALEX System Guide & Section-by-Section Navigation Map. Single source of truth shared across frontend (App, AlexPanel) and backend (providers, liveGateway, server) so ALEX knows every page, section, control, endpoint, and tour stop without drift.
```ts
export type SystemViewId =
  | "overview"
  | "map"
  | "earth"
  | "scenarios"
  | "tactical"
```

### export interface `SystemSectionSpec` (`L22–L28`)
- **Body (5 lines)**: `sectionId: string;`, `title: string;`, `headingMatch: string;`, `summary: string;`, `keywords: string[];`

### export interface `SystemViewSpec` (`L30–L38`)
- **Body (7 lines)**: `viewId: SystemViewId;`, `label: string;`, `group: "Operations" \| "Science & Data" \| "Intelligence & S`, `purpose: string;`, `aliases: string[];`, `endpoints: string[];`, `sections: SystemSectionSpec[];`

### export interface `TourStep` (`L500–L508`)
- **Body (7 lines)**: `index: number;`, `viewId: SystemViewId;`, `viewLabel: string;`, `sectionId: string;`, `sectionTitle: string;`, `headingMatch: string;`, `summary: string;`

### export interface `NavigationResolution` (`L536–L540`)
- **Body (3 lines)**: `view: SystemViewSpec;`, `section: SystemSectionSpec \| null;`, `matchType: "section" \| "view";`

## Function, Class & Component Breakdown
### export const fn `SYSTEM_TOUR_STEPS` (`L510–L519`, 10 lines)
- **Calls**: `map`

### export function `getViewSpec` (`L522–L525`, 4 lines)
```ts
export function getViewSpec(viewId?: string | null): SystemViewSpec | null
```
- **Calls**: `find`

### export function `getSectionSpec` (`L527–L534`, 8 lines)
```ts
export function getSectionSpec(
  viewId: string | null | undefined,
  sectionId: string | null | undefined,
): SystemSectionSpec | null
```
- **Calls**: `find`, `getViewSpec`

### export function `resolveNavigationTarget` (`L542–L589`, 48 lines)
```ts
export function resolveNavigationTarget(query: string, currentView?: string | null): NavigationResolution | null
```
- **Calls**: `first`, `includes`, `toLowerCase`, `trim`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Canonical ALEX System Guide & Section-by-Section Navigation Map.
   2 | // Single source of truth shared across frontend (App, AlexPanel) and backend
   3 | // (providers, liveGateway, server) so ALEX knows every page, section, control,
   4 | // endpoint, and tour stop without drift.
   5 | 
   6 | export type SystemViewId =
   7 |   | "overview"
   8 |   | "map"
   9 |   | "earth"
  10 |   | "scenarios"
  11 |   | "tactical"
  12 |   | "optimisation"
  13 |   | "datasets"
  14 |   | "predictions"
  15 |   | "runs"
  16 |   | "comparisons"
  17 |   | "agents"
  18 |   | "adaption"
  19 |   | "providers"
  20 |   | "admin";
  21 | 
  22 | export interface SystemSectionSpec {
  23 |   sectionId: string;
  24 |   title: string;
  25 |   headingMatch: string;
  26 |   summary: string;
  27 |   keywords: string[];
  28 | }
  29 | 
  30 | export interface SystemViewSpec {
  31 |   viewId: SystemViewId;
  32 |   label: string;
  33 |   group: "Operations" | "Science & Data" | "Intelligence & System";
  34 |   purpose: string;
  35 |   aliases: string[];
  36 |   endpoints: string[];
  37 |   sections: SystemSectionSpec[];
  38 | }
  39 | 
  40 | export const SYSTEM_VIEWS: SystemViewSpec[] = [
  41 |   {
  42 |     viewId: "overview",
  43 |     label: "Overview",
  44 |     group: "Operations",
  45 |     purpose: "Executive mission KPIs, real-world provenance banner, impact & A/B/C charts, live domain event stream, and mission lifecycle log.",
  46 |     aliases: ["overview", "home", "dashboard", "summary", "executive"],
  47 |     endpoints: ["/v1/system/status", "/v1/events", "/v1/missions", "/v1/comparisons"],
  48 |     sections: [
  49 |       {
  50 |         sectionId: "overview-header",
  51 |         title: "Mission Overview Header",
  52 |         headingMatch: "Mission Overview",
  53 |         summary: "Active run ID, dataset readiness, live/offline mode, and quick launch buttons for Earth Intel, Scenarios, and Command Map.",
  54 |         keywords: ["header", "kpi", "readiness", "mission overview"],
  55 |       },
  56 |       {
  57 |         sectionId: "overview-area-chart",
  58 |         title: "Impacted Area & Active Burning Trend",
  59 |         headingMatch: "Impacted Area",
  60 |         summary: "Time-series chart tracking cumulative burned hectares and active burning cell count across 10-minute ticks.",
  61 |         keywords: ["area chart", "burning trend", "burned chart", "growth chart"],
  62 |       },
  63 |       {
  64 |         sectionId: "overview-compare-bar",
  65 |         title: "Strategy Comparison Bar",
  66 |         headingMatch: "Strategy Comparison",
  67 |         summary: "Side-by-side burned area bars for A: No Intervention, B: Greedy Basic, and C: Optimised L3.",
  68 |         keywords: ["strategy bar", "compare bar", "a/b/c overview"],
  69 |       },
  70 |       {
  71 |         sectionId: "overview-events",
  72 |         title: "Live Domain Event Feed",
  73 |         headingMatch: "Recent Domain Events",
  74 |         summary: "Real-time SSE event feed including dataset validations, simulation completions, and critical trigger.alert.fired events.",
  75 |         keywords: ["event feed", "domain events", "sse", "live events"],
  76 |       },
  77 |       {
  78 |         sectionId: "overview-missions",
  79 |         title: "Active Missions",
  80 |         headingMatch: "Missions",
  81 |         summary: "Mission state machine tracking seeded containment evaluations and auto-proposed CRITICAL trigger escalations.",
  82 |         keywords: ["missions", "mission state", "escalation mission"],
  83 |       },
  84 |     ],
  85 |   },
  86 |   {
  87 |     viewId: "map",
  88 |     label: "Command Map",
  89 |     group: "Operations",
  90 |     purpose: "Interactive real-world satellite map (free Esri/OSM/Topo/Dark + optional Google Maps), 2D tactical grid, 3D WebGL terrain, Live GPS, Simulate Here, NASA EONET markers, and cell inspector.",
  91 |     aliases: ["command map", "map", "terrain", "3d", "gps", "satellite map", "live location"],
  92 |     endpoints: [
  93 |       "/v1/runs/:runId/cells/:row/:col",
  94 |       "/v1/runs/:runId/step",
  95 |       "/v1/datasets/real/ingest",
  96 |       "/v1/datasets/nasa/summary",
  97 |       "/v1/missions/wind-shift/start",
  98 |     ],
  99 |     sections: [
 100 |       {
 101 |         sectionId: "map-header",
 102 |         title: "Command Map Controls",
 103 |         headingMatch: "Command Map",
 104 |         summary: "Switches between Real Map (Leaflet satellite/terrain/topo/street/dark or Google Maps), 2D Grid, and 3D Terrain.",
 105 |         keywords: ["map mode", "2d", "3d", "real map", "basemap", "satellite"],
 106 |       },
 107 |       {
 108 |         sectionId: "map-layers",
 109 |         title: "Base Layer & Overlay Toggles",
 110 |         headingMatch: "Base Layer",
 111 |         summary: "Controls elevation, slope, fuel, moisture, risk, fire state, suppression, roads, water, assets, units, routes, and wind vector.",
 112 |         keywords: ["base layer", "overlays", "layers", "wind vector", "roads overlay"],
 113 |       },
 114 |       {
 115 |         sectionId: "map-playback",
 116 |         title: "Simulation Playback & Live GPS",
 117 |         headingMatch: "Playback",
 118 |         summary: "Step or play through 10-minute ticks, enable Live GPS tracking, toggle NASA EONET open wildfires, or click Simulate Here.",
 119 |         keywords: ["playback", "timeline", "gps", "live location", "eonet", "simulate here"],
 120 |       },
 121 |       {
 122 |         sectionId: "map-inspector",
 123 |         title: "Cell Inspector Panel",
 124 |         headingMatch: "Cell Inspector",
 125 |         summary: "Click any grid cell to inspect real elevation, slope, aspect, fuel class, moisture, fire state, intensity, arrival ETA, and provenance.",
 126 |         keywords: ["cell inspector", "inspect cell", "cell detail", "elevation cell"],
 127 |       },
 128 |     ],
 129 |   },
 130 |   {
 131 |     viewId: "earth",
 132 |     label: "Earth Intel",
 133 |     group: "Operations",
 134 |     purpose: "Satellite connectors (NASA FIRMS/Open API/EONET/POWER, GEE, Sentinel-2 dNBR, Gemini Live), dNBR severity, clear ingress/egress corridors, LCES, ICS callout order, and the 8-trigger Proactive Fire Behaviour engine.",
 135 |     aliases: ["earth intel", "earth", "dispatch", "corridors", "dnbr", "frp", "lces", "callout", "triggers", "proactive", "alerts", "behaviour", "behavior"],
 136 |     endpoints: [
 137 |       "/v1/earth-intel/:runId",
 138 |       "/v1/proactive/config",
 139 |       "/v1/proactive/intel/:runId",
 140 |       "/v1/proactive/evaluate",
 141 |       "/v1/proactive/dispatch",
 142 |     ],
 143 |     sections: [
 144 |       {
 145 |         sectionId: "earth-header",
 146 |         title: "Earth Intelligence & Autonomous Dispatch",
 147 |         headingMatch: "Earth Intel",
 148 |         summary: "Top controls for Auto-Dispatch, tick selector, Real/Grid toggle, and manual ICS dispatch brief generation.",
 149 |         keywords: ["earth header", "auto dispatch", "autonomous dispatch"],
 150 |       },
 151 |       {
 152 |         sectionId: "earth-dnbr",
 153 |         title: "dNBR Burn Severity & Energy",
 154 |         headingMatch: "dNBR",
 155 |         summary: "USGS Key & Benson burn severity breakdown (Low/Mod-Low/Mod-High/High) alongside Byram flame length, FRP, and Butler-Cohen SSD.",
 156 |         keywords: ["dnbr", "burn severity", "byram", "flame length", "frp", "ssd"],
 157 |       },
 158 |       {
 159 |         sectionId: "earth-corridors",
 160 |         title: "Clear Corridors & LCES Safety",
 161 |         headingMatch: "Clear Access Corridors",
 162 |         summary: "Primary, backup, and evacuation A* routes avoiding active fire and steep traps, plus LCES (Lookouts, Comms, Escape, Safety Zone).",
 163 |         keywords: ["corridors", "clear route", "safe route", "lces", "escape route", "safety zone"],
 164 |       },
 165 |       {
 166 |         sectionId: "earth-callout",
 167 |         title: "ICS Autonomous Callout Order",
 168 |         headingMatch: "ICS Autonomous Callout Order",
 169 |         summary: "Structured initial dispatch order text with voice broadcast and copy buttons.",
 170 |         keywords: ["callout", "ics", "dispatch order", "broadcast"],
 171 |       },
 172 |       {
 173 |         sectionId: "earth-triggers",
 174 |         title: "Proactive Fire Behaviour & 8 Autonomous Triggers",
 175 |         headingMatch: "Proactive Fire Behaviour",
 176 |         summary: "Composite Threat Score (0–100), Van Wagner crown regime, Albini spotting distance, FWI proxy, line-production balance, trend, live weather shift, 8 triggers, and editable Trigger Policy sliders.",
 177 |         keywords: ["triggers", "proactive", "threat score", "crown", "spotting", "fwi", "policy", "watch out", "wind shift", "line balance"],
 178 |       },
 179 |       {
 180 |         sectionId: "earth-connectors",
 181 |         title: "Earth Intelligence & Voice Connectors",
 182 |         headingMatch: "Earth Intelligence & Voice Connectors",
 183 |         summary: "Live configuration status of Google Earth Engine, NASA FIRMS VIIRS, NASA Open API, NASA EONET+POWER, Sentinel-2 dNBR, and Gemini Live.",
 184 |         keywords: ["connectors", "firms", "earth engine", "sentinel", "nasa connector"],
 185 |       },
 186 |       {
 187 |         sectionId: "earth-clusters",
 188 |         title: "Detected Active Fire Clusters",
 189 |         headingMatch: "Detected Active Fire Clusters",
 190 |         summary: "Spatially grouped burning clusters with centroids, cell counts, FRP (MW), and density ratings.",
 191 |         keywords: ["clusters", "fire clusters", "density rating"],
 192 |       },
 193 |     ],
 194 |   },
 195 |   {
 196 |     viewId: "scenarios",
 197 |     label: "Scenarios",
 198 |     group: "Operations",
 199 |     purpose: "Configure ignition cells, weather profiles, fuel moisture, strategy (L0–L3), random seed, and launch single runs or fair A/B/C comparisons.",
 200 |     aliases: ["scenarios", "scenario builder", "new scenario", "presets", "launch run"],
 201 |     endpoints: ["/v1/scenarios", "/v1/scenarios/compare", "/v1/runs"],
 202 |     sections: [
 203 |       {
 204 |         sectionId: "scenarios-builder",
 205 |         title: "Scenario Builder Form",
 206 |         headingMatch: "Scenario Builder",
 207 |         summary: "Set presets, ignition row/col, duration, wind speed/direction, temperature, RH, moisture multiplier, reserve units, and dispatch strategy.",
 208 |         keywords: ["builder", "create scenario", "weather config", "ignition config"],
 209 |       },
 210 |       {
 211 |         sectionId: "scenarios-list",
 212 |         title: "Saved Scenarios",
 213 |         headingMatch: "Saved Scenarios",
 214 |         summary: "List of immutable hashed scenario configurations across real and uploaded datasets.",
 215 |         keywords: ["saved scenarios", "scenario list", "config hash"],
 216 |       },
 217 |     ],
 218 |   },
 219 |   {
 220 |     viewId: "tactical",
 221 |     label: "Tactical",
 222 |     group: "Operations",
 223 |     purpose: "Unit fleet positions, capacity utilization, movement profiles, assignment rationale, and dispatch timelines.",
 224 |     aliases: ["tactical", "units", "fleet", "assignments", "crew", "engines"],
 225 |     endpoints: ["/v1/runs/:runId"],
 226 |     sections: [
 227 |       {
 228 |         sectionId: "tactical-fleet",
 229 |         title: "Unit Fleet Status",
 230 |         headingMatch: "Unit Fleet Status",
 231 |         summary: "Live state (IDLE/ASSIGNED/MOVING/SUPPRESSING/COOLDOWN), remaining capacity, crew size, and distance travelled per unit.",
 232 |         keywords: ["fleet", "unit status", "units", "engines"],
 233 |       },
 234 |       {
 235 |         sectionId: "tactical-capacity",
 236 |         title: "Resource Capacity",
 237 |         headingMatch: "Resource Capacity",
 238 |         summary: "Chart comparing remaining vs consumed suppression capacity across all deployed units.",
 239 |         keywords: ["capacity", "resource chart"],
 240 |       },
 241 |     ],
 242 |   },
 243 |   {
 244 |     viewId: "optimisation",
 245 |     label: "Optimisation",
 246 |     group: "Operations",
 247 |     purpose: "Objective weights (wA, wT, wR, wD, wV) and L0–L3 solver maturity ladder comparing reactive vs globally optimised assignment.",
 248 |     aliases: ["optimisation", "optimization", "weights", "solver", "objective", "ladder"],
 249 |     endpoints: ["/v1/scenarios/compare"],
 250 |     sections: [
 251 |       {
 252 |         sectionId: "optimisation-ladder",
 253 |         title: "Optimisation Maturity Ladder",
 254 |         headingMatch: "Optimisation Maturity Ladder",
 255 |         summary: "Explains L0 No Intervention, L1 Greedy Nearest, L2 Priority-Weighted, and L3 Global Optimised Assignment with reserves.",
 256 |         keywords: ["ladder", "l0", "l1", "l2", "l3", "maturity"],
 257 |       },
 258 |     ],
 259 |   },
 260 |   {
 261 |     viewId: "datasets",
 262 |     label: "Data Engine",
 263 |     group: "Science & Data",
 264 |     purpose: "Dataset selector, SHA-256 manifest verification, real-location ingestion (DEM+OSM+Open-Meteo), NASA live feeds, UCI benchmarks, Fireline catalog, unknown-data ML identifier (<1 ms), dual cleaner (Antigravity CLI + built-in Local ML Cleaner with layer routing), and layer audit.",
 265 |     aliases: ["datasets", "data engine", "data", "cleaner", "unknown data", "antigravity", "local ml cleaner", "nasa feeds", "catalog", "benchmarks", "real location"],
 266 |     endpoints: [
 267 |       "/v1/datasets",
 268 |       "/v1/datasets/inspect",
 269 |       "/v1/datasets/antigravity/status",
 270 |       "/v1/datasets/antigravity/clean",
 271 |       "/v1/datasets/cleaned",
 272 |       "/v1/datasets/real/ingest",
 273 |       "/v1/datasets/nasa/summary",
 274 |       "/v1/datasets/nasa/sync",
 275 |       "/v1/datasets/benchmarks",
 276 |       "/v1/datasets/catalog",
 277 |     ],
 278 |     sections: [
 279 |       {
 280 |         sectionId: "datasets-header",
 281 |         title: "Dataset Intelligence & Switcher",
 282 |         headingMatch: "Dataset Intelligence",
 283 |         summary: "Active dataset selector (NILGIRIS, Bandipur, NDWS chips, NASA POWER, cleaned uploads), SHA-256 manifest check, and file upload.",
 284 |         keywords: ["dataset switcher", "manifest", "sha256", "upload"],
 285 |       },
 286 |       {
 287 |         sectionId: "datasets-inspection",
 288 |         title: "Inspection Report",
 289 |         headingMatch: "Inspection Report",
 290 |         summary: "Heuristic format, row count, duplicate, missingness, CRS, and readiness estimate for the uploaded file.",
 291 |         keywords: ["inspection report", "inspect file", "duplicates", "missing values"],
 292 |       },
 293 |       {
 294 |         sectionId: "datasets-cleaner",
 295 |         title: "Unknown Data Analyser & Dual Cleaner",
 296 |         headingMatch: "Antigravity CLI",
 297 |         summary: "Instant <1 ms ML schema identifier + dual cleaner (device Antigravity CLI with built-in local ML cleaner fallback) with sorting, normalization, routing decisions, preview, download, and persisted cleaned history.",
 298 |         keywords: ["cleaner", "unknown data", "antigravity", "local ml cleaner", "routing", "cleaned datasets"],
 299 |       },
 300 |       {
 301 |         sectionId: "datasets-real-ingest",
 302 |         title: "Ingest Real Location (DEM + OSM + Open-Meteo)",
 303 |         headingMatch: "Ingest Real Location",
 304 |         summary: "Builds a real 64×64 dataset anywhere on Earth from AWS Terrarium DEM, OpenStreetMap v0.6, and Open-Meteo hourly weather, then auto-runs A/B/C comparison.",
 305 |         keywords: ["real location", "ingest real", "terrarium", "osm", "open-meteo", "presets"],
 306 |       },
 307 |       {
 308 |         sectionId: "datasets-nasa",
 309 |         title: "NASA Live Feeds & Key Status",
 310 |         headingMatch: "NASA Live Feeds",
 311 |         summary: "Displays live NASA EONET wildfire count, NASA LaRC POWER Ooty hourly/daily slices, FIRMS/NASA key flags, and Sync button.",
 312 |         keywords: ["nasa", "eonet", "power", "sync nasa", "firms key"],
 313 |       },
 314 |       {
 315 |         sectionId: "datasets-benchmarks",
 316 |         title: "Real Historical Wildfire Benchmarks",
 317 |         headingMatch: "Real Historical Wildfire Benchmarks",
 318 |         summary: "Local UCI Forest Fires (517 rows) and UCI Algerian Forest Fires (244 rows) summary table.",
 319 |         keywords: ["benchmarks", "uci", "montesinho", "algerian"],
 320 |       },
 321 |       {
 322 |         sectionId: "datasets-catalog",
 323 |         title: "Imported Fireline Catalog",
 324 |         headingMatch: "Imported Fireline Catalog",
 325 |         summary: "Metadata catalog imported from fireline_catalog.db (12 sources, 32 asset references, canonical grid spec).",
 326 |         keywords: ["catalog", "sqlite", "inventory"],
 327 |       },
 328 |       {
 329 |         sectionId: "datasets-layers",
 330 |         title: "Layer Bundle Provenance & Quality Audit",
 331 |         headingMatch: "Layer Bundle Provenance",
 332 |         summary: "Per-layer stats across all 4,096 cells: source class, resampling method, min/max range, missing/invalid counts, and checksum.",
 333 |         keywords: ["layer bundle", "layer stats", "provenance", "checksum"],
 334 |       },
 335 |     ],
 336 |   },
 337 |   {
 338 |     viewId: "predictions",
 339 |     label: "Predictions",
 340 |     group: "Science & Data",
 341 |     purpose: "Supervised ML lab (NDWS 18-feature MLP 18→32→1 vs L2 LogReg vs Persistence, 95% CIs, feature importances, slice errors, Unknown-Data 8-class ML Identifier, UCI benchmarks), live 4,096-cell spread inference, risk histogram, and Gemini Analyst.",
 342 |     aliases: ["predictions", "ml", "ml lab", "models", "ndws", "roc", "pr-auc", "analyst", "feature importance"],
 343 |     endpoints: ["/v1/ml/status", "/v1/ml/predict-spread", "/v1/ml/identify", "/v1/alex/analyst"],
 344 |     sections: [
 345 |       {
 346 |         sectionId: "predictions-live-ml",
 347 |         title: "Live ML Next-Day Spread Inference",
 348 |         headingMatch: "Live ML Next-Day Spread Inference",
 349 |         summary: "Scores all 4,096 cells using the trained MLP 18→32→1 or LogReg L2 model with live scenario weather and Bayes prior-shift calibration.",
 350 |         keywords: ["live ml", "spread inference", "mlp", "logreg", "score cells"],
 351 |       },
 352 |       {
 353 |         sectionId: "predictions-benchmark",
 354 |         title: "Held-Out Test Benchmark (NDWS)",
 355 |         headingMatch: "Held-Out Test Benchmark",
 356 |         summary: "Strict leakage-free NDWS test comparison (PR-AUC, ROC-AUC, F1, P/R, Brier, 95% bootstrap CI, slice error breakdown).",
 357 |         keywords: ["benchmark", "pr-auc", "roc-auc", "brier", "confidence interval", "slices"],
 358 |       },
 359 |       {
 360 |         sectionId: "predictions-features",
 361 |         title: "Standardized Feature Importances",
 362 |         headingMatch: "Standardized Feature Importances",
 363 |         summary: "Top standardized Logistic Regression β weights (e.g. neighbor5_fire_frac, tmmx, sph, erc, log_population).",
 364 |         keywords: ["feature importance", "weights", "drivers", "beta"],
 365 |       },
 366 |       {
 367 |         sectionId: "predictions-unknown-id",
 368 |         title: "Unknown Dataset ML Identifier",
 369 |         headingMatch: "Unknown Dataset ML Identifier",
 370 |         summary: "8-class TF-IDF Multinomial Softmax schema identifier metrics, per-class F1, and OOD confidence threshold.",
 371 |         keywords: ["unknown identifier", "schema classifier", "macro f1", "ood"],
 372 |       },
 373 |       {
 374 |         sectionId: "predictions-uci",
 375 |         title: "UCI Historical Wildfire Benchmarks",
 376 |         headingMatch: "UCI Historical Wildfire Benchmarks",
 377 |         summary: "Algerian ignition classifier and Montesinho burned-area Ridge regression metrics.",
 378 |         keywords: ["uci benchmarks", "algerian model", "montesinho model", "ridge"],
 379 |       },
 380 |       {
 381 |         sectionId: "predictions-histogram",
 382 |         title: "Spatial Ignition-Risk Distribution",
 383 |         headingMatch: "Spatial Ignition-Risk Distribution",
 384 |         summary: "Histogram of deterministic ignition-risk scores across all 4,096 grid cells.",
 385 |         keywords: ["histogram", "risk distribution"],
 386 |       },
 387 |       {
 388 |         sectionId: "predictions-analyst",
 389 |         title: "Fireline Analyst (Schema-Constrained Gemini)",
 390 |         headingMatch: "Fireline Analyst",
 391 |         summary: "Evidence-grounded explanation endpoint powered by server-side Gemini Interactions API with deterministic offline fallback.",
 392 |         keywords: ["analyst", "gemini analyst", "explanation"],
 393 |       },
 394 |     ],
 395 |   },
 396 |   {
 397 |     viewId: "runs",
 398 |     label: "Runs",
 399 |     group: "Science & Data",
 400 |     purpose: "Historical ledger of all completed and interactive simulation runs with strategy, burned area, peak intensity, and click-to-inspect.",
 401 |     aliases: ["runs", "simulation runs", "run history", "ledger"],
 402 |     endpoints: ["/v1/runs", "/v1/runs/:runId", "/v1/runs/:runId/metrics"],
 403 |     sections: [
 404 |       {
 405 |         sectionId: "runs-table",
 406 |         title: "Simulation Runs Table",
 407 |         headingMatch: "Simulation Runs",
 408 |         summary: "Browse every simulation run across REAL-NILGIRIS-2026, Bandipur, NDWS chips, and custom scenarios.",
 409 |         keywords: ["runs table", "run list", "select run"],
 410 |       },
 411 |     ],
 412 |   },
 413 |   {
 414 |     viewId: "comparisons",
 415 |     label: "Comparisons",
 416 |     group: "Science & Data",
 417 |     purpose: "Fair identically seeded A/B/C scenario comparisons (No Intervention vs Greedy Nearest vs Optimised L3) with burn-reduction percentages.",
 418 |     aliases: ["comparisons", "compare", "a/b/c", "fair comparison", "burn reduction"],
 419 |     endpoints: ["/v1/comparisons", "/v1/scenarios/compare"],
 420 |     sections: [
 421 |       {
 422 |         sectionId: "comparisons-header",
 423 |         title: "Fair A/B/C Comparison Summary",
 424 |         headingMatch: "Comparison",
 425 |         summary: "Identical-seed comparison deltas showing how much burned area and exposure L2/L3 containment saved.",
 426 |         keywords: ["comparison summary", "savings", "reduction"],
 427 |       },
 428 |     ],
 429 |   },
 430 |   {
 431 |     viewId: "agents",
 432 |     label: "Agent Intel",
 433 |     group: "Intelligence & System",
 434 |     purpose: "Live log of cognitive worker tasks (Data Intelligence, Fire Behaviour Analyst, Tactical Planning, Evaluation) and mission state history.",
 435 |     aliases: ["agent intel", "agents", "worker tasks", "cognitive workers", "mission log"],
 436 |     endpoints: ["/v1/agents/tasks", "/v1/missions"],
 437 |     sections: [
 438 |       {
 439 |         sectionId: "agents-tasks",
 440 |         title: "Cognitive Worker Tasks",
 441 |         headingMatch: "Agent Intelligence",
 442 |         summary: "Every executed task across local deterministic engine, Antigravity CLI, Local ML Cleaner, trigger engine, and Gemini.",
 443 |         keywords: ["agent tasks", "worker log", "latency"],
 444 |       },
 445 |     ],
 446 |   },
 447 |   {
 448 |     viewId: "adaption",
 449 |     label: "Adaption Lab",
 450 |     group: "Intelligence & System",
 451 |     purpose: "Prepares event-level split JSONL datasets grounded in real simulation runs for Adaption AI SFT/DPO fine-tuning.",
 452 |     aliases: ["adaption", "adaption lab", "sft", "dpo", "jsonl", "fine-tuning"],
 453 |     endpoints: ["/v1/adaption/status", "/v1/adaption/datasets/prepare", "/v1/adaption/datasets/:datasetId/export"],
 454 |     sections: [
 455 |       {
 456 |         sectionId: "adaption-status",
 457 |         title: "Adaption Lab Status & JSONL Bundles",
 458 |         headingMatch: "Adaption Lab",
 459 |         summary: "Tracks ADAPTION_API_KEY readiness, 1,000-row SFT threshold, split breakdowns, checksums, and downloadable JSONL bundles.",
 460 |         keywords: ["sft bundles", "jsonl export", "adaption status"],
 461 |       },
 462 |     ],
 463 |   },
 464 |   {
 465 |     viewId: "providers",
 466 |     label: "Providers",
 467 |     group: "Intelligence & System",
 468 |     purpose: "Capability-based multi-provider AI router scoring Gemini, Gemini Live, Groq, OpenRouter, Adaption, Antigravity CLI, Local ML Cleaner, and deterministic engine.",
 469 |     aliases: ["providers", "provider router", "router", "telemetry", "api keys", "models status"],
 470 |     endpoints: ["/v1/providers", "/v1/live/status", "/v1/system/telemetry"],
 471 |     sections: [
 472 |       {
 473 |         sectionId: "providers-router",
 474 |         title: "Provider Router & Health Matrix",
 475 |         headingMatch: "Provider Router",
 476 |         summary: "Health, capabilities, configured flag, and weighted routing scores across all cloud and local providers (no secret values exposed).",
 477 |         keywords: ["provider health", "routing scores", "configured"],
 478 |       },
 479 |     ],
 480 |   },
 481 |   {
 482 |     viewId: "admin",
 483 |     label: "Administration",
 484 |     group: "Intelligence & System",
 485 |     purpose: "Offline mode toggle, daily budget guardrails, live immutable audit logs, and runtime governance.",
 486 |     aliases: ["admin", "administration", "governance", "audit", "audit logs", "offline mode", "budget"],
 487 |     endpoints: ["/v1/system/offline-mode", "/v1/system/audit", "/v1/system/telemetry"],
 488 |     sections: [
 489 |       {
 490 |         sectionId: "admin-governance",
 491 |         title: "Administration & Governance",
 492 |         headingMatch: "Administration & Governance",
 493 |         summary: "Toggle offline-only runtime, inspect daily USD budget cap vs spent, and audit every mutating action with role/tier/outcome.",
 494 |         keywords: ["audit log", "offline toggle", "budget cap", "governance"],
 495 |       },
 496 |     ],
 497 |   },
 498 | ];
 499 | 
 500 | export interface TourStep {
 501 |   index: number;
 502 |   viewId: SystemViewId;
 503 |   viewLabel: string;
 504 |   sectionId: string;
 505 |   sectionTitle: string;
 506 |   headingMatch: string;
 507 |   summary: string;
 508 | }
 509 | 
 510 | export const SYSTEM_TOUR_STEPS: TourStep[] = SYSTEM_VIEWS.flatMap((v) =>
 511 |   v.sections.map((s) => ({
 512 |     index: 0,
 513 |     viewId: v.viewId,
 514 |     viewLabel: v.label,
 515 |     sectionId: s.sectionId,
 516 |     sectionTitle: s.title,
 517 |     headingMatch: s.headingMatch,
 518 |     summary: s.summary,
 519 |   })),
 520 | ).map((step, idx) => ({ ...step, index: idx }));
 521 | 
 522 | export function getViewSpec(viewId?: string | null): SystemViewSpec | null {
 523 |   if (!viewId) return null;
 524 |   return SYSTEM_VIEWS.find((v) => v.viewId === viewId) ?? null;
 525 | }
 526 | 
 527 | export function getSectionSpec(
 528 |   viewId: string | null | undefined,
 529 |   sectionId: string | null | undefined,
 530 | ): SystemSectionSpec | null {
 531 |   const view = getViewSpec(viewId);
 532 |   if (!view || !sectionId) return null;
 533 |   return view.sections.find((s) => s.sectionId === sectionId) ?? null;
 534 | }
 535 | 
 536 | export interface NavigationResolution {
 537 |   view: SystemViewSpec;
 538 |   section: SystemSectionSpec | null;
 539 |   matchType: "section" | "view";
 540 | }
 541 | 
 542 | export function resolveNavigationTarget(query: string, currentView?: string | null): NavigationResolution | null {
 543 |   const lower = query.toLowerCase().trim();
 544 |   if (!lower) return null;
 545 | 
 546 |   // 1. Try exact section keyword match first (preferring current view on tie)
 547 |   let bestSec: { view: SystemViewSpec; section: SystemSectionSpec; score: number } | null = null;
 548 |   for (const view of SYSTEM_VIEWS) {
 549 |     for (const sec of view.sections) {
 550 |       let score = 0;
 551 |       if (lower.includes(sec.sectionId.toLowerCase())) score += 100;
 552 |       if (lower.includes(sec.title.toLowerCase())) score += 50;
 553 |       if (lower.includes(sec.headingMatch.toLowerCase())) score += 35;
 554 |       for (const kw of sec.keywords) {
 555 |         if (lower.includes(kw.toLowerCase())) {
 556 |           score += 12 + kw.length * 0.2;
 557 |         }
 558 |       }
 559 |       if (score > 0 && currentView === view.viewId) score += 4;
 560 |       if (score > 0 && (!bestSec || score > bestSec.score)) {
 561 |         bestSec = { view, section: sec, score };
 562 |       }
 563 |     }
 564 |   }
 565 |   if (bestSec && bestSec.score >= 12) {
 566 |     return { view: bestSec.view, section: bestSec.section, matchType: "section" };
 567 |   }
 568 | 
 569 |   // 2. Fall back to page/view alias match
 570 |   let bestView: { view: SystemViewSpec; score: number } | null = null;
 571 |   for (const view of SYSTEM_VIEWS) {
 572 |     let score = 0;
 573 |     if (lower.includes(view.viewId)) score += 20;
 574 |     if (lower.includes(view.label.toLowerCase())) score += 30;
 575 |     for (const alias of view.aliases) {
 576 |       if (lower.includes(alias.toLowerCase())) {
 577 |         score += 14 + alias.length * 0.25;
 578 |       }
 579 |     }
 580 |     if (score > 0 && (!bestView || score > bestView.score)) {
 581 |       bestView = { view, score };
 582 |     }
 583 |   }
 584 |   if (bestView) {
 585 |     return { view: bestView.view, section: bestView.view.sections[0] ?? null, matchType: "view" };
 586 |   }
 587 | 
 588 |   return null;
 589 | }
 590 | 
```
