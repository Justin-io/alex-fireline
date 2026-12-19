# ALEX × FIRELINE

Deterministic wildfire simulation, real-world geospatial ingestion, proactive threat intelligence, calibrated ML inference, dual unknown-data cleaning, and a full-system-aware voice/command supervisor (`ALEX`).

> Decision-support software only. Spread forecasts, derived thermal/FRP proxies, and ICS callout briefs are deterministic model outputs computed from ingested datasets — not live emergency dispatch.

---

## Architecture

```mermaid
flowchart LR
  UI["React 19 + Vite UI (14 views, 42 sections)"]
  API["Express REST API + SSE (/v1/*)"]
  WS["Gemini Live WS Gateway (/ws/gemini-live)"]
  SIM["Deterministic Simulation Core (64×64 @ 100 m)"]
  PRO["Proactive Intel (8 Triggers, Threat 0–100)"]
  ML["Zero-Dep TS ML Engine (storage/models/*.json)"]
  CLN["Dual Unknown-Data Cleaner (agy CLI + Local ML)"]
  GEO["Real Geo Ingest (Terrarium DEM + OSM + Open-Meteo)"]
  EXT["External Feeds (NASA EONET/POWER/FIRMS, Gemini, Groq, OpenRouter)"]

  UI <--> API
  UI <--> WS
  API --> SIM
  API --> PRO
  API --> ML
  API --> CLN
  API --> GEO
  API --> EXT
  WS --> SIM
  WS --> PRO
  WS --> ML
  WS --> CLN
```

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, TypeScript, ECharts 6, Three.js (3D terrain), Leaflet (keyless Esri/OSM/Topo/Street/Dark default + live GPS), optional Google Maps (`@vis.gl/react-google-maps`).
- **Backend:** Express 4, `ws` bidirectional Live gateway (`16 kHz` PCM in / `24 kHz` PCM out), Zod validation, SSE event stream (`/v1/events/stream`), `dotenv/config` loading `.env`.
- **State & Storage:** Pure TypeScript engine on a fixed `64×64` metric grid (`100 m` cells, `40.96 km²`, `EPSG:32643` default). Runtime state persists locally to `storage/fireline-state.json` (gitignored).

---

## Quick Start

**Prerequisites:** Node.js 20+, npm 9+ (Python 3 optional, only for retraining ML artifacts).

```bash
npm install --legacy-peer-deps
cp .env.example .env
# Populate needed keys in .env (server-side only; never commit .env)
npm run dev
```

- `--legacy-peer-deps` is required because `vite@8` lists an optional peer range for `esbuild` newer than the pinned `esbuild@^0.25.0`.
- Server listens on `http://localhost:3000` (REST API, SPA, and WebSocket `/ws/gemini-live`).

### Scripts

| Command | Action |
|---|---|
| `npm run dev` | Start Express + Vite dev server + Live WS gateway (`tsx server.ts`) |
| `npm start` | Same as `dev` |
| `npm test` | Run all unit/integration tests (`node:test` via `tsx`) |
| `npm run lint` | Strict type-check (`tsc --noEmit`) |
| `npm run build` | Production Vite build to `dist/` |
| `npm run preview` | Preview built frontend |
| `npm run clean` | Remove `dist` and `server.js` |

Current test suite covers `34` tests across:
- `src/core/engine.test.ts` — grid invariants, routing, ROS, fire state machine, A/B/C comparison, dispatch formulas
- `src/core/dataCleaner.test.ts` — sanitization, CSV parser, Zod schema, prompt escaping, immutable ingestion
- `src/core/realGeo.test.ts` — Terrarium PNG decoding, WGS84/grid roundtrip, burnable ignition snapping
- `src/core/proactiveIntel.test.ts` — all 8 triggers, wrap-around wind shifts, policy threshold flipping
- `src/core/mlEngine.test.ts` — model loading, unknown-data classification/OOD, 4,096-cell spread inference
- `src/core/systemGuide.test.ts` — 14 views / 42 tour steps, navigation resolution, secret-free system context
- `server/localMlCleaner.test.ts` — local ML cleaner parsing, dedup/sorting, FIRMS routing, OOD & partial-grid isolation

---

## Environment Variables

`server.ts` loads `.env` via `dotenv/config` (not `.env.local`). Keys stay strictly server-side except `VITE_GOOGLE_MAPS_API_KEY`.

