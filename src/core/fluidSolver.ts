// Real-Time Incompressible Navier-Stokes Fluid Solver ("Stable Fluids", Jos Stam 1999)
// with Fedkiw/Stam/Jensen (2001) Vorticity Confinement & Boussinesq Thermal Buoyancy.
//
// Solves divergence-free fluid motion over a 64×64 grid (matching FIRELINE's DEM grid)
// for liquid-like fire tongues, curling Kelvin-Helmholtz smoke billows, orographic ridge
// deflection, eddy shedding, ember advection, and water/retardant mist downdrafts.
//
// Zero external dependencies; deterministic Float32Array math safe for Node & browser 60 FPS.

import { clamp } from "./rng";

export interface FluidParams {
  viscosity: number; // momentum diffusion coefficient (0.0..0.004)
  diffusion: number; // scalar smoke/heat diffusion (0.0..0.003)
  vorticity: number; // curl confinement strength for rolling billows (0..45)
  buoyancy: number; // thermal lift / smoke advection multiplier (0..3.5)
  smokeDensityScale: number; // emission scaling for visible plume thickness (0.2..2.5)
  windCoupling: number; // free-stream wind forcing strength (0.1..2.5)
  pressureIterations: number; // Jacobi/Gauss-Seidel projection passes (6..24)
  coolingRate: number; // exponential heat dissipation per second (0.15..1.6)
  smokeFadeRate: number; // exponential smoke dissipation per second (0.05..0.9)
}

export const DEFAULT_FLUID_PARAMS: FluidParams = {
  viscosity: 0.00035,
  diffusion: 0.00018,
  vorticity: 22.0,
  buoyancy: 1.55,
  smokeDensityScale: 1.15,
  windCoupling: 1.0,
  pressureIterations: 12,
  coolingRate: 0.62,
  smokeFadeRate: 0.22,
};

export interface FluidGridState {
  readonly width: number;
  readonly height: number;
  readonly size: number;
  // Horizontal & vertical velocities (cells / sec)
  u: Float32Array;
  v: Float32Array;
  uPrev: Float32Array;
  vPrev: Float32Array;
  // Pressure projection workspace
  pressure: Float32Array;
  divergence: Float32Array;
  curl: Float32Array;
  // Advected scalar fields (0..~2.5)
  fuelGas: Float32Array; // pyrolyzing flame gas / liquid plasma core
  fuelGasPrev: Float32Array;
  temperature: Float32Array; // thermal buoyancy & blackbody heat field
  temperaturePrev: Float32Array;
  smoke: Float32Array; // incompressible soot/smoke plume density
  smokePrev: Float32Array;
  coolantMist: Float32Array; // water / retardant mist downdraft field
  coolantMistPrev: Float32Array;
  // Static normalized terrain obstacle mask (0 = open, 1 = steep ridge deflecting flow)
  ridgeDrag: Float32Array;
  // Normalized terrain elevation slope gradient for orographic deflection
  slopeX: Float32Array;
  slopeY: Float32Array;
  // Packed RGBA Uint8 buffer (width*height*4) ready for WebGL DataTexture upload
  rgbaBuffer: Uint8Array;
  // Running diagnostics
  stepCount: number;
  maxSpeed: number;
  meanDivergence: number;
}

export interface FluidSourceInput {
  fireStates: ArrayLike<number>;
  intensities: ArrayLike<number>;
  crownState?: ArrayLike<number>;
  smolderHeat?: ArrayLike<number>;
  retardantLevel?: ArrayLike<number>;
  windSpeedMps: number;
  windFromDeg: number;
  precipitationMmPerHr?: number;
  activeAerialUnits?: ReadonlyArray<{ row: number; col: number; suppressing: boolean }>;
}

function idx(x: number, y: number, w: number): number {
  return y * w + x;
}

export function createFluidSolver(width = 64, height = 64): FluidGridState {
  const size = width * height;
  return {
    width,
    height,
    size,
    u: new Float32Array(size),
    v: new Float32Array(size),
    uPrev: new Float32Array(size),
    vPrev: new Float32Array(size),
    pressure: new Float32Array(size),
    divergence: new Float32Array(size),
    curl: new Float32Array(size),
    fuelGas: new Float32Array(size),
    fuelGasPrev: new Float32Array(size),
    temperature: new Float32Array(size),
    temperaturePrev: new Float32Array(size),
    smoke: new Float32Array(size),
    smokePrev: new Float32Array(size),
    coolantMist: new Float32Array(size),
    coolantMistPrev: new Float32Array(size),
    ridgeDrag: new Float32Array(size),
    slopeX: new Float32Array(size),
    slopeY: new Float32Array(size),
    rgbaBuffer: new Uint8Array(size * 4),
    stepCount: 0,
    maxSpeed: 0,
    meanDivergence: 0,
  };
}

