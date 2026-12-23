import React, { useMemo } from "react";
import { ArrowRight, Cpu, Play, Satellite, ShieldAlert } from "lucide-react";
import {
  DomainEvent,
  MissionRecord,
  ProviderDescriptor,
  ScenarioComparisonResult,
  SimulationRun,
} from "../core/contracts";
import { EChartBox } from "../components/EChartBox";
import type { WebGpuComputeSummary } from "../lib/webgpuEngine";

interface OverviewViewProps {
  activeRun: SimulationRun | null;
  comparison: ScenarioComparisonResult | null;
  events: DomainEvent[];
  missions: MissionRecord[];
  providers: ProviderDescriptor[];
  datasetReadiness: string;
  gpuSummary?: WebGpuComputeSummary | null;
  offlineMode: boolean;
  dark: boolean;
  onNavigate: (view: string) => void;
}

export function OverviewView({
  activeRun,
  comparison,
  events,
  missions,
  providers,
  datasetReadiness,
  gpuSummary,
  offlineMode,
  dark,
  onNavigate,
}: OverviewViewProps) {
  const last = activeRun?.summaries[activeRun.summaries.length - 1];

  const areaChartOption = useMemo(() => {
    const sums = activeRun?.summaries ?? [];
    return {
      grid: { left: 48, right: 16, top: 48, bottom: 28 },
      tooltip: { trigger: "axis" },
      legend: {
        top: 0,
        left: "center",
        textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 },
      },
      xAxis: {
        type: "category",
        data: sums.map((s) => `${s.simulatedMinutes}m`),
      },
      yAxis: {
        type: "value",
        name: "ha / cells",
        nameGap: 10,
        nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
      },
      series: [
        {
          name: "Impacted Area (ha)",
          type: "line",
          smooth: true,
          data: sums.map((s) => s.burnedHectares),
          lineStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", width: 2 },
          itemStyle: { color: dark ? "#f4f4f0" : "#0a0b0a" },
          areaStyle: { color: dark ? "rgba(138,162,136,0.12)" : "rgba(74,94,73,0.1)" },
        },
        {
          name: "Active Burning",
          type: "line",
          smooth: true,
          data: sums.map((s) => s.burningCells),
          lineStyle: { color: dark ? "#f97316" : "#ea580c", width: 2 },
          itemStyle: { color: dark ? "#f97316" : "#ea580c" },
        },
      ],
    };
  }, [activeRun, dark]);

  const compareBarOption = useMemo(() => {
    if (!comparison) return {};
    return {
      grid: { left: 44, right: 16, top: 36, bottom: 28 },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: ["A: None", "B: Basic", "C: Opt L3"],
      },
      yAxis: { type: "value", name: "ha", nameGap: 10 },
      series: [
        {
          type: "bar",
          barWidth: 38,
          data: comparison.runs.map((r, i) => ({
            value: r.burnedHectares,
            itemStyle: {
              color:
                i === 0
                  ? dark
                    ? "#f97316"
                    : "#ea580c"
                  : i === 1
                    ? dark
                      ? "#848d82"
                      : "#656d64"
                    : dark
                      ? "#f4f4f0"
                      : "#0a0b0a",
            },
          })),
        },
      ],
    };
  }, [comparison, dark]);

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Mission Overview · 64×64 Grid · 100 m · 10 min Intervals
          </p>
          <h1 className="text-2xl font-bold font-display text-[var(--ink)] mt-1">
            {activeRun?.scenarioName ?? "Wildfire Containment Console"}
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Run <span className="font-mono text-[var(--ink)]">{activeRun?.runId ?? "—"}</span>
            {" · "}Readiness{" "}
            <span className="font-mono text-[var(--ink)]">{datasetReadiness}</span>
            {" · "}Runtime: {offlineMode ? "Offline Local Only" : "Local+Cloud"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate("earth")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Satellite className="w-3.5 h-3.5" />
            Earth Intel &amp; Dispatch
          </button>
          <button
            type="button"
            onClick={() => onNavigate("scenarios")}
            className="px-3.5 py-2 rounded-full text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] whitespace-nowrap cursor-pointer"
          >
            New Scenario
          </button>
          <button
            type="button"
            onClick={() => onNavigate("map")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Open Command Map
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 surface-terrain text-xs text-[var(--ink-secondary)]">
        <div className="flex items-start gap-3">
          <Satellite className="w-4 h-4 shrink-0 mt-0.5 text-[var(--sage-strong)]" />
          <p>
            Authoritative dataset active (<span className="font-mono text-[var(--ink)]">{activeRun?.datasetVersionId ?? "REAL-NILGIRIS-2026"}</span>): real terrain, roads, water &amp; assets ingested from storage/datasets. All spread physics &amp; A/B/C optimisation metrics are computed deterministically.
          </p>
        </div>
        {gpuSummary && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--sage)] bg-[var(--sage-soft)] text-[10px] font-mono tnum text-[var(--sage-strong)] shrink-0 self-start sm:self-center">
            <Cpu className="w-3 h-3" />
            <span>
              {gpuSummary.backend === "webgpu" ? "WebGPU" : "CPU Fallback"} · {gpuSummary.burnableCells}/{gpuSummary.totalCells} cells · {(gpuSummary.uploadedBytes / 1024).toFixed(0)} KB · {gpuSummary.computeMs}ms · peak {gpuSummary.peakRosMPerMin} m/min
            </span>
          </div>
        )}
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 rounded-[18px] overflow-hidden border border-[var(--rule)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Impacted Area
          </p>
          <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {last?.burnedHectares ?? 0}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">ha</span>
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            {last?.burnedCells ?? 0} / 4,096 cells
          </p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Burn Reduction (C vs A)
          </p>
          <p className="text-2xl font-bold font-display tnum text-[var(--sage-strong)] mt-1">
            {comparison?.optimisedBurnReductionPct !== null &&
            comparison?.optimisedBurnReductionPct !== undefined
              ? `${comparison.optimisedBurnReductionPct}%`
              : "N/A"}
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            {comparison
              ? `${comparison.baselineBurnedHa} ha → ${comparison.runs[2]?.burnedHectares} ha`
              : "Run comparison"}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Peak Intensity
          </p>
          <p className="text-2xl font-bold font-display tnum text-[var(--fire)] mt-1">
            {activeRun?.metrics?.peakIntensityKwM ?? last?.peakIntensityKwM ?? 0}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">kW/m</span>
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            End: {last?.peakIntensityKwM ?? 0} kW/m · {last?.activeFireFrontCells ?? 0} active
          </p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Unit Travel
          </p>
          <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {last ? (last.totalTravelM / 1000).toFixed(2) : "0.00"}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">km</span>
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            {last?.resourceConsumed ?? 0} capacity used
          </p>
        </div>
        <div className="p-4 col-span-2 lg:col-span-1">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Horizon
          </p>
          <p className="text-2xl font-bold font-display tnum text-[var(--ink)] mt-1">
            {last?.simulatedMinutes ?? 0}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">min</span>
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            Tick {last?.tick ?? 0} · Seed {activeRun?.randomSeed ?? "—"}
          </p>
        </div>
      </div>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 perf-card">
        <section className="lg:col-span-2 surface p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Fire Progression Curve
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Persisted 10-minute snapshots for {activeRun?.runId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("map")}
              className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect Grid <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <EChartBox option={areaChartOption} height={240} dark={dark} />
        </section>

        <section className="surface p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                A / B / C Burned Area
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Identical seed {comparison?.randomSeed ?? "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("comparisons")}
              className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Details <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <EChartBox option={compareBarOption} height={240} dark={dark} />
        </section>
      </div>

      {/* Bottom Split: Provider Readiness + Recent Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 perf-card">
        <section className="surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              Provider Readiness
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("providers")}
              className="text-xs text-[var(--ink-secondary)] hover:text-[var(--fire)] transition-colors cursor-pointer"
            >
              Open Router
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-2 font-medium">Provider</th>
                  <th className="py-2 font-medium">Model</th>
                  <th className="py-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {providers.map((p) => (
                  <tr key={p.providerId}>
                    <td className="py-2 font-medium text-[var(--ink)]">{p.name}</td>
                    <td className="py-2 font-mono text-[11px] text-[var(--ink-muted)]">
                      {p.defaultModel}
                    </td>
                    <td className="py-2 text-right font-mono text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded-full border ${
                          p.health === "HEALTHY" || p.health === "LOCAL_READY"
                            ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                            : p.health === "OFFLINE"
                              ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                              : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                        }`}
                      >
                        {p.health}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
              Recent Missions &amp; Events
            </h2>
            <span className="text-[11px] font-mono text-[var(--ink-muted)]">
              {missions.length} mission(s)
            </span>
          </div>
          <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-1">
            {events.slice(0, 8).map((ev) => (
              <div
                key={ev.eventId}
                className="flex items-start justify-between gap-3 border-b border-[var(--rule)] pb-2 text-xs last:border-b-0"
              >
                <div className="min-w-0">
                  <p
                    className={`font-mono text-[11px] truncate ${
                      ev.eventType === "fire.region.risk_changed"
                        ? "text-[var(--fire)] font-semibold"
                        : "text-[var(--ink)]"
                    }`}
                  >
                    {ev.eventType}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] truncate">
                    {ev.sourceService} · seq {ev.sequenceNo}
                    {ev.runId ? ` · ${ev.runId}` : ""}
                  </p>
                </div>
                <span className="text-[10px] font-mono tnum text-[var(--ink-muted)] shrink-0">
                  {new Date(ev.occurredAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
