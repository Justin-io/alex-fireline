// Real-World Geospatial Ingestion Engine (ZERO mock/synthetic terrain or weather).
// Sources (all free, keyless, public scientific/open data):
//   1. AWS Mapzen Terrarium DEM PNG tiles (SRTM/ASTER real elevation in meters)
//   2. OpenStreetMap v0.6 map.json API (real roads, water bodies, landcover, named assets)
//   3. Open-Meteo Forecast API (real live hourly temp, RH, wind, gusts, precip, VPD, soil moisture)
//   4. UCI Forest Fires & Algerian Forest Fires CSVs (real historical benchmarks)

import fs from "fs";
import path from "path";
import zlib from "zlib";
import {
  type AssetPoint,
  CELL_SIZE_M,
  type DatasetVersion,
  FUEL_MODELS,
  GRID_HEIGHT,
  GRID_WIDTH,
  TOTAL_CELLS,
  VegetationClass,
  type WaterStagingPoint,
  type WeatherObservation,
  type Wgs84Bounds,
} from "../src/core/contracts";
import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";
import { cellIndex, clamp, deterministicHash, round2 } from "../src/core/rng";
import { computeBoundsForCenter, GRID_BOUNDS_WGS84, latLngToGrid } from "../src/lib/geoProjection";

const REAL_DIR = path.resolve(process.cwd(), "storage", "datasets", "real");
const REAL_WRITE_DIR = process.env.VERCEL
  ? path.resolve("/tmp", "fireline-storage", "real")
  : REAL_DIR;
const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");
const DEFAULT_NILGIRIS_ID = "REAL-NILGIRIS-2026";
const USER_AGENT = "alex-fireline/1.0 (wildfire-command-research)";

export interface DecodedPng {
  width: number;
  height: number;
  channels: 3 | 4;
  pixels: Uint8Array;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

// Pure TypeScript 8-bit non-interlaced RGB/RGBA PNG decoder using built-in zlib.
export function decodePng8Bit(buf: Buffer): DecodedPng {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) {
    throw new Error("Invalid PNG signature");
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks: Buffer[] = [];

  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > buf.length) break;
    const chunk = buf.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
    } else if (type === "IDAT") {
      idatChunks.push(chunk);
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4; // skip CRC
  }

  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6)) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType})`);
  }
  const channels: 3 | 4 = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const expectedLen = height * (stride + 1);
  if (raw.length < expectedLen) {
    throw new Error(`Truncated PNG scanlines (${raw.length} < ${expectedLen})`);
  }

  const pixels = new Uint8Array(width * height * channels);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    const prevStart = (y - 1) * stride;
    for (let x = 0; x < stride; x++) {
      const byte = raw[rowStart + x];
      const a = x >= channels ? pixels[outStart + x - channels] : 0;
      const b = y > 0 ? pixels[prevStart + x] : 0;
      const c = y > 0 && x >= channels ? pixels[prevStart + x - channels] : 0;
      let val = byte;
      if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
      pixels[outStart + x] = val;
    }
  }
  return { width, height, channels, pixels };
}

function latLonToTileFloat(lat: number, lon: number, zoom: number): { x: number; y: number } {
  const n = 2 ** zoom;
  const x = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function sampleTerrariumElevation(tile: DecodedPng, px: number, py: number): number {
  const cx = clamp(px, 0, tile.width - 1);
  const cy = clamp(py, 0, tile.height - 1);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(tile.width - 1, x0 + 1);
  const y1 = Math.min(tile.height - 1, y0 + 1);
  const fx = cx - x0;
  const fy = cy - y0;

  const at = (x: number, y: number) => {
    const i = (y * tile.width + x) * tile.channels;
    return tile.pixels[i] * 256 + tile.pixels[i + 1] + tile.pixels[i + 2] / 256 - 32768;
  };
  const v00 = at(x0, y0);
  const v10 = at(x1, y0);
  const v01 = at(x0, y1);
  const v11 = at(x1, y1);
  const v0 = v00 + (v10 - v00) * fx;
  const v1 = v01 + (v11 - v01) * fx;
  return v0 + (v1 - v0) * fy;
}

async function fetchRealTerrariumElevationGrid(bounds: Wgs84Bounds): Promise<number[]> {
  const zoom = 13;
  const nw = latLonToTileFloat(bounds.north, bounds.west, zoom);
  const se = latLonToTileFloat(bounds.south, bounds.east, zoom);
  const txMin = Math.floor(nw.x);
  const txMax = Math.floor(se.x);
  const tyMin = Math.floor(nw.y);
  const tyMax = Math.floor(se.y);

  const tiles = new Map<string, DecodedPng>();
  const fetches: Promise<void>[] = [];
  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      const key = `${tx},${ty}`;
      fetches.push(
        (async () => {
          const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${tx}/${ty}.png`;
          const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
          if (!res.ok) throw new Error(`Terrarium DEM tile ${key} HTTP ${res.status}`);
          const buf = Buffer.from(await res.arrayBuffer());
          tiles.set(key, decodePng8Bit(buf));
        })(),
      );
    }
  }
  await Promise.all(fetches);

  const elevation = new Array<number>(TOTAL_CELLS);
  const dLat = (bounds.south - bounds.north) / GRID_HEIGHT;
  const dLng = (bounds.east - bounds.west) / GRID_WIDTH;

  for (let r = 0; r < GRID_HEIGHT; r++) {
    const lat = bounds.north + (r + 0.5) * dLat;
    for (let c = 0; c < GRID_WIDTH; c++) {
      const lon = bounds.west + (c + 0.5) * dLng;
      const tf = latLonToTileFloat(lat, lon, zoom);
      const tx = Math.floor(tf.x);
      const ty = Math.floor(tf.y);
      const tile = tiles.get(`${tx},${ty}`);
      if (!tile) {
        elevation[cellIndex(r, c)] = 0;
        continue;
      }
      const px = (tf.x - tx) * tile.width;
      const py = (tf.y - ty) * tile.height;
      const m = sampleTerrariumElevation(tile, px, py);
      elevation[cellIndex(r, c)] = round2(clamp(m, -100, 8900));
    }
  }
  return elevation;
}

