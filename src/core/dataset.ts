// FIRELINE Data Intelligence Engine
// Validates CRS, 64x64 alignment, missingness, units, derived Horn slope/aspect,
// readiness gating (READY / DEGRADED / BLOCKED) for observed/uploaded datasets.

import {
  CELL_SIZE_M,
  DatasetReadinessReport,
  DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  LayerProvenance,
  ReadinessStatus,
  TOTAL_CELLS,
  WeatherObservation,
  WeatherProfile,
} from "./contracts";
import { cellIndex, clamp, createSeededRng, deterministicHash, round2 } from "./rng";

// Compute slope (degrees) and aspect (degrees clockwise from North, -1/0 for flat)
// using Horn's 3x3 finite-difference method on projected 100 m cell spacing.
export function deriveSlopeAndAspect(
  elevation: number[],
  width = GRID_WIDTH,
  height = GRID_HEIGHT,
  cellSizeM = CELL_SIZE_M,
): { slopeDeg: number[]; aspectDeg: number[] } {
  const slopeDeg = new Array<number>(width * height).fill(0);
  const aspectDeg = new Array<number>(width * height).fill(0);

  const sample = (r: number, c: number) => {
    const rr = clamp(r, 0, height - 1);
    const cc = clamp(c, 0, width - 1);
    return elevation[cellIndex(rr, cc, width)];
  };

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const a = sample(r - 1, c - 1);
      const b = sample(r - 1, c);
      const cc = sample(r - 1, c + 1);
      const d = sample(r, c - 1);
      const f = sample(r, c + 1);
      const g = sample(r + 1, c - 1);
      const h = sample(r + 1, c);
      const i = sample(r + 1, c + 1);

      const dzdx = (cc + 2 * f + i - (a + 2 * d + g)) / (8 * cellSizeM);
      const dzdy = (g + 2 * h + i - (a + 2 * b + cc)) / (8 * cellSizeM);
      const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
      slopeDeg[cellIndex(r, c, width)] = round2((slopeRad * 180) / Math.PI);

      // Aspect: compass bearing of downslope direction (North = 0, East = 90)
      if (Math.abs(dzdx) < 1e-6 && Math.abs(dzdy) < 1e-6) {
        aspectDeg[cellIndex(r, c, width)] = 0;
      } else {
        let deg = (Math.atan2(dzdx, dzdy) * 180) / Math.PI;
        if (deg < 0) deg += 360;
        aspectDeg[cellIndex(r, c, width)] = round2(deg);
      }
    }
  }
  return { slopeDeg, aspectDeg };
}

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
  validMax: number,
): LayerProvenance {
  let missingCount = 0;
  let invalidCount = 0;
  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null || v === undefined || Number.isNaN(v)) {
      missingCount++;
      continue;
    }
    if (!Number.isFinite(v) || v < validMin || v > validMax) {
      invalidCount++;
    }
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }

  if (minVal === Infinity) {
    minVal = 0;
    maxVal = 0;
  }

  return {
    layerName,
    source,
    sourceClass,
    sourceTime,
    method,
    units,
    missingCount,
    invalidCount,
    minVal: round2(minVal),
    maxVal: round2(maxVal),
    confidence,
    checksum: deterministicHash(
      `${layerName}:${values.length}:${values.slice(0, 64).join(",")}:${minVal}:${maxVal}`,
    ),
  };
}

