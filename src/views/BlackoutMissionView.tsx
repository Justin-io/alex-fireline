import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Columns2,
  Compass,
  Download,
  EyeOff,
  Flame,
  Layers,
  Shield,
  SignalZero,
  Sparkles,
  Wind,
} from "lucide-react";
import type { BlackoutScenarioId, BlackoutSourceId } from "../core/blackoutEngine";
import type { BlackoutV2CheckpointInference } from "../core/blackoutEngineV2";
import { EChartBox } from "../components/EChartBox";
import { UnknownDatasetLabPanel } from "../components/UnknownDatasetLabPanel";

type TargetKey = "burning_now" | "affected_now" | "new_affected_3" | "new_affected_6";
type MetricKey = "logLoss" | "brier" | "rocAuc" | "prAuc" | "f1" | "iou";
type LabTab = "evolution" | "calibration" | "trajectory" | "sensors" | "unknown";
type LayerKey =
  | "burning"
  | "affected"
  | "new3"
  | "new6"
  | "error"
  | "truth"
  | "assimLift"
  | "ensStd"
  | "uncertainty"
  | "staleness"
  | "conflict"
  | "terrain";

interface MetricRow {
  n: number;
  positives: number;
  expectedSum: number;
  rocAuc: number;
  prAuc: number;
  logLoss: number;
  brier: number;
  ece: number;
  f1: number;
  iou: number;
  threshold: number;
  precision: number;
  recall: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
}

interface TargetEval {
  winner: string;
  v1Reference?: MetricRow;
  v2Reference?: MetricRow;
  v3LeakyReference?: MetricRow;
  physicsMcOnly: MetricRow;
  enkfMcEnsemble: MetricRow;
  logisticL2: MetricRow;
  mlp2Layer: MetricRow;
  gbdt: MetricRow;
  superEnsembleV2?: MetricRow;
  superEnsembleV3?: MetricRow;
  superEnsembleV4Nested?: MetricRow;
  murphyDecomposition?: { brier: number; reliability: number; resolution: number; uncertainty: number; bssVsClimatology: number };
  bssVsPhysics?: number;
  fssByScale?: { w1: number; w3: number; w5: number; w7: number };
  areaCrps?: { meanCrpsHa: number; areaCov90Pct: number; avgCoherentToNaiveStdRatio: number };
  bayesFloor?: { nullLogLoss: number; estimatedIrreducibleLogLoss: number; estimatedIrreducibleBrier: number; explainedDeviancePct: number };
  winnerCalibration: Array<{ binLo: number; binHi: number; count: number; meanPred: number; meanTrue: number }>;
  prF1Sweep: Array<{ th: number; precision: number; recall: number; f1: number; iou: number; tp: number; fp: number; fn: number; tn: number }>;
  blendWeights: { enkf: number; logistic: number; mlp: number; gbdt: number };
  tempScale: { a: number; b: number };
  topFeatures: Array<{ feature: string; gainShare: number; lrWeight: number }>;
}

const getSuper = (ev: TargetEval): MetricRow =>
  ev.superEnsembleV4Nested ?? ev.superEnsembleV3 ?? ev.superEnsembleV2 ?? ev.enkfMcEnsemble;

