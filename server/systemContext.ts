// Live Full-System Awareness Context Builder for ALEX.
// Reads authoritative runtime state across every FIRELINE subsystem — NEVER includes secret values.

import { store } from "./store";
import { getProviderDescriptors } from "./providers";
import { getEarthConnectorStatuses } from "./earthIntel";
import { getAntigravityCliStatus } from "./antigravityCleaner";
import { loadNasaLocalSummary } from "./nasaFeeds";
import { getMlStatus, predictNextDaySpreadMl } from "./mlEngine";
import { analyzeFireIntelligenceAndDispatch } from "../src/core/dispatch";
import { evaluateProactiveIntelligence } from "../src/core/proactiveIntel";
import { getSectionSpec, getViewSpec, SYSTEM_VIEWS } from "../src/core/systemGuide";

export interface OperatorScreenContext {
  activeRunId?: string | null;
  activeDatasetId?: string | null;
  currentView?: string | null;
  currentSection?: string | null;
}

export interface FullSystemContext {
  capturedAt: string;
  screen: {
    currentView: string;
    currentViewLabel: string;
    currentViewPurpose: string;
    currentSection: string | null;
    currentSectionTitle: string | null;
    sectionsOnCurrentPage: Array<{ sectionId: string; title: string; summary: string }>;
  };
  runtime: {
    offlineMode: boolean;
    dailyBudgetUsd: number;
    spentTodayUsd: number;
    datasetCount: number;
    scenarioCount: number;
    runCount: number;
    comparisonCount: number;
    missionCount: number;
    eventCount: number;
    auditCount: number;
    agentTaskCount: number;
    adaptionBundleCount: number;
    cleanedDatasetCount: number;
    totalPages: number;
  };
  datasets: Array<{
    datasetVersionId: string;
    name: string;
    sourceClass: string;
    readiness: string;
    elevationMinM: number;
    elevationMaxM: number;
    roadCells: number;
    waterCells: number;
    assetCount: number;
    weatherSlices: number;
    crs: string;
    provenanceSources: string[];
  }>;
  activeDatasetId: string;
  activeRun: {
    runId: string;
    scenarioName: string;
    datasetVersionId: string;
    strategyId: string;
    tick: number;
    totalTicks: number;
    simulatedMinutes: number;
    burnedHectares: number;
    burningCells: number;
    activeFireFrontCells: number;
    peakIntensityKwM: number;
    windSpeedMps: number;
    windFromDeg: number;
    assetExposureScore: number;
    unitCount: number;
    assignmentCount: number;
  } | null;
  latestComparison: {
    comparisonId: string;
    randomSeed: number;
    baselineBurnedHa: number;
    basicBurnedHa: number | null;
    optimisedBurnedHa: number | null;
    basicBurnReductionPct: number | null;
    optimisedBurnReductionPct: number | null;
  } | null;
  dispatch: {
    nwcgClass: string;
    byramFlameLengthM: number;
    butlerCohenSsdM: number;
    totalEstimatedFrpMw: number;
    affectedAreaHa: number;
    potentially120mHa: number;
    totalPersonnel: number;
    primaryCorridor: string | null;
    primaryCorridorStatus: string | null;
    primaryCorridorEtaMin: number | null;
    clearCorridorsCount: number;
    fireClustersCount: number;
    exposedAssetsCount: number;
    topExposedAsset: string | null;
  } | null;
  proactiveIntel: {
    threatScore: number;
    threatLevel: string;
    crownFireRegime: string;
    maxSpotDistanceM: number;
    fwiProxy: number;
    fwiRating: string;
    escalationTrend: string;
    areaGrowthRateHaPerHr: number;
    deployedLineProdMPerHr: number;
    lineProdDeficitMPerHr: number;
    firedCount: number;
    criticalCount: number;
    warningCount: number;
    firedTriggers: Array<{ id: string; severity: string; metric: string | number; action: string }>;
    weatherShiftSummary: string;
    recentEvaluations: number;
  } | null;
  windShiftMission?: {
    missionId: string;
    runId: string;
    phase: string;
    currentTick: number;
    totalTicks: number;
    simulatedMinutes: number;
    disruptionApplied: boolean;
    windSpeedMps: number;
    windFromDeg: number;
    failedUnitId: string | null;
    activeFrontsCount: number;
    latestReplanMs: number | null;
    invariantsPassed: boolean;
    comparisonDeltaHaSaved: number | null;
  } | null;
  ml: {
    ready: boolean;
    spreadModelVersion: string | null;
    winner: string | null;
    trainChips: number;
    testPixelsEvaluated: number;
    mlpPrAuc: number | null;
    mlpRocAuc: number | null;
    mlpF1: number | null;
    persistencePrAuc: number | null;
    topFeatures: string[];
    liveInference: {
      predictedFireCells: number;
      expectedBurnAreaHa: number;
      maxProbability: number;
      inferenceMs: number;
    } | null;
    unknownDataModelVersion: string | null;
    unknownDataClasses: number;
    unknownDataMacroF1: number | null;
    fwiBenchmarksLoaded: boolean;
  };
  cleaners: {
    cliAvailable: boolean;
    cliBinary: string | null;
    localMlAvailable: boolean;
    localMlModelVersion: string | null;
    cleanedCount: number;
    latestCleaned: {
      cleanedId: string;
      fileName: string;
      domain: string;
      condition: string;
      readinessDelta: string;
      appliedDatasetVersionId: string | null;
      providerId: string;
    } | null;
  };
  nasa: {
    available: boolean;
    eonetTotal: number;
    eonetOpen: number;
    powerHourlyCount: number;
    powerDailyCount: number;
    nasaPowerDatasetVersionId: string | null;
    nasaApiKeyConfigured: boolean;
    firmsMapKeyConfigured: boolean;
  };
  providers: Array<{ id: string; health: string; configured: boolean; model: string }>;
  earthConnectors: Array<{ id: string; status: string; configured: boolean }>;
  recentMissions: Array<{ missionId: string; title: string; state: string; runId: string | null }>;
  recentEvents: Array<{ eventType: string; sourceService: string; runId: string | null; occurredAt: string }>;
  recentAudit: Array<{ action: string; target: string; outcome: string; at: string }>;
  recentAgentTasks: Array<{ role: string; status: string; providerId: string; summary: string }>;
}

