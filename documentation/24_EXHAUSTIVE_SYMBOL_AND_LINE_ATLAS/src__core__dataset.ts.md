# Line-by-Line Atlas: `src/core/dataset.ts`

- **File**: [`src/core/dataset.ts`](../../src/core/dataset.ts)
- **Total Lines**: `403`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `6` · **Constants**: `0`



## Imports
- `L5–L16`: `import {   CELL_SIZE_M,   DatasetReadinessReport,   DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   LayerProvenance,   ReadinessStatus,   TOTAL_CE`
- `L17–L17`: `import { cellIndex, clamp, createSeededRng, deterministicHash, round2 } from "./rng";`

## Types, Interfaces & Enums
### export interface `DatasetInspectResult` (`L281–L291`)
- **Comment**: Inspect an uploaded JSON/CSV grid or metadata payload without blindly trusting it.
- **Body (9 lines)**: `fileName: string;`, `format: "JSON" \| "GEOJSON" \| "CSV" \| "UNKNOWN";`, `rowCount: number;`, `detectedFields: string[];`, `crsDetected: string \| null;`, `duplicateRows: number;`, `missingValues: number;`, `readinessEstimate: ReadinessStatus;`, `notes: string[];`

## Function, Class & Component Breakdown
### export function `deriveSlopeAndAspect` (`L21–L26`, 6 lines)
```ts
export function deriveSlopeAndAspect(
  elevation: number[],
  width = GRID_WIDTH,
  height = GRID_HEIGHT,
  cellSizeM = CELL_SIZE_M,
): { slopeDeg: number[]; aspectDeg: number[] }
```
- **Comment**: Compute slope (degrees) and aspect (degrees clockwise from North, -1/0 for flat) using Horn's 3x3 finite-difference method on projected 100 m cell spacing.
- **Calls**: *(none)*

### export function `buildLayerStats` (`L65–L116`, 52 lines)
```ts
export function buildLayerStats(
  layerName: string,
  values: number[],
  source: string,
  sourceClass: LayerProvenance["sourceClass"],
  method: string,
  units: string,
  sourceTime: string,
  confidence: number,
  validMin: number,
```
- **Calls**: `deterministicHash`, `isFinite`, `isNaN`, `join`, `round2`, `slice`

### export function `evaluateDatasetReadiness` (`L118–L226`, 109 lines)
```ts
export function evaluateDatasetReadiness(
  dataset: Omit<DatasetVersion, "readiness">,
): DatasetReadinessReport
```
- **Calls**: `CRS`, `Date`, `buildLayerStats`, `cells`, `includes`, `push`, `toISOString`

### export function `computeVpdKpa` (`L228–L233`, 6 lines)
```ts
export function computeVpdKpa(tempC: number, rhPct: number): number
```
- **Calls**: `clamp`, `exp`, `max`, `pressure`, `round2`

### export function `buildWeatherSeries` (`L235–L278`, 44 lines)
```ts
export function buildWeatherSeries(
  weather: WeatherProfile,
  totalTicks = 18,
  seed = 41027,
): WeatherObservation[]
```
- **Calls**: `clamp`, `computeVpdKpa`, `createSeededRng`, `max`, `push`, `rng`, `round`, `round2`, `sin`

