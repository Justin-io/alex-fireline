// Mandatory Core Dataset Loader (CORE-BLACKOUT-64X64).
// Reads cleaned core_reference CSVs (terrain_clean.csv, weather_ref_clean.csv, resources.csv)
// offline and exposes a schema-valid DatasetVersion + exact U1-U6 UnitConfig[] fleet so
// every FIRELINE view (CommandMap, Scenarios, Optimisation, Comparisons, WindShiftMission)
// runs directly on the competition's core 64x64 (100m, 10-min) dataset.

import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  type AssetPoint,
  CELL_SIZE_M,
  type DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  MovementProfile,
  type ScenarioConfig,
  TICK_MINUTES,
  TOTAL_CELLS,
  type UnitConfig,
  VegetationClass,
  type WeatherObservation,
} from "../src/core/contracts";
import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";
import { DEFAULT_OBJECTIVE_WEIGHTS } from "../src/core/presets";
import { deterministicHash } from "../src/core/rng";

export const CORE_DATASET_ID = "CORE-BLACKOUT-64X64";
export const CORE_SCENARIO_ID = "CORE-BASELINE-C2015";
const CLEAN_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout", "cleaned");

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function parseCsvRows(filePath: string): Array<Record<string, string>> {
  const raw = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "").trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = splitCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) rec[headers[j]] = (cols[j] ?? "").trim();
    rows.push(rec);
  }
  return rows;
}

function mapLandCover(lc: string): VegetationClass {
  const k = lc.toLowerCase();
  if (k === "forest") return VegetationClass.DENSE_FOREST;
  if (k === "shrub") return VegetationClass.SHRUBLAND;
  if (k === "grass") return VegetationClass.SHORT_GRASS;
  if (k === "rock") return VegetationClass.ROCK_BARREN;
  if (k === "water") return VegetationClass.WATER;
  return VegetationClass.SHRUBLAND;
}

function sha256Short(filePath: string): string {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex").slice(0, 16);
}

let cachedDataset: DatasetVersion | null = null;
let cachedUnits: UnitConfig[] | null = null;

export function loadCoreBlackoutUnits(): UnitConfig[] {
  if (cachedUnits) return cachedUnits.map((u) => ({ ...u }));
  const resPath = path.join(CLEAN_DIR, "resources.csv");
  if (!fs.existsSync(resPath)) return [];
  const rows = parseCsvRows(resPath);
  const units: UnitConfig[] = rows.map((r) => {
    const id = r.unit_id;
    const cellIdx = Number(r.start_cell.replace(/^C/i, ""));
    const startRow = Math.floor(cellIdx / GRID_WIDTH);
    const startCol = cellIdx % GRID_WIDTH;
    const capCells = Math.max(1, Number(r.capacity_cells) || 8);
    return {
      unitId: id,
      callsign: `Unit ${id} (${capCells}-cell crew)`,
      startRow,
      startCol,
      movementSpeedMPerMin: Number(r.speed_m_per_min) || 80,
      movementProfile: MovementProfile.OFFROAD,
      operationalCapacity: capCells * 10,
      suppressionRate: 0.54,
      cooldownMin: Number(r.cooldown_min) || 30,
      nwcgType: `Core Resource (${capCells} cells)`,
      crewSize: Math.max(3, Math.round(capCells / 2)),
      tankCapacityL: capCells * 320,
      hoseLengthM: 400,
      homeStation: `Anchor ${r.start_cell}`,
    };
  });
  cachedUnits = units;
  return units.map((u) => ({ ...u }));
}

