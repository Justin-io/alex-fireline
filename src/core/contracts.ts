// Canonical FIRELINE & ALEX data contracts.
// Spatial specification enforces exact 64x64 grid at 100 m resolution (1 ha/cell, 40.96 km²).

export const GRID_WIDTH = 64;
export const GRID_HEIGHT = 64;
export const TOTAL_CELLS = GRID_WIDTH * GRID_HEIGHT; // 4,096
export const CELL_SIZE_M = 100;
export const CELL_AREA_HA = 1;
export const DIAGONAL_DIST_M = Math.SQRT2 * CELL_SIZE_M; // ~141.421356 m
export const TICK_MINUTES = 10;
export const ENGINE_VERSION = "fireline-physics-1.0.0";
export const PHYSICS_MODEL_VERSION = "rothermel-vanwagner-albini-2.0";

export enum FireState {
  UNBURNED = "UNBURNED",
  IGNITED = "IGNITED",
  BURNING = "BURNING",
  BURNED = "BURNED",
  NON_BURNABLE = "NON_BURNABLE",
}

export enum UnitState {
  IDLE = "IDLE",
  ASSIGNED = "ASSIGNED",
  MOVING = "MOVING",
  SUPPRESSING = "SUPPRESSING",
  COOLDOWN = "COOLDOWN",
  UNAVAILABLE = "UNAVAILABLE",
}

export enum MovementProfile {
  ROAD = "ROAD",
  TERRAIN = "TERRAIN",
  OFFROAD = "OFFROAD",
  AERIAL = "AERIAL",
}

export enum VegetationClass {
  WATER = 0,
  ROCK_BARREN = 1,
  URBAN_SETTLEMENT = 2,
  SHORT_GRASS = 3,
  SHRUBLAND = 4,
  OPEN_WOODLAND = 5,
  DENSE_FOREST = 6,
  DRY_CHAPARRAL = 7,
}

export interface FuelModelParams {
  id: VegetationClass;
  name: string;
  burnable: boolean;
  baseRosMPerMin: number; // Base spread rate in still flat dry conditions (m/min)
  fuelLoadKgPerM2: number;
  extinctionMoisture: number; // Fraction (0..1)
  heatContentKjPerKg: number;
  colorHex: string;
}

export const FUEL_MODELS: Record<VegetationClass, FuelModelParams> = {
  [VegetationClass.WATER]: {
    id: VegetationClass.WATER,
    name: "Water / Reservoir",
    burnable: false,
    baseRosMPerMin: 0,
    fuelLoadKgPerM2: 0,
    extinctionMoisture: 0,
    heatContentKjPerKg: 0,
    colorHex: "#1d4ed8",
  },
  [VegetationClass.ROCK_BARREN]: {
    id: VegetationClass.ROCK_BARREN,
    name: "Exposed Rock / Scree",
    burnable: false,
    baseRosMPerMin: 0,
    fuelLoadKgPerM2: 0,
    extinctionMoisture: 0,
    heatContentKjPerKg: 0,
    colorHex: "#64748b",
  },
  [VegetationClass.URBAN_SETTLEMENT]: {
    id: VegetationClass.URBAN_SETTLEMENT,
    name: "Settlement / Built Asset",
    burnable: false,
    baseRosMPerMin: 0,
    fuelLoadKgPerM2: 0.2,
    extinctionMoisture: 0.1,
    heatContentKjPerKg: 1000,
    colorHex: "#94a3b8",
  },
  [VegetationClass.SHORT_GRASS]: {
    id: VegetationClass.SHORT_GRASS,
    name: "Montane Short Grass",
    burnable: true,
    baseRosMPerMin: 7.4,
    fuelLoadKgPerM2: 0.45,
    extinctionMoisture: 0.24,
    heatContentKjPerKg: 18600,
    colorHex: "#84a34a",
  },
  [VegetationClass.SHRUBLAND]: {
    id: VegetationClass.SHRUBLAND,
    name: "Scrub / Shrubland",
    burnable: true,
    baseRosMPerMin: 6.2,
    fuelLoadKgPerM2: 1.35,
    extinctionMoisture: 0.30,
    heatContentKjPerKg: 19200,
    colorHex: "#5d7c3e",
  },
  [VegetationClass.OPEN_WOODLAND]: {
    id: VegetationClass.OPEN_WOODLAND,
    name: "Open Woodland / Shola",
    burnable: true,
    baseRosMPerMin: 4.8,
    fuelLoadKgPerM2: 2.2,
    extinctionMoisture: 0.34,
    heatContentKjPerKg: 19800,
    colorHex: "#3a6642",
  },
  [VegetationClass.DENSE_FOREST]: {
    id: VegetationClass.DENSE_FOREST,
    name: "Dense Conifer / Eucalyptus",
    burnable: true,
    baseRosMPerMin: 5.5,
    fuelLoadKgPerM2: 3.1,
    extinctionMoisture: 0.36,
    heatContentKjPerKg: 21400,
    colorHex: "#244933",
  },
  [VegetationClass.DRY_CHAPARRAL]: {
    id: VegetationClass.DRY_CHAPARRAL,
    name: "Dry Slope Chaparral",
    burnable: true,
    baseRosMPerMin: 8.6,
    fuelLoadKgPerM2: 1.9,
    extinctionMoisture: 0.26,
    heatContentKjPerKg: 20500,
    colorHex: "#8e7d3c",
  },
};

