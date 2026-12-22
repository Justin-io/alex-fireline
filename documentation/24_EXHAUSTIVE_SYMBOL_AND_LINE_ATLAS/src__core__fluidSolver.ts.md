# Line-by-Line Atlas: `src/core/fluidSolver.ts`

- **File**: [`src/core/fluidSolver.ts`](../../src/core/fluidSolver.ts)
- **Total Lines**: `532`
- **Imports**: `1` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `12` · **Constants**: `1`



## Imports
- `L10–L10`: `import { clamp } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L24–L34` | `export DEFAULT_FLUID_PARAMS` | `export const DEFAULT_FLUID_PARAMS: FluidParams = {` |

## Types, Interfaces & Enums
### export interface `FluidParams` (`L12–L22`)
- **Body (9 lines)**: `viscosity: number; // momentum diffusion coefficient (0.0..0`, `diffusion: number; // scalar smoke/heat diffusion (0.0..0.00`, `vorticity: number; // curl confinement strength for rolling `, `buoyancy: number; // thermal lift / smoke advection multipli`, `smokeDensityScale: number; // emission scaling for visible p`, `windCoupling: number; // free-stream wind forcing strength (`, `pressureIterations: number; // Jacobi/Gauss-Seidel projectio`, `coolingRate: number; // exponential heat dissipation per sec`, `smokeFadeRate: number; // exponential smoke dissipation per `

### export interface `FluidGridState` (`L36–L69`)
- **Body (32 lines)**: `readonly width: number;`, `readonly height: number;`, `readonly size: number;`, `u: Float32Array;`, `v: Float32Array;`, `uPrev: Float32Array;`, `vPrev: Float32Array;`, `pressure: Float32Array;`, `divergence: Float32Array;`, `curl: Float32Array;`, `fuelGas: Float32Array; // pyrolyzing flame gas / liquid plas`, `fuelGasPrev: Float32Array;`, `temperature: Float32Array; // thermal buoyancy & blackbody h`, `temperaturePrev: Float32Array;`, `smoke: Float32Array; // incompressible soot/smoke plume dens`, `smokePrev: Float32Array;`, `coolantMist: Float32Array; // water / retardant mist downdra`, `coolantMistPrev: Float32Array;`

### export interface `FluidSourceInput` (`L71–L81`)
- **Body (9 lines)**: `fireStates: ArrayLike<number>;`, `intensities: ArrayLike<number>;`, `crownState?: ArrayLike<number>;`, `smolderHeat?: ArrayLike<number>;`, `retardantLevel?: ArrayLike<number>;`, `windSpeedMps: number;`, `windFromDeg: number;`, `precipitationMmPerHr?: number;`, `activeAerialUnits?: ReadonlyArray<{ row: number; col: number`

## Function, Class & Component Breakdown
### function `idx` (`L83–L85`, 3 lines)
```ts
function idx(x: number, y: number, w: number): number
```
- **Calls**: *(none)*

### export function `createFluidSolver` (`L87–L116`, 30 lines)
```ts
export function createFluidSolver(width = 64, height = 64): FluidGridState
```
- **Calls**: `Float32Array`, `Uint8Array`

### export function `setFluidTerrainObstacles` (`L119–L150`, 32 lines)
```ts
export function setFluidTerrainObstacles(state: FluidGridState, elevation: ArrayLike<number>): void
```
- **Comment**: Bake static terrain elevation gradients so fluid curls around ridges & channels up valleys.
- **Calls**: `clamp`, `hypot`, `idx`, `max`, `min`

### export function `resetFluidSolver` (`L152–L172`, 21 lines)
```ts
export function resetFluidSolver(state: FluidGridState): void
```
- **Calls**: `fill`

### function `setOpenWindBoundary` (`L174–L187`, 14 lines)
```ts
function setOpenWindBoundary(field: Float32Array, w: number, h: number, scale = 1.0): void
```
- **Calls**: `idx`

### function `linearSolve` (`L189–L209`, 21 lines)
```ts
function linearSolve(
  out: Float32Array,
  rhs: Float32Array,
  a: number,
  cInv: number,
  w: number,
  h: number,
  iterations: number,
  bndScale = 1.0,
): void
```
- **Calls**: `setOpenWindBoundary`

### function `diffuse` (`L211–L228`, 18 lines)
```ts
function diffuse(
  out: Float32Array,
  inp: Float32Array,
  diffCoeff: number,
  dt: number,
  w: number,
  h: number,
  iters: number,
  bndScale = 1.0,
): void
```
- **Calls**: `linearSolve`, `set`

