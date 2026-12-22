// Multi-Seed Reproducible Core Benchmark (CORE-BLACKOUT-64X64).
// Executes N=10 matched deterministic seeds across all 4 strategies:
//   NO_INTERVENTION (L0), GREEDY_NEAREST (L1), PRIORITY_WEIGHTED_L2 (L2), OPTIMISED_L3 (L3)
// plus N=5 checkpoint-forked mid-flight Wind-Shift disruption comparisons.
// Writes verified output to storage/datasets/blackout/outputs/core_benchmark_report.json.

import fs from "fs";
import path from "path";
import type { DispatchStrategyId, RunMetrics } from "../src/core/contracts";
import { executeFullSimulation } from "../src/core/physics";
import {
  applyWindShiftDisruption,
  createWindShiftSession,
  runFairWindShiftComparison,
  stepSessionTick,
} from "../src/core/windShiftMission";
import { buildCoreBaselineScenario, CORE_DATASET_ID, loadCoreBlackoutDataset, loadCoreBlackoutUnits } from "../server/coreDataset";

const OUT_PATH = path.resolve(
  process.cwd(),
  "storage",
  "datasets",
  "blackout",
  "outputs",
  "core_benchmark_report.json",
);

const SEEDS = [41027, 42019, 43013, 44017, 45007, 46021, 47017, 48023, 49009, 50021];
const WS_SEEDS = [41027, 42019, 43013, 44017, 45007];
const STRATEGIES: DispatchStrategyId[] = [
  "NO_INTERVENTION",
  "GREEDY_NEAREST",
  "PRIORITY_WEIGHTED_L2",
  "OPTIMISED_L3",
];

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
}
function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}
function r2(n: number): number {
  return Number(n.toFixed(2));
}
function r3(n: number): number {
  return Number(n.toFixed(3));
}

function summarizeStrategy(rows: Array<{ seed: number; metrics: RunMetrics }>) {
  const burned = rows.map((r) => r.metrics.burnedHectares);
  const contain = rows.map((r) => r.metrics.containmentTimeMin ?? r.metrics.simulatedMinutes);
  const travel = rows.map((r) => r.metrics.totalTravelDistanceM);
  const exposure = rows.map((r) => r.metrics.assetExposureScore);
  const obj = rows.map((r) => r.metrics.objectiveScoreJ);
  const containedCount = rows.filter((r) => r.metrics.containmentTimeMin !== null).length;
  return {
    nSeeds: rows.length,
    containedRuns: containedCount,
    burnedHa: { mean: r2(mean(burned)), std: r2(std(burned)), min: r2(Math.min(...burned)), max: r2(Math.max(...burned)) },
    containmentMin: { mean: r2(mean(contain)), std: r2(std(contain)), min: r2(Math.min(...contain)), max: r2(Math.max(...contain)) },
    travelDistanceM: { mean: r2(mean(travel)), std: r2(std(travel)), min: r2(Math.min(...travel)), max: r2(Math.max(...travel)) },
    assetExposure: { mean: r2(mean(exposure)), std: r2(std(exposure)) },
    objectiveJ: { mean: r2(mean(obj)), std: r2(std(obj)) },
  };
}

