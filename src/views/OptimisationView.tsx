import React, { useState } from "react";
import { Sliders } from "lucide-react";
import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";

interface OptimisationViewProps {
  datasetVersionId: string;
  onRunComparisonWithWeights: (payload: Record<string, unknown>) => Promise<void>;
}

export function OptimisationView({ datasetVersionId, onRunComparisonWithWeights }: OptimisationViewProps) {
  const [weights, setWeights] = useState({ ...DEFAULT_OBJECTIVE_WEIGHTS });
  const [reserveUnitCount, setReserveUnitCount] = useState(1);
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4">
        <h1 className="text-xl font-bold font-display text-[var(--ink)]">Optimisation Lab</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Configure objective function <span className="font-mono text-[var(--ink)]">J = wA·A_burned + wT·T_contain + wR·R_used + wD·D_travel + wV·V_exposure</span>.
        </p>
      </div>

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
            <div className="p-3 border border-[var(--rule)] bg-[var(--bg-terrain)] opacity-85">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--ink-secondary)]">
                  L4 · Receding-Horizon CP-SAT / OR-Tools
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-muted)]">DEFERRED</span>
              </div>
              <p className="text-[var(--ink-muted)] mt-1">
                Planned Python OR-Tools service boundary for multi-step coupled routing and replenishment scheduling.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