| Variable | Purpose | Required |
|---|---|---|
| `GEMINI_API_KEY` | Gemini text/analyst (`gemini-helium`), `system_aware_gemini_qa`, and Live Voice (`gemini-4-live`) | Optional (offline deterministic fallback works without it) |
| `ALEX_LIVE_MODEL_ID` | Override Live Voice model ID (default `gemini-4-live`) | Optional |
| `ALEX_LIVE_REGION` | Region setting for Live API | Optional |
| `GROQ_API_KEY` | Groq provider health/routing | Optional |
| `OPENROUTER_API_KEY` | OpenRouter provider health/routing | Optional |
| `ADAPTION_API_KEY` | Adaption Lab credential status check (presence-only; live API client not wired) | Optional |
| `NASA_API_KEY` | NASA open API connector status | Optional |
| `NASA_FIRMS_MAP_KEY` | NASA FIRMS VIIRS NRT fire-hotspot CSV query | Optional |
| `GOOGLE_CLOUD_PROJECT` | GCP project identifier for Earth Engine config | Optional |
| `GOOGLE_CLOUD_LOCATION` | GCP location | Optional |
| `EARTH_ENGINE_ACCESS_TOKEN` | Google Earth Engine / Sentinel-2 dNBR connector | Optional |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional Google Maps basemap (default map uses free keyless Esri/OSM tiles) | Optional |
| `ANTIGRAVITY_CLI_PATH` | Override path to local `agy` binary (auto-detected otherwise) | Optional |
| `FIRELINE_DATA_ROOT` | Dataset root (default `storage/datasets`) | Optional |
| `FIRELINE_ARTIFACT_ROOT` | Artifact root (default `storage/artifacts`) | Optional |
| `ALEX_DAILY_BUDGET_USD` | Daily telemetry spend cap (default `10.00`) | Optional |
| `APP_URL` | Public origin URL when deployed | Optional |

---

## Workspace Views (14 Pages / 42 Sections)

Canonical definitions live in [src/core/systemGuide.ts](src/core/systemGuide.ts) and drive both the guided UI tour and ALEX DOM spotlighting.

| Group | View ID | Label | Key Sections |
|---|---|---|---|
| Operations | `overview` | Overview | Header KPIs, impacted area trend, A/B/C comparison bar, SSE events, missions |
| Operations | `map` | Command Map | Real satellite map / 2D grid / 3D terrain, layers, playback & GPS / EONET / Simulate Here, cell inspector |
| Operations | `earth` | Earth Intel | dNBR spec, clear road corridors, ICS callout, 8 proactive triggers & policy, connectors, fire clusters |
| Operations | `scenarios` | Scenarios | Scenario builder and saved scenario presets |
| Operations | `tactical` | Tactical | Fleet status and suppression capacity |
| Operations | `optimisation` | Optimisation | Objective weight ladder & fair comparison runner |
| Science & Data | `datasets` | Data Engine | Dataset inspection, dual unknown-data cleaner, real location ingest, NASA feeds, UCI benchmarks, Fireline catalog, layer provenance |
| Science & Data | `predictions` | Predictions | Live 4,096-cell ML inference, NDWS test benchmark, feature importances, unknown-data classifier, UCI metrics, risk histogram, Gemini analyst |
| Science & Data | `runs` | Runs | Full simulation run ledger |
| Science & Data | `comparisons` | Comparisons | Identically seeded A/B/C fair comparison deltas |
| Intelligence & System | `agents` | Agent Intel | Agent task history & escalated mission records |
| Intelligence & System | `adaption` | Adaption Lab | SFT/DPO readiness thresholds (`1,000` / `12,000`), JSONL bundle builder & export |
| Intelligence & System | `providers` | Providers | Weighted router matrix (`gemini`, `gemini-live`, `groq`, `openrouter`, `adaption`, `antigravity-cli`, `local-deterministic`) |
| Intelligence & System | `admin` | Administration | Offline-mode toggle, daily budget cap, audit log, telemetry |

---

## Core Subsystems

