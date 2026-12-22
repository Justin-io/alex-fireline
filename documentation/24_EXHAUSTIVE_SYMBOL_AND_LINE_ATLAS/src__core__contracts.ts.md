# Line-by-Line Atlas: `src/core/contracts.ts`

- **File**: [`src/core/contracts.ts`](../../src/core/contracts.ts)
- **Total Lines**: `944`
- **Imports**: `0` · **Types/Interfaces/Enums**: `55` · **Functions/Classes/Components**: `0` · **Constants**: `10`



## Imports
*(none)*

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L4–L4` | `export GRID_WIDTH` | `export const GRID_WIDTH = 64;` |
| `L5–L5` | `export GRID_HEIGHT` | `export const GRID_HEIGHT = 64;` |
| `L6–L6` | `export TOTAL_CELLS` | `export const TOTAL_CELLS = GRID_WIDTH * GRID_HEIGHT; // 4,096` |
| `L7–L7` | `export CELL_SIZE_M` | `export const CELL_SIZE_M = 100;` |
| `L8–L8` | `export CELL_AREA_HA` | `export const CELL_AREA_HA = 1;` |
| `L9–L9` | `export DIAGONAL_DIST_M` | `export const DIAGONAL_DIST_M = Math.SQRT2 * CELL_SIZE_M; // ~141.421356 m` |
| `L10–L10` | `export TICK_MINUTES` | `export const TICK_MINUTES = 10;` |
| `L11–L11` | `export ENGINE_VERSION` | `export const ENGINE_VERSION = "fireline-physics-1.0.0";` |
| `L12–L12` | `export PHYSICS_MODEL_VERSION` | `export const PHYSICS_MODEL_VERSION = "rothermel-vanwagner-albini-2.0";` |
| `L60–L141` | `export FUEL_MODELS` | `export const FUEL_MODELS: Record<VegetationClass, FuelModelParams> = {` |

## Types, Interfaces & Enums
### export enum `FireState` (`L14–L20`)
- **Body (5 lines)**: `UNBURNED = "UNBURNED",`, `IGNITED = "IGNITED",`, `BURNING = "BURNING",`, `BURNED = "BURNED",`, `NON_BURNABLE = "NON_BURNABLE",`

### export enum `UnitState` (`L22–L29`)
- **Body (6 lines)**: `IDLE = "IDLE",`, `ASSIGNED = "ASSIGNED",`, `MOVING = "MOVING",`, `SUPPRESSING = "SUPPRESSING",`, `COOLDOWN = "COOLDOWN",`, `UNAVAILABLE = "UNAVAILABLE",`

### export enum `MovementProfile` (`L31–L36`)
- **Body (4 lines)**: `ROAD = "ROAD",`, `TERRAIN = "TERRAIN",`, `OFFROAD = "OFFROAD",`, `AERIAL = "AERIAL",`

### export enum `VegetationClass` (`L38–L47`)
- **Body (8 lines)**: `WATER = 0,`, `ROCK_BARREN = 1,`, `URBAN_SETTLEMENT = 2,`, `SHORT_GRASS = 3,`, `SHRUBLAND = 4,`, `OPEN_WOODLAND = 5,`, `DENSE_FOREST = 6,`, `DRY_CHAPARRAL = 7,`

### export interface `FuelModelParams` (`L49–L58`)
- **Body (8 lines)**: `id: VegetationClass;`, `name: string;`, `burnable: boolean;`, `baseRosMPerMin: number; // Base spread rate in still flat dr`, `fuelLoadKgPerM2: number;`, `extinctionMoisture: number; // Fraction (0..1)`, `heatContentKjPerKg: number;`, `colorHex: string;`

### export interface `GridCoord` (`L143–L146`)
- **Body (2 lines)**: `row: number;`, `col: number;`

### export interface `GridSpec` (`L148–L159`)
- **Body (10 lines)**: `gridSpecId: string;`, `width: number;`, `height: number;`, `cellSizeM: number;`, `crs: string;`, `transform: [number, number, number, number, number, number];`, `bounds: [number, number, number, number]; // [xmin, ymin, xm`, `noDataValue: number;`, `alignmentPolicy: string;`, `gridHash: string;`

### export interface `AssetPoint` (`L161–L173`)
- **Body (11 lines)**: `assetId: string;`, `name: string;`, `type: "SETTLEMENT" \| "INFRASTRUCTURE" \| "ECOLOGICAL" \| "W`, `row: number;`, `col: number;`, `priorityWeight: number;`, `populationAtRisk?: number;`, `evacuationTimeMin?: number;`, `accessRoadClass?: "PAVED_HIGHWAY" \| "FOREST_GRAVEL" \| "TRA`, `structuresCount?: number;`, `notes?: string;`

### export interface `WaterStagingPoint` (`L175–L184`)
- **Body (8 lines)**: `pointId: string;`, `name: string;`, `kind: "RESERVOIR" \| "ELEVATED_TANK" \| "HYDRANT_MANIFOLD" \`, `row: number;`, `col: number;`, `capacityLiters: number;`, `flowRateLpm: number;`, `elevationM: number;`

### export interface `WeatherObservation` (`L186–L197`)
- **Body (10 lines)**: `tick: number;`, `simulatedMinutes: number;`, `windSpeedMps: number;`, `windGustMps: number;`, `windFromDeg: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `vpdKpa: number; // Vapor Pressure Deficit (kPa)`, `hainesIndex: number; // 2..6 atmospheric stability index`, `precipitationMmPerHr: number;`

### export interface `FirmsHotspot` (`L200–L217`)
- **Comment**: Real satellite thermal-anomaly detection (NASA FIRMS VIIRS/MODIS NRT or archive).
- **Body (16 lines)**: `detectionId: string;`, `sensor: "VIIRS_SNPP" \| "VIIRS_NOAA20" \| "MODIS";`, `row: number;`, `col: number;`, `lat: number;`, `lon: number;`, `brightTi4K: number;`, `brightTi5K: number;`, `frpMw: number;`, `scanM: number;`, `trackM: number;`, `confidence: "nominal" \| "high" \| "low";`, `daynight: "D" \| "N";`, `acqDate: string;`, `acqTimeUtc: string;`, `provenance: "FIRMS_NRT" \| "FIRMS_ARCHIVE";`

### export interface `LayerProvenance` (`L219–L232`)
- **Body (12 lines)**: `layerName: string;`, `source: string;`, `sourceClass: "UPLOADED" \| "LIVE_INGESTED" \| "DERIVED";`, `sourceTime: string;`, `method: string;`, `units: string;`, `missingCount: number;`, `invalidCount: number;`, `minVal: number;`, `maxVal: number;`, `confidence: number;`, `checksum: string;`

### export type `ReadinessStatus` (`L234–L234`)
```ts
export type ReadinessStatus = "READY" | "DEGRADED" | "BLOCKED";
```

### export interface `DatasetReadinessReport` (`L236–L247`)
- **Body (10 lines)**: `status: ReadinessStatus;`, `checkedAt: string;`, `mandatoryLayersPresent: boolean;`, `spatialIntegrityValid: boolean;`, `temporalIntegrityValid: boolean;`, `offlineReady: boolean;`, `missingLayers: string[];`, `warnings: string[];`, `blockers: string[];`, `layerStats: LayerProvenance[];`

### export interface `Wgs84Bounds` (`L249–L254`)
- **Body (4 lines)**: `north: number;`, `south: number;`, `west: number;`, `east: number;`

### export interface `DatasetVersion` (`L256–L283`)
- **Body (26 lines)**: `datasetVersionId: string;`, `name: string;`, `description: string;`, `sourceClass: "UPLOADED" \| "LIVE_INGESTED";`, `wgs84Bounds?: Wgs84Bounds;`, `provenanceSources?: string[];`, `createdAt: string;`, `gridSpec: GridSpec;`, `readiness: DatasetReadinessReport;`, `elevation: number[]; // length 4096 (meters)`, `slopeDeg: number[]; // length 4096 (degrees 0..90)`, `aspectDeg: number[]; // length 4096 (degrees 0..360, North=0`, `vegetation: VegetationClass[]; // length 4096`, `fuelLoad: number[]; // length 4096 (kg/m2)`, `fuelMoisture: number[]; // length 4096 (fraction 0..1)`, `roads: number[]; // length 4096 (0 or 1)`, `roadClass?: number[]; // length 4096 (0=none, 1=trail, 2=gra`, `waterSources: number[]; // length 4096 (0 or 1)`

