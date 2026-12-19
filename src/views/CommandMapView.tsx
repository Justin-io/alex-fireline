import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  CloudRain,
  Droplets,
  Flame,
  FlaskConical,
  Globe,
  Layers,
  Map as MapIcon,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipBack,
  SkipForward,
  Wind,
} from "lucide-react";
import {
  DatasetVersion,
  FUEL_MODELS,
  GridCoord,
  SimulationRun,
  TickSnapshot,
} from "../core/contracts";
import {
  FIRE_STATE_TO_CODE,
  SimulationStateInternal,
  buildSnapshot,
  computeDynamicRiskLayer,
  initSimulationState,
  stepSimulationTick,
} from "../core/physics";
import { CROWN_STATE } from "../core/firePhysicsAdvanced";
import {
  DEFAULT_FLUID_PARAMS,
  type FluidParams,
} from "../core/fluidSolver";
import type { AlexControlAction } from "../core/alexControl";
import { cellIndex, clamp, inBounds } from "../core/rng";
import { BaseLayerType, FirelineMap2D, OverlayFlags } from "../components/FirelineMap2D";
import {
  FirelineTerrain3D,
  type TerrainInteractionMode,
  type TerrainRemoteDirective,
} from "../components/FirelineTerrain3D";
import { RealGeoMap } from "../components/RealGeoMap";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { api, CellDetailPayload } from "../lib/api";

interface CommandMapViewProps {
  dataset: DatasetVersion;
  activeRun: SimulationRun;
  riskLayer: number[];
  dark: boolean;
  offlineMode?: boolean;
  onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
  secondaryIgnition?: GridCoord | null;
  previousWindFromDeg?: number | null;
  alexControlBatch?: { seq: number; actions: AlexControlAction[] } | null;
}

const STATE_LABELS = ["UNBURNED", "IGNITED", "BURNING", "BURNED", "NON_BURNABLE"];
const CROWN_LABELS = ["NONE", "SURFACE", "TORCHING", "ACTIVE CROWN"];

