// Default scenario presets and canonical virtual firefighting unit roster.
// Uses explicit immutable config hashes so Scenarios A/B/C share identical initial conditions.

import {
  type DatasetVersion,
  DispatchStrategyId,
  GRID_HEIGHT,
  GRID_WIDTH,
  MovementProfile,
  ObjectiveWeights,
  ScenarioConfig,
  TICK_MINUTES,
  UnitConfig,
} from "./contracts";
import { cellIndex, hashObject } from "./rng";

/** Find the nearest burnable cell on any real terrain grid so ignitions never land on water/buildings. */
export function snapToBurnableCell(
  dataset: Pick<DatasetVersion, "burnableMask" | "fuelLoad">,
  targetRow: number,
  targetCol: number,
  usedKeys?: Set<string>,
): { row: number; col: number } {
  const startIdx = cellIndex(targetRow, targetCol);
  const startKey = `${targetRow},${targetCol}`;
  if (dataset.burnableMask[startIdx] === 1 && !usedKeys?.has(startKey)) {
    return { row: targetRow, col: targetCol };
  }
  let best: { row: number; col: number; score: number } | null = null;
  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      if (dataset.burnableMask[cellIndex(r, c)] !== 1) continue;
      if (usedKeys?.has(`${r},${c}`)) continue;
      const dist = Math.hypot(r - targetRow, c - targetCol);
      let burnableNeighbors = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < GRID_HEIGHT && nc >= 0 && nc < GRID_WIDTH && dataset.burnableMask[cellIndex(nr, nc)] === 1) {
            burnableNeighbors++;
          }
        }
      }
      const fuelBonus = (dataset.fuelLoad[cellIndex(r, c)] ?? 1) * 0.6;
      const contiguousBonus = burnableNeighbors >= 5 ? 8 : burnableNeighbors >= 3 ? 2 : -6;
      const score = dist - fuelBonus - contiguousBonus;
      if (!best || score < best.score) {
        best = { row: r, col: c, score };
      }
    }
  }
  return best ? { row: best.row, col: best.col } : { row: targetRow, col: targetCol };
}

/** Snap ignition cells to burnable fuel and ground units off water cells on any real-world dataset. */
export function snapScenarioToDataset(dataset: DatasetVersion, scenario: ScenarioConfig): ScenarioConfig {
  const used = new Set<string>();
  const snappedIgnitions = scenario.ignitionCells.map((ic) => {
    const pt = snapToBurnableCell(dataset, ic.row, ic.col, used);
    used.add(`${pt.row},${pt.col}`);
    return pt;
  });

  const snappedUnits = scenario.units.map((u) => {
    if (u.movementProfile === MovementProfile.AERIAL) return u;
    const idx = cellIndex(u.startRow, u.startCol);
    if (dataset.waterSources[idx] === 0) return u;
    let best: { row: number; col: number; dist: number } | null = null;
    for (let r = 0; r < GRID_HEIGHT; r++) {
      for (let c = 0; c < GRID_WIDTH; c++) {
        if (dataset.waterSources[cellIndex(r, c)] === 1) continue;
        const dist = Math.hypot(r - u.startRow, c - u.startCol);
        if (!best || dist < best.dist) best = { row: r, col: c, dist };
      }
    }
    return best ? { ...u, startRow: best.row, startCol: best.col } : u;
  });

  return {
    ...scenario,
    ignitionCells: snappedIgnitions,
    units: snappedUnits,
    configHash: hashObject({
      datasetVersionId: scenario.datasetVersionId,
      ignitionCells: snappedIgnitions,
      durationMinutes: scenario.durationMinutes,
      tickMinutes: TICK_MINUTES,
      weather: scenario.weather,
      fuelMoistureMultiplier: scenario.fuelMoistureMultiplier,
      strategyId: scenario.strategyId,
      objectiveWeights: scenario.objectiveWeights,
      units: snappedUnits.map((u) => ({ id: u.unitId, r: u.startRow, c: u.startCol, p: u.movementProfile })),
      randomSeed: scenario.randomSeed,
    }),
  };
}

