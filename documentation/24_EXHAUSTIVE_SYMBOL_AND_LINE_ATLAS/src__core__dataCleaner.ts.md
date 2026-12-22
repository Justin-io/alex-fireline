# Line-by-Line Atlas: `src/core/dataCleaner.ts`

- **File**: [`src/core/dataCleaner.ts`](../../src/core/dataCleaner.ts)
- **Total Lines**: `558`
- **Imports**: `4` · **Types/Interfaces/Enums**: `9` · **Functions/Classes/Components**: `10` · **Constants**: `6`



## Imports
- `L1–L1`: `import { z } from "zod";`
- `L2–L11`: `import {   type AssetPoint,   type DatasetVersion,   type FirmsHotspot,   GRID_HEIGHT,   GRID_WIDTH,   TOTAL_CELLS,   type WaterStagingPoint,   t`
- `L12–L12`: `import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "./dataset";`
- `L13–L13`: `import { clamp, deterministicHash, round2 } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L15–L15` | `export ANTIGRAVITY_MAX_INPUT_BYTES` | `export const ANTIGRAVITY_MAX_INPUT_BYTES = 85_000;` |
| `L17–L26` | `export DomainCategorySchema` | `export const DomainCategorySchema = z.enum([` |
| `L29–L33` | `export InputConditionSchema` | `export const InputConditionSchema = z.enum([` |
| `L36–L36` | `export CleanedFormatSchema` | `export const CleanedFormatSchema = z.enum(["CSV", "JSON", "GEOJSON"]);` |
| `L39–L52` | `export AntigravityCleanOutputSchema` | `export const AntigravityCleanOutputSchema = z.object({` |
| `L55–L101` | `export ANTIGRAVITY_CLEAN_JSON_SCHEMA` | `export const ANTIGRAVITY_CLEAN_JSON_SCHEMA = {` |

## Types, Interfaces & Enums
### export type `AntigravityDomainCategory` (`L27–L27`)
```ts
export type AntigravityDomainCategory = z.infer<typeof DomainCategorySchema>;
```

### export type `AntigravityInputCondition` (`L34–L34`)
```ts
export type AntigravityInputCondition = z.infer<typeof InputConditionSchema>;
```

### export type `AntigravityCleanedFormat` (`L37–L37`)
```ts
export type AntigravityCleanedFormat = z.infer<typeof CleanedFormatSchema>;
```

### export type `AntigravityCleanOutput` (`L53–L53`)
```ts
export type AntigravityCleanOutput = z.infer<typeof AntigravityCleanOutputSchema>;
```

### export type `CleanRoutingTarget` (`L103–L109`)
```ts
export type CleanRoutingTarget =
  | "weatherSeries"
  | "assets"
  | "waterStagingPoints"
  | "elevation"
  | "firmsDetections"
```

### export interface `CleanRoutingDecision` (`L111–L120`)
- **Body (8 lines)**: `mlClass: string;`, `mlConfidence: number;`, `isOutOfDistribution: boolean;`, `targetSection: CleanRoutingTarget;`, `sortKeys: string[];`, `autoApply: boolean;`, `applied: boolean;`, `reason: string;`

### export interface `UnknownDataMlClassificationSummary` (`L122–L135`)
- **Body (12 lines)**: `available: boolean;`, `modelVersion: string;`, `predictedClass: string;`, `confidence: number;`, `isOutOfDistribution: boolean;`, `top3: Array<{ className: string; probability: number }>;`, `detectedFormat: "JSON" \| "GEOJSON" \| "JSONL" \| "CSV" \| "`, `qualityHints: string[];`, `recommendedAction: string;`, `suggestedSection?: CleanRoutingTarget;`, `sortKeys?: string[];`, `inferenceMs?: number;`

### export interface `CleanedDatasetRecord` (`L137–L158`)
- **Body (20 lines)**: `cleanedId: string;`, `originalFileName: string;`, `cleanedFileName: string;`, `createdAt: string;`, `providerId: "antigravity-cli" \| "local-ml-cleaner";`, `durationMs: number;`, `conversationId: string \| null;`, `analysis: AntigravityCleanOutput;`, `rawByteSize: number;`, `cleanedByteSize: number;`, `appliedDatasetVersionId: string \| null;`, `appliedSection: string \| null;`, `beforeReadiness: string;`, `afterReadiness: string;`, `beforeDuplicates: number;`, `afterDuplicates: number;`, `beforeMissing: number;`, `afterMissing: number;`

### export interface `AppliedDatasetResult` (`L317–L321`)
- **Body (3 lines)**: `dataset: DatasetVersion;`, `appliedSection: "assets" \| "weatherSeries" \| "waterStaging`, `summary: string;`

## Function, Class & Component Breakdown
### export function `sanitizeUploadFileName` (`L160–L164`, 5 lines)
```ts
export function sanitizeUploadFileName(fileName: string): string
```
- **Calls**: `replace`, `slice`, `trim`

