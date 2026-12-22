import React, { useEffect, useMemo, useState } from "react";
import { Download, ShieldCheck, Sliders, Wind } from "lucide-react";
import { EChartBox } from "../components/EChartBox";
import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";

interface MetricStat {
  mean: number;
  std: number;
  min?: number;
  max?: number;
}

interface CoreBenchmarkReport {
  generatedAt: string;
  datasetId: string;
  gridSpec: string;
  durationMinutes: number;
  ignitionCell: string;
  unitCount: number;
  seeds: number[];
  strategies: Record<
    string,
    {
      nSeeds: number;
      containedRuns: number;
      burnedHa: MetricStat;
      containmentMin: MetricStat;
      travelDistanceM: MetricStat;
      assetExposure: MetricStat;
      objectiveJ: MetricStat;
    }
  >;
  deltas: {
    l3VsL0BurnReductionPct: number;
    l3VsL1BurnReductionPct: number;
    l3VsL0ContainmentReductionPct: number;
    l3VsL1ContainmentReductionPct: number;
    l3VsL1TravelReductionPct: number;
    l3VsL0ExposureReductionPct: number;
    l3VsL1ExposureReductionPct: number;
    l3WinsVsL0: number;
    l3WinsVsL1: number;
  };
  windShiftAdaptability: {
    nSeeds: number;
    avgBurnReductionPct: number;
    avgBaselineBurnedHa: number;
    avgAdaptiveBurnedHa: number;
    allInvariantsPassed: boolean;
    rows: Array<{
      seed: number;
      baselineBurnedHa: number;
      adaptiveBurnedHa: number;
      burnedReductionPct: number;
      baselineTravelM: number;
      adaptiveTravelM: number;
      objectiveImprovement: number;
      invariantsPassed: boolean;
    }>;
  };
  paretoFrontier: Array<{
    label: string;
    burnedHa: number;
    containmentMin: number;
    travelDistanceKm: number;
    assetExposure: number;
    objectiveJ: number;
  }>;
  units: Array<{
    unitId: string;
    callsign: string;
    startCell: string;
    speedMPerMin: number;
    capacityCells: number;
    cooldownMin: number;
  }>;
}

interface OptimisationViewProps {
  datasetVersionId: string;
  dark: boolean;
  availableDatasetIds?: string[];
  onSelectDataset?: (id: string) => void;
  onRunComparisonWithWeights: (payload: Record<string, unknown>) => Promise<void>;
}

