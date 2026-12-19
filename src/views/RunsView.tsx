import React from "react";
import { Map as MapIcon } from "lucide-react";
import type { RunSummaryItem } from "../lib/api";

interface RunsViewProps {
  runs: RunSummaryItem[];
  activeRunId: string | null;
  onSelectRun: (runId: string, openMap?: boolean) => void;
}

export function RunsView({ runs, activeRunId, onSelectRun }: RunsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Simulation Runs</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Persisted deterministic simulation executions stored locally with config hash, seed, and 10-minute checkpoints.
          </p>
        </div>
        <span className="text-xs font-mono tnum text-[var(--ink-muted)]">
          {runs.length} recorded run{runs.length === 1 ? "" : "s"}
        </span>
      </div>

      {runs.length === 0 ? (
        <div className="p-8 text-center surface text-xs text-[var(--ink-muted)]">
          No simulation runs persisted yet. Create a scenario to execute your first deterministic run.
        </div>
      ) : (
        <section className="surface p-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-medium">Run ID</th>
                <th className="py-2 pr-3 font-medium">Scenario</th>
                <th className="py-2 pr-3 font-medium">Strategy</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 px-2 font-medium text-right">Seed</th>
                <th className="py-2 px-2 font-medium text-right">Ticks</th>
                <th className="py-2 px-2 font-medium text-right">Burned (ha)</th>
                <th className="py-2 px-2 font-medium text-right">Objective J</th>
                <th className="py-2 px-2 font-medium text-right">Config Hash</th>
                <th className="py-2 pl-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
              {runs.map((run) => {
                const isActive = run.runId === activeRunId;
                return (
                  <tr
                    key={run.runId}
                    className={
                      isActive
                        ? "bg-[var(--bg-terrain)]"
                        : "hover:bg-[var(--bg-subtle)] transition-colors"
                    }
                  >
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectRun(run.runId, false)}
                        className="text-left text-[var(--fire)] hover:underline font-medium cursor-pointer"
                      >
                        {run.runId}
                      </button>
                      {isActive && (
                        <span className="block text-[10px] font-sans text-[var(--ink-muted)]">
                          Active selection
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-sans text-[var(--ink)] max-w-[200px] truncate">
                      {run.scenarioName}
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">
                      {run.strategyId}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={
                          run.status === "COMPLETED"
                            ? "text-[var(--sage-strong)]"
                            : run.status === "FAILED"
                              ? "text-[var(--fire)]"
                              : "text-[var(--ink-muted)]"
                        }
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right text-[var(--ink-muted)]">
                      {run.randomSeed}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {run.currentTick}/{run.totalTicks}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[var(--fire)] font-semibold">
                      {run.metrics?.burnedHectares ?? run.latestSnapshot.summary.burnedHectares}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-[var(--ink)]">
                      {run.metrics?.objectiveScoreJ ?? "—"}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[var(--ink-muted)]">
                      {run.configHash.slice(0, 10)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectRun(run.runId, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] font-sans text-[11px] whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <MapIcon className="w-3 h-3" />
                        Open Map
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
