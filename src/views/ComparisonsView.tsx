import React, { useMemo, useState } from "react";
import { PlayCircle } from "lucide-react";
import { ScenarioComparisonResult, SimulationRun, WindShiftComparisonResult } from "../core/contracts";
import { EChartBox } from "../components/EChartBox";

interface ComparisonsViewProps {
  comparisons: ScenarioComparisonResult[];
  runs: SimulationRun[];
  dark: boolean;
  onRunNewComparison: () => Promise<void>;
  onSelectRun: (runId: string) => void;
  windShiftComparison?: WindShiftComparisonResult | null;
}

export function ComparisonsView({
  comparisons,
  runs,
  dark,
  onRunNewComparison,
  onSelectRun,
  windShiftComparison = null,
}: ComparisonsViewProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const cmp = comparisons[selectedIdx] ?? comparisons[0];

  const handleRerun = async () => {
    setRunning(true);
    try {
      await onRunNewComparison();
      setSelectedIdx(0);
    } finally {
      setRunning(false);
    }
  };

  const burnedBarOption = useMemo(() => {
    if (!cmp) return {};
    return {
      grid: { left: 48, right: 16, top: 48, bottom: 32 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, left: "center", textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
      xAxis: { type: "category", data: ["A: None", "B: Basic", "C: Opt L3"] },
      yAxis: {
        type: "value",
        name: "value",
        nameGap: 10,
        nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
      },
      series: [
        {
          name: "Burned Hectares",
          type: "bar",
          data: cmp.runs.map((r) => r.burnedHectares),
          itemStyle: { color: dark ? "#f97316" : "#ea580c" },
        },
        {
          name: "Asset Exposure (×10)",
          type: "bar",
          data: cmp.runs.map((r) => Math.round(r.assetExposureScore * 100) / 10),
          itemStyle: { color: dark ? "#848d82" : "#656d64" },
        },
        {
          name: "Resource Used",
          type: "bar",
          data: cmp.runs.map((r) => r.totalResourceConsumed),
          itemStyle: { color: dark ? "#f4f4f0" : "#0a0b0a" },
        },
      ],
    };
  }, [cmp, dark]);

  const curvesOption = useMemo(() => {
    if (!cmp) return {};
    const matched = cmp.runs
      .map((m) => runs.find((r) => r.runId === m.runId))
      .filter((r): r is SimulationRun => Boolean(r));
    if (matched.length === 0) return {};
    const labels = matched[0].summaries.map((s) => `${s.simulatedMinutes}m`);
    const colors = [dark ? "#f97316" : "#ea580c", dark ? "#8aa288" : "#4a5e49", dark ? "#f4f4f0" : "#0a0b0a"];
    const names = ["Scenario A (None)", "Scenario B (Basic)", "Scenario C (Opt L3)"];
    return {
      grid: { left: 48, right: 16, top: 48, bottom: 32 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, left: "center", textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
      xAxis: { type: "category", data: labels },
      yAxis: {
        type: "value",
        name: "ha",
        nameGap: 10,
        nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
      },
      series: matched.map((r, i) => ({
        name: names[i] ?? r.strategyId,
        type: "line",
        smooth: true,
        data: r.summaries.map((s) => s.burnedHectares),
        lineStyle: { color: colors[i] ?? "#64748b", width: 2.2 },
        itemStyle: { color: colors[i] ?? "#64748b" },
      })),
    };
  }, [cmp, runs, dark]);

  if (!cmp) {
    return (
      <div className="p-8 text-center surface">
        <p className="text-sm text-[var(--ink-muted)]">No scenario comparisons recorded yet.</p>
        <button
          type="button"
          onClick={handleRerun}
          className="mt-3 px-4 py-2 text-xs font-medium bg-[var(--fire)] text-white cursor-pointer"
        >
          Run Fair A/B/C Comparison
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">
            Fair Scenario Comparison
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            {cmp.comparisonId} · Dataset <span className="font-mono text-[var(--ink)]">{cmp.datasetVersionId}</span> · Seed{" "}
            <span className="font-mono text-[var(--ink)]">{cmp.randomSeed}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {comparisons.length > 1 && (
            <select
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              className="px-2.5 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)]"
            >
              {comparisons.map((c, idx) => (
                <option key={c.comparisonId} value={idx}>
                  {c.comparisonId} (seed {c.randomSeed})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={running}
            onClick={handleRerun}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            {running ? "Running A/B/C..." : "Re-Run Fair A/B/C"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--rule)]">
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Baseline A Burned Area
          </p>
          <p className="text-2xl font-display font-bold tnum text-[var(--fire)] mt-1">
            {cmp.baselineBurnedHa} ha
          </p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
            No suppression intervention (L0)
          </p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Basic Dispatch B vs A
          </p>
          <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
            {cmp.basicBurnReductionPct !== null ? `${cmp.basicBurnReductionPct}%` : "N/A"}
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            {cmp.runs[1]?.burnedHectares} ha final impacted
          </p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            Optimised L3 C vs A
          </p>
          <p className="text-2xl font-display font-bold tnum text-[var(--sage-strong)] mt-1">
            {cmp.optimisedBurnReductionPct !== null ? `${cmp.optimisedBurnReductionPct}%` : "N/A"}
          </p>
          <p className="text-[11px] font-mono tnum text-[var(--ink-muted)] mt-0.5">
            {cmp.runs[2]?.burnedHectares} ha final · {cmp.optimisedVsBasicReductionPct ?? "N/A"}% vs B
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface p-4">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
            Burned Area Trajectory (A vs B vs C)
          </h2>
          <EChartBox option={curvesOption} height={260} dark={dark} />
        </section>
        <section className="surface p-4">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
            Raw Metric Trade-Offs
          </h2>
          <EChartBox option={burnedBarOption} height={260} dark={dark} />
        </section>
      </div>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
          Persisted Raw Metrics
        </h2>
        <table className="w-full text-xs font-mono tnum">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 font-medium">Run / Strategy</th>
              <th className="py-2 font-medium text-right">Burned (ha)</th>
              <th className="py-2 font-medium text-right">Contained</th>
              <th className="py-2 font-medium text-right">Resources</th>
              <th className="py-2 font-medium text-right">Travel (m)</th>
              <th className="py-2 font-medium text-right">Utilisation</th>
              <th className="py-2 font-medium text-right">Asset Exp.</th>
              <th className="py-2 font-medium text-right">Objective J</th>
              <th className="py-2 font-medium text-right">Runtime (ms)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {cmp.runs.map((m) => (
              <tr key={m.runId} className="hover:bg-[var(--bg-subtle)] transition-colors">
                <td className="py-2.5 font-sans">
                  <button
                    type="button"
                    onClick={() => onSelectRun(m.runId)}
                    className="text-left text-[var(--fire)] hover:underline font-medium cursor-pointer"
                  >
                    {m.strategyId}
                  </button>
                  <div className="text-[10px] font-mono text-[var(--ink-muted)]">{m.runId}</div>
                </td>
                <td className="py-2.5 text-right">{m.burnedHectares}</td>
                <td className="py-2.5 text-right">{m.contained ? `Yes (${m.containmentTimeMin}m)` : "Active"}</td>
                <td className="py-2.5 text-right">{m.totalResourceConsumed}</td>
                <td className="py-2.5 text-right">{Math.round(m.totalTravelDistanceM)}</td>
                <td className="py-2.5 text-right">{m.unitUtilisationPct}%</td>
                <td className="py-2.5 text-right">{m.assetExposureScore}</td>
                <td className="py-2.5 text-right font-semibold">{m.objectiveScoreJ}</td>
                <td className="py-2.5 text-right">{m.wallClockRuntimeMs}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[11px] text-[var(--ink-muted)]">{cmp.methodologyNote}</p>
      </section>

      {windShiftComparison && (
        <section className="surface p-4 space-y-3 border-l-2 border-l-[var(--fire)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Mission 01 Checkpoint Fork — Original Static vs Dynamic Adapted
              </h2>
              <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                {windShiftComparison.comparisonId} · Forked @ T+{windShiftComparison.checkpointMinutes}m (tick{" "}
                {windShiftComparison.checkpointTick}) · Hash {windShiftComparison.checkpointHash.slice(0, 10)}
              </p>
            </div>
            <span className="text-[11px] font-mono text-[var(--sage-strong)]">
              {windShiftComparison.fairnessVerified ? "FAIRNESS VERIFIED" : "CHECK INVARIANTS"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono tnum">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-2 font-medium">Branch</th>
                  <th className="py-2 font-medium text-right">+Δ Burned (ha)</th>
                  <th className="py-2 font-medium text-right">Replan (ms)</th>
                  <th className="py-2 font-medium text-right">Δ Resource</th>
                  <th className="py-2 font-medium text-right">Δ Travel (m)</th>
                  <th className="py-2 font-medium text-right">Util %</th>
                  <th className="py-2 font-medium text-right">Front Cov</th>
                  <th className="py-2 font-medium text-right">Obj J</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {[windShiftComparison.baselineBranch, windShiftComparison.adaptiveBranch].map((b) => (
                  <tr key={b.branchId}>
                    <td className="py-2 font-sans font-medium text-[var(--ink)]">{b.label}</td>
                    <td className="py-2 text-right">{b.metrics.additionalBurnedHectares}</td>
                    <td className="py-2 text-right">{b.metrics.replanningLatencyMs}</td>
                    <td className="py-2 text-right">{b.metrics.resourceConsumptionDelta}</td>
                    <td className="py-2 text-right">{Math.round(b.metrics.totalAdditionalTravelM)}</td>
                    <td className="py-2 text-right">{b.metrics.unitUtilisationPct}%</td>
                    <td className="py-2 text-right">{b.metrics.frontCoveragePct}%</td>
                    <td className="py-2 text-right font-semibold">{b.metrics.objectiveScoreJ}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)]">{windShiftComparison.methodologyNote}</p>
        </section>
      )}
    </div>
  );
}
