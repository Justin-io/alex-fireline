# 02 — Core Wildfire Physics Engine (`src/core/physics.ts`)

**Source**: [`src/core/physics.ts`](../src/core/physics.ts) (`1,726` LOC)
**Line-by-Line Mirror**: [`src__core__physics.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__physics.ts.md)

---

## 1. Architectural Role
The core deterministic cellular fire-spread & unit-execution engine. All state transitions operate on typed internal state (`SimulationStateInternal`), never mutating the immutable `ScenarioConfig`. Identical inputs + seed produce **bit-exact** identical tick histories, snapshots, and SHA-style state hashes.

## 2. State Representation & Fire Lifecycle
- `FIRE_STATE_TO_CODE` / code-to-state bijections encode `UNBURNED (0)`, `IGNITED (1)`, `BURNING (2)`, `BURNED (3)`, `NON_BURNABLE (4)` in compact `Uint8Array(4096)`.
- **Strict Monotonicity Invariant**: `BURNED` cells **never** revert to `UNBURNED` or reignite; `NON_BURNABLE` cells **never** ignite.
- Tracks per-cell: `intensityKwM`, `heatTempC`, `burnAgeTicks`, `remainingFuel`, `moistureFraction`, `suppressionLoad`, `arrivalMinute`, `crownRegime`, `spotCount`.

## 3. Core Functions (see exact `L#–L#` in mirror)
| Function | Responsibility |
|---|---|
| `initSimulationState(dataset, scenario)` | Allocates 4,096-cell buffers, seeds Mulberry32 PRNG, places initial ignitions (snapped to burnable fuel), initializes unit roster at `IDLE`, captures initial runtime weather. |
| `createRuntimeEnvironment(scenario)` | Creates mutable meteorological state (`windSpeedMps`, `windFromDeg`, `windShiftPerHourDeg`, `temperatureC`, `relativeHumidityPct`, `precipitationMmPerHr`, `previousWindFromDeg`) allowing in-place mid-run wind shifts without resetting fire state. |
| `cloneSimulationState(state)` / `cloneRuntimeEnvironment(env)` | Deep-copies every typed array, unit record, AND exact PRNG state for fair checkpoint-forked A/B comparisons. |
| `stepSimulationTick(state, dataset, env, ...)` | Executes one 10-minute tick: (1) advance weather & fuel moisture (VPD/Simard EMC), (2) compute directional Rothermel-Albini spread rate across 8 neighbors, (3) evaluate Van Wagner crown transition & deterministic ember spotting, (4) update unit routing/suppression/cooldown FSM, (5) enforce burnout & monotonicity invariants, (6) record summary & cell snapshots. |
| `transitionUnitState(unit, nextState)` | Enforces valid FSM transitions and permanently locks out `failed: true` (`UNAVAILABLE`) units so dead units never resume dispatching. |
| `computeDynamicRiskLayer(dataset, state, env)` | Projects downwind directional hazard `[0..1]` per cell aligned dynamically to current `env.windFromDeg` and `env.windSpeedMps`. |
| `computeSimulationStateHash(state)` | Deterministic digest over fire states, burned cells, unit coordinates, remaining capacities, and PRNG state for replay verification. |
| `computeRunMetrics(snapshots, dataset)` | Aggregates total burned ha, peak intensity kW/m, containment time, protected asset survival, average response time, resource utilization, and safety violations. |
| `buildSnapshot(state, ...)` | Serializes compact `TickSnapshot` for UI rendering, REST API responses, and checkpoint persistence. |

## 4. Physical Equations Implemented
1. **Slope Factor**: $\phi_s = 5.275 \, \beta^{-0.3} (\tan \theta)^2$ (uphill accelerates; downhill attenuates).
2. **Wind Factor**: aligned projection along neighbor unit vector $\vec{u}_{ij} \cdot \vec{w}$, scaling effective ROS with Anderson elliptical length-to-breadth ratio $L/B$.
3. **Moisture Damping**: Rothermel $\eta_M = 1 - 2.59 r_M + 5.11 r_M^2 - 3.52 r_M^3$ with $r_M = \min(1, M_f / M_x)$.
4. **Ignition Probability**: continuous hazard mapping from `rosMPerMin * 10 min / distM` modulated by active suppression retardant load and burnable mask.
5. **Byram Fireline Intensity**: $I = H \cdot w \cdot R$ (kW/m), governing flame length and suppression effectiveness.

## 5. Verification Tests (`src/core/engine.test.ts`)
- Exact 64×64 @ 100 m CRS enforcement
- Directional ROS responsiveness to wind angle & barrier blocking
- Burned-never-reignites and non-burnable-never-burns invariants
- Fair identically-seeded A/B/C strategy comparisons
