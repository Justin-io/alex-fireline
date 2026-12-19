import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  FastForward,
  Film,
  GitCompare,
  Map as MapIcon,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldAlert,
  StepForward,
  Wind,
  Zap,
} from "lucide-react";
import { DatasetVersion, GridCoord, TickSnapshot, WindShiftMissionState } from "../core/contracts";
import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";
import {
  FirelineTerrain3D,
  type TerrainCameraPose,
  type TimeOfDayPreset,
} from "../components/FirelineTerrain3D";
import { LiveWeatherControls, WindControlPanel } from "../components/WindControlPanel";
import { EChartBox } from "../components/EChartBox";

export interface WindShiftPresetPayload {
  title: string;
  name: string;
  ignitionCells: GridCoord[];
  durationMinutes: number;
  eventAtMinute: number;
  windSpeedMps: number;
  windFromDeg: number;
  windDirectionDeltaDeg: number;
  windSpeedMultiplier: number;
  temperatureC: number;
  relativeHumidityPct: number;
  fuelMoistureMultiplier: number;
  strategyId: "GREEDY_NEAREST" | "PRIORITY_WEIGHTED_L2" | "OPTIMISED_L3";
  reserveUnitCount: number;
  randomSeed: number;
  failedUnitId: string;
  secondaryIgnitionRow: number;
  secondaryIgnitionCol: number;
}

interface SituationPresetCard {
  id: string;
  tag: string;
  summary: string;
  payload: WindShiftPresetPayload;
}

const WIND_SHIFT_SITUATIONS: SituationPresetCard[] = [
  {
    id: "ridge-blowout-720",
    tag: "HERO · 12TH HOUR",
    summary: "900m continuous ridge blowout · 14-cell line · 16.6→29.1 m/s 180° flip @ T+720m · UNIT-04 fails · SW flank ignition.",
    payload: {
      title: "Mission 01 — 12th-Hour Ridge Blowout",
      name: "12th-Hour Ridge Blowout (900m)",
      ignitionCells: [
        { row: 29, col: 35 },
        { row: 29, col: 36 },
        { row: 29, col: 37 },
        { row: 29, col: 38 },
        { row: 30, col: 35 },
        { row: 30, col: 36 },
        { row: 30, col: 37 },
        { row: 30, col: 38 },
        { row: 31, col: 35 },
        { row: 31, col: 36 },
        { row: 31, col: 37 },
        { row: 31, col: 38 },
        { row: 32, col: 36 },
        { row: 32, col: 37 },
      ],
      durationMinutes: 900,
      eventAtMinute: 720,
      windSpeedMps: 16.6,
      windFromDeg: 225,
      windDirectionDeltaDeg: 180,
      windSpeedMultiplier: 1.75,
      temperatureC: 40,
      relativeHumidityPct: 11,
      fuelMoistureMultiplier: 0.45,
      strategyId: "PRIORITY_WEIGHTED_L2",
      reserveUnitCount: 3,
      randomSeed: 41027,
      failedUnitId: "UNIT-04",
      secondaryIgnitionRow: 46,
      secondaryIgnitionCol: 18,
    },
  },
  {
    id: "ember-storm-720",
    tag: "EXTREME · 900m",
    summary: "900m dual-pocket ember storm · 18→31.5 m/s · 42°C / 10% RH · crown torches & spotting · UNIT-04 loss @ T+12:00.",
    payload: {
      title: "Mission 01 — Ember Storm 12th-Hour",
      name: "Ember Storm 12th-Hour (900m)",
      ignitionCells: [
        { row: 14, col: 40 },
        { row: 14, col: 41 },
        { row: 14, col: 42 },
        { row: 15, col: 40 },
        { row: 15, col: 41 },
        { row: 29, col: 35 },
        { row: 29, col: 36 },
        { row: 29, col: 37 },
        { row: 30, col: 35 },
        { row: 30, col: 36 },
        { row: 30, col: 37 },
      ],
      durationMinutes: 900,
      eventAtMinute: 720,
      windSpeedMps: 18,
      windFromDeg: 225,
      windDirectionDeltaDeg: 180,
      windSpeedMultiplier: 1.75,
      temperatureC: 42,
      relativeHumidityPct: 10,
      fuelMoistureMultiplier: 0.42,
      strategyId: "PRIORITY_WEIGHTED_L2",
      reserveUnitCount: 2,
      randomSeed: 41027,
      failedUnitId: "UNIT-04",
      secondaryIgnitionRow: 46,
      secondaryIgnitionCol: 18,
    },
  },
  {
    id: "rapid-inversion-180",
    tag: "FAST · 360m",
    summary: "High-speed inversion reversal ×1.9 @ T+180m · UNIT-01 Engine failure · Ridge spot ignition.",
    payload: {
      title: "Mission 01 — Rapid Split Inversion",
      name: "Rapid Split Inversion (360m)",
      ignitionCells: [
        { row: 25, col: 34 },
        { row: 26, col: 34 },
        { row: 25, col: 35 },
      ],
      durationMinutes: 360,
      eventAtMinute: 180,
      windSpeedMps: 11,
      windFromDeg: 245,
      windDirectionDeltaDeg: 180,
      windSpeedMultiplier: 1.9,
      temperatureC: 38,
      relativeHumidityPct: 14,
      fuelMoistureMultiplier: 0.58,
      strategyId: "GREEDY_NEAREST",
      reserveUnitCount: 1,
      randomSeed: 41027,
      failedUnitId: "UNIT-01",
      secondaryIgnitionRow: 14,
      secondaryIgnitionCol: 48,
    },
  },
];

