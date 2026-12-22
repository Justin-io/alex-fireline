# Line-by-Line Atlas: `src/core/fluidSolver.test.ts`

- **File**: [`src/core/fluidSolver.test.ts`](../../src/core/fluidSolver.test.ts)
- **Total Lines**: `127`
- **Imports**: `5` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `4`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L10`: `import {   DEFAULT_FLUID_PARAMS,   createFluidSolver,   resetFluidSolver,   sampleFluidVelocity,   setFluidTerrainObstacles,   stepFluidSolver, }`
- `L11–L11`: `import { AlexControlActionSchema, parseAlexControlCommands } from "./alexControl";`
- `L12–L12`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L14–L56` | Stable Fluids solver injects fire fuel/temp/smoke, advects downwind, and stays bounded/NaN-free |
| `L58–L80` | Rain and aerial helicopter rotor wash inject coolant mist and suppress fuel gas |
| `L82–L98` | Pressure projection maintains low divergence under extreme vorticity & wind gusts |
| `L100–L126` | ALEX full-control parser covers Live Lab, liquid fluid CFD, brushes, weather, camera, and mission |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import {
   4 |   DEFAULT_FLUID_PARAMS,
   5 |   createFluidSolver,
   6 |   resetFluidSolver,
   7 |   sampleFluidVelocity,
   8 |   setFluidTerrainObstacles,
   9 |   stepFluidSolver,
  10 | } from "./fluidSolver";
  11 | import { AlexControlActionSchema, parseAlexControlCommands } from "./alexControl";
  12 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
  13 | 
  14 | test("Stable Fluids solver injects fire fuel/temp/smoke, advects downwind, and stays bounded/NaN-free", () => {
  15 |   const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026")!;
  16 |   const solver = createFluidSolver(64, 64);
  17 |   setFluidTerrainObstacles(solver, ds.elevation);
  18 | 
  19 |   const fireStates = new Uint8Array(4096);
  20 |   const intensities = new Float32Array(4096);
  21 |   const centerIdx = 32 * 64 + 32;
  22 |   fireStates[centerIdx] = 2; // BURNING
  23 |   intensities[centerIdx] = 3200;
  24 | 
  25 |   // Wind blowing FROM 270 (West) -> TOWARD East (+x)
  26 |   for (let s = 0; s < 25; s++) {
  27 |     stepFluidSolver(
  28 |       solver,
  29 |       {
  30 |         fireStates,
  31 |         intensities,
  32 |         windSpeedMps: 14,
  33 |         windFromDeg: 270,
  34 |         precipitationMmPerHr: 0,
  35 |       },
  36 |       0.032,
  37 |       DEFAULT_FLUID_PARAMS,
  38 |     );
  39 |   }
  40 | 
  41 |   assert.equal(solver.stepCount, 25);
  42 |   assert.ok(Number.isFinite(solver.maxSpeed) && solver.maxSpeed > 0.5 && solver.maxSpeed <= 28.01);
  43 |   assert.ok(Number.isFinite(solver.meanDivergence));
  44 | 
  45 |   // Verify smoke advected downwind (+col / East) rather than upwind (-col / West)
  46 |   const downwind = sampleFluidVelocity(solver, 38, 32);
  47 |   const upwind = sampleFluidVelocity(solver, 26, 32);
  48 |   assert.ok(downwind.smoke > upwind.smoke, `Expected downwind smoke (${downwind.smoke}) > upwind (${upwind.smoke})`);
  49 |   assert.ok(downwind.u > 0, `Expected eastward fluid velocity, got ${downwind.u}`);
  50 | 
  51 |   // Reset zeroes all fields
  52 |   resetFluidSolver(solver);
  53 |   assert.equal(solver.stepCount, 0);
  54 |   assert.equal(solver.smoke[centerIdx], 0);
  55 |   assert.equal(solver.rgbaBuffer[centerIdx * 4], 0);
  56 | });
  57 | 
  58 | test("Rain and aerial helicopter rotor wash inject coolant mist and suppress fuel gas", () => {
  59 |   const solver = createFluidSolver(64, 64);
  60 |   const fireStates = new Uint8Array(4096);
  61 |   const intensities = new Float32Array(4096);
  62 |   const i = 20 * 64 + 20;
  63 |   fireStates[i] = 2;
  64 |   intensities[i] = 2500;
  65 | 
  66 |   stepFluidSolver(
  67 |     solver,
  68 |     {
  69 |       fireStates,
  70 |       intensities,
  71 |       windSpeedMps: 6,
  72 |       windFromDeg: 180,
  73 |       precipitationMmPerHr: 22,
  74 |       activeAerialUnits: [{ row: 20, col: 20, suppressing: true }],
  75 |     },
  76 |     0.03,
  77 |   );
  78 |   assert.ok(solver.coolantMist[i] > 0.05);
  79 |   assert.ok(solver.rgbaBuffer[i * 4 + 3] > 0);
  80 | });
  81 | 
  82 | test("Pressure projection maintains low divergence under extreme vorticity & wind gusts", () => {
  83 |   const solver = createFluidSolver(64, 64);
  84 |   const fireStates = new Uint8Array(4096);
  85 |   const intensities = new Float32Array(4096);
  86 |   fireStates[30 * 64 + 30] = 2;
  87 |   intensities[30 * 64 + 30] = 5200;
  88 | 
  89 |   for (let k = 0; k < 15; k++) {
  90 |     stepFluidSolver(
  91 |       solver,
  92 |       { fireStates, intensities, windSpeedMps: 28, windFromDeg: 225 },
  93 |       0.04,
  94 |       { ...DEFAULT_FLUID_PARAMS, vorticity: 42, buoyancy: 3.0, pressureIterations: 16 },
  95 |     );
  96 |   }
  97 |   assert.ok(solver.meanDivergence < 0.35, `Divergence too high: ${solver.meanDivergence}`);
  98 | });
  99 | 
 100 | test("ALEX full-control parser covers Live Lab, liquid fluid CFD, brushes, weather, camera, and mission", () => {
 101 |   const r1 = parseAlexControlCommands("open live lab 3d and max liquid turbulence");
 102 |   assert.ok(r1.actions.some((a) => a.type === "enter_live_lab" && a.viewMode === "3d"));
 103 |   assert.ok(r1.actions.some((a) => a.type === "set_fluid_params" && a.vorticity === 40 && a.enableFluid === true));
 104 | 
 105 |   const r2 = parseAlexControlCommands("ignite spot at row 30 col 38");
 106 |   assert.ok(r2.actions.some((a) => a.type === "apply_brush" && a.mode === "ignite" && a.row === 30 && a.col === 38));
 107 | 
 108 |   const r3 = parseAlexControlCommands("drop retardant at 32 35 and flip wind 180");
 109 |   assert.ok(r3.actions.some((a) => a.type === "apply_brush" && a.mode === "retardant" && a.row === 32 && a.col === 35));
 110 |   assert.ok(r3.actions.some((a) => a.type === "set_weather" && a.preset === "flip180"));
 111 | 
 112 |   const r4 = parseAlexControlCommands("night thermal mode with voxel style and auto orbit");
 113 |   assert.ok(
 114 |     r4.actions.some(
 115 |       (a) => a.type === "set_render_style" && a.timeOfDay === "night" && a.style === "voxel" && a.autoOrbit === true,
 116 |     ),
 117 |   );
 118 | 
 119 |   const r5 = parseAlexControlCommands("trigger wind shift disruption");
 120 |   assert.ok(r5.actions.some((a) => a.type === "mission_control" && a.action === "disrupt"));
 121 | 
 122 |   // Every emitted action validates strictly against Zod schema
 123 |   for (const act of [...r1.actions, ...r2.actions, ...r3.actions, ...r4.actions, ...r5.actions]) {
 124 |     assert.equal(AlexControlActionSchema.safeParse(act).success, true);
 125 |   }
 126 | });
 127 | 
```
