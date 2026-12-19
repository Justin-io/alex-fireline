import { z } from "zod";
import {
  type AssetPoint,
  type DatasetVersion,
  type FirmsHotspot,
  GRID_HEIGHT,
  GRID_WIDTH,
  TOTAL_CELLS,
  type WaterStagingPoint,
  type WeatherObservation,
} from "./contracts";
import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "./dataset";
import { clamp, deterministicHash, round2 } from "./rng";

export const ANTIGRAVITY_MAX_INPUT_BYTES = 85_000;

export const DomainCategorySchema = z.enum([
  "WEATHER_SERIES",
  "PROTECTED_ASSETS",
  "GRID_LAYER",
  "FIRE_PERIMETER",
  "WATER_POINTS",
  "SENSOR_TELEMETRY",
  "TABULAR_GENERIC",
  "UNKNOWN",
]);
export type AntigravityDomainCategory = z.infer<typeof DomainCategorySchema>;

export const InputConditionSchema = z.enum([
  "RAW_DIRTY",
  "PARTIALLY_CLEANED",
  "CLEANED",
]);
export type AntigravityInputCondition = z.infer<typeof InputConditionSchema>;

export const CleanedFormatSchema = z.enum(["CSV", "JSON", "GEOJSON"]);
export type AntigravityCleanedFormat = z.infer<typeof CleanedFormatSchema>;

export const AntigravityCleanOutputSchema = z.object({
  dataType: z.string().min(1).max(60),
  domainCategory: DomainCategorySchema,
  inputCondition: InputConditionSchema,
  summary: z.string().min(1).max(2000),
  issuesFound: z.array(z.string().max(400)).max(50),
  cleaningActions: z.array(z.string().max(400)).max(50),
  crsDetected: z.string().max(120).nullable(),
  cleanedFormat: CleanedFormatSchema,
  cleanedContent: z.string().min(1).max(2_000_000),
  rowCountBefore: z.number().int().min(0).max(1_000_000),
  rowCountAfter: z.number().int().min(0).max(1_000_000),
  confidence: z.number().min(0).max(1),
});
export type AntigravityCleanOutput = z.infer<typeof AntigravityCleanOutputSchema>;

export const ANTIGRAVITY_CLEAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    dataType: { type: "string" },
    domainCategory: {
      type: "string",
      enum: [
        "WEATHER_SERIES",
        "PROTECTED_ASSETS",
        "GRID_LAYER",
        "FIRE_PERIMETER",
        "WATER_POINTS",
        "SENSOR_TELEMETRY",
        "TABULAR_GENERIC",
        "UNKNOWN",
      ],
    },
    inputCondition: {
      type: "string",
      enum: ["RAW_DIRTY", "PARTIALLY_CLEANED", "CLEANED"],
    },
    summary: { type: "string" },
    issuesFound: { type: "array", items: { type: "string" } },
    cleaningActions: { type: "array", items: { type: "string" } },
    crsDetected: { type: ["string", "null"] },
    cleanedFormat: { type: "string", enum: ["CSV", "JSON", "GEOJSON"] },
    cleanedContent: { type: "string" },
    rowCountBefore: { type: "integer", minimum: 0 },
    rowCountAfter: { type: "integer", minimum: 0 },
    confidence: { type: "number", minimum: 0, maximum: 1 },
  },
  required: [
    "dataType",
    "domainCategory",
    "inputCondition",
    "summary",
    "issuesFound",
    "cleaningActions",
    "crsDetected",
    "cleanedFormat",
    "cleanedContent",
    "rowCountBefore",
    "rowCountAfter",
    "confidence",
  ],
} as const;

export type CleanRoutingTarget =
  | "weatherSeries"
  | "assets"
  | "waterStagingPoints"
  | "elevation"
  | "firmsDetections"
  | "metadataOnly";

export interface CleanRoutingDecision {
  mlClass: string;
  mlConfidence: number;
  isOutOfDistribution: boolean;
  targetSection: CleanRoutingTarget;
  sortKeys: string[];
  autoApply: boolean;
  applied: boolean;
  reason: string;
}

