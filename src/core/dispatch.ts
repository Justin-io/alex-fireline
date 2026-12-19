// Autonomous Wildfire Tactical Intelligence & Firefighter Dispatch Engine.
// Implements peer-reviewed wildland fire science formulas strictly deterministically:
//   - Byram (1959) flame length: L = 0.0775 * I^0.46
//   - Butler & Cohen (1998) safety zone radius: SSD = 4 * L (7.0 kW/m² radiative threshold)
//   - NWCG Hauling Chart intensity thresholds (<350, 350-1750, 1750-3500, >3500 kW/m)
//   - USGS Key & Benson (dNBR) burn severity classification (0.10, 0.27, 0.44, 0.66)
//   - Dual-route safe ingress/egress A* corridor calculation avoiding active fire & steep traps

import {
  CELL_SIZE_M,
  DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  MovementProfile,
  FirmsHotspot,
  SimulationRun,
  TickSnapshot,
  WaterStagingPoint,
} from "./contracts";
import { buildWeatherSeries } from "./dataset";
import { cellIndex, inBounds, round2 } from "./rng";
import { findRouteAStar } from "./routing";

export type NwcgIntensityClass = "LOW" | "MODERATE" | "HIGH" | "EXTREME";
export type DnbrSeverityClass = "UNBURNED" | "LOW" | "MODERATE_LOW" | "MODERATE_HIGH" | "HIGH";

export interface AccessCorridor {
  corridorId: string;
  label: string;
  role: "PRIMARY" | "BACKUP" | "EVAC_EGRESS";
  stagingName: string;
  start: GridCoord;
  stagingGoal: GridCoord;
  route: GridCoord[];
  distanceM: number;
  etaMinutes: number;
  roadCoveragePct: number;
  pavedPct: number;
  gravelPct: number;
  offroadPct: number;
  maxSlopeDeg: number;
  minFireClearanceM: number;
  slopeTrapWarning: boolean;
  status: "CLEAR" | "CAUTION" | "BLOCKED";
  rationale: string;
}

export interface ResourceDispatchLine {
  resourceType: string;
  unitClass: "ENGINE" | "HAND_CREW" | "AERIAL" | "HEAVY";
  quantity: number;
  personnelPerUnit: number;
  totalPersonnel: number;
  lineProdRateMPerHr: number;
  triggerReason: string;
}

