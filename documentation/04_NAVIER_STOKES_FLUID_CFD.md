# 04 — Navier-Stokes Stable Fluids CFD (`src/core/fluidSolver.ts`)

**Source**: [`src/core/fluidSolver.ts`](../src/core/fluidSolver.ts) (`531` LOC)
**Tests**: [`src/core/fluidSolver.test.ts`](../src/core/fluidSolver.test.ts) (`126` LOC)
**Line-by-Line Mirror**: [`src__core__fluidSolver.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__fluidSolver.ts.md)

---

## 1. Purpose
Real-time 2D Eulerian **Jos Stam Stable Fluids** Navier-Stokes solver coupled to the 64×64 wildfire grid to drive live smoke plume advection, thermal buoyancy, vorticity swirl, wind-gust forcing, rainfall cooling, and aerial helicopter rotor-wash mist inside `CommandMapView` and `FirelineTerrain3D`.

## 2. State Fields (Flat `Float32Array` Grids)
- Velocity components: `u`, `v` (with scratch buffers `u0`, `v0`)
- Scalar fields: `temperature`, `smoke` / `density`, `fuelGas`, `coolant` / `moistureMist`
- Diagnostic buffers: `divergence`, `pressure` (Poisson solve)

## 3. Per-Step Solver Pipeline (`stepFluid`)
1. **External Forcing**: injects ambient wind vector `(windFromDeg, windSpeedMps)`, fire buoyancy updrafts from burning cells, vorticity confinement curl force $\vec{f}_{\text{vort}} = \epsilon (\vec{N} \times \vec{\omega})$, optional rain coolant, and helicopter rotor-wash downward/outward impulse.
2. **Diffuse (Implicit Gauss-Seidel)**: unconditionally stable smoothing of velocity and scalar fields.
3. **Advect (Semi-Lagrangian Backtrace)**: traces particle back one timestep $\vec{x}_0 = \vec{x} - \Delta t \, \vec{u}(\vec{x})$ with bilinear interpolation and boundary clamping — prevents blow-up even under extreme gusts.
4. **Hodge Projection (`project`)**:
   - Computes $\nabla \cdot \vec{u}$
   - Solves discrete Poisson equation $\nabla^2 p = \nabla \cdot \vec{u}$ via Gauss-Seidel iterations
   - Subtracts pressure gradient $\vec{u} \leftarrow \vec{u} - \nabla p$ to enforce near-incompressible mass conservation ($\nabla \cdot \vec{u} \approx 0$).
5. **Cooling / Dissipation**: decays smoke, temperature, and coolant with strict finite clamping (zero `NaN` / `Infinity`).

## 4. Verified Properties (`fluidSolver.test.ts`)
- Fire fuel/temperature/smoke properly injected and advected downwind
- Rain and aerial helicopter rotor wash inject coolant mist and suppress fuel gas
- Extreme vorticity and wind gusts remain bounded, NaN-free, and low-divergence after projection
