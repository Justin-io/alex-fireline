# Line-by-Line Atlas: `src/core/proactiveIntel.test.ts`

- **File**: [`src/core/proactiveIntel.test.ts`](../../src/core/proactiveIntel.test.ts)
- **Total Lines**: `120`
- **Imports**: `8` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `0`

- **Tests**: `2`

## Imports
- `L1–L1`: `import assert from "node:assert/strict";`
- `L2–L2`: `import test from "node:test";`
- `L3–L3`: `import type { DatasetVersion } from "./contracts";`
- `L4–L4`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L5–L5`: `import { analyzeFireIntelligenceAndDispatch } from "./dispatch";`
- `L6–L6`: `import { executeFullSimulation } from "./physics";`
- `L7–L7`: `import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";`
- `L8–L8`: `import { evaluateProactiveIntelligence } from "./proactiveIntel";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L16–L78` | evaluateProactiveIntelligence evaluates all 8 triggers and respects wrap-around wind shifts |
| `L80–L119` | evaluateProactiveIntelligence flips trigger states when policy thresholds tighten |

## Function, Class & Component Breakdown
### function `loadRealDataset` (`L10–L14`, 5 lines)
```ts
function loadRealDataset(): DatasetVersion
```
- **Calls**: `Error`, `find`, `loadCachedRealDatasets`, `structuredClone`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import assert from "node:assert/strict";
   2 | import test from "node:test";
   3 | import type { DatasetVersion } from "./contracts";
   4 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
   5 | import { analyzeFireIntelligenceAndDispatch } from "./dispatch";
   6 | import { executeFullSimulation } from "./physics";
   7 | import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
   8 | import { evaluateProactiveIntelligence } from "./proactiveIntel";
   9 | 
  10 | function loadRealDataset(): DatasetVersion {
  11 |   const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  12 |   if (!ds) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  13 |   return structuredClone(ds);
  14 | }
  15 | 
  16 | test("evaluateProactiveIntelligence evaluates all 8 triggers and respects wrap-around wind shifts", () => {
  17 |   const ds = loadRealDataset();
  18 |   const wxDs = {
  19 |     ...ds,
  20 |     weatherSeries: [
  21 |       {
  22 |         tick: 0,
  23 |         simulatedMinutes: 0,
  24 |         windSpeedMps: 8,
  25 |         windGustMps: 11,
  26 |         windFromDeg: 350,
  27 |         temperatureC: 30,
  28 |         relativeHumidityPct: 28,
  29 |         vpdKpa: 3.1,
  30 |         hainesIndex: 4,
  31 |         precipitationMmPerHr: 0,
  32 |       },
  33 |       {
  34 |         tick: 1,
  35 |         simulatedMinutes: 60,
  36 |         windSpeedMps: 11,
  37 |         windGustMps: 15,
  38 |         windFromDeg: 35, // wrap-around shift past 350°..358° clearly exceeds 25° threshold
  39 |         temperatureC: 32,
  40 |         relativeHumidityPct: 22,
  41 |         vpdKpa: 3.8,
  42 |         hainesIndex: 5,
  43 |         precipitationMmPerHr: 0,
  44 |       },
  45 |     ],
  46 |   };
  47 | 
  48 |   const ext = SCENARIO_PRESETS[1];
  49 |   const scenario = snapScenarioToDataset(wxDs, createScenarioConfig({
  50 |     scenarioId: "SCN-PRO-EXT",
  51 |     name: ext.label,
  52 |     datasetVersionId: wxDs.datasetVersionId,
  53 |     ignitionCells: ext.ignitionCells,
  54 |     durationMinutes: 90,
  55 |     weather: {
  56 |       windSpeedMps: 14,
  57 |       windFromDeg: 350,
  58 |       temperatureC: 36,
  59 |       relativeHumidityPct: 16,
  60 |       precipitationMmPerHr: 0,
  61 |       windShiftPerHourDeg: 4,
  62 |     },
  63 |     fuelMoistureMultiplier: 0.65,
  64 |     strategyId: "NO_INTERVENTION",
  65 |     randomSeed: 777,
  66 |   }));
  67 |   const run = executeFullSimulation({ runId: "RUN-PRO-EXT", dataset: wxDs, scenario });
  68 |   const plan = analyzeFireIntelligenceAndDispatch(wxDs, run);
  69 |   const intel = evaluateProactiveIntelligence({ dataset: wxDs, run, plan });
  70 | 
  71 |   assert.equal(intel.triggers.length, 8);
  72 |   assert.ok(intel.behavior.threatScore >= 0 && intel.behavior.threatScore <= 100);
  73 |   const expectedShift = Math.abs((((35 - plan.microMet.windFromDeg) % 360) + 540) % 360 - 180);
  74 |   assert.equal(intel.behavior.weatherOutlook.maxWindShiftDeg, Math.round(expectedShift));
  75 |   const windTrg = intel.triggers.find((t) => t.triggerId === "TRG-WIND-SHIFT-FLANK")!;
  76 |   assert.equal(windTrg.fired, true);
  77 |   assert.ok(intel.firedCount >= 2);
  78 | });
  79 | 
  80 | test("evaluateProactiveIntelligence flips trigger states when policy thresholds tighten", () => {
  81 |   const ds = loadRealDataset();
  82 |   const scenario = snapScenarioToDataset(ds, createScenarioConfig({
  83 |     scenarioId: "SCN-PRO-LOW",
  84 |     name: "Mild test",
  85 |     datasetVersionId: ds.datasetVersionId,
  86 |     durationMinutes: 40,
  87 |     weather: {
  88 |       windSpeedMps: 5,
  89 |       windFromDeg: 220,
  90 |       temperatureC: 24,
  91 |       relativeHumidityPct: 45,
  92 |       precipitationMmPerHr: 0,
  93 |       windShiftPerHourDeg: 1,
  94 |     },
  95 |     fuelMoistureMultiplier: 1.0,
  96 |     strategyId: "OPTIMISED_L3",
  97 |     randomSeed: 123,
  98 |   }));
  99 |   const run = executeFullSimulation({ runId: "RUN-PRO-LOW", dataset: ds, scenario });
 100 |   const plan = analyzeFireIntelligenceAndDispatch(ds, run);
 101 | 
 102 |   const loose = evaluateProactiveIntelligence({
 103 |     dataset: ds,
 104 |     run,
 105 |     plan,
 106 |     policy: { intensityWarningKwM: 5000, intensityCriticalKwM: 7000, spottingWindThresholdMps: 25 },
 107 |   });
 108 |   const tight = evaluateProactiveIntelligence({
 109 |     dataset: ds,
 110 |     run,
 111 |     plan,
 112 |     policy: { intensityWarningKwM: 1, intensityCriticalKwM: 2, spottingWindThresholdMps: 2 },
 113 |   });
 114 | 
 115 |   assert.equal(loose.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.fired, false);
 116 |   assert.equal(tight.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.fired, true);
 117 |   assert.equal(tight.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.severity, "CRITICAL");
 118 |   assert.equal(tight.escalationRequired, true);
 119 | });
 120 | 
```
