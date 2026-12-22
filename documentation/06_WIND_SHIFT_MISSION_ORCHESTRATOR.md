# 06 — Mission 01: The Wind Shift Orchestrator (`src/core/windShiftMission.ts`)

**Source**: [`src/core/windShiftMission.ts`](../src/core/windShiftMission.ts) (`1,257` LOC)
**Tests**: [`src/core/windShiftMission.test.ts`](../src/core/windShiftMission.test.ts) (`372` LOC)
**Mirror**: [`src__core__windShiftMission.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__windShiftMission.ts.md)

---

## 1. Mission Structure
Long-horizon (`900 min` / `90 ticks` @ `10 min`) disruption-aware wildfire scenario where a major compound event hits in-place at **`T+720 min` (tick 72)** with **zero simulation restart**:
- `180°` wind direction reversal + `1.6×` wind speed multiplier
- Permanent lockout failure of `UNIT-04` (`UNAVAILABLE`, `failed: true`)
- Secondary spot ignition at `{ row: 15, col: 48 }` (validated: in-bounds, burnable, unburned, minimum separation distance)

## 2. The 7 Hard Enforced Invariants
Audited automatically on every tick via `InvariantAuditResult`:
1. **No simulation restart** on disruption (continuous `currentTick` progression).
2. **Burned cells never revert** to `UNBURNED`.
3. **Resource consumption monotonically non-decreasing**; remaining capacity never increases.
4. **Failed units stay permanently locked out** (`failed: true`, `UNAVAILABLE`).
5. **Unit roster length never increases** (no magically spawned backup engines).
6. **Exact coordinate routing**: units move strictly from current position obeying speed & cooldown.
7. **Decision-support only**: LLMs never control fire state or unit coordinates.

## 3. Fair Checkpoint-Forked Comparison
At the disruption checkpoint (tick 72), the session deep-clones BOTH `internalState` (including exact Mulberry32 PRNG state!) and `runtimeEnvironment` into two parallel branches:
- **`ORIGINAL_STATIC`**: pre-disruption plan continues unchanged (no replanning).
- **`DYNAMIC_ADAPTED`**: triggers `executeAdaptiveReplan(...)` responding to the wind reversal, dead unit, and secondary front.
Both branches run identically forward to tick 90, yielding completely fair `WindShiftComparisonResult` deltas (area saved, asset survival, front containment, invariant pass flags).

## 4. Lifecycle API Mapping
Exposed via `server.ts` `/v1/missions/wind-shift*` and `/v1/missions/:missionId/*` (start, state, advance, disrupt, replan, environment, evaluation, comparison) and rendered in [`WindShiftMissionView.tsx`](../src/views/WindShiftMissionView.tsx).