### 1. Real Geospatial Ingestion (`server/realGeoIngest.ts`)
Ingests any latitude/longitude on Earth into a `READY` `64×64` dataset:
- **Elevation / Slope / Aspect:** AWS Mapzen Terrarium z13 PNG tiles (pure-TS decoder)
- **Roads, Water & Assets:** OpenStreetMap v0.6 `map.json` (4 sub-tiles)
- **Weather:** Open-Meteo hourly telemetry
- **Ignition Safety:** `snapScenarioToDataset` moves ignitions off non-burnable cells onto contiguous burnable fuel

Committed real datasets under `storage/datasets/real/`:
- `REAL-NILGIRIS-2026.json` (`LIVE_INGESTED`)
- `REAL-1167-7663-Q2LF.json` (Bandipur Reserve, `LIVE_INGESTED`)
- `NDWS-REAL-EVAL-PEAK.json` & `NDWS-REAL-TEST-PEAK.json`

### 2. Deep Fire Behaviour & 8 Proactive Triggers (`src/core/proactiveIntel.ts`)
Computes composite Threat Score (`0–100`), Van Wagner crown-fire regime proxy, Albini spotting distance proxy, Canadian FWI proxy, line-production deficit, and weather-shift outlook across 8 configurable triggers:
- `TRG-BLOWUP-INTENSITY`
- `TRG-CONTAINMENT-GAP`
- `TRG-CORRIDOR-CLOSURE`
- `TRG-EVAC-WINDOW`
- `TRG-MULTI-CLUSTER-SPLIT`
- `TRG-SLOPE-CHUTE-TRAP`
- `TRG-SPOTTING-POTENTIAL`
- `TRG-WIND-SHIFT-FLANK`

Policy thresholds update live via `POST /v1/proactive/config`. `CRITICAL` escalations emit `trigger.alert.fired` over SSE and propose `MIS-*` missions.

### 3. Trained ML Models (`server/mlEngine.ts`, `storage/models/`)
Zero-dependency TypeScript inference directly from JSON artifacts trained by [scripts/train_ml_models.py](scripts/train_ml_models.py):

- **NDWS Next-Day Spread** (`ndws-spread-v1.0.0`, trained `2026-12-19T20:28:54Z`):
  - `1,459` train / `365` val chips; `600` held-out test chips (`350,000` masked pixels), Bayes prior-shift calibrated
  - Winner: **`mlp_2layer`** (`18→32→1`)
  - Persistence baseline: `thr=0.5`, `PR-AUC=0.0689`, `ROC-AUC=0.5836`, `F1=0.2188`, `Brier=0.01747`
  - Logistic L2: `thr=0.05`, `PR-AUC=0.1284`, `ROC-AUC=0.8321`, `F1=0.2654`, `Brier=0.01311`
  - MLP 2-layer: `thr=0.075`, `PR-AUC=0.1449` (95% CI `[0.1344, 0.1512]`), `ROC-AUC=0.7818` (95% CI `[0.7734, 0.7862]`), `F1=0.2669`, `Brier=0.01251`
- **Unknown-Data Schema Classifier** (`unknown-data-id-v1.0.0`, trained `2026-12-19T20:28:56Z`):
  - 8 classes: `WEATHER_SERIES`, `NDWS_RASTER_CHIP`, `WILDFIRE_EVENT_FEED`, `HISTORICAL_FWI_TABULAR`, `PROTECTED_ASSETS`, `WATER_POINTS`, `GRID_LAYER`, `SFT_DIALOGUE_JSONL`
  - Splits: `1,477` train / `315` val / `322` test, `oodConfidenceThreshold=0.42`
  - In-domain metrics: Naive Bayes test acc `1.0`, Softmax val/test acc `1.0`, Macro-F1 `1.0`
- **UCI FWI Benchmarks** (`fwi-benchmarks-v1.0.0`, trained `2026-12-19T20:28:56Z`):
  - Algerian ignition (`243` rows, majority baseline `0.5246`): `ROC-AUC=0.9925`, `PR-AUC=0.9936`, `F1=0.9143`, `Precision=0.8421`, `Recall=1.0`, `Brier=0.05599`
  - Montesinho burned area (`517` rows, target `log1p(burned_area_ha)`): Ridge `MAE=1.1377`, `RMSE=1.2894` (mean baseline `1.3121`), `R²=0.0261`