interface OsmElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
}

interface OsmExtract {
  roads: number[];
  roadClass: number[];
  waterSources: number[];
  vegetation: VegetationClass[];
  vegetationTagged: boolean[];
  assets: AssetPoint[];
  waterStagingPoints: WaterStagingPoint[];
  elementCount: number;
}

function bresenhamLine(r0: number, c0: number, r1: number, c1: number, plot: (r: number, c: number) => void) {
  let x0 = c0;
  let y0 = r0;
  const x1 = c1;
  const y1 = r1;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (let steps = 0; steps < 256; steps++) {
    if (y0 >= 0 && y0 < GRID_HEIGHT && x0 >= 0 && x0 < GRID_WIDTH) {
      plot(y0, x0);
    }
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function fillPolygon(poly: Array<[number, number]>, plot: (r: number, c: number) => void) {
  if (poly.length < 3) return;
  let minR = GRID_HEIGHT;
  let maxR = -1;
  let minC = GRID_WIDTH;
  let maxC = -1;
  for (const [c, r] of poly) {
    if (r < minR) minR = Math.floor(r);
    if (r > maxR) maxR = Math.ceil(r);
    if (c < minC) minC = Math.floor(c);
    if (c > maxC) maxC = Math.ceil(c);
  }
  minR = clamp(minR, 0, GRID_HEIGHT - 1);
  maxR = clamp(maxR, 0, GRID_HEIGHT - 1);
  minC = clamp(minC, 0, GRID_WIDTH - 1);
  maxC = clamp(maxC, 0, GRID_WIDTH - 1);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (pointInPolygon(c + 0.5, r + 0.5, poly)) {
        plot(r, c);
      }
    }
  }
}

async function fetchOsmTileElements(south: number, west: number, north: number, east: number): Promise<OsmElement[]> {
  const url = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${west.toFixed(5)},${south.toFixed(5)},${east.toFixed(5)},${north.toFixed(5)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`OSM map.json HTTP ${res.status}`);
  const data = (await res.json()) as { elements?: OsmElement[] };
  return data.elements ?? [];
}

