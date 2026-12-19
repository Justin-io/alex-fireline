// Advanced Peer-Reviewed Wildfire Physics Kernels (pure & deterministic).
// Implements:
//   - Rothermel (1972) / Albini (1976) micro-fuelbed wind (φ_W) & slope (φ_S) coefficients
//   - Anderson (1983) / Alexander (1985) elliptical length-to-breadth ratio (L/B)
//   - Tetens Vapor Pressure Deficit (VPD) & Simard (1968) fine dead fuel equilibrium moisture (EMC)
//   - Van Wagner (1977) crown fire initiation & active crowning regime classification
//   - Albini (1979) / Schroeder (1969) deterministic windborne ember spotting
//   - Briggs-inspired buoyant plume top rise & Byram (1959) flame length / FRP

import {
  CELL_SIZE_M,
  DatasetVersion,
  FUEL_MODELS,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  SpottingEvent,
  VegetationClass,
} from "./contracts";
import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";

export const CROWN_STATE = {
  NONE: 0,
  SURFACE: 1,
  PASSIVE_TORCHING: 2,
  ACTIVE_CROWN: 3,
} as const;

export type CrownStateCode = (typeof CROWN_STATE)[keyof typeof CROWN_STATE];

export interface AdvancedFuelMicroParams {
  savRatioFtInv: number; // σ: surface-area-to-volume ratio (ft^-1)
  fuelBedDepthM: number; // δ: fuel bed depth (m)
  packingRatio: number; // β: compactness ratio (dimensionless)
  canopyBaseHeightM: number; // CBH for Van Wagner (1977), 0 if non-forested
  canopyBulkDensityKgM3: number; // CBD (kg/m^3)
  canopyHeightM: number; // average top height (m)
  foliarMoisturePct: number; // live foliar moisture content (%)
  openWindReductionFactor: number; // midflame WAF when canopy cover is minimal
  spottingPropensity: number; // 0..1 torching/firebrand lofting efficiency
}

export const ADVANCED_FUEL_PARAMS: Record<VegetationClass, AdvancedFuelMicroParams> = {
  [VegetationClass.WATER]: {
    savRatioFtInv: 0,
    fuelBedDepthM: 0,
    packingRatio: 0,
    canopyBaseHeightM: 0,
    canopyBulkDensityKgM3: 0,
    canopyHeightM: 0,
    foliarMoisturePct: 100,
    openWindReductionFactor: 0,
    spottingPropensity: 0,
  },
  [VegetationClass.ROCK_BARREN]: {
    savRatioFtInv: 0,
    fuelBedDepthM: 0,
    packingRatio: 0,
    canopyBaseHeightM: 0,
    canopyBulkDensityKgM3: 0,
    canopyHeightM: 0,
    foliarMoisturePct: 100,
    openWindReductionFactor: 0,
    spottingPropensity: 0,
  },
  [VegetationClass.URBAN_SETTLEMENT]: {
    savRatioFtInv: 0,
    fuelBedDepthM: 0,
    packingRatio: 0,
    canopyBaseHeightM: 0,
    canopyBulkDensityKgM3: 0,
    canopyHeightM: 4,
    foliarMoisturePct: 100,
    openWindReductionFactor: 0.3,
    spottingPropensity: 0,
  },
  [VegetationClass.SHORT_GRASS]: {
    savRatioFtInv: 3500, // Anderson Model 1
    fuelBedDepthM: 0.3,
    packingRatio: 0.0012,
    canopyBaseHeightM: 0,
    canopyBulkDensityKgM3: 0,
    canopyHeightM: 0.4,
    foliarMoisturePct: 80,
    openWindReductionFactor: 0.46,
    spottingPropensity: 0.14,
  },
  [VegetationClass.SHRUBLAND]: {
    savRatioFtInv: 2000, // Anderson Model 5/6
    fuelBedDepthM: 0.76,
    packingRatio: 0.0045,
    canopyBaseHeightM: 0.6,
    canopyBulkDensityKgM3: 0.04,
    canopyHeightM: 2.2,
    foliarMoisturePct: 95,
    openWindReductionFactor: 0.38,
    spottingPropensity: 0.36,
  },
  [VegetationClass.OPEN_WOODLAND]: {
    savRatioFtInv: 1850, // Anderson Model 8/9 litter + understory
    fuelBedDepthM: 0.24,
    packingRatio: 0.011,
    canopyBaseHeightM: 3.4,
    canopyBulkDensityKgM3: 0.09,
    canopyHeightM: 12.5,
    foliarMoisturePct: 105,
    openWindReductionFactor: 0.24,
    spottingPropensity: 0.62,
  },
  [VegetationClass.DENSE_FOREST]: {
    savRatioFtInv: 1750, // Anderson Model 10 heavy timber/conifer
    fuelBedDepthM: 0.35,
    packingRatio: 0.017,
    canopyBaseHeightM: 2.6,
    canopyBulkDensityKgM3: 0.16,
    canopyHeightM: 19.0,
    foliarMoisturePct: 96,
    openWindReductionFactor: 0.18,
    spottingPropensity: 0.88,
  },
  [VegetationClass.DRY_CHAPARRAL]: {
    savRatioFtInv: 1680, // Anderson Model 4 high-load chaparral
    fuelBedDepthM: 1.8,
    packingRatio: 0.009,
    canopyBaseHeightM: 0.8,
    canopyBulkDensityKgM3: 0.07,
    canopyHeightM: 3.1,
    foliarMoisturePct: 78,
    openWindReductionFactor: 0.34,
    spottingPropensity: 0.72,
  },
};

