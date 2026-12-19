// Google Earth Intelligence API & NASA FIRMS Satellite Adapter.
// Strictly honest credential boundaries:
//   - Live calls run ONLY when server-side env vars are configured and offline mode is false.
//   - Missing credentials report AWAITING_CREDENTIALS; no external satellite data is fabricated.
//   - Local simulation proxy produces real deterministic FRP/dNBR/density metrics from 64x64 physics.

import { store } from "./store";
import { analyzeFireIntelligenceAndDispatch, AutonomousDispatchPlan } from "../src/core/dispatch";
import type { SimulationRun } from "../src/core/contracts";
import { loadNasaLocalSummary, type NasaLocalSummary } from "./nasaFeeds";
import {
  evaluateProactiveIntelligence,
  type ProactiveIntelligenceReport,
} from "../src/core/proactiveIntel";

export interface EarthConnectorStatus {
  connectorId:
    | "google-earth-engine"
    | "nasa-firms-viirs"
    | "nasa-open-api"
    | "nasa-eonet-power"
    | "sentinel-2-dnbr"
    | "gemini-live-voice";
  name: string;
  endpoint: string;
  envVar: string;
  configured: boolean;
  status: "CONNECTED" | "AWAITING_CREDENTIALS" | "OFFLINE";
  resolution: string;
  dataset: string;
  notes: string;
}

export interface FirmsHotspot {
  latitude: number;
  longitude: number;
  brightTi4: number;
  frpMw: number;
  confidence: string;
  acqDate: string;
  acqTime: string;
  satellite: string;
}

export interface EarthIntelBundle {
  checkedAt: string;
  offlineMode: boolean;
  connectors: EarthConnectorStatus[];
  liveHotspotsCount: number | null;
  liveHotspots: FirmsHotspot[];
  liveQueryError: string | null;
  earthEngineComputeSpec: {
    endpoint: string;
    dataset: string;
    formula: string;
    readyToExecute: boolean;
  };
  nasaFeeds?: NasaLocalSummary;
  proactiveIntel?: ProactiveIntelligenceReport;
  dispatchPlan: AutonomousDispatchPlan;
}

function isEnvSet(name: string): boolean {
  const val = process.env[name];
  return Boolean(val && val.trim().length > 4 && !val.trim().startsWith("MY_"));
}

export function getEarthConnectorStatuses(): EarthConnectorStatus[] {
  const offline = store.offlineMode;
  const geeOk = isEnvSet("EARTH_ENGINE_ACCESS_TOKEN") && isEnvSet("GOOGLE_CLOUD_PROJECT");
  const firmsOk = isEnvSet("NASA_FIRMS_MAP_KEY");
  const nasaKeyOk = isEnvSet("NASA_API_KEY");
  const geminiOk = isEnvSet("GEMINI_API_KEY");
  const nasaLocal = loadNasaLocalSummary();

  return [
    {
      connectorId: "google-earth-engine",
      name: "Google Earth Engine REST API",
      endpoint: "POST https://earthengine.googleapis.com/v1/projects/{project}/image:computePixels",
      envVar: "EARTH_ENGINE_ACCESS_TOKEN + GOOGLE_CLOUD_PROJECT",
      configured: geeOk,
      status: offline ? "OFFLINE" : geeOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "10–20 m / 1 km",
      dataset: "FIRMS (T21 thermal) + COPERNICUS/S2_SR_HARMONIZED",
      notes: "Server-side pixel compute for multi-temporal burn severity and fire frequency density.",
    },
    {
      connectorId: "nasa-firms-viirs",
      name: "NASA FIRMS VIIRS 375 m NRT",
      endpoint: "GET https://firms.modaps.eosdis.nasa.gov/api/area/csv/{MAP_KEY}/VIIRS_SNPP_NRT/{bbox}/1",
      envVar: "NASA_FIRMS_MAP_KEY",
      configured: firmsOk,
      status: offline ? "OFFLINE" : firmsOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "375 m I-band",
      dataset: "VIIRS_SNPP_NRT / VIIRS_NOAA20_NRT",
      notes: "Near-real-time active fire detections with Fire Radiative Power (FRP, MW).",
    },
    {
      connectorId: "nasa-open-api",
      name: "NASA Open APIs",
      endpoint: "GET https://api.nasa.gov/",
      envVar: "NASA_API_KEY",
      configured: nasaKeyOk,
      status: offline ? "OFFLINE" : nasaKeyOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "Imagery & Earth metadata",
      dataset: "api.nasa.gov (key configured server-side)",
      notes: "General NASA Open API key loaded in server .env for Earth/imagery endpoints.",
    },
    {
      connectorId: "nasa-eonet-power",
      name: "NASA EONET v3 + LaRC POWER",
      endpoint: "eonet.gsfc.nasa.gov + power.larc.nasa.gov",
      envVar: "(public NASA feeds — no key required)",
      configured: nasaLocal.available,
      status: offline && !nasaLocal.available ? "OFFLINE" : nasaLocal.available ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "Global events + 0.5° Ooty weather",
      dataset: `${nasaLocal.eonetTotal} EONET wildfires (${nasaLocal.eonetOpen} open) · ${nasaLocal.powerHourlyCount}h/${nasaLocal.powerDailyCount}d POWER`,
      notes: "Cached offline snapshots powering NASA-POWER-OOTY-2025 weather driver series.",
    },
    {
      connectorId: "sentinel-2-dnbr",
      name: "Sentinel-2 Burn Severity (dNBR)",
      endpoint: "COPERNICUS/S2_SR_HARMONIZED (Bands B8 NIR / B12 SWIR2)",
      envVar: "EARTH_ENGINE_ACCESS_TOKEN",
      configured: geeOk,
      status: offline ? "OFFLINE" : geeOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "20 m SWIR",
      dataset: "USGS Key & Benson dNBR thresholds (0.10 / 0.27 / 0.44 / 0.66)",
      notes: "Computes NBR_pre - NBR_post. Local proxy derives dNBR directly from simulated fuel loss.",
    },
    {
      connectorId: "gemini-live-voice",
      name: "Gemini Live Voice Dispatch",
      endpoint: "wss://generativelanguage.googleapis.com/v1beta/interactions/live",
      envVar: "GEMINI_API_KEY",
      configured: geminiOk,
      status: offline ? "OFFLINE" : geminiOk ? "CONNECTED" : "AWAITING_CREDENTIALS",
      resolution: "16 kHz in / 24 kHz out PCM",
      dataset: process.env.ALEX_LIVE_MODEL_ID || "gemini-4-live",
      notes: "Real-time bidirectional voice briefings & tool calls; decoupled from simulation state.",
    },
  ];
}

