import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Radio,
  RefreshCw,
  Route,
  Satellite,
  ShieldAlert,
  Sliders,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { DatasetVersion, GridCoord, SimulationRun } from "../core/contracts";
import {
  api,
  type EarthIntelBundle,
  type ProactiveIntelligenceReport,
  type TriggerHistoryItem,
  type TriggerPolicyConfig,
} from "../lib/api";
import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";
import { RealGeoMap } from "../components/RealGeoMap";
import { EChartBox } from "../components/EChartBox";
import { ToggleSwitch } from "../components/ToggleSwitch";

interface EarthIntelViewProps {
  dataset: DatasetVersion;
  run: SimulationRun;
  riskLayer: number[];
  dark: boolean;
  offlineMode?: boolean;
  autoDispatch: boolean;
  onToggleAutoDispatch: (v: boolean) => void;
  onDispatchCreated: () => void;
  onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
}

export function EarthIntelView({
  dataset,
  run,
  riskLayer,
  dark,
  offlineMode = false,
  autoDispatch,
  onToggleAutoDispatch,
  onDispatchCreated,
  onIngestRealLocation,
}: EarthIntelViewProps) {
  const [bundle, setBundle] = useState<EarthIntelBundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [tickIdx, setTickIdx] = useState<number>(Math.max(0, run.snapshots.length - 1));
  const [mapLayer, setMapLayer] = useState<BaseLayerType>("dnbr");
  const [mapMode, setMapMode] = useState<"real" | "grid">("real");
  const [showCorridors, setShowCorridors] = useState(true);
  const [showFireState, setShowFireState] = useState(true);
  const [showAssets, setShowAssets] = useState(true);
  const [selectedCell, setSelectedCell] = useState<GridCoord | null>(null);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [lastStatusMsg, setLastStatusMsg] = useState<string | null>(null);
  const [triggerPolicy, setTriggerPolicy] = useState<TriggerPolicyConfig | null>(null);
  const [triggerHistory, setTriggerHistory] = useState<TriggerHistoryItem[]>([]);
  const [evaluatingTriggers, setEvaluatingTriggers] = useState(false);
  const [showPolicyEditor, setShowPolicyEditor] = useState(false);
  const [proactiveOverride, setProactiveOverride] = useState<ProactiveIntelligenceReport | null>(null);

  useEffect(() => {
    setTickIdx(Math.max(0, run.snapshots.length - 1));
    setProactiveOverride(null);
  }, [run.runId, run.snapshots.length]);

  useEffect(() => {
    api
      .getProactiveConfig()
      .then((res) => {
        setTriggerPolicy(res.policy);
        setTriggerHistory(res.history ?? []);
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  const loadBundle = async (tick: number) => {
    setLoading(true);
    try {
      const res = await api.getEarthIntel(run.runId, tick);
      setBundle(res);
      setProactiveOverride(null);
    } catch (err) {
      setLastStatusMsg(err instanceof Error ? err.message : "Failed to load Earth intelligence");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBundle(tickIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.runId, tickIdx]);

  const handleEvaluateTriggers = async () => {
    setEvaluatingTriggers(true);
    setLastStatusMsg(null);
    try {
      const res = await api.evaluateProactiveTriggers(run.runId, tickIdx);
      setProactiveOverride(res.report);
      setTriggerHistory(res.history);
      setLastStatusMsg(
        `Triggers evaluated: Threat ${res.report.behavior.threatScore}/100 (${res.report.behavior.threatLevel}) · ${res.report.firedCount}/8 fired (${res.report.criticalCount} CRITICAL)${
          res.escalationMissionId ? ` · Auto-mission ${res.escalationMissionId}` : ""
        }`,
      );
      onDispatchCreated();
    } catch (err) {
      setLastStatusMsg(err instanceof Error ? err.message : "Trigger evaluation failed");
    } finally {
      setEvaluatingTriggers(false);
    }
  };

  const handleSavePolicy = async (patch: Partial<TriggerPolicyConfig>) => {
    try {
      const res = await api.updateProactiveConfig(patch);
      setTriggerPolicy(res.policy);
      await handleEvaluateTriggers();
    } catch (err) {
      setLastStatusMsg(err instanceof Error ? err.message : "Failed to update trigger policy");
    }
  };

  const plan = bundle?.dispatchPlan ?? null;
  const intel = proactiveOverride ?? bundle?.proactiveIntel ?? null;
  const snap = run.snapshots[Math.min(tickIdx, run.snapshots.length - 1)] ?? run.latestSnapshot;

  const dnbrChartOption = useMemo(() => {
    if (!plan) return {};
    const vals = [
      plan.dnbrBreakdownHa.LOW,
      plan.dnbrBreakdownHa.MODERATE_LOW,
      plan.dnbrBreakdownHa.MODERATE_HIGH,
      plan.dnbrBreakdownHa.HIGH,
    ];
    return {
      grid: { top: 24, right: 16, bottom: 28, left: 44 },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: ["Low\n0.10–0.27", "Mod-Low\n0.27–0.44", "Mod-High\n0.44–0.66", "High\n>0.66"],
        axisLabel: { fontSize: 10, color: dark ? "#848d82" : "#565f55", interval: 0 },
      },
      yAxis: {
        type: "value",
        name: "ha",
        nameGap: 8,
        nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
      },
      series: [
        {
          type: "bar",
          barWidth: "46%",
          data: [
            { value: vals[0], itemStyle: { color: dark ? "#6e7e6a" : "#7a8c76" } },
            { value: vals[1], itemStyle: { color: dark ? "#a68c72" : "#9c8064" } },
            { value: vals[2], itemStyle: { color: "#d4682a" } },
            { value: vals[3], itemStyle: { color: dark ? "#f97316" : "#ea580c" } },
          ],
        },
      ],
    };
  }, [plan, dark]);

  const handleTriggerDispatch = async () => {
    setDispatching(true);
    setLastStatusMsg(null);
    try {
      const updated = await api.triggerProactiveDispatch(run.runId, tickIdx, false);
      setBundle((prev) => (prev ? { ...prev, dispatchPlan: updated } : prev));
      setLastStatusMsg(
        `Dispatch brief recorded: ${updated.nwcgClass} · ${updated.totalPersonnel} personnel · Primary: ${updated.corridors[0]?.label ?? "None"}`,
      );
      onDispatchCreated();
    } catch (err) {
      setLastStatusMsg(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setDispatching(false);
    }
  };

  const handleCopyCallout = async () => {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(plan.calloutOrderText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLastStatusMsg("Clipboard permission unavailable");
    }
  };

  const toggleSpeakBrief = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !plan) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const topRoute = plan.corridors[0];
    const spoken = `Fireline autonomous dispatch brief for ${plan.runId}. Intensity class ${plan.nwcgClass}. ${plan.affectedAreaHa} hectares affected, ${plan.potentially120mHa} hectares potentially affected within 120 minutes. Peak intensity ${plan.peakIntensityKwM} kilowatts per meter. Byram flame length ${plan.byramFlameLengthM} meters. Butler Cohen safety zone radius ${plan.butlerCohenSsdM} meters. Primary clear route is ${topRoute?.label ?? "unavailable"}, ETA ${topRoute?.etaMinutes ?? 0} minutes. Requesting ${plan.totalPersonnel} personnel. Decision-support model output only.`;
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.rate = 1.02;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const lineProdTotal = plan
    ? plan.resources.reduce((acc, r) => acc + r.lineProdRateMPerHr, 0)
    : 0;
  const lineProdCoveragePct =
    plan && plan.requiredLineProdMPerHr > 0
      ? Math.min(100, Math.round((lineProdTotal / plan.requiredLineProdMPerHr) * 100))
      : 100;

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <div className="surface p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-start gap-2.5">
            <span
              className={`w-2 h-2 mt-2 shrink-0 rounded-full bg-[var(--fire)] ${
                plan && (plan.nwcgClass === "HIGH" || plan.nwcgClass === "EXTREME")
                  ? "dispatch-pulse"
                  : ""
              }`}
            />
            <h1 className="text-lg font-bold font-display text-[var(--ink)]">
              Google Earth Intelligence &amp; Autonomous Dispatch
            </h1>
          </div>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Byram (1959) flame length · Butler-Cohen (1998) safety zones · NWCG hauling thresholds · USGS dNBR burn severity · A* safe ingress corridors
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-3">
          <ToggleSwitch
            id="auto-dispatch-switch"
            checked={autoDispatch}
            onChange={onToggleAutoDispatch}
            tone="fire"
            size="sm"
            label="Auto-Dispatch"
          />
          <button
            type="button"
            onClick={() => void loadBundle(tickIdx)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleTriggerDispatch()}
            disabled={dispatching || !plan}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5" />
            {dispatching ? "Dispatching..." : "Issue Dispatch Brief"}
          </button>
        </div>
      </div>

      {lastStatusMsg && (
        <div className="toast-enter surface-subtle px-3.5 py-2 border-l-2 border-l-[var(--fire)] text-xs text-[var(--ink)] flex items-center justify-between gap-2">
          <span>{lastStatusMsg}</span>
          <button
            type="button"
            onClick={() => setLastStatusMsg(null)}
            className="text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Time Slice Scrubber */}
      <div className="surface px-4 py-2.5 flex flex-wrap items-center gap-4">
        <div className="text-[11px] font-mono tnum text-[var(--ink-secondary)]">
          RUN <strong className="text-[var(--ink)]">{run.runId}</strong> · T+
          {snap.simulatedMinutes}m (tick {snap.tick}/{run.totalTicks})
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, run.snapshots.length - 1)}
          value={tickIdx}
          onChange={(e) => setTickIdx(Number(e.target.value))}
          className="flex-1 min-w-[160px]"
          aria-label="Inspect dispatch at simulation tick"
        />
        <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[var(--rule-strong)] text-[var(--ink-muted)]">
          {plan?.sourceMode ?? "LOCAL_DETERMINISTIC_ENGINE"}
        </span>
      </div>

      {/* KPI Energy & Density Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 rounded-[18px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
        <div className="p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Affected Area
          </div>
          <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {plan ? `${plan.affectedAreaHa}` : "—"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
          </div>
          <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
            {plan ? `${plan.burningCells} burn · ${plan.ignitedCells} ign · ${plan.burnedCells} char` : ""}
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            At Risk (120 min)
          </div>
          <div className="text-2xl font-bold font-display tnum text-[var(--fire)] mt-1">
            {plan ? `${plan.potentially120mHa}` : "—"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
          </div>
          <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
            {plan ? `60m: ${plan.potentially60mHa} · 180m: ${plan.potentially180mHa} ha` : ""}
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Fire Density (FRP)
          </div>
          <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {plan ? `${plan.totalEstimatedFrpMw}` : "—"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">MW</span>
          </div>
          <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
            {plan ? `${plan.peakIntensityKwM} kW/m · ${plan.frpDensityMwPerHa} MW/ha` : ""}
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Byram Flame · NWCG
          </div>
          <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {plan ? `${plan.byramFlameLengthM}` : "—"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">m</span>
          </div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--fire)] font-semibold mt-1">
            {plan?.nwcgClass ?? "—"}
          </div>
        </div>

        <div className="p-3.5 col-span-2 md:col-span-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Butler-Cohen SSD
          </div>
          <div className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {plan ? `${plan.butlerCohenSsdM}` : "—"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">m</span>
          </div>
          <div className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-1">
            {plan?.slopeConvectiveWarning ? "Slope >15° margin active" : "Flat 4×L radiative rule"}
          </div>
        </div>
      </div>

      {/* Micro-Meteorology & Fuel Telemetry Strip */}
      {plan?.microMet && (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-[1.15fr_1.45fr_0.82fr_0.75fr_0.88fr_0.75fr] rounded-[16px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-subtle)] divide-y min-[480px]:divide-y-0 sm:divide-x divide-[var(--rule)] text-[11px] font-mono tnum">
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">TEMP / RH</span>
            <span className="text-[var(--ink)] font-semibold">
              {plan.microMet.temperatureC.toFixed(1)}°C / {plan.microMet.relativeHumidityPct}%
            </span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">WIND / GUST</span>
            <span className="text-[var(--ink)] font-semibold">
              {plan.microMet.windSpeedMps.toFixed(1)} / {plan.microMet.windGustMps.toFixed(1)} m/s
            </span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">VPD</span>
            <span className={plan.microMet.vpdKpa >= 3.5 ? "text-[var(--fire)] font-semibold" : "text-[var(--ink)] font-semibold"}>
              {plan.microMet.vpdKpa.toFixed(2)} kPa
            </span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">HAINES</span>
            <span className={plan.microMet.hainesIndex >= 5 ? "text-[var(--fire)] font-semibold" : "text-[var(--ink)] font-semibold"}>
              {plan.microMet.hainesIndex} / 6
            </span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">1-HR DFM</span>
            <span className="text-[var(--ink)] font-semibold">
              {plan.microMet.avgDeadFuelMoisture1hPct.toFixed(1)}%
            </span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--ink-muted)]">CANOPY</span>
            <span className="text-[var(--sage-strong)] font-semibold">
              {Math.round(plan.microMet.avgCanopyCoverPct)}%
            </span>
          </div>
        </div>
      )}

      {/* Map + Corridors & dNBR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 items-start gap-5">
        {/* Left: Real Google/Open-Source Map or Cartographic Grid */}
        <div className="xl:col-span-5 space-y-2.5 xl:sticky xl:top-5">
          <div className="surface px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 flex-wrap">
              {(["dnbr", "vegetation", "arrival", "risk"] as BaseLayerType[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setMapLayer(l)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                    mapLayer === l
                      ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] border-[var(--invert-bg)]"
                      : "bg-transparent text-[var(--ink-muted)] border-transparent hover:text-[var(--ink)]"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setMapMode("real")}
                className={`px-2 py-0.5 rounded-full cursor-pointer ${
                  mapMode === "real"
                    ? "bg-[var(--fire)] text-white font-semibold"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Real Map
              </button>
              <button
                type="button"
                onClick={() => setMapMode("grid")}
                className={`px-2 py-0.5 rounded-full cursor-pointer ${
                  mapMode === "grid"
                    ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Grid
              </button>
            </div>
            <div className="flex items-center gap-3">
              <ToggleSwitch
                size="sm"
                tone="sage"
                checked={showCorridors}
                onChange={setShowCorridors}
                label="Corridors"
              />
              <ToggleSwitch
                size="sm"
                tone="fire"
                checked={showFireState}
                onChange={setShowFireState}
                label="Fire"
              />
              <ToggleSwitch
                size="sm"
                tone="ink"
                checked={showAssets}
                onChange={setShowAssets}
                label="Assets"
              />
            </div>
          </div>

          {mapMode === "real" ? (
            <RealGeoMap
              dataset={dataset}
              snapshot={snap}
              riskLayer={riskLayer}
              baseLayer={mapLayer}
              overlays={{
                fireState: showFireState,
                suppression: true,
                roads: true,
                water: true,
                assets: showAssets,
                units: true,
                routes: false,
                wind: false,
                gridLines: true,
                corridors: showCorridors,
              }}
              selectedCell={selectedCell}
              onSelectCell={setSelectedCell}
              dark={dark}
              offlineMode={offlineMode}
              onIngestRealLocation={onIngestRealLocation}
              corridors={plan?.corridors}
              dnbrGrid={plan?.dnbrGrid}
              heightClass="h-[460px]"
            />
          ) : (
            <FirelineMap2D
              dataset={dataset}
              snapshot={snap}
              riskLayer={riskLayer}
              baseLayer={mapLayer}
              overlays={{
                fireState: showFireState,
                suppression: true,
                roads: true,
                water: true,
                assets: showAssets,
                units: true,
                routes: false,
                wind: false,
                gridLines: true,
                corridors: showCorridors,
              }}
              selectedCell={selectedCell}
              onSelectCell={setSelectedCell}
              dark={dark}
              corridors={plan?.corridors}
              dnbrGrid={plan?.dnbrGrid}
              maxWidthClass="max-w-[460px]"
            />
          )}
        </div>

        {/* Right: Clear Firefighter Access Corridors + dNBR Breakdown Chart */}
        <div className="xl:col-span-7 space-y-5">
          {/* Clear Access Routes */}
          <div className="surface p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Route className="w-4 h-4 text-[var(--sage)]" />
                <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                  Clear Firefighter Access &amp; Egress Corridors
                </h2>
              </div>
              <span className="text-[11px] font-mono tnum text-[var(--ink-muted)]">
                {plan ? `${plan.corridors.filter((c) => c.status !== "BLOCKED").length}/3 passable` : "—"}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    <th className="py-2 text-left font-medium">Corridor</th>
                    <th className="py-2 text-left font-medium">Role</th>
                    <th className="py-2 text-right font-medium">Dist</th>
                    <th className="py-2 text-right font-medium">ETA</th>
                    <th className="py-2 text-right font-medium">Road</th>
                    <th className="py-2 text-right font-medium">Slope</th>
                    <th className="py-2 text-right font-medium">Clear</th>
                    <th className="py-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {(plan?.corridors ?? []).map((c) => (
                    <tr key={c.corridorId} className="hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="py-2.5 pr-2">
                        <div className="font-medium text-[var(--ink)]">{c.label}</div>
                        <div className="text-[10px] text-[var(--ink-muted)]">
                          {c.stagingName} · {c.pavedPct}% paved / {c.gravelPct}% gravel / {c.offroadPct}% off-road
                        </div>
                      </td>
                      <td className="py-2.5 pr-2 font-mono text-[10px] whitespace-nowrap text-[var(--ink-muted)]">
                        {c.role}
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
                        {c.distanceM} m
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink)] font-semibold">
                        {c.etaMinutes}m
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
                        {c.roadCoveragePct}%
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
                        {c.maxSlopeDeg}°
                      </td>
                      <td className="py-2.5 px-1.5 text-right font-mono tnum whitespace-nowrap text-[var(--ink-secondary)]">
                        {c.minFireClearanceM} m
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <span
                          className={`font-mono text-[10px] px-2 py-0.5 rounded-full border inline-block ${
                            c.status === "CLEAR"
                              ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                              : c.status === "CAUTION"
                                ? "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
                                : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* USGS dNBR Burn Severity */}
          <div className="surface p-4">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                USGS dNBR Burn Severity Distribution
              </h2>
              <span className="text-[10px] font-mono text-[var(--ink-muted)]">
                B8 NIR / B12 SWIR2 proxy
              </span>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] mb-2">
              Unburned baseline: <span className="font-mono tnum text-[var(--ink)]">{plan?.dnbrBreakdownHa.UNBURNED ?? 0} ha</span> of 4,096 ha total.
            </p>
            <EChartBox option={dnbrChartOption} height={190} dark={dark} />
          </div>

          {/* Exposed Assets Priority */}
          <div className="surface p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Potentially Affected Assets
              </h2>
              <span className="text-[10px] font-mono text-[var(--ink-muted)]">
                Sorted by arrival ETA · {plan?.totalPopulationAtRisk ?? 0} pop in horizon
              </span>
            </div>
            <div className="space-y-1.5">
              {(plan?.exposedAssets ?? []).slice(0, 7).map((a) => (
                <div
                  key={a.assetId}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--rule)] last:border-b-0 text-xs"
                >
                  <div>
                    <div className="font-medium text-[var(--ink)]">{a.name}</div>
                    <div className="text-[10px] font-mono text-[var(--ink-muted)]">
                      ({a.coord.row}, {a.coord.col}) · {a.distanceToFireM} m · {a.populationAtRisk} pop · {a.structuresCount} struct · evac ~{a.evacuationTimeMin}m
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tnum text-[11px] text-[var(--ink-secondary)]">
                      {a.etaMinutes !== null ? `ETA ${a.etaMinutes}m` : ">180m"}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 border ${
                        a.action === "IMMEDIATE_EVAC"
                          ? "border-[var(--fire)] bg-[var(--fire)] text-white"
                          : a.action === "STRUCTURE_DEFENSE"
                            ? "border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)]"
                            : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                      }`}
                    >
                      {a.action.replace("_", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* NWCG Resource Sizing + Autonomous ICS Callout Order */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                NWCG Resource Sizing &amp; Tactical Callout
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {plan?.attackPosture}
              </p>
            </div>
            <div className="text-right font-mono tnum">
              <div className="text-lg font-bold text-[var(--ink)]">{plan?.totalPersonnel ?? 0}</div>
              <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">Personnel</div>
            </div>
          </div>

          <div className="mb-3 p-2.5 bg-[var(--bg-subtle)] border border-[var(--rule)]">
            <div className="flex items-center justify-between text-[11px] font-mono tnum mb-1">
              <span className="text-[var(--ink-muted)]">
                Line Production Rate vs. Perimeter Growth (1.25× safety factor)
              </span>
              <span className="text-[var(--ink)] font-semibold">
                {lineProdTotal} / {plan?.requiredLineProdMPerHr ?? 0} m/hr
              </span>
            </div>
            <div className="h-1.5 w-full bg-[var(--rule)] overflow-hidden">
              <div
                className="meter-fill h-full bg-[var(--fire)]"
                style={{ width: `${lineProdCoveragePct}%` }}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-2 text-left font-medium">Resource Type</th>
                  <th className="py-2 text-right font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Crew</th>
                  <th className="py-2 text-right font-medium">Line/hr</th>
                  <th className="py-2 text-left font-medium pl-3">Trigger Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {(plan?.resources ?? []).map((r) => (
                  <tr key={r.resourceType}>
                    <td className="py-2.5 font-medium text-[var(--ink)]">{r.resourceType}</td>
                    <td className="py-2.5 text-right font-mono tnum font-semibold text-[var(--fire)]">
                      {r.quantity}×
                    </td>
                    <td className="py-2.5 text-right font-mono tnum text-[var(--ink-secondary)]">
                      {r.totalPersonnel}
                    </td>
                    <td className="py-2.5 text-right font-mono tnum text-[var(--ink-secondary)]">
                      {r.lineProdRateMPerHr} m
                    </td>
                    <td className="py-2.5 pl-3 text-[11px] text-[var(--ink-muted)]">
                      {r.triggerReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* LCES Verification Row */}
          {plan && (
            <div className="mt-4 pt-3 border-t border-[var(--rule)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">L · Lookouts</div>
                  <div className="text-[var(--ink-secondary)]">{plan.lces.lookouts}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">C · Communications</div>
                  <div className="text-[var(--ink-secondary)]">{plan.lces.communications}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--sage)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">E · Escape Routes</div>
                  <div className="text-[var(--ink-secondary)]">
                    {plan.lces.escapeRoutesCount} verified corridors outside hazard buffer
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-mono uppercase text-[10px] text-[var(--ink-muted)]">S · Safety Zone</div>
                  <div className="text-[var(--ink-secondary)]">
                    {plan.lces.safetyZoneRadiusM} m radius — {plan.lces.safetyZoneNote}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Autonomous ICS Callout Brief */}
        <div className="xl:col-span-5 surface p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              ICS Autonomous Callout Order
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSpeakBrief}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:border-[var(--fire)] hover:text-[var(--fire)] text-[var(--ink)] transition-colors cursor-pointer"
              >
                {speaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                {speaking ? "Stop" : "Broadcast"}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyCallout()}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-[var(--sage)]" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <pre className="flex-1 p-3.5 bg-[var(--bg-terrain)] border border-[var(--rule)] text-[11px] font-mono leading-relaxed text-[var(--ink)] whitespace-pre-wrap overflow-x-auto">
            {plan?.calloutOrderText ?? "Computing autonomous dispatch brief..."}
          </pre>

          <p className="mt-2.5 text-[11px] text-[var(--ink-muted)]">
            Decision-support model output only. Not connected to live emergency dispatch or physical fire apparatus.
          </p>
        </div>
      </div>

      {/* Autonomous Fire Behaviour & Proactive Triggers */}
      {intel && (
        <section className="surface p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
                <Zap className="w-4 h-4 text-[var(--fire)]" />
                Proactive Fire Behaviour &amp; Autonomous Triggers ({intel.firedCount}/8 fired)
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono">
                {intel.behavior.weatherOutlook.summary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPolicyEditor((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:border-[var(--fire)] cursor-pointer"
              >
                <Sliders className="w-3 h-3" />
                Trigger Policy
              </button>
              <button
                type="button"
                onClick={() => void handleEvaluateTriggers()}
                disabled={evaluatingTriggers}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-45"
              >
                <Zap className="w-3 h-3" />
                {evaluatingTriggers ? "Evaluating…" : "Evaluate Triggers Now"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Threat Score</span>
              <span className="text-lg font-bold font-display tnum text-[var(--fire)]">
                {intel.behavior.threatScore}
                <span className="text-[11px] font-normal text-[var(--ink-muted)]">/100</span>
              </span>
              <span className="block text-[10px] font-mono text-[var(--ink-secondary)]">{intel.behavior.threatLevel}</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Crown Regime</span>
              <span className="text-sm font-bold font-mono text-[var(--ink)]">{intel.behavior.crownFireRegime}</span>
              <span className="block text-[10px] font-mono text-[var(--ink-muted)]">Van Wagner proxy</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Max Spotting</span>
              <span className="text-lg font-bold font-display tnum text-[var(--ink)]">
                {intel.behavior.maxSpotDistanceM}
                <span className="text-[11px] font-normal text-[var(--ink-muted)]"> m</span>
              </span>
              <span className="block text-[10px] font-mono text-[var(--ink-muted)]">Albini ember proxy</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">FWI Proxy</span>
              <span className="text-lg font-bold font-display tnum text-[var(--ink)]">{intel.behavior.fwiProxy}</span>
              <span className="block text-[10px] font-mono text-[var(--fire)]">{intel.behavior.fwiRating}</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Line Balance</span>
              <span className="text-sm font-bold font-mono tnum text-[var(--ink)]">
                {intel.behavior.suppressionEffectivenessPct}%
              </span>
              <span className="block text-[10px] font-mono text-[var(--ink-muted)]">
                {intel.behavior.lineProdDeficitMPerHr > 0
                  ? `-${intel.behavior.lineProdDeficitMPerHr} m/hr`
                  : "Surplus"}
              </span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="block text-[10px] font-mono uppercase text-[var(--ink-muted)]">Trend</span>
              <span className="text-sm font-bold font-mono text-[var(--ink)]">{intel.behavior.escalationTrend}</span>
              <span className="block text-[10px] font-mono tnum text-[var(--ink-muted)]">
                {intel.behavior.areaGrowthRateHaPerHr} ha/hr
              </span>
            </div>
          </div>

          {showPolicyEditor && triggerPolicy && (
            <div className="p-3 border border-[var(--rule-strong)] bg-[var(--bg-terrain)] grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
              <label className="space-y-1">
                <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                  INTENSITY WARN ({triggerPolicy.intensityWarningKwM} kW/m)
                </span>
                <input
                  type="range"
                  min={250}
                  max={3500}
                  step={50}
                  value={triggerPolicy.intensityWarningKwM}
                  onChange={(e) => void handleSavePolicy({ intensityWarningKwM: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                  SPOTTING WIND ({triggerPolicy.spottingWindThresholdMps} m/s)
                </span>
                <input
                  type="range"
                  min={4}
                  max={22}
                  step={0.5}
                  value={triggerPolicy.spottingWindThresholdMps}
                  onChange={(e) => void handleSavePolicy({ spottingWindThresholdMps: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="block font-mono text-[10px] text-[var(--ink-muted)]">
                  WIND SHIFT ({triggerPolicy.windShiftThresholdDeg}°)
                </span>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={triggerPolicy.windShiftThresholdDeg}
                  onChange={(e) => void handleSavePolicy({ windShiftThresholdDeg: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
              <label className="flex items-center gap-2 self-center font-mono text-[10px] text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={triggerPolicy.autoCreateMissionOnCritical}
                  onChange={(e) => void handleSavePolicy({ autoCreateMissionOnCritical: e.target.checked })}
                />
                Auto-propose mission on CRITICAL
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {intel.triggers.map((trg) => (
              <div
                key={trg.triggerId}
                className={`p-3 border text-xs space-y-1 ${
                  trg.fired
                    ? trg.severity === "CRITICAL"
                      ? "border-[var(--fire)] bg-[var(--fire-soft)]"
                      : "border-amber-500/60 bg-[var(--bg-terrain)]"
                    : "border-[var(--rule)] bg-[var(--bg-canvas)] opacity-85"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ink)]">{trg.title}</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 border shrink-0 ${
                      trg.fired && trg.severity === "CRITICAL"
                        ? "border-[var(--fire)] bg-[var(--fire)] text-white"
                        : trg.fired
                          ? "border-amber-500 text-amber-500"
                          : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {trg.fired ? `FIRED · ${trg.severity}` : "CLEAR"}
                  </span>
                </div>
                <div className="font-mono text-[10px] text-[var(--ink-secondary)]">
                  {trg.metricLabel}: <span className="text-[var(--ink)]">{trg.metricValue}</span> · {trg.thresholdLabel}
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">{trg.detail}</p>
                {trg.fired && (
                  <p className="text-[10px] font-mono text-[var(--sage-strong)]">
                    → {trg.recommendedAction}
                  </p>
                )}
              </div>
            ))}
          </div>

          {triggerHistory.length > 0 && (
            <div className="pt-2 border-t border-[var(--rule)] text-[10px] font-mono text-[var(--ink-muted)] flex flex-wrap gap-2">
              <span className="uppercase">Recent Evaluations:</span>
              {triggerHistory.slice(0, 4).map((h) => (
                <span key={h.evalId} className="px-2 py-0.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
                  {h.runId} T{h.tick}: {h.threatScore}/100 ({h.firedCount} fired{h.escalationMissionId ? ` → ${h.escalationMissionId}` : ""})
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Satellite Connectors & Active Fire Clusters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <Satellite className="w-4 h-4 text-[var(--sage)]" />
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              Earth Intelligence &amp; Voice Connectors
            </h2>
          </div>
          <div className="divide-y divide-[var(--rule)]">
            {(bundle?.connectors ?? []).map((conn) => (
              <div key={conn.connectorId} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ink)]">{conn.name}</div>
                  <div className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                    {conn.dataset} · {conn.resolution}
                  </div>
                  <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">{conn.envVar}</div>
                </div>
                <span
                  className={`shrink-0 font-mono text-[10px] px-2.5 py-0.5 rounded-full border self-start sm:self-center ${
                    conn.status === "CONNECTED"
                      ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                      : conn.status === "OFFLINE"
                        ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                        : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                  }`}
                >
                  {conn.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 surface p-4">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
            Detected Active Fire Clusters
          </h2>
          {plan && plan.fireClusters.length > 0 ? (
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-1.5 text-left font-medium">Cluster</th>
                  <th className="py-1.5 text-right font-medium">Centroid</th>
                  <th className="py-1.5 text-right font-medium">Cells</th>
                  <th className="py-1.5 text-right font-medium">FRP</th>
                  <th className="py-1.5 text-right font-medium">Density</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {plan.fireClusters.map((cl) => (
                  <tr key={cl.clusterId}>
                    <td className="py-2 font-mono text-[var(--ink)]">{cl.clusterId}</td>
                    <td className="py-2 text-right font-mono tnum text-[var(--ink-muted)]">
                      ({cl.centroid.row}, {cl.centroid.col})
                    </td>
                    <td className="py-2 text-right font-mono tnum text-[var(--ink-secondary)]">
                      {cl.cellCount}
                    </td>
                    <td className="py-2 text-right font-mono tnum text-[var(--ink)]">
                      {cl.estimatedFrpMw} MW
                    </td>
                    <td className="py-2 text-right">
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 border ${
                          cl.densityRating === "CRITICAL" || cl.densityRating === "HIGH"
                            ? "border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)]"
                            : "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                        }`}
                      >
                        {cl.densityRating}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
              No active burning clusters at tick {snap.tick}. Scrub timeline earlier to inspect peak fire density.
            </p>
          )}
        </div>
      </div>

      {/* NASA FIRMS 375 m Thermal Detections + Water Staging / Hydrant Drafting Nodes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 surface p-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              VIIRS 375 m Thermal Hotspots (NASA FIRMS)
            </h2>
            <span className="text-[10px] font-mono px-1.5 py-0.5 border border-[var(--rule-strong)] text-[var(--ink-muted)]">
              {(plan?.firmsDetections ?? [])[0]?.provenance ?? "FIRMS"}
            </span>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--rule)] text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-1.5 text-left font-medium">ID</th>
                <th className="py-1.5 text-left font-medium">Sensor</th>
                <th className="py-1.5 text-right font-medium">Lat / Lon</th>
                <th className="py-1.5 text-right font-medium">TI4 / TI5</th>
                <th className="py-1.5 text-right font-medium">FRP</th>
                <th className="py-1.5 text-right font-medium">Pixel</th>
                <th className="py-1.5 text-right font-medium">Conf.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
              {(plan?.firmsDetections ?? []).slice(0, 8).map((hs) => (
                <tr key={hs.detectionId} className="hover:bg-[var(--bg-subtle)]">
                  <td className="py-1.5 text-[var(--ink)] whitespace-nowrap">{hs.detectionId}</td>
                  <td className="py-1.5 text-[var(--ink-muted)] whitespace-nowrap">{hs.sensor}</td>
                  <td className="py-1.5 text-right text-[var(--ink-secondary)] whitespace-nowrap">
                    {hs.lat.toFixed(4)}, {hs.lon.toFixed(4)}
                  </td>
                  <td className="py-1.5 text-right text-[var(--ink-secondary)] whitespace-nowrap">
                    {hs.brightTi4K}K / {hs.brightTi5K}K
                  </td>
                  <td className="py-1.5 text-right text-[var(--fire)] font-semibold whitespace-nowrap">
                    {hs.frpMw} MW
                  </td>
                  <td className="py-1.5 text-right text-[var(--ink-muted)] whitespace-nowrap">
                    {hs.scanM}×{hs.trackM}m
                  </td>
                  <td className="py-1.5 text-right uppercase text-[10px] whitespace-nowrap">
                    <span
                      className={
                        hs.confidence === "high"
                          ? "text-[var(--fire)] font-semibold"
                          : "text-[var(--ink-muted)]"
                      }
                    >
                      {hs.confidence}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(plan?.firmsDetections ?? []).length === 0 && (
            <p className="text-xs text-[var(--ink-muted)] py-4 text-center">
              No NASA FIRMS thermal-anomaly detections attached to this dataset. Only real ingested FIRMS rows are shown here.
            </p>
          )}
        </div>

        <div className="xl:col-span-5 surface p-4 overflow-x-auto">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              Water Staging &amp; Drafting Points
            </h2>
            <span className="text-[10px] font-mono text-[var(--ink-muted)]">
              Sorted by proximity
            </span>
          </div>
          <div className="divide-y divide-[var(--rule)] text-xs">
            {(plan?.waterStagingPoints ?? []).map((pt) => (
              <div key={pt.pointId} className="py-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ink)] truncate">{pt.name}</div>
                  <div className="text-[10px] font-mono text-[var(--ink-muted)]">
                    {pt.kind.replace("_", " ")} · ({pt.row}, {pt.col}) · {pt.elevationM} m elev
                  </div>
                </div>
                <div className="text-right font-mono tnum shrink-0">
                  <div className="text-[11px] font-semibold text-[var(--sage-strong)]">
                    {pt.flowRateLpm.toLocaleString()} L/min
                  </div>
                  <div className="text-[10px] text-[var(--ink-muted)]">
                    {(pt.capacityLiters / 1000).toFixed(0)}k L · {pt.distanceToFireM} m
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
