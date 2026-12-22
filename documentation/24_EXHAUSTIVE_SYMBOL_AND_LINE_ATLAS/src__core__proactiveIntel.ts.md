# Line-by-Line Atlas: `src/core/proactiveIntel.ts`

- **File**: [`src/core/proactiveIntel.ts`](../../src/core/proactiveIntel.ts)
- **Total Lines**: `534`
- **Imports**: `3` · **Types/Interfaces/Enums**: `8` · **Functions/Classes/Components**: `4` · **Constants**: `1`



## Imports
- `L10–L10`: `import type { DatasetVersion, SimulationRun } from "./contracts";`
- `L11–L11`: `import type { AutonomousDispatchPlan } from "./dispatch";`
- `L12–L12`: `import { clamp, round2 } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L38–L48` | `export DEFAULT_TRIGGER_POLICY` | `export const DEFAULT_TRIGGER_POLICY: TriggerPolicyConfig = {` |

## Types, Interfaces & Enums
### export type `TriggerSeverity` (`L14–L14`)
```ts
export type TriggerSeverity = "INFO" | "ADVISORY" | "WARNING" | "CRITICAL";
```

### export type `TriggerActionType` (`L16–L24`)
```ts
export type TriggerActionType =
  | "ESCALATE_AIR_TANKER"
  | "EVACUATION_ORDER"
  | "REALLOCATE_UNITS"
  | "REROUTE_CORRIDOR"
  | "SHIFT_INDIRECT_ATTACK"
```

### export interface `TriggerPolicyConfig` (`L26–L36`)
- **Body (9 lines)**: `autoEvaluateOnRun: boolean;`, `autoCreateMissionOnCritical: boolean;`, `intensityWarningKwM: number;`, `intensityCriticalKwM: number;`, `evacBufferMultiplier: number;`, `spottingWindThresholdMps: number;`, `corridorClearanceMinM: number;`, `windShiftThresholdDeg: number;`, `threatAlertThreshold: number;`

### export interface `ProactiveTrigger` (`L50–L69`)
- **Body (18 lines)**: `triggerId:`, `\| "TRG-BLOWUP-INTENSITY"`, `\| "TRG-EVAC-WINDOW"`, `\| "TRG-SPOTTING-POTENTIAL"`, `\| "TRG-WIND-SHIFT-FLANK"`, `\| "TRG-CORRIDOR-CLOSURE"`, `\| "TRG-SLOPE-CHUTE-TRAP"`, `\| "TRG-CONTAINMENT-GAP"`, `\| "TRG-MULTI-CLUSTER-SPLIT";`, `title: string;`, `severity: TriggerSeverity;`, `fired: boolean;`, `metricLabel: string;`, `metricValue: number \| string;`, `thresholdLabel: string;`, `detail: string;`, `recommendedAction: string;`, `actionType: TriggerActionType;`

### export interface `WeatherShiftOutlook` (`L71–L79`)
- **Body (7 lines)**: `currentWindFromDeg: number;`, `peakForecastGustMps: number;`, `peakForecastVpdKpa: number;`, `maxWindShiftDeg: number;`, `criticalHourOffset: number \| null;`, `newHeadBearingDeg: number;`, `summary: string;`

### export interface `FireBehaviorAssessment` (`L81–L98`)
- **Body (16 lines)**: `threatScore: number; // 0..100 composite risk`, `threatLevel: "LOW" \| "ELEVATED" \| "HIGH" \| "SEVERE" \| "E`, `crownFireRegime: "SURFACE" \| "TORCHING" \| "ACTIVE_CROWN";`, `maxSpotDistanceM: number;`, `fwiProxy: number;`, `fwiRating: "LOW" \| "MODERATE" \| "HIGH" \| "VERY_HIGH" \| "`, `ffmcProxy: number;`, `buiProxy: number;`, `suppressionEffectivenessPct: number;`, `deployedLineProdMPerHr: number;`, `lineProdDeficitMPerHr: number;`, `extraEnginesSuggested: number;`, `escalationTrend: "ACCELERATING" \| "STEADY" \| "SUBSIDING";`, `areaGrowthRateHaPerHr: number;`, `intensityTrendPct: number;`, `weatherOutlook: WeatherShiftOutlook;`

### export interface `ProactiveRecommendation` (`L100–L105`)
- **Body (4 lines)**: `priority: number;`, `title: string;`, `rationale: string;`, `actionType: TriggerActionType;`

### export interface `ProactiveIntelligenceReport` (`L107–L121`)
- **Body (13 lines)**: `evaluatedAt: string;`, `runId: string;`, `tick: number;`, `simulatedMinutes: number;`, `policySnapshot: TriggerPolicyConfig;`, `behavior: FireBehaviorAssessment;`, `triggers: ProactiveTrigger[];`, `firedCount: number;`, `criticalCount: number;`, `warningCount: number;`, `highestSeverity: TriggerSeverity;`, `escalationRequired: boolean;`, `recommendations: ProactiveRecommendation[];`