// Optional live NASA FIRMS VIIRS 375 m CSV fetch (runs ONLY when NASA_FIRMS_MAP_KEY is configured)
export async function fetchLiveFirmsHotspots(bbox: string): Promise<{
  hotspots: FirmsHotspot[];
  error: string | null;
}> {
  const key = process.env.NASA_FIRMS_MAP_KEY?.trim();
  if (!key || store.offlineMode || key.startsWith("MY_")) {
    return { hotspots: [], error: null };
  }
  const safeBbox = bbox.replace(/[^0-9.,-]/g, "");
  const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/VIIRS_SNPP_NRT/${safeBbox}/1`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      return { hotspots: [], error: `NASA FIRMS responded ${res.status}` };
    }
    const text = await res.text();
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return { hotspots: [], error: null };
    const headers = lines[0].split(",");
    const idxLat = headers.indexOf("latitude");
    const idxLon = headers.indexOf("longitude");
    const idxBr = headers.indexOf("bright_ti4");
    const idxFrp = headers.indexOf("frp");
    const idxConf = headers.indexOf("confidence");
    const idxDate = headers.indexOf("acq_date");
    const idxTime = headers.indexOf("acq_time");
    const idxSat = headers.indexOf("satellite");

    const parsed: FirmsHotspot[] = [];
    for (let i = 1; i < Math.min(lines.length, 61); i++) {
      const cols = lines[i].split(",");
      const lat = Number(cols[idxLat]);
      const lon = Number(cols[idxLon]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      parsed.push({
        latitude: lat,
        longitude: lon,
        brightTi4: Number(cols[idxBr] ?? 0),
        frpMw: Number(cols[idxFrp] ?? 0),
        confidence: String(cols[idxConf] ?? "n"),
        acqDate: String(cols[idxDate] ?? ""),
        acqTime: String(cols[idxTime] ?? ""),
        satellite: String(cols[idxSat] ?? "VIIRS"),
      });
    }
    return { hotspots: parsed, error: null };
  } catch (err) {
    return {
      hotspots: [],
      error: err instanceof Error ? err.message : "Failed to reach NASA FIRMS API",
    };
  }
}

export async function buildEarthIntelBundle(
  run: SimulationRun,
  tickIndex?: number,
  bbox = "76.60,11.30,76.82,11.52", // Nilgiris region bounding box
): Promise<EarthIntelBundle> {
  const ds = store.datasets.get(run.datasetVersionId) ?? Array.from(store.datasets.values())[0];
  const connectors = getEarthConnectorStatuses();
  const dispatchPlan = analyzeFireIntelligenceAndDispatch(ds, run, tickIndex);
  const firmsResult = await fetchLiveFirmsHotspots(bbox);

  const projectId = process.env.GOOGLE_CLOUD_PROJECT || "YOUR_GCP_PROJECT_ID";
  const geeReady = isEnvSet("EARTH_ENGINE_ACCESS_TOKEN") && isEnvSet("GOOGLE_CLOUD_PROJECT") && !store.offlineMode;

  return {
    checkedAt: new Date().toISOString(),
    offlineMode: store.offlineMode,
    connectors,
    liveHotspotsCount: isEnvSet("NASA_FIRMS_MAP_KEY") && !store.offlineMode ? firmsResult.hotspots.length : null,
    liveHotspots: firmsResult.hotspots,
    liveQueryError: firmsResult.error,
    earthEngineComputeSpec: {
      endpoint: `https://earthengine.googleapis.com/v1/projects/${projectId}/image:computePixels`,
      dataset: "COPERNICUS/S2_SR_HARMONIZED + FIRMS",
      formula: "NBR = (B8 - B12) / (B8 + B12); dNBR = NBR_pre - NBR_post",
      readyToExecute: geeReady,
    },
    nasaFeeds: loadNasaLocalSummary(),
    proactiveIntel: evaluateProactiveIntelligence({
      dataset: ds,
      run,
      plan: dispatchPlan,
      policy: store.triggerPolicy,
    }),
    dispatchPlan,
  };
}
