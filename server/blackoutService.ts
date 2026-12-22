// Offline Server Service for THE BLACKOUT (PS1) — v2 Super-Ensemble + v1 fallback.
// Loads real cleaned core_reference data, real packet streams, CAL01 ground truth,
// and the trained JSON artifact (storage/models/blackout_models_v2.json).
// Zero external API calls, zero mock data, deterministic causal inference.

import fs from "fs";
import path from "path";
import {
  type BlackoutResourceUnit,
  type BlackoutScenarioId,
  type BlackoutSourceId,
  type BlackoutTerrainCell,
  type BlackoutThermalPacket,
  type BlackoutTruthRow,
  type BlackoutWeatherPacket,
  type BlackoutWeatherRefRow,
  BLACKOUT_SOURCES,
  cellIdToIdx,
  normalizeThermalReading,
} from "../src/core/blackoutEngine";
import {
  type BlackoutV2Artifact,
  type BlackoutV2CheckpointInference,
  runBlackoutV2CheckpointInference,
} from "../src/core/blackoutEngineV2";
import {
  type PsiReferenceMap,
  type UniversalUnknownAnalysis,
  analyzeUnknownWildfireDataset,
} from "../src/core/universalBlackoutAdapter";

const BLACKOUT_DIR = path.resolve(process.cwd(), "storage", "datasets", "blackout");
const CLEAN_DIR = path.join(BLACKOUT_DIR, "cleaned");
const OUT_DIR = path.join(BLACKOUT_DIR, "outputs");
const MODEL_V4_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v4.json");
const MODEL_V3_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v3.json");
const MODEL_V2_PATH = path.resolve(process.cwd(), "storage", "models", "blackout_models_v2.json");

function parseCsvRows(filePath: string): Array<Record<string, string>> {
  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const header = splitCsvLine(lines[0]);
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    for (let c = 0; c < header.length; c++) rec[header[c]] = cols[c] ?? "";
    rows.push(rec);
  }
  return rows;
}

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

interface BlackoutLoadedData {
  model: BlackoutV2Artifact;
  terrain: BlackoutTerrainCell[];
  weatherRef: BlackoutWeatherRefRow[];
  resources: BlackoutResourceUnit[];
  checkpoints: Array<{ scenarioId: BlackoutScenarioId; cutoffStep: number; cutoffMinute: number; h1: number; h2: number }>;
  thermalByScenario: Record<BlackoutScenarioId, BlackoutThermalPacket[]>;
  weatherByScenario: Record<BlackoutScenarioId, BlackoutWeatherPacket[]>;
  truthByCutoff: Map<number, BlackoutTruthRow[]>;
  cache: Map<string, BlackoutV2CheckpointInference>;
}

let cached: BlackoutLoadedData | null = null;

function isSourceId(s: string): s is BlackoutSourceId {
  return (BLACKOUT_SOURCES as readonly string[]).includes(s);
}

