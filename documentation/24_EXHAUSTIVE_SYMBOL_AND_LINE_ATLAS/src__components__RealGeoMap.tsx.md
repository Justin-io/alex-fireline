# Line-by-Line Atlas: `src/components/RealGeoMap.tsx`

- **File**: [`src/components/RealGeoMap.tsx`](../../src/components/RealGeoMap.tsx)
- **Total Lines**: `1255`
- **Imports**: `11` · **Types/Interfaces/Enums**: `6` · **Functions/Classes/Components**: `6` · **Constants**: `2`



## Imports
- `L2–L2`: `import React, { useEffect, useMemo, useRef, useState } from "react";`
- `L3–L9`: `import {   APIProvider,   AdvancedMarker,   InfoWindow,   Map as GoogleMap,   useMap, } from "@vis.gl/react-google-maps";`
- `L10–L10`: `import L from "leaflet";`
- `L11–L11`: `import "leaflet/dist/leaflet.css";`
- `L12–L12`: `import { Crosshair, Layers, Loader2, LocateFixed, MapPin, ShieldAlert } from "lucide-react";`
- `L13–L18`: `import type {   DatasetVersion,   GridCoord,   TickSnapshot,   Wgs84Bounds, } from "../core/contracts";`
- `L19–L19`: `import type { AccessCorridor } from "../core/dispatch";`
- `L20–L20`: `import type { BaseLayerType, OverlayFlags } from "./FirelineMap2D";`
- `L21–L21`: `import { api, type NasaSummaryPayload } from "../lib/api";`
- `L22–L28`: `import {   boundsCenter,   getDatasetBounds,   gridPathToLatLng,   gridToLatLng,   latLngToGrid, } from "../lib/geoProjection";`
- `L29–L29`: `import { renderFireRasterDataUrl } from "../lib/fireRasterDataUrl";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L35–L37` | `OSM_TILE_SPECS` | `const OSM_TILE_SPECS: Record<` |
| `L97–L97` | `MAPS_API_KEY` | `const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string \| undefined) ?? "";` |

## Types, Interfaces & Enums
### export type `GeoEngine` (`L31–L31`)
```ts
export type GeoEngine = "google" | "osm";
```

### type `GoogleBaseType` (`L32–L32`)
```ts
type GoogleBaseType = "terrain" | "hybrid" | "roadmap";
```

### type `OsmBaseType` (`L33–L33`)
```ts
type OsmBaseType = "satellite" | "terrain" | "topo" | "street" | "dark";
```

### interface `RealGeoMapProps` (`L73–L87`)
- **Body (13 lines)**: `dataset: DatasetVersion;`, `snapshot: TickSnapshot;`, `riskLayer: number[];`, `baseLayer: BaseLayerType;`, `overlays: OverlayFlags;`, `selectedCell: GridCoord \| null;`, `onSelectCell: (coord: GridCoord) => void;`, `dark: boolean;`, `offlineMode?: boolean;`, `corridors?: AccessCorridor[];`, `dnbrGrid?: number[];`, `heightClass?: string;`, `onIngestRealLocation?: (lat: number, lng: number) => Promise`

### interface `MarkerPopupState` (`L89–L95`)
- **Body (5 lines)**: `id: string;`, `title: string;`, `subtitle: string;`, `lat: number;`, `lng: number;`

### interface `LiveLocationState` (`L119–L126`)
- **Body (6 lines)**: `lat: number;`, `lng: number;`, `accuracyM: number;`, `headingDeg: number \| null;`, `speedMps: number \| null;`, `updatedAt: number;`

## Function, Class & Component Breakdown
### class `MapsErrorBoundary` (`L99–L100`, 2 lines)


### function `haversineDistanceKm` (`L128–L137`, 10 lines)
```ts
function haversineDistanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number
```
- **Calls**: `asin`, `cos`, `min`, `sin`, `sqrt`, `toRad`

### function `unitShortCode` (`L140–L148`, 9 lines)
```ts
function unitShortCode(callsign: string, unitId: string): string
```
- **Comment**: Compact 2-character tactical badge label derived from a unit's callsign.
- **Calls**: `filter`, `replace`, `slice`, `split`, `toUpperCase`, `trim`

### function `GoogleVectorAndRasterLayers` (`L151–L164`, 14 lines)
```ts
function GoogleVectorAndRasterLayers(
```
- **Comment**: Imperative GroundOverlay + Polylines + domain box rendered inside @vis.gl/react-google-maps <Map>.
- **Calls**: *(none)*

### function `OpenSourceLeafletMap` (`L350–L369`, 20 lines)
```ts
function OpenSourceLeafletMap(
```
- **Comment**: Open-source Leaflet fallback using OpenTopoMap / OpenStreetMap tiles (or clean offline canvas when offlineMode=true).
- **Calls**: *(none)*