/** Bake static terrain elevation gradients so fluid curls around ridges & channels up valleys. */
export function setFluidTerrainObstacles(state: FluidGridState, elevation: ArrayLike<number>): void {
  const { width: w, height: h } = state;
  let minE = Infinity;
  let maxE = -Infinity;
  for (let i = 0; i < state.size; i++) {
    const e = elevation[i] ?? 0;
    if (e < minE) minE = e;
    if (e > maxE) maxE = e;
  }
  const span = Math.max(1, maxE - minE);

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1);
    const y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1);
      const i = idx(x, y, w);
      const eL = elevation[idx(x0, y, w)] ?? 0;
      const eR = elevation[idx(x1, y, w)] ?? 0;
      const eU = elevation[idx(x, y0, w)] ?? 0;
      const eD = elevation[idx(x, y1, w)] ?? 0;
      const gx = (eR - eL) / (2 * 100);
      const gy = (eD - eU) / (2 * 100);
      state.slopeX[i] = clamp(gx, -1.2, 1.2);
      state.slopeY[i] = clamp(gy, -1.2, 1.2);
      const normH = ((elevation[i] ?? minE) - minE) / span;
      const gradMag = Math.hypot(gx, gy);
      state.ridgeDrag[i] = clamp(gradMag * 0.42 + Math.max(0, normH - 0.72) * 0.35, 0, 0.55);
    }
  }
}

export function resetFluidSolver(state: FluidGridState): void {
  state.u.fill(0);
  state.v.fill(0);
  state.uPrev.fill(0);
  state.vPrev.fill(0);
  state.pressure.fill(0);
  state.divergence.fill(0);
  state.curl.fill(0);
  state.fuelGas.fill(0);
  state.fuelGasPrev.fill(0);
  state.temperature.fill(0);
  state.temperaturePrev.fill(0);
  state.smoke.fill(0);
  state.smokePrev.fill(0);
  state.coolantMist.fill(0);
  state.coolantMistPrev.fill(0);
  state.rgbaBuffer.fill(0);
  state.stepCount = 0;
  state.maxSpeed = 0;
  state.meanDivergence = 0;
}

function setOpenWindBoundary(field: Float32Array, w: number, h: number, scale = 1.0): void {
  for (let x = 1; x < w - 1; x++) {
    field[idx(x, 0, w)] = field[idx(x, 1, w)] * scale;
    field[idx(x, h - 1, w)] = field[idx(x, h - 2, w)] * scale;
  }
  for (let y = 1; y < h - 1; y++) {
    field[idx(0, y, w)] = field[idx(1, y, w)] * scale;
    field[idx(w - 1, y, w)] = field[idx(w - 2, y, w)] * scale;
  }
  field[0] = 0.5 * (field[1] + field[w]);
  field[w - 1] = 0.5 * (field[w - 2] + field[idx(w - 1, 1, w)]);
  field[idx(0, h - 1, w)] = 0.5 * (field[idx(1, h - 1, w)] + field[idx(0, h - 2, w)]);
  field[idx(w - 1, h - 1, w)] = 0.5 * (field[idx(w - 2, h - 1, w)] + field[idx(w - 1, h - 2, w)]);
}

function linearSolve(
  out: Float32Array,
  rhs: Float32Array,
  a: number,
  cInv: number,
  w: number,
  h: number,
  iterations: number,
  bndScale = 1.0,
): void {
  for (let k = 0; k < iterations; k++) {
    for (let y = 1; y < h - 1; y++) {
      const rowOff = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = rowOff + x;
        out[i] = (rhs[i] + a * (out[i - 1] + out[i + 1] + out[i - w] + out[i + w])) * cInv;
      }
    }
    setOpenWindBoundary(out, w, h, bndScale);
  }
}

function diffuse(
  out: Float32Array,
  inp: Float32Array,
  diffCoeff: number,
  dt: number,
  w: number,
  h: number,
  iters: number,
  bndScale = 1.0,
): void {
  if (diffCoeff <= 1e-7) {
    out.set(inp);
    return;
  }
  const a = dt * diffCoeff * (w - 2) * (h - 2);
  const cInv = 1 / (1 + 4 * a);
  linearSolve(out, inp, a, cInv, w, h, iters, bndScale);
}

