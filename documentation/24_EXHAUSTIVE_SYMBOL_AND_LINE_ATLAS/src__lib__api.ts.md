# Line-by-Line Atlas: `src/lib/api.ts`

- **File**: [`src/lib/api.ts`](../../src/lib/api.ts)
- **Total Lines**: `713`
- **Imports**: `5` · **Types/Interfaces/Enums**: `23` · **Functions/Classes/Components**: `2` · **Constants**: `0`



## Imports
- `L1–L15`: `import {   AgentTaskRecord,   AuditLogEntry,   DatasetVersion,   DomainEvent,   MissionRecord,   ProviderDescriptor,   ScenarioComparisonResult, `
- `L16–L16`: `import type { DatasetInspectResult } from "../core/dataset";`
- `L17–L21`: `import type {   CleanRoutingDecision,   CleanedDatasetRecord,   UnknownDataMlClassificationSummary, } from "../core/dataCleaner";`
- `L22–L22`: `import type { AutonomousDispatchPlan } from "../core/dispatch";`
- `L23–L27`: `import type {   ProactiveIntelligenceReport,   ProactiveTrigger,   TriggerPolicyConfig, } from "../core/proactiveIntel";`

## Types, Interfaces & Enums
### export interface `TriggerHistoryItem` (`L39–L52`)
- **Body (12 lines)**: `evalId: string;`, `evaluatedAt: string;`, `runId: string;`, `tick: number;`, `threatScore: number;`, `threatLevel: string;`, `firedCount: number;`, `criticalCount: number;`, `warningCount: number;`, `highestSeverity: string;`, `firedIds: string[];`, `escalationMissionId: string \| null;`

### export interface `NasaSummaryPayload` (`L54–L72`)
- **Body (17 lines)**: `available: boolean;`, `eonetTotal: number;`, `eonetOpen: number;`, `recentOpenEvents: Array<{`, `id: string;`, `title: string;`, `status: "open" \| "closed";`, `date: string \| null;`, `lat: number \| null;`, `lon: number \| null;`, `}>;`, `powerHourlyCount: number;`, `powerDailyCount: number;`, `nasaPowerDatasetVersionId: string \| null;`, `syncedAt: string \| null;`, `nasaApiKeyConfigured?: boolean;`, `firmsMapKeyConfigured?: boolean;`

### export interface `MlModelMetricsBlock` (`L74–L84`)
- **Body (9 lines)**: `threshold: number;`, `rocAuc: number;`, `prAuc: number;`, `f1: number;`, `precision: number;`, `recall: number;`, `balancedAccuracy: number;`, `brierScore: number;`, `confusionMatrix: { tp: number; fp: number; fn: number; tn: n`

### export interface `MlStatusPayload` (`L86–L138`)
- **Body (51 lines)**: `ready: boolean;`, `ndwsSpreadModel: {`, `modelVersion: string;`, `trainedAt: string;`, `dataset: string;`, `trainChips: number;`, `valChips: number;`, `testChipsEvaluated: number;`, `testPixelsEvaluated: number;`, `trueBaseRate: number;`, `winner: "mlp_2layer" \| "logistic_l2";`, `metrics: {`, `persistenceBaseline: MlModelMetricsBlock;`, `logisticL2: MlModelMetricsBlock;`, `mlp2Layer: MlModelMetricsBlock;`, `mlpTestBootstrap95CI: { rocAuc: [number, number]; prAuc: [nu`, `slices: Record<string, MlModelMetricsBlock>;`, `};`

### export interface `MlSpreadPredictionPayload` (`L140–L153`)
- **Body (12 lines)**: `available: boolean;`, `modelVersion: string;`, `modelUsed: "mlp_2layer" \| "logistic_l2";`, `threshold: number;`, `inferenceMs: number;`, `predictedFireCells: number;`, `expectedBurnAreaHa: number;`, `meanProbability: number;`, `maxProbability: number;`, `probabilities: number[];`, `topRiskCells: Array<{ row: number; col: number; probability:`, `note: string;`

### export interface `UnknownDataMlIdPayload` (`L155–L166`)
- **Body (10 lines)**: `available: boolean;`, `modelVersion: string;`, `predictedClass: string;`, `confidence: number;`, `isOutOfDistribution: boolean;`, `top3: Array<{ className: string; probability: number }>;`, `detectedFormat: "JSON" \| "GEOJSON" \| "JSONL" \| "CSV" \| "`, `qualityHints: string[];`, `recommendedAction: string;`, `inferenceMs: number;`

### export interface `BenchmarkSummaryItem` (`L168–L175`)
- **Body (6 lines)**: `id: string;`, `name: string;`, `source: string;`, `rows: number;`, `columns: string[];`, `sampleRows: Array<Record<string, string>>;`

### export interface `RealIngestResponse` (`L177–L181`)
- **Body (3 lines)**: `datasetVersion: DatasetVersion;`, `comparison: ScenarioComparisonResult \| null;`, `runs: RunSummaryItem[];`

### export interface `ImportedCatalogPayload` (`L183–L220`)
- **Body (36 lines)**: `imported: boolean;`, `importedFrom?: string;`, `note?: string;`, `gridSpecs: Array<{`, `grid_spec_id: string;`, `name: string;`, `width: number;`, `height: number;`, `cell_size_m: number;`, `center_lat: number \| null;`, `center_lon: number \| null;`, `notes: string \| null;`, `}>;`, `sources: Array<{`, `source_id: string;`, `provider: string;`, `collection_name: string;`, `category: string;`