export interface PhysicsOptions {
  enableCrownFire?: boolean;
  enableSpotting?: boolean;
  enableDynamicMoisture?: boolean;
}

export const DEFAULT_PHYSICS_OPTIONS: Required<PhysicsOptions> = {
  enableCrownFire: true,
  enableSpotting: true,
  enableDynamicMoisture: true,
};

/** Tetens saturation vapor pressure (kPa) and Vapor Pressure Deficit (kPa). */
export function computeVpdKpa(temperatureC: number, relativeHumidityPct: number): number {
  const rh = clamp(relativeHumidityPct, 1, 100);
  const es = 0.61078 * Math.exp((17.27 * temperatureC) / (temperatureC + 237.3));
  const ea = es * (rh / 100);
  return round3(Math.max(0, es - ea));
}

/**
 * Simard (1968) / NFDRS fine dead fuel Equilibrium Moisture Content (fraction 0.02..0.38).
 * Converts ambient air temperature (°C) and relative humidity (%) to equilibrium moisture.
 */
export function computeEquilibriumMoisture(temperatureC: number, relativeHumidityPct: number): number {
  const rh = clamp(relativeHumidityPct, 1, 100);
  const tempF = (temperatureC * 9) / 5 + 32;
  let emcPct: number;
  if (rh < 10) {
    emcPct = 0.03229 + 0.281073 * rh - 0.000578 * rh * tempF;
  } else if (rh <= 50) {
    emcPct = 2.22749 + 0.160107 * rh - 0.01478 * tempF;
  } else {
    emcPct = 21.0606 + 0.005565 * rh * rh - 0.00035 * rh * tempF - 0.483199 * rh;
  }
  return round3(clamp(emcPct / 100, 0.025, 0.38));
}

/** Dynamic fine-fuel moisture accounting for diurnal EMC, SW solar aspect, and rain soaking. */
export function computeDynamicCellMoisture(params: {
  baseMoisture: number;
  moistureMultiplier: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
  aspectDeg: number;
  canopyCoverPct: number;
  simulatedMinutes: number;
}): number {
  const emc = computeEquilibriumMoisture(params.temperatureC, params.relativeHumidityPct);
  const solarExposure = (Math.cos(((params.aspectDeg - 215) * Math.PI) / 180) + 1) * 0.5;
  const canopyShade = clamp(params.canopyCoverPct / 100, 0, 1);
  // Diurnal curve peaks mid-afternoon (14:00 = +120m from noon baseline)
  const diurnalHeat = 0.5 + 0.5 * Math.sin(((params.simulatedMinutes + 180) / 720) * Math.PI);
  const solarDryOffset = (solarExposure * 0.035 + diurnalHeat * 0.018) * (1 - canopyShade * 0.65);

  const weighted = (params.baseMoisture * params.moistureMultiplier) * 0.62 + emc * 0.38 - solarDryOffset;
  const rainSoak = params.precipitationMmPerHr > 0
    ? params.precipitationMmPerHr * (0.042 * (1 - canopyShade * 0.25))
    : 0;
  return round3(clamp(weighted + rainSoak, 0.03, 0.98));
}

/** Anderson (1983) / Alexander (1985) fire perimeter ellipse length-to-breadth ratio. */
export function computeEllipticalLengthToBreadth(midflameWindMps: number): number {
  const u = clamp(midflameWindMps, 0, 28);
  const lb = 0.936 * Math.exp(0.2566 * u) + 0.461 * Math.exp(-0.1548 * u) - 0.397;
  return round2(clamp(lb, 1.0, 8.0));
}