export function buildFullSystemContext(opts: OperatorScreenContext = {}): FullSystemContext {
  const viewSpec = getViewSpec(opts.currentView) ?? SYSTEM_VIEWS[0];
  const secSpec = getSectionSpec(viewSpec.viewId, opts.currentSection);

  const primaryDs = store.getPrimaryDataset();
  const activeDs =
    (opts.activeDatasetId ? store.datasets.get(opts.activeDatasetId) : undefined) ??
    primaryDs;
  const activeRun =
    (opts.activeRunId ? store.runs.get(opts.activeRunId) : undefined) ??
    Array.from(store.runs.values()).pop() ??
    null;

  const datasets = Array.from(store.datasets.values()).map((d) => ({
    datasetVersionId: d.datasetVersionId,
    name: d.name,
    sourceClass: d.sourceClass,
    readiness: d.readiness.status,
    elevationMinM: d.elevation.length ? Math.round(Math.min(...d.elevation)) : 0,
    elevationMaxM: d.elevation.length ? Math.round(Math.max(...d.elevation)) : 0,
    roadCells: d.roads.reduce((a, v) => a + (v === 1 ? 1 : 0), 0),
    waterCells: d.waterSources.reduce((a, v) => a + (v === 1 ? 1 : 0), 0),
    assetCount: d.assets.length,
    weatherSlices: d.weatherSeries?.length ?? 0,
    crs: d.gridSpec.crs,
    provenanceSources: d.provenanceSources ?? [],
  }));

  const latestCmp = Array.from(store.comparisons.values()).pop() ?? null;
  let dispatchSummary: FullSystemContext["dispatch"] = null;
  let proactiveSummary: FullSystemContext["proactiveIntel"] = null;
  let liveMlInference: FullSystemContext["ml"]["liveInference"] = null;

  const runDs = activeRun ? store.datasets.get(activeRun.datasetVersionId) ?? activeDs : activeDs;
  if (activeRun && runDs) {
    const plan = analyzeFireIntelligenceAndDispatch(runDs, activeRun);
    const intel = evaluateProactiveIntelligence({
      dataset: runDs,
      run: activeRun,
      plan,
      policy: store.triggerPolicy,
    });
    const topRoute = plan.corridors[0] ?? null;
    const topAsset = plan.exposedAssets[0] ?? null;
    dispatchSummary = {
      nwcgClass: plan.nwcgClass,
      byramFlameLengthM: plan.byramFlameLengthM,
      butlerCohenSsdM: plan.butlerCohenSsdM,
      totalEstimatedFrpMw: plan.totalEstimatedFrpMw,
      affectedAreaHa: plan.affectedAreaHa,
      potentially120mHa: plan.potentially120mHa,
      totalPersonnel: plan.totalPersonnel,
      primaryCorridor: topRoute?.label ?? null,
      primaryCorridorStatus: topRoute?.status ?? null,
      primaryCorridorEtaMin: topRoute?.etaMinutes ?? null,
      clearCorridorsCount: plan.corridors.filter((c) => c.status !== "BLOCKED").length,
      fireClustersCount: plan.fireClusters.length,
      exposedAssetsCount: plan.exposedAssets.length,
      topExposedAsset: topAsset ? `${topAsset.name} (${topAsset.action}, ETA ${topAsset.etaMinutes ?? ">180"}m)` : null,
    };
    const fired = intel.triggers.filter((t) => t.fired);
    proactiveSummary = {
      threatScore: intel.behavior.threatScore,
      threatLevel: intel.behavior.threatLevel,
      crownFireRegime: intel.behavior.crownFireRegime,
      maxSpotDistanceM: intel.behavior.maxSpotDistanceM,
      fwiProxy: intel.behavior.fwiProxy,
      fwiRating: intel.behavior.fwiRating,
      escalationTrend: intel.behavior.escalationTrend,
      areaGrowthRateHaPerHr: intel.behavior.areaGrowthRateHaPerHr,
      deployedLineProdMPerHr: intel.behavior.deployedLineProdMPerHr,
      lineProdDeficitMPerHr: intel.behavior.lineProdDeficitMPerHr,
      firedCount: intel.firedCount,
      criticalCount: intel.criticalCount,
      warningCount: intel.warningCount,
      firedTriggers: fired.map((t) => ({
        id: t.triggerId,
        severity: t.severity,
        metric: t.metricValue,
        action: t.recommendedAction,
      })),
      weatherShiftSummary: intel.behavior.weatherOutlook.summary,
      recentEvaluations: store.triggerHistory.length,
    };
    const pred = predictNextDaySpreadMl(runDs, activeRun.latestSnapshot, undefined, activeRun.scenario.weather);
    if (pred.available) {
      liveMlInference = {
        predictedFireCells: pred.predictedFireCells,
        expectedBurnAreaHa: pred.expectedBurnAreaHa,
        maxProbability: pred.maxProbability,
        inferenceMs: pred.inferenceMs,
      };
    }
  }

  const ml = getMlStatus();
  const ndwsMetrics = (ml.ndwsSpreadModel?.metrics ?? {}) as Record<string, Record<string, number>>;
  const cleaner = getAntigravityCliStatus();
  const latestCleaned = store.cleanedDatasets[store.cleanedDatasets.length - 1] ?? null;
  const nasa = loadNasaLocalSummary();
  const providers = getProviderDescriptors().map((p) => ({
    id: p.providerId,
    health: p.health,
    configured: p.configured,
    model: p.defaultModel,
  }));
  const earthConnectors = getEarthConnectorStatuses().map((c) => ({
    id: c.connectorId,
    status: c.status,
    configured: c.configured,
  }));

  const last = activeRun?.latestSnapshot.summary;

  const latestWms = store.listWindShiftMissions()[0] ?? null;
  const windShiftSummary = latestWms
    ? {
        missionId: latestWms.missionId,
        runId: latestWms.runId,
        phase: latestWms.phase,
        currentTick: latestWms.currentTick,
        totalTicks: latestWms.totalTicks,
        simulatedMinutes: latestWms.currentSimulatedMinutes,
        disruptionApplied: latestWms.disruptionApplied,
        windSpeedMps: latestWms.runtimeEnvironment.windSpeedMps,
        windFromDeg: latestWms.runtimeEnvironment.windFromDeg,
        failedUnitId: latestWms.failedUnitId,
        activeFrontsCount: latestWms.activeFronts.length,
        latestReplanMs: latestWms.replanHistory[latestWms.replanHistory.length - 1]?.replanningTimeMs ?? null,
        invariantsPassed: latestWms.invariants.passed,
        comparisonDeltaHaSaved: latestWms.comparison?.deltaBurnedHaSaved ?? null,
      }
    : null;

  return {
    capturedAt: new Date().toISOString(),
    screen: {
      currentView: viewSpec.viewId,
      currentViewLabel: viewSpec.label,
      currentViewPurpose: viewSpec.purpose,
      currentSection: secSpec?.sectionId ?? null,
      currentSectionTitle: secSpec?.title ?? null,
      sectionsOnCurrentPage: viewSpec.sections.map((s) => ({
        sectionId: s.sectionId,
        title: s.title,
        summary: s.summary,
      })),
    },
    runtime: {
      offlineMode: store.offlineMode,
      dailyBudgetUsd: store.dailyBudgetUsd,
      spentTodayUsd: store.spentTodayUsd,
      datasetCount: store.datasets.size,
      scenarioCount: store.scenarios.size,
      runCount: store.runs.size,
      comparisonCount: store.comparisons.size,
      missionCount: store.missions.size,
      eventCount: store.events.length,
      auditCount: store.auditLogs.length,
      agentTaskCount: store.agentTasks.length,
      adaptionBundleCount: store.adaptionBundles.length,
      cleanedDatasetCount: store.cleanedDatasets.length,
      totalPages: SYSTEM_VIEWS.length,
    },
    datasets,
    activeDatasetId: activeDs.datasetVersionId,
    activeRun: activeRun && last
      ? {
          runId: activeRun.runId,
          scenarioName: activeRun.scenarioName,
          datasetVersionId: activeRun.datasetVersionId,
          strategyId: activeRun.strategyId,
          tick: last.tick,
          totalTicks: activeRun.totalTicks,
          simulatedMinutes: last.simulatedMinutes,
          burnedHectares: last.burnedHectares,
          burningCells: last.burningCells,
          activeFireFrontCells: last.activeFireFrontCells,
          peakIntensityKwM: last.peakIntensityKwM,
          windSpeedMps: last.windSpeedMps,
          windFromDeg: last.windFromDeg,
          assetExposureScore: last.assetExposureScore,
          unitCount: activeRun.latestSnapshot.units.length,
          assignmentCount: activeRun.assignments.length,
        }
      : null,
    latestComparison: latestCmp
      ? {
          comparisonId: latestCmp.comparisonId,
          randomSeed: latestCmp.randomSeed,
          baselineBurnedHa: latestCmp.baselineBurnedHa,
          basicBurnedHa: latestCmp.runs[1]?.burnedHectares ?? null,
          optimisedBurnedHa: latestCmp.runs[2]?.burnedHectares ?? null,
          basicBurnReductionPct: latestCmp.basicBurnReductionPct,
          optimisedBurnReductionPct: latestCmp.optimisedBurnReductionPct,
        }
      : null,
    dispatch: dispatchSummary,
    proactiveIntel: proactiveSummary,
    windShiftMission: windShiftSummary,
    ml: {
      ready: ml.ready,
      spreadModelVersion: ml.ndwsSpreadModel?.modelVersion ?? null,
      winner: ml.ndwsSpreadModel?.winner ?? null,
      trainChips: ml.ndwsSpreadModel?.trainChips ?? 0,
      testPixelsEvaluated: ml.ndwsSpreadModel?.testPixelsEvaluated ?? 0,
      mlpPrAuc: ndwsMetrics.mlp2Layer?.prAuc ?? null,
      mlpRocAuc: ndwsMetrics.mlp2Layer?.rocAuc ?? null,
      mlpF1: ndwsMetrics.mlp2Layer?.f1 ?? null,
      persistencePrAuc: ndwsMetrics.persistenceBaseline?.prAuc ?? null,
      topFeatures: (ml.ndwsSpreadModel?.featureImportance ?? []).slice(0, 5).map((f) => f.feature),
      liveInference: liveMlInference,
      unknownDataModelVersion: ml.unknownDataClassifier?.modelVersion ?? null,
      unknownDataClasses: ml.unknownDataClassifier?.classes.length ?? 0,
      unknownDataMacroF1: ml.unknownDataClassifier?.metrics.softmaxMacroF1 ?? null,
      fwiBenchmarksLoaded: Boolean(ml.fwiBenchmarks),
    },
    cleaners: {
      cliAvailable: cleaner.cliAvailable,
      cliBinary: cleaner.binaryName,
      localMlAvailable: cleaner.localMlAvailable,
      localMlModelVersion: cleaner.localMlModelVersion ?? null,
      cleanedCount: store.cleanedDatasets.length,
      latestCleaned: latestCleaned
        ? {
            cleanedId: latestCleaned.cleanedId,
            fileName: latestCleaned.cleanedFileName,
            domain: latestCleaned.analysis.domainCategory,
            condition: latestCleaned.analysis.inputCondition,
            readinessDelta: `${latestCleaned.beforeReadiness}->${latestCleaned.afterReadiness}`,
            appliedDatasetVersionId: latestCleaned.appliedDatasetVersionId,
            providerId: latestCleaned.providerId,
          }
        : null,
    },
    nasa: {
      available: nasa.available,
      eonetTotal: nasa.eonetTotal,
      eonetOpen: nasa.eonetOpen,
      powerHourlyCount: nasa.powerHourlyCount,
      powerDailyCount: nasa.powerDailyCount,
      nasaPowerDatasetVersionId: nasa.nasaPowerDatasetVersionId,
      nasaApiKeyConfigured: Boolean(process.env.NASA_API_KEY?.trim()),
      firmsMapKeyConfigured: Boolean(process.env.NASA_FIRMS_MAP_KEY?.trim()),
    },
    providers,
    earthConnectors,
    recentMissions: Array.from(store.missions.values())
      .slice(-5)
      .reverse()
      .map((m) => ({ missionId: m.missionId, title: m.title, state: m.state, runId: m.runId })),
    recentEvents: store.events
      .slice(-5)
      .reverse()
      .map((e) => ({
        eventType: e.eventType,
        sourceService: e.sourceService,
        runId: e.runId,
        occurredAt: e.occurredAt,
      })),
    recentAudit: store.auditLogs
      .slice(-5)
      .reverse()
      .map((a) => ({ action: a.action, target: a.target, outcome: a.outcome, at: a.at })),
    recentAgentTasks: store.agentTasks.slice(0, 5).map((t) => ({
      role: t.role,
      status: t.status,
      providerId: t.providerId,
      summary: t.summary.slice(0, 140),
    })),
  };
}