export function evaluateDatasetReadiness(
  dataset: Omit<DatasetVersion, "readiness">,
): DatasetReadinessReport {
  const checkedAt = new Date().toISOString();
  const warnings: string[] = [];
  const blockers: string[] = [];
  const missingLayers: string[] = [];

  const requiredLayers: Array<{ name: string; arr: number[] | undefined; min: number; max: number; units: string; method: string }> = [
    { name: "elevation", arr: dataset.elevation, min: -500, max: 9000, units: "m", method: "Bilinear / DEM raster" },
    { name: "slopeDeg", arr: dataset.slopeDeg, min: 0, max: 90, units: "deg", method: "Horn 3x3 finite difference" },
    { name: "aspectDeg", arr: dataset.aspectDeg, min: 0, max: 360, units: "deg", method: "Horn 3x3 downslope bearing" },
    { name: "vegetation", arr: dataset.vegetation, min: 0, max: 7, units: "class_id", method: "Nearest-neighbour categorical" },
    { name: "fuelLoad", arr: dataset.fuelLoad, min: 0, max: 20, units: "kg/m²", method: "Fuel-bed class lookup" },
    { name: "fuelMoisture", arr: dataset.fuelMoisture, min: 0, max: 1, units: "fraction", method: "Continuous spatial interpolation" },
    { name: "burnableMask", arr: dataset.burnableMask, min: 0, max: 1, units: "bool", method: "Derived from fuel class" },
  ];

  if (dataset.canopyCoverPct) {
    requiredLayers.push({ name: "canopyCoverPct", arr: dataset.canopyCoverPct, min: 0, max: 100, units: "%", method: "Sentinel-2 NDVI / LiDAR canopy closure proxy" });
  }
  if (dataset.deadFuelMoisture1h) {
    requiredLayers.push({ name: "deadFuelMoisture1h", arr: dataset.deadFuelMoisture1h, min: 0, max: 1, units: "fraction", method: "NFDRS 1-hr fine dead fuel equilibrium" });
  }
  if (dataset.soilMoisturePct) {
    requiredLayers.push({ name: "soilMoisturePct", arr: dataset.soilMoisturePct, min: 0, max: 100, units: "%", method: "SMAP / topographic wetness index proxy" });
  }
  if (dataset.roadClass) {
    requiredLayers.push({ name: "roadClass", arr: dataset.roadClass, min: 0, max: 3, units: "tier", method: "OSM highway / forestry fire-road classification" });
  }

  const layerStats: LayerProvenance[] = [];
  let spatialIntegrityValid = true;

  if (
    dataset.gridSpec.width !== GRID_WIDTH ||
    dataset.gridSpec.height !== GRID_HEIGHT ||
    dataset.gridSpec.cellSizeM !== CELL_SIZE_M
  ) {
    spatialIntegrityValid = false;
    blockers.push(
      `Grid specification mismatch: expected ${GRID_WIDTH}×${GRID_HEIGHT} at ${CELL_SIZE_M} m, got ${dataset.gridSpec.width}×${dataset.gridSpec.height} at ${dataset.gridSpec.cellSizeM} m.`,
    );
  }

  if (!dataset.gridSpec.crs || dataset.gridSpec.crs.includes("4326")) {
    spatialIntegrityValid = false;
    blockers.push("Projected metric CRS required; geographic degree CRS (e.g. EPSG:4326) is rejected for metric spread math.");
  }

  for (const layer of requiredLayers) {
    if (!layer.arr || layer.arr.length === 0) {
      missingLayers.push(layer.name);
      blockers.push(`Mandatory layer '${layer.name}' is missing.`);
      continue;
    }
    if (layer.arr.length !== TOTAL_CELLS) {
      spatialIntegrityValid = false;
      blockers.push(`Layer '${layer.name}' cell count mismatch: expected ${TOTAL_CELLS}, got ${layer.arr.length}.`);
    }
    const srcClass: LayerProvenance["sourceClass"] =
      dataset.sourceClass === "LIVE_INGESTED" ? "LIVE_INGESTED" : "UPLOADED";
    const stat = buildLayerStats(
      layer.name,
      layer.arr,
      dataset.name,
      srcClass,
      layer.method,
      layer.units,
      dataset.createdAt,
      dataset.sourceClass === "LIVE_INGESTED" ? 0.94 : 0.9,
      layer.min,
      layer.max,
    );
    layerStats.push(stat);

    if (stat.missingCount > 0) {
      if (stat.missingCount > TOTAL_CELLS * 0.1) {
        blockers.push(`Layer '${layer.name}' has ${stat.missingCount} missing cells (>10% threshold).`);
      } else {
        warnings.push(`Layer '${layer.name}' has ${stat.missingCount} missing cells (within degraded tolerance).`);
      }
    }
    if (stat.invalidCount > 0) {
      warnings.push(`Layer '${layer.name}' has ${stat.invalidCount} out-of-range values.`);
    }
  }

  const mandatoryLayersPresent = missingLayers.length === 0;
  let status: ReadinessStatus = "READY";
  if (blockers.length > 0) {
    status = "BLOCKED";
  } else if (warnings.length > 0) {
    status = "DEGRADED";
  }

  return {
    status,
    checkedAt,
    mandatoryLayersPresent,
    spatialIntegrityValid,
    temporalIntegrityValid: true,
    offlineReady: true,
    missingLayers,
    warnings,
    blockers,
    layerStats,
  };
}