export interface UnknownDataMlClassificationSummary {
  available: boolean;
  modelVersion: string;
  predictedClass: string;
  confidence: number;
  isOutOfDistribution: boolean;
  top3: Array<{ className: string; probability: number }>;
  detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
  qualityHints: string[];
  recommendedAction: string;
  suggestedSection?: CleanRoutingTarget;
  sortKeys?: string[];
  inferenceMs?: number;
}

export interface CleanedDatasetRecord {
  cleanedId: string;
  originalFileName: string;
  cleanedFileName: string;
  createdAt: string;
  providerId: "antigravity-cli" | "local-ml-cleaner";
  durationMs: number;
  conversationId: string | null;
  analysis: AntigravityCleanOutput;
  rawByteSize: number;
  cleanedByteSize: number;
  appliedDatasetVersionId: string | null;
  appliedSection: string | null;
  beforeReadiness: string;
  afterReadiness: string;
  beforeDuplicates: number;
  afterDuplicates: number;
  beforeMissing: number;
  afterMissing: number;
  mlIdentification?: UnknownDataMlClassificationSummary;
  routing?: CleanRoutingDecision;
}

export function sanitizeUploadFileName(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, "").replace(/[\x00-\x1f\x7f]/g, "").trim();
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return safe.length > 0 ? safe : "unknown-data.txt";
}

export function cleanedExtensionForFormat(format: AntigravityCleanedFormat): string {
  if (format === "GEOJSON") return ".geojson";
  if (format === "JSON") return ".json";
  return ".csv";
}

export function buildCleanedFileName(originalFileName: string, format: AntigravityCleanedFormat): string {
  const safe = sanitizeUploadFileName(originalFileName);
  const stem = safe.replace(/\.[^.]+$/, "") || "data";
  return `${stem}.cleaned${cleanedExtensionForFormat(format)}`;
}

// Parse RFC-4180-style CSV lines handling quoted fields and escaped quotes.
export function parseCsvRecords(content: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      field = "";
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
    } else if (ch === "\r") {
      continue;
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const out: Array<Record<string, string>> = [];
  for (let i = 1; i < rows.length; i++) {
    const rec: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) rec[headers[c]] = rows[i][c] ?? "";
    }
    out.push(rec);
  }
  return out;
}

function parseCleanedRows(
  content: string,
  format: AntigravityCleanedFormat,
): Array<Record<string, unknown>> {
  if (format === "CSV") {
    return parseCsvRecords(content);
  }
  try {
    const parsed = JSON.parse(content) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)));
    }
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
        return obj.features
          .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === "object"))
          .map((f) => {
            const props = (f.properties && typeof f.properties === "object" ? f.properties : {}) as Record<string, unknown>;
            const geom = (f.geometry && typeof f.geometry === "object" ? f.geometry : null) as Record<string, unknown> | null;
            const coords = Array.isArray(geom?.coordinates) ? geom.coordinates : null;
            return {
              ...props,
              ...(coords && typeof coords[0] === "number" && typeof coords[1] === "number"
                ? { lon: coords[0], lat: coords[1] }
                : {}),
            };
          });
      }
      for (const key of ["rows", "data", "items", "records", "assets", "weather", "weatherSeries", "waterPoints", "waterStagingPoints", "firmsDetections", "detections"]) {
        if (Array.isArray(obj[key])) {
          return (obj[key] as unknown[]).filter(
            (x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)),
          );
        }
      }
    }
  } catch {
    return [];
  }
  return [];
}

export function pickNum(rec: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const matchKey = Object.keys(rec).find((rk) => rk.toLowerCase() === k.toLowerCase());
    if (!matchKey) continue;
    const raw = rec[matchKey];
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string") {
      const n = Number(raw.trim());
      if (raw.trim() !== "" && Number.isFinite(n)) return n;
    }
  }
  return null;
}

