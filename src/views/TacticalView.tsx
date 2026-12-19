import React, { useMemo } from "react";
import { SimulationRun } from "../core/contracts";
import { EChartBox } from "../components/EChartBox";

interface TacticalViewProps {
  activeRun: SimulationRun;
  dark: boolean;
}

export function TacticalView({ activeRun, dark }: TacticalViewProps) {
  const units = activeRun.latestSnapshot.units;

  const capOption = useMemo(() => {
    return {
      grid: { left: 48, right: 16, top: 24, bottom: 28 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: units.map((u) => u.unitId) },
      yAxis: { type: "value", name: "cap", nameGap: 8 },
      series: [
        {
          name: "Remaining",
          type: "bar",
          stack: "cap",
          data: units.map((u) => Math.round(u.remainingCapacity)),
          itemStyle: { color: dark ? "#8aa288" : "#4a5e49" },
        },
        {
          name: "Consumed",
          type: "bar",
          stack: "cap",
          data: units.map((u) => Math.round(u.operationalCapacity - u.remainingCapacity)),
          itemStyle: { color: dark ? "#f97316" : "#ea580c" },
        },
      ],
    };
  }, [units, dark]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4">
        <h1 className="text-xl font-bold font-display text-[var(--ink)]">Tactical Operations</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Operational firefighting units for <span className="font-mono text-[var(--ink)]">{activeRun.runId}</span> ({activeRun.strategyId}). All movement respects A* terrain passability, capacity, and cooldown constraints.
        </p>
      </div>

      {units.length === 0 ? (
        <div className="p-6 surface text-xs text-[var(--ink-muted)]">
          No operational units are deployed under the <span className="font-mono">NO_INTERVENTION</span> strategy. Select Scenario B or C to inspect active unit deployments.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 surface p-4 overflow-x-auto">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">Unit Fleet Status</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    <th className="py-2 font-medium">Unit</th>
                    <th className="py-2 font-medium">Profile</th>
                    <th className="py-2 font-medium">Front</th>
                    <th className="py-2 font-medium">State</th>
                    <th className="py-2 font-medium text-right">Pos (R,C)</th>
                    <th className="py-2 font-medium text-right">Capacity</th>
                    <th className="py-2 font-medium text-right">Cooldown</th>
                    <th className="py-2 font-medium text-right">Travel (m)</th>
                    <th className="py-2 font-medium text-right">Suppressed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
                  {units.map((u) => {
                    const isFailed = Boolean(u.failed) || u.state === "UNAVAILABLE";
                    return (
                      <tr key={u.unitId} className={isFailed ? "bg-[var(--fire-soft)]/50" : ""}>
                        <td className="py-2 font-sans font-medium text-[var(--ink)]">
                          {u.unitId} <span className="text-[var(--ink-muted)] font-normal">· {u.callsign}</span>
                          {isFailed && (
                            <div className="text-[10px] font-mono text-red-500">
                              FAILED{u.failedAtMin !== undefined && u.failedAtMin !== null ? ` @ T+${u.failedAtMin}m` : ""}{u.failureReason ? ` · ${u.failureReason}` : ""}
                            </div>
                          )}
                        </td>
                        <td className="py-2 text-[var(--ink-muted)]">{u.movementProfile}</td>
                        <td className="py-2 text-[var(--ink-secondary)]">{u.frontId ?? "—"}</td>
                        <td
                          className={`py-2 font-semibold ${
                            isFailed
                              ? "text-red-500"
                              : u.state === "SUPPRESSING"
                                ? "text-[var(--fire)]"
                                : "text-[var(--sage-strong)]"
                          }`}
                        >
                          {u.state}
                        </td>
                        <td className="py-2 text-right">({u.position.row}, {u.position.col})</td>
                        <td className="py-2 text-right">{u.remainingCapacity.toFixed(1)} / {u.operationalCapacity}</td>
                        <td className="py-2 text-right">{u.cooldownRemainingMin > 0 ? `${u.cooldownRemainingMin}m` : "—"}</td>
                        <td className="py-2 text-right">{Math.round(u.totalTravelM)}</td>
                        <td className="py-2 text-right">{u.cellsSuppressed}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <section className="surface p-4">
              <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">Resource Capacity</h2>
              <EChartBox option={capOption} height={220} dark={dark} />
            </section>
          </div>

          <section className="surface p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
              Assignment Decision Trace ({activeRun.assignments.length})
            </h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-2 font-medium">ID</th>
                  <th className="py-2 font-medium">Time</th>
                  <th className="py-2 font-medium">Unit</th>
                  <th className="py-2 font-medium">Target</th>
                  <th className="py-2 font-medium text-right">Route (m)</th>
                  <th className="py-2 font-medium">Solver Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
                {activeRun.assignments.slice().reverse().slice(0, 20).map((a) => (
                  <tr key={a.assignmentId}>
                    <td className="py-2 text-[var(--ink-secondary)]">{a.assignmentId}</td>
                    <td className="py-2 text-[var(--ink-muted)]">T+{a.simulatedMinutes}m</td>
                    <td className="py-2 text-[var(--fire)] font-semibold">{a.unitId}</td>
                    <td className="py-2">({a.target.row}, {a.target.col})</td>
                    <td className="py-2 text-right tnum">{Math.round(a.routeDistanceM)}</td>
                    <td className="py-2 font-sans text-[var(--ink-secondary)]">{a.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="surface p-4 overflow-x-auto">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
              Unit State Transition History ({activeRun.unitHistory.length})
            </h2>
            <div className="max-h-[260px] overflow-y-auto space-y-1.5 text-xs">
              {activeRun.unitHistory.slice().reverse().slice(0, 30).map((h, i) => (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-1.5 font-mono text-[11px]">
                  <span>
                    <span className="text-[var(--ink-muted)]">T+{h.simulatedMinutes}m</span>{" "}
                    <span className="text-[var(--fire)]">{h.unitId}</span>{" "}
                    {h.previousState} → <span className="font-semibold text-[var(--ink)]">{h.newState}</span>
                  </span>
                  <span className="font-sans text-[var(--ink-muted)]">{h.reason}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
