// Local ML-driven unknown-data classifier, normalizer, cleaner, and router.
// Works without the optional device Antigravity CLI (`agy`) using the trained
// unknown_data_classifier_v1 artifact plus deterministic schema normalization.
// Zero fabricated observations: every output value comes from the input payload.

import {
  AntigravityCleanOutputSchema,
  type AntigravityCleanOutput,
  type AntigravityDomainCategory,
  type AntigravityInputCondition,
  type CleanRoutingDecision,
  type CleanRoutingTarget,
  sanitizeUploadFileName,
} from "../src/core/dataCleaner";
import { GRID_HEIGHT, GRID_WIDTH, TOTAL_CELLS } from "../src/core/contracts";
import { identifyUnknownDatasetMl, type UnknownDataMlIdentification } from "./mlEngine";

export const LOCAL_ML_MAX_INPUT_BYTES = 500_000;

type PreferredFormat = "CSV" | "JSON" | "GEOJSON";

function normalizeToken(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const HEADER_ALIAS_GROUPS: Record<string, string[]> = {
  temperatureC: ["temperature", "temperature_c", "temperature_celsius", "temp", "temp_c", "tempc", "t2m", "tmmx", "air_temperature", "airtemperature", "air_temp", "airtemp", "meantemp"],
  relativeHumidityPct: ["relative_humidity_pct", "relativehumiditypct", "rh", "rh2m", "relative_humidity", "relativehumidity", "humidity", "humidity_pct", "rh_pct"],
  windSpeedMps: ["wind_speed_mps", "windspeedmps", "ws", "ws10m", "wind", "wind_speed", "windspeed", "wind_spd", "wind_ms"],
  windGustMps: ["wind_gust_mps", "windgustmps", "gust", "wind_gust", "windgust", "gust_mps"],
  windFromDeg: ["wind_from_deg", "windfromdeg", "wd", "wd10m", "wind_dir", "winddir", "wind_direction", "windfrom", "wind_deg"],
  precipitationMmPerHr: ["precipitation_mm_per_hr", "precipitationmmperhr", "pr", "precip", "precipitation", "rain", "rainfall", "prectotcorr", "precip_mm", "rain_mm", "precip_mm_hr"],
  vpdKpa: ["vpd", "vpd_kpa", "vapour_pressure_deficit"],
  hainesIndex: ["haines", "haines_index", "hainesindex"],
  tick: ["tick", "step", "timestep", "time_step"],
  simulatedMinutes: ["simulated_minutes", "simulatedminutes", "minutes", "minute", "time_min", "elapsed_minutes", "elapsed_min"],
  timestamp: ["timestamp", "datetime", "date_time", "time_utc", "utc_time"],
  assetId: ["asset_id", "assetid", "site_id", "siteid", "facility_id", "facilityid", "structure_id"],
  pointId: ["point_id", "pointid", "water_point_id", "waterpointid", "water_id", "waterid"],
  name: ["name", "label", "title", "asset_name", "assetname", "hospital_name", "hospitalname", "facility_name", "site_name", "water_point_name", "waterpointname"],
  type: ["type", "asset_type", "assettype", "category", "facility_type", "site_type"],
  kind: ["kind", "water_kind", "waterkind", "point_kind", "water_class", "water_type"],
  row: ["row", "grid_row", "gridrow", "y"],
  col: ["col", "grid_col", "gridcol", "x"],
  priorityWeight: ["priority_weight", "priorityweight", "priority", "weight"],
  populationAtRisk: ["population_at_risk", "populationatrisk", "population", "pop", "pop_at_risk", "population_count"],
  evacuationTimeMin: ["evacuation_time_min", "evacuationtimemin", "evac_min", "evacmin", "evac_time", "evacuation_min", "evacuationtime"],
  structuresCount: ["structures_count", "structurescount", "structures", "building_count", "buildings"],
  notes: ["notes", "note", "description", "remarks", "comment", "comments", "desc"],
  capacityLiters: ["capacity_liters", "capacityliters", "capacity", "liters", "litres", "capacity_l"],
  flowRateLpm: ["flow_rate_lpm", "flowratelpm", "flow_rate", "flowrate", "flow", "lpm"],
  elevationM: ["elevation_m", "elevationm", "elevation", "elev", "elev_m", "dem", "elevation_meters", "altitude"],
  slopeDeg: ["slope_deg", "slopedeg", "slope", "slope_degrees"],
  aspectDeg: ["aspect_deg", "aspectdeg", "aspect", "aspect_degrees"],
  crs: ["crs", "epsg", "coordinate_system", "projection"],
  lat: ["lat", "latitude"],
  lon: ["lon", "lng", "longitude"],
  brightTi4K: ["bright_ti4", "brightti4", "bright_ti4_k", "brightti4k"],
  brightTi5K: ["bright_ti5", "brightti5", "bright_ti5_k", "brightti5k"],
  frpMw: ["frp", "frp_mw", "frpmw", "fire_radiative_power"],
  scanM: ["scan", "scan_m", "scanm"],
  trackM: ["track", "track_m", "trackm"],
  acqDate: ["acq_date", "acqdate", "acquisition_date", "date_acquired"],
  acqTimeUtc: ["acq_time", "acqtime", "acq_time_utc", "acqtimeutc", "acquisition_time"],
  satellite: ["satellite", "platform"],
  instrument: ["instrument"],
  sensor: ["sensor"],
  confidence: ["confidence", "conf"],
  daynight: ["daynight", "day_night"],
  provenance: ["provenance"],
  detectionId: ["detection_id", "detectionid", "hotspot_id", "firms_id"],
  FFMC: ["ffmc"],
  DMC: ["dmc"],
  DC: ["dc"],
  ISI: ["isi"],
  BUI: ["bui"],
  FWI: ["fwi"],
  month: ["month"],
  day: ["day"],
  year: ["year"],
  area: ["area"],
  classes: ["classes"],
};

const HEADER_CANONICAL = new Map<string, string>();
for (const [canonical, aliases] of Object.entries(HEADER_ALIAS_GROUPS)) {
  for (const alias of [canonical, ...aliases]) {
    const k = normalizeToken(alias);
    if (k && !HEADER_CANONICAL.has(k)) HEADER_CANONICAL.set(k, canonical);
  }
}

function camelizeKey(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_m, c: string) => c.toUpperCase())
    .replace(/^[^a-zA-Z0-9]+/, "");
  if (!trimmed) return "field";
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function canonicalKey(raw: string): string {
  const mapped = HEADER_CANONICAL.get(normalizeToken(raw));
  if (mapped) return mapped;
  return camelizeKey(raw);
}

const GRID_KEY_MAP = new Map<string, string>();
for (const k of [
  "crs",
  "width",
  "height",
  "cellSizeM",
  "transform",
  "bounds",
  "noDataValue",
  "gridHash",
  "alignmentPolicy",
  "elevation",
  "slopeDeg",
  "aspectDeg",
  "vegetation",
  "fuelLoad",
  "fuelMoisture",
  "roads",
  "roadClass",
  "waterSources",
  "burnableMask",
  "canopyCoverPct",
  "deadFuelMoisture1h",
  "soilMoisturePct",
  "ndwsPrevFireMask",
  "type",
  "features",
  "assets",
  "rows",
  "records",
  "data",
  "items",
  "crsDetected",
]) {
  GRID_KEY_MAP.set(normalizeToken(k), k);
}

function canonicalGridKey(raw: string): string {
  return GRID_KEY_MAP.get(normalizeToken(raw)) ?? camelizeKey(raw);
}

const NUMERIC_FIELDS = new Set([
  "tick",
  "simulatedMinutes",
  "windSpeedMps",
  "windGustMps",
  "windFromDeg",
  "temperatureC",
  "relativeHumidityPct",
  "vpdKpa",
  "hainesIndex",
  "precipitationMmPerHr",
  "row",
  "col",
  "priorityWeight",
  "populationAtRisk",
  "evacuationTimeMin",
  "structuresCount",
  "capacityLiters",
  "flowRateLpm",
  "elevationM",
  "slopeDeg",
  "aspectDeg",
  "lat",
  "lon",
  "brightTi4K",
  "brightTi5K",
  "frpMw",
  "scanM",
  "trackM",
  "width",
  "height",
  "cellSizeM",
  "FFMC",
  "DMC",
  "DC",
  "ISI",
  "BUI",
  "FWI",
  "area",
  "year",
]);