export function pickStr(rec: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const matchKey = Object.keys(rec).find((rk) => rk.toLowerCase() === k.toLowerCase());
    if (!matchKey) continue;
    const raw = rec[matchKey];
    if (typeof raw === "string" && raw.trim().length > 0) return raw.trim();
  }
  return null;
}

export function mapAssetType(raw: string | null): AssetPoint["type"] {
  const up = (raw ?? "").toUpperCase();
  if (up.includes("INFRA") || up.includes("TOWER") || up.includes("STATION") || up.includes("POWER")) return "INFRASTRUCTURE";
  if (up.includes("ECO") || up.includes("FOREST") || up.includes("RESERVE") || up.includes("HABITAT")) return "ECOLOGICAL";
  if (up.includes("WATER") || up.includes("TANK") || up.includes("LAKE")) return "WATER_SOURCE";
  return "SETTLEMENT";
}

export function mapWaterKind(raw: string | null): WaterStagingPoint["kind"] {
  const up = (raw ?? "").toUpperCase();
  if (up.includes("TANK")) return "ELEVATED_TANK";
  if (up.includes("HYDRANT")) return "HYDRANT_MANIFOLD";
  if (up.includes("CREEK") || up.includes("STREAM") || up.includes("RIVER")) return "CREEK_DRAFT";
  if (up.includes("HELI")) return "HELISPORT_DIP";
  return "RESERVOIR";
}

export interface AppliedDatasetResult {
  dataset: DatasetVersion;
  appliedSection: "assets" | "weatherSeries" | "waterStagingPoints" | "firmsDetections" | "elevation" | "metadataOnly";
  summary: string;
}

