# 05 — Dispatch, Safety Calculations & Adaptive Replanning

**Sources**: [`src/core/dispatch.ts`](../src/core/dispatch.ts) (`787` LOC), [`src/core/adaptiveDispatch.ts`](../src/core/adaptiveDispatch.ts) (`713` LOC)
**Mirrors**: [`src__core__dispatch.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__dispatch.ts.md) · [`src__core__adaptiveDispatch.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__adaptiveDispatch.ts.md)

---

## 1. Autonomous Firefighter Dispatch (`dispatch.ts`)
Computes operational ICS callout briefs, safety buffers, and corridor accessibility straight from deterministic fire snapshots:
- **Byram (1959) Flame Length**: $L_f = 0.0775 \, I^{0.46}$ (meters from intensity $I$ in kW/m).
- **Butler & Cohen (1998) Safety Zone Separation Distance (SSD)**: $\text{SSD} = 4 \cdot L_f$ (minimum safe radiant-heat clearance radius for firefighters).
- **NWCG Fire Intensity Classifiers**: classifies incident severity tiers from flame length / intensity (`Class A–G` / operational response tiers).
- **USGS dNBR Burn Severity Classification**: maps burn damage ratios to Unburned / Low / Moderate-Low / Moderate-High / High severity bands.
- **Corridor Clearance Analysis**: checks every evacuation/access route against active flame fronts, smoke, and SSD clearance (`CLEAR`, `CAUTION`, `BLOCKED`).
- **`analyzeFireIntelligenceAndDispatch(dataset, run, tick?)`**: aggregates affected ha, 120-min at-risk ha, recommended personnel & apparatus callout, water staging assignments, primary safe route, and structured dispatch summary (used by `/v1/proactive/dispatch` and `EarthIntelView`).

## 2. Multi-Front Adaptive Replanning (`adaptiveDispatch.ts`)
Powers live dynamic reassignment during Wind Shift disruptions without violating any operational constraint:
- **`classifyActiveFireFronts(state, env)`**: clusters burning cells into distinct coherent spatial fronts (e.g., primary wind-driven head vs newly spawned secondary spot fire), scoring each front by intensity, growth rate, wind alignment, and proximity to high-value assets.
- **`executeAdaptiveReplan(session)`**:
  - **Hard Exclusions**: permanently skips `failed: true` (`UNAVAILABLE`) units and respects units currently in `COOLDOWN`.
  - Routes surviving units strictly from their **exact current `(row, col)`** using `routing.ts` A*, obeying speed profiles and remaining monotonically decreasing `capacity_cells`.
  - Balances assignments across multiple fronts proportional to threat score rather than leaving all units pinned behind the pre-shift tail.
  - Emits immutable `ReplanDecisionRecord` entries explaining *why* every unit was reassigned or held.
