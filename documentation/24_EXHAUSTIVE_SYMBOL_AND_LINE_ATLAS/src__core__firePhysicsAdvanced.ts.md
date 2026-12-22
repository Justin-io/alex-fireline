# Line-by-Line Atlas: `src/core/firePhysicsAdvanced.ts`

- **File**: [`src/core/firePhysicsAdvanced.ts`](../../src/core/firePhysicsAdvanced.ts)
- **Total Lines**: `467`
- **Imports**: `2` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `15` · **Constants**: `3`



## Imports
- `L10–L19`: `import {   CELL_SIZE_M,   DatasetVersion,   FUEL_MODELS,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   SpottingEvent,   VegetationClass, } from "./`
- `L20–L20`: `import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L22–L27` | `export CROWN_STATE` | `export const CROWN_STATE = {` |
| `L43–L132` | `export ADVANCED_FUEL_PARAMS` | `export const ADVANCED_FUEL_PARAMS: Record<VegetationClass, AdvancedFuelMicroParams> = {` |
| `L140–L144` | `export DEFAULT_PHYSICS_OPTIONS` | `export const DEFAULT_PHYSICS_OPTIONS: Required<PhysicsOptions> = {` |

## Types, Interfaces & Enums
### export type `CrownStateCode` (`L29–L29`)
```ts
export type CrownStateCode = (typeof CROWN_STATE)[keyof typeof CROWN_STATE];
```

### export interface `AdvancedFuelMicroParams` (`L31–L41`)
- **Body (9 lines)**: `savRatioFtInv: number; // σ: surface-area-to-volume ratio (f`, `fuelBedDepthM: number; // δ: fuel bed depth (m)`, `packingRatio: number; // β: compactness ratio (dimensionless`, `canopyBaseHeightM: number; // CBH for Van Wagner (1977), 0 i`, `canopyBulkDensityKgM3: number; // CBD (kg/m^3)`, `canopyHeightM: number; // average top height (m)`, `foliarMoisturePct: number; // live foliar moisture content (`, `openWindReductionFactor: number; // midflame WAF when canopy`, `spottingPropensity: number; // 0..1 torching/firebrand lofti`

### export interface `PhysicsOptions` (`L134–L138`)
- **Body (3 lines)**: `enableCrownFire?: boolean;`, `enableSpotting?: boolean;`, `enableDynamicMoisture?: boolean;`

## Function, Class & Component Breakdown
### export function `computeVpdKpa` (`L147–L152`, 6 lines)
```ts
export function computeVpdKpa(temperatureC: number, relativeHumidityPct: number): number
```
- **Comment**: Tetens saturation vapor pressure (kPa) and Vapor Pressure Deficit (kPa).
- **Calls**: `clamp`, `exp`, `max`, `round3`

### export function `computeEquilibriumMoisture` (`L158–L170`, 13 lines)
```ts
export function computeEquilibriumMoisture(temperatureC: number, relativeHumidityPct: number): number
```
- **Comment**: Simard (1968) / NFDRS fine dead fuel Equilibrium Moisture Content (fraction 0.02..0.38). Converts ambient air temperature (°C) and relative humidity (%) to equilibrium moisture.
- **Calls**: `clamp`, `round3`

### export function `computeDynamicCellMoisture` (`L173–L182`, 10 lines)
```ts
export function computeDynamicCellMoisture(params:
```
- **Comment**: Dynamic fine-fuel moisture accounting for diurnal EMC, SW solar aspect, and rain soaking.
- **Calls**: *(none)*

### export function `computeEllipticalLengthToBreadth` (`L198–L202`, 5 lines)
```ts
export function computeEllipticalLengthToBreadth(midflameWindMps: number): number
```
- **Comment**: Anderson (1983) / Alexander (1985) fire perimeter ellipse length-to-breadth ratio.
- **Calls**: `clamp`, `exp`, `round2`

### export function `computeMidflameWindMps` (`L205–L215`, 11 lines)
```ts
export function computeMidflameWindMps(
  wind10mMps: number,
  veg: VegetationClass,
  canopyCoverPct: number,
): number
```
- **Comment**: Effective midflame wind speed (m/s) after canopy Wind Adjustment Factor (Albini & Baughman 1979).
- **Calls**: `clamp`, `max`

