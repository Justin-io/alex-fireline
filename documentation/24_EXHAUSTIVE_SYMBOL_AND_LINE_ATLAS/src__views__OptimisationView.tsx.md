# Line-by-Line Atlas: `src/views/OptimisationView.tsx`

- **File**: [`src/views/OptimisationView.tsx`](../../src/views/OptimisationView.tsx)
- **Total Lines**: `128`
- **Imports**: `3` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useState } from "react";`
- `L2–L2`: `import { Sliders } from "lucide-react";`
- `L3–L3`: `import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";`

## Types, Interfaces & Enums
### interface `OptimisationViewProps` (`L5–L8`)
- **Body (2 lines)**: `datasetVersionId: string;`, `onRunComparisonWithWeights: (payload: Record<string, unknown`

## Function, Class & Component Breakdown
### export function `OptimisationView` (`L10–L10`, 1 lines)
```ts
export function OptimisationView({ datasetVersionId, onRunComparisonWithWeights }: OptimisationViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useState } from "react";
   2 | import { Sliders } from "lucide-react";
   3 | import { DEFAULT_OBJECTIVE_WEIGHTS, STRATEGY_METADATA } from "../core/presets";
   4 | 
   5 | interface OptimisationViewProps {
   6 |   datasetVersionId: string;
   7 |   onRunComparisonWithWeights: (payload: Record<string, unknown>) => Promise<void>;
   8 | }
   9 | 
  10 | export function OptimisationView({ datasetVersionId, onRunComparisonWithWeights }: OptimisationViewProps) {
  11 |   const [weights, setWeights] = useState({ ...DEFAULT_OBJECTIVE_WEIGHTS });
  12 |   const [reserveUnitCount, setReserveUnitCount] = useState(1);
  13 |   const [busy, setBusy] = useState(false);
  14 | 
  15 |   const handleRun = async () => {
  16 |     setBusy(true);
  17 |     try {
  18 |       await onRunComparisonWithWeights({
  19 |         name: "Custom Weight Optimisation Sweep",
  20 |         datasetVersionId,
  21 |         reserveUnitCount,
  22 |         objectiveWeights: weights,
  23 |         randomSeed: 41027,
  24 |       });
  25 |     } finally {
  26 |       setBusy(false);
  27 |     }
  28 |   };
  29 | 
  30 |   return (
  31 |     <div className="space-y-6">
  32 |       <div className="border-b border-[var(--rule)] pb-4">
  33 |         <h1 className="text-xl font-bold font-display text-[var(--ink)]">Optimisation Lab</h1>
  34 |         <p className="text-xs text-[var(--ink-muted)] mt-1">
  35 |           Configure objective function <span className="font-mono text-[var(--ink)]">J = wA·A_burned + wT·T_contain + wR·R_used + wD·D_travel + wV·V_exposure</span>.
  36 |         </p>
  37 |       </div>
  38 | 
  39 |       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  40 |         <section className="surface p-5 space-y-4">
  41 |           <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)]">
  42 |             <Sliders className="w-4 h-4 text-[var(--fire)]" />
  43 |             Objective Function Weights
  44 |           </h2>
  45 |           {(
  46 |             [
  47 |               ["wA", "Burned Area Weight (wA)", 0, 5, 0.1],
  48 |               ["wT", "Containment Time Weight (wT)", 0, 3, 0.05],
  49 |               ["wR", "Resource Consumption Weight (wR)", 0, 2, 0.05],
  50 |               ["wD", "Travel Distance Weight (wD)", 0, 0.05, 0.002],
  51 |               ["wV", "Asset Exposure Weight (wV)", 0, 8, 0.2],
  52 |             ] as Array<[keyof typeof weights, string, number, number, number]>
  53 |           ).map(([key, label, min, max, step]) => (
  54 |             <label key={key} className="block space-y-1.5 text-xs">
  55 |               <div className="flex justify-between">
  56 |                 <span className="text-[var(--ink-secondary)]">{label}</span>
  57 |                 <span className="font-mono tnum text-[var(--fire)] font-semibold">{weights[key]}</span>
  58 |               </div>
  59 |               <input
  60 |                 type="range"
  61 |                 min={min}
  62 |                 max={max}
  63 |                 step={step}
  64 |                 value={weights[key]}
  65 |                 onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
  66 |                 className="w-full"
  67 |               />
  68 |             </label>
  69 |           ))}
  70 | 
  71 |           <label className="block space-y-1.5 text-xs pt-3 border-t border-[var(--rule)]">
  72 |             <div className="flex justify-between">
  73 |               <span className="text-[var(--ink-secondary)]">Reserve Units Held (Early Fire)</span>
  74 |               <span className="font-mono tnum text-[var(--fire)] font-semibold">{reserveUnitCount}</span>
  75 |             </div>
  76 |             <input
  77 |               type="range"
  78 |               min={0}
  79 |               max={3}
  80 |               step={1}
  81 |               value={reserveUnitCount}
  82 |               onChange={(e) => setReserveUnitCount(Number(e.target.value))}
  83 |               className="w-full"
  84 |             />
  85 |           </label>
  86 | 
  87 |           <button
  88 |             type="button"
  89 |             disabled={busy}
  90 |             onClick={handleRun}
  91 |             className="w-full py-2.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
  92 |           >
  93 |             {busy ? "Evaluating A/B/C..." : "Re-Run Optimised Comparison with Weights"}
  94 |           </button>
  95 |         </section>
  96 | 
  97 |         <section className="surface p-5 space-y-3">
  98 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)]">Optimisation Maturity Ladder</h2>
  99 |           <div className="space-y-2.5 text-xs">
 100 |             {Object.entries(STRATEGY_METADATA).map(([id, meta]) => (
 101 |               <div key={id} className="p-3 border border-[var(--rule)] bg-[var(--bg-subtle)]">
 102 |                 <div className="flex items-center justify-between">
 103 |                   <span className="font-semibold text-[var(--ink)]">
 104 |                     {meta.level} · {meta.label}
 105 |                   </span>
 106 |                   <span className="font-mono text-[10px] text-[var(--sage-strong)]">IMPLEMENTED</span>
 107 |                 </div>
 108 |                 <p className="text-[var(--ink-muted)] mt-1">{meta.description}</p>
 109 |               </div>
 110 |             ))}
 111 |             <div className="p-3 border border-[var(--rule)] bg-[var(--bg-terrain)] opacity-85">
 112 |               <div className="flex items-center justify-between">
 113 |                 <span className="font-semibold text-[var(--ink-secondary)]">
 114 |                   L4 · Receding-Horizon CP-SAT / OR-Tools
 115 |                 </span>
 116 |                 <span className="font-mono text-[10px] text-[var(--ink-muted)]">DEFERRED</span>
 117 |               </div>
 118 |               <p className="text-[var(--ink-muted)] mt-1">
 119 |                 Planned Python OR-Tools service boundary for multi-step coupled routing and replenishment scheduling.
 120 |               </p>
 121 |             </div>
 122 |           </div>
 123 |         </section>
 124 |       </div>
 125 |     </div>
 126 |   );
 127 | }
 128 | 
```
