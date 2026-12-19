// Canonical WGS84 geospatial projection helpers for the 64x64 EPSG:32643 Nilgiris domain.
// Matches coordinates used in src/core/dispatch.ts (NW anchor 11.445, 76.662).

import type { DatasetVersion, GridCoord, Wgs84Bounds } from "../core/contracts";

export const GRID_SIZE = 64;

export const DOMAIN_NW_LAT = 11.445;
export const DOMAIN_NW_LNG = 76.662;
export const CELL_DLAT = -0.0009; // ~100 m south per row
export const CELL_DLNG = 0.00092; // ~100 m east per col

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export const GRID_BOUNDS_WGS84: Wgs84Bounds = {
  north: DOMAIN_NW_LAT,
  south: DOMAIN_NW_LAT + GRID_SIZE * CELL_DLAT,
  west: DOMAIN_NW_LNG,
  east: DOMAIN_NW_LNG + GRID_SIZE * CELL_DLNG,
};

export const GRID_CENTER_WGS84: LatLngLiteral = {
  lat: (GRID_BOUNDS_WGS84.north + GRID_BOUNDS_WGS84.south) / 2,
  lng: (GRID_BOUNDS_WGS84.west + GRID_BOUNDS_WGS84.east) / 2,
};

export function getDatasetBounds(dataset?: Pick<DatasetVersion, "wgs84Bounds"> | null): Wgs84Bounds {
  return dataset?.wgs84Bounds ?? GRID_BOUNDS_WGS84;
}

export function boundsCenter(bounds: Wgs84Bounds): LatLngLiteral {
  return {
    lat: (bounds.north + bounds.south) / 2,
    lng: (bounds.west + bounds.east) / 2,
  };
}

export function computeBoundsForCenter(lat: number, lng: number, halfSizeKm = 3.2): Wgs84Bounds {
  const dLat = halfSizeKm / 111.32;
  const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const dLng = halfSizeKm / (111.32 * cosLat);
  return {
    north: lat + dLat,
    south: lat - dLat,
    west: lng - dLng,
    east: lng + dLng,
  };
}

/** Converts grid row/col center to WGS84 latitude/longitude for any 64x64 bounds. */
export function gridToLatLng(row: number, col: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral {
  const dLat = (bounds.south - bounds.north) / GRID_SIZE;
  const dLng = (bounds.east - bounds.west) / GRID_SIZE;
  return {
    lat: bounds.north + (row + 0.5) * dLat,
    lng: bounds.west + (col + 0.5) * dLng,
  };
}

/** Converts WGS84 latitude/longitude to clamped grid coordinate, or null if outside domain. */
export function latLngToGrid(lat: number, lng: number, bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): GridCoord | null {
  const dLat = (bounds.south - bounds.north) / GRID_SIZE;
  const dLng = (bounds.east - bounds.west) / GRID_SIZE;
  const row = Math.floor((lat - bounds.north) / dLat);
  const col = Math.floor((lng - bounds.west) / dLng);
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
    return null;
  }
  return { row, col };
}

export function gridPathToLatLng(path: GridCoord[], bounds: Wgs84Bounds = GRID_BOUNDS_WGS84): LatLngLiteral[] {
  return path.map((pt) => gridToLatLng(pt.row, pt.col, bounds));
}

export function formatCoordPair(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
