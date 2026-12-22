# 20 — Operations, Science & Admin Views (12 Remaining Views)

Complete inventory of the remaining **12** view modules inside [`src/views/`](../src/views/) (`5,759` total LOC; `ProvidersAndAdminViews.tsx` hosts 3 view exports = 14 canonical `ViewId`s alongside the 2 mission views).

| View File | Export(s) | LOC | Atlas | Primary Focus |
|---|---|---:|---|---|
| [`OverviewView.tsx`](../src/views/OverviewView.tsx) | `OverviewView` | 372 | [`src__views__OverviewView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__OverviewView.tsx.md) | System dashboard, KPI cards, dataset/ML/mission shortcuts |
| [`CommandMapView.tsx`](../src/views/CommandMapView.tsx) | `CommandMapView` | 1,147 | [`src__views__CommandMapView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__CommandMapView.tsx.md) | Primary 2D/3D/CFD live simulation & brush command deck |
| [`EarthIntelView.tsx`](../src/views/EarthIntelView.tsx) | `EarthIntelView` | 1,200 | [`src__views__EarthIntelView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__EarthIntelView.tsx.md) | Global lat/lon real-geo ingestion (`RealGeoMap`), Terrarium DEM, OSM, FIRMS |
| [`ScenariosView.tsx`](../src/views/ScenariosView.tsx) | `ScenariosView` | 284 | [`src__views__ScenariosView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__ScenariosView.tsx.md) | Scenario builder, preset loader, ignition snap validation |
| [`DatasetsView.tsx`](../src/views/DatasetsView.tsx) | `DatasetsView` | 950 | [`src__views__DatasetsView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__DatasetsView.tsx.md) | Catalog browser, raw CSV inspector, local ML + CLI cleaner, NASA POWER sync |
| [`PredictionsView.tsx`](../src/views/PredictionsView.tsx) | `PredictionsView` | 409 | [`src__views__PredictionsView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__PredictionsView.tsx.md) | NDWS spread ML runner, unknown-dataset TF-IDF classifier, ROC/PR/feature charts |
| [`TacticalView.tsx`](../src/views/TacticalView.tsx) | `TacticalView` | 165 | [`src__views__TacticalView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__TacticalView.tsx.md) | Unit corridors, ICS callouts, safety zone & flame-length readouts |
| [`OptimisationView.tsx`](../src/views/OptimisationView.tsx) | `OptimisationView` | 127 | [`src__views__OptimisationView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__OptimisationView.tsx.md) | Multi-unit containment allocation, capacity/cooldown constraints |
| [`RunsView.tsx`](../src/views/RunsView.tsx) | `RunsView` | 126 | [`src__views__RunsView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__RunsView.tsx.md) | Run lifecycle manager (create/step/pause/resume/inspect) |
| [`ComparisonsView.tsx`](../src/views/ComparisonsView.tsx) | `ComparisonsView` | 305 | [`src__views__ComparisonsView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__ComparisonsView.tsx.md) | Fair seeded A/B/C policy comparison charts & deltas |
| [`AdaptionLabView.tsx`](../src/views/AdaptionLabView.tsx) | `AdaptionLabView` | 210 | [`src__views__AdaptionLabView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__AdaptionLabView.tsx.md) | Analyst SFT JSONL dataset preparation & export (`src/core/adaption.ts`) |
| [`ProvidersAndAdminViews.tsx`](../src/views/ProvidersAndAdminViews.tsx) | `AgentIntelView`, `ProvidersView`, `AdminView` | 464 | [`src__views__ProvidersAndAdminViews.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__ProvidersAndAdminViews.tsx.md) | Proactive triggers/tasks (`L16`), LLM providers/offline status (`L123`), audit/admin controls (`L317`) |

## 1. Key View-to-Engine Wiring

- **`CommandMapView.tsx`**: mounts `FirelineMap2D`, `FirelineTerrain3D` (with Navier-Stokes CFD fluid sheet toggle), and `WindControlPanel`; issues cell inspection requests to `GET /v1/runs/:runId/cells/:row/:col`.
- **`EarthIntelView.tsx`**: drives `POST /v1/datasets/real/ingest` (Terrarium PNG DEM + OSM vectors + Open-Meteo), displays live NASA FIRMS connector probes via `GET /v1/earth-intel/:runId`, and toggles Google Maps vs Leaflet in `RealGeoMap`.
- **`DatasetsView.tsx`**: executes `POST /v1/datasets/inspect`, `POST /v1/datasets/antigravity/clean`, `POST /v1/datasets/cleaned/:cleanedId/apply`, and `POST /v1/datasets/nasa/sync`.
- **`PredictionsView.tsx`**: surfaces `ndws_spread_models_v1.json`, `unknown_data_classifier_v1.json`, and `fwi_ignition_models_v1.json` through `GET /v1/ml/status`, `POST /v1/ml/predict-spread`, and `POST /v1/ml/identify`.
- **`OptimisationView.tsx`**: displays live `GET /v1/benchmarks/core` multi-seed KPI delta cards (`CORE-BLACKOUT-64X64`, `N=10` seeds, `360m`), Apache ECharts strategy benchmark & `(strategy × reserve)` Pareto scatter, `U1–U6` fleet constraints, one-click dataset switch, L4 Blackout `v4.1` barrier-free A\* summary, and CSV/JSON exports alongside objective weight sliders.
- **`ComparisonsView.tsx`**: guarantees apples-to-apples comparisons by dispatching identically seeded runs (`POST /v1/scenarios/compare`) and plotting burned area, asset loss, and suppression efficiency via `EChartBox`.
- **`ProvidersAndAdminViews.tsx`**:
  - `L16:AgentIntelView` — agent task queue + 8 proactive trigger evaluations + threshold policy editor.
  - `L123:ProvidersView` — configured LLM/tool connectors, budget gates, offline toggle.
  - `L317:AdminView` — audit trail, telemetry snapshot, system health probes.