export interface GridCoord {
  row: number;
  col: number;
}

export interface GridSpec {
  gridSpecId: string;
  width: number;
  height: number;
  cellSizeM: number;
  crs: string;
  transform: [number, number, number, number, number, number]; // affine [originX, pxW, rotX, originY, rotY, pxH]
  bounds: [number, number, number, number]; // [xmin, ymin, xmax, ymax]
  noDataValue: number;
  alignmentPolicy: string;
  gridHash: string;
}

export interface AssetPoint {
  assetId: string;
  name: string;
  type: "SETTLEMENT" | "INFRASTRUCTURE" | "ECOLOGICAL" | "WATER_SOURCE";
  row: number;
  col: number;
  priorityWeight: number;
  populationAtRisk?: number;
  evacuationTimeMin?: number;
  accessRoadClass?: "PAVED_HIGHWAY" | "FOREST_GRAVEL" | "TRAIL" | "HELIPAD";
  structuresCount?: number;
  notes?: string;
}

export interface WaterStagingPoint {
  pointId: string;
  name: string;
  kind: "RESERVOIR" | "ELEVATED_TANK" | "HYDRANT_MANIFOLD" | "CREEK_DRAFT" | "HELISPORT_DIP";
  row: number;
  col: number;
  capacityLiters: number;
  flowRateLpm: number;
  elevationM: number;
}

export interface WeatherObservation {
  tick: number;
  simulatedMinutes: number;
  windSpeedMps: number;
  windGustMps: number;
  windFromDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  vpdKpa: number; // Vapor Pressure Deficit (kPa)
  hainesIndex: number; // 2..6 atmospheric stability index
  precipitationMmPerHr: number;
}

// Real satellite thermal-anomaly detection (NASA FIRMS VIIRS/MODIS NRT or archive).
export interface FirmsHotspot {
  detectionId: string;
  sensor: "VIIRS_SNPP" | "VIIRS_NOAA20" | "MODIS";
  row: number;
  col: number;
  lat: number;
  lon: number;
  brightTi4K: number;
  brightTi5K: number;
  frpMw: number;
  scanM: number;
  trackM: number;
  confidence: "nominal" | "high" | "low";
  daynight: "D" | "N";
  acqDate: string;
  acqTimeUtc: string;
  provenance: "FIRMS_NRT" | "FIRMS_ARCHIVE";
}

export interface LayerProvenance {
  layerName: string;
  source: string;
  sourceClass: "UPLOADED" | "LIVE_INGESTED" | "DERIVED";
  sourceTime: string;
  method: string;
  units: string;
  missingCount: number;
  invalidCount: number;
  minVal: number;
  maxVal: number;
  confidence: number;
  checksum: string;
}

export type ReadinessStatus = "READY" | "DEGRADED" | "BLOCKED";

export interface DatasetReadinessReport {
  status: ReadinessStatus;
  checkedAt: string;
  mandatoryLayersPresent: boolean;
  spatialIntegrityValid: boolean;
  temporalIntegrityValid: boolean;
  offlineReady: boolean;
  missingLayers: string[];
  warnings: string[];
  blockers: string[];
  layerStats: LayerProvenance[];
}

