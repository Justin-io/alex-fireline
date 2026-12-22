# Line-by-Line Atlas: `src/core/routing.ts`

- **File**: [`src/core/routing.ts`](../../src/core/routing.ts)
- **Total Lines**: `214`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `4` · **Constants**: `1`



## Imports
- `L5–L14`: `import {   CELL_SIZE_M,   DIAGONAL_DIST_M,   DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   MovementProfile,   VegetationClass, } fr`
- `L15–L15`: `import { cellIndex, inBounds } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L17–L17` | `export NEIGHBOURS_8` | `export const NEIGHBOURS_8: ReadonlyArray<{ dr: number; dc: number; distM: number; dirDeg: number }> ` |

## Types, Interfaces & Enums
### export interface `RouteResult` (`L92–L97`)
- **Body (4 lines)**: `route: GridCoord[];`, `distanceM: number;`, `weightedCost: number;`, `reachable: boolean;`

## Function, Class & Component Breakdown
### export function `isCellPassable` (`L28–L48`, 21 lines)
```ts
export function isCellPassable(
  dataset: DatasetVersion,
  row: number,
  col: number,
  profile: MovementProfile,
): boolean
```
- **Calls**: `cellIndex`, `inBounds`

### export function `stepTraversalCost` (`L50–L79`, 30 lines)
```ts
export function stepTraversalCost(
  dataset: DatasetVersion,
  from: GridCoord,
  to: GridCoord,
  distM: number,
  profile: MovementProfile,
): number
```
- **Calls**: `abs`, `cellIndex`

### export function `calculateRouteDistanceM` (`L81–L90`, 10 lines)
```ts
export function calculateRouteDistanceM(route: GridCoord[]): number
```
- **Calls**: `abs`, `round`

