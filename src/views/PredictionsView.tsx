import React, { useEffect, useMemo, useState } from "react";
import { Brain, Cpu, Sparkles } from "lucide-react";
import { SimulationRun } from "../core/contracts";
import { EChartBox } from "../components/EChartBox";
import {
  AnalystReport,
  api,
  type MlSpreadPredictionPayload,
  type MlStatusPayload,
} from "../lib/api";

interface PredictionsViewProps {
  activeRun: SimulationRun;
  riskLayer: number[];
  dark: boolean;
}

export function PredictionsView({ activeRun, riskLayer, dark }: PredictionsViewProps) {
  const [question, setQuestion] = useState(
    "Which zones show the highest ignition risk and why did the fire front propagate north-east?",
  );
  const [report, setReport] = useState<AnalystReport | null>(null);
  const [loading, setLoading] = useState(false);

  const [mlStatus, setMlStatus] = useState<MlStatusPayload | null>(null);
  const [mlPred, setMlPred] = useState<MlSpreadPredictionPayload | null>(null);
  const [modelChoice, setModelChoice] = useState<"mlp_2layer" | "logistic_l2">("mlp_2layer");
  const [runningMl, setRunningMl] = useState(false);

  useEffect(() => {
    api
      .getMlStatus()
      .then((res) => setMlStatus(res))
      .catch(() => setMlStatus(null));
  }, []);

  const runLiveMl = async (choice = modelChoice) => {
    setRunningMl(true);
    try {
      const pred = await api.predictSpreadMl(activeRun.runId, undefined, choice);
      setMlPred(pred);
    } catch {
      setMlPred(null);
    } finally {
      setRunningMl(false);
    }
  };

  useEffect(() => {
    void runLiveMl(modelChoice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRun.runId, modelChoice]);

  const histogramOption = useMemo(() => {
    const bins = new Array<number>(10).fill(0);
    for (const r of riskLayer) {
      const b = Math.min(9, Math.max(0, Math.floor(r * 10)));
      bins[b]++;
    }
    return {
      grid: { left: 48, right: 16, top: 24, bottom: 30 },
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: ["0–10%", "10–20%", "20–30%", "30–40%", "40–50%", "50–60%", "60–70%", "70–80%", "80–90%", "90–100%"],
      },
      yAxis: { type: "value", name: "cells", nameGap: 8 },
      series: [
        {
          name: "Cells",
          type: "bar",
          data: bins.map((v, i) => ({
            value: v,
            itemStyle: {
              color:
                i >= 7
                  ? dark
                    ? "#f97316"
                    : "#ea580c"
                  : i >= 4
                    ? dark
                      ? "#8aa288"
                      : "#4a5e49"
                    : dark
                      ? "#3f463e"
                      : "#b8bdb2",
            },
          })),
        },
      ],
    };
  }, [riskLayer, dark]);

  const featImportanceOption = useMemo(() => {
    const items = (mlStatus?.ndwsSpreadModel?.featureImportance ?? []).slice(0, 10).reverse();
    if (!items.length) return {};
    return {
      grid: { left: 132, right: 20, top: 16, bottom: 26 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "value", name: "β weight", nameGap: 8 },
      yAxis: {
        type: "category",
        data: items.map((i) => i.feature),
        axisLabel: { fontSize: 10, color: dark ? "#a8b0a5" : "#444" },
      },
      series: [
        {
          type: "bar",
          barWidth: "56%",
          data: items.map((i) => ({
            value: i.weight,
            itemStyle: {
              color: i.weight >= 0 ? (dark ? "#f97316" : "#ea580c") : dark ? "#6e946c" : "#4a6b48",
            },
          })),
        },
      ],
    };
  }, [mlStatus, dark]);

  const highRiskCount = riskLayer.filter((v) => v >= 0.7).length;
  const modRiskCount = riskLayer.filter((v) => v >= 0.4 && v < 0.7).length;
  const reachableCells = activeRun.latestSnapshot.arrivalTimeMin.filter((v) => v !== null).length;
  const ndws = mlStatus?.ndwsSpreadModel;
  const unk = mlStatus?.unknownDataClassifier;
  const fwi = mlStatus?.fwiBenchmarks;

  const askAnalyst = async () => {
    setLoading(true);
    try {
      const res = await api.askAnalyst(activeRun.runId, question);
      setReport(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Predictive Intelligence &amp; ML Models</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Calibrated supervised ML trained on cleaned NDWS satellite wildfire chips + real UCI benchmarks + deterministic ignition/arrival physics.
          </p>
        </div>
        <div className="inline-flex items-center gap-1 p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[11px] font-mono">
          {(["mlp_2layer", "logistic_l2"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModelChoice(m)}
              className={`px-2.5 py-1 rounded-full cursor-pointer ${
                modelChoice === m
                  ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              {m === "mlp_2layer" ? "MLP 18→32→1" : "LogReg L2"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--rule)]">
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">High Ignition Risk (≥70%)</p>
          <p className="text-2xl font-display font-bold tnum text-[var(--fire)] mt-1">{highRiskCount} ha</p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Deterministic score</p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Moderate Risk (40–70%)</p>
          <p className="text-2xl font-display font-bold tnum text-[var(--sage-strong)] mt-1">{modRiskCount} ha</p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Fuel &amp; slope weighted</p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">180 min Arrival Cone</p>
          <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">{reachableCells} ha</p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">Physics Dijkstra forecast</p>
        </div>
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Supervised ML Status</p>
          <p className={`text-sm font-mono font-semibold mt-2 ${mlStatus?.ready ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
            {mlStatus?.ready ? "TRAINED · NDWS + UCI" : "NOT TRAINED"}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
            {ndws
              ? `${ndws.trainChips} train / ${ndws.testChipsEvaluated} test chips (${ndws.testPixelsEvaluated.toLocaleString()} px)`
              : "Run scripts/train_ml_models.py"}
          </p>
        </div>
      </div>

      {/* Live ML Spread Inference on Active Run */}
      {mlPred?.available && (
        <section className="surface p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
                <Brain className="w-4 h-4 text-[var(--fire)]" />
                Live ML Next-Day Spread Inference — {activeRun.runId}
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] font-mono mt-0.5">
                {mlPred.modelVersion} · {mlPred.modelUsed} · thr={mlPred.threshold} · {mlPred.inferenceMs} ms native TS
              </p>
            </div>
            <button
              type="button"
              onClick={() => void runLiveMl(modelChoice)}
              disabled={runningMl}
              className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
            >
              {runningMl ? "Scoring…" : "Re-score 4,096 Cells"}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="text-[10px] text-[var(--ink-muted)] block">PREDICTED FIRE CELLS</span>
              <span className="text-lg font-bold text-[var(--fire)]">{mlPred.predictedFireCells}</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="text-[10px] text-[var(--ink-muted)] block">EXPECTED BURN (Σp)</span>
              <span className="text-lg font-bold text-[var(--ink)]">{mlPred.expectedBurnAreaHa} ha</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="text-[10px] text-[var(--ink-muted)] block">PEAK PIXEL PROB</span>
              <span className="text-lg font-bold text-[var(--ink)]">{(mlPred.maxProbability * 100).toFixed(1)}%</span>
            </div>
            <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)]">
              <span className="text-[10px] text-[var(--ink-muted)] block">MEAN GRID PROB</span>
              <span className="text-lg font-bold text-[var(--sage-strong)]">{(mlPred.meanProbability * 100).toFixed(2)}%</span>
            </div>
          </div>
          <p className="text-[10px] text-[var(--ink-muted)]">{mlPred.note}</p>
        </section>
      )}

      {/* Held-Out NDWS Model Comparison + Feature Importance */}
      {ndws && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 surface p-4 space-y-3 overflow-x-auto">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[var(--sage)]" />
              Held-Out Test Benchmark (NDWS, -1 Masked, Deduped)
            </h2>
            <table className="w-full text-[11px] font-mono">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase text-[var(--ink-muted)]">
                  <th className="py-1.5 pr-2">Model</th>
                  <th className="py-1.5 pr-2 text-right">PR-AUC</th>
                  <th className="py-1.5 pr-2 text-right">ROC-AUC</th>
                  <th className="py-1.5 pr-2 text-right">F1</th>
                  <th className="py-1.5 pr-2 text-right">P / R</th>
                  <th className="py-1.5 text-right">Brier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] tnum">
                {[
                  { name: "Persistence Baseline", m: ndws.metrics.persistenceBaseline },
                  { name: "LogReg L2 (18 feat)", m: ndws.metrics.logisticL2 },
                  { name: "MLP 18→32→1 (winner)", m: ndws.metrics.mlp2Layer },
                ].map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 pr-2 font-sans font-medium text-[var(--ink)]">{row.name}</td>
                    <td className="py-2 pr-2 text-right text-[var(--fire)] font-semibold">{row.m.prAuc.toFixed(4)}</td>
                    <td className="py-2 pr-2 text-right text-[var(--ink)]">{row.m.rocAuc.toFixed(4)}</td>
                    <td className="py-2 pr-2 text-right text-[var(--sage-strong)]">{row.m.f1.toFixed(4)}</td>
                    <td className="py-2 pr-2 text-right text-[var(--ink-secondary)]">
                      {row.m.precision.toFixed(2)} / {row.m.recall.toFixed(2)}
                    </td>
                    <td className="py-2 text-right text-[var(--ink-muted)]">{row.m.brierScore.toFixed(5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[10px] font-mono text-[var(--ink-muted)]">
              MLP 95% Bootstrap CI — PR-AUC [{ndws.metrics.mlpTestBootstrap95CI.prAuc.join(", ")}] · ROC-AUC [{ndws.metrics.mlpTestBootstrap95CI.rocAuc.join(", ")}] · True base rate {(ndws.trueBaseRate * 100).toFixed(2)}%
            </p>
            <div className="pt-2 border-t border-[var(--rule)] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono">
              {Object.entries(ndws.metrics.slices).map(([sliceName, sm]) => (
                <div key={sliceName} className="p-2 border border-[var(--rule)] bg-[var(--bg-canvas)]">
                  <div className="text-[var(--ink-muted)] truncate">{sliceName}</div>
                  <div className="text-[var(--ink)] mt-0.5">PR {sm.prAuc.toFixed(3)} · F1 {sm.f1.toFixed(3)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-5 surface p-4">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
              Standardized Feature Importances (LogReg β)
            </h2>
            <EChartBox option={featImportanceOption} height={240} dark={dark} />
          </div>
        </section>
      )}

      {/* Unknown Dataset Identifier & UCI Historical Benchmarks */}
      {(unk || fwi) && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {unk && (
            <div className="xl:col-span-7 surface p-4 space-y-2 text-xs">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Unknown Dataset ML Identifier ({unk.classes.length} classes · {unk.modelVersion})
              </h2>
              <p className="text-[11px] font-mono text-[var(--ink-muted)]">
                Split: {unk.splitCounts.train} train / {unk.splitCounts.val} val / {unk.splitCounts.test} test · Naive Bayes Acc: {(unk.metrics.naiveBayesTestAccuracy * 100).toFixed(1)}% · Softmax Acc: {(unk.metrics.softmaxTestAccuracy * 100).toFixed(1)}% · Macro-F1: {unk.metrics.softmaxMacroF1.toFixed(4)}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px]">
                {Object.entries(unk.metrics.perClass).map(([cls, m]) => (
                  <div key={cls} className="p-2 border border-[var(--rule)] bg-[var(--bg-canvas)]">
                    <div className="text-[var(--ink)] truncate" title={cls}>{cls}</div>
                    <div className="text-[var(--sage-strong)] mt-0.5">F1 {m.f1.toFixed(2)} (n={m.support})</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {fwi && (
            <div className="xl:col-span-5 surface p-4 space-y-2 text-xs">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                UCI Historical Wildfire Benchmarks
              </h2>
              <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)] font-mono text-[11px] space-y-0.5">
                <div className="font-sans font-semibold text-[var(--ink)]">
                  Algerian Ignition Classifier ({fwi.algerianIgnition.rows} rows)
                </div>
                <div className="text-[var(--sage-strong)]">
                  ROC-AUC {fwi.algerianIgnition.testMetrics.rocAuc.toFixed(3)} · F1 {fwi.algerianIgnition.testMetrics.f1.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-muted)]">
                  Majority baseline acc: {(fwi.algerianIgnition.majorityBaselineAccuracy * 100).toFixed(1)}%
                </div>
              </div>
              <div className="p-2.5 border border-[var(--rule)] bg-[var(--bg-canvas)] font-mono text-[11px] space-y-0.5">
                <div className="font-sans font-semibold text-[var(--ink)]">
                  Montesinho Burned Area Ridge ({fwi.montesinhoBurnedArea.rows} rows)
                </div>
                <div className="text-[var(--ink)]">
                  RMSE {fwi.montesinhoBurnedArea.testRmseLogHa} log-ha (base {fwi.montesinhoBurnedArea.meanBaselineRmseLogHa}) · MAE {fwi.montesinhoBurnedArea.testMaeLogHa}
                </div>
                <div className="text-[10px] text-[var(--ink-muted)]">
                  R² {fwi.montesinhoBurnedArea.testR2} (reflects known heavy-tail skew)
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      <section className="surface p-4">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
          Spatial Ignition-Risk Distribution (4,096 cells)
        </h2>
        <EChartBox option={histogramOption} height={220} dark={dark} />
      </section>

      <section className="surface p-4 space-y-3">
        <div>
          <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
            Fireline Analyst (Schema-Constrained Explanation)
          </h2>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Routes to server-side Gemini Interactions API when configured; falls back explicitly to local deterministic analyst offline. Never alters physics state.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1 px-3 py-2 text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={askAnalyst}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loading ? "Analysing..." : "Generate Explanation"}
          </button>
        </div>

        {report && (
          <div className="surface-subtle p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--ink)]">
                Risk Class: <span className="font-mono text-[var(--fire)]">{report.riskClass}</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {report.providerUsed} · {report.modelId} · {report.latencyMs} ms
                {report.fallbackUsed ? " · fallback" : ""}
              </span>
            </div>
            <p className="text-[var(--ink)] leading-relaxed">{report.explanation}</p>
            <div className="text-[11px] text-[var(--ink-muted)] space-y-0.5 pt-1">
              <p>Factors: {report.primaryFactors.join(", ")}</p>
              <p>Limitations: {report.limitations.join(" · ")}</p>
              <p className="font-mono">Evidence Refs: {report.evidenceRefs.join(", ")}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
