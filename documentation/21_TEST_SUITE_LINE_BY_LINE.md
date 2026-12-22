# 21 — Test Suite Catalog (All 13 Files, 63 Tests)

Executed via `npm test` (`tsx --test` runner declared in [`package.json`](../package.json)):

```bash
npm test
```

> [!NOTE]
> **Verified Passing Run**: `npm run lint` (`tsc --noEmit`: `0` errors), full `npm test` (**`63/63` PASS**, `0` fail, `0` skipped — run post-upgrade next), and `npm run build` (`vite build`).

## 1. Suite Inventory (`63` Tests Across `13` Files)

| # | Test File | LOC | Tests | Atlas |
|---:|---|---:|---:|---|
| 1 | [`src/core/engine.test.ts`](../src/core/engine.test.ts) | 311 | 11 | [`src__core__engine.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__engine.test.ts.md) |
| 2 | [`src/core/windShiftMission.test.ts`](../src/core/windShiftMission.test.ts) | 372 | 8 | [`src__core__windShiftMission.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__windShiftMission.test.ts.md) |
| 3 | [`src/core/firePhysicsAdvanced.test.ts`](../src/core/firePhysicsAdvanced.test.ts) | 274 | 6 | [`src__core__firePhysicsAdvanced.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__firePhysicsAdvanced.test.ts.md) |
| 4 | [`src/core/dataCleaner.test.ts`](../src/core/dataCleaner.test.ts) | 215 | 6 | [`src__core__dataCleaner.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__dataCleaner.test.ts.md) |
| 5 | [`server/localMlCleaner.test.ts`](../server/localMlCleaner.test.ts) | 174 | 6 | [`server__localMlCleaner.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__localMlCleaner.test.ts.md) |
| 6 | [`src/core/blackoutEngine.test.ts`](../src/core/blackoutEngine.test.ts) | 148 | 4 | [`src__core__blackoutEngine.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__blackoutEngine.test.ts.md) |
| 7 | [`src/core/universalBlackoutAdapter.test.ts`](../src/core/universalBlackoutAdapter.test.ts) | 91 | 4 | [`src__core__universalBlackoutAdapter.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__universalBlackoutAdapter.test.ts.md) |
| 8 | [`src/core/fluidSolver.test.ts`](../src/core/fluidSolver.test.ts) | 126 | 4 | [`src__core__fluidSolver.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__fluidSolver.test.ts.md) |
| 9 | [`src/core/coreUpgrade.test.ts`](../src/core/coreUpgrade.test.ts) | 89 | 3 | [`src__core__coreUpgrade.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__coreUpgrade.test.ts.md) |
| 10 | [`src/core/mlEngine.test.ts`](../src/core/mlEngine.test.ts) | 50 | 3 | [`src__core__mlEngine.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__mlEngine.test.ts.md) |
| 11 | [`src/core/realGeo.test.ts`](../src/core/realGeo.test.ts) | 97 | 3 | [`src__core__realGeo.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__realGeo.test.ts.md) |
| 12 | [`src/core/systemGuide.test.ts`](../src/core/systemGuide.test.ts) | 109 | 3 | [`src__core__systemGuide.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__systemGuide.test.ts.md) |
| 13 | [`src/core/proactiveIntel.test.ts`](../src/core/proactiveIntel.test.ts) | 119 | 2 | [`src__core__proactiveIntel.test.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__proactiveIntel.test.ts.md) |

## 2. Exact Test Cases (Line-by-Line)

### 2.1 `src/core/engine.test.ts` (11)
- `L41`: Spatial specification strictly enforces 64x64 grid at 100m metric CRS
- `L62`: Route distance correctly distinguishes orthogonal (100m) and diagonal (~141.421m)
- `L77`: A* routing respects impassable water cells and reaches valid target
- `L94`: Directional ROS responds to wind alignment and non-burnable barriers
- `L123`: Fire state transitions enforce invariants: burned never reignites, non-burnable never burns
- `L167`: Fair scenario comparison (A/B/C) executes identically seeded runs and computes honest metrics
- `L197`: Raw dataset inspector detects CSV missingness and duplicates
- `L206`: Byram flame length and Butler-Cohen safety zone obey documented wildland formulas
- `L224`: NWCG intensity and USGS dNBR classifiers map exact literature thresholds
- `L237`: Autonomous firefighter dispatch plan calculates clear corridors, resources, and ICS callout
- `L270`: Real Nilgiris dataset provides micro-layers, OSM assets, water points, weather telemetry, 8 units, and 4 presets

### 2.2 `src/core/windShiftMission.test.ts` (8)
- `L67`: Forkable Mulberry32 PRNG produces bit-exact identical sequences after clone()
- `L79`: State continuity: session reaches T+720 (tick 72), disrupts in-place without restart or invariant violations
- `L171`: Secondary ignition rejects out-of-bounds, non-burnable, burned, and too-close cells
- `L202`: Cooldown units and failed units are skipped during adaptive multi-front replanning
- `L255`: Dynamic risk layer shifts downwind direction when runtimeEnvironment reverses wind
- `L280`: Wind reversal physically alters following fire spread trajectory vs unshifted clone
- `L305`: Fair checkpoint-forked comparison clones exact state + PRNG and passes all invariants
- `L342`: Proactive intel in WIND_SHIFT mode fires wind-shift trigger and never suggests extra engines

### 2.3 `src/core/firePhysicsAdvanced.test.ts` (6)
- `L31`: VPD, Simard EMC, and dynamic moisture respond monotonically to heat, RH, and rain
- `L64`: Anderson L/B ellipse ratio, canopy WAF, and Rothermel phi factors obey physical bounds
- `L98`: Van Wagner crown fire regime classifies NONE, SURFACE, PASSIVE_TORCHING, and ACTIVE_CROWN
- `L140`: Ember spotting is deterministic, respects wind threshold, and never targets invalid cells
- `L216`: Plume rise height scales strictly with FRP and crown activity
- `L223`: Extreme Foehn simulation produces crown fire, spotting, bounded arcs, and cooling smolder heat

### 2.4 `src/core/dataCleaner.test.ts` (6)
- `L14`: sanitizeUploadFileName strips path traversal and control characters
- `L20`: buildCleanedFileName maps extension to cleaned format
- `L26`: parseCsvRecords handles quoted commas, escaped quotes, and CRLF
- `L35`: AntigravityCleanOutputSchema validates valid output and rejects bad enums
- `L69`: buildAntigravityCleanPrompt escapes untrusted delimiter breakout attempts
- `L80`: applyCleanedDataToDataset immutably ingests weather, assets, water, and elevation

### 2.5 `server/localMlCleaner.test.ts` (6)
- `L14`: local ML cleaner parses dirty weather CSV, dedupes, sorts and normalizes sentinels
- `L43`: local ML cleaner dedupes assets, sorts descending by priority and applies to copied real dataset
- `L70`: local ML cleaner routes FIRMS rows to firmsDetections with real provenance
- `L91`: local ML cleaner isolates out-of-distribution text as metadata-only and never mutates active dataset
- `L114`: local ML cleaner routes complete 4096-cell grid to elevation and partial grids to metadata-only
- `L135`: routeCleanedAnalysis never auto-applies archived/tabular or OOD outputs and exposes sort keys

### 2.6 `src/core/blackoutEngine.test.ts` (4)
- `L19`: normalizeThermalReading normalizes pct/fraction and rejects sentinels/out-of-range
- `L37`: filterCausalThermalPackets strictly blocks future availableStep and eventStep
- `L57`: circularMedianDeg wraps properly across 0/360 boundary
- `L62`: real Blackout v4 scientific artifact (double-nested CV) satisfies all invariants and beats v1 *(checks `BSS_clim > 0.12`, `FSS > 0.50`, honest nested CV)*

### 2.7 `src/core/universalBlackoutAdapter.test.ts` (4) — Verified 4/4 Post-Jacobi
- `L10`: unsupervised Dawid-Skene EM catches an inverted rogue sensor with zero labels
- `L31`: spectral-initialized Dawid-Skene EM still isolates both rogue sensors under 50% corruption
- `L51`: universal adapter cleans messy unknown CSV with renamed cols, mixed units, sentinels, and duplicates
- `L78`: universal adapter runs zero-shot forecast on real unseen NASA/NOAA NDWS 64x64 chip

### 2.8 `src/core/fluidSolver.test.ts` (4)
- `L14`: Stable Fluids solver injects fire fuel/temp/smoke, advects downwind, and stays bounded/NaN-free
- `L58`: Rain and aerial helicopter rotor wash inject coolant mist and suppress fuel gas
- `L82`: Pressure projection maintains low divergence under extreme vorticity & wind gusts
- `L100`: ALEX full-control parser covers Live Lab, liquid fluid CFD, brushes, weather, camera, and mission

### 2.9 `src/core/mlEngine.test.ts` (3)
- `L8`: ML status loads trained NDWS, unknown-data classifier, and UCI artifacts
- `L16`: identifyUnknownDatasetMl accurately classifies known schemas and flags OOD text
- `L30`: predictNextDaySpreadMl outputs 4,096 calibrated probabilities within [0, 1]

### 2.10 `src/core/realGeo.test.ts` (3)
- `L48`: decodePng8Bit decodes 8-bit RGB Terrarium elevation tiles accurately
- `L59`: computeBoundsForCenter and gridToLatLng/latLngToGrid roundtrip for any Earth location
- `L69`: snapScenarioToDataset moves ignitions off non-burnable cells onto contiguous burnable fuel

### 2.11 `src/core/systemGuide.test.ts` (3)
- `L12`: SYSTEM_VIEWS covers all 14 views with unique sectionIds and non-empty headings
- `L37`: resolveNavigationTarget matches section keywords, exact IDs, and view aliases
- `L71`: buildFullSystemContext & formatSystemContextForLlm aggregate all subsystems without leaking secrets

### 2.12 `src/core/proactiveIntel.test.ts` (2)
- `L16`: evaluateProactiveIntelligence evaluates all 8 triggers and respects wrap-around wind shifts
- `L80`: evaluateProactiveIntelligence flips trigger states when policy thresholds tighten

### 2.13 `src/core/coreUpgrade.test.ts` (3)
- `L8`: CORE-BLACKOUT-64X64 loads cleaned mandatory core_reference dataset with zero NaNs and exact U1-U6 constraints
- `L38`: Blackout v4.1 containment plans enforce barrier-free A* routing, 60m horizon, and beat naive baseline
- `L66`: Core multi-seed benchmark artifact is finite and index.html has zero remote font fetches