// Pure, immutable integration: clones baseDataset into a new DatasetVersion
// with cleaned data applied whenever records match FIRELINE domain schemas.
export function applyCleanedDataToDataset(
  base: DatasetVersion,
  output: AntigravityCleanOutput,
  originalFileName: string,
  newDatasetVersionId: string,
): AppliedDatasetResult {
  const safeName = sanitizeUploadFileName(originalFileName);
  const now = new Date().toISOString();
  const rows = parseCleanedRows(output.cleanedContent, output.cleanedFormat);

  let assets = base.assets;
  let weatherSeries = base.weatherSeries;
  let waterStagingPoints = base.waterStagingPoints;
  let firmsDetections = base.firmsDetections;
  let elevation = base.elevation;
  let slopeDeg = base.slopeDeg;
  let aspectDeg = base.aspectDeg;
  let appliedSection: AppliedDatasetResult["appliedSection"] = "metadataOnly";
  let summary = `Stored cleaned ${output.dataType} (${output.rowCountAfter} rows) alongside ${base.datasetVersionId}.`;

  // 1) Check full 4,096-cell elevation grid JSON
  if (output.domainCategory === "GRID_LAYER" && output.cleanedFormat === "JSON") {
    try {
      const parsed = JSON.parse(output.cleanedContent) as Record<string, unknown>;
      if (
        Array.isArray(parsed.elevation) &&
        parsed.elevation.length === TOTAL_CELLS &&
        parsed.elevation.every((v) => typeof v === "number" && Number.isFinite(v))
      ) {
        const cleanedElev = parsed.elevation.map((v) => round2(v as number));
        const derived = deriveSlopeAndAspect(cleanedElev, GRID_WIDTH, GRID_HEIGHT, base.gridSpec.cellSizeM);
        elevation = cleanedElev;
        slopeDeg = derived.slopeDeg;
        aspectDeg = derived.aspectDeg;
        appliedSection = "elevation";
        summary = `Replaced elevation grid (4,096 cells) and recomputed Horn slope/aspect from ${safeName}.`;
      }
    } catch {
      // Keep metadataOnly fallback
    }
  }

  // 2) Weather time series
  if (appliedSection === "metadataOnly" && rows.length > 0) {
    const looksLikeWeather =
      output.domainCategory === "WEATHER_SERIES" ||
      (output.domainCategory === "SENSOR_TELEMETRY" &&
        rows.some(
          (r) =>
            pickNum(r, ["windSpeedMps", "wind_speed_mps", "wind_speed", "wind"]) !== null &&
            pickNum(r, ["temperatureC", "temperature_c", "temp_c", "temp"]) !== null,
        ));
    if (looksLikeWeather) {
      const mapped: WeatherObservation[] = rows.slice(0, 72).map((r, idx) => {
        const tick = Math.max(0, Math.round(pickNum(r, ["tick", "step"]) ?? idx));
        const simulatedMinutes = Math.max(0, Math.round(pickNum(r, ["simulatedMinutes", "minutes", "time_min"]) ?? tick * 10));
        const windSpeedMps = round2(clamp(pickNum(r, ["windSpeedMps", "wind_speed_mps", "wind_speed", "wind"]) ?? 6, 0, 50));
        const windGustMps = round2(clamp(pickNum(r, ["windGustMps", "wind_gust_mps", "gust"]) ?? windSpeedMps * 1.32, windSpeedMps, 70));
        const windFromDeg = Math.round((((pickNum(r, ["windFromDeg", "wind_from_deg", "wind_dir"]) ?? 225) % 360) + 360) % 360);
        const temperatureC = round2(clamp(pickNum(r, ["temperatureC", "temperature_c", "temp_c", "temp"]) ?? 30, -20, 60));
        const relativeHumidityPct = Math.round(clamp(pickNum(r, ["relativeHumidityPct", "relative_humidity_pct", "rh", "humidity"]) ?? 28, 1, 100));
        const vpdKpa = round2(pickNum(r, ["vpdKpa", "vpd_kpa", "vpd"]) ?? computeVpdKpa(temperatureC, relativeHumidityPct));
        const hainesIndex = clamp(Math.round(pickNum(r, ["hainesIndex", "haines"]) ?? (vpdKpa > 3.5 ? 5 : 3)), 2, 6);
        const precipitationMmPerHr = round2(clamp(pickNum(r, ["precipitationMmPerHr", "precip", "rain"]) ?? 0, 0, 150));
        return {
          tick,
          simulatedMinutes,
          windSpeedMps,
          windGustMps,
          windFromDeg,
          temperatureC,
          relativeHumidityPct,
          vpdKpa,
          hainesIndex,
          precipitationMmPerHr,
        };
      });
      if (mapped.length > 0) {
        weatherSeries = mapped;
        appliedSection = "weatherSeries";
        summary = `Ingested ${mapped.length} cleaned weather observation slice(s) from ${safeName}.`;
      }
    }
  }

  // 3) Water staging points
  if (appliedSection === "metadataOnly" && output.domainCategory === "WATER_POINTS" && rows.length > 0) {
    const mapped: WaterStagingPoint[] = rows.slice(0, 64).map((r, idx) => ({
      pointId: pickStr(r, ["pointId", "point_id", "id"]) ?? `CLN-WTR-${idx + 1}`,
      name: pickStr(r, ["name", "label", "title"]) ?? `Cleaned Water Point ${idx + 1}`,
      kind: mapWaterKind(pickStr(r, ["kind", "type"])),
      row: clamp(Math.round(pickNum(r, ["row", "y", "grid_row"]) ?? 20 + (idx % 20)), 0, GRID_HEIGHT - 1),
      col: clamp(Math.round(pickNum(r, ["col", "x", "grid_col"]) ?? 20 + (idx % 20)), 0, GRID_WIDTH - 1),
      capacityLiters: Math.max(0, Math.round(pickNum(r, ["capacityLiters", "capacity_liters", "capacity"]) ?? 50_000)),
      flowRateLpm: Math.max(0, Math.round(pickNum(r, ["flowRateLpm", "flow_rate_lpm", "flow"]) ?? 900)),
      elevationM: round2(pickNum(r, ["elevationM", "elevation_m", "elevation"]) ?? 1400),
    }));
    if (mapped.length > 0) {
      waterStagingPoints = mapped;
      appliedSection = "waterStagingPoints";
      summary = `Ingested ${mapped.length} cleaned water staging point(s) from ${safeName}.`;
    }
  }

  // 4) Protected assets
  if (appliedSection === "metadataOnly" && rows.length > 0) {
    const looksLikeAssets = output.domainCategory === "PROTECTED_ASSETS";
    if (looksLikeAssets) {
      const mapped: AssetPoint[] = rows.slice(0, 64).map((r, idx) => ({
        assetId: pickStr(r, ["assetId", "asset_id", "id"]) ?? `CLN-AST-${idx + 1}`,
        name: pickStr(r, ["name", "asset_name", "label"]) ?? `Cleaned Asset ${idx + 1}`,
        type: mapAssetType(pickStr(r, ["type", "asset_type", "category"])),
        row: clamp(Math.round(pickNum(r, ["row", "y", "grid_row"]) ?? 16 + (idx * 3) % 32), 0, GRID_HEIGHT - 1),
        col: clamp(Math.round(pickNum(r, ["col", "x", "grid_col"]) ?? 16 + (idx * 5) % 32), 0, GRID_WIDTH - 1),
        priorityWeight: round2(clamp(pickNum(r, ["priorityWeight", "priority_weight", "priority"]) ?? 1.5, 0.1, 10)),
        populationAtRisk: Math.max(0, Math.round(pickNum(r, ["populationAtRisk", "population", "pop"]) ?? 0)),
        evacuationTimeMin: Math.max(0, Math.round(pickNum(r, ["evacuationTimeMin", "evac_min", "evac_time"]) ?? 15)),
        structuresCount: Math.max(0, Math.round(pickNum(r, ["structuresCount", "structures"]) ?? 0)),
        notes: pickStr(r, ["notes", "description"]) ?? `Cleaned from ${safeName}`,
      }));
      if (mapped.length > 0) {
        assets = mapped;
        appliedSection = "assets";
        summary = `Ingested ${mapped.length} cleaned protected asset(s) from ${safeName}.`;
      }
    }
  }

  // 5) NASA FIRMS thermal-anomaly detections (real satellite rows only)
  if (appliedSection === "metadataOnly" && rows.length > 0) {
    const looksLikeFirms = output.domainCategory === "FIRE_PERIMETER";
    if (looksLikeFirms) {
      const mapped: FirmsHotspot[] = [];
      rows.slice(0, 2000).forEach((r, idx) => {
        const lat = pickNum(r, ["lat", "latitude"]);
        const lon = pickNum(r, ["lon", "lng", "longitude"]);
        const brightTi4K = pickNum(r, ["brightTi4K", "bright_ti4", "brightti4"]);
        if (lat === null || lon === null || brightTi4K === null) return;
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return;
        const satRaw = (pickStr(r, ["sensor", "satellite", "instrument"]) ?? "VIIRS_SNPP").toUpperCase();
        const sensor: FirmsHotspot["sensor"] = satRaw.includes("NOAA20") || satRaw.includes("NOAA-20")
          ? "VIIRS_NOAA20"
          : satRaw.includes("MODIS")
            ? "MODIS"
            : "VIIRS_SNPP";
        const confRaw = (pickStr(r, ["confidence", "conf"]) ?? "nominal").toLowerCase();
        const confidence: FirmsHotspot["confidence"] =
          confRaw === "h" || confRaw === "high" || (Number(confRaw) >= 80)
            ? "high"
            : confRaw === "l" || confRaw === "low" || (Number.isFinite(Number(confRaw)) && Number(confRaw) < 30)
              ? "low"
              : "nominal";
        const dayRaw = (pickStr(r, ["daynight", "day_night"]) ?? "D").toUpperCase();
        const daynight: FirmsHotspot["daynight"] = dayRaw.startsWith("N") ? "N" : "D";
        const bounds = base.wgs84Bounds;
        const derivedRow = bounds && bounds.north !== bounds.south
          ? clamp(Math.round(((bounds.north - lat) / (bounds.north - bounds.south)) * (GRID_HEIGHT - 1)), 0, GRID_HEIGHT - 1)
          : clamp(Math.round(pickNum(r, ["row", "grid_row"]) ?? 0), 0, GRID_HEIGHT - 1);
        const derivedCol = bounds && bounds.east !== bounds.west
          ? clamp(Math.round(((lon - bounds.west) / (bounds.east - bounds.west)) * (GRID_WIDTH - 1)), 0, GRID_WIDTH - 1)
          : clamp(Math.round(pickNum(r, ["col", "grid_col"]) ?? 0), 0, GRID_WIDTH - 1);
        const timeNum = pickNum(r, ["acqTimeUtc", "acq_time", "acqtime"]);
        const timeStr = pickStr(r, ["acqTimeUtc", "acq_time", "acqtime"]) ?? (timeNum !== null ? String(Math.round(timeNum)).padStart(4, "0") : "0000");
        const provRaw = (pickStr(r, ["provenance"]) ?? "").toUpperCase();
        const provenance: FirmsHotspot["provenance"] = provRaw === "FIRMS_ARCHIVE" || safeName.toLowerCase().includes("archive")
          ? "FIRMS_ARCHIVE"
          : "FIRMS_NRT";
        mapped.push({
          detectionId: pickStr(r, ["detectionId", "detection_id", "id"]) ?? `FIRMS-${idx + 1}`,
          sensor,
          row: derivedRow,
          col: derivedCol,
          lat: round2(lat),
          lon: round2(lon),
          brightTi4K: round2(brightTi4K),
          brightTi5K: round2(pickNum(r, ["brightTi5K", "bright_ti5", "brightti5"]) ?? brightTi4K),
          frpMw: round2(Math.max(0, pickNum(r, ["frpMw", "frp", "frp_mw"]) ?? 0)),
          scanM: round2(Math.max(0, pickNum(r, ["scanM", "scan"]) ?? 1)),
          trackM: round2(Math.max(0, pickNum(r, ["trackM", "track"]) ?? 1)),
          confidence,
          daynight,
          acqDate: pickStr(r, ["acqDate", "acq_date", "date"]) ?? "",
          acqTimeUtc: timeStr,
          provenance,
        });
      });
      if (mapped.length > 0) {
        mapped.sort((a, b) =>
          b.acqDate.localeCompare(a.acqDate) ||
          b.acqTimeUtc.localeCompare(a.acqTimeUtc) ||
          b.frpMw - a.frpMw,
        );
        firmsDetections = mapped;
        appliedSection = "firmsDetections";
        summary = `Ingested ${mapped.length} cleaned NASA FIRMS detection(s) from ${safeName}.`;
      }
    }
  }

  const gridHash = deterministicHash(
    `${newDatasetVersionId}:${elevation.slice(0, 32).join(",")}:${assets.length}:${weatherSeries?.length ?? 0}:${firmsDetections?.length ?? 0}`,
  );
  const partial: Omit<DatasetVersion, "readiness"> = {
    ...base,
    datasetVersionId: newDatasetVersionId,
    name: `${safeName} (Cleaned)`,
    description: `${output.summary} [Source: ${safeName}, ${output.inputCondition} → ${output.cleanedFormat}]`,
    sourceClass: "UPLOADED",
    createdAt: now,
    gridSpec: {
      ...base.gridSpec,
      gridSpecId: `GRID-${newDatasetVersionId}`,
      gridHash,
    },
    elevation,
    slopeDeg,
    aspectDeg,
    assets,
    weatherSeries,
    waterStagingPoints,
    firmsDetections,
  };

  const readiness = evaluateDatasetReadiness(partial);
  return {
    dataset: {
      ...partial,
      readiness,
    },
    appliedSection,
    summary,
  };
}