export interface FireClusterSummary {
  clusterId: string;
  cellCount: number;
  centroid: GridCoord;
  peakIntensityKwM: number;
  estimatedFrpMw: number;
  densityRating: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

export interface ExposedAssetAlert {
  assetId: string;
  name: string;
  type: string;
  coord: GridCoord;
  etaMinutes: number | null;
  distanceToFireM: number;
  priorityWeight: number;
  populationAtRisk: number;
  structuresCount: number;
  evacuationTimeMin: number;
  action: "IMMEDIATE_EVAC" | "STRUCTURE_DEFENSE" | "MONITOR";
}

export interface MicroMetTelemetry {
  temperatureC: number;
  relativeHumidityPct: number;
  windSpeedMps: number;
  windGustMps: number;
  windFromDeg: number;
  vpdKpa: number;
  hainesIndex: number;
  avgDeadFuelMoisture1hPct: number;
  avgCanopyCoverPct: number;
}

export interface RankedWaterStagingPoint extends WaterStagingPoint {
  distanceToFireM: number;
}

export interface AutonomousDispatchPlan {
  generatedAt: string;
  runId: string;
  tick: number;
  simulatedMinutes: number;
  sourceMode: "LOCAL_DETERMINISTIC_ENGINE";
  // Fire density & energy
  burningCells: number;
  ignitedCells: number;
  burnedCells: number;
  affectedAreaHa: number;
  peakIntensityKwM: number;
  avgBurningIntensityKwM: number;
  totalEstimatedFrpMw: number;
  frpDensityMwPerHa: number;
  byramFlameLengthM: number;
  butlerCohenSsdM: number;
  slopeConvectiveWarning: boolean;
  nwcgClass: NwcgIntensityClass;
  attackPosture: string;
  fireClusters: FireClusterSummary[];
  dnbrBreakdownHa: Record<DnbrSeverityClass, number>;
  dnbrGrid: number[]; // length 4096 derived dNBR proxy values (-0.1..0.9)
  // Potentially affected horizons
  potentially60mHa: number;
  potentially120mHa: number;
  potentially180mHa: number;
  exposedAssets: ExposedAssetAlert[];
  // Clear routes & escape corridors
  corridors: AccessCorridor[];
  // Resource sizing & autonomous callout
  activePerimeterM: number;
  estimatedGrowthMPerHr: number;
  requiredLineProdMPerHr: number;
  resources: ResourceDispatchLine[];
  totalPersonnel: number;
  latAirTankerTriggered: boolean;
  lces: {
    lookouts: string;
    communications: string;
    escapeRoutesCount: number;
    safetyZoneRadiusM: number;
    safetyZoneNote: string;
  };
  calloutOrderText: string;
  microMet: MicroMetTelemetry;
  firmsDetections: FirmsHotspot[];
  waterStagingPoints: RankedWaterStagingPoint[];
  totalPopulationAtRisk: number;
}

export function computeByramFlameLengthM(intensityKwM: number): number {
  if (!Number.isFinite(intensityKwM) || intensityKwM <= 0) return 0;
  return round2(0.0775 * Math.pow(intensityKwM, 0.46));
}

export function computeSafetyZoneRadiusM(flameLengthM: number, slopeDeg: number): {
  radiusM: number;
  slopeConvectiveWarning: boolean;
} {
  // Butler & Cohen (1998): 4x flame height on flat ground for <= 7.0 kW/m^2 radiative heat
  const base = Math.max(15, flameLengthM * 4);
  const slopeConvectiveWarning = slopeDeg > 15;
  // Add conservative convective safety margin on steep slopes (> 15 deg)
  const factor = slopeConvectiveWarning ? 1 + Math.min(1.0, (slopeDeg - 15) * 0.04) : 1;
  return {
    radiusM: Math.round(base * factor),
    slopeConvectiveWarning,
  };
}

export function classifyIntensityNwcg(intensityKwM: number): {
  nwcgClass: NwcgIntensityClass;
  attackPosture: string;
} {
  if (intensityKwM > 3500) {
    return {
      nwcgClass: "EXTREME",
      attackPosture: "Indirect containment only, structure defense, evacuation, full ICS Type 2/3 escalation",
    };
  }
  if (intensityKwM >= 1750) {
    return {
      nwcgClass: "HIGH",
      attackPosture: "Parallel/indirect attack — Hotshot crews and LAT retardant drops required",
    };
  }
  if (intensityKwM >= 350) {
    return {
      nwcgClass: "MODERATE",
      attackPosture: "Direct head attack unsafe for hand tools — Type 3 engines, dozers, and helitack buckets",
    };
  }
  return {
    nwcgClass: "LOW",
    attackPosture: "Direct attack feasible with Type 6/3 engines, portable pumps, and hand crews",
  };
}

export function classifyDnbrSeverity(dnbr: number): DnbrSeverityClass {
  if (dnbr > 0.66) return "HIGH";
  if (dnbr >= 0.44) return "MODERATE_HIGH";
  if (dnbr >= 0.27) return "MODERATE_LOW";
  if (dnbr >= 0.1) return "LOW";
  return "UNBURNED";
}

function estimateCellFrpMw(intensityKwM: number, fireStateCode: number): number {
  if (fireStateCode === 0 || fireStateCode === 4) return 0;
  // Convert fireline intensity (kW/m) across a 100m cell front to approximate MW radiative component (~18% radiative fraction)
  if (fireStateCode === 2) return round2((intensityKwM * CELL_SIZE_M * 0.18) / 1000);
  if (fireStateCode === 1) return round2(Math.max(1.2, (intensityKwM * CELL_SIZE_M * 0.08) / 1000));
  return 0;
}

function clusterActiveFireCells(snap: TickSnapshot): FireClusterSummary[] {
  const visited = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
  const clusters: FireClusterSummary[] = [];

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const startIdx = cellIndex(r, c);
      if (visited[startIdx]) continue;
      const fs = snap.fireStates[startIdx];
      if (fs !== 1 && fs !== 2) continue;

      const queue = [startIdx];
      visited[startIdx] = 1;
      let sumR = 0;
      let sumC = 0;
      let count = 0;
      let peakI = 0;
      let sumFrp = 0;

      while (queue.length > 0) {
        const curr = queue.pop()!;
        const cr = Math.floor(curr / GRID_WIDTH);
        const cc = curr % GRID_WIDTH;
        sumR += cr;
        sumC += cc;
        count++;
        peakI = Math.max(peakI, snap.intensities[curr]);
        sumFrp += estimateCellFrpMw(snap.intensities[curr], snap.fireStates[curr]);

        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (!inBounds(nr, nc)) continue;
            const nIdx = cellIndex(nr, nc);
            if (!visited[nIdx] && (snap.fireStates[nIdx] === 1 || snap.fireStates[nIdx] === 2)) {
              visited[nIdx] = 1;
              queue.push(nIdx);
            }
          }
        }
      }

      const densityRating: FireClusterSummary["densityRating"] =
        sumFrp >= 120 || peakI > 3000
          ? "CRITICAL"
          : sumFrp >= 45 || peakI > 1600
            ? "HIGH"
            : sumFrp >= 12
              ? "MEDIUM"
              : "LOW";

      clusters.push({
        clusterId: `CLU-${String(clusters.length + 1).padStart(2, "0")}`,
        cellCount: count,
        centroid: { row: Math.round(sumR / count), col: Math.round(sumC / count) },
        peakIntensityKwM: Math.round(peakI),
        estimatedFrpMw: round2(sumFrp),
        densityRating,
      });
    }
  }

  return clusters.sort((a, b) => b.estimatedFrpMw - a.estimatedFrpMw).slice(0, 6);
}