async function fetchRealOsmFeatures(bounds: Wgs84Bounds, elevation: number[]): Promise<OsmExtract> {
  const midLat = (bounds.north + bounds.south) / 2;
  const midLon = (bounds.west + bounds.east) / 2;
  const subBoxes: Array<[number, number, number, number]> = [
    [midLat, bounds.west, bounds.north, midLon],
    [midLat, midLon, bounds.north, bounds.east],
    [bounds.south, bounds.west, midLat, midLon],
    [bounds.south, midLon, midLat, bounds.east],
  ];

  const settled = await Promise.allSettled(subBoxes.map((b) => fetchOsmTileElements(b[0], b[1], b[2], b[3])));
  const nodeMap = new Map<number, { lat: number; lon: number }>();
  const ways: OsmElement[] = [];
  const taggedNodes: OsmElement[] = [];
  const seenWays = new Set<number>();
  const seenNodes = new Set<number>();
  let totalElements = 0;

  for (const r of settled) {
    if (r.status !== "fulfilled") continue;
    totalElements += r.value.length;
    for (const el of r.value) {
      if (el.type === "node" && typeof el.lat === "number" && typeof el.lon === "number") {
        nodeMap.set(el.id, { lat: el.lat, lon: el.lon });
        if (el.tags && !seenNodes.has(el.id)) {
          seenNodes.add(el.id);
          taggedNodes.push(el);
        }
      } else if (el.type === "way" && el.tags && !seenWays.has(el.id)) {
        seenWays.add(el.id);
        ways.push(el);
      }
    }
  }

  const roads = new Array<number>(TOTAL_CELLS).fill(0);
  const roadClass = new Array<number>(TOTAL_CELLS).fill(0);
  const waterSources = new Array<number>(TOTAL_CELLS).fill(0);
  const vegetation = new Array<VegetationClass>(TOTAL_CELLS).fill(VegetationClass.SHRUBLAND);
  const vegetationTagged = new Array<boolean>(TOTAL_CELLS).fill(false);
  const assets: AssetPoint[] = [];
  const waterStagingPoints: WaterStagingPoint[] = [];
  const assetCoordsSeen = new Set<string>();
  const waterCoordsSeen = new Set<string>();
  const waterNamesSeen = new Set<string>();

  const toGridFloat = (lat: number, lon: number): [number, number] => {
    const c = ((lon - bounds.west) / (bounds.east - bounds.west)) * GRID_WIDTH;
    const r = ((lat - bounds.north) / (bounds.south - bounds.north)) * GRID_HEIGHT;
    return [c, r];
  };

  for (const w of ways) {
    const tags = w.tags ?? {};
    const nodeIds = w.nodes ?? [];
    const pts: Array<[number, number]> = [];
    for (const nid of nodeIds) {
      const nd = nodeMap.get(nid);
      if (nd) pts.push(toGridFloat(nd.lat, nd.lon));
    }
    if (pts.length < 2) continue;

    // 1) Roads
    const hw = tags.highway;
    if (hw) {
      const tier =
        hw === "motorway" || hw === "trunk" || hw === "primary" || hw === "secondary" || hw === "tertiary"
          ? 3
          : hw === "unclassified" || hw === "residential" || hw === "living_street"
            ? 2
            : hw === "track" || hw === "service" || hw === "path" || hw === "footway"
              ? 1
              : 0;
      if (tier > 0) {
        for (let i = 1; i < pts.length; i++) {
          bresenhamLine(
            Math.floor(pts[i - 1][1]),
            Math.floor(pts[i - 1][0]),
            Math.floor(pts[i][1]),
            Math.floor(pts[i][0]),
            (r, c) => {
              const idx = cellIndex(r, c);
              if (tier >= 2 || hw === "track") roads[idx] = 1;
              if (tier > roadClass[idx]) roadClass[idx] = tier;
            },
          );
        }
      }
    }

    // 2) Water bodies / streams
    const isWaterArea =
      tags.natural === "water" ||
      tags.landuse === "reservoir" ||
      tags.landuse === "basin" ||
      Boolean(tags.water);
    const isWaterway = Boolean(tags.waterway && tags.waterway !== "dam");
    if (isWaterArea || isWaterway) {
      const markWater = (r: number, c: number) => {
        const idx = cellIndex(r, c);
        waterSources[idx] = 1;
        vegetation[idx] = VegetationClass.WATER;
        vegetationTagged[idx] = true;
      };
      const isClosed = nodeIds[0] === nodeIds[nodeIds.length - 1] && pts.length >= 4;
      if (isWaterArea && isClosed) {
        fillPolygon(pts, markWater);
      } else {
        for (let i = 1; i < pts.length; i++) {
          bresenhamLine(
            Math.floor(pts[i - 1][1]),
            Math.floor(pts[i - 1][0]),
            Math.floor(pts[i][1]),
            Math.floor(pts[i][0]),
            markWater,
          );
        }
      }
      if (tags.name && waterStagingPoints.length < 12) {
        const midPt = pts[Math.floor(pts.length / 2)];
        const rr = clamp(Math.floor(midPt[1]), 0, GRID_HEIGHT - 1);
        const cc = clamp(Math.floor(midPt[0]), 0, GRID_WIDTH - 1);
        const key = `${rr},${cc}`;
        const normName = tags.name.trim().toLowerCase();
        if (!waterCoordsSeen.has(key) && !waterNamesSeen.has(normName)) {
          waterCoordsSeen.add(key);
          waterNamesSeen.add(normName);
          waterStagingPoints.push({
            pointId: `OSM-WTR-${w.id}`,
            name: tags.name,
            kind: tags.waterway === "stream" || tags.waterway === "river" ? "CREEK_DRAFT" : "RESERVOIR",
            row: rr,
            col: cc,
            capacityLiters: isWaterArea ? 250_000 : 40_000,
            flowRateLpm: isWaterArea ? 1800 : 850,
            elevationM: elevation[cellIndex(rr, cc)] ?? 0,
          });
        }
      }
    }

    // 3) Landcover / Vegetation polygons
    const isClosed = nodeIds[0] === nodeIds[nodeIds.length - 1] && pts.length >= 4;
    if (isClosed) {
      let vegClass: VegetationClass | null = null;
      if (tags.natural === "wood" || tags.landuse === "forest") vegClass = VegetationClass.DENSE_FOREST;
      else if (tags.landuse === "orchard" || tags.natural === "tree_row") vegClass = VegetationClass.OPEN_WOODLAND;
      else if (tags.natural === "scrub" || tags.natural === "heath") vegClass = VegetationClass.SHRUBLAND;
      else if (tags.natural === "grassland" || tags.landuse === "meadow" || tags.landuse === "grass" || tags.landuse === "farmland")
        vegClass = VegetationClass.SHORT_GRASS;
      else if (tags.natural === "bare_rock" || tags.natural === "scree" || tags.landuse === "quarry")
        vegClass = VegetationClass.ROCK_BARREN;
      else if (
        tags.landuse === "residential" ||
        tags.landuse === "commercial" ||
        tags.landuse === "industrial" ||
        tags.building === "yes"
      )
        vegClass = VegetationClass.URBAN_SETTLEMENT;

      if (vegClass !== null) {
        fillPolygon(pts, (r, c) => {
          const idx = cellIndex(r, c);
          if (waterSources[idx] === 1) return;
          vegetation[idx] = vegClass!;
          vegetationTagged[idx] = true;
        });
      }
    }
  }

  // 4) Real protected assets from OSM nodes (places, hospitals, schools, fire stations, power)
  for (const nd of taggedNodes) {
    if (assets.length >= 16) break;
    const tags = nd.tags ?? {};
    const cell = latLngToGrid(nd.lat!, nd.lon!, bounds);
    if (!cell) continue;
    const key = `${Math.floor(cell.row / 2)},${Math.floor(cell.col / 2)}`;

    let assetType: AssetPoint["type"] | null = null;
    let priorityWeight = 1.5;
    let pop = 0;
    let structures = 1;
    let name = tags.name ?? "";

    if (
      tags.amenity === "fire_station" ||
      tags.amenity === "hospital" ||
      tags.amenity === "clinic" ||
      (tags.name && /hospital|fire station|medical college/i.test(tags.name))
    ) {
      assetType = "INFRASTRUCTURE";
      priorityWeight = 3.8;
      pop = tags.amenity === "hospital" || /hospital/i.test(tags.name ?? "") ? 280 : 60;
      structures = tags.amenity === "hospital" || /hospital/i.test(tags.name ?? "") ? 4 : 2;
      if (!name) name = (tags.amenity ?? "hospital").replace("_", " ").toUpperCase();
    } else if (tags.amenity === "school" || tags.amenity === "college" || tags.amenity === "university") {
      assetType = "SETTLEMENT";
      priorityWeight = 3.2;
      pop = 240;
      structures = 3;
      if (!name) name = `${tags.amenity.toUpperCase()} (${cell.row},${cell.col})`;
    } else if (tags.power === "substation" || tags.amenity === "townhall" || tags.amenity === "water_tower") {
      assetType = tags.amenity === "water_tower" ? "WATER_SOURCE" : "INFRASTRUCTURE";
      priorityWeight = 2.9;
      structures = 1;
      if (!name) name = (tags.power ?? tags.amenity ?? "Infrastructure").toUpperCase();
    } else if (tags.place && ["town", "village", "suburb", "hamlet", "neighbourhood"].includes(tags.place) && tags.name) {
      assetType = "SETTLEMENT";
      priorityWeight = tags.place === "town" ? 4.0 : tags.place === "village" ? 3.0 : 2.1;
      pop = tags.place === "town" ? 1200 : tags.place === "village" ? 400 : 120;
      structures = tags.place === "town" ? 120 : tags.place === "village" ? 45 : 14;
    }

    if (assetType && !assetCoordsSeen.has(key)) {
      assetCoordsSeen.add(key);
      const idx = cellIndex(cell.row, cell.col);
      if (waterSources[idx] === 0 && assetType === "SETTLEMENT") {
        vegetation[idx] = VegetationClass.URBAN_SETTLEMENT;
        vegetationTagged[idx] = true;
      }
      assets.push({
        assetId: `OSM-AST-${nd.id}`,
        name,
        type: assetType,
        row: cell.row,
        col: cell.col,
        priorityWeight,
        populationAtRisk: pop,
        evacuationTimeMin: Math.max(8, Math.round(pop > 500 ? 35 : pop > 100 ? 22 : 12)),
        accessRoadClass: roadClass[idx] >= 3 ? "PAVED_HIGHWAY" : roadClass[idx] === 2 ? "FOREST_GRAVEL" : "TRAIL",
        structuresCount: structures,
        notes: `Real OpenStreetMap node (${nd.lat!.toFixed(4)}, ${nd.lon!.toFixed(4)})`,
      });
    }
  }

  // Fallback for water staging points if no named OSM waterway in box: pick up to 3 real water cells if present.
  if (waterStagingPoints.length === 0) {
    for (let r = 0; r < GRID_HEIGHT && waterStagingPoints.length < 3; r += 8) {
      for (let c = 0; c < GRID_WIDTH && waterStagingPoints.length < 3; c += 8) {
        if (waterSources[cellIndex(r, c)] === 1) {
          waterStagingPoints.push({
            pointId: `OSM-WTR-CELL-${r}-${c}`,
            name: `OSM Water Body (${r}, ${c})`,
            kind: "RESERVOIR",
            row: r,
            col: c,
            capacityLiters: 120_000,
            flowRateLpm: 1200,
            elevationM: elevation[cellIndex(r, c)] ?? 0,
          });
        }
      }
    }
  }

  return {
    roads,
    roadClass,
    waterSources,
    vegetation,
    vegetationTagged,
    assets,
    waterStagingPoints,
    elementCount: totalElements,
  };
}

