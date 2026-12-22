# Line-by-Line Atlas: `src/lib/geoProjection.ts`

- **File**: [`src/lib/geoProjection.ts`](../../src/lib/geoProjection.ts)
- **Total Lines**: `82`
- **Imports**: `1` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `7` · **Constants**: `7`



## Imports
- `L4–L4`: `import type { DatasetVersion, GridCoord, Wgs84Bounds } from "../core/contracts";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L6–L6` | `export GRID_SIZE` | `export const GRID_SIZE = 64;` |
| `L8–L8` | `export DOMAIN_NW_LAT` | `export const DOMAIN_NW_LAT = 11.445;` |
| `L9–L9` | `export DOMAIN_NW_LNG` | `export const DOMAIN_NW_LNG = 76.662;` |
| `L10–L10` | `export CELL_DLAT` | `export const CELL_DLAT = -0.0009; // ~100 m south per row` |
| `L11–L11` | `export CELL_DLNG` | `export const CELL_DLNG = 0.00092; // ~100 m east per col` |
| `L18–L23` | `export GRID_BOUNDS_WGS84` | `export const GRID_BOUNDS_WGS84: Wgs84Bounds = {` |
| `L25–L28` | `export GRID_CENTER_WGS84` | `export const GRID_CENTER_WGS84: LatLngLiteral = {` |

## Types, Interfaces & Enums
### export interface `LatLngLiteral` (`L13–L16`)
- **Body (2 lines)**: `lat: number;`, `lng: number;`

## Function, Class & Component Breakdown
### export function `getDatasetBounds` (`L30–L32`, 3 lines)
```ts
export function getDatasetBounds(dataset?: Pick<DatasetVersion, "wgs84Bounds"> | null): Wgs84Bounds
```
- **Calls**: *(none)*

### export function `boundsCenter` (`L34–L39`, 6 lines)
```ts
export function boundsCenter(bounds: Wgs84Bounds): LatLngLiteral
```
- **Calls**: *(none)*

### export function `computeBoundsForCenter` (`L41–L51`, 11 lines)
```ts
export function computeBoundsForCenter(lat: number, lng: number, halfSizeKm = 3.2): Wgs84Bounds
```
- **Calls**: `cos`, `max`

### export function `gridToLatLng` (`L54–L61`, 8 lines)
```ts
export function gridToLatLng(row: number, col: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral
```
- **Comment**: Converts grid row/col center to WGS84 latitude/longitude for any 64x64 bounds.
- **Calls**: *(none)*

### export function `latLngToGrid` (`L64–L73`, 10 lines)
```ts
export function latLngToGrid(lat: number, lng: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): GridCoord | null
```
- **Comment**: Converts WGS84 latitude/longitude to clamped grid coordinate, or null if outside domain.
- **Calls**: `floor`

### export function `gridPathToLatLng` (`L75–L77`, 3 lines)
```ts
export function gridPathToLatLng(path: GridCoord[], bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral[]
```
- **Calls**: `gridToLatLng`, `map`

### export function `formatCoordPair` (`L79–L81`, 3 lines)
```ts
export function formatCoordPair(lat: number, lng: number): string
```
- **Calls**: `toFixed`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Canonical WGS84 geospatial projection helpers for the 64x64 EPSG:32643 Nilgiris domain.
   2 | // Matches coordinates used in src/core/dispatch.ts (NW anchor 11.445, 76.662).
   3 | 
   4 | import type { DatasetVersion, GridCoord, Wgs84Bounds } from "../core/contracts";
   5 | 
   6 | export const GRID_SIZE = 64;
   7 | 
   8 | export const DOMAIN_NW_LAT = 11.445;
   9 | export const DOMAIN_NW_LNG = 76.662;
  10 | export const CELL_DLAT = -0.0009; // ~100 m south per row
  11 | export const CELL_DLNG = 0.00092; // ~100 m east per col
  12 | 
  13 | export interface LatLngLiteral {
  14 |   lat: number;
  15 |   lng: number;
  16 | }
  17 | 
  18 | export const GRID_BOUNDS_WGS84: Wgs84Bounds = {
  19 |   north: DOMAIN_NW_LAT,
  20 |   south: DOMAIN_NW_LAT + GRID_SIZE * CELL_DLAT,
  21 |   west: DOMAIN_NW_LNG,
  22 |   east: DOMAIN_NW_LNG + GRID_SIZE * CELL_DLNG,
  23 | };
  24 | 
  25 | export const GRID_CENTER_WGS84: LatLngLiteral = {
  26 |   lat: (GRID_BOUNDS_WGS84.north + GRID_BOUNDS_WGS84.south) / 2,
  27 |   lng: (GRID_BOUNDS_WGS84.west + GRID_BOUNDS_WGS84.east) / 2,
  28 | };
  29 | 
  30 | export function getDatasetBounds(dataset?: Pick<DatasetVersion, "wgs84Bounds"> | null): Wgs84Bounds {
  31 |   return dataset?.wgs84Bounds ?? GRID_BOUNDS_WGS84;
  32 | }
  33 | 
  34 | export function boundsCenter(bounds: Wgs84Bounds): LatLngLiteral {
  35 |   return {
  36 |     lat: (bounds.north + bounds.south) / 2,
  37 |     lng: (bounds.west + bounds.east) / 2,
  38 |   };
  39 | }
  40 | 
  41 | export function computeBoundsForCenter(lat: number, lng: number, halfSizeKm = 3.2): Wgs84Bounds {
  42 |   const dLat = halfSizeKm / 111.32;
  43 |   const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  44 |   const dLng = halfSizeKm / (111.32 * cosLat);
  45 |   return {
  46 |     north: lat + dLat,
  47 |     south: lat - dLat,
  48 |     west: lng - dLng,
  49 |     east: lng + dLng,
  50 |   };
  51 | }
  52 | 
  53 | /** Converts grid row/col center to WGS84 latitude/longitude for any 64x64 bounds. */
  54 | export function gridToLatLng(row: number, col: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral {
  55 |   const dLat = (bounds.south - bounds.north) / GRID_SIZE;
  56 |   const dLng = (bounds.east - bounds.west) / GRID_SIZE;
  57 |   return {
  58 |     lat: bounds.north + (row + 0.5) * dLat,
  59 |     lng: bounds.west + (col + 0.5) * dLng,
  60 |   };
  61 | }
  62 | 
  63 | /** Converts WGS84 latitude/longitude to clamped grid coordinate, or null if outside domain. */
  64 | export function latLngToGrid(lat: number, lng: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): GridCoord | null {
  65 |   const dLat = (bounds.south - bounds.north) / GRID_SIZE;
  66 |   const dLng = (bounds.east - bounds.west) / GRID_SIZE;
  67 |   const row = Math.floor((lat - bounds.north) / dLat);
  68 |   const col = Math.floor((lng - bounds.west) / dLng);
  69 |   if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
  70 |     return null;
  71 |   }
  72 |   return { row, col };
  73 | }
  74 | 
  75 | export function gridPathToLatLng(path: GridCoord[], bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral[] {
  76 |   return path.map((pt) => gridToLatLng(pt.row, pt.col, bounds));
  77 | }
  78 | 
  79 | export function formatCoordPair(lat: number, lng: number): string {
  80 |   return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  81 | }
  82 | 
```
