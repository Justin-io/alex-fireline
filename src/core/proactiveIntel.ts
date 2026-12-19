// Deep Fire Behaviour & Autonomous Proactive Trigger Engine.
// All metrics are computed deterministically from real terrain, real Open-Meteo/NASA weather,
// and peer-reviewed wildland fire-science proxies:
//   - Van Wagner (1977) crown-fire transition regime proxy
//   - Albini (1979) / Byram ember spotting distance proxy
//   - Butler & Cohen (1998) safety-zone & LCES watch-out gates
//   - NWCG Hauling Chart intensity & containment line-production balance
//   - Evacuation margin breach alerting (ETA - evacuationTimeMin)

import type { DatasetVersion, SimulationRun } from "./contracts";
import type { AutonomousDispatchPlan } from "./dispatch";
import { clamp, round2 } from "./rng";

export type TriggerSeverity = "INFO" | "ADVISORY" | "WARNING" | "CRITICAL";

export type TriggerActionType =
  | "ESCALATE_AIR_TANKER"
  | "EVACUATION_ORDER"
  | "REALLOCATE_UNITS"
  | "REROUTE_CORRIDOR"
  | "SHIFT_INDIRECT_ATTACK"
  | "SAFETY_HOLD"
  | "EXTREME_WEATHER_WATCH"
  | "SPOT_FIRE_WATCH";

export interface TriggerPolicyConfig {
  autoEvaluateOnRun: boolean;
  autoCreateMissionOnCritical: boolean;
  intensityWarningKwM: number;
  intensityCriticalKwM: number;
  evacBufferMultiplier: number;
  spottingWindThresholdMps: number;
  corridorClearanceMinM: number;
  windShiftThresholdDeg: number;
  threatAlertThreshold: number;
}

export const DEFAULT_TRIGGER_POLICY: TriggerPolicyConfig = {
  autoEvaluateOnRun: true,
  autoCreateMissionOnCritical: true,
  intensityWarningKwM: 1750,
  intensityCriticalKwM: 3500,
  evacBufferMultiplier: 1.5,
  spottingWindThresholdMps: 9.5,
  corridorClearanceMinM: 400,
  windShiftThresholdDeg: 25,
  threatAlertThreshold: 60,
};

export interface ProactiveTrigger {
  triggerId:
    | "TRG-BLOWUP-INTENSITY"
    | "TRG-EVAC-WINDOW"
    | "TRG-SPOTTING-POTENTIAL"
    | "TRG-WIND-SHIFT-FLANK"
    | "TRG-CORRIDOR-CLOSURE"
    | "TRG-SLOPE-CHUTE-TRAP"
    | "TRG-CONTAINMENT-GAP"
    | "TRG-MULTI-CLUSTER-SPLIT";
  title: string;
  severity: TriggerSeverity;
  fired: boolean;
  metricLabel: string;
  metricValue: number | string;
  thresholdLabel: string;
  detail: string;
  recommendedAction: string;
  actionType: TriggerActionType;
}

export interface WeatherShiftOutlook {
  currentWindFromDeg: number;
  peakForecastGustMps: number;
  peakForecastVpdKpa: number;
  maxWindShiftDeg: number;
  criticalHourOffset: number | null;
  newHeadBearingDeg: number;
  summary: string;
}

export interface FireBehaviorAssessment {
  threatScore: number; // 0..100 composite risk
  threatLevel: "LOW" | "ELEVATED" | "HIGH" | "SEVERE" | "EXTREME";
  crownFireRegime: "SURFACE" | "TORCHING" | "ACTIVE_CROWN";
  maxSpotDistanceM: number;
  fwiProxy: number;
  fwiRating: "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" | "EXTREME";
  ffmcProxy: number;
  buiProxy: number;
  suppressionEffectivenessPct: number;
  deployedLineProdMPerHr: number;
  lineProdDeficitMPerHr: number;
  extraEnginesSuggested: number;
  escalationTrend: "ACCELERATING" | "STEADY" | "SUBSIDING";
  areaGrowthRateHaPerHr: number;
  intensityTrendPct: number;
  weatherOutlook: WeatherShiftOutlook;
}