function main() {
  const ds = loadCoreBlackoutDataset();
  if (!ds) throw new Error("CORE-BLACKOUT-64X64 dataset files missing");
  const units = loadCoreBlackoutUnits();
  const byStrategy: Record<string, Array<{ seed: number; metrics: RunMetrics }>> = {};
  for (const st of STRATEGIES) byStrategy[st] = [];

  const perSeedRows: Array<{
    seed: number;
    strategyId: DispatchStrategyId;
    burnedHa: number;
    containmentMin: number | null;
    travelDistanceM: number;
    assetExposure: number;
    objectiveJ: number;
  }> = [];

  // Duration 360 min (36 ticks × 10 min = 6h) captures full expansion reaching perimeter assets on 64×64 core grid.
  const DURATION_MIN = 360;
  for (const seed of SEEDS) {
    const base = buildCoreBaselineScenario(seed, DURATION_MIN);
    for (const strategyId of STRATEGIES) {
      const cfg = {
        ...base,
        scenarioId: `${base.scenarioId}-${strategyId}`,
        strategyId,
        units: units.map((u) => ({ ...u })),
      };
      const run = executeFullSimulation({
        runId: `BENCH-${seed}-${strategyId}`,
        dataset: ds,
        scenario: cfg,
      });
      const m = run.metrics!;
      byStrategy[strategyId].push({ seed, metrics: m });
      perSeedRows.push({
        seed,
        strategyId,
        burnedHa: r2(m.burnedHectares),
        containmentMin: m.containmentTimeMin,
        travelDistanceM: r2(m.totalTravelDistanceM),
        assetExposure: r2(m.assetExposureScore),
        objectiveJ: r2(m.objectiveScoreJ),
      });
    }
  }

  const summaries: Record<string, ReturnType<typeof summarizeStrategy>> = {};
  for (const st of STRATEGIES) summaries[st] = summarizeStrategy(byStrategy[st]);

  const l0 = summaries.NO_INTERVENTION;
  const l1 = summaries.GREEDY_NEAREST;
  const l3 = summaries.OPTIMISED_L3;
  const pct = (base: number, cur: number) => (base > 0 ? r2(((base - cur) / base) * 100) : 0);

  // Real strategy x reserve-policy Pareto sweep on seed 41027 (shows distinct Travel km vs Burned ha points).
  const sweepConfigs: Array<{ label: string; strategyId: DispatchStrategyId; reserveUnitCount: number }> = [
    { label: "L0 No Action", strategyId: "NO_INTERVENTION", reserveUnitCount: 0 },
    { label: "L1 Greedy (R=0)", strategyId: "GREEDY_NEAREST", reserveUnitCount: 0 },
    { label: "L2 Priority (R=0)", strategyId: "PRIORITY_WEIGHTED_L2", reserveUnitCount: 0 },
    { label: "L2 Priority (R=1)", strategyId: "PRIORITY_WEIGHTED_L2", reserveUnitCount: 1 },
    { label: "L2 Priority (R=2)", strategyId: "PRIORITY_WEIGHTED_L2", reserveUnitCount: 2 },
    { label: "L3 Optimised (R=0)", strategyId: "OPTIMISED_L3", reserveUnitCount: 0 },
    { label: "L3 Optimised (R=1)", strategyId: "OPTIMISED_L3", reserveUnitCount: 1 },
    { label: "L3 Optimised (R=2)", strategyId: "OPTIMISED_L3", reserveUnitCount: 2 },
  ];
  const paretoFrontier = sweepConfigs.map((sw) => {
    const base = buildCoreBaselineScenario(41027, DURATION_MIN);
    const run = executeFullSimulation({
      runId: `PARETO-${sw.label.replace(/\W+/g, "_")}`,
      dataset: ds,
      scenario: {
        ...base,
        strategyId: sw.strategyId,
        reserveUnitCount: sw.reserveUnitCount,
        units: units.map((u) => ({ ...u })),
      },
    });
    const m = run.metrics!;
    return {
      label: sw.label,
      strategyId: sw.strategyId,
      reserveUnitCount: sw.reserveUnitCount,
      burnedHa: r2(m.burnedHectares),
      containmentMin: m.containmentTimeMin ?? DURATION_MIN,
      travelDistanceKm: r3(m.totalTravelDistanceM / 1000),
      assetExposure: r2(m.assetExposureScore),
      objectiveJ: r2(m.objectiveScoreJ),
    };
  });

  // Checkpoint-forked Wind-Shift adaptability benchmark (N=5 seeds, 180° reversal mid-flight at tick 6).
  const wsDeltas: Array<{
    seed: number;
    baselineBurnedHa: number;
    adaptiveBurnedHa: number;
    burnedReductionPct: number;
    baselineTravelM: number;
    adaptiveTravelM: number;
    objectiveImprovement: number;
    invariantsPassed: boolean;
  }> = [];
  for (const seed of WS_SEEDS) {
    const baseSc = buildCoreBaselineScenario(seed, 240);
    const session = createWindShiftSession({
      missionId: `WS-BENCH-${seed}`,
      runId: `RUN-WS-BENCH-${seed}`,
      dataset: ds,
      scenario: baseSc,
      disruptionConfig: {
        eventAtMinute: 60,
        wind: { directionDeltaDeg: 180, speedMultiplier: 1.25 },
        failedUnitId: "U1",
        secondaryIgnition: { row: 24, col: 38 },
      },
    });
    for (let t = 0; t < 6; t++) stepSessionTick(ds, session);
    applyWindShiftDisruption(ds, session, undefined, true);
    const cmp = runFairWindShiftComparison(ds, session);
    const bArea = cmp.baselineBranch.metrics.finalBurnedHectares;
    const aArea = cmp.adaptiveBranch.metrics.finalBurnedHectares;
    wsDeltas.push({
      seed,
      baselineBurnedHa: r2(bArea),
      adaptiveBurnedHa: r2(aArea),
      burnedReductionPct: cmp.deltaBurnedPct ?? pct(bArea, aArea),
      baselineTravelM: r2(cmp.baselineBranch.metrics.totalTravelM),
      adaptiveTravelM: r2(cmp.adaptiveBranch.metrics.totalTravelM),
      objectiveImprovement: r2(cmp.deltaObjectiveJ),
      invariantsPassed: cmp.fairnessVerified,
    });
  }

  const report = {
    generatedAt: new Date().toISOString(),
    datasetId: CORE_DATASET_ID,
    gridSpec: "64x64 · 100 m · 10-min ticks",
    durationMinutes: DURATION_MIN,
    ignitionCell: "C2015 (row=31, col=31)",
    unitCount: units.length,
    seeds: SEEDS,
    strategies: summaries,
    deltas: {
      l3VsL0BurnReductionPct: pct(l0.burnedHa.mean, l3.burnedHa.mean),
      l3VsL1BurnReductionPct: pct(l1.burnedHa.mean, l3.burnedHa.mean),
      l3VsL0ContainmentReductionPct: pct(l0.containmentMin.mean, l3.containmentMin.mean),
      l3VsL1ContainmentReductionPct: pct(l1.containmentMin.mean, l3.containmentMin.mean),
      l3VsL1TravelReductionPct: pct(l1.travelDistanceM.mean, l3.travelDistanceM.mean),
      l3VsL0ExposureReductionPct: pct(l0.assetExposure.mean, l3.assetExposure.mean),
      l3VsL1ExposureReductionPct: pct(l1.assetExposure.mean, l3.assetExposure.mean),
      l3WinsVsL0: SEEDS.filter((_, i) => byStrategy.OPTIMISED_L3[i].metrics.burnedHectares <= byStrategy.NO_INTERVENTION[i].metrics.burnedHectares).length,
      l3WinsVsL1: SEEDS.filter((_, i) => byStrategy.OPTIMISED_L3[i].metrics.burnedHectares <= byStrategy.GREEDY_NEAREST[i].metrics.burnedHectares).length,
    },
    windShiftAdaptability: {
      nSeeds: WS_SEEDS.length,
      avgBurnReductionPct: r2(mean(wsDeltas.map((d) => d.burnedReductionPct))),
      avgBaselineBurnedHa: r2(mean(wsDeltas.map((d) => d.baselineBurnedHa))),
      avgAdaptiveBurnedHa: r2(mean(wsDeltas.map((d) => d.adaptiveBurnedHa))),
      allInvariantsPassed: wsDeltas.every((d) => d.invariantsPassed),
      rows: wsDeltas,
    },
    paretoFrontier,
    perSeedRows,
    units: units.map((u) => ({
      unitId: u.unitId,
      callsign: u.callsign,
      startCell: `C${String(u.startRow * 64 + u.startCol).padStart(4, "0")}`,
      speedMPerMin: u.movementSpeedMPerMin,
      capacityCells: Math.round(u.operationalCapacity / 10),
      cooldownMin: u.cooldownMin,
    })),
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2), "utf-8");

  console.log(`CORE BENCHMARK (${CORE_DATASET_ID}, N=${SEEDS.length} seeds, ${DURATION_MIN}m):`);
  for (const st of STRATEGIES) {
    const s = summaries[st];
    console.log(
      `  ${st.padEnd(20)} burned=${s.burnedHa.mean}±${s.burnedHa.std}ha | contain=${s.containmentMin.mean}±${s.containmentMin.std}m (${s.containedRuns}/${s.nSeeds}) | travel=${(s.travelDistanceM.mean / 1000).toFixed(2)}km | exp=${s.assetExposure.mean} | J=${s.objectiveJ.mean}`,
    );
  }
  console.log("DELTAS:", report.deltas);
  console.log("WIND-SHIFT:", {
    avgBurnReductionPct: report.windShiftAdaptability.avgBurnReductionPct,
    allInvariantsPassed: report.windShiftAdaptability.allInvariantsPassed,
  });
  console.log(`Saved -> ${OUT_PATH}`);
}

main();
