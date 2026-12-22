# 14 — Express Server & Full 74-Route REST API Specification

- Source: [`server.ts`](../server.ts) (`1,841` LOC)
- Atlas: [`server.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server.ts.md)
- Entry point: `npm run dev` / `npm start` (`tsx server.ts`), binding `0.0.0.0:${PORT}` with Vite middleware in dev or static `dist/` + SPA fallback (`GET *`) in production, plus WebSocket upgrade `/ws/gemini-live` via [`attachGeminiLiveGateway`](../server/liveGateway.ts#L1150).

## 1. Middleware, Payload & Hardening

| Line | Mechanism | Detail |
|---:|---|---|
| `L69` | `express.json({ limit: "8mb" })` | Bounded body size (supports base64/CSV unknown uploads up to 6M chars) |
| `L73–L79` | `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, iframe-safe `Content-Security-Policy` | Blocks MIME sniffing, referrer leakage, and restricts script/font/connect origins while supporting offline/Vite/Three/WS |
| `L1700–1786` | `zod` validation + filename sanitization | Strict enum checks (`CAL01\|BLIND01\|BLIND02`, cutoff `[18,30,42,54,66]`), path-safe sample/upload names |
| `L1790–1815` | `startServer()` | Serves `vite.middlewares` (dev) or `dist/` (prod); attaches `/ws/gemini-live` WS server |

> [!NOTE]
> **Security posture note**: Explicit iframe-safe `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, Zod validation, and JSON `404` for unknown `/v1/*` routes are active. Authentication and rate-limiting should be added at a reverse proxy before public internet exposure.

## 2. Complete Route Inventory (All 72 Routes)

### 2.1 Health & System (`6` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L79` | `GET /health` | Liveness probe |
| `L83` | `GET /ready` | Readiness probe |
| `L92` | `GET /v1/system/status` | Runtime mode, offline flag, store/provider summary |
| `L111` | `POST /v1/system/offline-mode` | Toggle strict offline execution mode |
| `L142` | `GET /v1/system/audit` | Structured audit log events |
| `L146` | `GET /v1/system/telemetry` | Runtime telemetry snapshot |

### 2.2 Wind-Shift Mission & Events (`13` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L154` | `GET /v1/missions` | List mission sessions |
| `L159` | `GET /v1/missions/wind-shift` | Active Wind-Shift mission status |
| `L163` | `POST /v1/missions/wind-shift/start` | Initialize deterministic mission session |
| `L264` | `GET /v1/missions/:missionId/state` | Live state snapshot |
| `L272` | `POST /v1/missions/:missionId/advance` | Step simulation forward |
| `L286` | `POST /v1/missions/:missionId/disrupt` | Inject mid-flight wind shift / secondary ignition / unit failure |
| `L332` | `POST /v1/missions/:missionId/replan` | Run adaptive multi-front replanner |
| `L340` | `POST /v1/missions/:missionId/environment` | Update live weather/environment overrides |
| `L362` | `GET /v1/missions/:missionId/evaluation` | Scorecard & invariant checks |
| `L370` | `GET /v1/missions/:missionId/comparison` | Forked-PRNG baseline vs adaptive comparison |
| `L379` | `GET /v1/agents/tasks` | Agent task queue state |
| `L384` | `GET /v1/events` | Event history |
| `L388` | `GET /v1/events/stream` | Server-Sent Events (SSE) live push stream |

### 2.3 Datasets, Cleaners & Real Geo (`15` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L409` | `GET /v1/datasets` | Registered datasets |
| `L423` | `GET /v1/datasets/antigravity/status` | Local CLI cleaner availability |
| `L431` | `GET /v1/datasets/cleaned` | Cleaned artifact registry |
| `L435` | `GET /v1/datasets/nasa/summary` | Cached NASA POWER/FIRMS summary |
| `L443` | `POST /v1/datasets/nasa/sync` | Sync live NASA feeds (online only) |
| `L505` | `GET /v1/datasets/benchmarks` | Real benchmark summary (NDWS / UCI) |
| `L509` | `POST /v1/datasets/real/ingest` | Terrarium PNG DEM + OSM + Open-Meteo ingest for any lat/lon |
| `L598` | `GET /v1/datasets/catalog` | Reads `storage/datasets/imported/fireline_catalog.json` |
| `L612` | `GET /v1/datasets/cleaned/:cleanedId/download` | Download cleaned artifact |
| `L631` | `POST /v1/datasets/cleaned/:cleanedId/apply` | Immutably apply cleaned artifact into dataset store |
| `L716` | `POST /v1/datasets/antigravity/clean` | Run deterministic local ML cleaner (+ optional CLI) |
| `L959` | `GET /v1/datasets/:datasetId` | Dataset details |
| `L968` | `GET /v1/datasets/:datasetId/readiness` | Readiness diagnostics |
| `L977` | `GET /v1/datasets/:datasetId/manifest` | Dataset SHA-256 manifest |
| `L992` | `POST /v1/datasets/inspect` | Raw CSV quality inspector |

### 2.4 Platform ML (`3` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L462` | `GET /v1/ml/status` | Loaded artifacts (`ndws_spread`, `unknown_data_id`, `fwi`) |
| `L466` | `POST /v1/ml/predict-spread` | 64×64 NDWS next-day spread inference |
| `L491` | `POST /v1/ml/identify` | TF-IDF softmax dataset type classifier + OOD flag |

### 2.5 Scenarios, Comparisons & Runs (`13` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L1018` | `GET /v1/scenarios` | List scenarios |
| `L1022` | `POST /v1/scenarios` | Create validated scenario |
| `L1085` | `GET /v1/comparisons` | List scenario comparisons |
| `L1089` | `POST /v1/scenarios/compare` | Execute fair seeded A/B/C comparison |
| `L1205` | `GET /v1/runs` | List simulation runs |
| `L1212` | `POST /v1/runs` | Start new simulation run |
| `L1269` | `GET /v1/runs/:runId` | Full run snapshot |
| `L1278` | `GET /v1/runs/:runId/metrics` | Run KPI time series |
| `L1287` | `GET /v1/runs/:runId/risk` | Spatial risk map |
| `L1305` | `POST /v1/runs/:runId/step` | Advance run step |
| `L1318` | `POST /v1/runs/:runId/pause` | Pause run |
| `L1327` | `POST /v1/runs/:runId/resume` | Resume run |
| `L1336` | `GET /v1/runs/:runId/cells/:row/:col` | Cell-level inspector (fuel, moisture, fire, CFD) |

### 2.6 Live Intel, Providers, Proactive & Adaption (`11` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L1385` | `GET /v1/live/status` | Gemini Live WebSocket readiness |
| `L1390` | `GET /v1/providers` | Configured LLM/tool provider descriptors |
| `L1402` | `GET /v1/earth-intel/:runId` | Earth connector statuses + live FIRMS bundle |
| `L1425` | `GET /v1/proactive/config` | Proactive trigger thresholds |
| `L1429` | `POST /v1/proactive/config` | Update proactive policy |
| `L1463` | `GET /v1/proactive/intel/:runId` | Evaluate 8 proactive triggers for run |
| `L1476` | `POST /v1/proactive/evaluate` | Evaluate proactive policy on demand |
| `L1501` | `POST /v1/proactive/dispatch` | Execute proactive dispatch recommendation |
| `L1575` | `GET /v1/adaption/status` | SFT adaption dataset summary |
| `L1602` | `POST /v1/adaption/datasets/prepare` | Generate SFT JSONL examples from runs |
| `L1620` | `GET /v1/adaption/datasets/:datasetId/export` | Download JSONL export |

### 2.7 ALEX Analyst & Control (`3` routes)
| Line | Method & Path | Purpose |
|---:|---|---|
| `L1633` | `POST /v1/alex/analyst` | Structured analyst report via provider ranking + budget gate |
| `L1664` | `GET /v1/alex/system-context` | Full non-secret system context JSON |
| `L1674` | `POST /v1/alex/command` | Natural-language command parser → typed `AlexControlAction[]` |

### 2.8 THE BLACKOUT Mission (`7` routes) + SPA Fallback (`1`)
| Line | Method & Path | Validation & Handler |
|---:|---|---|
| `L1700` | `GET /v1/blackout/status` | Calls `getBlackoutStatus()` (`503` if artifact missing) |
| `L1708` | `GET /v1/blackout/terrain` | Calls `getBlackoutTerrainGrids()` (`64×64` arrays) |
| `L1716` | `GET /v1/blackout/checkpoint` | Zod enum `CAL01\|BLIND01\|BLIND02` + cutoff `{18,30,42,54,66}` → `getBlackoutCheckpoint()` |
| `L1735` | `GET /v1/blackout/export/:scenario` | Zod enum → `res.download(csvPath, "<SCENARIO>_forecasts.csv")` |
| `L1749` | `GET /v1/blackout/unknown-samples` | Lists real unseen NDWS chips (`getRealNdwsSampleChips()`) |
| `L1757` | `POST /v1/blackout/run-sample/:name` | Safe basename lookup → `runUnknownSampleByName(safeName)` |
| `L1771` | `POST /v1/blackout/ingest-unknown` | Zod `{fileName: 1..160, content: 1..6_000_000}` → `ingestUnknownBlackoutDataset()` (`422` on parse error) |
| `L1794` | `GET /v1/benchmarks/core` | Serves `core_benchmark_report.json` (`CORE-BLACKOUT-64X64`, `N=10` seeds, `360m`, Pareto frontier, Wind-Shift) |
| `L1808` | `ALL /v1/*` | Structured JSON `404` guard preventing unknown API paths from returning SPA HTML |
| `L1825` | `GET *` | Production SPA fallback serving `dist/index.html` |

*(Count note: 74 matched `app.get/post/all` registrations in `server.ts`.)*