### export interface `CellStatic` (`L285–L298`)
- **Body (12 lines)**: `cellId: string;`, `row: number;`, `col: number;`, `elevationM: number;`, `slopeDeg: number;`, `aspectDeg: number;`, `vegetationClass: VegetationClass;`, `fuelModelName: string;`, `fuelLoad: number;`, `burnable: boolean;`, `isRoad: boolean;`, `isWaterSource: boolean;`

### export interface `CellDynamic` (`L300–L311`)
- **Body (10 lines)**: `fireState: FireState;`, `ignitionTimeMin: number \| null;`, `fireIntensity: number; // kW/m approximate fireline intensit`, `remainingFuel: number; // kg/m2 (>= 0)`, `fuelMoisture: number; // fraction 0..1`, `predictedArrivalTimeMin: number \| null;`, `suppressionEffect: number; // 0..1`, `ignitionRisk: number; // 0..1 deterministic risk score`, `uncertainty: number; // 0..1`, `qualityFlags: string[];`

### export type `DispatchStrategyId` (`L313–L317`)
```ts
export type DispatchStrategyId =
  | "NO_INTERVENTION"
  | "GREEDY_NEAREST"
  | "PRIORITY_WEIGHTED_L2"
  | "OPTIMISED_L3";
```

### export interface `ObjectiveWeights` (`L319–L325`)
- **Body (5 lines)**: `wA: number; // Burned area weight`, `wT: number; // Containment time weight`, `wR: number; // Resource consumed weight`, `wD: number; // Total travel distance weight`, `wV: number; // Asset exposure weight`

### export interface `WeatherProfile` (`L327–L334`)
- **Body (6 lines)**: `windSpeedMps: number; // m/s`, `windFromDeg: number; // meteorological bearing wind blows FR`, `temperatureC: number;`, `relativeHumidityPct: number;`, `precipitationMmPerHr: number;`, `windShiftPerHourDeg: number;`

### export interface `UnitConfig` (`L336–L351`)
- **Body (14 lines)**: `unitId: string;`, `callsign: string;`, `startRow: number;`, `startCol: number;`, `movementSpeedMPerMin: number;`, `movementProfile: MovementProfile;`, `operationalCapacity: number;`, `suppressionRate: number;`, `cooldownMin: number;`, `nwcgType?: string;`, `crewSize?: number;`, `tankCapacityL?: number;`, `hoseLengthM?: number;`, `homeStation?: string;`

### export interface `ScenarioConfig` (`L353–L369`)
- **Body (15 lines)**: `scenarioId: string;`, `name: string;`, `datasetVersionId: string;`, `ignitionCells: GridCoord[];`, `durationMinutes: number; // multiple of 10`, `timestepMinutes: number; // fixed 10`, `weather: WeatherProfile;`, `fuelMoistureMultiplier: number;`, `units: UnitConfig[];`, `strategyId: DispatchStrategyId;`, `reserveUnitCount: number;`, `objectiveWeights: ObjectiveWeights;`, `randomSeed: number;`, `createdAt: string;`, `configHash: string;`

### export interface `FireUnit` (`L371–L396`)
- **Body (24 lines)**: `unitId: string;`, `callsign: string;`, `position: GridCoord;`, `movementSpeedMPerMin: number;`, `movementProfile: MovementProfile;`, `operationalCapacity: number;`, `remainingCapacity: number;`, `suppressionRate: number;`, `cooldownPolicyMin: number;`, `currentAssignmentId: string \| null;`, `targetCoord: GridCoord \| null;`, `route: GridCoord[];`, `routeIndex: number;`, `state: UnitState;`, `cooldownRemainingMin: number;`, `totalTravelM: number;`, `activeMinutes: number;`, `cellsSuppressed: number;`

### export interface `UnitStateTransition` (`L398–L408`)
- **Body (9 lines)**: `tick: number;`, `simulatedMinutes: number;`, `unitId: string;`, `previousState: UnitState;`, `newState: UnitState;`, `position: GridCoord;`, `remainingCapacity: number;`, `assignmentId: string \| null;`, `reason: string;`

### export interface `AssignmentRecord` (`L410–L422`)
- **Body (11 lines)**: `assignmentId: string;`, `tick: number;`, `simulatedMinutes: number;`, `unitId: string;`, `target: GridCoord;`, `urgencyScore: number;`, `estimatedArrivalMin: number;`, `routeDistanceM: number;`, `costMatrixScore: number;`, `strategyId: DispatchStrategyId;`, `reason: string;`

### export interface `SpottingEvent` (`L424–L432`)
- **Body (7 lines)**: `tick: number;`, `simulatedMinutes: number;`, `from: GridCoord;`, `to: GridCoord;`, `distanceM: number;`, `flameLengthM: number;`, `windToDeg: number;`

### export interface `TickSnapshotSummary` (`L434–L465`)
- **Body (30 lines)**: `tick: number;`, `simulatedMinutes: number;`, `unburnedCells: number;`, `ignitedCells: number;`, `burningCells: number;`, `burnedCells: number;`, `suppressedCells: number;`, `burnedHectares: number;`, `activeFireFrontCells: number;`, `peakIntensityKwM: number;`, `avgIntensityKwM: number;`, `totalFuelConsumedKgM2: number;`, `resourceConsumed: number;`, `totalTravelM: number;`, `activeUnits: number;`, `availableUnits: number;`, `windSpeedMps: number;`, `windFromDeg: number;`

### export interface `TickSnapshot` (`L467–L483`)
- **Body (15 lines)**: `tick: number;`, `simulatedMinutes: number;`, `fireStates: number[]; // length 4096 (0=UNBURNED,1=IGNITED,2`, `intensities: number[]; // length 4096 (rounded ints for comp`, `remainingFuel: number[]; // length 4096 (rounded 2dp)`, `suppressionEffect: number[]; // length 4096 (0..100 int perc`, `arrivalTimeMin: (number \| null)[]; // length 4096`, `units: FireUnit[];`, `summary: TickSnapshotSummary;`, `crownState?: number[]; // length 4096 (0=none,1=surface,2=to`, `smolderHeat?: number[]; // length 4096 (0..100 int percent r`, `retardantLevel?: number[]; // length 4096 (0..100 int percen`, `flameLengthM?: number[]; // length 4096 (rounded 1dp Byram f`, `spottingEvents?: SpottingEvent[]; // active recent ember spo`

### export interface `RunMetrics` (`L485–L509`)
- **Body (23 lines)**: `runId: string;`, `scenarioId: string;`, `strategyId: DispatchStrategyId;`, `datasetVersionId: string;`, `engineVersion: string;`, `randomSeed: number;`, `configHash: string;`, `finalTick: number;`, `simulatedMinutes: number;`, `burnedCells: number;`, `burnedHectares: number;`, `activeBurningAtEnd: number;`, `peakBurningCells: number;`, `peakIntensityKwM: number;`, `contained: boolean;`, `containmentTimeMin: number \| null;`, `totalResourceConsumed: number;`, `totalTravelDistanceM: number;`

### export type `RunStatus` (`L511–L517`)
```ts
export type RunStatus =
  | "QUEUED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"
```

### export interface `SimulationRun` (`L519–L544`)
- **Body (24 lines)**: `runId: string;`, `missionId: string \| null;`, `scenarioId: string;`, `scenarioName: string;`, `datasetVersionId: string;`, `strategyId: DispatchStrategyId;`, `engineVersion: string;`, `randomSeed: number;`, `configHash: string;`, `status: RunStatus;`, `currentTick: number;`, `totalTicks: number;`, `startedAt: string;`, `updatedAt: string;`, `completedAt: string \| null;`, `failureReason: string \| null;`, `scenario: ScenarioConfig;`, `metrics: RunMetrics \| null;`

### export interface `ScenarioComparisonResult` (`L546–L559`)
- **Body (12 lines)**: `comparisonId: string;`, `createdAt: string;`, `datasetVersionId: string;`, `baseScenarioId: string;`, `randomSeed: number;`, `engineVersion: string;`, `runs: RunMetrics[];`, `baselineBurnedHa: number;`, `basicBurnReductionPct: number \| null;`, `optimisedBurnReductionPct: number \| null;`, `optimisedVsBasicReductionPct: number \| null;`, `methodologyNote: string;`