### export function `findRouteAStar` (`L99–L213`, 115 lines)
```ts
export function findRouteAStar(
  dataset: DatasetVersion,
  start: GridCoord,
  goal: GridCoord,
  profile: MovementProfile,
  avoidCells?: Set<number>,
): RouteResult
```
- **Calls**: `Float64Array`, `Int32Array`, `Uint8Array`, `abs`, `calculateRouteDistanceM`, `cellIndex`, `fill`, `floor`, `has`, `heuristic`, `inBounds`, `isCellPassable`, `max`, `min`, `pop`, `push`, `reverse`, `round`, `stepTraversalCost`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Operational Unit A* Pathfinding & Route Distance Calculator.
   2 | // Strictly enforces orthogonal (100 m) vs diagonal (141.421 m) distance,
   3 | // terrain slope costs, road speed boosts, and impassable cell avoidance.
   4 | 
   5 | import {
   6 |   CELL_SIZE_M,
   7 |   DIAGONAL_DIST_M,
   8 |   DatasetVersion,
   9 |   GRID_HEIGHT,
  10 |   GRID_WIDTH,
  11 |   GridCoord,
  12 |   MovementProfile,
  13 |   VegetationClass,
  14 | } from "./contracts";
  15 | import { cellIndex, inBounds } from "./rng";
  16 | 
  17 | export const NEIGHBOURS_8: ReadonlyArray<{ dr: number; dc: number; distM: number; dirDeg: number }> = [
  18 |   { dr: -1, dc: 0, distM: CELL_SIZE_M, dirDeg: 0 }, // N
  19 |   { dr: -1, dc: 1, distM: DIAGONAL_DIST_M, dirDeg: 45 }, // NE
  20 |   { dr: 0, dc: 1, distM: CELL_SIZE_M, dirDeg: 90 }, // E
  21 |   { dr: 1, dc: 1, distM: DIAGONAL_DIST_M, dirDeg: 135 }, // SE
  22 |   { dr: 1, dc: 0, distM: CELL_SIZE_M, dirDeg: 180 }, // S
  23 |   { dr: 1, dc: -1, distM: DIAGONAL_DIST_M, dirDeg: 225 }, // SW
  24 |   { dr: 0, dc: -1, distM: CELL_SIZE_M, dirDeg: 270 }, // W
  25 |   { dr: -1, dc: -1, distM: DIAGONAL_DIST_M, dirDeg: 315 }, // NW
  26 | ];
  27 | 
  28 | export function isCellPassable(
  29 |   dataset: DatasetVersion,
  30 |   row: number,
  31 |   col: number,
  32 |   profile: MovementProfile,
  33 | ): boolean {
  34 |   if (!inBounds(row, col, GRID_WIDTH, GRID_HEIGHT)) return false;
  35 |   if (profile === MovementProfile.AERIAL) return true;
  36 |   const idx = cellIndex(row, col);
  37 |   const veg = dataset.vegetation[idx];
  38 |   if (veg === VegetationClass.WATER) return false;
  39 |   if (veg === VegetationClass.ROCK_BARREN && profile === MovementProfile.ROAD && dataset.roads[idx] !== 1) {
  40 |     return false;
  41 |   }
  42 |   const slope = dataset.slopeDeg[idx];
  43 |   if (profile === MovementProfile.ROAD && dataset.roads[idx] !== 1 && slope > 34) {
  44 |     return false;
  45 |   }
  46 |   if (slope > 46) return false;
  47 |   return true;
  48 | }
  49 | 
  50 | export function stepTraversalCost(
  51 |   dataset: DatasetVersion,
  52 |   from: GridCoord,
  53 |   to: GridCoord,
  54 |   distM: number,
  55 |   profile: MovementProfile,
  56 | ): number {
  57 |   if (profile === MovementProfile.AERIAL) {
  58 |     return distM;
  59 |   }
  60 |   const toIdx = cellIndex(to.row, to.col);
  61 |   const onRoad = dataset.roads[toIdx] === 1;
  62 |   const slope = dataset.slopeDeg[toIdx];
  63 |   const elevDiff = Math.abs(dataset.elevation[toIdx] - dataset.elevation[cellIndex(from.row, from.col)]);
  64 | 
  65 |   let mult = 1.0;
  66 |   if (onRoad) {
  67 |     mult = profile === MovementProfile.ROAD ? 0.55 : 0.7;
  68 |   } else if (profile === MovementProfile.ROAD) {
  69 |     mult = 1.65;
  70 |   } else if (profile === MovementProfile.OFFROAD) {
  71 |     mult = 1.05;
  72 |   } else {
  73 |     mult = 1.2;
  74 |   }
  75 | 
  76 |   // Slope/grade penalty
  77 |   mult += slope * 0.018 + (elevDiff / 100) * 0.3;
  78 |   return distM * mult;
  79 | }
  80 | 
  81 | export function calculateRouteDistanceM(route: GridCoord[]): number {
  82 |   let total = 0;
  83 |   for (let i = 1; i < route.length; i++) {
  84 |     const dr = Math.abs(route[i].row - route[i - 1].row);
  85 |     const dc = Math.abs(route[i].col - route[i - 1].col);
  86 |     if (dr === 0 && dc === 0) continue;
  87 |     total += dr > 0 && dc > 0 ? DIAGONAL_DIST_M : CELL_SIZE_M;
  88 |   }
  89 |   return Math.round(total * 100) / 100;
  90 | }
  91 | 
  92 | export interface RouteResult {
  93 |   route: GridCoord[];
  94 |   distanceM: number;
  95 |   weightedCost: number;
  96 |   reachable: boolean;
  97 | }
  98 | 
  99 | export function findRouteAStar(
 100 |   dataset: DatasetVersion,
 101 |   start: GridCoord,
 102 |   goal: GridCoord,
 103 |   profile: MovementProfile,
 104 |   avoidCells?: Set<number>,
 105 | ): RouteResult {
 106 |   if (start.row === goal.row && start.col === goal.col) {
 107 |     return { route: [start], distanceM: 0, weightedCost: 0, reachable: true };
 108 |   }
 109 |   if (!inBounds(start.row, start.col) || !inBounds(goal.row, goal.col)) {
 110 |     return { route: [], distanceM: Infinity, weightedCost: Infinity, reachable: false };
 111 |   }
 112 | 
 113 |   const startKey = cellIndex(start.row, start.col);
 114 |   const goalKey = cellIndex(goal.row, goal.col);
 115 | 
 116 |   const gScore = new Float64Array(GRID_WIDTH * GRID_HEIGHT);
 117 |   gScore.fill(Infinity);
 118 |   gScore[startKey] = 0;
 119 | 
 120 |   const fScore = new Float64Array(GRID_WIDTH * GRID_HEIGHT);
 121 |   fScore.fill(Infinity);
 122 | 
 123 |   const heuristic = (r: number, c: number) => {
 124 |     const dr = Math.abs(goal.row - r);
 125 |     const dc = Math.abs(goal.col - c);
 126 |     // Octile distance in metres scaled by minimum road factor for admissibility
 127 |     const octile =
 128 |       (Math.max(dr, dc) - Math.min(dr, dc)) * CELL_SIZE_M +
 129 |       Math.min(dr, dc) * DIAGONAL_DIST_M;
 130 |     return profile === MovementProfile.AERIAL ? octile : octile * 0.55;
 131 |   };
 132 | 
 133 |   fScore[startKey] = heuristic(start.row, start.col);
 134 | 
 135 |   const cameFrom = new Int32Array(GRID_WIDTH * GRID_HEIGHT);
 136 |   cameFrom.fill(-1);
 137 | 
 138 |   const closed = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
 139 |   const openSet: number[] = [startKey];
 140 | 
 141 |   let expansions = 0;
 142 |   const maxExpansions = 4096 * 2;
 143 | 
 144 |   while (openSet.length > 0 && expansions < maxExpansions) {
 145 |     expansions++;
 146 |     // Pick lowest fScore node
 147 |     let bestIdx = 0;
 148 |     let bestF = fScore[openSet[0]];
 149 |     for (let i = 1; i < openSet.length; i++) {
 150 |       const f = fScore[openSet[i]];
 151 |       if (f < bestF) {
 152 |         bestF = f;
 153 |         bestIdx = i;
 154 |       }
 155 |     }
 156 | 
 157 |     const current = openSet[bestIdx];
 158 |     openSet[bestIdx] = openSet[openSet.length - 1];
 159 |     openSet.pop();
 160 | 
 161 |     if (current === goalKey) {
 162 |       const path: GridCoord[] = [];
 163 |       let curr = current;
 164 |       while (curr !== -1) {
 165 |         path.push({ row: Math.floor(curr / GRID_WIDTH), col: curr % GRID_WIDTH });
 166 |         if (curr === startKey) break;
 167 |         curr = cameFrom[curr];
 168 |       }
 169 |       path.reverse();
 170 |       return {
 171 |         route: path,
 172 |         distanceM: calculateRouteDistanceM(path),
 173 |         weightedCost: Math.round(gScore[goalKey] * 100) / 100,
 174 |         reachable: true,
 175 |       };
 176 |     }
 177 | 
 178 |     if (closed[current]) continue;
 179 |     closed[current] = 1;
 180 | 
 181 |     const cr = Math.floor(current / GRID_WIDTH);
 182 |     const cc = current % GRID_WIDTH;
 183 | 
 184 |     for (const n of NEIGHBOURS_8) {
 185 |       const nr = cr + n.dr;
 186 |       const nc = cc + n.dc;
 187 |       if (!inBounds(nr, nc)) continue;
 188 |       const nKey = cellIndex(nr, nc);
 189 |       if (closed[nKey]) continue;
 190 | 
 191 |       // Allow reaching the goal cell even if it's actively burning/bordering impassable
 192 |       if (nKey !== goalKey) {
 193 |         if (!isCellPassable(dataset, nr, nc, profile)) continue;
 194 |       }
 195 | 
 196 |       let stepCost = stepTraversalCost(dataset, { row: cr, col: cc }, { row: nr, col: nc }, n.distM, profile);
 197 |       // Light penalty to route around active burning interior unless it is the destination
 198 |       if (avoidCells && nKey !== goalKey && avoidCells.has(nKey)) {
 199 |         stepCost += 120;
 200 |       }
 201 | 
 202 |       const tentativeG = gScore[current] + stepCost;
 203 |       if (tentativeG < gScore[nKey]) {
 204 |         cameFrom[nKey] = current;
 205 |         gScore[nKey] = tentativeG;
 206 |         fScore[nKey] = tentativeG + heuristic(nr, nc);
 207 |         openSet.push(nKey);
 208 |       }
 209 |     }
 210 |   }
 211 | 
 212 |   return { route: [], distanceM: Infinity, weightedCost: Infinity, reachable: false };
 213 | }
 214 | 
```
