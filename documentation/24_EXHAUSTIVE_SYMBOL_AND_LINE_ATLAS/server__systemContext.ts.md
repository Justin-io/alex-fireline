# Line-by-Line Atlas: `server/systemContext.ts`

- **File**: [`server/systemContext.ts`](../../server/systemContext.ts)
- **Total Lines**: `504`
- **Imports**: `9` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `3` · **Constants**: `0`



## Imports
- `L4–L4`: `import { store } from "./store";`
- `L5–L5`: `import { getProviderDescriptors } from "./providers";`
- `L6–L6`: `import { getEarthConnectorStatuses } from "./earthIntel";`
- `L7–L7`: `import { getAntigravityCliStatus } from "./antigravityCleaner";`
- `L8–L8`: `import { loadNasaLocalSummary } from "./nasaFeeds";`
- `L9–L9`: `import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";`
- `L10–L10`: `import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";`
- `L11–L11`: `import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";`
- `L12–L12`: `import { getSectionSpec, getViewSpec, SYSTEM_VIEWS } from "../src/core/systemGuide";`

## Types, Interfaces & Enums
### export interface `OperatorScreenContext` (`L14–L19`)
- **Body (4 lines)**: `activeRunId?: string \| null;`, `activeDatasetId?: string \| null;`, `currentView?: string \| null;`, `currentSection?: string \| null;`

### export interface `FullSystemContext` (`L21–L193`)
- **Body (171 lines)**: `capturedAt: string;`, `screen: {`, `currentView: string;`, `currentViewLabel: string;`, `currentViewPurpose: string;`, `currentSection: string \| null;`, `currentSectionTitle: string \| null;`, `sectionsOnCurrentPage: Array<{ sectionId: string; title: str`, `};`, `runtime: {`, `offlineMode: boolean;`, `dailyBudgetUsd: number;`, `spentTodayUsd: number;`, `datasetCount: number;`, `scenarioCount: number;`, `runCount: number;`, `comparisonCount: number;`, `missionCount: number;`

## Function, Class & Component Breakdown
### export function `buildFullSystemContext` (`L195–L195`, 1 lines)
```ts
export function buildFullSystemContext(opts: OperatorScreenContext = {}): FullSystemContext
```
- **Calls**: *(none)*

### export function `formatSystemContextForLlm` (`L469–L499`, 31 lines)
```ts
export function formatSystemContextForLlm(ctx: FullSystemContext): string
```
- **Comment**: Compact semantic briefing safe for Gemini Live system instructions & REST prompts.
- **Calls**: `SECTIONS`, `filter`, `ha`, `join`, `latestSeed`, `map`, `round`, `toFixed`