### function `advect` (`L231–L263`, 33 lines)
```ts
function advect(
  out: Float32Array,
  inp: Float32Array,
  u: Float32Array,
  v: Float32Array,
  dt: number,
  w: number,
  h: number,
  bndScale = 0.0,
): void
```
- **Comment**: Semi-Lagrangian back-trace advection (unconditionally stable for strong wind gusts).
- **Calls**: `clamp`, `floor`, `idx`, `setOpenWindBoundary`

### function `applyVorticityConfinement` (`L266–L294`, 29 lines)
```ts
function applyVorticityConfinement(
  state: FluidGridState,
  strength: number,
  dt: number,
): void
```
- **Comment**: Fedkiw, Stam & Jensen (2001) Vorticity Confinement restoring crisp curling billows & eddies.
- **Calls**: `abs`, `hypot`

### function `project` (`L297–L333`, 37 lines)
```ts
function project(state: FluidGridState, iterations: number): number
```
- **Comment**: Helmholtz-Hodge projection enforcing real incompressible divergence-free flow (∇·u = 0).
- **Calls**: `abs`, `linearSolve`, `max`, `setOpenWindBoundary`

### export function `stepFluidSolver` (`L336–L500`, 165 lines)
```ts
export function stepFluidSolver(
  state: FluidGridState,
  sources: FluidSourceInput,
  dtRaw: number,
  params: FluidParams = DEFAULT_FLUID_PARAMS,
): void
```
- **Comment**: Step one full incompressible Navier-Stokes liquid/smoke simulation frame.
- **Calls**: `Advect`, `Confinement`, `Project`, `advect`, `applyVorticityConfinement`, `clamp`, `cos`, `deflection`, `diffuse`, `exp`, `floor`, `hypot`, `idx`, `max`, `min`, `project`, `round`, `set`, `sin`, `vector`

