# Line-by-Line Atlas: `src/core/windShiftMission.test.ts`

- **File**: [`src/core/windShiftMission.test.ts`](../../src/core/windShiftMission.test.ts)
- **Total Lines**: `373`
- **Imports**: `11` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `2` · **Constants**: `0`

- **Tests**: `8`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L6`: `import {   DatasetVersion,   UnitState, } from "./contracts";`
- `L7–L7`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L8–L8`: `import { createForkableRng, cellIndex } from "./rng";`
- `L9–L9`: `import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "./presets";`
- `L10–L18`: `import {   FIRE_STATE_TO_CODE,   cloneSimulationState,   computeDynamicRiskLayer,   computeSimulationStateHash,   initSimulationState,   stepSimu`
- `L19–L27`: `import {   WIND_SHIFT_DEFAULT_DURATION_MIN,   applyWindShiftDisruption,   createWindShiftSession,   executeMissionReplan,   runFairWindShiftCompa`
- `L28–L28`: `import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";`
- `L29–L29`: `import { analyzeFireIntelligenceAndDispatch } from "./dispatch";`
- `L30–L30`: `import { evaluateProactiveIntelligence } from "./proactiveIntel";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L67–L77` | Forkable Mulberry32 PRNG produces bit-exact identical sequences after clone() |
| `L79–L169` | State continuity: session reaches T+720 (tick 72), disrupts in-place without restart or invariant violations |
| `L171–L200` | Secondary ignition rejects out-of-bounds, non-burnable, burned, and too-close cells |
| `L202–L253` | Cooldown units and failed units are skipped during adaptive multi-front replanning |
| `L255–L278` | Dynamic risk layer shifts downwind direction when runtimeEnvironment reverses wind |
| `L280–L303` | Wind reversal physically alters following fire spread trajectory vs unshifted clone |
| `L305–L340` | Fair checkpoint-forked comparison clones exact state + PRNG and passes all invariants |
| `L342–L372` | Proactive intel in WIND_SHIFT mode fires wind-shift trigger and never suggests extra engines |

## Function, Class & Component Breakdown
### function `loadRealDataset` (`L32–L36`, 5 lines)
```ts
function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion
```
- **Calls**: `Error`, `find`, `loadCachedRealDatasets`, `structuredClone`