interface RealWeatherBundle {
  series: WeatherObservation[];
  soilMoistureFraction: number;
  fineFuelMoisture1h: number;
  sourceLabel: string;
}

async function fetchRealOpenMeteoWeather(lat: number, lon: number): Promise<RealWeatherBundle> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,vapour_pressure_deficit,soil_moisture_0_to_1cm` +
    `&forecast_days=1&wind_speed_unit=ms`;

  const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const data = (await res.json()) as {
    hourly?: {
      temperature_2m?: number[];
      relative_humidity_2m?: number[];
      wind_speed_10m?: number[];
      wind_gusts_10m?: number[];
      wind_direction_10m?: number[];
      precipitation?: number[];
      vapour_pressure_deficit?: number[];
      soil_moisture_0_to_1cm?: number[];
    };
  };
  const h = data.hourly;
  const temps = h?.temperature_2m ?? [];
  const count = Math.min(24, temps.length);
  if (count === 0) throw new Error("Open-Meteo returned empty hourly series");

  const series: WeatherObservation[] = [];
  for (let i = 0; i < count; i++) {
    const temperatureC = round2(clamp(temps[i] ?? 24, -20, 60));
    const relativeHumidityPct = Math.round(clamp(h?.relative_humidity_2m?.[i] ?? 45, 5, 100));
    const windSpeedMps = round2(clamp(h?.wind_speed_10m?.[i] ?? 3, 0, 50));
    const windGustMps = round2(clamp(h?.wind_gusts_10m?.[i] ?? windSpeedMps * 1.25, windSpeedMps, 70));
    const windFromDeg = Math.round((((h?.wind_direction_10m?.[i] ?? 225) % 360) + 360) % 360);
    const precipitationMmPerHr = round2(clamp(h?.precipitation?.[i] ?? 0, 0, 150));
    const vpdKpa = round2(h?.vapour_pressure_deficit?.[i] ?? computeVpdKpa(temperatureC, relativeHumidityPct));
    const hainesIndex = clamp(
      Math.round(2 + (vpdKpa > 3.8 ? 3 : vpdKpa > 2.2 ? 2 : vpdKpa > 1.2 ? 1 : 0) + (windSpeedMps > 11 ? 1 : 0)),
      2,
      6,
    );
    series.push({
      tick: i,
      simulatedMinutes: i * 60,
      windSpeedMps,
      windGustMps,
      windFromDeg,
      temperatureC,
      relativeHumidityPct,
      vpdKpa,
      hainesIndex,
      precipitationMmPerHr,
    });
  }

  // Pick peak fire-weather hour (highest VPD) to compute equilibrium dead fine-fuel moisture (Simard/NFDRS proxy).
  const peakWx = [...series].sort((a, b) => b.vpdKpa - a.vpdKpa)[0] ?? series[0];
  const emcPct =
    peakWx.relativeHumidityPct < 10
      ? 0.03229 + 0.281073 * peakWx.relativeHumidityPct - 0.000578 * peakWx.relativeHumidityPct * peakWx.temperatureC
      : peakWx.relativeHumidityPct < 50
        ? 2.22749 + 0.160107 * peakWx.relativeHumidityPct - 0.01478 * peakWx.temperatureC
        : 21.0606 + 0.005565 * peakWx.relativeHumidityPct * peakWx.relativeHumidityPct - 0.00035 * peakWx.relativeHumidityPct * peakWx.temperatureC - 0.483199 * peakWx.relativeHumidityPct;
  const fineFuelMoisture1h = round2(clamp(emcPct / 100, 0.04, 0.35));
  const rawSoil = h?.soil_moisture_0_to_1cm?.find((v) => typeof v === "number" && Number.isFinite(v)) ?? 0.28;

  return {
    series,
    soilMoistureFraction: clamp(rawSoil, 0.05, 0.95),
    fineFuelMoisture1h,
    sourceLabel: "Open-Meteo Forecast API (live hourly)",
  };
}

function ensureRealDir() {
  if (!fs.existsSync(REAL_WRITE_DIR)) fs.mkdirSync(REAL_WRITE_DIR, { recursive: true });
}

function saveRealDatasetToDisk(ds: DatasetVersion) {
  ensureRealDir();
  const safeId = ds.datasetVersionId.replace(/[^a-zA-Z0-9._-]/g, "_");
  const full = path.join(REAL_WRITE_DIR, `${safeId}.json`);
  const tmp = `${full}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(ds), "utf-8");
  fs.renameSync(tmp, full);
}

