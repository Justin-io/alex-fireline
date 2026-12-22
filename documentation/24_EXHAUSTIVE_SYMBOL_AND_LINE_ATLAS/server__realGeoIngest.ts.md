# Line-by-Line Atlas: `server/realGeoIngest.ts`

- **File**: [`server/realGeoIngest.ts`](../../server/realGeoIngest.ts)
- **Total Lines**: `870`
- **Imports**: `7` · **Types/Interfaces/Enums**: `5` · **Functions/Classes/Components**: `16` · **Constants**: `4`



## Imports
- `L8–L8`: `import fs from "fs";`
- `L9–L9`: `import path from "path";`
- `L10–L10`: `import zlib from "zlib";`
- `L11–L23`: `import {   type AssetPoint,   CELL_SIZE_M,   type DatasetVersion,   FUEL_MODELS,   GRID_HEIGHT,   GRID_WIDTH,   TOTAL_CELLS,   VegetationClass,  `
- `L24–L24`: `import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";`
- `L25–L25`: `import { cellIndex, clamp, deterministicHash, round2 } from "../src/core/rng";`
- `L26–L26`: `import { computeBoundsForCenter, GRID_BOUNDS_WGS84, latLngToGrid } from "../src/lib/geoProjection";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L28–L28` | `REAL_DIR` | `const REAL_DIR = path.resolve(process.cwd(), "storage", "datasets", "real");` |
| `L29–L29` | `LIVE_DIR` | `const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");` |
| `L30–L30` | `DEFAULT_NILGIRIS_ID` | `const DEFAULT_NILGIRIS_ID = "REAL-NILGIRIS-2026";` |
| `L31–L31` | `USER_AGENT` | `const USER_AGENT = "alex-fireline/1.0 (wildfire-command-research)";` |

## Types, Interfaces & Enums
### export interface `DecodedPng` (`L33–L38`)
- **Body (4 lines)**: `width: number;`, `height: number;`, `channels: 3 \| 4;`, `pixels: Uint8Array;`

### interface `OsmElement` (`L199–L206`)
- **Body (6 lines)**: `type: "node" \| "way" \| "relation";`, `id: number;`, `lat?: number;`, `lon?: number;`, `nodes?: number[];`, `tags?: Record<string, string>;`

### interface `OsmExtract` (`L208–L217`)
- **Body (8 lines)**: `roads: number[];`, `roadClass: number[];`, `waterSources: number[];`, `vegetation: VegetationClass[];`, `vegetationTagged: boolean[];`, `assets: AssetPoint[];`, `waterStagingPoints: WaterStagingPoint[];`, `elementCount: number;`

### interface `RealWeatherBundle` (`L561–L566`)
- **Body (4 lines)**: `series: WeatherObservation[];`, `soilMoistureFraction: number;`, `fineFuelMoisture1h: number;`, `sourceLabel: string;`

### export interface `BenchmarkSummary` (`L821–L828`)
- **Body (6 lines)**: `id: string;`, `name: string;`, `source: string;`, `rows: number;`, `columns: string[];`, `sampleRows: Array<Record<string, string>>;`

## Function, Class & Component Breakdown
### function `paethPredictor` (`L40–L48`, 9 lines)
```ts
function paethPredictor(a: number, b: number, c: number): number
```
- **Calls**: `abs`

### export function `decodePng8Bit` (`L51–L114`, 64 lines)
```ts
export function decodePng8Bit(buf: Buffer): DecodedPng
```
- **Comment**: Pure TypeScript 8-bit non-interlaced RGB/RGBA PNG decoder using built-in zlib.
- **Calls**: `Error`, `Uint8Array`, `concat`, `equals`, `format`, `inflateSync`, `paethPredictor`, `push`, `readUInt32BE`, `scanlines`, `subarray`, `toString`

### function `latLonToTileFloat` (`L116–L116`, 1 lines)
```ts
function latLonToTileFloat(lat: number, lon: number, zoom: number): { x: number; y: number }
```
- **Calls**: *(none)*

### function `sampleTerrariumElevation` (`L124–L145`, 22 lines)
```ts
function sampleTerrariumElevation(tile: DecodedPng, px: number, py: number): number
```
- **Calls**: `at`, `clamp`, `floor`, `min`

### async function `fetchRealTerrariumElevationGrid` (`L147–L197`, 51 lines)
```ts
async function fetchRealTerrariumElevationGrid(bounds: Wgs84Bounds): Promise<number[]>
```
- **Calls**: `Error`, `all`, `arrayBuffer`, `async`, `cellIndex`, `clamp`, `decodePng8Bit`, `fetch`, `floor`, `get`, `latLonToTileFloat`, `push`, `round2`, `sampleTerrariumElevation`, `set`, `timeout`

### function `bresenhamLine` (`L219–L244`, 26 lines)
```ts
function bresenhamLine(r0: number, c0: number, r1: number, c1: number, plot: (r: number, c: number) => void)
```
- **Calls**: `abs`, `plot`

### function `pointInPolygon` (`L246–L257`, 12 lines)
```ts
function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean
```
- **Calls**: *(none)*

### function `fillPolygon` (`L259–L282`, 24 lines)
```ts
function fillPolygon(poly: Array<[number, number]>, plot: (r: number, c: number) => void)
```
- **Calls**: `ceil`, `clamp`, `floor`, `plot`, `pointInPolygon`

### async function `fetchOsmTileElements` (`L284–L290`, 7 lines)
```ts
async function fetchOsmTileElements(south: number, west: number, north: number, east: number): Promise<OsmElement[]>
```
- **Calls**: `Error`, `fetch`, `json`, `timeout`, `toFixed`

### async function `fetchRealOsmFeatures` (`L292–L559`, 268 lines)
```ts
async function fetchRealOsmFeatures(bounds: Wgs84Bounds, elevation: number[]): Promise<OsmExtract>
```
- **Calls**: `Body`, `add`, `allSettled`, `bresenhamLine`, `cellIndex`, `clamp`, `fetchOsmTileElements`, `fill`, `fillPolygon`, `floor`, `get`, `has`, `includes`, `latLngToGrid`, `map`, `max`, `node`, `nodes`, `push`, `replace`, `round`, `set`, `test`, `toFixed`

### async function `fetchRealOpenMeteoWeather` (`L568–L638`, 71 lines)
```ts
async function fetchRealOpenMeteoWeather(lat: number, lon: number): Promise<RealWeatherBundle>
```
- **Calls**: `API`, `Error`, `clamp`, `computeVpdKpa`, `fetch`, `find`, `hour`, `isFinite`, `json`, `min`, `moisture`, `push`, `round`, `round2`, `sort`, `timeout`, `toFixed`

### function `ensureRealDir` (`L640–L642`, 3 lines)
```ts
function ensureRealDir()
```
- **Calls**: `existsSync`, `mkdirSync`