### function `latestSeed` (`L501–L503`, 3 lines)
```ts
function latestSeed(ctx: FullSystemContext): number
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Live Full-System Awareness Context Builder for ALEX.
   2 | // Reads authoritative runtime state across every FIRELINE subsystem — NEVER includes secret values.
   3 | 
   4 | import { store } from "./store";
   5 | import { getProviderDescriptors } from "./providers";
   6 | import { getEarthConnectorStatuses } from "./earthIntel";
   7 | import { getAntigravityCliStatus } from "./antigravityCleaner";
   8 | import { loadNasaLocalSummary } from "./nasaFeeds";
   9 | import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
  10 | import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
  11 | import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
  12 | import { getSectionSpec, getViewSpec, SYSTEM_VIEWS } from "../src/core/systemGuide";
  13 | 
  14 | export interface OperatorScreenContext {
  15 |   activeRunId?: string | null;
  16 |   activeDatasetId?: string | null;
  17 |   currentView?: string | null;
  18 |   currentSection?: string | null;
  19 | }
  20 | 
  21 | export interface FullSystemContext {
  22 |   capturedAt: string;
  23 |   screen: {
  24 |     currentView: string;
  25 |     currentViewLabel: string;
  26 |     currentViewPurpose: string;
  27 |     currentSection: string | null;
  28 |     currentSectionTitle: string | null;
  29 |     sectionsOnCurrentPage: Array<{ sectionId: string; title: string; summary: string }>;
  30 |   };
  31 |   runtime: {
  32 |     offlineMode: boolean;
  33 |     dailyBudgetUsd: number;
  34 |     spentTodayUsd: number;
  35 |     datasetCount: number;
  36 |     scenarioCount: number;
  37 |     runCount: number;
  38 |     comparisonCount: number;
  39 |     missionCount: number;
  40 |     eventCount: number;
  41 |     auditCount: number;
  42 |     agentTaskCount: number;
  43 |     adaptionBundleCount: number;
  44 |     cleanedDatasetCount: number;
  45 |     totalPages: number;
  46 |   };
  47 |   datasets: Array<{
  48 |     datasetVersionId: string;
  49 |     name: string;
  50 |     sourceClass: string;
  51 |     readiness: string;
  52 |     elevationMinM: number;
  53 |     elevationMaxM: number;
  54 |     roadCells: number;
  55 |     waterCells: number;
  56 |     assetCount: number;
  57 |     weatherSlices: number;
  58 |     crs: string;
  59 |     provenanceSources: string[];
  60 |   }>;
  61 |   activeDatasetId: string;
  62 |   activeRun: {
  63 |     runId: string;
  64 |     scenarioName: string;
  65 |     datasetVersionId: string;
  66 |     strategyId: string;
  67 |     tick: number;
  68 |     totalTicks: number;
  69 |     simulatedMinutes: number;
  70 |     burnedHectares: number;
  71 |     burningCells: number;
  72 |     activeFireFrontCells: number;
  73 |     peakIntensityKwM: number;
  74 |     windSpeedMps: number;
  75 |     windFromDeg: number;
  76 |     assetExposureScore: number;
  77 |     unitCount: number;
  78 |     assignmentCount: number;
  79 |   } | null;
  80 |   latestComparison: {
  81 |     comparisonId: string;
  82 |     randomSeed: number;
  83 |     baselineBurnedHa: number;
  84 |     basicBurnedHa: number | null;
  85 |     optimisedBurnedHa: number | null;
  86 |     basicBurnReductionPct: number | null;
  87 |     optimisedBurnReductionPct: number | null;
  88 |   } | null;
  89 |   dispatch: {
  90 |     nwcgClass: string;
  91 |     byramFlameLengthM: number;
  92 |     butlerCohenSsdM: number;
  93 |     totalEstimatedFrpMw: number;
  94 |     affectedAreaHa: number;
  95 |     potentially120mHa: number;
  96 |     totalPersonnel: number;
  97 |     primaryCorridor: string | null;
  98 |     primaryCorridorStatus: string | null;
  99 |     primaryCorridorEtaMin: number | null;
 100 |     clearCorridorsCount: number;
 101 |     fireClustersCount: number;
 102 |     exposedAssetsCount: number;
 103 |     topExposedAsset: string | null;
 104 |   } | null;
 105 |   proactiveIntel: {
 106 |     threatScore: number;
 107 |     threatLevel: string;
 108 |     crownFireRegime: string;
 109 |     maxSpotDistanceM: number;
 110 |     fwiProxy: number;
 111 |     fwiRating: string;
 112 |     escalationTrend: string;
 113 |     areaGrowthRateHaPerHr: number;
 114 |     deployedLineProdMPerHr: number;
 115 |     lineProdDeficitMPerHr: number;
 116 |     firedCount: number;
 117 |     criticalCount: number;
 118 |     warningCount: number;
 119 |     firedTriggers: Array<{ id: string; severity: string; metric: string | number; action: string }>;
 120 |     weatherShiftSummary: string;
 121 |     recentEvaluations: number;
 122 |   } | null;
 123 |   windShiftMission?: {
 124 |     missionId: string;
 125 |     runId: string;
 126 |     phase: string;
 127 |     currentTick: number;
 128 |     totalTicks: number;
 129 |     simulatedMinutes: number;
 130 |     disruptionApplied: boolean;
 131 |     windSpeedMps: number;
 132 |     windFromDeg: number;
 133 |     failedUnitId: string | null;
 134 |     activeFrontsCount: number;
 135 |     latestReplanMs: number | null;
 136 |     invariantsPassed: boolean;
 137 |     comparisonDeltaHaSaved: number | null;
 138 |   } | null;
 139 |   ml: {
 140 |     ready: boolean;
 141 |     spreadModelVersion: string | null;
 142 |     winner: string | null;
 143 |     trainChips: number;
 144 |     testPixelsEvaluated: number;
 145 |     mlpPrAuc: number | null;
 146 |     mlpRocAuc: number | null;
 147 |     mlpF1: number | null;
 148 |     persistencePrAuc: number | null;
 149 |     topFeatures: string[];
 150 |     liveInference: {
 151 |       predictedFireCells: number;
 152 |       expectedBurnAreaHa: number;
 153 |       maxProbability: number;
 154 |       inferenceMs: number;
 155 |     } | null;
 156 |     unknownDataModelVersion: string | null;
 157 |     unknownDataClasses: number;
 158 |     unknownDataMacroF1: number | null;
 159 |     fwiBenchmarksLoaded: boolean;
 160 |   };
 161 |   cleaners: {
 162 |     cliAvailable: boolean;
 163 |     cliBinary: string | null;
 164 |     localMlAvailable: boolean;
 165 |     localMlModelVersion: string | null;
 166 |     cleanedCount: number;
 167 |     latestCleaned: {
 168 |       cleanedId: string;
 169 |       fileName: string;
 170 |       domain: string;
 171 |       condition: string;
 172 |       readinessDelta: string;
 173 |       appliedDatasetVersionId: string | null;
 174 |       providerId: string;
 175 |     } | null;
 176 |   };
 177 |   nasa: {
 178 |     available: boolean;
 179 |     eonetTotal: number;
 180 |     eonetOpen: number;
 181 |     powerHourlyCount: number;
 182 |     powerDailyCount: number;
 183 |     nasaPowerDatasetVersionId: string | null;
 184 |     nasaApiKeyConfigured: boolean;
 185 |     firmsMapKeyConfigured: boolean;
 186 |   };
 187 |   providers: Array<{ id: string; health: string; configured: boolean; model: string }>;
 188 |   earthConnectors: Array<{ id: string; status: string; configured: boolean }>;
 189 |   recentMissions: Array<{ missionId: string; title: string; state: string; runId: string | null }>;
 190 |   recentEvents: Array<{ eventType: string; sourceService: string; runId: string | null; occurredAt: string }>;
 191 |   recentAudit: Array<{ action: string; target: string; outcome: string; at: string }>;
 192 |   recentAgentTasks: Array<{ role: string; status: string; providerId: string; summary: string }>;
 193 | }
 194 | 
 195 | export function buildFullSystemContext(opts: OperatorScreenContext = {}): FullSystemContext {
 196 |   const viewSpec = getViewSpec(opts.currentView) ?? SYSTEM_VIEWS[0];
 197 |   const secSpec = getSectionSpec(viewSpec.viewId, opts.currentSection);
 198 | 
 199 |   const primaryDs = store.getPrimaryDataset();
 200 |   const activeDs =
 201 |     (opts.activeDatasetId ? store.datasets.get(opts.activeDatasetId) : undefined) ??
 202 |     primaryDs;
 203 |   const activeRun =
 204 |     (opts.activeRunId ? store.runs.get(opts.activeRunId) : undefined) ??
 205 |     Array.from(store.runs.values()).pop() ??
 206 |     null;
 207 | 
 208 |   const datasets = Array.from(store.datasets.values()).map((d) => ({
 209 |     datasetVersionId: d.datasetVersionId,
 210 |     name: d.name,
 211 |     sourceClass: d.sourceClass,
 212 |     readiness: d.readiness.status,
 213 |     elevationMinM: d.elevation.length ? Math.round(Math.min(...d.elevation)) : 0,
 214 |     elevationMaxM: d.elevation.length ? Math.round(Math.max(...d.elevation)) : 0,
 215 |     roadCells: d.roads.reduce((a, v) => a + (v === 1 ? 1 : 0), 0),
 216 |     waterCells: d.waterSources.reduce((a, v) => a + (v === 1 ? 1 : 0), 0),
 217 |     assetCount: d.assets.length,
 218 |     weatherSlices: d.weatherSeries?.length ?? 0,
 219 |     crs: d.gridSpec.crs,
 220 |     provenanceSources: d.provenanceSources ?? [],
 221 |   }));
 222 | 
 223 |   const latestCmp = Array.from(store.comparisons.values()).pop() ?? null;
 224 |   let dispatchSummary: FullSystemContext["dispatch"] = null;
 225 |   let proactiveSummary: FullSystemContext["proactiveIntel"] = null;
 226 |   let liveMlInference: FullSystemContext["ml"]["liveInference"] = null;
 227 | 
 228 |   const runDs = activeRun ? store.datasets.get(activeRun.datasetVersionId) ?? activeDs : activeDs;
 229 |   if (activeRun && runDs) {
 230 |     const plan = analyzeFireIntelligenceAndDispatch(runDs, activeRun);
 231 |     const intel = evaluateProactiveIntelligence({
 232 |       dataset: runDs,
 233 |       run: activeRun,
 234 |       plan,
 235 |       policy: store.triggerPolicy,
 236 |     });
 237 |     const topRoute = plan.corridors[0] ?? null;
 238 |     const topAsset = plan.exposedAssets[0] ?? null;
 239 |     dispatchSummary = {
 240 |       nwcgClass: plan.nwcgClass,
 241 |       byramFlameLengthM: plan.byramFlameLengthM,
 242 |       butlerCohenSsdM: plan.butlerCohenSsdM,
 243 |       totalEstimatedFrpMw: plan.totalEstimatedFrpMw,
 244 |       affectedAreaHa: plan.affectedAreaHa,
 245 |       potentially120mHa: plan.potentially120mHa,
 246 |       totalPersonnel: plan.totalPersonnel,
 247 |       primaryCorridor: topRoute?.label ?? null,
 248 |       primaryCorridorStatus: topRoute?.status ?? null,
 249 |       primaryCorridorEtaMin: topRoute?.etaMinutes ?? null,
 250 |       clearCorridorsCount: plan.corridors.filter((c) => c.status !== "BLOCKED").length,
 251 |       fireClustersCount: plan.fireClusters.length,
 252 |       exposedAssetsCount: plan.exposedAssets.length,
 253 |       topExposedAsset: topAsset ? `${topAsset.name} (${topAsset.action}, ETA ${topAsset.etaMinutes ?? ">180"}m)` : null,
 254 |     };
 255 |     const fired = intel.triggers.filter((t) => t.fired);
 256 |     proactiveSummary = {
 257 |       threatScore: intel.behavior.threatScore,
 258 |       threatLevel: intel.behavior.threatLevel,
 259 |       crownFireRegime: intel.behavior.crownFireRegime,
 260 |       maxSpotDistanceM: intel.behavior.maxSpotDistanceM,
 261 |       fwiProxy: intel.behavior.fwiProxy,
 262 |       fwiRating: intel.behavior.fwiRating,
 263 |       escalationTrend: intel.behavior.escalationTrend,
 264 |       areaGrowthRateHaPerHr: intel.behavior.areaGrowthRateHaPerHr,
 265 |       deployedLineProdMPerHr: intel.behavior.deployedLineProdMPerHr,
 266 |       lineProdDeficitMPerHr: intel.behavior.lineProdDeficitMPerHr,
 267 |       firedCount: intel.firedCount,
 268 |       criticalCount: intel.criticalCount,
 269 |       warningCount: intel.warningCount,
 270 |       firedTriggers: fired.map((t) => ({
 271 |         id: t.triggerId,
 272 |         severity: t.severity,
 273 |         metric: t.metricValue,
 274 |         action: t.recommendedAction,
 275 |       })),
 276 |       weatherShiftSummary: intel.behavior.weatherOutlook.summary,
 277 |       recentEvaluations: store.triggerHistory.length,
 278 |     };
 279 |     const pred = predictNextDaySpreadMl(runDs, activeRun.latestSnapshot, undefined, activeRun.scenario.weather);
 280 |     if (pred.available) {
 281 |       liveMlInference = {
 282 |         predictedFireCells: pred.predictedFireCells,
 283 |         expectedBurnAreaHa: pred.expectedBurnAreaHa,
 284 |         maxProbability: pred.maxProbability,
 285 |         inferenceMs: pred.inferenceMs,
 286 |       };
 287 |     }
 288 |   }
 289 | 
 290 |   const ml = getMlStatus();
 291 |   const ndwsMetrics = (ml.ndwsSpreadModel?.metrics ?? {}) as Record<string, Record<string, number>>;
 292 |   const cleaner = getAntigravityCliStatus();
 293 |   const latestCleaned = store.cleanedDatasets[store.cleanedDatasets.length - 1] ?? null;
 294 |   const nasa = loadNasaLocalSummary();
 295 |   const providers = getProviderDescriptors().map((p) => ({
 296 |     id: p.providerId,
 297 |     health: p.health,
 298 |     configured: p.configured,
 299 |     model: p.defaultModel,
 300 |   }));
 301 |   const earthConnectors = getEarthConnectorStatuses().map((c) => ({
 302 |     id: c.connectorId,
 303 |     status: c.status,
 304 |     configured: c.configured,
 305 |   }));
 306 | 
 307 |   const last = activeRun?.latestSnapshot.summary;
 308 | 
 309 |   const latestWms = store.listWindShiftMissions()[0] ?? null;
 310 |   const windShiftSummary = latestWms
 311 |     ? {
 312 |         missionId: latestWms.missionId,
 313 |         runId: latestWms.runId,
 314 |         phase: latestWms.phase,
 315 |         currentTick: latestWms.currentTick,
 316 |         totalTicks: latestWms.totalTicks,
 317 |         simulatedMinutes: latestWms.currentSimulatedMinutes,
 318 |         disruptionApplied: latestWms.disruptionApplied,
 319 |         windSpeedMps: latestWms.runtimeEnvironment.windSpeedMps,
 320 |         windFromDeg: latestWms.runtimeEnvironment.windFromDeg,
 321 |         failedUnitId: latestWms.failedUnitId,
 322 |         activeFrontsCount: latestWms.activeFronts.length,
 323 |         latestReplanMs: latestWms.replanHistory[latestWms.replanHistory.length - 1]?.replanningTimeMs ?? null,
 324 |         invariantsPassed: latestWms.invariants.passed,
 325 |         comparisonDeltaHaSaved: latestWms.comparison?.deltaBurnedHaSaved ?? null,
 326 |       }
 327 |     : null;
 328 | 
 329 |   return {
 330 |     capturedAt: new Date().toISOString(),
 331 |     screen: {
 332 |       currentView: viewSpec.viewId,
 333 |       currentViewLabel: viewSpec.label,
 334 |       currentViewPurpose: viewSpec.purpose,
 335 |       currentSection: secSpec?.sectionId ?? null,
 336 |       currentSectionTitle: secSpec?.title ?? null,
 337 |       sectionsOnCurrentPage: viewSpec.sections.map((s) => ({
 338 |         sectionId: s.sectionId,
 339 |         title: s.title,
 340 |         summary: s.summary,
 341 |       })),
 342 |     },
 343 |     runtime: {
 344 |       offlineMode: store.offlineMode,
 345 |       dailyBudgetUsd: store.dailyBudgetUsd,
 346 |       spentTodayUsd: store.spentTodayUsd,
 347 |       datasetCount: store.datasets.size,
 348 |       scenarioCount: store.scenarios.size,
 349 |       runCount: store.runs.size,
 350 |       comparisonCount: store.comparisons.size,
 351 |       missionCount: store.missions.size,
 352 |       eventCount: store.events.length,
 353 |       auditCount: store.auditLogs.length,
 354 |       agentTaskCount: store.agentTasks.length,
 355 |       adaptionBundleCount: store.adaptionBundles.length,
 356 |       cleanedDatasetCount: store.cleanedDatasets.length,
 357 |       totalPages: SYSTEM_VIEWS.length,
 358 |     },
 359 |     datasets,
 360 |     activeDatasetId: activeDs.datasetVersionId,
 361 |     activeRun: activeRun && last
 362 |       ? {
 363 |           runId: activeRun.runId,
 364 |           scenarioName: activeRun.scenarioName,
 365 |           datasetVersionId: activeRun.datasetVersionId,
 366 |           strategyId: activeRun.strategyId,
 367 |           tick: last.tick,
 368 |           totalTicks: activeRun.totalTicks,
 369 |           simulatedMinutes: last.simulatedMinutes,
 370 |           burnedHectares: last.burnedHectares,
 371 |           burningCells: last.burningCells,
 372 |           activeFireFrontCells: last.activeFireFrontCells,
 373 |           peakIntensityKwM: last.peakIntensityKwM,
 374 |           windSpeedMps: last.windSpeedMps,
 375 |           windFromDeg: last.windFromDeg,
 376 |           assetExposureScore: last.assetExposureScore,
 377 |           unitCount: activeRun.latestSnapshot.units.length,
 378 |           assignmentCount: activeRun.assignments.length,
 379 |         }
 380 |       : null,
 381 |     latestComparison: latestCmp
 382 |       ? {
 383 |           comparisonId: latestCmp.comparisonId,
 384 |           randomSeed: latestCmp.randomSeed,
 385 |           baselineBurnedHa: latestCmp.baselineBurnedHa,
 386 |           basicBurnedHa: latestCmp.runs[1]?.burnedHectares ?? null,
 387 |           optimisedBurnedHa: latestCmp.runs[2]?.burnedHectares ?? null,
 388 |           basicBurnReductionPct: latestCmp.basicBurnReductionPct,
 389 |           optimisedBurnReductionPct: latestCmp.optimisedBurnReductionPct,
 390 |         }
 391 |       : null,
 392 |     dispatch: dispatchSummary,
 393 |     proactiveIntel: proactiveSummary,
 394 |     windShiftMission: windShiftSummary,
 395 |     ml: {
 396 |       ready: ml.ready,
 397 |       spreadModelVersion: ml.ndwsSpreadModel?.modelVersion ?? null,
 398 |       winner: ml.ndwsSpreadModel?.winner ?? null,
 399 |       trainChips: ml.ndwsSpreadModel?.trainChips ?? 0,
 400 |       testPixelsEvaluated: ml.ndwsSpreadModel?.testPixelsEvaluated ?? 0,
 401 |       mlpPrAuc: ndwsMetrics.mlp2Layer?.prAuc ?? null,
 402 |       mlpRocAuc: ndwsMetrics.mlp2Layer?.rocAuc ?? null,
 403 |       mlpF1: ndwsMetrics.mlp2Layer?.f1 ?? null,
 404 |       persistencePrAuc: ndwsMetrics.persistenceBaseline?.prAuc ?? null,
 405 |       topFeatures: (ml.ndwsSpreadModel?.featureImportance ?? []).slice(0, 5).map((f) => f.feature),
 406 |       liveInference: liveMlInference,
 407 |       unknownDataModelVersion: ml.unknownDataClassifier?.modelVersion ?? null,
 408 |       unknownDataClasses: ml.unknownDataClassifier?.classes.length ?? 0,
 409 |       unknownDataMacroF1: ml.unknownDataClassifier?.metrics.softmaxMacroF1 ?? null,
 410 |       fwiBenchmarksLoaded: Boolean(ml.fwiBenchmarks),
 411 |     },
 412 |     cleaners: {
 413 |       cliAvailable: cleaner.cliAvailable,
 414 |       cliBinary: cleaner.binaryName,
 415 |       localMlAvailable: cleaner.localMlAvailable,
 416 |       localMlModelVersion: cleaner.localMlModelVersion ?? null,
 417 |       cleanedCount: store.cleanedDatasets.length,
 418 |       latestCleaned: latestCleaned
 419 |         ? {
 420 |             cleanedId: latestCleaned.cleanedId,
 421 |             fileName: latestCleaned.cleanedFileName,
 422 |             domain: latestCleaned.analysis.domainCategory,
 423 |             condition: latestCleaned.analysis.inputCondition,
 424 |             readinessDelta: `${latestCleaned.beforeReadiness}->${latestCleaned.afterReadiness}`,
 425 |             appliedDatasetVersionId: latestCleaned.appliedDatasetVersionId,
 426 |             providerId: latestCleaned.providerId,
 427 |           }
 428 |         : null,
 429 |     },
 430 |     nasa: {
 431 |       available: nasa.available,
 432 |       eonetTotal: nasa.eonetTotal,
 433 |       eonetOpen: nasa.eonetOpen,
 434 |       powerHourlyCount: nasa.powerHourlyCount,
 435 |       powerDailyCount: nasa.powerDailyCount,
 436 |       nasaPowerDatasetVersionId: nasa.nasaPowerDatasetVersionId,
 437 |       nasaApiKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
 438 |       firmsMapKeyConfigured: Boolean(process.env.NASA_FIRMS_MAP_KEY?.trim()),
 439 |     },
 440 |     providers,
 441 |     earthConnectors,
 442 |     recentMissions: Array.from(store.missions.values())
 443 |       .slice(-5)
 444 |       .reverse()
 445 |       .map((m) => ({ missionId: m.missionId, title: m.title, state: m.state, runId: m.runId })),
 446 |     recentEvents: store.events
 447 |       .slice(-5)
 448 |       .reverse()
 449 |       .map((e) => ({
 450 |         eventType: e.eventType,
 451 |         sourceService: e.sourceService,
 452 |         runId: e.runId,
 453 |         occurredAt: e.occurredAt,
 454 |       })),
 455 |     recentAudit: store.auditLogs
 456 |       .slice(-5)
 457 |       .reverse()
 458 |       .map((a) => ({ action: a.action, target: a.target, outcome: a.outcome, at: a.at })),
 459 |     recentAgentTasks: store.agentTasks.slice(0, 5).map((t) => ({
 460 |       role: t.role,
 461 |       status: t.status,
 462 |       providerId: t.providerId,
 463 |       summary: t.summary.slice(0, 140),
 464 |     })),
 465 |   };
 466 | }
 467 | 
 468 | // Compact semantic briefing safe for Gemini Live system instructions & REST prompts.
 469 | export function formatSystemContextForLlm(ctx: FullSystemContext): string {
 470 |   const lines = [
 471 |     `OPERATOR SCREEN: page=${ctx.screen.currentView} (${ctx.screen.currentViewLabel}), section=${ctx.screen.currentSection ?? "top"} (${ctx.screen.currentSectionTitle ?? "overview"}).`,
 472 |     `PAGE SECTIONS (${ctx.screen.currentView}): ${ctx.screen.sectionsOnCurrentPage.map((s) => `${s.sectionId} [${s.title}]`).join(", ")}.`,
 473 |     `ALL 14 PAGES: ${SYSTEM_VIEWS.map((v) => v.viewId).join(", ")}.`,
 474 |     `RUNTIME: offline=${ctx.runtime.offlineMode}, budget=$${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, datasets=${ctx.runtime.datasetCount}, scenarios=${ctx.runtime.scenarioCount}, runs=${ctx.runtime.runCount}, comparisons=${ctx.runtime.comparisonCount}, missions=${ctx.runtime.missionCount}, events=${ctx.runtime.eventCount}, audit=${ctx.runtime.auditCount}, cleaned=${ctx.runtime.cleanedDatasetCount}.`,
 475 |     `DATASETS: ${ctx.datasets.map((d) => `${d.datasetVersionId}(${d.sourceClass},${d.readiness},${d.elevationMinM}-${d.elevationMaxM}m,${d.assetCount}ast)`).join("; ")}.`,
 476 |     ctx.activeRun
 477 |       ? `ACTIVE RUN: ${ctx.activeRun.runId} (${ctx.activeRun.strategyId}, ds=${ctx.activeRun.datasetVersionId}) T${ctx.activeRun.tick}/${ctx.activeRun.totalTicks} (${ctx.activeRun.simulatedMinutes}m), burned=${ctx.activeRun.burnedHectares}ha, burning=${ctx.activeRun.burningCells}, peak=${ctx.activeRun.peakIntensityKwM}kW/m, wind=${ctx.activeRun.windSpeedMps}m/s@${ctx.activeRun.windFromDeg}deg, exp=${ctx.activeRun.assetExposureScore}, units=${ctx.activeRun.unitCount}, asn=${ctx.activeRun.assignmentCount}.`
 478 |       : "ACTIVE RUN: none.",
 479 |     ctx.latestComparison
 480 |       ? `A/B/C: ${ctx.latestComparison.comparisonId} seed=${latestSeed(ctx)} A=${ctx.latestComparison.baselineBurnedHa}ha B=${ctx.latestComparison.basicBurnedHa}ha (${ctx.latestComparison.basicBurnReductionPct}%) C=${ctx.latestComparison.optimisedBurnedHa}ha (${ctx.latestComparison.optimisedBurnReductionPct}%).`
 481 |       : "",
 482 |     ctx.dispatch
 483 |       ? `DISPATCH: ${ctx.dispatch.nwcgClass} flame=${ctx.dispatch.byramFlameLengthM}m SSD=${ctx.dispatch.butlerCohenSsdM}m FRP=${ctx.dispatch.totalEstimatedFrpMw}MW aff=${ctx.dispatch.affectedAreaHa}ha p120=${ctx.dispatch.potentially120mHa}ha pers=${ctx.dispatch.totalPersonnel} route=${ctx.dispatch.primaryCorridor}(${ctx.dispatch.primaryCorridorStatus},${ctx.dispatch.primaryCorridorEtaMin}m) clusters=${ctx.dispatch.fireClustersCount} topAsset=${ctx.dispatch.topExposedAsset ?? "none"}.`
 484 |       : "",
 485 |     ctx.proactiveIntel
 486 |       ? `PROACTIVE: threat=${ctx.proactiveIntel.threatScore}/100(${ctx.proactiveIntel.threatLevel}) regime=${ctx.proactiveIntel.crownFireRegime} spot=${ctx.proactiveIntel.maxSpotDistanceM}m FWI=${ctx.proactiveIntel.fwiProxy}(${ctx.proactiveIntel.fwiRating}) trend=${ctx.proactiveIntel.escalationTrend}(${ctx.proactiveIntel.areaGrowthRateHaPerHr}ha/hr) lineProd=${ctx.proactiveIntel.deployedLineProdMPerHr}(def=${ctx.proactiveIntel.lineProdDeficitMPerHr}) fired=${ctx.proactiveIntel.firedCount}/8 [${ctx.proactiveIntel.firedTriggers.map((t) => `${t.id}:${t.severity}`).join(",")}].`
 487 |       : "",
 488 |     ctx.windShiftMission
 489 |       ? `WIND_SHIFT_MISSION: ${ctx.windShiftMission.missionId} (${ctx.windShiftMission.phase}) T${ctx.windShiftMission.currentTick}/${ctx.windShiftMission.totalTicks} (${ctx.windShiftMission.simulatedMinutes}m) disrupted=${ctx.windShiftMission.disruptionApplied} wind=${ctx.windShiftMission.windSpeedMps}m/s@${ctx.windShiftMission.windFromDeg}deg failed=${ctx.windShiftMission.failedUnitId ?? "none"} fronts=${ctx.windShiftMission.activeFrontsCount} replanMs=${ctx.windShiftMission.latestReplanMs ?? "n/a"} invariants=${ctx.windShiftMission.invariantsPassed ? "PASS" : "FAIL"} savedHa=${ctx.windShiftMission.comparisonDeltaHaSaved ?? "n/a"}.`
 490 |       : "",
 491 |     `ML: ready=${ctx.ml.ready} spread=${ctx.ml.spreadModelVersion}(winner=${ctx.ml.winner},PR=${ctx.ml.mlpPrAuc},ROC=${ctx.ml.mlpRocAuc},F1=${ctx.ml.mlpF1},basePR=${ctx.ml.persistencePrAuc}) live=${ctx.ml.liveInference ? `${ctx.ml.liveInference.predictedFireCells}px/${ctx.ml.liveInference.expectedBurnAreaHa}ha/max${Math.round(ctx.ml.liveInference.maxProbability * 100)}%` : "n/a"} unkID=${ctx.ml.unknownDataModelVersion}(${ctx.ml.unknownDataClasses}cls,F1=${ctx.ml.unknownDataMacroF1}) topFeat=[${ctx.ml.topFeatures.join(",")}].`,
 492 |     `CLEANERS: agyCli=${ctx.cleaners.cliAvailable ? ctx.cleaners.cliBinary : "unavailable"}, localMl=${ctx.cleaners.localMlAvailable ? ctx.cleaners.localMlModelVersion : "unavailable"}, cleaned=${ctx.cleaners.cleanedCount}${ctx.cleaners.latestCleaned ? ` latest=${ctx.cleaners.latestCleaned.fileName}(${ctx.cleaners.latestCleaned.domain},${ctx.cleaners.latestCleaned.readinessDelta})` : ""}.`,
 493 |     `NASA: eonet=${ctx.nasa.eonetTotal}(${ctx.nasa.eonetOpen}open), power=${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d, NASA_KEY=${ctx.nasa.nasaApiKeyConfigured}, FIRMS_KEY=${ctx.nasa.firmsMapKeyConfigured}.`,
 494 |     `PROVIDERS: ${ctx.providers.map((p) => `${p.id}=${p.health}`).join(", ")}.`,
 495 |     `EARTH_CONN: ${ctx.earthConnectors.map((c) => `${c.id}=${c.status}`).join(", ")}.`,
 496 |     `RECENT_MISSIONS: ${ctx.recentMissions.map((m) => `${m.missionId}[${m.state}]`).join(", ") || "none"}.`,
 497 |   ];
 498 |   return lines.filter(Boolean).join("\n");
 499 | }
 500 | 
 501 | function latestSeed(ctx: FullSystemContext): number {
 502 |   return ctx.latestComparison?.randomSeed ?? 0;
 503 | }
 504 | 
```
