# Line-by-Line Atlas: `src/views/AdaptionLabView.tsx`

- **File**: [`src/views/AdaptionLabView.tsx`](../../src/views/AdaptionLabView.tsx)
- **Total Lines**: `211`
- **Imports**: `3` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useState } from "react";`
- `L2–L2`: `import { AlertTriangle, CheckCircle2, Database, Download, RefreshCw } from "lucide-react";`
- `L3–L3`: `import type { AdaptionStatusPayload } from "../lib/api";`

## Types, Interfaces & Enums
### interface `AdaptionLabViewProps` (`L5–L8`)
- **Body (2 lines)**: `adaption: AdaptionStatusPayload \| null;`, `onPrepareDataset: () => Promise<void>;`

## Function, Class & Component Breakdown
### export function `AdaptionLabView` (`L10–L10`, 1 lines)
```ts
export function AdaptionLabView({ adaption, onPrepareDataset }: AdaptionLabViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useState } from "react";
   2 | import { AlertTriangle, CheckCircle2, Database, Download, RefreshCw } from "lucide-react";
   3 | import type { AdaptionStatusPayload } from "../lib/api";
   4 | 
   5 | interface AdaptionLabViewProps {
   6 |   adaption: AdaptionStatusPayload | null;
   7 |   onPrepareDataset: () => Promise<void>;
   8 | }
   9 | 
  10 | export function AdaptionLabView({ adaption, onPrepareDataset }: AdaptionLabViewProps) {
  11 |   const [busy, setBusy] = useState(false);
  12 |   const [error, setError] = useState<string | null>(null);
  13 | 
  14 |   const handlePrepare = async () => {
  15 |     setError(null);
  16 |     setBusy(true);
  17 |     try {
  18 |       await onPrepareDataset();
  19 |     } catch (err) {
  20 |       setError(err instanceof Error ? err.message : "Failed to prepare Adaption dataset bundle");
  21 |     } finally {
  22 |       setBusy(false);
  23 |     }
  24 |   };
  25 | 
  26 |   const bundles = adaption?.bundles ?? [];
  27 |   const latest = bundles[0] ?? null;
  28 | 
  29 |   return (
  30 |     <div className="space-y-6">
  31 |       <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
  32 |         <div>
  33 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Adaption Lab</h1>
  34 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
  35 |             Specialist Fireline Analyst training dataset preparation with event-level splits, checksum lineage, and SFT/DPO row gating.
  36 |           </p>
  37 |         </div>
  38 |         <button
  39 |           type="button"
  40 |           disabled={busy}
  41 |           onClick={handlePrepare}
  42 |           className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white whitespace-nowrap transition-colors cursor-pointer"
  43 |         >
  44 |           <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} />
  45 |           {busy ? "Building Bundle..." : "Prepare Analyst Dataset"}
  46 |         </button>
  47 |       </div>
  48 | 
  49 |       {error && (
  50 |         <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
  51 |           {error}
  52 |         </div>
  53 |       )}
  54 | 
  55 |       <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
  56 |         <div className="p-4">
  57 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Adaption API Integration</p>
  58 |           <div className="flex items-center gap-2 mt-1.5">
  59 |             {adaption?.configured ? (
  60 |               <CheckCircle2 className="w-5 h-5 text-[var(--sage)] shrink-0" />
  61 |             ) : (
  62 |               <AlertTriangle className="w-5 h-5 text-[var(--fire)] shrink-0" />
  63 |             )}
  64 |             <span className="text-lg font-bold font-mono text-[var(--ink)]">
  65 |               {adaption?.status ?? "AWAITING_CREDENTIALS"}
  66 |             </span>
  67 |           </div>
  68 |           <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-1">
  69 |             Env var: {adaption?.envVar ?? "ADAPTION_API_KEY"}
  70 |           </p>
  71 |         </div>
  72 | 
  73 |         <div className="p-4">
  74 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">SFT Minimum Gate</p>
  75 |           <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
  76 |             {latest?.totalRows ?? 0}
  77 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">
  78 |               / {(adaption?.sftMinimumRows ?? 1000).toLocaleString()} rows
  79 |             </span>
  80 |           </p>
  81 |           <p className={`text-[11px] font-mono mt-0.5 ${latest?.sftReady ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
  82 |             {latest?.sftReady ? "SFT_THRESHOLD_MET" : "BELOW_SFT_MINIMUM (local bundle only)"}
  83 |           </p>
  84 |         </div>
  85 | 
  86 |         <div className="p-4">
  87 |           <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">DPO Preference Gate</p>
  88 |           <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
  89 |             0
  90 |             <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">
  91 |               / {(adaption?.dpoMinimumPairs ?? 12000).toLocaleString()} pairs
  92 |             </span>
  93 |           </p>
  94 |           <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-0.5">
  95 |             {latest?.dpoReady ? "DPO_READY" : "AWAITING_PREFERENCE_PAIRS"}
  96 |           </p>
  97 |         </div>
  98 |       </div>
  99 | 
 100 |       {adaption?.note && (
 101 |         <div className="surface-terrain px-4 py-3 text-xs text-[var(--ink-secondary)]">
 102 |           {adaption.note}
 103 |         </div>
 104 |       )}
 105 | 
 106 |       {bundles.length === 0 ? (
 107 |         <div className="p-8 text-center surface text-xs text-[var(--ink-muted)]">
 108 |           No analyst dataset bundles prepared yet. Click &ldquo;Prepare Analyst Dataset&rdquo; to derive rows from persisted simulation runs.
 109 |         </div>
 110 |       ) : (
 111 |         <div className="space-y-6">
 112 |           {bundles.map((bundle) => (
 113 |             <section key={bundle.datasetId} className="surface p-4 space-y-4">
 114 |               <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
 115 |                 <div className="space-y-1">
 116 |                   <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
 117 |                     <Database className="w-4 h-4 text-[var(--sage)]" />
 118 |                     <span className="font-mono">{bundle.datasetId}</span>
 119 |                   </h2>
 120 |                   <p className="text-[11px] font-mono text-[var(--ink-muted)] break-all">
 121 |                     checksum: {bundle.checksum} · {bundle.totalRows} rows · {new Date(bundle.createdAt).toLocaleString()}
 122 |                   </p>
 123 |                   <p className="text-xs text-[var(--ink-secondary)]">{bundle.lineageNote}</p>
 124 |                 </div>
 125 | 
 126 |                 <a
 127 |                   href={`/v1/adaption/datasets/${encodeURIComponent(bundle.datasetId)}/export`}
 128 |                   className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] transition-colors whitespace-nowrap"
 129 |                 >
 130 |                   <Download className="w-3.5 h-3.5" />
 131 |                   Export JSONL
 132 |                 </a>
 133 |               </div>
 134 | 
 135 |               <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
 136 |                 <div className="p-3 surface-subtle">
 137 |                   <p className="font-semibold text-[var(--ink)] mb-2">Event-Level Split</p>
 138 |                   <dl className="space-y-1 font-mono text-[11px] tnum">
 139 |                     {Object.entries(bundle.splitBreakdown).map(([k, v]) => (
 140 |                       <div key={k} className="flex justify-between">
 141 |                         <dt className="text-[var(--ink-muted)]">{k}</dt>
 142 |                         <dd className="text-[var(--ink)]">{v}</dd>
 143 |                       </div>
 144 |                     ))}
 145 |                   </dl>
 146 |                 </div>
 147 | 
 148 |                 <div className="p-3 surface-subtle">
 149 |                   <p className="font-semibold text-[var(--ink)] mb-2">Source Classification</p>
 150 |                   <dl className="space-y-1 font-mono text-[11px] tnum">
 151 |                     {Object.entries(bundle.sourceClassBreakdown).map(([k, v]) => (
 152 |                       <div key={k} className="flex justify-between">
 153 |                         <dt className="text-[var(--ink-muted)]">{k}</dt>
 154 |                         <dd className="text-[var(--ink)]">{v}</dd>
 155 |                       </div>
 156 |                     ))}
 157 |                   </dl>
 158 |                 </div>
 159 | 
 160 |                 <div className="p-3 surface-subtle">
 161 |                   <p className="font-semibold text-[var(--ink)] mb-2">Task Distribution</p>
 162 |                   <dl className="space-y-1 font-mono text-[11px] tnum">
 163 |                     {Object.entries(bundle.taskTypeBreakdown).map(([k, v]) => (
 164 |                       <div key={k} className="flex justify-between">
 165 |                         <dt className="text-[var(--ink-muted)] truncate mr-2">{k}</dt>
 166 |                         <dd className="text-[var(--ink)]">{v}</dd>
 167 |                       </div>
 168 |                     ))}
 169 |                   </dl>
 170 |                 </div>
 171 |               </div>
 172 | 
 173 |               <div className="overflow-x-auto">
 174 |                 <h3 className="text-xs font-semibold text-[var(--ink)] mb-2">
 175 |                   Sample Grounded Analyst Examples ({bundle.sampleExamples.length} shown)
 176 |                 </h3>
 177 |                 <table className="w-full text-xs">
 178 |                   <thead>
 179 |                     <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 180 |                       <th className="py-2 pr-3 font-medium">Example ID</th>
 181 |                       <th className="py-2 pr-3 font-medium">Task</th>
 182 |                       <th className="py-2 pr-3 font-medium">Split</th>
 183 |                       <th className="py-2 pr-3 font-medium">Source</th>
 184 |                       <th className="py-2 pr-3 font-medium">Prompt</th>
 185 |                       <th className="py-2 font-medium text-right">Evidence</th>
 186 |                     </tr>
 187 |                   </thead>
 188 |                   <tbody className="divide-y divide-[var(--rule)] text-[11px]">
 189 |                     {bundle.sampleExamples.map((ex) => (
 190 |                       <tr key={ex.exampleId}>
 191 |                         <td className="py-2 pr-3 font-mono text-[var(--ink-secondary)] whitespace-nowrap">{ex.exampleId}</td>
 192 |                         <td className="py-2 pr-3 font-mono text-[var(--ink)] whitespace-nowrap">{ex.taskType}</td>
 193 |                         <td className="py-2 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">{ex.split}</td>
 194 |                         <td className="py-2 pr-3 font-mono text-[var(--fire)] whitespace-nowrap">{ex.sourceClass}</td>
 195 |                         <td className="py-2 pr-3 text-[var(--ink-secondary)] max-w-[220px] truncate">{ex.prompt}</td>
 196 |                         <td className="py-2 text-right font-mono text-[var(--ink-muted)] max-w-[160px] truncate">
 197 |                           {ex.evidenceRefs.slice(0, 2).join(", ")}
 198 |                         </td>
 199 |                       </tr>
 200 |                     ))}
 201 |                   </tbody>
 202 |                 </table>
 203 |               </div>
 204 |             </section>
 205 |           ))}
 206 |         </div>
 207 |       )}
 208 |     </div>
 209 |   );
 210 | }
 211 | 
```
