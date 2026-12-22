# Line-by-Line Atlas: `server/nasaFeeds.ts`

- **File**: [`server/nasaFeeds.ts`](../../server/nasaFeeds.ts)
- **Total Lines**: `238`
- **Imports**: `6` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `6` · **Constants**: `5`



## Imports
- `L1–L1`: `import fs from "fs";`
- `L2–L2`: `import path from "path";`
- `L3–L3`: `import type { DatasetVersion, WeatherObservation } from "../src/core/contracts";`
- `L4–L4`: `import { computeVpdKpa, evaluateDatasetReadiness } from "../src/core/dataset";`
- `L5–L5`: `import { clamp, deterministicHash, round2 } from "../src/core/rng";`
- `L6–L6`: `import { store } from "./store";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L8–L8` | `LIVE_DIR` | `const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");` |
| `L9–L9` | `EONET_FILE` | `const EONET_FILE = path.join(LIVE_DIR, "nasa_eonet_wildfires_500.json");` |
| `L10–L10` | `POWER_HOURLY_FILE` | `const POWER_HOURLY_FILE = path.join(LIVE_DIR, "nasa_power_ooty_hourly_20250501_03.json");` |
| `L11–L11` | `POWER_DAILY_FILE` | `const POWER_DAILY_FILE = path.join(LIVE_DIR, "nasa_power_ooty_daily_2025.json");` |
| `L12–L12` | `NASA_POWER_DATASET_ID` | `const NASA_POWER_DATASET_ID = "NASA-POWER-OOTY-2025";` |

## Types, Interfaces & Enums
### export interface `EonetEventSummary` (`L14–L21`)
- **Body (6 lines)**: `id: string;`, `title: string;`, `status: "open" \| "closed";`, `date: string \| null;`, `lat: number \| null;`, `lon: number \| null;`

### export interface `NasaLocalSummary` (`L23–L32`)
- **Body (8 lines)**: `available: boolean;`, `eonetTotal: number;`, `eonetOpen: number;`, `recentOpenEvents: EonetEventSummary[];`, `powerHourlyCount: number;`, `powerDailyCount: number;`, `nasaPowerDatasetVersionId: string \| null;`, `syncedAt: string \| null;`

## Function, Class & Component Breakdown
### function `ensureLiveDir` (`L34–L38`, 5 lines)
```ts
function ensureLiveDir()
```
- **Calls**: `existsSync`, `mkdirSync`

### function `atomicWrite` (`L40–L45`, 6 lines)
```ts
function atomicWrite(filePath: string, data: string)
```
- **Calls**: `ensureLiveDir`, `renameSync`, `writeFileSync`

### function `parsePowerHourlyToObservations` (`L47–L88`, 42 lines)
```ts
function parsePowerHourlyToObservations(): WeatherObservation[]
```
- **Calls**: `clamp`, `computeVpdKpa`, `existsSync`, `keys`, `map`, `parse`, `readFileSync`, `round`, `round2`, `slice`, `sort`

### export function `loadNasaLocalSummary` (`L90–L167`, 78 lines)
```ts
export function loadNasaLocalSummary(): NasaLocalSummary
```
- **Calls**: `existsSync`, `has`, `isArray`, `keys`, `parse`, `push`, `readFileSync`, `statSync`, `toISOString`

### export function `ensureNasaPowerDatasetInStore` (`L169–L197`, 29 lines)
```ts
export function ensureNasaPowerDatasetInStore(): DatasetVersion | null
```
- **Calls**: `Date`, `Ooty`, `POWER`, `deterministicHash`, `evaluateDatasetReadiness`, `getPrimaryDataset`, `parsePowerHourlyToObservations`, `set`, `toISOString`

