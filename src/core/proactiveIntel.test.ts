import assert from "node:assert/strict";
import test from "node:test";
import type { DatasetVersion } from "./contracts";
import { loadCachedRealDatasets } from "../../server/realGeoIngest";
import { analyzeFireIntelligenceAndDispatch } from "./dispatch";
import { executeFullSimulation } from "./physics";
import { createScenarioConfig, SCENARIO_PRESETS, snapScenarioToDataset } from "./presets";
import { evaluateProactiveIntelligence } from "./proactiveIntel";

function loadRealDataset(): DatasetVersion {
  const ds = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  if (!ds) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  return structuredClone(ds);
}

test("evaluateProactiveIntelligence evaluates all 8 triggers and respects wrap-around wind shifts", () => {
  const ds = loadRealDataset();
  const wxDs = {
    ...ds,
    weatherSeries: [
      {
        tick: 0,
        simulatedMinutes: 0,
        windSpeedMps: 8,
        windGustMps: 11,
        windFromDeg: 350,
        temperatureC: 30,
        relativeHumidityPct: 28,
        vpdKpa: 3.1,
        hainesIndex: 4,
        precipitationMmPerHr: 0,
      },
      {
        tick: 1,
        simulatedMinutes: 60,
        windSpeedMps: 11,
        windGustMps: 15,
        windFromDeg: 35, // wrap-around shift past 350°..358° clearly exceeds 25° threshold
        temperatureC: 32,
        relativeHumidityPct: 22,
        vpdKpa: 3.8,
        hainesIndex: 5,
        precipitationMmPerHr: 0,
      },
    ],
  };

  const ext = SCENARIO_PRESETS[1];
  const scenario = snapScenarioToDataset(wxDs, createScenarioConfig({
    scenarioId: "SCN-PRO-EXT",
    name: ext.label,
    datasetVersionId: wxDs.datasetVersionId,
    ignitionCells: ext.ignitionCells,
    durationMinutes: 90,
    weather: {
      windSpeedMps: 14,
      windFromDeg: 350,
      temperatureC: 36,
      relativeHumidityPct: 16,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 4,
    },
    fuelMoistureMultiplier: 0.65,
    strategyId: "NO_INTERVENTION",
    randomSeed: 777,
  }));
  const run = executeFullSimulation({ runId: "RUN-PRO-EXT", dataset: wxDs, scenario });
  const plan = analyzeFireIntelligenceAndDispatch(wxDs, run);
  const intel = evaluateProactiveIntelligence({ dataset: wxDs, run, plan });

  assert.equal(intel.triggers.length, 8);
  assert.ok(intel.behavior.threatScore >= 0 && intel.behavior.threatScore <= 100);
  const expectedShift = Math.abs((((35 - plan.microMet.windFromDeg) % 360) + 540) % 360 - 180);
  assert.equal(intel.behavior.weatherOutlook.maxWindShiftDeg, Math.round(expectedShift));
  const windTrg = intel.triggers.find((t) => t.triggerId === "TRG-WIND-SHIFT-FLANK")!;
  assert.equal(windTrg.fired, true);
  assert.ok(intel.firedCount >= 2);
});

test("evaluateProactiveIntelligence flips trigger states when policy thresholds tighten", () => {
  const ds = loadRealDataset();
  const scenario = snapScenarioToDataset(ds, createScenarioConfig({
    scenarioId: "SCN-PRO-LOW",
    name: "Mild test",
    datasetVersionId: ds.datasetVersionId,
    durationMinutes: 40,
    weather: {
      windSpeedMps: 5,
      windFromDeg: 220,
      temperatureC: 24,
      relativeHumidityPct: 45,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 1,
    },
    fuelMoistureMultiplier: 1.0,
    strategyId: "OPTIMISED_L3",
    randomSeed: 123,
  }));
  const run = executeFullSimulation({ runId: "RUN-PRO-LOW", dataset: ds, scenario });
  const plan = analyzeFireIntelligenceAndDispatch(ds, run);

  const loose = evaluateProactiveIntelligence({
    dataset: ds,
    run,
    plan,
    policy: { intensityWarningKwM: 5000, intensityCriticalKwM: 7000, spottingWindThresholdMps: 25 },
  });
  const tight = evaluateProactiveIntelligence({
    dataset: ds,
    run,
    plan,
    policy: { intensityWarningKwM: 1, intensityCriticalKwM: 2, spottingWindThresholdMps: 2 },
  });

  assert.equal(loose.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.fired, false);
  assert.equal(tight.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.fired, true);
  assert.equal(tight.triggers.find((t) => t.triggerId === "TRG-BLOWUP-INTENSITY")?.severity, "CRITICAL");
  assert.equal(tight.escalationRequired, true);
});