function minDistanceToFireCellsM(coord: GridCoord, fireCoords: GridCoord[]): number {
  if (fireCoords.length === 0) return 9999;
  let best = Infinity;
  for (const f of fireCoords) {
    const d = Math.hypot(coord.row - f.row, coord.col - f.col) * CELL_SIZE_M;
    if (d < best) best = d;
  }
  return Math.round(best);
}

function findSafeStagingGoal(
  dataset: DatasetVersion,
  anchor: GridCoord,
  fireCoords: GridCoord[],
  safeBufferM: number,
): GridCoord {
  // Choose a passable road/flat anchor cell close to the fire perimeter yet safely outside SSD buffer
  const targetDistM = Math.max(400, safeBufferM + 250);
  let bestCoord: GridCoord = { row: 34, col: 36 };
  let bestScore = Infinity;

  if (fireCoords.length === 0) return { row: 32, col: 32 };

  for (let r = 2; r < GRID_HEIGHT - 2; r += 2) {
    for (let c = 2; c < GRID_WIDTH - 2; c += 2) {
      const idx = cellIndex(r, c);
      if (dataset.waterSources[idx] === 1 || dataset.slopeDeg[idx] > 28) continue;
      const distFire = minDistanceToFireCellsM({ row: r, col: c }, fireCoords);
      if (distFire < Math.max(250, safeBufferM)) continue;
      const distFromAnchor = Math.hypot(r - anchor.row, c - anchor.col) * CELL_SIZE_M;
      const roadBonus = dataset.roads[idx] === 1 ? -450 : 0;
      const score = Math.abs(distFire - targetDistM) * 1.4 + distFromAnchor * 0.25 + roadBonus;
      if (score < bestScore) {
        bestScore = score;
        bestCoord = { row: r, col: c };
      }
    }
  }
  return bestCoord;
}