interface BlackoutV2StatusPayload {
  available: boolean;
  offlineReady: boolean;
  modelVersion: string;
  trainedAt: string;
  trainingDurationSec: number;
  researchBasis?: string[];
  inverseCalibration?: { s_pow: number; p_out: number; wind_mult: number; hum_k: number; loss: number } | null;
  dawidSkeneBenchmark?: {
    clean: { sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
    rogueInvertedDroneB: { rogueSourcesDetected: string[]; sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  } | null;
  conformalSummary?: Record<string, Record<string, { q90Residual: number; empiricalCov90Set: number; empiricalCov90Interval: number }>> | null;
  futureExtrapolation?: Record<string, { enkfOnly: { rocAuc: number; logLoss: number }; causalBlend: { rocAuc: number; logLoss: number } }> | null;
  oodStressTests?: Record<string, unknown> | null;
  scenarioOodChecks?: Record<string, { maxPsi: number; regime: string; psiWind: number; psiHumidity: number; psiThermal: number }> | null;
  resources: Array<{ unitId: string; startCell: string; speedMPerMin: number; capacityCells: number; cooldownMin: number }>;
  dataHygiene: {
    core: { terrain: Record<string, number>; weatherRef: Record<string, number> };
    packets: {
      thermal: {
        rawRows: number;
        uniqueRows: number;
        duplicatesDropped: number;
        pctConverted: number;
        missingDropped: number;
        negativeSentinelsDropped: number;
        overRangeDropped: number;
        validRows: number;
        meanLatencySteps: number;
        maxLatencySteps: number;
        bySource: Record<BlackoutSourceId, { total: number; valid: number; missing: number; negative: number; overRange: number; meanLatency: number }>;
      };
      weather: Record<string, number>;
    };
  };
  transitionModel: {
    blendWeights: { logistic: number; mlp: number; gbdt: number };
    splitRows: { train: number; val: number; test: number };
    splitScenarios: { train: number; val: number; test: number };
    metrics: Record<string, MetricRow>;
    featureImportance: Array<{ feature: string; weight: number; absWeight: number; gbdtGain: number }>;
  };
  observationModel: {
    bins: number;
    pooledViz: Record<string, { bins: number[]; empiricalDensity: number[]; fittedPdf: number[]; count: number }>;
    sources: Record<
      BlackoutSourceId,
      {
        sampleCounts: { unburned: number; burned: number; burning: number };
        means: { unburned: number; burned: number; burning: number };
        fpRateOver05: number;
        burnedFpOver05: number;
        recallOver05: number;
        lowQDiscount: number;
      }
    >;
    locoCvMetrics: { spikeSlabBayes: MetricRow; rawThermalValue: MetricRow };
  };
  enkfConfig: {
    hypotheses: Array<{ id: string; mode: string; param: number; s_pow: number; hum_k: number }>;
    gain: number;
    gainGrid: Array<{ gain: number; weightedLogLoss: number }>;
    particlesTrain: number;
    particlesRuntime: number;
  };
  cal01LocoEvaluation: Record<TargetKey, TargetEval>;
  cal01PerCutoff: Array<{
    cutoffStep: number;
    target: TargetKey;
    trueSum: number;
    predSum: number;
    physSum: number;
    enkfSum: number;
    super: MetricRow;
    enkf: MetricRow;
    physOnly: MetricRow;
  }>;
  containmentSummary: Array<{
    scenarioId: string;
    cutoffStep: number;
    uaNew60: number;
    naiveNew60: number;
    uaActive?: number;
    naiveActive?: number;
    cfSaved60?: number;
    naiveSaved60?: number;
  }>;
}

interface TerrainGrids {
  elevationM: number[];
  fuelDensity: number[];
  burnable: number[];
}

const UNIT_COLORS = ["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#eab308", "#ec4899"];
const TARGET_LABELS: Record<TargetKey, string> = {
  burning_now: "Active Burning",
  affected_now: "Cumulative Affected",
  new_affected_3: "New Spread +30m",
  new_affected_6: "New Spread +60m",
};

function colorForValue(v: number, layer: LayerKey, dark: boolean): [number, number, number] {
  if (layer === "error") {
    // v in [-1, 1]: FP (pred > truth) = red/orange, FN (truth > pred) = cyan/blue, exact = dark slate
    const d = Math.max(-1, Math.min(1, v));
    const a = Math.abs(d);
    if (d > 0) return [30 + a * 225, 36 + (1 - a) * 16, 40 * (1 - a)];
    return [24 * (1 - a), 42 + a * 185, 58 + a * 197];
  }
  if (layer === "assimLift") {
    // v in [-0.6, +0.6]
    const d = Math.max(-1, Math.min(1, v * 1.8));
    const a = Math.abs(d);
    if (d > 0) return [24 + a * 30, 42 + a * 200, 44 + a * 85];
    return [36 + a * 215, 30 + (1 - a) * 16, 46 + a * 120];
  }
  const t = Math.max(0, Math.min(1, v));
  if (layer === "burning") {
    if (t < 0.25) return [22 + t * 230, 20 + t * 80, 30];
    if (t < 0.6) {
      const k = (t - 0.25) / 0.35;
      return [80 + k * 170, 40 + k * 78, 28];
    }
    const k = (t - 0.6) / 0.4;
    return [252, 118 + k * 130, 30 + k * 110];
  }
  if (layer === "affected" || layer === "truth") {
    return [22 + t * 224, 30 + t * 72, 36 + (1 - t) * 20];
  }
  if (layer === "new3" || layer === "new6") {
    if (t < 0.5) {
      const k = t * 2;
      return [18 + k * 210, 42 + k * 126, 66 - k * 20];
    }
    const k = (t - 0.5) * 2;
    return [228 + k * 27, 168 - k * 96, 46 - k * 20];
  }
  if (layer === "ensStd") {
    return [20 + t * 235, 32 + t * 185, 58 - t * 25];
  }
  if (layer === "uncertainty") {
    return [24 + t * 146, 36 + t * 62, 66 + t * 184];
  }
  if (layer === "conflict") {
    return [26 + t * 225, 28 + (1 - t) * 14, 42 + t * 180];
  }
  if (layer === "terrain") {
    return dark ? [30 + t * 85, 55 + t * 115, 38 + t * 40] : [175 - t * 85, 195 - t * 75, 155 - t * 85];
  }
  return [22 + t * 105, 38 + t * 90, 50 + t * 115];
}

function GridCanvas({
  canvasLayer,
  data,
  terrain,
  showUnits,
  dark,
  hoverIdx,
  onHover,
  label,
}: {
  canvasLayer: LayerKey;
  data: BlackoutV2CheckpointInference;
  terrain: TerrainGrids;
  showUnits: boolean;
  dark: boolean;
  hoverIdx: number | null;
  onHover: (idx: number | null) => void;
  label?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = 8;
    const size = 64 * scale;
    canvas.width = size;
    canvas.height = size;

    const getVal = (idx: number): number => {
      if (canvasLayer === "burning") return data.grids.pBurningNow[idx] ?? 0;
      if (canvasLayer === "affected") return data.grids.pAffectedNow[idx] ?? 0;
      if (canvasLayer === "new3") return data.grids.pNewAffected3[idx] ?? 0;
      if (canvasLayer === "new6") return data.grids.pNewAffected6[idx] ?? 0;
      if (canvasLayer === "uncertainty") return data.grids.uncertainty[idx] ?? 0;
      if (canvasLayer === "ensStd") return Math.min(1, (data.grids.ensembleStd[idx] ?? 0) * 3.0);
      if (canvasLayer === "assimLift") return data.grids.assimLiftBurn[idx] ?? 0;
      if (canvasLayer === "conflict") return data.grids.conflict[idx] ?? 0;
      if (canvasLayer === "staleness") return data.grids.staleness[idx] ?? 0;
      if (canvasLayer === "terrain") return terrain.fuelDensity[idx] ?? 0;
      if (canvasLayer === "truth") return data.truthEval.truthAffected?.[idx] ?? 0;
      if (canvasLayer === "error") {
        const pred = data.grids.pAffectedNow[idx] ?? 0;
        const truth = data.truthEval.truthAffected?.[idx] ?? 0;
        return pred - truth;
      }
      return 0;
    };

    const img = ctx.createImageData(size, size);
    const buf = img.data;
    for (let r = 0; r < 64; r++) {
      for (let c = 0; c < 64; c++) {
        const idx = r * 64 + c;
        let R: number, G: number, B: number;
        if (terrain.burnable[idx] === 0 && canvasLayer !== "terrain") {
          R = dark ? 44 : 155;
          G = dark ? 48 : 160;
          B = dark ? 54 : 166;
        } else {
          [R, G, B] = colorForValue(getVal(idx), canvasLayer, dark);
        }
        const dy = (63 - r) * scale;
        const dx = c * scale;
        for (let py = 0; py < scale; py++) {
          for (let px = 0; px < scale; px++) {
            const p = ((dy + py) * size + (dx + px)) * 4;
            buf[p] = R;
            buf[p + 1] = G;
            buf[p + 2] = B;
            buf[p + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // 8x8 sector grid
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
    ctx.lineWidth = 1;
    for (let i = 8; i < 64; i += 8) {
      ctx.beginPath(); ctx.moveTo(i * scale, 0); ctx.lineTo(i * scale, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * scale); ctx.lineTo(size, i * scale); ctx.stroke();
    }

    // Ignition origin C2015
    const ix = 31 * scale + scale / 2;
    const iy = (63 - 31) * scale + scale / 2;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.stroke();

    // U1..U6 containment routes
    if (showUnits) {
      data.containment.uncertaintyAware.units.forEach((u, ui) => {
        const color = UNIT_COLORS[ui % UNIT_COLORS.length];
        const sIdx = Number.parseInt(u.startCell.slice(1), 10);
        const sx = (sIdx % 64) * scale + scale / 2;
        const sy = (63 - Math.floor(sIdx / 64)) * scale + scale / 2;
        if (u.targets.length > 0) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          u.targets.forEach((t) => ctx.lineTo(t.col * scale + scale / 2, (63 - t.row) * scale + scale / 2));
          ctx.stroke();
          ctx.setLineDash([]);
          u.targets.forEach((t) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(t.col * scale + scale / 2, (63 - t.row) * scale + scale / 2, 2.8, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.fillStyle = color;
        ctx.strokeStyle = "#0a0b0a";
        ctx.lineWidth = 1;
        ctx.fillRect(sx - 5, sy - 5, 10, 10);
        ctx.strokeRect(sx - 5, sy - 5, 10, 10);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 9px monospace";
        ctx.fillText(u.unitId, Math.min(size - 18, Math.max(2, sx - 6)), Math.max(10, sy - 7));
      });
    }

    // Wind arrow (TOWARD vector)
    const th = (data.weatherAtCutoff.windFromDeg * Math.PI) / 180;
    const vx = -Math.sin(th);
    const vy = Math.cos(th);
    const cx = size - 40;
    const cy = 40;
    ctx.fillStyle = "rgba(8,10,12,0.72)";
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - vx * 12, cy - vy * 12); ctx.lineTo(cx + vx * 15, cy + vy * 15); ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath(); ctx.arc(cx + vx * 15, cy + vy * 15, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
    ctx.fillText(`${data.weatherAtCutoff.windSpeedMs.toFixed(1)}m/s`, cx, cy + 34);
    ctx.textAlign = "left";

    // Synchronized crosshair
    if (hoverIdx !== null) {
      const hr = Math.floor(hoverIdx / 64);
      const hc = hoverIdx % 64;
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1;
      ctx.strokeRect(hc * scale, (63 - hr) * scale, scale, scale);
    }
  }, [canvasLayer, data, terrain, showUnits, dark, hoverIdx]);

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const col = Math.min(63, Math.max(0, Math.floor(x * 64)));
    const row = Math.min(63, Math.max(0, 63 - Math.floor(y * 64)));
    onHover(row * 64 + col);
  };

  return (
    <div className="relative rounded-[14px] overflow-hidden border border-[var(--rule)] bg-[#0b0d0c] flex flex-col items-center justify-center">
      {label && (
        <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-mono text-white border border-white/15">
          {label}
        </div>
      )}
      <canvas
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={() => onHover(null)}
        className="w-full aspect-square cursor-crosshair"
        style={{ imageRendering: "pixelated" }}
      />
    </div>
  );
}

export function BlackoutMissionView({ dark }: { dark: boolean }) {
  const [status, setStatus] = useState<BlackoutV2StatusPayload | null>(null);
  const [terrain, setTerrain] = useState<TerrainGrids | null>(null);
  const [scenarioId, setScenarioId] = useState<BlackoutScenarioId>("CAL01");
  const [cutoffStep, setCutoffStep] = useState<number>(42);
  const [data, setData] = useState<BlackoutV2CheckpointInference | null>(null);
  const [layer, setLayer] = useState<LayerKey>("burning");
  const [splitMode, setSplitMode] = useState(true);
  const [showUnits, setShowUnits] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [labTab, setLabTab] = useState<LabTab>("evolution");
  const [targetKey, setTargetKey] = useState<TargetKey>("burning_now");
  const [metricKey, setMetricKey] = useState<MetricKey>("logLoss");
  const [sweepIdx, setSweepIdx] = useState<number>(8);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/v1/blackout/status").then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch("/v1/blackout/terrain").then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
    ])
      .then(([st, tr]) => {
        if (!active) return;
        setStatus(st);
        setTerrain(tr);
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : String(e)));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/v1/blackout/checkpoint?scenario=${scenarioId}&cutoff=${cutoffStep}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((payload: BlackoutV2CheckpointInference) => {
        if (!active) return;
        setData(payload);
        if (scenarioId !== "CAL01" && (layer === "truth" || layer === "error")) setLayer("burning");
      })
      .catch((e) => active && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [scenarioId, cutoffStep]);

  const windOption = useMemo(() => {
    if (!data) return {};
    return {
      grid: { left: 42, right: 44, top: 28, bottom: 26 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: data.weatherTimeline.map((w) => `t=${w.step}`) },
      yAxis: [
        { type: "value", name: "m/s", min: 0, max: 16, axisLabel: { fontSize: 10 } },
        { type: "value", name: "deg", min: 0, max: 360, axisLabel: { fontSize: 10 } },
      ],
      series: [
        {
          name: "Wind Speed (m/s)",
          type: "line",
          smooth: true,
          showSymbol: false,
          data: data.weatherTimeline.map((w) => w.windSpeedMs),
          lineStyle: { color: "#f97316", width: 2 },
          areaStyle: { color: "rgba(249,115,22,0.12)" },
        },
        {
          name: "Wind From (°)",
          type: "line",
          yAxisIndex: 1,
          showSymbol: false,
          data: data.weatherTimeline.map((w) => w.windFromDeg),
          lineStyle: { color: "#38bdf8", width: 2 },
        },
      ],
    };
  }, [data, dark]);

  const evolutionOption = useMemo(() => {
    if (!status) return {};
    const ev = status.cal01LocoEvaluation[targetKey];
    const items: Array<{ label: string; val: number; color: string }> = [];
    if (ev.v1Reference) items.push({ label: "v1 HMM", val: ev.v1Reference[metricKey], color: "#64748b" });
    if (ev.v3LeakyReference) items.push({ label: "v3(leaky)", val: ev.v3LeakyReference[metricKey], color: "#475569" });
    else if (ev.v2Reference) items.push({ label: "v2 Super", val: ev.v2Reference[metricKey], color: "#475569" });
    items.push({ label: "Phys-MC", val: ev.physicsMcOnly[metricKey], color: "#94a3b8" });
    items.push({ label: "EnKF-MC", val: ev.enkfMcEnsemble[metricKey], color: "#38bdf8" });
    items.push({ label: "LogReg", val: ev.logisticL2[metricKey], color: "#a855f7" });
    items.push({ label: "MLP-Bag", val: ev.mlp2Layer[metricKey], color: "#eab308" });
    items.push({ label: "GBDT", val: ev.gbdt[metricKey], color: "#f97316" });
    items.push({ label: status.modelVersion.includes("v4") ? "v4 Nested" : status.modelVersion.includes("v3") ? "Super-v3" : "Super-v2", val: getSuper(ev)[metricKey], color: "#10b981" });
    return {
      grid: { left: 52, right: 18, top: 26, bottom: 34 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: items.map((i) => i.label) },
      yAxis: { type: "value", name: metricKey },
      series: [{
        type: "bar",
        barWidth: "56%",
        data: items.map((i) => ({ value: Number(i.val.toFixed(4)), itemStyle: { color: i.color, borderRadius: [6, 6, 0, 0] } })),
        label: { show: true, position: "top", fontSize: 10, color: dark ? "#e2e8f0" : "#0f172a" },
      }],
    };
  }, [status, targetKey, metricKey, dark]);

  const calibrationOption = useMemo(() => {
    if (!status) return {};
    const pts = status.cal01LocoEvaluation[targetKey].winnerCalibration;
    return {
      grid: { left: 46, right: 18, top: 24, bottom: 32 },
      tooltip: { trigger: "item" },
      xAxis: { type: "value", min: 0, max: 1, name: "Predicted Prob", nameLocation: "middle", nameGap: 20 },
      yAxis: { type: "value", min: 0, max: 1, name: "Observed Freq" },
      series: [
        { name: "Ideal y=x", type: "line", showSymbol: false, data: [[0, 0], [1, 1]], lineStyle: { color: "#64748b", type: "dashed", width: 1.5 } },
        { name: "Super-v2", type: "line", data: pts.map((p) => [p.meanPred, p.meanTrue]), lineStyle: { color: "#10b981", width: 2 }, itemStyle: { color: "#10b981" }, symbolSize: 8 },
      ],
    };
  }, [status, targetKey]);

  const prSweepOption = useMemo(() => {
    if (!status) return {};
    const sw = status.cal01LocoEvaluation[targetKey].prF1Sweep;
    return {
      grid: { left: 44, right: 18, top: 28, bottom: 28 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: sw.map((s) => s.th.toFixed(2)) },
      yAxis: { type: "value", min: 0, max: 1 },
      series: [
        { name: "Precision", type: "line", showSymbol: false, data: sw.map((s) => s.precision), lineStyle: { color: "#38bdf8", width: 2 } },
        { name: "Recall", type: "line", showSymbol: false, data: sw.map((s) => s.recall), lineStyle: { color: "#f97316", width: 2 } },
        { name: "F1", type: "line", showSymbol: false, data: sw.map((s) => s.f1), lineStyle: { color: "#10b981", width: 2.5 } },
        { name: "IoU", type: "line", showSymbol: false, data: sw.map((s) => s.iou), lineStyle: { color: "#a855f7", width: 2, type: "dashed" } },
      ],
    };
  }, [status, targetKey, dark]);

  const trajOption = useMemo(() => {
    if (!status) return {};
    const rows = status.cal01PerCutoff.filter((r) => r.target === targetKey);
    return {
      grid: { left: 48, right: 18, top: 28, bottom: 28 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: rows.map((r) => `t=${r.cutoffStep}`) },
      yAxis: { type: "value", name: "ha (cells)" },
      series: [
        { name: "Ground Truth", type: "line", data: rows.map((r) => r.trueSum), lineStyle: { color: "#ffffff", width: 2.5 }, itemStyle: { color: "#ffffff" }, symbolSize: 8 },
        { name: "Super-v2 Pred", type: "line", data: rows.map((r) => r.predSum), lineStyle: { color: "#10b981", width: 2.2 }, itemStyle: { color: "#10b981" } },
        { name: "EnKF-MC", type: "line", data: rows.map((r) => r.enkfSum), lineStyle: { color: "#38bdf8", width: 1.8, type: "dashed" } },
        { name: "Phys Prior", type: "line", data: rows.map((r) => r.physSum), lineStyle: { color: "#94a3b8", width: 1.5, type: "dotted" } },
      ],
    };
  }, [status, targetKey, dark]);

  const cutoffLlOption = useMemo(() => {
    if (!status) return {};
    const rows = status.cal01PerCutoff.filter((r) => r.target === targetKey);
    return {
      grid: { left: 48, right: 48, top: 28, bottom: 28 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: rows.map((r) => `t=${r.cutoffStep}`) },
      yAxis: [
        { type: "value", name: "LogLoss" },
        { type: "value", name: "AUC", min: 0.75, max: 1.0 },
      ],
      series: [
        { name: "Super-v2 LL", type: "bar", data: rows.map((r) => r.super.logLoss), itemStyle: { color: "#10b981" } },
        { name: "Phys-Only LL", type: "bar", data: rows.map((r) => r.physOnly.logLoss), itemStyle: { color: "#64748b" } },
        { name: "Super-v2 AUC", type: "line", yAxisIndex: 1, data: rows.map((r) => r.super.rocAuc), lineStyle: { color: "#f97316", width: 2.5 }, itemStyle: { color: "#f97316" } },
      ],
    };
  }, [status, targetKey, dark]);

  const containmentOption = useMemo(() => {
    if (!status) return {};
    const rows = status.containmentSummary;
    const hasCf = rows.some((r) => typeof r.cfSaved60 === "number");
    return {
      grid: { left: 46, right: 18, top: 28, bottom: 40 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: rows.map((r) => `${r.scenarioId.replace("BLIND", "B")}:${r.cutoffStep}`), axisLabel: { rotate: 35, fontSize: 9 } },
      yAxis: { type: "value", name: hasCf ? "Saved 60m ha" : "E[60m ha]" },
      series: hasCf
        ? [
            { name: "Counterfactual Cascade UA", type: "bar", data: rows.map((r) => r.cfSaved60 ?? 0), itemStyle: { color: "#10b981" } },
            { name: "Naive Latest-Thermal", type: "bar", data: rows.map((r) => r.naiveSaved60 ?? 0), itemStyle: { color: "#64748b" } },
          ]
        : [
            { name: "Uncertainty-Aware ML", type: "bar", data: rows.map((r) => r.uaNew60), itemStyle: { color: "#10b981" } },
            { name: "Naive Latest-Thermal", type: "bar", data: rows.map((r) => r.naiveNew60), itemStyle: { color: "#64748b" } },
          ],
    };
  }, [status, dark]);

  const spikeSlabOption = useMemo(() => {
    if (!status) return {};
    const pv = status.observationModel.pooledViz;
    const bins = pv.unburned.bins.map((b) => b.toFixed(2));
    return {
      grid: { left: 42, right: 16, top: 28, bottom: 26 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: bins },
      yAxis: { type: "value", name: "Density" },
      series: [
        { name: "Unburned Emp", type: "bar", data: pv.unburned.empiricalDensity, itemStyle: { color: "rgba(56,189,248,0.35)" } },
        { name: "Unburned PDF", type: "line", smooth: true, showSymbol: false, data: pv.unburned.fittedPdf, lineStyle: { color: "#38bdf8", width: 2 } },
        { name: "Burned PDF", type: "line", smooth: true, showSymbol: false, data: pv.burned.fittedPdf, lineStyle: { color: "#a855f7", width: 2 } },
        { name: "Burning Emp", type: "bar", data: pv.burning.empiricalDensity, itemStyle: { color: "rgba(249,115,22,0.35)" } },
        { name: "Burning PDF", type: "line", smooth: true, showSymbol: false, data: pv.burning.fittedPdf, lineStyle: { color: "#f97316", width: 2.5 } },
      ],
    };
  }, [status, dark]);

  const featImpOption = useMemo(() => {
    if (!status) return {};
    const top = [...status.cal01LocoEvaluation[targetKey].topFeatures].slice(0, 12).reverse();
    return {
      grid: { left: 118, right: 20, top: 14, bottom: 24 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "value", name: "GBDT Gain Share" },
      yAxis: { type: "category", data: top.map((f) => f.feature), axisLabel: { fontSize: 10 } },
      series: [{ type: "bar", data: top.map((f) => f.gainShare), itemStyle: { color: "#f97316", borderRadius: [0, 5, 5, 0] } }],
    };
  }, [status, targetKey]);

  const anomalyOption = useMemo(() => {
    if (!status) return {};
    const bs = status.dataHygiene.packets.thermal.bySource;
    const srcs: BlackoutSourceId[] = ["DRONE_A", "DRONE_B", "SAT_A", "GROUND_A"];
    return {
      grid: { left: 52, right: 16, top: 28, bottom: 26 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: srcs },
      yAxis: { type: "value" },
      series: [
        { name: "Valid", type: "bar", stack: "a", data: srcs.map((s) => bs[s].valid), itemStyle: { color: "#10b981" } },
        { name: "Negative (-999)", type: "bar", stack: "a", data: srcs.map((s) => bs[s].negative), itemStyle: { color: "#ef4444" } },
        { name: "Over-Range", type: "bar", stack: "a", data: srcs.map((s) => bs[s].overRange), itemStyle: { color: "#f59e0b" } },
        { name: "Missing NA", type: "bar", stack: "a", data: srcs.map((s) => bs[s].missing), itemStyle: { color: "#64748b" } },
      ],
    };
  }, [status, dark]);

  const hoverInfo = useMemo(() => {
    if (hoverIdx === null || !data || !terrain) return null;
    const row = Math.floor(hoverIdx / 64);
    const col = hoverIdx % 64;
    return {
      cellId: `C${String(hoverIdx).padStart(4, "0")}`,
      row, col,
      burnable: terrain.burnable[hoverIdx] === 1,
      elevM: terrain.elevationM[hoverIdx],
      fuel: terrain.fuelDensity[hoverIdx],
      pb: data.grids.pBurningNow[hoverIdx],
      pa: data.grids.pAffectedNow[hoverIdx],
      n3: data.grids.pNewAffected3[hoverIdx],
      n6: data.grids.pNewAffected6[hoverIdx],
      physB: data.grids.physPriorBurn[hoverIdx],
      std: data.grids.ensembleStd[hoverIdx],
      unc: data.grids.uncertainty[hoverIdx],
      stale: data.grids.staleness[hoverIdx],
      conf: data.grids.conflict[hoverIdx],
      truthA: data.truthEval.truthAffected?.[hoverIdx],
      truthB: data.truthEval.truthBurning?.[hoverIdx],
    };
  }, [hoverIdx, data, terrain]);

  const activeSweep = status?.cal01LocoEvaluation[targetKey].prF1Sweep[Math.min(sweepIdx, (status?.cal01LocoEvaluation[targetKey].prF1Sweep.length ?? 1) - 1)];

  if (error && !status) {
    return (
      <div className="p-6 rounded-[18px] border border-[var(--fire)] bg-[var(--fire-soft)] text-xs font-mono">
        Failed to load Blackout v2 runtime: {error}
      </div>
    );
  }

  const rightSplitLayer: LayerKey = scenarioId === "CAL01" ? "error" : "assimLift";
  const rightSplitLabel = scenarioId === "CAL01" ? "Error Map (Red=FP, Blue=FN)" : "Assimilation Lift (EnKF − Phys)";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/40">
              <Sparkles className="w-3 h-3" /> Scientific v4 (Nested CV)
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--fire-soft)] text-[var(--fire)] border border-[var(--fire)]/40">
              <CheckCircle2 className="w-3 h-3" /> Causal Gate Verified
            </span>
            {status && (
              <span className="text-[10px] font-mono text-[var(--ink-muted)]">
                {status.modelVersion} · 3-Hyp EnKF ({status.enkfConfig.particlesRuntime}p×3) + LogReg + MLP + GBDT
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight">
            THE BLACKOUT — Universal EnKF, Dawid-Skene & Conformal Intelligence
          </h1>
          <p className="text-xs text-[var(--ink-muted)]">
            Zero mock data · offline native TypeScript inference · strictly causal (<span className="font-mono text-[var(--ink)]">available_step ≤ cutoff</span>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
            {(["CAL01", "BLIND01", "BLIND02"] as BlackoutScenarioId[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScenarioId(sc)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
                  scenarioId === sc ? "bg-[var(--fire)] text-white font-semibold" : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {sc}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
            {[18, 30, 42, 54, 66].map((cp) => (
              <button
                key={cp}
                type="button"
                onClick={() => setCutoffStep(cp)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
                  cutoffStep === cp ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
                }`}
              >
                t={cp}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSplitMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono border cursor-pointer ${
              splitMode ? "bg-sky-500/20 border-sky-500/50 text-sky-300" : "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" /> Split
          </button>
          <a
            href={`/v1/blackout/export/${scenarioId}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)]"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            { label: "E[Burning]", value: `${data.summary.expectedBurningNow} ha`, icon: Flame, tone: "text-[var(--fire)]" },
            { label: "Burn 90% Coh", value: data.summary.coherentBurnBand90 ? `${data.summary.coherentBurnBand90[0]}–${data.summary.coherentBurnBand90[1]}` : "—", icon: Activity, tone: "text-rose-300" },
            { label: "E[Affected]", value: `${data.summary.expectedAffectedNow} ha`, icon: Layers, tone: "text-amber-400" },
            { label: "New +30m", value: `${data.summary.expectedNew30m} ha`, icon: Compass, tone: "text-sky-400" },
            { label: "New +60m", value: `${data.summary.expectedNew60m} ha`, icon: Compass, tone: "text-orange-400" },
            { label: "New60 90%", value: data.summary.coherentNew60Band90 ? `${data.summary.coherentNew60Band90[0]}–${data.summary.coherentNew60Band90[1]}` : "—", icon: BarChart3, tone: "text-violet-400" },
            { label: "Blackout", value: `${data.packetAudit.blackoutBurnableCells}`, icon: SignalZero, tone: "text-indigo-400" },
            { label: "OOD / Blocked", value: `${data.summary.oodRegime ? (data.summary.oodRegime === "IN_DISTRIBUTION" ? "ID" : "OOD") : "ID"} · ${data.packetAudit.futurePacketsBlocked}`, icon: EyeOff, tone: "text-emerald-400" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-[15px] border border-[var(--rule)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--ink-muted)] mb-0.5">
                  <span>{k.label}</span>
                  <Icon className={`w-3.5 h-3.5 ${k.tone}`} />
                </div>
                <div className={`text-base font-mono font-semibold ${k.tone}`}>{k.value}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Map Workspace + Wind & Containment */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["burning", "P(Burn)"],
                  ["affected", "P(Aff)"],
                  ["new3", "New +30m"],
                  ["new6", "New +60m"],
                  ["assimLift", "EnKF Lift"],
                  ["ensStd", "Ens σ"],
                  ["uncertainty", "Uncertainty"],
                  ["staleness", "Blackout"],
                  ["conflict", "Conflicts"],
                  ["terrain", "Fuel"],
                  ...(scenarioId === "CAL01" ? [["truth", "Truth"], ["error", "Error Map"]] : []),
                ] as Array<[LayerKey, string]>
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLayer(k)}
                  className={`px-2 py-1 rounded-full text-[10px] font-mono cursor-pointer border ${
                    layer === k ? "bg-[var(--fire)] border-[var(--fire)] text-white" : "border-[var(--rule)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[var(--ink-secondary)] cursor-pointer">
              <input type="checkbox" checked={showUnits} onChange={(e) => setShowUnits(e.target.checked)} />
              U1–U6 Routes
            </label>
          </div>

          {loading && !data ? (
            <div className="h-[420px] flex items-center justify-center text-xs font-mono text-[var(--ink-muted)]">
              Running 3-hypothesis Localized EnKF + Super-Ensemble…
            </div>
          ) : data && terrain ? (
            <div className={`grid gap-3 ${splitMode ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-[540px] mx-auto"}`}>
              <GridCanvas
                canvasLayer={layer}
                data={data}
                terrain={terrain}
                showUnits={showUnits}
                dark={dark}
                hoverIdx={hoverIdx}
                onHover={setHoverIdx}
                label={`${scenarioId} t=${cutoffStep} · ${layer}`}
              />
              {splitMode && (
                <GridCanvas
                  canvasLayer={rightSplitLayer}
                  data={data}
                  terrain={terrain}
                  showUnits={false}
                  dark={dark}
                  hoverIdx={hoverIdx}
                  onHover={setHoverIdx}
                  label={rightSplitLabel}
                />
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)] min-h-[20px]">
            {hoverInfo ? (
              <span className="text-[var(--ink)]">
                <strong className="text-[var(--fire)]">{hoverInfo.cellId}</strong> ({hoverInfo.row},{hoverInfo.col}) {!hoverInfo.burnable && "[ROCK]"} ·
                elev={hoverInfo.elevM}m fuel={hoverInfo.fuel} · burn={(hoverInfo.pb * 100).toFixed(1)}% (phys {(hoverInfo.physB * 100).toFixed(1)}%) ·
                aff={(hoverInfo.pa * 100).toFixed(1)}% · +30m={(hoverInfo.n3 * 100).toFixed(1)}% · +60m={(hoverInfo.n6 * 100).toFixed(1)}% ·
                σ={(hoverInfo.std * 100).toFixed(1)}% · conf={(hoverInfo.conf * 100).toFixed(0)}%
                {hoverInfo.truthA !== undefined && ` · TRUTH[B=${hoverInfo.truthB}, A=${hoverInfo.truthA}]`}
              </span>
            ) : data ? (
              <span>
                Origin: C2015 · Inference: {data.inferenceMs}ms (offline TS, {data.particlesPerHypothesis}×3 particles) ·
                Valid causal packets: {data.packetAudit.causalValidPackets}/{data.packetAudit.causalPacketsAvailable}
              </span>
            ) : null}
            {data?.truthEval.available && data.truthEval.affectedNow && data.truthEval.burningNow && (
              <span className="text-emerald-400">
                TRUTH · Burn AUC={data.truthEval.burningNow.rocAuc} IoU={data.truthEval.burningNow.iou} · Aff AUC={data.truthEval.affectedNow.rocAuc} LL={data.truthEval.affectedNow.logLoss}
              </span>
            )}
          </div>
        </div>

        {/* Right: Wind + Containment */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
                <Wind className="w-3.5 h-3.5 text-sky-400" />
                Sharp Causal Wind Timeline
              </div>
              {data && (
                <span className="text-[10px] font-mono text-[var(--ink-muted)]">
                  {data.weatherAtCutoff.windSpeedMs.toFixed(1)}m/s @ {data.weatherAtCutoff.windFromDeg.toFixed(0)}°
                </span>
              )}
            </div>
            <EChartBox option={windOption} height={180} dark={dark} />
            {data && data.detectedWindShifts.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {data.detectedWindShifts.slice(-4).map((s) => (
                  <span key={`${s.step}-${s.toDeg}`} className="px-2 py-0.5 rounded-full text-[9px] font-mono bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    t={s.step}: {s.fromDeg}°→{s.toDeg}°
                  </span>
                ))}
              </div>
            )}
          </div>

          {data && (
            <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  Containment (U1–U6)
                </div>
                <span className="text-[10px] font-mono text-emerald-400">
                  +{(data.containment.uncertaintyAware.expectedNewSpreadCovered60m - data.containment.naiveThermal.expectedNewSpreadCovered60m).toFixed(2)} ha vs Naive
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] font-mono">
                  <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
                    <tr>
                      <th className="text-left py-1">Unit</th>
                      <th className="text-right py-1">Spd</th>
                      <th className="text-right py-1">Load</th>
                      <th className="text-right py-1">Route</th>
                      <th className="text-right py-1">CD</th>
                      <th className="text-left py-1 pl-2">Lead</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.containment.uncertaintyAware.units.map((u, i) => (
                      <tr key={u.unitId} className="border-b border-[var(--rule)]/40">
                        <td className="py-1 font-semibold" style={{ color: UNIT_COLORS[i % UNIT_COLORS.length] }}>{u.unitId}</td>
                        <td className="py-1 text-right">{u.speedMPerMin}</td>
                        <td className="py-1 text-right">{u.assignedCount}/{u.capacityCells}</td>
                        <td className="py-1 text-right">{u.totalRouteTimeMin}m</td>
                        <td className="py-1 text-right">{u.cooldownMin}m</td>
                        <td className="py-1 pl-2 text-[var(--ink-muted)]">{u.targets[0]?.cellId ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ML LAB DIAGNOSTIC SUITE */}
      {status && (
        <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap gap-1 rounded-full border border-[var(--rule-strong)] p-0.5 bg-[var(--bg-subtle)]">
              {(
                [
                  ["evolution", "Model Evolution"],
                  ["calibration", "Calibration & PR/F1"],
                  ["trajectory", "Trajectories & Lift"],
                  ["sensors", "Sensors & Features"],
                  ["unknown", "Unknown Data & OOD"],
                ] as Array<[LabTab, string]>
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLabTab(k)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono cursor-pointer ${
                    labTab === k ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={targetKey}
                onChange={(e) => setTargetKey(e.target.value as TargetKey)}
                className="px-3 py-1 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
              >
                {(Object.keys(TARGET_LABELS) as TargetKey[]).map((k) => (
                  <option key={k} value={k}>{TARGET_LABELS[k]}</option>
                ))}
              </select>
              {labTab === "evolution" && (
                <select
                  value={metricKey}
                  onChange={(e) => setMetricKey(e.target.value as MetricKey)}
                  className="px-3 py-1 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
                >
                  <option value="logLoss">LogLoss (↓ better)</option>
                  <option value="brier">Brier (↓ better)</option>
                  <option value="rocAuc">ROC-AUC (↑ better)</option>
                  <option value="prAuc">PR-AUC (↑ better)</option>
                  <option value="f1">F1 Score (↑ better)</option>
                  <option value="iou">IoU / CSI (↑ better)</option>
                </select>
              )}
            </div>
          </div>

          {labTab === "evolution" && (
            <div className="space-y-4">
              <EChartBox option={evolutionOption} height={260} dark={dark} />
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] font-mono">
                  <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
                    <tr>
                      <th className="text-left py-1.5">Target</th>
                      <th className="text-right py-1.5">v1 LL</th>
                      <th className="text-right py-1.5">v2 Phys</th>
                      <th className="text-right py-1.5">v2 EnKF</th>
                      <th className="text-right py-1.5">Super LL</th>
                      <th className="text-right py-1.5">BSS(clim)</th>
                      <th className="text-right py-1.5">FSS(300m)</th>
                      <th className="text-right py-1.5">CRPS(ha)</th>
                      <th className="text-right py-1.5">Coh/Ind</th>
                      <th className="text-right py-1.5">Δ vs v1</th>
                      <th className="text-right py-1.5">ROC-AUC</th>
                      <th className="text-right py-1.5">PR-AUC</th>
                      <th className="text-right py-1.5">Brier</th>
                      <th className="text-right py-1.5">ECE</th>
                      <th className="text-right py-1.5">IoU</th>
                      <th className="text-left py-1.5 pl-3">Blend (E/L/M/G)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(TARGET_LABELS) as TargetKey[]).map((t) => {
                      const ev = status.cal01LocoEvaluation[t];
                      const sup = getSuper(ev);
                      const v1ll = ev.v1Reference?.logLoss ?? sup.logLoss;
                      const drop = (1 - sup.logLoss / v1ll) * 100;
                      const bw = ev.blendWeights;
                      return (
                        <tr
                          key={t}
                          onClick={() => setTargetKey(t)}
                          className={`border-b border-[var(--rule)]/40 cursor-pointer ${targetKey === t ? "bg-[var(--fire-soft)]" : "hover:bg-[var(--bg-subtle)]"}`}
                        >
                          <td className="py-1.5 font-semibold">{t}</td>
                          <td className="py-1.5 text-right text-[var(--ink-muted)]">{ev.v1Reference ? ev.v1Reference.logLoss.toFixed(4) : "—"}</td>
                          <td className="py-1.5 text-right">{ev.physicsMcOnly.logLoss.toFixed(4)}</td>
                          <td className="py-1.5 text-right text-sky-400">{ev.enkfMcEnsemble.logLoss.toFixed(4)}</td>
                          <td className="py-1.5 text-right text-emerald-400 font-semibold">{sup.logLoss.toFixed(4)}</td>
                          <td className="py-1.5 text-right text-sky-300">{ev.murphyDecomposition ? ev.murphyDecomposition.bssVsClimatology.toFixed(3) : "—"}</td>
                          <td className="py-1.5 text-right text-violet-300">{ev.fssByScale ? ev.fssByScale.w3.toFixed(3) : "—"}</td>
                          <td className="py-1.5 text-right">{ev.areaCrps ? ev.areaCrps.meanCrpsHa.toFixed(1) : "—"}</td>
                          <td className="py-1.5 text-right text-amber-300">{ev.areaCrps ? `${ev.areaCrps.avgCoherentToNaiveStdRatio.toFixed(1)}×` : "—"}</td>
                          <td className={`py-1.5 text-right font-semibold ${drop >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
                            {drop >= 0 ? `-${drop.toFixed(1)}%` : `+${Math.abs(drop).toFixed(1)}%`}
                          </td>
                          <td className="py-1.5 text-right">{sup.rocAuc.toFixed(4)}</td>
                          <td className="py-1.5 text-right">{sup.prAuc.toFixed(4)}</td>
                          <td className="py-1.5 text-right">{sup.brier.toFixed(4)}</td>
                          <td className="py-1.5 text-right">{sup.ece.toFixed(4)}</td>
                          <td className="py-1.5 text-right">{sup.iou.toFixed(4)}</td>
                          <td className="py-1.5 pl-3 text-[10px] text-[var(--ink-muted)]">
                            {bw.enkf.toFixed(2)}/{bw.logistic.toFixed(2)}/{bw.mlp.toFixed(2)}/{bw.gbdt.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {labTab === "calibration" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-4 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Reliability Curve — {TARGET_LABELS[targetKey]}</div>
                <EChartBox option={calibrationOption} height={240} dark={dark} />
              </div>
              <div className="lg:col-span-5 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Precision / Recall / F1 / IoU Sweep</div>
                <EChartBox option={prSweepOption} height={240} dark={dark} />
              </div>
              <div className="lg:col-span-3 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span>Threshold</span>
                  <span className="text-[var(--fire)] font-semibold">{activeSweep?.th.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, (status.cal01LocoEvaluation[targetKey].prF1Sweep.length || 1) - 1)}
                  value={sweepIdx}
                  onChange={(e) => setSweepIdx(Number(e.target.value))}
                  className="w-full"
                />
                {activeSweep && (
                  <>
                    <div className="grid grid-cols-2 gap-1.5 text-center text-[11px] font-mono">
                      <div className="rounded-[10px] bg-emerald-500/20 border border-emerald-500/40 p-2">
                        <div className="text-[9px] text-emerald-300">TP</div>
                        <div className="font-bold">{activeSweep.tp}</div>
                      </div>
                      <div className="rounded-[10px] bg-rose-500/20 border border-rose-500/40 p-2">
                        <div className="text-[9px] text-rose-300">FP</div>
                        <div className="font-bold">{activeSweep.fp}</div>
                      </div>
                      <div className="rounded-[10px] bg-sky-500/20 border border-sky-500/40 p-2">
                        <div className="text-[9px] text-sky-300">FN</div>
                        <div className="font-bold">{activeSweep.fn}</div>
                      </div>
                      <div className="rounded-[10px] bg-slate-500/20 border border-slate-500/40 p-2">
                        <div className="text-[9px] text-slate-300">TN</div>
                        <div className="font-bold">{activeSweep.tn}</div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-[var(--ink-muted)] space-y-0.5">
                      <div>Precision: <strong className="text-[var(--ink)]">{(activeSweep.precision * 100).toFixed(1)}%</strong></div>
                      <div>Recall: <strong className="text-[var(--ink)]">{(activeSweep.recall * 100).toFixed(1)}%</strong></div>
                      <div>F1: <strong className="text-emerald-400">{activeSweep.f1.toFixed(4)}</strong> · IoU: <strong className="text-violet-400">{activeSweep.iou.toFixed(4)}</strong></div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {labTab === "trajectory" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">CAL01 True vs Predicted Area — {TARGET_LABELS[targetKey]}</div>
                  <EChartBox option={trajOption} height={240} dark={dark} />
                </div>
                <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                  <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Per-Checkpoint LogLoss & ROC-AUC — {TARGET_LABELS[targetKey]}</div>
                  <EChartBox option={cutoffLlOption} height={240} dark={dark} />
                </div>
              </div>
              <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Containment Lift Across All 15 Scenario × Checkpoint Plans (U1–U6 Fixed)</div>
                <EChartBox option={containmentOption} height={220} dark={dark} />
              </div>
            </div>
          )}

          {labTab === "sensors" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Spike-and-Slab Thermal Likelihood PDFs</div>
                <EChartBox option={spikeSlabOption} height={250} dark={dark} />
              </div>
              <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Meta GBDT Feature Importance — {TARGET_LABELS[targetKey]}</div>
                <EChartBox option={featImpOption} height={250} dark={dark} />
              </div>
              <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--ink-secondary)] mb-1">Multi-Source Packet Hygiene Breakdown</div>
                <EChartBox option={anomalyOption} height={250} dark={dark} />
              </div>
            </div>
          )}

          {labTab === "unknown" && (
            <UnknownDatasetLabPanel
              dark={dark}
              oodStressTests={status.oodStressTests ?? null}
              conformalSummary={status.conformalSummary ?? null}
              dawidSkeneBenchmark={status.dawidSkeneBenchmark ?? null}
              futureExtrapolation={status.futureExtrapolation ?? null}
              scenarioOodChecks={status.scenarioOodChecks ?? null}
            />
          )}
        </div>
      )}

      {/* Conflicts Table */}
      {data && data.topConflicts.length > 0 && (
        <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--ink-secondary)]">
            <AlertTriangle className="w-3.5 h-3.5 text-fuchsia-400" />
            Detected Multi-Source Conflicts (Causal Window ≤ t={cutoffStep})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px] font-mono">
              <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
                <tr>
                  <th className="text-left py-1">Cell</th>
                  <th className="text-right py-1">Event Step</th>
                  <th className="text-right py-1">Spread</th>
                  <th className="text-left py-1 pl-3">Conflicting Sensor Readings</th>
                </tr>
              </thead>
              <tbody>
                {data.topConflicts.slice(0, 10).map((cf) => (
                  <tr key={`${cf.cellId}-${cf.eventStep}`} className="border-b border-[var(--rule)]/40">
                    <td className="py-1 font-semibold text-fuchsia-400">{cf.cellId} ({cf.row},{cf.col})</td>
                    <td className="py-1 text-right">t={cf.eventStep}</td>
                    <td className="py-1 text-right">{(cf.spread * 100).toFixed(1)}%</td>
                    <td className="py-1 pl-3 text-[var(--ink-secondary)]">
                      {cf.readings.map((r) => `${r.sourceId}:${(r.value * 100).toFixed(0)}%(q=${r.qualityHint.toFixed(2)},av=${r.availableStep})`).join("  vs  ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
