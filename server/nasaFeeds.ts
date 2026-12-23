import fs from "fs";
import path from "path";
import type { DatasetVersion, WeatherObservation } from "../src/core/contracts";
import { computeVpdKpa, evaluateDatasetReadiness } from "../src/core/dataset";
import { clamp, deterministicHash, round2 } from "../src/core/rng";
import { store } from "./store";

const LIVE_DIR = path.resolve(process.cwd(), "storage", "datasets", "live");
const LIVE_WRITE_DIR = process.env.VERCEL
  ? path.resolve("/tmp", "fireline-storage", "live")
  : LIVE_DIR;
const EONET_NAME = "nasa_eonet_wildfires_500.json";
const POWER_HOURLY_NAME = "nasa_power_ooty_hourly_20250501_03.json";
const POWER_DAILY_NAME = "nasa_power_ooty_daily_2025.json";
const NASA_POWER_DATASET_ID = "NASA-POWER-OOTY-2025";

function resolveLiveFile(fileName: string): string {
  if (LIVE_WRITE_DIR !== LIVE_DIR) {
    const writable = path.join(LIVE_WRITE_DIR, fileName);
    if (fs.existsSync(writable)) return writable;
  }
  return path.join(LIVE_DIR, fileName);
}

export interface EonetEventSummary {
  id: string;
  title: string;
  status: "open" | "closed";
  date: string | null;
  lat: number | null;
  lon: number | null;
}

export interface NasaLocalSummary {
  available: boolean;
  eonetTotal: number;
  eonetOpen: number;
  recentOpenEvents: EonetEventSummary[];
  powerHourlyCount: number;
  powerDailyCount: number;
  nasaPowerDatasetVersionId: string | null;
  syncedAt: string | null;
}

function ensureLiveDir() {
  if (!fs.existsSync(LIVE_WRITE_DIR)) {
    fs.mkdirSync(LIVE_WRITE_DIR, { recursive: true });
  }
}

function atomicWrite(fileName: string, data: string) {
  ensureLiveDir();
  const filePath = path.join(LIVE_WRITE_DIR, fileName);
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, data, "utf-8");
  fs.renameSync(tmp, filePath);
}

function parsePowerHourlyToObservations(): WeatherObservation[] {
  const powerHourlyFile = resolveLiveFile(POWER_HOURLY_NAME);
  if (!fs.existsSync(powerHourlyFile)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(powerHourlyFile, "utf-8")) as {
      properties?: { parameter?: Record<string, Record<string, number>> };
    };
    const params = raw.properties?.parameter;
    if (!params?.T2M) return [];
    const timestamps = Object.keys(params.T2M).sort();
    return timestamps.slice(0, 48).map((ts, idx) => {
      const tempRaw = params.T2M?.[ts];
      const rhRaw = params.RH2M?.[ts];
      const wsRaw = params.WS10M?.[ts];
      const wdRaw = params.WD10M?.[ts];
      const prRaw = params.PRECTOTCORR?.[ts];

      const temperatureC = round2(clamp(typeof tempRaw === "number" && tempRaw > -900 ? tempRaw : 24, -20, 60));
      const relativeHumidityPct = Math.round(clamp(typeof rhRaw === "number" && rhRaw >= 0 ? rhRaw : 50, 1, 100));
      const windSpeedMps = round2(clamp(typeof wsRaw === "number" && wsRaw >= 0 ? wsRaw : 2, 0, 50));
      const windGustMps = round2(windSpeedMps * 1.28);
      const windFromDeg = Math.round((((typeof wdRaw === "number" && wdRaw >= 0 ? wdRaw : 225) % 360) + 360) % 360);
      const precipitationMmPerHr = round2(clamp(typeof prRaw === "number" && prRaw >= 0 ? prRaw : 0, 0, 150));
      const vpdKpa = computeVpdKpa(temperatureC, relativeHumidityPct);
      const hainesIndex = clamp(Math.round(2 + (vpdKpa > 3.5 ? 3 : vpdKpa > 2 ? 2 : 1) + (windSpeedMps > 10 ? 1 : 0)), 2, 6);

      return {
        tick: idx,
        simulatedMinutes: idx * 60,
        windSpeedMps,
        windGustMps,
        windFromDeg,
        temperatureC,
        relativeHumidityPct,
        vpdKpa,
        hainesIndex,
        precipitationMmPerHr,
      };
    });
  } catch {
    return [];
  }
}

