# Line-by-Line Atlas: `src/views/TacticalView.tsx`

- **File**: [`src/views/TacticalView.tsx`](../../src/views/TacticalView.tsx)
- **Total Lines**: `166`
- **Imports**: `3` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useMemo } from "react";`
- `L2–L2`: `import { SimulationRun } from "../core/contracts";`
- `L3–L3`: `import { EChartBox } from "../components/EChartBox";`

## Types, Interfaces & Enums
### interface `TacticalViewProps` (`L5–L8`)
- **Body (2 lines)**: `activeRun: SimulationRun;`, `dark: boolean;`

## Function, Class & Component Breakdown
### export function `TacticalView` (`L10–L10`, 1 lines)
```ts
export function TacticalView({ activeRun, dark }: TacticalViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useMemo } from "react";
   2 | import { SimulationRun } from "../core/contracts";
   3 | import { EChartBox } from "../components/EChartBox";
   4 | 
   5 | interface TacticalViewProps {
   6 |   activeRun: SimulationRun;
   7 |   dark: boolean;
   8 | }
   9 | 
  10 | export function TacticalView({ activeRun, dark }: TacticalViewProps) {
  11 |   const units = activeRun.latestSnapshot.units;
  12 | 
  13 |   const capOption = useMemo(() => {
  14 |     return {
  15 |       grid: { left: 48, right: 16, top: 24, bottom: 28 },
  16 |       tooltip: { trigger: "axis" },
  17 |       xAxis: { type: "category", data: units.map((u) => u.unitId) },
  18 |       yAxis: { type: "value", name: "cap", nameGap: 8 },
  19 |       series: [
  20 |         {
  21 |           name: "Remaining",
  22 |           type: "bar",
  23 |           stack: "cap",
  24 |           data: units.map((u) => Math.round(u.remainingCapacity)),
  25 |           itemStyle: { color: dark ? "#8aa288" : "#4a5e49" },
  26 |         },
  27 |         {
  28 |           name: "Consumed",
  29 |           type: "bar",
  30 |           stack: "cap",
  31 |           data: units.map((u) => Math.round(u.operationalCapacity - u.remainingCapacity)),
  32 |           itemStyle: { color: dark ? "#f97316" : "#ea580c" },
  33 |         },
  34 |       ],
  35 |     };
  36 |   }, [units, dark]);
  37 | 
  38 |   return (
  39 |     <div className="space-y-6">
  40 |       <div className="border-b border-[var(--rule)] pb-4">
  41 |         <h1 className="text-xl font-bold font-display text-[var(--ink)]">Tactical Operations</h1>
  42 |         <p className="text-xs text-[var(--ink-muted)] mt-1">
  43 |           Operational firefighting units for <span className="font-mono text-[var(--ink)]">{activeRun.runId}</span> ({activeRun.strategyId}). All movement respects A* terrain passability, capacity, and cooldown constraints.
  44 |         </p>
  45 |       </div>
  46 | 
  47 |       {units.length === 0 ? (
  48 |         <div className="p-6 surface text-xs text-[var(--ink-muted)]">
  49 |           No operational units are deployed under the <span className="font-mono">NO_INTERVENTION</span> strategy. Select Scenario B or C to inspect active unit deployments.
  50 |         </div>
  51 |       ) : (
  52 |         <>
  53 |           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  54 |             <section className="lg:col-span-2 surface p-4 overflow-x-auto">
  55 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">Unit Fleet Status</h2>
  56 |               <table className="w-full text-xs">
  57 |                 <thead>
  58 |                   <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
  59 |                     <th className="py-2 font-medium">Unit</th>
  60 |                     <th className="py-2 font-medium">Profile</th>
  61 |                     <th className="py-2 font-medium">Front</th>
  62 |                     <th className="py-2 font-medium">State</th>
  63 |                     <th className="py-2 font-medium text-right">Pos (R,C)</th>
  64 |                     <th className="py-2 font-medium text-right">Capacity</th>
  65 |                     <th className="py-2 font-medium text-right">Cooldown</th>
  66 |                     <th className="py-2 font-medium text-right">Travel (m)</th>
  67 |                     <th className="py-2 font-medium text-right">Suppressed</th>
  68 |                   </tr>
  69 |                 </thead>
  70 |                 <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
  71 |                   {units.map((u) => {
  72 |                     const isFailed = Boolean(u.failed) || u.state === "UNAVAILABLE";
  73 |                     return (
  74 |                       <tr key={u.unitId} className={isFailed ? "bg-[var(--fire-soft)]/50" : ""}>
  75 |                         <td className="py-2 font-sans font-medium text-[var(--ink)]">
  76 |                           {u.unitId} <span className="text-[var(--ink-muted)] font-normal">· {u.callsign}</span>
  77 |                           {isFailed && (
  78 |                             <div className="text-[10px] font-mono text-red-500">
  79 |                               FAILED{u.failedAtMin !== undefined && u.failedAtMin !== null ? ` @ T+${u.failedAtMin}m` : ""}{u.failureReason ? ` · ${u.failureReason}` : ""}
  80 |                             </div>
  81 |                           )}
  82 |                         </td>
  83 |                         <td className="py-2 text-[var(--ink-muted)]">{u.movementProfile}</td>
  84 |                         <td className="py-2 text-[var(--ink-secondary)]">{u.frontId ?? "—"}</td>
  85 |                         <td
  86 |                           className={`py-2 font-semibold ${
  87 |                             isFailed
  88 |                               ? "text-red-500"
  89 |                               : u.state === "SUPPRESSING"
  90 |                                 ? "text-[var(--fire)]"
  91 |                                 : "text-[var(--sage-strong)]"
  92 |                           }`}
  93 |                         >
  94 |                           {u.state}
  95 |                         </td>
  96 |                         <td className="py-2 text-right">({u.position.row}, {u.position.col})</td>
  97 |                         <td className="py-2 text-right">{u.remainingCapacity.toFixed(1)} / {u.operationalCapacity}</td>
  98 |                         <td className="py-2 text-right">{u.cooldownRemainingMin > 0 ? `${u.cooldownRemainingMin}m` : "—"}</td>
  99 |                         <td className="py-2 text-right">{Math.round(u.totalTravelM)}</td>
 100 |                         <td className="py-2 text-right">{u.cellsSuppressed}</td>
 101 |                       </tr>
 102 |                     );
 103 |                   })}
 104 |                 </tbody>
 105 |               </table>
 106 |             </section>
 107 | 
 108 |             <section className="surface p-4">
 109 |               <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">Resource Capacity</h2>
 110 |               <EChartBox option={capOption} height={220} dark={dark} />
 111 |             </section>
 112 |           </div>
 113 | 
 114 |           <section className="surface p-4 overflow-x-auto">
 115 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 116 |               Assignment Decision Trace ({activeRun.assignments.length})
 117 |             </h2>
 118 |             <table className="w-full text-xs">
 119 |               <thead>
 120 |                 <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 121 |                   <th className="py-2 font-medium">ID</th>
 122 |                   <th className="py-2 font-medium">Time</th>
 123 |                   <th className="py-2 font-medium">Unit</th>
 124 |                   <th className="py-2 font-medium">Target</th>
 125 |                   <th className="py-2 font-medium text-right">Route (m)</th>
 126 |                   <th className="py-2 font-medium">Solver Rationale</th>
 127 |                 </tr>
 128 |               </thead>
 129 |               <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
 130 |                 {activeRun.assignments.slice().reverse().slice(0, 20).map((a) => (
 131 |                   <tr key={a.assignmentId}>
 132 |                     <td className="py-2 text-[var(--ink-secondary)]">{a.assignmentId}</td>
 133 |                     <td className="py-2 text-[var(--ink-muted)]">T+{a.simulatedMinutes}m</td>
 134 |                     <td className="py-2 text-[var(--fire)] font-semibold">{a.unitId}</td>
 135 |                     <td className="py-2">({a.target.row}, {a.target.col})</td>
 136 |                     <td className="py-2 text-right tnum">{Math.round(a.routeDistanceM)}</td>
 137 |                     <td className="py-2 font-sans text-[var(--ink-secondary)]">{a.reason}</td>
 138 |                   </tr>
 139 |                 ))}
 140 |               </tbody>
 141 |             </table>
 142 |           </section>
 143 | 
 144 |           <section className="surface p-4 overflow-x-auto">
 145 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 146 |               Unit State Transition History ({activeRun.unitHistory.length})
 147 |             </h2>
 148 |             <div className="max-h-[260px] overflow-y-auto space-y-1.5 text-xs">
 149 |               {activeRun.unitHistory.slice().reverse().slice(0, 30).map((h, i) => (
 150 |                 <div key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-1.5 font-mono text-[11px]">
 151 |                   <span>
 152 |                     <span className="text-[var(--ink-muted)]">T+{h.simulatedMinutes}m</span>{" "}
 153 |                     <span className="text-[var(--fire)]">{h.unitId}</span>{" "}
 154 |                     {h.previousState} → <span className="font-semibold text-[var(--ink)]">{h.newState}</span>
 155 |                   </span>
 156 |                   <span className="font-sans text-[var(--ink-muted)]">{h.reason}</span>
 157 |                 </div>
 158 |               ))}
 159 |             </div>
 160 |           </section>
 161 |         </>
 162 |       )}
 163 |     </div>
 164 |   );
 165 | }
 166 | 
```