### export function `sampleFluidVelocity` (`L503–L507`, 5 lines)
```ts
export function sampleFluidVelocity(
  state: FluidGridState,
  colF: number,
  rowF: number,
): { u: number; v: number; smoke: number; temp: number; curl: number }
```
- **Comment**: Bilinear sample of Navier-Stokes velocity field at continuous grid coordinate (colF, rowF).
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Real-Time Incompressible Navier-Stokes Fluid Solver ("Stable Fluids", Jos Stam 1999)
   2 | // with Fedkiw/Stam/Jensen (2001) Vorticity Confinement & Boussinesq Thermal Buoyancy.
   3 | //
   4 | // Solves divergence-free fluid motion over a 64×64 grid (matching FIRELINE's DEM grid)
   5 | // for liquid-like fire tongues, curling Kelvin-Helmholtz smoke billows, orographic ridge
   6 | // deflection, eddy shedding, ember advection, and water/retardant mist downdrafts.
   7 | //
   8 | // Zero external dependencies; deterministic Float32Array math safe for Node & browser 60 FPS.
   9 | 
  10 | import { clamp } from "./rng";
  11 | 
  12 | export interface FluidParams {
  13 |   viscosity: number; // momentum diffusion coefficient (0.0..0.004)
  14 |   diffusion: number; // scalar smoke/heat diffusion (0.0..0.003)
  15 |   vorticity: number; // curl confinement strength for rolling billows (0..45)
  16 |   buoyancy: number; // thermal lift / smoke advection multiplier (0..3.5)
  17 |   smokeDensityScale: number; // emission scaling for visible plume thickness (0.2..2.5)
  18 |   windCoupling: number; // free-stream wind forcing strength (0.1..2.5)
  19 |   pressureIterations: number; // Jacobi/Gauss-Seidel projection passes (6..24)
  20 |   coolingRate: number; // exponential heat dissipation per second (0.15..1.6)
  21 |   smokeFadeRate: number; // exponential smoke dissipation per second (0.05..0.9)
  22 | }
  23 | 
  24 | export const DEFAULT_FLUID_PARAMS: FluidParams = {
  25 |   viscosity: 0.00035,
  26 |   diffusion: 0.00018,
  27 |   vorticity: 22.0,
  28 |   buoyancy: 1.55,
  29 |   smokeDensityScale: 1.15,
  30 |   windCoupling: 1.0,
  31 |   pressureIterations: 12,
  32 |   coolingRate: 0.62,
  33 |   smokeFadeRate: 0.22,
  34 | };
  35 | 
  36 | export interface FluidGridState {
  37 |   readonly width: number;
  38 |   readonly height: number;
  39 |   readonly size: number;
  40 |   // Horizontal & vertical velocities (cells / sec)
  41 |   u: Float32Array;
  42 |   v: Float32Array;
  43 |   uPrev: Float32Array;
  44 |   vPrev: Float32Array;
  45 |   // Pressure projection workspace
  46 |   pressure: Float32Array;
  47 |   divergence: Float32Array;
  48 |   curl: Float32Array;
  49 |   // Advected scalar fields (0..~2.5)
  50 |   fuelGas: Float32Array; // pyrolyzing flame gas / liquid plasma core
  51 |   fuelGasPrev: Float32Array;
  52 |   temperature: Float32Array; // thermal buoyancy & blackbody heat field
  53 |   temperaturePrev: Float32Array;
  54 |   smoke: Float32Array; // incompressible soot/smoke plume density
  55 |   smokePrev: Float32Array;
  56 |   coolantMist: Float32Array; // water / retardant mist downdraft field
  57 |   coolantMistPrev: Float32Array;
  58 |   // Static normalized terrain obstacle mask (0 = open, 1 = steep ridge deflecting flow)
  59 |   ridgeDrag: Float32Array;
  60 |   // Normalized terrain elevation slope gradient for orographic deflection
  61 |   slopeX: Float32Array;
  62 |   slopeY: Float32Array;
  63 |   // Packed RGBA Uint8 buffer (width*height*4) ready for WebGL DataTexture upload
  64 |   rgbaBuffer: Uint8Array;
  65 |   // Running diagnostics
  66 |   stepCount: number;
  67 |   maxSpeed: number;
  68 |   meanDivergence: number;
  69 | }
  70 | 
  71 | export interface FluidSourceInput {
  72 |   fireStates: ArrayLike<number>;
  73 |   intensities: ArrayLike<number>;
  74 |   crownState?: ArrayLike<number>;
  75 |   smolderHeat?: ArrayLike<number>;
  76 |   retardantLevel?: ArrayLike<number>;
  77 |   windSpeedMps: number;
  78 |   windFromDeg: number;
  79 |   precipitationMmPerHr?: number;
  80 |   activeAerialUnits?: ReadonlyArray<{ row: number; col: number; suppressing: boolean }>;
  81 | }
  82 | 
  83 | function idx(x: number, y: number, w: number): number {
  84 |   return y * w + x;
  85 | }
  86 | 
  87 | export function createFluidSolver(width = 64, height = 64): FluidGridState {
  88 |   const size = width * height;
  89 |   return {
  90 |     width,
  91 |     height,
  92 |     size,
  93 |     u: new Float32Array(size),
  94 |     v: new Float32Array(size),
  95 |     uPrev: new Float32Array(size),
  96 |     vPrev: new Float32Array(size),
  97 |     pressure: new Float32Array(size),
  98 |     divergence: new Float32Array(size),
  99 |     curl: new Float32Array(size),
 100 |     fuelGas: new Float32Array(size),
 101 |     fuelGasPrev: new Float32Array(size),
 102 |     temperature: new Float32Array(size),
 103 |     temperaturePrev: new Float32Array(size),
 104 |     smoke: new Float32Array(size),
 105 |     smokePrev: new Float32Array(size),
 106 |     coolantMist: new Float32Array(size),
 107 |     coolantMistPrev: new Float32Array(size),
 108 |     ridgeDrag: new Float32Array(size),
 109 |     slopeX: new Float32Array(size),
 110 |     slopeY: new Float32Array(size),
 111 |     rgbaBuffer: new Uint8Array(size * 4),
 112 |     stepCount: 0,
 113 |     maxSpeed: 0,
 114 |     meanDivergence: 0,
 115 |   };
 116 | }
 117 | 
 118 | /** Bake static terrain elevation gradients so fluid curls around ridges & channels up valleys. */
 119 | export function setFluidTerrainObstacles(state: FluidGridState, elevation: ArrayLike<number>): void {
 120 |   const { width: w, height: h } = state;
 121 |   let minE = Infinity;
 122 |   let maxE = -Infinity;
 123 |   for (let i = 0; i < state.size; i++) {
 124 |     const e = elevation[i] ?? 0;
 125 |     if (e < minE) minE = e;
 126 |     if (e > maxE) maxE = e;
 127 |   }
 128 |   const span = Math.max(1, maxE - minE);
 129 | 
 130 |   for (let y = 0; y < h; y++) {
 131 |     const y0 = Math.max(0, y - 1);
 132 |     const y1 = Math.min(h - 1, y + 1);
 133 |     for (let x = 0; x < w; x++) {
 134 |       const x0 = Math.max(0, x - 1);
 135 |       const x1 = Math.min(w - 1, x + 1);
 136 |       const i = idx(x, y, w);
 137 |       const eL = elevation[idx(x0, y, w)] ?? 0;
 138 |       const eR = elevation[idx(x1, y, w)] ?? 0;
 139 |       const eU = elevation[idx(x, y0, w)] ?? 0;
 140 |       const eD = elevation[idx(x, y1, w)] ?? 0;
 141 |       const gx = (eR - eL) / (2 * 100);
 142 |       const gy = (eD - eU) / (2 * 100);
 143 |       state.slopeX[i] = clamp(gx, -1.2, 1.2);
 144 |       state.slopeY[i] = clamp(gy, -1.2, 1.2);
 145 |       const normH = ((elevation[i] ?? minE) - minE) / span;
 146 |       const gradMag = Math.hypot(gx, gy);
 147 |       state.ridgeDrag[i] = clamp(gradMag * 0.42 + Math.max(0, normH - 0.72) * 0.35, 0, 0.55);
 148 |     }
 149 |   }
 150 | }
 151 | 
 152 | export function resetFluidSolver(state: FluidGridState): void {
 153 |   state.u.fill(0);
 154 |   state.v.fill(0);
 155 |   state.uPrev.fill(0);
 156 |   state.vPrev.fill(0);
 157 |   state.pressure.fill(0);
 158 |   state.divergence.fill(0);
 159 |   state.curl.fill(0);
 160 |   state.fuelGas.fill(0);
 161 |   state.fuelGasPrev.fill(0);
 162 |   state.temperature.fill(0);
 163 |   state.temperaturePrev.fill(0);
 164 |   state.smoke.fill(0);
 165 |   state.smokePrev.fill(0);
 166 |   state.coolantMist.fill(0);
 167 |   state.coolantMistPrev.fill(0);
 168 |   state.rgbaBuffer.fill(0);
 169 |   state.stepCount = 0;
 170 |   state.maxSpeed = 0;
 171 |   state.meanDivergence = 0;
 172 | }
 173 | 
 174 | function setOpenWindBoundary(field: Float32Array, w: number, h: number, scale = 1.0): void {
 175 |   for (let x = 1; x < w - 1; x++) {
 176 |     field[idx(x, 0, w)] = field[idx(x, 1, w)] * scale;
 177 |     field[idx(x, h - 1, w)] = field[idx(x, h - 2, w)] * scale;
 178 |   }
 179 |   for (let y = 1; y < h - 1; y++) {
 180 |     field[idx(0, y, w)] = field[idx(1, y, w)] * scale;
 181 |     field[idx(w - 1, y, w)] = field[idx(w - 2, y, w)] * scale;
 182 |   }
 183 |   field[0] = 0.5 * (field[1] + field[w]);
 184 |   field[w - 1] = 0.5 * (field[w - 2] + field[idx(w - 1, 1, w)]);
 185 |   field[idx(0, h - 1, w)] = 0.5 * (field[idx(1, h - 1, w)] + field[idx(0, h - 2, w)]);
 186 |   field[idx(w - 1, h - 1, w)] = 0.5 * (field[idx(w - 2, h - 1, w)] + field[idx(w - 1, h - 2, w)]);
 187 | }
 188 | 
 189 | function linearSolve(
 190 |   out: Float32Array,
 191 |   rhs: Float32Array,
 192 |   a: number,
 193 |   cInv: number,
 194 |   w: number,
 195 |   h: number,
 196 |   iterations: number,
 197 |   bndScale = 1.0,
 198 | ): void {
 199 |   for (let k = 0; k < iterations; k++) {
 200 |     for (let y = 1; y < h - 1; y++) {
 201 |       const rowOff = y * w;
 202 |       for (let x = 1; x < w - 1; x++) {
 203 |         const i = rowOff + x;
 204 |         out[i] = (rhs[i] + a * (out[i - 1] + out[i + 1] + out[i - w] + out[i + w])) * cInv;
 205 |       }
 206 |     }
 207 |     setOpenWindBoundary(out, w, h, bndScale);
 208 |   }
 209 | }
 210 | 
 211 | function diffuse(
 212 |   out: Float32Array,
 213 |   inp: Float32Array,
 214 |   diffCoeff: number,
 215 |   dt: number,
 216 |   w: number,
 217 |   h: number,
 218 |   iters: number,
 219 |   bndScale = 1.0,
 220 | ): void {
 221 |   if (diffCoeff <= 1e-7) {
 222 |     out.set(inp);
 223 |     return;
 224 |   }
 225 |   const a = dt * diffCoeff * (w - 2) * (h - 2);
 226 |   const cInv = 1 / (1 + 4 * a);
 227 |   linearSolve(out, inp, a, cInv, w, h, iters, bndScale);
 228 | }
 229 | 
 230 | /** Semi-Lagrangian back-trace advection (unconditionally stable for strong wind gusts). */
 231 | function advect(
 232 |   out: Float32Array,
 233 |   inp: Float32Array,
 234 |   u: Float32Array,
 235 |   v: Float32Array,
 236 |   dt: number,
 237 |   w: number,
 238 |   h: number,
 239 |   bndScale = 0.0,
 240 | ): void {
 241 |   const maxX = w - 1.5;
 242 |   const maxY = h - 1.5;
 243 |   for (let y = 1; y < h - 1; y++) {
 244 |     const rowOff = y * w;
 245 |     for (let x = 1; x < w - 1; x++) {
 246 |       const i = rowOff + x;
 247 |       const sx = clamp(x - dt * u[i], 0.5, maxX);
 248 |       const sy = clamp(y - dt * v[i], 0.5, maxY);
 249 |       const x0 = Math.floor(sx);
 250 |       const y0 = Math.floor(sy);
 251 |       const x1 = x0 + 1;
 252 |       const y1 = y0 + 1;
 253 |       const tx = sx - x0;
 254 |       const ty = sy - y0;
 255 |       const tx0 = 1 - tx;
 256 |       const ty0 = 1 - ty;
 257 |       out[i] =
 258 |         ty0 * (tx0 * inp[idx(x0, y0, w)] + tx * inp[idx(x1, y0, w)]) +
 259 |         ty * (tx0 * inp[idx(x0, y1, w)] + tx * inp[idx(x1, y1, w)]);
 260 |     }
 261 |   }
 262 |   setOpenWindBoundary(out, w, h, bndScale);
 263 | }
 264 | 
 265 | /** Fedkiw, Stam & Jensen (2001) Vorticity Confinement restoring crisp curling billows & eddies. */
 266 | function applyVorticityConfinement(
 267 |   state: FluidGridState,
 268 |   strength: number,
 269 |   dt: number,
 270 | ): void {
 271 |   if (strength <= 0.01) return;
 272 |   const { width: w, height: h, u, v, curl } = state;
 273 |   for (let y = 1; y < h - 1; y++) {
 274 |     const rowOff = y * w;
 275 |     for (let x = 1; x < w - 1; x++) {
 276 |       const i = rowOff + x;
 277 |       curl[i] = 0.5 * ((v[i + 1] - v[i - 1]) - (u[i + w] - u[i - w]));
 278 |     }
 279 |   }
 280 |   for (let y = 2; y < h - 2; y++) {
 281 |     const rowOff = y * w;
 282 |     for (let x = 2; x < w - 2; x++) {
 283 |       const i = rowOff + x;
 284 |       const dwDx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]);
 285 |       const dwDy = Math.abs(curl[i + w]) - Math.abs(curl[i - w]);
 286 |       const len = Math.hypot(dwDx, dwDy) + 1e-5;
 287 |       const nx = dwDx / len;
 288 |       const ny = dwDy / len;
 289 |       const omg = curl[i];
 290 |       u[i] += dt * strength * ny * omg * 0.08;
 291 |       v[i] += dt * strength * -nx * omg * 0.08;
 292 |     }
 293 |   }
 294 | }
 295 | 
 296 | /** Helmholtz-Hodge projection enforcing real incompressible divergence-free flow (∇·u = 0). */
 297 | function project(state: FluidGridState, iterations: number): number {
 298 |   const { width: w, height: h, u, v, pressure, divergence } = state;
 299 |   let divSum = 0;
 300 |   for (let y = 1; y < h - 1; y++) {
 301 |     const rowOff = y * w;
 302 |     for (let x = 1; x < w - 1; x++) {
 303 |       const i = rowOff + x;
 304 |       const d = -0.5 * (u[i + 1] - u[i - 1] + v[i + w] - v[i - w]);
 305 |       divergence[i] = d;
 306 |       pressure[i] = 0;
 307 |     }
 308 |   }
 309 |   setOpenWindBoundary(divergence, w, h, 0);
 310 |   setOpenWindBoundary(pressure, w, h, 1);
 311 | 
 312 |   linearSolve(pressure, divergence, 1.0, 0.25, w, h, iterations, 1);
 313 | 
 314 |   for (let y = 1; y < h - 1; y++) {
 315 |     const rowOff = y * w;
 316 |     for (let x = 1; x < w - 1; x++) {
 317 |       const i = rowOff + x;
 318 |       u[i] -= 0.5 * (pressure[i + 1] - pressure[i - 1]);
 319 |       v[i] -= 0.5 * (pressure[i + w] - pressure[i - w]);
 320 |     }
 321 |   }
 322 |   setOpenWindBoundary(u, w, h, 0.92);
 323 |   setOpenWindBoundary(v, w, h, 0.92);
 324 | 
 325 |   for (let y = 1; y < h - 1; y++) {
 326 |     const rowOff = y * w;
 327 |     for (let x = 1; x < w - 1; x++) {
 328 |       const i = rowOff + x;
 329 |       divSum += Math.abs(0.5 * (u[i + 1] - u[i - 1] + v[i + w] - v[i - w]));
 330 |     }
 331 |   }
 332 |   return divSum / Math.max(1, (w - 2) * (h - 2));
 333 | }
 334 | 
 335 | /** Step one full incompressible Navier-Stokes liquid/smoke simulation frame. */
 336 | export function stepFluidSolver(
 337 |   state: FluidGridState,
 338 |   sources: FluidSourceInput,
 339 |   dtRaw: number,
 340 |   params: FluidParams = DEFAULT_FLUID_PARAMS,
 341 | ): void {
 342 |   const dt = clamp(dtRaw, 0.004, 0.05);
 343 |   const { width: w, height: h, size } = state;
 344 | 
 345 |   // Ambient wind forcing vector (grid coordinates: +x = East/col, +y = South/row)
 346 |   const windToRad = ((sources.windFromDeg + 180) * Math.PI) / 180;
 347 |   const windSpeedCells = clamp(sources.windSpeedMps * 0.48 * params.windCoupling, 0.15, 16.0);
 348 |   const wx = Math.sin(windToRad) * windSpeedCells;
 349 |   const wy = -Math.cos(windToRad) * windSpeedCells;
 350 |   const rainMm = sources.precipitationMmPerHr ?? 0;
 351 | 
 352 |   // 1. Inject wildfire combustion sources, terrain deflection, buoyancy & suppression mist
 353 |   const stepPhase = state.stepCount * 0.17;
 354 |   for (let y = 1; y < h - 1; y++) {
 355 |     const rowOff = y * w;
 356 |     for (let x = 1; x < w - 1; x++) {
 357 |       const i = rowOff + x;
 358 |       const fs = sources.fireStates[i] ?? 0;
 359 |       const inten = sources.intensities[i] ?? 0;
 360 |       const crown = sources.crownState?.[i] ?? 0;
 361 |       const smolder = sources.smolderHeat?.[i] ?? 0;
 362 |       const ret = sources.retardantLevel?.[i] ?? 0;
 363 | 
 364 |       // Gently nudge fluid toward ambient wind while letting vortices & fire plumes fight back
 365 |       const drag = state.ridgeDrag[i];
 366 |       const couple = dt * (1.35 + drag * 0.6);
 367 |       state.u[i] += (wx * (1 - drag * 0.42) - state.u[i]) * couple;
 368 |       state.v[i] += (wy * (1 - drag * 0.42) - state.v[i]) * couple;
 369 | 
 370 |       // Orographic slope deflection (air climbs ridges & splits tangentially around peaks)
 371 |       const localDot = state.u[i] * state.slopeX[i] + state.v[i] * state.slopeY[i];
 372 |       if (localDot > 0) {
 373 |         state.u[i] -= state.slopeX[i] * localDot * dt * 2.2;
 374 |         state.v[i] -= state.slopeY[i] * localDot * dt * 2.2;
 375 |       }
 376 | 
 377 |       if (fs === 2 || fs === 1) {
 378 |         const normI = clamp(inten / 2400, 0.18, 2.2);
 379 |         const crownBoost = crown >= 3 ? 1.55 : crown === 2 ? 1.25 : 1.0;
 380 |         const heatSrc = normI * crownBoost;
 381 | 
 382 |         state.fuelGas[i] = Math.min(2.4, state.fuelGas[i] + dt * 2.8 * heatSrc);
 383 |         state.temperature[i] = Math.min(2.6, state.temperature[i] + dt * 3.1 * heatSrc);
 384 |         state.smoke[i] = Math.min(
 385 |           2.6,
 386 |           state.smoke[i] + dt * 1.65 * params.smokeDensityScale * heatSrc,
 387 |         );
 388 | 
 389 |         // Deterministic turbulent plume swirl right at flame front for organic liquid licking
 390 |         const flickAngle = Math.sin(stepPhase + x * 0.85 + y * 0.63) * 1.35;
 391 |         const burst = dt * (4.2 + heatSrc * 3.8) * params.buoyancy;
 392 |         state.u[i] += (Math.sin(windToRad + flickAngle) * 0.65 - state.slopeX[i] * 0.8) * burst;
 393 |         state.v[i] += (-Math.cos(windToRad + flickAngle) * 0.65 - state.slopeY[i] * 0.8) * burst;
 394 |       } else if (fs === 3 && smolder > 12) {
 395 |         const s = smolder / 100;
 396 |         state.temperature[i] = Math.min(1.2, state.temperature[i] + dt * 0.55 * s);
 397 |         state.smoke[i] = Math.min(1.4, state.smoke[i] + dt * 0.45 * params.smokeDensityScale * s);
 398 |       }
 399 | 
 400 |       // Cool mist / rain / retardant quenching
 401 |       if (ret > 20 || rainMm > 0) {
 402 |         const quench = dt * (rainMm * 0.08 + (ret > 20 ? 0.35 : 0));
 403 |         state.coolantMist[i] = Math.min(1.5, state.coolantMist[i] + quench);
 404 |         state.temperature[i] *= Math.max(0.25, 1 - quench * 0.75);
 405 |         state.fuelGas[i] *= Math.max(0.2, 1 - quench * 0.85);
 406 |       }
 407 | 
 408 |       // Boussinesq radial expansion: hot plumes push outward from nearby cooler air
 409 |       const tGradX = state.temperature[i + 1] - state.temperature[i - 1];
 410 |       const tGradY = state.temperature[i + w] - state.temperature[i - w];
 411 |       state.u[i] -= tGradX * dt * 1.2 * params.buoyancy;
 412 |       state.v[i] -= tGradY * dt * 1.2 * params.buoyancy;
 413 |     }
 414 |   }
 415 | 
 416 |   // Helicopter rotor wash + retardant drop downdraft vortices
 417 |   if (sources.activeAerialUnits) {
 418 |     for (const u of sources.activeAerialUnits) {
 419 |       if (!u.suppressing) continue;
 420 |       const cx = clamp(Math.round(u.col), 2, w - 3);
 421 |       const cy = clamp(Math.round(u.row), 2, h - 3);
 422 |       for (let dy = -2; dy <= 2; dy++) {
 423 |         for (let dx = -2; dx <= 2; dx++) {
 424 |           const d = Math.hypot(dx, dy);
 425 |           if (d > 2.2 || d < 0.01) continue;
 426 |           const i = idx(cx + dx, cy + dy, w);
 427 |           const push = dt * 11.5 * (1 - d / 2.4);
 428 |           state.u[i] += (dx / d) * push;
 429 |           state.v[i] += (dy / d) * push;
 430 |           state.coolantMist[i] = Math.min(2.0, state.coolantMist[i] + dt * 2.4);
 431 |           state.fuelGas[i] *= 0.78;
 432 |         }
 433 |       }
 434 |     }
 435 |   }
 436 | 
 437 |   // 2. Vorticity Confinement (creates lush swirling eddies & liquid flame curls)
 438 |   applyVorticityConfinement(state, params.vorticity, dt);
 439 | 
 440 |   // 3. Momentum Diffuse -> Project -> Advect -> Project (Stam 1999 Stable Fluids)
 441 |   diffuse(state.uPrev, state.u, params.viscosity, dt, w, h, 4, 0.92);
 442 |   diffuse(state.vPrev, state.v, params.viscosity, dt, w, h, 4, 0.92);
 443 |   state.u.set(state.uPrev);
 444 |   state.v.set(state.vPrev);
 445 |   project(state, Math.max(4, Math.floor(params.pressureIterations * 0.6)));
 446 | 
 447 |   advect(state.uPrev, state.u, state.u, state.v, dt, w, h, 0.9);
 448 |   advect(state.vPrev, state.v, state.u, state.v, dt, w, h, 0.9);
 449 |   state.u.set(state.uPrev);
 450 |   state.v.set(state.vPrev);
 451 |   state.meanDivergence = project(state, params.pressureIterations);
 452 | 
 453 |   // 4. Scalar Diffuse -> Advect (fuelGas, temperature, smoke, coolantMist)
 454 |   diffuse(state.fuelGasPrev, state.fuelGas, params.diffusion * 0.6, dt, w, h, 3, 0);
 455 |   advect(state.fuelGas, state.fuelGasPrev, state.u, state.v, dt, w, h, 0);
 456 | 
 457 |   diffuse(state.temperaturePrev, state.temperature, params.diffusion, dt, w, h, 3, 0);
 458 |   advect(state.temperature, state.temperaturePrev, state.u, state.v, dt, w, h, 0);
 459 | 
 460 |   diffuse(state.smokePrev, state.smoke, params.diffusion * 1.4, dt, w, h, 3, 0);
 461 |   advect(state.smoke, state.smokePrev, state.u, state.v, dt, w, h, 0);
 462 | 
 463 |   diffuse(state.coolantMistPrev, state.coolantMist, params.diffusion * 1.1, dt, w, h, 3, 0);
 464 |   advect(state.coolantMist, state.coolantMistPrev, state.u, state.v, dt, w, h, 0);
 465 | 
 466 |   // 5. Pyrolysis combustion + cooling/dissipation + pack RGBA texture for GPU
 467 |   const coolDecay = Math.exp(-params.coolingRate * dt);
 468 |   const fuelDecay = Math.exp(-1.15 * dt);
 469 |   const smokeDecay = Math.exp(-params.smokeFadeRate * dt * (1 + rainMm * 0.08));
 470 |   const mistDecay = Math.exp(-0.85 * dt);
 471 | 
 472 |   let maxSpd = 0;
 473 |   for (let i = 0; i < size; i++) {
 474 |     const spd = Math.hypot(state.u[i], state.v[i]);
 475 |     if (spd > maxSpd) maxSpd = spd;
 476 | 
 477 |     // Velocity safety clamp (prevents NaN / explosion under extreme parameter edits)
 478 |     if (spd > 28) {
 479 |       const s = 28 / spd;
 480 |       state.u[i] *= s;
 481 |       state.v[i] *= s;
 482 |     }
 483 | 
 484 |     // Combustion converts pyrolyzed gas into heat + curling soot
 485 |     const burn = Math.min(state.fuelGas[i], dt * 0.9 * state.fuelGas[i]);
 486 |     state.fuelGas[i] = clamp(state.fuelGas[i] * fuelDecay, 0, 3.0);
 487 |     state.temperature[i] = clamp((state.temperature[i] + burn * 0.35) * coolDecay, 0, 3.0);
 488 |     state.smoke[i] = clamp((state.smoke[i] + burn * 0.4) * smokeDecay, 0, 3.0);
 489 |     state.coolantMist[i] = clamp(state.coolantMist[i] * mistDecay, 0, 2.5);
 490 | 
 491 |     const o = i * 4;
 492 |     state.rgbaBuffer[o] = Math.round(clamp(state.fuelGas[i] * 0.55, 0, 1) * 255);
 493 |     state.rgbaBuffer[o + 1] = Math.round(clamp(state.temperature[i] * 0.52, 0, 1) * 255);
 494 |     state.rgbaBuffer[o + 2] = Math.round(clamp(state.smoke[i] * 0.55, 0, 1) * 255);
 495 |     state.rgbaBuffer[o + 3] = Math.round(clamp(state.coolantMist[i] * 0.72, 0, 1) * 255);
 496 |   }
 497 | 
 498 |   state.maxSpeed = maxSpd;
 499 |   state.stepCount += 1;
 500 | }
 501 | 
 502 | /** Bilinear sample of Navier-Stokes velocity field at continuous grid coordinate (colF, rowF). */
 503 | export function sampleFluidVelocity(
 504 |   state: FluidGridState,
 505 |   colF: number,
 506 |   rowF: number,
 507 | ): { u: number; v: number; smoke: number; temp: number; curl: number } {
 508 |   const { width: w, height: h } = state;
 509 |   const sx = clamp(colF, 0, w - 1.001);
 510 |   const sy = clamp(rowF, 0, h - 1.001);
 511 |   const x0 = Math.floor(sx);
 512 |   const y0 = Math.floor(sy);
 513 |   const x1 = Math.min(w - 1, x0 + 1);
 514 |   const y1 = Math.min(h - 1, y0 + 1);
 515 |   const tx = sx - x0;
 516 |   const ty = sy - y0;
 517 |   const i00 = idx(x0, y0, w);
 518 |   const i10 = idx(x1, y0, w);
 519 |   const i01 = idx(x0, y1, w);
 520 |   const i11 = idx(x1, y1, w);
 521 |   const bilerp = (arr: Float32Array) =>
 522 |     (1 - ty) * ((1 - tx) * arr[i00] + tx * arr[i10]) +
 523 |     ty * ((1 - tx) * arr[i01] + tx * arr[i11]);
 524 |   return {
 525 |     u: bilerp(state.u),
 526 |     v: bilerp(state.v),
 527 |     smoke: bilerp(state.smoke),
 528 |     temp: bilerp(state.temperature),
 529 |     curl: bilerp(state.curl),
 530 |   };
 531 | }
 532 | 
```
