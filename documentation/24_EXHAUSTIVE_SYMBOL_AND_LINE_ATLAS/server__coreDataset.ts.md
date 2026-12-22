# Line-by-Line Atlas: `server/coreDataset.ts`

- **File**: [`server/coreDataset.ts`](../../server/coreDataset.ts)
- **Total Lines**: `293`
- **Imports**: `7` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `7` · **Constants**: `3`



## Imports
- `L7–L7`: `import crypto from "crypto";`
- `L8–L8`: `import fs from "fs";`
- `L9–L9`: `import path from "path";`
- `L10–L23`: `import {   type AssetPoint,   CELL_SIZE_M,   type DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   MovementProfile,   type ScenarioConfig,   TICK_M`
- `L24–L24`: `import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";`
- `L25–L25`: `import { DEFAULT_OBJECTIVE_WEIGHTS } from "../src/core/presets";`
- `L26–L26`: `import { deterministicHash } from "../src/core/rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L28–L28` | `export CORE_DATASET_ID` | `export const CORE_DATASET_ID = "CORE-BLACKOUT-64X64";` |
| `L29–L29` | `export CORE_SCENARIO_ID` | `export const CORE_SCENARIO_ID = "CORE-BASELINE-C2015";` |
| `L30–L30` | `CLEAN_DIR` | `const CLEAN_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout", "cleaned");` |

## Function, Class & Component Breakdown
### function `splitCsvLine` (`L32–L54`, 23 lines)
```ts
function splitCsvLine(line: string): string[]
```
- **Calls**: `push`

### function `parseCsvRows` (`L56–L70`, 15 lines)
```ts
function parseCsvRows(filePath: string): Array<Record<string, string>>
```
- **Calls**: `map`, `push`, `readFileSync`, `replace`, `split`, `splitCsvLine`, `trim`

### function `mapLandCover` (`L72–L80`, 9 lines)
```ts
function mapLandCover(lc: string): VegetationClass
```
- **Calls**: `toLowerCase`

### function `sha256Short` (`L82–L84`, 3 lines)
```ts
function sha256Short(filePath: string): string
```
- **Calls**: `createHash`, `digest`, `readFileSync`, `slice`, `update`

### export function `loadCoreBlackoutUnits` (`L89–L119`, 31 lines)
```ts
export function loadCoreBlackoutUnits(): UnitConfig[]
```
- **Calls**: `Resource`, `existsSync`, `floor`, `join`, `map`, `max`, `parseCsvRows`, `replace`, `round`

### export function `loadCoreBlackoutDataset` (`L121–L259`, 139 lines)
```ts
export function loadCoreBlackoutDataset(): DatasetVersion | null
```
- **Calls**: `Error`, `Grid`, `atan2`, `computeVpdKpa`, `cos`, `csv`, `deriveSlopeAndAspect`, `deterministicHash`, `evaluateDatasetReadiness`, `every`, `existsSync`, `fill`, `get`, `isFinite`, `join`, `keys`, `map`, `mapLandCover`, `max`, `mean`, `min`, `offline`, `parseCsvRows`, `priorities`