export function computeVpdKpa(tempC: number, rhPct: number): number {
  // Tetens equation for saturation vapor pressure (kPa)
  const svp = 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const avp = svp * (clamp(rhPct, 1, 100) / 100);
  return round2(Math.max(0.05, svp - avp));
}

export function buildWeatherSeries(
  weather: WeatherProfile,
  totalTicks = 18,
  seed = 41027,
): WeatherObservation[] {
  const rng = createSeededRng(seed + 77);
  const series: WeatherObservation[] = [];
  for (let t = 0; t <= totalTicks; t++) {
    const mins = t * 10;
    const hr = mins / 60;
    // Realistic afternoon thermal curve peaking around T+60..90m then easing slightly
    const thermalWave = Math.sin(((hr + 0.4) / 4.2) * Math.PI);
    const windWave = 1 + Math.sin(hr * 1.15) * 0.14 + (rng() - 0.5) * 0.1;
    const windSpeedMps = round2(Math.max(1.2, weather.windSpeedMps * windWave));
    const gustFactor = 1.28 + (weather.relativeHumidityPct < 20 ? 0.18 : 0.08) + rng() * 0.12;
    const windGustMps = round2(windSpeedMps * gustFactor);
    const windFromDeg = Math.round(((weather.windFromDeg + weather.windShiftPerHourDeg * hr + (rng() - 0.5) * 5) % 360 + 360) % 360);
    const temperatureC = round2(weather.temperatureC + (thermalWave - 0.55) * 2.8);
    const relativeHumidityPct = Math.round(clamp(weather.relativeHumidityPct - (thermalWave - 0.55) * 5.2, 6, 98));
    const vpdKpa = computeVpdKpa(temperatureC, relativeHumidityPct);
    const hainesIndex = clamp(
      Math.round(
        2 +
          (vpdKpa > 4.2 ? 3 : vpdKpa > 2.8 ? 2 : vpdKpa > 1.6 ? 1 : 0) +
          (windSpeedMps > 13 ? 1 : 0),
      ),
      2,
      6,
    );
    series.push({
      tick: t,
      simulatedMinutes: mins,
      windSpeedMps,
      windGustMps,
      windFromDeg,
      temperatureC,
      relativeHumidityPct,
      vpdKpa,
      hainesIndex,
      precipitationMmPerHr: weather.precipitationMmPerHr,
    });
  }
  return series;
}

// Inspect an uploaded JSON/CSV grid or metadata payload without blindly trusting it.
export interface DatasetInspectResult {
  fileName: string;
  format: "JSON" | "GEOJSON" | "CSV" | "UNKNOWN";
  rowCount: number;
  detectedFields: string[];
  crsDetected: string | null;
  duplicateRows: number;
  missingValues: number;
  readinessEstimate: ReadinessStatus;
  notes: string[];
}

