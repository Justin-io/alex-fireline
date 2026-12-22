# Line-by-Line Atlas: `src/core/mlEngine.test.ts`

- **File**: [`src/core/mlEngine.test.ts`](../../src/core/mlEngine.test.ts)
- **Total Lines**: `51`
- **Imports**: `6` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `3`

## Imports
- `L1–L1`: `import assert from "node:assert/strict";`
- `L2–L2`: `import test from "node:test";`
- `L3–L3`: `import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "../../server/mlEngine";`
- `L4–L4`: `import { loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L5–L5`: `import { executeFullSimulation } from "./physics";`
- `L6–L6`: `import { createScenarioConfig, snapScenarioToDataset } from "./presets";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L8–L14` | ML status loads trained NDWS, unknown-data classifier, and UCI artifacts |
| `L16–L28` | identifyUnknownDatasetMl accurately classifies known schemas and flags OOD text |
| `L30–L50` | predictNextDaySpreadMl outputs 4,096 calibrated probabilities within [0, 1] |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import assert from "node:assert/strict";
   2 | import test from "node:test";
   3 | import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "../../server/mlEngine";
   4 | import { loadCachedRealDatasets } from "../../server/realGeoIngest";
   5 | import { executeFullSimulation } from "./physics";
   6 | import { createScenarioConfig, snapScenarioToDataset } from "./presets";
   7 | 
   8 | test("ML status loads trained NDWS, unknown-data classifier, and UCI artifacts", () => {
   9 |   const status = getMlStatus();
  10 |   assert.equal(status.ready, true);
  11 |   assert.ok(status.ndwsSpreadModel && status.ndwsSpreadModel.trainChips > 1000);
  12 |   assert.ok(status.unknownDataClassifier && status.unknownDataClassifier.classes.length === 8);
  13 |   assert.ok(status.fwiBenchmarks);
  14 | });
  15 | 
  16 | test("identifyUnknownDatasetMl accurately classifies known schemas and flags OOD text", () => {
  17 |   const wx = identifyUnknownDatasetMl("dump.txt", "timestamp,T2M,RH2M,WS10M,WD10M\n2025050100,24,87,0.9,240\n2025050101,NaN,-9999,1.1,250");
  18 |   assert.equal(wx.predictedClass, "WEATHER_SERIES");
  19 |   assert.equal(wx.isOutOfDistribution, false);
  20 |   assert.ok(wx.qualityHints.length >= 2);
  21 | 
  22 |   const fwi = identifyUnknownDatasetMl("unknown.raw", "X,Y,month,day,FFMC,DMC,DC,ISI,temp,RH,wind,rain,area\n7,5,mar,fri,86.2,26.2,94.3,5.1,8.2,51,6.7,0,0");
  23 |   assert.equal(fwi.predictedClass, "HISTORICAL_FWI_TABULAR");
  24 | 
  25 |   const ood = identifyUnknownDatasetMl("weird.log", "zxqvblargle snorfle quux 12345");
  26 |   assert.equal(ood.isOutOfDistribution, true);
  27 |   assert.equal(ood.predictedClass, "UNKNOWN_OOD");
  28 | });
  29 | 
  30 | test("predictNextDaySpreadMl outputs 4,096 calibrated probabilities within [0, 1]", () => {
  31 |   const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  32 |   if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  33 |   const ds = structuredClone(found);
  34 |   const scn = snapScenarioToDataset(ds, createScenarioConfig({
  35 |     scenarioId: "SCN-ML",
  36 |     name: "ML test",
  37 |     datasetVersionId: ds.datasetVersionId,
  38 |     durationMinutes: 40,
  39 |     randomSeed: 55,
  40 |     strategyId: "NO_INTERVENTION",
  41 |   }));
  42 |   const run = executeFullSimulation({ runId: "RUN-ML", dataset: ds, scenario: scn });
  43 |   const pred = predictNextDaySpreadMl(ds, run.latestSnapshot, "mlp_2layer", scn.weather);
  44 |   assert.equal(pred.available, true);
  45 |   assert.equal(pred.probabilities.length, 4096);
  46 |   for (const p of pred.probabilities) {
  47 |     assert.ok(p >= 0 && p <= 1);
  48 |   }
  49 |   assert.ok(pred.maxProbability > pred.meanProbability);
  50 | });
  51 | 
```