### export function `cleanedExtensionForFormat` (`L166–L170`, 5 lines)
```ts
export function cleanedExtensionForFormat(format: AntigravityCleanedFormat): string
```
- **Calls**: *(none)*

### export function `buildCleanedFileName` (`L172–L176`, 5 lines)
```ts
export function buildCleanedFileName(originalFileName: string, format: AntigravityCleanedFormat): string
```
- **Calls**: `cleanedExtensionForFormat`, `replace`, `sanitizeUploadFileName`

### export function `parseCsvRecords` (`L179–L231`, 53 lines)
```ts
export function parseCsvRecords(content: string): Array<Record<string, string>>
```
- **Comment**: Parse RFC-4180-style CSV lines handling quoted fields and escaped quotes.
- **Calls**: `map`, `push`, `some`, `toLowerCase`, `trim`

### function `parseCleanedRows` (`L233–L274`, 42 lines)
```ts
function parseCleanedRows(
  content: string,
  format: AntigravityCleanedFormat,
): Array<Record<string, unknown>>
```
- **Calls**: `filter`, `isArray`, `map`, `parse`, `parseCsvRecords`

### export function `pickNum` (`L276–L288`, 13 lines)
```ts
export function pickNum(rec: Record<string, unknown>, keys: string[]): number | null
```
- **Calls**: `find`, `isFinite`, `keys`, `toLowerCase`, `trim`

### export function `pickStr` (`L290–L298`, 9 lines)
```ts
export function pickStr(rec: Record<string, unknown>, keys: string[]): string | null
```
- **Calls**: `find`, `keys`, `toLowerCase`, `trim`

### export function `mapAssetType` (`L300–L306`, 7 lines)
```ts
export function mapAssetType(raw: string | null): AssetPoint["type"]
```
- **Calls**: `includes`, `toUpperCase`

### export function `mapWaterKind` (`L308–L315`, 8 lines)
```ts
export function mapWaterKind(raw: string | null): WaterStagingPoint["kind"]
```
- **Calls**: `includes`, `toUpperCase`

