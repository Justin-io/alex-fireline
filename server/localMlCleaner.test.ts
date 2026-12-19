import assert from "node:assert/strict";
import test from "node:test";
import { loadCachedRealDatasets } from "./realGeoIngest";
import { cleanUnknownDataLocally, routeCleanedAnalysis } from "./localMlCleaner";
import { applyCleanedDataToDataset } from "../src/core/dataCleaner";
import { TOTAL_CELLS } from "../src/core/contracts";

function realBase() {
  const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  return found;
}

test("local ML cleaner parses dirty weather CSV, dedupes, sorts and normalizes sentinels", () => {
  const content = [
    " TICK , Temp_C , relative_humidity_pct , wind_speed_mps , wind_from_deg , simulated_minutes",
    "1, 35 , 19 , 12.2 , 230 , 10",
    "0, 34 , NaN , 10.5 , 225 , 0",
    "0, 34 , -9999 , 10.5 , 225 , 0",
  ].join("\n");
  const res = cleanUnknownDataLocally({ fileName: "weather.csv", content });
  assert.equal(res.routing.mlClass, "WEATHER_SERIES");
  assert.equal(res.analysis.domainCategory, "WEATHER_SERIES");
  assert.equal(res.analysis.rowCountBefore, 3);
  assert.equal(res.analysis.rowCountAfter, 2);
  assert.equal(res.routing.targetSection, "weatherSeries");
  assert.equal(res.routing.autoApply, true);
  assert.ok(res.routing.sortKeys.includes("tick"));
  assert.equal(res.mlIdentification.predictedClass, "WEATHER_SERIES");
  assert.equal(res.mlIdentification.available, true);

  const contentLines = res.analysis.cleanedContent.split("\n");
  assert.equal(contentLines.length, 3);
  assert.match(contentLines[0], /tick/);
  assert.match(contentLines[0], /temperatureC/);
  assert.match(contentLines[0], /windSpeedMps/);
  assert.ok(!/NaN|-9999| TICK /i.test(res.analysis.cleanedContent));
  // Sorted chronologically: tick 0 row precedes tick 1 row.
  assert.match(contentLines[1], /^0,/);
  assert.match(contentLines[2], /^1,/);
});

test("local ML cleaner dedupes assets, sorts descending by priority and applies to copied real dataset", () => {
  const rows = [
    { name: "School", row: 4, col: 5, priorityWeight: 1.2, populationAtRisk: 50, type: "INFRASTRUCTURE" },
    { name: "Hospital", row: 2, col: 3, priorityWeight: 4.8, populationAtRisk: 200, type: "INFRASTRUCTURE" },
    { name: "School", row: 4, col: 5, priorityWeight: 1.2, populationAtRisk: 50, type: "INFRASTRUCTURE" },
  ];
  const res = cleanUnknownDataLocally({ fileName: "assets.json", content: JSON.stringify(rows) });
  assert.equal(res.routing.targetSection, "assets");
  assert.equal(res.routing.autoApply, true);
  assert.equal(res.analysis.domainCategory, "PROTECTED_ASSETS");
  assert.equal(res.analysis.rowCountAfter, 2);
  assert.ok(res.routing.sortKeys.includes("priorityWeight"));

  const cleaned = JSON.parse(res.analysis.cleanedContent) as Array<Record<string, unknown>>;
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].name, "Hospital");
  assert.equal(cleaned[1].name, "School");

  const base = realBase();
  const baseAssets = base.assets.length;
  const applied = applyCleanedDataToDataset(base, res.analysis, "assets.json", "CLN-TEST-AST");
  assert.equal(applied.appliedSection, "assets");
  assert.equal(applied.dataset.assets.length, 2);
  assert.equal(applied.dataset.sourceClass, "UPLOADED");
  assert.equal(base.assets.length, baseAssets);
});

test("local ML cleaner routes FIRMS rows to firmsDetections with real provenance", () => {
  const content = [
    "latitude,longitude,bright_ti4,bright_ti5,frp,acq_date,acq_time,confidence,daynight,satellite,instrument",
    "11.41,76.70,330.2,290.1,12.4,2025-04-01,0612,h,D,N,VIIRS",
    "11.42,76.69,310.8,285.5,8.1,2025-04-02,0312,n,N,VIIRS",
  ].join("\n");
  const res = cleanUnknownDataLocally({ fileName: "firms.csv", content });
  assert.equal(res.routing.targetSection, "firmsDetections");
  assert.equal(res.routing.autoApply, true);
  assert.equal(res.analysis.domainCategory, "FIRE_PERIMETER");

  const base = realBase();
  const applied = applyCleanedDataToDataset(base, res.analysis, "firms.csv", "CLN-TEST-FIRMS");
  assert.equal(applied.appliedSection, "firmsDetections");
  assert.equal(applied.dataset.firmsDetections?.length, 2);
  assert.equal(applied.dataset.firmsDetections?.[0].provenance, "FIRMS_NRT");
  assert.equal(applied.dataset.firmsDetections?.[0].acqDate, "2025-04-02");
  assert.equal(applied.dataset.firmsDetections?.[0].confidence, "nominal");
  assert.equal(applied.dataset.firmsDetections?.[0].sensor, "VIIRS_SNPP");
});

