// Operational Unit A* Pathfinding & Route Distance Calculator.
// Strictly enforces orthogonal (100 m) vs diagonal (141.421 m) distance,
// terrain slope costs, road speed boosts, and impassable cell avoidance.

import {
  CELL_SIZE_M,
  DIAGONAL_DIST_M,
  DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  MovementProfile,
  VegetationClass,
} from "./contracts";
import { cellIndex, inBounds } from "./rng";

export const NEIGHBOURS_8: ReadonlyArray<{ dr: number; dc: number; distM: number; dirDeg: number }> = [
  { dr: -1, dc: 0, distM: CELL_SIZE_M, dirDeg: 0 }, // N
  { dr: -1, dc: 1, distM: DIAGONAL_DIST_M, dirDeg: 45 }, // NE
  { dr: 0, dc: 1, distM: CELL_SIZE_M, dirDeg: 90 }, // E
  { dr: 1, dc: 1, distM: DIAGONAL_DIST_M, dirDeg: 135 }, // SE
  { dr: 1, dc: 0, distM: CELL_SIZE_M, dirDeg: 180 }, // S
  { dr: 1, dc: -1, distM: DIAGONAL_DIST_M, dirDeg: 225 }, // SW
  { dr: 0, dc: -1, distM: CELL_SIZE_M, dirDeg: 270 }, // W
  { dr: -1, dc: -1, distM: DIAGONAL_DIST_M, dirDeg: 315 }, // NW
];

export function isCellPassable(
  dataset: DatasetVersion,
  row: number,
  col: number,
  profile: MovementProfile,
): boolean {
  if (!inBounds(row, col, GRID_WIDTH, GRID_HEIGHT)) return false;
  if (profile === MovementProfile.AERIAL) return true;
  const idx = cellIndex(row, col);
  const veg = dataset.vegetation[idx];
  if (veg === VegetationClass.WATER) return false;
  if (veg === VegetationClass.ROCK_BARREN && profile === MovementProfile.ROAD && dataset.roads[idx] !== 1) {
    return false;
  }
  const slope = dataset.slopeDeg[idx];
  if (profile === MovementProfile.ROAD && dataset.roads[idx] !== 1 && slope > 34) {
    return false;
  }
  if (slope > 46) return false;
  return true;
}

export function stepTraversalCost(
  dataset: DatasetVersion,
  from: GridCoord,
  to: GridCoord,
  distM: number,
  profile: MovementProfile,
): number {
  if (profile === MovementProfile.AERIAL) {
    return distM;
  }
  const toIdx = cellIndex(to.row, to.col);
  const onRoad = dataset.roads[toIdx] === 1;
  const slope = dataset.slopeDeg[toIdx];
  const elevDiff = Math.abs(dataset.elevation[toIdx] - dataset.elevation[cellIndex(from.row, from.col)]);

  let mult = 1.0;
  if (onRoad) {
    mult = profile === MovementProfile.ROAD ? 0.55 : 0.7;
  } else if (profile === MovementProfile.ROAD) {
    mult = 1.65;
  } else if (profile === MovementProfile.OFFROAD) {
    mult = 1.05;
  } else {
    mult = 1.2;
  }

  // Slope/grade penalty
  mult += slope * 0.018 + (elevDiff / 100) * 0.3;
  return distM * mult;
}

export function calculateRouteDistanceM(route: GridCoord[]): number {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const dr = Math.abs(route[i].row - route[i - 1].row);
    const dc = Math.abs(route[i].col - route[i - 1].col);
    if (dr === 0 && dc === 0) continue;
    total += dr > 0 && dc > 0 ? DIAGONAL_DIST_M : CELL_SIZE_M;
  }
  return Math.round(total * 100) / 100;
}

export interface RouteResult {
  route: GridCoord[];
  distanceM: number;
  weightedCost: number;
  reachable: boolean;
}