/** Effective midflame wind speed (m/s) after canopy Wind Adjustment Factor (Albini & Baughman 1979). */
export function computeMidflameWindMps(
  wind10mMps: number,
  veg: VegetationClass,
  canopyCoverPct: number,
): number {
  const p = ADVANCED_FUEL_PARAMS[veg];
  if (p.openWindReductionFactor <= 0) return 0;
  const cc = clamp(canopyCoverPct / 100, 0, 1);
  const waf = p.openWindReductionFactor * (1 - cc * 0.42) + 0.12 * cc;
  return Math.max(0.1, wind10mMps * clamp(waf, 0.12, 0.65));
}

/**
 * Rothermel (1972) wind (φ_W) and slope (φ_S) dimensionless coefficients,
 * scaled to keep 64×64 cellular macro-ROS calibrated to real wildland spread speeds.
 */
export function computeRothermelPhiFactors(params: {
  veg: VegetationClass;
  midflameWindMps: number;
  tanSlope: number;
}): { phiW: number; phiS: number; betaRatio: number } {
  const micro = ADVANCED_FUEL_PARAMS[params.veg];
  if (micro.savRatioFtInv <= 0 || micro.packingRatio <= 0) {
    return { phiW: 0, phiS: 0, betaRatio: 1 };
  }
  const sigma = micro.savRatioFtInv;
  const beta = micro.packingRatio;
  const betaOpt = 3.348 * Math.pow(sigma, -0.8189);
  const betaRatio = clamp(beta / Math.max(1e-5, betaOpt), 0.15, 6.0);

  // Rothermel constants (imperial equation converted from m/s to ft/min: 1 m/s = 196.85 ft/min)
  const C = 7.47 * Math.exp(-0.133 * Math.pow(sigma, 0.55));
  const B = 0.02526 * Math.pow(sigma, 0.54);
  const E = 0.715 * Math.exp(-0.000359 * sigma);

  const windFtMin = Math.max(0, params.midflameWindMps * 196.85);
  const rawPhiW = C * Math.pow(Math.max(1, windFtMin), B) * Math.pow(betaRatio, -E);
  // Calibrate into bounded cellular scale while preserving exact power-law curve
  const phiW = clamp(rawPhiW * 0.24, 0, 9.5);

  const slopePos = Math.max(0, params.tanSlope);
  const rawPhiS = 5.275 * Math.pow(beta, -0.3) * slopePos * slopePos;
  const phiS = clamp(rawPhiS * 0.32, 0, 6.5);

  return { phiW: round3(phiW), phiS: round3(phiS), betaRatio: round3(betaRatio) };
}

/** Byram (1959) fireline intensity flame length L = 0.0775 * I^0.46 (m). */
export function computeFlameLengthFromIntensity(intensityKwM: number): number {
  if (!Number.isFinite(intensityKwM) || intensityKwM <= 0) return 0;
  return round2(0.0775 * Math.pow(intensityKwM, 0.46));
}

/** Van Wagner (1977) critical surface intensity I_0 (kW/m) for crown fire initiation. */
export function computeCriticalCrownIntensity(
  canopyBaseHeightM: number,
  foliarMoisturePct: number,
): number {
  if (canopyBaseHeightM <= 0) return Infinity;
  return round2(Math.pow(0.01 * canopyBaseHeightM * (460 + 25.9 * foliarMoisturePct), 1.5));
}

/**
 * Classify Van Wagner (1977) crown fire regime:
 *   0 = NONE, 1 = SURFACE, 2 = PASSIVE_TORCHING, 3 = ACTIVE_CROWN
 */
export function classifyCrownFireRegime(params: {
  veg: VegetationClass;
  surfaceIntensityKwM: number;
  effectiveRosMPerMin: number;
  canopyCoverPct: number;
}): CrownStateCode {
  if (params.surfaceIntensityKwM <= 1) return CROWN_STATE.NONE;
  const micro = ADVANCED_FUEL_PARAMS[params.veg];
  if (micro.canopyBaseHeightM <= 0 || micro.canopyBulkDensityKgM3 <= 0 || params.canopyCoverPct < 25) {
    return CROWN_STATE.SURFACE;
  }
  const i0 = computeCriticalCrownIntensity(micro.canopyBaseHeightM, micro.foliarMoisturePct);
  if (params.surfaceIntensityKwM < i0) {
    return CROWN_STATE.SURFACE;
  }
  // Critical active crowning spread rate R_ac = 3.0 / CBD (m/min)
  const rac = 3.0 / Math.max(0.01, micro.canopyBulkDensityKgM3);
  if (params.effectiveRosMPerMin >= rac && params.canopyCoverPct >= 45) {
    return CROWN_STATE.ACTIVE_CROWN;
  }
  return CROWN_STATE.PASSIVE_TORCHING;
}