function loadBlackoutData(force = false): BlackoutLoadedData {
  if (cached && !force) return cached;
  const activePath = fs.existsSync(MODEL_V4_PATH)
    ? MODEL_V4_PATH
    : fs.existsSync(MODEL_V3_PATH)
      ? MODEL_V3_PATH
      : MODEL_V2_PATH;
  if (!fs.existsSync(activePath)) {
    throw new Error(`Missing trained Blackout model artifact at ${activePath}. Run scripts/train_blackout_v4.py.`);
  }
  const model = JSON.parse(fs.readFileSync(activePath, "utf-8")) as BlackoutV2Artifact;

  const terrain: BlackoutTerrainCell[] = parseCsvRows(path.join(CLEAN_DIR, "terrain_clean.csv")).map((r) => ({
    cellId: r.cell_id,
    idx: Number.parseInt(r.idx, 10),
    row: Number.parseInt(r.row, 10),
    col: Number.parseInt(r.col, 10),
    elevM: Number(r.elev_m),
    fuelDensity: Number(r.fuel_density),
    fuelMoisture: Number(r.fuel_moisture),
    landCover: (r.land_cover as BlackoutTerrainCell["landCover"]) || "grass",
    burnable: Number(r.burnable) === 1 ? 1 : 0,
  }));

  const weatherRef: BlackoutWeatherRefRow[] = parseCsvRows(path.join(CLEAN_DIR, "weather_ref_clean.csv")).map((r) => ({
    stationId: r.station_id,
    hour: Number.parseInt(r.hour, 10),
    windSpeedMs: Number(r.wind_speed_ms),
    windFromDeg: Number(r.wind_from_deg),
    tempC: Number(r.temp_c),
    humidityPct: Number(r.humidity_pct),
  }));

  const resources: BlackoutResourceUnit[] = parseCsvRows(path.join(CLEAN_DIR, "resources.csv")).map((r) => ({
    unitId: r.unit_id,
    startCell: r.start_cell,
    speedMPerMin: Number(r.speed_m_per_min),
    capacityCells: Number.parseInt(r.capacity_cells, 10),
    cooldownMin: Number(r.cooldown_min),
  }));

  const checkpoints = parseCsvRows(path.join(BLACKOUT_DIR, "checkpoints.csv")).map((r) => ({
    scenarioId: r.scenario_id as BlackoutScenarioId,
    cutoffStep: Number.parseInt(r.cutoff_step, 10),
    cutoffMinute: Number.parseInt(r.cutoff_minute, 10),
    h1: Number.parseInt(r.forecast_horizon_steps_1, 10),
    h2: Number.parseInt(r.forecast_horizon_steps_2, 10),
  }));

  const thermalByScenario: Record<BlackoutScenarioId, BlackoutThermalPacket[]> = {
    CAL01: [],
    BLIND01: [],
    BLIND02: [],
  };
  const seenTp = new Set<string>();
  for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "thermal_packets.csv"))) {
    if (seenTp.has(r.packet_id)) continue;
    seenTp.add(r.packet_id);
    const sc = r.scenario_id as BlackoutScenarioId;
    if (!(sc in thermalByScenario) || !isSourceId(r.source_id)) continue;
    const norm = normalizeThermalReading(r.thermal_value, r.thermal_unit);
    thermalByScenario[sc].push({
      scenarioId: sc,
      packetId: r.packet_id,
      sourceId: r.source_id,
      cellId: r.cell_id,
      cellIdx: cellIdToIdx(r.cell_id),
      eventStep: Number.parseInt(r.event_step, 10),
      availableStep: Number.parseInt(r.available_step, 10),
      thermalFrac: norm.thermalFrac,
      isValid: norm.isValid,
      anomalyReason: norm.reason,
      qualityHint: Number.isFinite(Number(r.quality_hint)) ? Number(r.quality_hint) : 0.7,
      rawUnit: r.thermal_unit,
    });
  }

  const weatherByScenario: Record<BlackoutScenarioId, BlackoutWeatherPacket[]> = {
    CAL01: [],
    BLIND01: [],
    BLIND02: [],
  };
  const seenWp = new Set<string>();
  for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "weather_packets.csv"))) {
    if (seenWp.has(r.packet_id)) continue;
    seenWp.add(r.packet_id);
    const sc = r.scenario_id as BlackoutScenarioId;
    if (!(sc in weatherByScenario)) continue;
    const wsRaw = r.wind_speed.trim() === "" ? Number.NaN : Number(r.wind_speed);
    const wsMs = r.speed_unit === "km/h" ? wsRaw / 3.6 : wsRaw;
    const wdRaw = r.wind_from_deg.trim() === "" ? Number.NaN : Number(r.wind_from_deg);
    const tmRaw = r.temp_c.trim() === "" ? Number.NaN : Number(r.temp_c);
    const hmRaw = r.humidity_pct.trim() === "" ? Number.NaN : Number(r.humidity_pct);
    weatherByScenario[sc].push({
      scenarioId: sc,
      packetId: r.packet_id,
      stationId: r.station_id,
      eventStep: Number.parseInt(r.event_step, 10),
      availableStep: Number.parseInt(r.available_step, 10),
      windSpeedMs: Number.isFinite(wsMs) && wsMs >= 0 && wsMs <= 40 ? wsMs : null,
      windFromDeg: Number.isFinite(wdRaw) && wdRaw >= 0 && wdRaw <= 360 ? wdRaw : null,
      tempC: Number.isFinite(tmRaw) && tmRaw >= -20 && tmRaw <= 60 ? tmRaw : null,
      humidityPct: Number.isFinite(hmRaw) && hmRaw >= 0 && hmRaw <= 100 ? hmRaw : null,
      speedUnit: r.speed_unit,
    });
  }

  const truthByCutoff = new Map<number, BlackoutTruthRow[]>();
  for (const r of parseCsvRows(path.join(BLACKOUT_DIR, "calibration_truth.csv"))) {
    const cut = Number.parseInt(r.cutoff_step, 10);
    const list = truthByCutoff.get(cut) ?? [];
    list.push({
      cellIdx: cellIdToIdx(r.cell_id),
      burningNow: r.burning_now === "1" ? 1 : 0,
      affectedNow: r.affected_now === "1" ? 1 : 0,
      newAffected3: r.new_affected_3 === "1" ? 1 : 0,
      newAffected6: r.new_affected_6 === "1" ? 1 : 0,
      burnable: r.burnable === "1" ? 1 : 0,
    });
    truthByCutoff.set(cut, list);
  }

  cached = {
    model,
    terrain,
    weatherRef,
    resources,
    checkpoints,
    thermalByScenario,
    weatherByScenario,
    truthByCutoff,
    cache: new Map(),
  };
  return cached;
}