// Compact semantic briefing safe for Gemini Live system instructions & REST prompts.
export function formatSystemContextForLlm(ctx: FullSystemContext): string {
  const lines = [
    `OPERATOR SCREEN: page=${ctx.screen.currentView} (${ctx.screen.currentViewLabel}), section=${ctx.screen.currentSection ?? "top"} (${ctx.screen.currentSectionTitle ?? "overview"}).`,
    `PAGE SECTIONS (${ctx.screen.currentView}): ${ctx.screen.sectionsOnCurrentPage.map((s) => `${s.sectionId} [${s.title}]`).join(", ")}.`,
    `ALL 14 PAGES: ${SYSTEM_VIEWS.map((v) => v.viewId).join(", ")}.`,
    `RUNTIME: offline=${ctx.runtime.offlineMode}, budget=$${ctx.runtime.spentTodayUsd.toFixed(3)}/$${ctx.runtime.dailyBudgetUsd}, datasets=${ctx.runtime.datasetCount}, scenarios=${ctx.runtime.scenarioCount}, runs=${ctx.runtime.runCount}, comparisons=${ctx.runtime.comparisonCount}, missions=${ctx.runtime.missionCount}, events=${ctx.runtime.eventCount}, audit=${ctx.runtime.auditCount}, cleaned=${ctx.runtime.cleanedDatasetCount}.`,
    `DATASETS: ${ctx.datasets.map((d) => `${d.datasetVersionId}(${d.sourceClass},${d.readiness},${d.elevationMinM}-${d.elevationMaxM}m,${d.assetCount}ast)`).join("; ")}.`,
    ctx.activeRun
      ? `ACTIVE RUN: ${ctx.activeRun.runId} (${ctx.activeRun.strategyId}, ds=${ctx.activeRun.datasetVersionId}) T${ctx.activeRun.tick}/${ctx.activeRun.totalTicks} (${ctx.activeRun.simulatedMinutes}m), burned=${ctx.activeRun.burnedHectares}ha, burning=${ctx.activeRun.burningCells}, peak=${ctx.activeRun.peakIntensityKwM}kW/m, wind=${ctx.activeRun.windSpeedMps}m/s@${ctx.activeRun.windFromDeg}deg, exp=${ctx.activeRun.assetExposureScore}, units=${ctx.activeRun.unitCount}, asn=${ctx.activeRun.assignmentCount}.`
      : "ACTIVE RUN: none.",
    ctx.latestComparison
      ? `A/B/C: ${ctx.latestComparison.comparisonId} seed=${latestSeed(ctx)} A=${ctx.latestComparison.baselineBurnedHa}ha B=${ctx.latestComparison.basicBurnedHa}ha (${ctx.latestComparison.basicBurnReductionPct}%) C=${ctx.latestComparison.optimisedBurnedHa}ha (${ctx.latestComparison.optimisedBurnReductionPct}%).`
      : "",
    ctx.dispatch
      ? `DISPATCH: ${ctx.dispatch.nwcgClass} flame=${ctx.dispatch.byramFlameLengthM}m SSD=${ctx.dispatch.butlerCohenSsdM}m FRP=${ctx.dispatch.totalEstimatedFrpMw}MW aff=${ctx.dispatch.affectedAreaHa}ha p120=${ctx.dispatch.potentially120mHa}ha pers=${ctx.dispatch.totalPersonnel} route=${ctx.dispatch.primaryCorridor}(${ctx.dispatch.primaryCorridorStatus},${ctx.dispatch.primaryCorridorEtaMin}m) clusters=${ctx.dispatch.fireClustersCount} topAsset=${ctx.dispatch.topExposedAsset ?? "none"}.`
      : "",
    ctx.proactiveIntel
      ? `PROACTIVE: threat=${ctx.proactiveIntel.threatScore}/100(${ctx.proactiveIntel.threatLevel}) regime=${ctx.proactiveIntel.crownFireRegime} spot=${ctx.proactiveIntel.maxSpotDistanceM}m FWI=${ctx.proactiveIntel.fwiProxy}(${ctx.proactiveIntel.fwiRating}) trend=${ctx.proactiveIntel.escalationTrend}(${ctx.proactiveIntel.areaGrowthRateHaPerHr}ha/hr) lineProd=${ctx.proactiveIntel.deployedLineProdMPerHr}(def=${ctx.proactiveIntel.lineProdDeficitMPerHr}) fired=${ctx.proactiveIntel.firedCount}/8 [${ctx.proactiveIntel.firedTriggers.map((t) => `${t.id}:${t.severity}`).join(",")}].`
      : "",
    ctx.windShiftMission
      ? `WIND_SHIFT_MISSION: ${ctx.windShiftMission.missionId} (${ctx.windShiftMission.phase}) T${ctx.windShiftMission.currentTick}/${ctx.windShiftMission.totalTicks} (${ctx.windShiftMission.simulatedMinutes}m) disrupted=${ctx.windShiftMission.disruptionApplied} wind=${ctx.windShiftMission.windSpeedMps}m/s@${ctx.windShiftMission.windFromDeg}deg failed=${ctx.windShiftMission.failedUnitId ?? "none"} fronts=${ctx.windShiftMission.activeFrontsCount} replanMs=${ctx.windShiftMission.latestReplanMs ?? "n/a"} invariants=${ctx.windShiftMission.invariantsPassed ? "PASS" : "FAIL"} savedHa=${ctx.windShiftMission.comparisonDeltaHaSaved ?? "n/a"}.`
      : "",
    `ML: ready=${ctx.ml.ready} spread=${ctx.ml.spreadModelVersion}(winner=${ctx.ml.winner},PR=${ctx.ml.mlpPrAuc},ROC=${ctx.ml.mlpRocAuc},F1=${ctx.ml.mlpF1},basePR=${ctx.ml.persistencePrAuc}) live=${ctx.ml.liveInference ? `${ctx.ml.liveInference.predictedFireCells}px/${ctx.ml.liveInference.expectedBurnAreaHa}ha/max${Math.round(ctx.ml.liveInference.maxProbability * 100)}%` : "n/a"} unkID=${ctx.ml.unknownDataModelVersion}(${ctx.ml.unknownDataClasses}cls,F1=${ctx.ml.unknownDataMacroF1}) topFeat=[${ctx.ml.topFeatures.join(",")}].`,
    `CLEANERS: agyCli=${ctx.cleaners.cliAvailable ? ctx.cleaners.cliBinary : "unavailable"}, localMl=${ctx.cleaners.localMlAvailable ? ctx.cleaners.localMlModelVersion : "unavailable"}, cleaned=${ctx.cleaners.cleanedCount}${ctx.cleaners.latestCleaned ? ` latest=${ctx.cleaners.latestCleaned.fileName}(${ctx.cleaners.latestCleaned.domain},${ctx.cleaners.latestCleaned.readinessDelta})` : ""}.`,
    `NASA: eonet=${ctx.nasa.eonetTotal}(${ctx.nasa.eonetOpen}open), power=${ctx.nasa.powerHourlyCount}h/${ctx.nasa.powerDailyCount}d, NASA_KEY=${ctx.nasa.nasaApiKeyConfigured}, FIRMS_KEY=${ctx.nasa.firmsMapKeyConfigured}.`,
    `PROVIDERS: ${ctx.providers.map((p) => `${p.id}=${p.health}`).join(", ")}.`,
    `EARTH_CONN: ${ctx.earthConnectors.map((c) => `${c.id}=${c.status}`).join(", ")}.`,
    `RECENT_MISSIONS: ${ctx.recentMissions.map((m) => `${m.missionId}[${m.state}]`).join(", ") || "none"}.`,
  ];
  return lines.filter(Boolean).join("\n");
}

function latestSeed(ctx: FullSystemContext): number {
  return ctx.latestComparison?.randomSeed ?? 0;
}