export interface ProactiveRecommendation {
  priority: number;
  title: string;
  rationale: string;
  actionType: TriggerActionType;
}

export interface ProactiveIntelligenceReport {
  evaluatedAt: string;
  runId: string;
  tick: number;
  simulatedMinutes: number;
  policySnapshot: TriggerPolicyConfig;
  behavior: FireBehaviorAssessment;
  triggers: ProactiveTrigger[];
  firedCount: number;
  criticalCount: number;
  warningCount: number;
  highestSeverity: TriggerSeverity;
  escalationRequired: boolean;
  recommendations: ProactiveRecommendation[];
}

function angularDiffDeg(a: number, b: number): number {
  const diff = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return Math.round(diff);
}

function severityRank(s: TriggerSeverity): number {
  if (s === "CRITICAL") return 3;
  if (s === "WARNING") return 2;
  if (s === "ADVISORY") return 1;
  return 0;
}

export function computeWeatherShiftOutlook(
  dataset: DatasetVersion,
  plan: AutonomousDispatchPlan,
  run: SimulationRun,
): WeatherShiftOutlook {
  const currentFrom = plan.microMet.windFromDeg;
  const series = dataset.weatherSeries ?? [];
  let maxShift = 0;
  let peakGust = plan.microMet.windGustMps;
  let peakVpd = plan.microMet.vpdKpa;
  let criticalHourOffset: number | null = null;
  let shiftedFrom = currentFrom;

  // Inspect live Open-Meteo / NASA POWER hourly slices if present
  for (let i = 0; i < Math.min(series.length, 24); i++) {
    const obs = series[i];
    if (obs.windGustMps > peakGust) peakGust = obs.windGustMps;
    if (obs.vpdKpa > peakVpd) {
      peakVpd = obs.vpdKpa;
      criticalHourOffset = i;
    }
    const shift = angularDiffDeg(obs.windFromDeg, currentFrom);
    if (shift > maxShift) {
      maxShift = shift;
      shiftedFrom = obs.windFromDeg;
    }
  }

  // Also account for configured scenario windShiftPerHourDeg over remaining horizon
  const horizonShift = Math.round(Math.abs(run.scenario.weather.windShiftPerHourDeg) * 3);
  if (horizonShift > maxShift) {
    maxShift = horizonShift;
    shiftedFrom = ((currentFrom + run.scenario.weather.windShiftPerHourDeg * 3) % 360 + 360) % 360;
  }

  // Head fire spreads roughly TOWARDS (windFrom + 180)
  const newHeadBearingDeg = Math.round((shiftedFrom + 180) % 360);
  const summary =
    maxShift >= 25
      ? `Wind shift up to ${maxShift}° forecast (new head bearing ${newHeadBearingDeg}°); peak gust ${round2(peakGust)} m/s, peak VPD ${round2(peakVpd)} kPa.`
      : `Steady wind corridor (±${maxShift}°); peak gust ${round2(peakGust)} m/s, peak VPD ${round2(peakVpd)} kPa.`;

  return {
    currentWindFromDeg: currentFrom,
    peakForecastGustMps: round2(peakGust),
    peakForecastVpdKpa: round2(peakVpd),
    maxWindShiftDeg: maxShift,
    criticalHourOffset,
    newHeadBearingDeg,
    summary,
  };
}