export function CommandMapView({
  dataset,
  activeRun,
  riskLayer,
  dark,
  offlineMode = false,
  onIngestRealLocation,
  secondaryIgnition = null,
  previousWindFromDeg = null,
  alexControlBatch = null,
}: CommandMapViewProps) {
  const [simMode, setSimMode] = useState<"replay" | "live">("replay");
  const [viewMode, setViewMode] = useState<"real" | "2d" | "3d">("real");
  const [tickIndex, setTickIndex] = useState(Math.max(0, activeRun.snapshots.length - 1));
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(550);
  const [baseLayer, setBaseLayer] = useState<BaseLayerType>("vegetation");
  const [overlays, setOverlays] = useState<OverlayFlags>({
    fireState: true,
    suppression: true,
    roads: true,
    water: true,
    assets: true,
    units: true,
    routes: true,
    wind: true,
    gridLines: true,
  });
  const [selectedCell, setSelectedCell] = useState<GridCoord>({ row: 34, col: 36 });
  const [cellDetail, setCellDetail] = useState<CellDetailPayload | null>(null);

  // Live Lab browser-side real-time physics engine state (zero backend mutation)
  const liveStateRef = useRef<SimulationStateInternal | null>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<TickSnapshot | null>(null);
  const [liveRunning, setLiveRunning] = useState(false);
  const [liveSpeedMs, setLiveSpeedMs] = useState(750);
  const [interactionMode, setInteractionMode] = useState<TerrainInteractionMode>("ignite");
  const [enableCrownFire, setEnableCrownFire] = useState(true);
  const [enableSpotting, setEnableSpotting] = useState(true);
  const [enableDynamicMoisture, setEnableDynamicMoisture] = useState(true);
  const [enableFluid, setEnableFluid] = useState(true);
  const [fluidParams, setFluidParams] = useState<FluidParams>({ ...DEFAULT_FLUID_PARAMS });
  const [remoteDirective, setRemoteDirective] = useState<TerrainRemoteDirective | null>(null);
  const lastHandledSeqRef = useRef<number | null>(null);
  const [liveWeather, setLiveWeather] = useState({
    windSpeedMps: activeRun.scenario.weather.windSpeedMps,
    windFromDeg: activeRun.scenario.weather.windFromDeg,
    temperatureC: activeRun.scenario.weather.temperatureC,
    relativeHumidityPct: activeRun.scenario.weather.relativeHumidityPct,
    precipitationMmPerHr: activeRun.scenario.weather.precipitationMmPerHr,
  });

  const resetLiveLab = useCallback(() => {
    const internal = initSimulationState(dataset, activeRun.scenario, true);
    if (internal.runtimeEnvironment) {
      internal.runtimeEnvironment.windSpeedMps = activeRun.scenario.weather.windSpeedMps;
      internal.runtimeEnvironment.windFromDeg = activeRun.scenario.weather.windFromDeg;
      internal.runtimeEnvironment.temperatureC = activeRun.scenario.weather.temperatureC;
      internal.runtimeEnvironment.relativeHumidityPct = activeRun.scenario.weather.relativeHumidityPct;
      internal.runtimeEnvironment.precipitationMmPerHr = activeRun.scenario.weather.precipitationMmPerHr;
    }
    liveStateRef.current = internal;
    setLiveWeather({
      windSpeedMps: activeRun.scenario.weather.windSpeedMps,
      windFromDeg: activeRun.scenario.weather.windFromDeg,
      temperatureC: activeRun.scenario.weather.temperatureC,
      relativeHumidityPct: activeRun.scenario.weather.relativeHumidityPct,
      precipitationMmPerHr: activeRun.scenario.weather.precipitationMmPerHr,
    });
    setLiveRunning(false);
    setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
  }, [dataset, activeRun.scenario]);

  useEffect(() => {
    if (simMode === "live" && !liveStateRef.current) {
      resetLiveLab();
      if (viewMode === "real") setViewMode("3d");
    }
  }, [simMode, resetLiveLab, viewMode]);

  useEffect(() => {
    liveStateRef.current = null;
    setLiveSnapshot(null);
    setLiveRunning(false);
    setTickIndex(Math.max(0, activeRun.snapshots.length - 1));
    setPlaying(false);
  }, [activeRun.runId, activeRun.snapshots.length, dataset.datasetVersionId]);

  const applyLiveWeather = useCallback(
    (next: typeof liveWeather) => {
      setLiveWeather(next);
      const internal = liveStateRef.current;
      if (internal?.runtimeEnvironment) {
        internal.runtimeEnvironment.windSpeedMps = next.windSpeedMps;
        internal.runtimeEnvironment.windFromDeg = ((next.windFromDeg % 360) + 360) % 360;
        internal.runtimeEnvironment.temperatureC = next.temperatureC;
        internal.runtimeEnvironment.relativeHumidityPct = next.relativeHumidityPct;
        internal.runtimeEnvironment.precipitationMmPerHr = next.precipitationMmPerHr;
        internal.runtimeEnvironment.overrideActive = true;
        internal.runtimeEnvironment.updatedAtTick = internal.tick;
        internal.runtimeEnvironment.updatedAtMin = internal.simulatedMinutes;
        setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
      }
    },
    [dataset, activeRun.scenario],
  );

  const stepLiveOnce = useCallback(() => {
    const internal = liveStateRef.current;
    if (!internal) return;
    const snap = stepSimulationTick(dataset, activeRun.scenario, internal, {
      enableCrownFire,
      enableSpotting,
      enableDynamicMoisture,
    });
    setLiveSnapshot(snap);
  }, [dataset, activeRun.scenario, enableCrownFire, enableSpotting, enableDynamicMoisture]);

  useEffect(() => {
    if (simMode !== "live" || !liveRunning) return;
    const timer = window.setInterval(stepLiveOnce, liveSpeedMs);
    return () => clearInterval(timer);
  }, [simMode, liveRunning, liveSpeedMs, stepLiveOnce]);

  const handleInteractCell = useCallback(
    (coord: GridCoord, mode: TerrainInteractionMode) => {
      if (simMode !== "live" || mode === "inspect") return;
      const internal = liveStateRef.current;
      if (!internal) return;
      const radius = mode === "retardant" ? 2 : mode === "water" ? 2 : mode === "fireline" ? 1 : 0;
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const r = coord.row + dr;
          const c = coord.col + dc;
          if (!inBounds(r, c)) continue;
          if (Math.hypot(dr, dc) > radius + 0.25) continue;
          const idx = cellIndex(r, c);
          if (dataset.burnableMask[idx] !== 1) continue;
          if (mode === "ignite") {
            if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.UNBURNED) {
              internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
              internal.ignitionTimeMin[idx] = internal.simulatedMinutes;
              internal.intensities[idx] = Math.round(
                FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.045,
              );
              internal.crownState[idx] = CROWN_STATE.SURFACE;
              internal.smolderHeat[idx] = 1.0;
            }
          } else if (mode === "retardant") {
            internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + 0.85, 0, 1.0);
            internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.72, 0, 0.96);
          } else if (mode === "water") {
            internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.88, 0, 0.96);
            internal.fuelMoisture[idx] = clamp(internal.fuelMoisture[idx] + 0.25, 0.05, 0.98);
            if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[idx] === FIRE_STATE_TO_CODE.IGNITED) {
              internal.intensities[idx] *= 0.2;
              internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
              internal.intensities[idx] = 0;
              internal.crownState[idx] = CROWN_STATE.NONE;
              internal.smolderHeat[idx] = 0.2;
            }
          } else if (mode === "fireline") {
            internal.suppressionEffect[idx] = 0.95;
            internal.remainingFuel[idx] = Math.min(internal.remainingFuel[idx], 0.05);
          }
        }
      }
      setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
    },
    [simMode, dataset, activeRun.scenario],
  );

  // Execute ALEX full-control batches (weather, fluid CFD, brushes, playback, render/camera, layers)
  useEffect(() => {
    if (!alexControlBatch || lastHandledSeqRef.current === alexControlBatch.seq) return;
    lastHandledSeqRef.current = alexControlBatch.seq;

    const ensureLive = () => {
      if (!liveStateRef.current) {
        const internal = initSimulationState(dataset, activeRun.scenario, true);
        liveStateRef.current = internal;
        setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
      }
      setPlaying(false);
      setSimMode("live");
    };

    let renderPatch: Partial<TerrainRemoteDirective> = {};
    let hasRenderPatch = false;
    const mergeRender = (p: Partial<TerrainRemoteDirective>) => {
      hasRenderPatch = true;
      renderPatch = { ...renderPatch, ...p };
    };

    for (const act of alexControlBatch.actions) {
      switch (act.type) {
        case "set_view_mode":
          setViewMode(act.viewMode);
          break;
        case "enter_live_lab":
          ensureLive();
          if (act.viewMode) setViewMode(act.viewMode);
          if (act.autoPlay) setLiveRunning(true);
          break;
        case "exit_live_lab":
          setLiveRunning(false);
          setSimMode("replay");
          break;
        case "live_playback":
          if (act.speedMs) setLiveSpeedMs(act.speedMs);
          if (act.action === "play") {
            ensureLive();
            setLiveRunning(true);
          } else if (act.action === "pause") {
            setLiveRunning(false);
            setPlaying(false);
          } else if (act.action === "reset") {
            resetLiveLab();
          } else if (act.action === "step") {
            ensureLive();
            const internal = liveStateRef.current;
            if (internal) {
              const count = act.steps ?? 1;
              let lastSnap: TickSnapshot | null = null;
              for (let k = 0; k < count; k++) {
                lastSnap = stepSimulationTick(dataset, activeRun.scenario, internal, {
                  enableCrownFire,
                  enableSpotting,
                  enableDynamicMoisture,
                });
              }
              if (lastSnap) setLiveSnapshot(lastSnap);
            }
          }
          break;
        case "set_weather": {
          ensureLive();
          const next = { ...liveWeather };
          if (act.preset === "flip180") {
            next.windFromDeg = (next.windFromDeg + 180) % 360;
            next.windSpeedMps = Math.min(30, next.windSpeedMps * 1.35);
          } else if (act.preset === "foehn") {
            next.windSpeedMps = 21;
            next.temperatureC = 40;
            next.relativeHumidityPct = 12;
            next.precipitationMmPerHr = 0;
          } else if (act.preset === "monsoon") {
            next.windSpeedMps = 8;
            next.relativeHumidityPct = 82;
            next.precipitationMmPerHr = 18;
          } else if (act.preset === "calm") {
            next.windSpeedMps = 2.5;
            next.temperatureC = 22;
            next.relativeHumidityPct = 55;
            next.precipitationMmPerHr = 0;
          }
          if (act.windSpeedMps !== undefined) next.windSpeedMps = act.windSpeedMps;
          if (act.windFromDeg !== undefined) next.windFromDeg = act.windFromDeg;
          if (act.windDeltaDeg !== undefined) next.windFromDeg = ((next.windFromDeg + act.windDeltaDeg) % 360 + 360) % 360;
          if (act.temperatureC !== undefined) next.temperatureC = act.temperatureC;
          if (act.relativeHumidityPct !== undefined) next.relativeHumidityPct = act.relativeHumidityPct;
          if (act.precipitationMmPerHr !== undefined) next.precipitationMmPerHr = act.precipitationMmPerHr;
          applyLiveWeather(next);
          break;
        }
        case "set_physics_toggles":
          if (typeof act.enableCrownFire === "boolean") setEnableCrownFire(act.enableCrownFire);
          if (typeof act.enableSpotting === "boolean") setEnableSpotting(act.enableSpotting);
          if (typeof act.enableDynamicMoisture === "boolean") setEnableDynamicMoisture(act.enableDynamicMoisture);
          if (typeof act.enableFluid === "boolean") {
            setEnableFluid(act.enableFluid);
            mergeRender({ enableFluid: act.enableFluid });
          }
          break;
        case "set_fluid_params":
          if (typeof act.enableFluid === "boolean") {
            setEnableFluid(act.enableFluid);
            mergeRender({ enableFluid: act.enableFluid });
          }
          if (typeof act.showFluidSheets === "boolean") mergeRender({ showFluidSheets: act.showFluidSheets });
          if (act.resetFluid) mergeRender({ resetFluid: true });
          setFluidParams((prev) => ({
            ...prev,
            ...(act.vorticity !== undefined ? { vorticity: act.vorticity } : {}),
            ...(act.buoyancy !== undefined ? { buoyancy: act.buoyancy } : {}),
            ...(act.viscosity !== undefined ? { viscosity: act.viscosity } : {}),
            ...(act.smokeDensityScale !== undefined ? { smokeDensityScale: act.smokeDensityScale } : {}),
            ...(act.windCoupling !== undefined ? { windCoupling: act.windCoupling } : {}),
          }));
          mergeRender({
            fluidParams: {
              ...(act.vorticity !== undefined ? { vorticity: act.vorticity } : {}),
              ...(act.buoyancy !== undefined ? { buoyancy: act.buoyancy } : {}),
              ...(act.viscosity !== undefined ? { viscosity: act.viscosity } : {}),
              ...(act.smokeDensityScale !== undefined ? { smokeDensityScale: act.smokeDensityScale } : {}),
              ...(act.windCoupling !== undefined ? { windCoupling: act.windCoupling } : {}),
            },
          });
          break;
        case "apply_brush":
          setInteractionMode(act.mode);
          if (act.row !== undefined && act.col !== undefined) {
            ensureLive();
            const target = { row: act.row, col: act.col };
            setSelectedCell(target);
            const internal = liveStateRef.current;
            if (internal) {
              const rad = act.radius ?? (act.mode === "retardant" || act.mode === "water" ? 2 : act.mode === "fireline" ? 1 : 0);
              for (let dr = -rad; dr <= rad; dr++) {
                for (let dc = -rad; dc <= rad; dc++) {
                  const r = target.row + dr;
                  const c = target.col + dc;
                  if (!inBounds(r, c) || Math.hypot(dr, dc) > rad + 0.25) continue;
                  const idx = cellIndex(r, c);
                  if (dataset.burnableMask[idx] !== 1) continue;
                  if (act.mode === "ignite" && internal.fireStates[idx] === FIRE_STATE_TO_CODE.UNBURNED) {
                    internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
                    internal.ignitionTimeMin[idx] = internal.simulatedMinutes;
                    internal.intensities[idx] = Math.round(FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.045);
                    internal.crownState[idx] = CROWN_STATE.SURFACE;
                    internal.smolderHeat[idx] = 1.0;
                  } else if (act.mode === "retardant") {
                    internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + 0.85, 0, 1.0);
                    internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.72, 0, 0.96);
                  } else if (act.mode === "water") {
                    internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.88, 0, 0.96);
                    internal.fuelMoisture[idx] = clamp(internal.fuelMoisture[idx] + 0.25, 0.05, 0.98);
                    if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[idx] === FIRE_STATE_TO_CODE.IGNITED) {
                      internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
                      internal.intensities[idx] = 0;
                      internal.crownState[idx] = CROWN_STATE.NONE;
                      internal.smolderHeat[idx] = 0.2;
                    }
                  } else if (act.mode === "fireline") {
                    internal.suppressionEffect[idx] = 0.95;
                    internal.remainingFuel[idx] = Math.min(internal.remainingFuel[idx], 0.05);
                  }
                }
              }
              setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
            }
          }
          break;
        case "set_render_style":
          setViewMode("3d");
          mergeRender({
            style: act.style,
            timeOfDay: act.timeOfDay,
            camera: act.camera,
            autoOrbit: act.autoOrbit,
            exaggeration: act.exaggeration,
            showTrees: act.showTrees,
            showParticles: act.showParticles,
            showStreamlines: act.showStreamlines,
            showContours: act.showContours,
          });
          break;
        case "set_base_layer":
          setBaseLayer(act.baseLayer);
          break;
        case "set_overlay":
          setOverlays((prev) => ({ ...prev, [act.overlay]: act.enabled }));
          break;
        default:
          break;
      }
    }

    if (hasRenderPatch) {
      setRemoteDirective({ ...renderPatch, seq: alexControlBatch.seq });
    }
  }, [
    alexControlBatch,
    dataset,
    activeRun.scenario,
    liveWeather,
    enableCrownFire,
    enableSpotting,
    enableDynamicMoisture,
    resetLiveLab,
    applyLiveWeather,
  ]);

  const maxTick = Math.max(0, activeRun.snapshots.length - 1);
  const safeTick = Math.min(tickIndex, maxTick);
  const snapshot =
    simMode === "live" && liveSnapshot ? liveSnapshot : activeRun.snapshots[safeTick];

  const effectiveRiskLayer = useMemo(() => {
    if (simMode === "live" && liveStateRef.current?.runtimeEnvironment) {
      return computeDynamicRiskLayer(
        dataset,
        activeRun.scenario,
        liveStateRef.current.runtimeEnvironment,
        liveStateRef.current.simulatedMinutes,
        liveStateRef.current.fireStates,
        liveStateRef.current.intensities,
      );
    }
    return riskLayer;
  }, [simMode, dataset, activeRun.scenario, liveSnapshot, riskLayer]);

  useEffect(() => {
    if (!playing || simMode !== "replay") return;
    const timer = window.setInterval(() => {
      setTickIndex((prev) => {
        if (prev >= maxTick) {
          setPlaying(false);
          return maxTick;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => clearInterval(timer);
  }, [playing, simMode, speedMs, maxTick]);

  useEffect(() => {
    if (simMode === "live") {
      setCellDetail(null);
      return;
    }
    let active = true;
    api
      .getCellDetail(activeRun.runId, selectedCell.row, selectedCell.col, safeTick)
      .then((d) => {
        if (active) setCellDetail(d);
      })
      .catch(() => {
        if (active) setCellDetail(null);
      });
    return () => {
      active = false;
    };
  }, [simMode, activeRun.runId, selectedCell.row, selectedCell.col, safeTick]);

  const toggleOverlay = (key: keyof OverlayFlags) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selIdx = cellIndex(selectedCell.row, selectedCell.col);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
        <div>
          <h1 className="text-lg font-bold font-display text-[var(--ink)]">Command Map</h1>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)]">
            {activeRun.runId} · {activeRun.strategyId} · Seed {activeRun.randomSeed} ·{" "}
            {snapshot.summary.burnedHectares} ha impacted
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-xs">
            <button
              type="button"
              onClick={() => {
                setLiveRunning(false);
                setSimMode("replay");
              }}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                simMode === "replay"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Replay
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setSimMode("live");
              }}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors cursor-pointer ${
                simMode === "live"
                  ? "bg-[var(--fire)] text-white font-medium"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <FlaskConical className="w-3 h-3" />
              Live Lab
            </button>
          </div>

          <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-xs">
            <button
              type="button"
              onClick={() => setViewMode("real")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === "real"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Real Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === "2d"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              2D Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === "3d"
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Terrain
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[228px_1fr_276px] gap-4 items-start">
        {/* Layer Controls */}
        <section className="surface p-3.5 space-y-4">
          <div>
            <h2 className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              <Layers className="w-3.5 h-3.5 text-[var(--sage)]" />
              Base Raster
            </h2>
            <div className="space-y-0.5">
              {(
                [
                  ["vegetation", "Vegetation / Fuel Class"],
                  ["elevation", "Elevation (DEM)"],
                  ["slope", "Slope Angle (deg)"],
                  ["moisture", "Fuel Moisture"],
                  ["risk", "Ignition Risk Score"],
                  ["arrival", "Predicted Arrival Cone"],
                ] as Array<[BaseLayerType, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBaseLayer(id)}
                  className={`w-full text-left px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                    baseLayer === id
                      ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {baseLayer === "risk" && (
              <p className="mt-2 text-[10px] text-[var(--fire)]">
                Risk score is a predictive hazard layer, distinct from active simulated fire state.
              </p>
            )}
          </div>

          <div className="border-t border-[var(--rule)] pt-3">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2.5">
              Overlays
            </h3>
            <div className="space-y-2">
              {(
                [
                  ["fireState", "Active Fire State", "fire"],
                  ["suppression", "Suppression Line", "sage"],
                  ["units", "Operational Units", "ink"],
                  ["routes", "A* Unit Routes", "ink"],
                  ["assets", "Protected Assets", "ink"],
                  ["roads", "Road Network", "sage"],
                  ["water", "Water Sources", "sage"],
                  ["wind", "Wind Vectors", "ink"],
                  ["gridLines", "800 m Gridlines", "ink"],
                ] as Array<[keyof OverlayFlags, string, "fire" | "sage" | "ink"]>
              ).map(([k, label, tone]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--ink-secondary)]">{label}</span>
                  <ToggleSwitch
                    size="sm"
                    tone={tone}
                    checked={Boolean(overlays[k])}
                    onChange={() => toggleOverlay(k)}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Central Map / 3D Viewport */}
        <div className="min-h-[520px] flex flex-col gap-3">
          {simMode === "live" && (
            <div className="surface px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ["inspect", "Inspect", MousePointer2],
                    ["ignite", "Ignite Spot", Flame],
                    ["retardant", "Retardant", Shield],
                    ["water", "Water Drop", Droplets],
                    ["fireline", "Fireline", Layers],
                  ] as Array<[TerrainInteractionMode, string, React.ComponentType<{ className?: string }>]>
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInteractionMode(id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                      interactionMode === id
                        ? "border-[var(--fire)] bg-[var(--fire)] text-white font-medium"
                        : "border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono tnum">
                <ToggleSwitch size="sm" tone="fire" checked={enableCrownFire} onChange={setEnableCrownFire} label="Crown" />
                <ToggleSwitch size="sm" tone="fire" checked={enableSpotting} onChange={setEnableSpotting} label="Spotting" />
                <ToggleSwitch size="sm" tone="sage" checked={enableDynamicMoisture} onChange={setEnableDynamicMoisture} label="EMC" />
                <ToggleSwitch size="sm" tone="fire" checked={enableFluid} onChange={setEnableFluid} label="Liquid CFD" />
              </div>
            </div>
          )}

          <div className="flex-1 min-h-[480px]">
            {viewMode === "real" ? (
              <RealGeoMap
                dataset={dataset}
                snapshot={snapshot}
                riskLayer={effectiveRiskLayer}
                baseLayer={baseLayer}
                overlays={overlays}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
                offlineMode={offlineMode}
                onIngestRealLocation={onIngestRealLocation}
                heightClass="h-[520px]"
              />
            ) : viewMode === "2d" ? (
              <FirelineMap2D
                dataset={dataset}
                snapshot={snapshot}
                riskLayer={effectiveRiskLayer}
                baseLayer={baseLayer}
                overlays={overlays}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
                secondaryIgnition={secondaryIgnition}
                previousWindFromDeg={previousWindFromDeg}
                interactionMode={simMode === "live" ? interactionMode : "inspect"}
                onInteractCell={simMode === "live" ? handleInteractCell : undefined}
                enableFluid={enableFluid}
                fluidParams={fluidParams}
              />
            ) : (
              <FirelineTerrain3D
                dataset={dataset}
                snapshot={snapshot}
                riskLayer={effectiveRiskLayer}
                baseLayer={baseLayer}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
                secondaryIgnition={secondaryIgnition}
                previousWindFromDeg={previousWindFromDeg}
                windOverride={simMode === "live" ? liveWeather : null}
                interactionMode={simMode === "live" ? interactionMode : "inspect"}
                onInteractCell={simMode === "live" ? handleInteractCell : undefined}
                enableFluidDefault={enableFluid}
                fluidParamsOverride={fluidParams}
                remoteDirective={remoteDirective}
              />
            )}
          </div>

          {/* Playback / Live Lab Bar */}
          {simMode === "live" ? (
            <div className="surface px-4 py-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={resetLiveLab}
                  className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
                  aria-label="Reset live lab simulation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLiveRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white text-xs font-medium cursor-pointer"
                >
                  {liveRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {liveRunning ? "Pause Live" : "Run Live"}
                </button>
                <button
                  type="button"
                  onClick={stepLiveOnce}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] text-xs cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  +10m
                </button>
                <select
                  value={liveSpeedMs}
                  onChange={(e) => setLiveSpeedMs(Number(e.target.value))}
                  className="px-2 py-1 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
                >
                  <option value={1400}>0.5×</option>
                  <option value={750}>1×</option>
                  <option value={380}>2×</option>
                  <option value={180}>4×</option>
                </select>
                <div className="flex flex-wrap items-center gap-1 ml-auto">
                  <button
                    type="button"
                    onClick={() =>
                      applyLiveWeather({
                        ...liveWeather,
                        windFromDeg: (liveWeather.windFromDeg + 180) % 360,
                        windSpeedMps: Math.min(30, liveWeather.windSpeedMps * 1.35),
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire-soft)] font-mono text-[10px] cursor-pointer"
                  >
                    <Wind className="w-3 h-3" />
                    180° Flip
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyLiveWeather({
                        ...liveWeather,
                        windSpeedMps: 21,
                        temperatureC: 40,
                        relativeHumidityPct: 12,
                        precipitationMmPerHr: 0,
                      })
                    }
                    className="px-2.5 py-1 border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] font-mono text-[10px] cursor-pointer"
                  >
                    Foehn Gale
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      applyLiveWeather({
                        ...liveWeather,
                        windSpeedMps: 8,
                        relativeHumidityPct: 82,
                        precipitationMmPerHr: 18,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-sky-500/60 text-sky-400 hover:bg-sky-500/10 font-mono text-[10px] cursor-pointer"
                  >
                    <CloudRain className="w-3 h-3" />
                    Monsoon
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-[10px] tnum text-[var(--ink-secondary)]">
                <label className="space-y-0.5">
                  <span>Wind {liveWeather.windSpeedMps.toFixed(1)} m/s</span>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={0.5}
                    value={liveWeather.windSpeedMps}
                    onChange={(e) => applyLiveWeather({ ...liveWeather, windSpeedMps: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span>Bearing {Math.round(liveWeather.windFromDeg)}°</span>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    step={5}
                    value={liveWeather.windFromDeg}
                    onChange={(e) => applyLiveWeather({ ...liveWeather, windFromDeg: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span>Temp {Math.round(liveWeather.temperatureC)}°C</span>
                  <input
                    type="range"
                    min={10}
                    max={48}
                    step={1}
                    value={liveWeather.temperatureC}
                    onChange={(e) => applyLiveWeather({ ...liveWeather, temperatureC: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span>RH {Math.round(liveWeather.relativeHumidityPct)}%</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    step={1}
                    value={liveWeather.relativeHumidityPct}
                    onChange={(e) => applyLiveWeather({ ...liveWeather, relativeHumidityPct: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="space-y-0.5">
                  <span>Rain {liveWeather.precipitationMmPerHr} mm/h</span>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    value={liveWeather.precipitationMmPerHr}
                    onChange={(e) => applyLiveWeather({ ...liveWeather, precipitationMmPerHr: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="surface px-4 py-3 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setTickIndex(0);
                  }}
                  className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
                  aria-label="Reset playback to tick 0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setTickIndex((t) => Math.max(0, t - 1));
                  }}
                  className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
                  aria-label="Previous 10-minute tick"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (safeTick >= maxTick) setTickIndex(0);
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? "Pause" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setTickIndex((t) => Math.min(maxTick, t + 1));
                  }}
                  className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
                  aria-label="Next 10-minute tick"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-[180px] flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={maxTick}
                  value={safeTick}
                  onChange={(e) => {
                    setPlaying(false);
                    setTickIndex(Number(e.target.value));
                  }}
                  className="flex-1"
                  aria-label="Simulation timeline tick"
                />
                <span className="text-xs font-mono tnum text-[var(--ink)] whitespace-nowrap">
                  T+{snapshot.simulatedMinutes}m ({safeTick}/{maxTick})
                </span>
              </div>

              <select
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
                className="px-2 py-1 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
                aria-label="Playback speed"
              >
                <option value={900}>0.5×</option>
                <option value={550}>1×</option>
                <option value={260}>2×</option>
                <option value={120}>4×</option>
              </select>
            </div>
          )}
        </div>

        {/* Grid-Cell Inspector */}
        <section className="surface p-3.5">
          <h2 className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-3 pb-2 border-b border-[var(--rule)]">
            Cell Inspector · {cellDetail?.cellId ?? `R${selectedCell.row}C${selectedCell.col}`}
          </h2>

          {cellDetail ? (
            <dl className="space-y-1.5 text-xs">
              {[
                ["Coordinates", `(${cellDetail.row}, ${cellDetail.col})`],
                ["Projected X/Y", `${cellDetail.projectedX} / ${cellDetail.projectedY}`],
                ["CRS", cellDetail.crs],
                ["Elevation", `${cellDetail.elevationM} m`],
                ["Slope / Aspect", `${cellDetail.slopeDeg}° / ${cellDetail.aspectDeg}°`],
                ["Fuel Class", cellDetail.fuelClass],
                ["Burnable", cellDetail.burnable ? "Yes" : "No"],
                ["Fuel Load", `${cellDetail.fuelLoadKgM2} kg/m²`],
                ["Remaining Fuel", `${cellDetail.remainingFuelKgM2} kg/m²`],
                ["Fuel Moisture", `${(cellDetail.fuelMoisture * 100).toFixed(1)}%`],
                ["Fire State", STATE_LABELS[cellDetail.fireStateCode] ?? "UNKNOWN"],
                ["Intensity", `${cellDetail.fireIntensityKwM} kW/m`],
                ["Suppression", `${cellDetail.suppressionEffectPct}%`],
                [
                  "Arrival ETA",
                  cellDetail.predictedArrivalMin !== null
                    ? `T+${cellDetail.predictedArrivalMin}m`
                    : "Beyond 180m",
                ],
                ["Ignition Risk", `${(cellDetail.ignitionRisk * 100).toFixed(1)}%`],
                [
                  "Canopy / Soil",
                  `${dataset.canopyCoverPct?.[cellDetail.row * 64 + cellDetail.col] ?? "—"}% / ${dataset.soilMoisturePct?.[cellDetail.row * 64 + cellDetail.col] ?? "—"}%`,
                ],
                [
                  "1-hr Dead FM",
                  dataset.deadFuelMoisture1h
                    ? `${(dataset.deadFuelMoisture1h[cellDetail.row * 64 + cellDetail.col] * 100).toFixed(1)}%`
                    : "—",
                ],
                [
                  "Road / Water",
                  `${
                    cellDetail.isRoad
                      ? ["None", "Trail", "Gravel", "Paved"][
                          dataset.roadClass?.[cellDetail.row * 64 + cellDetail.col] ?? 2
                        ]
                      : "—"
                  } / ${cellDetail.isWaterSource ? "Water" : "—"}`,
                ],
                ["Provenance", cellDetail.sourceProvenance],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-start justify-between gap-2 border-b border-[var(--rule)] pb-1"
                >
                  <dt className="text-[var(--ink-muted)] shrink-0">{k}</dt>
                  <dd className="font-mono tnum text-right text-[var(--ink)] break-words">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
          ) : simMode === "live" ? (
            <dl className="space-y-1.5 text-xs">
              {[
                ["Coordinates", `(${selectedCell.row}, ${selectedCell.col})`],
                ["Elevation", `${Math.round(dataset.elevation[selIdx])} m`],
                ["Slope / Aspect", `${Math.round(dataset.slopeDeg[selIdx])}° / ${Math.round(dataset.aspectDeg[selIdx])}°`],
                ["Fuel Class", FUEL_MODELS[dataset.vegetation[selIdx]].name],
                ["Fire State", STATE_LABELS[snapshot.fireStates[selIdx]] ?? "UNKNOWN"],
                ["Flame Length", `${(snapshot.flameLengthM?.[selIdx] ?? 0).toFixed(1)} m`],
                ["Intensity", `${snapshot.intensities[selIdx]} kW/m`],
                ["Remaining Fuel", `${snapshot.remainingFuel[selIdx]} kg/m²`],
                ["Suppression", `${snapshot.suppressionEffect[selIdx]}%`],
                ["Ignition Risk", `${((effectiveRiskLayer[selIdx] ?? 0) * 100).toFixed(1)}%`],
                ["Fine Fuel MC", `${(snapshot.summary.avgFineFuelMoisturePct ?? 0).toFixed(1)}% avg`],
                ["Mode", `Live Lab (${interactionMode})`],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-start justify-between gap-2 border-b border-[var(--rule)] pb-1"
                >
                  <dt className="text-[var(--ink-muted)] shrink-0">{k}</dt>
                  <dd className="font-mono tnum text-right text-[var(--ink)] break-words">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs text-[var(--ink-muted)]">
              Click any cell on the 2D map or 3D terrain to inspect attributes.
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-[var(--rule)] space-y-1 text-[11px] font-mono tnum text-[var(--ink-muted)]">
            <div className="flex justify-between">
              <span>Wind</span>
              <span className="text-[var(--ink)]">
                {snapshot.summary.windSpeedMps} m/s from {snapshot.summary.windFromDeg}°
              </span>
            </div>
            <div className="flex justify-between">
              <span>Active Burning</span>
              <span className="text-[var(--fire)]">{snapshot.summary.burningCells} cells</span>
            </div>
            <div className="flex justify-between">
              <span>Crown / Torching</span>
              <span className="text-amber-400">
                {snapshot.summary.crownCells ?? 0} / {snapshot.summary.torchingCells ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Max Flame Len</span>
              <span className="text-[var(--ink)]">
                {(snapshot.summary.maxFlameLengthM ?? 0).toFixed(2)} m
              </span>
            </div>
            <div className="flex justify-between">
              <span>Spot Fires</span>
              <span className="text-yellow-300">{snapshot.summary.spotFireCount ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Plume Top</span>
              <span className="text-[var(--ink)]">{snapshot.summary.plumeTopM ?? 0} m</span>
            </div>
            <div className="flex justify-between">
              <span>VPD / L:B</span>
              <span className="text-[var(--ink)]">
                {(snapshot.summary.vpdKpa ?? 0).toFixed(2)} kPa / {(snapshot.summary.lengthToBreadthRatio ?? 1).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total FRP</span>
              <span className="text-[var(--fire)]">{(snapshot.summary.totalFrpMw ?? 0).toFixed(0)} MW</span>
            </div>
            <div className="flex justify-between">
              <span>Cell Regime</span>
              <span className="text-[var(--ink)]">
                {CROWN_LABELS[snapshot.crownState?.[selIdx] ?? 0]}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Smolder / Ret.</span>
              <span className="text-[var(--ink)]">
                {snapshot.smolderHeat?.[selIdx] ?? 0}% / {snapshot.retardantLevel?.[selIdx] ?? 0}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>Suppressed</span>
              <span className="text-[var(--sage-strong)]">
                {snapshot.summary.suppressedCells} cells
              </span>
            </div>
            <div className="flex justify-between">
              <span>State Hash</span>
              <span>{snapshot.summary.stateHash.slice(0, 10)}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