export interface Wgs84Bounds {
  north: number;
  south: number;
  west: number;
  east: number;
}

export interface DatasetVersion {
  datasetVersionId: string;
  name: string;
  description: string;
  sourceClass: "UPLOADED" | "LIVE_INGESTED";
  wgs84Bounds?: Wgs84Bounds;
  provenanceSources?: string[];
  createdAt: string;
  gridSpec: GridSpec;
  readiness: DatasetReadinessReport;
  elevation: number[]; // length 4096 (meters)
  slopeDeg: number[]; // length 4096 (degrees 0..90)
  aspectDeg: number[]; // length 4096 (degrees 0..360, North=0 clockwise)
  vegetation: VegetationClass[]; // length 4096
  fuelLoad: number[]; // length 4096 (kg/m2)
  fuelMoisture: number[]; // length 4096 (fraction 0..1)
  roads: number[]; // length 4096 (0 or 1)
  roadClass?: number[]; // length 4096 (0=none, 1=trail, 2=gravel, 3=paved highway)
  waterSources: number[]; // length 4096 (0 or 1)
  burnableMask: number[]; // length 4096 (0 or 1)
  canopyCoverPct?: number[]; // length 4096 (0..100%)
  deadFuelMoisture1h?: number[]; // length 4096 (fraction 0..1)
  soilMoisturePct?: number[]; // length 4096 (0..100%)
  assets: AssetPoint[];
  waterStagingPoints?: WaterStagingPoint[];
  weatherSeries?: WeatherObservation[];
  firmsDetections?: FirmsHotspot[];
}

export interface CellStatic {
  cellId: string;
  row: number;
  col: number;
  elevationM: number;
  slopeDeg: number;
  aspectDeg: number;
  vegetationClass: VegetationClass;
  fuelModelName: string;
  fuelLoad: number;
  burnable: boolean;
  isRoad: boolean;
  isWaterSource: boolean;
}

export interface CellDynamic {
  fireState: FireState;
  ignitionTimeMin: number | null;
  fireIntensity: number; // kW/m approximate fireline intensity
  remainingFuel: number; // kg/m2 (>= 0)
  fuelMoisture: number; // fraction 0..1
  predictedArrivalTimeMin: number | null;
  suppressionEffect: number; // 0..1
  ignitionRisk: number; // 0..1 deterministic risk score
  uncertainty: number; // 0..1
  qualityFlags: string[];
}

export type DispatchStrategyId =
  | "NO_INTERVENTION"
  | "GREEDY_NEAREST"
  | "PRIORITY_WEIGHTED_L2"
  | "OPTIMISED_L3";

export interface ObjectiveWeights {
  wA: number; // Burned area weight
  wT: number; // Containment time weight
  wR: number; // Resource consumed weight
  wD: number; // Total travel distance weight
  wV: number; // Asset exposure weight
}

export interface WeatherProfile {
  windSpeedMps: number; // m/s
  windFromDeg: number; // meteorological bearing wind blows FROM (0=N, 90=E, 180=S, 270=W)
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
  windShiftPerHourDeg: number;
}

export interface UnitConfig {
  unitId: string;
  callsign: string;
  startRow: number;
  startCol: number;
  movementSpeedMPerMin: number;
  movementProfile: MovementProfile;
  operationalCapacity: number;
  suppressionRate: number;
  cooldownMin: number;
  nwcgType?: string;
  crewSize?: number;
  tankCapacityL?: number;
  hoseLengthM?: number;
  homeStation?: string;
}

export interface ScenarioConfig {
  scenarioId: string;
  name: string;
  datasetVersionId: string;
  ignitionCells: GridCoord[];
  durationMinutes: number; // multiple of 10
  timestepMinutes: number; // fixed 10
  weather: WeatherProfile;
  fuelMoistureMultiplier: number;
  units: UnitConfig[];
  strategyId: DispatchStrategyId;
  reserveUnitCount: number;
  objectiveWeights: ObjectiveWeights;
  randomSeed: number;
  createdAt: string;
  configHash: string;
}