export function getBlackoutStatus() {
  const data = loadBlackoutData();
  const extra = data.model as unknown as Record<string, unknown>;
  return {
    available: true,
    offlineReady: true,
    modelVersion: data.model.modelVersion,
    trainedAt: data.model.trainedAt,
    trainingDurationSec: data.model.trainingDurationSec,
    researchBasis: extra.researchBasis ?? extra.auditFixesApplied ?? [],
    auditFixesApplied: extra.auditFixesApplied ?? [],
    areaCrpsSummary: extra.areaCrpsSummary ?? null,
    inverseCalibration: extra.inverseCalibration ?? null,
    dawidSkeneBenchmark: extra.dawidSkeneBenchmark ?? null,
    conformalSummary: extra.conformalSummary ?? null,
    futureExtrapolation: extra.futureExtrapolation ?? null,
    oodStressTests: extra.oodStressTests ?? null,
    scenarioOodChecks: extra.scenarioOodChecks ?? null,
    gridSpec: { width: 64, height: 64, cellSizeM: 100, tickMinutes: 10, totalCells: 4096 },
    scenarios: (["CAL01", "BLIND01", "BLIND02"] as BlackoutScenarioId[]).map((id) => ({
      scenarioId: id,
      split: id === "CAL01" ? "calibration" : "blind",
      checkpoints: data.checkpoints.filter((c) => c.scenarioId === id).map((c) => c.cutoffStep),
      totalThermalPackets: data.thermalByScenario[id].length,
      totalWeatherPackets: data.weatherByScenario[id].length,
    })),
    resources: data.resources,
    dataHygiene: data.model.dataHygiene,
    transitionModel: {
      blendWeights: data.model.transitionModel.blendWeights,
      splitRows: data.model.transitionModel.splitRows,
      splitScenarios: data.model.transitionModel.splitScenarios,
      metrics: data.model.transitionModel.metrics,
      featureImportance: data.model.transitionModel.featureImportance,
    },
    observationModel: {
      bins: data.model.observationModel.bins,
      pooledViz: data.model.observationModel.pooledViz,
      sources: Object.fromEntries(
        Object.entries(data.model.observationModel.sources).map(([k, v]) => [
          k,
          {
            params: v.params,
            sampleCounts: v.sampleCounts,
            means: v.means,
            empHist10: v.empHist10,
            fpRateOver05: v.fpRateOver05,
            burnedFpOver05: v.burnedFpOver05,
            recallOver05: v.recallOver05,
            lowQDiscount: v.lowQDiscount,
          },
        ]),
      ),
      locoCvMetrics: data.model.observationModel.locoCvMetrics,
    },
    enkfConfig: data.model.enkfConfig,
    cal01LocoEvaluation: data.model.cal01LocoEvaluation,
    cal01PerCutoff: data.model.cal01PerCutoff,
    scenarioSummaries: data.model.scenarioSummaries,
    containmentSummary: data.model.containmentSummary,
  };
}

export function ingestUnknownBlackoutDataset(fileName: string, content: string): UniversalUnknownAnalysis {
  const data = loadBlackoutData();
  const extra = data.model as unknown as { psiReference?: PsiReferenceMap };
  return analyzeUnknownWildfireDataset({
    fileName,
    content,
    psiRef: extra.psiReference ?? null,
  });
}

export function getRealNdwsSampleChips(): string[] {
  const realDir = path.resolve(process.cwd(), "storage", "datasets", "real");
  if (!fs.existsSync(realDir)) return [];
  return fs.readdirSync(realDir).filter((f) => f.startsWith("NDWS-REAL-") && f.endsWith(".json"));
}

export function runUnknownSampleByName(name: string): UniversalUnknownAnalysis {
  const safe = path.basename(name);
  const full = path.resolve(process.cwd(), "storage", "datasets", "real", safe);
  if (!fs.existsSync(full)) {
    throw new Error(`Sample chip not found: ${safe}`);
  }
  return ingestUnknownBlackoutDataset(safe, fs.readFileSync(full, "utf-8"));
}

export function getBlackoutTerrainGrids() {
  const data = loadBlackoutData();
  const elev = new Array<number>(4096);
  const fuel = new Array<number>(4096);
  const burnable = new Array<number>(4096);
  for (const c of data.terrain) {
    elev[c.idx] = Math.round(c.elevM * 10) / 10;
    fuel[c.idx] = Math.round(c.fuelDensity * 1000) / 1000;
    burnable[c.idx] = c.burnable;
  }
  return { elevationM: elev, fuelDensity: fuel, burnable };
}

export function getBlackoutCheckpoint(scenarioId: BlackoutScenarioId, cutoffStep: number): BlackoutV2CheckpointInference {
  const data = loadBlackoutData();
  const key = `${scenarioId}:${cutoffStep}`;
  const hit = data.cache.get(key);
  if (hit) return hit;
  const out = runBlackoutV2CheckpointInference({
    scenarioId,
    cutoffStep,
    model: data.model,
    terrain: data.terrain,
    weatherRef: data.weatherRef,
    resources: data.resources,
    thermalPackets: data.thermalByScenario[scenarioId],
    weatherPackets: data.weatherByScenario[scenarioId],
    truthRows: scenarioId === "CAL01" ? data.truthByCutoff.get(cutoffStep) ?? null : null,
  });
  data.cache.set(key, out);
  return out;
}

export function getBlackoutForecastCsvPath(scenarioId: BlackoutScenarioId): string | null {
  const p = path.join(OUT_DIR, `${scenarioId}_forecasts.csv`);
  return fs.existsSync(p) ? p : null;
}

export function clearBlackoutCache() {
  cached = null;
}