export function loadCachedRealDatasets(): DatasetVersion[] {
  const byId = new Map<string, DatasetVersion>();
  const dirs = REAL_WRITE_DIR !== REAL_DIR ? [REAL_DIR, REAL_WRITE_DIR] : [REAL_DIR];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const fn of fs.readdirSync(dir)) {
      if (!fn.endsWith(".json")) continue;
      try {
        const ds = JSON.parse(fs.readFileSync(path.join(dir, fn), "utf-8")) as DatasetVersion;
        if (ds && ds.datasetVersionId && Array.isArray(ds.elevation) && ds.elevation.length === TOTAL_CELLS) {
          byId.set(ds.datasetVersionId, ds);
        }
      } catch {
        // Ignore corrupt cache file
      }
    }
  }
  return Array.from(byId.values());
}

export async function ingestRealWorldDataset(params?: {
  datasetVersionId?: string;
  name?: string;
  lat?: number;
  lon?: number;
  bounds?: Wgs84Bounds;
}): Promise<DatasetVersion> {
  const isDefaultNilgiris = params?.lat === undefined && params?.lon === undefined && !params?.bounds;
  const bounds: Wgs84Bounds = params?.bounds
    ? params.bounds
    : isDefaultNilgiris
      ? GRID_BOUNDS_WGS84
      : computeBoundsForCenter(params!.lat!, params!.lon!, 3.2);

  const centerLat = (bounds.north + bounds.south) / 2;
  const centerLon = (bounds.west + bounds.east) / 2;
  const datasetVersionId =
    params?.datasetVersionId ??
    (isDefaultNilgiris ? DEFAULT_NILGIRIS_ID : `REAL-${Math.abs(Math.round(centerLat * 100))}-${Math.abs(Math.round(centerLon * 100))}-${Date.now().toString(36).slice(-4).toUpperCase()}`);
  const label =
    params?.name ??
    (isDefaultNilgiris
      ? "Nilgiris / Ooty Real Terrain & Infrastructure"
      : `Real Sector (${centerLat.toFixed(3)}°, ${centerLon.toFixed(3)}°)`);

  const elevation = await fetchRealTerrariumElevationGrid(bounds);
  const { slopeDeg, aspectDeg } = deriveSlopeAndAspect(elevation, GRID_WIDTH, GRID_HEIGHT, CELL_SIZE_M);
  const [osm, weather] = await Promise.all([
    fetchRealOsmFeatures(bounds, elevation),
    fetchRealOpenMeteoWeather(centerLat, centerLon),
  ]);

  // Fill untagged landcover cells deterministically from REAL elevation, slope & OSM neighborhood
  // (no synthetic random noise).
  const vegetation = [...osm.vegetation];
  const fuelLoad = new Array<number>(TOTAL_CELLS);
  const fuelMoisture = new Array<number>(TOTAL_CELLS);
  const burnableMask = new Array<number>(TOTAL_CELLS);
  const canopyCoverPct = new Array<number>(TOTAL_CELLS);
  const deadFuelMoisture1h = new Array<number>(TOTAL_CELLS);
  const soilMoisturePct = new Array<number>(TOTAL_CELLS);

  const minElev = Math.min(...elevation);
  const maxElev = Math.max(...elevation);
  const elevSpan = Math.max(1, maxElev - minElev);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (!osm.vegetationTagged[i]) {
      const relElev = (elevation[i] - minElev) / elevSpan;
      const sl = slopeDeg[i];
      if (osm.waterSources[i] === 1) {
        vegetation[i] = VegetationClass.WATER;
      } else if (sl >= 38) {
        vegetation[i] = VegetationClass.ROCK_BARREN;
      } else if (relElev > 0.62 && sl < 28) {
        vegetation[i] = VegetationClass.DENSE_FOREST;
      } else if (relElev > 0.35) {
        vegetation[i] = VegetationClass.OPEN_WOODLAND;
      } else if (sl >= 18) {
        vegetation[i] = VegetationClass.DRY_CHAPARRAL;
      } else {
        vegetation[i] = VegetationClass.SHRUBLAND;
      }
    }

    const vc = vegetation[i];
    const fm = FUEL_MODELS[vc];
    burnableMask[i] = fm.burnable ? 1 : 0;
    fuelLoad[i] = fm.fuelLoadKgPerM2;
    const canopy =
      vc === VegetationClass.DENSE_FOREST
        ? 82
        : vc === VegetationClass.OPEN_WOODLAND
          ? 52
          : vc === VegetationClass.SHRUBLAND
            ? 28
            : vc === VegetationClass.DRY_CHAPARRAL
              ? 32
              : vc === VegetationClass.SHORT_GRASS
                ? 10
                : 0;
    canopyCoverPct[i] = canopy;

    // Slight topographic wetness adjustment from real slope + real Open-Meteo soil & fine-fuel moisture
    const slopeDry = clamp((slopeDeg[i] / 40) * 0.05, 0, 0.05);
    const soilPct = vc === VegetationClass.WATER ? 100 : Math.round(clamp(weather.soilMoistureFraction * 100 + (canopy * 0.12) - slopeDeg[i] * 0.25, 10, 95));
    soilMoisturePct[i] = soilPct;
    const dfm1h = vc === VegetationClass.WATER ? 1 : round2(clamp(weather.fineFuelMoisture1h + (canopy > 50 ? 0.03 : 0) - slopeDry * 0.4, 0.04, 0.45));
    deadFuelMoisture1h[i] = dfm1h;
    fuelMoisture[i] = vc === VegetationClass.WATER ? 1 : round2(clamp(dfm1h + (soilPct / 100) * 0.18, 0.06, 0.6));
  }

  // Approximate UTM zone EPSG code for the target longitude/latitude
  const utmZone = clamp(Math.floor((centerLon + 180) / 6) + 1, 1, 60);
  const epsg = centerLat >= 0 ? `EPSG:${32600 + utmZone}` : `EPSG:${32700 + utmZone}`;
  const now = new Date().toISOString();
  const gridHash = deterministicHash(
    `${datasetVersionId}:${elevation.slice(0, 24).join(",")}:${osm.assets.length}:${weather.series.length}`,
  );
  const provenanceSources = [
    "AWS Mapzen Terrarium DEM (z13 SRTM/ASTER elevation)",
    `OpenStreetMap v0.6 API (${osm.elementCount} real elements: roads, water, landcover, assets)`,
    `${weather.sourceLabel} (${weather.series.length} hourly slices)`,
  ];

  const partial: Omit<DatasetVersion, "readiness"> = {
    datasetVersionId,
    name: label,
    description: `Live-ingested real-world 64×64 dataset (${centerLat.toFixed(4)}°, ${centerLon.toFixed(4)}°). ${provenanceSources.join(" · ")}.`,
    sourceClass: "LIVE_INGESTED",
    wgs84Bounds: bounds,
    provenanceSources,
    createdAt: now,
    gridSpec: {
      gridSpecId: `GRID-${datasetVersionId}`,
      width: GRID_WIDTH,
      height: GRID_HEIGHT,
      cellSizeM: CELL_SIZE_M,
      crs: epsg,
      transform: [bounds.west, (bounds.east - bounds.west) / GRID_WIDTH, 0, bounds.north, 0, (bounds.south - bounds.north) / GRID_HEIGHT],
      bounds: [bounds.west, bounds.south, bounds.east, bounds.north],
      noDataValue: -9999,
      alignmentPolicy: "real-dem-osm-openmeteo-64x64-v1",
      gridHash,
    },
    elevation,
    slopeDeg,
    aspectDeg,
    vegetation,
    fuelLoad,
    fuelMoisture,
    roads: osm.roads,
    roadClass: osm.roadClass,
    waterSources: osm.waterSources,
    burnableMask,
    canopyCoverPct,
    deadFuelMoisture1h,
    soilMoisturePct,
    assets: osm.assets,
    waterStagingPoints: osm.waterStagingPoints,
    weatherSeries: weather.series,
  };

  const ds: DatasetVersion = {
    ...partial,
    readiness: evaluateDatasetReadiness(partial),
  };
  saveRealDatasetToDisk(ds);
  return ds;
}

