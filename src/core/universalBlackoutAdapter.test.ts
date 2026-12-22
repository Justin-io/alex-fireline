import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  analyzeUnknownWildfireDataset,
  runUnsupervisedDawidSkene,
} from "./universalBlackoutAdapter";

test("unsupervised Dawid-Skene EM catches an inverted rogue sensor with zero labels", () => {
  const obs: Array<{ groupKey: string; sourceId: string; value: number }> = [];
  for (let i = 0; i < 80; i++) {
    const truthHot = i % 3 === 0 ? 1 : 0;
    const g = `C${1000 + i}:0`;
    obs.push({ groupKey: g, sourceId: "UAV_ALPHA", value: truthHot ? 0.88 : 0.12 });
    obs.push({ groupKey: g, sourceId: "SAT_BETA", value: truthHot ? 0.84 : 0.18 });
    obs.push({ groupKey: g, sourceId: "GROUND_GAMMA", value: truthHot ? 0.91 : 0.09 });
    // Rogue unseen sensor emits inverted polarity!
    obs.push({ groupKey: g, sourceId: "SPOOFED_X", value: truthHot ? 0.08 : 0.92 });
  }
  const ds = runUnsupervisedDawidSkene(obs);
  assert.equal(ds.active, true);
  assert.ok(ds.rogueSourcesDetected.includes("SPOOFED_X"));
  const rogue = ds.sources.find((s) => s.sourceId === "SPOOFED_X")!;
  assert.equal(rogue.inverted, true);
  assert.equal(rogue.trust, 0.02);
  const clean = ds.sources.find((s) => s.sourceId === "GROUND_GAMMA")!;
  assert.ok(clean.trust > 0.8);
});

test("spectral-initialized Dawid-Skene EM still isolates both rogue sensors under 50% corruption", () => {
  const obs: Array<{ groupKey: string; sourceId: string; value: number }> = [];
  for (let i = 0; i < 120; i++) {
    const hot = i % 4 === 0;
    const g = `C${1500 + i}:0`;
    // 2 clean sources + 2 inverted rogue sources (exact 50% split!)
    obs.push({ groupKey: g, sourceId: "CLEAN_A", value: hot ? 0.90 : 0.10 });
    obs.push({ groupKey: g, sourceId: "CLEAN_B", value: hot ? 0.86 : 0.14 });
    obs.push({ groupKey: g, sourceId: "POISON_C", value: hot ? 0.11 : 0.89 });
    obs.push({ groupKey: g, sourceId: "POISON_D", value: hot ? 0.08 : 0.92 });
  }
  const ds = runUnsupervisedDawidSkene(obs);
  assert.equal(ds.active, true);
  // Spectral eigenvector cleanly separates the two anti-correlated clusters (zero random failure!)
  const trusts = Object.fromEntries(ds.sources.map((s) => [s.sourceId, s.trust]));
  const cleanGroupSame = trusts.CLEAN_A > 0.7 && trusts.CLEAN_B > 0.7 && trusts.POISON_C < 0.1 && trusts.POISON_D < 0.1;
  const flippedClean = trusts.POISON_C > 0.7 && trusts.POISON_D > 0.7 && trusts.CLEAN_A < 0.1 && trusts.CLEAN_B < 0.1;
  assert.ok(cleanGroupSame || flippedClean, `expected exact bipartite spectral separation, got ${JSON.stringify(trusts)}`);
});

test("universal adapter cleans messy unknown CSV with renamed cols, mixed units, sentinels, and duplicates", () => {
  const csv = [
    "sensor_id,grid_id,obs_step,heat_pct,wind_mph,temp_fahrenheit,alt_ft",
    "NODE_1,C2015,10,82.5,20,86,6500",
    "NODE_1,C2015,10,82.5,20,86,6500",
    "NODE_2,C2016,10,-999,18,84,6400",
    "NODE_3,C2017,10,145,22,88,6600",
    "NODE_4,C2018,10,NA,19,85,6550",
  ].join("\n");
  const out = analyzeUnknownWildfireDataset({ fileName: "messy_unknown.csv", content: csv });
  assert.equal(out.detectedFormat, "CSV_TABULAR");
  assert.equal(out.rawRecordCount, 5);
  assert.equal(out.duplicatesDropped, 1);
  assert.ok(out.sentinelsRemoved >= 2, "must drop -999 and out-of-range 145%");
  assert.ok(out.unitsConverted.thermalPctToFrac >= 1);
  assert.ok(out.unitsConverted.windMphToMps >= 1);
  assert.ok(out.unitsConverted.tempFToC >= 1);
  assert.ok(out.unitsConverted.elevFtToM >= 1);
  // Check semantic role inference on unknown renamed columns
  const roles = Object.fromEntries(out.columnProfiles.map((p) => [p.rawName, p.inferredRole]));
  assert.equal(roles.sensor_id, "source_id");
  assert.equal(roles.heat_pct, "thermal");
  assert.equal(roles.wind_mph, "wind_speed");
  assert.equal(roles.temp_fahrenheit, "temp_c");
  assert.equal(roles.alt_ft, "elevation");
});

test("universal adapter runs zero-shot forecast on real unseen NASA/NOAA NDWS 64x64 chip", () => {
  const ndwsPath = path.resolve(process.cwd(), "storage", "datasets", "real", "NDWS-REAL-TEST-PEAK.json");
  assert.ok(fs.existsSync(ndwsPath));
  const out = analyzeUnknownWildfireDataset({
    fileName: "NDWS-REAL-TEST-PEAK.json",
    content: fs.readFileSync(ndwsPath, "utf-8"),
  });
  assert.equal(out.detectedFormat, "WILDFIRE_GRID_64X64");
  assert.ok(out.zeroShotGrid);
  assert.ok(out.zeroShotGrid.activePrevCells > 0);
  assert.ok(out.zeroShotGrid.expectedNew60m >= out.zeroShotGrid.expectedNew30m);
  assert.equal(out.zeroShotGrid.pNew60m.length, 4096);
  assert.ok(out.zeroShotGrid.pNew60m.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
});