export function inspectRawDatasetText(fileName: string, content: string): DatasetInspectResult {
  const lower = fileName.toLowerCase();
  const notes: string[] = [];

  if (lower.endsWith(".csv")) {
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) {
      return {
        fileName,
        format: "CSV",
        rowCount: 0,
        detectedFields: [],
        crsDetected: null,
        duplicateRows: 0,
        missingValues: 0,
        readinessEstimate: "BLOCKED",
        notes: ["Empty CSV file."],
      };
    }
    const headers = lines[0].split(",").map((h) => h.trim());
    const seen = new Set<string>();
    let duplicateRows = 0;
    let missingValues = 0;
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (seen.has(line)) duplicateRows++;
      else seen.add(line);
      const cols = line.split(",");
      for (const c of cols) {
        if (c.trim() === "" || c.trim().toLowerCase() === "nan" || c.trim() === "-9999") {
          missingValues++;
        }
      }
    }
    const hasGrid = lines.length - 1 === TOTAL_CELLS;
    if (!hasGrid) {
      notes.push(`Found ${lines.length - 1} data rows; resampling/alignment required to reach canonical 4,096 cells (64×64).`);
    }
    const hasCrs = headers.some((h) => h.toLowerCase().includes("crs") || h.toLowerCase().includes("epsg"));
    if (!hasCrs) {
      notes.push("No explicit projected CRS column detected; operator must assign EPSG before ingestion.");
    }
    return {
      fileName,
      format: "CSV",
      rowCount: lines.length - 1,
      detectedFields: headers,
      crsDetected: hasCrs ? "Column present (verify value)" : null,
      duplicateRows,
      missingValues,
      readinessEstimate: hasGrid && missingValues === 0 ? "READY" : hasCrs || hasGrid ? "DEGRADED" : "BLOCKED",
      notes,
    };
  }

  try {
    const parsed = JSON.parse(content) as Record<string, unknown>;
    const isGeoJson = parsed.type === "FeatureCollection" || parsed.type === "Feature";
    const keys = Object.keys(parsed);
    const crs =
      typeof parsed.crs === "string"
        ? parsed.crs
        : typeof (parsed.gridSpec as Record<string, unknown> | undefined)?.crs === "string"
          ? String((parsed.gridSpec as Record<string, unknown>).crs)
          : null;
    const elevLen = Array.isArray(parsed.elevation) ? parsed.elevation.length : 0;
    const hasExact = elevLen === TOTAL_CELLS;
    if (isGeoJson) {
      const features = Array.isArray(parsed.features) ? parsed.features.length : 1;
      notes.push(`GeoJSON detected with ${features} feature(s). Vector features will be rasterised onto 64×64 grid.`);
      return {
        fileName,
        format: "GEOJSON",
        rowCount: features,
        detectedFields: keys,
        crsDetected: crs ?? "WGS84 assumed (reproject to metric EPSG required)",
        duplicateRows: 0,
        missingValues: 0,
        readinessEstimate: "DEGRADED",
        notes,
      };
    }
    if (!hasExact) {
      notes.push("JSON does not include a full 4,096-cell elevation array; cannot replace core layers without raster alignment.");
    }
    return {
      fileName,
      format: "JSON",
      rowCount: elevLen || keys.length,
      detectedFields: keys,
      crsDetected: crs,
      duplicateRows: 0,
      missingValues: 0,
      readinessEstimate: hasExact && crs && !crs.includes("4326") ? "READY" : "DEGRADED",
      notes,
    };
  } catch {
    return {
      fileName,
      format: "UNKNOWN",
      rowCount: 0,
      detectedFields: [],
      crsDetected: null,
      duplicateRows: 0,
      missingValues: 0,
      readinessEstimate: "BLOCKED",
      notes: ["Unrecognised or malformed file content. Supported: CSV, JSON, GeoJSON."],
    };
  }
}
