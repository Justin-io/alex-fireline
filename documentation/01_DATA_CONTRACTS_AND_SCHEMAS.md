# 01 — Data Contracts, PRNG, Routing, Presets & Raw Dataset Inspector

Covers the foundational deterministic primitives shared by both the Node backend and React frontend. Every exact symbol range and full numbered source is mirrored in [`24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/README.md).

---

## 1. [`src/core/contracts.ts`](../src/core/contracts.ts) (`943` LOC)
**Line-by-Line Mirror**: [`src__core__contracts.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__contracts.ts.md)

### Canonical Grid & Simulation Constants
| Constant | Value | Meaning |
|---|---|---|
| `GRID_WIDTH`, `GRID_HEIGHT` | `64`, `64` | Exact spatial lattice dimensions |
| `TOTAL_CELLS` | `4096` | Flat row-major array length (`idx = row * 64 + col`) |
| `CELL_SIZE_M` | `100` | Orthogonal cell center spacing (meters) |
| `CELL_AREA_HA` | `1` | Area per cell (`100m × 100m = 10,000 m² = 1 ha`) |
| `DIAGONAL_DIST_M` | `Math.SQRT2 * 100` (`141.421356`) | Diagonal neighbor spacing |
| `TICK_MINUTES` | `10` | Discrete simulation step interval |
| `ENGINE_VERSION` | `"fireline-physics-1.0.0"` | Core physics identifier |
| `PHYSICS_MODEL_VERSION` | `"rothermel-vanwagner-albini-2.0"` | Coupled v2 fire behavior identifier |

### Core Enums
- `FireState`: `UNBURNED` → `IGNITED` → `BURNING` → `BURNED`, plus immutable `NON_BURNABLE`.
- `UnitState`: `IDLE`, `ASSIGNED`, `MOVING`, `SUPPRESSING`, `COOLDOWN`, `UNAVAILABLE` (permanent lockout on unit failure in Wind Shift mission).
- `MovementProfile`: `ROAD`, `TERRAIN`, `OFFROAD`, `AERIAL`.
- `VegetationClass` (`0..7`): `WATER (0)`, `ROCK_BARREN (1)`, `URBAN_SETTLEMENT (2)`, `SHORT_GRASS (3)`, `SHRUBLAND (4)`, `OPEN_WOODLAND (5)`, `DENSE_FOREST (6)`, `DRY_CHAPARRAL (7)` mapped through `FUEL_MODELS` (`burnable`, `baseRosMPerMin`, `fuelLoadKgPerM2`, `extinctionMoisture`, `heatContentKjPerKg`, `colorHex`).

### Primary Contract Interfaces
- **Spatial / Dataset**: `GridCoord`, `GridSpec`, `DatasetReadiness`, `AssetPoint`, `WaterStagingPoint`, `WeatherTelemetryPoint`, `DatasetVersion`, `FirmsDetection`.
- **Scenario / Run**: `ObjectiveWeights`, `ScenarioConfig`, `RuntimeEnvironmentState`, `TickSnapshot`, `TickSnapshotSummary`, `SimulationRun`, `ScenarioComparisonResult`.
- **Wind Shift Mission**: `MissionPhase`, `SimulationSessionStatus`, `WindShiftDisruptionConfig`, `MissionCheckpointMeta`, `MissionIntervention`, `ReplanDecisionRecord`, `InvariantAuditResult`, `WindShiftEvaluationMetrics`, `WindShiftBranchSummary`, `WindShiftComparisonResult`, `WindShiftMissionState`.
- **Platform / Governance**: `AgentTaskRecord`, `DomainEvent`, `AuditLogEntry`, `MissionRecord`.

---

## 2. [`src/core/rng.ts`](../src/core/rng.ts) (`90` LOC)
**Line-by-Line Mirror**: [`src__core__rng.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__rng.ts.md)

Provides deterministic, cross-environment math and **forkable Mulberry32 PRNG** so checkpoint-forked comparisons (`ORIGINAL_STATIC` vs `DYNAMIC_ADAPTED`) replay bit-exact random streams:
- `cellIndex(row, col)`: `row * GRID_WIDTH + col` (flat row-major index).
- `inBounds(row, col)`: checks `0 <= row < 64 && 0 <= col < 64`.
- `clamp(v, lo, hi)`, `round2(v)`: deterministic numeric bounds and display rounding.
- `deterministicHash(str)`: FNV/mixing hash for reproducible state fingerprints and run IDs.
- Forkable PRNG class/factory with `next()`, `getState()`, `setState()`, and `clone()` guaranteeing identical post-fork sequences.

---

## 3. [`src/core/routing.ts`](../src/core/routing.ts) (`213` LOC)
**Line-by-Line Mirror**: [`src__core__routing.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__routing.ts.md)

Deterministic **8-connected A* pathfinding** for firefighting unit routing across the 64×64 grid:
- Distinguishes orthogonal (`100 m`) vs diagonal (`141.421 m`) step distances (`stepCost`).
- Respects `MovementProfile`: `ROAD` prefers road-class cells with speed bonus; `TERRAIN`/`OFFROAD` penalize steep slopes and dense fuel; `AERIAL` ignores ground barriers (water/rock) while keeping Euclidean distance costs.
- Strictly forbids ground units from crossing impassable water barriers (`burnableMask` / `VegetationClass.WATER`).
- Tested in `engine.test.ts` for exact orthogonal/diagonal metric distances and barrier circumvention.

---

## 4. [`src/core/presets.ts`](../src/core/presets.ts) (`429` LOC)
**Line-by-Line Mirror**: [`src__core__presets.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__presets.ts.md)

- `DEFAULT_OBJECTIVE_WEIGHTS`: balanced multi-objective weights for area saved, high-value assets protected, travel time, and safety margin.
- `createScenarioConfig(...)`: constructs immutable `ScenarioConfig` records with locked seeds, weather profiles, unit rosters, and strategy IDs (`NO_INTERVENTION`, `GREEDY_NEAREST`, `PRIORITY_WEIGHTED_L2`, `OPTIMISED_L3`).
- `snapScenarioToDataset(scenario, dataset)`: deterministically relocates ignition points off non-burnable cells (water/rock/urban) onto nearest contiguous burnable fuel cell — verified in `realGeo.test.ts`.

---

## 5. [`src/core/dataset.ts`](../src/core/dataset.ts) (`402` LOC)
**Line-by-Line Mirror**: [`src__core__dataset.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__dataset.ts.md)

- `inspectRawDatasetText(rawText, fileName)`: parses uploaded raw CSV/JSON text, counts missing cells, duplicates, schema anomalies, and produces readiness summaries without mutating active store state.
- Generates canonical deterministic demo/Nilgiris synthetic terrain layers only where explicitly requested for unit tests and baseline platform initialization.