export function findRouteAStar(
  dataset: DatasetVersion,
  start: GridCoord,
  goal: GridCoord,
  profile: MovementProfile,
  avoidCells?: Set<number>,
): RouteResult {
  if (start.row === goal.row && start.col === goal.col) {
    return { route: [start], distanceM: 0, weightedCost: 0, reachable: true };
  }
  if (!inBounds(start.row, start.col) || !inBounds(goal.row, goal.col)) {
    return { route: [], distanceM: Infinity, weightedCost: Infinity, reachable: false };
  }

  const startKey = cellIndex(start.row, start.col);
  const goalKey = cellIndex(goal.row, goal.col);

  const gScore = new Float64Array(GRID_WIDTH * GRID_HEIGHT);
  gScore.fill(Infinity);
  gScore[startKey] = 0;

  const fScore = new Float64Array(GRID_WIDTH * GRID_HEIGHT);
  fScore.fill(Infinity);

  const heuristic = (r: number, c: number) => {
    const dr = Math.abs(goal.row - r);
    const dc = Math.abs(goal.col - c);
    // Octile distance in metres scaled by minimum road factor for admissibility
    const octile =
      (Math.max(dr, dc) - Math.min(dr, dc)) * CELL_SIZE_M +
      Math.min(dr, dc) * DIAGONAL_DIST_M;
    return profile === MovementProfile.AERIAL ? octile : octile * 0.55;
  };

  fScore[startKey] = heuristic(start.row, start.col);

  const cameFrom = new Int32Array(GRID_WIDTH * GRID_HEIGHT);
  cameFrom.fill(-1);

  const closed = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
  const openSet: number[] = [startKey];

  let expansions = 0;
  const maxExpansions = 4096 * 2;

  while (openSet.length > 0 && expansions < maxExpansions) {
    expansions++;
    // Pick lowest fScore node
    let bestIdx = 0;
    let bestF = fScore[openSet[0]];
    for (let i = 1; i < openSet.length; i++) {
      const f = fScore[openSet[i]];
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = openSet[bestIdx];
    openSet[bestIdx] = openSet[openSet.length - 1];
    openSet.pop();

    if (current === goalKey) {
      const path: GridCoord[] = [];
      let curr = current;
      while (curr !== -1) {
        path.push({ row: Math.floor(curr / GRID_WIDTH), col: curr % GRID_WIDTH });
        if (curr === startKey) break;
        curr = cameFrom[curr];
      }
      path.reverse();
      return {
        route: path,
        distanceM: calculateRouteDistanceM(path),
        weightedCost: Math.round(gScore[goalKey] * 100) / 100,
        reachable: true,
      };
    }

    if (closed[current]) continue;
    closed[current] = 1;

    const cr = Math.floor(current / GRID_WIDTH);
    const cc = current % GRID_WIDTH;

    for (const n of NEIGHBOURS_8) {
      const nr = cr + n.dr;
      const nc = cc + n.dc;
      if (!inBounds(nr, nc)) continue;
      const nKey = cellIndex(nr, nc);
      if (closed[nKey]) continue;

      // Allow reaching the goal cell even if it's actively burning/bordering impassable
      if (nKey !== goalKey) {
        if (!isCellPassable(dataset, nr, nc, profile)) continue;
      }

      let stepCost = stepTraversalCost(dataset, { row: cr, col: cc }, { row: nr, col: nc }, n.distM, profile);
      // Light penalty to route around active burning interior unless it is the destination
      if (avoidCells && nKey !== goalKey && avoidCells.has(nKey)) {
        stepCost += 120;
      }

      const tentativeG = gScore[current] + stepCost;
      if (tentativeG < gScore[nKey]) {
        cameFrom[nKey] = current;
        gScore[nKey] = tentativeG;
        fScore[nKey] = tentativeG + heuristic(nr, nc);
        openSet.push(nKey);
      }
    }
  }

  return { route: [], distanceM: Infinity, weightedCost: Infinity, reachable: false };
}
