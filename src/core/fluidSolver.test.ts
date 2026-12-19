import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_FLUID_PARAMS,
  createFluidSolver,
  resetFluidSolver,
  sampleFluidVelocity,
  setFluidTerrainObstacles,
  stepFluidSolver,
} from "./fluidSolver";
import { AlexControlActionSchema, parseAlexControlCommands } from "./alexControl";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";

test("Stable Fluids solver injects fire fuel/temp/smoke, advects downwind, and stays bounded/NaN-free", () => {
  const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026")!;
  const solver = createFluidSolver(64, 64);
  setFluidTerrainObstacles(solver, ds.elevation);

  const fireStates = new Uint8Array(4096);
  const intensities = new Float32Array(4096);
  const centerIdx = 32 * 64 + 32;
  fireStates[centerIdx] = 2; // BURNING
  intensities[centerIdx] = 3200;

  // Wind blowing FROM 270 (West) -> TOWARD East (+x)
  for (let s = 0; s < 25; s++) {
    stepFluidSolver(
      solver,
      {
        fireStates,
        intensities,
        windSpeedMps: 14,
        windFromDeg: 270,
        precipitationMmPerHr: 0,
      },
      0.032,
      DEFAULT_FLUID_PARAMS,
    );
  }

  assert.equal(solver.stepCount, 25);
  assert.ok(Number.isFinite(solver.maxSpeed) && solver.maxSpeed > 0.5 && solver.maxSpeed <= 28.01);
  assert.ok(Number.isFinite(solver.meanDivergence));

  // Verify smoke advected downwind (+col / East) rather than upwind (-col / West)
  const downwind = sampleFluidVelocity(solver, 38, 32);
  const upwind = sampleFluidVelocity(solver, 26, 32);
  assert.ok(downwind.smoke > upwind.smoke, `Expected downwind smoke (${downwind.smoke}) > upwind (${upwind.smoke})`);
  assert.ok(downwind.u > 0, `Expected eastward fluid velocity, got ${downwind.u}`);

  // Reset zeroes all fields
  resetFluidSolver(solver);
  assert.equal(solver.stepCount, 0);
  assert.equal(solver.smoke[centerIdx], 0);
  assert.equal(solver.rgbaBuffer[centerIdx * 4], 0);
});

test("Rain and aerial helicopter rotor wash inject coolant mist and suppress fuel gas", () => {
  const solver = createFluidSolver(64, 64);
  const fireStates = new Uint8Array(4096);
  const intensities = new Float32Array(4096);
  const i = 20 * 64 + 20;
  fireStates[i] = 2;
  intensities[i] = 2500;

  stepFluidSolver(
    solver,
    {
      fireStates,
      intensities,
      windSpeedMps: 6,
      windFromDeg: 180,
      precipitationMmPerHr: 22,
      activeAerialUnits: [{ row: 20, col: 20, suppressing: true }],
    },
    0.03,
  );
  assert.ok(solver.coolantMist[i] > 0.05);
  assert.ok(solver.rgbaBuffer[i * 4 + 3] > 0);
});

test("Pressure projection maintains low divergence under extreme vorticity & wind gusts", () => {
  const solver = createFluidSolver(64, 64);
  const fireStates = new Uint8Array(4096);
  const intensities = new Float32Array(4096);
  fireStates[30 * 64 + 30] = 2;
  intensities[30 * 64 + 30] = 5200;

  for (let k = 0; k < 15; k++) {
    stepFluidSolver(
      solver,
      { fireStates, intensities, windSpeedMps: 28, windFromDeg: 225 },
      0.04,
      { ...DEFAULT_FLUID_PARAMS, vorticity: 42, buoyancy: 3.0, pressureIterations: 16 },
    );
  }
  assert.ok(solver.meanDivergence < 0.35, `Divergence too high: ${solver.meanDivergence}`);
});

test("ALEX full-control parser covers Live Lab, liquid fluid CFD, brushes, weather, camera, and mission", () => {
  const r1 = parseAlexControlCommands("open live lab 3d and max liquid turbulence");
  assert.ok(r1.actions.some((a) => a.type === "enter_live_lab" && a.viewMode === "3d"));
  assert.ok(r1.actions.some((a) => a.type === "set_fluid_params" && a.vorticity === 40 && a.enableFluid === true));

  const r2 = parseAlexControlCommands("ignite spot at row 30 col 38");
  assert.ok(r2.actions.some((a) => a.type === "apply_brush" && a.mode === "ignite" && a.row === 30 && a.col === 38));

  const r3 = parseAlexControlCommands("drop retardant at 32 35 and flip wind 180");
  assert.ok(r3.actions.some((a) => a.type === "apply_brush" && a.mode === "retardant" && a.row === 32 && a.col === 35));
  assert.ok(r3.actions.some((a) => a.type === "set_weather" && a.preset === "flip180"));

  const r4 = parseAlexControlCommands("night thermal mode with voxel style and auto orbit");
  assert.ok(
    r4.actions.some(
      (a) => a.type === "set_render_style" && a.timeOfDay === "night" && a.style === "voxel" && a.autoOrbit === true,
    ),
  );

  const r5 = parseAlexControlCommands("trigger wind shift disruption");
  assert.ok(r5.actions.some((a) => a.type === "mission_control" && a.action === "disrupt"));

  // Every emitted action validates strictly against Zod schema
  for (const act of [...r1.actions, ...r2.actions, ...r3.actions, ...r4.actions, ...r5.actions]) {
    assert.equal(AlexControlActionSchema.safeParse(act).success, true);
  }
});