### export interface `AntigravityStatusPayload` (`L222–L236`)
- **Body (13 lines)**: `available: boolean;`, `cliAvailable: boolean;`, `localMlAvailable: boolean;`, `effectiveMode: "antigravity-cli" \| "local-ml-cleaner" \| "u`, `binaryName: string \| null;`, `status: "LOCAL_CLI_READY" \| "LOCAL_ML_FALLBACK_READY" \| "U`, `maxInputBytes: number;`, `cliMaxInputBytes: number;`, `localMlMaxInputBytes: number;`, `localMlModelVersion: string \| null;`, `note: string;`, `cleanedCount: number;`, `cleanedDatasets: CleanedDatasetRecord[];`

### export interface `AntigravityCleanResponse` (`L238–L247`)
- **Body (8 lines)**: `record: CleanedDatasetRecord;`, `datasetVersion: DatasetVersion \| null;`, `appliedSection: string \| null;`, `appliedSummary: string \| null;`, `routing: CleanRoutingDecision;`, `mlIdentification: UnknownDataMlClassificationSummary;`, `beforeInspect: DatasetInspectResult;`, `afterInspect: DatasetInspectResult;`

### export interface `EarthConnectorStatus` (`L249–L265`)
- **Body (15 lines)**: `connectorId:`, `\| "google-earth-engine"`, `\| "nasa-firms-viirs"`, `\| "nasa-open-api"`, `\| "nasa-eonet-power"`, `\| "sentinel-2-dnbr"`, `\| "gemini-live-voice";`, `name: string;`, `endpoint: string;`, `envVar: string;`, `configured: boolean;`, `status: "CONNECTED" \| "AWAITING_CREDENTIALS" \| "OFFLINE";`, `resolution: string;`, `dataset: string;`, `notes: string;`

### export interface `FirmsHotspot` (`L267–L276`)
- **Body (8 lines)**: `latitude: number;`, `longitude: number;`, `brightTi4: number;`, `frpMw: number;`, `confidence: string;`, `acqDate: string;`, `acqTime: string;`, `satellite: string;`

### export interface `EarthIntelBundle` (`L278–L294`)
- **Body (15 lines)**: `checkedAt: string;`, `offlineMode: boolean;`, `connectors: EarthConnectorStatus[];`, `liveHotspotsCount: number \| null;`, `liveHotspots: FirmsHotspot[];`, `liveQueryError: string \| null;`, `earthEngineComputeSpec: {`, `endpoint: string;`, `dataset: string;`, `formula: string;`, `readyToExecute: boolean;`, `};`, `nasaFeeds?: NasaSummaryPayload;`, `proactiveIntel?: ProactiveIntelligenceReport;`, `dispatchPlan: AutonomousDispatchPlan;`

### export interface `ProactiveDispatchSummary` (`L296–L302`)
- **Body (5 lines)**: `nwcgClass: string;`, `totalPersonnel: number;`, `primaryRoute: string;`, `affectedAreaHa: number;`, `potentially120mHa: number;`

### export interface `RunSummaryItem` (`L304–L306`)
- **Body (1 lines)**: `snapshotCount: number;`

### export interface `SystemStatus` (`L308–L320`)
- **Body (11 lines)**: `offlineMode: boolean;`, `dailyBudgetUsd: number;`, `spentTodayUsd: number;`, `datasetCount: number;`, `scenarioCount: number;`, `runCount: number;`, `comparisonCount: number;`, `missionCount: number;`, `activeRunId: string \| null;`, `engineVersion: string;`, `gridSpec: { width: number; height: number; cellSizeM: number`

### export interface `LiveGatewayStatusPayload` (`L322–L336`)
- **Body (13 lines)**: `modelId: string;`, `wsPath: string;`, `configured: boolean;`, `offlineMode: boolean;`, `status: "READY" \| "AWAITING_CREDENTIALS" \| "OFFLINE";`, `audioSpec: {`, `inputFormat: string;`, `outputFormat: string;`, `chunkRecommendationMs: string;`, `};`, `voices: string[];`, `tools: Array<{ name: string; description: string }>;`, `sessionCount: number;`

### export interface `ProvidersPayload` (`L338–L344`)
- **Body (5 lines)**: `offlineMode: boolean;`, `providers: ProviderDescriptor[];`, `routingExampleText: Array<{ providerId: string; name: string`, `routingExampleVoice: Array<{ providerId: string; name: strin`, `routingExamplePhysics: Array<{ providerId: string; name: str`

### export interface `AdaptionStatusPayload` (`L346–L373`)
- **Body (26 lines)**: `configured: boolean;`, `status: string;`, `envVar: string;`, `sftMinimumRows: number;`, `dpoMinimumPairs: number;`, `bundles: Array<{`, `datasetId: string;`, `createdAt: string;`, `checksum: string;`, `totalRows: number;`, `sftReady: boolean;`, `dpoReady: boolean;`, `sourceClassBreakdown: Record<string, number>;`, `splitBreakdown: Record<string, number>;`, `taskTypeBreakdown: Record<string, number>;`, `lineageNote: string;`, `sampleExamples: Array<{`, `exampleId: string;`

### export interface `CellDetailPayload` (`L375–L398`)
- **Body (22 lines)**: `cellId: string;`, `row: number;`, `col: number;`, `projectedX: number;`, `projectedY: number;`, `crs: string;`, `elevationM: number;`, `slopeDeg: number;`, `aspectDeg: number;`, `fuelClass: string;`, `burnable: boolean;`, `isRoad: boolean;`, `isWaterSource: boolean;`, `fuelLoadKgM2: number;`, `remainingFuelKgM2: number;`, `fuelMoisture: number;`, `fireStateCode: number;`, `fireIntensityKwM: number;`