### 4. Dual Unknown-Data Cleaner (`server/antigravityCleaner.ts`, `server/localMlCleaner.ts`)
- Instant schema classification via `unknown-data-id-v1.0.0` before cleaning.
- Primary mode uses device-local Antigravity CLI (`agy`) when installed; automatic fallback uses the built-in zero-external-CLI `local-ml-cleaner` (`LOCAL_ML_MAX_INPUT_BYTES=500000`).
- Deduplicates, normalizes sentinels, sorts deterministically, routes safe schemas into copied dataset versions, and isolates out-of-distribution/partial payloads as metadata-only.

### 5. NASA Feeds & Historical Data (`server/nasaFeeds.ts`)
Committed under `storage/datasets/`:
- `live/nasa_eonet_wildfires_500.json`, `live/nasa_power_ooty_daily_2025.json`, `live/nasa_power_ooty_hourly_20250501_03.json`, `live/nasa_firms_india_viirs_nrt.csv`
- `live/uci_forest_fires/forestfires.csv`, `live/uci_algerian_fires/Algerian_forest_fires_dataset_UPDATE.csv`
- `imported/fireline_catalog.json` (+ `fireline/fireline_catalog.db` & `DATASET_INVENTORY.md`)
- `cleaned_ndws/cleaned/` metadata, analysis reports, manifests, and FireWatch SFT JSONL files (large `*.npz` chip archives excluded from git)

---

## ALEX Full-System Supervisor

ALEX operates in two modes inside [src/components/AlexPanel.tsx](src/components/AlexPanel.tsx), backed by [server/systemContext.ts](server/systemContext.ts) (secret-free runtime aggregator), [server/providers.ts](server/providers.ts), and [server/liveGateway.ts](server/liveGateway.ts):

- **Command mode (`POST /v1/alex/command`):** Deterministic local routing for guided section-by-section tours (`Start tour`, `next`, `prev`), screen awareness (`Where am I?`, `Explain this page`), direct section navigation (`Show trigger policy`, `Show feature importances`), full snapshots (`Full status`), and live `gemini-helium` Q&A grounded in `formatSystemContextForLlm(...)`.
- **Live 2-Way Voice (`WS /ws/gemini-live`):** Streaming audio + transcripts + mid-session `context` updates (`runId`, `datasetId`, `view`, `section`). Conversation interrupts never pause or cancel simulation runs.
- **UI Spotlighting:** Tool/command navigation switches views and smoothly scrolls + pulses `.alex-spotlight` on `[data-alex-section]` or matching headings (`h1`–`h4`).
- **Context Strip:** Displays active `VIEW`, `SEC`, and `TOUR #` step.

**13 Live Gateway Tools:**
`get_fireline_status`, `validate_fireline_dataset`, `analyze_dispatch_and_routes`, `inspect_fire_region`, `get_fire_unit_status`, `compare_fireline_scenarios`, `start_fireline_scenario`, `navigate_to_view_section`, `list_system_pages_and_sections`, `get_full_system_snapshot`, `evaluate_proactive_triggers`, `get_ml_and_cleaner_status`, `end_live_session`.

---

## API Reference

### System, Audit & Events
- `GET /health` · `GET /ready`
- `GET /v1/system/status` · `POST /v1/system/offline-mode`
- `GET /v1/system/audit` · `GET /v1/system/telemetry`
- `GET /v1/missions` · `GET /v1/agents/tasks`
- `GET /v1/events` · `GET /v1/events/stream` (SSE)

### Datasets, NASA Feeds & Cleaners
- `GET /v1/datasets` · `GET /v1/datasets/:datasetId` · `GET /v1/datasets/:datasetId/readiness` · `GET /v1/datasets/:datasetId/manifest`
- `POST /v1/datasets/inspect`
- `POST /v1/datasets/real/ingest`
- `GET /v1/datasets/catalog` · `GET /v1/datasets/benchmarks`
- `GET /v1/datasets/nasa/summary` · `POST /v1/datasets/nasa/sync`
- `GET /v1/datasets/antigravity/status` · `POST /v1/datasets/antigravity/clean`
- `GET /v1/datasets/cleaned` · `GET /v1/datasets/cleaned/:cleanedId/download` · `POST /v1/datasets/cleaned/:cleanedId/apply`

### ML Engine
- `GET /v1/ml/status`
- `POST /v1/ml/predict-spread`
- `POST /v1/ml/identify`

