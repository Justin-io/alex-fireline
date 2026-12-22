# Line-by-Line Atlas: `src/views/RunsView.tsx`

- **File**: [`src/views/RunsView.tsx`](../../src/views/RunsView.tsx)
- **Total Lines**: `127`
- **Imports**: `3` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React from "react";`
- `L2–L2`: `import { Map as MapIcon } from "lucide-react";`
- `L3–L3`: `import type { RunSummaryItem } from "../lib/api";`

## Types, Interfaces & Enums
### interface `RunsViewProps` (`L5–L9`)
- **Body (3 lines)**: `runs: RunSummaryItem[];`, `activeRunId: string \| null;`, `onSelectRun: (runId: string, openMap?: boolean) => void;`

## Function, Class & Component Breakdown
### export function `RunsView` (`L11–L11`, 1 lines)
```ts
export function RunsView({ runs, activeRunId, onSelectRun }: RunsViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React from "react";
   2 | import { Map as MapIcon } from "lucide-react";
   3 | import type { RunSummaryItem } from "../lib/api";
   4 | 
   5 | interface RunsViewProps {
   6 |   runs: RunSummaryItem[];
   7 |   activeRunId: string | null;
   8 |   onSelectRun: (runId: string, openMap?: boolean) => void;
   9 | }
  10 | 
  11 | export function RunsView({ runs, activeRunId, onSelectRun }: RunsViewProps) {
  12 |   return (
  13 |     <div className="space-y-6">
  14 |       <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
  15 |         <div>
  16 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Simulation Runs</h1>
  17 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
  18 |             Persisted deterministic simulation executions stored locally with config hash, seed, and 10-minute checkpoints.
  19 |           </p>
  20 |         </div>
  21 |         <span className="text-xs font-mono tnum text-[var(--ink-muted)]">
  22 |           {runs.length} recorded run{runs.length === 1 ? "" : "s"}
  23 |         </span>
  24 |       </div>
  25 | 
  26 |       {runs.length === 0 ? (
  27 |         <div className="p-8 text-center surface text-xs text-[var(--ink-muted)]">
  28 |           No simulation runs persisted yet. Create a scenario to execute your first deterministic run.
  29 |         </div>
  30 |       ) : (
  31 |         <section className="surface p-4 overflow-x-auto">
  32 |           <table className="w-full text-xs">
  33 |             <thead>
  34 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
  35 |                 <th className="py-2 pr-3 font-medium">Run ID</th>
  36 |                 <th className="py-2 pr-3 font-medium">Scenario</th>
  37 |                 <th className="py-2 pr-3 font-medium">Strategy</th>
  38 |                 <th className="py-2 pr-3 font-medium">Status</th>
  39 |                 <th className="py-2 px-2 font-medium text-right">Seed</th>
  40 |                 <th className="py-2 px-2 font-medium text-right">Ticks</th>
  41 |                 <th className="py-2 px-2 font-medium text-right">Burned (ha)</th>
  42 |                 <th className="py-2 px-2 font-medium text-right">Objective J</th>
  43 |                 <th className="py-2 px-2 font-medium text-right">Config Hash</th>
  44 |                 <th className="py-2 pl-3 font-medium text-right">Action</th>
  45 |               </tr>
  46 |             </thead>
  47 |             <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
  48 |               {runs.map((run) => {
  49 |                 const isActive = run.runId === activeRunId;
  50 |                 return (
  51 |                   <tr
  52 |                     key={run.runId}
  53 |                     className={
  54 |                       isActive
  55 |                         ? "bg-[var(--bg-terrain)]"
  56 |                         : "hover:bg-[var(--bg-subtle)] transition-colors"
  57 |                     }
  58 |                   >
  59 |                     <td className="py-2.5 pr-3">
  60 |                       <button
  61 |                         type="button"
  62 |                         onClick={() => onSelectRun(run.runId, false)}
  63 |                         className="text-left text-[var(--fire)] hover:underline font-medium cursor-pointer"
  64 |                       >
  65 |                         {run.runId}
  66 |                       </button>
  67 |                       {isActive && (
  68 |                         <span className="block text-[10px] font-sans text-[var(--ink-muted)]">
  69 |                           Active selection
  70 |                         </span>
  71 |                       )}
  72 |                     </td>
  73 |                     <td className="py-2.5 pr-3 font-sans text-[var(--ink)] max-w-[200px] truncate">
  74 |                       {run.scenarioName}
  75 |                     </td>
  76 |                     <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">
  77 |                       {run.strategyId}
  78 |                     </td>
  79 |                     <td className="py-2.5 pr-3">
  80 |                       <span
  81 |                         className={
  82 |                           run.status === "COMPLETED"
  83 |                             ? "text-[var(--sage-strong)]"
  84 |                             : run.status === "FAILED"
  85 |                               ? "text-[var(--fire)]"
  86 |                               : "text-[var(--ink-muted)]"
  87 |                         }
  88 |                       >
  89 |                         {run.status}
  90 |                       </span>
  91 |                     </td>
  92 |                     <td className="py-2.5 px-2 text-right text-[var(--ink-muted)]">
  93 |                       {run.randomSeed}
  94 |                     </td>
  95 |                     <td className="py-2.5 px-2 text-right">
  96 |                       {run.currentTick}/{run.totalTicks}
  97 |                     </td>
  98 |                     <td className="py-2.5 px-2 text-right text-[var(--fire)] font-semibold">
  99 |                       {run.metrics?.burnedHectares ?? run.latestSnapshot.summary.burnedHectares}
 100 |                     </td>
 101 |                     <td className="py-2.5 px-2 text-right font-semibold text-[var(--ink)]">
 102 |                       {run.metrics?.objectiveScoreJ ?? "—"}
 103 |                     </td>
 104 |                     <td className="py-2.5 px-2 text-right text-[var(--ink-muted)]">
 105 |                       {run.configHash.slice(0, 10)}
 106 |                     </td>
 107 |                     <td className="py-2.5 pl-3 text-right">
 108 |                       <button
 109 |                         type="button"
 110 |                         onClick={() => onSelectRun(run.runId, true)}
 111 |                         className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] font-sans text-[11px] whitespace-nowrap transition-colors cursor-pointer"
 112 |                       >
 113 |                         <MapIcon className="w-3 h-3" />
 114 |                         Open Map
 115 |                       </button>
 116 |                     </td>
 117 |                   </tr>
 118 |                 );
 119 |               })}
 120 |             </tbody>
 121 |           </table>
 122 |         </section>
 123 |       )}
 124 |     </div>
 125 |   );
 126 | }
 127 | 
```