export const DEFAULT_OBJECTIVE_WEIGHTS: ObjectiveWeights = {
  wA: 1.0, // Burned hectares
  wT: 0.25, // Containment time (per 10 min)
  wR: 0.15, // Resource consumed
  wD: 0.008, // Travel distance (per m, scaled to km equivalents via 0.008 => 8 pts/km)
  wV: 2.2, // Asset exposure priority score
};

export const DEFAULT_UNITS: UnitConfig[] = [
  {
    unitId: "UNIT-01",
    callsign: "Engine Alpha (T3)",
    startRow: 51,
    startCol: 31,
    movementSpeedMPerMin: 170,
    movementProfile: MovementProfile.ROAD,
    operationalCapacity: 100,
    suppressionRate: 0.56,
    cooldownMin: 10,
    nwcgType: "Type 3 Engine 4×4",
    crewSize: 4,
    tankCapacityL: 1890,
    hoseLengthM: 460,
    homeStation: "South Depot & Staging",
  },
  {
    unitId: "UNIT-02",
    callsign: "Engine Bravo (T3)",
    startRow: 52,
    startCol: 34,
    movementSpeedMPerMin: 160,
    movementProfile: MovementProfile.ROAD,
    operationalCapacity: 100,
    suppressionRate: 0.52,
    cooldownMin: 10,
    nwcgType: "Type 3 Engine 4×4",
    crewSize: 4,
    tankCapacityL: 1890,
    hoseLengthM: 460,
    homeStation: "South Depot & Staging",
  },
  {
    unitId: "UNIT-03",
    callsign: "Crew Charlie (T2IA)",
    startRow: 38,
    startCol: 27,
    movementSpeedMPerMin: 120,
    movementProfile: MovementProfile.OFFROAD,
    operationalCapacity: 95,
    suppressionRate: 0.5,
    cooldownMin: 20,
    nwcgType: "Type 2 IA Hand Crew",
    crewSize: 20,
    tankCapacityL: 0,
    hoseLengthM: 0,
    homeStation: "Ridge Ranger Outpost",
  },
  {
    unitId: "UNIT-04",
    callsign: "Helitack Delta (T2)",
    startRow: 47,
    startCol: 20,
    movementSpeedMPerMin: 290,
    movementProfile: MovementProfile.AERIAL,
    operationalCapacity: 85,
    suppressionRate: 0.68,
    cooldownMin: 20,
    nwcgType: "Type 2 Helicopter Bucket",
    crewSize: 8,
    tankCapacityL: 1135,
    hoseLengthM: 0,
    homeStation: "Reservoir Helipad",
  },
  {
    unitId: "UNIT-05",
    callsign: "Tender Echo (T1)",
    startRow: 28,
    startCol: 29,
    movementSpeedMPerMin: 140,
    movementProfile: MovementProfile.TERRAIN,
    operationalCapacity: 120,
    suppressionRate: 0.54,
    cooldownMin: 10,
    nwcgType: "Type 1 Water Tender",
    crewSize: 2,
    tankCapacityL: 11350,
    hoseLengthM: 180,
    homeStation: "Mid-Ridge Junction",
  },
  {
    unitId: "UNIT-06",
    callsign: "Brush Foxtrot (T6)",
    startRow: 18,
    startCol: 46,
    movementSpeedMPerMin: 185,
    movementProfile: MovementProfile.ROAD,
    operationalCapacity: 85,
    suppressionRate: 0.44,
    cooldownMin: 10,
    nwcgType: "Type 6 Brush Engine",
    crewSize: 3,
    tankCapacityL: 950,
    hoseLengthM: 300,
    homeStation: "Kundah Ridge Hamlet",
  },
  {
    unitId: "UNIT-07",
    callsign: "Hotshot Golf (IHC)",
    startRow: 24,
    startCol: 24,
    movementSpeedMPerMin: 130,
    movementProfile: MovementProfile.OFFROAD,
    operationalCapacity: 110,
    suppressionRate: 0.62,
    cooldownMin: 20,
    nwcgType: "Type 1 Hotshot Crew",
    crewSize: 20,
    tankCapacityL: 0,
    hoseLengthM: 0,
    homeStation: "Endemic Shola Sector",
  },
  {
    unitId: "UNIT-08",
    callsign: "Dozer Hotel (T2)",
    startRow: 44,
    startCol: 36,
    movementSpeedMPerMin: 110,
    movementProfile: MovementProfile.TERRAIN,
    operationalCapacity: 130,
    suppressionRate: 0.72,
    cooldownMin: 15,
    nwcgType: "Type 2 Wildland Dozer",
    crewSize: 2,
    tankCapacityL: 0,
    hoseLengthM: 0,
    homeStation: "Tea Estate Yard",
  },
];

