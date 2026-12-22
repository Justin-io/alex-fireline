# Line-by-Line Atlas: `src/core/firePhysicsAdvanced.test.ts`

- **File**: [`src/core/firePhysicsAdvanced.test.ts`](../../src/core/firePhysicsAdvanced.test.ts)
- **Total Lines**: `275`
- **Imports**: `8` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `0`

- **Tests**: `6`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L3`: `import { TOTAL_CELLS, VegetationClass } from "./contracts";`
- `L4–L4`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L5–L20`: `import {   CROWN_STATE,   classifyCrownFireRegime,   computeCriticalCrownIntensity,   computeDynamicCellMoisture,   computeEllipticalLengthToBrea`
- `L21–L21`: `import { FIRE_STATE_TO_CODE, executeFullSimulation, initSimulationState, stepSimulationTick } from "./physics";`
- `L22–L22`: `import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";`
- `L23–L23`: `import { createSeededRng } from "./rng";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L31–L62` | VPD, Simard EMC, and dynamic moisture respond monotonically to heat, RH, and rain |
| `L64–L96` | Anderson L/B ellipse ratio, canopy WAF, and Rothermel phi factors obey physical bounds |
| `L98–L138` | Van Wagner crown fire regime classifies NONE, SURFACE, PASSIVE_TORCHING, and ACTIVE_CROWN |
| `L140–L214` | Ember spotting is deterministic, respects wind threshold, and never targets invalid cells |
| `L216–L221` | Plume rise height scales strictly with FRP and crown activity |
| `L223–L274` | Extreme Foehn simulation produces crown fire, spotting, bounded arcs, and cooling smolder heat |

