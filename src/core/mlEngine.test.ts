import assert from "node:assert/strict";
import test from "node:test";
import { getMlStatus, identifyUnknownDatasetMl, predictNextDaySpreadMl } from "../../server/mlEngine";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";
import { executeFullSimulation } from "./physics";
import { createScenarioConfig, snapScenarioToDataset } from "./presets";

test("ML status loads trained NDWS, unknown-data classifier, and UCI artifacts", () => {
  const status = getMlStatus();
  assert.equal(status.ready, true);
  assert.ok(status.ndwsSpreadModel && status.ndwsSpreadModel.trainChips > 1000);
  assert.ok(status.unknownDataClassifier && status.unknownDataClassifier.classes.length === 8);
  assert.ok(status.fwiBenchmarks);
});

test("identifyUnknownDatasetMl accurately classifies known schemas and flags OOD text", () => {
  const wx = identifyUnknownDatasetMl("dump.txt", "timestamp,T2M,RH2M,WS10M,WD10M\n2025050100,24,87,0.9,240\n2025050101,NaN,-9999,1.1,250");
  assert.equal(wx.predictedClass, "WEATHER_SERIES");
  assert.equal(wx.isOutOfDistribution, false);
  assert.ok(wx.qualityHints.length >= 2);

  const fwi = identifyUnknownDatasetMl("unknown.raw", "X,Y,month,day,FFMC,DMC,DC,ISI,temp,RH,wind,rain,area\n7,5,mar,fri,86.2,26.2,94.3,5.1,8.2,51,6.7,0,0");
  assert.equal(fwi.predictedClass, "HISTORICAL_FWI_TABULAR");

  const ood = identifyUnknownDatasetMl("weird.log", "zxqvblargle snorfle quux 12345");
  assert.equal(ood.isOutOfDistribution, true);
  assert.equal(ood.predictedClass, "UNKNOWN_OOD");
});

test("predictNextDaySpreadMl outputs 4,096 calibrated probabilities within [0, 1]", () => {
  const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  const ds = structuredClone(found);
  const scn = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-ML",
    name: "ML test",
    datasetVersionId: ds.datasetVersionId,
    durationMinutes: 40,
    randomSeed: 55,
    strategyId: "NO_INTERVENTION",
  }));
  const run = executeFullSimulation({ runId: "RUN-ML", dataset: ds, scenario: scn });
  const pred = predictNextDaySpreadMl(ds, run.latestSnapshot, "mlp_2layer", scn.weather);
  assert.equal(pred.available, true);
  assert.equal(pred.probabilities.length, 4096);
  for (const p of pred.probabilities) {
    assert.ok(p >= 0 && p <= 1);
  }
  assert.ok(pred.maxProbability > pred.meanProbability);
});