### export interface `AnalystReport` (`L400–L412`)
- **Body (11 lines)**: `schemaVersion: string;`, `taskType: string;`, `providerUsed: string;`, `modelId: string;`, `riskClass: "LOW" \| "MODERATE" \| "HIGH" \| "CRITICAL";`, `primaryFactors: string[];`, `explanation: string;`, `limitations: string[];`, `evidenceRefs: string[];`, `fallbackUsed: boolean;`, `latencyMs: number;`

### export interface `TelemetryPayload` (`L414–L429`)
- **Body (14 lines)**: `dailyBudgetUsd: number;`, `spentTodayUsd: number;`, `items: Array<{`, `requestId: string;`, `traceId: string;`, `providerId: string;`, `modelId: string;`, `taskType: string;`, `latencyMs: number;`, `estimatedCostUsd: number;`, `status: string;`, `fallbackReason?: string;`, `occurredAt: string;`, `}>;`

## Function, Class & Component Breakdown
### async function `reqJson` (`L431–L444`, 14 lines)
```ts
async function reqJson<T>(url: string, init?: RequestInit): Promise<T>
```
- **Calls**: `Error`, `failed`, `fetch`, `json`

### export const fn `api` (`L446–L712`, 267 lines)
- **Calls**: `URLSearchParams`, `encodeURIComponent`, `set`, `stringify`, `toString`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import {
   2 |   AgentTaskRecord,
   3 |   AuditLogEntry,
   4 |   DatasetVersion,
   5 |   DomainEvent,
   6 |   MissionRecord,
   7 |   ProviderDescriptor,
   8 |   ScenarioComparisonResult,
   9 |   ScenarioConfig,
  10 |   SimulationRun,
  11 |   TickSnapshot,
  12 |   WindShiftComparisonResult,
  13 |   WindShiftEvaluationMetrics,
  14 |   WindShiftMissionState,
  15 | } from "../core/contracts";
  16 | import type { DatasetInspectResult } from "../core/dataset";
  17 | import type {
  18 |   CleanRoutingDecision,
  19 |   CleanedDatasetRecord,
  20 |   UnknownDataMlClassificationSummary,
  21 | } from "../core/dataCleaner";
  22 | import type { AutonomousDispatchPlan } from "../core/dispatch";
  23 | import type {
  24 |   ProactiveIntelligenceReport,
  25 |   ProactiveTrigger,
  26 |   TriggerPolicyConfig,
  27 | } from "../core/proactiveIntel";
  28 | 
  29 | export type {
  30 |   AutonomousDispatchPlan,
  31 |   CleanRoutingDecision,
  32 |   CleanedDatasetRecord,
  33 |   ProactiveIntelligenceReport,
  34 |   ProactiveTrigger,
  35 |   TriggerPolicyConfig,
  36 |   UnknownDataMlClassificationSummary,
  37 | };
  38 | 
  39 | export interface TriggerHistoryItem {
  40 |   evalId: string;
  41 |   evaluatedAt: string;
  42 |   runId: string;
  43 |   tick: number;
  44 |   threatScore: number;
  45 |   threatLevel: string;
  46 |   firedCount: number;
  47 |   criticalCount: number;
  48 |   warningCount: number;
  49 |   highestSeverity: string;
  50 |   firedIds: string[];
  51 |   escalationMissionId: string | null;
  52 | }
  53 | 
  54 | export interface NasaSummaryPayload {
  55 |   available: boolean;
  56 |   eonetTotal: number;
  57 |   eonetOpen: number;
  58 |   recentOpenEvents: Array<{
  59 |     id: string;
  60 |     title: string;
  61 |     status: "open" | "closed";
  62 |     date: string | null;
  63 |     lat: number | null;
  64 |     lon: number | null;
  65 |   }>;
  66 |   powerHourlyCount: number;
  67 |   powerDailyCount: number;
  68 |   nasaPowerDatasetVersionId: string | null;
  69 |   syncedAt: string | null;
  70 |   nasaApiKeyConfigured?: boolean;
  71 |   firmsMapKeyConfigured?: boolean;
  72 | }
  73 | 
  74 | export interface MlModelMetricsBlock {
  75 |   threshold: number;
  76 |   rocAuc: number;
  77 |   prAuc: number;
  78 |   f1: number;
  79 |   precision: number;
  80 |   recall: number;
  81 |   balancedAccuracy: number;
  82 |   brierScore: number;
  83 |   confusionMatrix: { tp: number; fp: number; fn: number; tn: number };
  84 | }
  85 | 
  86 | export interface MlStatusPayload {
  87 |   ready: boolean;
  88 |   ndwsSpreadModel: {
  89 |     modelVersion: string;
  90 |     trainedAt: string;
  91 |     dataset: string;
  92 |     trainChips: number;
  93 |     valChips: number;
  94 |     testChipsEvaluated: number;
  95 |     testPixelsEvaluated: number;
  96 |     trueBaseRate: number;
  97 |     winner: "mlp_2layer" | "logistic_l2";
  98 |     metrics: {
  99 |       persistenceBaseline: MlModelMetricsBlock;
 100 |       logisticL2: MlModelMetricsBlock;
 101 |       mlp2Layer: MlModelMetricsBlock;
 102 |       mlpTestBootstrap95CI: { rocAuc: [number, number]; prAuc: [number, number] };
 103 |       slices: Record<string, MlModelMetricsBlock>;
 104 |     };
 105 |     featureImportance: Array<{ feature: string; weight: number; absWeight: number }>;
 106 |   } | null;
 107 |   unknownDataClassifier: {
 108 |     modelVersion: string;
 109 |     trainedAt: string;
 110 |     classes: string[];
 111 |     splitCounts: { train: number; val: number; test: number };
 112 |     oodConfidenceThreshold: number;
 113 |     metrics: {
 114 |       naiveBayesTestAccuracy: number;
 115 |       softmaxValAccuracy: number;
 116 |       softmaxTestAccuracy: number;
 117 |       softmaxMacroF1: number;
 118 |       perClass: Record<string, { precision: number; recall: number; f1: number; support: number }>;
 119 |     };
 120 |   } | null;
 121 |   fwiBenchmarks: {
 122 |     modelVersion: string;
 123 |     algerianIgnition: {
 124 |       rows: number;
 125 |       majorityBaselineAccuracy: number;
 126 |       testMetrics: MlModelMetricsBlock;
 127 |     };
 128 |     montesinhoBurnedArea: {
 129 |       rows: number;
 130 |       target: string;
 131 |       testMaeLogHa: number;
 132 |       testRmseLogHa: number;
 133 |       meanBaselineRmseLogHa: number;
 134 |       testR2: number;
 135 |     };
 136 |   } | null;
 137 |   ndwsCleaningAudit: { evalUsableChips?: number; testUsableChips?: number; source: string };
 138 | }
 139 | 
 140 | export interface MlSpreadPredictionPayload {
 141 |   available: boolean;
 142 |   modelVersion: string;
 143 |   modelUsed: "mlp_2layer" | "logistic_l2";
 144 |   threshold: number;
 145 |   inferenceMs: number;
 146 |   predictedFireCells: number;
 147 |   expectedBurnAreaHa: number;
 148 |   meanProbability: number;
 149 |   maxProbability: number;
 150 |   probabilities: number[];
 151 |   topRiskCells: Array<{ row: number; col: number; probability: number; currentlyBurning: boolean }>;
 152 |   note: string;
 153 | }
 154 | 
 155 | export interface UnknownDataMlIdPayload {
 156 |   available: boolean;
 157 |   modelVersion: string;
 158 |   predictedClass: string;
 159 |   confidence: number;
 160 |   isOutOfDistribution: boolean;
 161 |   top3: Array<{ className: string; probability: number }>;
 162 |   detectedFormat: "JSON" | "GEOJSON" | "JSONL" | "CSV" | "TEXT";
 163 |   qualityHints: string[];
 164 |   recommendedAction: string;
 165 |   inferenceMs: number;
 166 | }
 167 | 
 168 | export interface BenchmarkSummaryItem {
 169 |   id: string;
 170 |   name: string;
 171 |   source: string;
 172 |   rows: number;
 173 |   columns: string[];
 174 |   sampleRows: Array<Record<string, string>>;
 175 | }
 176 | 
 177 | export interface RealIngestResponse {
 178 |   datasetVersion: DatasetVersion;
 179 |   comparison: ScenarioComparisonResult | null;
 180 |   runs: RunSummaryItem[];
 181 | }
 182 | 
 183 | export interface ImportedCatalogPayload {
 184 |   imported: boolean;
 185 |   importedFrom?: string;
 186 |   note?: string;
 187 |   gridSpecs: Array<{
 188 |     grid_spec_id: string;
 189 |     name: string;
 190 |     width: number;
 191 |     height: number;
 192 |     cell_size_m: number;
 193 |     center_lat: number | null;
 194 |     center_lon: number | null;
 195 |     notes: string | null;
 196 |   }>;
 197 |   sources: Array<{
 198 |     source_id: string;
 199 |     provider: string;
 200 |     collection_name: string;
 201 |     category: string;
 202 |     source_url: string;
 203 |     download_status: string;
 204 |     total_remote_size_note: string | null;
 205 |     downloaded_bytes: number | null;
 206 |     native_resolution: string | null;
 207 |     licence: string | null;
 208 |     blueprint_role: string | null;
 209 |     notes: string | null;
 210 |   }>;
 211 |   assets: Array<{
 212 |     asset_id: string;
 213 |     source_id: string;
 214 |     filename: string;
 215 |     local_path: string | null;
 216 |     size_bytes: number | null;
 217 |     checksum_sha256: string | null;
 218 |     file_format: string | null;
 219 |   }>;
 220 | }
 221 | 
 222 | export interface AntigravityStatusPayload {
 223 |   available: boolean;
 224 |   cliAvailable: boolean;
 225 |   localMlAvailable: boolean;
 226 |   effectiveMode: "antigravity-cli" | "local-ml-cleaner" | "unavailable";
 227 |   binaryName: string | null;
 228 |   status: "LOCAL_CLI_READY" | "LOCAL_ML_FALLBACK_READY" | "UNAVAILABLE";
 229 |   maxInputBytes: number;
 230 |   cliMaxInputBytes: number;
 231 |   localMlMaxInputBytes: number;
 232 |   localMlModelVersion: string | null;
 233 |   note: string;
 234 |   cleanedCount: number;
 235 |   cleanedDatasets: CleanedDatasetRecord[];
 236 | }
 237 | 
 238 | export interface AntigravityCleanResponse {
 239 |   record: CleanedDatasetRecord;
 240 |   datasetVersion: DatasetVersion | null;
 241 |   appliedSection: string | null;
 242 |   appliedSummary: string | null;
 243 |   routing: CleanRoutingDecision;
 244 |   mlIdentification: UnknownDataMlClassificationSummary;
 245 |   beforeInspect: DatasetInspectResult;
 246 |   afterInspect: DatasetInspectResult;
 247 | }
 248 | 
 249 | export interface EarthConnectorStatus {
 250 |   connectorId:
 251 |     | "google-earth-engine"
 252 |     | "nasa-firms-viirs"
 253 |     | "nasa-open-api"
 254 |     | "nasa-eonet-power"
 255 |     | "sentinel-2-dnbr"
 256 |     | "gemini-live-voice";
 257 |   name: string;
 258 |   endpoint: string;
 259 |   envVar: string;
 260 |   configured: boolean;
 261 |   status: "CONNECTED" | "AWAITING_CREDENTIALS" | "OFFLINE";
 262 |   resolution: string;
 263 |   dataset: string;
 264 |   notes: string;
 265 | }
 266 | 
 267 | export interface FirmsHotspot {
 268 |   latitude: number;
 269 |   longitude: number;
 270 |   brightTi4: number;
 271 |   frpMw: number;
 272 |   confidence: string;
 273 |   acqDate: string;
 274 |   acqTime: string;
 275 |   satellite: string;
 276 | }
 277 | 
 278 | export interface EarthIntelBundle {
 279 |   checkedAt: string;
 280 |   offlineMode: boolean;
 281 |   connectors: EarthConnectorStatus[];
 282 |   liveHotspotsCount: number | null;
 283 |   liveHotspots: FirmsHotspot[];
 284 |   liveQueryError: string | null;
 285 |   earthEngineComputeSpec: {
 286 |     endpoint: string;
 287 |     dataset: string;
 288 |     formula: string;
 289 |     readyToExecute: boolean;
 290 |   };
 291 |   nasaFeeds?: NasaSummaryPayload;
 292 |   proactiveIntel?: ProactiveIntelligenceReport;
 293 |   dispatchPlan: AutonomousDispatchPlan;
 294 | }
 295 | 
 296 | export interface ProactiveDispatchSummary {
 297 |   nwcgClass: string;
 298 |   totalPersonnel: number;
 299 |   primaryRoute: string;
 300 |   affectedAreaHa: number;
 301 |   potentially120mHa: number;
 302 | }
 303 | 
 304 | export interface RunSummaryItem extends Omit<SimulationRun, "snapshots"> {
 305 |   snapshotCount: number;
 306 | }
 307 | 
 308 | export interface SystemStatus {
 309 |   offlineMode: boolean;
 310 |   dailyBudgetUsd: number;
 311 |   spentTodayUsd: number;
 312 |   datasetCount: number;
 313 |   scenarioCount: number;
 314 |   runCount: number;
 315 |   comparisonCount: number;
 316 |   missionCount: number;
 317 |   activeRunId: string | null;
 318 |   engineVersion: string;
 319 |   gridSpec: { width: number; height: number; cellSizeM: number; totalCells: number };
 320 | }
 321 | 
 322 | export interface LiveGatewayStatusPayload {
 323 |   modelId: string;
 324 |   wsPath: string;
 325 |   configured: boolean;
 326 |   offlineMode: boolean;
 327 |   status: "READY" | "AWAITING_CREDENTIALS" | "OFFLINE";
 328 |   audioSpec: {
 329 |     inputFormat: string;
 330 |     outputFormat: string;
 331 |     chunkRecommendationMs: string;
 332 |   };
 333 |   voices: string[];
 334 |   tools: Array<{ name: string; description: string }>;
 335 |   sessionCount: number;
 336 | }
 337 | 
 338 | export interface ProvidersPayload {
 339 |   offlineMode: boolean;
 340 |   providers: ProviderDescriptor[];
 341 |   routingExampleText: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
 342 |   routingExampleVoice: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
 343 |   routingExamplePhysics: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>;
 344 | }
 345 | 
 346 | export interface AdaptionStatusPayload {
 347 |   configured: boolean;
 348 |   status: string;
 349 |   envVar: string;
 350 |   sftMinimumRows: number;
 351 |   dpoMinimumPairs: number;
 352 |   bundles: Array<{
 353 |     datasetId: string;
 354 |     createdAt: string;
 355 |     checksum: string;
 356 |     totalRows: number;
 357 |     sftReady: boolean;
 358 |     dpoReady: boolean;
 359 |     sourceClassBreakdown: Record<string, number>;
 360 |     splitBreakdown: Record<string, number>;
 361 |     taskTypeBreakdown: Record<string, number>;
 362 |     lineageNote: string;
 363 |     sampleExamples: Array<{
 364 |       exampleId: string;
 365 |       taskType: string;
 366 |       split: string;
 367 |       sourceClass: string;
 368 |       prompt: string;
 369 |       evidenceRefs: string[];
 370 |     }>;
 371 |   }>;
 372 |   note: string;
 373 | }
 374 | 
 375 | export interface CellDetailPayload {
 376 |   cellId: string;
 377 |   row: number;
 378 |   col: number;
 379 |   projectedX: number;
 380 |   projectedY: number;
 381 |   crs: string;
 382 |   elevationM: number;
 383 |   slopeDeg: number;
 384 |   aspectDeg: number;
 385 |   fuelClass: string;
 386 |   burnable: boolean;
 387 |   isRoad: boolean;
 388 |   isWaterSource: boolean;
 389 |   fuelLoadKgM2: number;
 390 |   remainingFuelKgM2: number;
 391 |   fuelMoisture: number;
 392 |   fireStateCode: number;
 393 |   fireIntensityKwM: number;
 394 |   suppressionEffectPct: number;
 395 |   predictedArrivalMin: number | null;
 396 |   ignitionRisk: number;
 397 |   sourceProvenance: string;
 398 | }
 399 | 
 400 | export interface AnalystReport {
 401 |   schemaVersion: string;
 402 |   taskType: string;
 403 |   providerUsed: string;
 404 |   modelId: string;
 405 |   riskClass: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
 406 |   primaryFactors: string[];
 407 |   explanation: string;
 408 |   limitations: string[];
 409 |   evidenceRefs: string[];
 410 |   fallbackUsed: boolean;
 411 |   latencyMs: number;
 412 | }
 413 | 
 414 | export interface TelemetryPayload {
 415 |   dailyBudgetUsd: number;
 416 |   spentTodayUsd: number;
 417 |   items: Array<{
 418 |     requestId: string;
 419 |     traceId: string;
 420 |     providerId: string;
 421 |     modelId: string;
 422 |     taskType: string;
 423 |     latencyMs: number;
 424 |     estimatedCostUsd: number;
 425 |     status: string;
 426 |     fallbackReason?: string;
 427 |     occurredAt: string;
 428 |   }>;
 429 | }
 430 | 
 431 | async function reqJson<T>(url: string, init?: RequestInit): Promise<T> {
 432 |   const res = await fetch(url, {
 433 |     ...init,
 434 |     headers: {
 435 |       "Content-Type": "application/json",
 436 |       ...(init?.headers ?? {}),
 437 |     },
 438 |   });
 439 |   if (!res.ok) {
 440 |     const errBody = await res.json().catch(() => ({ error: res.statusText }));
 441 |     throw new Error(errBody.error || `Request failed (${res.status})`);
 442 |   }
 443 |   return res.json() as Promise<T>;
 444 | }
 445 | 
 446 | export const api = {
 447 |   getSystemStatus: () => reqJson<SystemStatus>("/v1/system/status"),
 448 |   setOfflineMode: (offlineMode: boolean) =>
 449 |     reqJson<{ offlineMode: boolean }>("/v1/system/offline-mode", {
 450 |       method: "POST",
 451 |       body: JSON.stringify({ offlineMode }),
 452 |     }),
 453 |   getDatasets: () => reqJson<{ items: Array<Omit<DatasetVersion, "elevation" | "slopeDeg" | "aspectDeg" | "vegetation" | "fuelLoad" | "fuelMoisture" | "roads" | "waterSources" | "burnableMask" | "assets"> & { assetCount: number }> }>("/v1/datasets"),
 454 |   getDataset: (id: string) => reqJson<DatasetVersion>(`/v1/datasets/${encodeURIComponent(id)}`),
 455 |   getDatasetManifest: (id: string) => reqJson<Record<string, unknown>>(`/v1/datasets/${encodeURIComponent(id)}/manifest`),
 456 |   inspectDataset: (fileName: string, content: string) =>
 457 |     reqJson<DatasetInspectResult & { mlIdentification?: UnknownDataMlIdPayload }>("/v1/datasets/inspect", {
 458 |       method: "POST",
 459 |       body: JSON.stringify({ fileName, content }),
 460 |     }),
 461 |   getMlStatus: () => reqJson<MlStatusPayload>("/v1/ml/status"),
 462 |   predictSpreadMl: (runId: string, tick?: number, modelChoice?: "mlp_2layer" | "logistic_l2") =>
 463 |     reqJson<MlSpreadPredictionPayload>("/v1/ml/predict-spread", {
 464 |       method: "POST",
 465 |       body: JSON.stringify({ runId, tick, modelChoice }),
 466 |     }),
 467 |   identifyUnknownDataMl: (fileName: string, content: string) =>
 468 |     reqJson<UnknownDataMlIdPayload>("/v1/ml/identify", {
 469 |       method: "POST",
 470 |       body: JSON.stringify({ fileName, content }),
 471 |     }),
 472 |   getAntigravityStatus: () => reqJson<AntigravityStatusPayload>("/v1/datasets/antigravity/status"),
 473 |   getImportedCatalog: () => reqJson<ImportedCatalogPayload>("/v1/datasets/catalog"),
 474 |   getNasaSummary: () => reqJson<NasaSummaryPayload>("/v1/datasets/nasa/summary"),
 475 |   syncNasaFeeds: () => reqJson<NasaSummaryPayload>("/v1/datasets/nasa/sync", { method: "POST" }),
 476 |   getBenchmarks: () => reqJson<{ items: BenchmarkSummaryItem[] }>("/v1/datasets/benchmarks"),
 477 |   ingestRealDataset: (payload: { lat?: number; lon?: number; name?: string; runComparison?: boolean }) =>
 478 |     reqJson<RealIngestResponse>("/v1/datasets/real/ingest", {
 479 |       method: "POST",
 480 |       body: JSON.stringify(payload),
 481 |     }),
 482 |   cleanUnknownDataWithAntigravity: (payload: {
 483 |     fileName: string;
 484 |     content: string;
 485 |     applyToActiveDataset?: boolean;
 486 |     baseDatasetVersionId?: string;
 487 |   }) =>
 488 |     reqJson<AntigravityCleanResponse>("/v1/datasets/antigravity/clean", {
 489 |       method: "POST",
 490 |       body: JSON.stringify(payload),
 491 |     }),
 492 |   applyCleanedDataset: (cleanedId: string, baseDatasetVersionId?: string) =>
 493 |     reqJson<{
 494 |       record: CleanedDatasetRecord;
 495 |       datasetVersion: DatasetVersion;
 496 |       appliedSection: string;
 497 |       summary: string;
 498 |     }>(`/v1/datasets/cleaned/${encodeURIComponent(cleanedId)}/apply`, {
 499 |       method: "POST",
 500 |       body: JSON.stringify({ baseDatasetVersionId }),
 501 |     }),
 502 |   getCleanedDatasetDownloadUrl: (cleanedId: string) =>
 503 |     `/v1/datasets/cleaned/${encodeURIComponent(cleanedId)}/download`,
 504 |   getScenarios: () => reqJson<{ items: ScenarioConfig[] }>("/v1/scenarios"),
 505 |   createScenario: (payload: Record<string, unknown>) =>
 506 |     reqJson<ScenarioConfig>("/v1/scenarios", {
 507 |       method: "POST",
 508 |       body: JSON.stringify(payload),
 509 |     }),
 510 |   getRuns: () => reqJson<{ items: RunSummaryItem[] }>("/v1/runs"),
 511 |   getRun: (runId: string) => reqJson<SimulationRun>(`/v1/runs/${encodeURIComponent(runId)}`),
 512 |   startRun: (scenarioId: string) =>
 513 |     reqJson<RunSummaryItem & { proactiveDispatch?: ProactiveDispatchSummary | null }>("/v1/runs", {
 514 |       method: "POST",
 515 |       body: JSON.stringify({ scenarioId }),
 516 |     }),
 517 |   getRunRisk: (runId: string) =>
 518 |     reqJson<{ runId: string; label: string; risk: number[] }>(`/v1/runs/${encodeURIComponent(runId)}/risk`),
 519 |   getCellDetail: (runId: string, row: number, col: number, tick: number) =>
 520 |     reqJson<CellDetailPayload>(`/v1/runs/${encodeURIComponent(runId)}/cells/${row}/${col}?tick=${tick}`),
 521 |   getEarthIntel: (runId: string, tick?: number) =>
 522 |     reqJson<EarthIntelBundle>(
 523 |       `/v1/earth-intel/${encodeURIComponent(runId)}${tick !== undefined ? `?tick=${tick}` : ""}`,
 524 |     ),
 525 |   triggerProactiveDispatch: (runId: string, tick?: number, autoBroadcast = false) =>
 526 |     reqJson<AutonomousDispatchPlan & { proactiveIntel?: ProactiveIntelligenceReport | null; escalationMissionId?: string | null }>("/v1/proactive/dispatch", {
 527 |       method: "POST",
 528 |       body: JSON.stringify({ runId, tick, autoBroadcast }),
 529 |     }),
 530 |   getProactiveConfig: () =>
 531 |     reqJson<{ policy: TriggerPolicyConfig; history: TriggerHistoryItem[] }>("/v1/proactive/config"),
 532 |   updateProactiveConfig: (patch: Partial<TriggerPolicyConfig>) =>
 533 |     reqJson<{ policy: TriggerPolicyConfig }>("/v1/proactive/config", {
 534 |       method: "POST",
 535 |       body: JSON.stringify(patch),
 536 |     }),
 537 |   evaluateProactiveTriggers: (runId: string, tick?: number) =>
 538 |     reqJson<{
 539 |       report: ProactiveIntelligenceReport;
 540 |       historyEntry: TriggerHistoryItem;
 541 |       escalationMissionId: string | null;
 542 |       dispatchPlan: AutonomousDispatchPlan;
 543 |       history: TriggerHistoryItem[];
 544 |     }>("/v1/proactive/evaluate", {
 545 |       method: "POST",
 546 |       body: JSON.stringify({ runId, tick }),
 547 |     }),
 548 |   getComparisons: () => reqJson<{ items: ScenarioComparisonResult[] }>("/v1/comparisons"),
 549 |   runComparison: (payload: Record<string, unknown>) =>
 550 |     reqJson<{
 551 |       comparison: ScenarioComparisonResult;
 552 |       runs: RunSummaryItem[];
 553 |       proactiveDispatch?: ProactiveDispatchSummary | null;
 554 |     }>("/v1/scenarios/compare", {
 555 |       method: "POST",
 556 |       body: JSON.stringify(payload),
 557 |     }),
 558 |   getMissions: () => reqJson<{ items: MissionRecord[] }>("/v1/missions"),
 559 |   listWindShiftMissions: () =>
 560 |     reqJson<{ items: WindShiftMissionState[] }>("/v1/missions/wind-shift"),
 561 |   startWindShiftMission: (payload?: {
 562 |     title?: string;
 563 |     datasetVersionId?: string;
 564 |     name?: string;
 565 |     ignitionRow?: number;
 566 |     ignitionCol?: number;
 567 |     ignitionCells?: Array<{ row: number; col: number }>;
 568 |     durationMinutes?: number;
 569 |     eventAtMinute?: number;
 570 |     windSpeedMps?: number;
 571 |     windFromDeg?: number;
 572 |     windDirectionDeltaDeg?: number;
 573 |     windSpeedMultiplier?: number;
 574 |     temperatureC?: number;
 575 |     relativeHumidityPct?: number;
 576 |     fuelMoistureMultiplier?: number;
 577 |     strategyId?: "NO_INTERVENTION" | "GREEDY_NEAREST" | "PRIORITY_WEIGHTED_L2" | "OPTIMISED_L3";
 578 |     reserveUnitCount?: number;
 579 |     randomSeed?: number;
 580 |     failedUnitId?: string;
 581 |     secondaryIgnitionRow?: number;
 582 |     secondaryIgnitionCol?: number;
 583 |     autoAdvanceToTick?: number;
 584 |   }) =>
 585 |     reqJson<WindShiftMissionState>("/v1/missions/wind-shift/start", {
 586 |       method: "POST",
 587 |       body: JSON.stringify(payload ?? {}),
 588 |     }),
 589 |   getWindShiftMissionState: (missionId: string) =>
 590 |     reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/state`),
 591 |   advanceWindShiftMission: (missionId: string, targetTick: number) =>
 592 |     reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/advance`, {
 593 |       method: "POST",
 594 |       body: JSON.stringify({ targetTick }),
 595 |     }),
 596 |   disruptWindShiftMission: (
 597 |     missionId: string,
 598 |     payload?: {
 599 |       directionDeltaDeg?: number;
 600 |       speedMultiplier?: number;
 601 |       failedUnitId?: string;
 602 |       secondaryIgnitionRow?: number;
 603 |       secondaryIgnitionCol?: number;
 604 |     },
 605 |   ) =>
 606 |     reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/disrupt`, {
 607 |       method: "POST",
 608 |       body: JSON.stringify(payload ?? {}),
 609 |     }),
 610 |   replanWindShiftMission: (missionId: string) =>
 611 |     reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/replan`, {
 612 |       method: "POST",
 613 |       body: JSON.stringify({}),
 614 |     }),
 615 |   updateMissionEnvironment: (
 616 |     missionId: string,
 617 |     payload: {
 618 |       windSpeedMps?: number;
 619 |       windFromDeg?: number;
 620 |       windShiftPerHourDeg?: number;
 621 |       temperatureC?: number;
 622 |       relativeHumidityPct?: number;
 623 |       precipitationMmPerHr?: number;
 624 |       note?: string;
 625 |     },
 626 |   ) =>
 627 |     reqJson<WindShiftMissionState>(`/v1/missions/${encodeURIComponent(missionId)}/environment`, {
 628 |       method: "POST",
 629 |       body: JSON.stringify(payload),
 630 |     }),
 631 |   getWindShiftEvaluation: (missionId: string) =>
 632 |     reqJson<WindShiftEvaluationMetrics>(`/v1/missions/${encodeURIComponent(missionId)}/evaluation`),
 633 |   getWindShiftComparison: (missionId: string, recompute = false) =>
 634 |     reqJson<WindShiftComparisonResult>(
 635 |       `/v1/missions/${encodeURIComponent(missionId)}/comparison${recompute ? "?recompute=true" : ""}`,
 636 |     ),
 637 |   stepRun: (runId: string) =>
 638 |     reqJson<{ run: RunSummaryItem; snapshot: TickSnapshot; checkpointCreated: boolean }>(
 639 |       `/v1/runs/${encodeURIComponent(runId)}/step`,
 640 |       { method: "POST", body: JSON.stringify({}) },
 641 |     ),
 642 |   pauseRun: (runId: string) =>
 643 |     reqJson<RunSummaryItem>(`/v1/runs/${encodeURIComponent(runId)}/pause`, {
 644 |       method: "POST",
 645 |       body: JSON.stringify({}),
 646 |     }),
 647 |   resumeRun: (runId: string) =>
 648 |     reqJson<RunSummaryItem>(`/v1/runs/${encodeURIComponent(runId)}/resume`, {
 649 |       method: "POST",
 650 |       body: JSON.stringify({}),
 651 |     }),
 652 |   getAgentTasks: () => reqJson<{ items: AgentTaskRecord[] }>("/v1/agents/tasks"),
 653 |   getEvents: () => reqJson<{ items: DomainEvent[] }>("/v1/events"),
 654 |   getProviders: () => reqJson<ProvidersPayload>("/v1/providers"),
 655 |   getLiveStatus: () => reqJson<LiveGatewayStatusPayload>("/v1/live/status"),
 656 |   getAdaptionStatus: () => reqJson<AdaptionStatusPayload>("/v1/adaption/status"),
 657 |   prepareAdaptionDataset: () =>
 658 |     reqJson<Record<string, unknown>>("/v1/adaption/datasets/prepare", { method: "POST" }),
 659 |   getAuditLogs: () => reqJson<{ items: AuditLogEntry[] }>("/v1/system/audit"),
 660 |   getTelemetry: () => reqJson<TelemetryPayload>("/v1/system/telemetry"),
 661 |   askAnalyst: (runId: string, question: string) =>
 662 |     reqJson<AnalystReport>("/v1/alex/analyst", {
 663 |       method: "POST",
 664 |       body: JSON.stringify({ runId, question }),
 665 |     }),
 666 |   getAlexSystemContext: (params?: {
 667 |     runId?: string | null;
 668 |     datasetId?: string | null;
 669 |     view?: string | null;
 670 |     section?: string | null;
 671 |   }) => {
 672 |     const q = new URLSearchParams();
 673 |     if (params?.runId) q.set("runId", params.runId);
 674 |     if (params?.datasetId) q.set("datasetId", params.datasetId);
 675 |     if (params?.view) q.set("view", params.view);
 676 |     if (params?.section) q.set("section", params.section);
 677 |     const qs = q.toString();
 678 |     return reqJson<Record<string, unknown>>(`/v1/alex/system-context${qs ? `?${qs}` : ""}`);
 679 |   },
 680 |   sendAlexCommand: (
 681 |     message: string,
 682 |     activeRunId: string | null,
 683 |     context?: {
 684 |       activeDatasetId?: string | null;
 685 |       currentView?: string | null;
 686 |       currentSection?: string | null;
 687 |       tourStep?: number | null;
 688 |     },
 689 |   ) =>
 690 |     reqJson<{
 691 |       replyText: string;
 692 |       toolInvoked: string | null;
 693 |       providerUsed: string;
 694 |       evidenceRefs: string[];
 695 |       suggestedView?: string;
 696 |       suggestedSection?: string;
 697 |       sectionTitle?: string;
 698 |       headingMatch?: string;
 699 |       tourStep?: number | null;
 700 |       controlActions?: import("../core/alexControl").AlexControlAction[];
 701 |     }>("/v1/alex/command", {
 702 |       method: "POST",
 703 |       body: JSON.stringify({
 704 |         message,
 705 |         activeRunId,
 706 |         ...(context?.activeDatasetId ? { activeDatasetId: context.activeDatasetId } : {}),
 707 |         ...(context?.currentView ? { currentView: context.currentView } : {}),
 708 |         ...(context?.currentSection ? { currentSection: context.currentSection } : {}),
 709 |         ...(typeof context?.tourStep === "number" ? { tourStep: context.tourStep } : {}),
 710 |       }),
 711 |     }),
 712 | };
 713 | 
```