export function evaluateProactiveIntelligence(params: {
  dataset: DatasetVersion;
  run: SimulationRun;
  plan: AutonomousDispatchPlan;
  policy?: Partial<TriggerPolicyConfig>;
  missionMode?: "STANDARD" | "WIND_SHIFT";
  runtimeWindShiftDeg?: number;
  survivingUnitCount?: number;
  remainingFleetCapacity?: number;
  uncoveredFrontIds?: string[];
}): ProactiveIntelligenceReport {
  const policy: TriggerPolicyConfig = {
    ...DEFAULT_TRIGGER_POLICY,
    ...(params.policy ?? {}),
  };
  const { dataset, run, plan } = params;
  const isWindShiftMode = params.missionMode === "WIND_SHIFT";

  // 1. Trend analysis comparing current tick vs 2 ticks earlier
  const summaries = run.summaries;
  const curIdx = Math.max(0, Math.min(summaries.length - 1, summaries.findIndex((s) => s.tick === plan.tick)));
  const curSum = summaries[curIdx] ?? summaries[summaries.length - 1];
  const prevIdx = Math.max(0, curIdx - 2);
  const prevSum = summaries[prevIdx] ?? curSum;
  const deltaMin = Math.max(10, (curSum?.simulatedMinutes ?? 0) - (prevSum?.simulatedMinutes ?? 0));
  const areaGrowthRateHaPerHr =
    curIdx > prevIdx
      ? round2(((curSum?.burnedHectares ?? 0) - (prevSum?.burnedHectares ?? 0)) * (60 / deltaMin))
      : 0;
  const prevInt = Math.max(1, prevSum?.peakIntensityKwM ?? 1);
  const intensityTrendPct =
    curIdx > prevIdx ? round2((((curSum?.peakIntensityKwM ?? 0) - prevInt) / prevInt) * 100) : 0;

  const escalationTrend: FireBehaviorAssessment["escalationTrend"] =
    areaGrowthRateHaPerHr >= 8 || intensityTrendPct >= 15
      ? "ACCELERATING"
      : areaGrowthRateHaPerHr <= 1 && intensityTrendPct <= -10
        ? "SUBSIDING"
        : "STEADY";

  // 2. Crown-fire transition (Van Wagner 1977 proxy)
  const canopy = plan.microMet.avgCanopyCoverPct;
  const dfm1h = plan.microMet.avgDeadFuelMoisture1hPct;
  const crownFireRegime: FireBehaviorAssessment["crownFireRegime"] =
    plan.peakIntensityKwM >= 2600 && canopy >= 45 && dfm1h <= 16
      ? "ACTIVE_CROWN"
      : plan.peakIntensityKwM >= 1400 && canopy >= 35
        ? "TORCHING"
        : "SURFACE";

  // 3. Ember spotting distance proxy (Albini 1979 inspired scaling from flame length & gust)
  const gustMps = Math.max(plan.microMet.windSpeedMps, plan.microMet.windGustMps);
  const moistureDamp = clamp((24 - dfm1h) / 14, 0.2, 1.5);
  const crownBoost = crownFireRegime === "ACTIVE_CROWN" ? 1.9 : crownFireRegime === "TORCHING" ? 1.35 : 0.75;
  const maxSpotDistanceM = Math.round(
    clamp(plan.byramFlameLengthM * gustMps * 14 * moistureDamp * crownBoost, 0, 4500),
  );

  // 4. Canadian FWI proxy from observed/active micro-met
  const ffmcProxy = round2(clamp(101 - dfm1h * 2.1 - plan.microMet.relativeHumidityPct * 0.22 + plan.microMet.temperatureC * 0.45, 20, 99));
  const buiProxy = round2(clamp(plan.microMet.vpdKpa * 28 + (100 - plan.microMet.relativeHumidityPct) * 0.85, 5, 180));
  const isiProxy = Math.exp(0.05039 * gustMps) * (ffmcProxy / 90);
  const fwiProxy = round2(clamp(0.45 * isiProxy * Math.pow(buiProxy, 0.68), 0, 120));
  const fwiRating: FireBehaviorAssessment["fwiRating"] =
    fwiProxy >= 50 ? "EXTREME" : fwiProxy >= 30 ? "VERY_HIGH" : fwiProxy >= 18 ? "HIGH" : fwiProxy >= 8 ? "MODERATE" : "LOW";

  // 5. Line production capacity vs required containment rate
  const deployedLineProdMPerHr = plan.resources.reduce((acc, r) => acc + r.quantity * r.lineProdRateMPerHr, 0);
  const lineProdDeficitMPerHr = Math.max(0, plan.requiredLineProdMPerHr - deployedLineProdMPerHr);
  const suppressionEffectivenessPct =
    plan.requiredLineProdMPerHr > 0
      ? Math.round(clamp((deployedLineProdMPerHr / plan.requiredLineProdMPerHr) * 100, 0, 150))
      : 100;
  const extraEnginesSuggested = lineProdDeficitMPerHr > 0 ? Math.ceil(lineProdDeficitMPerHr / 320) : 0;

  // 6. Upcoming weather shift outlook (also incorporates live runtime disruption wind shift)
  const weatherOutlook = computeWeatherShiftOutlook(dataset, plan, run);
  if (typeof params.runtimeWindShiftDeg === "number" && params.runtimeWindShiftDeg > weatherOutlook.maxWindShiftDeg) {
    weatherOutlook.maxWindShiftDeg = Math.round(params.runtimeWindShiftDeg);
    weatherOutlook.newHeadBearingDeg = Math.round((plan.microMet.windFromDeg + 180) % 360);
    weatherOutlook.summary = `Runtime wind reversal (${Math.round(params.runtimeWindShiftDeg)}°) active — new head bearing ${weatherOutlook.newHeadBearingDeg}° at ${plan.microMet.windSpeedMps} m/s.`;
  }

  // 7. Evaluate all 8 proactive triggers
  const triggers: ProactiveTrigger[] = [];

  // Trigger 1: Extreme intensity / blowup
  const intCrit = plan.peakIntensityKwM >= policy.intensityCriticalKwM;
  const intWarn = plan.peakIntensityKwM >= policy.intensityWarningKwM;
  triggers.push({
    triggerId: "TRG-BLOWUP-INTENSITY",
    title: "Byram Intensity & Crown Transition",
    severity: intCrit ? "CRITICAL" : intWarn ? "WARNING" : plan.peakIntensityKwM >= 800 ? "ADVISORY" : "INFO",
    fired: intWarn || crownFireRegime === "ACTIVE_CROWN",
    metricLabel: "Peak intensity",
    metricValue: `${plan.peakIntensityKwM} kW/m (${crownFireRegime})`,
    thresholdLabel: `Warn ≥${policy.intensityWarningKwM} / Crit ≥${policy.intensityCriticalKwM} kW/m`,
    detail: intCrit
      ? `Flame length ${plan.byramFlameLengthM} m exceeds direct ground attack limits. High probability of rapid crown runs.`
      : intWarn
        ? `High radiant heat (${plan.byramFlameLengthM} m flame) requires indirect line construction and aerial retardation.`
        : `Surface regime manageable with standard direct-attack crew spacing.`,
    recommendedAction: intWarn
      ? "Shift to indirect flank/burnout posture and launch Large Air Tanker (LAT) retardant line."
      : "Maintain direct flank suppression and monitor intensity trend.",
    actionType: intCrit ? "ESCALATE_AIR_TANKER" : "SHIFT_INDIRECT_ATTACK",
  });

  // Trigger 2: Evacuation margin breach
  const threatenedAssets = plan.exposedAssets.filter((a) => a.etaMinutes !== null);
  const worstAsset = [...threatenedAssets].sort((a, b) => {
    const ma = (a.etaMinutes ?? 999) - a.evacuationTimeMin;
    const mb = (b.etaMinutes ?? 999) - b.evacuationTimeMin;
    return ma - mb;
  })[0];
  const evacMarginMin = worstAsset ? (worstAsset.etaMinutes ?? 999) - worstAsset.evacuationTimeMin : null;
  const evacCrit = Boolean(worstAsset && evacMarginMin !== null && evacMarginMin <= 0);
  const evacWarn = Boolean(
    worstAsset && (worstAsset.etaMinutes ?? 999) <= worstAsset.evacuationTimeMin * policy.evacBufferMultiplier,
  );
  triggers.push({
    triggerId: "TRG-EVAC-WINDOW",
    title: "Evacuation Margin Breach",
    severity: evacCrit ? "CRITICAL" : evacWarn ? "WARNING" : threatenedAssets.length > 0 ? "ADVISORY" : "INFO",
    fired: evacCrit || evacWarn,
    metricLabel: "Tightest margin",
    metricValue:
      worstAsset && evacMarginMin !== null ? `${evacMarginMin >= 0 ? "+" : ""}${evacMarginMin} min (${worstAsset.name})` : "No breach",
    thresholdLabel: `ETA ≤ ${policy.evacBufferMultiplier}× evac time`,
    detail: worstAsset
      ? `${worstAsset.name}: fire ETA ${worstAsset.etaMinutes} min vs ${worstAsset.evacuationTimeMin} min evacuation time (${worstAsset.populationAtRisk} pop at risk).`
      : "No protected OSM assets fall inside the immediate 180-minute threat cone.",
    recommendedAction: evacCrit
      ? `Issue IMMEDIATE EVACUATION order for ${worstAsset?.name} and stage structure-protection engines.`
      : evacWarn
        ? `Issue pre-evacuation WARNING for ${worstAsset?.name} and clear egress routes.`
        : "Keep community liaison on standby and monitor projected arrival cone.",
    actionType: "EVACUATION_ORDER",
  });

  // Trigger 3: Ember spotting potential
  const spotFired =
    (plan.microMet.windSpeedMps >= policy.spottingWindThresholdMps ||
      plan.microMet.windGustMps >= policy.spottingWindThresholdMps * 1.3 ||
      maxSpotDistanceM >= 500) &&
    plan.burningCells > 0;
  triggers.push({
    triggerId: "TRG-SPOTTING-POTENTIAL",
    title: "Ember Spotting & Lofting Risk",
    severity: maxSpotDistanceM >= 1000 ? "CRITICAL" : spotFired ? "WARNING" : "INFO",
    fired: spotFired,
    metricLabel: "Max spot range",
    metricValue: `${maxSpotDistanceM} m`,
    thresholdLabel: `Wind ≥${policy.spottingWindThresholdMps} m/s or spot ≥500 m`,
    detail: `Gusts ${plan.microMet.windGustMps} m/s over ${dfm1h}% dead 1-hr fine fuel moisture (${crownFireRegime} regime, Haines ${plan.microMet.hainesIndex}/6).`,
    recommendedAction: spotFired
      ? `Assign aerial/lookout spot-fire patrol ${Math.round(maxSpotDistanceM / 100) * 100} m downwind ahead of the active head.`
      : "Standard visual perimeter spotting check suffices.",
    actionType: "SPOT_FIRE_WATCH",
  });

  // Trigger 4: Wind shift / flank-to-head escalation
  const shiftFired = weatherOutlook.maxWindShiftDeg >= policy.windShiftThresholdDeg;
  triggers.push({
    triggerId: "TRG-WIND-SHIFT-FLANK",
    title: "Wind-Shift & Flank Escalation",
    severity: weatherOutlook.maxWindShiftDeg >= 45 ? "WARNING" : shiftFired ? "ADVISORY" : "INFO",
    fired: shiftFired,
    metricLabel: "Forecast shift",
    metricValue: `${weatherOutlook.maxWindShiftDeg}° → head ${weatherOutlook.newHeadBearingDeg}°`,
    thresholdLabel: `Shift ≥${policy.windShiftThresholdDeg}°`,
    detail: weatherOutlook.summary,
    recommendedAction: shiftFired
      ? "Reposition crews off the newly exposed downwind flank and notify divisions before wind turn."
      : "Maintain current flank/head anchor assignments.",
    actionType: "EXTREME_WEATHER_WATCH",
  });

  // Trigger 5: Corridor / LCES degradation
  const primaryCorridor = plan.corridors[0];
  const degradedCorridor =
    !primaryCorridor ||
    primaryCorridor.status !== "CLEAR" ||
    primaryCorridor.minFireClearanceM < policy.corridorClearanceMinM ||
    plan.lces.escapeRoutesCount < 2;
  triggers.push({
    triggerId: "TRG-CORRIDOR-CLOSURE",
    title: "LCES Escape Corridor Integrity",
    severity:
      !primaryCorridor || primaryCorridor.status === "BLOCKED"
        ? "CRITICAL"
        : degradedCorridor
          ? "WARNING"
          : "INFO",
    fired: degradedCorridor,
    metricLabel: "Clear routes / buffer",
    metricValue: `${plan.lces.escapeRoutesCount} routes · ${primaryCorridor?.minFireClearanceM ?? 0} m`,
    thresholdLabel: `≥2 routes & ≥${policy.corridorClearanceMinM} m buffer`,
    detail: primaryCorridor
      ? `Primary corridor ${primaryCorridor.label} is ${primaryCorridor.status} (${primaryCorridor.minFireClearanceM} m fire clearance).`
      : "No valid ground ingress/egress corridor currently found.",
    recommendedAction: degradedCorridor
      ? "Halt forward ground push until secondary escape route is cleared or reposition staging upwind."
      : "Maintain dual verified ingress/egress corridors.",
    actionType: "REROUTE_CORRIDOR",
  });

  // Trigger 6: Steep slope / chimney trap
  const slopeTrapCount = plan.corridors.filter((c) => c.slopeTrapWarning).length;
  const slopeFired = plan.slopeConvectiveWarning || slopeTrapCount > 0;
  triggers.push({
    triggerId: "TRG-SLOPE-CHUTE-TRAP",
    title: "Steep Slope & Convective Chimney",
    severity: slopeTrapCount > 0 ? "WARNING" : plan.slopeConvectiveWarning ? "ADVISORY" : "INFO",
    fired: slopeFired,
    metricLabel: "Hazard corridors",
    metricValue: `${slopeTrapCount} slope-trap (${plan.slopeConvectiveWarning ? "zone >15°" : "moderate"})`,
    thresholdLabel: "Slope >15° or route trap",
    detail: slopeFired
      ? "Real DEM terrain exceeds 15° convective safety margin; upslope runs accelerate exponentially in draws/chutes."
      : "Terrain slope within nominal flat-ground Butler-Cohen 4×L margin.",
    recommendedAction: slopeFired
      ? "Expand Butler-Cohen safety zone radius downslope and forbid mid-slope handline cuts above active fire."
      : "Continue standard LCES slope monitoring.",
    actionType: "SAFETY_HOLD",
  });

  // Trigger 7: Line-production containment gap
  const gapFired = lineProdDeficitMPerHr > 0;
  const survivingCount = params.survivingUnitCount ?? run.latestSnapshot.units.filter((u) => !u.failed).length;
  const fleetCapRemaining = params.remainingFleetCapacity ??
    round2(run.latestSnapshot.units.filter((u) => !u.failed).reduce((acc, u) => acc + u.remainingCapacity, 0));
  const uncoveredList = params.uncoveredFrontIds ?? [];
  triggers.push({
    triggerId: "TRG-CONTAINMENT-GAP",
    title: "Containment Line-Production Deficit",
    severity: lineProdDeficitMPerHr >= 1200 ? "CRITICAL" : gapFired ? "WARNING" : "INFO",
    fired: gapFired,
    metricLabel: "Capacity vs required",
    metricValue: `${deployedLineProdMPerHr} / ${plan.requiredLineProdMPerHr} m/hr`,
    thresholdLabel: "Deficit > 0 m/hr",
    detail: isWindShiftMode
      ? gapFired
        ? `Fixed roster constraint: ${survivingCount} surviving unit(s) (${fleetCapRemaining} cap remaining) trail demand by ${lineProdDeficitMPerHr} m/hr${uncoveredList.length > 0 ? `; uncovered front(s): ${uncoveredList.join(", ")}` : ""}. No extra units permitted.`
        : `Surviving roster (${survivingCount} unit(s), ${fleetCapRemaining} cap remaining) covers ${suppressionEffectivenessPct}% of required production rate.`
      : gapFired
        ? `Current roster trails projected perimeter growth by ${lineProdDeficitMPerHr} m/hr (need ~${extraEnginesSuggested} additional Type 6 engine equivalents).`
        : `Deployed resources cover ${suppressionEffectivenessPct}% of required containment production rate.`,
    recommendedAction: isWindShiftMode
      ? gapFired
        ? `Reallocate surviving ${survivingCount} unit(s) across highest-priority fronts using existing ${fleetCapRemaining} remaining capacity; accept documented deficit on lower-priority flanks (do NOT inject new units).`
        : "Maintain adaptive multi-front allocation across surviving roster."
      : gapFired
        ? `Request ${extraEnginesSuggested} additional engine/dozer strike team(s) or commit mutual-aid reserves.`
        : "Maintain current suppression tempo.",
    actionType: "REALLOCATE_UNITS",
  });

  // Trigger 8: Multi-cluster split sector
  const multiFired = plan.fireClusters.length >= 2;
  triggers.push({
    triggerId: "TRG-MULTI-CLUSTER-SPLIT",
    title: "Multi-Front / Split-Sector Saturation",
    severity: plan.fireClusters.length >= 3 ? "WARNING" : multiFired ? "ADVISORY" : "INFO",
    fired: multiFired,
    metricLabel: "Active clusters",
    metricValue: `${plan.fireClusters.length} sector(s)`,
    thresholdLabel: "≥2 concurrent clusters",
    detail: multiFired
      ? `${plan.fireClusters.length} spatially separated burning clusters require separate Division Supervisors to prevent conflicting radio tasking.`
      : "Single contiguous fire perimeter active.",
    recommendedAction: multiFired
      ? "Split incident into Division Alpha / Division Bravo and balance aerial bucket drops across peak-FRP cluster."
      : "Maintain unified division command.",
    actionType: "REALLOCATE_UNITS",
  });

  // Composite Threat Score (0..100)
  const intensityScore = clamp((plan.peakIntensityKwM / 4000) * 30, 0, 30);
  const evacScore = evacCrit ? 25 : evacWarn ? 16 : threatenedAssets.length > 0 ? 7 : 0;
  const spotScore = clamp((maxSpotDistanceM / 1500) * 15, 0, 15);
  const fwiScore = clamp((fwiProxy / 60) * 15, 0, 15);
  const gapScore = clamp((lineProdDeficitMPerHr / 1800) * 15, 0, 15);
  const threatScore = Math.round(clamp(intensityScore + evacScore + spotScore + fwiScore + gapScore, 0, 100));
  const threatLevel: FireBehaviorAssessment["threatLevel"] =
    threatScore >= 80
      ? "EXTREME"
      : threatScore >= 60
        ? "SEVERE"
        : threatScore >= 40
          ? "HIGH"
          : threatScore >= 20
            ? "ELEVATED"
            : "LOW";

  const firedTriggers = triggers.filter((t) => t.fired);
  const criticalCount = firedTriggers.filter((t) => t.severity === "CRITICAL").length;
  const warningCount = firedTriggers.filter((t) => t.severity === "WARNING").length;
  const highestSeverity = firedTriggers.reduce<TriggerSeverity>(
    (max, t) => (severityRank(t.severity) > severityRank(max) ? t.severity : max),
    "INFO",
  );

  const recommendations: ProactiveRecommendation[] = [...firedTriggers]
    .sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
    .slice(0, 5)
    .map((t, idx) => ({
      priority: idx + 1,
      title: t.title,
      rationale: t.recommendedAction,
      actionType: t.actionType,
    }));

  return {
    evaluatedAt: new Date().toISOString(),
    runId: run.runId,
    tick: plan.tick,
    simulatedMinutes: plan.simulatedMinutes,
    policySnapshot: policy,
    behavior: {
      threatScore,
      threatLevel,
      crownFireRegime,
      maxSpotDistanceM,
      fwiProxy,
      fwiRating,
      ffmcProxy,
      buiProxy,
      suppressionEffectivenessPct,
      deployedLineProdMPerHr,
      lineProdDeficitMPerHr,
      extraEnginesSuggested,
      escalationTrend,
      areaGrowthRateHaPerHr,
      intensityTrendPct,
      weatherOutlook,
    },
    triggers,
    firedCount: firedTriggers.length,
    criticalCount,
    warningCount,
    highestSeverity,
    escalationRequired: criticalCount > 0 || threatScore >= policy.threatAlertThreshold,
    recommendations,
  };
}