### export interface `DomainEvent` (`L561–L596`)
- **Body (34 lines)**: `eventId: string;`, `eventType:`, `\| "dataset.validation.completed"`, `\| "simulation.run.started"`, `\| "simulation.step.completed"`, `\| "fire.region.risk_changed"`, `\| "unit.assignment.changed"`, `\| "unit.state.changed"`, `\| "simulation.run.paused"`, `\| "simulation.run.resumed"`, `\| "simulation.run.completed"`, `\| "simulation.run.cancelled"`, `\| "simulation.run.failed"`, `\| "scenario.comparison.completed"`, `\| "adaption.job.updated"`, `\| "provider.health.changed"`, `\| "trigger.alert.fired"`, `\| "mission.checkpoint.created"`

### export interface `MissionRecord` (`L598–L627`)
- **Body (28 lines)**: `missionId: string;`, `title: string;`, `intent: string;`, `state:`, `\| "PROPOSED"`, `\| "VALIDATING"`, `\| "READY"`, `\| "RUNNING"`, `\| "PAUSE_REQUESTED"`, `\| "PAUSED"`, `\| "RESUMING"`, `\| "CANCEL_REQUESTED"`, `\| "CANCELLED"`, `\| "COMPLETED"`, `\| "FAILED"`, `\| "REJECTED";`, `runId: string \| null;`, `actor: string;`

### export interface `AgentTaskRecord` (`L629–L645`)
- **Body (15 lines)**: `taskId: string;`, `role:`, `\| "Data Intelligence Worker"`, `\| "Fire Behaviour Analyst"`, `\| "Tactical Planning Worker"`, `\| "Resource Intelligence Worker"`, `\| "Evaluation Worker";`, `status: "COMPLETED" \| "RUNNING" \| "QUEUED" \| "DEGRADED";`, `providerId: string;`, `modelId: string;`, `latencyMs: number;`, `estimatedCostUsd: number;`, `summary: string;`, `evidenceRefs: string[];`, `createdAt: string;`

### export interface `ProviderDescriptor` (`L647–L666`)
- **Body (18 lines)**: `providerId: string;`, `name: string;`, `role: string;`, `capabilities: string[];`, `modalitiesIn: string[];`, `modalitiesOut: string[];`, `configured: boolean;`, `envVarName: string;`, `health: "HEALTHY" \| "AWAITING_CREDENTIALS" \| "DEGRADED" \|`, `defaultModel: string;`, `contextLimit: number \| null;`, `qualityScore: number;`, `latencyScore: number;`, `costScore: number;`, `reliabilityScore: number;`, `regionFitScore: number;`, `region: string;`, `notes: string;`

### export interface `FirelineAnalystExample` (`L668–L688`)
- **Body (19 lines)**: `exampleId: string;`, `schemaVersion: "1.0";`, `taskType:`, `\| "RISK_EXPLANATION"`, `\| "SPREAD_EXPLANATION"`, `\| "DATA_QUALITY_REVIEW"`, `\| "TACTICAL_EXPLANATION"`, `\| "SCENARIO_COMPARISON";`, `prompt: string;`, `contextJson: Record<string, unknown>;`, `expectedCompletion: Record<string, unknown>;`, `evidenceRefs: string[];`, `scenarioId: string;`, `datasetVersionId: string;`, `simulatorVersion: string;`, `sourceClass: "OBSERVED" \| "SIMULATED" \| "SYNTHETIC" \| "HU`, `labelMethod: string;`, `validationStatus: "APPROVED" \| "PENDING" \| "REJECTED";`

### export interface `AuditLogEntry` (`L690–L700`)
- **Body (9 lines)**: `auditId: string;`, `at: string;`, `actor: string;`, `role: string;`, `tier: "SUGGEST" \| "PREPARE" \| "EXECUTE";`, `action: string;`, `target: string;`, `outcome: "ALLOWED" \| "DENIED" \| "COMPLETED" \| "FAILED";`, `detail: string;`

### export type `SimulationSessionStatus` (`L704–L704`)
- **Comment**: ---- Mission 01: The Wind Shift (12th-Hour Challenge) Contracts ----
```ts
export type SimulationSessionStatus = "RUNNING" | "PAUSED" | "COMPLETED";
```

### export type `MissionPhase` (`L706–L713`)
```ts
export type MissionPhase =
  | "INITIALIZED"
  | "PRE_DISRUPTION"
  | "CHECKPOINT_READY"
  | "DISRUPTED"
  | "REPLANNING"
```

### export interface `RuntimeEnvironmentSample` (`L715–L725`)
- **Body (9 lines)**: `tick: number;`, `simulatedMinutes: number;`, `windSpeedMps: number;`, `windFromDeg: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `precipitationMmPerHr: number;`, `source: "INITIAL_SCENARIO" \| "DISRUPTION_OVERRIDE" \| "OPER`, `note: string;`

### export interface `RuntimeEnvironmentState` (`L727–L740`)
- **Body (12 lines)**: `windSpeedMps: number;`, `windFromDeg: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `precipitationMmPerHr: number;`, `windShiftPerHourDeg: number;`, `overrideActive: boolean;`, `updatedAtTick: number;`, `updatedAtMin: number;`, `previousWindSpeedMps: number \| null;`, `previousWindFromDeg: number \| null;`, `history: RuntimeEnvironmentSample[];`

### export interface `WindShiftDisruptionConfig` (`L742–L750`)
- **Body (7 lines)**: `eventAtMinute: number;`, `wind: {`, `directionDeltaDeg: number;`, `speedMultiplier: number;`, `};`, `failedUnitId: string;`, `secondaryIgnition: GridCoord;`

### export type `MissionInterventionKind` (`L752–L757`)
```ts
export type MissionInterventionKind =
  | "WIND_REVERSAL"
  | "WIND_SPEED_SPIKE"
  | "UNIT_FAILURE"
  | "SECONDARY_IGNITION"
  | "AUTONOMOUS_REPLAN";
```

### export interface `MissionIntervention` (`L759–L768`)
- **Body (8 lines)**: `interventionId: string;`, `kind: MissionInterventionKind;`, `tick: number;`, `simulatedMinutes: number;`, `appliedAt: string;`, `detail: string;`, `before: Record<string, unknown>;`, `after: Record<string, unknown>;`

### export interface `MissionCheckpointMeta` (`L770–L786`)
- **Body (15 lines)**: `checkpointId: string;`, `missionId: string;`, `runId: string;`, `tick: number;`, `simulatedMinutes: number;`, `stateHash: string;`, `rngState: number;`, `environment: RuntimeEnvironmentState;`, `capturedAt: string;`, `burnedHectares: number;`, `burnedCellCount: number;`, `totalResourceConsumed: number;`, `totalTravelM: number;`, `unitCount: number;`, `activeUnitCount: number;`

### export interface `FireFrontCluster` (`L788–L803`)
- **Body (14 lines)**: `frontId: string;`, `label: string;`, `cellCount: number;`, `activeFrontCells: number;`, `centroid: GridCoord;`, `peakIntensityKwM: number;`, `avgIntensityKwM: number;`, `spreadPotentialScore: number;`, `assetExposureScore: number;`, `priorityScore: number;`, `assignedUnitIds: string[];`, `requiredUnits: number;`, `deficitUnits: number;`, `cells: GridCoord[];`

### export interface `ResourceDeficitReport` (`L805–L815`)
- **Body (9 lines)**: `totalSurvivingUnits: number;`, `eligibleUnitsNow: number;`, `failedUnits: number;`, `cooldownUnits: number;`, `suppressingUnits: number;`, `totalRemainingCapacity: number;`, `unmetFrontDemandUnits: number;`, `uncoveredFrontIds: string[];`, `summary: string;`

### export interface `ReplanDecisionRecord` (`L817–L834`)
- **Body (16 lines)**: `replanId: string;`, `missionId: string;`, `runId: string;`, `tick: number;`, `simulatedMinutes: number;`, `previousStrategy: DispatchStrategyId;`, `strategySelected: DispatchStrategyId \| "MULTI_FRONT_ADAPTIV`, `objectiveScoreJ: number;`, `replanningTimeMs: number;`, `fronts: Array<Omit<FireFrontCluster, "cells">>;`, `assignmentsCreated: AssignmentRecord[];`, `reassignedUnitIds: string[];`, `skippedUnitIds: Array<{ unitId: string; reason: string }>;`, `resourceDeficits: ResourceDeficitReport;`, `rationale: string;`, `createdAt: string;`

### export interface `InvariantAuditResult` (`L836–L846`)
- **Body (9 lines)**: `passed: boolean;`, `burnedRestoredViolations: number;`, `capacityRestoreViolations: number;`, `resourceIncreaseViolations: number;`, `failedUnitReuseViolations: number;`, `unitCountIncreaseViolations: number;`, `teleportViolations: number;`, `cooldownBypassViolations: number;`, `details: string[];`

