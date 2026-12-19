import React, { useEffect, useState } from "react";
import { Box, Globe, Layers, Map as MapIcon, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { DatasetVersion, GridCoord, SimulationRun } from "../core/contracts";
import { BaseLayerType, FirelineMap2D, OverlayFlags } from "../components/FirelineMap2D";
import { FirelineTerrain3D } from "../components/FirelineTerrain3D";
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
}

const STATE_LABELS = ["UNBURNED", "IGNITED", "BURNING", "BURNED", "NON_BURNABLE"];

export function CommandMapView({
  dataset,
  activeRun,
  riskLayer,
  dark,
  offlineMode = false,
  onIngestRealLocation,
}: CommandMapViewProps) {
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

  const maxTick = Math.max(0, activeRun.snapshots.length - 1);
  const safeTick = Math.min(tickIndex, maxTick);
  const snapshot = activeRun.snapshots[safeTick];

  useEffect(() => {
    setTickIndex(Math.max(0, activeRun.snapshots.length - 1));
    setPlaying(false);
  }, [activeRun.runId, activeRun.snapshots.length]);

  useEffect(() => {
    if (!playing) return;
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
  }, [playing, speedMs, maxTick]);

  useEffect(() => {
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
  }, [activeRun.runId, selectedCell.row, selectedCell.col, safeTick]);

  const toggleOverlay = (key: keyof OverlayFlags) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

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
          <div className="flex-1 min-h-[480px]">
            {viewMode === "real" ? (
              <RealGeoMap
                dataset={dataset}
                snapshot={snapshot}
                riskLayer={riskLayer}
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
                riskLayer={riskLayer}
                baseLayer={baseLayer}
                overlays={overlays}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
              />
            ) : (
              <FirelineTerrain3D
                dataset={dataset}
                snapshot={snapshot}
                riskLayer={riskLayer}
                baseLayer={baseLayer}
                selectedCell={selectedCell}
                onSelectCell={setSelectedCell}
                dark={dark}
              />
            )}
          </div>

          {/* Playback Bar */}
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