### export function `computeRothermelPhiFactors` (`L221–L225`, 5 lines)
```ts
export function computeRothermelPhiFactors(params:
```
- **Comment**: Rothermel (1972) wind (φ_W) and slope (φ_S) dimensionless coefficients, scaled to keep 64×64 cellular macro-ROS calibrated to real wildland spread speeds.
- **Calls**: *(none)*

### export function `computeFlameLengthFromIntensity` (`L253–L256`, 4 lines)
```ts
export function computeFlameLengthFromIntensity(intensityKwM: number): number
```
- **Comment**: Byram (1959) fireline intensity flame length L = 0.0775 * I^0.46 (m).
- **Calls**: `isFinite`, `pow`, `round2`

### export function `computeCriticalCrownIntensity` (`L259–L265`, 7 lines)
```ts
export function computeCriticalCrownIntensity(
  canopyBaseHeightM: number,
  foliarMoisturePct: number,
): number
```
- **Comment**: Van Wagner (1977) critical surface intensity I_0 (kW/m) for crown fire initiation.
- **Calls**: `pow`, `round2`

### export function `classifyCrownFireRegime` (`L271–L276`, 6 lines)
```ts
export function classifyCrownFireRegime(params:
```
- **Comment**: Classify Van Wagner (1977) crown fire regime: 0 = NONE, 1 = SURFACE, 2 = PASSIVE_TORCHING, 3 = ACTIVE_CROWN
- **Calls**: *(none)*

### export function `computeMaxSpottingDistanceM` (`L295–L300`, 6 lines)
```ts
export function computeMaxSpottingDistanceM(params:
```
- **Comment**: Albini (1979)-inspired maximum ember spotting distance (m) from torching/crowning flame.
- **Calls**: *(none)*

### export function `computeEmberIgnitionProb` (`L314–L319`, 6 lines)
```ts
export function computeEmberIgnitionProb(fineFuelMoisture: number, temperatureC: number): number
```
- **Comment**: Schroeder (1969) proxy probability that a landed glowing firebrand ignites fine fuel.
- **Calls**: `clamp`, `round3`