### export interface `WindShiftEvaluationMetrics` (`L848–L873`)
- **Body (24 lines)**: `runId: string;`, `policyLabel: "ORIGINAL_STATIC" \| "DYNAMIC_ADAPTED" \| "LIVE`, `checkpointTick: number;`, `checkpointMinutes: number;`, `finalTick: number;`, `finalSimulatedMinutes: number;`, `checkpointBurnedHectares: number;`, `finalBurnedHectares: number;`, `additionalBurnedHectares: number;`, `additionalBurnedFromCheckpointPct: number;`, `replanningLatencyMs: number;`, `replanCount: number;`, `resourceConsumptionDelta: number;`, `totalResourceConsumed: number;`, `totalAdditionalTravelM: number;`, `totalTravelM: number;`, `unitUtilisationPct: number;`, `containedAfterDisruption: boolean;`

### export interface `WindShiftBranchSummary` (`L875–L886`)
- **Body (10 lines)**: `branchId: "ORIGINAL_STATIC" \| "DYNAMIC_ADAPTED";`, `label: string;`, `strategyUsed: string;`, `initialBranchHash: string;`, `initialRngState: number;`, `disruptionHash: string;`, `metrics: WindShiftEvaluationMetrics;`, `summaries: TickSnapshotSummary[];`, `replanHistory: ReplanDecisionRecord[];`, `finalSnapshot: TickSnapshot;`

### export interface `WindShiftComparisonResult` (`L888–L907`)
- **Body (18 lines)**: `comparisonId: string;`, `missionId: string;`, `checkpointId: string;`, `checkpointTick: number;`, `checkpointMinutes: number;`, `checkpointHash: string;`, `checkpointRngState: number;`, `disruption: WindShiftDisruptionConfig;`, `baselineBranch: WindShiftBranchSummary;`, `adaptiveBranch: WindShiftBranchSummary;`, `deltaBurnedHaSaved: number;`, `deltaBurnedPct: number \| null;`, `deltaTravelM: number;`, `deltaResourceConsumed: number;`, `deltaObjectiveJ: number;`, `fairnessVerified: boolean;`, `methodologyNote: string;`, `createdAt: string;`