export interface BenchmarkSummary {
  id: string;
  name: string;
  source: string;
  rows: number;
  columns: string[];
  sampleRows: Array<Record<string, string>>;
}

export function loadRealBenchmarksSummary(): BenchmarkSummary[] {
  const out: BenchmarkSummary[] = [];
  const forestPath = path.join(LIVE_DIR, "uci_forest_fires", "forestfires.csv");
  if (fs.existsSync(forestPath)) {
    const lines = fs.readFileSync(forestPath, "utf-8").split(/\r?\n/).filter((l) => l.trim());
    const headers = (lines[0] ?? "").split(",").map((h) => h.trim());
    const sampleRows = lines.slice(1, 6).map((l) => {
      const cols = l.split(",");
      const rec: Record<string, string> = {};
      headers.forEach((h, i) => (rec[h] = (cols[i] ?? "").trim()));
      return rec;
    });
    out.push({
      id: "UCI-FOREST-FIRES",
      name: "Montesinho Forest Fires (Portugal)",
      source: "UCI ML Repository #162 (CC-BY-4.0)",
      rows: Math.max(0, lines.length - 1),
      columns: headers,
      sampleRows,
    });
  }

  const algPath = path.join(LIVE_DIR, "uci_algerian_fires", "Algerian_forest_fires_dataset_UPDATE.csv");
  if (fs.existsSync(algPath)) {
    const lines = fs
      .readFileSync(algPath, "utf-8")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && /^\d{1,2},/.test(l));
    out.push({
      id: "UCI-ALGERIAN-FIRES",
      name: "Algerian Forest Fires (Bejaia & Sidi Bel-Abbes)",
      source: "UCI ML Repository #547 (CC-BY-4.0)",
      rows: lines.length,
      columns: ["day", "month", "year", "Temperature", "RH", "Ws", "Rain", "FFMC", "DMC", "DC", "ISI", "BUI", "FWI", "Classes"],
      sampleRows: [],
    });
  }
  return out;
}