export function analyzeFireIntelligenceAndDispatch(
  dataset: DatasetVersion,
  run: SimulationRun,
  tickIndex?: number,
): AutonomousDispatchPlan {
  const safeIdx =
    tickIndex !== undefined
      ? Math.max(0, Math.min(run.snapshots.length - 1, tickIndex))
      : run.snapshots.length - 1;
  const snap = run.snapshots[safeIdx];

  const activeFireCoords: GridCoord[] = [];
  const avoidSet = new Set<number>();
  let burningCells = 0;
  let ignitedCells = 0;
  let burnedCells = 0;
  let sumBurningIntensity = 0;
  let peakIntensityKwM = 0;
  let totalEstimatedFrpMw = 0;
  let activePerimeterEdges = 0;
  let maxFireSlopeDeg = 0;

  let potentially60mHa = 0;
  let potentially120mHa = 0;
  let potentially180mHa = 0;

  const dnbrBreakdownHa: Record<DnbrSeverityClass, number> = {
    UNBURNED: 0,
    LOW: 0,
    MODERATE_LOW: 0,
    MODERATE_HIGH: 0,
    HIGH: 0,
  };
  const dnbrGrid = new Array<number>(GRID_WIDTH * GRID_HEIGHT).fill(0);

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      const idx = cellIndex(r, c);
      const fs = snap.fireStates[idx];
      const inten = snap.intensities[idx];
      const eta = snap.arrivalTimeMin[idx];

      // Arrival horizon rings (excluding already burned/burning)
      if (fs === 0 && eta !== null) {
        const delta = eta - snap.simulatedMinutes;
        if (delta >= 0 && delta <= 60) potentially60mHa++;
        if (delta >= 0 && delta <= 120) potentially120mHa++;
        if (delta >= 0 && delta <= 180) potentially180mHa++;
      }

      // Derive Sentinel-2 dNBR proxy strictly from modelled fuel consumption fraction
      const initFuel = Math.max(0.05, dataset.fuelLoad[idx]);
      const consumedFrac = Math.max(0, Math.min(1, 1 - snap.remainingFuel[idx] / initFuel));
      let dnbr = 0;
      if (fs === 3) {
        dnbr = round2(0.18 + consumedFrac * 0.68);
      } else if (fs === 2) {
        dnbr = round2(0.16 + consumedFrac * 0.56);
      } else if (fs === 1) {
        dnbr = round2(0.12 + consumedFrac * 0.25);
      } else if (dataset.waterSources[idx] === 1) {
        dnbr = -0.04;
      }
      dnbrGrid[idx] = dnbr;
      dnbrBreakdownHa[classifyDnbrSeverity(dnbr)]++;

      if (fs === 3) burnedCells++;
      if (fs === 1 || fs === 2) {
        if (fs === 2) {
          burningCells++;
          sumBurningIntensity += inten;
        } else {
          ignitedCells++;
        }
        activeFireCoords.push({ row: r, col: c });
        peakIntensityKwM = Math.max(peakIntensityKwM, inten);
        maxFireSlopeDeg = Math.max(maxFireSlopeDeg, dataset.slopeDeg[idx]);
        totalEstimatedFrpMw += estimateCellFrpMw(inten, fs);

        // Build fire + 2-cell radiant buffer avoidance mask for safe access routing
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc)) avoidSet.add(cellIndex(nr, nc));
          }
        }

        // Count exposed perimeter edges touching unburned cells
        const neighbors = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        for (const [nr, nc] of neighbors) {
          if (inBounds(nr, nc) && snap.fireStates[cellIndex(nr, nc)] === 0) {
            activePerimeterEdges++;
          }
        }
      }
    }
  }

  // Fallback peak intensity if viewing final tick post-containment
  const effectiveIntensityKwM =
    peakIntensityKwM > 0 ? peakIntensityKwM : run.metrics?.peakIntensityKwM ?? 0;
  const avgBurningIntensityKwM =
    burningCells > 0 ? Math.round(sumBurningIntensity / burningCells) : 0;
  const affectedAreaHa = burningCells + ignitedCells + burnedCells;
  const activeCount = Math.max(1, burningCells + ignitedCells);
  const frpDensityMwPerHa =
    burningCells + ignitedCells > 0 ? round2(totalEstimatedFrpMw / activeCount) : 0;

  const byramFlameLengthM = computeByramFlameLengthM(effectiveIntensityKwM);
  const { radiusM: butlerCohenSsdM, slopeConvectiveWarning } = computeSafetyZoneRadiusM(
    byramFlameLengthM,
    maxFireSlopeDeg,
  );
  const { nwcgClass, attackPosture } = classifyIntensityNwcg(effectiveIntensityKwM);
  const fireClusters = clusterActiveFireCells(snap);

  // Reference coords for route staging if fire is already extinguished
  const refFireCoords =
    activeFireCoords.length > 0 ? activeFireCoords : run.scenario.ignitionCells;

  // Compute safe ingress & egress corridors from 3 external staging gates
  const stagingDefinitions: Array<{
    id: string;
    label: string;
    stagingName: string;
    role: AccessCorridor["role"];
    start: GridCoord;
  }> = [
    {
      id: "COR-SOUTH",
      label: "South Highway Approach",
      stagingName: "South Valley Gate (Road Anchor)",
      role: "PRIMARY",
      start: { row: 60, col: 28 },
    },
    {
      id: "COR-WEST",
      label: "West Reservoir Corridor",
      stagingName: "Reservoir Base Staging",
      role: "BACKUP",
      start: { row: 48, col: 16 },
    },
    {
      id: "COR-NORTH",
      label: "North Ridge Egress Loop",
      stagingName: "North Shola Saddle",
      role: "EVAC_EGRESS",
      start: { row: 4, col: 44 },
    },
  ];

  const corridors: AccessCorridor[] = stagingDefinitions.map((def) => {
    const goal = findSafeStagingGoal(dataset, def.start, refFireCoords, butlerCohenSsdM);
    const res = findRouteAStar(dataset, def.start, goal, MovementProfile.ROAD, avoidSet);
    let roadCells = 0;
    let pavedCells = 0;
    let gravelCells = 0;
    let maxSlope = 0;
    let minClearance = 9999;

    for (const pt of res.route) {
      const idx = cellIndex(pt.row, pt.col);
      if (dataset.roads[idx] === 1) {
        roadCells++;
        const rc = dataset.roadClass?.[idx] ?? 2;
        if (rc >= 3) pavedCells++;
        else gravelCells++;
      }
      maxSlope = Math.max(maxSlope, dataset.slopeDeg[idx]);
      minClearance = Math.min(minClearance, minDistanceToFireCellsM(pt, refFireCoords));
    }
    const len = Math.max(1, res.route.length);
    const roadCoveragePct = res.route.length > 0 ? Math.round((roadCells / len) * 100) : 0;
    const pavedPct = res.route.length > 0 ? Math.round((pavedCells / len) * 100) : 0;
    const gravelPct = res.route.length > 0 ? Math.round((gravelCells / len) * 100) : 0;
    const offroadPct = res.route.length > 0 ? Math.max(0, 100 - pavedPct - gravelPct) : 0;
    const avgSpeedMPerMin = roadCoveragePct >= 50 ? 290 : 190;
    const etaMinutes = res.reachable ? Math.max(1, round2(res.distanceM / avgSpeedMPerMin)) : 0;
    const slopeTrapWarning = maxSlope > 22;

    const status: AccessCorridor["status"] = !res.reachable
      ? "BLOCKED"
      : minClearance < butlerCohenSsdM || slopeTrapWarning
        ? "CAUTION"
        : "CLEAR";

    return {
      corridorId: def.id,
      label: def.label,
      role: def.role,
      stagingName: def.stagingName,
      start: def.start,
      stagingGoal: goal,
      route: res.route,
      distanceM: Math.round(res.distanceM === Infinity ? 0 : res.distanceM),
      etaMinutes,
      roadCoveragePct,
      pavedPct,
      gravelPct,
      offroadPct,
      maxSlopeDeg: round2(maxSlope),
      minFireClearanceM: minClearance === 9999 ? 0 : minClearance,
      slopeTrapWarning,
      status,
      rationale: !res.reachable
        ? "No passable ground route outside hazard buffer"
        : status === "CLEAR"
          ? `Clear ${roadCoveragePct}% road-anchored (${pavedPct}% paved / ${gravelPct}% gravel) outside ${butlerCohenSsdM} m SSD buffer`
          : `Passable with caution — max slope ${round2(maxSlope)}° or clearance ${minClearance} m`,
    };
  });

  // Sort clear corridors first, then shortest ETA
  corridors.sort((a, b) => {
    const rank = (s: AccessCorridor["status"]) => (s === "CLEAR" ? 0 : s === "CAUTION" ? 1 : 2);
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    return a.etaMinutes - b.etaMinutes;
  });

  // Exposed assets ordered by arrival ETA
  const exposedAssets: ExposedAssetAlert[] = dataset.assets
    .map((asset) => {
      const idx = cellIndex(asset.row, asset.col);
      const rawEta = snap.arrivalTimeMin[idx];
      const etaMinutes =
        rawEta !== null ? Math.max(0, Math.round(rawEta - snap.simulatedMinutes)) : null;
      const distanceToFireM = minDistanceToFireCellsM(
        { row: asset.row, col: asset.col },
        refFireCoords,
      );
      const action: ExposedAssetAlert["action"] =
        etaMinutes !== null && etaMinutes <= 60
          ? "IMMEDIATE_EVAC"
          : (etaMinutes !== null && etaMinutes <= 150) || distanceToFireM <= 900
            ? "STRUCTURE_DEFENSE"
            : "MONITOR";
      return {
        assetId: asset.assetId,
        name: asset.name,
        type: asset.type,
        coord: { row: asset.row, col: asset.col },
        etaMinutes,
        distanceToFireM,
        priorityWeight: asset.priorityWeight,
        populationAtRisk: asset.populationAtRisk ?? 0,
        structuresCount: asset.structuresCount ?? 0,
        evacuationTimeMin: asset.evacuationTimeMin ?? 0,
        action,
      };
    })
    .sort((a, b) => (a.etaMinutes ?? 9999) - (b.etaMinutes ?? 9999));

  const totalPopulationAtRisk = exposedAssets
    .filter((a) => a.action !== "MONITOR" || (a.etaMinutes !== null && a.etaMinutes <= 180))
    .reduce((sum, a) => sum + a.populationAtRisk, 0);

  // Micro-meteorology at current tick
  const wxSeries = buildWeatherSeries(run.scenario.weather, run.totalTicks, run.randomSeed);
  const wx = wxSeries[Math.min(snap.tick, wxSeries.length - 1)] ?? wxSeries[0];
  let sum1h = 0;
  let sumCanopy = 0;
  for (const fc of refFireCoords) {
    const idx = cellIndex(fc.row, fc.col);
    sum1h += dataset.deadFuelMoisture1h?.[idx] ?? dataset.fuelMoisture[idx] * 0.65;
    sumCanopy += dataset.canopyCoverPct?.[idx] ?? 35;
  }
  const avgDeadFuelMoisture1hPct = round2((sum1h / Math.max(1, refFireCoords.length)) * 100);
  const avgCanopyCoverPct = Math.round(sumCanopy / Math.max(1, refFireCoords.length));

  const microMet: MicroMetTelemetry = {
    temperatureC: wx.temperatureC,
    relativeHumidityPct: wx.relativeHumidityPct,
    windSpeedMps: wx.windSpeedMps,
    windGustMps: wx.windGustMps,
    windFromDeg: wx.windFromDeg,
    vpdKpa: wx.vpdKpa,
    hainesIndex: wx.hainesIndex,
    avgDeadFuelMoisture1hPct,
    avgCanopyCoverPct,
  };

  // Real NASA FIRMS thermal-anomaly detections attached to the authoritative dataset
  // (never synthesized from simulation state). Datasets without FIRMS rows yield [].
  const firmsDetections: FirmsHotspot[] = (dataset.firmsDetections ?? []).map((d) => ({ ...d }));

  // Rank water staging / hydrant / dip points by distance to active front
  const waterStagingPoints: RankedWaterStagingPoint[] = (dataset.waterStagingPoints ?? [])
    .map((pt) => ({
      ...pt,
      distanceToFireM: minDistanceToFireCellsM({ row: pt.row, col: pt.col }, refFireCoords),
    }))
    .sort((a, b) => a.distanceToFireM - b.distanceToFireM);

  // Perimeter growth & NWCG Resource Sizing
  const activePerimeterM = Math.max(200, activePerimeterEdges * CELL_SIZE_M);
  const windFactor = 1 + run.scenario.weather.windSpeedMps * 0.08;
  const estimatedGrowthMPerHr = Math.round(activePerimeterM * 0.22 * windFactor);
  const requiredLineProdMPerHr = Math.round(estimatedGrowthMPerHr * 1.25);

  const resources: ResourceDispatchLine[] = [];
  if (nwcgClass === "LOW") {
    resources.push(
      {
        resourceType: "Type 6 Wildland Engine",
        unitClass: "ENGINE",
        quantity: 2,
        personnelPerUnit: 3,
        totalPersonnel: 6,
        lineProdRateMPerHr: 320,
        triggerReason: "Direct attack on low-intensity perimeter (< 350 kW/m)",
      },
      {
        resourceType: "Type 2 Hand Crew",
        unitClass: "HAND_CREW",
        quantity: 1,
        personnelPerUnit: 18,
        totalPersonnel: 18,
        lineProdRateMPerHr: 280,
        triggerReason: "Mop-up, cold trailing & anchor verification",
      },
    );
  } else if (nwcgClass === "MODERATE") {
    resources.push(
      {
        resourceType: "Type 3 Wildland Engine (4×4)",
        unitClass: "ENGINE",
        quantity: 3,
        personnelPerUnit: 4,
        totalPersonnel: 12,
        lineProdRateMPerHr: 540,
        triggerReason: "Byram flame 1.2–2.4 m; flank hose-lays & foam line",
      },
      {
        resourceType: "Type 2 IA Hand Crew",
        unitClass: "HAND_CREW",
        quantity: 2,
        personnelPerUnit: 20,
        totalPersonnel: 40,
        lineProdRateMPerHr: 420,
        triggerReason: "Containment line anchoring & spot-fire suppression",
      },
      {
        resourceType: "Helitack Bucket Pod",
        unitClass: "AERIAL",
        quantity: 1,
        personnelPerUnit: 8,
        totalPersonnel: 8,
        lineProdRateMPerHr: 350,
        triggerReason: "Head-fire cooling for ground crew safety",
      },
    );
  } else {
    resources.push(
      {
        resourceType: "Type 3 Wildland Engine (4×4)",
        unitClass: "ENGINE",
        quantity: nwcgClass === "EXTREME" ? 5 : 4,
        personnelPerUnit: 4,
        totalPersonnel: nwcgClass === "EXTREME" ? 20 : 16,
        lineProdRateMPerHr: 800,
        triggerReason: "Structure defense & indirect line holding",
      },
      {
        resourceType: "Type 1 Hotshot Crew (IHC)",
        unitClass: "HAND_CREW",
        quantity: nwcgClass === "EXTREME" ? 3 : 2,
        personnelPerUnit: 20,
        totalPersonnel: nwcgClass === "EXTREME" ? 60 : 40,
        lineProdRateMPerHr: 760,
        triggerReason: `High/Extreme intensity (${Math.round(effectiveIntensityKwM)} kW/m) — indirect burnout operations`,
      },
      {
        resourceType: "Wildland Dozer Strike Team",
        unitClass: "HEAVY",
        quantity: 2,
        personnelPerUnit: 2,
        totalPersonnel: 4,
        lineProdRateMPerHr: 900,
        triggerReason: "Rapid wide indirect fuel-break construction",
      },
      {
        resourceType: "Large Air Tanker (LAT)",
        unitClass: "AERIAL",
        quantity: nwcgClass === "EXTREME" ? 2 : 1,
        personnelPerUnit: 4,
        totalPersonnel: nwcgClass === "EXTREME" ? 8 : 4,
        lineProdRateMPerHr: 1200,
        triggerReason: `Flame length ${byramFlameLengthM} m exceeds safe direct head attack threshold`,
      },
    );
  }

  const totalPersonnel = resources.reduce((acc, r) => acc + r.totalPersonnel, 0);
  const latAirTankerTriggered = nwcgClass === "HIGH" || nwcgClass === "EXTREME";
  const clearRoutesCount = corridors.filter((c) => c.status !== "BLOCKED").length;
  const primaryRoute = corridors[0];
  const urgentAsset = exposedAssets[0];

  const calloutOrderText = [
    `ICS INITIAL DISPATCH BRIEF — ${run.runId} [LOCAL DETERMINISTIC ENGINE]`,
    `STATUS: ${nwcgClass} INTENSITY · ${affectedAreaHa} ha affected · ${potentially120mHa} ha at risk (120m)`,
    `ENERGY: Peak ${Math.round(effectiveIntensityKwM)} kW/m · Flame ${byramFlameLengthM} m · FRP ${round2(totalEstimatedFrpMw)} MW`,
    `POSTURE: ${attackPosture}`,
    `PRIMARY CLEAR ROUTE: ${primaryRoute?.label ?? "None"} (${primaryRoute?.distanceM ?? 0} m, ETA ${primaryRoute?.etaMinutes ?? 0} min, ${primaryRoute?.roadCoveragePct ?? 0}% road, ${primaryRoute?.status ?? "BLOCKED"})`,
    `BACKUP / EGRESS: ${corridors[1]?.label ?? "None"} (${corridors[1]?.status ?? "BLOCKED"})`,
    `SAFETY ZONE (Butler-Cohen 4×L): ${butlerCohenSsdM} m radius${slopeConvectiveWarning ? " + STEEP SLOPE CONVECTIVE ADVISORY" : ""}`,
    `PERSONNEL REQUEST: ${totalPersonnel} total (${resources.map((r) => `${r.quantity}× ${r.resourceType}`).join(", ")})`,
    urgentAsset
      ? `PRIORITY ASSET: ${urgentAsset.name} — ${urgentAsset.action} (ETA ${urgentAsset.etaMinutes !== null ? `${urgentAsset.etaMinutes}m` : ">180m"}, ${urgentAsset.distanceToFireM} m)`
      : `PRIORITY ASSET: None within 180 min forecast cone`,
    `SAFETY NOTE: Deterministic decision-support output only. Not connected to live emergency dispatch.`,
  ].join("\n");

  return {
    generatedAt: new Date().toISOString(),
    runId: run.runId,
    tick: snap.tick,
    simulatedMinutes: snap.simulatedMinutes,
    sourceMode: "LOCAL_DETERMINISTIC_ENGINE",
    burningCells,
    ignitedCells,
    burnedCells,
    affectedAreaHa,
    peakIntensityKwM: Math.round(effectiveIntensityKwM),
    avgBurningIntensityKwM,
    totalEstimatedFrpMw: round2(totalEstimatedFrpMw),
    frpDensityMwPerHa,
    byramFlameLengthM,
    butlerCohenSsdM,
    slopeConvectiveWarning,
    nwcgClass,
    attackPosture,
    fireClusters,
    dnbrBreakdownHa,
    dnbrGrid,
    potentially60mHa,
    potentially120mHa,
    potentially180mHa,
    exposedAssets,
    corridors,
    activePerimeterM,
    estimatedGrowthMPerHr,
    requiredLineProdMPerHr,
    resources,
    totalPersonnel,
    latAirTankerTriggered,
    lces: {
      lookouts: `Establish high-ridge visual on North Shola Saddle (4, 44) monitoring ${fireClusters.length || 1} active sector(s)`,
      communications: "Dual-channel tactical radio + offline local telemetry sync (Gemini Live decoupled)",
      escapeRoutesCount: clearRoutesCount,
      safetyZoneRadiusM: butlerCohenSsdM,
      safetyZoneNote: slopeConvectiveWarning
        ? "Terrain exceeds 15° — expand Butler-Cohen 4×L zone downslope away from chutes/draws"
        : "Standard flat-ground 4× flame height radiative threshold (7.0 kW/m²)",
    },
    calloutOrderText,
    microMet,
    firmsDetections,
    waterStagingPoints,
    totalPopulationAtRisk,
  };
}