/** Semi-Lagrangian back-trace advection (unconditionally stable for strong wind gusts). */
function advect(
  out: Float32Array,
  inp: Float32Array,
  u: Float32Array,
  v: Float32Array,
  dt: number,
  w: number,
  h: number,
  bndScale = 0.0,
): void {
  const maxX = w - 1.5;
  const maxY = h - 1.5;
  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      const sx = clamp(x - dt * u[i], 0.5, maxX);
      const sy = clamp(y - dt * v[i], 0.5, maxY);
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const x1 = x0 + 1;
      const y1 = y0 + 1;
      const tx = sx - x0;
      const ty = sy - y0;
      const tx0 = 1 - tx;
      const ty0 = 1 - ty;
      out[i] =
        ty0 * (tx0 * inp[idx(x0, y0, w)] + tx * inp[idx(x1, y0, w)]) +
        ty * (tx0 * inp[idx(x0, y1, w)] + tx * inp[idx(x1, y1, w)]);
    }
  }
  setOpenWindBoundary(out, w, h, bndScale);
}

/** Fedkiw, Stam & Jensen (2001) Vorticity Confinement restoring crisp curling billows & eddies. */
function applyVorticityConfinement(
  state: FluidGridState,
  strength: number,
  dt: number,
): void {
  if (strength <= 0.01) return;
  const { width: w, height: h, u, v, curl } = state;
  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      curl[i] = 0.5 * ((v[i + 1] - v[i - 1]) - (u[i + w] - u[i - w]));
    }
  }
  for (let y = 2; y < h - 2; y++) {
    const rowOff = y * w;
    for (let x = 2; x < w - 2; x++) {
      const i = rowOff + x;
      const dwDx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]);
      const dwDy = Math.abs(curl[i + w]) - Math.abs(curl[i - w]);
      const len = Math.hypot(dwDx, dwDy) + 1e-5;
      const nx = dwDx / len;
      const ny = dwDy / len;
      const omg = curl[i];
      u[i] += dt * strength * ny * omg * 0.08;
      v[i] += dt * strength * -nx * omg * 0.08;
    }
  }
}

/** Helmholtz-Hodge projection enforcing real incompressible divergence-free flow (∇·u = 0). */
function project(state: FluidGridState, iterations: number): number {
  const { width: w, height: h, u, v, pressure, divergence } = state;
  let divSum = 0;
  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      const d = -0.5 * (u[i + 1] - u[i - 1] + v[i + w] - v[i - w]);
      divergence[i] = d;
      pressure[i] = 0;
    }
  }
  setOpenWindBoundary(divergence, w, h, 0);
  setOpenWindBoundary(pressure, w, h, 1);

  linearSolve(pressure, divergence, 1.0, 0.25, w, h, iterations, 1);

  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      u[i] -= 0.5 * (pressure[i + 1] - pressure[i - 1]);
      v[i] -= 0.5 * (pressure[i + w] - pressure[i - w]);
    }
  }
  setOpenWindBoundary(u, w, h, 0.92);
  setOpenWindBoundary(v, w, h, 0.92);

  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      divSum += Math.abs(0.5 * (u[i + 1] - u[i - 1] + v[i + w] - v[i - w]));
    }
  }
  return divSum / Math.max(1, (w - 2) * (h - 2));
}

