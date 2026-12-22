# ALEX × FIRELINE — Complete Technical Documentation Suite

Exhaustive, evidence-verified documentation covering the entire **ALEX × FIRELINE** platform and **THE BLACKOUT (`v1 → v4.1`)** offline wildfire intelligence stack (`73` TS/TSX/MJS files = `44,258` LOC, `6` Python scripts = `7,272` LOC, `src/index.css` = `523` LOC, `74` Express routes, `7` model artifacts, `63` tests).

## Narrative Volumes (`00` – `23`)

| # | Document | Coverage |
|---:|---|---|
| 00 | [`00_MASTER_INDEX_AND_CONTEXT_MAP.md`](./00_MASTER_INDEX_AND_CONTEXT_MAP.md) | System overview, repo map, module dependency graph |
| 01 | [`01_DATA_CONTRACTS_AND_SCHEMAS.md`](./01_DATA_CONTRACTS_AND_SCHEMAS.md) | Core TypeScript types, grid/CRS contracts, dataset schemas |
| 02 | [`02_PHYSICS_ENGINE_CORE.md`](./02_PHYSICS_ENGINE_CORE.md) | Directional spread, Rothermel/Byram/NWCG/USGS physics |
| 03 | [`03_ADVANCED_FIRE_PHYSICS_V2.md`](./03_ADVANCED_FIRE_PHYSICS_V2.md) | VPD, Simard EMC, Anderson ellipse, Van Wagner crown fire, spotting |
| 04 | [`04_NAVIER_STOKES_FLUID_CFD.md`](./04_NAVIER_STOKES_FLUID_CFD.md) | Stable Fluids 2D CFD solver, buoyancy, suppression mist |
| 05 | [`05_DISPATCH_AND_ADAPTIVE_REPLANNING.md`](./05_DISPATCH_AND_ADAPTIVE_REPLANNING.md) | A* routing, unit allocation, cooldowns, adaptive replanner |
| 06 | [`06_WIND_SHIFT_MISSION_ORCHESTRATOR.md`](./06_WIND_SHIFT_MISSION_ORCHESTRATOR.md) | Mission 01 orchestrator, forkable PRNG, disruptions, comparisons |
| 07 | [`07_BLACKOUT_DATASET_AND_EDA.md`](./07_BLACKOUT_DATASET_AND_EDA.md) | All 10 Blackout CSV schemas, deduped hygiene audit, wind shifts, Spike-and-Slab stats |
| 08 | [`08_BLACKOUT_ML_V1_TO_V4_LINE_BY_LINE.md`](./08_BLACKOUT_ML_V1_TO_V4_LINE_BY_LINE.md) | `train_blackout_{models,v2,v3,v4}.py`, full nested-CV/BSS/FSS/CRPS tables, containment |
| 09 | [`09_BLACKOUT_TS_INFERENCE_ENGINES.md`](./09_BLACKOUT_TS_INFERENCE_ENGINES.md) | Offline TS `blackoutEngine.ts` + `blackoutEngineV2.ts`, Py↔TS parity |
| 10 | [`10_UNIVERSAL_UNKNOWN_DATA_ADAPTER.md`](./10_UNIVERSAL_UNKNOWN_DATA_ADAPTER.md) | Schema-agnostic adapter, Jacobi spectral DS EM (50% rogue), PSI OOD, NDWS chips |
| 11 | [`11_PLATFORM_ML_AND_CLEANERS.md`](./11_PLATFORM_ML_AND_CLEANERS.md) | NDWS/Unknown-ID/FWI models, `mlEngine.ts`, 3-tier cleaners, SFT adaption |
| 12 | [`12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md`](./12_SCIENTIFIC_AUDIT_AND_BUG_POSTMORTEMS.md) | All 7 defects audited & fixed (`v1 → v4`), Bayes-irreducible error floor |
| 13 | [`13_MODEL_ARTIFACTS_AND_EXPORT_SCHEMAS.md`](./13_MODEL_ARTIFACTS_AND_EXPORT_SCHEMAS.md) | All 7 JSON artifacts, 12 output files, invariants, `CAL01` per-cutoff table |
| 14 | [`14_SERVER_AND_REST_API_SPEC.md`](./14_SERVER_AND_REST_API_SPEC.md) | Express server (`server.ts`), middleware, all 72 REST routes |
| 15 | [`15_STATE_STORE_AND_SERVICES.md`](./15_STATE_STORE_AND_SERVICES.md) | `store.ts`, `blackoutService.ts`, `nasaFeeds.ts`, `earthIntel.ts`, `realGeoIngest.ts` |
| 16 | [`16_ALEX_AGENT_LIVE_VOICE_AND_CONTROL.md`](./16_ALEX_AGENT_LIVE_VOICE_AND_CONTROL.md) | `providers.ts`, `liveGateway.ts`, `systemContext.ts`, `proactiveIntel.ts`, `alexControl.ts`, `systemGuide.ts`, `geminiLiveClient.ts` |
| 17 | [`17_APP_SHELL_API_CLIENT_AND_STYLES.md`](./17_APP_SHELL_API_CLIENT_AND_STYLES.md) | `main.tsx`, `App.tsx`, `api.ts`, `fireRasterDataUrl.ts`, `geoProjection.ts`, `index.css` |
| 18 | [`18_3D_TERRAIN_2D_MAP_AND_COMPONENTS.md`](./18_3D_TERRAIN_2D_MAP_AND_COMPONENTS.md) | All 8 components (`FirelineTerrain3D`, `RealGeoMap`, `AlexPanel`, `UnknownDatasetLabPanel`, etc.) |
| 19 | [`19_MISSION_VIEWS_BLACKOUT_AND_WIND_SHIFT.md`](./19_MISSION_VIEWS_BLACKOUT_AND_WIND_SHIFT.md) | `BlackoutMissionView` (12 layers, 5 tabs) & `WindShiftMissionView` |
| 20 | [`20_OPERATIONS_SCIENCE_AND_ADMIN_VIEWS.md`](./20_OPERATIONS_SCIENCE_AND_ADMIN_VIEWS.md) | All 12 remaining views covering the 14 canonical `ViewId`s |
| 21 | [`21_TEST_SUITE_LINE_BY_LINE.md`](./21_TEST_SUITE_LINE_BY_LINE.md) | All 12 test files (`60` tests) and post-Jacobi verification status |
| 22 | [`22_SECURITY_RELIABILITY_AND_RUNBOOK.md`](./22_SECURITY_RELIABILITY_AND_RUNBOOK.md) | Offline guarantees, zero-trust controls, exact build/retrain/verify commands |
| 23 | [`23_HACKATHON_TECHNICAL_DOSSIER.md`](./23_HACKATHON_TECHNICAL_DOSSIER.md) | Concise judge-ready scientific whitepaper & verified headline metrics |

## Exhaustive AST / Symbol & Line-by-Line Atlas (`24`)

- [`24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md) — **76** source/test/script files (`71` TS/TSX + `5` Python = `50,235` LOC) indexed function-by-function and line-range-by-line-range.