export interface ScenarioPresetSpec {
  presetId: string;
  label: string;
  severityTag: "LOW" | "MODERATE" | "HIGH" | "EXTREME";
  description: string;
  ignitionCells: Array<{ row: number; col: number }>;
  durationMinutes: number;
  windSpeedMps: number;
  windFromDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  fuelMoistureMultiplier: number;
  reserveUnitCount: number;
  randomSeed: number;
}

export const SCENARIO_PRESETS: ScenarioPresetSpec[] = [
  {
    presetId: "NILGIRIS-SW-BENCHMARK",
    label: "Nilgiris SW Wind Ridge Fire",
    severityTag: "MODERATE",
    description: "Canonical afternoon benchmark: SW upslope wind pushing toward Kundah Ridge Hamlet and Shola Relay Tower.",
    ignitionCells: [
      { row: 34, col: 36 },
      { row: 35, col: 36 },
    ],
    durationMinutes: 180,
    windSpeedMps: 9.2,
    windFromDeg: 225,
    temperatureC: 33,
    relativeHumidityPct: 24,
    fuelMoistureMultiplier: 0.85,
    reserveUnitCount: 1,
    randomSeed: 41027,
  },
  {
    presetId: "EXTREME-FOEHN-BLOWUP",
    label: "Extreme Foehn Saddle Blowup",
    severityTag: "EXTREME",
    description: "Dual-front dry windstorm (16.5 m/s, 14% RH, cured fuels) forcing LAT air tankers, indirect line, and evac alerts.",
    ignitionCells: [
      { row: 30, col: 38 },
      { row: 28, col: 41 },
      { row: 32, col: 35 },
    ],
    durationMinutes: 180,
    windSpeedMps: 16.5,
    windFromDeg: 215,
    temperatureC: 39,
    relativeHumidityPct: 14,
    fuelMoistureMultiplier: 0.56,
    reserveUnitCount: 0,
    randomSeed: 88214,
  },
  {
    presetId: "RESERVOIR-SPOT-CLUSTER",
    label: "Reservoir Flank Spot-Fire Cluster",
    severityTag: "HIGH",
    description: "Three lightning/ember spot ignitions testing multi-cluster FRP aggregation and dual safe access corridors.",
    ignitionCells: [
      { row: 42, col: 25 },
      { row: 36, col: 19 },
      { row: 27, col: 23 },
    ],
    durationMinutes: 180,
    windSpeedMps: 11.8,
    windFromDeg: 195,
    temperatureC: 35,
    relativeHumidityPct: 19,
    fuelMoistureMultiplier: 0.72,
    reserveUnitCount: 1,
    randomSeed: 55109,
  },
  {
    presetId: "OVERNIGHT-HIGH-RH",
    label: "Overnight High-RH Containment Drill",
    severityTag: "LOW",
    description: "Nocturnal moisture recovery (52% RH, 21°C, light 4.2 m/s wind) for direct-attack mop-up comparison.",
    ignitionCells: [
      { row: 38, col: 42 },
    ],
    durationMinutes: 180,
    windSpeedMps: 4.2,
    windFromDeg: 255,
    temperatureC: 21,
    relativeHumidityPct: 52,
    fuelMoistureMultiplier: 1.28,
    reserveUnitCount: 2,
    randomSeed: 19402,
  },
];