## Function, Class & Component Breakdown
### function `angularDiffDeg` (`L123–L126`, 4 lines)
```ts
function angularDiffDeg(a: number, b: number): number
```
- **Calls**: `abs`, `round`

### function `severityRank` (`L128–L133`, 6 lines)
```ts
function severityRank(s: TriggerSeverity): number
```
- **Calls**: *(none)*

### export function `computeWeatherShiftOutlook` (`L135–L186`, 52 lines)
```ts
export function computeWeatherShiftOutlook(
  dataset: DatasetVersion,
  plan: AutonomousDispatchPlan,
  run: SimulationRun,
): WeatherShiftOutlook
```
- **Calls**: `TOWARDS`, `abs`, `angularDiffDeg`, `corridor`, `forecast`, `min`, `round`, `round2`

### export function `evaluateProactiveIntelligence` (`L188–L198`, 11 lines)
```ts
export function evaluateProactiveIntelligence(params:
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Deep Fire Behaviour & Autonomous Proactive Trigger Engine.
   2 | // All metrics are computed deterministically from real terrain, real Open-Meteo/NASA weather,
   3 | // and peer-reviewed wildland fire-science proxies:
   4 | //   - Van Wagner (1977) crown-fire transition regime proxy
   5 | //   - Albini (1979) / Byram ember spotting distance proxy
   6 | //   - Butler & Cohen (1998) safety-zone & LCES watch-out gates
   7 | //   - NWCG Hauling Chart intensity & containment line-production balance
   8 | //   - Evacuation margin breach alerting (ETA - evacuationTimeMin)
   9 | 
  10 | import type { DatasetVersion, SimulationRun } from "./contracts";
  11 | import type { AutonomousDispatchPlan } from "./dispatch";
  12 | import { clamp, round2 } from "./rng";
  13 | 
  14 | export type TriggerSeverity = "INFO" | "ADVISORY" | "WARNING" | "CRITICAL";
  15 | 
  16 | export type TriggerActionType =
  17 |   | "ESCALATE_AIR_TANKER"
  18 |   | "EVACUATION_ORDER"
  19 |   | "REALLOCATE_UNITS"
  20 |   | "REROUTE_CORRIDOR"
  21 |   | "SHIFT_INDIRECT_ATTACK"
  22 |   | "SAFETY_HOLD"
  23 |   | "EXTREME_WEATHER_WATCH"
  24 |   | "SPOT_FIRE_WATCH";
  25 | 
  26 | export interface TriggerPolicyConfig {
  27 |   autoEvaluateOnRun: boolean;
  28 |   autoCreateMissionOnCritical: boolean;
  29 |   intensityWarningKwM: number;
  30 |   intensityCriticalKwM: number;
  31 |   evacBufferMultiplier: number;
  32 |   spottingWindThresholdMps: number;
  33 |   corridorClearanceMinM: number;
  34 |   windShiftThresholdDeg: number;
  35 |   threatAlertThreshold: number;
  36 | }
  37 | 
  38 | export const DEFAULT_TRIGGER_POLICY: TriggerPolicyConfig = {
  39 |   autoEvaluateOnRun: true,
  40 |   autoCreateMissionOnCritical: true,
  41 |   intensityWarningKwM: 1750,
  42 |   intensityCriticalKwM: 3500,
  43 |   evacBufferMultiplier: 1.5,
  44 |   spottingWindThresholdMps: 9.5,
  45 |   corridorClearanceMinM: 400,
  46 |   windShiftThresholdDeg: 25,
  47 |   threatAlertThreshold: 60,
  48 | };
  49 | 
  50 | export interface ProactiveTrigger {
  51 |   triggerId:
  52 |     | "TRG-BLOWUP-INTENSITY"
  53 |     | "TRG-EVAC-WINDOW"
  54 |     | "TRG-SPOTTING-POTENTIAL"
  55 |     | "TRG-WIND-SHIFT-FLANK"
  56 |     | "TRG-CORRIDOR-CLOSURE"
  57 |     | "TRG-SLOPE-CHUTE-TRAP"
  58 |     | "TRG-CONTAINMENT-GAP"
  59 |     | "TRG-MULTI-CLUSTER-SPLIT";
  60 |   title: string;
  61 |   severity: TriggerSeverity;
  62 |   fired: boolean;
  63 |   metricLabel: string;
  64 |   metricValue: number | string;
  65 |   thresholdLabel: string;
  66 |   detail: string;
  67 |   recommendedAction: string;
  68 |   actionType: TriggerActionType;
  69 | }
  70 | 
  71 | export interface WeatherShiftOutlook {
  72 |   currentWindFromDeg: number;
  73 |   peakForecastGustMps: number;
  74 |   peakForecastVpdKpa: number;
  75 |   maxWindShiftDeg: number;
  76 |   criticalHourOffset: number | null;
  77 |   newHeadBearingDeg: number;
  78 |   summary: string;
  79 | }
  80 | 
  81 | export interface FireBehaviorAssessment {
  82 |   threatScore: number; // 0..100 composite risk
  83 |   threatLevel: "LOW" | "ELEVATED" | "HIGH" | "SEVERE" | "EXTREME";
  84 |   crownFireRegime: "SURFACE" | "TORCHING" | "ACTIVE_CROWN";
  85 |   maxSpotDistanceM: number;
  86 |   fwiProxy: number;
  87 |   fwiRating: "LOW" | "MODERATE" | "HIGH" | "VERY_HIGH" | "EXTREME";
  88 |   ffmcProxy: number;
  89 |   buiProxy: number;
  90 |   suppressionEffectivenessPct: number;
  91 |   deployedLineProdMPerHr: number;
  92 |   lineProdDeficitMPerHr: number;
  93 |   extraEnginesSuggested: number;
  94 |   escalationTrend: "ACCELERATING" | "STEADY" | "SUBSIDING";
  95 |   areaGrowthRateHaPerHr: number;
  96 |   intensityTrendPct: number;
  97 |   weatherOutlook: WeatherShiftOutlook;
  98 | }
  99 | 
 100 | export interface ProactiveRecommendation {
 101 |   priority: number;
 102 |   title: string;
 103 |   rationale: string;
 104 |   actionType: TriggerActionType;
 105 | }
 106 | 
 107 | export interface ProactiveIntelligenceReport {
 108 |   evaluatedAt: string;
 109 |   runId: string;
 110 |   tick: number;
 111 |   simulatedMinutes: number;
 112 |   policySnapshot: TriggerPolicyConfig;
 113 |   behavior: FireBehaviorAssessment;
 114 |   triggers: ProactiveTrigger[];
 115 |   firedCount: number;
 116 |   criticalCount: number;
 117 |   warningCount: number;
 118 |   highestSeverity: TriggerSeverity;
 119 |   escalationRequired: boolean;
 120 |   recommendations: ProactiveRecommendation[];
 121 | }
 122 | 
 123 | function angularDiffDeg(a: number, b: number): number {
 124 |   const diff = Math.abs((((a - b) % 360) + 540) % 360 - 180);
 125 |   return Math.round(diff);
 126 | }
 127 | 
 128 | function severityRank(s: TriggerSeverity): number {
 129 |   if (s === "CRITICAL") return 3;
 130 |   if (s === "WARNING") return 2;
 131 |   if (s === "ADVISORY") return 1;
 132 |   return 0;
 133 | }
 134 | 
 135 | export function computeWeatherShiftOutlook(
 136 |   dataset: DatasetVersion,
 137 |   plan: AutonomousDispatchPlan,
 138 |   run: SimulationRun,
 139 | ): WeatherShiftOutlook {
 140 |   const currentFrom = plan.microMet.windFromDeg;
 141 |   const series = dataset.weatherSeries ?? [];
 142 |   let maxShift = 0;
 143 |   let peakGust = plan.microMet.windGustMps;
 144 |   let peakVpd = plan.microMet.vpdKpa;
 145 |   let criticalHourOffset: number | null = null;
 146 |   let shiftedFrom = currentFrom;
 147 | 
 148 |   // Inspect live Open-Meteo / NASA POWER hourly slices if present
 149 |   for (let i = 0; i < Math.min(series.length, 24); i++) {
 150 |     const obs = series[i];
 151 |     if (obs.windGustMps > peakGust) peakGust = obs.windGustMps;
 152 |     if (obs.vpdKpa > peakVpd) {
 153 |       peakVpd = obs.vpdKpa;
 154 |       criticalHourOffset = i;
 155 |     }
 156 |     const shift = angularDiffDeg(obs.windFromDeg, currentFrom);
 157 |     if (shift > maxShift) {
 158 |       maxShift = shift;
 159 |       shiftedFrom = obs.windFromDeg;
 160 |     }
 161 |   }
 162 | 
 163 |   // Also account for configured scenario windShiftPerHourDeg over remaining horizon
 164 |   const horizonShift = Math.round(Math.abs(run.scenario.weather.windShiftPerHourDeg) * 3);
 165 |   if (horizonShift > maxShift) {
 166 |     maxShift = horizonShift;
 167 |     shiftedFrom = ((currentFrom + run.scenario.weather.windShiftPerHourDeg * 3) % 360 + 360) % 360;
 168 |   }
 169 | 
 170 |   // Head fire spreads roughly TOWARDS (windFrom + 180)
 171 |   const newHeadBearingDeg = Math.round((shiftedFrom + 180) % 360);
 172 |   const summary =
 173 |     maxShift >= 25
 174 |       ? `Wind shift up to ${maxShift}° forecast (new head bearing ${newHeadBearingDeg}°); peak gust ${round2(peakGust)} m/s, peak VPD ${round2(peakVpd)} kPa.`
 175 |       : `Steady wind corridor (±${maxShift}°); peak gust ${round2(peakGust)} m/s, peak VPD ${round2(peakVpd)} kPa.`;
 176 | 
 177 |   return {
 178 |     currentWindFromDeg: currentFrom,
 179 |     peakForecastGustMps: round2(peakGust),
 180 |     peakForecastVpdKpa: round2(peakVpd),
 181 |     maxWindShiftDeg: maxShift,
 182 |     criticalHourOffset,
 183 |     newHeadBearingDeg,
 184 |     summary,
 185 |   };
 186 | }
 187 | 
 188 | export function evaluateProactiveIntelligence(params: {
 189 |   dataset: DatasetVersion;
 190 |   run: SimulationRun;
 191 |   plan: AutonomousDispatchPlan;
 192 |   policy?: Partial<TriggerPolicyConfig>;
 193 |   missionMode?: "STANDARD" | "WIND_SHIFT";
 194 |   runtimeWindShiftDeg?: number;
 195 |   survivingUnitCount?: number;
 196 |   remainingFleetCapacity?: number;
 197 |   uncoveredFrontIds?: string[];
 198 | }): ProactiveIntelligenceReport {
 199 |   const policy: TriggerPolicyConfig = {
 200 |     ...DEFAULT_TRIGGER_POLICY,
 201 |     ...(params.policy ?? {}),
 202 |   };
 203 |   const { dataset, run, plan } = params;
 204 |   const isWindShiftMode = params.missionMode === "WIND_SHIFT";
 205 | 
 206 |   // 1. Trend analysis comparing current tick vs 2 ticks earlier
 207 |   const summaries = run.summaries;
 208 |   const curIdx = Math.max(0, Math.min(summaries.length - 1, summaries.findIndex((s) => s.tick === plan.tick)));
 209 |   const curSum = summaries[curIdx] ?? summaries[summaries.length - 1];
 210 |   const prevIdx = Math.max(0, curIdx - 2);
 211 |   const prevSum = summaries[prevIdx] ?? curSum;
 212 |   const deltaMin = Math.max(10, (curSum?.simulatedMinutes ?? 0) - (prevSum?.simulatedMinutes ?? 0));
 213 |   const areaGrowthRateHaPerHr =
 214 |     curIdx > prevIdx
 215 |       ? round2(((curSum?.burnedHectares ?? 0) - (prevSum?.burnedHectares ?? 0)) * (60 / deltaMin))
 216 |       : 0;
 217 |   const prevInt = Math.max(1, prevSum?.peakIntensityKwM ?? 1);
 218 |   const intensityTrendPct =
 219 |     curIdx > prevIdx ? round2((((curSum?.peakIntensityKwM ?? 0) - prevInt) / prevInt) * 100) : 0;
 220 | 
 221 |   const escalationTrend: FireBehaviorAssessment["escalationTrend"] =
 222 |     areaGrowthRateHaPerHr >= 8 || intensityTrendPct >= 15
 223 |       ? "ACCELERATING"
 224 |       : areaGrowthRateHaPerHr <= 1 && intensityTrendPct <= -10
 225 |         ? "SUBSIDING"
 226 |         : "STEADY";
 227 | 
 228 |   // 2. Crown-fire transition (Van Wagner 1977 proxy)
 229 |   const canopy = plan.microMet.avgCanopyCoverPct;
 230 |   const dfm1h = plan.microMet.avgDeadFuelMoisture1hPct;
 231 |   const crownFireRegime: FireBehaviorAssessment["crownFireRegime"] =
 232 |     plan.peakIntensityKwM >= 2600 && canopy >= 45 && dfm1h <= 16
 233 |       ? "ACTIVE_CROWN"
 234 |       : plan.peakIntensityKwM >= 1400 && canopy >= 35
 235 |         ? "TORCHING"
 236 |         : "SURFACE";
 237 | 
 238 |   // 3. Ember spotting distance proxy (Albini 1979 inspired scaling from flame length & gust)
 239 |   const gustMps = Math.max(plan.microMet.windSpeedMps, plan.microMet.windGustMps);
 240 |   const moistureDamp = clamp((24 - dfm1h) / 14, 0.2, 1.5);
 241 |   const crownBoost = crownFireRegime === "ACTIVE_CROWN" ? 1.9 : crownFireRegime === "TORCHING" ? 1.35 : 0.75;
 242 |   const maxSpotDistanceM = Math.round(
 243 |     clamp(plan.byramFlameLengthM * gustMps * 14 * moistureDamp * crownBoost, 0, 4500),
 244 |   );
 245 | 
 246 |   // 4. Canadian FWI proxy from observed/active micro-met
 247 |   const ffmcProxy = round2(clamp(101 - dfm1h * 2.1 - plan.microMet.relativeHumidityPct * 0.22 + plan.microMet.temperatureC * 0.45, 20, 99));
 248 |   const buiProxy = round2(clamp(plan.microMet.vpdKpa * 28 + (100 - plan.microMet.relativeHumidityPct) * 0.85, 5, 180));
 249 |   const isiProxy = Math.exp(0.05039 * gustMps) * (ffmcProxy / 90);
 250 |   const fwiProxy = round2(clamp(0.45 * isiProxy * Math.pow(buiProxy, 0.68), 0, 120));
 251 |   const fwiRating: FireBehaviorAssessment["fwiRating"] =
 252 |     fwiProxy >= 50 ? "EXTREME" : fwiProxy >= 30 ? "VERY_HIGH" : fwiProxy >= 18 ? "HIGH" : fwiProxy >= 8 ? "MODERATE" : "LOW";
 253 | 
 254 |   // 5. Line production capacity vs required containment rate
 255 |   const deployedLineProdMPerHr = plan.resources.reduce((acc, r) => acc + r.quantity * r.lineProdRateMPerHr, 0);
 256 |   const lineProdDeficitMPerHr = Math.max(0, plan.requiredLineProdMPerHr - deployedLineProdMPerHr);
 257 |   const suppressionEffectivenessPct =
 258 |     plan.requiredLineProdMPerHr > 0
 259 |       ? Math.round(clamp((deployedLineProdMPerHr / plan.requiredLineProdMPerHr) * 100, 0, 150))
 260 |       : 100;
 261 |   const extraEnginesSuggested = lineProdDeficitMPerHr > 0 ? Math.ceil(lineProdDeficitMPerHr / 320) : 0;
 262 | 
 263 |   // 6. Upcoming weather shift outlook (also incorporates live runtime disruption wind shift)
 264 |   const weatherOutlook = computeWeatherShiftOutlook(dataset, plan, run);
 265 |   if (typeof params.runtimeWindShiftDeg === "number" && params.runtimeWindShiftDeg > weatherOutlook.maxWindShiftDeg) {
 266 |     weatherOutlook.maxWindShiftDeg = Math.round(params.runtimeWindShiftDeg);
 267 |     weatherOutlook.newHeadBearingDeg = Math.round((plan.microMet.windFromDeg + 180) % 360);
 268 |     weatherOutlook.summary = `Runtime wind reversal (${Math.round(params.runtimeWindShiftDeg)}°) active — new head bearing ${weatherOutlook.newHeadBearingDeg}° at ${plan.microMet.windSpeedMps} m/s.`;
 269 |   }
 270 | 
 271 |   // 7. Evaluate all 8 proactive triggers
 272 |   const triggers: ProactiveTrigger[] = [];
 273 | 
 274 |   // Trigger 1: Extreme intensity / blowup
 275 |   const intCrit = plan.peakIntensityKwM >= policy.intensityCriticalKwM;
 276 |   const intWarn = plan.peakIntensityKwM >= policy.intensityWarningKwM;
 277 |   triggers.push({
 278 |     triggerId: "TRG-BLOWUP-INTENSITY",
 279 |     title: "Byram Intensity & Crown Transition",
 280 |     severity: intCrit ? "CRITICAL" : intWarn ? "WARNING" : plan.peakIntensityKwM >= 800 ? "ADVISORY" : "INFO",
 281 |     fired: intWarn || crownFireRegime === "ACTIVE_CROWN",
 282 |     metricLabel: "Peak intensity",
 283 |     metricValue: `${plan.peakIntensityKwM} kW/m (${crownFireRegime})`,
 284 |     thresholdLabel: `Warn ≥${policy.intensityWarningKwM} / Crit ≥${policy.intensityCriticalKwM} kW/m`,
 285 |     detail: intCrit
 286 |       ? `Flame length ${plan.byramFlameLengthM} m exceeds direct ground attack limits. High probability of rapid crown runs.`
 287 |       : intWarn
 288 |         ? `High radiant heat (${plan.byramFlameLengthM} m flame) requires indirect line construction and aerial retardation.`
 289 |         : `Surface regime manageable with standard direct-attack crew spacing.`,
 290 |     recommendedAction: intWarn
 291 |       ? "Shift to indirect flank/burnout posture and launch Large Air Tanker (LAT) retardant line."
 292 |       : "Maintain direct flank suppression and monitor intensity trend.",
 293 |     actionType: intCrit ? "ESCALATE_AIR_TANKER" : "SHIFT_INDIRECT_ATTACK",
 294 |   });
 295 | 
 296 |   // Trigger 2: Evacuation margin breach
 297 |   const threatenedAssets = plan.exposedAssets.filter((a) => a.etaMinutes !== null);
 298 |   const worstAsset = [...threatenedAssets].sort((a, b) => {
 299 |     const ma = (a.etaMinutes ?? 999) - a.evacuationTimeMin;
 300 |     const mb = (b.etaMinutes ?? 999) - b.evacuationTimeMin;
 301 |     return ma - mb;
 302 |   })[0];
 303 |   const evacMarginMin = worstAsset ? (worstAsset.etaMinutes ?? 999) - worstAsset.evacuationTimeMin : null;
 304 |   const evacCrit = Boolean(worstAsset && evacMarginMin !== null && evacMarginMin <= 0);
 305 |   const evacWarn = Boolean(
 306 |     worstAsset && (worstAsset.etaMinutes ?? 999) <= worstAsset.evacuationTimeMin * policy.evacBufferMultiplier,
 307 |   );
 308 |   triggers.push({
 309 |     triggerId: "TRG-EVAC-WINDOW",
 310 |     title: "Evacuation Margin Breach",
 311 |     severity: evacCrit ? "CRITICAL" : evacWarn ? "WARNING" : threatenedAssets.length > 0 ? "ADVISORY" : "INFO",
 312 |     fired: evacCrit || evacWarn,
 313 |     metricLabel: "Tightest margin",
 314 |     metricValue:
 315 |       worstAsset && evacMarginMin !== null ? `${evacMarginMin >= 0 ? "+" : ""}${evacMarginMin} min (${worstAsset.name})` : "No breach",
 316 |     thresholdLabel: `ETA ≤ ${policy.evacBufferMultiplier}× evac time`,
 317 |     detail: worstAsset
 318 |       ? `${worstAsset.name}: fire ETA ${worstAsset.etaMinutes} min vs ${worstAsset.evacuationTimeMin} min evacuation time (${worstAsset.populationAtRisk} pop at risk).`
 319 |       : "No protected OSM assets fall inside the immediate 180-minute threat cone.",
 320 |     recommendedAction: evacCrit
 321 |       ? `Issue IMMEDIATE EVACUATION order for ${worstAsset?.name} and stage structure-protection engines.`
 322 |       : evacWarn
 323 |         ? `Issue pre-evacuation WARNING for ${worstAsset?.name} and clear egress routes.`
 324 |         : "Keep community liaison on standby and monitor projected arrival cone.",
 325 |     actionType: "EVACUATION_ORDER",
 326 |   });
 327 | 
 328 |   // Trigger 3: Ember spotting potential
 329 |   const spotFired =
 330 |     (plan.microMet.windSpeedMps >= policy.spottingWindThresholdMps ||
 331 |       plan.microMet.windGustMps >= policy.spottingWindThresholdMps * 1.3 ||
 332 |       maxSpotDistanceM >= 500) &&
 333 |     plan.burningCells > 0;
 334 |   triggers.push({
 335 |     triggerId: "TRG-SPOTTING-POTENTIAL",
 336 |     title: "Ember Spotting & Lofting Risk",
 337 |     severity: maxSpotDistanceM >= 1000 ? "CRITICAL" : spotFired ? "WARNING" : "INFO",
 338 |     fired: spotFired,
 339 |     metricLabel: "Max spot range",
 340 |     metricValue: `${maxSpotDistanceM} m`,
 341 |     thresholdLabel: `Wind ≥${policy.spottingWindThresholdMps} m/s or spot ≥500 m`,
 342 |     detail: `Gusts ${plan.microMet.windGustMps} m/s over ${dfm1h}% dead 1-hr fine fuel moisture (${crownFireRegime} regime, Haines ${plan.microMet.hainesIndex}/6).`,
 343 |     recommendedAction: spotFired
 344 |       ? `Assign aerial/lookout spot-fire patrol ${Math.round(maxSpotDistanceM / 100) * 100} m downwind ahead of the active head.`
 345 |       : "Standard visual perimeter spotting check suffices.",
 346 |     actionType: "SPOT_FIRE_WATCH",
 347 |   });
 348 | 
 349 |   // Trigger 4: Wind shift / flank-to-head escalation
 350 |   const shiftFired = weatherOutlook.maxWindShiftDeg >= policy.windShiftThresholdDeg;
 351 |   triggers.push({
 352 |     triggerId: "TRG-WIND-SHIFT-FLANK",
 353 |     title: "Wind-Shift & Flank Escalation",
 354 |     severity: weatherOutlook.maxWindShiftDeg >= 45 ? "WARNING" : shiftFired ? "ADVISORY" : "INFO",
 355 |     fired: shiftFired,
 356 |     metricLabel: "Forecast shift",
 357 |     metricValue: `${weatherOutlook.maxWindShiftDeg}° → head ${weatherOutlook.newHeadBearingDeg}°`,
 358 |     thresholdLabel: `Shift ≥${policy.windShiftThresholdDeg}°`,
 359 |     detail: weatherOutlook.summary,
 360 |     recommendedAction: shiftFired
 361 |       ? "Reposition crews off the newly exposed downwind flank and notify divisions before wind turn."
 362 |       : "Maintain current flank/head anchor assignments.",
 363 |     actionType: "EXTREME_WEATHER_WATCH",
 364 |   });
 365 | 
 366 |   // Trigger 5: Corridor / LCES degradation
 367 |   const primaryCorridor = plan.corridors[0];
 368 |   const degradedCorridor =
 369 |     !primaryCorridor ||
 370 |     primaryCorridor.status !== "CLEAR" ||
 371 |     primaryCorridor.minFireClearanceM < policy.corridorClearanceMinM ||
 372 |     plan.lces.escapeRoutesCount < 2;
 373 |   triggers.push({
 374 |     triggerId: "TRG-CORRIDOR-CLOSURE",
 375 |     title: "LCES Escape Corridor Integrity",
 376 |     severity:
 377 |       !primaryCorridor || primaryCorridor.status === "BLOCKED"
 378 |         ? "CRITICAL"
 379 |         : degradedCorridor
 380 |           ? "WARNING"
 381 |           : "INFO",
 382 |     fired: degradedCorridor,
 383 |     metricLabel: "Clear routes / buffer",
 384 |     metricValue: `${plan.lces.escapeRoutesCount} routes · ${primaryCorridor?.minFireClearanceM ?? 0} m`,
 385 |     thresholdLabel: `≥2 routes & ≥${policy.corridorClearanceMinM} m buffer`,
 386 |     detail: primaryCorridor
 387 |       ? `Primary corridor ${primaryCorridor.label} is ${primaryCorridor.status} (${primaryCorridor.minFireClearanceM} m fire clearance).`
 388 |       : "No valid ground ingress/egress corridor currently found.",
 389 |     recommendedAction: degradedCorridor
 390 |       ? "Halt forward ground push until secondary escape route is cleared or reposition staging upwind."
 391 |       : "Maintain dual verified ingress/egress corridors.",
 392 |     actionType: "REROUTE_CORRIDOR",
 393 |   });
 394 | 
 395 |   // Trigger 6: Steep slope / chimney trap
 396 |   const slopeTrapCount = plan.corridors.filter((c) => c.slopeTrapWarning).length;
 397 |   const slopeFired = plan.slopeConvectiveWarning || slopeTrapCount > 0;
 398 |   triggers.push({
 399 |     triggerId: "TRG-SLOPE-CHUTE-TRAP",
 400 |     title: "Steep Slope & Convective Chimney",
 401 |     severity: slopeTrapCount > 0 ? "WARNING" : plan.slopeConvectiveWarning ? "ADVISORY" : "INFO",
 402 |     fired: slopeFired,
 403 |     metricLabel: "Hazard corridors",
 404 |     metricValue: `${slopeTrapCount} slope-trap (${plan.slopeConvectiveWarning ? "zone >15°" : "moderate"})`,
 405 |     thresholdLabel: "Slope >15° or route trap",
 406 |     detail: slopeFired
 407 |       ? "Real DEM terrain exceeds 15° convective safety margin; upslope runs accelerate exponentially in draws/chutes."
 408 |       : "Terrain slope within nominal flat-ground Butler-Cohen 4×L margin.",
 409 |     recommendedAction: slopeFired
 410 |       ? "Expand Butler-Cohen safety zone radius downslope and forbid mid-slope handline cuts above active fire."
 411 |       : "Continue standard LCES slope monitoring.",
 412 |     actionType: "SAFETY_HOLD",
 413 |   });
 414 | 
 415 |   // Trigger 7: Line-production containment gap
 416 |   const gapFired = lineProdDeficitMPerHr > 0;
 417 |   const survivingCount = params.survivingUnitCount ?? run.latestSnapshot.units.filter((u) => !u.failed).length;
 418 |   const fleetCapRemaining = params.remainingFleetCapacity ??
 419 |     round2(run.latestSnapshot.units.filter((u) => !u.failed).reduce((acc, u) => acc + u.remainingCapacity, 0));
 420 |   const uncoveredList = params.uncoveredFrontIds ?? [];
 421 |   triggers.push({
 422 |     triggerId: "TRG-CONTAINMENT-GAP",
 423 |     title: "Containment Line-Production Deficit",
 424 |     severity: lineProdDeficitMPerHr >= 1200 ? "CRITICAL" : gapFired ? "WARNING" : "INFO",
 425 |     fired: gapFired,
 426 |     metricLabel: "Capacity vs required",
 427 |     metricValue: `${deployedLineProdMPerHr} / ${plan.requiredLineProdMPerHr} m/hr`,
 428 |     thresholdLabel: "Deficit > 0 m/hr",
 429 |     detail: isWindShiftMode
 430 |       ? gapFired
 431 |         ? `Fixed roster constraint: ${survivingCount} surviving unit(s) (${fleetCapRemaining} cap remaining) trail demand by ${lineProdDeficitMPerHr} m/hr${uncoveredList.length > 0 ? `; uncovered front(s): ${uncoveredList.join(", ")}` : ""}. No extra units permitted.`
 432 |         : `Surviving roster (${survivingCount} unit(s), ${fleetCapRemaining} cap remaining) covers ${suppressionEffectivenessPct}% of required production rate.`
 433 |       : gapFired
 434 |         ? `Current roster trails projected perimeter growth by ${lineProdDeficitMPerHr} m/hr (need ~${extraEnginesSuggested} additional Type 6 engine equivalents).`
 435 |         : `Deployed resources cover ${suppressionEffectivenessPct}% of required containment production rate.`,
 436 |     recommendedAction: isWindShiftMode
 437 |       ? gapFired
 438 |         ? `Reallocate surviving ${survivingCount} unit(s) across highest-priority fronts using existing ${fleetCapRemaining} remaining capacity; accept documented deficit on lower-priority flanks (do NOT inject new units).`
 439 |         : "Maintain adaptive multi-front allocation across surviving roster."
 440 |       : gapFired
 441 |         ? `Request ${extraEnginesSuggested} additional engine/dozer strike team(s) or commit mutual-aid reserves.`
 442 |         : "Maintain current suppression tempo.",
 443 |     actionType: "REALLOCATE_UNITS",
 444 |   });
 445 | 
 446 |   // Trigger 8: Multi-cluster split sector
 447 |   const multiFired = plan.fireClusters.length >= 2;
 448 |   triggers.push({
 449 |     triggerId: "TRG-MULTI-CLUSTER-SPLIT",
 450 |     title: "Multi-Front / Split-Sector Saturation",
 451 |     severity: plan.fireClusters.length >= 3 ? "WARNING" : multiFired ? "ADVISORY" : "INFO",
 452 |     fired: multiFired,
 453 |     metricLabel: "Active clusters",
 454 |     metricValue: `${plan.fireClusters.length} sector(s)`,
 455 |     thresholdLabel: "≥2 concurrent clusters",
 456 |     detail: multiFired
 457 |       ? `${plan.fireClusters.length} spatially separated burning clusters require separate Division Supervisors to prevent conflicting radio tasking.`
 458 |       : "Single contiguous fire perimeter active.",
 459 |     recommendedAction: multiFired
 460 |       ? "Split incident into Division Alpha / Division Bravo and balance aerial bucket drops across peak-FRP cluster."
 461 |       : "Maintain unified division command.",
 462 |     actionType: "REALLOCATE_UNITS",
 463 |   });
 464 | 
 465 |   // Composite Threat Score (0..100)
 466 |   const intensityScore = clamp((plan.peakIntensityKwM / 4000) * 30, 0, 30);
 467 |   const evacScore = evacCrit ? 25 : evacWarn ? 16 : threatenedAssets.length > 0 ? 7 : 0;
 468 |   const spotScore = clamp((maxSpotDistanceM / 1500) * 15, 0, 15);
 469 |   const fwiScore = clamp((fwiProxy / 60) * 15, 0, 15);
 470 |   const gapScore = clamp((lineProdDeficitMPerHr / 1800) * 15, 0, 15);
 471 |   const threatScore = Math.round(clamp(intensityScore + evacScore + spotScore + fwiScore + gapScore, 0, 100));
 472 |   const threatLevel: FireBehaviorAssessment["threatLevel"] =
 473 |     threatScore >= 80
 474 |       ? "EXTREME"
 475 |       : threatScore >= 60
 476 |         ? "SEVERE"
 477 |         : threatScore >= 40
 478 |           ? "HIGH"
 479 |           : threatScore >= 20
 480 |             ? "ELEVATED"
 481 |             : "LOW";
 482 | 
 483 |   const firedTriggers = triggers.filter((t) => t.fired);
 484 |   const criticalCount = firedTriggers.filter((t) => t.severity === "CRITICAL").length;
 485 |   const warningCount = firedTriggers.filter((t) => t.severity === "WARNING").length;
 486 |   const highestSeverity = firedTriggers.reduce<TriggerSeverity>(
 487 |     (max, t) => (severityRank(t.severity) > severityRank(max) ? t.severity : max),
 488 |     "INFO",
 489 |   );
 490 | 
 491 |   const recommendations: ProactiveRecommendation[] = [...firedTriggers]
 492 |     .sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
 493 |     .slice(0, 5)
 494 |     .map((t, idx) => ({
 495 |       priority: idx + 1,
 496 |       title: t.title,
 497 |       rationale: t.recommendedAction,
 498 |       actionType: t.actionType,
 499 |     }));
 500 | 
 501 |   return {
 502 |     evaluatedAt: new Date().toISOString(),
 503 |     runId: run.runId,
 504 |     tick: plan.tick,
 505 |     simulatedMinutes: plan.simulatedMinutes,
 506 |     policySnapshot: policy,
 507 |     behavior: {
 508 |       threatScore,
 509 |       threatLevel,
 510 |       crownFireRegime,
 511 |       maxSpotDistanceM,
 512 |       fwiProxy,
 513 |       fwiRating,
 514 |       ffmcProxy,
 515 |       buiProxy,
 516 |       suppressionEffectivenessPct,
 517 |       deployedLineProdMPerHr,
 518 |       lineProdDeficitMPerHr,
 519 |       extraEnginesSuggested,
 520 |       escalationTrend,
 521 |       areaGrowthRateHaPerHr,
 522 |       intensityTrendPct,
 523 |       weatherOutlook,
 524 |     },
 525 |     triggers,
 526 |     firedCount: firedTriggers.length,
 527 |     criticalCount,
 528 |     warningCount,
 529 |     highestSeverity,
 530 |     escalationRequired: criticalCount > 0 || threatScore >= policy.threatAlertThreshold,
 531 |     recommendations,
 532 |   };
 533 | }
 534 | 
```