### Scenarios, Runs & Comparisons
- `GET /v1/scenarios` · `POST /v1/scenarios`
- `GET /v1/comparisons` · `POST /v1/scenarios/compare`
- `GET /v1/runs` · `POST /v1/runs` · `GET /v1/runs/:runId`
- `GET /v1/runs/:runId/metrics` · `GET /v1/runs/:runId/risk` · `GET /v1/runs/:runId/cells/:row/:col`

### Earth Intel, Proactive Triggers & Adaption
- `GET /v1/earth-intel/:runId`
- `GET /v1/proactive/config` · `POST /v1/proactive/config`
- `GET /v1/proactive/intel/:runId` · `POST /v1/proactive/evaluate` · `POST /v1/proactive/dispatch`
- `GET /v1/adaption/status` · `POST /v1/adaption/datasets/prepare` · `GET /v1/adaption/datasets/:datasetId/export`

### Providers, Live Gateway & ALEX
- `GET /v1/providers`
- `GET /v1/live/status` · `WS /ws/gemini-live`
- `GET /v1/alex/system-context`
- `POST /v1/alex/command`
- `POST /v1/alex/analyst`

---

## Repository Layout

```text
.
├── server.ts                  # Express entrypoint, REST/SSE routes, Vite middleware
├── server/
│   ├── antigravityCleaner.ts  # Local agy CLI runner & cleaner status
│   ├── earthIntel.ts          # Earth/NASA connector checks & dispatch integration
│   ├── liveGateway.ts         # /ws/gemini-live bidirectional gateway (13 tools)
│   ├── localMlCleaner.ts      # Built-in fallback unknown-data cleaner + router
│   ├── mlEngine.ts            # Zero-dep TS inference for JSON ML models
│   ├── nasaFeeds.ts           # NASA EONET / POWER / FIRMS local summary & sync
│   ├── providers.ts           # Provider router, ALEX command & Gemini analyst
│   ├── realGeoIngest.ts       # Terrarium DEM + OSM v0.6 + Open-Meteo ingest
│   ├── store.ts               # Authoritative in-memory/persisted runtime store
│   └── systemContext.ts       # Secret-free full-system context aggregator
├── scripts/
│   └── train_ml_models.py     # Trains & exports storage/models/*.json
├── src/
│   ├── App.tsx                # 14-view shell + ALEX spotlight navigation
│   ├── components/            # AlexPanel, RealGeoMap, FirelineMap2D, FirelineTerrain3D, EChartBox, ToggleSwitch
│   ├── core/                  # contracts, physics, routing, dispatch, proactiveIntel, dataCleaner, adaption, systemGuide, tests
│   ├── lib/                   # api client, geminiLiveClient, geoProjection, fireRasterDataUrl
│   └── views/                 # 14 workspace views
├── storage/
│   ├── models/                # Committed trained ML JSON artifacts (~72 KB)
│   └── datasets/              # Committed real/live/imported datasets & reports
├── .env.example               # Safe env template (no secrets)
└── .gitignore                 # Excludes .env*, .aistudio/, *.npz, fireline-state.json, storage/cleaned/
```

---

## Retraining ML Models

The committed JSON models in `storage/models/` run out of the box with no Python dependency. To retrain from scratch, place `ndws_eval_clean.npz` and `ndws_test_clean.npz` under `storage/datasets/cleaned_ndws/cleaned/` (excluded from git due to GitHub's 100 MB limit), then run:

```bash
python3 scripts/train_ml_models.py
npm test
```

---

## Known Limitations

- `EARTH_ENGINE_ACCESS_TOKEN` is unset by default, so Google Earth Engine / Sentinel-2 dNBR queries report `AWAITING_CREDENTIALS` rather than fabricating data.
- `ADAPTION_API_KEY` status currently checks environment presence only (`GET /v1/adaption/status`); remote AutoScientist API calls/credit checks are not wired.
- `unknown-data-id-v1.0.0` achieves `1.0` Macro-F1 on held-out in-domain splits; real-world unseen schemas rely on the OOD confidence gate (`0.42`) and cleaner validation.
- Fire spread, thermal/FRP proxies, spotting distance, and Canadian FWI values are deterministic physics/empirical proxies for planning and evaluation, not operational incident command telemetry.