export interface FireUnit {
  unitId: string;
  callsign: string;
  position: GridCoord;
  movementSpeedMPerMin: number;
  movementProfile: MovementProfile;
  operationalCapacity: number;
  remainingCapacity: number;
  suppressionRate: number;
  cooldownPolicyMin: number;
  currentAssignmentId: string | null;
  targetCoord: GridCoord | null;
  route: GridCoord[];
  routeIndex: number;
  state: UnitState;
  cooldownRemainingMin: number;
  totalTravelM: number;
  activeMinutes: number;
  cellsSuppressed: number;
  lastStateChangeMin: number;
  lastReason: string;
  failed?: boolean;
  failedAtMin?: number | null;
  failureReason?: string | null;
  frontId?: string | null;
}

export interface UnitStateTransition {
  tick: number;
  simulatedMinutes: number;
  unitId: string;
  previousState: UnitState;
  newState: UnitState;
  position: GridCoord;
  remainingCapacity: number;
  assignmentId: string | null;
  reason: string;
}

export interface AssignmentRecord {
  assignmentId: string;
  tick: number;
  simulatedMinutes: number;
  unitId: string;
  target: GridCoord;
  urgencyScore: number;
  estimatedArrivalMin: number;
  routeDistanceM: number;
  costMatrixScore: number;
  strategyId: DispatchStrategyId;
  reason: string;
}

export interface SpottingEvent {
  tick: number;
  simulatedMinutes: number;
  from: GridCoord;
  to: GridCoord;
  distanceM: number;
  flameLengthM: number;
  windToDeg: number;
}

export interface TickSnapshotSummary {
  tick: number;
  simulatedMinutes: number;
  unburnedCells: number;
  ignitedCells: number;
  burningCells: number;
  burnedCells: number;
  suppressedCells: number;
  burnedHectares: number;
  activeFireFrontCells: number;
  peakIntensityKwM: number;
  avgIntensityKwM: number;
  totalFuelConsumedKgM2: number;
  resourceConsumed: number;
  totalTravelM: number;
  activeUnits: number;
  availableUnits: number;
  windSpeedMps: number;
  windFromDeg: number;
  assetExposureScore: number;
  stateHash: string;
  // Advanced physics v2.0 telemetry (optional for backward compatibility)
  crownCells?: number;
  torchingCells?: number;
  spotFireCount?: number;
  maxFlameLengthM?: number;
  totalFrpMw?: number;
  vpdKpa?: number;
  lengthToBreadthRatio?: number;
  plumeTopM?: number;
  avgFineFuelMoisturePct?: number;
}

export interface TickSnapshot {
  tick: number;
  simulatedMinutes: number;
  fireStates: number[]; // length 4096 (0=UNBURNED,1=IGNITED,2=BURNING,3=BURNED,4=NON_BURNABLE)
  intensities: number[]; // length 4096 (rounded ints for compact payload)
  remainingFuel: number[]; // length 4096 (rounded 2dp)
  suppressionEffect: number[]; // length 4096 (0..100 int percent)
  arrivalTimeMin: (number | null)[]; // length 4096
  units: FireUnit[];
  summary: TickSnapshotSummary;
  // Optional advanced physics channels (backward-compatible)
  crownState?: number[]; // length 4096 (0=none,1=surface,2=torching,3=active crown)
  smolderHeat?: number[]; // length 4096 (0..100 int percent residual ember glow)
  retardantLevel?: number[]; // length 4096 (0..100 int percent aerial/chemical retardant)
  flameLengthM?: number[]; // length 4096 (rounded 1dp Byram flame length)
  spottingEvents?: SpottingEvent[]; // active recent ember spotting trajectories
}

export interface RunMetrics {
  runId: string;
  scenarioId: string;
  strategyId: DispatchStrategyId;
  datasetVersionId: string;
  engineVersion: string;
  randomSeed: number;
  configHash: string;
  finalTick: number;
  simulatedMinutes: number;
  burnedCells: number;
  burnedHectares: number;
  activeBurningAtEnd: number;
  peakBurningCells: number;
  peakIntensityKwM: number;
  contained: boolean;
  containmentTimeMin: number | null;
  totalResourceConsumed: number;
  totalTravelDistanceM: number;
  unitUtilisationPct: number;
  assetExposureScore: number;
  objectiveScoreJ: number;
  wallClockRuntimeMs: number;
  avgTickMs: number;
}