### function `makeLongScenario` (`L38–L65`, 28 lines)
```ts
function makeLongScenario(ds: DatasetVersion, durationMinutes = WIND_SHIFT_DEFAULT_DURATION_MIN)
```
- **Calls**: `createScenarioConfig`, `snapScenarioToDataset`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import {
   4 |   DatasetVersion,
   5 |   UnitState,
   6 | } from "./contracts";
   7 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
   8 | import { createForkableRng, cellIndex } from "./rng";
   9 | import { createScenarioConfig, DEFAULT_OBJECTIVE_WEIGHTS, snapScenarioToDataset } from "./presets";
  10 | import {
  11 |   FIRE_STATE_TO_CODE,
  12 |   cloneSimulationState,
  13 |   computeDynamicRiskLayer,
  14 |   computeSimulationStateHash,
  15 |   initSimulationState,
  16 |   stepSimulationTick,
  17 |   transitionUnitState,
  18 | } from "./physics";
  19 | import {
  20 |   WIND_SHIFT_DEFAULT_DURATION_MIN,
  21 |   applyWindShiftDisruption,
  22 |   createWindShiftSession,
  23 |   executeMissionReplan,
  24 |   runFairWindShiftComparison,
  25 |   stepSessionTick,
  26 |   validateSecondaryIgnition,
  27 | } from "./windShiftMission";
  28 | import { classifyActiveFireFronts, executeAdaptiveReplan } from "./adaptiveDispatch";
  29 | import { analyzeFireIntelligenceAndDispatch } from "./dispatch";
  30 | import { evaluateProactiveIntelligence } from "./proactiveIntel";
  31 | 
  32 | function loadRealDataset(id = "REAL-NILGIRIS-2026"): DatasetVersion {
  33 |   const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === id);
  34 |   if (!ds) throw new Error(`Real dataset ${id} not found`);
  35 |   return structuredClone(ds);
  36 | }
  37 | 
  38 | function makeLongScenario(ds: DatasetVersion, durationMinutes = WIND_SHIFT_DEFAULT_DURATION_MIN) {
  39 |   return snapScenarioToDataset(
  40 |     ds,
  41 |     createScenarioConfig({
  42 |       scenarioId: "SCN-TEST-WMS",
  43 |       name: "Test Wind Shift 900m",
  44 |       datasetVersionId: ds.datasetVersionId,
  45 |       ignitionCells: [
  46 |         { row: 34, col: 36 },
  47 |         { row: 35, col: 36 },
  48 |       ],
  49 |       durationMinutes,
  50 |       weather: {
  51 |         windSpeedMps: 7.5,
  52 |         windFromDeg: 225,
  53 |         temperatureC: 33,
  54 |         relativeHumidityPct: 24,
  55 |         precipitationMmPerHr: 0,
  56 |         windShiftPerHourDeg: 0,
  57 |       },
  58 |       fuelMoistureMultiplier: 0.85,
  59 |       strategyId: "PRIORITY_WEIGHTED_L2",
  60 |       reserveUnitCount: 1,
  61 |       randomSeed: 41027,
  62 |       objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
  63 |     }),
  64 |   );
  65 | }
  66 | 
  67 | test("Forkable Mulberry32 PRNG produces bit-exact identical sequences after clone()", () => {
  68 |   const a = createForkableRng(98765);
  69 |   for (let i = 0; i < 17; i++) a.next();
  70 |   const stateBefore = a.getState();
  71 |   const b = a.clone();
  72 |   assert.equal(b.getState(), stateBefore);
  73 |   for (let i = 0; i < 25; i++) {
  74 |     assert.equal(a.next(), b.next());
  75 |   }
  76 |   assert.equal(a.getState(), b.getState());
  77 | });
  78 | 
  79 | test("State continuity: session reaches T+720 (tick 72), disrupts in-place without restart or invariant violations", () => {
  80 |   const ds = loadRealDataset();
  81 |   const scenario = makeLongScenario(ds, 900);
  82 |   const originalWeather = structuredClone(scenario.weather);
  83 |   const session = createWindShiftSession({
  84 |     missionId: "WMS-TEST-01",
  85 |     runId: "RUN-TEST-01",
  86 |     dataset: ds,
  87 |     scenario,
  88 |   });
  89 | 
  90 |   const initialRunId = session.runId;
  91 |   const initialUnitCount = session.internalState.units.length;
  92 | 
  93 |   for (let t = 0; t < 72; t++) {
  94 |     stepSessionTick(ds, session);
  95 |   }
  96 |   assert.equal(session.currentTick, 72);
  97 |   assert.equal(session.currentSimulatedMinutes, 720);
  98 |   assert.equal(session.runId, initialRunId);
  99 |   assert.equal(session.phase, "CHECKPOINT_READY");
 100 |   assert.equal(session.checkpoints.length, 1);
 101 | 
 102 |   const preHash = computeSimulationStateHash(session.internalState);
 103 |   assert.equal(session.checkpoints[0].meta.stateHash, preHash);
 104 | 
 105 |   const burnedBefore = new Set<number>();
 106 |   for (let i = 0; i < session.internalState.fireStates.length; i++) {
 107 |     if (session.internalState.fireStates[i] === FIRE_STATE_TO_CODE.BURNED) burnedBefore.add(i);
 108 |   }
 109 |   const capsBefore = new Map(session.internalState.units.map((u) => [u.unitId, u.remainingCapacity]));
 110 |   const resourceBefore = session.internalState.totalResourceConsumed;
 111 |   const windBefore = session.runtimeEnvironment.windFromDeg;
 112 |   const speedBefore = session.runtimeEnvironment.windSpeedMps;
 113 | 
 114 |   // Apply disruption package at T+720
 115 |   const disruptRes = applyWindShiftDisruption(ds, session);
 116 |   assert.equal(session.runId, initialRunId);
 117 |   assert.equal(session.currentTick, 72);
 118 |   assert.equal(session.currentSimulatedMinutes, 720);
 119 |   assert.equal(disruptRes.invariants.passed, true, disruptRes.invariants.details.join("; "));
 120 | 
 121 |   // Runtime wind reversed +180° and increased ×1.6, immutable scenario.weather untouched
 122 |   assert.equal(session.runtimeEnvironment.windFromDeg, (windBefore + 180) % 360);
 123 |   assert.ok(session.runtimeEnvironment.windSpeedMps > speedBefore * 1.55);
 124 |   assert.deepEqual(session.scenario.weather, originalWeather);
 125 | 
 126 |   // Roster unchanged
 127 |   assert.equal(session.internalState.units.length, initialUnitCount);
 128 | 
 129 |   // Burned cells preserved
 130 |   for (const idx of burnedBefore) {
 131 |     assert.equal(session.internalState.fireStates[idx], FIRE_STATE_TO_CODE.BURNED);
 132 |   }
 133 | 
 134 |   // Failed unit permanently locked out and preserved in roster with capacity intact
 135 |   const failedUnit = session.internalState.units.find((u) => u.unitId === disruptRes.failedUnitId);
 136 |   assert.ok(failedUnit);
 137 |   assert.equal(failedUnit.failed, true);
 138 |   assert.equal(failedUnit.state, UnitState.UNAVAILABLE);
 139 |   assert.equal(failedUnit.currentAssignmentId, null);
 140 |   assert.equal(failedUnit.route.length, 0);
 141 |   assert.equal(failedUnit.remainingCapacity, capsBefore.get(failedUnit.unitId));
 142 | 
 143 |   // Secondary ignition is valid BURNING cell
 144 |   const sIdx = cellIndex(disruptRes.secondaryIgnition.row, disruptRes.secondaryIgnition.col);
 145 |   assert.equal(session.internalState.fireStates[sIdx], FIRE_STATE_TO_CODE.BURNING);
 146 |   assert.equal(session.internalState.ignitionTimeMin[sIdx], 720);
 147 | 
 148 |   // Resource consumption preserved
 149 |   assert.ok(session.internalState.totalResourceConsumed >= resourceBefore);
 150 | 
 151 |   // Attempt illegal transition out of UNAVAILABLE for failed unit -> must be blocked
 152 |   transitionUnitState(session.internalState, failedUnit, UnitState.IDLE, "illegal restore attempt");
 153 |   assert.equal(failedUnit.state, UnitState.UNAVAILABLE);
 154 | 
 155 |   // Execute autonomous replanning and advance through T+900
 156 |   const replanRes = executeMissionReplan(ds, session);
 157 |   assert.equal(replanRes.invariants.passed, true, replanRes.invariants.details.join("; "));
 158 |   assert.ok(replanRes.record.replanningTimeMs < 500, `Unexpectedly slow replan: ${replanRes.record.replanningTimeMs} ms`);
 159 |   assert.ok(!replanRes.record.assignmentsCreated.some((a) => a.unitId === failedUnit.unitId));
 160 | 
 161 |   while (session.currentTick < session.totalTicks) {
 162 |     stepSessionTick(ds, session);
 163 |   }
 164 |   assert.equal(session.currentTick, 90);
 165 |   assert.equal(session.currentSimulatedMinutes, 900);
 166 |   assert.equal(session.lastInvariantAudit.passed, true, session.lastInvariantAudit.details.join("; "));
 167 |   assert.equal(failedUnit.state, UnitState.UNAVAILABLE);
 168 |   assert.equal(failedUnit.failed, true);
 169 | });
 170 | 
 171 | test("Secondary ignition rejects out-of-bounds, non-burnable, burned, and too-close cells", () => {
 172 |   const ds = loadRealDataset();
 173 |   const scenario = makeLongScenario(ds, 120);
 174 |   const internal = initSimulationState(ds, scenario, true);
 175 | 
 176 |   assert.equal(validateSecondaryIgnition(ds, internal, { row: -1, col: 10 }).valid, false);
 177 |   assert.equal(validateSecondaryIgnition(ds, internal, { row: 64, col: 10 }).valid, false);
 178 | 
 179 |   const nonBurnIdx = ds.burnableMask.findIndex((m) => m === 0);
 180 |   if (nonBurnIdx >= 0) {
 181 |     const r = Math.floor(nonBurnIdx / 64);
 182 |     const c = nonBurnIdx % 64;
 183 |     assert.equal(validateSecondaryIgnition(ds, internal, { row: r, col: c }).valid, false);
 184 |   }
 185 | 
 186 |   // Already burning ignition cell
 187 |   const ig = scenario.ignitionCells[0];
 188 |   assert.equal(validateSecondaryIgnition(ds, internal, ig).valid, false);
 189 | 
 190 |   // Too close (< 8 cells)
 191 |   assert.equal(validateSecondaryIgnition(ds, internal, { row: ig.row, col: Math.min(63, ig.col + 2) }).valid, false);
 192 | 
 193 |   // Mark a cell BURNED and ensure rejection
 194 |   const burnedIdx = ds.burnableMask.findIndex((m, idx) => m === 1 && idx !== cellIndex(ig.row, ig.col));
 195 |   internal.fireStates[burnedIdx] = FIRE_STATE_TO_CODE.BURNED;
 196 |   assert.equal(
 197 |     validateSecondaryIgnition(ds, internal, { row: Math.floor(burnedIdx / 64), col: burnedIdx % 64 }).valid,
 198 |     false,
 199 |   );
 200 | });
 201 | 
 202 | test("Cooldown units and failed units are skipped during adaptive multi-front replanning", () => {
 203 |   const ds = loadRealDataset();
 204 |   const scenario = makeLongScenario(ds, 240);
 205 |   const internal = initSimulationState(ds, scenario, true);
 206 | 
 207 |   // Seed two separated burning fronts
 208 |   const f2 = { row: 14, col: 48 };
 209 |   const f2Idx = cellIndex(f2.row, f2.col);
 210 |   if (ds.burnableMask[f2Idx] === 1) {
 211 |     internal.fireStates[f2Idx] = FIRE_STATE_TO_CODE.BURNING;
 212 |     internal.intensities[f2Idx] = 2200;
 213 |   }
 214 | 
 215 |   // Put UNIT-01 in cooldown, permanently fail UNIT-04
 216 |   internal.units[0].state = UnitState.COOLDOWN;
 217 |   internal.units[0].cooldownRemainingMin = 20;
 218 |   const u4 = internal.units.find((u) => u.unitId === "UNIT-04")!;
 219 |   u4.failed = true;
 220 |   u4.state = UnitState.UNAVAILABLE;
 221 | 
 222 |   const fronts = classifyActiveFireFronts(ds, internal, scenario);
 223 |   assert.ok(fronts.length >= 2, `Expected >=2 separated fronts, got ${fronts.length}`);
 224 | 
 225 |   const { record } = executeAdaptiveReplan({
 226 |     dataset: ds,
 227 |     scenario,
 228 |     internal,
 229 |     missionId: "WMS-UNIT",
 230 |     runId: "RUN-UNIT",
 231 |     allowRetargetMoving: true,
 232 |   });
 233 | 
 234 |   // Neither cooldown unit nor failed unit may receive an assignment
 235 |   assert.ok(!record.assignmentsCreated.some((a) => a.unitId === internal.units[0].unitId));
 236 |   assert.ok(!record.assignmentsCreated.some((a) => a.unitId === "UNIT-04"));
 237 |   assert.ok(record.skippedUnitIds.some((s) => s.unitId === internal.units[0].unitId));
 238 |   assert.ok(record.skippedUnitIds.some((s) => s.unitId === "UNIT-04"));
 239 | 
 240 |   // Multi-front allocation covers both active fronts with surviving units
 241 |   const coveredFronts = new Set(
 242 |     internal.units
 243 |       .filter((u) => !u.failed && u.frontId !== null)
 244 |       .map((u) => u.frontId),
 245 |   );
 246 |   assert.ok(coveredFronts.size >= 2, `Expected surviving units across >=2 fronts, got ${coveredFronts.size}`);
 247 | 
 248 |   // Every route begins at exact unit.position (no teleportation)
 249 |   for (const asn of record.assignmentsCreated) {
 250 |     const unit = internal.units.find((u) => u.unitId === asn.unitId)!;
 251 |     assert.deepEqual(unit.route[0], unit.position);
 252 |   }
 253 | });
 254 | 
 255 | test("Dynamic risk layer shifts downwind direction when runtimeEnvironment reverses wind", () => {
 256 |   const ds = loadRealDataset();
 257 |   const scenario = makeLongScenario(ds, 180);
 258 |   const internal = initSimulationState(ds, scenario, true);
 259 |   // Raise active intensity to peak wildfire level so downwind plume signature is sharp
 260 |   for (let i = 0; i < internal.fireStates.length; i++) {
 261 |     if (internal.fireStates[i] === FIRE_STATE_TO_CODE.BURNING) {
 262 |       internal.intensities[i] = 2800;
 263 |     }
 264 |   }
 265 |   const env = internal.runtimeEnvironment!;
 266 | 
 267 |   const riskBefore = computeDynamicRiskLayer(ds, scenario, env, 0, internal.fireStates, internal.intensities);
 268 |   env.windFromDeg = (env.windFromDeg + 180) % 360;
 269 |   env.windSpeedMps = env.windSpeedMps * 1.6;
 270 |   env.overrideActive = true;
 271 |   const riskAfter = computeDynamicRiskLayer(ds, scenario, env, 0, internal.fireStates, internal.intensities);
 272 | 
 273 |   let changedCells = 0;
 274 |   for (let i = 0; i < riskBefore.length; i++) {
 275 |     if (Math.abs(riskAfter[i] - riskBefore[i]) > 0.05) changedCells++;
 276 |   }
 277 |   assert.ok(changedCells > 20, `Expected dynamic risk layer to shift downwind; changedCells=${changedCells}`);
 278 | });
 279 | 
 280 | test("Wind reversal physically alters following fire spread trajectory vs unshifted clone", () => {
 281 |   const ds = loadRealDataset();
 282 |   const scenario = { ...makeLongScenario(ds, 180), strategyId: "NO_INTERVENTION" as const };
 283 |   const baseState = initSimulationState(ds, scenario, true);
 284 |   // Burn 3 ticks so fire develops an active front without suppression extinguishing it
 285 |   for (let t = 0; t < 3; t++) stepSimulationTick(ds, scenario, baseState);
 286 | 
 287 |   const branchNormal = cloneSimulationState(baseState);
 288 |   const branchReversed = cloneSimulationState(baseState);
 289 |   branchReversed.runtimeEnvironment!.windFromDeg = (branchReversed.runtimeEnvironment!.windFromDeg + 180) % 360;
 290 |   branchReversed.runtimeEnvironment!.windSpeedMps *= 1.6;
 291 |   branchReversed.runtimeEnvironment!.overrideActive = true;
 292 | 
 293 |   for (let t = 0; t < 8; t++) {
 294 |     stepSimulationTick(ds, scenario, branchNormal);
 295 |     stepSimulationTick(ds, scenario, branchReversed);
 296 |   }
 297 | 
 298 |   let diffCells = 0;
 299 |   for (let i = 0; i < branchNormal.fireStates.length; i++) {
 300 |     if (branchNormal.fireStates[i] !== branchReversed.fireStates[i]) diffCells++;
 301 |   }
 302 |   assert.ok(diffCells > 0, "Expected reversed wind branch to propagate differently from unshifted branch");
 303 | });
 304 | 
 305 | test("Fair checkpoint-forked comparison clones exact state + PRNG and passes all invariants", () => {
 306 |   const ds = loadRealDataset();
 307 |   const scenario = makeLongScenario(ds, 200);
 308 |   const session = createWindShiftSession({
 309 |     missionId: "WMS-CMP",
 310 |     runId: "RUN-CMP",
 311 |     dataset: ds,
 312 |     scenario,
 313 |     disruptionConfig: {
 314 |       eventAtMinute: 80,
 315 |       wind: { directionDeltaDeg: 180, speedMultiplier: 1.6 },
 316 |       failedUnitId: "UNIT-04",
 317 |       secondaryIgnition: { row: 15, col: 48 },
 318 |     },
 319 |   });
 320 | 
 321 |   // Advance to tick 8 (T+80m checkpoint)
 322 |   while (session.currentTick < 8) stepSessionTick(ds, session);
 323 |   assert.equal(session.checkpoints.length, 1);
 324 | 
 325 |   const cmp = runFairWindShiftComparison(ds, session, 8);
 326 |   assert.equal(cmp.fairnessVerified, true);
 327 |   assert.equal(cmp.baselineBranch.initialBranchHash, cmp.adaptiveBranch.initialBranchHash);
 328 |   assert.equal(cmp.baselineBranch.initialRngState, cmp.adaptiveBranch.initialRngState);
 329 |   assert.equal(cmp.baselineBranch.disruptionHash, cmp.adaptiveBranch.disruptionHash);
 330 |   assert.equal(cmp.baselineBranch.metrics.invariants.passed, true);
 331 |   assert.equal(cmp.adaptiveBranch.metrics.invariants.passed, true);
 332 |   assert.equal(cmp.baselineBranch.metrics.invariants.failedUnitReuseViolations, 0);
 333 |   assert.equal(cmp.adaptiveBranch.metrics.invariants.failedUnitReuseViolations, 0);
 334 |   assert.equal(cmp.baselineBranch.metrics.invariants.burnedRestoredViolations, 0);
 335 |   assert.equal(cmp.adaptiveBranch.metrics.invariants.burnedRestoredViolations, 0);
 336 |   assert.equal(cmp.baselineBranch.metrics.invariants.unitCountIncreaseViolations, 0);
 337 |   assert.equal(cmp.adaptiveBranch.metrics.invariants.unitCountIncreaseViolations, 0);
 338 |   assert.ok(cmp.adaptiveBranch.metrics.replanCount >= 1);
 339 |   assert.ok(cmp.adaptiveBranch.metrics.replanningLatencyMs > 0);
 340 | });
 341 | 
 342 | test("Proactive intel in WIND_SHIFT mode fires wind-shift trigger and never suggests extra engines", () => {
 343 |   const ds = loadRealDataset();
 344 |   const scenario = makeLongScenario(ds, 180);
 345 |   const session = createWindShiftSession({
 346 |     missionId: "WMS-PRO",
 347 |     runId: "RUN-PRO",
 348 |     dataset: ds,
 349 |     scenario,
 350 |     disruptionConfig: { eventAtMinute: 40 },
 351 |   });
 352 |   for (let t = 0; t < 4; t++) stepSessionTick(ds, session);
 353 |   applyWindShiftDisruption(ds, session);
 354 | 
 355 |   const plan = analyzeFireIntelligenceAndDispatch(ds, session.run);
 356 |   const report = evaluateProactiveIntelligence({
 357 |     dataset: ds,
 358 |     run: session.run,
 359 |     plan,
 360 |     missionMode: "WIND_SHIFT",
 361 |     runtimeWindShiftDeg: 180,
 362 |     survivingUnitCount: 7,
 363 |     remainingFleetCapacity: 500,
 364 |     uncoveredFrontIds: ["FRONT-02"],
 365 |   });
 366 | 
 367 |   const windTrg = report.triggers.find((t) => t.triggerId === "TRG-WIND-SHIFT-FLANK")!;
 368 |   assert.equal(windTrg.fired, true);
 369 |   const gapTrg = report.triggers.find((t) => t.triggerId === "TRG-CONTAINMENT-GAP")!;
 370 |   assert.ok(!/Request \d+ additional engine/i.test(gapTrg.recommendedAction));
 371 |   assert.ok(/Fixed roster|surviving/i.test(gapTrg.detail + " " + gapTrg.recommendedAction));
 372 | });
 373 | 
```