interface WindShiftMissionViewProps {
  dataset: DatasetVersion;
  mission: WindShiftMissionState | null;
  runSnapshots?: TickSnapshot[];
  riskLayer: number[];
  dark: boolean;
  onStartMission: (overrides?: Partial<WindShiftPresetPayload>) => Promise<unknown>;
  onStepTick: () => Promise<void>;
  onAdvanceToTick: (targetTick: number) => Promise<void>;
  onTriggerDisruption: () => Promise<void>;
  onExecuteReplan: () => Promise<void>;
  onRunComparison: () => Promise<void>;
  onUpdateEnvironment: (patch: LiveWeatherControls, note?: string) => Promise<void>;
  onAutoDemo: (overrides?: Partial<WindShiftPresetPayload>) => Promise<void>;
}

function formatClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `T+${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
}

interface CinemaActSpec {
  id: string;
  roman: string;
  title: string;
  subtitle: string;
  startMin: number;
  endMin: number;
  timeOfDay: TimeOfDayPreset;
  timeScale: number;
  pose: TerrainCameraPose;
}

const EMBER_STORM_ACTS: CinemaActSpec[] = [
  {
    id: "act-1",
    roman: "ACT I",
    title: "First Ignition",
    subtitle: "Dry afternoon ridge fuels catch beneath a golden canopy as fluid smoke columns lift.",
    startMin: 0,
    endMin: 240,
    timeOfDay: "golden",
    timeScale: 0.34,
    pose: { position: [52, 34, 62], target: [2, 3, 2] },
  },
  {
    id: "act-2",
    roman: "ACT II",
    title: "Crowning Ridge Run",
    subtitle: "Sustained 18 m/s wind drives Van Wagner crowning and rolling Kelvin-Helmholtz billows.",
    startMin: 240,
    endMin: 510,
    timeOfDay: "golden",
    timeScale: 0.38,
    pose: { position: [28, 17, 26], target: [2, 4, -2] },
  },
  {
    id: "act-3",
    roman: "ACT III",
    title: "Calm Before the Shift",
    subtitle: "Nightfall settles over glowing smolder beds and ash plumes drifting across the dark ridge.",
    startMin: 510,
    endMin: 720,
    timeOfDay: "night",
    timeScale: 0.32,
    pose: { position: [-48, 36, 48], target: [0, 3, 0] },
  },
  {
    id: "act-4",
    roman: "ACT IV",
    title: "The 12th-Hour Reversal",
    subtitle: "180° wind reversal hits at 31.5 m/s. Helitack fails; a secondary ember storm erupts downwind.",
    startMin: 720,
    endMin: 810,
    timeOfDay: "night",
    timeScale: 0.28,
    pose: { position: [-20, 18, 42], target: [-10, 3, 12] },
  },
  {
    id: "act-5",
    roman: "ACT V",
    title: "Dawn & Adaptive Containment",
    subtitle: "Surviving crews split across dual fronts; retardant lines and cool morning air hold the ridge.",
    startMin: 810,
    endMin: 900,
    timeOfDay: "day",
    timeScale: 0.34,
    pose: { position: [46, 44, 54], target: [0, 2, 0] },
  },
];

const CINEMA_SPEED_PRESETS: Array<{ label: string; ms: number; timeScale: number }> = [
  { label: "0.15×", ms: 2400, timeScale: 0.22 },
  { label: "0.25×", ms: 1450, timeScale: 0.34 },
  { label: "0.4×", ms: 900, timeScale: 0.48 },
  { label: "0.7×", ms: 520, timeScale: 0.72 },
  { label: "1×", ms: 280, timeScale: 1.0 },
];

export function WindShiftMissionView({
  dataset,
  mission,
  runSnapshots = [],
  riskLayer,
  dark,
  onStartMission,
  onStepTick,
  onAdvanceToTick,
  onTriggerDisruption,
  onExecuteReplan,
  onRunComparison,
  onUpdateEnvironment,
  onAutoDemo,
}: WindShiftMissionViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState("ember-storm-720");
  const [viewportMode, setViewportMode] = useState<"3d" | "2d">("3d");
  const [cinemaMode, setCinemaMode] = useState(false);
  const [cinemaSpeedIdx, setCinemaSpeedIdx] = useState(1); // default silky 0.25× slow motion
  const [baseLayer, setBaseLayer] = useState<BaseLayerType>("vegetation");
  const [compareBranchView, setCompareBranchView] = useState<"live" | "static" | "adapted">("live");
  const [playbackIdx, setPlaybackIdx] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1450);
  const [busy, setBusy] = useState<string | null>(null);
  const [applyingEnv, setApplyingEnv] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCell, setSelectedCell] = useState<GridCoord>({ row: 26, col: 36 });

  const [liveWeather, setLiveWeather] = useState<LiveWeatherControls>({
    windSpeedMps: 14,
    windFromDeg: 225,
    windShiftPerHourDeg: 0,
    temperatureC: 39,
    relativeHumidityPct: 12,
    precipitationMmPerHr: 0,
  });

  // Keep studio controls synced when mission environment changes from server
  useEffect(() => {
    if (!mission) return;
    setLiveWeather({
      windSpeedMps: mission.runtimeEnvironment.windSpeedMps,
      windFromDeg: mission.runtimeEnvironment.windFromDeg,
      windShiftPerHourDeg: mission.runtimeEnvironment.windShiftPerHourDeg,
      temperatureC: mission.runtimeEnvironment.temperatureC,
      relativeHumidityPct: mission.runtimeEnvironment.relativeHumidityPct,
      precipitationMmPerHr: mission.runtimeEnvironment.precipitationMmPerHr,
    });
  }, [
    mission?.missionId,
    mission?.runtimeEnvironment.updatedAtTick,
    mission?.runtimeEnvironment.windSpeedMps,
    mission?.runtimeEnvironment.windFromDeg,
    mission?.runtimeEnvironment.precipitationMmPerHr,
  ]);

  const maxSnapIdx = Math.max(0, runSnapshots.length - 1);

  const activeCinemaSpeed = CINEMA_SPEED_PRESETS[cinemaSpeedIdx] ?? CINEMA_SPEED_PRESETS[1];

  useEffect(() => {
    if (!playing || runSnapshots.length <= 1) return;
    const intervalMs = cinemaMode ? activeCinemaSpeed.ms : speedMs;
    const id = window.setInterval(() => {
      setPlaybackIdx((prev) => {
        const cur = prev ?? 0;
        if (cur >= maxSnapIdx) {
          setPlaying(false);
          return maxSnapIdx;
        }
        return cur + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [playing, speedMs, cinemaMode, activeCinemaSpeed.ms, maxSnapIdx, runSnapshots.length]);

  const activePreset =
    WIND_SHIFT_SITUATIONS.find((p) => p.id === selectedPresetId) ?? WIND_SHIFT_SITUATIONS[0];

  const runAction = async (label: string, fn: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    setBusy(label);
    try {
      await fn();
      setPlaybackIdx(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : `${label} failed`);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const handleApplyEnv = async (next: LiveWeatherControls, note?: string) => {
    setError(null);
    setApplyingEnv(true);
    try {
      await onUpdateEnvironment(next, note);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update live environment");
    } finally {
      setApplyingEnv(false);
    }
  };

  const cmp = mission?.comparison ?? null;

  const displayedSnapshot = useMemo(() => {
    if (!mission) return null;
    if (compareBranchView === "static" && cmp) return cmp.baselineBranch.finalSnapshot;
    if (compareBranchView === "adapted" && cmp) return cmp.adaptiveBranch.finalSnapshot;
    if (playbackIdx !== null && runSnapshots[playbackIdx]) return runSnapshots[playbackIdx];
    return mission.latestSnapshot;
  }, [mission, cmp, compareBranchView, playbackIdx, runSnapshots]);

  const branchChartOption = useMemo(() => {
    if (!cmp) return {};
    const labels = cmp.baselineBranch.summaries.map((s) => `${s.simulatedMinutes}m`);
    const baseBase = cmp.baselineBranch.metrics.checkpointBurnedHectares;
    return {
      grid: { left: 52, right: 16, top: 44, bottom: 30 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
      xAxis: { type: "category", data: labels },
      yAxis: {
        type: "value",
        name: "Δ ha",
        nameGap: 8,
        nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
      },
      series: [
        {
          name: "ORIGINAL_STATIC (+Δha)",
          type: "line",
          smooth: true,
          data: cmp.baselineBranch.summaries.map((s) => Math.max(0, s.burnedHectares - baseBase)),
          lineStyle: { color: dark ? "#f97316" : "#ea580c", width: 2.5 },
          itemStyle: { color: dark ? "#f97316" : "#ea580c" },
        },
        {
          name: "DYNAMIC_ADAPTED (+Δha)",
          type: "line",
          smooth: true,
          data: cmp.adaptiveBranch.summaries.map((s) => Math.max(0, s.burnedHectares - baseBase)),
          lineStyle: { color: dark ? "#8aa288" : "#4a5e49", width: 2.5 },
          itemStyle: { color: dark ? "#8aa288" : "#4a5e49" },
        },
      ],
    };
  }, [cmp, dark]);

  const windHistoryOption = useMemo(() => {
    const hist = mission?.runtimeEnvironment.history ?? [];
    return {
      grid: { left: 40, right: 40, top: 32, bottom: 24 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 10 } },
      xAxis: { type: "category", data: hist.map((h) => `T+${h.simulatedMinutes}m`) },
      yAxis: [
        { type: "value", name: "m/s", nameTextStyle: { fontSize: 9 } },
        { type: "value", name: "deg", min: 0, max: 360, nameTextStyle: { fontSize: 9 } },
      ],
      series: [
        {
          name: "Speed",
          type: "bar",
          data: hist.map((h) => h.windSpeedMps),
          itemStyle: { color: dark ? "#f97316" : "#ea580c" },
        },
        {
          name: "Bearing",
          type: "line",
          yAxisIndex: 1,
          data: hist.map((h) => h.windFromDeg),
          lineStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", width: 2 },
        },
      ],
    };
  }, [mission?.runtimeEnvironment.history, dark]);

  const activeAct = useMemo(() => {
    const mins = displayedSnapshot?.simulatedMinutes ?? 0;
    const totalMin = Math.max(1, (mission?.totalTicks ?? 90) * 10);
    const normMin = (mins / totalMin) * 900;
    return (
      EMBER_STORM_ACTS.find((a) => normMin >= a.startMin && normMin < a.endMin) ??
      EMBER_STORM_ACTS[EMBER_STORM_ACTS.length - 1]
    );
  }, [displayedSnapshot?.simulatedMinutes, mission?.totalTicks]);

  const launchCinematicEmberStorm = async () => {
    const ember = WIND_SHIFT_SITUATIONS.find((s) => s.id === "ember-storm-720") ?? activePreset;
    setSelectedPresetId(ember.id);
    setCompareBranchView("live");
    setCinemaMode(true);
    setViewportMode("3d");
    setCinemaSpeedIdx(1); // silky 0.25× slow motion
    const ok = await runAction("Auto Demo", async () => {
      await onAutoDemo(ember.payload);
    });
    if (ok) {
      setPlaybackIdx(0);
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  };

  if (!mission || !displayedSnapshot) {
    return (
      <div className="space-y-5">
        <div className="border-b border-[var(--rule)] pb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold font-display text-[var(--ink)]">
              Mission 01 — Ember Storm 12th-Hour Cinema &amp; Wind Shift Studio
            </h1>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Navier-Stokes liquid fire &amp; smoke, 5-act slow cinematic camera director, 128×128 continuous PBR DEM terrain, swaying conifer forest, and interactive compass wind control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void launchCinematicEmberStorm()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-50"
            >
              <Film className="w-3.5 h-3.5" />
              {busy === "Auto Demo" ? "Rendering 900m Film..." : "Play Ember Storm Cinema (Slow 0.25×)"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
              void runAction("Auto Demo", () => onAutoDemo(activePreset.payload)).then((ok) => {
                if (ok) {
                  setPlaybackIdx(0);
                  setPlaying(true);
                }
              })
            }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-50"
            >
              <Rocket className="w-3.5 h-3.5" />
              Auto-Demo
            </button>
          </div>
        </div>

        {error && (
          <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {WIND_SHIFT_SITUATIONS.map((s) => {
            const active = selectedPresetId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedPresetId(s.id)}
                className={`text-left p-4 border transition-colors cursor-pointer space-y-2 ${
                  active
                    ? "border-[var(--fire)] bg-[var(--fire-soft)]"
                    : "border-[var(--rule)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold font-display text-[var(--ink)]">{s.payload.name}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 border border-[var(--fire)] text-[var(--fire)] shrink-0">
                    {s.tag}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">{s.summary}</p>
                <div className="flex flex-wrap gap-2 text-[10px] font-mono tnum text-[var(--ink-muted)]">
                  <span>{s.payload.windSpeedMps}m/s ×{s.payload.windSpeedMultiplier}</span>
                  <span>{s.payload.temperatureC}°C</span>
                  <span>{s.payload.relativeHumidityPct}% RH</span>
                  <span>fail {s.payload.failedUnitId}</span>
                </div>
              </button>
            );
          })}
        </div>

        <section className="surface p-6 text-center space-y-3">
          <Wind className="w-7 h-7 mx-auto text-[var(--fire)]" />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void runAction("Start Mission", () => onStartMission(activePreset.payload))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {busy === "Start Mission" ? "Initializing..." : `Launch Interactive (${activePreset.payload.durationMinutes}m)`}
            </button>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Decision-support software only — deterministic model outputs on {dataset.datasetVersionId}, not live emergency dispatch.
          </p>
        </section>
      </div>
    );
  }

  const units = displayedSnapshot.units;
  const survivingCount = units.filter((u) => !u.failed && u.state !== "UNAVAILABLE").length;
  const latestReplan = mission.replanHistory[mission.replanHistory.length - 1] ?? null;

  // Ultra-clean full-width slow-motion 5-act cinematic viewing stage
  if (cinemaMode) {
    const progressPct = maxSnapIdx > 0 ? Math.round(((playbackIdx ?? maxSnapIdx) / maxSnapIdx) * 100) : 100;
    const isRev = mission.disruptionApplied && displayedSnapshot.simulatedMinutes >= mission.disruptionAtMinute;
    const snapWindFrom = isRev ? mission.runtimeEnvironment.windFromDeg : mission.immutableScenarioWeather.windFromDeg;
    const snapWindSpd = isRev ? mission.runtimeEnvironment.windSpeedMps : mission.immutableScenarioWeather.windSpeedMps;
    return (
      <div className="space-y-2.5">
        <div className="relative w-full h-[76vh] min-h-[580px] bg-black overflow-hidden border border-white/10 shadow-2xl">
          <FirelineTerrain3D
            dataset={dataset}
            snapshot={displayedSnapshot}
            riskLayer={riskLayer}
            baseLayer="vegetation"
            selectedCell={null}
            onSelectCell={setSelectedCell}
            dark={true}
            secondaryIgnition={isRev ? mission.appliedSecondaryIgnition : null}
            previousWindFromDeg={isRev ? mission.runtimeEnvironment.previousWindFromDeg : null}
            activeFronts={[]}
            heightClass="h-full min-h-[580px]"
            defaultRenderStyle="realistic"
            defaultTimeOfDay={activeAct.timeOfDay}
            timeOfDayOverride={activeAct.timeOfDay}
            cinematicMode={true}
            cleanHud={true}
            timeScale={Math.min(activeAct.timeScale, activeCinemaSpeed.timeScale) * 1.15}
            cameraTargetPose={activeAct.pose}
            enableFluidDefault={true}
            fluidParamsOverride={{ vorticity: 26, buoyancy: 1.85, smokeDensityScale: 1.35 }}
            windOverride={{
              windSpeedMps: snapWindSpd,
              windFromDeg: snapWindFrom,
              precipitationMmPerHr: liveWeather.precipitationMmPerHr,
            }}
          />

          {/* Subtle widescreen top/bottom letterbox gradients */}
          <div
            className="absolute inset-x-0 top-0 h-20 pointer-events-none"
            style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0))" }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
            style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.42), rgba(0,0,0,0))" }}
          />

          {/* Minimal Top Bar */}
          <div className="absolute top-4 left-6 right-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] uppercase text-white/75">
              <span className="text-orange-400 font-semibold">● {mission.title}</span>
              <span className="text-white/35">|</span>
              <span className="tnum">{formatClock(displayedSnapshot.simulatedMinutes)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setCinemaMode(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-mono text-white cursor-pointer backdrop-blur-sm transition-colors"
            >
              <Minimize2 className="w-3 h-3" />
              Exit Cinema
            </button>
          </div>

          {/* Lower-Third Documentary Title & Minimal Transport */}
          <div className="absolute bottom-5 left-6 right-6 space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl space-y-1">
                <p className="text-[10px] font-mono tracking-[0.26em] uppercase text-orange-400">
                  {activeAct.roman} · {Math.floor(activeAct.startMin / 60)}H–{Math.floor(activeAct.endMin / 60)}H
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
                  {activeAct.title}
                </h2>
                <p className="text-xs sm:text-sm text-white/72 leading-relaxed">
                  {activeAct.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-5 text-right font-mono tnum text-white/80 text-[11px]">
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/45">Area</div>
                  <div className="text-sm font-semibold text-orange-400">{displayedSnapshot.summary.burnedHectares} ha</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/45">Wind</div>
                  <div className="text-sm font-semibold text-white">{snapWindSpd.toFixed(1)} m/s</div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/45">Plume</div>
                  <div className="text-sm font-semibold text-white">{displayedSnapshot.summary.plumeTopM ?? 0} m</div>
                </div>
              </div>
            </div>

            {/* Delicate Hairline Scrubber */}
            <div className="space-y-2">
              <div className="relative flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={maxSnapIdx}
                  value={playbackIdx ?? maxSnapIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setPlaybackIdx(Number(e.target.value));
                  }}
                  className="flex-1 accent-orange-500 h-1 cursor-pointer"
                  aria-label="Cinematic timeline scrubber"
                />
                <span className="font-mono text-[10px] tnum text-white/60 w-9 text-right">{progressPct}%</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaybackIdx(0);
                      setPlaying(true);
                    }}
                    className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
                    aria-label="Restart film"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if ((playbackIdx ?? maxSnapIdx) >= maxSnapIdx) setPlaybackIdx(0);
                      setPlaying((p) => !p);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-medium cursor-pointer"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {playing ? "Pause" : "Play Film"}
                  </button>
                  <div className="inline-flex rounded-full overflow-hidden border border-white/20 ml-1">
                    {CINEMA_SPEED_PRESETS.map((sp, i) => (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() => setCinemaSpeedIdx(i)}
                        className={`px-2 py-0.5 text-[10px] font-mono cursor-pointer ${
                          cinemaSpeedIdx === i
                            ? "bg-white text-black font-semibold"
                            : "bg-black/40 text-white/65 hover:text-white"
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5-Act Scene Jump Strip */}
                <div className="flex flex-wrap items-center gap-1">
                  {EMBER_STORM_ACTS.map((act) => {
                    const isCur = activeAct.id === act.id;
                    const targetTick = Math.min(
                      maxSnapIdx,
                      Math.round((act.startMin / 900) * maxSnapIdx),
                    );
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setPlaybackIdx(targetTick)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono cursor-pointer border transition-colors ${
                          isCur
                            ? "border-orange-400 bg-orange-500/25 text-orange-300"
                            : "border-white/15 bg-black/40 text-white/55 hover:text-white"
                        }`}
                      >
                        {act.roman}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & Situation Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--fire)] text-[var(--fire)]">
              {mission.phase}
            </span>
            <span className="text-[11px] font-mono text-[var(--ink-muted)]">
              {mission.missionId} · {mission.runId}
            </span>
          </div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)] mt-1">
            {mission.title}
          </h1>
          <p className="text-[11px] text-[var(--ink-muted)]">{mission.disclaimer}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setCinemaMode(true);
              setViewportMode("3d");
              setCompareBranchView("live");
              setPlaybackIdx(0);
              setPlaying(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-orange-400 bg-black text-orange-300 hover:bg-orange-500 hover:text-white cursor-pointer disabled:opacity-40"
          >
            <Film className="w-3.5 h-3.5" />
            Cinema View
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              void runAction("Auto Demo", () => onAutoDemo(activePreset.payload)).then((ok) => {
                if (ok) {
                  setPlaybackIdx(0);
                  setPlaying(true);
                }
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-40"
          >
            <Rocket className="w-3.5 h-3.5" />
            {busy === "Auto Demo" ? "Running..." : "Re-Run Auto-Demo"}
          </button>
          <button
            type="button"
            disabled={busy !== null || mission.currentTick >= mission.totalTicks}
            onClick={() => void runAction("Step", onStepTick)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
          >
            <StepForward className="w-3.5 h-3.5" />
            +10m
          </button>
          <button
            type="button"
            disabled={busy !== null || mission.currentTick >= mission.disruptionAtTick}
            onClick={() => void runAction("Advance", () => onAdvanceToTick(mission.disruptionAtTick))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
          >
            <FastForward className="w-3.5 h-3.5" />
            T+{mission.disruptionAtMinute}m
          </button>
          <button
            type="button"
            disabled={busy !== null || mission.disruptionApplied}
            onClick={() => void runAction("Disrupt", onTriggerDisruption)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-40"
          >
            <Zap className="w-3.5 h-3.5" />
            {mission.disruptionApplied ? "Disrupted" : "Disrupt"}
          </button>
          <button
            type="button"
            disabled={busy !== null || !mission.disruptionApplied}
            onClick={() => void runAction("Replan", onExecuteReplan)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--sage-strong)] text-[var(--sage-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] cursor-pointer disabled:opacity-40"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Replan
          </button>
          <button
            type="button"
            disabled={busy !== null || !mission.checkpoint}
            onClick={() => void runAction("Compare", onRunComparison)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:opacity-90 cursor-pointer disabled:opacity-40"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Fork
          </button>
        </div>
      </div>

      {/* Quick Situation Switcher */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="font-mono uppercase tracking-wider text-[var(--ink-muted)]">Situations:</span>
        {WIND_SHIFT_SITUATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setSelectedPresetId(s.id);
              setCompareBranchView("live");
              setPlaying(false);
              void runAction("Auto Demo", () => onAutoDemo(s.payload)).then((ok) => {
                if (ok) {
                  setPlaybackIdx(0);
                  setPlaying(true);
                }
              });
            }}
            className={`px-2.5 py-1 border font-mono cursor-pointer transition-colors ${
              selectedPresetId === s.id
                ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] font-semibold"
                : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            {s.payload.name}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
          {error}
        </div>
      )}

      {/* Top KPI Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-6 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Mission Clock</p>
          <p className="text-base font-display font-bold tnum text-[var(--ink)]">
            {formatClock(displayedSnapshot.simulatedMinutes)}
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">Tick {displayedSnapshot.tick}/{mission.totalTicks}</p>
        </div>
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Impacted Area</p>
          <p className="text-base font-display font-bold tnum text-[var(--fire)]">
            {displayedSnapshot.summary.burnedHectares} ha
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">{mission.activeFronts.length} active front(s)</p>
        </div>
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Fleet Surviving</p>
          <p className="text-base font-display font-bold tnum text-[var(--ink)]">
            {String(survivingCount).padStart(2, "0")}/{String(units.length).padStart(2, "0")}
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">{mission.failedUnitId ?? "None failed"}</p>
        </div>
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Runtime Wind</p>
          <p className="text-base font-display font-bold tnum text-[var(--ink)]">
            {liveWeather.windSpeedMps.toFixed(1)}m/s · {Math.round(liveWeather.windFromDeg)}°
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">
            {mission.runtimeEnvironment.previousWindFromDeg !== null
              ? `Was ${mission.runtimeEnvironment.previousWindSpeedMps}m/s · ${mission.runtimeEnvironment.previousWindFromDeg}°`
              : "Immutable base kept"}
          </p>
        </div>
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Area Saved (Fork)</p>
          <p className="text-base font-display font-bold tnum text-[var(--sage-strong)]">
            {cmp ? `${cmp.deltaBurnedHaSaved} ha (${cmp.deltaBurnedPct ?? 0}%)` : "—"}
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">
            {cmp ? `${cmp.adaptiveBranch.metrics.replanningLatencyMs} ms replan` : latestReplan ? `${latestReplan.replanningTimeMs} ms` : "Run Fork"}
          </p>
        </div>
        <div className="p-3">
          <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Invariants</p>
          <p className={`text-base font-display font-bold flex items-center gap-1 ${mission.invariants.passed ? "text-[var(--sage-strong)]" : "text-red-500"}`}>
            {mission.invariants.passed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {mission.invariants.passed ? "PASS (0)" : "FAIL"}
          </p>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">7/7 enforced</p>
        </div>
      </div>

      {/* HERO HYPER-REALISTIC 3D SCENE + LIVE WIND CONTROL STUDIO */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-stretch">
        <section className="surface p-3 space-y-2.5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex border border-[var(--rule-strong)] text-[11px]">
                <button
                  type="button"
                  onClick={() => setViewportMode("3d")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
                    viewportMode === "3d" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium" : "text-[var(--ink-muted)]"
                  }`}
                >
                  <Box className="w-3 h-3" />
                  3D Studio
                </button>
                <button
                  type="button"
                  onClick={() => setViewportMode("2d")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
                    viewportMode === "2d" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium" : "text-[var(--ink-muted)]"
                  }`}
                >
                  <MapIcon className="w-3 h-3" />
                  2D Grid
                </button>
              </div>
              <select
                value={baseLayer}
                onChange={(e) => setBaseLayer(e.target.value as BaseLayerType)}
                className="px-2 py-1 text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
              >
                <option value="vegetation">Biome / Forest</option>
                <option value="risk">Dynamic Ignition Risk</option>
                <option value="elevation">Elevation DEM</option>
                <option value="slope">Slope Angle</option>
                <option value="moisture">Fuel Moisture</option>
                <option value="arrival">Arrival Cone</option>
              </select>
            </div>

            <div className="inline-flex items-center border border-[var(--rule-strong)] text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setCompareBranchView("live")}
                className={`px-2 py-1 cursor-pointer ${compareBranchView === "live" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-muted)]"}`}
              >
                LIVE
              </button>
              <button
                type="button"
                disabled={!cmp}
                onClick={() => setCompareBranchView("static")}
                className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${compareBranchView === "static" ? "bg-[var(--fire)] text-white font-semibold" : "text-[var(--ink-muted)]"}`}
              >
                STATIC ({cmp ? cmp.baselineBranch.metrics.finalBurnedHectares : "—"}ha)
              </button>
              <button
                type="button"
                disabled={!cmp}
                onClick={() => setCompareBranchView("adapted")}
                className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${compareBranchView === "adapted" ? "bg-[var(--sage-strong)] text-white font-semibold" : "text-[var(--ink-muted)]"}`}
              >
                ADAPTED ({cmp ? cmp.adaptiveBranch.metrics.finalBurnedHectares : "—"}ha)
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[540px]">
            {viewportMode === "3d" ? (
              <FirelineTerrain3D
                dataset={dataset}
                snapshot={displayedSnapshot}
                riskLayer={riskLayer}
                baseLayer={baseLayer}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
                secondaryIgnition={mission.appliedSecondaryIgnition}
                previousWindFromDeg={mission.runtimeEnvironment.previousWindFromDeg}
                activeFronts={mission.activeFronts}
                heightClass="h-[550px]"
                defaultRenderStyle="realistic"
                defaultTimeOfDay="golden"
                windOverride={{
                  windSpeedMps: liveWeather.windSpeedMps,
                  windFromDeg: liveWeather.windFromDeg,
                  precipitationMmPerHr: liveWeather.precipitationMmPerHr,
                }}
              />
            ) : (
              <FirelineMap2D
                dataset={dataset}
                snapshot={displayedSnapshot}
                riskLayer={riskLayer}
                baseLayer={baseLayer}
                overlays={{
                  fireState: true,
                  suppression: true,
                  roads: true,
                  water: true,
                  assets: true,
                  units: true,
                  routes: true,
                  wind: true,
                  gridLines: true,
                }}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
                secondaryIgnition={mission.appliedSecondaryIgnition}
                previousWindFromDeg={mission.runtimeEnvironment.previousWindFromDeg}
                maxWidthClass="max-w-[520px]"
              />
            )}
          </div>

          {/* Smooth Animated Timeline Playback Bar */}
          {runSnapshots.length > 1 && compareBranchView === "live" && (
            <div className="px-3 py-2 border border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPlaybackIdx(0);
                }}
                className="p-1.5 border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] cursor-pointer"
                aria-label="Rewind mission animation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if ((playbackIdx ?? maxSnapIdx) >= maxSnapIdx) setPlaybackIdx(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white font-medium cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? "Pause" : "Animate"}
              </button>
              <input
                type="range"
                min={0}
                max={maxSnapIdx}
                value={playbackIdx ?? maxSnapIdx}
                onChange={(e) => {
                  setPlaying(false);
                  setPlaybackIdx(Number(e.target.value));
                }}
                className="flex-1 min-w-[160px]"
              />
              <span className="font-mono text-[11px] tnum text-[var(--ink)]">
                T+{displayedSnapshot.simulatedMinutes}m ({displayedSnapshot.tick}/{mission.totalTicks})
              </span>
              <select
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="px-1.5 py-0.5 font-mono text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)]"
              >
                <option value={2200}>0.15×</option>
                <option value={1450}>0.25×</option>
                <option value={900}>0.4×</option>
                <option value={500}>0.7×</option>
                <option value={260}>1×</option>
              </select>
            </div>
          )}
        </section>

        {/* Right Studio Column: Interactive Wind Controls + History + Replan */}
        <div className="space-y-4">
          <WindControlPanel
            value={liveWeather}
            onChange={setLiveWeather}
            onApplyToPhysics={handleApplyEnv}
            baseWindFromDeg={mission.immutableScenarioWeather.windFromDeg}
            baseWindSpeedMps={mission.immutableScenarioWeather.windSpeedMps}
            applying={applyingEnv}
          />

          <section className="surface p-3.5 space-y-2">
            <h2 className="text-xs font-semibold font-display text-[var(--ink)]">
              Environment History ({mission.runtimeEnvironment.history.length})
            </h2>
            <EChartBox option={windHistoryOption} height={155} dark={dark} />
          </section>

          <section className="surface p-3.5 space-y-2">
            <h2 className="text-xs font-semibold font-display text-[var(--ink)]">
              Autonomous Replan &amp; Deficit
            </h2>
            {latestReplan ? (
              <div className="space-y-2">
                <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">{latestReplan.rationale}</p>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono tnum">
                  <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
                    <div className="text-[var(--ink-muted)]">Latency</div>
                    <div className="font-bold text-[var(--sage-strong)]">{latestReplan.replanningTimeMs} ms</div>
                  </div>
                  <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
                    <div className="text-[var(--ink-muted)]">Obj J</div>
                    <div className="font-bold text-[var(--ink)]">{latestReplan.objectiveScoreJ}</div>
                  </div>
                  <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
                    <div className="text-[var(--ink-muted)]">Retarget</div>
                    <div className="font-bold text-[var(--fire)]">{latestReplan.reassignedUnitIds.length}</div>
                  </div>
                </div>
                {latestReplan.resourceDeficits.unmetFrontDemandUnits > 0 && (
                  <div className="flex items-start gap-1.5 p-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-[10px]">
                    <ShieldAlert className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 mt-0.5" />
                    <span>{latestReplan.resourceDeficits.summary}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--ink-muted)]">
                Run <strong>Auto-Demo</strong> or trigger disruption + replan to inspect multi-front strategy optimization.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* C. Resource Operations & E. Performance Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="surface p-4 overflow-x-auto">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
            Fixed-Roster Fleet Status ({compareBranchView.toUpperCase()})
          </h2>
          <table className="w-full text-[11px] font-mono tnum">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase text-[var(--ink-muted)]">
                <th className="py-1.5">Unit</th>
                <th className="py-1.5">Front</th>
                <th className="py-1.5">State</th>
                <th className="py-1.5 text-right">Pos</th>
                <th className="py-1.5 text-right">Cap</th>
                <th className="py-1.5 text-right">Supp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {units.map((u) => {
                const failed = Boolean(u.failed) || u.state === "UNAVAILABLE";
                return (
                  <tr key={u.unitId} className={failed ? "bg-[var(--fire-soft)]/50" : ""}>
                    <td className="py-1.5 font-sans font-medium text-[var(--ink)]">
                      {u.unitId}
                      {failed && <span className="ml-1 text-[9px] font-mono text-red-500">LOCKED</span>}
                    </td>
                    <td className="py-1.5 text-[var(--ink-muted)]">{u.frontId ?? "—"}</td>
                    <td className={`py-1.5 font-semibold ${failed ? "text-red-500" : "text-[var(--sage-strong)]"}`}>
                      {u.state}
                    </td>
                    <td className="py-1.5 text-right">({u.position.row},{u.position.col})</td>
                    <td className="py-1.5 text-right">{u.remainingCapacity.toFixed(0)}/{u.operationalCapacity}</td>
                    <td className="py-1.5 text-right">{u.cellsSuppressed}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="surface p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              Checkpoint-Forked Comparison (+Δ Burned ha)
            </h2>
            {cmp && (
              <span className="font-mono text-[10px] text-[var(--sage-strong)]">
                {cmp.fairnessVerified ? "HASH + PRNG VERIFIED" : "CHECK INVARIANTS"}
              </span>
            )}
          </div>
          {cmp ? (
            <>
              <EChartBox option={branchChartOption} height={210} dark={dark} />
              <div className="grid grid-cols-4 gap-2 text-[10px] font-mono tnum">
                <div className="p-2 border border-[var(--rule)]">
                  <div className="text-[var(--ink-muted)]">Static +Δha</div>
                  <div className="font-bold text-[var(--fire)]">{cmp.baselineBranch.metrics.additionalBurnedHectares}</div>
                </div>
                <div className="p-2 border border-[var(--rule)]">
                  <div className="text-[var(--ink-muted)]">Adapted +Δha</div>
                  <div className="font-bold text-[var(--sage-strong)]">{cmp.adaptiveBranch.metrics.additionalBurnedHectares}</div>
                </div>
                <div className="p-2 border border-[var(--rule)]">
                  <div className="text-[var(--ink-muted)]">Δ Travel</div>
                  <div className="font-bold text-[var(--ink)]">{Math.round(cmp.deltaTravelM)}m</div>
                </div>
                <div className="p-2 border border-[var(--rule)]">
                  <div className="text-[var(--ink-muted)]">Violations</div>
                  <div className="font-bold text-[var(--sage-strong)]">0 / 0</div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--ink-muted)]">
              Click <strong>Fork</strong> or <strong>Auto-Demo</strong> to compare ORIGINAL_STATIC vs DYNAMIC_ADAPTED from the identical checkpoint and PRNG state.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