### export function `inspectRawDatasetText` (`L293–L402`, 110 lines)
```ts
export function inspectRawDatasetText(fileName: string, content: string): DatasetInspectResult
```
- **Calls**: `add`, `assumed`, `cells`, `endsWith`, `feature`, `filter`, `has`, `includes`, `isArray`, `keys`, `map`, `parse`, `present`, `push`, `some`, `split`, `toLowerCase`, `trim`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // FIRELINE Data Intelligence Engine
   2 | // Validates CRS, 64x64 alignment, missingness, units, derived Horn slope/aspect,
   3 | // readiness gating (READY / DEGRADED / BLOCKED) for observed/uploaded datasets.
   4 | 
   5 | import {
   6 |   CELL_SIZE_M,
   7 |   DatasetReadinessReport,
   8 |   DatasetVersion,
   9 |   GRID_HEIGHT,
  10 |   GRID_WIDTH,
  11 |   LayerProvenance,
  12 |   ReadinessStatus,
  13 |   TOTAL_CELLS,
  14 |   WeatherObservation,
  15 |   WeatherProfile,
  16 | } from "./contracts";
  17 | import { cellIndex, clamp, createSeededRng, deterministicHash, round2 } from "./rng";
  18 | 
  19 | // Compute slope (degrees) and aspect (degrees clockwise from North, -1/0 for flat)
  20 | // using Horn's 3x3 finite-difference method on projected 100 m cell spacing.
  21 | export function deriveSlopeAndAspect(
  22 |   elevation: number[],
  23 |   width = GRID_WIDTH,
  24 |   height = GRID_HEIGHT,
  25 |   cellSizeM = CELL_SIZE_M,
  26 | ): { slopeDeg: number[]; aspectDeg: number[] } {
  27 |   const slopeDeg = new Array<number>(width * height).fill(0);
  28 |   const aspectDeg = new Array<number>(width * height).fill(0);
  29 | 
  30 |   const sample = (r: number, c: number) => {
  31 |     const rr = clamp(r, 0, height - 1);
  32 |     const cc = clamp(c, 0, width - 1);
  33 |     return elevation[cellIndex(rr, cc, width)];
  34 |   };
  35 | 
  36 |   for (let r = 0; r < height; r++) {
  37 |     for (let c = 0; c < width; c++) {
  38 |       const a = sample(r - 1, c - 1);
  39 |       const b = sample(r - 1, c);
  40 |       const cc = sample(r - 1, c + 1);
  41 |       const d = sample(r, c - 1);
  42 |       const f = sample(r, c + 1);
  43 |       const g = sample(r + 1, c - 1);
  44 |       const h = sample(r + 1, c);
  45 |       const i = sample(r + 1, c + 1);
  46 | 
  47 |       const dzdx = (cc + 2 * f + i - (a + 2 * d + g)) / (8 * cellSizeM);
  48 |       const dzdy = (g + 2 * h + i - (a + 2 * b + cc)) / (8 * cellSizeM);
  49 |       const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
  50 |       slopeDeg[cellIndex(r, c, width)] = round2((slopeRad * 180) / Math.PI);
  51 | 
  52 |       // Aspect: compass bearing of downslope direction (North = 0, East = 90)
  53 |       if (Math.abs(dzdx) < 1e-6 && Math.abs(dzdy) < 1e-6) {
  54 |         aspectDeg[cellIndex(r, c, width)] = 0;
  55 |       } else {
  56 |         let deg = (Math.atan2(dzdx, dzdy) * 180) / Math.PI;
  57 |         if (deg < 0) deg += 360;
  58 |         aspectDeg[cellIndex(r, c, width)] = round2(deg);
  59 |       }
  60 |     }
  61 |   }
  62 |   return { slopeDeg, aspectDeg };
  63 | }
  64 | 
  65 | export function buildLayerStats(
  66 |   layerName: string,
  67 |   values: number[],
  68 |   source: string,
  69 |   sourceClass: LayerProvenance["sourceClass"],
  70 |   method: string,
  71 |   units: string,
  72 |   sourceTime: string,
  73 |   confidence: number,
  74 |   validMin: number,
  75 |   validMax: number,
  76 | ): LayerProvenance {
  77 |   let missingCount = 0;
  78 |   let invalidCount = 0;
  79 |   let minVal = Infinity;
  80 |   let maxVal = -Infinity;
  81 | 
  82 |   for (let i = 0; i < values.length; i++) {
  83 |     const v = values[i];
  84 |     if (v === null || v === undefined || Number.isNaN(v)) {
  85 |       missingCount++;
  86 |       continue;
  87 |     }
  88 |     if (!Number.isFinite(v) || v < validMin || v > validMax) {
  89 |       invalidCount++;
  90 |     }
  91 |     if (v < minVal) minVal = v;
  92 |     if (v > maxVal) maxVal = v;
  93 |   }
  94 | 
  95 |   if (minVal === Infinity) {
  96 |     minVal = 0;
  97 |     maxVal = 0;
  98 |   }
  99 | 
 100 |   return {
 101 |     layerName,
 102 |     source,
 103 |     sourceClass,
 104 |     sourceTime,
 105 |     method,
 106 |     units,
 107 |     missingCount,
 108 |     invalidCount,
 109 |     minVal: round2(minVal),
 110 |     maxVal: round2(maxVal),
 111 |     confidence,
 112 |     checksum: deterministicHash(
 113 |       `${layerName}:${values.length}:${values.slice(0, 64).join(",")}:${minVal}:${maxVal}`,
 114 |     ),
 115 |   };
 116 | }
 117 | 
 118 | export function evaluateDatasetReadiness(
 119 |   dataset: Omit<DatasetVersion, "readiness">,
 120 | ): DatasetReadinessReport {
 121 |   const checkedAt = new Date().toISOString();
 122 |   const warnings: string[] = [];
 123 |   const blockers: string[] = [];
 124 |   const missingLayers: string[] = [];
 125 | 
 126 |   const requiredLayers: Array<{ name: string; arr: number[] | undefined; min: number; max: number; units: string; method: string }> = [
 127 |     { name: "elevation", arr: dataset.elevation, min: -500, max: 9000, units: "m", method: "Bilinear / DEM raster" },
 128 |     { name: "slopeDeg", arr: dataset.slopeDeg, min: 0, max: 90, units: "deg", method: "Horn 3x3 finite difference" },
 129 |     { name: "aspectDeg", arr: dataset.aspectDeg, min: 0, max: 360, units: "deg", method: "Horn 3x3 downslope bearing" },
 130 |     { name: "vegetation", arr: dataset.vegetation, min: 0, max: 7, units: "class_id", method: "Nearest-neighbour categorical" },
 131 |     { name: "fuelLoad", arr: dataset.fuelLoad, min: 0, max: 20, units: "kg/m²", method: "Fuel-bed class lookup" },
 132 |     { name: "fuelMoisture", arr: dataset.fuelMoisture, min: 0, max: 1, units: "fraction", method: "Continuous spatial interpolation" },
 133 |     { name: "burnableMask", arr: dataset.burnableMask, min: 0, max: 1, units: "bool", method: "Derived from fuel class" },
 134 |   ];
 135 | 
 136 |   if (dataset.canopyCoverPct) {
 137 |     requiredLayers.push({ name: "canopyCoverPct", arr: dataset.canopyCoverPct, min: 0, max: 100, units: "%", method: "Sentinel-2 NDVI / LiDAR canopy closure proxy" });
 138 |   }
 139 |   if (dataset.deadFuelMoisture1h) {
 140 |     requiredLayers.push({ name: "deadFuelMoisture1h", arr: dataset.deadFuelMoisture1h, min: 0, max: 1, units: "fraction", method: "NFDRS 1-hr fine dead fuel equilibrium" });
 141 |   }
 142 |   if (dataset.soilMoisturePct) {
 143 |     requiredLayers.push({ name: "soilMoisturePct", arr: dataset.soilMoisturePct, min: 0, max: 100, units: "%", method: "SMAP / topographic wetness index proxy" });
 144 |   }
 145 |   if (dataset.roadClass) {
 146 |     requiredLayers.push({ name: "roadClass", arr: dataset.roadClass, min: 0, max: 3, units: "tier", method: "OSM highway / forestry fire-road classification" });
 147 |   }
 148 | 
 149 |   const layerStats: LayerProvenance[] = [];
 150 |   let spatialIntegrityValid = true;
 151 | 
 152 |   if (
 153 |     dataset.gridSpec.width !== GRID_WIDTH ||
 154 |     dataset.gridSpec.height !== GRID_HEIGHT ||
 155 |     dataset.gridSpec.cellSizeM !== CELL_SIZE_M
 156 |   ) {
 157 |     spatialIntegrityValid = false;
 158 |     blockers.push(
 159 |       `Grid specification mismatch: expected ${GRID_WIDTH}×${GRID_HEIGHT} at ${CELL_SIZE_M} m, got ${dataset.gridSpec.width}×${dataset.gridSpec.height} at ${dataset.gridSpec.cellSizeM} m.`,
 160 |     );
 161 |   }
 162 | 
 163 |   if (!dataset.gridSpec.crs || dataset.gridSpec.crs.includes("4326")) {
 164 |     spatialIntegrityValid = false;
 165 |     blockers.push("Projected metric CRS required; geographic degree CRS (e.g. EPSG:4326) is rejected for metric spread math.");
 166 |   }
 167 | 
 168 |   for (const layer of requiredLayers) {
 169 |     if (!layer.arr || layer.arr.length === 0) {
 170 |       missingLayers.push(layer.name);
 171 |       blockers.push(`Mandatory layer '${layer.name}' is missing.`);
 172 |       continue;
 173 |     }
 174 |     if (layer.arr.length !== TOTAL_CELLS) {
 175 |       spatialIntegrityValid = false;
 176 |       blockers.push(`Layer '${layer.name}' cell count mismatch: expected ${TOTAL_CELLS}, got ${layer.arr.length}.`);
 177 |     }
 178 |     const srcClass: LayerProvenance["sourceClass"] =
 179 |       dataset.sourceClass === "LIVE_INGESTED" ? "LIVE_INGESTED" : "UPLOADED";
 180 |     const stat = buildLayerStats(
 181 |       layer.name,
 182 |       layer.arr,
 183 |       dataset.name,
 184 |       srcClass,
 185 |       layer.method,
 186 |       layer.units,
 187 |       dataset.createdAt,
 188 |       dataset.sourceClass === "LIVE_INGESTED" ? 0.94 : 0.9,
 189 |       layer.min,
 190 |       layer.max,
 191 |     );
 192 |     layerStats.push(stat);
 193 | 
 194 |     if (stat.missingCount > 0) {
 195 |       if (stat.missingCount > TOTAL_CELLS * 0.1) {
 196 |         blockers.push(`Layer '${layer.name}' has ${stat.missingCount} missing cells (>10% threshold).`);
 197 |       } else {
 198 |         warnings.push(`Layer '${layer.name}' has ${stat.missingCount} missing cells (within degraded tolerance).`);
 199 |       }
 200 |     }
 201 |     if (stat.invalidCount > 0) {
 202 |       warnings.push(`Layer '${layer.name}' has ${stat.invalidCount} out-of-range values.`);
 203 |     }
 204 |   }
 205 | 
 206 |   const mandatoryLayersPresent = missingLayers.length === 0;
 207 |   let status: ReadinessStatus = "READY";
 208 |   if (blockers.length > 0) {
 209 |     status = "BLOCKED";
 210 |   } else if (warnings.length > 0) {
 211 |     status = "DEGRADED";
 212 |   }
 213 | 
 214 |   return {
 215 |     status,
 216 |     checkedAt,
 217 |     mandatoryLayersPresent,
 218 |     spatialIntegrityValid,
 219 |     temporalIntegrityValid: true,
 220 |     offlineReady: true,
 221 |     missingLayers,
 222 |     warnings,
 223 |     blockers,
 224 |     layerStats,
 225 |   };
 226 | }
 227 | 
 228 | export function computeVpdKpa(tempC: number, rhPct: number): number {
 229 |   // Tetens equation for saturation vapor pressure (kPa)
 230 |   const svp = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
 231 |   const avp = svp * (clamp(rhPct, 1, 100) / 100);
 232 |   return round2(Math.max(0.05, svp - avp));
 233 | }
 234 | 
 235 | export function buildWeatherSeries(
 236 |   weather: WeatherProfile,
 237 |   totalTicks = 18,
 238 |   seed = 41027,
 239 | ): WeatherObservation[] {
 240 |   const rng = createSeededRng(seed + 77);
 241 |   const series: WeatherObservation[] = [];
 242 |   for (let t = 0; t <= totalTicks; t++) {
 243 |     const mins = t * 10;
 244 |     const hr = mins / 60;
 245 |     // Realistic afternoon thermal curve peaking around T+60..90m then easing slightly
 246 |     const thermalWave = Math.sin(((hr + 0.4) / 4.2) * Math.PI);
 247 |     const windWave = 1 + Math.sin(hr * 1.15) * 0.14 + (rng() - 0.5) * 0.1;
 248 |     const windSpeedMps = round2(Math.max(1.2, weather.windSpeedMps * windWave));
 249 |     const gustFactor = 1.28 + (weather.relativeHumidityPct < 20 ? 0.18 : 0.08) + rng() * 0.12;
 250 |     const windGustMps = round2(windSpeedMps * gustFactor);
 251 |     const windFromDeg = Math.round(((weather.windFromDeg + weather.windShiftPerHourDeg * hr + (rng() - 0.5) * 5) % 360 + 360) % 360);
 252 |     const temperatureC = round2(weather.temperatureC + (thermalWave - 0.55) * 2.8);
 253 |     const relativeHumidityPct = Math.round(clamp(weather.relativeHumidityPct - (thermalWave - 0.55) * 5.2, 6, 98));
 254 |     const vpdKpa = computeVpdKpa(temperatureC, relativeHumidityPct);
 255 |     const hainesIndex = clamp(
 256 |       Math.round(
 257 |         2 +
 258 |           (vpdKpa > 4.2 ? 3 : vpdKpa > 2.8 ? 2 : vpdKpa > 1.6 ? 1 : 0) +
 259 |           (windSpeedMps > 13 ? 1 : 0),
 260 |       ),
 261 |       2,
 262 |       6,
 263 |     );
 264 |     series.push({
 265 |       tick: t,
 266 |       simulatedMinutes: mins,
 267 |       windSpeedMps,
 268 |       windGustMps,
 269 |       windFromDeg,
 270 |       temperatureC,
 271 |       relativeHumidityPct,
 272 |       vpdKpa,
 273 |       hainesIndex,
 274 |       precipitationMmPerHr: weather.precipitationMmPerHr,
 275 |     });
 276 |   }
 277 |   return series;
 278 | }
 279 | 
 280 | // Inspect an uploaded JSON/CSV grid or metadata payload without blindly trusting it.
 281 | export interface DatasetInspectResult {
 282 |   fileName: string;
 283 |   format: "JSON" | "GEOJSON" | "CSV" | "UNKNOWN";
 284 |   rowCount: number;
 285 |   detectedFields: string[];
 286 |   crsDetected: string | null;
 287 |   duplicateRows: number;
 288 |   missingValues: number;
 289 |   readinessEstimate: ReadinessStatus;
 290 |   notes: string[];
 291 | }
 292 | 
 293 | export function inspectRawDatasetText(fileName: string, content: string): DatasetInspectResult {
 294 |   const lower = fileName.toLowerCase();
 295 |   const notes: string[] = [];
 296 | 
 297 |   if (lower.endsWith(".csv")) {
 298 |     const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
 299 |     if (lines.length === 0) {
 300 |       return {
 301 |         fileName,
 302 |         format: "CSV",
 303 |         rowCount: 0,
 304 |         detectedFields: [],
 305 |         crsDetected: null,
 306 |         duplicateRows: 0,
 307 |         missingValues: 0,
 308 |         readinessEstimate: "BLOCKED",
 309 |         notes: ["Empty CSV file."],
 310 |       };
 311 |     }
 312 |     const headers = lines[0].split(",").map((h) => h.trim());
 313 |     const seen = new Set<string>();
 314 |     let duplicateRows = 0;
 315 |     let missingValues = 0;
 316 |     for (let i = 1; i < lines.length; i++) {
 317 |       const line = lines[i];
 318 |       if (seen.has(line)) duplicateRows++;
 319 |       else seen.add(line);
 320 |       const cols = line.split(",");
 321 |       for (const c of cols) {
 322 |         if (c.trim() === "" || c.trim().toLowerCase() === "nan" || c.trim() === "-9999") {
 323 |           missingValues++;
 324 |         }
 325 |       }
 326 |     }
 327 |     const hasGrid = lines.length - 1 === TOTAL_CELLS;
 328 |     if (!hasGrid) {
 329 |       notes.push(`Found ${lines.length - 1} data rows; resampling/alignment required to reach canonical 4,096 cells (64×64).`);
 330 |     }
 331 |     const hasCrs = headers.some((h) => h.toLowerCase().includes("crs") || h.toLowerCase().includes("epsg"));
 332 |     if (!hasCrs) {
 333 |       notes.push("No explicit projected CRS column detected; operator must assign EPSG before ingestion.");
 334 |     }
 335 |     return {
 336 |       fileName,
 337 |       format: "CSV",
 338 |       rowCount: lines.length - 1,
 339 |       detectedFields: headers,
 340 |       crsDetected: hasCrs ? "Column present (verify value)" : null,
 341 |       duplicateRows,
 342 |       missingValues,
 343 |       readinessEstimate: hasGrid && missingValues === 0 ? "READY" : hasCrs || hasGrid ? "DEGRADED" : "BLOCKED",
 344 |       notes,
 345 |     };
 346 |   }
 347 | 
 348 |   try {
 349 |     const parsed = JSON.parse(content) as Record<string, unknown>;
 350 |     const isGeoJson = parsed.type === "FeatureCollection" || parsed.type === "Feature";
 351 |     const keys = Object.keys(parsed);
 352 |     const crs =
 353 |       typeof parsed.crs === "string"
 354 |         ? parsed.crs
 355 |         : typeof (parsed.gridSpec as Record<string, unknown> | undefined)?.crs === "string"
 356 |           ? String((parsed.gridSpec as Record<string, unknown>).crs)
 357 |           : null;
 358 |     const elevLen = Array.isArray(parsed.elevation) ? parsed.elevation.length : 0;
 359 |     const hasExact = elevLen === TOTAL_CELLS;
 360 |     if (isGeoJson) {
 361 |       const features = Array.isArray(parsed.features) ? parsed.features.length : 1;
 362 |       notes.push(`GeoJSON detected with ${features} feature(s). Vector features will be rasterised onto 64×64 grid.`);
 363 |       return {
 364 |         fileName,
 365 |         format: "GEOJSON",
 366 |         rowCount: features,
 367 |         detectedFields: keys,
 368 |         crsDetected: crs ?? "WGS84 assumed (reproject to metric EPSG required)",
 369 |         duplicateRows: 0,
 370 |         missingValues: 0,
 371 |         readinessEstimate: "DEGRADED",
 372 |         notes,
 373 |       };
 374 |     }
 375 |     if (!hasExact) {
 376 |       notes.push("JSON does not include a full 4,096-cell elevation array; cannot replace core layers without raster alignment.");
 377 |     }
 378 |     return {
 379 |       fileName,
 380 |       format: "JSON",
 381 |       rowCount: elevLen || keys.length,
 382 |       detectedFields: keys,
 383 |       crsDetected: crs,
 384 |       duplicateRows: 0,
 385 |       missingValues: 0,
 386 |       readinessEstimate: hasExact && crs && !crs.includes("4326") ? "READY" : "DEGRADED",
 387 |       notes,
 388 |     };
 389 |   } catch {
 390 |     return {
 391 |       fileName,
 392 |       format: "UNKNOWN",
 393 |       rowCount: 0,
 394 |       detectedFields: [],
 395 |       crsDetected: null,
 396 |       duplicateRows: 0,
 397 |       missingValues: 0,
 398 |       readinessEstimate: "BLOCKED",
 399 |       notes: ["Unrecognised or malformed file content. Supported: CSV, JSON, GeoJSON."],
 400 |     };
 401 |   }
 402 | }
 403 | 
```