/** Albini (1979)-inspired maximum ember spotting distance (m) from torching/crowning flame. */
export function computeMaxSpottingDistanceM(params: {
  flameLengthM: number;
  windSpeedMps: number;
  crownState: CrownStateCode;
  veg: VegetationClass;
}): number {
  if (params.windSpeedMps < 5.2 || params.flameLengthM < 1.2) return 0;
  const micro = ADVANCED_FUEL_PARAMS[params.veg];
  const crownBoost =
    params.crownState === CROWN_STATE.ACTIVE_CROWN
      ? 1.95
      : params.crownState === CROWN_STATE.PASSIVE_TORCHING
        ? 1.4
        : 0.72;
  const baseM = (params.windSpeedMps * 28 + params.flameLengthM * 68 + micro.canopyHeightM * 12) * crownBoost;
  return round2(clamp(baseM * Math.max(0.15, micro.spottingPropensity), 0, 1800));
}

/** Schroeder (1969) proxy probability that a landed glowing firebrand ignites fine fuel. */
export function computeEmberIgnitionProb(fineFuelMoisture: number, temperatureC: number): number {
  const fmPct = clamp(fineFuelMoisture * 100, 2, 45);
  const dryFactor = clamp(1 - (fmPct - 3) / 24, 0, 1);
  const tempFactor = clamp(0.65 + (temperatureC - 18) * 0.025, 0.45, 1.35);
  return round3(clamp(dryFactor * dryFactor * 0.85 * tempFactor, 0, 0.92));
}

/**
 * Deterministic downwind spotting sampler (uses caller's forkable Mulberry32 RNG).
 * Returns newly ignited spot-fire candidates; never targets burned or non-burnable cells.
 */
export function sampleSpottingEvents(params: {
  dataset: DatasetVersion;
  fireStates: Uint8Array;
  intensities: Float32Array;
  crownState: Uint8Array;
  fuelMoisture: Float32Array;
  windSpeedMps: number;
  windToDeg: number;
  temperatureC: number;
  tick: number;
  simulatedMinutes: number;
  burningCode: number;
  unburnedCode: number;
  rng: () => number;
  maxEventsPerTick?: number;
}): SpottingEvent[] {
  if (params.windSpeedMps < 5.5) return [];
  const cap = params.maxEventsPerTick ?? 3;
  const events: SpottingEvent[] = [];
  const usedTargets = new Set<number>();
  const windRad = (params.windToDeg * Math.PI) / 180;
  const baseDirR = -Math.cos(windRad); // North = -row
  const baseDirC = Math.sin(windRad); // East = +col

  const sources: number[] = [];
  for (let i = 0; i < params.fireStates.length; i++) {
    if (params.fireStates[i] !== params.burningCode) continue;
    const inten = params.intensities[i];
    const crown = params.crownState[i];
    if (crown >= CROWN_STATE.PASSIVE_TORCHING || inten >= 1400) {
      sources.push(i);
    }
  }
  if (sources.length === 0) return events;

  // Deterministic bounded sampling over highest-energy torching/crowning cells
  const stride = Math.max(1, Math.ceil(sources.length / 24));
  for (let k = 0; k < sources.length && events.length < cap; k += stride) {
    const srcIdx = sources[k];
    const sr = Math.floor(srcIdx / GRID_WIDTH);
    const sc = srcIdx % GRID_WIDTH;
    const veg = params.dataset.vegetation[srcIdx];
    const flameM = computeFlameLengthFromIntensity(params.intensities[srcIdx]);
    const crown = params.crownState[srcIdx] as CrownStateCode;
    const maxDistM = computeMaxSpottingDistanceM({
      flameLengthM: flameM,
      windSpeedMps: params.windSpeedMps,
      crownState: crown,
      veg,
    });
    if (maxDistM < 220) continue;

    // Controlled per-source lofting probability (rare & dramatic, never flooding the grid)
    const launchProb = clamp(
      (crown === CROWN_STATE.ACTIVE_CROWN ? 0.12 : crown === CROWN_STATE.PASSIVE_TORCHING ? 0.065 : 0.03) *
        clamp((params.windSpeedMps - 5) / 10, 0.2, 1.5),
      0.005,
      0.16,
    );
    if (params.rng() > launchProb) continue;

    // Parabolic landing distance skewed downwind with +/- 16° lateral ember dispersion
    const distFrac = 0.35 + Math.pow(params.rng(), 1.35) * 0.65;
    const distM = maxDistM * distFrac;
    const spreadAngle = ((params.rng() - 0.5) * 32 * Math.PI) / 180;
    const ca = Math.cos(spreadAngle);
    const sa = Math.sin(spreadAngle);
    const drUnit = baseDirR * ca - baseDirC * sa;
    const dcUnit = baseDirR * sa + baseDirC * ca;

    const tr = Math.round(sr + (drUnit * distM) / CELL_SIZE_M);
    const tc = Math.round(sc + (dcUnit * distM) / CELL_SIZE_M);
    if (!inBounds(tr, tc)) continue;
    const tgtIdx = cellIndex(tr, tc);
    if (usedTargets.has(tgtIdx)) continue;
    if (params.dataset.burnableMask[tgtIdx] !== 1) continue;
    if (params.fireStates[tgtIdx] !== params.unburnedCode) continue;

    const ignProb = computeEmberIgnitionProb(params.fuelMoisture[tgtIdx], params.temperatureC);
    if (params.rng() > ignProb) continue;

    usedTargets.add(tgtIdx);
    const actualDistM = Math.round(Math.hypot(tr - sr, tc - sc) * CELL_SIZE_M);
    if (actualDistM < 200) continue;

    events.push({
      tick: params.tick,
      simulatedMinutes: params.simulatedMinutes,
      from: { row: sr, col: sc } satisfies GridCoord,
      to: { row: tr, col: tc } satisfies GridCoord,
      distanceM: actualDistM,
      flameLengthM: flameM,
      windToDeg: Math.round(params.windToDeg),
    });
  }
  return events;
}

