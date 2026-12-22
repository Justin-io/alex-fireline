# 15 — Backend State Store & Domain Services

| File | LOC | Atlas | Role |
|---|---:|---|---|
| [`server/store.ts`](../server/store.ts) | 1,307 | [`server__store.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__store.ts.md) | Atomic persistent state store (datasets, scenarios, runs, comparisons, missions, audits, adaption) |
| [`server/blackoutService.ts`](../server/blackoutService.ts) | 360 | [`server__blackoutService.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__blackoutService.ts.md) | Offline BLACKOUT artifact loader (`v4→v3→v2`), cache, checkpoint runner, unknown-dataset bridge |
| [`server/nasaFeeds.ts`](../server/nasaFeeds.ts) | 237 | [`server__nasaFeeds.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__nasaFeeds.ts.md) | NASA POWER hourly weather ingestion + local offline cache |
| [`server/earthIntel.ts`](../server/earthIntel.ts) | 236 | [`server__earthIntel.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__earthIntel.ts.md) | Earth connector status probes + live NASA FIRMS hotspot fetcher |
| [`server/realGeoIngest.ts`](../server/realGeoIngest.ts) | 869 | [`server__realGeoIngest.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__realGeoIngest.ts.md) | Pure-TS PNG Terrarium DEM decoder, OSM vector rasterizer, Open-Meteo ingest |

## 1. `server/store.ts` (1,307 LOC)

Singleton export: [`L1307:store`](../server/store.ts#L1307) (`class FirelineStore` at `L130`).
- Persistence helpers:
  - `L82:ensureStorageDir` — creates runtime storage directories safely.
  - `L88:sha256Hex` — deterministic SHA-256 content digests for dataset manifests & audit integrity.
  - `L93:stripLegacyPersistedKeys`, `L108:scrubLegacyText`, `L115:isLegacyDemoAudit` — strips obsolete/demo keys on load so persisted JSON strictly reflects real runs.
  - `L126:makeId` — collision-safe prefixed entity IDs.
- Core responsibilities: manages datasets, scenarios, simulation runs (advance/pause/resume/step), fair seeded comparisons, Wind-Shift mission sessions, agent task queues, proactive config, audit log ring, and SSE subscribers.

## 2. `server/blackoutService.ts` (360 LOC)

Model preference cascade (lines `L35–37`):
1. `storage/models/blackout_models_v4.json` (**active default**)
2. `storage/models/blackout_models_v3.json`
3. `storage/models/blackout_models_v2.json`

Key exported functions:
- `L39:parseCsvRows` / `L54:splitCsvLine` — zero-dep RFC-4180-safe CSV loader.
- `L92:isSourceId` — strict type guard (`DRONE_A | DRONE_B | SAT_A | GROUND_A`).
- `L96:loadBlackoutData(force = false)` — memoized loader ingesting `terrain_clean.csv`, `weather_ref_clean.csv`, `resources.csv`, `checkpoints.csv`, `thermal_packets.csv`, `weather_packets.csv`, `calibration_truth.csv`, and active model JSON.
- `L232:getBlackoutStatus` — exposes model version, `auditFixesApplied`, nested-CV metrics, Murphy BSS, FSS, CRPS, Dawid-Skene benchmarks, OOD stress tests, scenario PSI checks, containment summary, and sensor sample counts.
- `L295:ingestUnknownBlackoutDataset(fileName, content)` — passes active `psiReference` into `analyzeUnknownWildfireDataset()` from [`universalBlackoutAdapter.ts`](../src/core/universalBlackoutAdapter.ts).
- `L305:getRealNdwsSampleChips` / `L311:runUnknownSampleByName` — serves and executes real unseen NDWS chips on disk.
- `L320:getBlackoutTerrainGrids` — packs `64×64` elevation, fuel density, moisture, land cover, and burnable mask.
- `L333:getBlackoutCheckpoint(scenarioId, cutoffStep)` — executes `runBlackoutV2CheckpointInference()` deterministically for the requested checkpoint (`available_step <= cutoffStep`).
- `L353:getBlackoutForecastCsvPath` — resolves validated download path for `CAL01`/`BLIND01`/`BLIND02` exports.
- `L358:clearBlackoutCache` — invalidates memoized artifact cache after retraining.

## 3. `server/nasaFeeds.ts` (237 LOC)

- `L34:ensureLiveDir`, `L40:atomicWrite` (temp file + rename to prevent corrupt partial caches).
- `L47:parsePowerHourlyToObservations` — maps NASA POWER hourly JSON into typed weather observations.
- `L90:loadNasaLocalSummary` — serves offline cached summary with zero network dependency.
- `L169:ensureNasaPowerDatasetInStore` — registers cached POWER data inside `FirelineStore`.
- `L199:syncNasaFeedsFromApi` — explicit online-triggered refresh (never called during offline core execution).

## 4. `server/earthIntel.ts` (236 LOC)

- `L63:isEnvSet` — checks API-key presence without exposing secret values.
- `L68:getEarthConnectorStatuses` — reports readiness for NASA FIRMS, Google Maps, Gemini, etc.
- `L147:fetchLiveFirmsHotspots` — fetches live satellite thermal detections (graceful offline fallback).
- `L201:buildEarthIntelBundle` — assembles run-correlated Earth intelligence payload for `GET /v1/earth-intel/:runId`.

## 5. `server/realGeoIngest.ts` (869 LOC)

Self-contained global geospatial ingestor — works for **any latitude/longitude on Earth**:
- **Zero-dep PNG Terrarium DEM decoder**: `L40:paethPredictor`, `L51:decodePng8Bit`, `L116:latLonToTileFloat`, `L124:sampleTerrariumElevation`, `L147:fetchRealTerrariumElevationGrid` (decodes RGB height `(R*256 + G + B/256) - 32768` directly in pure TS).
- **OSM Vector Rasterizer**: `L219:bresenhamLine`, `L246:pointInPolygon`, `L259:fillPolygon`, `L284:fetchOsmTileElements`, `L292:fetchRealOsmFeatures` (roads, rivers, water polygons, protected assets, fuel/barrier grids).
- **Open-Meteo Weather**: `L568:fetchRealOpenMeteoWeather`.
- **Disk Cache & Orchestrator**: `L640:ensureRealDir`, `L644:saveRealDatasetToDisk`, `L653:loadCachedRealDatasets`, `L670:ingestRealWorldDataset`, `L830:loadRealBenchmarksSummary`.