### export function `applyCleanedDataToDataset` (`L325–L557`, 233 lines)
```ts
export function applyCleanedDataToDataset(
  base: DatasetVersion,
  output: AntigravityCleanOutput,
  originalFileName: string,
  newDatasetVersionId: string,
): AppliedDatasetResult
```
- **Comment**: Pure, immutable integration: clones baseDataset into a new DatasetVersion with cleaned data applied whenever records match FIRELINE domain schemas.
- **Calls**: `Date`, `asset`, `clamp`, `computeVpdKpa`, `deriveSlopeAndAspect`, `detection`, `detections`, `deterministicHash`, `evaluateDatasetReadiness`, `every`, `forEach`, `grid`, `includes`, `isArray`, `isFinite`, `join`, `localeCompare`, `map`, `mapAssetType`, `mapWaterKind`, `max`, `padStart`, `parse`, `parseCleanedRows`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import { z } from "zod";
   2 | import {
   3 |   type AssetPoint,
   4 |   type DatasetVersion,
   5 |   type FirmsHotspot,
   6 |   GRID_HEIGHT,
   7 |   GRID_WIDTH,
   8 |   TOTAL_CELLS,
   9 |   type WaterStagingPoint,
  10 |   type WeatherObservation,
  11 | } from "./contracts";
  12 | import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "./dataset";
  13 | import { clamp, deterministicHash, round2 } from "./rng";
  14 | 
  15 | export const ANTIGRAVITY_MAX_INPUT_BYTES = 85_000;
  16 | 
  17 | export const DomainCategorySchema = z.enum([
  18 |   "WEATHER_SERIES",
  19 |   "PROTECTED_ASSETS",
  20 |   "GRID_LAYER",
  21 |   "FIRE_PERIMETER",
  22 |   "WATER_POINTS",
  23 |   "SENSOR_TELEMETRY",
  24 |   "TABULAR_GENERIC",
  25 |   "UNKNOWN",
  26 | ]);
  27 | export type AntigravityDomainCategory = z.infer<typeof DomainCategorySchema>;
  28 | 
  29 | export const InputConditionSchema = z.enum([
  30 |   "RAW_DIRTY",
  31 |   "PARTIALLY_CLEANED",
  32 |   "CLEANED",
  33 | ]);
  34 | export type AntigravityInputCondition = z.infer<typeof InputConditionSchema>;
  35 | 
  36 | export const CleanedFormatSchema = z.enum(["CSV", "JSON", "GEOJSON"]);
  37 | export type AntigravityCleanedFormat = z.infer<typeof CleanedFormatSchema>;
  38 | 
  39 | export const AntigravityCleanOutputSchema = z.object({
  40 |   dataType: z.string().min(1).max(60),
  41 |   domainCategory: DomainCategorySchema,
  42 |   inputCondition: InputConditionSchema,
  43 |   summary: z.string().min(1).max(2000),
  44 |   issuesFound: z.array(z.string().max(400)).max(50),
  45 |   cleaningActions: z.array(z.string().max(400)).max(50),
  46 |   crsDetected: z.string().max(120).nullable(),
  47 |   cleanedFormat: CleanedFormatSchema,
  48 |   cleanedContent: z.string().min(1).max(2_000_000),
  49 |   rowCountBefore: z.number().int().min(0).max(1_000_000),
  50 |   rowCountAfter: z.number().int().min(0).max(1_000_000),
  51 |   confidence: z.number().min(0).max(1),
  52 | });
  53 | export type AntigravityCleanOutput = z.infer<typeof AntigravityCleanOutputSchema>;
  54 | 
  55 | export const ANTIGRAVITY_CLEAN_JSON_SCHEMA = {
  56 |   type: "object",
  57 |   additionalProperties: false,
  58 |   properties: {
  59 |     dataType: { type: "string" },
  60 |     domainCategory: {
  61 |       type: "string",
  62 |       enum: [
  63 |         "WEATHER_SERIES",
  64 |         "PROTECTED_ASSETS",
  65 |         "GRID_LAYER",
  66 |         "FIRE_PERIMETER",
  67 |         "WATER_POINTS",
  68 |         "SENSOR_TELEMETRY",
  69 |         "TABULAR_GENERIC",
  70 |         "UNKNOWN",
  71 |       ],
  72 |     },
  73 |     inputCondition: {
  74 |       type: "string",
  75 |       enum: ["RAW_DIRTY", "PARTIALLY_CLEANED", "CLEANED"],
  76 |     },
  77 |     summary: { type: "string" },
  78 |     issuesFound: { type: "array", items: { type: "string" } },
  79 |     cleaningActions: { type: "array", items: { type: "string" } },
  80 |     crsDetected: { type: ["string", "null"] },
  81 |     cleanedFormat: { type: "string", enum: ["CSV", "JSON", "GEOJSON"] },
  82 |     cleanedContent: { type: "string" },
  83 |     rowCountBefore: { type: "integer", minimum: 0 },
  84 |     rowCountAfter: { type: "integer", minimum: 0 },
  85 |     confidence: { type: "number", minimum: 0, maximum: 1 },
  86 |   },
  87 |   required: [
  88 |     "dataType",
  89 |     "domainCategory",
  90 |     "inputCondition",
  91 |     "summary",
  92 |     "issuesFound",
  93 |     "cleaningActions",
  94 |     "crsDetected",
  95 |     "cleanedFormat",
  96 |     "cleanedContent",
  97 |     "rowCountBefore",
  98 |     "rowCountAfter",
  99 |     "confidence",
 100 |   ],
 101 | } as const;
 102 | 
 103 | export type CleanRoutingTarget =
 104 |   | "weatherSeries"
 105 |   | "assets"
 106 |   | "waterStagingPoints"
 107 |   | "elevation"
 108 |   | "firmsDetections"
 109 |   | "metadataOnly";
 110 | 
 111 | export interface CleanRoutingDecision {
 112 |   mlClass: string;
 113 |   mlConfidence: number;
 114 |   isOutOfDistribution: boolean;
 115 |   targetSection: CleanRoutingTarget;
 116 |   sortKeys: string[];
 117 |   autoApply: boolean;
 118 |   applied: boolean;
 119 |   reason: string;
 120 | }
 121 | 
 122 | export interface UnknownDataMlClassificationSummary {
 123 |   available: boolean;
 124 |   modelVersion: string;
 125 |   predictedClass: string;
 126 |   confidence: number;
 127 |   isOutOfDistribution: boolean;
 128 |   top3: Array<{ className: string; probability: number }>;
 129 |   detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
 130 |   qualityHints: string[];
 131 |   recommendedAction: string;
 132 |   suggestedSection?: CleanRoutingTarget;
 133 |   sortKeys?: string[];
 134 |   inferenceMs?: number;
 135 | }
 136 | 
 137 | export interface CleanedDatasetRecord {
 138 |   cleanedId: string;
 139 |   originalFileName: string;
 140 |   cleanedFileName: string;
 141 |   createdAt: string;
 142 |   providerId: "antigravity-cli" | "local-ml-cleaner";
 143 |   durationMs: number;
 144 |   conversationId: string | null;
 145 |   analysis: AntigravityCleanOutput;
 146 |   rawByteSize: number;
 147 |   cleanedByteSize: number;
 148 |   appliedDatasetVersionId: string | null;
 149 |   appliedSection: string | null;
 150 |   beforeReadiness: string;
 151 |   afterReadiness: string;
 152 |   beforeDuplicates: number;
 153 |   afterDuplicates: number;
 154 |   beforeMissing: number;
 155 |   afterMissing: number;
 156 |   mlIdentification?: UnknownDataMlClassificationSummary;
 157 |   routing?: CleanRoutingDecision;
 158 | }
 159 | 
 160 | export function sanitizeUploadFileName(fileName: string): string {
 161 |   const base = fileName.replace(/^.*[\\/]/, "").replace(/[\x00-\x1f\x7f]/g, "").trim();
 162 |   const safe = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
 163 |   return safe.length > 0 ? safe : "unknown-data.txt";
 164 | }
 165 | 
 166 | export function cleanedExtensionForFormat(format: AntigravityCleanedFormat): string {
 167 |   if (format === "GEOJSON") return ".geojson";
 168 |   if (format === "JSON") return ".json";
 169 |   return ".csv";
 170 | }
 171 | 
 172 | export function buildCleanedFileName(originalFileName: string, format: AntigravityCleanedFormat): string {
 173 |   const safe = sanitizeUploadFileName(originalFileName);
 174 |   const stem = safe.replace(/\.[^.]+$/, "") || "data";
 175 |   return `${stem}.cleaned${cleanedExtensionForFormat(format)}`;
 176 | }
 177 | 
 178 | // Parse RFC-4180-style CSV lines handling quoted fields and escaped quotes.
 179 | export function parseCsvRecords(content: string): Array<Record<string, string>> {
 180 |   const rows: string[][] = [];
 181 |   let row: string[] = [];
 182 |   let field = "";
 183 |   let inQuotes = false;
 184 | 
 185 |   for (let i = 0; i < content.length; i++) {
 186 |     const ch = content[i];
 187 |     if (inQuotes) {
 188 |       if (ch === '"') {
 189 |         if (content[i + 1] === '"') {
 190 |           field += '"';
 191 |           i++;
 192 |         } else {
 193 |           inQuotes = false;
 194 |         }
 195 |       } else {
 196 |         field += ch;
 197 |       }
 198 |       continue;
 199 |     }
 200 |     if (ch === '"') {
 201 |       inQuotes = true;
 202 |     } else if (ch === ",") {
 203 |       row.push(field.trim());
 204 |       field = "";
 205 |     } else if (ch === "\n") {
 206 |       row.push(field.trim());
 207 |       field = "";
 208 |       if (row.some((c) => c.length > 0)) rows.push(row);
 209 |       row = [];
 210 |     } else if (ch === "\r") {
 211 |       continue;
 212 |     } else {
 213 |       field += ch;
 214 |     }
 215 |   }
 216 |   if (field.length > 0 || row.length > 0) {
 217 |     row.push(field.trim());
 218 |     if (row.some((c) => c.length > 0)) rows.push(row);
 219 |   }
 220 |   if (rows.length < 2) return [];
 221 |   const headers = rows[0].map((h) => h.trim().toLowerCase());
 222 |   const out: Array<Record<string, string>> = [];
 223 |   for (let i = 1; i < rows.length; i++) {
 224 |     const rec: Record<string, string> = {};
 225 |     for (let c = 0; c < headers.length; c++) {
 226 |       if (headers[c]) rec[headers[c]] = rows[i][c] ?? "";
 227 |     }
 228 |     out.push(rec);
 229 |   }
 230 |   return out;
 231 | }
 232 | 
 233 | function parseCleanedRows(
 234 |   content: string,
 235 |   format: AntigravityCleanedFormat,
 236 | ): Array<Record<string, unknown>> {
 237 |   if (format === "CSV") {
 238 |     return parseCsvRecords(content);
 239 |   }
 240 |   try {
 241 |     const parsed = JSON.parse(content) as unknown;
 242 |     if (Array.isArray(parsed)) {
 243 |       return parsed.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)));
 244 |     }
 245 |     if (parsed && typeof parsed === "object") {
 246 |       const obj = parsed as Record<string, unknown>;
 247 |       if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
 248 |         return obj.features
 249 |           .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === "object"))
 250 |           .map((f) => {
 251 |             const props = (f.properties && typeof f.properties === "object" ? f.properties : {}) as Record<string, unknown>;
 252 |             const geom = (f.geometry && typeof f.geometry === "object" ? f.geometry : null) as Record<string, unknown> | null;
 253 |             const coords = Array.isArray(geom?.coordinates) ? geom.coordinates : null;
 254 |             return {
 255 |               ...props,
 256 |               ...(coords && typeof coords[0] === "number" && typeof coords[1] === "number"
 257 |                 ? { lon: coords[0], lat: coords[1] }
 258 |                 : {}),
 259 |             };
 260 |           });
 261 |       }
 262 |       for (const key of ["rows", "data", "items", "records", "assets", "weather", "weatherSeries", "waterPoints", "waterStagingPoints", "firmsDetections", "detections"]) {
 263 |         if (Array.isArray(obj[key])) {
 264 |           return (obj[key] as unknown[]).filter(
 265 |             (x): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x)),
 266 |           );
 267 |         }
 268 |       }
 269 |     }
 270 |   } catch {
 271 |     return [];
 272 |   }
 273 |   return [];
 274 | }
 275 | 
 276 | export function pickNum(rec: Record<string, unknown>, keys: string[]): number | null {
 277 |   for (const k of keys) {
 278 |     const matchKey = Object.keys(rec).find((rk) => rk.toLowerCase() === k.toLowerCase());
 279 |     if (!matchKey) continue;
 280 |     const raw = rec[matchKey];
 281 |     if (typeof raw === "number" && Number.isFinite(raw)) return raw;
 282 |     if (typeof raw === "string") {
 283 |       const n = Number(raw.trim());
 284 |       if (raw.trim() !== "" && Number.isFinite(n)) return n;
 285 |     }
 286 |   }
 287 |   return null;
 288 | }
 289 | 
 290 | export function pickStr(rec: Record<string, unknown>, keys: string[]): string | null {
 291 |   for (const k of keys) {
 292 |     const matchKey = Object.keys(rec).find((rk) => rk.toLowerCase() === k.toLowerCase());
 293 |     if (!matchKey) continue;
 294 |     const raw = rec[matchKey];
 295 |     if (typeof raw === "string" && raw.trim().length > 0) return raw.trim();
 296 |   }
 297 |   return null;
 298 | }
 299 | 
 300 | export function mapAssetType(raw: string | null): AssetPoint["type"] {
 301 |   const up = (raw ?? "").toUpperCase();
 302 |   if (up.includes("INFRA") || up.includes("TOWER") || up.includes("STATION") || up.includes("POWER")) return "INFRASTRUCTURE";
 303 |   if (up.includes("ECO") || up.includes("FOREST") || up.includes("RESERVE") || up.includes("HABITAT")) return "ECOLOGICAL";
 304 |   if (up.includes("WATER") || up.includes("TANK") || up.includes("LAKE")) return "WATER_SOURCE";
 305 |   return "SETTLEMENT";
 306 | }
 307 | 
 308 | export function mapWaterKind(raw: string | null): WaterStagingPoint["kind"] {
 309 |   const up = (raw ?? "").toUpperCase();
 310 |   if (up.includes("TANK")) return "ELEVATED_TANK";
 311 |   if (up.includes("HYDRANT")) return "HYDRANT_MANIFOLD";
 312 |   if (up.includes("CREEK") || up.includes("STREAM") || up.includes("RIVER")) return "CREEK_DRAFT";
 313 |   if (up.includes("HELI")) return "HELISPORT_DIP";
 314 |   return "RESERVOIR";
 315 | }
 316 | 
 317 | export interface AppliedDatasetResult {
 318 |   dataset: DatasetVersion;
 319 |   appliedSection: "assets" | "weatherSeries" | "waterStagingPoints" | "firmsDetections" | "elevation" | "metadataOnly";
 320 |   summary: string;
 321 | }
 322 | 
 323 | // Pure, immutable integration: clones baseDataset into a new DatasetVersion
 324 | // with cleaned data applied whenever records match FIRELINE domain schemas.
 325 | export function applyCleanedDataToDataset(
 326 |   base: DatasetVersion,
 327 |   output: AntigravityCleanOutput,
 328 |   originalFileName: string,
 329 |   newDatasetVersionId: string,
 330 | ): AppliedDatasetResult {
 331 |   const safeName = sanitizeUploadFileName(originalFileName);
 332 |   const now = new Date().toISOString();
 333 |   const rows = parseCleanedRows(output.cleanedContent, output.cleanedFormat);
 334 | 
 335 |   let assets = base.assets;
 336 |   let weatherSeries = base.weatherSeries;
 337 |   let waterStagingPoints = base.waterStagingPoints;
 338 |   let firmsDetections = base.firmsDetections;
 339 |   let elevation = base.elevation;
 340 |   let slopeDeg = base.slopeDeg;
 341 |   let aspectDeg = base.aspectDeg;
 342 |   let appliedSection: AppliedDatasetResult["appliedSection"] = "metadataOnly";
 343 |   let summary = `Stored cleaned ${output.dataType} (${output.rowCountAfter} rows) alongside ${base.datasetVersionId}.`;
 344 | 
 345 |   // 1) Check full 4,096-cell elevation grid JSON
 346 |   if (output.domainCategory === "GRID_LAYER" && output.cleanedFormat === "JSON") {
 347 |     try {
 348 |       const parsed = JSON.parse(output.cleanedContent) as Record<string, unknown>;
 349 |       if (
 350 |         Array.isArray(parsed.elevation) &&
 351 |         parsed.elevation.length === TOTAL_CELLS &&
 352 |         parsed.elevation.every((v) => typeof v === "number" && Number.isFinite(v))
 353 |       ) {
 354 |         const cleanedElev = parsed.elevation.map((v) => round2(v as number));
 355 |         const derived = deriveSlopeAndAspect(cleanedElev, GRID_WIDTH, GRID_HEIGHT, base.gridSpec.cellSizeM);
 356 |         elevation = cleanedElev;
 357 |         slopeDeg = derived.slopeDeg;
 358 |         aspectDeg = derived.aspectDeg;
 359 |         appliedSection = "elevation";
 360 |         summary = `Replaced elevation grid (4,096 cells) and recomputed Horn slope/aspect from ${safeName}.`;
 361 |       }
 362 |     } catch {
 363 |       // Keep metadataOnly fallback
 364 |     }
 365 |   }
 366 | 
 367 |   // 2) Weather time series
 368 |   if (appliedSection === "metadataOnly" && rows.length > 0) {
 369 |     const looksLikeWeather =
 370 |       output.domainCategory === "WEATHER_SERIES" ||
 371 |       (output.domainCategory === "SENSOR_TELEMETRY" &&
 372 |         rows.some(
 373 |           (r) =>
 374 |             pickNum(r, ["windSpeedMps", "wind_speed_mps", "wind_speed", "wind"]) !== null &&
 375 |             pickNum(r, ["temperatureC", "temperature_c", "temp_c", "temp"]) !== null,
 376 |         ));
 377 |     if (looksLikeWeather) {
 378 |       const mapped: WeatherObservation[] = rows.slice(0, 72).map((r, idx) => {
 379 |         const tick = Math.max(0, Math.round(pickNum(r, ["tick", "step"]) ?? idx));
 380 |         const simulatedMinutes = Math.max(0, Math.round(pickNum(r, ["simulatedMinutes", "minutes", "time_min"]) ?? tick * 10));
 381 |         const windSpeedMps = round2(clamp(pickNum(r, ["windSpeedMps", "wind_speed_mps", "wind_speed", "wind"]) ?? 6, 0, 50));
 382 |         const windGustMps = round2(clamp(pickNum(r, ["windGustMps", "wind_gust_mps", "gust"]) ?? windSpeedMps * 1.32, windSpeedMps, 70));
 383 |         const windFromDeg = Math.round((((pickNum(r, ["windFromDeg", "wind_from_deg", "wind_dir"]) ?? 225) % 360) + 360) % 360);
 384 |         const temperatureC = round2(clamp(pickNum(r, ["temperatureC", "temperature_c", "temp_c", "temp"]) ?? 30, -20, 60));
 385 |         const relativeHumidityPct = Math.round(clamp(pickNum(r, ["relativeHumidityPct", "relative_humidity_pct", "rh", "humidity"]) ?? 28, 1, 100));
 386 |         const vpdKpa = round2(pickNum(r, ["vpdKpa", "vpd_kpa", "vpd"]) ?? computeVpdKpa(temperatureC, relativeHumidityPct));
 387 |         const hainesIndex = clamp(Math.round(pickNum(r, ["hainesIndex", "haines"]) ?? (vpdKpa > 3.5 ? 5 : 3)), 2, 6);
 388 |         const precipitationMmPerHr = round2(clamp(pickNum(r, ["precipitationMmPerHr", "precip", "rain"]) ?? 0, 0, 150));
 389 |         return {
 390 |           tick,
 391 |           simulatedMinutes,
 392 |           windSpeedMps,
 393 |           windGustMps,
 394 |           windFromDeg,
 395 |           temperatureC,
 396 |           relativeHumidityPct,
 397 |           vpdKpa,
 398 |           hainesIndex,
 399 |           precipitationMmPerHr,
 400 |         };
 401 |       });
 402 |       if (mapped.length > 0) {
 403 |         weatherSeries = mapped;
 404 |         appliedSection = "weatherSeries";
 405 |         summary = `Ingested ${mapped.length} cleaned weather observation slice(s) from ${safeName}.`;
 406 |       }
 407 |     }
 408 |   }
 409 | 
 410 |   // 3) Water staging points
 411 |   if (appliedSection === "metadataOnly" && output.domainCategory === "WATER_POINTS" && rows.length > 0) {
 412 |     const mapped: WaterStagingPoint[] = rows.slice(0, 64).map((r, idx) => ({
 413 |       pointId: pickStr(r, ["pointId", "point_id", "id"]) ?? `CLN-WTR-${idx + 1}`,
 414 |       name: pickStr(r, ["name", "label", "title"]) ?? `Cleaned Water Point ${idx + 1}`,
 415 |       kind: mapWaterKind(pickStr(r, ["kind", "type"])),
 416 |       row: clamp(Math.round(pickNum(r, ["row", "y", "grid_row"]) ?? 20 + (idx % 20)), 0, GRID_HEIGHT - 1),
 417 |       col: clamp(Math.round(pickNum(r, ["col", "x", "grid_col"]) ?? 20 + (idx % 20)), 0, GRID_WIDTH - 1),
 418 |       capacityLiters: Math.max(0, Math.round(pickNum(r, ["capacityLiters", "capacity_liters", "capacity"]) ?? 50_000)),
 419 |       flowRateLpm: Math.max(0, Math.round(pickNum(r, ["flowRateLpm", "flow_rate_lpm", "flow"]) ?? 900)),
 420 |       elevationM: round2(pickNum(r, ["elevationM", "elevation_m", "elevation"]) ?? 1400),
 421 |     }));
 422 |     if (mapped.length > 0) {
 423 |       waterStagingPoints = mapped;
 424 |       appliedSection = "waterStagingPoints";
 425 |       summary = `Ingested ${mapped.length} cleaned water staging point(s) from ${safeName}.`;
 426 |     }
 427 |   }
 428 | 
 429 |   // 4) Protected assets
 430 |   if (appliedSection === "metadataOnly" && rows.length > 0) {
 431 |     const looksLikeAssets = output.domainCategory === "PROTECTED_ASSETS";
 432 |     if (looksLikeAssets) {
 433 |       const mapped: AssetPoint[] = rows.slice(0, 64).map((r, idx) => ({
 434 |         assetId: pickStr(r, ["assetId", "asset_id", "id"]) ?? `CLN-AST-${idx + 1}`,
 435 |         name: pickStr(r, ["name", "asset_name", "label"]) ?? `Cleaned Asset ${idx + 1}`,
 436 |         type: mapAssetType(pickStr(r, ["type", "asset_type", "category"])),
 437 |         row: clamp(Math.round(pickNum(r, ["row", "y", "grid_row"]) ?? 16 + (idx * 3) % 32), 0, GRID_HEIGHT - 1),
 438 |         col: clamp(Math.round(pickNum(r, ["col", "x", "grid_col"]) ?? 16 + (idx * 5) % 32), 0, GRID_WIDTH - 1),
 439 |         priorityWeight: round2(clamp(pickNum(r, ["priorityWeight", "priority_weight", "priority"]) ?? 1.5, 0.1, 10)),
 440 |         populationAtRisk: Math.max(0, Math.round(pickNum(r, ["populationAtRisk", "population", "pop"]) ?? 0)),
 441 |         evacuationTimeMin: Math.max(0, Math.round(pickNum(r, ["evacuationTimeMin", "evac_min", "evac_time"]) ?? 15)),
 442 |         structuresCount: Math.max(0, Math.round(pickNum(r, ["structuresCount", "structures"]) ?? 0)),
 443 |         notes: pickStr(r, ["notes", "description"]) ?? `Cleaned from ${safeName}`,
 444 |       }));
 445 |       if (mapped.length > 0) {
 446 |         assets = mapped;
 447 |         appliedSection = "assets";
 448 |         summary = `Ingested ${mapped.length} cleaned protected asset(s) from ${safeName}.`;
 449 |       }
 450 |     }
 451 |   }
 452 | 
 453 |   // 5) NASA FIRMS thermal-anomaly detections (real satellite rows only)
 454 |   if (appliedSection === "metadataOnly" && rows.length > 0) {
 455 |     const looksLikeFirms = output.domainCategory === "FIRE_PERIMETER";
 456 |     if (looksLikeFirms) {
 457 |       const mapped: FirmsHotspot[] = [];
 458 |       rows.slice(0, 2000).forEach((r, idx) => {
 459 |         const lat = pickNum(r, ["lat", "latitude"]);
 460 |         const lon = pickNum(r, ["lon", "lng", "longitude"]);
 461 |         const brightTi4K = pickNum(r, ["brightTi4K", "bright_ti4", "brightti4"]);
 462 |         if (lat === null || lon === null || brightTi4K === null) return;
 463 |         if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return;
 464 |         const satRaw = (pickStr(r, ["sensor", "satellite", "instrument"]) ?? "VIIRS_SNPP").toUpperCase();
 465 |         const sensor: FirmsHotspot["sensor"] = satRaw.includes("NOAA20") || satRaw.includes("NOAA-20")
 466 |           ? "VIIRS_NOAA20"
 467 |           : satRaw.includes("MODIS")
 468 |             ? "MODIS"
 469 |             : "VIIRS_SNPP";
 470 |         const confRaw = (pickStr(r, ["confidence", "conf"]) ?? "nominal").toLowerCase();
 471 |         const confidence: FirmsHotspot["confidence"] =
 472 |           confRaw === "h" || confRaw === "high" || (Number(confRaw) >= 80)
 473 |             ? "high"
 474 |             : confRaw === "l" || confRaw === "low" || (Number.isFinite(Number(confRaw)) && Number(confRaw) < 30)
 475 |               ? "low"
 476 |               : "nominal";
 477 |         const dayRaw = (pickStr(r, ["daynight", "day_night"]) ?? "D").toUpperCase();
 478 |         const daynight: FirmsHotspot["daynight"] = dayRaw.startsWith("N") ? "N" : "D";
 479 |         const bounds = base.wgs84Bounds;
 480 |         const derivedRow = bounds && bounds.north !== bounds.south
 481 |           ? clamp(Math.round(((bounds.north - lat) / (bounds.north - bounds.south)) * (GRID_HEIGHT - 1)), 0, GRID_HEIGHT - 1)
 482 |           : clamp(Math.round(pickNum(r, ["row", "grid_row"]) ?? 0), 0, GRID_HEIGHT - 1);
 483 |         const derivedCol = bounds && bounds.east !== bounds.west
 484 |           ? clamp(Math.round(((lon - bounds.west) / (bounds.east - bounds.west)) * (GRID_WIDTH - 1)), 0, GRID_WIDTH - 1)
 485 |           : clamp(Math.round(pickNum(r, ["col", "grid_col"]) ?? 0), 0, GRID_WIDTH - 1);
 486 |         const timeNum = pickNum(r, ["acqTimeUtc", "acq_time", "acqtime"]);
 487 |         const timeStr = pickStr(r, ["acqTimeUtc", "acq_time", "acqtime"]) ?? (timeNum !== null ? String(Math.round(timeNum)).padStart(4, "0") : "0000");
 488 |         const provRaw = (pickStr(r, ["provenance"]) ?? "").toUpperCase();
 489 |         const provenance: FirmsHotspot["provenance"] = provRaw === "FIRMS_ARCHIVE" || safeName.toLowerCase().includes("archive")
 490 |           ? "FIRMS_ARCHIVE"
 491 |           : "FIRMS_NRT";
 492 |         mapped.push({
 493 |           detectionId: pickStr(r, ["detectionId", "detection_id", "id"]) ?? `FIRMS-${idx + 1}`,
 494 |           sensor,
 495 |           row: derivedRow,
 496 |           col: derivedCol,
 497 |           lat: round2(lat),
 498 |           lon: round2(lon),
 499 |           brightTi4K: round2(brightTi4K),
 500 |           brightTi5K: round2(pickNum(r, ["brightTi5K", "bright_ti5", "brightti5"]) ?? brightTi4K),
 501 |           frpMw: round2(Math.max(0, pickNum(r, ["frpMw", "frp", "frp_mw"]) ?? 0)),
 502 |           scanM: round2(Math.max(0, pickNum(r, ["scanM", "scan"]) ?? 1)),
 503 |           trackM: round2(Math.max(0, pickNum(r, ["trackM", "track"]) ?? 1)),
 504 |           confidence,
 505 |           daynight,
 506 |           acqDate: pickStr(r, ["acqDate", "acq_date", "date"]) ?? "",
 507 |           acqTimeUtc: timeStr,
 508 |           provenance,
 509 |         });
 510 |       });
 511 |       if (mapped.length > 0) {
 512 |         mapped.sort((a, b) =>
 513 |           b.acqDate.localeCompare(a.acqDate) ||
 514 |           b.acqTimeUtc.localeCompare(a.acqTimeUtc) ||
 515 |           b.frpMw - a.frpMw,
 516 |         );
 517 |         firmsDetections = mapped;
 518 |         appliedSection = "firmsDetections";
 519 |         summary = `Ingested ${mapped.length} cleaned NASA FIRMS detection(s) from ${safeName}.`;
 520 |       }
 521 |     }
 522 |   }
 523 | 
 524 |   const gridHash = deterministicHash(
 525 |     `${newDatasetVersionId}:${elevation.slice(0, 32).join(",")}:${assets.length}:${weatherSeries?.length ?? 0}:${firmsDetections?.length ?? 0}`,
 526 |   );
 527 |   const partial: Omit<DatasetVersion, "readiness"> = {
 528 |     ...base,
 529 |     datasetVersionId: newDatasetVersionId,
 530 |     name: `${safeName} (Cleaned)`,
 531 |     description: `${output.summary} [Source: ${safeName}, ${output.inputCondition} → ${output.cleanedFormat}]`,
 532 |     sourceClass: "UPLOADED",
 533 |     createdAt: now,
 534 |     gridSpec: {
 535 |       ...base.gridSpec,
 536 |       gridSpecId: `GRID-${newDatasetVersionId}`,
 537 |       gridHash,
 538 |     },
 539 |     elevation,
 540 |     slopeDeg,
 541 |     aspectDeg,
 542 |     assets,
 543 |     weatherSeries,
 544 |     waterStagingPoints,
 545 |     firmsDetections,
 546 |   };
 547 | 
 548 |   const readiness = evaluateDatasetReadiness(partial);
 549 |   return {
 550 |     dataset: {
 551 |       ...partial,
 552 |       readiness,
 553 |     },
 554 |     appliedSection,
 555 |     summary,
 556 |   };
 557 | }
 558 | 
```