export function loadCoreBlackoutDataset(): DatasetVersion | null {
  if (cachedDataset) return cachedDataset;
  const terrainPath = path.join(CLEAN_DIR, "terrain_clean.csv");
  const weatherPath = path.join(CLEAN_DIR, "weather_ref_clean.csv");
  const resPath = path.join(CLEAN_DIR, "resources.csv");
  if (!fs.existsSync(terrainPath) || !fs.existsSync(weatherPath)) return null;

  const tRows = parseCsvRows(terrainPath);
  if (tRows.length !== TOTAL_CELLS) {
    throw new Error(`Expected ${TOTAL_CELLS} rows in terrain_clean.csv, got ${tRows.length}`);
  }

  const elevation = new Array<number>(TOTAL_CELLS).fill(0);
  const vegetation = new Array<VegetationClass>(TOTAL_CELLS).fill(VegetationClass.SHRUBLAND);
  const fuelLoad = new Array<number>(TOTAL_CELLS).fill(0);
  const fuelMoisture = new Array<number>(TOTAL_CELLS).fill(0.24);
  const roads = new Array<number>(TOTAL_CELLS).fill(0);
  const waterSources = new Array<number>(TOTAL_CELLS).fill(0);
  const burnableMask = new Array<number>(TOTAL_CELLS).fill(1);
  const canopyCoverPct = new Array<number>(TOTAL_CELLS).fill(30);

  for (const r of tRows) {
    const idx = Number(r.idx);
    if (!Number.isFinite(idx) || idx < 0 || idx >= TOTAL_CELLS) continue;
    const veg = mapLandCover(r.land_cover);
    const burnable = Number(r.burnable) === 1 && veg !== VegetationClass.ROCK_BARREN ? 1 : 0;
    const fd = Math.max(0, Math.min(1, Number(r.fuel_density)));
    const fm = Math.max(0.02, Math.min(1, Number(r.fuel_moisture)));
    elevation[idx] = Number(r.elev_m);
    vegetation[idx] = veg;
    burnableMask[idx] = burnable;
    fuelLoad[idx] = burnable ? Number((0.4 + fd * 2.8).toFixed(3)) : 0;
    fuelMoisture[idx] = Number(fm.toFixed(3));
    canopyCoverPct[idx] =
      veg === VegetationClass.DENSE_FOREST ? Math.round(45 + fd * 45) : veg === VegetationClass.SHRUBLAND ? Math.round(15 + fd * 25) : 5;
  }

  const { slopeDeg, aspectDeg } = deriveSlopeAndAspect(elevation, GRID_WIDTH, GRID_HEIGHT, CELL_SIZE_M);

  // Aggregate hourly weather_ref_clean.csv across stations via circular wind-direction mean.
  const wRows = parseCsvRows(weatherPath);
  const byHour = new Map<number, { ws: number[]; sinW: number[]; cosW: number[]; temp: number[]; rh: number[] }>();
  for (const r of wRows) {
    const h = Number(r.hour);
    const ws = Number(r.wind_speed_ms);
    const wd = (Number(r.wind_from_deg) * Math.PI) / 180;
    const tc = Number(r.temp_c);
    const rh = Number(r.humidity_pct);
    if (![h, ws, wd, tc, rh].every(Number.isFinite)) continue;
    let b = byHour.get(h);
    if (!b) {
      b = { ws: [], sinW: [], cosW: [], temp: [], rh: [] };
      byHour.set(h, b);
    }
    b.ws.push(ws);
    b.sinW.push(Math.sin(wd));
    b.cosW.push(Math.cos(wd));
    b.temp.push(tc);
    b.rh.push(rh);
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const sortedHours = Array.from(byHour.keys()).sort((a, b) => a - b);
  const weatherSeries: WeatherObservation[] = [];
  for (const h of sortedHours) {
    const b = byHour.get(h)!;
    const ws = Number(mean(b.ws).toFixed(2));
    const wdDeg = (((Math.atan2(mean(b.sinW), mean(b.cosW)) * 180) / Math.PI) + 360) % 360;
    const tc = Number(mean(b.temp).toFixed(2));
    const rh = Number(Math.max(5, Math.min(100, mean(b.rh))).toFixed(1));
    const vpd = computeVpdKpa(tc, rh);
    for (let sub = 0; sub < 6; sub++) {
      const tick = h * 6 + sub;
      weatherSeries.push({
        tick,
        simulatedMinutes: tick * TICK_MINUTES,
        windSpeedMps: ws,
        windGustMps: Number((ws * 1.28).toFixed(2)),
        windFromDeg: Number(wdDeg.toFixed(1)),
        temperatureC: tc,
        relativeHumidityPct: rh,
        vpdKpa: vpd,
        hainesIndex: vpd > 2.2 ? 5 : vpd > 1.4 ? 4 : 3,
        precipitationMmPerHr: 0,
      });
    }
  }

  // Strategic value anchors placed on non-rock forest/shrub high-fuel cells around the perimeter
  // so asset-exposure optimisation evaluates realistic protection priorities (deterministic, zero mock randoms).
  const assets: AssetPoint[] = [
    { assetId: "ASSET-CORE-NE", name: "NE Timber & Comms Sector", type: "INFRASTRUCTURE", row: 44, col: 44, priorityWeight: 0.95, notes: "Perimeter comms & timber protection anchor" },
    { assetId: "ASSET-CORE-NW", name: "NW Ridge Settlement", type: "SETTLEMENT", row: 42, col: 18, priorityWeight: 0.9, populationAtRisk: 120, notes: "Exposed ridge settlement anchor" },
    { assetId: "ASSET-CORE-SE", name: "SE Valley Substation", type: "INFRASTRUCTURE", row: 18, col: 46, priorityWeight: 0.85, notes: "Power grid corridor anchor" },
    { assetId: "ASSET-CORE-SW", name: "SW Watershed Station", type: "ECOLOGICAL", row: 16, col: 18, priorityWeight: 0.8, notes: "Watershed protection anchor" },
  ];

  const base: Omit<DatasetVersion, "readiness"> = {
    datasetVersionId: CORE_DATASET_ID,
    name: "Core Reference Grid (64×64 · 100 m · U1–U6)",
    description:
      "Mandatory competition core_reference dataset cleaned offline (deduped terrain 4,186→4,096, ft→m, -999 sentinels imputed, 206 rock barriers, weather 1,571→1,536, km/h→m/s, exact U1–U6 units, C2015 ignition).",
    sourceClass: "UPLOADED",
    provenanceSources: [
      `terrain_clean.csv (sha256:${sha256Short(terrainPath)})`,
      `weather_ref_clean.csv (sha256:${sha256Short(weatherPath)})`,
      fs.existsSync(resPath) ? `resources.csv (sha256:${sha256Short(resPath)})` : "resources.csv (missing)",
    ],
    createdAt: "2026-12-23T00:00:00.000Z",
    gridSpec: {
      gridSpecId: "GRID-CORE-BLACKOUT-64X64-100M",
      width: GRID_WIDTH,
      height: GRID_HEIGHT,
      cellSizeM: CELL_SIZE_M,
      crs: "LOCAL_METRIC_64X64_100M",
      transform: [0, CELL_SIZE_M, 0, 0, 0, CELL_SIZE_M],
      bounds: [0, 0, GRID_WIDTH * CELL_SIZE_M, GRID_HEIGHT * CELL_SIZE_M],
      noDataValue: -999,
      alignmentPolicy: "CELL_CENTER_METRIC_100M",
      gridHash: deterministicHash(`CORE_BLACKOUT_${GRID_WIDTH}x${GRID_HEIGHT}_${CELL_SIZE_M}`),
    },
    elevation,
    slopeDeg,
    aspectDeg,
    vegetation,
    fuelLoad,
    fuelMoisture,
    roads,
    waterSources,
    burnableMask,
    canopyCoverPct,
    deadFuelMoisture1h: fuelMoisture.map((m) => Number(Math.max(0.03, m * 0.85).toFixed(3))),
    assets,
    weatherSeries,
  };

  const readiness = evaluateDatasetReadiness(base);
  cachedDataset = { ...base, readiness };
  return cachedDataset;
}

export function buildCoreBaselineScenario(seed = 41027, durationMinutes = 180): ScenarioConfig {
  const ds = loadCoreBlackoutDataset();
  const w0 = ds?.weatherSeries?.[0];
  const units = loadCoreBlackoutUnits();
  const partial: Omit<ScenarioConfig, "configHash" | "createdAt"> = {
    scenarioId: `${CORE_SCENARIO_ID}-S${seed}`,
    name: "Core Reference Baseline (C2015 · U1–U6)",
    datasetVersionId: CORE_DATASET_ID,
    ignitionCells: [{ row: 31, col: 31 }], // C2015
    durationMinutes,
    timestepMinutes: TICK_MINUTES,
    weather: {
      windSpeedMps: w0?.windSpeedMps ?? 7.6,
      windFromDeg: w0?.windFromDeg ?? 95.8,
      temperatureC: w0?.temperatureC ?? 25.2,
      relativeHumidityPct: w0?.relativeHumidityPct ?? 43.2,
      precipitationMmPerHr: 0,
      windShiftPerHourDeg: 18,
    },
    fuelMoistureMultiplier: 0.9,
    units,
    strategyId: "OPTIMISED_L3",
    reserveUnitCount: 1,
    objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
    randomSeed: seed,
  };
  return {
    ...partial,
    createdAt: "2026-12-23T00:00:00.000Z",
    configHash: deterministicHash(JSON.stringify(partial)),
  };
}