test("local ML cleaner isolates out-of-distribution text as metadata-only and never mutates active dataset", () => {
  const content = "just some random notes about my shopping list and movies to watch this weekend with friends";
  const res = cleanUnknownDataLocally({ fileName: "notes.txt", content });
  assert.equal(res.mlIdentification.isOutOfDistribution, true);
  assert.equal(res.routing.targetSection, "metadataOnly");
  assert.equal(res.routing.autoApply, false);
  assert.equal(res.routing.isOutOfDistribution, true);
  assert.equal(res.routing.applied, false);

  const base = realBase();
  const applied = applyCleanedDataToDataset(base, res.analysis, "notes.txt", "CLN-TEST-OOD");
  assert.equal(applied.appliedSection, "metadataOnly");
  const cleanApplied = applyCleanedDataToDataset(
    base,
    { ...res.analysis, domainCategory: "UNKNOWN" },
    "notes.txt",
    "CLN-TEST-UNKNOWN",
  );
  assert.equal(cleanApplied.appliedSection, "metadataOnly");
  // Nothing about the base dataset was mutated even when rows look asset-like.
  assert.equal(base.datasetVersionId, "REAL-NILGIRIS-2026");
});

test("local ML cleaner routes complete 4096-cell grid to elevation and partial grids to metadata-only", () => {
  const full = {
    crs: "EPSG:32643",
    width: 64,
    height: 64,
    elevation: Array.from({ length: TOTAL_CELLS }, (_, i) => 1000 + (i % 64)),
  };
  const fullRes = cleanUnknownDataLocally({ fileName: "dem.json", content: JSON.stringify(full) });
  assert.equal(fullRes.analysis.domainCategory, "GRID_LAYER");
  assert.equal(fullRes.routing.targetSection, "elevation");
  assert.equal(fullRes.routing.autoApply, true);

  const partialRes = cleanUnknownDataLocally({
    fileName: "partial_grid.json",
    content: JSON.stringify({ crs: "EPSG:32643", width: 64, height: 64, elevation: [1000, 1001, 1002] }),
  });
  assert.equal(partialRes.analysis.domainCategory, "GRID_LAYER");
  assert.equal(partialRes.routing.targetSection, "metadataOnly");
  assert.equal(partialRes.routing.autoApply, false);
});

test("routeCleanedAnalysis never auto-applies archived/tabular or OOD outputs and exposes sort keys", () => {
  const dlg = [
    JSON.stringify({ messages: [{ role: "user", content: "Explain fire spread" }, { role: "assistant", content: "Wind aligned with slope." }] }),
    JSON.stringify({ messages: [{ role: "user", content: "Why dispatch unit?" }, { role: "assistant", content: "Asset exposure high." }] }),
  ].join("\n");
  const clean = cleanUnknownDataLocally({ fileName: "dialogue.jsonl", content: dlg });
  assert.equal(clean.routing.targetSection, "metadataOnly");
  assert.equal(clean.routing.autoApply, false);

  const analysis = {
    dataType: "CSV" as const,
    domainCategory: "TABULAR_GENERIC" as const,
    inputCondition: "CLEANED" as const,
    summary: "FWI table",
    issuesFound: [],
    cleaningActions: [],
    crsDetected: null,
    cleanedFormat: "CSV" as const,
    cleanedContent: "year,month,day,FWI,area\n2025,4,1,12.4,3\n",
    rowCountBefore: 1,
    rowCountAfter: 1,
    confidence: 0.9,
  };
  const routed = routeCleanedAnalysis(analysis, {
    available: true,
    modelVersion: "unknown-data-id-v1.0.0",
    predictedClass: "HISTORICAL_FWI_TABULAR",
    confidence: 0.9,
    isOutOfDistribution: false,
    top3: [{ className: "HISTORICAL_FWI_TABULAR", probability: 0.9 }],
    detectedFormat: "CSV",
    qualityHints: [],
    recommendedAction: "Archive",
    inferenceMs: 1,
  });
  assert.equal(routed.targetSection, "metadataOnly");
  assert.equal(routed.autoApply, false);
  assert.ok(routed.sortKeys.includes("year"));
  assert.ok(routed.sortKeys.includes("FWI"));
});