### export function `sampleSpottingEvents` (`L325–L340`, 16 lines)
```ts
export function sampleSpottingEvents(params:
```
- **Comment**: Deterministic downwind spotting sampler (uses caller's forkable Mulberry32 RNG). Returns newly ignited spot-fire candidates; never targets burned or non-burnable cells.
- **Calls**: *(none)*

### export function `computePlumeTopHeightM` (`L427–L432`, 6 lines)
```ts
export function computePlumeTopHeightM(params:
```
- **Comment**: Briggs (1969)-inspired buoyant smoke plume top rise height (m AGL) driven by total convective heat release (MW) and ambient crosswind speed (m/s).
- **Calls**: *(none)*

### export function `computeEllipticalAlignmentFactor` (`L443–L448`, 6 lines)
```ts
export function computeEllipticalAlignmentFactor(params:
```
- **Comment**: Combine Rothermel directional wind + slope vectors with Anderson elliptical projection.
- **Calls**: *(none)*

### export function `getFuelBedHeatContent` (`L464–L466`, 3 lines)
```ts
export function getFuelBedHeatContent(veg: VegetationClass): number
```
- **Comment**: Compute effective head-fire multiplier from a cell's live fuel model + canopy.
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Advanced Peer-Reviewed Wildfire Physics Kernels (pure & deterministic).
   2 | // Implements:
   3 | //   - Rothermel (1972) / Albini (1976) micro-fuelbed wind (φ_W) & slope (φ_S) coefficients
   4 | //   - Anderson (1983) / Alexander (1985) elliptical length-to-breadth ratio (L/B)
   5 | //   - Tetens Vapor Pressure Deficit (VPD) & Simard (1968) fine dead fuel equilibrium moisture (EMC)
   6 | //   - Van Wagner (1977) crown fire initiation & active crowning regime classification
   7 | //   - Albini (1979) / Schroeder (1969) deterministic windborne ember spotting
   8 | //   - Briggs-inspired buoyant plume top rise & Byram (1959) flame length / FRP
   9 | 
  10 | import {
  11 |   CELL_SIZE_M,
  12 |   DatasetVersion,
  13 |   FUEL_MODELS,
  14 |   GRID_HEIGHT,
  15 |   GRID_WIDTH,
  16 |   GridCoord,
  17 |   SpottingEvent,
  18 |   VegetationClass,
  19 | } from "./contracts";
  20 | import { cellIndex, clamp, inBounds, round2, round3 } from "./rng";
  21 | 
  22 | export const CROWN_STATE = {
  23 |   NONE: 0,
  24 |   SURFACE: 1,
  25 |   PASSIVE_TORCHING: 2,
  26 |   ACTIVE_CROWN: 3,
  27 | } as const;
  28 | 
  29 | export type CrownStateCode = (typeof CROWN_STATE)[keyof typeof CROWN_STATE];
  30 | 
  31 | export interface AdvancedFuelMicroParams {
  32 |   savRatioFtInv: number; // σ: surface-area-to-volume ratio (ft^-1)
  33 |   fuelBedDepthM: number; // δ: fuel bed depth (m)
  34 |   packingRatio: number; // β: compactness ratio (dimensionless)
  35 |   canopyBaseHeightM: number; // CBH for Van Wagner (1977), 0 if non-forested
  36 |   canopyBulkDensityKgM3: number; // CBD (kg/m^3)
  37 |   canopyHeightM: number; // average top height (m)
  38 |   foliarMoisturePct: number; // live foliar moisture content (%)
  39 |   openWindReductionFactor: number; // midflame WAF when canopy cover is minimal
  40 |   spottingPropensity: number; // 0..1 torching/firebrand lofting efficiency
  41 | }
  42 | 
  43 | export const ADVANCED_FUEL_PARAMS: Record<VegetationClass, AdvancedFuelMicroParams> = {
  44 |   [VegetationClass.WATER]: {
  45 |     savRatioFtInv: 0,
  46 |     fuelBedDepthM: 0,
  47 |     packingRatio: 0,
  48 |     canopyBaseHeightM: 0,
  49 |     canopyBulkDensityKgM3: 0,
  50 |     canopyHeightM: 0,
  51 |     foliarMoisturePct: 100,
  52 |     openWindReductionFactor: 0,
  53 |     spottingPropensity: 0,
  54 |   },
  55 |   [VegetationClass.ROCK_BARREN]: {
  56 |     savRatioFtInv: 0,
  57 |     fuelBedDepthM: 0,
  58 |     packingRatio: 0,
  59 |     canopyBaseHeightM: 0,
  60 |     canopyBulkDensityKgM3: 0,
  61 |     canopyHeightM: 0,
  62 |     foliarMoisturePct: 100,
  63 |     openWindReductionFactor: 0,
  64 |     spottingPropensity: 0,
  65 |   },
  66 |   [VegetationClass.URBAN_SETTLEMENT]: {
  67 |     savRatioFtInv: 0,
  68 |     fuelBedDepthM: 0,
  69 |     packingRatio: 0,
  70 |     canopyBaseHeightM: 0,
  71 |     canopyBulkDensityKgM3: 0,
  72 |     canopyHeightM: 4,
  73 |     foliarMoisturePct: 100,
  74 |     openWindReductionFactor: 0.3,
  75 |     spottingPropensity: 0,
  76 |   },
  77 |   [VegetationClass.SHORT_GRASS]: {
  78 |     savRatioFtInv: 3500, // Anderson Model 1
  79 |     fuelBedDepthM: 0.3,
  80 |     packingRatio: 0.0012,
  81 |     canopyBaseHeightM: 0,
  82 |     canopyBulkDensityKgM3: 0,
  83 |     canopyHeightM: 0.4,
  84 |     foliarMoisturePct: 80,
  85 |     openWindReductionFactor: 0.46,
  86 |     spottingPropensity: 0.14,
  87 |   },
  88 |   [VegetationClass.SHRUBLAND]: {
  89 |     savRatioFtInv: 2000, // Anderson Model 5/6
  90 |     fuelBedDepthM: 0.76,
  91 |     packingRatio: 0.0045,
  92 |     canopyBaseHeightM: 0.6,
  93 |     canopyBulkDensityKgM3: 0.04,
  94 |     canopyHeightM: 2.2,
  95 |     foliarMoisturePct: 95,
  96 |     openWindReductionFactor: 0.38,
  97 |     spottingPropensity: 0.36,
  98 |   },
  99 |   [VegetationClass.OPEN_WOODLAND]: {
 100 |     savRatioFtInv: 1850, // Anderson Model 8/9 litter + understory
 101 |     fuelBedDepthM: 0.24,
 102 |     packingRatio: 0.011,
 103 |     canopyBaseHeightM: 3.4,
 104 |     canopyBulkDensityKgM3: 0.09,
 105 |     canopyHeightM: 12.5,
 106 |     foliarMoisturePct: 105,
 107 |     openWindReductionFactor: 0.24,
 108 |     spottingPropensity: 0.62,
 109 |   },
 110 |   [VegetationClass.DENSE_FOREST]: {
 111 |     savRatioFtInv: 1750, // Anderson Model 10 heavy timber/conifer
 112 |     fuelBedDepthM: 0.35,
 113 |     packingRatio: 0.017,
 114 |     canopyBaseHeightM: 2.6,
 115 |     canopyBulkDensityKgM3: 0.16,
 116 |     canopyHeightM: 19.0,
 117 |     foliarMoisturePct: 96,
 118 |     openWindReductionFactor: 0.18,
 119 |     spottingPropensity: 0.88,
 120 |   },
 121 |   [VegetationClass.DRY_CHAPARRAL]: {
 122 |     savRatioFtInv: 1680, // Anderson Model 4 high-load chaparral
 123 |     fuelBedDepthM: 1.8,
 124 |     packingRatio: 0.009,
 125 |     canopyBaseHeightM: 0.8,
 126 |     canopyBulkDensityKgM3: 0.07,
 127 |     canopyHeightM: 3.1,
 128 |     foliarMoisturePct: 78,
 129 |     openWindReductionFactor: 0.34,
 130 |     spottingPropensity: 0.72,
 131 |   },
 132 | };
 133 | 
 134 | export interface PhysicsOptions {
 135 |   enableCrownFire?: boolean;
 136 |   enableSpotting?: boolean;
 137 |   enableDynamicMoisture?: boolean;
 138 | }
 139 | 
 140 | export const DEFAULT_PHYSICS_OPTIONS: Required<PhysicsOptions> = {
 141 |   enableCrownFire: true,
 142 |   enableSpotting: true,
 143 |   enableDynamicMoisture: true,
 144 | };
 145 | 
 146 | /** Tetens saturation vapor pressure (kPa) and Vapor Pressure Deficit (kPa). */
 147 | export function computeVpdKpa(temperatureC: number, relativeHumidityPct: number): number {
 148 |   const rh = clamp(relativeHumidityPct, 1, 100);
 149 |   const es = 0.61078 * Math.exp((17.27 * temperatureC) / (temperatureC + 237.3));
 150 |   const ea = es * (rh / 100);
 151 |   return round3(Math.max(0, es - ea));
 152 | }
 153 | 
 154 | /**
 155 |  * Simard (1968) / NFDRS fine dead fuel Equilibrium Moisture Content (fraction 0.02..0.38).
 156 |  * Converts ambient air temperature (°C) and relative humidity (%) to equilibrium moisture.
 157 |  */
 158 | export function computeEquilibriumMoisture(temperatureC: number, relativeHumidityPct: number): number {
 159 |   const rh = clamp(relativeHumidityPct, 1, 100);
 160 |   const tempF = (temperatureC * 9) / 5 + 32;
 161 |   let emcPct: number;
 162 |   if (rh < 10) {
 163 |     emcPct = 0.03229 + 0.281073 * rh - 0.000578 * rh * tempF;
 164 |   } else if (rh <= 50) {
 165 |     emcPct = 2.22749 + 0.160107 * rh - 0.01478 * tempF;
 166 |   } else {
 167 |     emcPct = 21.0606 + 0.005565 * rh * rh - 0.00035 * rh * tempF - 0.483199 * rh;
 168 |   }
 169 |   return round3(clamp(emcPct / 100, 0.025, 0.38));
 170 | }
 171 | 
 172 | /** Dynamic fine-fuel moisture accounting for diurnal EMC, SW solar aspect, and rain soaking. */
 173 | export function computeDynamicCellMoisture(params: {
 174 |   baseMoisture: number;
 175 |   moistureMultiplier: number;
 176 |   temperatureC: number;
 177 |   relativeHumidityPct: number;
 178 |   precipitationMmPerHr: number;
 179 |   aspectDeg: number;
 180 |   canopyCoverPct: number;
 181 |   simulatedMinutes: number;
 182 | }): number {
 183 |   const emc = computeEquilibriumMoisture(params.temperatureC, params.relativeHumidityPct);
 184 |   const solarExposure = (Math.cos(((params.aspectDeg - 215) * Math.PI) / 180) + 1) * 0.5;
 185 |   const canopyShade = clamp(params.canopyCoverPct / 100, 0, 1);
 186 |   // Diurnal curve peaks mid-afternoon (14:00 = +120m from noon baseline)
 187 |   const diurnalHeat = 0.5 + 0.5 * Math.sin(((params.simulatedMinutes + 180) / 720) * Math.PI);
 188 |   const solarDryOffset = (solarExposure * 0.035 + diurnalHeat * 0.018) * (1 - canopyShade * 0.65);
 189 | 
 190 |   const weighted = (params.baseMoisture * params.moistureMultiplier) * 0.62 + emc * 0.38 - solarDryOffset;
 191 |   const rainSoak = params.precipitationMmPerHr > 0
 192 |     ? params.precipitationMmPerHr * (0.042 * (1 - canopyShade * 0.25))
 193 |     : 0;
 194 |   return round3(clamp(weighted + rainSoak, 0.03, 0.98));
 195 | }
 196 | 
 197 | /** Anderson (1983) / Alexander (1985) fire perimeter ellipse length-to-breadth ratio. */
 198 | export function computeEllipticalLengthToBreadth(midflameWindMps: number): number {
 199 |   const u = clamp(midflameWindMps, 0, 28);
 200 |   const lb = 0.936 * Math.exp(0.2566 * u) + 0.461 * Math.exp(-0.1548 * u) - 0.397;
 201 |   return round2(clamp(lb, 1.0, 8.0));
 202 | }
 203 | 
 204 | /** Effective midflame wind speed (m/s) after canopy Wind Adjustment Factor (Albini & Baughman 1979). */
 205 | export function computeMidflameWindMps(
 206 |   wind10mMps: number,
 207 |   veg: VegetationClass,
 208 |   canopyCoverPct: number,
 209 | ): number {
 210 |   const p = ADVANCED_FUEL_PARAMS[veg];
 211 |   if (p.openWindReductionFactor <= 0) return 0;
 212 |   const cc = clamp(canopyCoverPct / 100, 0, 1);
 213 |   const waf = p.openWindReductionFactor * (1 - cc * 0.42) + 0.12 * cc;
 214 |   return Math.max(0.1, wind10mMps * clamp(waf, 0.12, 0.65));
 215 | }
 216 | 
 217 | /**
 218 |  * Rothermel (1972) wind (φ_W) and slope (φ_S) dimensionless coefficients,
 219 |  * scaled to keep 64×64 cellular macro-ROS calibrated to real wildland spread speeds.
 220 |  */
 221 | export function computeRothermelPhiFactors(params: {
 222 |   veg: VegetationClass;
 223 |   midflameWindMps: number;
 224 |   tanSlope: number;
 225 | }): { phiW: number; phiS: number; betaRatio: number } {
 226 |   const micro = ADVANCED_FUEL_PARAMS[params.veg];
 227 |   if (micro.savRatioFtInv <= 0 || micro.packingRatio <= 0) {
 228 |     return { phiW: 0, phiS: 0, betaRatio: 1 };
 229 |   }
 230 |   const sigma = micro.savRatioFtInv;
 231 |   const beta = micro.packingRatio;
 232 |   const betaOpt = 3.348 * Math.pow(sigma, -0.8189);
 233 |   const betaRatio = clamp(beta / Math.max(1e-5, betaOpt), 0.15, 6.0);
 234 | 
 235 |   // Rothermel constants (imperial equation converted from m/s to ft/min: 1 m/s = 196.85 ft/min)
 236 |   const C = 7.47 * Math.exp(-0.133 * Math.pow(sigma, 0.55));
 237 |   const B = 0.02526 * Math.pow(sigma, 0.54);
 238 |   const E = 0.715 * Math.exp(-0.000359 * sigma);
 239 | 
 240 |   const windFtMin = Math.max(0, params.midflameWindMps * 196.85);
 241 |   const rawPhiW = C * Math.pow(Math.max(1, windFtMin), B) * Math.pow(betaRatio, -E);
 242 |   // Calibrate into bounded cellular scale while preserving exact power-law curve
 243 |   const phiW = clamp(rawPhiW * 0.24, 0, 9.5);
 244 | 
 245 |   const slopePos = Math.max(0, params.tanSlope);
 246 |   const rawPhiS = 5.275 * Math.pow(beta, -0.3) * slopePos * slopePos;
 247 |   const phiS = clamp(rawPhiS * 0.32, 0, 6.5);
 248 | 
 249 |   return { phiW: round3(phiW), phiS: round3(phiS), betaRatio: round3(betaRatio) };
 250 | }
 251 | 
 252 | /** Byram (1959) fireline intensity flame length L = 0.0775 * I^0.46 (m). */
 253 | export function computeFlameLengthFromIntensity(intensityKwM: number): number {
 254 |   if (!Number.isFinite(intensityKwM) || intensityKwM <= 0) return 0;
 255 |   return round2(0.0775 * Math.pow(intensityKwM, 0.46));
 256 | }
 257 | 
 258 | /** Van Wagner (1977) critical surface intensity I_0 (kW/m) for crown fire initiation. */
 259 | export function computeCriticalCrownIntensity(
 260 |   canopyBaseHeightM: number,
 261 |   foliarMoisturePct: number,
 262 | ): number {
 263 |   if (canopyBaseHeightM <= 0) return Infinity;
 264 |   return round2(Math.pow(0.01 * canopyBaseHeightM * (460 + 25.9 * foliarMoisturePct), 1.5));
 265 | }
 266 | 
 267 | /**
 268 |  * Classify Van Wagner (1977) crown fire regime:
 269 |  *   0 = NONE, 1 = SURFACE, 2 = PASSIVE_TORCHING, 3 = ACTIVE_CROWN
 270 |  */
 271 | export function classifyCrownFireRegime(params: {
 272 |   veg: VegetationClass;
 273 |   surfaceIntensityKwM: number;
 274 |   effectiveRosMPerMin: number;
 275 |   canopyCoverPct: number;
 276 | }): CrownStateCode {
 277 |   if (params.surfaceIntensityKwM <= 1) return CROWN_STATE.NONE;
 278 |   const micro = ADVANCED_FUEL_PARAMS[params.veg];
 279 |   if (micro.canopyBaseHeightM <= 0 || micro.canopyBulkDensityKgM3 <= 0 || params.canopyCoverPct < 25) {
 280 |     return CROWN_STATE.SURFACE;
 281 |   }
 282 |   const i0 = computeCriticalCrownIntensity(micro.canopyBaseHeightM, micro.foliarMoisturePct);
 283 |   if (params.surfaceIntensityKwM < i0) {
 284 |     return CROWN_STATE.SURFACE;
 285 |   }
 286 |   // Critical active crowning spread rate R_ac = 3.0 / CBD (m/min)
 287 |   const rac = 3.0 / Math.max(0.01, micro.canopyBulkDensityKgM3);
 288 |   if (params.effectiveRosMPerMin >= rac && params.canopyCoverPct >= 45) {
 289 |     return CROWN_STATE.ACTIVE_CROWN;
 290 |   }
 291 |   return CROWN_STATE.PASSIVE_TORCHING;
 292 | }
 293 | 
 294 | /** Albini (1979)-inspired maximum ember spotting distance (m) from torching/crowning flame. */
 295 | export function computeMaxSpottingDistanceM(params: {
 296 |   flameLengthM: number;
 297 |   windSpeedMps: number;
 298 |   crownState: CrownStateCode;
 299 |   veg: VegetationClass;
 300 | }): number {
 301 |   if (params.windSpeedMps < 5.2 || params.flameLengthM < 1.2) return 0;
 302 |   const micro = ADVANCED_FUEL_PARAMS[params.veg];
 303 |   const crownBoost =
 304 |     params.crownState === CROWN_STATE.ACTIVE_CROWN
 305 |       ? 1.95
 306 |       : params.crownState === CROWN_STATE.PASSIVE_TORCHING
 307 |         ? 1.4
 308 |         : 0.72;
 309 |   const baseM = (params.windSpeedMps * 28 + params.flameLengthM * 68 + micro.canopyHeightM * 12) * crownBoost;
 310 |   return round2(clamp(baseM * Math.max(0.15, micro.spottingPropensity), 0, 1800));
 311 | }
 312 | 
 313 | /** Schroeder (1969) proxy probability that a landed glowing firebrand ignites fine fuel. */
 314 | export function computeEmberIgnitionProb(fineFuelMoisture: number, temperatureC: number): number {
 315 |   const fmPct = clamp(fineFuelMoisture * 100, 2, 45);
 316 |   const dryFactor = clamp(1 - (fmPct - 3) / 24, 0, 1);
 317 |   const tempFactor = clamp(0.65 + (temperatureC - 18) * 0.025, 0.45, 1.35);
 318 |   return round3(clamp(dryFactor * dryFactor * 0.85 * tempFactor, 0, 0.92));
 319 | }
 320 | 
 321 | /**
 322 |  * Deterministic downwind spotting sampler (uses caller's forkable Mulberry32 RNG).
 323 |  * Returns newly ignited spot-fire candidates; never targets burned or non-burnable cells.
 324 |  */
 325 | export function sampleSpottingEvents(params: {
 326 |   dataset: DatasetVersion;
 327 |   fireStates: Uint8Array;
 328 |   intensities: Float32Array;
 329 |   crownState: Uint8Array;
 330 |   fuelMoisture: Float32Array;
 331 |   windSpeedMps: number;
 332 |   windToDeg: number;
 333 |   temperatureC: number;
 334 |   tick: number;
 335 |   simulatedMinutes: number;
 336 |   burningCode: number;
 337 |   unburnedCode: number;
 338 |   rng: () => number;
 339 |   maxEventsPerTick?: number;
 340 | }): SpottingEvent[] {
 341 |   if (params.windSpeedMps < 5.5) return [];
 342 |   const cap = params.maxEventsPerTick ?? 3;
 343 |   const events: SpottingEvent[] = [];
 344 |   const usedTargets = new Set<number>();
 345 |   const windRad = (params.windToDeg * Math.PI) / 180;
 346 |   const baseDirR = -Math.cos(windRad); // North = -row
 347 |   const baseDirC = Math.sin(windRad); // East = +col
 348 | 
 349 |   const sources: number[] = [];
 350 |   for (let i = 0; i < params.fireStates.length; i++) {
 351 |     if (params.fireStates[i] !== params.burningCode) continue;
 352 |     const inten = params.intensities[i];
 353 |     const crown = params.crownState[i];
 354 |     if (crown >= CROWN_STATE.PASSIVE_TORCHING || inten >= 1400) {
 355 |       sources.push(i);
 356 |     }
 357 |   }
 358 |   if (sources.length === 0) return events;
 359 | 
 360 |   // Deterministic bounded sampling over highest-energy torching/crowning cells
 361 |   const stride = Math.max(1, Math.ceil(sources.length / 24));
 362 |   for (let k = 0; k < sources.length && events.length < cap; k += stride) {
 363 |     const srcIdx = sources[k];
 364 |     const sr = Math.floor(srcIdx / GRID_WIDTH);
 365 |     const sc = srcIdx % GRID_WIDTH;
 366 |     const veg = params.dataset.vegetation[srcIdx];
 367 |     const flameM = computeFlameLengthFromIntensity(params.intensities[srcIdx]);
 368 |     const crown = params.crownState[srcIdx] as CrownStateCode;
 369 |     const maxDistM = computeMaxSpottingDistanceM({
 370 |       flameLengthM: flameM,
 371 |       windSpeedMps: params.windSpeedMps,
 372 |       crownState: crown,
 373 |       veg,
 374 |     });
 375 |     if (maxDistM < 220) continue;
 376 | 
 377 |     // Controlled per-source lofting probability (rare & dramatic, never flooding the grid)
 378 |     const launchProb = clamp(
 379 |       (crown === CROWN_STATE.ACTIVE_CROWN ? 0.12 : crown === CROWN_STATE.PASSIVE_TORCHING ? 0.065 : 0.03) *
 380 |         clamp((params.windSpeedMps - 5) / 10, 0.2, 1.5),
 381 |       0.005,
 382 |       0.16,
 383 |     );
 384 |     if (params.rng() > launchProb) continue;
 385 | 
 386 |     // Parabolic landing distance skewed downwind with +/- 16° lateral ember dispersion
 387 |     const distFrac = 0.35 + Math.pow(params.rng(), 1.35) * 0.65;
 388 |     const distM = maxDistM * distFrac;
 389 |     const spreadAngle = ((params.rng() - 0.5) * 32 * Math.PI) / 180;
 390 |     const ca = Math.cos(spreadAngle);
 391 |     const sa = Math.sin(spreadAngle);
 392 |     const drUnit = baseDirR * ca - baseDirC * sa;
 393 |     const dcUnit = baseDirR * sa + baseDirC * ca;
 394 | 
 395 |     const tr = Math.round(sr + (drUnit * distM) / CELL_SIZE_M);
 396 |     const tc = Math.round(sc + (dcUnit * distM) / CELL_SIZE_M);
 397 |     if (!inBounds(tr, tc)) continue;
 398 |     const tgtIdx = cellIndex(tr, tc);
 399 |     if (usedTargets.has(tgtIdx)) continue;
 400 |     if (params.dataset.burnableMask[tgtIdx] !== 1) continue;
 401 |     if (params.fireStates[tgtIdx] !== params.unburnedCode) continue;
 402 | 
 403 |     const ignProb = computeEmberIgnitionProb(params.fuelMoisture[tgtIdx], params.temperatureC);
 404 |     if (params.rng() > ignProb) continue;
 405 | 
 406 |     usedTargets.add(tgtIdx);
 407 |     const actualDistM = Math.round(Math.hypot(tr - sr, tc - sc) * CELL_SIZE_M);
 408 |     if (actualDistM < 200) continue;
 409 | 
 410 |     events.push({
 411 |       tick: params.tick,
 412 |       simulatedMinutes: params.simulatedMinutes,
 413 |       from: { row: sr, col: sc } satisfies GridCoord,
 414 |       to: { row: tr, col: tc } satisfies GridCoord,
 415 |       distanceM: actualDistM,
 416 |       flameLengthM: flameM,
 417 |       windToDeg: Math.round(params.windToDeg),
 418 |     });
 419 |   }
 420 |   return events;
 421 | }
 422 | 
 423 | /**
 424 |  * Briggs (1969)-inspired buoyant smoke plume top rise height (m AGL)
 425 |  * driven by total convective heat release (MW) and ambient crosswind speed (m/s).
 426 |  */
 427 | export function computePlumeTopHeightM(params: {
 428 |   totalRadiativePowerMw: number;
 429 |   windSpeedMps: number;
 430 |   temperatureC: number;
 431 |   crownCellCount: number;
 432 | }): number {
 433 |   if (params.totalRadiativePowerMw <= 0.5) return 0;
 434 |   const fBuoy = params.totalRadiativePowerMw * 12.5;
 435 |   const u = Math.max(1.5, params.windSpeedMps);
 436 |   const stabilityFactor = clamp(0.82 + (params.temperatureC - 20) * 0.015, 0.72, 1.32);
 437 |   const crownLift = Math.min(900, params.crownCellCount * 38);
 438 |   const riseM = (22 * Math.pow(fBuoy, 0.42)) / Math.pow(u, 0.34) * stabilityFactor + crownLift;
 439 |   return Math.round(clamp(riseM, 60, 6200));
 440 | }
 441 | 
 442 | /** Combine Rothermel directional wind + slope vectors with Anderson elliptical projection. */
 443 | export function computeEllipticalAlignmentFactor(params: {
 444 |   dirDeg: number;
 445 |   windVectorDeg: number;
 446 |   lengthToBreadth: number;
 447 |   combinedMagnitude: number;
 448 | }): number {
 449 |   const deltaRad = ((params.dirDeg - params.windVectorDeg) * Math.PI) / 180;
 450 |   const cosD = Math.cos(deltaRad);
 451 |   const lb = Math.max(1.0, params.lengthToBreadth);
 452 |   const eccentricity = Math.sqrt(Math.max(0, 1 - 1 / (lb * lb)));
 453 |   // Polar ellipse equation with ignition focus at center-back
 454 |   const denom = Math.max(0.22, 1 - eccentricity * cosD);
 455 |   const ellipseGain = (1 - eccentricity) / denom;
 456 |   const directionalBlend =
 457 |     cosD >= 0
 458 |       ? 1 + params.combinedMagnitude * Math.pow(cosD, 1.2) * (0.65 + 0.35 * ellipseGain)
 459 |       : Math.max(0.22, 1 + 0.58 * cosD * (1 - 0.35 * clamp(params.combinedMagnitude / 5, 0, 1)));
 460 |   return clamp(directionalBlend, 0.22, 12.5);
 461 | }
 462 | 
 463 | /** Compute effective head-fire multiplier from a cell's live fuel model + canopy. */
 464 | export function getFuelBedHeatContent(veg: VegetationClass): number {
 465 |   return FUEL_MODELS[veg].heatContentKjPerKg;
 466 | }
 467 | 
```