export type RunStatus =
  | "QUEUED"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export interface SimulationRun {
  runId: string;
  missionId: string | null;
  scenarioId: string;
  scenarioName: string;
  datasetVersionId: string;
  strategyId: DispatchStrategyId;
  engineVersion: string;
  randomSeed: number;
  configHash: string;
  status: RunStatus;
  currentTick: number;
  totalTicks: number;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  failureReason: string | null;
  scenario: ScenarioConfig;
  metrics: RunMetrics | null;
  summaries: TickSnapshotSummary[];
  assignments: AssignmentRecord[];
  unitHistory: UnitStateTransition[];
  latestSnapshot: TickSnapshot;
  // Compact checkpoints stored per tick for deterministic replay
  snapshots: TickSnapshot[];
}

export interface ScenarioComparisonResult {
  comparisonId: string;
  createdAt: string;
  datasetVersionId: string;
  baseScenarioId: string;
  randomSeed: number;
  engineVersion: string;
  runs: RunMetrics[];
  baselineBurnedHa: number;
  basicBurnReductionPct: number | null;
  optimisedBurnReductionPct: number | null;
  optimisedVsBasicReductionPct: number | null;
  methodologyNote: string;
}

export interface DomainEvent {
  eventId: string;
  eventType:
    | "dataset.validation.completed"
    | "simulation.run.started"
    | "simulation.step.completed"
    | "fire.region.risk_changed"
    | "unit.assignment.changed"
    | "unit.state.changed"
    | "simulation.run.paused"
    | "simulation.run.resumed"
    | "simulation.run.completed"
    | "simulation.run.cancelled"
    | "simulation.run.failed"
    | "scenario.comparison.completed"
    | "adaption.job.updated"
    | "provider.health.changed"
    | "trigger.alert.fired"
    | "mission.checkpoint.created"
    | "mission.disruption.applied"
    | "mission.wind.changed"
    | "mission.ignition.created"
    | "simulation.replan.completed"
    | "mission.evaluation.updated";
  schemaVersion: "1.0";
  occurredAt: string;
  sourceService: string;
  traceId: string;
  missionId: string | null;
  scenarioId: string | null;
  runId: string | null;
  sequenceNo: number;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  evidenceRefs: string[];
}

export interface MissionRecord {
  missionId: string;
  title: string;
  intent: string;
  state:
    | "PROPOSED"
    | "VALIDATING"
    | "READY"
    | "RUNNING"
    | "PAUSE_REQUESTED"
    | "PAUSED"
    | "RESUMING"
    | "CANCEL_REQUESTED"
    | "CANCELLED"
    | "COMPLETED"
    | "FAILED"
    | "REJECTED";
  runId: string | null;
  actor: string;
  createdAt: string;
  updatedAt: string;
  history: Array<{
    at: string;
    from: string;
    to: string;
    actor: string;
    reason: string;
    traceId: string;
  }>;
}

export interface AgentTaskRecord {
  taskId: string;
  role:
    | "Data Intelligence Worker"
    | "Fire Behaviour Analyst"
    | "Tactical Planning Worker"
    | "Resource Intelligence Worker"
    | "Evaluation Worker";
  status: "COMPLETED" | "RUNNING" | "QUEUED" | "DEGRADED";
  providerId: string;
  modelId: string;
  latencyMs: number;
  estimatedCostUsd: number;
  summary: string;
  evidenceRefs: string[];
  createdAt: string;
}

export interface ProviderDescriptor {
  providerId: string;
  name: string;
  role: string;
  capabilities: string[];
  modalitiesIn: string[];
  modalitiesOut: string[];
  configured: boolean;
  envVarName: string;
  health: "HEALTHY" | "AWAITING_CREDENTIALS" | "DEGRADED" | "OFFLINE" | "LOCAL_READY";
  defaultModel: string;
  contextLimit: number | null;
  qualityScore: number;
  latencyScore: number;
  costScore: number;
  reliabilityScore: number;
  regionFitScore: number;
  region: string;
  notes: string;
}

