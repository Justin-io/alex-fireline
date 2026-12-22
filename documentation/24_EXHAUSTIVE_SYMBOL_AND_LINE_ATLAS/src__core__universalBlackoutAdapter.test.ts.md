# Line-by-Line Atlas: `src/core/universalBlackoutAdapter.test.ts`

- **File**: [`src/core/universalBlackoutAdapter.test.ts`](../../src/core/universalBlackoutAdapter.test.ts)
- **Total Lines**: `92`
- **Imports**: `5` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `4`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L3`: `import fs from "node:fs";`
- `L4–L4`: `import path from "node:path";`
- `L5–L8`: `import {   analyzeUnknownWildfireDataset,   runUnsupervisedDawidSkene, } from "./universalBlackoutAdapter";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L10–L29` | unsupervised Dawid-Skene EM catches an inverted rogue sensor with zero labels |
| `L31–L49` | spectral-initialized Dawid-Skene EM still isolates both rogue sensors under 50% corruption |
| `L51–L76` | universal adapter cleans messy unknown CSV with renamed cols, mixed units, sentinels, and duplicates |
| `L78–L91` | universal adapter runs zero-shot forecast on real unseen NASA/NOAA NDWS 64x64 chip |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import fs from "node:fs";
   4 | import path from "node:path";
   5 | import {
   6 |   analyzeUnknownWildfireDataset,
   7 |   runUnsupervisedDawidSkene,
   8 | } from "./universalBlackoutAdapter";
   9 | 
  10 | test("unsupervised Dawid-Skene EM catches an inverted rogue sensor with zero labels", () => {
  11 |   const obs: Array<{ groupKey: string; sourceId: string; value: number }> = [];
  12 |   for (let i = 0; i < 80; i++) {
  13 |     const truthHot = i % 3 === 0 ? 1 : 0;
  14 |     const g = `C${1000 + i}:0`;
  15 |     obs.push({ groupKey: g, sourceId: "UAV_ALPHA", value: truthHot ? 0.88 : 0.12 });
  16 |     obs.push({ groupKey: g, sourceId: "SAT_BETA", value: truthHot ? 0.84 : 0.18 });
  17 |     obs.push({ groupKey: g, sourceId: "GROUND_GAMMA", value: truthHot ? 0.91 : 0.09 });
  18 |     // Rogue unseen sensor emits inverted polarity!
  19 |     obs.push({ groupKey: g, sourceId: "SPOOFED_X", value: truthHot ? 0.08 : 0.92 });
  20 |   }
  21 |   const ds = runUnsupervisedDawidSkene(obs);
  22 |   assert.equal(ds.active, true);
  23 |   assert.ok(ds.rogueSourcesDetected.includes("SPOOFED_X"));
  24 |   const rogue = ds.sources.find((s) => s.sourceId === "SPOOFED_X")!;
  25 |   assert.equal(rogue.inverted, true);
  26 |   assert.equal(rogue.trust, 0.02);
  27 |   const clean = ds.sources.find((s) => s.sourceId === "GROUND_GAMMA")!;
  28 |   assert.ok(clean.trust > 0.8);
  29 | });
  30 | 
  31 | test("spectral-initialized Dawid-Skene EM still isolates both rogue sensors under 50% corruption", () => {
  32 |   const obs: Array<{ groupKey: string; sourceId: string; value: number }> = [];
  33 |   for (let i = 0; i < 120; i++) {
  34 |     const hot = i % 4 === 0;
  35 |     const g = `C${1500 + i}:0`;
  36 |     // 2 clean sources + 2 inverted rogue sources (exact 50% split!)
  37 |     obs.push({ groupKey: g, sourceId: "CLEAN_A", value: hot ? 0.90 : 0.10 });
  38 |     obs.push({ groupKey: g, sourceId: "CLEAN_B", value: hot ? 0.86 : 0.14 });
  39 |     obs.push({ groupKey: g, sourceId: "POISON_C", value: hot ? 0.11 : 0.89 });
  40 |     obs.push({ groupKey: g, sourceId: "POISON_D", value: hot ? 0.08 : 0.92 });
  41 |   }
  42 |   const ds = runUnsupervisedDawidSkene(obs);
  43 |   assert.equal(ds.active, true);
  44 |   // Spectral eigenvector cleanly separates the two anti-correlated clusters (zero random failure!)
  45 |   const trusts = Object.fromEntries(ds.sources.map((s) => [s.sourceId, s.trust]));
  46 |   const cleanGroupSame = trusts.CLEAN_A > 0.7 && trusts.CLEAN_B > 0.7 && trusts.POISON_C < 0.1 && trusts.POISON_D < 0.1;
  47 |   const flippedClean = trusts.POISON_C > 0.7 && trusts.POISON_D > 0.7 && trusts.CLEAN_A < 0.1 && trusts.CLEAN_B < 0.1;
  48 |   assert.ok(cleanGroupSame || flippedClean, `expected exact bipartite spectral separation, got ${JSON.stringify(trusts)}`);
  49 | });
  50 | 
  51 | test("universal adapter cleans messy unknown CSV with renamed cols, mixed units, sentinels, and duplicates", () => {
  52 |   const csv = [
  53 |     "sensor_id,grid_id,obs_step,heat_pct,wind_mph,temp_fahrenheit,alt_ft",
  54 |     "NODE_1,C2015,10,82.5,20,86,6500",
  55 |     "NODE_1,C2015,10,82.5,20,86,6500",
  56 |     "NODE_2,C2016,10,-999,18,84,6400",
  57 |     "NODE_3,C2017,10,145,22,88,6600",
  58 |     "NODE_4,C2018,10,NA,19,85,6550",
  59 |   ].join("\n");
  60 |   const out = analyzeUnknownWildfireDataset({ fileName: "messy_unknown.csv", content: csv });
  61 |   assert.equal(out.detectedFormat, "CSV_TABULAR");
  62 |   assert.equal(out.rawRecordCount, 5);
  63 |   assert.equal(out.duplicatesDropped, 1);
  64 |   assert.ok(out.sentinelsRemoved >= 2, "must drop -999 and out-of-range 145%");
  65 |   assert.ok(out.unitsConverted.thermalPctToFrac >= 1);
  66 |   assert.ok(out.unitsConverted.windMphToMps >= 1);
  67 |   assert.ok(out.unitsConverted.tempFToC >= 1);
  68 |   assert.ok(out.unitsConverted.elevFtToM >= 1);
  69 |   // Check semantic role inference on unknown renamed columns
  70 |   const roles = Object.fromEntries(out.columnProfiles.map((p) => [p.rawName, p.inferredRole]));
  71 |   assert.equal(roles.sensor_id, "source_id");
  72 |   assert.equal(roles.heat_pct, "thermal");
  73 |   assert.equal(roles.wind_mph, "wind_speed");
  74 |   assert.equal(roles.temp_fahrenheit, "temp_c");
  75 |   assert.equal(roles.alt_ft, "elevation");
  76 | });
  77 | 
  78 | test("universal adapter runs zero-shot forecast on real unseen NASA/NOAA NDWS 64x64 chip", () => {
  79 |   const ndwsPath = path.resolve(process.cwd(), "storage", "datasets", "real", "NDWS-REAL-TEST-PEAK.json");
  80 |   assert.ok(fs.existsSync(ndwsPath));
  81 |   const out = analyzeUnknownWildfireDataset({
  82 |     fileName: "NDWS-REAL-TEST-PEAK.json",
  83 |     content: fs.readFileSync(ndwsPath, "utf-8"),
  84 |   });
  85 |   assert.equal(out.detectedFormat, "WILDFIRE_GRID_64X64");
  86 |   assert.ok(out.zeroShotGrid);
  87 |   assert.ok(out.zeroShotGrid.activePrevCells > 0);
  88 |   assert.ok(out.zeroShotGrid.expectedNew60m >= out.zeroShotGrid.expectedNew30m);
  89 |   assert.equal(out.zeroShotGrid.pNew60m.length, 4096);
  90 |   assert.ok(out.zeroShotGrid.pNew60m.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
  91 | });
  92 | 
```