## Function, Class & Component Breakdown
### function `loadRealDataset` (`L25–L29`, 5 lines)
```ts
function loadRealDataset()
```
- **Calls**: `Error`, `find`, `loadCachedRealDatasets`, `structuredClone`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import { TOTAL_CELLS, VegetationClass } from "./contracts";
   4 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
   5 | import {
   6 |   CROWN_STATE,
   7 |   classifyCrownFireRegime,
   8 |   computeCriticalCrownIntensity,
   9 |   computeDynamicCellMoisture,
  10 |   computeEllipticalLengthToBreadth,
  11 |   computeEmberIgnitionProb,
  12 |   computeEquilibriumMoisture,
  13 |   computeFlameLengthFromIntensity,
  14 |   computeMaxSpottingDistanceM,
  15 |   computeMidflameWindMps,
  16 |   computePlumeTopHeightM,
  17 |   computeRothermelPhiFactors,
  18 |   computeVpdKpa,
  19 |   sampleSpottingEvents,
  20 | } from "./firePhysicsAdvanced";
  21 | import { FIRE_STATE_TO_CODE, executeFullSimulation, initSimulationState, stepSimulationTick } from "./physics";
  22 | import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
  23 | import { createSeededRng } from "./rng";
  24 | 
  25 | function loadRealDataset() {
  26 |   const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  27 |   if (!ds) throw new Error("REAL-NILGIRIS-2026 dataset missing");
  28 |   return structuredClone(ds);
  29 | }
  30 | 
  31 | test("VPD, Simard EMC, and dynamic moisture respond monotonically to heat, RH, and rain", () => {
  32 |   const vpdCool = computeVpdKpa(18, 70);
  33 |   const vpdHot = computeVpdKpa(38, 14);
  34 |   assert.ok(vpdHot > vpdCool * 4);
  35 | 
  36 |   const emcDry = computeEquilibriumMoisture(38, 12);
  37 |   const emcWet = computeEquilibriumMoisture(20, 80);
  38 |   assert.ok(emcDry < emcWet);
  39 |   assert.ok(emcDry >= 0.025 && emcWet <= 0.38);
  40 | 
  41 |   const mDry = computeDynamicCellMoisture({
  42 |     baseMoisture: 0.14,
  43 |     moistureMultiplier: 1,
  44 |     temperatureC: 36,
  45 |     relativeHumidityPct: 16,
  46 |     precipitationMmPerHr: 0,
  47 |     aspectDeg: 215,
  48 |     canopyCoverPct: 10,
  49 |     simulatedMinutes: 120,
  50 |   });
  51 |   const mRain = computeDynamicCellMoisture({
  52 |     baseMoisture: 0.14,
  53 |     moistureMultiplier: 1,
  54 |     temperatureC: 20,
  55 |     relativeHumidityPct: 80,
  56 |     precipitationMmPerHr: 15,
  57 |     aspectDeg: 45,
  58 |     canopyCoverPct: 70,
  59 |     simulatedMinutes: 120,
  60 |   });
  61 |   assert.ok(mRain > mDry);
  62 | });
  63 | 
  64 | test("Anderson L/B ellipse ratio, canopy WAF, and Rothermel phi factors obey physical bounds", () => {
  65 |   const lbCalm = computeEllipticalLengthToBreadth(0);
  66 |   const lbMod = computeEllipticalLengthToBreadth(4);
  67 |   const lbGale = computeEllipticalLengthToBreadth(15);
  68 |   assert.ok(lbCalm >= 1.0 && lbCalm < 1.15);
  69 |   assert.ok(lbMod > lbCalm);
  70 |   assert.ok(lbGale > lbMod && lbGale <= 8.0);
  71 | 
  72 |   const wGrass = computeMidflameWindMps(12, VegetationClass.SHORT_GRASS, 10);
  73 |   const wForest = computeMidflameWindMps(12, VegetationClass.DENSE_FOREST, 80);
  74 |   assert.ok(wGrass > wForest);
  75 | 
  76 |   const phiWater = computeRothermelPhiFactors({
  77 |     veg: VegetationClass.WATER,
  78 |     midflameWindMps: 10,
  79 |     tanSlope: 0.3,
  80 |   });
  81 |   assert.equal(phiWater.phiW, 0);
  82 |   assert.equal(phiWater.phiS, 0);
  83 | 
  84 |   const phiFlatCalm = computeRothermelPhiFactors({
  85 |     veg: VegetationClass.SHORT_GRASS,
  86 |     midflameWindMps: 1,
  87 |     tanSlope: 0,
  88 |   });
  89 |   const phiSteepWind = computeRothermelPhiFactors({
  90 |     veg: VegetationClass.SHORT_GRASS,
  91 |     midflameWindMps: 6,
  92 |     tanSlope: 0.4,
  93 |   });
  94 |   assert.ok(phiSteepWind.phiW > phiFlatCalm.phiW);
  95 |   assert.ok(phiSteepWind.phiS > phiFlatCalm.phiS);
  96 | });
  97 | 
  98 | test("Van Wagner crown fire regime classifies NONE, SURFACE, PASSIVE_TORCHING, and ACTIVE_CROWN", () => {
  99 |   const i0 = computeCriticalCrownIntensity(2.6, 96);
 100 |   assert.ok(Number.isFinite(i0) && i0 > 0);
 101 | 
 102 |   assert.equal(
 103 |     classifyCrownFireRegime({
 104 |       veg: VegetationClass.DENSE_FOREST,
 105 |       surfaceIntensityKwM: 0,
 106 |       effectiveRosMPerMin: 0,
 107 |       canopyCoverPct: 80,
 108 |     }),
 109 |     CROWN_STATE.NONE,
 110 |   );
 111 |   assert.equal(
 112 |     classifyCrownFireRegime({
 113 |       veg: VegetationClass.SHORT_GRASS,
 114 |       surfaceIntensityKwM: 2500,
 115 |       effectiveRosMPerMin: 30,
 116 |       canopyCoverPct: 10,
 117 |     }),
 118 |     CROWN_STATE.SURFACE,
 119 |   );
 120 |   assert.equal(
 121 |     classifyCrownFireRegime({
 122 |       veg: VegetationClass.DENSE_FOREST,
 123 |       surfaceIntensityKwM: i0 + 500,
 124 |       effectiveRosMPerMin: 8,
 125 |       canopyCoverPct: 70,
 126 |     }),
 127 |     CROWN_STATE.PASSIVE_TORCHING,
 128 |   );
 129 |   assert.equal(
 130 |     classifyCrownFireRegime({
 131 |       veg: VegetationClass.DENSE_FOREST,
 132 |       surfaceIntensityKwM: i0 + 1800,
 133 |       effectiveRosMPerMin: 26,
 134 |       canopyCoverPct: 75,
 135 |     }),
 136 |     CROWN_STATE.ACTIVE_CROWN,
 137 |   );
 138 | });
 139 | 
 140 | test("Ember spotting is deterministic, respects wind threshold, and never targets invalid cells", () => {
 141 |   const ds = loadRealDataset();
 142 |   const fireStates = new Uint8Array(TOTAL_CELLS);
 143 |   const intensities = new Float32Array(TOTAL_CELLS);
 144 |   const crownState = new Uint8Array(TOTAL_CELLS);
 145 |   const fuelMoisture = new Float32Array(TOTAL_CELLS).fill(0.06);
 146 | 
 147 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 148 |     fireStates[i] = ds.burnableMask[i] === 1 ? FIRE_STATE_TO_CODE.UNBURNED : FIRE_STATE_TO_CODE.NON_BURNABLE;
 149 |   }
 150 |   const burnIdx = ds.burnableMask.findIndex((m, idx) => m === 1 && idx > 2000 && idx < 2200);
 151 |   fireStates[burnIdx] = FIRE_STATE_TO_CODE.BURNING;
 152 |   intensities[burnIdx] = 4200;
 153 |   crownState[burnIdx] = CROWN_STATE.ACTIVE_CROWN;
 154 | 
 155 |   // Calm wind yields zero spotting events
 156 |   const calm = sampleSpottingEvents({
 157 |     dataset: ds,
 158 |     fireStates,
 159 |     intensities,
 160 |     crownState,
 161 |     fuelMoisture,
 162 |     windSpeedMps: 3.0,
 163 |     windToDeg: 45,
 164 |     temperatureC: 35,
 165 |     tick: 1,
 166 |     simulatedMinutes: 10,
 167 |     burningCode: FIRE_STATE_TO_CODE.BURNING,
 168 |     unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
 169 |     rng: createSeededRng(101),
 170 |   });
 171 |   assert.equal(calm.length, 0);
 172 | 
 173 |   const runA = sampleSpottingEvents({
 174 |     dataset: ds,
 175 |     fireStates,
 176 |     intensities,
 177 |     crownState,
 178 |     fuelMoisture,
 179 |     windSpeedMps: 18,
 180 |     windToDeg: 45,
 181 |     temperatureC: 39,
 182 |     tick: 2,
 183 |     simulatedMinutes: 20,
 184 |     burningCode: FIRE_STATE_TO_CODE.BURNING,
 185 |     unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
 186 |     rng: createSeededRng(777),
 187 |   });
 188 |   const runB = sampleSpottingEvents({
 189 |     dataset: ds,
 190 |     fireStates,
 191 |     intensities,
 192 |     crownState,
 193 |     fuelMoisture,
 194 |     windSpeedMps: 18,
 195 |     windToDeg: 45,
 196 |     temperatureC: 39,
 197 |     tick: 2,
 198 |     simulatedMinutes: 20,
 199 |     burningCode: FIRE_STATE_TO_CODE.BURNING,
 200 |     unburnedCode: FIRE_STATE_TO_CODE.UNBURNED,
 201 |     rng: createSeededRng(777),
 202 |   });
 203 |   assert.deepEqual(runA, runB);
 204 |   for (const ev of runA) {
 205 |     const tIdx = ev.to.row * 64 + ev.to.col;
 206 |     assert.equal(ds.burnableMask[tIdx], 1);
 207 |     assert.equal(fireStates[tIdx], FIRE_STATE_TO_CODE.UNBURNED);
 208 |     assert.ok(ev.distanceM >= 200);
 209 |   }
 210 | 
 211 |   assert.ok(computeMaxSpottingDistanceM({ flameLengthM: 4, windSpeedMps: 18, crownState: CROWN_STATE.ACTIVE_CROWN, veg: VegetationClass.DENSE_FOREST }) > 400);
 212 |   assert.ok(computeEmberIgnitionProb(0.05, 38) > computeEmberIgnitionProb(0.28, 18));
 213 |   assert.ok(computeFlameLengthFromIntensity(3000) > computeFlameLengthFromIntensity(500));
 214 | });
 215 | 
 216 | test("Plume rise height scales strictly with FRP and crown activity", () => {
 217 |   assert.equal(computePlumeTopHeightM({ totalRadiativePowerMw: 0, windSpeedMps: 8, temperatureC: 30, crownCellCount: 0 }), 0);
 218 |   const low = computePlumeTopHeightM({ totalRadiativePowerMw: 50, windSpeedMps: 8, temperatureC: 25, crownCellCount: 0 });
 219 |   const high = computePlumeTopHeightM({ totalRadiativePowerMw: 4000, windSpeedMps: 12, temperatureC: 39, crownCellCount: 25 });
 220 |   assert.ok(high > low);
 221 | });
 222 | 
 223 | test("Extreme Foehn simulation produces crown fire, spotting, bounded arcs, and cooling smolder heat", () => {
 224 |   const ds = loadRealDataset();
 225 |   const ext = SCENARIO_PRESETS.find((p) => p.severityTag === "EXTREME")!;
 226 |   const scenario = snapScenarioToDataset(
 227 |     ds,
 228 |     createScenarioConfig({
 229 |       scenarioId: "SCN-ADV-EXT",
 230 |       name: ext.label,
 231 |       datasetVersionId: ds.datasetVersionId,
 232 |       ignitionCells: ext.ignitionCells,
 233 |       durationMinutes: ext.durationMinutes,
 234 |       weather: {
 235 |         windSpeedMps: ext.windSpeedMps,
 236 |         windFromDeg: ext.windFromDeg,
 237 |         temperatureC: ext.temperatureC,
 238 |         relativeHumidityPct: ext.relativeHumidityPct,
 239 |         precipitationMmPerHr: 0,
 240 |         windShiftPerHourDeg: 4,
 241 |       },
 242 |       fuelMoistureMultiplier: ext.fuelMoistureMultiplier,
 243 |       strategyId: "NO_INTERVENTION",
 244 |       randomSeed: ext.randomSeed,
 245 |     }),
 246 |   );
 247 | 
 248 |   const run = executeFullSimulation({ runId: "RUN-ADV-EXT", dataset: ds, scenario });
 249 |   const last = run.latestSnapshot;
 250 |   assert.ok((last.summary.maxFlameLengthM ?? 0) > 2.5);
 251 |   assert.ok((last.summary.plumeTopM ?? 0) > 1000);
 252 |   assert.ok((last.summary.spotFireCount ?? 0) > 0);
 253 |   assert.ok((last.spottingEvents?.length ?? 0) <= 48);
 254 |   assert.equal(last.crownState?.length, TOTAL_CELLS);
 255 |   assert.equal(last.smolderHeat?.length, TOTAL_CELLS);
 256 |   assert.equal(last.retardantLevel?.length, TOTAL_CELLS);
 257 |   assert.equal(last.flameLengthM?.length, TOTAL_CELLS);
 258 | 
 259 |   // Verify residual smolder cools faster under rain without reigniting BURNED cells
 260 |   const stateDry = initSimulationState(ds, scenario, true);
 261 |   const idx = scenario.ignitionCells[0].row * 64 + scenario.ignitionCells[0].col;
 262 |   stateDry.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
 263 |   stateDry.smolderHeat[idx] = 0.9;
 264 |   const stateWet = initSimulationState(ds, scenario, true);
 265 |   stateWet.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
 266 |   stateWet.smolderHeat[idx] = 0.9;
 267 |   stateWet.runtimeEnvironment!.precipitationMmPerHr = 20;
 268 | 
 269 |   stepSimulationTick(ds, scenario, stateDry);
 270 |   stepSimulationTick(ds, scenario, stateWet);
 271 |   assert.equal(stateDry.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
 272 |   assert.equal(stateWet.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
 273 |   assert.ok(stateWet.smolderHeat[idx] < stateDry.smolderHeat[idx]);
 274 | });
 275 | 
```