export interface FirelineAnalystExample {
  exampleId: string;
  schemaVersion: "1.0";
  taskType:
    | "RISK_EXPLANATION"
    | "SPREAD_EXPLANATION"
    | "DATA_QUALITY_REVIEW"
    | "TACTICAL_EXPLANATION"
    | "SCENARIO_COMPARISON";
  prompt: string;
  contextJson: Record<string, unknown>;
  expectedCompletion: Record<string, unknown>;
  evidenceRefs: string[];
  scenarioId: string;
  datasetVersionId: string;
  simulatorVersion: string;
  sourceClass: "OBSERVED" | "SIMULATED" | "SYNTHETIC" | "HUMAN_AUTHORED";
  labelMethod: string;
  validationStatus: "APPROVED" | "PENDING" | "REJECTED";
  split: "TRAIN" | "VALIDATION" | "TEST";
}

export interface AuditLogEntry {
  auditId: string;
  at: string;
  actor: string;
  role: string;
  tier: "SUGGEST" | "PREPARE" | "EXECUTE";
  action: string;
  target: string;
  outcome: "ALLOWED" | "DENIED" | "COMPLETED" | "FAILED";
  detail: string;
}

// ---- Mission 01: The Wind Shift (12th-Hour Challenge) Contracts ----

export type SimulationSessionStatus = "RUNNING" | "PAUSED" | "COMPLETED";

export type MissionPhase =
  | "INITIALIZED"
  | "PRE_DISRUPTION"
  | "CHECKPOINT_READY"
  | "DISRUPTED"
  | "REPLANNING"
  | "ADAPTED_RUNNING"
  | "COMPLETED";

export interface RuntimeEnvironmentSample {
  tick: number;
  simulatedMinutes: number;
  windSpeedMps: number;
  windFromDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
  source: "INITIAL_SCENARIO" | "DISRUPTION_OVERRIDE" | "OPERATOR_UPDATE";
  note: string;
}

export interface RuntimeEnvironmentState {
  windSpeedMps: number;
  windFromDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
  windShiftPerHourDeg: number;
  overrideActive: boolean;
  updatedAtTick: number;
  updatedAtMin: number;
  previousWindSpeedMps: number | null;
  previousWindFromDeg: number | null;
  history: RuntimeEnvironmentSample[];
}

export interface WindShiftDisruptionConfig {
  eventAtMinute: number;
  wind: {
    directionDeltaDeg: number;
    speedMultiplier: number;
  };
  failedUnitId: string;
  secondaryIgnition: GridCoord;
}

export type MissionInterventionKind =
  | "WIND_REVERSAL"
  | "WIND_SPEED_SPIKE"
  | "UNIT_FAILURE"
  | "SECONDARY_IGNITION"
  | "AUTONOMOUS_REPLAN";