/**
 * Briggs (1969)-inspired buoyant smoke plume top rise height (m AGL)
 * driven by total convective heat release (MW) and ambient crosswind speed (m/s).
 */
export function computePlumeTopHeightM(params: {
  totalRadiativePowerMw: number;
  windSpeedMps: number;
  temperatureC: number;
  crownCellCount: number;
}): number {
  if (params.totalRadiativePowerMw <= 0.5) return 0;
  const fBuoy = params.totalRadiativePowerMw * 12.5;
  const u = Math.max(1.5, params.windSpeedMps);
  const stabilityFactor = clamp(0.82 + (params.temperatureC - 20) * 0.015, 0.72, 1.32);
  const crownLift = Math.min(900, params.crownCellCount * 38);
  const riseM = (22 * Math.pow(fBuoy, 0.42)) / Math.pow(u, 0.34) * stabilityFactor + crownLift;
  return Math.round(clamp(riseM, 60, 6200));
}

/** Combine Rothermel directional wind + slope vectors with Anderson elliptical projection. */
export function computeEllipticalAlignmentFactor(params: {
  dirDeg: number;
  windVectorDeg: number;
  lengthToBreadth: number;
  combinedMagnitude: number;
}): number {
  const deltaRad = ((params.dirDeg - params.windVectorDeg) * Math.PI) / 180;
  const cosD = Math.cos(deltaRad);
  const lb = Math.max(1.0, params.lengthToBreadth);
  const eccentricity = Math.sqrt(Math.max(0, 1 - 1 / (lb * lb)));
  // Polar ellipse equation with ignition focus at center-back
  const denom = Math.max(0.22, 1 - eccentricity * cosD);
  const ellipseGain = (1 - eccentricity) / denom;
  const directionalBlend =
    cosD >= 0
      ? 1 + params.combinedMagnitude * Math.pow(cosD, 1.2) * (0.65 + 0.35 * ellipseGain)
      : Math.max(0.22, 1 + 0.58 * cosD * (1 - 0.35 * clamp(params.combinedMagnitude / 5, 0, 1)));
  return clamp(directionalBlend, 0.22, 12.5);
}

/** Compute effective head-fire multiplier from a cell's live fuel model + canopy. */
export function getFuelBedHeatContent(veg: VegetationClass): number {
  return FUEL_MODELS[veg].heatContentKjPerKg;
}