const STRINGISH_FIELD_RE = /(?:id|name|label|code|notes|description|timestamp|datetime|date|time|type|kind|sensor|satellite|confidence|daynight|provenance|classes|month|day)$/i;

const WEATHER_COLUMN_ORDER = [
  "tick",
  "simulatedMinutes",
  "timestamp",
  "windSpeedMps",
  "windGustMps",
  "windFromDeg",
  "temperatureC",
  "relativeHumidityPct",
  "vpdKpa",
  "hainesIndex",
  "precipitationMmPerHr",
];
const ASSET_COLUMN_ORDER = [
  "assetId",
  "name",
  "type",
  "row",
  "col",
  "priorityWeight",
  "populationAtRisk",
  "evacuationTimeMin",
  "structuresCount",
  "notes",
];
const WATER_COLUMN_ORDER = [
  "pointId",
  "name",
  "kind",
  "row",
  "col",
  "capacityLiters",
  "flowRateLpm",
  "elevationM",
];
const FIRMS_COLUMN_ORDER = [
  "detectionId",
  "sensor",
  "row",
  "col",
  "lat",
  "lon",
  "brightTi4K",
  "brightTi5K",
  "frpMw",
  "scanM",
  "trackM",
  "confidence",
  "daynight",
  "acqDate",
  "acqTimeUtc",
  "provenance",
];
const GRID_ROW_COLUMN_ORDER = ["row", "col", "crs", "elevationM", "slopeDeg", "aspectDeg", "fuelLoad"];
const FWI_COLUMN_ORDER = [
  "year",
  "month",
  "day",
  "temperatureC",
  "relativeHumidityPct",
  "windSpeedMps",
  "precipitationMmPerHr",
  "FFMC",
  "DMC",
  "DC",
  "ISI",
  "BUI",
  "FWI",
  "classes",
  "area",
];
const GRID_ROOT_ORDER = [
  "crs",
  "width",
  "height",
  "cellSizeM",
  "transform",
  "bounds",
  "noDataValue",
  "alignmentPolicy",
  "gridHash",
  "elevation",
  "slopeDeg",
  "aspectDeg",
  "vegetation",
  "fuelLoad",
  "fuelMoisture",
  "roads",
  "roadClass",
  "waterSources",
  "burnableMask",
  "canopyCoverPct",
  "deadFuelMoisture1h",
  "soilMoisturePct",
  "ndwsPrevFireMask",
];

const SUPPORTED_WRAPPER_KEYS = new Set([
  "rows",
  "data",
  "items",
  "records",
  "assets",
  "weather",
  "weatherSeries",
  "waterPoints",
  "waterStagingPoints",
  "firmsDetections",
  "detections",
]);

const ML_CLASS_TO_DOMAIN: Record<string, AntigravityDomainCategory> = {
  WEATHER_SERIES: "WEATHER_SERIES",
  NDWS_RASTER_CHIP: "GRID_LAYER",
  WILDFIRE_EVENT_FEED: "FIRE_PERIMETER",
  HISTORICAL_FWI_TABULAR: "TABULAR_GENERIC",
  PROTECTED_ASSETS: "PROTECTED_ASSETS",
  WATER_POINTS: "WATER_POINTS",
  GRID_LAYER: "GRID_LAYER",
  SFT_DIALOGUE_JSONL: "TABULAR_GENERIC",
};

const MISSING_TOKENS = new Set([
  "",
  "na",
  "n/a",
  "nan",
  "null",
  "none",
  "nil",
  "-9999",
  "-9999.0",
  "-9999.00",
  "-999",
  "missing",
  "?",
  "--",
  "undefined",
  "inf",
  "-inf",
  "+inf",
  "infinity",
  "-infinity",
]);

function isMissingString(raw: string): boolean {
  return MISSING_TOKENS.has(raw.trim().toLowerCase());
}

function parseNumericWithUnits(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const thousands = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s);
  const cleaned = thousands ? s.replace(/,/g, "") : s;
  const m = cleaned.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)(?:\s*(?:m\/s|m|km|ha|%|°?c|°?f|kg\/m2|mm\/hr|mm|hr|min|l|liters|litres|lpm|mw|k))?$/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

function parseStrictNumeric(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const thousands = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s);
  const cleaned = thousands ? s.replace(/,/g, "") : s;
  if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

interface NormStats {
  headersRenamed: Set<string>;
  missingNormalized: number;
  trimmedCells: number;
  invalidNumeric: Map<string, number>;
  booleansNormalized: number;
  numericInferred: Set<string>;
}

function createNormStats(): NormStats {
  return {
    headersRenamed: new Set<string>(),
    missingNormalized: 0,
    trimmedCells: 0,
    invalidNumeric: new Map<string, number>(),
    booleansNormalized: 0,
    numericInferred: new Set<string>(),
  };
}

function cleanDeep(value: unknown, stats?: NormStats): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    if (Number.isFinite(value)) return value;
    if (stats) stats.missingNormalized++;
    return null;
  }
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (isMissingString(value)) {
      if (stats) stats.missingNormalized++;
      return null;
    }
    const trimmed = value.trim().replace(/\s+/g, " ");
    if (stats && trimmed !== value) stats.trimmedCells++;
    return trimmed;
  }
  if (Array.isArray(value)) return value.map((v) => cleanDeep(v, stats));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[canonicalKey(k)] = cleanDeep(v, stats);
    }
    return out;
  }
  return String(value);
}

function normalizePrimitive(rawValue: unknown, canonicalField: string, stats: NormStats): unknown {
  if (rawValue === null || rawValue === undefined) {
    stats.missingNormalized++;
    return null;
  }
  if (typeof rawValue === "number") {
    if (Number.isFinite(rawValue)) return rawValue;
    stats.missingNormalized++;
    return null;
  }
  if (typeof rawValue === "boolean") return rawValue;
  if (typeof rawValue === "string") {
    if (isMissingString(rawValue)) {
      stats.missingNormalized++;
      return null;
    }
    const trimmed = rawValue.trim().replace(/\s+/g, " ");
    if (trimmed !== rawValue) stats.trimmedCells++;
    if (NUMERIC_FIELDS.has(canonicalField)) {
      const n = parseNumericWithUnits(trimmed);
      if (n !== null) return n;
      stats.invalidNumeric.set(canonicalField, (stats.invalidNumeric.get(canonicalField) ?? 0) + 1);
      return null;
    }
    const low = trimmed.toLowerCase();
    if (low === "true") {
      stats.booleansNormalized++;
      return true;
    }
    if (low === "false") {
      stats.booleansNormalized++;
      return false;
    }
    return trimmed;
  }
  return cleanDeep(rawValue, stats);
}

function normalizeRow(rawRow: Record<string, unknown>, stats: NormStats): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [rawKey, rawVal] of Object.entries(rawRow)) {
    const key = canonicalKey(rawKey);
    if (key !== rawKey.trim()) stats.headersRenamed.add(rawKey);
    const val = normalizePrimitive(rawVal, key, stats);
    if (!(key in out)) {
      out[key] = val;
    } else {
      const existing = out[key];
      const existingMissing = existing === null || existing === undefined || existing === "";
      if (existingMissing && val !== null && val !== undefined && val !== "") out[key] = val;
    }
  }
  return out;
}

function isEmptyRow(row: Record<string, unknown>): boolean {
  return Object.values(row).every((v) => {
    if (v === null || v === undefined) return true;
    if (typeof v === "string") return v.trim() === "";
    if (Array.isArray(v)) return v.length === 0;
    return false;
  });
}