export interface MissionIntervention {
  interventionId: string;
  kind: MissionInterventionKind;
  tick: number;
  simulatedMinutes: number;
  appliedAt: string;
  detail: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

export interface MissionCheckpointMeta {
  checkpointId: string;
  missionId: string;
  runId: string;
  tick: number;
  simulatedMinutes: number;
  stateHash: string;
  rngState: number;
  environment: RuntimeEnvironmentState;
  capturedAt: string;
  burnedHectares: number;
  burnedCellCount: number;
  totalResourceConsumed: number;
  totalTravelM: number;
  unitCount: number;
  activeUnitCount: number;
}

export interface FireFrontCluster {
  frontId: string;
  label: string;
  cellCount: number;
  activeFrontCells: number;
  centroid: GridCoord;
  peakIntensityKwM: number;
  avgIntensityKwM: number;
  spreadPotentialScore: number;
  assetExposureScore: number;
  priorityScore: number;
  assignedUnitIds: string[];
  requiredUnits: number;
  deficitUnits: number;
  cells: GridCoord[];
}

export interface ResourceDeficitReport {
  totalSurvivingUnits: number;
  eligibleUnitsNow: number;
  failedUnits: number;
  cooldownUnits: number;
  suppressingUnits: number;
  totalRemainingCapacity: number;
  unmetFrontDemandUnits: number;
  uncoveredFrontIds: string[];
  summary: string;
}

export interface ReplanDecisionRecord {
  replanId: string;
  missionId: string;
  runId: string;
  tick: number;
  simulatedMinutes: number;
  previousStrategy: DispatchStrategyId;
  strategySelected: DispatchStrategyId | "MULTI_FRONT_ADAPTIVE";
  objectiveScoreJ: number;
  replanningTimeMs: number;
  fronts: Array<Omit<FireFrontCluster, "cells">>;
  assignmentsCreated: AssignmentRecord[];
  reassignedUnitIds: string[];
  skippedUnitIds: Array<{ unitId: string; reason: string }>;
  resourceDeficits: ResourceDeficitReport;
  rationale: string;
  createdAt: string;
}

export interface InvariantAuditResult {
  passed: boolean;
  burnedRestoredViolations: number;
  capacityRestoreViolations: number;
  resourceIncreaseViolations: number;
  failedUnitReuseViolations: number;
  unitCountIncreaseViolations: number;
  teleportViolations: number;
  cooldownBypassViolations: number;
  details: string[];
}

export interface WindShiftEvaluationMetrics {
  runId: string;
  policyLabel: "ORIGINAL_STATIC" | "DYNAMIC_ADAPTED" | "LIVE_MISSION";
  checkpointTick: number;
  checkpointMinutes: number;
  finalTick: number;
  finalSimulatedMinutes: number;
  checkpointBurnedHectares: number;
  finalBurnedHectares: number;
  additionalBurnedHectares: number;
  additionalBurnedFromCheckpointPct: number;
  replanningLatencyMs: number;
  replanCount: number;
  resourceConsumptionDelta: number;
  totalResourceConsumed: number;
  totalAdditionalTravelM: number;
  totalTravelM: number;
  unitUtilisationPct: number;
  containedAfterDisruption: boolean;
  containmentTimeAfterDisruptionMin: number | null;
  coveredFronts: number;
  totalFronts: number;
  frontCoveragePct: number;
  objectiveScoreJ: number;
  invariants: InvariantAuditResult;
}

export interface WindShiftBranchSummary {
  branchId: "ORIGINAL_STATIC" | "DYNAMIC_ADAPTED";
  label: string;
  strategyUsed: string;
  initialBranchHash: string;
  initialRngState: number;
  disruptionHash: string;
  metrics: WindShiftEvaluationMetrics;
  summaries: TickSnapshotSummary[];
  replanHistory: ReplanDecisionRecord[];
  finalSnapshot: TickSnapshot;
}

export interface WindShiftComparisonResult {
  comparisonId: string;
  missionId: string;
  checkpointId: string;
  checkpointTick: number;
  checkpointMinutes: number;
  checkpointHash: string;
  checkpointRngState: number;
  disruption: WindShiftDisruptionConfig;
  baselineBranch: WindShiftBranchSummary;
  adaptiveBranch: WindShiftBranchSummary;
  deltaBurnedHaSaved: number;
  deltaBurnedPct: number | null;
  deltaTravelM: number;
  deltaResourceConsumed: number;
  deltaObjectiveJ: number;
  fairnessVerified: boolean;
  methodologyNote: string;
  createdAt: string;
}

export interface WindShiftMissionState {
  missionId: string;
  runId: string;
  title: string;
  phase: MissionPhase;
  status: SimulationSessionStatus;
  currentTick: number;
  totalTicks: number;
  currentSimulatedMinutes: number;
  disruptionAtTick: number;
  disruptionAtMinute: number;
  disruptionApplied: boolean;
  disruptionConfig: WindShiftDisruptionConfig;
  appliedSecondaryIgnition: GridCoord | null;
  failedUnitId: string | null;
  runtimeEnvironment: RuntimeEnvironmentState;
  immutableScenarioWeather: WeatherProfile;
  checkpoint: MissionCheckpointMeta | null;
  interventionHistory: MissionIntervention[];
  replanHistory: ReplanDecisionRecord[];
  activeFronts: Array<Omit<FireFrontCluster, "cells">>;
  dynamicRiskSummary: {
    meanRisk: number;
    maxRisk: number;
    highRiskCells: number;
  };
  evaluation: WindShiftEvaluationMetrics | null;
  comparison: WindShiftComparisonResult | null;
  invariants: InvariantAuditResult;
  run: Omit<SimulationRun, "snapshots"> & { snapshotCount: number };
  latestSnapshot: TickSnapshot;
  createdAt: string;
  updatedAt: string;
  disclaimer: string;
}
