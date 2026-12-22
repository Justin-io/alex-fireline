# 22 — Security, Reliability, Deterministic Build & Operations Runbook

## 1. Offline-First & Zero-Trust Guarantees

| Control | Implementation | Verification |
|---|---|---|
| Core execution offline | `blackoutEngine.ts`, `blackoutEngineV2.ts`, `universalBlackoutAdapter.ts`, `blackoutService.ts`, `mlEngine.ts`, `localMlCleaner.ts` make **zero** outbound network calls | Runs with `offlineMode=true` or disconnected network |
| Strict causal gate | `available_step <= cutoff_step` enforced before packet aggregation | `blackoutEngine.test.ts L37` |
| Input validation | `zod ^4.6.7` schemas on `/v1/blackout/checkpoint`, `/export/:scenario`, `/ingest-unknown`, `/v1/alex/command`, cleaner outputs | `server.ts L1716..1786`, `dataCleaner.test.ts L35` |
| Path-traversal protection | `sanitizeUploadFileName` + safe basename lookup on `/run-sample/:name` | `dataCleaner.test.ts L14`, `server.ts L1757` |
| Prompt-injection & secret masking | `escapeDataFence`, `stripAnsiAndMaskSecrets`; `buildFullSystemContext` omits API keys | `dataCleaner.test.ts L69`, `systemGuide.test.ts L71` |
| Bounded payload & MIME safety | `express.json({ limit: "8mb" })`, `X-Content-Type-Options: nosniff` | `server.ts L69, L73` |
| Reproducible PRNG | Seeded `mulberry32` + forkable `clone()` across physics, CFD, Blackout EnKF, comparisons | `windShiftMission.test.ts L67` |

> [!WARNING]
> **Production Hardening Status**: `server.ts` now sends iframe-safe `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, Zod validation, and JSON `404` on unknown `/v1/*` routes; `index.html` makes `0` remote font fetches. Add authentication, TLS, and rate-limiting at a reverse proxy before public internet exposure.

## 2. Verified Environment & Toolchain

- OS: Linux
- Node / TS toolchain ([`package.json`](../package.json)): `express ^4.21.2`, `react ^19.0.1`, `vite ^8.3.0`, `typescript ^7.0.2`, `tsx ^4.21.0`, `three ^0.187.0`, `echarts ^6.1.0`, `leaflet ^1.9.4`, `zod ^4.6.7`, `ws ^8.23.4`, `tailwindcss ^4.3.3`
- Python training environment: `/usr/bin/python3` **`3.13.5`**, `numpy 2.2.4`, `pandas 2.2.3` (`scipy`, `sklearn`, `lightgbm`, `xgboost`, `torch` NOT required and NOT installed; no `.venv` needed).
- Note on TypeScript 7.0.2: legacy JS AST compiler API (`ts.createSourceFile`, `ts.ScriptKind`) is absent; atlas generator uses custom zero-dep parser [`scripts/generate_ts_atlas.mjs`](../scripts/generate_ts_atlas.mjs).

## 3. Exact Build, Verification & Retrain Commands

### 3.1 Start & Build
```bash
# Run all commands from the repository root (`alex-x-fireline`).
npm run dev       # tsx server.ts (Vite HMR + API + /ws/gemini-live)
npm run lint      # tsc --noEmit (strict typecheck)
npm run build     # vite build → dist/
npm start         # serves built dist/ + API + /ws/gemini-live
```

### 3.2 Run Full Test Suite
```bash
# Run all commands from the repository root (`alex-x-fireline`).
npm test                                                    # 12 files / 60 tests
npx tsx --test src/core/universalBlackoutAdapter.test.ts    # targeted post-Jacobi check (4/4 PASS)
```

### 3.3 Deterministic Offline Model Retraining
```bash
# Run all commands from the repository root (`alex-x-fireline`).
python3 scripts/train_blackout_models.py   # emits blackout_models_v1.json (~106s)
python3 scripts/train_blackout_v2.py       # emits blackout_models_v2.json (~439s)
python3 scripts/train_blackout_v3.py       # emits blackout_models_v3.json (~453s)
python3 scripts/train_blackout_v4.py       # emits blackout_models_v4.json (~356s) — active default
python3 scripts/train_ml_models.py         # emits ndws/unknown/fwi v1 JSONs (~68s)
```

### 3.4 Regenerate Exhaustive AST Symbol Atlas
```bash
# Run all commands from the repository root (`alex-x-fireline`).
python3 scripts/generate_py_atlas.py       # 5 Python scripts → 5 .md files
node scripts/generate_ts_atlas.mjs         # 71 TS/TSX files → 71 .md files + README.md
```

## 4. Operational Rollback & Known Limitations

- **Artifact fallback / rollback**: `server/blackoutService.ts` resolves `v4 → v3 → v2` automatically. Moving/renaming `blackout_models_v4.json` cleanly rolls runtime back to `v3` or `v2` without code changes; call `clearBlackoutCache()` or restart server.
- **Git state**: Branch `feature/wind-shift-mission` @ `7e10bbe` (`origin: git@github.com:Justin-io/alex-fireline.git`). Working tree holds uncommitted Blackout `v1–v4`, adapter, UI, and documentation additions — review `git status` and commit atomically before deploying.
- **Known limits**:
  1. `CAL01` is the sole labeled scenario (5 cutoffs); nested-CV variance is bounded by 5 checkpoints (`4` inner folds per outer cutoff).
  2. Real-world NDWS chips (`psiFuel 4.27–5.18, psiMoisture 6.63–8.05`) are strongly OOD relative to `CAL01`, so the adapter intentionally relies on physics propagation + Dawid-Skene trust rather than `CAL01` meta-ML weights.
  3. Re-run `npm test` (`63/63` tests across `13` files) after any future code change.
  4. Runtime particle count is `36`/hypothesis (vs `80` offline) to preserve interactive API latency.
