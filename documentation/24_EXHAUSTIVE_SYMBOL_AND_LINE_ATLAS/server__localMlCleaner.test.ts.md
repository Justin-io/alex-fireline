# Line-by-Line Atlas: `server/localMlCleaner.test.ts`

- **File**: [`server/localMlCleaner.test.ts`](../../server/localMlCleaner.test.ts)
- **Total Lines**: `175`
- **Imports**: `6` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `0`

- **Tests**: `6`

## Imports
- `L1–L1`: `import assert from "node:assert/strict";`
- `L2–L2`: `import test from "node:test";`
- `L3–L3`: `import { loadCachedRealDatasets } from "./realGeoIngest";`
- `L4–L4`: `import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./localMlCleaner";`
- `L5–L5`: `import { applyCleanedDataToDataset } from "../src/core/dataCleaner";`
- `L6–L6`: `import { TOTAL_CELLS } from "../src/core/contracts";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L14–L41` | local ML cleaner parses dirty weather CSV, dedupes, sorts and normalizes sentinels |
| `L43–L68` | local ML cleaner dedupes assets, sorts descending by priority and applies to copied real dataset |
| `L70–L89` | local ML cleaner routes FIRMS rows to firmsDetections with real provenance |
| `L91–L112` | local ML cleaner isolates out-of-distribution text as metadata-only and never mutates active dataset |
| `L114–L133` | local ML cleaner routes complete 4096-cell grid to elevation and partial grids to metadata-only |
| `L135–L174` | routeCleanedAnalysis never auto-applies archived/tabular or OOD outputs and exposes sort keys |