### export function `buildCoreBaselineScenario` (`L261–L292`, 32 lines)
```ts
export function buildCoreBaselineScenario(seed = 41027, durationMinutes = 180): ScenarioConfig
```
- **Calls**: `Baseline`, `deterministicHash`, `loadCoreBlackoutDataset`, `loadCoreBlackoutUnits`, `stringify`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Mandatory Core Dataset Loader (CORE-BLACKOUT-64X64).
   2 | // Reads cleaned core_reference CSVs (terrain_clean.csv, weather_ref_clean.csv, resources.csv)
   3 | // offline and exposes a schema-valid DatasetVersion + exact U1-U6 UnitConfig[] fleet so
   4 | // every FIRELINE view (CommandMap, Scenarios, Optimisation, Comparisons, WindShiftMission)
   5 | // runs directly on the competition's core 64x64 (100m, 10-min) dataset.
   6 | 
   7 | import crypto from "crypto";
   8 | import fs from "fs";
   9 | import path from "path";
  10 | import {
  11 |   type AssetPoint,
  12 |   CELL_SIZE_M,
  13 |   type DatasetVersion,
  14 |   GRID_HEIGHT,
  15 |   GRID_WIDTH,
  16 |   MovementProfile,
  17 |   type ScenarioConfig,
  18 |   TICK_MINUTES,
  19 |   TOTAL_CELLS,
  20 |   type UnitConfig,
  21 |   VegetationClass,
  22 |   type WeatherObservation,
  23 | } from "../src/core/contracts";
  24 | import { computeVpdKpa, deriveSlopeAndAspect, evaluateDatasetReadiness } from "../src/core/dataset";
  25 | import { DEFAULT_OBJECTIVE_WEIGHTS } from "../src/core/presets";
  26 | import { deterministicHash } from "../src/core/rng";
  27 | 
  28 | export const CORE_DATASET_ID = "CORE-BLACKOUT-64X64";
  29 | export const CORE_SCENARIO_ID = "CORE-BASELINE-C2015";
  30 | const CLEAN_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout", "cleaned");
  31 | 
  32 | function splitCsvLine(line: string): string[] {
  33 |   const out: string[] = [];
  34 |   let cur = "";
  35 |   let inQuotes = false;
  36 |   for (let i = 0; i < line.length; i++) {
  37 |     const ch = line[i];
  38 |     if (ch === '"') {
  39 |       if (inQuotes && line[i + 1] === '"') {
  40 |         cur += '"';
  41 |         i++;
  42 |       } else {
  43 |         inQuotes = !inQuotes;
  44 |       }
  45 |     } else if (ch === "," && !inQuotes) {
  46 |       out.push(cur);
  47 |       cur = "";
  48 |     } else {
  49 |       cur += ch;
  50 |     }
  51 |   }
  52 |   out.push(cur);
  53 |   return out;
  54 | }
  55 | 
  56 | function parseCsvRows(filePath: string): Array<Record<string, string>> {
  57 |   const raw = fs.readFileSync(filePath, "utf-8").replace(/^\uFEFF/, "").trim();
  58 |   if (!raw) return [];
  59 |   const lines = raw.split(/\r?\n/);
  60 |   const headers = splitCsvLine(lines[0]).map((h) => h.trim());
  61 |   const rows: Array<Record<string, string>> = [];
  62 |   for (let i = 1; i < lines.length; i++) {
  63 |     if (!lines[i].trim()) continue;
  64 |     const cols = splitCsvLine(lines[i]);
  65 |     const rec: Record<string, string> = {};
  66 |     for (let j = 0; j < headers.length; j++) rec[headers[j]] = (cols[j] ?? "").trim();
  67 |     rows.push(rec);
  68 |   }
  69 |   return rows;
  70 | }
  71 | 
  72 | function mapLandCover(lc: string): VegetationClass {
  73 |   const k = lc.toLowerCase();
  74 |   if (k === "forest") return VegetationClass.DENSE_FOREST;
  75 |   if (k === "shrub") return VegetationClass.SHRUBLAND;
  76 |   if (k === "grass") return VegetationClass.SHORT_GRASS;
  77 |   if (k === "rock") return VegetationClass.ROCK_BARREN;
  78 |   if (k === "water") return VegetationClass.WATER;
  79 |   return VegetationClass.SHRUBLAND;
  80 | }
  81 | 
  82 | function sha256Short(filePath: string): string {
  83 |   return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex").slice(0, 16);
  84 | }
  85 | 
  86 | let cachedDataset: DatasetVersion | null = null;
  87 | let cachedUnits: UnitConfig[] | null = null;
  88 | 
  89 | export function loadCoreBlackoutUnits(): UnitConfig[] {
  90 |   if (cachedUnits) return cachedUnits.map((u) => ({ ...u }));
  91 |   const resPath = path.join(CLEAN_DIR, "resources.csv");
  92 |   if (!fs.existsSync(resPath)) return [];
  93 |   const rows = parseCsvRows(resPath);
  94 |   const units: UnitConfig[] = rows.map((r) => {
  95 |     const id = r.unit_id;
  96 |     const cellIdx = Number(r.start_cell.replace(/^C/i, ""));
  97 |     const startRow = Math.floor(cellIdx / GRID_WIDTH);
  98 |     const startCol = cellIdx % GRID_WIDTH;
  99 |     const capCells = Math.max(1, Number(r.capacity_cells) || 8);
 100 |     return {
 101 |       unitId: id,
 102 |       callsign: `Unit ${id} (${capCells}-cell crew)`,
 103 |       startRow,
 104 |       startCol,
 105 |       movementSpeedMPerMin: Number(r.speed_m_per_min) || 80,
 106 |       movementProfile: MovementProfile.OFFROAD,
 107 |       operationalCapacity: capCells * 10,
 108 |       suppressionRate: 0.54,
 109 |       cooldownMin: Number(r.cooldown_min) || 30,
 110 |       nwcgType: `Core Resource (${capCells} cells)`,
 111 |       crewSize: Math.max(3, Math.round(capCells / 2)),
 112 |       tankCapacityL: capCells * 320,
 113 |       hoseLengthM: 400,
 114 |       homeStation: `Anchor ${r.start_cell}`,
 115 |     };
 116 |   });
 117 |   cachedUnits = units;
 118 |   return units.map((u) => ({ ...u }));
 119 | }
 120 | 
 121 | export function loadCoreBlackoutDataset(): DatasetVersion | null {
 122 |   if (cachedDataset) return cachedDataset;
 123 |   const terrainPath = path.join(CLEAN_DIR, "terrain_clean.csv");
 124 |   const weatherPath = path.join(CLEAN_DIR, "weather_ref_clean.csv");
 125 |   const resPath = path.join(CLEAN_DIR, "resources.csv");
 126 |   if (!fs.existsSync(terrainPath) || !fs.existsSync(weatherPath)) return null;
 127 | 
 128 |   const tRows = parseCsvRows(terrainPath);
 129 |   if (tRows.length !== TOTAL_CELLS) {
 130 |     throw new Error(`Expected ${TOTAL_CELLS} rows in terrain_clean.csv, got ${tRows.length}`);
 131 |   }
 132 | 
 133 |   const elevation = new Array<number>(TOTAL_CELLS).fill(0);
 134 |   const vegetation = new Array<VegetationClass>(TOTAL_CELLS).fill(VegetationClass.SHRUBLAND);
 135 |   const fuelLoad = new Array<number>(TOTAL_CELLS).fill(0);
 136 |   const fuelMoisture = new Array<number>(TOTAL_CELLS).fill(0.24);
 137 |   const roads = new Array<number>(TOTAL_CELLS).fill(0);
 138 |   const waterSources = new Array<number>(TOTAL_CELLS).fill(0);
 139 |   const burnableMask = new Array<number>(TOTAL_CELLS).fill(1);
 140 |   const canopyCoverPct = new Array<number>(TOTAL_CELLS).fill(30);
 141 | 
 142 |   for (const r of tRows) {
 143 |     const idx = Number(r.idx);
 144 |     if (!Number.isFinite(idx) || idx < 0 || idx >= TOTAL_CELLS) continue;
 145 |     const veg = mapLandCover(r.land_cover);
 146 |     const burnable = Number(r.burnable) === 1 && veg !== VegetationClass.ROCK_BARREN ? 1 : 0;
 147 |     const fd = Math.max(0, Math.min(1, Number(r.fuel_density)));
 148 |     const fm = Math.max(0.02, Math.min(1, Number(r.fuel_moisture)));
 149 |     elevation[idx] = Number(r.elev_m);
 150 |     vegetation[idx] = veg;
 151 |     burnableMask[idx] = burnable;
 152 |     fuelLoad[idx] = burnable ? Number((0.4 + fd * 2.8).toFixed(3)) : 0;
 153 |     fuelMoisture[idx] = Number(fm.toFixed(3));
 154 |     canopyCoverPct[idx] =
 155 |       veg === VegetationClass.DENSE_FOREST ? Math.round(45 + fd * 45) : veg === VegetationClass.SHRUBLAND ? Math.round(15 + fd * 25) : 5;
 156 |   }
 157 | 
 158 |   const { slopeDeg, aspectDeg } = deriveSlopeAndAspect(elevation, GRID_WIDTH, GRID_HEIGHT, CELL_SIZE_M);
 159 | 
 160 |   // Aggregate hourly weather_ref_clean.csv across stations via circular wind-direction mean.
 161 |   const wRows = parseCsvRows(weatherPath);
 162 |   const byHour = new Map<number, { ws: number[]; sinW: number[]; cosW: number[]; temp: number[]; rh: number[] }>();
 163 |   for (const r of wRows) {
 164 |     const h = Number(r.hour);
 165 |     const ws = Number(r.wind_speed_ms);
 166 |     const wd = (Number(r.wind_from_deg) * Math.PI) / 180;
 167 |     const tc = Number(r.temp_c);
 168 |     const rh = Number(r.humidity_pct);
 169 |     if (![h, ws, wd, tc, rh].every(Number.isFinite)) continue;
 170 |     let b = byHour.get(h);
 171 |     if (!b) {
 172 |       b = { ws: [], sinW: [], cosW: [], temp: [], rh: [] };
 173 |       byHour.set(h, b);
 174 |     }
 175 |     b.ws.push(ws);
 176 |     b.sinW.push(Math.sin(wd));
 177 |     b.cosW.push(Math.cos(wd));
 178 |     b.temp.push(tc);
 179 |     b.rh.push(rh);
 180 |   }
 181 |   const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
 182 |   const sortedHours = Array.from(byHour.keys()).sort((a, b) => a - b);
 183 |   const weatherSeries: WeatherObservation[] = [];
 184 |   for (const h of sortedHours) {
 185 |     const b = byHour.get(h)!;
 186 |     const ws = Number(mean(b.ws).toFixed(2));
 187 |     const wdDeg = (((Math.atan2(mean(b.sinW), mean(b.cosW)) * 180) / Math.PI) + 360) % 360;
 188 |     const tc = Number(mean(b.temp).toFixed(2));
 189 |     const rh = Number(Math.max(5, Math.min(100, mean(b.rh))).toFixed(1));
 190 |     const vpd = computeVpdKpa(tc, rh);
 191 |     for (let sub = 0; sub < 6; sub++) {
 192 |       const tick = h * 6 + sub;
 193 |       weatherSeries.push({
 194 |         tick,
 195 |         simulatedMinutes: tick * TICK_MINUTES,
 196 |         windSpeedMps: ws,
 197 |         windGustMps: Number((ws * 1.28).toFixed(2)),
 198 |         windFromDeg: Number(wdDeg.toFixed(1)),
 199 |         temperatureC: tc,
 200 |         relativeHumidityPct: rh,
 201 |         vpdKpa: vpd,
 202 |         hainesIndex: vpd > 2.2 ? 5 : vpd > 1.4 ? 4 : 3,
 203 |         precipitationMmPerHr: 0,
 204 |       });
 205 |     }
 206 |   }
 207 | 
 208 |   // Strategic value anchors placed on non-rock forest/shrub high-fuel cells around the perimeter
 209 |   // so asset-exposure optimisation evaluates realistic protection priorities (deterministic, zero mock randoms).
 210 |   const assets: AssetPoint[] = [
 211 |     { assetId: "ASSET-CORE-NE", name: "NE Timber & Comms Sector", type: "INFRASTRUCTURE", row: 44, col: 44, priorityWeight: 0.95, notes: "Perimeter comms & timber protection anchor" },
 212 |     { assetId: "ASSET-CORE-NW", name: "NW Ridge Settlement", type: "SETTLEMENT", row: 42, col: 18, priorityWeight: 0.9, populationAtRisk: 120, notes: "Exposed ridge settlement anchor" },
 213 |     { assetId: "ASSET-CORE-SE", name: "SE Valley Substation", type: "INFRASTRUCTURE", row: 18, col: 46, priorityWeight: 0.85, notes: "Power grid corridor anchor" },
 214 |     { assetId: "ASSET-CORE-SW", name: "SW Watershed Station", type: "ECOLOGICAL", row: 16, col: 18, priorityWeight: 0.8, notes: "Watershed protection anchor" },
 215 |   ];
 216 | 
 217 |   const base: Omit<DatasetVersion, "readiness"> = {
 218 |     datasetVersionId: CORE_DATASET_ID,
 219 |     name: "Core Reference Grid (64×64 · 100 m · U1–U6)",
 220 |     description:
 221 |       "Mandatory competition core_reference dataset cleaned offline (deduped terrain 4,186→4,096, ft→m, -999 sentinels imputed, 206 rock barriers, weather 1,571→1,536, km/h→m/s, exact U1–U6 units, C2015 ignition).",
 222 |     sourceClass: "UPLOADED",
 223 |     provenanceSources: [
 224 |       `terrain_clean.csv (sha256:${sha256Short(terrainPath)})`,
 225 |       `weather_ref_clean.csv (sha256:${sha256Short(weatherPath)})`,
 226 |       fs.existsSync(resPath) ? `resources.csv (sha256:${sha256Short(resPath)})` : "resources.csv (missing)",
 227 |     ],
 228 |     createdAt: "2026-12-23T00:00:00.000Z",
 229 |     gridSpec: {
 230 |       gridSpecId: "GRID-CORE-BLACKOUT-64X64-100M",
 231 |       width: GRID_WIDTH,
 232 |       height: GRID_HEIGHT,
 233 |       cellSizeM: CELL_SIZE_M,
 234 |       crs: "LOCAL_METRIC_64X64_100M",
 235 |       transform: [0, CELL_SIZE_M, 0, 0, 0, CELL_SIZE_M],
 236 |       bounds: [0, 0, GRID_WIDTH * CELL_SIZE_M, GRID_HEIGHT * CELL_SIZE_M],
 237 |       noDataValue: -999,
 238 |       alignmentPolicy: "CELL_CENTER_METRIC_100M",
 239 |       gridHash: deterministicHash(`CORE_BLACKOUT_${GRID_WIDTH}x${GRID_HEIGHT}_${CELL_SIZE_M}`),
 240 |     },
 241 |     elevation,
 242 |     slopeDeg,
 243 |     aspectDeg,
 244 |     vegetation,
 245 |     fuelLoad,
 246 |     fuelMoisture,
 247 |     roads,
 248 |     waterSources,
 249 |     burnableMask,
 250 |     canopyCoverPct,
 251 |     deadFuelMoisture1h: fuelMoisture.map((m) => Number(Math.max(0.03, m * 0.85).toFixed(3))),
 252 |     assets,
 253 |     weatherSeries,
 254 |   };
 255 | 
 256 |   const readiness = evaluateDatasetReadiness(base);
 257 |   cachedDataset = { ...base, readiness };
 258 |   return cachedDataset;
 259 | }
 260 | 
 261 | export function buildCoreBaselineScenario(seed = 41027, durationMinutes = 180): ScenarioConfig {
 262 |   const ds = loadCoreBlackoutDataset();
 263 |   const w0 = ds?.weatherSeries?.[0];
 264 |   const units = loadCoreBlackoutUnits();
 265 |   const partial: Omit<ScenarioConfig, "configHash" | "createdAt"> = {
 266 |     scenarioId: `${CORE_SCENARIO_ID}-S${seed}`,
 267 |     name: "Core Reference Baseline (C2015 · U1–U6)",
 268 |     datasetVersionId: CORE_DATASET_ID,
 269 |     ignitionCells: [{ row: 31, col: 31 }], // C2015
 270 |     durationMinutes,
 271 |     timestepMinutes: TICK_MINUTES,
 272 |     weather: {
 273 |       windSpeedMps: w0?.windSpeedMps ?? 7.6,
 274 |       windFromDeg: w0?.windFromDeg ?? 95.8,
 275 |       temperatureC: w0?.temperatureC ?? 25.2,
 276 |       relativeHumidityPct: w0?.relativeHumidityPct ?? 43.2,
 277 |       precipitationMmPerHr: 0,
 278 |       windShiftPerHourDeg: 18,
 279 |     },
 280 |     fuelMoistureMultiplier: 0.9,
 281 |     units,
 282 |     strategyId: "OPTIMISED_L3",
 283 |     reserveUnitCount: 1,
 284 |     objectiveWeights: { ...DEFAULT_OBJECTIVE_WEIGHTS },
 285 |     randomSeed: seed,
 286 |   };
 287 |   return {
 288 |     ...partial,
 289 |     createdAt: "2026-12-23T00:00:00.000Z",
 290 |     configHash: deterministicHash(JSON.stringify(partial)),
 291 |   };
 292 | }
 293 | 
```
