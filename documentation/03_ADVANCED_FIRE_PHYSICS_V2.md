# 03 — Advanced Fire Physics v2 (`src/core/firePhysicsAdvanced.ts`)

**Source**: [`src/core/firePhysicsAdvanced.ts`](../src/core/firePhysicsAdvanced.ts) (`466` LOC)
**Tests**: [`src/core/firePhysicsAdvanced.test.ts`](../src/core/firePhysicsAdvanced.test.ts) (`274` LOC)
**Line-by-Line Mirror**: [`src__core__firePhysicsAdvanced.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__firePhysicsAdvanced.ts.md)

---

## 1. Purpose
Upgrades the baseline surface cellular automaton with peer-reviewed wildland fire physics (`rothermel-vanwagner-albini-2.0`) while remaining 100% deterministic, bounded, and NaN-free.

## 2. Models & Equations Implemented
1. **Vapor Pressure Deficit (VPD, Tetens formula)**:
   $$e_s(T) = 0.6108 \exp\!\left(\frac{17.27\,T}{T + 237.3}\right), \quad \text{VPD} = e_s(T)\left(1 - \frac{\text{RH}}{100}\right)$$
   Drives dynamic fine-fuel drying monotonically with heat and low humidity.
2. **Simard (1968) Equilibrium Moisture Content (EMC)**:
   Piecewise empirical curve over `RH < 10%`, `10% <= RH < 50%`, and `RH >= 50%`, blended with rain wetting (`precipitationMmPerHr`) and lag response into dynamic dead-fuel moisture.
3. **Anderson (1983) Elliptical Length-to-Breadth Ratio (`L/B`)**:
   Models stretched wind-driven fire shapes ($L/B = 0.936 e^{0.2566 U} + 0.461 e^{-0.1548 U} - 0.397$) rather than isotropic circles.
4. **Albini & Baughman Canopy Wind Adjustment Factor (WAF)**:
   Attenuates 20-ft open wind speed down to mid-flame height based on canopy cover percentage and stand structure.
5. **Rothermel ($\phi_w, \phi_s$) Factors**:
   Bounded dimensionless wind and slope multipliers feeding directional spread speed.
6. **Van Wagner (1977) Crown Fire Initiation & Regime Classification**:
   - Critical surface intensity $I_0 = (0.01 \cdot \text{CBH} \cdot (460 + 25.9 \cdot \text{FMC}))^{3/2}$.
   - Classifies every cell into `NONE`, `SURFACE`, `PASSIVE_TORCHING`, or `ACTIVE_CROWN` based on surface intensity $I$ vs $I_0$ and critical crown spread rate $R_{AC}$.
7. **Deterministic Ember Spotting**:
   - Triggered only when wind exceeds threshold and cell reaches intense/crown regime.
   - Computes bounded downwind ballistic loft distance and targets strictly valid in-bounds burnable cells using the forkable PRNG (no unseeded `Math.random()`).
8. **Briggs / Plume Rise Height Estimator**:
   Scales monotonically with Fire Radiative Power (FRP) and crown-fire buoyancy.
9. **Cooling Smolder Heat Decay**:
   Exponential thermal decay on burned cells allowing realistic IR ember signatures in visualizations without triggering reignition.

## 3. Verified Properties (`firePhysicsAdvanced.test.ts`)
- Monotonic VPD, EMC, and moisture response to `T`, `RH`, and rainfall
- Bounded `L/B`, WAF, $\phi_w$, $\phi_s$ factors
- Exact regime separation (`NONE`, `SURFACE`, `PASSIVE_TORCHING`, `ACTIVE_CROWN`)
- Deterministic spotting respects wind thresholds and grid bounds
- Extreme Foehn stress test runs cleanly with cooling smolder tails and zero NaNs