export function loadNasaLocalSummary(): NasaLocalSummary {
  let eonetTotal = 0;
  let eonetOpen = 0;
  const recentOpenEvents: EonetEventSummary[] = [];
  let powerHourlyCount = 0;
  let powerDailyCount = 0;
  let syncedAt: string | null = null;

  const eonetFile = resolveLiveFile(EONET_NAME);
  if (fs.existsSync(eonetFile)) {
    try {
      const stat = fs.statSync(eonetFile);
      syncedAt = stat.mtime.toISOString();
      const raw = JSON.parse(fs.readFileSync(eonetFile, "utf-8")) as {
        events?: Array<{
          id?: string;
          title?: string;
          closed?: string | null;
          geometry?: Array<{ date?: string; coordinates?: number[] }>;
        }>;
      };
      const events = raw.events ?? [];
      eonetTotal = events.length;
      for (const ev of events) {
        if (ev.closed == null) {
          eonetOpen++;
          if (recentOpenEvents.length < 10) {
            const g = ev.geometry?.[ev.geometry.length - 1];
            const coords = Array.isArray(g?.coordinates) ? g.coordinates : null;
            recentOpenEvents.push({
              id: String(ev.id ?? ""),
              title: String(ev.title ?? "Wildfire Event"),
              status: "open",
              date: g?.date ?? null,
              lon: coords && typeof coords[0] === "number" ? coords[0] : null,
              lat: coords && typeof coords[1] === "number" ? coords[1] : null,
            });
          }
        }
      }
    } catch {
      // Ignore malformed cache file
    }
  }

  const powerHourlyFile = resolveLiveFile(POWER_HOURLY_NAME);
  if (fs.existsSync(powerHourlyFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(powerHourlyFile, "utf-8")) as {
        properties?: { parameter?: { T2M?: Record<string, number> } };
      };
      powerHourlyCount = Object.keys(raw.properties?.parameter?.T2M ?? {}).length;
      if (!syncedAt) syncedAt = fs.statSync(powerHourlyFile).mtime.toISOString();
    } catch {
      // Ignore malformed cache file
    }
  }

  const powerDailyFile = resolveLiveFile(POWER_DAILY_NAME);
  if (fs.existsSync(powerDailyFile)) {
    try {
      const raw = JSON.parse(fs.readFileSync(powerDailyFile, "utf-8")) as {
        properties?: { parameter?: { T2M?: Record<string, number> } };
      };
      powerDailyCount = Object.keys(raw.properties?.parameter?.T2M ?? {}).length;
    } catch {
      // Ignore malformed cache file
    }
  }

  return {
    available: eonetTotal > 0 || powerHourlyCount > 0 || powerDailyCount > 0,
    eonetTotal,
    eonetOpen,
    recentOpenEvents,
    powerHourlyCount,
    powerDailyCount,
    nasaPowerDatasetVersionId: store.datasets.has(NASA_POWER_DATASET_ID) ? NASA_POWER_DATASET_ID : null,
    syncedAt,
  };
}

export function ensureNasaPowerDatasetInStore(): DatasetVersion | null {
  const observations = parsePowerHourlyToObservations();
  if (observations.length === 0) return null;

  const base = store.getPrimaryDataset();
  if (!base) return null;

  const gridHash = deterministicHash(`${NASA_POWER_DATASET_ID}:${observations.length}:${observations[0].temperatureC}`);
  const partial: Omit<DatasetVersion, "readiness"> = {
    ...base,
    datasetVersionId: NASA_POWER_DATASET_ID,
    name: "Nilgiris / Ooty (NASA LaRC POWER 2025)",
    description: `Hybrid real-weather dataset combining canonical 64×64 Nilgiris grid with ${observations.length} observed hourly slices from NASA LaRC POWER (11.4102°N, 76.6950°E).`,
    sourceClass: "UPLOADED",
    createdAt: new Date().toISOString(),
    gridSpec: {
      ...base.gridSpec,
      gridSpecId: `GRID-${NASA_POWER_DATASET_ID}`,
      gridHash,
    },
    weatherSeries: observations,
  };
  const ds: DatasetVersion = {
    ...partial,
    readiness: evaluateDatasetReadiness(partial),
  };
  store.datasets.set(NASA_POWER_DATASET_ID, ds);
  return ds;
}

export async function syncNasaFeedsFromApi(): Promise<NasaLocalSummary> {
  if (store.offlineMode) {
    throw new Error("Offline mode enabled; cannot sync live NASA feeds.");
  }

  const eonetRes = await fetch(
    "https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=all&limit=500",
    { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "alex-fireline/1.0" } },
  );
  if (!eonetRes.ok) {
    throw new Error(`NASA EONET responded HTTP ${eonetRes.status}`);
  }
  atomicWrite(EONET_NAME, await eonetRes.text());

  const powerHourlyUrl =
    "https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=T2M,RH2M,WS10M,WD10M,PRECTOTCORR&community=AG&longitude=76.6950&latitude=11.4102&start=20250501&end=20250503&format=JSON";
  const powerRes = await fetch(powerHourlyUrl, {
    signal: AbortSignal.timeout(20_000),
    headers: { "User-Agent": "alex-fireline/1.0" },
  });
  if (!powerRes.ok) {
    throw new Error(`NASA POWER hourly responded HTTP ${powerRes.status}`);
  }
  atomicWrite(POWER_HOURLY_NAME, await powerRes.text());

  const powerDailyUrl =
    "https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,RH2M,WS10M,WD10M,PRECTOTCORR&community=AG&longitude=76.6950&latitude=11.4102&start=20250101&end=20250531&format=JSON";
  const dailyRes = await fetch(powerDailyUrl, {
    signal: AbortSignal.timeout(20_000),
    headers: { "User-Agent": "alex-fireline/1.0" },
  });
  if (dailyRes.ok) {
    atomicWrite(POWER_DAILY_NAME, await dailyRes.text());
  }

  ensureNasaPowerDatasetInStore();
  store.persist();
  return loadNasaLocalSummary();
}