### export function `RealGeoMap` (`L701–L715`, 15 lines)
```ts
export function RealGeoMap(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | /// <reference types="google.maps" />
   2 | import React, { useEffect, useMemo, useRef, useState } from "react";
   3 | import {
   4 |   APIProvider,
   5 |   AdvancedMarker,
   6 |   InfoWindow,
   7 |   Map as GoogleMap,
   8 |   useMap,
   9 | } from "@vis.gl/react-google-maps";
  10 | import L from "leaflet";
  11 | import "leaflet/dist/leaflet.css";
  12 | import { Crosshair, Layers, Loader2, LocateFixed, MapPin, ShieldAlert } from "lucide-react";
  13 | import type {
  14 |   DatasetVersion,
  15 |   GridCoord,
  16 |   TickSnapshot,
  17 |   Wgs84Bounds,
  18 | } from "../core/contracts";
  19 | import type { AccessCorridor } from "../core/dispatch";
  20 | import type { BaseLayerType, OverlayFlags } from "./FirelineMap2D";
  21 | import { api, type NasaSummaryPayload } from "../lib/api";
  22 | import {
  23 |   boundsCenter,
  24 |   getDatasetBounds,
  25 |   gridPathToLatLng,
  26 |   gridToLatLng,
  27 |   latLngToGrid,
  28 | } from "../lib/geoProjection";
  29 | import { renderFireRasterDataUrl } from "../lib/fireRasterDataUrl";
  30 | 
  31 | export type GeoEngine = "google" | "osm";
  32 | type GoogleBaseType = "terrain" | "hybrid" | "roadmap";
  33 | type OsmBaseType = "satellite" | "terrain" | "topo" | "street" | "dark";
  34 | 
  35 | const OSM_TILE_SPECS: Record<
  36 |   OsmBaseType,
  37 |   { url: string; label: string; attribution: string; maxZoom: number; labelOverlayUrl?: string }
  38 | > = {
  39 |   satellite: {
  40 |     url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  41 |     labelOverlayUrl:
  42 |       "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
  43 |     label: "Satellite",
  44 |     attribution: "Imagery © Esri, Maxar, Earthstar Geographics · Boundaries © Esri",
  45 |     maxZoom: 18,
  46 |   },
  47 |   terrain: {
  48 |     url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
  49 |     label: "Terrain",
  50 |     attribution: "Tiles © Esri — Esri, USGS, NOAA, OpenStreetMap contributors",
  51 |     maxZoom: 18,
  52 |   },
  53 |   topo: {
  54 |     url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
  55 |     label: "Topo",
  56 |     attribution: "© OpenStreetMap contributors · OpenTopoMap (CC-BY-SA)",
  57 |     maxZoom: 17,
  58 |   },
  59 |   street: {
  60 |     url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  61 |     label: "Street",
  62 |     attribution: "© OpenStreetMap contributors",
  63 |     maxZoom: 19,
  64 |   },
  65 |   dark: {
  66 |     url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  67 |     label: "Dark",
  68 |     attribution: "© OpenStreetMap contributors · © CARTO",
  69 |     maxZoom: 19,
  70 |   },
  71 | };
  72 | 
  73 | interface RealGeoMapProps {
  74 |   dataset: DatasetVersion;
  75 |   snapshot: TickSnapshot;
  76 |   riskLayer: number[];
  77 |   baseLayer: BaseLayerType;
  78 |   overlays: OverlayFlags;
  79 |   selectedCell: GridCoord | null;
  80 |   onSelectCell: (coord: GridCoord) => void;
  81 |   dark: boolean;
  82 |   offlineMode?: boolean;
  83 |   corridors?: AccessCorridor[];
  84 |   dnbrGrid?: number[];
  85 |   heightClass?: string;
  86 |   onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
  87 | }
  88 | 
  89 | interface MarkerPopupState {
  90 |   id: string;
  91 |   title: string;
  92 |   subtitle: string;
  93 |   lat: number;
  94 |   lng: number;
  95 | }
  96 | 
  97 | const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? "";
  98 | 
  99 | class MapsErrorBoundary extends React.Component<
 100 |   { children: React.ReactNode; onError: (reason: string) => void },
 101 |   { hasError: boolean }
 102 | > {
 103 |   constructor(props: { children: React.ReactNode; onError: (reason: string) => void }) {
 104 |     super(props);
 105 |     this.state = { hasError: false };
 106 |   }
 107 |   static getDerivedStateFromError(): { hasError: boolean } {
 108 |     return { hasError: true };
 109 |   }
 110 |   componentDidCatch(err: Error) {
 111 |     this.props.onError(err.message || "google_maps_render_error");
 112 |   }
 113 |   render() {
 114 |     if (this.state.hasError) return null;
 115 |     return this.props.children;
 116 |   }
 117 | }
 118 | 
 119 | interface LiveLocationState {
 120 |   lat: number;
 121 |   lng: number;
 122 |   accuracyM: number;
 123 |   headingDeg: number | null;
 124 |   speedMps: number | null;
 125 |   updatedAt: number;
 126 | }
 127 | 
 128 | function haversineDistanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
 129 |   const R = 6371;
 130 |   const toRad = (d: number) => (d * Math.PI) / 180;
 131 |   const dLat = toRad(bLat - aLat);
 132 |   const dLng = toRad(bLng - aLng);
 133 |   const s1 = Math.sin(dLat / 2);
 134 |   const s2 = Math.sin(dLng / 2);
 135 |   const h = s1 * s1 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * s2 * s2;
 136 |   return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
 137 | }
 138 | 
 139 | /** Compact 2-character tactical badge label derived from a unit's callsign. */
 140 | function unitShortCode(callsign: string, unitId: string): string {
 141 |   const clean = callsign.replace(/\([^)]*\)/g, "").trim();
 142 |   const words = clean.split(/\s+/).filter(Boolean);
 143 |   if (words.length >= 2) {
 144 |     return `${words[0][0]}${words[1][0]}`.toUpperCase();
 145 |   }
 146 |   if (clean.length >= 2) return clean.slice(0, 2).toUpperCase();
 147 |   return unitId.slice(-2).toUpperCase();
 148 | }
 149 | 
 150 | /** Imperative GroundOverlay + Polylines + domain box rendered inside @vis.gl/react-google-maps <Map>. */
 151 | function GoogleVectorAndRasterLayers({
 152 |   rasterUrl,
 153 |   opacity,
 154 |   bounds,
 155 |   corridors,
 156 |   showCorridors,
 157 |   showRoutes,
 158 |   unitRoutes,
 159 |   selectedCell,
 160 |   mapTypeId,
 161 |   dark,
 162 |   liveLocation,
 163 |   panRequest,
 164 | }: {
 165 |   rasterUrl: string;
 166 |   opacity: number;
 167 |   bounds: Wgs84Bounds;
 168 |   corridors?: AccessCorridor[];
 169 |   showCorridors: boolean;
 170 |   showRoutes: boolean;
 171 |   unitRoutes: Array<{ id: string; path: GridCoord[]; color: string }>;
 172 |   selectedCell: GridCoord | null;
 173 |   mapTypeId: GoogleBaseType;
 174 |   dark: boolean;
 175 |   liveLocation: LiveLocationState | null;
 176 |   panRequest: { mode: "user" | "grid"; seq: number } | null;
 177 | }) {
 178 |   const map = useMap();
 179 |   const overlayRef = useRef<google.maps.GroundOverlay | null>(null);
 180 |   const boundaryRef = useRef<google.maps.Polygon | null>(null);
 181 |   const polylinesRef = useRef<google.maps.Polyline[]>([]);
 182 |   const selectedBoxRef = useRef<google.maps.Rectangle | null>(null);
 183 |   const accCircleRef = useRef<google.maps.Circle | null>(null);
 184 | 
 185 |   useEffect(() => {
 186 |     if (!map) return;
 187 |     if (accCircleRef.current) {
 188 |       accCircleRef.current.setMap(null);
 189 |       accCircleRef.current = null;
 190 |     }
 191 |     if (!liveLocation) return;
 192 |     accCircleRef.current = new google.maps.Circle({
 193 |       map,
 194 |       center: { lat: liveLocation.lat, lng: liveLocation.lng },
 195 |       radius: Math.max(8, liveLocation.accuracyM),
 196 |       strokeColor: "#2563eb",
 197 |       strokeOpacity: 0.7,
 198 |       strokeWeight: 1.5,
 199 |       fillColor: "#3b82f6",
 200 |       fillOpacity: 0.14,
 201 |       clickable: false,
 202 |     });
 203 |     return () => {
 204 |       accCircleRef.current?.setMap(null);
 205 |       accCircleRef.current = null;
 206 |     };
 207 |   }, [map, liveLocation]);
 208 | 
 209 |   useEffect(() => {
 210 |     if (!map || !panRequest) return;
 211 |     if (panRequest.mode === "user" && liveLocation) {
 212 |       map.panTo({ lat: liveLocation.lat, lng: liveLocation.lng });
 213 |       if ((map.getZoom() ?? 13) < 14) map.setZoom(15);
 214 |     } else if (panRequest.mode === "grid") {
 215 |       map.panTo(boundsCenter(bounds));
 216 |       map.setZoom(13);
 217 |     }
 218 |   }, [map, panRequest, liveLocation, bounds]);
 219 | 
 220 |   useEffect(() => {
 221 |     if (!map) return;
 222 |     map.setMapTypeId(mapTypeId);
 223 |   }, [map, mapTypeId]);
 224 | 
 225 |   useEffect(() => {
 226 |     if (!map) return;
 227 |     if (boundaryRef.current) {
 228 |       boundaryRef.current.setMap(null);
 229 |     }
 230 |     const poly = new google.maps.Polygon({
 231 |       paths: [
 232 |         { lat: bounds.north, lng: bounds.west },
 233 |         { lat: bounds.north, lng: bounds.east },
 234 |         { lat: bounds.south, lng: bounds.east },
 235 |         { lat: bounds.south, lng: bounds.west },
 236 |       ],
 237 |       strokeColor: dark ? "#f4f4f0" : "#0a0b0a",
 238 |       strokeOpacity: 0.72,
 239 |       strokeWeight: 1.5,
 240 |       fillOpacity: 0,
 241 |       clickable: false,
 242 |       map,
 243 |     });
 244 |     boundaryRef.current = poly;
 245 |     return () => {
 246 |       poly.setMap(null);
 247 |       boundaryRef.current = null;
 248 |     };
 249 |   }, [map, dark, bounds]);
 250 | 
 251 |   useEffect(() => {
 252 |     if (!map || !rasterUrl) return;
 253 |     if (overlayRef.current) {
 254 |       overlayRef.current.setMap(null);
 255 |     }
 256 |     const ovBounds = {
 257 |       north: bounds.north,
 258 |       south: bounds.south,
 259 |       east: bounds.east,
 260 |       west: bounds.west,
 261 |     };
 262 |     const ov = new google.maps.GroundOverlay(rasterUrl, ovBounds, {
 263 |       opacity,
 264 |       clickable: false,
 265 |     });
 266 |     ov.setMap(map);
 267 |     overlayRef.current = ov;
 268 |     return () => {
 269 |       ov.setMap(null);
 270 |       overlayRef.current = null;
 271 |     };
 272 |   }, [map, rasterUrl, opacity, bounds]);
 273 | 
 274 |   useEffect(() => {
 275 |     if (!map) return;
 276 |     for (const pl of polylinesRef.current) pl.setMap(null);
 277 |     polylinesRef.current = [];
 278 | 
 279 |     if (showCorridors && corridors?.length) {
 280 |       for (const c of corridors) {
 281 |         if (!c.route.length) continue;
 282 |         const color =
 283 |           c.status === "CLEAR"
 284 |             ? "#6e946c"
 285 |             : c.status === "CAUTION"
 286 |               ? "#a68c72"
 287 |               : "#ea580c";
 288 |         const pl = new google.maps.Polyline({
 289 |           path: gridPathToLatLng(c.route, bounds),
 290 |           strokeColor: color,
 291 |           strokeOpacity: c.status === "CLEAR" ? 0.95 : 0.78,
 292 |           strokeWeight: c.role === "PRIMARY" ? 4.5 : 3,
 293 |           clickable: false,
 294 |           map,
 295 |         });
 296 |         polylinesRef.current.push(pl);
 297 |       }
 298 |     }
 299 | 
 300 |     if (showRoutes && unitRoutes.length) {
 301 |       for (const ur of unitRoutes) {
 302 |         if (ur.path.length < 2) continue;
 303 |         const pl = new google.maps.Polyline({
 304 |           path: gridPathToLatLng(ur.path, bounds),
 305 |           strokeColor: ur.color,
 306 |           strokeOpacity: 0.9,
 307 |           strokeWeight: 2.5,
 308 |           clickable: false,
 309 |           map,
 310 |         });
 311 |         polylinesRef.current.push(pl);
 312 |       }
 313 |     }
 314 | 
 315 |     return () => {
 316 |       for (const pl of polylinesRef.current) pl.setMap(null);
 317 |       polylinesRef.current = [];
 318 |     };
 319 |   }, [map, corridors, showCorridors, showRoutes, unitRoutes]);
 320 | 
 321 |   useEffect(() => {
 322 |     if (!map) return;
 323 |     if (selectedBoxRef.current) {
 324 |       selectedBoxRef.current.setMap(null);
 325 |       selectedBoxRef.current = null;
 326 |     }
 327 |     if (!selectedCell) return;
 328 |     const nw = gridToLatLng(selectedCell.row - 0.5, selectedCell.col - 0.5, bounds);
 329 |     const se = gridToLatLng(selectedCell.row + 0.5, selectedCell.col + 0.5, bounds);
 330 |     const rect = new google.maps.Rectangle({
 331 |       bounds: { north: nw.lat, south: se.lat, west: nw.lng, east: se.lng },
 332 |       strokeColor: "#f97316",
 333 |       strokeWeight: 2,
 334 |       fillColor: "#f97316",
 335 |       fillOpacity: 0.25,
 336 |       clickable: false,
 337 |       map,
 338 |     });
 339 |     selectedBoxRef.current = rect;
 340 |     return () => {
 341 |       rect.setMap(null);
 342 |       selectedBoxRef.current = null;
 343 |     };
 344 |   }, [map, selectedCell]);
 345 | 
 346 |   return null;
 347 | }
 348 | 
 349 | /** Open-source Leaflet fallback using OpenTopoMap / OpenStreetMap tiles (or clean offline canvas when offlineMode=true). */
 350 | function OpenSourceLeafletMap({
 351 |   rasterUrl,
 352 |   opacity,
 353 |   corridors,
 354 |   showCorridors,
 355 |   showRoutes,
 356 |   showAssets,
 357 |   showUnits,
 358 |   dataset,
 359 |   snapshot,
 360 |   selectedCell,
 361 |   onSelectCell,
 362 |   osmBase,
 363 |   dark,
 364 |   offlineMode,
 365 |   liveLocation,
 366 |   panRequest,
 367 |   eonetEvents,
 368 |   showEonet,
 369 | }: {
 370 |   rasterUrl: string;
 371 |   opacity: number;
 372 |   corridors?: AccessCorridor[];
 373 |   showCorridors: boolean;
 374 |   showRoutes: boolean;
 375 |   showAssets: boolean;
 376 |   showUnits: boolean;
 377 |   dataset: DatasetVersion;
 378 |   snapshot: TickSnapshot;
 379 |   selectedCell: GridCoord | null;
 380 |   onSelectCell: (coord: GridCoord) => void;
 381 |   osmBase: OsmBaseType;
 382 |   dark: boolean;
 383 |   offlineMode: boolean;
 384 |   liveLocation: LiveLocationState | null;
 385 |   panRequest: { mode: "user" | "grid"; seq: number } | null;
 386 |   eonetEvents: NasaSummaryPayload["recentOpenEvents"];
 387 |   showEonet: boolean;
 388 | }) {
 389 |   const containerRef = useRef<HTMLDivElement | null>(null);
 390 |   const mapRef = useRef<L.Map | null>(null);
 391 |   const tileRef = useRef<L.TileLayer | null>(null);
 392 |   const labelTileRef = useRef<L.TileLayer | null>(null);
 393 |   const imageRef = useRef<L.ImageOverlay | null>(null);
 394 |   const vectorGroupRef = useRef<L.LayerGroup | null>(null);
 395 |   const userGroupRef = useRef<L.LayerGroup | null>(null);
 396 |   const eonetGroupRef = useRef<L.LayerGroup | null>(null);
 397 |   const bounds = useMemo(() => getDatasetBounds(dataset), [dataset]);
 398 |   const boundsRef = useRef(bounds);
 399 |   boundsRef.current = bounds;
 400 |   const onSelectRef = useRef(onSelectCell);
 401 |   onSelectRef.current = onSelectCell;
 402 | 
 403 |   useEffect(() => {
 404 |     if (!containerRef.current || mapRef.current) return;
 405 |     const initialCenter = boundsCenter(boundsRef.current);
 406 |     const map = L.map(containerRef.current, {
 407 |       center: [initialCenter.lat, initialCenter.lng],
 408 |       zoom: 13,
 409 |       zoomControl: true,
 410 |       attributionControl: true,
 411 |     });
 412 |     map.fitBounds([
 413 |       [boundsRef.current.south, boundsRef.current.west],
 414 |       [boundsRef.current.north, boundsRef.current.east],
 415 |     ]);
 416 |     vectorGroupRef.current = L.layerGroup().addTo(map);
 417 |     eonetGroupRef.current = L.layerGroup().addTo(map);
 418 |     userGroupRef.current = L.layerGroup().addTo(map);
 419 |     map.on("click", (ev: L.LeafletMouseEvent) => {
 420 |       const cell = latLngToGrid(ev.latlng.lat, ev.latlng.lng, boundsRef.current);
 421 |       if (cell) onSelectRef.current(cell);
 422 |     });
 423 |     mapRef.current = map;
 424 |     return () => {
 425 |       map.remove();
 426 |       mapRef.current = null;
 427 |       tileRef.current = null;
 428 |       labelTileRef.current = null;
 429 |       imageRef.current = null;
 430 |       vectorGroupRef.current = null;
 431 |       eonetGroupRef.current = null;
 432 |       userGroupRef.current = null;
 433 |     };
 434 |   }, []);
 435 | 
 436 |   useEffect(() => {
 437 |     const map = mapRef.current;
 438 |     if (!map) return;
 439 |     map.fitBounds([
 440 |       [bounds.south, bounds.west],
 441 |       [bounds.north, bounds.east],
 442 |     ]);
 443 |   }, [bounds.north, bounds.south, bounds.west, bounds.east]);
 444 | 
 445 |   useEffect(() => {
 446 |     const map = mapRef.current;
 447 |     if (!map) return;
 448 |     if (tileRef.current) {
 449 |       map.removeLayer(tileRef.current);
 450 |       tileRef.current = null;
 451 |     }
 452 |     if (labelTileRef.current) {
 453 |       map.removeLayer(labelTileRef.current);
 454 |       labelTileRef.current = null;
 455 |     }
 456 |     if (offlineMode) return;
 457 |     const spec = OSM_TILE_SPECS[osmBase];
 458 |     tileRef.current = L.tileLayer(spec.url, {
 459 |       maxZoom: spec.maxZoom,
 460 |       attribution: spec.attribution,
 461 |       crossOrigin: true,
 462 |       zIndex: 1,
 463 |     }).addTo(map);
 464 |     if (spec.labelOverlayUrl) {
 465 |       labelTileRef.current = L.tileLayer(spec.labelOverlayUrl, {
 466 |         maxZoom: spec.maxZoom,
 467 |         opacity: 0.85,
 468 |         crossOrigin: true,
 469 |         zIndex: 2,
 470 |       }).addTo(map);
 471 |     }
 472 |   }, [osmBase, offlineMode]);
 473 | 
 474 |   useEffect(() => {
 475 |     const map = mapRef.current;
 476 |     if (!map || !rasterUrl) return;
 477 |     const leafletBounds: L.LatLngBoundsExpression = [
 478 |       [bounds.south, bounds.west],
 479 |       [bounds.north, bounds.east],
 480 |     ];
 481 |     if (imageRef.current) {
 482 |       imageRef.current.setUrl(rasterUrl);
 483 |       imageRef.current.setOpacity(opacity);
 484 |       imageRef.current.setBounds(L.latLngBounds(leafletBounds));
 485 |     } else {
 486 |       imageRef.current = L.imageOverlay(rasterUrl, leafletBounds, {
 487 |         opacity,
 488 |         interactive: false,
 489 |       }).addTo(map);
 490 |     }
 491 |   }, [rasterUrl, opacity, bounds]);
 492 | 
 493 |   useEffect(() => {
 494 |     const group = vectorGroupRef.current;
 495 |     if (!group) return;
 496 |     group.clearLayers();
 497 | 
 498 |     // 6.4km × 6.4km domain boundary
 499 |     L.rectangle(
 500 |       [
 501 |         [bounds.south, bounds.west],
 502 |         [bounds.north, bounds.east],
 503 |       ],
 504 |       {
 505 |         color: dark ? "#f4f4f0" : "#0a0b0a",
 506 |         weight: 1.5,
 507 |         fillOpacity: 0,
 508 |         dashArray: "5 4",
 509 |         interactive: false,
 510 |       },
 511 |     ).addTo(group);
 512 | 
 513 |     if (showCorridors && corridors?.length) {
 514 |       for (const c of corridors) {
 515 |         if (!c.route.length) continue;
 516 |         const color =
 517 |           c.status === "CLEAR"
 518 |             ? "#4a6b48"
 519 |             : c.status === "CAUTION"
 520 |               ? "#9c7e5e"
 521 |               : "#ea580c";
 522 |         L.polyline(
 523 |           c.route.map((p) => {
 524 |             const ll = gridToLatLng(p.row, p.col, bounds);
 525 |             return [ll.lat, ll.lng] as [number, number];
 526 |           }),
 527 |           {
 528 |             color,
 529 |             weight: c.role === "PRIMARY" ? 4.5 : 3,
 530 |             opacity: c.status === "CLEAR" ? 0.95 : 0.78,
 531 |             interactive: false,
 532 |           },
 533 |         )
 534 |           .bindTooltip(`${c.label} (${c.status})`, { sticky: true })
 535 |           .addTo(group);
 536 |       }
 537 |     }
 538 | 
 539 |     if (showRoutes) {
 540 |       for (const u of snapshot.units) {
 541 |         if (!u.route || u.route.length < 2) continue;
 542 |         L.polyline(
 543 |           u.route.map((p) => {
 544 |             const ll = gridToLatLng(p.row, p.col, bounds);
 545 |             return [ll.lat, ll.lng] as [number, number];
 546 |           }),
 547 |           {
 548 |             color: u.state === "SUPPRESSING" ? "#f97316" : "#111211",
 549 |             weight: 2.5,
 550 |             opacity: 0.85,
 551 |             dashArray: "4 3",
 552 |             interactive: false,
 553 |           },
 554 |         ).addTo(group);
 555 |       }
 556 |     }
 557 | 
 558 |     if (showAssets) {
 559 |       for (const asset of dataset.assets) {
 560 |         const ll = gridToLatLng(asset.row, asset.col, bounds);
 561 |         L.circleMarker([ll.lat, ll.lng], {
 562 |           radius: 5.5,
 563 |           color: "#f4f4f0",
 564 |           weight: 1.5,
 565 |           fillColor: "#111211",
 566 |           fillOpacity: 0.95,
 567 |         })
 568 |           .bindPopup(
 569 |             `<strong>${asset.name}</strong><br/>${asset.type} · Weight ${asset.priorityWeight}<br/>Grid (${asset.row}, ${asset.col})`,
 570 |           )
 571 |           .addTo(group);
 572 |       }
 573 |     }
 574 | 
 575 |     if (showUnits) {
 576 |       for (const u of snapshot.units) {
 577 |         const ll = gridToLatLng(u.position.row, u.position.col, bounds);
 578 |         const fill =
 579 |           u.state === "SUPPRESSING"
 580 |             ? "#ea580c"
 581 |             : u.state === "MOVING" || u.state === "ASSIGNED"
 582 |               ? "#5e7d5c"
 583 |               : "#383e37";
 584 |         L.circleMarker([ll.lat, ll.lng], {
 585 |           radius: 6.5,
 586 |           color: "#ffffff",
 587 |           weight: 2,
 588 |           fillColor: fill,
 589 |           fillOpacity: 1,
 590 |         })
 591 |           .bindPopup(
 592 |             `<strong>${u.callsign}</strong><br/>${u.movementProfile} · ${u.state}<br/>Cap: ${Math.round(u.remainingCapacity)}/${u.operationalCapacity}`,
 593 |           )
 594 |           .addTo(group);
 595 |       }
 596 |     }
 597 | 
 598 |     if (selectedCell) {
 599 |       const nw = gridToLatLng(selectedCell.row - 0.5, selectedCell.col - 0.5, bounds);
 600 |       const se = gridToLatLng(selectedCell.row + 0.5, selectedCell.col + 0.5, bounds);
 601 |       L.rectangle(
 602 |         [
 603 |           [se.lat, nw.lng],
 604 |           [nw.lat, se.lng],
 605 |         ],
 606 |         {
 607 |           color: "#f97316",
 608 |           weight: 2,
 609 |           fillColor: "#f97316",
 610 |           fillOpacity: 0.25,
 611 |           interactive: false,
 612 |         },
 613 |       ).addTo(group);
 614 |     }
 615 |   }, [dataset.assets, snapshot.units, corridors, showCorridors, showRoutes, showAssets, showUnits, selectedCell, dark, bounds]);
 616 | 
 617 |   useEffect(() => {
 618 |     const group = eonetGroupRef.current;
 619 |     if (!group) return;
 620 |     group.clearLayers();
 621 |     if (!showEonet) return;
 622 |     for (const ev of eonetEvents) {
 623 |       if (ev.lat === null || ev.lon === null) continue;
 624 |       L.circleMarker([ev.lat, ev.lon], {
 625 |         radius: 6,
 626 |         color: "#ffffff",
 627 |         weight: 1.5,
 628 |         fillColor: "#dc2626",
 629 |         fillOpacity: 0.9,
 630 |       })
 631 |         .bindPopup(
 632 |           `<strong>NASA EONET OPEN</strong><br/>${ev.title}<br/>${ev.date ? ev.date.slice(0, 16).replace("T", " ") + " UTC" : ""}`,
 633 |         )
 634 |         .addTo(group);
 635 |     }
 636 |   }, [eonetEvents, showEonet]);
 637 | 
 638 |   useEffect(() => {
 639 |     const group = userGroupRef.current;
 640 |     if (!group) return;
 641 |     group.clearLayers();
 642 |     if (!liveLocation) return;
 643 | 
 644 |     const ll: [number, number] = [liveLocation.lat, liveLocation.lng];
 645 |     L.circle(ll, {
 646 |       radius: Math.max(8, liveLocation.accuracyM),
 647 |       color: "#2563eb",
 648 |       weight: 1.5,
 649 |       opacity: 0.7,
 650 |       fillColor: "#3b82f6",
 651 |       fillOpacity: 0.14,
 652 |       interactive: false,
 653 |     }).addTo(group);
 654 | 
 655 |     const speedPart =
 656 |       liveLocation.speedMps !== null ? ` · ${(liveLocation.speedMps * 3.6).toFixed(1)} km/h` : "";
 657 |     const headingPart =
 658 |       liveLocation.headingDeg !== null ? ` · HDG ${Math.round(liveLocation.headingDeg)}°` : "";
 659 |     L.circleMarker(ll, {
 660 |       radius: 8,
 661 |       color: "#ffffff",
 662 |       weight: 2.5,
 663 |       fillColor: "#2563eb",
 664 |       fillOpacity: 1,
 665 |     })
 666 |       .bindTooltip(
 667 |         `Your live location · ${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)} (±${Math.round(liveLocation.accuracyM)}m${speedPart}${headingPart})`,
 668 |         { direction: "top" },
 669 |       )
 670 |       .addTo(group);
 671 |   }, [liveLocation]);
 672 | 
 673 |   useEffect(() => {
 674 |     const map = mapRef.current;
 675 |     if (!map || !panRequest) return;
 676 |     if (panRequest.mode === "user" && liveLocation) {
 677 |       map.flyTo([liveLocation.lat, liveLocation.lng], Math.max(map.getZoom(), 15), {
 678 |         duration: 0.7,
 679 |       });
 680 |     } else if (panRequest.mode === "grid") {
 681 |       map.flyToBounds(
 682 |         [
 683 |           [bounds.south, bounds.west],
 684 |           [bounds.north, bounds.east],
 685 |         ],
 686 |         { duration: 0.7 },
 687 |       );
 688 |     }
 689 |   }, [panRequest, liveLocation, bounds]);
 690 | 
 691 |   return (
 692 |     <div
 693 |       ref={containerRef}
 694 |       className="w-full h-full z-0"
 695 |       style={{ background: dark ? "#141614" : "#dfe3dc" }}
 696 |       aria-label="Open-source interactive wildfire map"
 697 |     />
 698 |   );
 699 | }
 700 | 
 701 | export function RealGeoMap({
 702 |   dataset,
 703 |   snapshot,
 704 |   riskLayer,
 705 |   baseLayer,
 706 |   overlays,
 707 |   selectedCell,
 708 |   onSelectCell,
 709 |   dark,
 710 |   offlineMode = false,
 711 |   corridors,
 712 |   dnbrGrid,
 713 |   heightClass = "h-[460px]",
 714 |   onIngestRealLocation,
 715 | }: RealGeoMapProps) {
 716 |   const hasKey = Boolean(MAPS_API_KEY);
 717 |   const bounds = useMemo(() => getDatasetBounds(dataset), [dataset]);
 718 |   const gridCenter = useMemo(() => boundsCenter(bounds), [bounds]);
 719 |   // Default to free, keyless realistic open-source satellite/terrain Leaflet tiles.
 720 |   // Google Maps remains selectable when a valid key is configured.
 721 |   const [preferredEngine, setPreferredEngine] = useState<GeoEngine>("osm");
 722 |   const [fallbackReason, setFallbackReason] = useState<string | null>(null);
 723 |   const [googleBase, setGoogleBase] = useState<GoogleBaseType>("terrain");
 724 |   const [osmBase, setOsmBase] = useState<OsmBaseType>("satellite");
 725 |   const [overlayOpacity, setOverlayOpacity] = useState<number>(0.68);
 726 |   const [popup, setPopup] = useState<MarkerPopupState | null>(null);
 727 |   const [liveLocation, setLiveLocation] = useState<LiveLocationState | null>(null);
 728 |   const [locating, setLocating] = useState<boolean>(false);
 729 |   const [trackingLive, setTrackingLive] = useState<boolean>(false);
 730 |   const [locationError, setLocationError] = useState<string | null>(null);
 731 |   const [ingestingHere, setIngestingHere] = useState<boolean>(false);
 732 |   const [eonetEvents, setEonetEvents] = useState<NasaSummaryPayload["recentOpenEvents"]>([]);
 733 |   const [showEonet, setShowEonet] = useState<boolean>(true);
 734 |   const [panRequest, setPanRequest] = useState<{ mode: "user" | "grid"; seq: number } | null>(null);
 735 |   const watchIdRef = useRef<number | null>(null);
 736 |   const centeredOnceRef = useRef<boolean>(false);
 737 | 
 738 |   useEffect(() => {
 739 |     let active = true;
 740 |     api
 741 |       .getNasaSummary()
 742 |       .then((res) => {
 743 |         if (active) setEonetEvents(res.recentOpenEvents ?? []);
 744 |       })
 745 |       .catch(() => {
 746 |         // Non-fatal if summary unreachable
 747 |       });
 748 |     return () => {
 749 |       active = false;
 750 |     };
 751 |   }, []);
 752 | 
 753 |   const stopLiveLocation = () => {
 754 |     if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
 755 |       navigator.geolocation.clearWatch(watchIdRef.current);
 756 |       watchIdRef.current = null;
 757 |     }
 758 |     setTrackingLive(false);
 759 |     setLocating(false);
 760 |   };
 761 | 
 762 |   const toggleLiveLocation = () => {
 763 |     if (trackingLive || locating) {
 764 |       stopLiveLocation();
 765 |       return;
 766 |     }
 767 |     if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
 768 |       setLocationError("Geolocation API is not supported in this browser.");
 769 |       return;
 770 |     }
 771 |     setLocationError(null);
 772 |     setLocating(true);
 773 |     centeredOnceRef.current = false;
 774 | 
 775 |     watchIdRef.current = navigator.geolocation.watchPosition(
 776 |       (pos) => {
 777 |         const next: LiveLocationState = {
 778 |           lat: pos.coords.latitude,
 779 |           lng: pos.coords.longitude,
 780 |           accuracyM: pos.coords.accuracy,
 781 |           headingDeg: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
 782 |           speedMps: Number.isFinite(pos.coords.speed) ? pos.coords.speed : null,
 783 |           updatedAt: pos.timestamp,
 784 |         };
 785 |         setLiveLocation(next);
 786 |         setLocating(false);
 787 |         setTrackingLive(true);
 788 |         setLocationError(null);
 789 |         if (!centeredOnceRef.current) {
 790 |           centeredOnceRef.current = true;
 791 |           setPanRequest((p) => ({ mode: "user", seq: (p?.seq ?? 0) + 1 }));
 792 |         }
 793 |       },
 794 |       (err) => {
 795 |         const msg =
 796 |           err.code === 1
 797 |             ? "Location permission denied. Allow location access in your browser site settings."
 798 |             : err.code === 2
 799 |               ? "Location unavailable from device GPS / network."
 800 |               : "Location request timed out. Try again or check OS location services.";
 801 |         setLocationError(msg);
 802 |         stopLiveLocation();
 803 |       },
 804 |       {
 805 |         enableHighAccuracy: true,
 806 |         maximumAge: 5000,
 807 |         timeout: 15000,
 808 |       },
 809 |     );
 810 |   };
 811 | 
 812 |   useEffect(() => {
 813 |     return () => {
 814 |       if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
 815 |         navigator.geolocation.clearWatch(watchIdRef.current);
 816 |       }
 817 |     };
 818 |   }, []);
 819 | 
 820 |   const distanceToGridKm = useMemo(() => {
 821 |     if (!liveLocation) return null;
 822 |     return haversineDistanceKm(
 823 |       liveLocation.lat,
 824 |       liveLocation.lng,
 825 |       gridCenter.lat,
 826 |       gridCenter.lng,
 827 |     );
 828 |   }, [liveLocation, gridCenter]);
 829 | 
 830 |   useEffect(() => {
 831 |     const onFallback = (ev: Event) => {
 832 |       const detail = (ev as CustomEvent<string>).detail || "unavailable";
 833 |       setFallbackReason(detail);
 834 |       setPreferredEngine("osm");
 835 |     };
 836 |     window.addEventListener("gmp-map-fallback", onFallback);
 837 |     return () => window.removeEventListener("gmp-map-fallback", onFallback);
 838 |   }, []);
 839 | 
 840 |   const activeEngine: GeoEngine =
 841 |     offlineMode || !hasKey || fallbackReason ? "osm" : preferredEngine;
 842 | 
 843 |   const rasterUrl = useMemo(
 844 |     () =>
 845 |       renderFireRasterDataUrl({
 846 |         dataset,
 847 |         snapshot,
 848 |         riskLayer,
 849 |         baseLayer,
 850 |         showFireState: overlays.fireState,
 851 |         showSuppression: overlays.suppression,
 852 |         dnbrGrid,
 853 |         transparentBackdrop: true,
 854 |       }),
 855 |     [
 856 |       dataset,
 857 |       snapshot,
 858 |       riskLayer,
 859 |       baseLayer,
 860 |       overlays.fireState,
 861 |       overlays.suppression,
 862 |       dnbrGrid,
 863 |     ],
 864 |   );
 865 | 
 866 |   const unitRoutes = useMemo(
 867 |     () =>
 868 |       snapshot.units.map((u) => ({
 869 |         id: u.unitId,
 870 |         path: u.route,
 871 |         color: u.state === "SUPPRESSING" ? "#f97316" : "#f4f4f0",
 872 |       })),
 873 |     [snapshot.units],
 874 |   );
 875 | 
 876 |   const statusNote = offlineMode
 877 |     ? "Offline local mode — open-source map frame active (no external tile requests)"
 878 |     : fallbackReason
 879 |       ? `Google Maps fallback active (${fallbackReason}) — switched to free open-source map`
 880 |       : activeEngine === "osm"
 881 |         ? `Free keyless basemap: ${OSM_TILE_SPECS[osmBase].label}${osmBase === "satellite" ? " (Esri World Imagery + labels)" : ""}`
 882 |         : null;
 883 | 
 884 |   return (
 885 |     <div className="surface overflow-hidden flex flex-col">
 886 |       {/* Compact Curved Map Control Strip */}
 887 |       <div className="px-3 py-2 border-b border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
 888 |         <div className="flex items-center gap-1.5 flex-wrap">
 889 |           {/* Engine Switch */}
 890 |           <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)]">
 891 |             <button
 892 |               type="button"
 893 |               onClick={() => {
 894 |                 if (hasKey && !offlineMode && !fallbackReason) setPreferredEngine("google");
 895 |               }}
 896 |               disabled={!hasKey || offlineMode || Boolean(fallbackReason)}
 897 |               className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
 898 |                 activeEngine === "google"
 899 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)]"
 900 |                   : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
 901 |               }`}
 902 |               title={
 903 |                 offlineMode
 904 |                   ? "Unavailable in offline mode"
 905 |                   : !hasKey
 906 |                     ? "Google Maps key not configured"
 907 |                     : "Google Maps Platform"
 908 |               }
 909 |             >
 910 |               Google Maps
 911 |             </button>
 912 |             <button
 913 |               type="button"
 914 |               onClick={() => setPreferredEngine("osm")}
 915 |               className={`px-2.5 py-0.5 rounded-full font-medium transition-all cursor-pointer ${
 916 |                 activeEngine === "osm"
 917 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)]"
 918 |                   : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
 919 |               }`}
 920 |             >
 921 |               Open-Source
 922 |             </button>
 923 |           </div>
 924 | 
 925 |           {/* Basemap Style */}
 926 |           {activeEngine === "google" ? (
 927 |             <div className="inline-flex items-center gap-1 pl-1">
 928 |               {(["terrain", "hybrid", "roadmap"] as GoogleBaseType[]).map((t) => (
 929 |                 <button
 930 |                   key={t}
 931 |                   type="button"
 932 |                   onClick={() => setGoogleBase(t)}
 933 |                   className={`px-2 py-0.5 rounded-full font-mono uppercase text-[10px] border transition-colors cursor-pointer ${
 934 |                     googleBase === t
 935 |                       ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 936 |                       : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
 937 |                   }`}
 938 |                 >
 939 |                   {t === "hybrid" ? "Satellite" : t}
 940 |                 </button>
 941 |               ))}
 942 |             </div>
 943 |           ) : (
 944 |             <div className="inline-flex flex-wrap items-center gap-1 pl-1">
 945 |               {(["satellite", "terrain", "topo", "street", "dark"] as OsmBaseType[]).map((t) => (
 946 |                 <button
 947 |                   key={t}
 948 |                   type="button"
 949 |                   onClick={() => setOsmBase(t)}
 950 |                   className={`px-2 py-0.5 rounded-full font-mono uppercase text-[10px] border transition-colors cursor-pointer ${
 951 |                     osmBase === t
 952 |                       ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 953 |                       : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
 954 |                   }`}
 955 |                 >
 956 |                   {OSM_TILE_SPECS[t].label}
 957 |                 </button>
 958 |               ))}
 959 |             </div>
 960 |           )}
 961 |         </div>
 962 | 
 963 |         {/* Live Location & Overlay Controls */}
 964 |         <div className="flex flex-wrap items-center gap-2">
 965 |           <button
 966 |             type="button"
 967 |             onClick={toggleLiveLocation}
 968 |             className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] border transition-colors cursor-pointer ${
 969 |               trackingLive
 970 |                 ? "border-blue-500 bg-blue-500/15 text-blue-500"
 971 |                 : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-blue-500 hover:text-blue-500"
 972 |             }`}
 973 |             title="Start or stop continuous live GPS tracking in browser"
 974 |           >
 975 |             {locating ? (
 976 |               <Loader2 className="w-3 h-3 animate-spin" />
 977 |             ) : (
 978 |               <LocateFixed className="w-3 h-3" />
 979 |             )}
 980 |             {locating ? "Locating…" : trackingLive ? "Live GPS ON" : "Live GPS"}
 981 |           </button>
 982 | 
 983 |           {liveLocation && onIngestRealLocation && (
 984 |             <button
 985 |               type="button"
 986 |               disabled={ingestingHere || offlineMode}
 987 |               onClick={async () => {
 988 |                 setIngestingHere(true);
 989 |                 setLocationError(null);
 990 |                 try {
 991 |                   await onIngestRealLocation(liveLocation.lat, liveLocation.lng);
 992 |                 } catch (err) {
 993 |                   setLocationError(err instanceof Error ? err.message : "Failed to load real terrain here");
 994 |                 } finally {
 995 |                   setIngestingHere(false);
 996 |                 }
 997 |               }}
 998 |               className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
 999 |               title="Fetch real DEM elevation, OSM roads/water/buildings & Open-Meteo weather at your GPS location"
1000 |             >
1001 |               {ingestingHere ? "Loading Real Data…" : "Simulate Here"}
1002 |             </button>
1003 |           )}
1004 | 
1005 |           {eonetEvents.length > 0 && (
1006 |             <button
1007 |               type="button"
1008 |               onClick={() => setShowEonet((v) => !v)}
1009 |               className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border transition-colors cursor-pointer ${
1010 |                 showEonet
1011 |                   ? "border-red-500 bg-red-500/15 text-red-500"
1012 |                   : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-muted)]"
1013 |               }`}
1014 |               title="Toggle live NASA EONET open global wildfire markers"
1015 |             >
1016 |               EONET ({eonetEvents.length})
1017 |             </button>
1018 |           )}
1019 | 
1020 |           {liveLocation && (
1021 |             <button
1022 |               type="button"
1023 |               onClick={() => setPanRequest((p) => ({ mode: "user", seq: (p?.seq ?? 0) + 1 }))}
1024 |               className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
1025 |               title="Center map on your current location"
1026 |             >
1027 |               <Crosshair className="w-3 h-3 text-blue-500" />
1028 |               Me
1029 |             </button>
1030 |           )}
1031 | 
1032 |           <button
1033 |             type="button"
1034 |             onClick={() => setPanRequest((p) => ({ mode: "grid", seq: (p?.seq ?? 0) + 1 }))}
1035 |             className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
1036 |             title="Jump back to Nilgiris fire simulation grid"
1037 |           >
1038 |             <MapPin className="w-3 h-3 text-[var(--fire)]" />
1039 |             Fire Grid
1040 |           </button>
1041 | 
1042 |           <label className="flex items-center gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
1043 |             <Layers className="w-3 h-3 text-[var(--sage)]" />
1044 |             <span>Overlay {Math.round(overlayOpacity * 100)}%</span>
1045 |             <input
1046 |               type="range"
1047 |               min={0.15}
1048 |               max={0.95}
1049 |               step={0.05}
1050 |               value={overlayOpacity}
1051 |               onChange={(e) => setOverlayOpacity(Number(e.target.value))}
1052 |               className="w-20"
1053 |               aria-label="Simulation overlay opacity"
1054 |             />
1055 |           </label>
1056 |         </div>
1057 |       </div>
1058 | 
1059 |       {statusNote && (
1060 |         <div className="px-3 py-1.5 border-b border-[var(--rule)] bg-[var(--bg-terrain)] text-[10px] font-mono text-[var(--ink-secondary)] flex flex-wrap items-center justify-between gap-2">
1061 |           <span className="inline-flex items-center gap-2">
1062 |             <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0" />
1063 |             <span>{statusNote}</span>
1064 |           </span>
1065 |           {liveLocation && (
1066 |             <span className="text-blue-500">
1067 |               GPS {liveLocation.lat.toFixed(4)}°N, {liveLocation.lng.toFixed(4)}°E (±{Math.round(liveLocation.accuracyM)}m
1068 |               {distanceToGridKm !== null ? ` · ${distanceToGridKm.toFixed(1)} km from grid` : ""})
1069 |             </span>
1070 |           )}
1071 |         </div>
1072 |       )}
1073 | 
1074 |       {locationError && (
1075 |         <div className="px-3 py-1.5 border-b border-[var(--fire)] bg-[var(--fire-soft)] text-[10px] font-mono text-[var(--ink)]">
1076 |           {locationError}
1077 |         </div>
1078 |       )}
1079 | 
1080 |       {/* Map Viewport (explicit height prevents collapse per CF2) */}
1081 |       <div className={`relative w-full ${heightClass}`}>
1082 |         {activeEngine === "google" ? (
1083 |           <MapsErrorBoundary
1084 |             onError={(reason) => {
1085 |               setFallbackReason(reason);
1086 |               setPreferredEngine("osm");
1087 |             }}
1088 |           >
1089 |             <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
1090 |               <GoogleMap
1091 |                 style={{ width: "100%", height: "100%" }}
1092 |                 defaultCenter={gridCenter}
1093 |                 defaultZoom={13}
1094 |                 mapId="DEMO_MAP_ID"
1095 |                 mapTypeId={googleBase}
1096 |                 gestureHandling="greedy"
1097 |                 mapTypeControl={false}
1098 |                 streetViewControl={false}
1099 |                 fullscreenControl={true}
1100 |                 internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
1101 |                 onClick={(ev) => {
1102 |                   const ll = ev.detail.latLng;
1103 |                   if (!ll) return;
1104 |                   const cell = latLngToGrid(ll.lat, ll.lng, bounds);
1105 |                   if (cell) onSelectCell(cell);
1106 |                 }}
1107 |               >
1108 |                 <GoogleVectorAndRasterLayers
1109 |                   rasterUrl={rasterUrl}
1110 |                   opacity={overlayOpacity}
1111 |                   bounds={bounds}
1112 |                   corridors={corridors}
1113 |                   showCorridors={Boolean(overlays.corridors)}
1114 |                   showRoutes={Boolean(overlays.routes)}
1115 |                   unitRoutes={unitRoutes}
1116 |                   selectedCell={selectedCell}
1117 |                   mapTypeId={googleBase}
1118 |                   dark={dark}
1119 |                   liveLocation={liveLocation}
1120 |                   panRequest={panRequest}
1121 |                 />
1122 | 
1123 |                 {liveLocation && (
1124 |                   <AdvancedMarker
1125 |                     position={{ lat: liveLocation.lat, lng: liveLocation.lng }}
1126 |                     title={`Your live location (±${Math.round(liveLocation.accuracyM)}m)`}
1127 |                     onClick={() =>
1128 |                       setPopup({
1129 |                         id: "user-live-gps",
1130 |                         title: "Your Live Location",
1131 |                         subtitle: `${liveLocation.lat.toFixed(5)}, ${liveLocation.lng.toFixed(5)} · ±${Math.round(liveLocation.accuracyM)}m${
1132 |                           distanceToGridKm !== null ? ` · ${distanceToGridKm.toFixed(1)} km from fire grid` : ""
1133 |                         }`,
1134 |                         lat: liveLocation.lat,
1135 |                         lng: liveLocation.lng,
1136 |                       })
1137 |                     }
1138 |                   >
1139 |                     <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md dispatch-pulse cursor-pointer" />
1140 |                   </AdvancedMarker>
1141 |                 )}
1142 | 
1143 |                 {overlays.assets &&
1144 |                   dataset.assets.map((asset) => {
1145 |                     const pos = gridToLatLng(asset.row, asset.col, bounds);
1146 |                     return (
1147 |                       <AdvancedMarker
1148 |                         key={asset.assetId}
1149 |                         position={pos}
1150 |                         title={asset.name}
1151 |                         onClick={() =>
1152 |                           setPopup({
1153 |                             id: asset.assetId,
1154 |                             title: asset.name,
1155 |                             subtitle: `${asset.type} · Weight ${asset.priorityWeight} · Grid (${asset.row}, ${asset.col})`,
1156 |                             lat: pos.lat,
1157 |                             lng: pos.lng,
1158 |                           })
1159 |                         }
1160 |                       >
1161 |                         <div className="w-3.5 h-3.5 rounded-full bg-[#111211] border-2 border-[#f4f4f0] shadow-sm cursor-pointer" />
1162 |                       </AdvancedMarker>
1163 |                     );
1164 |                   })}
1165 | 
1166 |                 {overlays.units &&
1167 |                   snapshot.units.map((u) => {
1168 |                     const pos = gridToLatLng(u.position.row, u.position.col, bounds);
1169 |                     const bg =
1170 |                       u.state === "SUPPRESSING"
1171 |                         ? "#ea580c"
1172 |                         : u.state === "MOVING" || u.state === "ASSIGNED"
1173 |                           ? "#5e7d5c"
1174 |                           : "#383e37";
1175 |                     return (
1176 |                       <AdvancedMarker
1177 |                         key={u.unitId}
1178 |                         position={pos}
1179 |                         title={`${u.callsign} (${u.state})`}
1180 |                         onClick={() =>
1181 |                           setPopup({
1182 |                             id: u.unitId,
1183 |                             title: `${u.callsign} — ${u.state}`,
1184 |                             subtitle: `${u.movementProfile} · Cap ${Math.round(u.remainingCapacity)}/${u.operationalCapacity}`,
1185 |                             lat: pos.lat,
1186 |                             lng: pos.lng,
1187 |                           })
1188 |                         }
1189 |                       >
1190 |                         <div
1191 |                           className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] leading-none font-mono font-bold text-white border-[1.5px] border-white/95 shadow-sm cursor-pointer select-none transition-transform hover:scale-110"
1192 |                           style={{ backgroundColor: bg }}
1193 |                         >
1194 |                           {unitShortCode(u.callsign, u.unitId)}
1195 |                         </div>
1196 |                       </AdvancedMarker>
1197 |                     );
1198 |                   })}
1199 | 
1200 |                 {popup && (
1201 |                   <InfoWindow
1202 |                     position={{ lat: popup.lat, lng: popup.lng }}
1203 |                     onCloseClick={() => setPopup(null)}
1204 |                   >
1205 |                     <div className="text-[#111211] text-xs p-0.5">
1206 |                       <div className="font-semibold">{popup.title}</div>
1207 |                       <div className="text-[11px] text-[#555]">{popup.subtitle}</div>
1208 |                     </div>
1209 |                   </InfoWindow>
1210 |                 )}
1211 |               </GoogleMap>
1212 |             </APIProvider>
1213 |           </MapsErrorBoundary>
1214 |         ) : (
1215 |           <OpenSourceLeafletMap
1216 |             rasterUrl={rasterUrl}
1217 |             opacity={overlayOpacity}
1218 |             corridors={corridors}
1219 |             showCorridors={Boolean(overlays.corridors)}
1220 |             showRoutes={Boolean(overlays.routes)}
1221 |             showAssets={Boolean(overlays.assets)}
1222 |             showUnits={Boolean(overlays.units)}
1223 |             dataset={dataset}
1224 |             snapshot={snapshot}
1225 |             selectedCell={selectedCell}
1226 |             onSelectCell={onSelectCell}
1227 |             osmBase={osmBase}
1228 |             dark={dark}
1229 |             offlineMode={offlineMode}
1230 |             liveLocation={liveLocation}
1231 |             panRequest={panRequest}
1232 |             eonetEvents={eonetEvents}
1233 |             showEonet={showEonet}
1234 |           />
1235 |         )}
1236 |       </div>
1237 | 
1238 |       {/* Footer Coordinate Bar */}
1239 |       <div className="px-3 py-1.5 border-t border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)]">
1240 |         <span className="inline-flex items-center gap-1.5">
1241 |           <MapPin className="w-3 h-3 text-[var(--fire)]" />
1242 |           {dataset.datasetVersionId} · 64×64 · {Math.abs(gridCenter.lat).toFixed(4)}°{gridCenter.lat >= 0 ? "N" : "S"},{" "}
1243 |           {Math.abs(gridCenter.lng).toFixed(4)}°{gridCenter.lng >= 0 ? "E" : "W"}
1244 |         </span>
1245 |         <span>
1246 |           {activeEngine === "google"
1247 |             ? "Engine: Google Maps Platform"
1248 |             : `Engine: Open-Source Leaflet (${OSM_TILE_SPECS[osmBase].label})`}
1249 |           {" · Click inside box to inspect cell"}
1250 |         </span>
1251 |       </div>
1252 |     </div>
1253 |   );
1254 | }
1255 | 
```