## Function, Class & Component Breakdown
### function `realBase` (`L8–L12`, 5 lines)
```ts
function realBase()
```
- **Calls**: `Error`, `find`, `loadCachedRealDatasets`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import assert from "node:assert/strict";
   2 | import test from "node:test";
   3 | import { loadCachedRealDatasets } from "./realGeoIngest";
   4 | import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./localMlCleaner";
   5 | import { applyCleanedDataToDataset } from "../src/core/dataCleaner";
   6 | import { TOTAL_CELLS } from "../src/core/contracts";
   7 | 
   8 | function realBase() {
   9 |   const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  10 |   if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  11 |   return found;
  12 | }
  13 | 
  14 | test("local ML cleaner parses dirty weather CSV, dedupes, sorts and normalizes sentinels", () => {
  15 |   const content = [
  16 |     " TICK , Temp_C , relative_humidity_pct , wind_speed_mps , wind_from_deg , simulated_minutes",
  17 |     "1, 35 , 19 , 12.2 , 230 , 10",
  18 |     "0, 34 , NaN , 10.5 , 225 , 0",
  19 |     "0, 34 , -9999 , 10.5 , 225 , 0",
  20 |   ].join("\n");
  21 |   const res = cleanUnknownDataLocally({ fileName: "weather.csv", content });
  22 |   assert.equal(res.routing.mlClass, "WEATHER_SERIES");
  23 |   assert.equal(res.analysis.domainCategory, "WEATHER_SERIES");
  24 |   assert.equal(res.analysis.rowCountBefore, 3);
  25 |   assert.equal(res.analysis.rowCountAfter, 2);
  26 |   assert.equal(res.routing.targetSection, "weatherSeries");
  27 |   assert.equal(res.routing.autoApply, true);
  28 |   assert.ok(res.routing.sortKeys.includes("tick"));
  29 |   assert.equal(res.mlIdentification.predictedClass, "WEATHER_SERIES");
  30 |   assert.equal(res.mlIdentification.available, true);
  31 | 
  32 |   const contentLines = res.analysis.cleanedContent.split("\n");
  33 |   assert.equal(contentLines.length, 3);
  34 |   assert.match(contentLines[0], /tick/);
  35 |   assert.match(contentLines[0], /temperatureC/);
  36 |   assert.match(contentLines[0], /windSpeedMps/);
  37 |   assert.ok(!/NaN|-9999| TICK /i.test(res.analysis.cleanedContent));
  38 |   // Sorted chronologically: tick 0 row precedes tick 1 row.
  39 |   assert.match(contentLines[1], /^0,/);
  40 |   assert.match(contentLines[2], /^1,/);
  41 | });
  42 | 
  43 | test("local ML cleaner dedupes assets, sorts descending by priority and applies to copied real dataset", () => {
  44 |   const rows = [
  45 |     { name: "School", row: 4, col: 5, priorityWeight: 1.2, populationAtRisk: 50, type: "INFRASTRUCTURE" },
  46 |     { name: "Hospital", row: 2, col: 3, priorityWeight: 4.8, populationAtRisk: 200, type: "INFRASTRUCTURE" },
  47 |     { name: "School", row: 4, col: 5, priorityWeight: 1.2, populationAtRisk: 50, type: "INFRASTRUCTURE" },
  48 |   ];
  49 |   const res = cleanUnknownDataLocally({ fileName: "assets.json", content: JSON.stringify(rows) });
  50 |   assert.equal(res.routing.targetSection, "assets");
  51 |   assert.equal(res.routing.autoApply, true);
  52 |   assert.equal(res.analysis.domainCategory, "PROTECTED_ASSETS");
  53 |   assert.equal(res.analysis.rowCountAfter, 2);
  54 |   assert.ok(res.routing.sortKeys.includes("priorityWeight"));
  55 | 
  56 |   const cleaned = JSON.parse(res.analysis.cleanedContent) as Array<Record<string, unknown>>;
  57 |   assert.equal(cleaned.length, 2);
  58 |   assert.equal(cleaned[0].name, "Hospital");
  59 |   assert.equal(cleaned[1].name, "School");
  60 | 
  61 |   const base = realBase();
  62 |   const baseAssets = base.assets.length;
  63 |   const applied = applyCleanedDataToDataset(base, res.analysis, "assets.json", "CLN-TEST-AST");
  64 |   assert.equal(applied.appliedSection, "assets");
  65 |   assert.equal(applied.dataset.assets.length, 2);
  66 |   assert.equal(applied.dataset.sourceClass, "UPLOADED");
  67 |   assert.equal(base.assets.length, baseAssets);
  68 | });
  69 | 
  70 | test("local ML cleaner routes FIRMS rows to firmsDetections with real provenance", () => {
  71 |   const content = [
  72 |     "latitude,longitude,bright_ti4,bright_ti5,frp,acq_date,acq_time,confidence,daynight,satellite,instrument",
  73 |     "11.41,76.70,330.2,290.1,12.4,2025-04-01,0612,h,D,N,VIIRS",
  74 |     "11.42,76.69,310.8,285.5,8.1,2025-04-02,0312,n,N,VIIRS",
  75 |   ].join("\n");
  76 |   const res = cleanUnknownDataLocally({ fileName: "firms.csv", content });
  77 |   assert.equal(res.routing.targetSection, "firmsDetections");
  78 |   assert.equal(res.routing.autoApply, true);
  79 |   assert.equal(res.analysis.domainCategory, "FIRE_PERIMETER");
  80 | 
  81 |   const base = realBase();
  82 |   const applied = applyCleanedDataToDataset(base, res.analysis, "firms.csv", "CLN-TEST-FIRMS");
  83 |   assert.equal(applied.appliedSection, "firmsDetections");
  84 |   assert.equal(applied.dataset.firmsDetections?.length, 2);
  85 |   assert.equal(applied.dataset.firmsDetections?.[0].provenance, "FIRMS_NRT");
  86 |   assert.equal(applied.dataset.firmsDetections?.[0].acqDate, "2025-04-02");
  87 |   assert.equal(applied.dataset.firmsDetections?.[0].confidence, "nominal");
  88 |   assert.equal(applied.dataset.firmsDetections?.[0].sensor, "VIIRS_SNPP");
  89 | });
  90 | 
  91 | test("local ML cleaner isolates out-of-distribution text as metadata-only and never mutates active dataset", () => {
  92 |   const content = "just some random notes about my shopping list and movies to watch this weekend with friends";
  93 |   const res = cleanUnknownDataLocally({ fileName: "notes.txt", content });
  94 |   assert.equal(res.mlIdentification.isOutOfDistribution, true);
  95 |   assert.equal(res.routing.targetSection, "metadataOnly");
  96 |   assert.equal(res.routing.autoApply, false);
  97 |   assert.equal(res.routing.isOutOfDistribution, true);
  98 |   assert.equal(res.routing.applied, false);
  99 | 
 100 |   const base = realBase();
 101 |   const applied = applyCleanedDataToDataset(base, res.analysis, "notes.txt", "CLN-TEST-OOD");
 102 |   assert.equal(applied.appliedSection, "metadataOnly");
 103 |   const cleanApplied = applyCleanedDataToDataset(
 104 |     base,
 105 |     { ...res.analysis, domainCategory: "UNKNOWN" },
 106 |     "notes.txt",
 107 |     "CLN-TEST-UNKNOWN",
 108 |   );
 109 |   assert.equal(cleanApplied.appliedSection, "metadataOnly");
 110 |   // Nothing about the base dataset was mutated even when rows look asset-like.
 111 |   assert.equal(base.datasetVersionId, "REAL-NILGIRIS-2026");
 112 | });
 113 | 
 114 | test("local ML cleaner routes complete 4096-cell grid to elevation and partial grids to metadata-only", () => {
 115 |   const full = {
 116 |     crs: "EPSG:32643",
 117 |     width: 64,
 118 |     height: 64,
 119 |     elevation: Array.from({ length: TOTAL_CELLS }, (_, i) => 1000 + (i % 64)),
 120 |   };
 121 |   const fullRes = cleanUnknownDataLocally({ fileName: "dem.json", content: JSON.stringify(full) });
 122 |   assert.equal(fullRes.analysis.domainCategory, "GRID_LAYER");
 123 |   assert.equal(fullRes.routing.targetSection, "elevation");
 124 |   assert.equal(fullRes.routing.autoApply, true);
 125 | 
 126 |   const partialRes = cleanUnknownDataLocally({
 127 |     fileName: "partial_grid.json",
 128 |     content: JSON.stringify({ crs: "EPSG:32643", width: 64, height: 64, elevation: [1000, 1001, 1002] }),
 129 |   });
 130 |   assert.equal(partialRes.analysis.domainCategory, "GRID_LAYER");
 131 |   assert.equal(partialRes.routing.targetSection, "metadataOnly");
 132 |   assert.equal(partialRes.routing.autoApply, false);
 133 | });
 134 | 
 135 | test("routeCleanedAnalysis never auto-applies archived/tabular or OOD outputs and exposes sort keys", () => {
 136 |   const dlg = [
 137 |     JSON.stringify({ messages: [{ role: "user", content: "Explain fire spread" }, { role: "assistant", content: "Wind aligned with slope." }] }),
 138 |     JSON.stringify({ messages: [{ role: "user", content: "Why dispatch unit?" }, { role: "assistant", content: "Asset exposure high." }] }),
 139 |   ].join("\n");
 140 |   const clean = cleanUnknownDataLocally({ fileName: "dialogue.jsonl", content: dlg });
 141 |   assert.equal(clean.routing.targetSection, "metadataOnly");
 142 |   assert.equal(clean.routing.autoApply, false);
 143 | 
 144 |   const analysis = {
 145 |     dataType: "CSV" as const,
 146 |     domainCategory: "TABULAR_GENERIC" as const,
 147 |     inputCondition: "CLEANED" as const,
 148 |     summary: "FWI table",
 149 |     issuesFound: [],
 150 |     cleaningActions: [],
 151 |     crsDetected: null,
 152 |     cleanedFormat: "CSV" as const,
 153 |     cleanedContent: "year,month,day,FWI,area\n2025,4,1,12.4,3\n",
 154 |     rowCountBefore: 1,
 155 |     rowCountAfter: 1,
 156 |     confidence: 0.9,
 157 |   };
 158 |   const routed = routeCleanedAnalysis(analysis, {
 159 |     available: true,
 160 |     modelVersion: "unknown-data-id-v1.0.0",
 161 |     predictedClass: "HISTORICAL_FWI_TABULAR",
 162 |     confidence: 0.9,
 163 |     isOutOfDistribution: false,
 164 |     top3: [{ className: "HISTORICAL_FWI_TABULAR", probability: 0.9 }],
 165 |     detectedFormat: "CSV",
 166 |     qualityHints: [],
 167 |     recommendedAction: "Archive",
 168 |     inferenceMs: 1,
 169 |   });
 170 |   assert.equal(routed.targetSection, "metadataOnly");
 171 |   assert.equal(routed.autoApply, false);
 172 |   assert.ok(routed.sortKeys.includes("year"));
 173 |   assert.ok(routed.sortKeys.includes("FWI"));
 174 | });
 175 | 
```
