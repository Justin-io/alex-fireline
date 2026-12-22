# Line-by-Line Atlas: `server/localMlCleaner.ts`

- **File**: [`server/localMlCleaner.ts`](../../server/localMlCleaner.ts)
- **Total Lines**: `1920`
- **Imports**: `3` · **Types/Interfaces/Enums**: `6` · **Functions/Classes/Components**: `50` · **Constants**: `16`



## Imports
- `L6–L14`: `import {   AntigravityCleanOutputSchema,   type AntigravityCleanOutput,   type AntigravityDomainCategory,   type AntigravityInputCondition,   typ`
- `L15–L15`: `import { GRID_HEIGHT, GRID_WIDTH, TOTAL_CELLS } from "../src/core/contracts";`
- `L16–L16`: `import { identifyUnknownDatasetMl, type UnknownDataMlIdentification } from "./mlEngine";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L18–L18` | `export LOCAL_ML_MAX_INPUT_BYTES` | `export const LOCAL_ML_MAX_INPUT_BYTES = 500_000;` |
| `L26–L83` | `HEADER_ALIAS_GROUPS` | `const HEADER_ALIAS_GROUPS: Record<string, string[]> = {` |
| `L85–L85` | `HEADER_CANONICAL` | `const HEADER_CANONICAL = new Map<string, string>();` |
| `L108–L108` | `GRID_KEY_MAP` | `const GRID_KEY_MAP = new Map<string, string>();` |
| `L149–L189` | `NUMERIC_FIELDS` | `const NUMERIC_FIELDS = new Set([` |
| `L191–L191` | `STRINGISH_FIELD_RE` | `const STRINGISH_FIELD_RE = /(?:id\|name\|label\|code\|notes\|description\|timestamp\|datetime\|date\` |
| `L193–L205` | `WEATHER_COLUMN_ORDER` | `const WEATHER_COLUMN_ORDER = [` |
| `L206–L217` | `ASSET_COLUMN_ORDER` | `const ASSET_COLUMN_ORDER = [` |
| `L218–L227` | `WATER_COLUMN_ORDER` | `const WATER_COLUMN_ORDER = [` |
| `L228–L245` | `FIRMS_COLUMN_ORDER` | `const FIRMS_COLUMN_ORDER = [` |
| `L246–L246` | `GRID_ROW_COLUMN_ORDER` | `const GRID_ROW_COLUMN_ORDER = ["row", "col", "crs", "elevationM", "slopeDeg", "aspectDeg", "fuelLoad` |
| `L247–L263` | `FWI_COLUMN_ORDER` | `const FWI_COLUMN_ORDER = [` |
| `L264–L288` | `GRID_ROOT_ORDER` | `const GRID_ROOT_ORDER = [` |
| `L290–L302` | `SUPPORTED_WRAPPER_KEYS` | `const SUPPORTED_WRAPPER_KEYS = new Set([` |
| `L304–L313` | `ML_CLASS_TO_DOMAIN` | `const ML_CLASS_TO_DOMAIN: Record<string, AntigravityDomainCategory> = {` |
| `L315–L336` | `MISSING_TOKENS` | `const MISSING_TOKENS = new Set([` |

## Types, Interfaces & Enums
### type `PreferredFormat` (`L20–L20`)
```ts
type PreferredFormat = "CSV" | "JSON" | "GEOJSON";
```

### interface `NormStats` (`L363–L370`)
- **Body (6 lines)**: `headersRenamed: Set<string>;`, `missingNormalized: number;`, `trimmedCells: number;`, `invalidNumeric: Map<string, number>;`, `booleansNormalized: number;`, `numericInferred: Set<string>;`

### interface `ParsedInput` (`L536–L551`)
- **Comment**: ---- Raw parsing ----
- **Body (14 lines)**: `dataType: string;`, `preferredFormat: PreferredFormat;`, `mode: "records" \| "geojson" \| "grid";`, `rows: Array<Record<string, unknown>>;`, `rawRowCount: number;`, `geoFeatures?: Array<Record<string, unknown>>;`, `gridRoot?: Record<string, unknown>;`, `wrapperKey: string \| null;`, `columns: string[];`, `issues: string[];`, `parseActions: string[];`, `malformedLines: number;`, `hadMalformed: boolean;`, `wasText: boolean;`

### interface `SortPlan` (`L1156–L1159`)
- **Body (2 lines)**: `sortKeys: string[];`, `compare: (a: Record<string, unknown>, b: Record<string, unkn`

### interface `RoutingParams` (`L1431–L1439`)
- **Comment**: ---- Routing ----
- **Body (7 lines)**: `ml: UnknownDataMlIdentification \| null;`, `domainCategory: AntigravityDomainCategory;`, `rows: Array<Record<string, unknown>>;`, `hasRows: boolean;`, `hasFullElevation: boolean;`, `sortKeys: string[];`, `gateOod: boolean;`

### export interface `LocalMlCleanResult` (`L1537–L1542`)
- **Comment**: ---- Main local cleaner ----
- **Body (4 lines)**: `analysis: AntigravityCleanOutput;`, `mlIdentification: UnknownDataMlIdentification;`, `routing: CleanRoutingDecision;`, `durationMs: number;`

## Function, Class & Component Breakdown
### function `normalizeToken` (`L22–L24`, 3 lines)
```ts
function normalizeToken(raw: string): string
```
- **Calls**: `replace`, `toLowerCase`

### function `camelizeKey` (`L93–L100`, 8 lines)
```ts
function camelizeKey(raw: string): string
```
- **Calls**: `charAt`, `replace`, `slice`, `toLowerCase`, `toUpperCase`, `trim`

### function `canonicalKey` (`L102–L106`, 5 lines)
```ts
function canonicalKey(raw: string): string
```
- **Calls**: `camelizeKey`, `get`, `normalizeToken`

### function `canonicalGridKey` (`L145–L147`, 3 lines)
```ts
function canonicalGridKey(raw: string): string
```
- **Calls**: `camelizeKey`, `get`, `normalizeToken`

### function `isMissingString` (`L338–L340`, 3 lines)
```ts
function isMissingString(raw: string): boolean
```
- **Calls**: `has`, `toLowerCase`, `trim`

### function `parseNumericWithUnits` (`L342–L351`, 10 lines)
```ts
function parseNumericWithUnits(raw: string): number | null
```
- **Calls**: `isFinite`, `match`, `replace`, `test`, `trim`

### function `parseStrictNumeric` (`L353–L361`, 9 lines)
```ts
function parseStrictNumeric(raw: string): number | null
```
- **Calls**: `isFinite`, `replace`, `test`, `trim`

### function `createNormStats` (`L372–L381`, 10 lines)
```ts
function createNormStats(): NormStats
```
- **Calls**: *(none)*

### function `cleanDeep` (`L383–L409`, 27 lines)
```ts
function cleanDeep(value: unknown, stats?: NormStats): unknown
```
- **Calls**: `canonicalKey`, `cleanDeep`, `entries`, `isArray`, `isFinite`, `isMissingString`, `map`, `replace`, `trim`

### function `normalizePrimitive` (`L411–L447`, 37 lines)
```ts
function normalizePrimitive(rawValue: unknown, canonicalField: string, stats: NormStats): unknown
```
- **Calls**: `cleanDeep`, `get`, `has`, `isFinite`, `isMissingString`, `parseNumericWithUnits`, `replace`, `set`, `toLowerCase`, `trim`

### function `normalizeRow` (`L449–L464`, 16 lines)
```ts
function normalizeRow(rawRow: Record<string, unknown>, stats: NormStats): Record<string, unknown>
```
- **Calls**: `add`, `canonicalKey`, `entries`, `normalizePrimitive`, `trim`

### function `isEmptyRow` (`L466–L473`, 8 lines)
```ts
function isEmptyRow(row: Record<string, unknown>): boolean
```
- **Calls**: `every`, `isArray`, `trim`, `values`

### function `inferNumericColumns` (`L475–L506`, 32 lines)
```ts
function inferNumericColumns(rows: Array<Record<string, unknown>>, stats: NormStats): void
```
- **Calls**: `add`, `every`, `has`, `isFinite`, `keys`, `map`, `parseStrictNumeric`, `push`, `test`

### function `stableStringify` (`L508–L516`, 9 lines)
```ts
function stableStringify(value: unknown): string
```
- **Calls**: `isArray`, `join`, `keys`, `map`, `sort`, `stableStringify`, `stringify`

### function `dedupeRecords` (`L518–L518`, 1 lines)
```ts
function dedupeRecords(rows: Array<Record<string, unknown>>): { rows: Array<Record<string, unknown>>; removed: number }
```
- **Calls**: *(none)*

### function `isObjectRecord` (`L553–L555`, 3 lines)
```ts
function isObjectRecord(v: unknown): v is Record<string, unknown>
```
- **Calls**: `isArray`

### function `isFeatureObject` (`L557–L559`, 3 lines)
```ts
function isFeatureObject(v: unknown): boolean
```
- **Calls**: `isObjectRecord`, `toLowerCase`

### function `splitDelimited` (`L561–L602`, 42 lines)
```ts
function splitDelimited(content: string, delim: string): string[][]
```
- **Calls**: `push`, `some`, `trim`

### function `countDelimitersOutsideQuotes` (`L604–L613`, 10 lines)
```ts
function countDelimitersOutsideQuotes(line: string, delim: string): number
```
- **Calls**: *(none)*

### function `sniffDelimiter` (`L615–L624`, 10 lines)
```ts
function sniffDelimiter(content: string): string | null
```
- **Calls**: `countDelimitersOutsideQuotes`, `find`, `split`, `trim`

### function `parseDelimitedInput` (`L626–L683`, 58 lines)
```ts
function parseDelimitedInput(
  content: string,
  delim: string,
  detectedFormat: string,
  issues: string[],
  parseActions: string[],
): ParsedInput | null
```
- **Calls**: `get`, `map`, `max`, `name`, `push`, `set`, `splitDelimited`, `toLowerCase`, `trim`

### function `parseKeyValueText` (`L685–L720`, 36 lines)
```ts
function parseKeyValueText(content: string): ParsedInput | null
```
- **Calls**: `add`, `every`, `filter`, `keys`, `map`, `match`, `push`, `split`, `trim`

### function `parseTextRecords` (`L722–L742`, 21 lines)
```ts
function parseTextRecords(content: string): ParsedInput
```
- **Calls**: `filter`, `map`, `split`, `trim`

### function `parseJsonRoot` (`L744–L978`, 235 lines)
```ts
function parseJsonRoot(root: unknown, rawText: string): ParsedInput
```
- **Calls**: `add`, `entries`, `entry`, `every`, `filter`, `find`, `includes`, `isArray`, `isFinite`, `isObjectRecord`, `keys`, `map`, `max`, `normalizeToken`, `push`, `reduce`, `some`, `toLowerCase`

### function `tryParseJsonl` (`L980–L1023`, 44 lines)
```ts
function tryParseJsonl(content: string): ParsedInput | null
```
- **Calls**: `add`, `filter`, `isArray`, `isObjectRecord`, `keys`, `line`, `map`, `parse`, `push`, `record`, `split`, `trim`

### function `parseUnknownInput` (`L1025–L1094`, 70 lines)
```ts
function parseUnknownInput(content: string, ml: UnknownDataMlIdentification): ParsedInput
```
- **Calls**: `filter`, `includes`, `parse`, `parseDelimitedInput`, `parseJsonRoot`, `parseKeyValueText`, `parseTextRecords`, `push`, `replace`, `sniffDelimiter`, `some`, `split`, `startsWith`, `trim`, `tryParseJsonl`

### function `keysLookWeather` (`L1098–L1105`, 8 lines)
```ts
function keysLookWeather(rows: Array<Record<string, unknown>>): boolean
```
- **Comment**: ---- Domain resolution, sorting, ordering ----
- **Calls**: `has`, `keys`, `map`, `some`

### function `rowsLookFirms` (`L1107–L1115`, 9 lines)
```ts
function rowsLookFirms(rows: Array<Record<string, unknown>>): boolean
```
- **Calls**: `has`, `keys`, `map`, `some`

### function `resolveDomainCategory` (`L1117–L1154`, 38 lines)
```ts
function resolveDomainCategory(
  ml: UnknownDataMlIdentification,
  rows: Array<Record<string, unknown>>,
  gridRoot?: Record<string, unknown>,
): AntigravityDomainCategory
```
- **Calls**: `every`, `has`, `isArray`, `isFinite`, `keys`, `keysLookWeather`, `map`, `rowsLookFirms`, `some`

### function `monthRank` (`L1161–L1169`, 9 lines)
```ts
function monthRank(val: unknown): number
```
- **Calls**: `findIndex`, `isFinite`, `startsWith`, `toLowerCase`, `trim`

### function `weekdayRank` (`L1171–L1179`, 9 lines)
```ts
function weekdayRank(val: unknown): number
```
- **Calls**: `findIndex`, `isFinite`, `startsWith`, `toLowerCase`, `trim`

### function `compareValues` (`L1181–L1201`, 21 lines)
```ts
function compareValues(a: unknown, b: unknown, key: string): number
```
- **Calls**: `localeCompare`, `monthRank`, `parseStrictNumeric`, `weekdayRank`

### function `presentKeys` (`L1203–L1207`, 5 lines)
```ts
function presentKeys(rows: Array<Record<string, unknown>>, desired: string[]): string[]
```
- **Calls**: `add`, `filter`, `has`, `keys`

### function `buildSortPlan` (`L1209–L1273`, 65 lines)
```ts
function buildSortPlan(
  mlClass: string,
  domainCategory: AntigravityDomainCategory,
  sampleRows: Array<Record<string, unknown>>,
): SortPlan
```
- **Calls**: `compareValues`, `concat`, `keys`, `map`, `presentKeys`, `push`, `slice`, `sort`

### function `applySortPlan` (`L1275–L1275`, 1 lines)
```ts
function applySortPlan(rows: Array<Record<string, unknown>>, plan: SortPlan): { rows: Array<Record<string, unknown>>; changed: boolean }
```
- **Calls**: *(none)*

### function `preferredOrderFor` (`L1285–L1293`, 9 lines)
```ts
function preferredOrderFor(mlClass: string, domainCategory: AntigravityDomainCategory): string[]
```
- **Calls**: *(none)*

### function `orderRow` (`L1295–L1304`, 10 lines)
```ts
function orderRow(row: Record<string, unknown>, preferred: string[]): Record<string, unknown>
```
- **Calls**: `keys`, `sort`

### function `collectOrderedColumns` (`L1306–L1317`, 12 lines)
```ts
function collectOrderedColumns(rows: Array<Record<string, unknown>>, preferred: string[], fallbackColumns: string[]): string[]
```
- **Calls**: `add`, `canonicalKey`, `has`, `includes`, `keys`, `push`, `sort`

### function `csvCell` (`L1319–L1319`, 1 lines)
```ts
function csvCell(v: unknown): string
```
- **Calls**: *(none)*

### function `serializeCsv` (`L1328–L1332`, 5 lines)
```ts
function serializeCsv(rows: Array<Record<string, unknown>>, columns: string[]): string
```
- **Calls**: `csvCell`, `join`, `map`

### function `detectCrs` (`L1334–L1355`, 22 lines)
```ts
function detectCrs(
  content: string,
  columns: string[],
  isGeoJson: boolean,
  gridRoot?: Record<string, unknown>,
): string | null
```
- **Calls**: `has`, `map`, `match`, `slice`, `test`, `trim`

### function `round3` (`L1357–L1359`, 3 lines)
```ts
function round3(n: number): number
```
- **Calls**: `round`

### function `clamp01` (`L1361–L1363`, 3 lines)
```ts
function clamp01(n: number): number
```
- **Calls**: `max`, `min`

### function `normalizeGridCell` (`L1367–L1391`, 25 lines)
```ts
function normalizeGridCell(value: unknown, stats: NormStats): unknown
```
- **Comment**: ---- Grid normalization ----
- **Calls**: `cleanDeep`, `get`, `isFinite`, `isMissingString`, `parseNumericWithUnits`, `set`, `trim`

### function `normalizeGridRoot` (`L1393–L1396`, 4 lines)
```ts
function normalizeGridRoot(
  root: Record<string, unknown>,
  stats: NormStats,
): { normalized: Record<string, unknown>; rawCount: number; cleanedCount: number }
```
- **Calls**: *(none)*

### export function `buildCleanRoutingDecision` (`L1441–L1533`, 93 lines)
```ts
export function buildCleanRoutingDecision(params: RoutingParams): CleanRoutingDecision
```
- **Calls**: `columns`, `confidence`, `keysLookWeather`, `matched`, `payload`, `round`, `round3`, `rowsLookFirms`

### function `limitList` (`L1544–L1555`, 12 lines)
```ts
function limitList(items: string[], max = 20, maxLen = 400): string[]
```
- **Calls**: `add`, `has`, `push`, `slice`, `trim`

### export function `cleanUnknownDataLocally` (`L1557–L1562`, 6 lines)
```ts
export function cleanUnknownDataLocally(params:
```
- **Calls**: *(none)*

### export function `routeCleanedAnalysis` (`L1831–L1914`, 84 lines)
```ts
export function routeCleanedAnalysis(
  analysis: AntigravityCleanOutput,
  mlIdentification: UnknownDataMlIdentification,
): CleanRoutingDecision
```
- **Comment**: Route an already-cleaned output (e.g. from the optional Antigravity CLI) using the same ML class + schema-aware targeting rules.
- **Calls**: `buildCleanRoutingDecision`, `canonicalKey`, `every`, `filter`, `isArray`, `isFinite`, `isObjectRecord`, `keys`, `map`, `parse`, `presentKeys`, `push`, `some`, `splitDelimited`

### export function `sourceFileSuggestsArchive` (`L1917–L1919`, 3 lines)
```ts
export function sourceFileSuggestsArchive(fileName: string): boolean
```
- **Comment**: Export helper for server apply checks (kept here so routing and cleaner stay aligned).
- **Calls**: `test`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Local ML-driven unknown-data classifier, normalizer, cleaner, and router.
   2 | // Works without the optional device Antigravity CLI (`agy`) using the trained
   3 | // unknown_data_classifier_v1 artifact plus deterministic schema normalization.
   4 | // Zero fabricated observations: every output value comes from the input payload.
   5 | 
   6 | import {
   7 |   AntigravityCleanOutputSchema,
   8 |   type AntigravityCleanOutput,
   9 |   type AntigravityDomainCategory,
  10 |   type AntigravityInputCondition,
  11 |   type CleanRoutingDecision,
  12 |   type CleanRoutingTarget,
  13 |   sanitizeUploadFileName,
  14 | } from "../src/core/dataCleaner";
  15 | import { GRID_HEIGHT, GRID_WIDTH, TOTAL_CELLS } from "../src/core/contracts";
  16 | import { identifyUnknownDatasetMl, type UnknownDataMlIdentification } from "./mlEngine";
  17 | 
  18 | export const LOCAL_ML_MAX_INPUT_BYTES = 500_000;
  19 | 
  20 | type PreferredFormat = "CSV" | "JSON" | "GEOJSON";
  21 | 
  22 | function normalizeToken(raw: string): string {
  23 |   return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  24 | }
  25 | 
  26 | const HEADER_ALIAS_GROUPS: Record<string, string[]> = {
  27 |   temperatureC: ["temperature", "temperature_c", "temperature_celsius", "temp", "temp_c", "tempc", "t2m", "tmmx", "air_temperature", "airtemperature", "air_temp", "airtemp", "meantemp"],
  28 |   relativeHumidityPct: ["relative_humidity_pct", "relativehumiditypct", "rh", "rh2m", "relative_humidity", "relativehumidity", "humidity", "humidity_pct", "rh_pct"],
  29 |   windSpeedMps: ["wind_speed_mps", "windspeedmps", "ws", "ws10m", "wind", "wind_speed", "windspeed", "wind_spd", "wind_ms"],
  30 |   windGustMps: ["wind_gust_mps", "windgustmps", "gust", "wind_gust", "windgust", "gust_mps"],
  31 |   windFromDeg: ["wind_from_deg", "windfromdeg", "wd", "wd10m", "wind_dir", "winddir", "wind_direction", "windfrom", "wind_deg"],
  32 |   precipitationMmPerHr: ["precipitation_mm_per_hr", "precipitationmmperhr", "pr", "precip", "precipitation", "rain", "rainfall", "prectotcorr", "precip_mm", "rain_mm", "precip_mm_hr"],
  33 |   vpdKpa: ["vpd", "vpd_kpa", "vapour_pressure_deficit"],
  34 |   hainesIndex: ["haines", "haines_index", "hainesindex"],
  35 |   tick: ["tick", "step", "timestep", "time_step"],
  36 |   simulatedMinutes: ["simulated_minutes", "simulatedminutes", "minutes", "minute", "time_min", "elapsed_minutes", "elapsed_min"],
  37 |   timestamp: ["timestamp", "datetime", "date_time", "time_utc", "utc_time"],
  38 |   assetId: ["asset_id", "assetid", "site_id", "siteid", "facility_id", "facilityid", "structure_id"],
  39 |   pointId: ["point_id", "pointid", "water_point_id", "waterpointid", "water_id", "waterid"],
  40 |   name: ["name", "label", "title", "asset_name", "assetname", "hospital_name", "hospitalname", "facility_name", "site_name", "water_point_name", "waterpointname"],
  41 |   type: ["type", "asset_type", "assettype", "category", "facility_type", "site_type"],
  42 |   kind: ["kind", "water_kind", "waterkind", "point_kind", "water_class", "water_type"],
  43 |   row: ["row", "grid_row", "gridrow", "y"],
  44 |   col: ["col", "grid_col", "gridcol", "x"],
  45 |   priorityWeight: ["priority_weight", "priorityweight", "priority", "weight"],
  46 |   populationAtRisk: ["population_at_risk", "populationatrisk", "population", "pop", "pop_at_risk", "population_count"],
  47 |   evacuationTimeMin: ["evacuation_time_min", "evacuationtimemin", "evac_min", "evacmin", "evac_time", "evacuation_min", "evacuationtime"],
  48 |   structuresCount: ["structures_count", "structurescount", "structures", "building_count", "buildings"],
  49 |   notes: ["notes", "note", "description", "remarks", "comment", "comments", "desc"],
  50 |   capacityLiters: ["capacity_liters", "capacityliters", "capacity", "liters", "litres", "capacity_l"],
  51 |   flowRateLpm: ["flow_rate_lpm", "flowratelpm", "flow_rate", "flowrate", "flow", "lpm"],
  52 |   elevationM: ["elevation_m", "elevationm", "elevation", "elev", "elev_m", "dem", "elevation_meters", "altitude"],
  53 |   slopeDeg: ["slope_deg", "slopedeg", "slope", "slope_degrees"],
  54 |   aspectDeg: ["aspect_deg", "aspectdeg", "aspect", "aspect_degrees"],
  55 |   crs: ["crs", "epsg", "coordinate_system", "projection"],
  56 |   lat: ["lat", "latitude"],
  57 |   lon: ["lon", "lng", "longitude"],
  58 |   brightTi4K: ["bright_ti4", "brightti4", "bright_ti4_k", "brightti4k"],
  59 |   brightTi5K: ["bright_ti5", "brightti5", "bright_ti5_k", "brightti5k"],
  60 |   frpMw: ["frp", "frp_mw", "frpmw", "fire_radiative_power"],
  61 |   scanM: ["scan", "scan_m", "scanm"],
  62 |   trackM: ["track", "track_m", "trackm"],
  63 |   acqDate: ["acq_date", "acqdate", "acquisition_date", "date_acquired"],
  64 |   acqTimeUtc: ["acq_time", "acqtime", "acq_time_utc", "acqtimeutc", "acquisition_time"],
  65 |   satellite: ["satellite", "platform"],
  66 |   instrument: ["instrument"],
  67 |   sensor: ["sensor"],
  68 |   confidence: ["confidence", "conf"],
  69 |   daynight: ["daynight", "day_night"],
  70 |   provenance: ["provenance"],
  71 |   detectionId: ["detection_id", "detectionid", "hotspot_id", "firms_id"],
  72 |   FFMC: ["ffmc"],
  73 |   DMC: ["dmc"],
  74 |   DC: ["dc"],
  75 |   ISI: ["isi"],
  76 |   BUI: ["bui"],
  77 |   FWI: ["fwi"],
  78 |   month: ["month"],
  79 |   day: ["day"],
  80 |   year: ["year"],
  81 |   area: ["area"],
  82 |   classes: ["classes"],
  83 | };
  84 | 
  85 | const HEADER_CANONICAL = new Map<string, string>();
  86 | for (const [canonical, aliases] of Object.entries(HEADER_ALIAS_GROUPS)) {
  87 |   for (const alias of [canonical, ...aliases]) {
  88 |     const k = normalizeToken(alias);
  89 |     if (k && !HEADER_CANONICAL.has(k)) HEADER_CANONICAL.set(k, canonical);
  90 |   }
  91 | }
  92 | 
  93 | function camelizeKey(raw: string): string {
  94 |   const trimmed = raw
  95 |     .trim()
  96 |     .replace(/[^a-zA-Z0-9]+(.)/g, (_m, c: string) => c.toUpperCase())
  97 |     .replace(/^[^a-zA-Z0-9]+/, "");
  98 |   if (!trimmed) return "field";
  99 |   return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
 100 | }
 101 | 
 102 | function canonicalKey(raw: string): string {
 103 |   const mapped = HEADER_CANONICAL.get(normalizeToken(raw));
 104 |   if (mapped) return mapped;
 105 |   return camelizeKey(raw);
 106 | }
 107 | 
 108 | const GRID_KEY_MAP = new Map<string, string>();
 109 | for (const k of [
 110 |   "crs",
 111 |   "width",
 112 |   "height",
 113 |   "cellSizeM",
 114 |   "transform",
 115 |   "bounds",
 116 |   "noDataValue",
 117 |   "gridHash",
 118 |   "alignmentPolicy",
 119 |   "elevation",
 120 |   "slopeDeg",
 121 |   "aspectDeg",
 122 |   "vegetation",
 123 |   "fuelLoad",
 124 |   "fuelMoisture",
 125 |   "roads",
 126 |   "roadClass",
 127 |   "waterSources",
 128 |   "burnableMask",
 129 |   "canopyCoverPct",
 130 |   "deadFuelMoisture1h",
 131 |   "soilMoisturePct",
 132 |   "ndwsPrevFireMask",
 133 |   "type",
 134 |   "features",
 135 |   "assets",
 136 |   "rows",
 137 |   "records",
 138 |   "data",
 139 |   "items",
 140 |   "crsDetected",
 141 | ]) {
 142 |   GRID_KEY_MAP.set(normalizeToken(k), k);
 143 | }
 144 | 
 145 | function canonicalGridKey(raw: string): string {
 146 |   return GRID_KEY_MAP.get(normalizeToken(raw)) ?? camelizeKey(raw);
 147 | }
 148 | 
 149 | const NUMERIC_FIELDS = new Set([
 150 |   "tick",
 151 |   "simulatedMinutes",
 152 |   "windSpeedMps",
 153 |   "windGustMps",
 154 |   "windFromDeg",
 155 |   "temperatureC",
 156 |   "relativeHumidityPct",
 157 |   "vpdKpa",
 158 |   "hainesIndex",
 159 |   "precipitationMmPerHr",
 160 |   "row",
 161 |   "col",
 162 |   "priorityWeight",
 163 |   "populationAtRisk",
 164 |   "evacuationTimeMin",
 165 |   "structuresCount",
 166 |   "capacityLiters",
 167 |   "flowRateLpm",
 168 |   "elevationM",
 169 |   "slopeDeg",
 170 |   "aspectDeg",
 171 |   "lat",
 172 |   "lon",
 173 |   "brightTi4K",
 174 |   "brightTi5K",
 175 |   "frpMw",
 176 |   "scanM",
 177 |   "trackM",
 178 |   "width",
 179 |   "height",
 180 |   "cellSizeM",
 181 |   "FFMC",
 182 |   "DMC",
 183 |   "DC",
 184 |   "ISI",
 185 |   "BUI",
 186 |   "FWI",
 187 |   "area",
 188 |   "year",
 189 | ]);
 190 | 
 191 | const STRINGISH_FIELD_RE = /(?:id|name|label|code|notes|description|timestamp|datetime|date|time|type|kind|sensor|satellite|confidence|daynight|provenance|classes|month|day)$/i;
 192 | 
 193 | const WEATHER_COLUMN_ORDER = [
 194 |   "tick",
 195 |   "simulatedMinutes",
 196 |   "timestamp",
 197 |   "windSpeedMps",
 198 |   "windGustMps",
 199 |   "windFromDeg",
 200 |   "temperatureC",
 201 |   "relativeHumidityPct",
 202 |   "vpdKpa",
 203 |   "hainesIndex",
 204 |   "precipitationMmPerHr",
 205 | ];
 206 | const ASSET_COLUMN_ORDER = [
 207 |   "assetId",
 208 |   "name",
 209 |   "type",
 210 |   "row",
 211 |   "col",
 212 |   "priorityWeight",
 213 |   "populationAtRisk",
 214 |   "evacuationTimeMin",
 215 |   "structuresCount",
 216 |   "notes",
 217 | ];
 218 | const WATER_COLUMN_ORDER = [
 219 |   "pointId",
 220 |   "name",
 221 |   "kind",
 222 |   "row",
 223 |   "col",
 224 |   "capacityLiters",
 225 |   "flowRateLpm",
 226 |   "elevationM",
 227 | ];
 228 | const FIRMS_COLUMN_ORDER = [
 229 |   "detectionId",
 230 |   "sensor",
 231 |   "row",
 232 |   "col",
 233 |   "lat",
 234 |   "lon",
 235 |   "brightTi4K",
 236 |   "brightTi5K",
 237 |   "frpMw",
 238 |   "scanM",
 239 |   "trackM",
 240 |   "confidence",
 241 |   "daynight",
 242 |   "acqDate",
 243 |   "acqTimeUtc",
 244 |   "provenance",
 245 | ];
 246 | const GRID_ROW_COLUMN_ORDER = ["row", "col", "crs", "elevationM", "slopeDeg", "aspectDeg", "fuelLoad"];
 247 | const FWI_COLUMN_ORDER = [
 248 |   "year",
 249 |   "month",
 250 |   "day",
 251 |   "temperatureC",
 252 |   "relativeHumidityPct",
 253 |   "windSpeedMps",
 254 |   "precipitationMmPerHr",
 255 |   "FFMC",
 256 |   "DMC",
 257 |   "DC",
 258 |   "ISI",
 259 |   "BUI",
 260 |   "FWI",
 261 |   "classes",
 262 |   "area",
 263 | ];
 264 | const GRID_ROOT_ORDER = [
 265 |   "crs",
 266 |   "width",
 267 |   "height",
 268 |   "cellSizeM",
 269 |   "transform",
 270 |   "bounds",
 271 |   "noDataValue",
 272 |   "alignmentPolicy",
 273 |   "gridHash",
 274 |   "elevation",
 275 |   "slopeDeg",
 276 |   "aspectDeg",
 277 |   "vegetation",
 278 |   "fuelLoad",
 279 |   "fuelMoisture",
 280 |   "roads",
 281 |   "roadClass",
 282 |   "waterSources",
 283 |   "burnableMask",
 284 |   "canopyCoverPct",
 285 |   "deadFuelMoisture1h",
 286 |   "soilMoisturePct",
 287 |   "ndwsPrevFireMask",
 288 | ];
 289 | 
 290 | const SUPPORTED_WRAPPER_KEYS = new Set([
 291 |   "rows",
 292 |   "data",
 293 |   "items",
 294 |   "records",
 295 |   "assets",
 296 |   "weather",
 297 |   "weatherSeries",
 298 |   "waterPoints",
 299 |   "waterStagingPoints",
 300 |   "firmsDetections",
 301 |   "detections",
 302 | ]);
 303 | 
 304 | const ML_CLASS_TO_DOMAIN: Record<string, AntigravityDomainCategory> = {
 305 |   WEATHER_SERIES: "WEATHER_SERIES",
 306 |   NDWS_RASTER_CHIP: "GRID_LAYER",
 307 |   WILDFIRE_EVENT_FEED: "FIRE_PERIMETER",
 308 |   HISTORICAL_FWI_TABULAR: "TABULAR_GENERIC",
 309 |   PROTECTED_ASSETS: "PROTECTED_ASSETS",
 310 |   WATER_POINTS: "WATER_POINTS",
 311 |   GRID_LAYER: "GRID_LAYER",
 312 |   SFT_DIALOGUE_JSONL: "TABULAR_GENERIC",
 313 | };
 314 | 
 315 | const MISSING_TOKENS = new Set([
 316 |   "",
 317 |   "na",
 318 |   "n/a",
 319 |   "nan",
 320 |   "null",
 321 |   "none",
 322 |   "nil",
 323 |   "-9999",
 324 |   "-9999.0",
 325 |   "-9999.00",
 326 |   "-999",
 327 |   "missing",
 328 |   "?",
 329 |   "--",
 330 |   "undefined",
 331 |   "inf",
 332 |   "-inf",
 333 |   "+inf",
 334 |   "infinity",
 335 |   "-infinity",
 336 | ]);
 337 | 
 338 | function isMissingString(raw: string): boolean {
 339 |   return MISSING_TOKENS.has(raw.trim().toLowerCase());
 340 | }
 341 | 
 342 | function parseNumericWithUnits(raw: string): number | null {
 343 |   const s = raw.trim();
 344 |   if (!s) return null;
 345 |   const thousands = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s);
 346 |   const cleaned = thousands ? s.replace(/,/g, "") : s;
 347 |   const m = cleaned.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)(?:\s*(?:m\/s|m|km|ha|%|°?c|°?f|kg\/m2|mm\/hr|mm|hr|min|l|liters|litres|lpm|mw|k))?$/i);
 348 |   if (!m) return null;
 349 |   const n = Number(m[1]);
 350 |   return Number.isFinite(n) ? n : null;
 351 | }
 352 | 
 353 | function parseStrictNumeric(raw: string): number | null {
 354 |   const s = raw.trim();
 355 |   if (!s) return null;
 356 |   const thousands = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s);
 357 |   const cleaned = thousands ? s.replace(/,/g, "") : s;
 358 |   if (!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(cleaned)) return null;
 359 |   const n = Number(cleaned);
 360 |   return Number.isFinite(n) ? n : null;
 361 | }
 362 | 
 363 | interface NormStats {
 364 |   headersRenamed: Set<string>;
 365 |   missingNormalized: number;
 366 |   trimmedCells: number;
 367 |   invalidNumeric: Map<string, number>;
 368 |   booleansNormalized: number;
 369 |   numericInferred: Set<string>;
 370 | }
 371 | 
 372 | function createNormStats(): NormStats {
 373 |   return {
 374 |     headersRenamed: new Set<string>(),
 375 |     missingNormalized: 0,
 376 |     trimmedCells: 0,
 377 |     invalidNumeric: new Map<string, number>(),
 378 |     booleansNormalized: 0,
 379 |     numericInferred: new Set<string>(),
 380 |   };
 381 | }
 382 | 
 383 | function cleanDeep(value: unknown, stats?: NormStats): unknown {
 384 |   if (value === null || value === undefined) return null;
 385 |   if (typeof value === "number") {
 386 |     if (Number.isFinite(value)) return value;
 387 |     if (stats) stats.missingNormalized++;
 388 |     return null;
 389 |   }
 390 |   if (typeof value === "boolean") return value;
 391 |   if (typeof value === "string") {
 392 |     if (isMissingString(value)) {
 393 |       if (stats) stats.missingNormalized++;
 394 |       return null;
 395 |     }
 396 |     const trimmed = value.trim().replace(/\s+/g, " ");
 397 |     if (stats && trimmed !== value) stats.trimmedCells++;
 398 |     return trimmed;
 399 |   }
 400 |   if (Array.isArray(value)) return value.map((v) => cleanDeep(v, stats));
 401 |   if (typeof value === "object") {
 402 |     const out: Record<string, unknown> = {};
 403 |     for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
 404 |       out[canonicalKey(k)] = cleanDeep(v, stats);
 405 |     }
 406 |     return out;
 407 |   }
 408 |   return String(value);
 409 | }
 410 | 
 411 | function normalizePrimitive(rawValue: unknown, canonicalField: string, stats: NormStats): unknown {
 412 |   if (rawValue === null || rawValue === undefined) {
 413 |     stats.missingNormalized++;
 414 |     return null;
 415 |   }
 416 |   if (typeof rawValue === "number") {
 417 |     if (Number.isFinite(rawValue)) return rawValue;
 418 |     stats.missingNormalized++;
 419 |     return null;
 420 |   }
 421 |   if (typeof rawValue === "boolean") return rawValue;
 422 |   if (typeof rawValue === "string") {
 423 |     if (isMissingString(rawValue)) {
 424 |       stats.missingNormalized++;
 425 |       return null;
 426 |     }
 427 |     const trimmed = rawValue.trim().replace(/\s+/g, " ");
 428 |     if (trimmed !== rawValue) stats.trimmedCells++;
 429 |     if (NUMERIC_FIELDS.has(canonicalField)) {
 430 |       const n = parseNumericWithUnits(trimmed);
 431 |       if (n !== null) return n;
 432 |       stats.invalidNumeric.set(canonicalField, (stats.invalidNumeric.get(canonicalField) ?? 0) + 1);
 433 |       return null;
 434 |     }
 435 |     const low = trimmed.toLowerCase();
 436 |     if (low === "true") {
 437 |       stats.booleansNormalized++;
 438 |       return true;
 439 |     }
 440 |     if (low === "false") {
 441 |       stats.booleansNormalized++;
 442 |       return false;
 443 |     }
 444 |     return trimmed;
 445 |   }
 446 |   return cleanDeep(rawValue, stats);
 447 | }
 448 | 
 449 | function normalizeRow(rawRow: Record<string, unknown>, stats: NormStats): Record<string, unknown> {
 450 |   const out: Record<string, unknown> = {};
 451 |   for (const [rawKey, rawVal] of Object.entries(rawRow)) {
 452 |     const key = canonicalKey(rawKey);
 453 |     if (key !== rawKey.trim()) stats.headersRenamed.add(rawKey);
 454 |     const val = normalizePrimitive(rawVal, key, stats);
 455 |     if (!(key in out)) {
 456 |       out[key] = val;
 457 |     } else {
 458 |       const existing = out[key];
 459 |       const existingMissing = existing === null || existing === undefined || existing === "";
 460 |       if (existingMissing && val !== null && val !== undefined && val !== "") out[key] = val;
 461 |     }
 462 |   }
 463 |   return out;
 464 | }
 465 | 
 466 | function isEmptyRow(row: Record<string, unknown>): boolean {
 467 |   return Object.values(row).every((v) => {
 468 |     if (v === null || v === undefined) return true;
 469 |     if (typeof v === "string") return v.trim() === "";
 470 |     if (Array.isArray(v)) return v.length === 0;
 471 |     return false;
 472 |   });
 473 | }
 474 | 
 475 | function inferNumericColumns(rows: Array<Record<string, unknown>>, stats: NormStats): void {
 476 |   if (rows.length === 0) return;
 477 |   const keys = new Set<string>();
 478 |   for (const r of rows) for (const k of Object.keys(r)) keys.add(k);
 479 |   for (const key of keys) {
 480 |     if (NUMERIC_FIELDS.has(key) || STRINGISH_FIELD_RE.test(key)) continue;
 481 |     const vals: unknown[] = [];
 482 |     for (const r of rows) {
 483 |       const v = r[key];
 484 |       if (v === null || v === undefined || v === "") continue;
 485 |       vals.push(v);
 486 |     }
 487 |     if (vals.length === 0) continue;
 488 |     if (vals.every((v) => typeof v === "number" && Number.isFinite(v))) continue;
 489 |     const parsed: Array<number | null> = vals.map((v) => {
 490 |       if (typeof v === "number") return Number.isFinite(v) ? v : null;
 491 |       if (typeof v === "string") return parseStrictNumeric(v);
 492 |       return null;
 493 |     });
 494 |     if (parsed.every((n) => n !== null)) {
 495 |       for (const r of rows) {
 496 |         const v = r[key];
 497 |         if (typeof v === "number") continue;
 498 |         if (typeof v === "string") {
 499 |           const n = parseStrictNumeric(v);
 500 |           if (n !== null) r[key] = n;
 501 |         }
 502 |       }
 503 |       stats.numericInferred.add(key);
 504 |     }
 505 |   }
 506 | }
 507 | 
 508 | function stableStringify(value: unknown): string {
 509 |   if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
 510 |   if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
 511 |   const obj = value as Record<string, unknown>;
 512 |   return `{${Object.keys(obj)
 513 |     .sort()
 514 |     .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
 515 |     .join(",")}}`;
 516 | }
 517 | 
 518 | function dedupeRecords(rows: Array<Record<string, unknown>>): { rows: Array<Record<string, unknown>>; removed: number } {
 519 |   const seen = new Set<string>();
 520 |   const out: Array<Record<string, unknown>> = [];
 521 |   let removed = 0;
 522 |   for (const r of rows) {
 523 |     const sig = stableStringify(r);
 524 |     if (seen.has(sig)) {
 525 |       removed++;
 526 |       continue;
 527 |     }
 528 |     seen.add(sig);
 529 |     out.push(r);
 530 |   }
 531 |   return { rows: out, removed };
 532 | }
 533 | 
 534 | // ---- Raw parsing ----
 535 | 
 536 | interface ParsedInput {
 537 |   dataType: string;
 538 |   preferredFormat: PreferredFormat;
 539 |   mode: "records" | "geojson" | "grid";
 540 |   rows: Array<Record<string, unknown>>;
 541 |   rawRowCount: number;
 542 |   geoFeatures?: Array<Record<string, unknown>>;
 543 |   gridRoot?: Record<string, unknown>;
 544 |   wrapperKey: string | null;
 545 |   columns: string[];
 546 |   issues: string[];
 547 |   parseActions: string[];
 548 |   malformedLines: number;
 549 |   hadMalformed: boolean;
 550 |   wasText: boolean;
 551 | }
 552 | 
 553 | function isObjectRecord(v: unknown): v is Record<string, unknown> {
 554 |   return Boolean(v && typeof v === "object" && !Array.isArray(v));
 555 | }
 556 | 
 557 | function isFeatureObject(v: unknown): boolean {
 558 |   return isObjectRecord(v) && typeof v.type === "string" && v.type.toLowerCase() === "feature";
 559 | }
 560 | 
 561 | function splitDelimited(content: string, delim: string): string[][] {
 562 |   const rows: string[][] = [];
 563 |   let row: string[] = [];
 564 |   let field = "";
 565 |   let inQuotes = false;
 566 |   for (let i = 0; i < content.length; i++) {
 567 |     const ch = content[i];
 568 |     if (inQuotes) {
 569 |       if (ch === '"') {
 570 |         if (content[i + 1] === '"') {
 571 |           field += '"';
 572 |           i++;
 573 |         } else {
 574 |           inQuotes = false;
 575 |         }
 576 |       } else {
 577 |         field += ch;
 578 |       }
 579 |       continue;
 580 |     }
 581 |     if (ch === '"') {
 582 |       inQuotes = true;
 583 |     } else if (ch === delim) {
 584 |       row.push(field);
 585 |       field = "";
 586 |     } else if (ch === "\n") {
 587 |       row.push(field);
 588 |       field = "";
 589 |       if (row.some((c) => c.trim().length > 0)) rows.push(row);
 590 |       row = [];
 591 |     } else if (ch === "\r") {
 592 |       // ignore CR in CRLF
 593 |     } else {
 594 |       field += ch;
 595 |     }
 596 |   }
 597 |   if (field.length > 0 || row.length > 0) {
 598 |     row.push(field);
 599 |     if (row.some((c) => c.trim().length > 0)) rows.push(row);
 600 |   }
 601 |   return rows;
 602 | }
 603 | 
 604 | function countDelimitersOutsideQuotes(line: string, delim: string): number {
 605 |   let count = 0;
 606 |   let inQuotes = false;
 607 |   for (let i = 0; i < line.length; i++) {
 608 |     const ch = line[i];
 609 |     if (ch === '"') inQuotes = !inQuotes;
 610 |     else if (!inQuotes && ch === delim) count++;
 611 |   }
 612 |   return count;
 613 | }
 614 | 
 615 | function sniffDelimiter(content: string): string | null {
 616 |   const firstLine = content.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
 617 |   const candidates = ["\t", ";", ","];
 618 |   let best: { delim: string; count: number } | null = null;
 619 |   for (const delim of candidates) {
 620 |     const count = countDelimitersOutsideQuotes(firstLine, delim);
 621 |     if (count > 0 && (!best || count > best.count)) best = { delim, count };
 622 |   }
 623 |   return best?.delim ?? null;
 624 | }
 625 | 
 626 | function parseDelimitedInput(
 627 |   content: string,
 628 |   delim: string,
 629 |   detectedFormat: string,
 630 |   issues: string[],
 631 |   parseActions: string[],
 632 | ): ParsedInput | null {
 633 |   const matrix = splitDelimited(content, delim);
 634 |   if (matrix.length === 0) return null;
 635 |   const headers = matrix[0].map((h) => h.trim());
 636 |   let maxCols = headers.length;
 637 |   for (let i = 1; i < matrix.length; i++) maxCols = Math.max(maxCols, matrix[i].length);
 638 |   if (maxCols > headers.length) {
 639 |     for (let i = headers.length; i < maxCols; i++) headers.push(`column_${i + 1}`);
 640 |     issues.push(`Header row expanded with ${maxCols - headers.length} generated column name(s) for wider data rows.`);
 641 |   }
 642 |   const seenHeaders = new Map<string, number>();
 643 |   const uniqueHeaders = headers.map((h, idx) => {
 644 |     const name = h || `column_${idx + 1}`;
 645 |     const count = seenHeaders.get(name.toLowerCase()) ?? 0;
 646 |     if (count > 0) {
 647 |       issues.push(`Duplicate header name "${name}" disambiguated.`);
 648 |       seenHeaders.set(name.toLowerCase(), count + 1);
 649 |       return `${name}_${count + 1}`;
 650 |     }
 651 |     seenHeaders.set(name.toLowerCase(), 1);
 652 |     return name;
 653 |   });
 654 | 
 655 |   const rows: Array<Record<string, unknown>> = [];
 656 |   for (let r = 1; r < matrix.length; r++) {
 657 |     const cols = matrix[r];
 658 |     const rec: Record<string, unknown> = {};
 659 |     for (let c = 0; c < uniqueHeaders.length; c++) {
 660 |       rec[uniqueHeaders[c]] = cols[c] ?? "";
 661 |     }
 662 |     rows.push(rec);
 663 |   }
 664 |   if (delim === "\t") {
 665 |     parseActions.push("Normalized tab-separated input into canonical comma CSV.");
 666 |   } else if (delim === ";") {
 667 |     parseActions.push("Normalized semicolon-delimited input into canonical comma CSV.");
 668 |   }
 669 |   return {
 670 |     dataType: delim === "\t" ? "TSV" : "CSV",
 671 |     preferredFormat: "CSV",
 672 |     mode: "records",
 673 |     rows,
 674 |     rawRowCount: matrix.length - 1,
 675 |     wrapperKey: null,
 676 |     columns: uniqueHeaders,
 677 |     issues,
 678 |     parseActions,
 679 |     malformedLines: 0,
 680 |     hadMalformed: false,
 681 |     wasText: detectedFormat === "TEXT",
 682 |   };
 683 | }
 684 | 
 685 | function parseKeyValueText(content: string): ParsedInput | null {
 686 |   const lines = content
 687 |     .split(/\r?\n/)
 688 |     .map((l) => l.trim())
 689 |     .filter((l) => l.length > 0);
 690 |   if (lines.length === 0) return null;
 691 |   const kvRe = /^\s*([A-Za-z_][A-Za-z0-9 _.-]*?)\s*[=:]\s*(.*)$/;
 692 |   const parsedLines: Array<Record<string, string>> = [];
 693 |   for (const line of lines) {
 694 |     const m = line.match(kvRe);
 695 |     if (!m) return null;
 696 |     parsedLines.push({ [m[1].trim()]: m[2].trim() });
 697 |   }
 698 |   if (parsedLines.length === 0) return null;
 699 |   const allKeys = new Set<string>();
 700 |   for (const rec of parsedLines) for (const k of Object.keys(rec)) allKeys.add(k);
 701 |   const uniform = parsedLines.length >= 2 && parsedLines.every((rec) => Object.keys(rec).length === allKeys.size);
 702 |   const rows = parsedLines.map((rec, idx) => {
 703 |     if (uniform) return rec;
 704 |     return { line: idx + 1, ...rec };
 705 |   });
 706 |   return {
 707 |     dataType: "TEXT",
 708 |     preferredFormat: uniform ? "CSV" : "JSON",
 709 |     mode: "records",
 710 |     rows,
 711 |     rawRowCount: rows.length,
 712 |     wrapperKey: null,
 713 |     columns: uniform ? Array.from(allKeys) : ["line", ...Array.from(allKeys)],
 714 |     issues: ["Unstructured key/value text parsed into tabular records."],
 715 |     parseActions: ["Parsed key=value text lines into records."],
 716 |     malformedLines: 0,
 717 |     hadMalformed: false,
 718 |     wasText: true,
 719 |   };
 720 | }
 721 | 
 722 | function parseTextRecords(content: string): ParsedInput {
 723 |   const lines = content
 724 |     .split(/\r?\n/)
 725 |     .map((l) => l.trim())
 726 |     .filter((l) => l.length > 0);
 727 |   const rows = lines.map((line) => ({ line }));
 728 |   return {
 729 |     dataType: "TEXT",
 730 |     preferredFormat: "JSON",
 731 |     mode: "records",
 732 |     rows,
 733 |     rawRowCount: rows.length,
 734 |     wrapperKey: null,
 735 |     columns: ["line"],
 736 |     issues: ["Unstructured text payload normalized to line records."],
 737 |     parseActions: ["Converted unstructured text lines into structured records."],
 738 |     malformedLines: 0,
 739 |     hadMalformed: false,
 740 |     wasText: true,
 741 |   };
 742 | }
 743 | 
 744 | function parseJsonRoot(root: unknown, rawText: string): ParsedInput {
 745 |   const issues: string[] = [];
 746 |   const parseActions: string[] = [];
 747 | 
 748 |   if (isObjectRecord(root) && typeof root.type === "string") {
 749 |     const typ = root.type.toLowerCase();
 750 |     if (typ === "featurecollection" && Array.isArray(root.features)) {
 751 |       const features = root.features.filter(isObjectRecord);
 752 |       if (features.length !== root.features.length) {
 753 |         issues.push(`${root.features.length - features.length} non-object GeoJSON feature entry(ies) dropped.`);
 754 |       }
 755 |       return {
 756 |         dataType: "GEOJSON",
 757 |         preferredFormat: "GEOJSON",
 758 |         mode: "geojson",
 759 |         rows: [],
 760 |         rawRowCount: features.length,
 761 |         geoFeatures: features,
 762 |         wrapperKey: null,
 763 |         columns: [],
 764 |         issues,
 765 |         parseActions,
 766 |         malformedLines: 0,
 767 |         hadMalformed: false,
 768 |         wasText: false,
 769 |       };
 770 |     }
 771 |     if (typ === "feature") {
 772 |       return {
 773 |         dataType: "GEOJSON",
 774 |         preferredFormat: "GEOJSON",
 775 |         mode: "geojson",
 776 |         rows: [],
 777 |         rawRowCount: 1,
 778 |         geoFeatures: [root],
 779 |         wrapperKey: null,
 780 |         columns: [],
 781 |         issues,
 782 |         parseActions,
 783 |         malformedLines: 0,
 784 |         hadMalformed: false,
 785 |         wasText: false,
 786 |       };
 787 |     }
 788 |   }
 789 | 
 790 |   if (Array.isArray(root)) {
 791 |     if (root.length === TOTAL_CELLS && root.every((v) => typeof v === "number" && Number.isFinite(v))) {
 792 |       return {
 793 |         dataType: "JSON",
 794 |         preferredFormat: "JSON",
 795 |         mode: "grid",
 796 |         rows: [],
 797 |         rawRowCount: root.length,
 798 |         gridRoot: { elevation: root },
 799 |         wrapperKey: null,
 800 |         columns: [],
 801 |         issues,
 802 |         parseActions: ["Interpreted 4,096-element numeric JSON array as an elevation grid."],
 803 |         malformedLines: 0,
 804 |         hadMalformed: false,
 805 |         wasText: false,
 806 |       };
 807 |     }
 808 |     if (root.length > 0 && root.every(isFeatureObject)) {
 809 |       return {
 810 |         dataType: "GEOJSON",
 811 |         preferredFormat: "GEOJSON",
 812 |         mode: "geojson",
 813 |         rows: [],
 814 |         rawRowCount: root.length,
 815 |         geoFeatures: root as Array<Record<string, unknown>>,
 816 |         wrapperKey: null,
 817 |         columns: [],
 818 |         issues,
 819 |         parseActions,
 820 |         malformedLines: 0,
 821 |         hadMalformed: false,
 822 |         wasText: false,
 823 |       };
 824 |     }
 825 |     const rows = root.map((item) => (isObjectRecord(item) ? item : { value: item }));
 826 |     const columns = new Set<string>();
 827 |     for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
 828 |     return {
 829 |       dataType: "JSON",
 830 |       preferredFormat: "JSON",
 831 |       mode: "records",
 832 |       rows,
 833 |       rawRowCount: root.length,
 834 |       wrapperKey: null,
 835 |       columns: Array.from(columns),
 836 |       issues,
 837 |       parseActions,
 838 |       malformedLines: 0,
 839 |       hadMalformed: false,
 840 |       wasText: false,
 841 |     };
 842 |   }
 843 | 
 844 |   if (isObjectRecord(root)) {
 845 |     const entries = Object.entries(root);
 846 |     const gridArrayKey = entries.find(
 847 |       ([k, v]) =>
 848 |         Array.isArray(v) &&
 849 |         ["elevation", "slopedeg", "aspectdeg", "vegetation", "burnablemask", "fuelload"].includes(normalizeToken(k)),
 850 |     );
 851 |     if (gridArrayKey) {
 852 |       const maxLen = entries.reduce((max, [, v]) => (Array.isArray(v) ? Math.max(max, v.length) : max), 1);
 853 |       return {
 854 |         dataType: "JSON",
 855 |         preferredFormat: "JSON",
 856 |         mode: "grid",
 857 |         rows: [],
 858 |         rawRowCount: maxLen,
 859 |         gridRoot: root,
 860 |         wrapperKey: null,
 861 |         columns: [],
 862 |         issues,
 863 |         parseActions: ["Detected JSON raster/grid object layout."],
 864 |         malformedLines: 0,
 865 |         hadMalformed: false,
 866 |         wasText: false,
 867 |       };
 868 |     }
 869 | 
 870 |     const preferredRecordKeys = [
 871 |       "weatherseries",
 872 |       "weather",
 873 |       "waterstagingpoints",
 874 |       "waterpoints",
 875 |       "assets",
 876 |       "firmsdetections",
 877 |       "detections",
 878 |       "records",
 879 |       "rows",
 880 |       "items",
 881 |       "data",
 882 |       "results",
 883 |       "observations",
 884 |       "readings",
 885 |       "events",
 886 |       "samples",
 887 |       "chips",
 888 |       "features",
 889 |     ];
 890 |     let chosenKey: string | null = null;
 891 |     let chosenVal: unknown[] | null = null;
 892 |     for (const wanted of preferredRecordKeys) {
 893 |       const hit = entries.find(([k, v]) => Array.isArray(v) && normalizeToken(k) === wanted);
 894 |       if (hit) {
 895 |         chosenKey = hit[0];
 896 |         chosenVal = hit[1] as unknown[];
 897 |         break;
 898 |       }
 899 |     }
 900 |     if (!chosenVal) {
 901 |       const hit = entries.find(
 902 |         ([, v]) => Array.isArray(v) && v.some((item) => isObjectRecord(item) || Array.isArray(item)),
 903 |       );
 904 |       if (hit) {
 905 |         chosenKey = hit[0];
 906 |         chosenVal = hit[1] as unknown[];
 907 |       }
 908 |     }
 909 |     if (chosenKey && chosenVal) {
 910 |       if (chosenVal.length > 0 && chosenVal.every(isFeatureObject)) {
 911 |         return {
 912 |           dataType: "GEOJSON",
 913 |           preferredFormat: "GEOJSON",
 914 |           mode: "geojson",
 915 |           rows: [],
 916 |           rawRowCount: chosenVal.length,
 917 |           geoFeatures: chosenVal as Array<Record<string, unknown>>,
 918 |           wrapperKey: null,
 919 |           columns: [],
 920 |           issues,
 921 |           parseActions: ["Extracted GeoJSON features array into FeatureCollection."],
 922 |           malformedLines: 0,
 923 |           hadMalformed: false,
 924 |           wasText: false,
 925 |         };
 926 |       }
 927 |       const rows = chosenVal.map((item) => (isObjectRecord(item) ? item : { value: item }));
 928 |       const columns = new Set<string>();
 929 |       for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
 930 |       return {
 931 |         dataType: "JSON",
 932 |         preferredFormat: "JSON",
 933 |         mode: "records",
 934 |         rows,
 935 |         rawRowCount: chosenVal.length,
 936 |         wrapperKey: chosenKey,
 937 |         columns: Array.from(columns),
 938 |         issues,
 939 |         parseActions,
 940 |         malformedLines: 0,
 941 |         hadMalformed: false,
 942 |         wasText: false,
 943 |       };
 944 |     }
 945 | 
 946 |     // Single record object
 947 |     return {
 948 |       dataType: "JSON",
 949 |       preferredFormat: "JSON",
 950 |       mode: "records",
 951 |       rows: [root],
 952 |       rawRowCount: 1,
 953 |       wrapperKey: null,
 954 |       columns: Object.keys(root),
 955 |       issues,
 956 |       parseActions,
 957 |       malformedLines: 0,
 958 |       hadMalformed: false,
 959 |       wasText: false,
 960 |     };
 961 |   }
 962 | 
 963 |   // JSON primitive root
 964 |   return {
 965 |     dataType: "JSON",
 966 |     preferredFormat: "JSON",
 967 |     mode: "records",
 968 |     rows: [{ value: root }],
 969 |     rawRowCount: 1,
 970 |     wrapperKey: null,
 971 |     columns: ["value"],
 972 |     issues,
 973 |     parseActions: ["Wrapped primitive JSON payload as a single record."],
 974 |     malformedLines: 0,
 975 |     hadMalformed: false,
 976 |     wasText: false,
 977 |   };
 978 | }
 979 | 
 980 | function tryParseJsonl(content: string): ParsedInput | null {
 981 |   const lines = content
 982 |     .split(/\r?\n/)
 983 |     .map((l) => l.trim())
 984 |     .filter((l) => l.length > 0);
 985 |   if (lines.length === 0) return null;
 986 |   const rows: Array<Record<string, unknown>> = [];
 987 |   const issues: string[] = [];
 988 |   let malformed = 0;
 989 |   for (const line of lines) {
 990 |     try {
 991 |       const parsed = JSON.parse(line) as unknown;
 992 |       if (Array.isArray(parsed)) {
 993 |         for (const item of parsed) rows.push(isObjectRecord(item) ? item : { value: item });
 994 |       } else if (isObjectRecord(parsed)) {
 995 |         rows.push(parsed);
 996 |       } else {
 997 |         rows.push({ value: parsed });
 998 |       }
 999 |     } catch {
1000 |       malformed++;
1001 |     }
1002 |   }
1003 |   if (rows.length === 0) return null;
1004 |   if (malformed > 0) {
1005 |     issues.push(`Recovered ${rows.length} JSONL record(s); skipped ${malformed} malformed line(s).`);
1006 |   }
1007 |   const columns = new Set<string>();
1008 |   for (const r of rows) for (const k of Object.keys(r)) columns.add(k);
1009 |   return {
1010 |     dataType: "JSONL",
1011 |     preferredFormat: "JSON",
1012 |     mode: "records",
1013 |     rows,
1014 |     rawRowCount: rows.length + malformed,
1015 |     wrapperKey: null,
1016 |     columns: Array.from(columns),
1017 |     issues,
1018 |     parseActions: ["Normalized JSON Lines payload into a canonical JSON record array."],
1019 |     malformedLines: malformed,
1020 |     hadMalformed: malformed > 0,
1021 |     wasText: false,
1022 |   };
1023 | }
1024 | 
1025 | function parseUnknownInput(content: string, ml: UnknownDataMlIdentification): ParsedInput {
1026 |   const trimmed = content.replace(/^\uFEFF/, "").trim();
1027 |   const detected = ml.detectedFormat;
1028 |   const issues: string[] = [];
1029 |   const parseActions: string[] = [];
1030 | 
1031 |   if (trimmed.length === 0) {
1032 |     return {
1033 |       dataType: "TEXT",
1034 |       preferredFormat: "JSON",
1035 |       mode: "records",
1036 |       rows: [],
1037 |       rawRowCount: 0,
1038 |       wrapperKey: null,
1039 |       columns: [],
1040 |       issues: ["Input payload was empty after trimming whitespace."],
1041 |       parseActions: [],
1042 |       malformedLines: 0,
1043 |       hadMalformed: false,
1044 |       wasText: true,
1045 |     };
1046 |   }
1047 | 
1048 |   if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
1049 |     try {
1050 |       const root = JSON.parse(trimmed) as unknown;
1051 |       return parseJsonRoot(root, trimmed);
1052 |     } catch {
1053 |       const jsonl = tryParseJsonl(content);
1054 |       if (jsonl) return jsonl;
1055 |       issues.push("Malformed JSON payload recovered as line records.");
1056 |     }
1057 |   }
1058 | 
1059 |   if (detected === "JSONL" || detected === "GEOJSON") {
1060 |     const jsonl = tryParseJsonl(content);
1061 |     if (jsonl) return jsonl;
1062 |     if (detected === "GEOJSON" && !issues.some((i) => i.includes("Malformed JSON"))) {
1063 |       issues.push("Malformed GeoJSON payload recovered as line records.");
1064 |     }
1065 |   }
1066 | 
1067 |   const delim = sniffDelimiter(trimmed);
1068 |   const nonEmptyLines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
1069 |   if (delim && (detected === "CSV" || nonEmptyLines.length >= 2)) {
1070 |     const parsed = parseDelimitedInput(content, delim, detected, issues, parseActions);
1071 |     if (parsed) {
1072 |       if (issues.some((i) => i.includes("Malformed"))) parsed.hadMalformed = true;
1073 |       return parsed;
1074 |     }
1075 |   }
1076 | 
1077 |   if (detected === "CSV" && nonEmptyLines.length === 1 && delim) {
1078 |     const parsed = parseDelimitedInput(content, delim, detected, issues, parseActions);
1079 |     if (parsed) return parsed;
1080 |   }
1081 | 
1082 |   const kv = parseKeyValueText(content);
1083 |   if (kv) {
1084 |     if (issues.length > 0) kv.issues = [...issues, ...kv.issues];
1085 |     return kv;
1086 |   }
1087 | 
1088 |   const text = parseTextRecords(content);
1089 |   if (issues.length > 0) {
1090 |     text.issues = [...issues, ...text.issues];
1091 |     text.hadMalformed = issues.some((i) => i.includes("Malformed"));
1092 |   }
1093 |   return text;
1094 | }
1095 | 
1096 | // ---- Domain resolution, sorting, ordering ----
1097 | 
1098 | function keysLookWeather(rows: Array<Record<string, unknown>>): boolean {
1099 |   return rows.some((r) => {
1100 |     const keys = new Set(Object.keys(r).map(normalizeToken));
1101 |     const wind = ["windspeedmps", "windspeed", "wind", "ws", "ws10m"].some((k) => keys.has(k));
1102 |     const temp = ["temperaturec", "temp", "tempc", "t2m"].some((k) => keys.has(k));
1103 |     return wind && temp;
1104 |   });
1105 | }
1106 | 
1107 | function rowsLookFirms(rows: Array<Record<string, unknown>>): boolean {
1108 |   return rows.some((r) => {
1109 |     const keys = new Set(Object.keys(r).map(normalizeToken));
1110 |     const hasBright = ["brightti4k", "brightti4", "brightt14", "frpmw", "frp"].some((k) => keys.has(k));
1111 |     const hasCoord =
1112 |       (keys.has("lat") || keys.has("latitude")) && (keys.has("lon") || keys.has("lng") || keys.has("longitude"));
1113 |     return hasBright && hasCoord;
1114 |   });
1115 | }
1116 | 
1117 | function resolveDomainCategory(
1118 |   ml: UnknownDataMlIdentification,
1119 |   rows: Array<Record<string, unknown>>,
1120 |   gridRoot?: Record<string, unknown>,
1121 | ): AntigravityDomainCategory {
1122 |   if (gridRoot) {
1123 |     const elev = gridRoot.elevation;
1124 |     if (Array.isArray(elev) && elev.length === TOTAL_CELLS && elev.every((v) => typeof v === "number" && Number.isFinite(v))) {
1125 |       return "GRID_LAYER";
1126 |     }
1127 |   }
1128 |   if (ml.available && !ml.isOutOfDistribution) {
1129 |     const mapped = ML_CLASS_TO_DOMAIN[ml.predictedClass];
1130 |     if (mapped) return mapped;
1131 |   }
1132 |   // When ML confidence is low/OOD, fall back to structural schema detection
1133 |   // rather than discarding payloads with clear domain columns.
1134 |   if (gridRoot) return "GRID_LAYER";
1135 |   if (rowsLookFirms(rows)) return "FIRE_PERIMETER";
1136 |   if (keysLookWeather(rows)) return "WEATHER_SERIES";
1137 |   if (
1138 |     rows.some((r) => {
1139 |       const k = new Set(Object.keys(r).map(normalizeToken));
1140 |       return k.has("capacityliters") || k.has("flowratelpm") || k.has("pointid");
1141 |     })
1142 |   ) {
1143 |     return "WATER_POINTS";
1144 |   }
1145 |   if (
1146 |     rows.some((r) => {
1147 |       const k = new Set(Object.keys(r).map(normalizeToken));
1148 |       return (k.has("assets") || k.has("assetid")) && (k.has("priorityweight") || k.has("populationatrisk") || k.has("name"));
1149 |     })
1150 |   ) {
1151 |     return "PROTECTED_ASSETS";
1152 |   }
1153 |   return "UNKNOWN";
1154 | }
1155 | 
1156 | interface SortPlan {
1157 |   sortKeys: string[];
1158 |   compare: (a: Record<string, unknown>, b: Record<string, unknown>) => number;
1159 | }
1160 | 
1161 | function monthRank(val: unknown): number {
1162 |   if (typeof val === "number") return val;
1163 |   const s = String(val ?? "").trim().toLowerCase();
1164 |   const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
1165 |   const idx = months.findIndex((m) => s === m || s.startsWith(m));
1166 |   if (idx >= 0) return idx + 1;
1167 |   const n = Number(s);
1168 |   return Number.isFinite(n) ? n : 99;
1169 | }
1170 | 
1171 | function weekdayRank(val: unknown): number {
1172 |   if (typeof val === "number") return val;
1173 |   const s = String(val ?? "").trim().toLowerCase();
1174 |   const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
1175 |   const idx = days.findIndex((d) => s === d || s.startsWith(d));
1176 |   if (idx >= 0) return idx;
1177 |   const n = Number(s);
1178 |   return Number.isFinite(n) ? n : 99;
1179 | }
1180 | 
1181 | function compareValues(a: unknown, b: unknown, key: string): number {
1182 |   if (a === null || a === undefined || a === "") return b === null || b === undefined || b === "" ? 0 : 1;
1183 |   if (b === null || b === undefined || b === "") return -1;
1184 |   if (key === "month") return monthRank(a) - monthRank(b);
1185 |   if (key === "day") {
1186 |     const ar = weekdayRank(a);
1187 |     const br = weekdayRank(b);
1188 |     if (ar < 99 || br < 99) return ar - br;
1189 |   }
1190 |   if (typeof a === "number" && typeof b === "number") return a - b;
1191 |   if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
1192 |   if (typeof a === "number" && typeof b === "string") {
1193 |     const bn = parseStrictNumeric(b);
1194 |     if (bn !== null) return a - bn;
1195 |   }
1196 |   if (typeof a === "string" && typeof b === "number") {
1197 |     const an = parseStrictNumeric(a);
1198 |     if (an !== null) return an - b;
1199 |   }
1200 |   return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
1201 | }
1202 | 
1203 | function presentKeys(rows: Array<Record<string, unknown>>, desired: string[]): string[] {
1204 |   const present = new Set<string>();
1205 |   for (const r of rows) for (const k of Object.keys(r)) present.add(k);
1206 |   return desired.filter((k) => present.has(k));
1207 | }
1208 | 
1209 | function buildSortPlan(
1210 |   mlClass: string,
1211 |   domainCategory: AntigravityDomainCategory,
1212 |   sampleRows: Array<Record<string, unknown>>,
1213 | ): SortPlan {
1214 |   const plans: Array<{ keys: string[]; dirs: Array<"asc" | "desc"> }> = [];
1215 |   if (mlClass === "SFT_DIALOGUE_JSONL") {
1216 |     return { sortKeys: [], compare: () => 0 };
1217 |   }
1218 |   if (domainCategory === "WEATHER_SERIES" || mlClass === "WEATHER_SERIES") {
1219 |     let keys = presentKeys(sampleRows, ["tick", "simulatedMinutes", "timestamp", "date", "time"]);
1220 |     if (keys.length === 0) keys = presentKeys(sampleRows, ["temperatureC", "relativeHumidityPct"]);
1221 |     plans.push({ keys, dirs: keys.map(() => "asc") });
1222 |   } else if (domainCategory === "PROTECTED_ASSETS" || mlClass === "PROTECTED_ASSETS") {
1223 |     const keys = presentKeys(sampleRows, ["priorityWeight", "populationAtRisk", "assetId", "name"]);
1224 |     plans.push({ keys, dirs: ["desc", "desc", "asc", "asc"] });
1225 |   } else if (domainCategory === "WATER_POINTS" || mlClass === "WATER_POINTS") {
1226 |     const keys = presentKeys(sampleRows, ["capacityLiters", "flowRateLpm", "pointId", "name"]);
1227 |     plans.push({ keys, dirs: ["desc", "desc", "asc", "asc"] });
1228 |   } else if (domainCategory === "FIRE_PERIMETER" || mlClass === "WILDFIRE_EVENT_FEED") {
1229 |     let keys = presentKeys(sampleRows, ["acqDate", "acqTimeUtc", "frpMw"]);
1230 |     if (keys.length > 0) {
1231 |       plans.push({ keys, dirs: keys.map(() => "desc") });
1232 |     } else {
1233 |       keys = presentKeys(sampleRows, ["date", "updated", "id", "title", "name"]);
1234 |       plans.push({ keys, dirs: keys.map((k) => (k === "id" || k === "title" || k === "name" ? "asc" : "desc")) });
1235 |     }
1236 |   } else if (domainCategory === "GRID_LAYER" || mlClass === "NDWS_RASTER_CHIP" || mlClass === "GRID_LAYER") {
1237 |     let keys = presentKeys(sampleRows, ["row", "col"]);
1238 |     if (keys.length === 0) keys = presentKeys(sampleRows, ["sampleIdx", "sampleId", "chipId", "id"]);
1239 |     if (keys.length === 0 && sampleRows.length > 0) {
1240 |       keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
1241 |     }
1242 |     plans.push({ keys, dirs: keys.map(() => "asc") });
1243 |   } else if (mlClass === "HISTORICAL_FWI_TABULAR") {
1244 |     let keys = presentKeys(sampleRows, ["year", "month", "day"]);
1245 |     if (keys.length > 0) {
1246 |       const rest = presentKeys(sampleRows, ["FWI", "area"]);
1247 |       keys = keys.concat(rest);
1248 |     } else if (sampleRows.length > 0) {
1249 |       keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
1250 |     }
1251 |     plans.push({ keys, dirs: keys.map(() => "asc") });
1252 |   } else {
1253 |     let keys = presentKeys(sampleRows, ["row", "col"]);
1254 |     if (keys.length === 0 && sampleRows.length > 0) {
1255 |       keys = Object.keys(sampleRows[0]).sort().slice(0, 2);
1256 |     }
1257 |     plans.push({ keys, dirs: keys.map(() => "asc") });
1258 |   }
1259 | 
1260 |   const specs = plans[0] ?? { keys: [], dirs: [] };
1261 |   const sortKeys = specs.keys;
1262 |   return {
1263 |     sortKeys,
1264 |     compare: (a, b) => {
1265 |       for (let i = 0; i < specs.keys.length; i++) {
1266 |         const key = specs.keys[i];
1267 |         const cmp = compareValues(a[key], b[key], key);
1268 |         if (cmp !== 0) return specs.dirs[i] === "desc" ? -cmp : cmp;
1269 |       }
1270 |       return 0;
1271 |     },
1272 |   };
1273 | }
1274 | 
1275 | function applySortPlan(rows: Array<Record<string, unknown>>, plan: SortPlan): { rows: Array<Record<string, unknown>>; changed: boolean } {
1276 |   if (plan.sortKeys.length === 0 || rows.length <= 1) return { rows, changed: false };
1277 |   const decorated = rows.map((row, idx) => ({ row, idx }));
1278 |   decorated.sort((a, b) => plan.compare(a.row, b.row) || a.idx - b.idx);
1279 |   return {
1280 |     rows: decorated.map((d) => d.row),
1281 |     changed: decorated.some((d, i) => d.idx !== i),
1282 |   };
1283 | }
1284 | 
1285 | function preferredOrderFor(mlClass: string, domainCategory: AntigravityDomainCategory): string[] {
1286 |   if (mlClass === "HISTORICAL_FWI_TABULAR") return FWI_COLUMN_ORDER;
1287 |   if (domainCategory === "WEATHER_SERIES" || mlClass === "WEATHER_SERIES") return WEATHER_COLUMN_ORDER;
1288 |   if (domainCategory === "PROTECTED_ASSETS" || mlClass === "PROTECTED_ASSETS") return ASSET_COLUMN_ORDER;
1289 |   if (domainCategory === "WATER_POINTS" || mlClass === "WATER_POINTS") return WATER_COLUMN_ORDER;
1290 |   if (domainCategory === "FIRE_PERIMETER" || mlClass === "WILDFIRE_EVENT_FEED") return FIRMS_COLUMN_ORDER;
1291 |   if (domainCategory === "GRID_LAYER" || mlClass === "NDWS_RASTER_CHIP") return GRID_ROW_COLUMN_ORDER;
1292 |   return [];
1293 | }
1294 | 
1295 | function orderRow(row: Record<string, unknown>, preferred: string[]): Record<string, unknown> {
1296 |   const out: Record<string, unknown> = {};
1297 |   for (const k of preferred) {
1298 |     if (k in row) out[k] = row[k];
1299 |   }
1300 |   for (const k of Object.keys(row).sort()) {
1301 |     if (!(k in out)) out[k] = row[k];
1302 |   }
1303 |   return out;
1304 | }
1305 | 
1306 | function collectOrderedColumns(rows: Array<Record<string, unknown>>, preferred: string[], fallbackColumns: string[]): string[] {
1307 |   const present = new Set<string>();
1308 |   if (rows.length > 0) {
1309 |     for (const r of rows) for (const k of Object.keys(r)) present.add(k);
1310 |   } else {
1311 |     for (const raw of fallbackColumns) present.add(canonicalKey(raw));
1312 |   }
1313 |   const out: string[] = [];
1314 |   for (const k of preferred) if (present.has(k)) out.push(k);
1315 |   for (const k of Array.from(present).sort()) if (!out.includes(k)) out.push(k);
1316 |   return out;
1317 | }
1318 | 
1319 | function csvCell(v: unknown): string {
1320 |   if (v === null || v === undefined) return "";
1321 |   if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
1322 |   if (typeof v === "boolean") return v ? "true" : "false";
1323 |   const str = typeof v === "string" ? v : JSON.stringify(v);
1324 |   if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
1325 |   return str;
1326 | }
1327 | 
1328 | function serializeCsv(rows: Array<Record<string, unknown>>, columns: string[]): string {
1329 |   const header = columns.join(",");
1330 |   const lines = rows.map((r) => columns.map((c) => csvCell(r[c])).join(","));
1331 |   return [header, ...lines].join("\n");
1332 | }
1333 | 
1334 | function detectCrs(
1335 |   content: string,
1336 |   columns: string[],
1337 |   isGeoJson: boolean,
1338 |   gridRoot?: Record<string, unknown>,
1339 | ): string | null {
1340 |   const head = content.slice(0, 60_000);
1341 |   const explicit = head.match(/EPSG\s*[:;_-]?\s*(\d{4,5})/i);
1342 |   if (explicit) return `EPSG:${explicit[1]}`;
1343 |   const rootCrs = gridRoot?.crs;
1344 |   if (typeof rootCrs === "string" && rootCrs.trim()) {
1345 |     const embedded = rootCrs.match(/EPSG\s*[:;_-]?\s*(\d{4,5})/i);
1346 |     return embedded ? `EPSG:${embedded[1]}` : rootCrs.trim().slice(0, 120);
1347 |   }
1348 |   if (isGeoJson) return "EPSG:4326";
1349 |   const tokens = new Set(columns.map(normalizeToken));
1350 |   if ((tokens.has("lat") || tokens.has("latitude")) && (tokens.has("lon") || tokens.has("lng") || tokens.has("longitude"))) {
1351 |     return "EPSG:4326";
1352 |   }
1353 |   if (/wgs\s*84|wgs84|crs84/i.test(head)) return "EPSG:4326";
1354 |   return null;
1355 | }
1356 | 
1357 | function round3(n: number): number {
1358 |   return Math.round(n * 1000) / 1000;
1359 | }
1360 | 
1361 | function clamp01(n: number): number {
1362 |   return Math.max(0, Math.min(1, n));
1363 | }
1364 | 
1365 | // ---- Grid normalization ----
1366 | 
1367 | function normalizeGridCell(value: unknown, stats: NormStats): unknown {
1368 |   if (value === null || value === undefined) {
1369 |     stats.missingNormalized++;
1370 |     return null;
1371 |   }
1372 |   if (typeof value === "number") {
1373 |     if (Number.isFinite(value)) return value;
1374 |     stats.missingNormalized++;
1375 |     return null;
1376 |   }
1377 |   if (typeof value === "boolean") return value;
1378 |   if (typeof value === "string") {
1379 |     if (isMissingString(value)) {
1380 |       stats.missingNormalized++;
1381 |       return null;
1382 |     }
1383 |     const trimmed = value.trim();
1384 |     if (trimmed !== value) stats.trimmedCells++;
1385 |     const n = parseNumericWithUnits(trimmed);
1386 |     if (n !== null) return n;
1387 |     stats.invalidNumeric.set("grid-cell", (stats.invalidNumeric.get("grid-cell") ?? 0) + 1);
1388 |     return null;
1389 |   }
1390 |   return cleanDeep(value, stats);
1391 | }
1392 | 
1393 | function normalizeGridRoot(
1394 |   root: Record<string, unknown>,
1395 |   stats: NormStats,
1396 | ): { normalized: Record<string, unknown>; rawCount: number; cleanedCount: number } {
1397 |   const entries = Object.entries(root);
1398 |   entries.sort(([a], [b]) => {
1399 |     const ia = GRID_ROOT_ORDER.indexOf(canonicalGridKey(a));
1400 |     const ib = GRID_ROOT_ORDER.indexOf(canonicalGridKey(b));
1401 |     if (ia !== -1 && ib !== -1) return ia - ib;
1402 |     if (ia !== -1) return -1;
1403 |     if (ib !== -1) return 1;
1404 |     return a.localeCompare(b);
1405 |   });
1406 |   const normalized: Record<string, unknown> = {};
1407 |   let maxLen = 0;
1408 |   let validLargest = 0;
1409 |   for (const [rawKey, rawVal] of entries) {
1410 |     const key = canonicalGridKey(rawKey);
1411 |     if (key !== rawKey.trim()) stats.headersRenamed.add(rawKey);
1412 |     if (Array.isArray(rawVal)) {
1413 |       const arr = rawVal.map((v) => normalizeGridCell(v, stats));
1414 |       normalized[key] = arr;
1415 |       const valid = arr.filter((v) => v !== null).length;
1416 |       if (arr.length > maxLen) {
1417 |         maxLen = arr.length;
1418 |         validLargest = valid;
1419 |       }
1420 |     } else {
1421 |       normalized[key] = normalizePrimitive(rawVal, key, stats);
1422 |     }
1423 |   }
1424 |   const rawCount = maxLen > 0 ? maxLen : 1;
1425 |   const cleanedCount = maxLen > 0 ? validLargest : isEmptyRow(normalized) ? 0 : 1;
1426 |   return { normalized, rawCount, cleanedCount };
1427 | }
1428 | 
1429 | // ---- Routing ----
1430 | 
1431 | interface RoutingParams {
1432 |   ml: UnknownDataMlIdentification | null;
1433 |   domainCategory: AntigravityDomainCategory;
1434 |   rows: Array<Record<string, unknown>>;
1435 |   hasRows: boolean;
1436 |   hasFullElevation: boolean;
1437 |   sortKeys: string[];
1438 |   gateOod: boolean;
1439 | }
1440 | 
1441 | export function buildCleanRoutingDecision(params: RoutingParams): CleanRoutingDecision {
1442 |   const ml = params.ml;
1443 |   const mlClass = ml?.predictedClass ?? "UNKNOWN";
1444 |   const mlConfidence = round3(ml?.confidence ?? 0);
1445 |   const isOutOfDistribution = ml?.isOutOfDistribution ?? false;
1446 |   const rows = params.rows;
1447 |   const looksFirms = rowsLookFirms(rows);
1448 | 
1449 |   let targetSection: CleanRoutingTarget = "metadataOnly";
1450 |   let autoApply = false;
1451 |   let reason = "";
1452 | 
1453 |   if (params.domainCategory === "WEATHER_SERIES") {
1454 |     targetSection = "weatherSeries";
1455 |     autoApply = params.hasRows;
1456 |     reason = "Weather series rows sorted chronologically and normalized to the FIRELINE weatherSeries schema.";
1457 |   } else if (params.domainCategory === "PROTECTED_ASSETS") {
1458 |     targetSection = "assets";
1459 |     autoApply = params.hasRows;
1460 |     reason = "Protected assets sorted by priority/population and normalized to the FIRELINE assets schema.";
1461 |   } else if (params.domainCategory === "WATER_POINTS") {
1462 |     targetSection = "waterStagingPoints";
1463 |     autoApply = params.hasRows;
1464 |     reason = "Water points sorted by capacity/flow and normalized to the FIRELINE waterStagingPoints schema.";
1465 |   } else if (params.domainCategory === "GRID_LAYER") {
1466 |     if (params.hasFullElevation) {
1467 |       targetSection = "elevation";
1468 |       autoApply = true;
1469 |       reason = "Complete 4,096-cell numeric elevation array validated for FIRELINE elevation application.";
1470 |     } else {
1471 |       targetSection = "metadataOnly";
1472 |       autoApply = false;
1473 |       reason = "Grid/raster layer normalized and archived; FIRELINE elevation application requires a complete 4,096-cell numeric elevation array.";
1474 |     }
1475 |   } else if (params.domainCategory === "FIRE_PERIMETER") {
1476 |     if (looksFirms) {
1477 |       targetSection = "firmsDetections";
1478 |       autoApply = params.hasRows;
1479 |       reason = "NASA FIRMS thermal-anomaly rows sorted by acquisition time/FRP and normalized to the FIRELINE firmsDetections schema.";
1480 |     } else {
1481 |       targetSection = "metadataOnly";
1482 |       autoApply = false;
1483 |       reason = "Wildfire event/perimeter feed normalized and archived; no FIRMS thermal-detection columns (bright_ti4/lat/lon) were present to bind to firmsDetections.";
1484 |     }
1485 |   } else if (params.domainCategory === "SENSOR_TELEMETRY") {
1486 |     if (keysLookWeather(rows)) {
1487 |       targetSection = "weatherSeries";
1488 |       autoApply = params.hasRows;
1489 |       reason = "Sensor telemetry normalized as weather observations for the FIRELINE weatherSeries schema.";
1490 |     } else {
1491 |       targetSection = "metadataOnly";
1492 |       autoApply = false;
1493 |       reason = "Sensor telemetry normalized and archived; no weather-series columns detected for automatic layer application.";
1494 |     }
1495 |   } else if (params.domainCategory === "TABULAR_GENERIC") {
1496 |     targetSection = "metadataOnly";
1497 |     autoApply = false;
1498 |     reason =
1499 |       mlClass === "HISTORICAL_FWI_TABULAR"
1500 |         ? "Historical FWI/tabular dataset cleaned, sorted, and archived; active FIRELINE dataset unchanged."
1501 |         : "Tabular dataset cleaned, sorted, and archived; no direct FIRELINE layer slot matched.";
1502 |   } else {
1503 |     targetSection = "metadataOnly";
1504 |     autoApply = false;
1505 |     reason = `Payload classified as ${mlClass} (${Math.round(mlConfidence * 100)}%) and archived; no FIRELINE layer schema matched (manual review required).`;
1506 |   }
1507 | 
1508 |   if (targetSection !== "metadataOnly" && !params.hasRows) {
1509 |     targetSection = "metadataOnly";
1510 |     autoApply = false;
1511 |     reason = "No valid data rows were recovered; normalized artifact archived only.";
1512 |   }
1513 | 
1514 |   if (params.gateOod && Boolean(ml?.available) && ml!.isOutOfDistribution) {
1515 |     if (targetSection === "metadataOnly") {
1516 |       autoApply = false;
1517 |       reason = `Out-of-distribution payload (ML ${mlClass}, ${Math.round(mlConfidence * 100)}%) isolated in the cleaned archive for manual review; active dataset unchanged.`;
1518 |     } else {
1519 |       reason = `${reason} ML confidence (${Math.round(mlConfidence * 100)}%) was below the OOD threshold; route confirmed by detected schema fields.`;
1520 |     }
1521 |   }
1522 | 
1523 |   return {
1524 |     mlClass,
1525 |     mlConfidence,
1526 |     isOutOfDistribution,
1527 |     targetSection,
1528 |     sortKeys: params.sortKeys,
1529 |     autoApply,
1530 |     applied: false,
1531 |     reason,
1532 |   };
1533 | }
1534 | 
1535 | // ---- Main local cleaner ----
1536 | 
1537 | export interface LocalMlCleanResult {
1538 |   analysis: AntigravityCleanOutput;
1539 |   mlIdentification: UnknownDataMlIdentification;
1540 |   routing: CleanRoutingDecision;
1541 |   durationMs: number;
1542 | }
1543 | 
1544 | function limitList(items: string[], max = 20, maxLen = 400): string[] {
1545 |   const out: string[] = [];
1546 |   const seen = new Set<string>();
1547 |   for (const item of items) {
1548 |     const clean = item.trim().slice(0, maxLen);
1549 |     if (!clean || seen.has(clean)) continue;
1550 |     seen.add(clean);
1551 |     out.push(clean);
1552 |     if (out.length >= max) break;
1553 |   }
1554 |   return out;
1555 | }
1556 | 
1557 | export function cleanUnknownDataLocally(params: {
1558 |   fileName: string;
1559 |   content: string;
1560 |   mlIdentification?: UnknownDataMlIdentification;
1561 |   inspectReport?: { duplicateRows?: number; missingValues?: number };
1562 | }): LocalMlCleanResult {
1563 |   const t0 = performance.now();
1564 |   const safeName = sanitizeUploadFileName(params.fileName);
1565 |   const ml = params.mlIdentification ?? identifyUnknownDatasetMl(safeName, params.content);
1566 |   const parsed = parseUnknownInput(params.content, ml);
1567 |   const issues: string[] = [...parsed.issues];
1568 |   const actions: string[] = [...parsed.parseActions];
1569 |   const stats = createNormStats();
1570 | 
1571 |   const mlClass = ml.predictedClass;
1572 |   let domainCategory: AntigravityDomainCategory;
1573 |   let cleanedFormat: PreferredFormat = parsed.preferredFormat;
1574 |   let cleanedContent = "";
1575 |   let rowCountBefore = parsed.rawRowCount;
1576 |   let rowCountAfter = 0;
1577 |   let sortKeys: string[] = [];
1578 |   let hasFullElevation = false;
1579 |   let crsDetected: string | null = null;
1580 |   let rowsForRouting: Array<Record<string, unknown>> = [];
1581 | 
1582 |   let removedDuplicates = 0;
1583 |   let emptyDropped = 0;
1584 |   let blockedReason: string | null = null;
1585 | 
1586 |   if (parsed.mode === "grid") {
1587 |     const root = parsed.gridRoot ?? {};
1588 |     domainCategory = resolveDomainCategory(ml, [], root);
1589 |     const gridRes = normalizeGridRoot(root, stats);
1590 |     const normalizedRoot = gridRes.normalized;
1591 |     rowCountBefore = gridRes.rawCount;
1592 |     rowCountAfter = gridRes.cleanedCount;
1593 |     const elev = normalizedRoot.elevation;
1594 |     hasFullElevation =
1595 |       Array.isArray(elev) &&
1596 |       elev.length === TOTAL_CELLS &&
1597 |       elev.every((v) => typeof v === "number" && Number.isFinite(v));
1598 |     cleanedFormat = "JSON";
1599 |     cleanedContent = JSON.stringify(normalizedRoot);
1600 |     crsDetected = detectCrs(params.content, [], false, normalizedRoot);
1601 |     domainCategory = resolveDomainCategory(ml, [], normalizedRoot);
1602 |     if (stats.headersRenamed.size > 0) {
1603 |       actions.push(`Canonicalized ${stats.headersRenamed.size} grid field name(s) to FIRELINE schema.`);
1604 |     }
1605 |     actions.push(
1606 |       hasFullElevation
1607 |         ? "Validated complete 4,096-cell numeric elevation array."
1608 |         : "Normalized JSON grid-layer keys and numeric arrays.",
1609 |     );
1610 |   } else if (parsed.mode === "geojson") {
1611 |     domainCategory = resolveDomainCategory(ml, []);
1612 |     const rawFeatures = parsed.geoFeatures ?? [];
1613 |     const featureEntries: Array<{
1614 |       props: Record<string, unknown>;
1615 |       feature: Record<string, unknown>;
1616 |       idx: number;
1617 |     }> = [];
1618 |     let missingProps = 0;
1619 |     for (let idx = 0; idx < rawFeatures.length; idx++) {
1620 |       const rawFeature = rawFeatures[idx];
1621 |       const rawProps = isObjectRecord(rawFeature.properties) ? rawFeature.properties : {};
1622 |       if (!isObjectRecord(rawFeature.properties)) missingProps++;
1623 |       const props = normalizeRow(rawProps, stats);
1624 |       const geometry =
1625 |         rawFeature.geometry === null || rawFeature.geometry === undefined
1626 |           ? null
1627 |           : cleanDeep(rawFeature.geometry, stats);
1628 |       const id = typeof rawFeature.id === "string" || typeof rawFeature.id === "number" ? rawFeature.id : undefined;
1629 |       const feature: Record<string, unknown> = {
1630 |         type: "Feature",
1631 |         ...(id !== undefined ? { id } : {}),
1632 |         properties: props,
1633 |         geometry,
1634 |       };
1635 |       featureEntries.push({ props, feature, idx });
1636 |     }
1637 |     if (missingProps > 0) {
1638 |       issues.push(`${missingProps} GeoJSON feature(s) were missing a properties object and defaulted to empty properties.`);
1639 |     }
1640 |     const deduped: typeof featureEntries = [];
1641 |     const seenFeatures = new Set<string>();
1642 |     for (const entry of featureEntries) {
1643 |       const sig = stableStringify(entry.feature);
1644 |       if (seenFeatures.has(sig)) {
1645 |         removedDuplicates++;
1646 |         continue;
1647 |       }
1648 |       seenFeatures.add(sig);
1649 |       deduped.push(entry);
1650 |     }
1651 |     const propsRows = deduped.map((d) => d.props);
1652 |     const sortPlan = buildSortPlan(mlClass, domainCategory, propsRows);
1653 |     sortKeys = sortPlan.sortKeys;
1654 |     let changed = false;
1655 |     if (sortPlan.sortKeys.length > 0 && deduped.length > 1) {
1656 |       const originalOrder = deduped.map((d) => d.idx);
1657 |       deduped.sort((a, b) => sortPlan.compare(a.props, b.props) || a.idx - b.idx);
1658 |       changed = deduped.some((d, i) => d.idx !== originalOrder[i]);
1659 |     }
1660 |     const preferred = preferredOrderFor(mlClass, domainCategory);
1661 |     const features = deduped.map((entry) => ({
1662 |       ...entry.feature,
1663 |       properties: orderRow(entry.props, preferred),
1664 |     }));
1665 |     rowsForRouting = propsRows;
1666 |     rowCountAfter = features.length;
1667 |     cleanedFormat = "GEOJSON";
1668 |     cleanedContent = JSON.stringify({ type: "FeatureCollection", features });
1669 |     crsDetected = detectCrs(params.content, [], true);
1670 |     actions.push("Canonicalized GeoJSON FeatureCollection features, geometry, and properties.");
1671 |     if (sortPlan.sortKeys.length > 0) {
1672 |       actions.push(
1673 |         `${changed ? "Sorted" : "Verified sort order of"} ${features.length} GeoJSON feature(s) by ${sortKeys.join(", ")}.`,
1674 |       );
1675 |     }
1676 |   } else {
1677 |     const normalizedRows = parsed.rows.map((r) => normalizeRow(r, stats));
1678 |     const nonEmptyRows = normalizedRows.filter((r) => !isEmptyRow(r));
1679 |     emptyDropped = normalizedRows.length - nonEmptyRows.length;
1680 |     inferNumericColumns(nonEmptyRows, stats);
1681 |     const deduped = dedupeRecords(nonEmptyRows);
1682 |     removedDuplicates = deduped.removed;
1683 |     domainCategory = resolveDomainCategory(ml, deduped.rows);
1684 |     const sortPlan = buildSortPlan(mlClass, domainCategory, deduped.rows);
1685 |     sortKeys = sortPlan.sortKeys;
1686 |     const sorted = applySortPlan(deduped.rows, sortPlan);
1687 |     const preferred = preferredOrderFor(mlClass, domainCategory);
1688 |     const orderedRows = sorted.rows.map((r) => orderRow(r, preferred));
1689 |     rowsForRouting = orderedRows;
1690 |     rowCountAfter = orderedRows.length;
1691 |     cleanedFormat = parsed.preferredFormat;
1692 |     const fallbackColumns = parsed.wrapperKey === null ? parsed.columns : [];
1693 |     const columns = collectOrderedColumns(orderedRows, preferred, fallbackColumns);
1694 | 
1695 |     if (cleanedFormat === "CSV") {
1696 |       cleanedContent = serializeCsv(orderedRows, columns);
1697 |     } else if (parsed.wrapperKey) {
1698 |       const wrapperKey = SUPPORTED_WRAPPER_KEYS.has(parsed.wrapperKey) ? parsed.wrapperKey : "records";
1699 |       if (wrapperKey !== parsed.wrapperKey && parsed.wrapperKey !== "records") {
1700 |         actions.push(`Mapped JSON array key "${parsed.wrapperKey}" to canonical "records" container.`);
1701 |       }
1702 |       cleanedContent = JSON.stringify({ [wrapperKey]: orderedRows });
1703 |     } else {
1704 |       cleanedContent = JSON.stringify(orderedRows);
1705 |     }
1706 |     crsDetected = detectCrs(params.content, columns, false);
1707 |     if (sortPlan.sortKeys.length > 0) {
1708 |       actions.push(
1709 |         `${sorted.changed ? "Sorted" : "Verified sort order of"} ${orderedRows.length} record(s) by ${sortKeys.join(", ")}.`,
1710 |       );
1711 |     }
1712 |   }
1713 | 
1714 |   // Common normalization reporting
1715 |   if (stats.headersRenamed.size > 0) {
1716 |     issues.push(`${stats.headersRenamed.size} non-canonical header/field name(s) normalized to FIRELINE camelCase.`);
1717 |     actions.push(`Canonicalized ${stats.headersRenamed.size} header/field name(s).`);
1718 |   }
1719 |   if (stats.missingNormalized > 0) {
1720 |     issues.push(
1721 |       `${stats.missingNormalized} missing/NaN/-9999 value(s) normalized to ${cleanedFormat === "CSV" ? "empty CSV cells" : "null"}.`,
1722 |     );
1723 |     actions.push(
1724 |       `Standardized missing markers to ${cleanedFormat === "CSV" ? "empty CSV cells" : "null"}.`,
1725 |     );
1726 |   }
1727 |   if (emptyDropped > 0) {
1728 |     issues.push(`${emptyDropped} empty record(s) dropped.`);
1729 |     actions.push(`Removed ${emptyDropped} empty record(s).`);
1730 |   }
1731 |   if (removedDuplicates > 0) {
1732 |     issues.push(`${removedDuplicates} duplicate record(s) removed.`);
1733 |     actions.push(`Deduplicated ${removedDuplicates} exact duplicate record(s).`);
1734 |   }
1735 |   if (stats.invalidNumeric.size > 0) {
1736 |     const detail = Array.from(stats.invalidNumeric.entries())
1737 |       .slice(0, 6)
1738 |       .map(([field, count]) => `${field} (${count})`)
1739 |       .join(", ");
1740 |     const total = Array.from(stats.invalidNumeric.values()).reduce((a, b) => a + b, 0);
1741 |     issues.push(`${total} invalid numeric value(s) normalized to null: ${detail}.`);
1742 |     actions.push("Normalized invalid numeric values to missing/null markers.");
1743 |   }
1744 |   if (stats.trimmedCells > 0) {
1745 |     actions.push(`Trimmed ${stats.trimmedCells} whitespace-padded field value(s).`);
1746 |   }
1747 |   if (stats.booleansNormalized > 0) {
1748 |     actions.push(`Canonicalized ${stats.booleansNormalized} boolean token(s).`);
1749 |   }
1750 |   if (stats.numericInferred.size > 0) {
1751 |     actions.push(`Inferred numeric types for ${stats.numericInferred.size} column(s): ${Array.from(stats.numericInferred).slice(0, 8).join(", ")}.`);
1752 |   }
1753 |   if (parsed.wasText) {
1754 |     // already noted in issues/actions
1755 |   }
1756 |   if (blockedReason) actions.push(blockedReason);
1757 | 
1758 |   const rawDirty =
1759 |     stats.missingNormalized > 0 ||
1760 |     removedDuplicates > 0 ||
1761 |     emptyDropped > 0 ||
1762 |     stats.invalidNumeric.size > 0 ||
1763 |     parsed.malformedLines > 0 ||
1764 |     parsed.hadMalformed ||
1765 |     parsed.wasText;
1766 |   const partially =
1767 |     !rawDirty &&
1768 |     (stats.headersRenamed.size > 0 ||
1769 |       stats.trimmedCells > 0 ||
1770 |       stats.booleansNormalized > 0 ||
1771 |       parsed.parseActions.length > 0);
1772 |   const inputCondition: AntigravityInputCondition = rawDirty
1773 |     ? "RAW_DIRTY"
1774 |     : partially
1775 |       ? "PARTIALLY_CLEANED"
1776 |       : "CLEANED";
1777 | 
1778 |   const hasRows = parsed.mode === "geojson" ? rowCountAfter > 0 : parsed.mode === "grid" ? rowCountAfter > 0 : rowCountAfter > 0;
1779 |   const routing = buildCleanRoutingDecision({
1780 |     ml,
1781 |     domainCategory,
1782 |     rows: rowsForRouting,
1783 |     hasRows,
1784 |     hasFullElevation,
1785 |     sortKeys,
1786 |     gateOod: true,
1787 |   });
1788 | 
1789 |   const penalty =
1790 |     Math.min(0.35, removedDuplicates > 0 ? 0.04 : 0) +
1791 |     Math.min(0.08, stats.missingNormalized > 0 ? 0.04 : 0) +
1792 |     (stats.invalidNumeric.size > 0 ? 0.04 : 0) +
1793 |     (parsed.malformedLines > 0 ? 0.08 : 0) +
1794 |     (parsed.hadMalformed ? 0.06 : 0) +
1795 |     (parsed.wasText ? 0.08 : 0);
1796 |   const baseConfidence = ml.available ? ml.confidence : 0.55;
1797 |   const confidence = round3(clamp01(Math.max(0.05, baseConfidence - penalty)));
1798 | 
1799 |   const summaryParts = [
1800 |     `ML classified ${safeName} as ${ml.predictedClass}${ml.available ? ` (${Math.round(ml.confidence * 100)}% confidence)` : " (heuristic fallback)"} from ${parsed.dataType}.`,
1801 |     `${rowCountBefore} → ${rowCountAfter} record(s) normalized as ${domainCategory}.`,
1802 |     `Route: ${routing.targetSection}${routing.autoApply ? " (auto-apply)" : " (archive/manual review)"}.`,
1803 |   ];
1804 | 
1805 |   const analysisRaw: AntigravityCleanOutput = {
1806 |     dataType: parsed.dataType.slice(0, 60),
1807 |     domainCategory,
1808 |     inputCondition,
1809 |     summary: summaryParts.join(" ").slice(0, 2000),
1810 |     issuesFound: limitList(issues, 20, 400),
1811 |     cleaningActions: limitList(actions, 20, 400),
1812 |     crsDetected: crsDetected ? crsDetected.slice(0, 120) : null,
1813 |     cleanedFormat,
1814 |     cleanedContent,
1815 |     rowCountBefore: Math.max(0, Math.min(1_000_000, Math.round(rowCountBefore))),
1816 |     rowCountAfter: Math.max(0, Math.min(1_000_000, Math.round(rowCountAfter))),
1817 |     confidence,
1818 |   };
1819 |   const analysis = AntigravityCleanOutputSchema.parse(analysisRaw);
1820 | 
1821 |   return {
1822 |     analysis,
1823 |     mlIdentification: ml,
1824 |     routing,
1825 |     durationMs: Math.max(1, Math.round(performance.now() - t0)),
1826 |   };
1827 | }
1828 | 
1829 | // Route an already-cleaned output (e.g. from the optional Antigravity CLI) using the same
1830 | // ML class + schema-aware targeting rules.
1831 | export function routeCleanedAnalysis(
1832 |   analysis: AntigravityCleanOutput,
1833 |   mlIdentification: UnknownDataMlIdentification,
1834 | ): CleanRoutingDecision {
1835 |   let rows: Array<Record<string, unknown>> = [];
1836 |   let hasFullElevation = false;
1837 |   if (analysis.cleanedFormat === "CSV") {
1838 |     const matrix = splitDelimited(analysis.cleanedContent, ",");
1839 |     if (matrix.length >= 1) {
1840 |       const headers = matrix[0].map((h) => canonicalKey(h));
1841 |       for (let r = 1; r < matrix.length; r++) {
1842 |         const rec: Record<string, unknown> = {};
1843 |         for (let c = 0; c < headers.length; c++) rec[headers[c]] = matrix[r][c] ?? "";
1844 |         rows.push(rec);
1845 |       }
1846 |     }
1847 |   } else {
1848 |     try {
1849 |       const parsed = JSON.parse(analysis.cleanedContent) as unknown;
1850 |       if (Array.isArray(parsed)) {
1851 |         rows = parsed.filter(isObjectRecord);
1852 |       } else if (isObjectRecord(parsed)) {
1853 |         if (parsed.type === "FeatureCollection" && Array.isArray(parsed.features)) {
1854 |           rows = parsed.features.filter(isObjectRecord).map((f) => {
1855 |             const props = isObjectRecord(f.properties) ? f.properties : {};
1856 |             const geom = isObjectRecord(f.geometry) ? f.geometry : null;
1857 |             const coords = Array.isArray(geom?.coordinates) ? geom.coordinates : null;
1858 |             return {
1859 |               ...props,
1860 |               ...(typeof coords?.[0] === "number" && typeof coords?.[1] === "number"
1861 |                 ? { lon: coords[0], lat: coords[1] }
1862 |                 : {}),
1863 |             };
1864 |           });
1865 |         } else {
1866 |           for (const key of Object.keys(parsed)) {
1867 |             const arr = parsed[key];
1868 |             if (Array.isArray(arr) && arr.some(isObjectRecord)) {
1869 |               rows = arr.filter(isObjectRecord);
1870 |               break;
1871 |             }
1872 |           }
1873 |           const elev = parsed.elevation;
1874 |           hasFullElevation =
1875 |             Array.isArray(elev) &&
1876 |             elev.length === TOTAL_CELLS &&
1877 |             elev.every((v) => typeof v === "number" && Number.isFinite(v));
1878 |           if (rows.length === 0 && !hasFullElevation) rows = [parsed];
1879 |         }
1880 |       }
1881 |     } catch {
1882 |       rows = [];
1883 |     }
1884 |   }
1885 | 
1886 |   const domainCategory = analysis.domainCategory;
1887 |   let sortKeys: string[] = [];
1888 |   if (mlIdentification.predictedClass === "SFT_DIALOGUE_JSONL") {
1889 |     sortKeys = [];
1890 |   } else if (domainCategory === "WEATHER_SERIES") {
1891 |     sortKeys = presentKeys(rows, ["tick", "simulatedMinutes", "timestamp", "date", "time"]);
1892 |   } else if (domainCategory === "PROTECTED_ASSETS") {
1893 |     sortKeys = presentKeys(rows, ["priorityWeight", "populationAtRisk", "assetId", "name"]);
1894 |   } else if (domainCategory === "WATER_POINTS") {
1895 |     sortKeys = presentKeys(rows, ["capacityLiters", "flowRateLpm", "pointId", "name"]);
1896 |   } else if (domainCategory === "FIRE_PERIMETER") {
1897 |     sortKeys = presentKeys(rows, ["acqDate", "acqTimeUtc", "frpMw"]);
1898 |   } else if (domainCategory === "GRID_LAYER") {
1899 |     sortKeys = presentKeys(rows, ["row", "col"]);
1900 |   } else if (mlIdentification.predictedClass === "HISTORICAL_FWI_TABULAR") {
1901 |     sortKeys = presentKeys(rows, ["year", "month", "day", "FWI", "area"]);
1902 |   }
1903 | 
1904 |   const hasRows = analysis.cleanedFormat === "JSON" && hasFullElevation ? true : rows.length > 0 || analysis.rowCountAfter > 0;
1905 |   return buildCleanRoutingDecision({
1906 |     ml: mlIdentification,
1907 |     domainCategory,
1908 |     rows,
1909 |     hasRows,
1910 |     hasFullElevation,
1911 |     sortKeys,
1912 |     gateOod: false,
1913 |   });
1914 | }
1915 | 
1916 | // Export helper for server apply checks (kept here so routing and cleaner stay aligned).
1917 | export function sourceFileSuggestsArchive(fileName: string): boolean {
1918 |   return /archive/i.test(fileName);
1919 | }
1920 | 
```
