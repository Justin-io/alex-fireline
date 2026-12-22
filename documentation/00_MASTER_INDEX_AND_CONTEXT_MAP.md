# 00 — Master Index, System Architecture & Project Context Map

**Project**: `ALEX × FIRELINE` — Deterministic Wildfire Simulation, Multi-Source Blackout Intelligence & Offline Decision-Support Console
**Repository Root**: `alex-x-fireline` (repo root)
**Codebase Scale**: **76 source/test/script files** (`43,431` TS/TSX LOC + `6,804` Python LOC = **`50,235` LOC** + `523` CSS LOC + `2,267` config/root doc lines), **72 Express HTTP routes**, **7 versioned JSON ML model artifacts** (`1.5 MB`), **60 automated unit/integration tests**.
**Line-by-Line Source Mirror**: [`./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md)

---

## 1. High-Level Architecture

```mermaid
flowchart TB
  subgraph OfflineData["Offline Datasets & Trained Artifacts (storage/)"]
    D1["Blackout PS1 CSVs\n(CAL01, BLIND01, BLIND02)"]
    D2["NDWS Real 64x64 Chips\n& NASA/UCI Live Feeds"]
    M1["blackout_models_v1..v4.json\n(477 KB active v4)"]
    M2["ndws_spread / unknown_data /\nfwi_ignition JSON models"]
  end

  subgraph CoreTS["Deterministic Offline Core (src/core/)"]
    C1["contracts.ts, rng.ts,\nrouting.ts, presets.ts"]
    C2["physics.ts, firePhysicsAdvanced.ts,\nfluidSolver.ts"]
    C3["dispatch.ts, adaptiveDispatch.ts,\nwindShiftMission.ts"]
    C4["blackoutEngine.ts (v1)\nblackoutEngineV2.ts (v2-v4)\nuniversalBlackoutAdapter.ts"]
    C5["dataCleaner.ts, adaption.ts,\nproactiveIntel.ts, alexControl.ts"]
  end

  subgraph Server["Node/Express Backend (server.ts + server/)"]
    S1["server.ts (72 REST routes + SSE)"]
    S2["store.ts (atomic JSON state)"]
    S3["blackoutService.ts (offline cached)"]
    S4["mlEngine.ts + localMlCleaner.ts\n+ antigravityCleaner.ts"]
    S5["providers.ts + liveGateway.ts (WS)\n+ systemContext.ts + earthIntel.ts"]
  end

  subgraph UI["React 19 + Vite 8 + ECharts 6 + Three.js UI (src/)"]
    U1["App.tsx (14 Views + 2 Missions)"]
    U2["BlackoutMissionView.tsx\n+ UnknownDatasetLabPanel.tsx"]
    U3["WindShiftMissionView.tsx\n+ FirelineTerrain3D.tsx (WebGL)"]
    U4["CommandMapView, EarthIntelView,\nDatasetsView, AlexPanel, etc."]
  end

  D1 --> S3
  D2 --> S4
  M1 --> S3
  M2 --> S4
  C1 --> C2 --> C3
  C1 --> C4
  C2 --> S2
  C3 --> S2
  C4 --> S3
  C5 --> S4
  S2 --> S1
  S3 --> S1
  S4 --> S1
  S5 --> S1
  S1 <--> U1
  U1 --> U2
  U1 --> U3
  U1 --> U4
```

## 2. Hard Operational Boundaries
- **Offline Core Guarantee**: Every simulation tick, A* route, Rothermel/Van Wagner physics step, Navier-Stokes fluid step, ML inference (`ndws`, `unknown_data`, `fwi`, `blackout v1–v4`), Dawid-Skene EM trust update, PSI OOD check, and containment optimization executes **100% locally in TypeScript** with zero Python runtime and zero cloud/LLM dependency.
- **Canonical Spatial Grid**: `64 × 64` = `4,096` cells at `100 m × 100 m` (`1 ha/cell`, `40.96 km²`), `10 min` simulation interval (`TICK_MINUTES = 10`).
- **Optional Cloud Layer**: Only `providers.ts` (Gemini/LLM text), `liveGateway.ts` (`/ws/gemini-live` voice), `nasaFeeds.ts` (optional live refresh), and `antigravityCleaner.ts` (optional external cleaner) touch external networks; all degrade gracefully offline.
- **Decision-Support Invariant**: An LLM (`ALEX`) never mutates fire state, cell probabilities, or unit coordinates directly.

## 3. Root Configuration & Build Pipeline
| File | LOC | Role & Key Locked Dependencies |
|---|---|---|
| [`package.json`](../package.json) | 47 | Scripts: `dev`/`start` (`tsx server.ts`), `build` (`vite build`), `lint` (`tsc --noEmit`), `test` (`tsx --test` across 12 test suites). Runtime deps: `react 19.0.1`, `vite 8.3.0`, `express 4.21.2`, `zod 4.6.7`, `three 0.187.0`, `echarts 6.1.0`, `leaflet 1.9.4`, `ws 8.23.4`, `@google/genai 2.4.0`. Dev: `typescript 7.0.2`, `tsx 4.21.0`, `esbuild 0.25.0`, `tailwindcss 4.3.3`. |
| [`tsconfig.json`](../tsconfig.json) | 28 | Strict TypeScript compiler configuration enforcing type safety across `src/`, `server/`, and `server.ts`. |
| [`vite.config.ts`](../vite.config.ts) | 50 | Vite 8 + React plugin + Tailwind v4 CSS integration; served in middleware mode during dev or static `dist/` in production. |
| [`index.html`](../index.html) | 24 | Single-page root mount with theme tokens and module entrypoint `src/main.tsx`. |
| [`metadata.json`](../metadata.json) | 6 | AI Studio app metadata descriptor. |
| [`README.md`](../README.md) | 294 | Top-level project overview and quickstart. |

## 4. Complete Documentation Map
- **00–01 Foundation**: [`00_MASTER_INDEX_AND_CONTEXT_MAP.md`](./00_MASTER_INDEX_AND_CONTEXT_MAP.md), [`01_DATA_CONTRACTS_AND_SCHEMAS.md`](./01_DATA_CONTRACTS_AND_SCHEMAS.md)
- **02–06 Physics & Missions**: [`02_PHYSICS_ENGINE_CORE.md`](./02_PHYSICS_ENGINE_CORE.md), [`03_ADVANCED_FIRE_PHYSICS_V2.md`](./03_ADVANCED_FIRE_PHYSICS_V2.md), [`04_NAVIER_STOKES_FLUID_CFD.md`](./04_NAVIER_STOKES_FLUID_CFD.md), [`05_DISPATCH_AND_ADAPTIVE_REPLANNING.md`](./05_DISPATCH_AND_ADAPTIVE_REPLANNING.md), [`06_WIND_SHIFT_MISSION_ORCHESTRATOR.md`](./06_WIND_SHIFT_MISSION_ORCHESTRATOR.md)
- **07–13 Blackout ML & Audits**: [`07_BLACKOUT_DATASET_AND_EDA.md`](./07_BLACKOUT_DATASET_AND_EDA.md), [`08_BLACKOUT_ML_V1_TO_V4_LINE_BY_LINE.md`](./08_BLACKOUT_ML_V1_TO_V4_LINE_BY_LINE.md), [`09_BLACKOUT_TS_INFERENCE_ENGINES.md`](./09_BLACKOUT_TS_INFERENCE_ENGINES.md), [`10_UNIVERSAL_UNKNOWN_DATA_ADAPTER.md`](./10_UNIVERSAL_UNKNOWN_DATA_ADAPTER.md), [`11_PLATFORM_ML_AND_CLEANERS.md`](./11_PLATFORM_ML_AND_CLEANERS.md), [`12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md`](./12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md), [`13_MODEL_ARTIFACTS_AND_EXPORT_SCHEMAS.md`](./13_MODEL_ARTIFACTS_AND_EXPORT_SCHEMAS.md)
- **14–16 Backend & ALEX**: [`14_SERVER_AND_REST_API_SPEC.md`](./14_SERVER_AND_REST_API_SPEC.md), [`15_STATE_STORE_AND_SERVICES.md`](./15_STATE_STORE_AND_SERVICES.md), [`16_ALEX_AGENT_LIVE_VOICE_AND_CONTROL.md`](./16_ALEX_AGENT_LIVE_VOICE_AND_CONTROL.md)
- **17–20 Frontend UI**: [`17_APP_SHELL_API_CLIENT_AND_STYLES.md`](./17_APP_SHELL_API_CLIENT_AND_STYLES.md), [`18_3D_TERRAIN_2D_MAP_AND_COMPONENTS.md`](./18_3D_TERRAIN_2D_MAP_AND_COMPONENTS.md), [`19_MISSION_VIEWS_BLACKOUT_AND_WIND_SHIFT.md`](./19_MISSION_VIEWS_BLACKOUT_AND_WIND_SHIFT.md), [`20_OPERATIONS_SCIENCE_AND_ADMIN_VIEWS.md`](./20_OPERATIONS_SCIENCE_AND_ADMIN_VIEWS.md)
- **21–23 QA & Dossier**: [`21_TEST_SUITE_LINE_BY_LINE.md`](./21_TEST_SUITE_LINE_BY_LINE.md), [`22_SECURITY_RELIABILITY_AND_RUNBOOK.md`](./22_SECURITY_RELIABILITY_AND_RUNBOOK.md), [`23_HACKATHON_TECHNICAL_DOSSIER.md`](./23_HACKATHON_TECHNICAL_DOSSIER.md)
- **24 Code Atlas**: [`24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md) (76 numbered per-file AST/symbol breakdowns)