/** Step one full incompressible Navier-Stokes liquid/smoke simulation frame. */
export function stepFluidSolver(
  state: FluidGridState,
  sources: FluidSourceInput,
  dtRaw: number,
  params: FluidParams = DEFAULT_FLUID_PARAMS,
): void {
  const dt = clamp(dtRaw, 0.004, 0.05);
  const { width: w, height: h, size } = state;

  // Ambient wind forcing vector (grid coordinates: +x = East/col, +y = South/row)
  const windToRad = ((sources.windFromDeg + 180) * Math.PI) / 180;
  const windSpeedCells = clamp(sources.windSpeedMps * 0.48 * params.windCoupling, 0.15, 16.0);
  const wx = Math.sin(windToRad) * windSpeedCells;
  const wy = -Math.cos(windToRad) * windSpeedCells;
  const rainMm = sources.precipitationMmPerHr ?? 0;

  // 1. Inject wildfire combustion sources, terrain deflection, buoyancy & suppression mist
  const stepPhase = state.stepCount * 0.17;
  for (let y = 1; y < h - 1; y++) {
    const rowOff = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOff + x;
      const fs = sources.fireStates[i] ?? 0;
      const inten = sources.intensities[i] ?? 0;
      const crown = sources.crownState?.[i] ?? 0;
      const smolder = sources.smolderHeat?.[i] ?? 0;
      const ret = sources.retardantLevel?.[i] ?? 0;

      // Gently nudge fluid toward ambient wind while letting vortices & fire plumes fight back
      const drag = state.ridgeDrag[i];
      const couple = dt * (1.35 + drag * 0.6);
      state.u[i] += (wx * (1 - drag * 0.42) - state.u[i]) * couple;
      state.v[i] += (wy * (1 - drag * 0.42) - state.v[i]) * couple;

      // Orographic slope deflection (air climbs ridges & splits tangentially around peaks)
      const localDot = state.u[i] * state.slopeX[i] + state.v[i] * state.slopeY[i];
      if (localDot > 0) {
        state.u[i] -= state.slopeX[i] * localDot * dt * 2.2;
        state.v[i] -= state.slopeY[i] * localDot * dt * 2.2;
      }

      if (fs === 2 || fs === 1) {
        const normI = clamp(inten / 2400, 0.18, 2.2);
        const crownBoost = crown >= 3 ? 1.55 : crown === 2 ? 1.25 : 1.0;
        const heatSrc = normI * crownBoost;

        state.fuelGas[i] = Math.min(2.4, state.fuelGas[i] + dt * 2.8 * heatSrc);
        state.temperature[i] = Math.min(2.6, state.temperature[i] + dt * 3.1 * heatSrc);
        state.smoke[i] = Math.min(
          2.6,
          state.smoke[i] + dt * 1.65 * params.smokeDensityScale * heatSrc,
        );

        // Deterministic turbulent plume swirl right at flame front for organic liquid licking
        const flickAngle = Math.sin(stepPhase + x * 0.85 + y * 0.63) * 1.35;
        const burst = dt * (4.2 + heatSrc * 3.8) * params.buoyancy;
        state.u[i] += (Math.sin(windToRad + flickAngle) * 0.65 - state.slopeX[i] * 0.8) * burst;
        state.v[i] += (-Math.cos(windToRad + flickAngle) * 0.65 - state.slopeY[i] * 0.8) * burst;
      } else if (fs === 3 && smolder > 12) {
        const s = smolder / 100;
        state.temperature[i] = Math.min(1.2, state.temperature[i] + dt * 0.55 * s);
        state.smoke[i] = Math.min(1.4, state.smoke[i] + dt * 0.45 * params.smokeDensityScale * s);
      }

      // Cool mist / rain / retardant quenching
      if (ret > 20 || rainMm > 0) {
        const quench = dt * (rainMm * 0.08 + (ret > 20 ? 0.35 : 0));
        state.coolantMist[i] = Math.min(1.5, state.coolantMist[i] + quench);
        state.temperature[i] *= Math.max(0.25, 1 - quench * 0.75);
        state.fuelGas[i] *= Math.max(0.2, 1 - quench * 0.85);
      }

      // Boussinesq radial expansion: hot plumes push outward from nearby cooler air
      const tGradX = state.temperature[i + 1] - state.temperature[i - 1];
      const tGradY = state.temperature[i + w] - state.temperature[i - w];
      state.u[i] -= tGradX * dt * 1.2 * params.buoyancy;
      state.v[i] -= tGradY * dt * 1.2 * params.buoyancy;
    }
  }

  // Helicopter rotor wash + retardant drop downdraft vortices
  if (sources.activeAerialUnits) {
    for (const u of sources.activeAerialUnits) {
      if (!u.suppressing) continue;
      const cx = clamp(Math.round(u.col), 2, w - 3);
      const cy = clamp(Math.round(u.row), 2, h - 3);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > 2.2 || d < 0.01) continue;
          const i = idx(cx + dx, cy + dy, w);
          const push = dt * 11.5 * (1 - d / 2.4);
          state.u[i] += (dx / d) * push;
          state.v[i] += (dy / d) * push;
          state.coolantMist[i] = Math.min(2.0, state.coolantMist[i] + dt * 2.4);
          state.fuelGas[i] *= 0.78;
        }
      }
    }
  }

  // 2. Vorticity Confinement (creates lush swirling eddies & liquid flame curls)
  applyVorticityConfinement(state, params.vorticity, dt);

  // 3. Momentum Diffuse -> Project -> Advect -> Project (Stam 1999 Stable Fluids)
  diffuse(state.uPrev, state.u, params.viscosity, dt, w, h, 4, 0.92);
  diffuse(state.vPrev, state.v, params.viscosity, dt, w, h, 4, 0.92);
  state.u.set(state.uPrev);
  state.v.set(state.vPrev);
  project(state, Math.max(4, Math.floor(params.pressureIterations * 0.6)));

  advect(state.uPrev, state.u, state.u, state.v, dt, w, h, 0.9);
  advect(state.vPrev, state.v, state.u, state.v, dt, w, h, 0.9);
  state.u.set(state.uPrev);
  state.v.set(state.vPrev);
  state.meanDivergence = project(state, params.pressureIterations);

  // 4. Scalar Diffuse -> Advect (fuelGas, temperature, smoke, coolantMist)
  diffuse(state.fuelGasPrev, state.fuelGas, params.diffusion * 0.6, dt, w, h, 3, 0);
  advect(state.fuelGas, state.fuelGasPrev, state.u, state.v, dt, w, h, 0);

  diffuse(state.temperaturePrev, state.temperature, params.diffusion, dt, w, h, 3, 0);
  advect(state.temperature, state.temperaturePrev, state.u, state.v, dt, w, h, 0);

  diffuse(state.smokePrev, state.smoke, params.diffusion * 1.4, dt, w, h, 3, 0);
  advect(state.smoke, state.smokePrev, state.u, state.v, dt, w, h, 0);

  diffuse(state.coolantMistPrev, state.coolantMist, params.diffusion * 1.1, dt, w, h, 3, 0);
  advect(state.coolantMist, state.coolantMistPrev, state.u, state.v, dt, w, h, 0);

  // 5. Pyrolysis combustion + cooling/dissipation + pack RGBA texture for GPU
  const coolDecay = Math.exp(-params.coolingRate * dt);
  const fuelDecay = Math.exp(-1.15 * dt);
  const smokeDecay = Math.exp(-params.smokeFadeRate * dt * (1 + rainMm * 0.08));
  const mistDecay = Math.exp(-0.85 * dt);

  let maxSpd = 0;
  for (let i = 0; i < size; i++) {
    const spd = Math.hypot(state.u[i], state.v[i]);
    if (spd > maxSpd) maxSpd = spd;

    // Velocity safety clamp (prevents NaN / explosion under extreme parameter edits)
    if (spd > 28) {
      const s = 28 / spd;
      state.u[i] *= s;
      state.v[i] *= s;
    }

    // Combustion converts pyrolyzed gas into heat + curling soot
    const burn = Math.min(state.fuelGas[i], dt * 0.9 * state.fuelGas[i]);
    state.fuelGas[i] = clamp(state.fuelGas[i] * fuelDecay, 0, 3.0);
    state.temperature[i] = clamp((state.temperature[i] + burn * 0.35) * coolDecay, 0, 3.0);
    state.smoke[i] = clamp((state.smoke[i] + burn * 0.4) * smokeDecay, 0, 3.0);
    state.coolantMist[i] = clamp(state.coolantMist[i] * mistDecay, 0, 2.5);

    const o = i * 4;
    state.rgbaBuffer[o] = Math.round(clamp(state.fuelGas[i] * 0.55, 0, 1) * 255);
    state.rgbaBuffer[o + 1] = Math.round(clamp(state.temperature[i] * 0.52, 0, 1) * 255);
    state.rgbaBuffer[o + 2] = Math.round(clamp(state.smoke[i] * 0.55, 0, 1) * 255);
    state.rgbaBuffer[o + 3] = Math.round(clamp(state.coolantMist[i] * 0.72, 0, 1) * 255);
  }

  state.maxSpeed = maxSpd;
  state.stepCount += 1;
}

/** Bilinear sample of Navier-Stokes velocity field at continuous grid coordinate (colF, rowF). */
export function sampleFluidVelocity(
  state: FluidGridState,
  colF: number,
  rowF: number,
): { u: number; v: number; smoke: number; temp: number; curl: number } {
  const { width: w, height: h } = state;
  const sx = clamp(colF, 0, w - 1.001);
  const sy = clamp(rowF, 0, h - 1.001);
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = sx - x0;
  const ty = sy - y0;
  const i00 = idx(x0, y0, w);
  const i10 = idx(x1, y0, w);
  const i01 = idx(x0, y1, w);
  const i11 = idx(x1, y1, w);
  const bilerp = (arr: Float32Array) =>
    (1 - ty) * ((1 - tx) * arr[i00] + tx * arr[i10]) +
    ty * ((1 - tx) * arr[i01] + tx * arr[i11]);
  return {
    u: bilerp(state.u),
    v: bilerp(state.v),
    smoke: bilerp(state.smoke),
    temp: bilerp(state.temperature),
    curl: bilerp(state.curl),
  };
}