function inferNumericColumns(rows: Array<Record<string, unknown>>, stats: NormStats): void {
  if (rows.length === 0) return;
  const keys = new Set<string>();
  for (const r of rows) for (const k of Object.keys(r)) keys.add(k);
  for (const key of keys) {
    if (NUMERIC_FIELDS.has(key) || STRINGISH_FIELD_RE.test(key)) continue;
    const vals: unknown[] = [];
    for (const r of rows) {
      const v = r[key];
      if (v === null || v === undefined || v === "") continue;
      vals.push(v);
    }
    if (vals.length === 0) continue;
    if (vals.every((v) => typeof v === "number" && Number.isFinite(v))) continue;
    const parsed: Array<number | null> = vals.map((v) => {
      if (typeof v === "number") return Number.isFinite(v) ? v : null;
      if (typeof v === "string") return parseStrictNumeric(v);
      return null;
    });
    if (parsed.every((n) => n !== null)) {
      for (const r of rows) {
        const v = r[key];
        if (typeof v === "number") continue;
        if (typeof v === "string") {
          const n = parseStrictNumeric(v);
          if (n !== null) r[key] = n;
        }
      }
      stats.numericInferred.add(key);
    }
  }
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
    .join(",")}}`;
}

function dedupeRecords(rows: Array<Record<string, unknown>>): { rows: Array<Record<string, unknown>>; removed: number } {
  const seen = new Set<string>();
  const out: Array<Record<string, unknown>> = [];
  let removed = 0;
  for (const r of rows) {
    const sig = stableStringify(r);
    if (seen.has(sig)) {
      removed++;
      continue;
    }
    seen.add(sig);
    out.push(r);
  }
  return { rows: out, removed };
}

// ---- Raw parsing ----

interface ParsedInput {
  dataType: string;
  preferredFormat: PreferredFormat;
  mode: "records" | "geojson" | "grid";
  rows: Array<Record<string, unknown>>;
  rawRowCount: number;
  geoFeatures?: Array<Record<string, unknown>>;
  gridRoot?: Record<string, unknown>;
  wrapperKey: string | null;
  columns: string[];
  issues: string[];
  parseActions: string[];
  malformedLines: number;
  hadMalformed: boolean;
  wasText: boolean;
}

function isObjectRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function isFeatureObject(v: unknown): boolean {
  return isObjectRecord(v) && typeof v.type === "string" && v.type.toLowerCase() === "feature";
}

function splitDelimited(content: string, delim: string): string[][] {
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
    } else if (ch === delim) {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      field = "";
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
    } else if (ch === "\r") {
      // ignore CR in CRLF
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim().length > 0)) rows.push(row);
  }
  return rows;
}

function countDelimitersOutsideQuotes(line: string, delim: string): number {
  let count = 0;
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === delim) count++;
  }
  return count;
}

function sniffDelimiter(content: string): string | null {
  const firstLine = content.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  const candidates = ["\t", ";", ","];
  let best: { delim: string; count: number } | null = null;
  for (const delim of candidates) {
    const count = countDelimitersOutsideQuotes(firstLine, delim);
    if (count > 0 && (!best || count > best.count)) best = { delim, count };
  }
  return best?.delim ?? null;
}

function parseDelimitedInput(
  content: string,
  delim: string,
  detectedFormat: string,
  issues: string[],
  parseActions: string[],
): ParsedInput | null {
  const matrix = splitDelimited(content, delim);
  if (matrix.length === 0) return null;
  const headers = matrix[0].map((h) => h.trim());
  let maxCols = headers.length;
  for (let i = 1; i < matrix.length; i++) maxCols = Math.max(maxCols, matrix[i].length);
  if (maxCols > headers.length) {
    for (let i = headers.length; i < maxCols; i++) headers.push(`column_${i + 1}`);
    issues.push(`Header row expanded with ${maxCols - headers.length} generated column name(s) for wider data rows.`);
  }
  const seenHeaders = new Map<string, number>();
  const uniqueHeaders = headers.map((h, idx) => {
    const name = h || `column_${idx + 1}`;
    const count = seenHeaders.get(name.toLowerCase()) ?? 0;
    if (count > 0) {
      issues.push(`Duplicate header name "${name}" disambiguated.`);
      seenHeaders.set(name.toLowerCase(), count + 1);
      return `${name}_${count + 1}`;
    }
    seenHeaders.set(name.toLowerCase(), 1);
    return name;
  });

  const rows: Array<Record<string, unknown>> = [];
  for (let r = 1; r < matrix.length; r++) {
    const cols = matrix[r];
    const rec: Record<string, unknown> = {};
    for (let c = 0; c < uniqueHeaders.length; c++) {
      rec[uniqueHeaders[c]] = cols[c] ?? "";
    }
    rows.push(rec);
  }
  if (delim === "\t") {
    parseActions.push("Normalized tab-separated input into canonical comma CSV.");
  } else if (delim === ";") {
    parseActions.push("Normalized semicolon-delimited input into canonical comma CSV.");
  }
  return {
    dataType: delim === "\t" ? "TSV" : "CSV",
    preferredFormat: "CSV",
    mode: "records",
    rows,
    rawRowCount: matrix.length - 1,
    wrapperKey: null,
    columns: uniqueHeaders,
    issues,
    parseActions,
    malformedLines: 0,
    hadMalformed: false,
    wasText: detectedFormat === "TEXT",
  };
}

function parseKeyValueText(content: string): ParsedInput | null {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  const kvRe = /^\s*([A-Za-z_][A-Za-z0-9 _.-]*?)\s*[=:]\s*(.*)$/;
  const parsedLines: Array<Record<string, string>> = [];
  for (const line of lines) {
    const m = line.match(kvRe);
    if (!m) return null;
    parsedLines.push({ [m[1].trim()]: m[2].trim() });
  }
  if (parsedLines.length === 0) return null;
  const allKeys = new Set<string>();
  for (const rec of parsedLines) for (const k of Object.keys(rec)) allKeys.add(k);
  const uniform = parsedLines.length >= 2 && parsedLines.every((rec) => Object.keys(rec).length === allKeys.size);
  const rows = parsedLines.map((rec, idx) => {
    if (uniform) return rec;
    return { line: idx + 1, ...rec };
  });
  return {
    dataType: "TEXT",
    preferredFormat: uniform ? "CSV" : "JSON",
    mode: "records",
    rows,
    rawRowCount: rows.length,
    wrapperKey: null,
    columns: uniform ? Array.from(allKeys) : ["line", ...Array.from(allKeys)],
    issues: ["Unstructured key/value text parsed into tabular records."],
    parseActions: ["Parsed key=value text lines into records."],
    malformedLines: 0,
    hadMalformed: false,
    wasText: true,
  };
}

function parseTextRecords(content: string): ParsedInput {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const rows = lines.map((line) => ({ line }));
  return {
    dataType: "TEXT",
    preferredFormat: "JSON",
    mode: "records",
    rows,
    rawRowCount: rows.length,
    wrapperKey: null,
    columns: ["line"],
    issues: ["Unstructured text payload normalized to line records."],
    parseActions: ["Converted unstructured text lines into structured records."],
    malformedLines: 0,
    hadMalformed: false,
    wasText: true,
  };
}

function parseJsonRoot(root: unknown, rawText: string): ParsedInput {
  const issues: string[] = [];
  const parseActions: string[] = [];

  if (isObjectRecord(root) && typeof root.type === "string") {
    const typ = root.type.toLowerCase();
    if (typ === "featurecollection" && Array.isArray(root.features)) {
      const features = root.features.filter(isObjectRecord);
      if (features.length !== root.features.length) {
        issues.push(`${root.features.length - features.length} non-object GeoJSON feature entry(ies) dropped.`);
      }
      return {
        dataType: "GEOJSON",
        preferredFormat: "GEOJSON",
        mode: "geojson",
        rows: [],
        rawRowCount: features.length,
        geoFeatures: features,
        wrapperKey: null,
        columns: [],
        issues,
        parseActions,
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }
    if (typ === "feature") {
      return {
        dataType: "GEOJSON",
        preferredFormat: "GEOJSON",
        mode: "geojson",
        rows: [],
        rawRowCount: 1,
        geoFeatures: [root],
        wrapperKey: null,
        columns: [],
        issues,
        parseActions,
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }
  }

  if (Array.isArray(root)) {
    if (root.length === TOTAL_CELLS && root.every((v) => typeof v === "number" && Number.isFinite(v))) {
      return {
        dataType: "JSON",
        preferredFormat: "JSON",
        mode: "grid",
        rows: [],
        rawRowCount: root.length,
        gridRoot: { elevation: root },
        wrapperKey: null,
        columns: [],
        issues,
        parseActions: ["Interpreted 4,096-element numeric JSON array as an elevation grid."],
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }
    if (root.length > 0 && root.every(isFeatureObject)) {
      return {
        dataType: "GEOJSON",
        preferredFormat: "GEOJSON",
        mode: "geojson",
        rows: [],
        rawRowCount: root.length,
        geoFeatures: root as Array<Record<string, unknown>>,
        wrapperKey: null,
        columns: [],
        issues,
        parseActions,
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }
    const rows = root.map((item) => (isObjectRecord(item) ? item : { value: item }));
    const columns = new Set<string>();
    for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
    return {
      dataType: "JSON",
      preferredFormat: "JSON",
      mode: "records",
      rows,
      rawRowCount: root.length,
      wrapperKey: null,
      columns: Array.from(columns),
      issues,
      parseActions,
      malformedLines: 0,
      hadMalformed: false,
      wasText: false,
    };
  }

  if (isObjectRecord(root)) {
    const entries = Object.entries(root);
    const gridArrayKey = entries.find(
      ([k, v]) =>
        Array.isArray(v) &&
        ["elevation", "slopedeg", "aspectdeg", "vegetation", "burnablemask", "fuelload"].includes(normalizeToken(k)),
    );
    if (gridArrayKey) {
      const maxLen = entries.reduce((max, [, v]) => (Array.isArray(v) ? Math.max(max, v.length) : max), 1);
      return {
        dataType: "JSON",
        preferredFormat: "JSON",
        mode: "grid",
        rows: [],
        rawRowCount: maxLen,
        gridRoot: root,
        wrapperKey: null,
        columns: [],
        issues,
        parseActions: ["Detected JSON raster/grid object layout."],
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }

    const preferredRecordKeys = [
      "weatherseries",
      "weather",
      "waterstagingpoints",
      "waterpoints",
      "assets",
      "firmsdetections",
      "detections",
      "records",
      "rows",
      "items",
      "data",
      "results",
      "observations",
      "readings",
      "events",
      "samples",
      "chips",
      "features",
    ];
    let chosenKey: string | null = null;
    let chosenVal: unknown[] | null = null;
    for (const wanted of preferredRecordKeys) {
      const hit = entries.find(([k, v]) => Array.isArray(v) && normalizeToken(k) === wanted);
      if (hit) {
        chosenKey = hit[0];
        chosenVal = hit[1] as unknown[];
        break;
      }
    }
    if (!chosenVal) {
      const hit = entries.find(
        ([, v]) => Array.isArray(v) && v.some((item) => isObjectRecord(item) || Array.isArray(item)),
      );
      if (hit) {
        chosenKey = hit[0];
        chosenVal = hit[1] as unknown[];
      }
    }
    if (chosenKey && chosenVal) {
      if (chosenVal.length > 0 && chosenVal.every(isFeatureObject)) {
        return {
          dataType: "GEOJSON",
          preferredFormat: "GEOJSON",
          mode: "geojson",
          rows: [],
          rawRowCount: chosenVal.length,
          geoFeatures: chosenVal as Array<Record<string, unknown>>,
          wrapperKey: null,
          columns: [],
          issues,
          parseActions: ["Extracted GeoJSON features array into FeatureCollection."],
          malformedLines: 0,
          hadMalformed: false,
          wasText: false,
        };
      }
      const rows = chosenVal.map((item) => (isObjectRecord(item) ? item : { value: item }));
      const columns = new Set<string>();
      for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
      return {
        dataType: "JSON",
        preferredFormat: "JSON",
        mode: "records",
        rows,
        rawRowCount: chosenVal.length,
        wrapperKey: chosenKey,
        columns: Array.from(columns),
        issues,
        parseActions,
        malformedLines: 0,
        hadMalformed: false,
        wasText: false,
      };
    }

    // Single record object
    return {
      dataType: "JSON",
      preferredFormat: "JSON",
      mode: "records",
      rows: [root],
      rawRowCount: 1,
      wrapperKey: null,
      columns: Object.keys(root),
      issues,
      parseActions,
      malformedLines: 0,
      hadMalformed: false,
      wasText: false,
    };
  }

  // JSON primitive root
  return {
    dataType: "JSON",
    preferredFormat: "JSON",
    mode: "records",
    rows: [{ value: root }],
    rawRowCount: 1,
    wrapperKey: null,
    columns: ["value"],
    issues,
    parseActions: ["Wrapped primitive JSON payload as a single record."],
    malformedLines: 0,
    hadMalformed: false,
    wasText: false,
  };
}

function tryParseJsonl(content: string): ParsedInput | null {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return null;
  const rows: Array<Record<string, unknown>> = [];
  const issues: string[] = [];
  let malformed = 0;
  for (const line of lines) {
    try {
      const parsed = JSON.parse(line) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) rows.push(isObjectRecord(item) ? item : { value: item });
      } else if (isObjectRecord(parsed)) {
        rows.push(parsed);
      } else {
        rows.push({ value: parsed });
      }
    } catch {
      malformed++;
    }
  }
  if (rows.length === 0) return null;
  if (malformed > 0) {
    issues.push(`Recovered ${rows.length} JSONL record(s); skipped ${malformed} malformed line(s).`);
  }
  const columns = new Set<string>();
  for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
  return {
    dataType: "JSONL",
    preferredFormat: "JSON",
    mode: "records",
    rows,
    rawRowCount: rows.length + malformed,
    wrapperKey: null,
    columns: Array.from(columns),
    issues,
    parseActions: ["Normalized JSON Lines payload into a canonical JSON record array."],
    malformedLines: malformed,
    hadMalformed: malformed > 0,
    wasText: false,
  };
}

function parseUnknownInput(content: string, ml: UnknownDataMlIdentification): ParsedInput {
  const trimmed = content.replace(/^\uFEFF/, "").trim();
  const detected = ml.detectedFormat;
  const issues: string[] = [];
  const parseActions: string[] = [];

  if (trimmed.length === 0) {
    return {
      dataType: "TEXT",
      preferredFormat: "JSON",
      mode: "records",
      rows: [],
      rawRowCount: 0,
      wrapperKey: null,
      columns: [],
      issues: ["Input payload was empty after trimming whitespace."],
      parseActions: [],
      malformedLines: 0,
      hadMalformed: false,
      wasText: true,
    };
  }

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const root = JSON.parse(trimmed) as unknown;
      return parseJsonRoot(root, trimmed);
    } catch {
      const jsonl = tryParseJsonl(content);
      if (jsonl) return jsonl;
      issues.push("Malformed JSON payload recovered as line records.");
    }
  }

  if (detected === "JSONL" || detected === "GEOJSON") {
    const jsonl = tryParseJsonl(content);
    if (jsonl) return jsonl;
    if (detected === "GEOJSON" && !issues.some((i) => i.includes("Malformed JSON"))) {
      issues.push("Malformed GeoJSON payload recovered as line records.");
    }
  }

  const delim = sniffDelimiter(trimmed);
  const nonEmptyLines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (delim && (detected === "CSV" || nonEmptyLines.length >= 2)) {
    const parsed = parseDelimitedInput(content, delim, detected, issues, parseActions);
    if (parsed) {
      if (issues.some((i) => i.includes("Malformed"))) parsed.hadMalformed = true;
      return parsed;
    }
  }

  if (detected === "CSV" && nonEmptyLines.length === 1 && delim) {
    const parsed = parseDelimitedInput(content, delim, detected, issues, parseActions);
    if (parsed) return parsed;
  }

  const kv = parseKeyValueText(content);
  if (kv) {
    if (issues.length > 0) kv.issues = [...issues, ...kv.issues];
    return kv;
  }

  const text = parseTextRecords(content);
  if (issues.length > 0) {
    text.issues = [...issues, ...text.issues];
    text.hadMalformed = issues.some((i) => i.includes("Malformed"));
  }
  return text;
}

// ---- Domain resolution, sorting, ordering ----

function keysLookWeather(rows: Array<Record<string, unknown>>): boolean {
  return rows.some((r) => {
    const keys = new Set(Object.keys(r).map(normalizeToken));
    const wind = ["windspeedmps", "windspeed", "wind", "ws", "ws10m"].some((k) => keys.has(k));
    const temp = ["temperaturec", "temp", "tempc", "t2m"].some((k) => keys.has(k));
    return wind && temp;
  });
}

function rowsLookFirms(rows: Array<Record<string, unknown>>): boolean {
  return rows.some((r) => {
    const keys = new Set(Object.keys(r).map(normalizeToken));
    const hasBright = ["brightti4k", "brightti4", "brightt14", "frpmw", "frp"].some((k) => keys.has(k));
    const hasCoord =
      (keys.has("lat") || keys.has("latitude")) && (keys.has("lon") || keys.has("lng") || keys.has("longitude"));
    return hasBright && hasCoord;
  });
}

function resolveDomainCategory(
  ml: UnknownDataMlIdentification,
  rows: Array<Record<string, unknown>>,
  gridRoot?: Record<string, unknown>,
): AntigravityDomainCategory {
  if (gridRoot) {
    const elev = gridRoot.elevation;
    if (Array.isArray(elev) && elev.length === TOTAL_CELLS && elev.every((v) => typeof v === "number" && Number.isFinite(v))) {
      return "GRID_LAYER";
    }
  }
  if (ml.available && !ml.isOutOfDistribution) {
    const mapped = ML_CLASS_TO_DOMAIN[ml.predictedClass];
    if (mapped) return mapped;
  }
  // When ML confidence is low/OOD, fall back to structural schema detection
  // rather than discarding payloads with clear domain columns.
  if (gridRoot) return "GRID_LAYER";
  if (rowsLookFirms(rows)) return "FIRE_PERIMETER";
  if (keysLookWeather(rows)) return "WEATHER_SERIES";
  if (
    rows.some((r) => {
      const k = new Set(Object.keys(r).map(normalizeToken));
      return k.has("capacityliters") || k.has("flowratelpm") || k.has("pointid");
    })
  ) {
    return "WATER_POINTS";
  }
  if (
    rows.some((r) => {
      const k = new Set(Object.keys(r).map(normalizeToken));
      return (k.has("assets") || k.has("assetid")) && (k.has("priorityweight") || k.has("populationatrisk") || k.has("name"));
    })
  ) {
    return "PROTECTED_ASSETS";
  }
  return "UNKNOWN";
}

interface SortPlan {
  sortKeys: string[];
  compare: (a: Record<string, unknown>, b: Record<string, unknown>) => number;
}

function monthRank(val: unknown): number {
  if (typeof val === "number") return val;
  const s = String(val ?? "").trim().toLowerCase();
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const idx = months.findIndex((m) => s === m || s.startsWith(m));
  if (idx >= 0) return idx + 1;
  const n = Number(s);
  return Number.isFinite(n) ? n : 99;
}

function weekdayRank(val: unknown): number {
  if (typeof val === "number") return val;
  const s = String(val ?? "").trim().toLowerCase();
  const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const idx = days.findIndex((d) => s === d || s.startsWith(d));
  if (idx >= 0) return idx;
  const n = Number(s);
  return Number.isFinite(n) ? n : 99;
}

function compareValues(a: unknown, b: unknown, key: string): number {
  if (a === null || a === undefined || a === "") return b === null || b === undefined || b === "" ? 0 : 1;
  if (b === null || b === undefined || b === "") return -1;
  if (key === "month") return monthRank(a) - monthRank(b);
  if (key === "day") {
    const ar = weekdayRank(a);
    const br = weekdayRank(b);
    if (ar < 99 || br < 99) return ar - br;
  }
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  if (typeof a === "number" && typeof b === "string") {
    const bn = parseStrictNumeric(b);
    if (bn !== null) return a - bn;
  }
  if (typeof a === "string" && typeof b === "number") {
    const an = parseStrictNumeric(a);
    if (an !== null) return an - b;
  }
  return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
}

function presentKeys(rows: Array<Record<string, unknown>>, desired: string[]): string[] {
  const present = new Set<string>();
  for (const r of rows) for (const k of Object.keys(r)) present.add(k);
  return desired.filter((k) => present.has(k));
}

function buildSortPlan(
  mlClass: string,
  domainCategory: AntigravityDomainCategory,
  sampleRows: Array<Record<string, unknown>>,
): SortPlan {
  const plans: Array<{ keys: string[]; dirs: Array<"asc" | "desc"> }> = [];
  if (mlClass === "SFT_DIALOGUE_JSONL") {
    return { sortKeys: [], compare: () => 0 };
  }
  if (domainCategory === "WEATHER_SERIES" || mlClass === "WEATHER_SERIES") {
    let keys = presentKeys(sampleRows, ["tick", "simulatedMinutes", "timestamp", "date", "time"]);
    if (keys.length === 0) keys = presentKeys(sampleRows, ["temperatureC", "relativeHumidityPct"]);
    plans.push({ keys, dirs: keys.map(() => "asc") });
  } else if (domainCategory === "PROTECTED_ASSETS" || mlClass === "PROTECTED_ASSETS") {
    const keys = presentKeys(sampleRows, ["priorityWeight", "populationAtRisk", "assetId", "name"]);
    plans.push({ keys, dirs: ["desc", "desc", "asc", "asc"] });
  } else if (domainCategory === "WATER_POINTS" || mlClass === "WATER_POINTS") {
    const keys = presentKeys(sampleRows, ["capacityLiters", "flowRateLpm", "pointId", "name"]);
    plans.push({ keys, dirs: ["desc", "desc", "asc", "asc"] });
  } else if (domainCategory === "FIRE_PERIMETER" || mlClass === "WILDFIRE_EVENT_FEED") {
    let keys = presentKeys(sampleRows, ["acqDate", "acqTimeUtc", "frpMw"]);
    if (keys.length > 0) {
      plans.push({ keys, dirs: keys.map(() => "desc") });
    } else {
      keys = presentKeys(sampleRows, ["date", "updated", "id", "title", "name"]);
      plans.push({ keys, dirs: keys.map((k) => (k === "id" || k === "title" || k === "name" ? "asc" : "desc")) });
    }
  } else if (domainCategory === "GRID_LAYER" || mlClass === "NDWS_RASTER_CHIP" || mlClass === "GRID_LAYER") {
    let keys = presentKeys(sampleRows, ["row", "col"]);
    if (keys.length === 0) keys = presentKeys(sampleRows, ["sampleIdx", "sampleId", "chipId", "id"]);
    if (keys.length === 0 && sampleRows.length > 0) {
      keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
    }
    plans.push({ keys, dirs: keys.map(() => "asc") });
  } else if (mlClass === "HISTORICAL_FWI_TABULAR") {
    let keys = presentKeys(sampleRows, ["year", "month", "day"]);
    if (keys.length > 0) {
      const rest = presentKeys(sampleRows, ["FWI", "area"]);
      keys = keys.concat(rest);
    } else if (sampleRows.length > 0) {
      keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
    }
    plans.push({ keys, dirs: keys.map(() => "asc") });
  } else {
    let keys = presentKeys(sampleRows, ["row", "col"]);
    if (keys.length === 0 && sampleRows.length > 0) {
      keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
    }
    plans.push({ keys, dirs: keys.map(() => "asc") });
  }

  const specs = plans[0] ?? { keys: [], dirs: [] };
  const sortKeys = specs.keys;
  return {
    sortKeys,
    compare: (a, b) => {
      for (let i = 0; i < specs.keys.length; i++) {
        const key = specs.keys[i];
        const cmp = compareValues(a[key], b[key], key);
        if (cmp !== 0) return specs.dirs[i] === "desc" ? -cmp : cmp;
      }
      return 0;
    },
  };
}

function applySortPlan(rows: Array<Record<string, unknown>>, plan: SortPlan): { rows: Array<Record<string, unknown>>; changed: boolean } {
  if (plan.sortKeys.length === 0 || rows.length <= 1) return { rows, changed: false };
  const decorated = rows.map((row, idx) => ({ row, idx }));
  decorated.sort((a, b) => plan.compare(a.row, b.row) || a.idx - b.idx);
  return {
    rows: decorated.map((d) => d.row),
    changed: decorated.some((d, i) => d.idx !== i),
  };
}

function preferredOrderFor(mlClass: string, domainCategory: AntigravityDomainCategory): string[] {
  if (mlClass === "HISTORICAL_FWI_TABULAR") return FWI_COLUMN_ORDER;
  if (domainCategory === "WEATHER_SERIES" || mlClass === "WEATHER_SERIES") return WEATHER_COLUMN_ORDER;
  if (domainCategory === "PROTECTED_ASSETS" || mlClass === "PROTECTED_ASSETS") return ASSET_COLUMN_ORDER;
  if (domainCategory === "WATER_POINTS" || mlClass === "WATER_POINTS") return WATER_COLUMN_ORDER;
  if (domainCategory === "FIRE_PERIMETER" || mlClass === "WILDFIRE_EVENT_FEED") return FIRMS_COLUMN_ORDER;
  if (domainCategory === "GRID_LAYER" || mlClass === "NDWS_RASTER_CHIP") return GRID_ROW_COLUMN_ORDER;
  return [];
}

function orderRow(row: Record<string, unknown>, preferred: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of preferred) {
    if (k in row) out[k] = row[k];
  }
  for (const k of Object.keys(row).sort()) {
    if (!(k in out)) out[k] = row[k];
  }
  return out;
}

function collectOrderedColumns(rows: Array<Record<string, unknown>>, preferred: string[], fallbackColumns: string[]): string[] {
  const present = new Set<string>();
  if (rows.length > 0) {
    for (const r of rows) for (const k of Object.keys(r)) present.add(k);
  } else {
    for (const raw of fallbackColumns) present.add(canonicalKey(raw));
  }
  const out: string[] = [];
  for (const k of preferred) if (present.has(k)) out.push(k);
  for (const k of Array.from(present).sort()) if (!out.includes(k)) out.push(k);
  return out;
}

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  if (typeof v === "boolean") return v ? "true" : "false";
  const str = typeof v === "string" ? v : JSON.stringify(v);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function serializeCsv(rows: Array<Record<string, unknown>>, columns: string[]): string {
  const header = columns.join(",");
  const lines = rows.map((r) => columns.map((c) => csvCell(r[c])).join(","));
  return [header, ...lines].join("\n");
}

function detectCrs(
  content: string,
  columns: string[],
  isGeoJson: boolean,
  gridRoot?: Record<string, unknown>,
): string | null {
  const head = content.slice(0, 60_000);
  const explicit = head.match(/EPSG\s*[:;_-]?\s*(\d{4,5})/i);
  if (explicit) return `EPSG:${explicit[1]}`;
  const rootCrs = gridRoot?.crs;
  if (typeof rootCrs === "string" && rootCrs.trim()) {
    const embedded = rootCrs.match(/EPSG\s*[:;_-]?\s*(\d{4,5})/i);
    return embedded ? `EPSG:${embedded[1]}` : rootCrs.trim().slice(0, 120);
  }
  if (isGeoJson) return "EPSG:4326";
  const tokens = new Set(columns.map(normalizeToken));
  if ((tokens.has("lat") || tokens.has("latitude")) && (tokens.has("lon") || tokens.has("lng") || tokens.has("longitude"))) {
    return "EPSG:4326";
  }
  if (/wgs\s*84|wgs84|crs84/i.test(head)) return "EPSG:4326";
  return null;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

// ---- Grid normalization ----

function normalizeGridCell(value: unknown, stats: NormStats): unknown {
  if (value === null || value === undefined) {
    stats.missingNormalized++;
    return null;
  }
  if (typeof value === "number") {
    if (Number.isFinite(value)) return value;
    stats.missingNormalized++;
    return null;
  }
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (isMissingString(value)) {
      stats.missingNormalized++;
      return null;
    }
    const trimmed = value.trim();
    if (trimmed !== value) stats.trimmedCells++;
    const n = parseNumericWithUnits(trimmed);
    if (n !== null) return n;
    stats.invalidNumeric.set("grid-cell", (stats.invalidNumeric.get("grid-cell") ?? 0) + 1);
    return null;
  }
  return cleanDeep(value, stats);
}

function normalizeGridRoot(
  root: Record<string, unknown>,
  stats: NormStats,
): { normalized: Record<string, unknown>; rawCount: number; cleanedCount: number } {
  const entries = Object.entries(root);
  entries.sort(([a], [b]) => {
    const ia = GRID_ROOT_ORDER.indexOf(canonicalGridKey(a));
    const ib = GRID_ROOT_ORDER.indexOf(canonicalGridKey(b));
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
  const normalized: Record<string, unknown> = {};
  let maxLen = 0;
  let validLargest = 0;
  for (const [rawKey, rawVal] of entries) {
    const key = canonicalGridKey(rawKey);
    if (key !== rawKey.trim()) stats.headersRenamed.add(rawKey);
    if (Array.isArray(rawVal)) {
      const arr = rawVal.map((v) => normalizeGridCell(v, stats));
      normalized[key] = arr;
      const valid = arr.filter((v) => v !== null).length;
      if (arr.length > maxLen) {
        maxLen = arr.length;
        validLargest = valid;
      }
    } else {
      normalized[key] = normalizePrimitive(rawVal, key, stats);
    }
  }
  const rawCount = maxLen > 0 ? maxLen : 1;
  const cleanedCount = maxLen > 0 ? validLargest : isEmptyRow(normalized) ? 0 : 1;
  return { normalized, rawCount, cleanedCount };
}

// ---- Routing ----

interface RoutingParams {
  ml: UnknownDataMlIdentification | null;
  domainCategory: AntigravityDomainCategory;
  rows: Array<Record<string, unknown>>;
  hasRows: boolean;
  hasFullElevation: boolean;
  sortKeys: string[];
  gateOod: boolean;
}

export function buildCleanRoutingDecision(params: RoutingParams): CleanRoutingDecision {
  const ml = params.ml;
  const mlClass = ml?.predictedClass ?? "UNKNOWN";
  const mlConfidence = round3(ml?.confidence ?? 0);
  const isOutOfDistribution = ml?.isOutOfDistribution ?? false;
  const rows = params.rows;
  const looksFirms = rowsLookFirms(rows);

  let targetSection: CleanRoutingTarget = "metadataOnly";
  let autoApply = false;
  let reason = "";

  if (params.domainCategory === "WEATHER_SERIES") {
    targetSection = "weatherSeries";
    autoApply = params.hasRows;
    reason = "Weather series rows sorted chronologically and normalized to the FIRELINE weatherSeries schema.";
  } else if (params.domainCategory === "PROTECTED_ASSETS") {
    targetSection = "assets";
    autoApply = params.hasRows;
    reason = "Protected assets sorted by priority/population and normalized to the FIRELINE assets schema.";
  } else if (params.domainCategory === "WATER_POINTS") {
    targetSection = "waterStagingPoints";
    autoApply = params.hasRows;
    reason = "Water points sorted by capacity/flow and normalized to the FIRELINE waterStagingPoints schema.";
  } else if (params.domainCategory === "GRID_LAYER") {
    if (params.hasFullElevation) {
      targetSection = "elevation";
      autoApply = true;
      reason = "Complete 4,096-cell numeric elevation array validated for FIRELINE elevation application.";
    } else {
      targetSection = "metadataOnly";
      autoApply = false;
      reason = "Grid/raster layer normalized and archived; FIRELINE elevation application requires a complete 4,096-cell numeric elevation array.";
    }
  } else if (params.domainCategory === "FIRE_PERIMETER") {
    if (looksFirms) {
      targetSection = "firmsDetections";
      autoApply = params.hasRows;
      reason = "NASA FIRMS thermal-anomaly rows sorted by acquisition time/FRP and normalized to the FIRELINE firmsDetections schema.";
    } else {
      targetSection = "metadataOnly";
      autoApply = false;
      reason = "Wildfire event/perimeter feed normalized and archived; no FIRMS thermal-detection columns (bright_ti4/lat/lon) were present to bind to firmsDetections.";
    }
  } else if (params.domainCategory === "SENSOR_TELEMETRY") {
    if (keysLookWeather(rows)) {
      targetSection = "weatherSeries";
      autoApply = params.hasRows;
      reason = "Sensor telemetry normalized as weather observations for the FIRELINE weatherSeries schema.";
    } else {
      targetSection = "metadataOnly";
      autoApply = false;
      reason = "Sensor telemetry normalized and archived; no weather-series columns detected for automatic layer application.";
    }
  } else if (params.domainCategory === "TABULAR_GENERIC") {
    targetSection = "metadataOnly";
    autoApply = false;
    reason =
      mlClass === "HISTORICAL_FWI_TABULAR"
        ? "Historical FWI/tabular dataset cleaned, sorted, and archived; active FIRELINE dataset unchanged."
        : "Tabular dataset cleaned, sorted, and archived; no direct FIRELINE layer slot matched.";
  } else {
    targetSection = "metadataOnly";
    autoApply = false;
    reason = `Payload classified as ${mlClass} (${Math.round(mlConfidence * 100)}%) and archived; no FIRELINE layer schema matched (manual review required).`;
  }

  if (targetSection !== "metadataOnly" && !params.hasRows) {
    targetSection = "metadataOnly";
    autoApply = false;
    reason = "No valid data rows were recovered; normalized artifact archived only.";
  }

  if (params.gateOod && Boolean(ml?.available) && ml!.isOutOfDistribution) {
    if (targetSection === "metadataOnly") {
      autoApply = false;
      reason = `Out-of-distribution payload (ML ${mlClass}, ${Math.round(mlConfidence * 100)}%) isolated in the cleaned archive for manual review; active dataset unchanged.`;
    } else {
      reason = `${reason} ML confidence (${Math.round(mlConfidence * 100)}%) was below the OOD threshold; route confirmed by detected schema fields.`;
    }
  }

  return {
    mlClass,
    mlConfidence,
    isOutOfDistribution,
    targetSection,
    sortKeys: params.sortKeys,
    autoApply,
    applied: false,
    reason,
  };
}

// ---- Main local cleaner ----

export interface LocalMlCleanResult {
  analysis: AntigravityCleanOutput;
  mlIdentification: UnknownDataMlIdentification;
  routing: CleanRoutingDecision;
  durationMs: number;
}

function limitList(items: string[], max = 20, maxLen = 400): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const clean = item.trim().slice(0, maxLen);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

export function cleanUnknownDataLocally(params: {
  fileName: string;
  content: string;
  mlIdentification?: UnknownDataMlIdentification;
  inspectReport?: { duplicateRows?: number; missingValues?: number };
}): LocalMlCleanResult {
  const t0 = performance.now();
  const safeName = sanitizeUploadFileName(params.fileName);
  const ml = params.mlIdentification ?? identifyUnknownDatasetMl(safeName, params.content);
  const parsed = parseUnknownInput(params.content, ml);
  const issues: string[] = [...parsed.issues];
  const actions: string[] = [...parsed.parseActions];
  const stats = createNormStats();

  const mlClass = ml.predictedClass;
  let domainCategory: AntigravityDomainCategory;
  let cleanedFormat: PreferredFormat = parsed.preferredFormat;
  let cleanedContent = "";
  let rowCountBefore = parsed.rawRowCount;
  let rowCountAfter = 0;
  let sortKeys: string[] = [];
  let hasFullElevation = false;
  let crsDetected: string | null = null;
  let rowsForRouting: Array<Record<string, unknown>> = [];

  let removedDuplicates = 0;
  let emptyDropped = 0;
  let blockedReason: string | null = null;

  if (parsed.mode === "grid") {
    const root = parsed.gridRoot ?? {};
    domainCategory = resolveDomainCategory(ml, [], root);
    const gridRes = normalizeGridRoot(root, stats);
    const normalizedRoot = gridRes.normalized;
    rowCountBefore = gridRes.rawCount;
    rowCountAfter = gridRes.cleanedCount;
    const elev = normalizedRoot.elevation;
    hasFullElevation =
      Array.isArray(elev) &&
      elev.length === TOTAL_CELLS &&
      elev.every((v) => typeof v === "number" && Number.isFinite(v));
    cleanedFormat = "JSON";
    cleanedContent = JSON.stringify(normalizedRoot);
    crsDetected = detectCrs(params.content, [], false, normalizedRoot);
    domainCategory = resolveDomainCategory(ml, [], normalizedRoot);
    if (stats.headersRenamed.size > 0) {
      actions.push(`Canonicalized ${stats.headersRenamed.size} grid field name(s) to FIRELINE schema.`);
    }
    actions.push(
      hasFullElevation
        ? "Validated complete 4,096-cell numeric elevation array."
        : "Normalized JSON grid-layer keys and numeric arrays.",
    );
  } else if (parsed.mode === "geojson") {
    domainCategory = resolveDomainCategory(ml, []);
    const rawFeatures = parsed.geoFeatures ?? [];
    const featureEntries: Array<{
      props: Record<string, unknown>;
      feature: Record<string, unknown>;
      idx: number;
    }> = [];
    let missingProps = 0;
    for (let idx = 0; idx < rawFeatures.length; idx++) {
      const rawFeature = rawFeatures[idx];
      const rawProps = isObjectRecord(rawFeature.properties) ? rawFeature.properties : {};
      if (!isObjectRecord(rawFeature.properties)) missingProps++;
      const props = normalizeRow(rawProps, stats);
      const geometry =
        rawFeature.geometry === null || rawFeature.geometry === undefined
          ? null
          : cleanDeep(rawFeature.geometry, stats);
      const id = typeof rawFeature.id === "string" || typeof rawFeature.id === "number" ? rawFeature.id : undefined;
      const feature: Record<string, unknown> = {
        type: "Feature",
        ...(id !== undefined ? { id } : {}),
        properties: props,
        geometry,
      };
      featureEntries.push({ props, feature, idx });
    }
    if (missingProps > 0) {
      issues.push(`${missingProps} GeoJSON feature(s) were missing a properties object and defaulted to empty properties.`);
    }
    const deduped: typeof featureEntries = [];
    const seenFeatures = new Set<string>();
    for (const entry of featureEntries) {
      const sig = stableStringify(entry.feature);
      if (seenFeatures.has(sig)) {
        removedDuplicates++;
        continue;
      }
      seenFeatures.add(sig);
      deduped.push(entry);
    }
    const propsRows = deduped.map((d) => d.props);
    const sortPlan = buildSortPlan(mlClass, domainCategory, propsRows);
    sortKeys = sortPlan.sortKeys;
    let changed = false;
    if (sortPlan.sortKeys.length > 0 && deduped.length > 1) {
      const originalOrder = deduped.map((d) => d.idx);
      deduped.sort((a, b) => sortPlan.compare(a.props, b.props) || a.idx - b.idx);
      changed = deduped.some((d, i) => d.idx !== originalOrder[i]);
    }
    const preferred = preferredOrderFor(mlClass, domainCategory);
    const features = deduped.map((entry) => ({
      ...entry.feature,
      properties: orderRow(entry.props, preferred),
    }));
    rowsForRouting = propsRows;
    rowCountAfter = features.length;
    cleanedFormat = "GEOJSON";
    cleanedContent = JSON.stringify({ type: "FeatureCollection", features });
    crsDetected = detectCrs(params.content, [], true);
    actions.push("Canonicalized GeoJSON FeatureCollection features, geometry, and properties.");
    if (sortPlan.sortKeys.length > 0) {
      actions.push(
        `${changed ? "Sorted" : "Verified sort order of"} ${features.length} GeoJSON feature(s) by ${sortKeys.join(", ")}.`,
      );
    }
  } else {
    const normalizedRows = parsed.rows.map((r) => normalizeRow(r, stats));
    const nonEmptyRows = normalizedRows.filter((r) => !isEmptyRow(r));
    emptyDropped = normalizedRows.length - nonEmptyRows.length;
    inferNumericColumns(nonEmptyRows, stats);
    const deduped = dedupeRecords(nonEmptyRows);
    removedDuplicates = deduped.removed;
    domainCategory = resolveDomainCategory(ml, deduped.rows);
    const sortPlan = buildSortPlan(mlClass, domainCategory, deduped.rows);
    sortKeys = sortPlan.sortKeys;
    const sorted = applySortPlan(deduped.rows, sortPlan);
    const preferred = preferredOrderFor(mlClass, domainCategory);
    const orderedRows = sorted.rows.map((r) => orderRow(r, preferred));
    rowsForRouting = orderedRows;
    rowCountAfter = orderedRows.length;
    cleanedFormat = parsed.preferredFormat;
    const fallbackColumns = parsed.wrapperKey === null ? parsed.columns : [];
    const columns = collectOrderedColumns(orderedRows, preferred, fallbackColumns);

    if (cleanedFormat === "CSV") {
      cleanedContent = serializeCsv(orderedRows, columns);
    } else if (parsed.wrapperKey) {
      const wrapperKey = SUPPORTED_WRAPPER_KEYS.has(parsed.wrapperKey) ? parsed.wrapperKey : "records";
      if (wrapperKey !== parsed.wrapperKey && parsed.wrapperKey !== "records") {
        actions.push(`Mapped JSON array key "${parsed.wrapperKey}" to canonical "records" container.`);
      }
      cleanedContent = JSON.stringify({ [wrapperKey]: orderedRows });
    } else {
      cleanedContent = JSON.stringify(orderedRows);
    }
    crsDetected = detectCrs(params.content, columns, false);
    if (sortPlan.sortKeys.length > 0) {
      actions.push(
        `${sorted.changed ? "Sorted" : "Verified sort order of"} ${orderedRows.length} record(s) by ${sortKeys.join(", ")}.`,
      );
    }
  }

  // Common normalization reporting
  if (stats.headersRenamed.size > 0) {
    issues.push(`${stats.headersRenamed.size} non-canonical header/field name(s) normalized to FIRELINE camelCase.`);
    actions.push(`Canonicalized ${stats.headersRenamed.size} header/field name(s).`);
  }
  if (stats.missingNormalized > 0) {
    issues.push(
      `${stats.missingNormalized} missing/NaN/-9999 value(s) normalized to ${cleanedFormat === "CSV" ? "empty CSV cells" : "null"}.`,
    );
    actions.push(
      `Standardized missing markers to ${cleanedFormat === "CSV" ? "empty CSV cells" : "null"}.`,
    );
  }
  if (emptyDropped > 0) {
    issues.push(`${emptyDropped} empty record(s) dropped.`);
    actions.push(`Removed ${emptyDropped} empty record(s).`);
  }
  if (removedDuplicates > 0) {
    issues.push(`${removedDuplicates} duplicate record(s) removed.`);
    actions.push(`Deduplicated ${removedDuplicates} exact duplicate record(s).`);
  }
  if (stats.invalidNumeric.size > 0) {
    const detail = Array.from(stats.invalidNumeric.entries())
      .slice(0, 6)
      .map(([field, count]) => `${field} (${count})`)
      .join(", ");
    const total = Array.from(stats.invalidNumeric.values()).reduce((a, b) => a + b, 0);
    issues.push(`${total} invalid numeric value(s) normalized to null: ${detail}.`);
    actions.push("Normalized invalid numeric values to missing/null markers.");
  }
  if (stats.trimmedCells > 0) {
    actions.push(`Trimmed ${stats.trimmedCells} whitespace-padded field value(s).`);
  }
  if (stats.booleansNormalized > 0) {
    actions.push(`Canonicalized ${stats.booleansNormalized} boolean token(s).`);
  }
  if (stats.numericInferred.size > 0) {
    actions.push(`Inferred numeric types for ${stats.numericInferred.size} column(s): ${Array.from(stats.numericInferred).slice(0, 8).join(", ")}.`);
  }
  if (parsed.wasText) {
    // already noted in issues/actions
  }
  if (blockedReason) actions.push(blockedReason);

  const rawDirty =
    stats.missingNormalized > 0 ||
    removedDuplicates > 0 ||
    emptyDropped > 0 ||
    stats.invalidNumeric.size > 0 ||
    parsed.malformedLines > 0 ||
    parsed.hadMalformed ||
    parsed.wasText;
  const partially =
    !rawDirty &&
    (stats.headersRenamed.size > 0 ||
      stats.trimmedCells > 0 ||
      stats.booleansNormalized > 0 ||
      parsed.parseActions.length > 0);
  const inputCondition: AntigravityInputCondition = rawDirty
    ? "RAW_DIRTY"
    : partially
      ? "PARTIALLY_CLEANED"
      : "CLEANED";

  const hasRows = parsed.mode === "geojson" ? rowCountAfter > 0 : parsed.mode === "grid" ? rowCountAfter > 0 : rowCountAfter > 0;
  const routing = buildCleanRoutingDecision({
    ml,
    domainCategory,
    rows: rowsForRouting,
    hasRows,
    hasFullElevation,
    sortKeys,
    gateOod: true,
  });

  const penalty =
    Math.min(0.35, removedDuplicates > 0 ? 0.04 : 0) +
    Math.min(0.08, stats.missingNormalized > 0 ? 0.04 : 0) +
    (stats.invalidNumeric.size > 0 ? 0.04 : 0) +
    (parsed.malformedLines > 0 ? 0.08 : 0) +
    (parsed.hadMalformed ? 0.06 : 0) +
    (parsed.wasText ? 0.08 : 0);
  const baseConfidence = ml.available ? ml.confidence : 0.55;
  const confidence = round3(clamp01(Math.max(0.05, baseConfidence - penalty)));

  const summaryParts = [
    `ML classified ${safeName} as ${ml.predictedClass}${ml.available ? ` (${Math.round(ml.confidence * 100)}% confidence)` : " (heuristic fallback)"} from ${parsed.dataType}.`,
    `${rowCountBefore} → ${rowCountAfter} record(s) normalized as ${domainCategory}.`,
    `Route: ${routing.targetSection}${routing.autoApply ? " (auto-apply)" : " (archive/manual review)"}.`,
  ];

  const analysisRaw: AntigravityCleanOutput = {
    dataType: parsed.dataType.slice(0, 60),
    domainCategory,
    inputCondition,
    summary: summaryParts.join(" ").slice(0, 2000),
    issuesFound: limitList(issues, 20, 400),
    cleaningActions: limitList(actions, 20, 400),
    crsDetected: crsDetected ? crsDetected.slice(0, 120) : null,
    cleanedFormat,
    cleanedContent,
    rowCountBefore: Math.max(0, Math.min(1_000_000, Math.round(rowCountBefore))),
    rowCountAfter: Math.max(0, Math.min(1_000_000, Math.round(rowCountAfter))),
    confidence,
  };
  const analysis = AntigravityCleanOutputSchema.parse(analysisRaw);

  return {
    analysis,
    mlIdentification: ml,
    routing,
    durationMs: Math.max(1, Math.round(performance.now() - t0)),
  };
}

// Route an already-cleaned output (e.g. from the optional Antigravity CLI) using the same
// ML class + schema-aware targeting rules.
export function routeCleanedAnalysis(
  analysis: AntigravityCleanOutput,
  mlIdentification: UnknownDataMlIdentification,
): CleanRoutingDecision {
  let rows: Array<Record<string, unknown>> = [];
  let hasFullElevation = false;
  if (analysis.cleanedFormat === "CSV") {
    const matrix = splitDelimited(analysis.cleanedContent, ",");
    if (matrix.length >= 1) {
      const headers = matrix[0].map((h) => canonicalKey(h));
      for (let r = 1; r < matrix.length; r++) {
        const rec: Record<string, unknown> = {};
        for (let c = 0; c < headers.length; c++) rec[headers[c]] = matrix[r][c] ?? "";
        rows.push(rec);
      }
    }
  } else {
    try {
      const parsed = JSON.parse(analysis.cleanedContent) as unknown;
      if (Array.isArray(parsed)) {
        rows = parsed.filter(isObjectRecord);
      } else if (isObjectRecord(parsed)) {
        if (parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
          rows = parsed.features.filter(isObjectRecord).map((f) => {
            const props = isObjectRecord(f.properties) ? f.properties : {};
            const geom = isObjectRecord(f.geometry) ? f.geometry : null;
            const coords = Array.isArray(geom?.coordinates) ? geom.coordinates : null;
            return {
              ...props,
              ...(typeof coords?.[0] === "number" && typeof coords?.[1] === "number"
                ? { lon: coords[0], lat: coords[1] }
                : {}),
            };
          });
        } else {
          for (const key of Object.keys(parsed)) {
            const arr = parsed[key];
            if (Array.isArray(arr) && arr.some(isObjectRecord)) {
              rows = arr.filter(isObjectRecord);
              break;
            }
          }
          const elev = parsed.elevation;
          hasFullElevation =
            Array.isArray(elev) &&
            elev.length === TOTAL_CELLS &&
            elev.every((v) => typeof v === "number" && Number.isFinite(v));
          if (rows.length === 0 && !hasFullElevation) rows = [parsed];
        }
      }
    } catch {
      rows = [];
    }
  }

  const domainCategory = analysis.domainCategory;
  let sortKeys: string[] = [];
  if (mlIdentification.predictedClass === "SFT_DIALOGUE_JSONL") {
    sortKeys = [];
  } else if (domainCategory === "WEATHER_SERIES") {
    sortKeys = presentKeys(rows, ["tick", "simulatedMinutes", "timestamp", "date", "time"]);
  } else if (domainCategory === "PROTECTED_ASSETS") {
    sortKeys = presentKeys(rows, ["priorityWeight", "populationAtRisk", "assetId", "name"]);
  } else if (domainCategory === "WATER_POINTS") {
    sortKeys = presentKeys(rows, ["capacityLiters", "flowRateLpm", "pointId", "name"]);
  } else if (domainCategory === "FIRE_PERIMETER") {
    sortKeys = presentKeys(rows, ["acqDate", "acqTimeUtc", "frpMw"]);
  } else if (domainCategory === "GRID_LAYER") {
    sortKeys = presentKeys(rows, ["row", "col"]);
  } else if (mlIdentification.predictedClass === "HISTORICAL_FWI_TABULAR") {
    sortKeys = presentKeys(rows, ["year", "month", "day", "FWI", "area"]);
  }

  const hasRows = analysis.cleanedFormat === "JSON" && hasFullElevation ? true : rows.length > 0 || analysis.rowCountAfter > 0;
  return buildCleanRoutingDecision({
    ml: mlIdentification,
    domainCategory,
    rows,
    hasRows,
    hasFullElevation,
    sortKeys,
    gateOod: false,
  });
}

// Export helper for server apply checks (kept here so routing and cleaner stay aligned).
export function sourceFileSuggestsArchive(fileName: string): boolean {
  return /archive/i.test(fileName);
}