export function computeScenarioHash(
  cfg: Omit<ScenarioConfig, "configHash" | "createdAt">,
): string {
  return hashObject({
    datasetVersionId: cfg.datasetVersionId,
    ignitionCells: cfg.ignitionCells,
    durationMinutes: cfg.durationMinutes,
    timestepMinutes: cfg.timestepMinutes,
    weather: cfg.weather,
    fuelMoistureMultiplier: cfg.fuelMoistureMultiplier,
    units: cfg.units,
    strategyId: cfg.strategyId,
    reserveUnitCount: cfg.reserveUnitCount,
    objectiveWeights: cfg.objectiveWeights,
    randomSeed: cfg.randomSeed,
  });
}

export function createScenarioConfig(
  overrides: Partial<Omit<ScenarioConfig, "configHash" | "createdAt">> & {
    scenarioId: string;
    name: string;
    datasetVersionId: string;
  },
): ScenarioConfig {
  const base: Omit<ScenarioConfig, "configHash" | "createdAt"> = {
    scenarioId: overrides.scenarioId,
    name: overrides.name,
    datasetVersionId: overrides.datasetVersionId,
    ignitionCells: overrides.ignitionCells ?? [
      { row: 34, col: 36 },
      { row: 35, col: 36 },
    ],
    durationMinutes: Math.max(
      TICK_MINUTES,
      Math.round((overrides.durationMinutes ?? 180) / TICK_MINUTES) * TICK_MINUTES,
    ),
    timestepMinutes: TICK_MINUTES,
    weather: overrides.weather ?? {
      windSpeedMps: 9.2,
      windFromDeg: 225, // SW wind pushing fire NE toward Kundah Ridge Hamlet & Relay Tower
      temperatureC: 33,
      relativeHumidityPct: 24,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 4,
    },
    fuelMoistureMultiplier: overrides.fuelMoistureMultiplier ?? 0.85,
    units: overrides.units ?? DEFAULT_UNITS.map((u) => ({ ...u })),
    strategyId: overrides.strategyId ?? "OPTIMISED_L3",
    reserveUnitCount: overrides.reserveUnitCount ?? 1,
    objectiveWeights: overrides.objectiveWeights ?? { ...DEFAULT_OBJECTIVE_WEIGHTS },
    randomSeed: overrides.randomSeed ?? 41027,
  };
  return {
    ...base,
    createdAt: new Date().toISOString(),
    configHash: computeScenarioHash(base),
  };
}

export function cloneScenarioWithStrategy(
  base: ScenarioConfig,
  strategyId: DispatchStrategyId,
  scenarioIdSuffix: string,
  name: string,
): ScenarioConfig {
  return createScenarioConfig({
    ...base,
    scenarioId: `${base.scenarioId}-${scenarioIdSuffix}`,
    name,
    strategyId,
  });
}

export const STRATEGY_METADATA: Record<
  DispatchStrategyId,
  { level: string; label: string; description: string }
> = {
  NO_INTERVENTION: {
    level: "L0",
    label: "No Intervention (Baseline A)",
    description: "Natural wildfire spread with zero suppression units deployed.",
  },
  GREEDY_NEAREST: {
    level: "L1",
    label: "Basic Dispatch (Baseline B)",
    description: "Nearest available unit greedy dispatch without asset priority or reserve policy.",
  },
  PRIORITY_WEIGHTED_L2: {
    level: "L2",
    label: "Priority-Weighted Greedy",
    description: "Balances asset vulnerability, fireline intensity, travel cost, and reserve retention.",
  },
  OPTIMISED_L3: {
    level: "L3",
    label: "Optimised Assignment (Scenario C)",
    description: "Minimum-cost optimal unit-to-front matching using objective function J with reserve policy and cooldown awareness.",
  },
};