### export async function `syncNasaFeedsFromApi` (`L199–L237`, 39 lines)
```ts
export async function syncNasaFeedsFromApi(): Promise<NasaLocalSummary>
```
- **Calls**: `Error`, `atomicWrite`, `ensureNasaPowerDatasetInStore`, `fetch`, `loadNasaLocalSummary`, `persist`, `text`, `timeout`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import fs from "fs";
   2 | import path from "path";
   3 | import type { DatasetVersion, WeatherObservation } from "../src/core/contracts";
   4 | import { computeVpdKpa, evaluateDatasetReadiness } from "../src/core/dataset";
   5 | import { clamp, deterministicHash, round2 } from "../src/core/rng";
   6 | import { store } from "./store";
   7 | 
   8 | const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");
   9 | const EONET_FILE = path.join(LIVE_DIR, "nasa_eonet_wildfires_500.json");
  10 | const POWER_HOURLY_FILE = path.join(LIVE_DIR, "nasa_power_ooty_hourly_20250501_03.json");
  11 | const POWER_DAILY_FILE = path.join(LIVE_DIR, "nasa_power_ooty_daily_2025.json");
  12 | const NASA_POWER_DATASET_ID = "NASA-POWER-OOTY-2025";
  13 | 
  14 | export interface EonetEventSummary {
  15 |   id: string;
  16 |   title: string;
  17 |   status: "open" | "closed";
  18 |   date: string | null;
  19 |   lat: number | null;
  20 |   lon: number | null;
  21 | }
  22 | 
  23 | export interface NasaLocalSummary {
  24 |   available: boolean;
  25 |   eonetTotal: number;
  26 |   eonetOpen: number;
  27 |   recentOpenEvents: EonetEventSummary[];
  28 |   powerHourlyCount: number;
  29 |   powerDailyCount: number;
  30 |   nasaPowerDatasetVersionId: string | null;
  31 |   syncedAt: string | null;
  32 | }
  33 | 
  34 | function ensureLiveDir() {
  35 |   if (!fs.existsSync(LIVE_DIR)) {
  36 |     fs.mkdirSync(LIVE_DIR, { recursive: true });
  37 |   }
  38 | }
  39 | 
  40 | function atomicWrite(filePath: string, data: string) {
  41 |   ensureLiveDir();
  42 |   const tmp = `${filePath}.tmp`;
  43 |   fs.writeFileSync(tmp, data, "utf-8");
  44 |   fs.renameSync(tmp, filePath);
  45 | }
  46 | 
  47 | function parsePowerHourlyToObservations(): WeatherObservation[] {
  48 |   if (!fs.existsSync(POWER_HOURLY_FILE)) return [];
  49 |   try {
  50 |     const raw = JSON.parse(fs.readFileSync(POWER_HOURLY_FILE, "utf-8")) as {
  51 |       properties?: { parameter?: Record<string, Record<string, number>> };
  52 |     };
  53 |     const params = raw.properties?.parameter;
  54 |     if (!params?.T2M) return [];
  55 |     const timestamps = Object.keys(params.T2M).sort();
  56 |     return timestamps.slice(0, 48).map((ts, idx) => {
  57 |       const tempRaw = params.T2M?.[ts];
  58 |       const rhRaw = params.RH2M?.[ts];
  59 |       const wsRaw = params.WS10M?.[ts];
  60 |       const wdRaw = params.WD10M?.[ts];
  61 |       const prRaw = params.PRECTOTCORR?.[ts];
  62 | 
  63 |       const temperatureC = round2(clamp(typeof tempRaw === "number" && tempRaw > -900 ? tempRaw : 24, -20, 60));
  64 |       const relativeHumidityPct = Math.round(clamp(typeof rhRaw === "number" && rhRaw >= 0 ? rhRaw : 50, 1, 100));
  65 |       const windSpeedMps = round2(clamp(typeof wsRaw === "number" && wsRaw >= 0 ? wsRaw : 2, 0, 50));
  66 |       const windGustMps = round2(windSpeedMps * 1.28);
  67 |       const windFromDeg = Math.round((((typeof wdRaw === "number" && wdRaw >= 0 ? wdRaw : 225) % 360) + 360) % 360);
  68 |       const precipitationMmPerHr = round2(clamp(typeof prRaw === "number" && prRaw >= 0 ? prRaw : 0, 0, 150));
  69 |       const vpdKpa = computeVpdKpa(temperatureC, relativeHumidityPct);
  70 |       const hainesIndex = clamp(Math.round(2 + (vpdKpa > 3.5 ? 3 : vpdKpa > 2 ? 2 : 1) + (windSpeedMps > 10 ? 1 : 0)), 2, 6);
  71 | 
  72 |       return {
  73 |         tick: idx,
  74 |         simulatedMinutes: idx * 60,
  75 |         windSpeedMps,
  76 |         windGustMps,
  77 |         windFromDeg,
  78 |         temperatureC,
  79 |         relativeHumidityPct,
  80 |         vpdKpa,
  81 |         hainesIndex,
  82 |         precipitationMmPerHr,
  83 |       };
  84 |     });
  85 |   } catch {
  86 |     return [];
  87 |   }
  88 | }
  89 | 
  90 | export function loadNasaLocalSummary(): NasaLocalSummary {
  91 |   let eonetTotal = 0;
  92 |   let eonetOpen = 0;
  93 |   const recentOpenEvents: EonetEventSummary[] = [];
  94 |   let powerHourlyCount = 0;
  95 |   let powerDailyCount = 0;
  96 |   let syncedAt: string | null = null;
  97 | 
  98 |   if (fs.existsSync(EONET_FILE)) {
  99 |     try {
 100 |       const stat = fs.statSync(EONET_FILE);
 101 |       syncedAt = stat.mtime.toISOString();
 102 |       const raw = JSON.parse(fs.readFileSync(EONET_FILE, "utf-8")) as {
 103 |         events?: Array<{
 104 |           id?: string;
 105 |           title?: string;
 106 |           closed?: string | null;
 107 |           geometry?: Array<{ date?: string; coordinates?: number[] }>;
 108 |         }>;
 109 |       };
 110 |       const events = raw.events ?? [];
 111 |       eonetTotal = events.length;
 112 |       for (const ev of events) {
 113 |         if (ev.closed == null) {
 114 |           eonetOpen++;
 115 |           if (recentOpenEvents.length < 10) {
 116 |             const g = ev.geometry?.[ev.geometry.length - 1];
 117 |             const coords = Array.isArray(g?.coordinates) ? g.coordinates : null;
 118 |             recentOpenEvents.push({
 119 |               id: String(ev.id ?? ""),
 120 |               title: String(ev.title ?? "Wildfire Event"),
 121 |               status: "open",
 122 |               date: g?.date ?? null,
 123 |               lon: coords && typeof coords[0] === "number" ? coords[0] : null,
 124 |               lat: coords && typeof coords[1] === "number" ? coords[1] : null,
 125 |             });
 126 |           }
 127 |         }
 128 |       }
 129 |     } catch {
 130 |       // Ignore malformed cache file
 131 |     }
 132 |   }
 133 | 
 134 |   if (fs.existsSync(POWER_HOURLY_FILE)) {
 135 |     try {
 136 |       const raw = JSON.parse(fs.readFileSync(POWER_HOURLY_FILE, "utf-8")) as {
 137 |         properties?: { parameter?: { T2M?: Record<string, number> } };
 138 |       };
 139 |       powerHourlyCount = Object.keys(raw.properties?.parameter?.T2M ?? {}).length;
 140 |       if (!syncedAt) syncedAt = fs.statSync(POWER_HOURLY_FILE).mtime.toISOString();
 141 |     } catch {
 142 |       // Ignore malformed cache file
 143 |     }
 144 |   }
 145 | 
 146 |   if (fs.existsSync(POWER_DAILY_FILE)) {
 147 |     try {
 148 |       const raw = JSON.parse(fs.readFileSync(POWER_DAILY_FILE, "utf-8")) as {
 149 |         properties?: { parameter?: { T2M?: Record<string, number> } };
 150 |       };
 151 |       powerDailyCount = Object.keys(raw.properties?.parameter?.T2M ?? {}).length;
 152 |     } catch {
 153 |       // Ignore malformed cache file
 154 |     }
 155 |   }
 156 | 
 157 |   return {
 158 |     available: eonetTotal > 0 || powerHourlyCount > 0 || powerDailyCount > 0,
 159 |     eonetTotal,
 160 |     eonetOpen,
 161 |     recentOpenEvents,
 162 |     powerHourlyCount,
 163 |     powerDailyCount,
 164 |     nasaPowerDatasetVersionId: store.datasets.has(NASA_POWER_DATASET_ID) ? NASA_POWER_DATASET_ID : null,
 165 |     syncedAt,
 166 |   };
 167 | }
 168 | 
 169 | export function ensureNasaPowerDatasetInStore(): DatasetVersion | null {
 170 |   const observations = parsePowerHourlyToObservations();
 171 |   if (observations.length === 0) return null;
 172 | 
 173 |   const base = store.getPrimaryDataset();
 174 |   if (!base) return null;
 175 | 
 176 |   const gridHash = deterministicHash(`${NASA_POWER_DATASET_ID}:${observations.length}:${observations[0].temperatureC}`);
 177 |   const partial: Omit<DatasetVersion, "readiness"> = {
 178 |     ...base,
 179 |     datasetVersionId: NASA_POWER_DATASET_ID,
 180 |     name: "Nilgiris / Ooty (NASA LaRC POWER 2025)",
 181 |     description: `Hybrid real-weather dataset combining canonical 64×64 Nilgiris grid with ${observations.length} observed hourly slices from NASA LaRC POWER (11.4102°N, 76.6950°E).`,
 182 |     sourceClass: "UPLOADED",
 183 |     createdAt: new Date().toISOString(),
 184 |     gridSpec: {
 185 |       ...base.gridSpec,
 186 |       gridSpecId: `GRID-${NASA_POWER_DATASET_ID}`,
 187 |       gridHash,
 188 |     },
 189 |     weatherSeries: observations,
 190 |   };
 191 |   const ds: DatasetVersion = {
 192 |     ...partial,
 193 |     readiness: evaluateDatasetReadiness(partial),
 194 |   };
 195 |   store.datasets.set(NASA_POWER_DATASET_ID, ds);
 196 |   return ds;
 197 | }
 198 | 
 199 | export async function syncNasaFeedsFromApi(): Promise<NasaLocalSummary> {
 200 |   if (store.offlineMode) {
 201 |     throw new Error("Offline mode enabled; cannot sync live NASA feeds.");
 202 |   }
 203 | 
 204 |   const eonetRes = await fetch(
 205 |     "https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=all&limit=500",
 206 |     { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "alex-fireline/1.0" } },
 207 |   );
 208 |   if (!eonetRes.ok) {
 209 |     throw new Error(`NASA EONET responded HTTP ${eonetRes.status}`);
 210 |   }
 211 |   atomicWrite(EONET_FILE, await eonetRes.text());
 212 | 
 213 |   const powerHourlyUrl =
 214 |     "https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=T2M,RH2M,WS10M,WD10M,PRECTOTCORR&community=AG&longitude=76.6950&latitude=11.4102&start=20250501&end=20250503&format=JSON";
 215 |   const powerRes = await fetch(powerHourlyUrl, {
 216 |     signal: AbortSignal.timeout(20_000),
 217 |     headers: { "User-Agent": "alex-fireline/1.0" },
 218 |   });
 219 |   if (!powerRes.ok) {
 220 |     throw new Error(`NASA POWER hourly responded HTTP ${powerRes.status}`);
 221 |   }
 222 |   atomicWrite(POWER_HOURLY_FILE, await powerRes.text());
 223 | 
 224 |   const powerDailyUrl =
 225 |     "https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,RH2M,WS10M,WD10M,PRECTOTCORR&community=AG&longitude=76.6950&latitude=11.4102&start=20250101&end=20250531&format=JSON";
 226 |   const dailyRes = await fetch(powerDailyUrl, {
 227 |     signal: AbortSignal.timeout(20_000),
 228 |     headers: { "User-Agent": "alex-fireline/1.0" },
 229 |   });
 230 |   if (dailyRes.ok) {
 231 |     atomicWrite(POWER_DAILY_FILE, await dailyRes.text());
 232 |   }
 233 | 
 234 |   ensureNasaPowerDatasetInStore();
 235 |   store.persist();
 236 |   return loadNasaLocalSummary();
 237 | }
 238 | 
```
