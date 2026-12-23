import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import type { DatasetVersion } from "../core/contracts";
import { TOTAL_CELLS } from "../core/contracts";
import { computeStaticRiskLayer } from "../core/physics";
import { createScenarioConfig } from "../core/presets";
import { computeDatasetFieldsCpu, createWebGpuDatasetEngine } from "./webgpuEngine";

function loadRealNilgiris(): DatasetVersion {
  const full = path.resolve(process.cwd(), "storage", "datasets", "real", "REAL-NILGIRIS-2026.json");
  return JSON.parse(fs.readFileSync(full, "utf-8")) as DatasetVersion;
}

test("WebGPU CPU parity engine matches computeStaticRiskLayer on REAL-NILGIRIS-2026", () => {
  const ds = loadRealNilgiris();
  const w0 = ds.weatherSeries?.[0];
  assert.ok(w0, "REAL-NILGIRIS-2026 must contain observed weatherSeries[0]");
  const scenario = createScenarioConfig({
    scenarioId: "TEST-GPU-PARITY",
    name: "GPU Parity",
    datasetVersionId: ds.datasetVersionId,
    weather: {
      windSpeedMps: w0.windSpeedMps,
      windFromDeg: w0.windFromDeg,
      temperatureC: w0.temperatureC,
      relativeHumidityPct: w0.relativeHumidityPct,
      precipitationMmPerHr: w0.precipitationMmPerHr,
      windShiftPerHourDeg: 0,
    },
    fuelMoistureMultiplier: 0.85,
  });

  const expectedRisk = computeStaticRiskLayer(ds, scenario);
  const res = computeDatasetFieldsCpu(ds, {
    temperatureC: w0.temperatureC,
    relativeHumidityPct: w0.relativeHumidityPct,
    windSpeedMps: w0.windSpeedMps,
    windFromDeg: w0.windFromDeg,
    fuelMoistureMultiplier: 0.85,
  });

  assert.equal(res.risk.length, TOTAL_CELLS);
  assert.equal(res.rosMPerMin.length, TOTAL_CELLS);
  assert.equal(res.intensityKwM.length, TOTAL_CELLS);
  assert.ok(res.summary.burnableCells > 0);
  assert.ok(res.summary.peakRosMPerMin > 0);
  assert.ok(res.summary.peakIntensityKwM > 0);

  let maxDiff = 0;
  for (let i = 0; i < TOTAL_CELLS; i++) {
    assert.ok(Number.isFinite(res.risk[i]) && res.risk[i] >= 0 && res.risk[i] <= 1);
    assert.ok(Number.isFinite(res.rosMPerMin[i]) && res.rosMPerMin[i] >= 0);
    assert.ok(Number.isFinite(res.intensityKwM[i]) && res.intensityKwM[i] >= 0);
    if (ds.burnableMask[i] !== 1) {
      assert.equal(res.risk[i], 0);
      assert.equal(res.rosMPerMin[i], 0);
      assert.equal(res.intensityKwM[i], 0);
    }
    const diff = Math.abs(res.risk[i] - expectedRisk[i]);
    if (diff > maxDiff) maxDiff = diff;
  }
  assert.ok(maxDiff <= 0.002, `Expected risk parity <= 0.002, got ${maxDiff}`);
});

test("WebGPU engine falls back cleanly in Node (no navigator.gpu) and disposes safely", async () => {
  const ds = loadRealNilgiris();
  const engine = createWebGpuDatasetEngine();
  const out = await engine.uploadAndCompute(ds, {
    temperatureC: Number.NaN,
    relativeHumidityPct: -5,
    windSpeedMps: 12,
    windFromDeg: 225,
    fuelMoistureMultiplier: 0.9,
  });
  assert.ok(out !== null);
  assert.equal(out.summary.backend, "cpu");
  assert.ok(out.summary.fallbackReason !== null);
  assert.equal(out.risk.length, TOTAL_CELLS);
  assert.ok(out.risk.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
  engine.dispose();
  const afterDispose = await engine.uploadAndCompute(ds, {
    temperatureC: 30,
    relativeHumidityPct: 30,
    windSpeedMps: 5,
    windFromDeg: 180,
    fuelMoistureMultiplier: 1,
  });
  assert.equal(afterDispose, null);
});