### export interface `WindShiftMissionState` (`L909–L943`)
- **Body (33 lines)**: `missionId: string;`, `runId: string;`, `title: string;`, `phase: MissionPhase;`, `status: SimulationSessionStatus;`, `currentTick: number;`, `totalTicks: number;`, `currentSimulatedMinutes: number;`, `disruptionAtTick: number;`, `disruptionAtMinute: number;`, `disruptionApplied: boolean;`, `disruptionConfig: WindShiftDisruptionConfig;`, `appliedSecondaryIgnition: GridCoord \| null;`, `failedUnitId: string \| null;`, `runtimeEnvironment: RuntimeEnvironmentState;`, `immutableScenarioWeather: WeatherProfile;`, `checkpoint: MissionCheckpointMeta \| null;`, `interventionHistory: MissionIntervention[];`

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Canonical FIRELINE & ALEX data contracts.
   2 | // Spatial specification enforces exact 64x64 grid at 100 m resolution (1 ha/cell, 40.96 km²).
   3 | 
   4 | export const GRID_WIDTH = 64;
   5 | export const GRID_HEIGHT = 64;
   6 | export const TOTAL_CELLS = GRID_WIDTH * GRID_HEIGHT; // 4,096
   7 | export const CELL_SIZE_M = 100;
   8 | export const CELL_AREA_HA = 1;
   9 | export const DIAGONAL_DIST_M = Math.SQRT2 * CELL_SIZE_M; // ~141.421356 m
  10 | export const TICK_MINUTES = 10;
  11 | export const ENGINE_VERSION = "fireline-physics-1.0.0";
  12 | export const PHYSICS_MODEL_VERSION = "rothermel-vanwagner-albini-2.0";
  13 | 
  14 | export enum FireState {
  15 |   UNBURNED = "UNBURNED",
  16 |   IGNITED = "IGNITED",
  17 |   BURNING = "BURNING",
  18 |   BURNED = "BURNED",
  19 |   NON_BURNABLE = "NON_BURNABLE",
  20 | }
  21 | 
  22 | export enum UnitState {
  23 |   IDLE = "IDLE",
  24 |   ASSIGNED = "ASSIGNED",
  25 |   MOVING = "MOVING",
  26 |   SUPPRESSING = "SUPPRESSING",
  27 |   COOLDOWN = "COOLDOWN",
  28 |   UNAVAILABLE = "UNAVAILABLE",
  29 | }
  30 | 
  31 | export enum MovementProfile {
  32 |   ROAD = "ROAD",
  33 |   TERRAIN = "TERRAIN",
  34 |   OFFROAD = "OFFROAD",
  35 |   AERIAL = "AERIAL",
  36 | }
  37 | 
  38 | export enum VegetationClass {
  39 |   WATER = 0,
  40 |   ROCK_BARREN = 1,
  41 |   URBAN_SETTLEMENT = 2,
  42 |   SHORT_GRASS = 3,
  43 |   SHRUBLAND = 4,
  44 |   OPEN_WOODLAND = 5,
  45 |   DENSE_FOREST = 6,
  46 |   DRY_CHAPARRAL = 7,
  47 | }
  48 | 
  49 | export interface FuelModelParams {
  50 |   id: VegetationClass;
  51 |   name: string;
  52 |   burnable: boolean;
  53 |   baseRosMPerMin: number; // Base spread rate in still flat dry conditions (m/min)
  54 |   fuelLoadKgPerM2: number;
  55 |   extinctionMoisture: number; // Fraction (0..1)
  56 |   heatContentKjPerKg: number;
  57 |   colorHex: string;
  58 | }
  59 | 
  60 | export const FUEL_MODELS: Record<VegetationClass, FuelModelParams> = {
  61 |   [VegetationClass.WATER]: {
  62 |     id: VegetationClass.WATER,
  63 |     name: "Water / Reservoir",
  64 |     burnable: false,
  65 |     baseRosMPerMin: 0,
  66 |     fuelLoadKgPerM2: 0,
  67 |     extinctionMoisture: 0,
  68 |     heatContentKjPerKg: 0,
  69 |     colorHex: "#1d4ed8",
  70 |   },
  71 |   [VegetationClass.ROCK_BARREN]: {
  72 |     id: VegetationClass.ROCK_BARREN,
  73 |     name: "Exposed Rock / Scree",
  74 |     burnable: false,
  75 |     baseRosMPerMin: 0,
  76 |     fuelLoadKgPerM2: 0,
  77 |     extinctionMoisture: 0,
  78 |     heatContentKjPerKg: 0,
  79 |     colorHex: "#64748b",
  80 |   },
  81 |   [VegetationClass.URBAN_SETTLEMENT]: {
  82 |     id: VegetationClass.URBAN_SETTLEMENT,
  83 |     name: "Settlement / Built Asset",
  84 |     burnable: false,
  85 |     baseRosMPerMin: 0,
  86 |     fuelLoadKgPerM2: 0.2,
  87 |     extinctionMoisture: 0.1,
  88 |     heatContentKjPerKg: 1000,
  89 |     colorHex: "#94a3b8",
  90 |   },
  91 |   [VegetationClass.SHORT_GRASS]: {
  92 |     id: VegetationClass.SHORT_GRASS,
  93 |     name: "Montane Short Grass",
  94 |     burnable: true,
  95 |     baseRosMPerMin: 7.4,
  96 |     fuelLoadKgPerM2: 0.45,
  97 |     extinctionMoisture: 0.24,
  98 |     heatContentKjPerKg: 18600,
  99 |     colorHex: "#84a34a",
 100 |   },
 101 |   [VegetationClass.SHRUBLAND]: {
 102 |     id: VegetationClass.SHRUBLAND,
 103 |     name: "Scrub / Shrubland",
 104 |     burnable: true,
 105 |     baseRosMPerMin: 6.2,
 106 |     fuelLoadKgPerM2: 1.35,
 107 |     extinctionMoisture: 0.30,
 108 |     heatContentKjPerKg: 19200,
 109 |     colorHex: "#5d7c3e",
 110 |   },
 111 |   [VegetationClass.OPEN_WOODLAND]: {
 112 |     id: VegetationClass.OPEN_WOODLAND,
 113 |     name: "Open Woodland / Shola",
 114 |     burnable: true,
 115 |     baseRosMPerMin: 4.8,
 116 |     fuelLoadKgPerM2: 2.2,
 117 |     extinctionMoisture: 0.34,
 118 |     heatContentKjPerKg: 19800,
 119 |     colorHex: "#3a6642",
 120 |   },
 121 |   [VegetationClass.DENSE_FOREST]: {
 122 |     id: VegetationClass.DENSE_FOREST,
 123 |     name: "Dense Conifer / Eucalyptus",
 124 |     burnable: true,
 125 |     baseRosMPerMin: 5.5,
 126 |     fuelLoadKgPerM2: 3.1,
 127 |     extinctionMoisture: 0.36,
 128 |     heatContentKjPerKg: 21400,
 129 |     colorHex: "#244933",
 130 |   },
 131 |   [VegetationClass.DRY_CHAPARRAL]: {
 132 |     id: VegetationClass.DRY_CHAPARRAL,
 133 |     name: "Dry Slope Chaparral",
 134 |     burnable: true,
 135 |     baseRosMPerMin: 8.6,
 136 |     fuelLoadKgPerM2: 1.9,
 137 |     extinctionMoisture: 0.26,
 138 |     heatContentKjPerKg: 20500,
 139 |     colorHex: "#8e7d3c",
 140 |   },
 141 | };
 142 | 
 143 | export interface GridCoord {
 144 |   row: number;
 145 |   col: number;
 146 | }
 147 | 
 148 | export interface GridSpec {
 149 |   gridSpecId: string;
 150 |   width: number;
 151 |   height: number;
 152 |   cellSizeM: number;
 153 |   crs: string;
 154 |   transform: [number, number, number, number, number, number]; // affine [originX, pxW, rotX, originY, rotY, pxH]
 155 |   bounds: [number, number, number, number]; // [xmin, ymin, xmax, ymax]
 156 |   noDataValue: number;
 157 |   alignmentPolicy: string;
 158 |   gridHash: string;
 159 | }
 160 | 
 161 | export interface AssetPoint {
 162 |   assetId: string;
 163 |   name: string;
 164 |   type: "SETTLEMENT" | "INFRASTRUCTURE" | "ECOLOGICAL" | "WATER_SOURCE";
 165 |   row: number;
 166 |   col: number;
 167 |   priorityWeight: number;
 168 |   populationAtRisk?: number;
 169 |   evacuationTimeMin?: number;
 170 |   accessRoadClass?: "PAVED_HIGHWAY" | "FOREST_GRAVEL" | "TRAIL" | "HELIPAD";
 171 |   structuresCount?: number;
 172 |   notes?: string;
 173 | }
 174 | 
 175 | export interface WaterStagingPoint {
 176 |   pointId: string;
 177 |   name: string;
 178 |   kind: "RESERVOIR" | "ELEVATED_TANK" | "HYDRANT_MANIFOLD" | "CREEK_DRAFT" | "HELISPORT_DIP";
 179 |   row: number;
 180 |   col: number;
 181 |   capacityLiters: number;
 182 |   flowRateLpm: number;
 183 |   elevationM: number;
 184 | }
 185 | 
 186 | export interface WeatherObservation {
 187 |   tick: number;
 188 |   simulatedMinutes: number;
 189 |   windSpeedMps: number;
 190 |   windGustMps: number;
 191 |   windFromDeg: number;
 192 |   temperatureC: number;
 193 |   relativeHumidityPct: number;
 194 |   vpdKpa: number; // Vapor Pressure Deficit (kPa)
 195 |   hainesIndex: number; // 2..6 atmospheric stability index
 196 |   precipitationMmPerHr: number;
 197 | }
 198 | 
 199 | // Real satellite thermal-anomaly detection (NASA FIRMS VIIRS/MODIS NRT or archive).
 200 | export interface FirmsHotspot {
 201 |   detectionId: string;
 202 |   sensor: "VIIRS_SNPP" | "VIIRS_NOAA20" | "MODIS";
 203 |   row: number;
 204 |   col: number;
 205 |   lat: number;
 206 |   lon: number;
 207 |   brightTi4K: number;
 208 |   brightTi5K: number;
 209 |   frpMw: number;
 210 |   scanM: number;
 211 |   trackM: number;
 212 |   confidence: "nominal" | "high" | "low";
 213 |   daynight: "D" | "N";
 214 |   acqDate: string;
 215 |   acqTimeUtc: string;
 216 |   provenance: "FIRMS_NRT" | "FIRMS_ARCHIVE";
 217 | }
 218 | 
 219 | export interface LayerProvenance {
 220 |   layerName: string;
 221 |   source: string;
 222 |   sourceClass: "UPLOADED" | "LIVE_INGESTED" | "DERIVED";
 223 |   sourceTime: string;
 224 |   method: string;
 225 |   units: string;
 226 |   missingCount: number;
 227 |   invalidCount: number;
 228 |   minVal: number;
 229 |   maxVal: number;
 230 |   confidence: number;
 231 |   checksum: string;
 232 | }
 233 | 
 234 | export type ReadinessStatus = "READY" | "DEGRADED" | "BLOCKED";
 235 | 
 236 | export interface DatasetReadinessReport {
 237 |   status: ReadinessStatus;
 238 |   checkedAt: string;
 239 |   mandatoryLayersPresent: boolean;
 240 |   spatialIntegrityValid: boolean;
 241 |   temporalIntegrityValid: boolean;
 242 |   offlineReady: boolean;
 243 |   missingLayers: string[];
 244 |   warnings: string[];
 245 |   blockers: string[];
 246 |   layerStats: LayerProvenance[];
 247 | }
 248 | 
 249 | export interface Wgs84Bounds {
 250 |   north: number;
 251 |   south: number;
 252 |   west: number;
 253 |   east: number;
 254 | }
 255 | 
 256 | export interface DatasetVersion {
 257 |   datasetVersionId: string;
 258 |   name: string;
 259 |   description: string;
 260 |   sourceClass: "UPLOADED" | "LIVE_INGESTED";
 261 |   wgs84Bounds?: Wgs84Bounds;
 262 |   provenanceSources?: string[];
 263 |   createdAt: string;
 264 |   gridSpec: GridSpec;
 265 |   readiness: DatasetReadinessReport;
 266 |   elevation: number[]; // length 4096 (meters)
 267 |   slopeDeg: number[]; // length 4096 (degrees 0..90)
 268 |   aspectDeg: number[]; // length 4096 (degrees 0..360, North=0 clockwise)
 269 |   vegetation: VegetationClass[]; // length 4096
 270 |   fuelLoad: number[]; // length 4096 (kg/m2)
 271 |   fuelMoisture: number[]; // length 4096 (fraction 0..1)
 272 |   roads: number[]; // length 4096 (0 or 1)
 273 |   roadClass?: number[]; // length 4096 (0=none, 1=trail, 2=gravel, 3=paved highway)
 274 |   waterSources: number[]; // length 4096 (0 or 1)
 275 |   burnableMask: number[]; // length 4096 (0 or 1)
 276 |   canopyCoverPct?: number[]; // length 4096 (0..100%)
 277 |   deadFuelMoisture1h?: number[]; // length 4096 (fraction 0..1)
 278 |   soilMoisturePct?: number[]; // length 4096 (0..100%)
 279 |   assets: AssetPoint[];
 280 |   waterStagingPoints?: WaterStagingPoint[];
 281 |   weatherSeries?: WeatherObservation[];
 282 |   firmsDetections?: FirmsHotspot[];
 283 | }
 284 | 
 285 | export interface CellStatic {
 286 |   cellId: string;
 287 |   row: number;
 288 |   col: number;
 289 |   elevationM: number;
 290 |   slopeDeg: number;
 291 |   aspectDeg: number;
 292 |   vegetationClass: VegetationClass;
 293 |   fuelModelName: string;
 294 |   fuelLoad: number;
 295 |   burnable: boolean;
 296 |   isRoad: boolean;
 297 |   isWaterSource: boolean;
 298 | }
 299 | 
 300 | export interface CellDynamic {
 301 |   fireState: FireState;
 302 |   ignitionTimeMin: number | null;
 303 |   fireIntensity: number; // kW/m approximate fireline intensity
 304 |   remainingFuel: number; // kg/m2 (>= 0)
 305 |   fuelMoisture: number; // fraction 0..1
 306 |   predictedArrivalTimeMin: number | null;
 307 |   suppressionEffect: number; // 0..1
 308 |   ignitionRisk: number; // 0..1 deterministic risk score
 309 |   uncertainty: number; // 0..1
 310 |   qualityFlags: string[];
 311 | }
 312 | 
 313 | export type DispatchStrategyId =
 314 |   | "NO_INTERVENTION"
 315 |   | "GREEDY_NEAREST"
 316 |   | "PRIORITY_WEIGHTED_L2"
 317 |   | "OPTIMISED_L3";
 318 | 
 319 | export interface ObjectiveWeights {
 320 |   wA: number; // Burned area weight
 321 |   wT: number; // Containment time weight
 322 |   wR: number; // Resource consumed weight
 323 |   wD: number; // Total travel distance weight
 324 |   wV: number; // Asset exposure weight
 325 | }
 326 | 
 327 | export interface WeatherProfile {
 328 |   windSpeedMps: number; // m/s
 329 |   windFromDeg: number; // meteorological bearing wind blows FROM (0=N, 90=E, 180=S, 270=W)
 330 |   temperatureC: number;
 331 |   relativeHumidityPct: number;
 332 |   precipitationMmPerHr: number;
 333 |   windShiftPerHourDeg: number;
 334 | }
 335 | 
 336 | export interface UnitConfig {
 337 |   unitId: string;
 338 |   callsign: string;
 339 |   startRow: number;
 340 |   startCol: number;
 341 |   movementSpeedMPerMin: number;
 342 |   movementProfile: MovementProfile;
 343 |   operationalCapacity: number;
 344 |   suppressionRate: number;
 345 |   cooldownMin: number;
 346 |   nwcgType?: string;
 347 |   crewSize?: number;
 348 |   tankCapacityL?: number;
 349 |   hoseLengthM?: number;
 350 |   homeStation?: string;
 351 | }
 352 | 
 353 | export interface ScenarioConfig {
 354 |   scenarioId: string;
 355 |   name: string;
 356 |   datasetVersionId: string;
 357 |   ignitionCells: GridCoord[];
 358 |   durationMinutes: number; // multiple of 10
 359 |   timestepMinutes: number; // fixed 10
 360 |   weather: WeatherProfile;
 361 |   fuelMoistureMultiplier: number;
 362 |   units: UnitConfig[];
 363 |   strategyId: DispatchStrategyId;
 364 |   reserveUnitCount: number;
 365 |   objectiveWeights: ObjectiveWeights;
 366 |   randomSeed: number;
 367 |   createdAt: string;
 368 |   configHash: string;
 369 | }
 370 | 
 371 | export interface FireUnit {
 372 |   unitId: string;
 373 |   callsign: string;
 374 |   position: GridCoord;
 375 |   movementSpeedMPerMin: number;
 376 |   movementProfile: MovementProfile;
 377 |   operationalCapacity: number;
 378 |   remainingCapacity: number;
 379 |   suppressionRate: number;
 380 |   cooldownPolicyMin: number;
 381 |   currentAssignmentId: string | null;
 382 |   targetCoord: GridCoord | null;
 383 |   route: GridCoord[];
 384 |   routeIndex: number;
 385 |   state: UnitState;
 386 |   cooldownRemainingMin: number;
 387 |   totalTravelM: number;
 388 |   activeMinutes: number;
 389 |   cellsSuppressed: number;
 390 |   lastStateChangeMin: number;
 391 |   lastReason: string;
 392 |   failed?: boolean;
 393 |   failedAtMin?: number | null;
 394 |   failureReason?: string | null;
 395 |   frontId?: string | null;
 396 | }
 397 | 
 398 | export interface UnitStateTransition {
 399 |   tick: number;
 400 |   simulatedMinutes: number;
 401 |   unitId: string;
 402 |   previousState: UnitState;
 403 |   newState: UnitState;
 404 |   position: GridCoord;
 405 |   remainingCapacity: number;
 406 |   assignmentId: string | null;
 407 |   reason: string;
 408 | }
 409 | 
 410 | export interface AssignmentRecord {
 411 |   assignmentId: string;
 412 |   tick: number;
 413 |   simulatedMinutes: number;
 414 |   unitId: string;
 415 |   target: GridCoord;
 416 |   urgencyScore: number;
 417 |   estimatedArrivalMin: number;
 418 |   routeDistanceM: number;
 419 |   costMatrixScore: number;
 420 |   strategyId: DispatchStrategyId;
 421 |   reason: string;
 422 | }
 423 | 
 424 | export interface SpottingEvent {
 425 |   tick: number;
 426 |   simulatedMinutes: number;
 427 |   from: GridCoord;
 428 |   to: GridCoord;
 429 |   distanceM: number;
 430 |   flameLengthM: number;
 431 |   windToDeg: number;
 432 | }
 433 | 
 434 | export interface TickSnapshotSummary {
 435 |   tick: number;
 436 |   simulatedMinutes: number;
 437 |   unburnedCells: number;
 438 |   ignitedCells: number;
 439 |   burningCells: number;
 440 |   burnedCells: number;
 441 |   suppressedCells: number;
 442 |   burnedHectares: number;
 443 |   activeFireFrontCells: number;
 444 |   peakIntensityKwM: number;
 445 |   avgIntensityKwM: number;
 446 |   totalFuelConsumedKgM2: number;
 447 |   resourceConsumed: number;
 448 |   totalTravelM: number;
 449 |   activeUnits: number;
 450 |   availableUnits: number;
 451 |   windSpeedMps: number;
 452 |   windFromDeg: number;
 453 |   assetExposureScore: number;
 454 |   stateHash: string;
 455 |   // Advanced physics v2.0 telemetry (optional for backward compatibility)
 456 |   crownCells?: number;
 457 |   torchingCells?: number;
 458 |   spotFireCount?: number;
 459 |   maxFlameLengthM?: number;
 460 |   totalFrpMw?: number;
 461 |   vpdKpa?: number;
 462 |   lengthToBreadthRatio?: number;
 463 |   plumeTopM?: number;
 464 |   avgFineFuelMoisturePct?: number;
 465 | }
 466 | 
 467 | export interface TickSnapshot {
 468 |   tick: number;
 469 |   simulatedMinutes: number;
 470 |   fireStates: number[]; // length 4096 (0=UNBURNED,1=IGNITED,2=BURNING,3=BURNED,4=NON_BURNABLE)
 471 |   intensities: number[]; // length 4096 (rounded ints for compact payload)
 472 |   remainingFuel: number[]; // length 4096 (rounded 2dp)
 473 |   suppressionEffect: number[]; // length 4096 (0..100 int percent)
 474 |   arrivalTimeMin: (number | null)[]; // length 4096
 475 |   units: FireUnit[];
 476 |   summary: TickSnapshotSummary;
 477 |   // Optional advanced physics channels (backward-compatible)
 478 |   crownState?: number[]; // length 4096 (0=none,1=surface,2=torching,3=active crown)
 479 |   smolderHeat?: number[]; // length 4096 (0..100 int percent residual ember glow)
 480 |   retardantLevel?: number[]; // length 4096 (0..100 int percent aerial/chemical retardant)
 481 |   flameLengthM?: number[]; // length 4096 (rounded 1dp Byram flame length)
 482 |   spottingEvents?: SpottingEvent[]; // active recent ember spotting trajectories
 483 | }
 484 | 
 485 | export interface RunMetrics {
 486 |   runId: string;
 487 |   scenarioId: string;
 488 |   strategyId: DispatchStrategyId;
 489 |   datasetVersionId: string;
 490 |   engineVersion: string;
 491 |   randomSeed: number;
 492 |   configHash: string;
 493 |   finalTick: number;
 494 |   simulatedMinutes: number;
 495 |   burnedCells: number;
 496 |   burnedHectares: number;
 497 |   activeBurningAtEnd: number;
 498 |   peakBurningCells: number;
 499 |   peakIntensityKwM: number;
 500 |   contained: boolean;
 501 |   containmentTimeMin: number | null;
 502 |   totalResourceConsumed: number;
 503 |   totalTravelDistanceM: number;
 504 |   unitUtilisationPct: number;
 505 |   assetExposureScore: number;
 506 |   objectiveScoreJ: number;
 507 |   wallClockRuntimeMs: number;
 508 |   avgTickMs: number;
 509 | }
 510 | 
 511 | export type RunStatus =
 512 |   | "QUEUED"
 513 |   | "RUNNING"
 514 |   | "PAUSED"
 515 |   | "COMPLETED"
 516 |   | "CANCELLED"
 517 |   | "FAILED";
 518 | 
 519 | export interface SimulationRun {
 520 |   runId: string;
 521 |   missionId: string | null;
 522 |   scenarioId: string;
 523 |   scenarioName: string;
 524 |   datasetVersionId: string;
 525 |   strategyId: DispatchStrategyId;
 526 |   engineVersion: string;
 527 |   randomSeed: number;
 528 |   configHash: string;
 529 |   status: RunStatus;
 530 |   currentTick: number;
 531 |   totalTicks: number;
 532 |   startedAt: string;
 533 |   updatedAt: string;
 534 |   completedAt: string | null;
 535 |   failureReason: string | null;
 536 |   scenario: ScenarioConfig;
 537 |   metrics: RunMetrics | null;
 538 |   summaries: TickSnapshotSummary[];
 539 |   assignments: AssignmentRecord[];
 540 |   unitHistory: UnitStateTransition[];
 541 |   latestSnapshot: TickSnapshot;
 542 |   // Compact checkpoints stored per tick for deterministic replay
 543 |   snapshots: TickSnapshot[];
 544 | }
 545 | 
 546 | export interface ScenarioComparisonResult {
 547 |   comparisonId: string;
 548 |   createdAt: string;
 549 |   datasetVersionId: string;
 550 |   baseScenarioId: string;
 551 |   randomSeed: number;
 552 |   engineVersion: string;
 553 |   runs: RunMetrics[];
 554 |   baselineBurnedHa: number;
 555 |   basicBurnReductionPct: number | null;
 556 |   optimisedBurnReductionPct: number | null;
 557 |   optimisedVsBasicReductionPct: number | null;
 558 |   methodologyNote: string;
 559 | }
 560 | 
 561 | export interface DomainEvent {
 562 |   eventId: string;
 563 |   eventType:
 564 |     | "dataset.validation.completed"
 565 |     | "simulation.run.started"
 566 |     | "simulation.step.completed"
 567 |     | "fire.region.risk_changed"
 568 |     | "unit.assignment.changed"
 569 |     | "unit.state.changed"
 570 |     | "simulation.run.paused"
 571 |     | "simulation.run.resumed"
 572 |     | "simulation.run.completed"
 573 |     | "simulation.run.cancelled"
 574 |     | "simulation.run.failed"
 575 |     | "scenario.comparison.completed"
 576 |     | "adaption.job.updated"
 577 |     | "provider.health.changed"
 578 |     | "trigger.alert.fired"
 579 |     | "mission.checkpoint.created"
 580 |     | "mission.disruption.applied"
 581 |     | "mission.wind.changed"
 582 |     | "mission.ignition.created"
 583 |     | "simulation.replan.completed"
 584 |     | "mission.evaluation.updated";
 585 |   schemaVersion: "1.0";
 586 |   occurredAt: string;
 587 |   sourceService: string;
 588 |   traceId: string;
 589 |   missionId: string | null;
 590 |   scenarioId: string | null;
 591 |   runId: string | null;
 592 |   sequenceNo: number;
 593 |   idempotencyKey: string;
 594 |   payload: Record<string, unknown>;
 595 |   evidenceRefs: string[];
 596 | }
 597 | 
 598 | export interface MissionRecord {
 599 |   missionId: string;
 600 |   title: string;
 601 |   intent: string;
 602 |   state:
 603 |     | "PROPOSED"
 604 |     | "VALIDATING"
 605 |     | "READY"
 606 |     | "RUNNING"
 607 |     | "PAUSE_REQUESTED"
 608 |     | "PAUSED"
 609 |     | "RESUMING"
 610 |     | "CANCEL_REQUESTED"
 611 |     | "CANCELLED"
 612 |     | "COMPLETED"
 613 |     | "FAILED"
 614 |     | "REJECTED";
 615 |   runId: string | null;
 616 |   actor: string;
 617 |   createdAt: string;
 618 |   updatedAt: string;
 619 |   history: Array<{
 620 |     at: string;
 621 |     from: string;
 622 |     to: string;
 623 |     actor: string;
 624 |     reason: string;
 625 |     traceId: string;
 626 |   }>;
 627 | }
 628 | 
 629 | export interface AgentTaskRecord {
 630 |   taskId: string;
 631 |   role:
 632 |     | "Data Intelligence Worker"
 633 |     | "Fire Behaviour Analyst"
 634 |     | "Tactical Planning Worker"
 635 |     | "Resource Intelligence Worker"
 636 |     | "Evaluation Worker";
 637 |   status: "COMPLETED" | "RUNNING" | "QUEUED" | "DEGRADED";
 638 |   providerId: string;
 639 |   modelId: string;
 640 |   latencyMs: number;
 641 |   estimatedCostUsd: number;
 642 |   summary: string;
 643 |   evidenceRefs: string[];
 644 |   createdAt: string;
 645 | }
 646 | 
 647 | export interface ProviderDescriptor {
 648 |   providerId: string;
 649 |   name: string;
 650 |   role: string;
 651 |   capabilities: string[];
 652 |   modalitiesIn: string[];
 653 |   modalitiesOut: string[];
 654 |   configured: boolean;
 655 |   envVarName: string;
 656 |   health: "HEALTHY" | "AWAITING_CREDENTIALS" | "DEGRADED" | "OFFLINE" | "LOCAL_READY";
 657 |   defaultModel: string;
 658 |   contextLimit: number | null;
 659 |   qualityScore: number;
 660 |   latencyScore: number;
 661 |   costScore: number;
 662 |   reliabilityScore: number;
 663 |   regionFitScore: number;
 664 |   region: string;
 665 |   notes: string;
 666 | }
 667 | 
 668 | export interface FirelineAnalystExample {
 669 |   exampleId: string;
 670 |   schemaVersion: "1.0";
 671 |   taskType:
 672 |     | "RISK_EXPLANATION"
 673 |     | "SPREAD_EXPLANATION"
 674 |     | "DATA_QUALITY_REVIEW"
 675 |     | "TACTICAL_EXPLANATION"
 676 |     | "SCENARIO_COMPARISON";
 677 |   prompt: string;
 678 |   contextJson: Record<string, unknown>;
 679 |   expectedCompletion: Record<string, unknown>;
 680 |   evidenceRefs: string[];
 681 |   scenarioId: string;
 682 |   datasetVersionId: string;
 683 |   simulatorVersion: string;
 684 |   sourceClass: "OBSERVED" | "SIMULATED" | "SYNTHETIC" | "HUMAN_AUTHORED";
 685 |   labelMethod: string;
 686 |   validationStatus: "APPROVED" | "PENDING" | "REJECTED";
 687 |   split: "TRAIN" | "VALIDATION" | "TEST";
 688 | }
 689 | 
 690 | export interface AuditLogEntry {
 691 |   auditId: string;
 692 |   at: string;
 693 |   actor: string;
 694 |   role: string;
 695 |   tier: "SUGGEST" | "PREPARE" | "EXECUTE";
 696 |   action: string;
 697 |   target: string;
 698 |   outcome: "ALLOWED" | "DENIED" | "COMPLETED" | "FAILED";
 699 |   detail: string;
 700 | }
 701 | 
 702 | // ---- Mission 01: The Wind Shift (12th-Hour Challenge) Contracts ----
 703 | 
 704 | export type SimulationSessionStatus = "RUNNING" | "PAUSED" | "COMPLETED";
 705 | 
 706 | export type MissionPhase =
 707 |   | "INITIALIZED"
 708 |   | "PRE_DISRUPTION"
 709 |   | "CHECKPOINT_READY"
 710 |   | "DISRUPTED"
 711 |   | "REPLANNING"
 712 |   | "ADAPTED_RUNNING"
 713 |   | "COMPLETED";
 714 | 
 715 | export interface RuntimeEnvironmentSample {
 716 |   tick: number;
 717 |   simulatedMinutes: number;
 718 |   windSpeedMps: number;
 719 |   windFromDeg: number;
 720 |   temperatureC: number;
 721 |   relativeHumidityPct: number;
 722 |   precipitationMmPerHr: number;
 723 |   source: "INITIAL_SCENARIO" | "DISRUPTION_OVERRIDE" | "OPERATOR_UPDATE";
 724 |   note: string;
 725 | }
 726 | 
 727 | export interface RuntimeEnvironmentState {
 728 |   windSpeedMps: number;
 729 |   windFromDeg: number;
 730 |   temperatureC: number;
 731 |   relativeHumidityPct: number;
 732 |   precipitationMmPerHr: number;
 733 |   windShiftPerHourDeg: number;
 734 |   overrideActive: boolean;
 735 |   updatedAtTick: number;
 736 |   updatedAtMin: number;
 737 |   previousWindSpeedMps: number | null;
 738 |   previousWindFromDeg: number | null;
 739 |   history: RuntimeEnvironmentSample[];
 740 | }
 741 | 
 742 | export interface WindShiftDisruptionConfig {
 743 |   eventAtMinute: number;
 744 |   wind: {
 745 |     directionDeltaDeg: number;
 746 |     speedMultiplier: number;
 747 |   };
 748 |   failedUnitId: string;
 749 |   secondaryIgnition: GridCoord;
 750 | }
 751 | 
 752 | export type MissionInterventionKind =
 753 |   | "WIND_REVERSAL"
 754 |   | "WIND_SPEED_SPIKE"
 755 |   | "UNIT_FAILURE"
 756 |   | "SECONDARY_IGNITION"
 757 |   | "AUTONOMOUS_REPLAN";
 758 | 
 759 | export interface MissionIntervention {
 760 |   interventionId: string;
 761 |   kind: MissionInterventionKind;
 762 |   tick: number;
 763 |   simulatedMinutes: number;
 764 |   appliedAt: string;
 765 |   detail: string;
 766 |   before: Record<string, unknown>;
 767 |   after: Record<string, unknown>;
 768 | }
 769 | 
 770 | export interface MissionCheckpointMeta {
 771 |   checkpointId: string;
 772 |   missionId: string;
 773 |   runId: string;
 774 |   tick: number;
 775 |   simulatedMinutes: number;
 776 |   stateHash: string;
 777 |   rngState: number;
 778 |   environment: RuntimeEnvironmentState;
 779 |   capturedAt: string;
 780 |   burnedHectares: number;
 781 |   burnedCellCount: number;
 782 |   totalResourceConsumed: number;
 783 |   totalTravelM: number;
 784 |   unitCount: number;
 785 |   activeUnitCount: number;
 786 | }
 787 | 
 788 | export interface FireFrontCluster {
 789 |   frontId: string;
 790 |   label: string;
 791 |   cellCount: number;
 792 |   activeFrontCells: number;
 793 |   centroid: GridCoord;
 794 |   peakIntensityKwM: number;
 795 |   avgIntensityKwM: number;
 796 |   spreadPotentialScore: number;
 797 |   assetExposureScore: number;
 798 |   priorityScore: number;
 799 |   assignedUnitIds: string[];
 800 |   requiredUnits: number;
 801 |   deficitUnits: number;
 802 |   cells: GridCoord[];
 803 | }
 804 | 
 805 | export interface ResourceDeficitReport {
 806 |   totalSurvivingUnits: number;
 807 |   eligibleUnitsNow: number;
 808 |   failedUnits: number;
 809 |   cooldownUnits: number;
 810 |   suppressingUnits: number;
 811 |   totalRemainingCapacity: number;
 812 |   unmetFrontDemandUnits: number;
 813 |   uncoveredFrontIds: string[];
 814 |   summary: string;
 815 | }
 816 | 
 817 | export interface ReplanDecisionRecord {
 818 |   replanId: string;
 819 |   missionId: string;
 820 |   runId: string;
 821 |   tick: number;
 822 |   simulatedMinutes: number;
 823 |   previousStrategy: DispatchStrategyId;
 824 |   strategySelected: DispatchStrategyId | "MULTI_FRONT_ADAPTIVE";
 825 |   objectiveScoreJ: number;
 826 |   replanningTimeMs: number;
 827 |   fronts: Array<Omit<FireFrontCluster, "cells">>;
 828 |   assignmentsCreated: AssignmentRecord[];
 829 |   reassignedUnitIds: string[];
 830 |   skippedUnitIds: Array<{ unitId: string; reason: string }>;
 831 |   resourceDeficits: ResourceDeficitReport;
 832 |   rationale: string;
 833 |   createdAt: string;
 834 | }
 835 | 
 836 | export interface InvariantAuditResult {
 837 |   passed: boolean;
 838 |   burnedRestoredViolations: number;
 839 |   capacityRestoreViolations: number;
 840 |   resourceIncreaseViolations: number;
 841 |   failedUnitReuseViolations: number;
 842 |   unitCountIncreaseViolations: number;
 843 |   teleportViolations: number;
 844 |   cooldownBypassViolations: number;
 845 |   details: string[];
 846 | }
 847 | 
 848 | export interface WindShiftEvaluationMetrics {
 849 |   runId: string;
 850 |   policyLabel: "ORIGINAL_STATIC" | "DYNAMIC_ADAPTED" | "LIVE_MISSION";
 851 |   checkpointTick: number;
 852 |   checkpointMinutes: number;
 853 |   finalTick: number;
 854 |   finalSimulatedMinutes: number;
 855 |   checkpointBurnedHectares: number;
 856 |   finalBurnedHectares: number;
 857 |   additionalBurnedHectares: number;
 858 |   additionalBurnedFromCheckpointPct: number;
 859 |   replanningLatencyMs: number;
 860 |   replanCount: number;
 861 |   resourceConsumptionDelta: number;
 862 |   totalResourceConsumed: number;
 863 |   totalAdditionalTravelM: number;
 864 |   totalTravelM: number;
 865 |   unitUtilisationPct: number;
 866 |   containedAfterDisruption: boolean;
 867 |   containmentTimeAfterDisruptionMin: number | null;
 868 |   coveredFronts: number;
 869 |   totalFronts: number;
 870 |   frontCoveragePct: number;
 871 |   objectiveScoreJ: number;
 872 |   invariants: InvariantAuditResult;
 873 | }
 874 | 
 875 | export interface WindShiftBranchSummary {
 876 |   branchId: "ORIGINAL_STATIC" | "DYNAMIC_ADAPTED";
 877 |   label: string;
 878 |   strategyUsed: string;
 879 |   initialBranchHash: string;
 880 |   initialRngState: number;
 881 |   disruptionHash: string;
 882 |   metrics: WindShiftEvaluationMetrics;
 883 |   summaries: TickSnapshotSummary[];
 884 |   replanHistory: ReplanDecisionRecord[];
 885 |   finalSnapshot: TickSnapshot;
 886 | }
 887 | 
 888 | export interface WindShiftComparisonResult {
 889 |   comparisonId: string;
 890 |   missionId: string;
 891 |   checkpointId: string;
 892 |   checkpointTick: number;
 893 |   checkpointMinutes: number;
 894 |   checkpointHash: string;
 895 |   checkpointRngState: number;
 896 |   disruption: WindShiftDisruptionConfig;
 897 |   baselineBranch: WindShiftBranchSummary;
 898 |   adaptiveBranch: WindShiftBranchSummary;
 899 |   deltaBurnedHaSaved: number;
 900 |   deltaBurnedPct: number | null;
 901 |   deltaTravelM: number;
 902 |   deltaResourceConsumed: number;
 903 |   deltaObjectiveJ: number;
 904 |   fairnessVerified: boolean;
 905 |   methodologyNote: string;
 906 |   createdAt: string;
 907 | }
 908 | 
 909 | export interface WindShiftMissionState {
 910 |   missionId: string;
 911 |   runId: string;
 912 |   title: string;
 913 |   phase: MissionPhase;
 914 |   status: SimulationSessionStatus;
 915 |   currentTick: number;
 916 |   totalTicks: number;
 917 |   currentSimulatedMinutes: number;
 918 |   disruptionAtTick: number;
 919 |   disruptionAtMinute: number;
 920 |   disruptionApplied: boolean;
 921 |   disruptionConfig: WindShiftDisruptionConfig;
 922 |   appliedSecondaryIgnition: GridCoord | null;
 923 |   failedUnitId: string | null;
 924 |   runtimeEnvironment: RuntimeEnvironmentState;
 925 |   immutableScenarioWeather: WeatherProfile;
 926 |   checkpoint: MissionCheckpointMeta | null;
 927 |   interventionHistory: MissionIntervention[];
 928 |   replanHistory: ReplanDecisionRecord[];
 929 |   activeFronts: Array<Omit<FireFrontCluster, "cells">>;
 930 |   dynamicRiskSummary: {
 931 |     meanRisk: number;
 932 |     maxRisk: number;
 933 |     highRiskCells: number;
 934 |   };
 935 |   evaluation: WindShiftEvaluationMetrics | null;
 936 |   comparison: WindShiftComparisonResult | null;
 937 |   invariants: InvariantAuditResult;
 938 |   run: Omit<SimulationRun, "snapshots"> & { snapshotCount: number };
 939 |   latestSnapshot: TickSnapshot;
 940 |   createdAt: string;
 941 |   updatedAt: string;
 942 |   disclaimer: string;
 943 | }
 944 | 
```