function downloadBlob(fileName: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function OptimisationView({
  datasetVersionId,
  dark,
  availableDatasetIds = [],
  onSelectDataset,
  onRunComparisonWithWeights,
}: OptimisationViewProps) {
  const [weights, setWeights] = useState({ ...DEFAULT_OBJECTIVE_WEIGHTS });
  const [reserveUnitCount, setReserveUnitCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [bench, setBench] = useState<CoreBenchmarkReport | null>(null);
  const [benchError, setBenchError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/v1/benchmarks/core")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: CoreBenchmarkReport) => {
        if (active) setBench(d);
      })
      .catch((err) => {
        if (active) setBenchError(err instanceof Error ? err.message : "Benchmark unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRun = async () => {
    setBusy(true);
    try {
      await onRunComparisonWithWeights({
        name: "Custom Weight Optimisation Sweep",
        datasetVersionId,
        reserveUnitCount,
        objectiveWeights: weights,
        randomSeed: 41027,
      });
    } finally {
      setBusy(false);
    }
  };

  const strategyChartOption = useMemo(() => {
    if (!bench) return {};
    const keys = ["NO_INTERVENTION", "GREEDY_NEAREST", "PRIORITY_WEIGHTED_L2", "OPTIMISED_L3"];
    const labels = ["L0 None", "L1 Greedy", "L2 Priority", "L3 Optimised"];
    return {
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#d4d4d8" : "#27272a", fontSize: 11 } },
      grid: { left: 48, right: 48, top: 36, bottom: 32 },
      xAxis: {
        type: "category",
        data: labels,
        axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 11 },
      },
      yAxis: [
        {
          type: "value",
          name: "Burned (ha)",
          nameTextStyle: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
          axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
          splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
        },
        {
          type: "value",
          name: "Travel (km)",
          nameTextStyle: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
          axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: "Mean Burned (ha)",
          type: "bar",
          data: keys.map((k) => bench.strategies[k]?.burnedHa.mean ?? 0),
          itemStyle: { color: "#ea580c", borderRadius: [3, 3, 0, 0] },
        },
        {
          name: "Mean Travel (km)",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 8,
          data: keys.map((k) => Number(((bench.strategies[k]?.travelDistanceM.mean ?? 0) / 1000).toFixed(2))),
          lineStyle: { color: "#38bdf8", width: 2.5 },
          itemStyle: { color: "#38bdf8" },
        },
      ],
    };
  }, [bench, dark]);

  const paretoOption = useMemo(() => {
    if (!bench) return {};
    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: (p: { data: { label: string; value: number[] } }) =>
          `${p.data.label}<br/>Travel: ${p.data.value[0]} km<br/>Burned: ${p.data.value[1]} ha<br/>Containment: ${p.data.value[2]} min`,
      },
      grid: { left: 48, right: 20, top: 24, bottom: 38 },
      xAxis: {
        type: "value",
        name: "Travel (km)",
        nameLocation: "middle",
        nameGap: 24,
        axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
        splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
      },
      yAxis: {
        type: "value",
        name: "Burned (ha)",
        axisLabel: { color: dark ? "#a1a1aa" : "#52525b", fontSize: 10 },
        splitLine: { lineStyle: { color: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" } },
      },
      series: [
        {
          type: "scatter",
          symbolSize: (val: number[]) => Math.max(12, Math.min(34, (val[2] ?? 120) / 7)),
          data: bench.paretoFrontier.map((pt) => ({
            label: pt.label,
            value: [pt.travelDistanceKm, pt.burnedHa, pt.containmentMin],
          })),
          label: {
            show: true,
            position: "top",
            formatter: (p: { data: { label: string } }) => p.data.label,
            color: dark ? "#e4e4e7" : "#27272a",
            fontSize: 10,
          },
          itemStyle: { color: "#10b981", borderColor: dark ? "#0f172a" : "#ffffff", borderWidth: 1.5 },
        },
      ],
    };
  }, [bench, dark]);

  const exportCsv = () => {
    if (!bench) return;
    const header = "strategy,n_seeds,burned_mean_ha,burned_std_ha,contain_mean_min,travel_mean_m,exposure_mean,objective_j";
    const rows = Object.entries(bench.strategies).map(([k, v]) =>
      [k, v.nSeeds, v.burnedHa.mean, v.burnedHa.std, v.containmentMin.mean, v.travelDistanceM.mean, v.assetExposure.mean, v.objectiveJ.mean].join(","),
    );
    downloadBlob("core_benchmark_summary.csv", [header, ...rows].join("\n"), "text/csv;charset=utf-8");
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Optimisation &amp; Core Benchmark Lab</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Objective <span className="font-mono text-[var(--ink)]">J = wA·A_burned + wT·T_contain + wR·R_used + wD·D_travel + wV·V_exposure</span>
            {" · "}Active dataset: <span className="font-mono text-[var(--fire)]">{datasetVersionId}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onSelectDataset && availableDatasetIds.includes("CORE-BLACKOUT-64X64") && datasetVersionId !== "CORE-BLACKOUT-64X64" && (
            <button
              type="button"
              onClick={() => onSelectDataset("CORE-BLACKOUT-64X64")}
              className="px-3 py-1.5 text-[11px] font-mono border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white transition-colors cursor-pointer"
            >
              Switch to CORE-BLACKOUT-64X64
            </button>
          )}
          {bench && (
            <>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => downloadBlob("core_benchmark_report.json", JSON.stringify(bench, null, 2), "application/json")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> JSON
              </button>
            </>
          )}
        </div>
      </div>

      {bench && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="surface p-4">
              <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs No-Action Burned</p>
              <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
                {bench.deltas.l3VsL0BurnReductionPct >= 0 ? "-" : "+"}
                {Math.abs(bench.deltas.l3VsL0BurnReductionPct).toFixed(1)}%
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {bench.strategies.OPTIMISED_L3.burnedHa.mean} vs {bench.strategies.NO_INTERVENTION.burnedHa.mean} ha ({bench.deltas.l3WinsVsL0}/{bench.seeds.length} wins)
              </p>
            </div>
            <div className="surface p-4">
              <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs Greedy Travel</p>
              <p className="text-xl font-bold font-mono text-sky-400 mt-1">
                {bench.deltas.l3VsL1TravelReductionPct >= 0 ? "-" : "+"}
                {Math.abs(bench.deltas.l3VsL1TravelReductionPct).toFixed(1)}%
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {(bench.strategies.OPTIMISED_L3.travelDistanceM.mean / 1000).toFixed(2)} vs {(bench.strategies.GREEDY_NEAREST.travelDistanceM.mean / 1000).toFixed(2)} km
              </p>
            </div>
            <div className="surface p-4">
              <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">L3 vs No-Action Exposure</p>
              <p className="text-xl font-bold font-mono text-amber-400 mt-1">
                {bench.deltas.l3VsL0ExposureReductionPct >= 0 ? "-" : "+"}
                {Math.abs(bench.deltas.l3VsL0ExposureReductionPct).toFixed(1)}%
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {bench.strategies.OPTIMISED_L3.assetExposure.mean} vs {bench.strategies.NO_INTERVENTION.assetExposure.mean} risk score
              </p>
            </div>
            <div className="surface p-4">
              <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Wind-Shift Adaptive (N={bench.windShiftAdaptability.nSeeds})</p>
              <p className="text-xl font-bold font-mono text-violet-400 mt-1">
                {bench.windShiftAdaptability.avgBurnReductionPct >= 0 ? "-" : "+"}
                {Math.abs(bench.windShiftAdaptability.avgBurnReductionPct).toFixed(1)}%
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                {bench.windShiftAdaptability.allInvariantsPassed ? "All invariants passed" : "Check invariants"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="surface p-5 space-y-2">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Core Multi-Seed Benchmark ({bench.datasetId}, N={bench.seeds.length} seeds, {bench.durationMinutes}m)
              </h2>
              <EChartBox option={strategyChartOption} height={260} dark={dark} />
            </section>
            <section className="surface p-5 space-y-2">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Pareto Frontier (Travel km vs. Burned ha · Bubble = Containment min)
              </h2>
              <EChartBox option={paretoOption} height={260} dark={dark} />
            </section>
          </div>
        </>
      )}

      {benchError && !bench && (
        <div className="surface p-3 text-xs font-mono text-[var(--ink-muted)]">
          Core multi-seed benchmark unavailable ({benchError}). Run <span className="text-[var(--ink)]">npx tsx scripts/benchmark_core_strategies.ts</span> to generate.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)]">
            <Sliders className="w-4 h-4 text-[var(--fire)]" />
            Objective Function Weights
          </h2>
          {(
            [
              ["wA", "Burned Area Weight (wA)", 0, 5, 0.1],
              ["wT", "Containment Time Weight (wT)", 0, 3, 0.05],
              ["wR", "Resource Consumption Weight (wR)", 0, 2, 0.05],
              ["wD", "Travel Distance Weight (wD)", 0, 0.05, 0.002],
              ["wV", "Asset Exposure Weight (wV)", 0, 8, 0.2],
            ] as Array<[keyof typeof weights, string, number, number, number]>
          ).map(([key, label, min, max, step]) => (
            <label key={key} className="block space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--ink-secondary)]">{label}</span>
                <span className="font-mono tnum text-[var(--fire)] font-semibold">{weights[key]}</span>
              </div>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={weights[key]}
                onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                className="w-full"
              />
            </label>
          ))}

          <label className="block space-y-1.5 text-xs pt-3 border-t border-[var(--rule)]">
            <div className="flex justify-between">
              <span className="text-[var(--ink-secondary)]">Reserve Units Held (Early Fire)</span>
              <span className="font-mono tnum text-[var(--fire)] font-semibold">{reserveUnitCount}</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={reserveUnitCount}
              onChange={(e) => setReserveUnitCount(Number(e.target.value))}
              className="w-full"
            />
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={handleRun}
            className="w-full py-2.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
          >
            {busy ? "Evaluating A/B/C..." : "Re-Run Optimised Comparison with Weights"}
          </button>
        </section>

        <section className="surface p-5 space-y-3">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)]">Optimisation Maturity Ladder</h2>
          <div className="space-y-2.5 text-xs">
            {Object.entries(STRATEGY_METADATA).map(([id, meta]) => (
              <div key={id} className="p-3 border border-[var(--rule)] bg-[var(--bg-subtle)]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--ink)]">
                    {meta.level} · {meta.label}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--sage-strong)]">IMPLEMENTED</span>
                </div>
                <p className="text-[var(--ink-muted)] mt-1">{meta.description}</p>
              </div>
            ))}
            <div className="p-3 border border-[var(--rule)] bg-[var(--bg-subtle)]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--ink)]">
                  L4 · Barrier-Free A* Submodular Counterfactual Portfolio (Blackout v4.1)
                </span>
                <span className="font-mono text-[10px] text-emerald-400">IMPLEMENTED</span>
              </div>
              <p className="text-[var(--ink-muted)] mt-1">
                Exact 8-neighbor rock-avoiding A* routing + phantom-free counterfactual rollout over 60m feasible horizon for U1–U6.
              </p>
            </div>
          </div>
        </section>
      </div>

      {bench && (
        <section className="surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)]">
              <Wind className="w-4 h-4 text-[var(--fire)]" />
              Core Fleet Constraints (resources.csv · U1–U6)
            </h2>
            <span className="text-[10px] font-mono text-[var(--ink-muted)]">Generated {bench.generatedAt.slice(0, 19)}Z</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-[var(--rule)] text-[var(--ink-muted)] text-left">
                  <th className="py-1.5 pr-3">Unit</th>
                  <th className="py-1.5 pr-3">Start Cell</th>
                  <th className="py-1.5 pr-3">Speed (m/min)</th>
                  <th className="py-1.5 pr-3">Capacity (cells)</th>
                  <th className="py-1.5">Cooldown (min)</th>
                </tr>
              </thead>
              <tbody>
                {bench.units.map((u) => (
                  <tr key={u.unitId} className="border-b border-[var(--rule)]/50">
                    <td className="py-1.5 pr-3 font-semibold text-[var(--ink)]">{u.unitId}</td>
                    <td className="py-1.5 pr-3">{u.startCell}</td>
                    <td className="py-1.5 pr-3">{u.speedMPerMin}</td>
                    <td className="py-1.5 pr-3">{u.capacityCells}</td>
                    <td className="py-1.5">{u.cooldownMin}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