### function `saveRealDatasetToDisk` (`L644–L651`, 8 lines)
```ts
function saveRealDatasetToDisk(ds: DatasetVersion)
```
- **Calls**: `ensureRealDir`, `join`, `renameSync`, `replace`, `stringify`, `writeFileSync`

### export function `loadCachedRealDatasets` (`L653–L668`, 16 lines)
```ts
export function loadCachedRealDatasets(): DatasetVersion[]
```
- **Calls**: `endsWith`, `existsSync`, `isArray`, `join`, `parse`, `push`, `readFileSync`, `readdirSync`

### export async function `ingestRealWorldDataset` (`L670–L676`, 7 lines)
```ts
export async function ingestRealWorldDataset(params?:
```
- **Calls**: *(none)*

### export function `loadRealBenchmarksSummary` (`L830–L869`, 40 lines)
```ts
export function loadRealBenchmarksSummary(): BenchmarkSummary[]
```
- **Calls**: `Fires`, `existsSync`, `filter`, `forEach`, `join`, `map`, `max`, `push`, `readFileSync`, `slice`, `split`, `test`, `trim`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Real-World Geospatial Ingestion Engine (ZERO mock/synthetic terrain or weather).
   2 | // Sources (all free, keyless, public scientific/open data):
   3 | //   1. AWS Mapzen Terrarium DEM PNG tiles (SRTM/ASTER real elevation in meters)
   4 | //   2. OpenStreetMap v0.6 map.json API (real roads, water bodies, landcover, named assets)
   5 | //   3. Open-Meteo Forecast API (real live hourly temp, RH, wind, gusts, precip, VPD, soil moisture)
   6 | //   4. UCI Forest Fires & Algerian Forest Fires CSVs (real historical benchmarks)
   7 | 
   8 | import fs from "fs";
   9 | import path from "path";
  10 | import zlib from "zlib";
  11 | import {
  12 |   type AssetPoint,
  13 |   CELL_SIZE_M,
  14 |   type DatasetVersion,
  15 |   FUEL_MODELS,
  16 |   GRID_HEIGHT,
  17 |   GRID_WIDTH,
  18 |   TOTAL_CELLS,
  19 |   VegetationClass,
  20 |   type WaterStagingPoint,
  21 |   type WeatherObservation,
  22 |   type Wgs84Bounds,
  23 | } from "../src/core/contracts";
  24 | import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";
  25 | import { cellIndex, clamp, deterministicHash, round2 } from "../src/core/rng";
  26 | import { computeBoundsForCenter, GRID_BOUNDS_WGS84, latLngToGrid } from "../src/lib/geoProjection";
  27 | 
  28 | const REAL_DIR = path.resolve(process.cwd(), "storage", "datasets", "real");
  29 | const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");
  30 | const DEFAULT_NILGIRIS_ID = "REAL-NILGIRIS-2026";
  31 | const USER_AGENT = "alex-fireline/1.0 (wildfire-command-research)";
  32 | 
  33 | export interface DecodedPng {
  34 |   width: number;
  35 |   height: number;
  36 |   channels: 3 | 4;
  37 |   pixels: Uint8Array;
  38 | }
  39 | 
  40 | function paethPredictor(a: number, b: number, c: number): number {
  41 |   const p = a + b - c;
  42 |   const pa = Math.abs(p - a);
  43 |   const pb = Math.abs(p - b);
  44 |   const pc = Math.abs(p - c);
  45 |   if (pa <= pb && pa <= pc) return a;
  46 |   if (pb <= pc) return b;
  47 |   return c;
  48 | }
  49 | 
  50 | // Pure TypeScript 8-bit non-interlaced RGB/RGBA PNG decoder using built-in zlib.
  51 | export function decodePng8Bit(buf: Buffer): DecodedPng {
  52 |   const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  53 |   if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) {
  54 |     throw new Error("Invalid PNG signature");
  55 |   }
  56 |   let offset = 8;
  57 |   let width = 0;
  58 |   let height = 0;
  59 |   let bitDepth = 0;
  60 |   let colorType = 0;
  61 |   const idatChunks: Buffer[] = [];
  62 | 
  63 |   while (offset + 8 <= buf.length) {
  64 |     const len = buf.readUInt32BE(offset);
  65 |     const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
  66 |     const dataStart = offset + 8;
  67 |     const dataEnd = dataStart + len;
  68 |     if (dataEnd > buf.length) break;
  69 |     const chunk = buf.subarray(dataStart, dataEnd);
  70 |     if (type === "IHDR") {
  71 |       width = chunk.readUInt32BE(0);
  72 |       height = chunk.readUInt32BE(4);
  73 |       bitDepth = chunk[8];
  74 |       colorType = chunk[9];
  75 |     } else if (type === "IDAT") {
  76 |       idatChunks.push(chunk);
  77 |     } else if (type === "IEND") {
  78 |       break;
  79 |     }
  80 |     offset = dataEnd + 4; // skip CRC
  81 |   }
  82 | 
  83 |   if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
  84 |     throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  85 |   }
  86 |   const channels: 3 | 4 = colorType === 6 ? 4 : 3;
  87 |   const stride = width * channels;
  88 |   const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  89 |   const expectedLen = height * (stride + 1);
  90 |   if (raw.length < expectedLen) {
  91 |     throw new Error(`Truncated PNG scanlines (${raw.length} < ${expectedLen})`);
  92 |   }
  93 | 
  94 |   const pixels = new Uint8Array(width * height * channels);
  95 |   for (let y = 0; y < height; y++) {
  96 |     const filter = raw[y * (stride + 1)];
  97 |     const rowStart = y * (stride + 1) + 1;
  98 |     const outStart = y * stride;
  99 |     const prevStart = (y - 1) * stride;
 100 |     for (let x = 0; x < stride; x++) {
 101 |       const byte = raw[rowStart + x];
 102 |       const a = x >= channels ? pixels[outStart + x - channels] : 0;
 103 |       const b = y > 0 ? pixels[prevStart + x] : 0;
 104 |       const c = y > 0 && x >= channels ? pixels[prevStart + x - channels] : 0;
 105 |       let val = byte;
 106 |       if (filter === 1) val = (byte + a) & 0xff;
 107 |       else if (filter === 2) val = (byte + b) & 0xff;
 108 |       else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
 109 |       else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
 110 |       pixels[outStart + x] = val;
 111 |     }
 112 |   }
 113 |   return { width, height, channels, pixels };
 114 | }
 115 | 
 116 | function latLonToTileFloat(lat: number, lon: number, zoom: number): { x: number; y: number } {
 117 |   const n = 2 ** zoom;
 118 |   const x = ((lon + 180) / 360) * n;
 119 |   const latRad = (lat * Math.PI) / 180;
 120 |   const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
 121 |   return { x, y };
 122 | }
 123 | 
 124 | function sampleTerrariumElevation(tile: DecodedPng, px: number, py: number): number {
 125 |   const cx = clamp(px, 0, tile.width - 1);
 126 |   const cy = clamp(py, 0, tile.height - 1);
 127 |   const x0 = Math.floor(cx);
 128 |   const y0 = Math.floor(cy);
 129 |   const x1 = Math.min(tile.width - 1, x0 + 1);
 130 |   const y1 = Math.min(tile.height - 1, y0 + 1);
 131 |   const fx = cx - x0;
 132 |   const fy = cy - y0;
 133 | 
 134 |   const at = (x: number, y: number) => {
 135 |     const i = (y * tile.width + x) * tile.channels;
 136 |     return tile.pixels[i] * 256 + tile.pixels[i + 1] + tile.pixels[i + 2] / 256 - 32768;
 137 |   };
 138 |   const v00 = at(x0, y0);
 139 |   const v10 = at(x1, y0);
 140 |   const v01 = at(x0, y1);
 141 |   const v11 = at(x1, y1);
 142 |   const v0 = v00 + (v10 - v00) * fx;
 143 |   const v1 = v01 + (v11 - v01) * fx;
 144 |   return v0 + (v1 - v0) * fy;
 145 | }
 146 | 
 147 | async function fetchRealTerrariumElevationGrid(bounds: Wgs84Bounds): Promise<number[]> {
 148 |   const zoom = 13;
 149 |   const nw = latLonToTileFloat(bounds.north, bounds.west, zoom);
 150 |   const se = latLonToTileFloat(bounds.south, bounds.east, zoom);
 151 |   const txMin = Math.floor(nw.x);
 152 |   const txMax = Math.floor(se.x);
 153 |   const tyMin = Math.floor(nw.y);
 154 |   const tyMax = Math.floor(se.y);
 155 | 
 156 |   const tiles = new Map<string, DecodedPng>();
 157 |   const fetches: Promise<void>[] = [];
 158 |   for (let ty = tyMin; ty <= tyMax; ty++) {
 159 |     for (let tx = txMin; tx <= txMax; tx++) {
 160 |       const key = `${tx},${ty}`;
 161 |       fetches.push(
 162 |         (async () => {
 163 |           const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${tx}/${ty}.png`;
 164 |           const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
 165 |           if (!res.ok) throw new Error(`Terrarium DEM tile ${key} HTTP ${res.status}`);
 166 |           const buf = Buffer.from(await res.arrayBuffer());
 167 |           tiles.set(key, decodePng8Bit(buf));
 168 |         })(),
 169 |       );
 170 |     }
 171 |   }
 172 |   await Promise.all(fetches);
 173 | 
 174 |   const elevation = new Array<number>(TOTAL_CELLS);
 175 |   const dLat = (bounds.south - bounds.north) / GRID_HEIGHT;
 176 |   const dLng = (bounds.east - bounds.west) / GRID_WIDTH;
 177 | 
 178 |   for (let r = 0; r < GRID_HEIGHT; r++) {
 179 |     const lat = bounds.north + (r + 0.5) * dLat;
 180 |     for (let c = 0; c < GRID_WIDTH; c++) {
 181 |       const lon = bounds.west + (c + 0.5) * dLng;
 182 |       const tf = latLonToTileFloat(lat, lon, zoom);
 183 |       const tx = Math.floor(tf.x);
 184 |       const ty = Math.floor(tf.y);
 185 |       const tile = tiles.get(`${tx},${ty}`);
 186 |       if (!tile) {
 187 |         elevation[cellIndex(r, c)] = 0;
 188 |         continue;
 189 |       }
 190 |       const px = (tf.x - tx) * tile.width;
 191 |       const py = (tf.y - ty) * tile.height;
 192 |       const m = sampleTerrariumElevation(tile, px, py);
 193 |       elevation[cellIndex(r, c)] = round2(clamp(m, -100, 8900));
 194 |     }
 195 |   }
 196 |   return elevation;
 197 | }
 198 | 
 199 | interface OsmElement {
 200 |   type: "node" | "way" | "relation";
 201 |   id: number;
 202 |   lat?: number;
 203 |   lon?: number;
 204 |   nodes?: number[];
 205 |   tags?: Record<string, string>;
 206 | }
 207 | 
 208 | interface OsmExtract {
 209 |   roads: number[];
 210 |   roadClass: number[];
 211 |   waterSources: number[];
 212 |   vegetation: VegetationClass[];
 213 |   vegetationTagged: boolean[];
 214 |   assets: AssetPoint[];
 215 |   waterStagingPoints: WaterStagingPoint[];
 216 |   elementCount: number;
 217 | }
 218 | 
 219 | function bresenhamLine(r0: number, c0: number, r1: number, c1: number, plot: (r: number, c: number) => void) {
 220 |   let x0 = c0;
 221 |   let y0 = r0;
 222 |   const x1 = c1;
 223 |   const y1 = r1;
 224 |   const dx = Math.abs(x1 - x0);
 225 |   const dy = Math.abs(y1 - y0);
 226 |   const sx = x0 < x1 ? 1 : -1;
 227 |   const sy = y0 < y1 ? 1 : -1;
 228 |   let err = dx - dy;
 229 |   for (let steps = 0; steps < 256; steps++) {
 230 |     if (y0 >= 0 && y0 < GRID_HEIGHT && x0 >= 0 && x0 < GRID_WIDTH) {
 231 |       plot(y0, x0);
 232 |     }
 233 |     if (x0 === x1 && y0 === y1) break;
 234 |     const e2 = 2 * err;
 235 |     if (e2 > -dy) {
 236 |       err -= dy;
 237 |       x0 += sx;
 238 |     }
 239 |     if (e2 < dx) {
 240 |       err += dx;
 241 |       y0 += sy;
 242 |     }
 243 |   }
 244 | }
 245 | 
 246 | function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
 247 |   let inside = false;
 248 |   for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
 249 |     const xi = poly[i][0];
 250 |     const yi = poly[i][1];
 251 |     const xj = poly[j][0];
 252 |     const yj = poly[j][1];
 253 |     const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
 254 |     if (intersect) inside = !inside;
 255 |   }
 256 |   return inside;
 257 | }
 258 | 
 259 | function fillPolygon(poly: Array<[number, number]>, plot: (r: number, c: number) => void) {
 260 |   if (poly.length < 3) return;
 261 |   let minR = GRID_HEIGHT;
 262 |   let maxR = -1;
 263 |   let minC = GRID_WIDTH;
 264 |   let maxC = -1;
 265 |   for (const [c, r] of poly) {
 266 |     if (r < minR) minR = Math.floor(r);
 267 |     if (r > maxR) maxR = Math.ceil(r);
 268 |     if (c < minC) minC = Math.floor(c);
 269 |     if (c > maxC) maxC = Math.ceil(c);
 270 |   }
 271 |   minR = clamp(minR, 0, GRID_HEIGHT - 1);
 272 |   maxR = clamp(maxR, 0, GRID_HEIGHT - 1);
 273 |   minC = clamp(minC, 0, GRID_WIDTH - 1);
 274 |   maxC = clamp(maxC, 0, GRID_WIDTH - 1);
 275 |   for (let r = minR; r <= maxR; r++) {
 276 |     for (let c = minC; c <= maxC; c++) {
 277 |       if (pointInPolygon(c + 0.5, r + 0.5, poly)) {
 278 |         plot(r, c);
 279 |       }
 280 |     }
 281 |   }
 282 | }
 283 | 
 284 | async function fetchOsmTileElements(south: number, west: number, north: number, east: number): Promise<OsmElement[]> {
 285 |   const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${west.toFixed(5)},${south.toFixed(5)},${east.toFixed(5)},${north.toFixed(5)}`;
 286 |   const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
 287 |   if (!res.ok) throw new Error(`OSM map.json HTTP ${res.status}`);
 288 |   const data = (await res.json()) as { elements?: OsmElement[] };
 289 |   return data.elements ?? [];
 290 | }
 291 | 
 292 | async function fetchRealOsmFeatures(bounds: Wgs84Bounds, elevation: number[]): Promise<OsmExtract> {
 293 |   const midLat = (bounds.north + bounds.south) / 2;
 294 |   const midLon = (bounds.west + bounds.east) / 2;
 295 |   const subBoxes: Array<[number, number, number, number]> = [
 296 |     [midLat, bounds.west, bounds.north, midLon],
 297 |     [midLat, midLon, bounds.north, bounds.east],
 298 |     [bounds.south, bounds.west, midLat, midLon],
 299 |     [bounds.south, midLon, midLat, bounds.east],
 300 |   ];
 301 | 
 302 |   const settled = await Promise.allSettled(subBoxes.map((b) => fetchOsmTileElements(b[0], b[1], b[2], b[3])));
 303 |   const nodeMap = new Map<number, { lat: number; lon: number }>();
 304 |   const ways: OsmElement[] = [];
 305 |   const taggedNodes: OsmElement[] = [];
 306 |   const seenWays = new Set<number>();
 307 |   const seenNodes = new Set<number>();
 308 |   let totalElements = 0;
 309 | 
 310 |   for (const r of settled) {
 311 |     if (r.status !== "fulfilled") continue;
 312 |     totalElements += r.value.length;
 313 |     for (const el of r.value) {
 314 |       if (el.type === "node" && typeof el.lat === "number" && typeof el.lon === "number") {
 315 |         nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
 316 |         if (el.tags && !seenNodes.has(el.id)) {
 317 |           seenNodes.add(el.id);
 318 |           taggedNodes.push(el);
 319 |         }
 320 |       } else if (el.type === "way" && el.tags && !seenWays.has(el.id)) {
 321 |         seenWays.add(el.id);
 322 |         ways.push(el);
 323 |       }
 324 |     }
 325 |   }
 326 | 
 327 |   const roads = new Array<number>(TOTAL_CELLS).fill(0);
 328 |   const roadClass = new Array<number>(TOTAL_CELLS).fill(0);
 329 |   const waterSources = new Array<number>(TOTAL_CELLS).fill(0);
 330 |   const vegetation = new Array<VegetationClass>(TOTAL_CELLS).fill(VegetationClass.SHRUBLAND);
 331 |   const vegetationTagged = new Array<boolean>(TOTAL_CELLS).fill(false);
 332 |   const assets: AssetPoint[] = [];
 333 |   const waterStagingPoints: WaterStagingPoint[] = [];
 334 |   const assetCoordsSeen = new Set<string>();
 335 |   const waterCoordsSeen = new Set<string>();
 336 |   const waterNamesSeen = new Set<string>();
 337 | 
 338 |   const toGridFloat = (lat: number, lon: number): [number, number] => {
 339 |     const c = ((lon - bounds.west) / (bounds.east - bounds.west)) * GRID_WIDTH;
 340 |     const r = ((lat - bounds.north) / (bounds.south - bounds.north)) * GRID_HEIGHT;
 341 |     return [c, r];
 342 |   };
 343 | 
 344 |   for (const w of ways) {
 345 |     const tags = w.tags ?? {};
 346 |     const nodeIds = w.nodes ?? [];
 347 |     const pts: Array<[number, number]> = [];
 348 |     for (const nid of nodeIds) {
 349 |       const nd = nodeMap.get(nid);
 350 |       if (nd) pts.push(toGridFloat(nd.lat, nd.lon));
 351 |     }
 352 |     if (pts.length < 2) continue;
 353 | 
 354 |     // 1) Roads
 355 |     const hw = tags.highway;
 356 |     if (hw) {
 357 |       const tier =
 358 |         hw === "motorway" || hw === "trunk" || hw === "primary" || hw === "secondary" || hw === "tertiary"
 359 |           ? 3
 360 |           : hw === "unclassified" || hw === "residential" || hw === "living_street"
 361 |             ? 2
 362 |             : hw === "track" || hw === "service" || hw === "path" || hw === "footway"
 363 |               ? 1
 364 |               : 0;
 365 |       if (tier > 0) {
 366 |         for (let i = 1; i < pts.length; i++) {
 367 |           bresenhamLine(
 368 |             Math.floor(pts[i - 1][1]),
 369 |             Math.floor(pts[i - 1][0]),
 370 |             Math.floor(pts[i][1]),
 371 |             Math.floor(pts[i][0]),
 372 |             (r, c) => {
 373 |               const idx = cellIndex(r, c);
 374 |               if (tier >= 2 || hw === "track") roads[idx] = 1;
 375 |               if (tier > roadClass[idx]) roadClass[idx] = tier;
 376 |             },
 377 |           );
 378 |         }
 379 |       }
 380 |     }
 381 | 
 382 |     // 2) Water bodies / streams
 383 |     const isWaterArea =
 384 |       tags.natural === "water" ||
 385 |       tags.landuse === "reservoir" ||
 386 |       tags.landuse === "basin" ||
 387 |       Boolean(tags.water);
 388 |     const isWaterway = Boolean(tags.waterway && tags.waterway !== "dam");
 389 |     if (isWaterArea || isWaterway) {
 390 |       const markWater = (r: number, c: number) => {
 391 |         const idx = cellIndex(r, c);
 392 |         waterSources[idx] = 1;
 393 |         vegetation[idx] = VegetationClass.WATER;
 394 |         vegetationTagged[idx] = true;
 395 |       };
 396 |       const isClosed = nodeIds[0] === nodeIds[nodeIds.length - 1] && pts.length >= 4;
 397 |       if (isWaterArea && isClosed) {
 398 |         fillPolygon(pts, markWater);
 399 |       } else {
 400 |         for (let i = 1; i < pts.length; i++) {
 401 |           bresenhamLine(
 402 |             Math.floor(pts[i - 1][1]),
 403 |             Math.floor(pts[i - 1][0]),
 404 |             Math.floor(pts[i][1]),
 405 |             Math.floor(pts[i][0]),
 406 |             markWater,
 407 |           );
 408 |         }
 409 |       }
 410 |       if (tags.name && waterStagingPoints.length < 12) {
 411 |         const midPt = pts[Math.floor(pts.length / 2)];
 412 |         const rr = clamp(Math.floor(midPt[1]), 0, GRID_HEIGHT - 1);
 413 |         const cc = clamp(Math.floor(midPt[0]), 0, GRID_WIDTH - 1);
 414 |         const key = `${rr},${cc}`;
 415 |         const normName = tags.name.trim().toLowerCase();
 416 |         if (!waterCoordsSeen.has(key) && !waterNamesSeen.has(normName)) {
 417 |           waterCoordsSeen.add(key);
 418 |           waterNamesSeen.add(normName);
 419 |           waterStagingPoints.push({
 420 |             pointId: `OSM-WTR-${w.id}`,
 421 |             name: tags.name,
 422 |             kind: tags.waterway === "stream" || tags.waterway === "river" ? "CREEK_DRAFT" : "RESERVOIR",
 423 |             row: rr,
 424 |             col: cc,
 425 |             capacityLiters: isWaterArea ? 250_000 : 40_000,
 426 |             flowRateLpm: isWaterArea ? 1800 : 850,
 427 |             elevationM: elevation[cellIndex(rr, cc)] ?? 0,
 428 |           });
 429 |         }
 430 |       }
 431 |     }
 432 | 
 433 |     // 3) Landcover / Vegetation polygons
 434 |     const isClosed = nodeIds[0] === nodeIds[nodeIds.length - 1] && pts.length >= 4;
 435 |     if (isClosed) {
 436 |       let vegClass: VegetationClass | null = null;
 437 |       if (tags.natural === "wood" || tags.landuse === "forest") vegClass = VegetationClass.DENSE_FOREST;
 438 |       else if (tags.landuse === "orchard" || tags.natural === "tree_row") vegClass = VegetationClass.OPEN_WOODLAND;
 439 |       else if (tags.natural === "scrub" || tags.natural === "heath") vegClass = VegetationClass.SHRUBLAND;
 440 |       else if (tags.natural === "grassland" || tags.landuse === "meadow" || tags.landuse === "grass" || tags.landuse === "farmland")
 441 |         vegClass = VegetationClass.SHORT_GRASS;
 442 |       else if (tags.natural === "bare_rock" || tags.natural === "scree" || tags.landuse === "quarry")
 443 |         vegClass = VegetationClass.ROCK_BARREN;
 444 |       else if (
 445 |         tags.landuse === "residential" ||
 446 |         tags.landuse === "commercial" ||
 447 |         tags.landuse === "industrial" ||
 448 |         tags.building === "yes"
 449 |       )
 450 |         vegClass = VegetationClass.URBAN_SETTLEMENT;
 451 | 
 452 |       if (vegClass !== null) {
 453 |         fillPolygon(pts, (r, c) => {
 454 |           const idx = cellIndex(r, c);
 455 |           if (waterSources[idx] === 1) return;
 456 |           vegetation[idx] = vegClass!;
 457 |           vegetationTagged[idx] = true;
 458 |         });
 459 |       }
 460 |     }
 461 |   }
 462 | 
 463 |   // 4) Real protected assets from OSM nodes (places, hospitals, schools, fire stations, power)
 464 |   for (const nd of taggedNodes) {
 465 |     if (assets.length >= 16) break;
 466 |     const tags = nd.tags ?? {};
 467 |     const cell = latLngToGrid(nd.lat!, nd.lon!, bounds);
 468 |     if (!cell) continue;
 469 |     const key = `${Math.floor(cell.row / 2)},${Math.floor(cell.col / 2)}`;
 470 | 
 471 |     let assetType: AssetPoint["type"] | null = null;
 472 |     let priorityWeight = 1.5;
 473 |     let pop = 0;
 474 |     let structures = 1;
 475 |     let name = tags.name ?? "";
 476 | 
 477 |     if (
 478 |       tags.amenity === "fire_station" ||
 479 |       tags.amenity === "hospital" ||
 480 |       tags.amenity === "clinic" ||
 481 |       (tags.name && /hospital|fire station|medical college/i.test(tags.name))
 482 |     ) {
 483 |       assetType = "INFRASTRUCTURE";
 484 |       priorityWeight = 3.8;
 485 |       pop = tags.amenity === "hospital" || /hospital/i.test(tags.name ?? "") ? 280 : 60;
 486 |       structures = tags.amenity === "hospital" || /hospital/i.test(tags.name ?? "") ? 4 : 2;
 487 |       if (!name) name = (tags.amenity ?? "hospital").replace("_", " ").toUpperCase();
 488 |     } else if (tags.amenity === "school" || tags.amenity === "college" || tags.amenity === "university") {
 489 |       assetType = "SETTLEMENT";
 490 |       priorityWeight = 3.2;
 491 |       pop = 240;
 492 |       structures = 3;
 493 |       if (!name) name = `${tags.amenity.toUpperCase()} (${cell.row},${cell.col})`;
 494 |     } else if (tags.power === "substation" || tags.amenity === "townhall" || tags.amenity === "water_tower") {
 495 |       assetType = tags.amenity === "water_tower" ? "WATER_SOURCE" : "INFRASTRUCTURE";
 496 |       priorityWeight = 2.9;
 497 |       structures = 1;
 498 |       if (!name) name = (tags.power ?? tags.amenity ?? "Infrastructure").toUpperCase();
 499 |     } else if (tags.place && ["town", "village", "suburb", "hamlet", "neighbourhood"].includes(tags.place) && tags.name) {
 500 |       assetType = "SETTLEMENT";
 501 |       priorityWeight = tags.place === "town" ? 4.0 : tags.place === "village" ? 3.0 : 2.1;
 502 |       pop = tags.place === "town" ? 1200 : tags.place === "village" ? 400 : 120;
 503 |       structures = tags.place === "town" ? 120 : tags.place === "village" ? 45 : 14;
 504 |     }
 505 | 
 506 |     if (assetType && !assetCoordsSeen.has(key)) {
 507 |       assetCoordsSeen.add(key);
 508 |       const idx = cellIndex(cell.row, cell.col);
 509 |       if (waterSources[idx] === 0 && assetType === "SETTLEMENT") {
 510 |         vegetation[idx] = VegetationClass.URBAN_SETTLEMENT;
 511 |         vegetationTagged[idx] = true;
 512 |       }
 513 |       assets.push({
 514 |         assetId: `OSM-AST-${nd.id}`,
 515 |         name,
 516 |         type: assetType,
 517 |         row: cell.row,
 518 |         col: cell.col,
 519 |         priorityWeight,
 520 |         populationAtRisk: pop,
 521 |         evacuationTimeMin: Math.max(8, Math.round(pop > 500 ? 35 : pop > 100 ? 22 : 12)),
 522 |         accessRoadClass: roadClass[idx] >= 3 ? "PAVED_HIGHWAY" : roadClass[idx] === 2 ? "FOREST_GRAVEL" : "TRAIL",
 523 |         structuresCount: structures,
 524 |         notes: `Real OpenStreetMap node (${nd.lat!.toFixed(4)}, ${nd.lon!.toFixed(4)})`,
 525 |       });
 526 |     }
 527 |   }
 528 | 
 529 |   // Fallback for water staging points if no named OSM waterway in box: pick up to 3 real water cells if present.
 530 |   if (waterStagingPoints.length === 0) {
 531 |     for (let r = 0; r < GRID_HEIGHT && waterStagingPoints.length < 3; r += 8) {
 532 |       for (let c = 0; c < GRID_WIDTH && waterStagingPoints.length < 3; c += 8) {
 533 |         if (waterSources[cellIndex(r, c)] === 1) {
 534 |           waterStagingPoints.push({
 535 |             pointId: `OSM-WTR-CELL-${r}-${c}`,
 536 |             name: `OSM Water Body (${r}, ${c})`,
 537 |             kind: "RESERVOIR",
 538 |             row: r,
 539 |             col: c,
 540 |             capacityLiters: 120_000,
 541 |             flowRateLpm: 1200,
 542 |             elevationM: elevation[cellIndex(r, c)] ?? 0,
 543 |           });
 544 |         }
 545 |       }
 546 |     }
 547 |   }
 548 | 
 549 |   return {
 550 |     roads,
 551 |     roadClass,
 552 |     waterSources,
 553 |     vegetation,
 554 |     vegetationTagged,
 555 |     assets,
 556 |     waterStagingPoints,
 557 |     elementCount: totalElements,
 558 |   };
 559 | }
 560 | 
 561 | interface RealWeatherBundle {
 562 |   series: WeatherObservation[];
 563 |   soilMoistureFraction: number;
 564 |   fineFuelMoisture1h: number;
 565 |   sourceLabel: string;
 566 | }
 567 | 
 568 | async function fetchRealOpenMeteoWeather(lat: number, lon: number): Promise<RealWeatherBundle> {
 569 |   const url =
 570 |     `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
 571 |     `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,vapour_pressure_deficit,soil_moisture_0_to_1cm` +
 572 |     `&forecast_days=1&wind_speed_unit=ms`;
 573 | 
 574 |   const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
 575 |   if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
 576 |   const data = (await res.json()) as {
 577 |     hourly?: {
 578 |       temperature_2m?: number[];
 579 |       relative_humidity_2m?: number[];
 580 |       wind_speed_10m?: number[];
 581 |       wind_gusts_10m?: number[];
 582 |       wind_direction_10m?: number[];
 583 |       precipitation?: number[];
 584 |       vapour_pressure_deficit?: number[];
 585 |       soil_moisture_0_to_1cm?: number[];
 586 |     };
 587 |   };
 588 |   const h = data.hourly;
 589 |   const temps = h?.temperature_2m ?? [];
 590 |   const count = Math.min(24, temps.length);
 591 |   if (count === 0) throw new Error("Open-Meteo returned empty hourly series");
 592 | 
 593 |   const series: WeatherObservation[] = [];
 594 |   for (let i = 0; i < count; i++) {
 595 |     const temperatureC = round2(clamp(temps[i] ?? 24, -20, 60));
 596 |     const relativeHumidityPct = Math.round(clamp(h?.relative_humidity_2m?.[i] ?? 45, 5, 100));
 597 |     const windSpeedMps = round2(clamp(h?.wind_speed_10m?.[i] ?? 3, 0, 50));
 598 |     const windGustMps = round2(clamp(h?.wind_gusts_10m?.[i] ?? windSpeedMps * 1.25, windSpeedMps, 70));
 599 |     const windFromDeg = Math.round((((h?.wind_direction_10m?.[i] ?? 225) % 360) + 360) % 360);
 600 |     const precipitationMmPerHr = round2(clamp(h?.precipitation?.[i] ?? 0, 0, 150));
 601 |     const vpdKpa = round2(h?.vapour_pressure_deficit?.[i] ?? computeVpdKpa(temperatureC, relativeHumidityPct));
 602 |     const hainesIndex = clamp(
 603 |       Math.round(2 + (vpdKpa > 3.8 ? 3 : vpdKpa > 2.2 ? 2 : vpdKpa > 1.2 ? 1 : 0) + (windSpeedMps > 11 ? 1 : 0)),
 604 |       2,
 605 |       6,
 606 |     );
 607 |     series.push({
 608 |       tick: i,
 609 |       simulatedMinutes: i * 60,
 610 |       windSpeedMps,
 611 |       windGustMps,
 612 |       windFromDeg,
 613 |       temperatureC,
 614 |       relativeHumidityPct,
 615 |       vpdKpa,
 616 |       hainesIndex,
 617 |       precipitationMmPerHr,
 618 |     });
 619 |   }
 620 | 
 621 |   // Pick peak fire-weather hour (highest VPD) to compute equilibrium dead fine-fuel moisture (Simard/NFDRS proxy).
 622 |   const peakWx = [...series].sort((a, b) => b.vpdKpa - a.vpdKpa)[0] ?? series[0];
 623 |   const emcPct =
 624 |     peakWx.relativeHumidityPct < 10
 625 |       ? 0.03229 + 0.281073 * peakWx.relativeHumidityPct - 0.000578 * peakWx.relativeHumidityPct * peakWx.temperatureC
 626 |       : peakWx.relativeHumidityPct < 50
 627 |         ? 2.22749 + 0.160107 * peakWx.relativeHumidityPct - 0.01478 * peakWx.temperatureC
 628 |         : 21.0606 + 0.005565 * peakWx.relativeHumidityPct * peakWx.relativeHumidityPct - 0.00035 * peakWx.relativeHumidityPct * peakWx.temperatureC - 0.483199 * peakWx.relativeHumidityPct;
 629 |   const fineFuelMoisture1h = round2(clamp(emcPct / 100, 0.04, 0.35));
 630 |   const rawSoil = h?.soil_moisture_0_to_1cm?.find((v) => typeof v === "number" && Number.isFinite(v)) ?? 0.28;
 631 | 
 632 |   return {
 633 |     series,
 634 |     soilMoistureFraction: clamp(rawSoil, 0.05, 0.95),
 635 |     fineFuelMoisture1h,
 636 |     sourceLabel: "Open-Meteo Forecast API (live hourly)",
 637 |   };
 638 | }
 639 | 
 640 | function ensureRealDir() {
 641 |   if (!fs.existsSync(REAL_DIR)) fs.mkdirSync(REAL_DIR, { recursive: true });
 642 | }
 643 | 
 644 | function saveRealDatasetToDisk(ds: DatasetVersion) {
 645 |   ensureRealDir();
 646 |   const safeId = ds.datasetVersionId.replace(/[^a-zA-Z0-9._-]/g, "_");
 647 |   const full = path.join(REAL_DIR, `${safeId}.json`);
 648 |   const tmp = `${full}.tmp`;
 649 |   fs.writeFileSync(tmp, JSON.stringify(ds), "utf-8");
 650 |   fs.renameSync(tmp, full);
 651 | }
 652 | 
 653 | export function loadCachedRealDatasets(): DatasetVersion[] {
 654 |   if (!fs.existsSync(REAL_DIR)) return [];
 655 |   const out: DatasetVersion[] = [];
 656 |   for (const fn of fs.readdirSync(REAL_DIR)) {
 657 |     if (!fn.endsWith(".json")) continue;
 658 |     try {
 659 |       const ds = JSON.parse(fs.readFileSync(path.join(REAL_DIR, fn), "utf-8")) as DatasetVersion;
 660 |       if (ds && ds.datasetVersionId && Array.isArray(ds.elevation) && ds.elevation.length === TOTAL_CELLS) {
 661 |         out.push(ds);
 662 |       }
 663 |     } catch {
 664 |       // Ignore corrupt cache file
 665 |     }
 666 |   }
 667 |   return out;
 668 | }
 669 | 
 670 | export async function ingestRealWorldDataset(params?: {
 671 |   datasetVersionId?: string;
 672 |   name?: string;
 673 |   lat?: number;
 674 |   lon?: number;
 675 |   bounds?: Wgs84Bounds;
 676 | }): Promise<DatasetVersion> {
 677 |   const isDefaultNilgiris = params?.lat === undefined && params?.lon === undefined && !params?.bounds;
 678 |   const bounds: Wgs84Bounds = params?.bounds
 679 |     ? params.bounds
 680 |     : isDefaultNilgiris
 681 |       ? GRID_BOUNDS_WGS84
 682 |       : computeBoundsForCenter(params!.lat!, params!.lon!, 3.2);
 683 | 
 684 |   const centerLat = (bounds.north + bounds.south) / 2;
 685 |   const centerLon = (bounds.west + bounds.east) / 2;
 686 |   const datasetVersionId =
 687 |     params?.datasetVersionId ??
 688 |     (isDefaultNilgiris ? DEFAULT_NILGIRIS_ID : `REAL-${Math.abs(Math.round(centerLat * 100))}-${Math.abs(Math.round(centerLon * 100))}-${Date.now().toString(36).slice(-4).toUpperCase()}`);
 689 |   const label =
 690 |     params?.name ??
 691 |     (isDefaultNilgiris
 692 |       ? "Nilgiris / Ooty Real Terrain & Infrastructure"
 693 |       : `Real Sector (${centerLat.toFixed(3)}°, ${centerLon.toFixed(3)}°)`);
 694 | 
 695 |   const elevation = await fetchRealTerrariumElevationGrid(bounds);
 696 |   const { slopeDeg, aspectDeg } = deriveSlopeAndAspect(elevation, GRID_WIDTH, GRID_HEIGHT, CELL_SIZE_M);
 697 |   const [osm, weather] = await Promise.all([
 698 |     fetchRealOsmFeatures(bounds, elevation),
 699 |     fetchRealOpenMeteoWeather(centerLat, centerLon),
 700 |   ]);
 701 | 
 702 |   // Fill untagged landcover cells deterministically from REAL elevation, slope & OSM neighborhood
 703 |   // (no synthetic random noise).
 704 |   const vegetation = [...osm.vegetation];
 705 |   const fuelLoad = new Array<number>(TOTAL_CELLS);
 706 |   const fuelMoisture = new Array<number>(TOTAL_CELLS);
 707 |   const burnableMask = new Array<number>(TOTAL_CELLS);
 708 |   const canopyCoverPct = new Array<number>(TOTAL_CELLS);
 709 |   const deadFuelMoisture1h = new Array<number>(TOTAL_CELLS);
 710 |   const soilMoisturePct = new Array<number>(TOTAL_CELLS);
 711 | 
 712 |   const minElev = Math.min(...elevation);
 713 |   const maxElev = Math.max(...elevation);
 714 |   const elevSpan = Math.max(1, maxElev - minElev);
 715 | 
 716 |   for (let i = 0; i < TOTAL_CELLS; i++) {
 717 |     if (!osm.vegetationTagged[i]) {
 718 |       const relElev = (elevation[i] - minElev) / elevSpan;
 719 |       const sl = slopeDeg[i];
 720 |       if (osm.waterSources[i] === 1) {
 721 |         vegetation[i] = VegetationClass.WATER;
 722 |       } else if (sl >= 38) {
 723 |         vegetation[i] = VegetationClass.ROCK_BARREN;
 724 |       } else if (relElev > 0.62 && sl < 28) {
 725 |         vegetation[i] = VegetationClass.DENSE_FOREST;
 726 |       } else if (relElev > 0.35) {
 727 |         vegetation[i] = VegetationClass.OPEN_WOODLAND;
 728 |       } else if (sl >= 18) {
 729 |         vegetation[i] = VegetationClass.DRY_CHAPARRAL;
 730 |       } else {
 731 |         vegetation[i] = VegetationClass.SHRUBLAND;
 732 |       }
 733 |     }
 734 | 
 735 |     const vc = vegetation[i];
 736 |     const fm = FUEL_MODELS[vc];
 737 |     burnableMask[i] = fm.burnable ? 1 : 0;
 738 |     fuelLoad[i] = fm.fuelLoadKgPerM2;
 739 |     const canopy =
 740 |       vc === VegetationClass.DENSE_FOREST
 741 |         ? 82
 742 |         : vc === VegetationClass.OPEN_WOODLAND
 743 |           ? 52
 744 |           : vc === VegetationClass.SHRUBLAND
 745 |             ? 28
 746 |             : vc === VegetationClass.DRY_CHAPARRAL
 747 |               ? 32
 748 |               : vc === VegetationClass.SHORT_GRASS
 749 |                 ? 10
 750 |                 : 0;
 751 |     canopyCoverPct[i] = canopy;
 752 | 
 753 |     // Slight topographic wetness adjustment from real slope + real Open-Meteo soil & fine-fuel moisture
 754 |     const slopeDry = clamp((slopeDeg[i] / 40) * 0.05, 0, 0.05);
 755 |     const soilPct = vc === VegetationClass.WATER ? 100 : Math.round(clamp(weather.soilMoistureFraction * 100 + (canopy * 0.12) - slopeDeg[i] * 0.25, 10, 95));
 756 |     soilMoisturePct[i] = soilPct;
 757 |     const dfm1h = vc === VegetationClass.WATER ? 1 : round2(clamp(weather.fineFuelMoisture1h + (canopy > 50 ? 0.03 : 0) - slopeDry * 0.4, 0.04, 0.45));
 758 |     deadFuelMoisture1h[i] = dfm1h;
 759 |     fuelMoisture[i] = vc === VegetationClass.WATER ? 1 : round2(clamp(dfm1h + (soilPct / 100) * 0.18, 0.06, 0.6));
 760 |   }
 761 | 
 762 |   // Approximate UTM zone EPSG code for the target longitude/latitude
 763 |   const utmZone = clamp(Math.floor((centerLon + 180) / 6) + 1, 1, 60);
 764 |   const epsg = centerLat >= 0 ? `EPSG:${32600 + utmZone}` : `EPSG:${32700 + utmZone}`;
 765 |   const now = new Date().toISOString();
 766 |   const gridHash = deterministicHash(
 767 |     `${datasetVersionId}:${elevation.slice(0, 24).join(",")}:${osm.assets.length}:${weather.series.length}`,
 768 |   );
 769 |   const provenanceSources = [
 770 |     "AWS Mapzen Terrarium DEM (z13 SRTM/ASTER elevation)",
 771 |     `OpenStreetMap v0.6 API (${osm.elementCount} real elements: roads, water, landcover, assets)`,
 772 |     `${weather.sourceLabel} (${weather.series.length} hourly slices)`,
 773 |   ];
 774 | 
 775 |   const partial: Omit<DatasetVersion, "readiness"> = {
 776 |     datasetVersionId,
 777 |     name: label,
 778 |     description: `Live-ingested real-world 64×64 dataset (${centerLat.toFixed(4)}°, ${centerLon.toFixed(4)}°). ${provenanceSources.join(" · ")}.`,
 779 |     sourceClass: "LIVE_INGESTED",
 780 |     wgs84Bounds: bounds,
 781 |     provenanceSources,
 782 |     createdAt: now,
 783 |     gridSpec: {
 784 |       gridSpecId: `GRID-${datasetVersionId}`,
 785 |       width: GRID_WIDTH,
 786 |       height: GRID_HEIGHT,
 787 |       cellSizeM: CELL_SIZE_M,
 788 |       crs: epsg,
 789 |       transform: [bounds.west, (bounds.east - bounds.west) / GRID_WIDTH, 0, bounds.north, 0, (bounds.south - bounds.north) / GRID_HEIGHT],
 790 |       bounds: [bounds.west, bounds.south, bounds.east, bounds.north],
 791 |       noDataValue: -9999,
 792 |       alignmentPolicy: "real-dem-osm-openmeteo-64x64-v1",
 793 |       gridHash,
 794 |     },
 795 |     elevation,
 796 |     slopeDeg,
 797 |     aspectDeg,
 798 |     vegetation,
 799 |     fuelLoad,
 800 |     fuelMoisture,
 801 |     roads: osm.roads,
 802 |     roadClass: osm.roadClass,
 803 |     waterSources: osm.waterSources,
 804 |     burnableMask,
 805 |     canopyCoverPct,
 806 |     deadFuelMoisture1h,
 807 |     soilMoisturePct,
 808 |     assets: osm.assets,
 809 |     waterStagingPoints: osm.waterStagingPoints,
 810 |     weatherSeries: weather.series,
 811 |   };
 812 | 
 813 |   const ds: DatasetVersion = {
 814 |     ...partial,
 815 |     readiness: evaluateDatasetReadiness(partial),
 816 |   };
 817 |   saveRealDatasetToDisk(ds);
 818 |   return ds;
 819 | }
 820 | 
 821 | export interface BenchmarkSummary {
 822 |   id: string;
 823 |   name: string;
 824 |   source: string;
 825 |   rows: number;
 826 |   columns: string[];
 827 |   sampleRows: Array<Record<string, string>>;
 828 | }
 829 | 
 830 | export function loadRealBenchmarksSummary(): BenchmarkSummary[] {
 831 |   const out: BenchmarkSummary[] = [];
 832 |   const forestPath = path.join(LIVE_DIR, "uci_forest_fires", "forestfires.csv");
 833 |   if (fs.existsSync(forestPath)) {
 834 |     const lines = fs.readFileSync(forestPath, "utf-8").split(/\r?\n/).filter((l) => l.trim());
 835 |     const headers = (lines[0] ?? "").split(",").map((h) => h.trim());
 836 |     const sampleRows = lines.slice(1, 6).map((l) => {
 837 |       const cols = l.split(",");
 838 |       const rec: Record<string, string> = {};
 839 |       headers.forEach((h, i) => (rec[h] = (cols[i] ?? "").trim()));
 840 |       return rec;
 841 |     });
 842 |     out.push({
 843 |       id: "UCI-FOREST-FIRES",
 844 |       name: "Montesinho Forest Fires (Portugal)",
 845 |       source: "UCI ML Repository #162 (CC-BY-4.0)",
 846 |       rows: Math.max(0, lines.length - 1),
 847 |       columns: headers,
 848 |       sampleRows,
 849 |     });
 850 |   }
 851 | 
 852 |   const algPath = path.join(LIVE_DIR, "uci_algerian_fires", "Algerian_forest_fires_dataset_UPDATE.csv");
 853 |   if (fs.existsSync(algPath)) {
 854 |     const lines = fs
 855 |       .readFileSync(algPath, "utf-8")
 856 |       .split(/\r?\n/)
 857 |       .map((l) => l.trim())
 858 |       .filter((l) => l.length > 0 && /^\d{1,2},/.test(l));
 859 |     out.push({
 860 |       id: "UCI-ALGERIAN-FIRES",
 861 |       name: "Algerian Forest Fires (Bejaia & Sidi Bel-Abbes)",
 862 |       source: "UCI ML Repository #547 (CC-BY-4.0)",
 863 |       rows: lines.length,
 864 |       columns: ["day", "month", "year", "Temperature", "RH", "Ws", "Rain", "FFMC", "DMC", "DC", "ISI", "BUI", "FWI", "Classes"],
 865 |       sampleRows: [],
 866 |     });
 867 |   }
 868 |   return out;
 869 | }
 870 | 
```
