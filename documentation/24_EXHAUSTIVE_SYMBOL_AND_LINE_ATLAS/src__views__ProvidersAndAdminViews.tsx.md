# Line-by-Line Atlas: `src/views/ProvidersAndAdminViews.tsx`

- **File**: [`src/views/ProvidersAndAdminViews.tsx`](../../src/views/ProvidersAndAdminViews.tsx)
- **Total Lines**: `465`
- **Imports**: `5` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `3` · **Constants**: `0`



## Imports
- `L1–L1`: `import React, { useState } from "react";`
- `L2–L2`: `import { Cpu, Lock, Shield, Wifi, WifiOff } from "lucide-react";`
- `L3–L7`: `import type {   AgentTaskRecord,   AuditLogEntry,   MissionRecord, } from "../core/contracts";`
- `L8–L8`: `import type { ProvidersPayload, TelemetryPayload } from "../lib/api";`
- `L9–L9`: `import { ToggleSwitch } from "../components/ToggleSwitch";`

## Types, Interfaces & Enums
### interface `AgentIntelViewProps` (`L11–L14`)
- **Body (2 lines)**: `agentTasks: AgentTaskRecord[];`, `missions: MissionRecord[];`

### interface `ProvidersViewProps` (`L118–L121`)
- **Body (2 lines)**: `providersPayload: ProvidersPayload \| null;`, `telemetry: TelemetryPayload \| null;`

### interface `AdminViewProps` (`L310–L315`)
- **Body (4 lines)**: `offlineMode: boolean;`, `providersPayload: ProvidersPayload \| null;`, `auditLogs: AuditLogEntry[];`, `onToggleOffline: (next: boolean) => Promise<void>;`

## Function, Class & Component Breakdown
### export function `AgentIntelView` (`L16–L16`, 1 lines)
```ts
export function AgentIntelView({ agentTasks, missions }: AgentIntelViewProps)
```
- **Calls**: *(none)*

### export function `ProvidersView` (`L123–L123`, 1 lines)
```ts
export function ProvidersView({ providersPayload, telemetry }: ProvidersViewProps)
```
- **Calls**: *(none)*

### export function `AdminView` (`L317–L317`, 1 lines)
```ts
export function AdminView({ offlineMode, providersPayload, auditLogs, onToggleOffline }: AdminViewProps)
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useState } from "react";
   2 | import { Cpu, Lock, Shield, Wifi, WifiOff } from "lucide-react";
   3 | import type {
   4 |   AgentTaskRecord,
   5 |   AuditLogEntry,
   6 |   MissionRecord,
   7 | } from "../core/contracts";
   8 | import type { ProvidersPayload, TelemetryPayload } from "../lib/api";
   9 | import { ToggleSwitch } from "../components/ToggleSwitch";
  10 | 
  11 | interface AgentIntelViewProps {
  12 |   agentTasks: AgentTaskRecord[];
  13 |   missions: MissionRecord[];
  14 | }
  15 | 
  16 | export function AgentIntelView({ agentTasks, missions }: AgentIntelViewProps) {
  17 |   return (
  18 |     <div className="space-y-6">
  19 |       <div className="border-b border-[var(--rule)] pb-4">
  20 |         <h1 className="text-xl font-bold font-display text-[var(--ink)]">Agent Intelligence</h1>
  21 |         <p className="text-xs text-[var(--ink-muted)] mt-1">
  22 |           Cognitive analytical workers coordinated by ALEX Cortex — distinct from simulated firefighting units inside FIRELINE.
  23 |         </p>
  24 |       </div>
  25 | 
  26 |       <section className="surface p-4 overflow-x-auto">
  27 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
  28 |           Cognitive Worker Tasks ({agentTasks.length})
  29 |         </h2>
  30 |         <table className="w-full text-xs">
  31 |           <thead>
  32 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
  33 |               <th className="py-2 pr-3 font-medium">Task ID</th>
  34 |               <th className="py-2 pr-3 font-medium">Worker Role</th>
  35 |               <th className="py-2 pr-3 font-medium">Status</th>
  36 |               <th className="py-2 pr-3 font-medium">Provider / Model</th>
  37 |               <th className="py-2 px-2 font-medium text-right">Latency</th>
  38 |               <th className="py-2 px-2 font-medium text-right">Cost (USD)</th>
  39 |               <th className="py-2 pl-3 font-medium">Summary &amp; Evidence</th>
  40 |             </tr>
  41 |           </thead>
  42 |           <tbody className="divide-y divide-[var(--rule)] text-[11px]">
  43 |             {agentTasks.map((t) => (
  44 |               <tr key={t.taskId}>
  45 |                 <td className="py-2.5 pr-3 font-mono text-[var(--ink-secondary)] whitespace-nowrap">
  46 |                   {t.taskId}
  47 |                 </td>
  48 |                 <td className="py-2.5 pr-3 font-medium text-[var(--ink)] whitespace-nowrap">
  49 |                   {t.role}
  50 |                 </td>
  51 |                 <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
  52 |                   <span
  53 |                     className={
  54 |                       t.status === "COMPLETED"
  55 |                         ? "text-[var(--sage-strong)]"
  56 |                         : "text-[var(--fire)]"
  57 |                     }
  58 |                   >
  59 |                     {t.status}
  60 |                   </span>
  61 |                 </td>
  62 |                 <td className="py-2.5 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">
  63 |                   {t.providerId} / {t.modelId}
  64 |                 </td>
  65 |                 <td className="py-2.5 px-2 text-right font-mono tnum whitespace-nowrap">
  66 |                   {t.latencyMs} ms
  67 |                 </td>
  68 |                 <td className="py-2.5 px-2 text-right font-mono tnum whitespace-nowrap">
  69 |                   ${t.estimatedCostUsd.toFixed(4)}
  70 |                 </td>
  71 |                 <td className="py-2.5 pl-3 text-[var(--ink-secondary)]">
  72 |                   <p>{t.summary}</p>
  73 |                   {t.evidenceRefs.length > 0 && (
  74 |                     <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-0.5">
  75 |                       Refs: {t.evidenceRefs.join(", ")}
  76 |                     </p>
  77 |                   )}
  78 |                 </td>
  79 |               </tr>
  80 |             ))}
  81 |           </tbody>
  82 |         </table>
  83 |       </section>
  84 | 
  85 |       <section className="surface p-4 space-y-3">
  86 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
  87 |           Durable Mission Lifecycle ({missions.length})
  88 |         </h2>
  89 |         <div className="space-y-3">
  90 |           {missions.map((m) => (
  91 |             <div key={m.missionId} className="p-3 surface-subtle text-xs space-y-2">
  92 |               <div className="flex flex-wrap items-center justify-between gap-2">
  93 |                 <div>
  94 |                   <span className="font-mono font-semibold text-[var(--fire)] mr-2">{m.missionId}</span>
  95 |                   <span className="font-medium text-[var(--ink)]">{m.title}</span>
  96 |                 </div>
  97 |                 <span className="font-mono text-[11px] text-[var(--sage-strong)]">{m.state}</span>
  98 |               </div>
  99 |               <p className="text-[var(--ink-secondary)]">{m.intent}</p>
 100 |               <div className="border-t border-[var(--rule)] pt-2 space-y-1 font-mono text-[10px] text-[var(--ink-muted)]">
 101 |                 {m.history.map((h, i) => (
 102 |                   <div key={i} className="flex flex-wrap justify-between gap-2">
 103 |                     <span>
 104 |                       {h.from} → <strong className="text-[var(--ink)]">{h.to}</strong> ({h.actor})
 105 |                     </span>
 106 |                     <span className="font-sans">{h.reason}</span>
 107 |                   </div>
 108 |                 ))}
 109 |               </div>
 110 |             </div>
 111 |           ))}
 112 |         </div>
 113 |       </section>
 114 |     </div>
 115 |   );
 116 | }
 117 | 
 118 | interface ProvidersViewProps {
 119 |   providersPayload: ProvidersPayload | null;
 120 |   telemetry: TelemetryPayload | null;
 121 | }
 122 | 
 123 | export function ProvidersView({ providersPayload, telemetry }: ProvidersViewProps) {
 124 |   const providers = providersPayload?.providers ?? [];
 125 |   const dailyBudget = telemetry?.dailyBudgetUsd ?? 10;
 126 |   const spent = telemetry?.spentTodayUsd ?? 0;
 127 |   const budgetPct = Math.min(100, dailyBudget > 0 ? (spent / dailyBudget) * 100 : 0);
 128 | 
 129 |   const renderRoutingTable = (
 130 |     title: string,
 131 |     rows: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>,
 132 |   ) => (
 133 |     <div className="surface p-4 overflow-x-auto">
 134 |       <h3 className="text-xs font-semibold font-display text-[var(--ink)] mb-2">{title}</h3>
 135 |       <table className="w-full text-[11px]">
 136 |         <thead>
 137 |           <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 138 |             <th className="py-1.5 pr-2 font-medium">Provider</th>
 139 |             <th className="py-1.5 px-2 font-medium text-right">Eligible</th>
 140 |             <th className="py-1.5 pl-2 font-medium text-right">Score</th>
 141 |           </tr>
 142 |         </thead>
 143 |         <tbody className="divide-y divide-[var(--rule)] font-mono tnum">
 144 |           {rows.map((r) => (
 145 |             <tr key={r.providerId}>
 146 |               <td className="py-1.5 pr-2 font-sans text-[var(--ink)]">
 147 |                 {r.name}
 148 |                 {r.ineligibleReason && (
 149 |                   <span className="block text-[10px] text-[var(--ink-muted)]">{r.ineligibleReason}</span>
 150 |                 )}
 151 |               </td>
 152 |               <td className={`py-1.5 px-2 text-right ${r.eligible ? "text-[var(--sage-strong)]" : "text-[var(--ink-muted)]"}`}>
 153 |                 {r.eligible ? "YES" : "NO"}
 154 |               </td>
 155 |               <td className="py-1.5 pl-2 text-right text-[var(--ink)]">
 156 |                 {r.eligible ? r.score.toFixed(3) : "—"}
 157 |               </td>
 158 |             </tr>
 159 |           ))}
 160 |         </tbody>
 161 |       </table>
 162 |     </div>
 163 |   );
 164 | 
 165 |   return (
 166 |     <div className="space-y-6">
 167 |       <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
 168 |         <div>
 169 |           <h1 className="text-xl font-bold font-display text-[var(--ink)]">Provider Router</h1>
 170 |           <p className="text-xs text-[var(--ink-muted)] mt-1">
 171 |             Capability-based routing across cloud inference, Gemini Live voice, specialist training, and offline deterministic runtime.
 172 |           </p>
 173 |         </div>
 174 |         <span className="text-xs font-mono text-[var(--ink-muted)]">
 175 |           Mode: {providersPayload?.offlineMode ? "OFFLINE_LOCAL_ONLY" : "HYBRID_ONLINE_READY"}
 176 |         </span>
 177 |       </div>
 178 | 
 179 |       <section className="surface p-4 space-y-2">
 180 |         <div className="flex items-center justify-between text-xs">
 181 |           <span className="font-semibold text-[var(--ink)]">Application Daily Spend Gate</span>
 182 |           <span className="font-mono tnum text-[var(--ink)]">
 183 |             ${spent.toFixed(4)} / ${dailyBudget.toFixed(2)} USD
 184 |           </span>
 185 |         </div>
 186 |         <div className="w-full h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
 187 |           <div className="meter-fill h-full rounded-full bg-[var(--fire)]" style={{ width: `${budgetPct}%` }} />
 188 |         </div>
 189 |         <p className="text-[11px] text-[var(--ink-muted)]">
 190 |           Optional external provider keys remain server-side only. Unconfigured providers report AWAITING_CREDENTIALS instead of simulated responses.
 191 |         </p>
 192 |       </section>
 193 | 
 194 |       <section className="surface-terrain p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
 195 |         <div>
 196 |           <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Live Voice Model</span>
 197 |           <span className="font-mono font-semibold text-[var(--ink)]">gemini-4-live (v1beta)</span>
 198 |         </div>
 199 |         <div>
 200 |           <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">WebSocket Gateway</span>
 201 |           <span className="font-mono text-[var(--ink)]">/ws/gemini-live</span>
 202 |         </div>
 203 |         <div>
 204 |           <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Audio Protocol</span>
 205 |           <span className="font-mono text-[var(--ink)]">16 kHz in / 24 kHz out PCM</span>
 206 |         </div>
 207 |         <div>
 208 |           <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Live Tool Bridge</span>
 209 |           <span className="font-mono text-[var(--sage-strong)]">8 deterministic tools</span>
 210 |         </div>
 211 |       </section>
 212 | 
 213 |       <section className="surface p-4 overflow-x-auto">
 214 |         <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
 215 |           <Cpu className="w-4 h-4 text-[var(--sage)]" />
 216 |           Registered Provider Adapters
 217 |         </h2>
 218 |         <table className="w-full text-xs">
 219 |           <thead>
 220 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 221 |               <th className="py-2 pr-3 font-medium">Provider</th>
 222 |               <th className="py-2 pr-3 font-medium">Role</th>
 223 |               <th className="py-2 pr-3 font-medium">Default Model</th>
 224 |               <th className="py-2 pr-3 font-medium">Configured</th>
 225 |               <th className="py-2 pr-3 font-medium">Health</th>
 226 |               <th className="py-2 font-medium text-right">Region</th>
 227 |             </tr>
 228 |           </thead>
 229 |           <tbody className="divide-y divide-[var(--rule)] text-[11px]">
 230 |             {providers.map((p) => (
 231 |               <tr key={p.providerId}>
 232 |                 <td className="py-2.5 pr-3 font-medium text-[var(--ink)] whitespace-nowrap">{p.name}</td>
 233 |                 <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">{p.role}</td>
 234 |                 <td className="py-2.5 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">{p.defaultModel}</td>
 235 |                 <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
 236 |                   <span className={p.configured ? "text-[var(--sage-strong)]" : "text-[var(--ink-muted)]"}>
 237 |                     {p.configured ? "true" : "false"} ({p.envVarName})
 238 |                   </span>
 239 |                 </td>
 240 |                 <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
 241 |                   <span
 242 |                     className={`px-2 py-0.5 rounded-full border text-[10px] ${
 243 |                       p.health === "HEALTHY" || p.health === "LOCAL_READY"
 244 |                         ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 245 |                         : p.health === "OFFLINE"
 246 |                           ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
 247 |                           : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 248 |                     }`}
 249 |                   >
 250 |                     {p.health}
 251 |                   </span>
 252 |                 </td>
 253 |                 <td className="py-2.5 text-right font-mono text-[var(--ink-muted)] whitespace-nowrap">{p.region}</td>
 254 |               </tr>
 255 |             ))}
 256 |           </tbody>
 257 |         </table>
 258 |       </section>
 259 | 
 260 |       <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
 261 |         {renderRoutingTable("Task: structured_json", providersPayload?.routingExampleText ?? [])}
 262 |         {renderRoutingTable("Task: voice_live", providersPayload?.routingExampleVoice ?? [])}
 263 |         {renderRoutingTable("Task: physics", providersPayload?.routingExamplePhysics ?? [])}
 264 |       </div>
 265 | 
 266 |       <section className="surface p-4 overflow-x-auto">
 267 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 268 |           Recent Model Call Telemetry ({telemetry?.items.length ?? 0})
 269 |         </h2>
 270 |         {(telemetry?.items.length ?? 0) === 0 ? (
 271 |           <p className="text-xs text-[var(--ink-muted)]">
 272 |             No external model calls logged yet. Use the Fireline Analyst or ALEX drawer to record telemetry.
 273 |           </p>
 274 |         ) : (
 275 |           <table className="w-full text-[11px] font-mono tnum">
 276 |             <thead>
 277 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
 278 |                 <th className="py-2 pr-3 font-medium">Request</th>
 279 |                 <th className="py-2 pr-3 font-medium">Provider / Model</th>
 280 |                 <th className="py-2 pr-3 font-medium">Task</th>
 281 |                 <th className="py-2 px-2 font-medium text-right">Latency</th>
 282 |                 <th className="py-2 px-2 font-medium text-right">Est. Cost</th>
 283 |                 <th className="py-2 pl-3 font-medium">Status</th>
 284 |               </tr>
 285 |             </thead>
 286 |             <tbody className="divide-y divide-[var(--rule)]">
 287 |               {telemetry!.items.slice(0, 20).map((item) => (
 288 |                 <tr key={item.requestId}>
 289 |                   <td className="py-2 pr-3 text-[var(--ink-muted)]">{item.requestId}</td>
 290 |                   <td className="py-2 pr-3 text-[var(--ink)]">
 291 |                     {item.providerId} / {item.modelId}
 292 |                   </td>
 293 |                   <td className="py-2 pr-3 text-[var(--fire)]">{item.taskType}</td>
 294 |                   <td className="py-2 px-2 text-right">{item.latencyMs} ms</td>
 295 |                   <td className="py-2 px-2 text-right">${item.estimatedCostUsd.toFixed(4)}</td>
 296 |                   <td className="py-2 pl-3">
 297 |                     {item.status}
 298 |                     {item.fallbackReason ? ` (${item.fallbackReason})` : ""}
 299 |                   </td>
 300 |                 </tr>
 301 |               ))}
 302 |             </tbody>
 303 |           </table>
 304 |         )}
 305 |       </section>
 306 |     </div>
 307 |   );
 308 | }
 309 | 
 310 | interface AdminViewProps {
 311 |   offlineMode: boolean;
 312 |   providersPayload: ProvidersPayload | null;
 313 |   auditLogs: AuditLogEntry[];
 314 |   onToggleOffline: (next: boolean) => Promise<void>;
 315 | }
 316 | 
 317 | export function AdminView({ offlineMode, providersPayload, auditLogs, onToggleOffline }: AdminViewProps) {
 318 |   const [busy, setBusy] = useState(false);
 319 | 
 320 |   const handleToggle = async (online: boolean) => {
 321 |     setBusy(true);
 322 |     try {
 323 |       await onToggleOffline(!online);
 324 |     } finally {
 325 |       setBusy(false);
 326 |     }
 327 |   };
 328 | 
 329 |   const providers = providersPayload?.providers ?? [];
 330 | 
 331 |   return (
 332 |     <div className="space-y-6">
 333 |       <div className="border-b border-[var(--rule)] pb-4">
 334 |         <h1 className="text-xl font-bold font-display text-[var(--ink)]">Administration &amp; Governance</h1>
 335 |         <p className="text-xs text-[var(--ink-muted)] mt-1">
 336 |           Offline runtime controls, server-side secret configuration checks, authorization tiers, and audit trail.
 337 |         </p>
 338 |       </div>
 339 | 
 340 |       <section className="surface p-4 flex flex-wrap items-center justify-between gap-4">
 341 |         <div className="flex items-start gap-3">
 342 |           {offlineMode ? (
 343 |             <WifiOff className="w-5 h-5 text-[var(--fire)] mt-0.5 shrink-0" />
 344 |           ) : (
 345 |             <Wifi className="w-5 h-5 text-[var(--sage)] mt-0.5 shrink-0" />
 346 |           )}
 347 |           <div>
 348 |             <h2 className="text-sm font-semibold text-[var(--ink)]">
 349 |               {offlineMode ? "Offline Local Mode Active" : "Connected Hybrid Mode Active"}
 350 |             </h2>
 351 |             <p className="text-xs text-[var(--ink-muted)] mt-0.5">
 352 |               When offline, external provider adapters are skipped and all operations run solely against the deterministic local physics engine and dispatch planner.
 353 |             </p>
 354 |           </div>
 355 |         </div>
 356 |         <ToggleSwitch
 357 |           checked={!offlineMode}
 358 |           disabled={busy}
 359 |           tone="sage"
 360 |           onChange={(online) => void handleToggle(online)}
 361 |           label={offlineMode ? "Offline Only" : "Cloud Enabled"}
 362 |         />
 363 |       </section>
 364 | 
 365 |       <section className="surface p-4 overflow-x-auto">
 366 |         <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
 367 |           <Shield className="w-4 h-4 text-[var(--sage)]" />
 368 |           Tool Authorization Tiers
 369 |         </h2>
 370 |         <table className="w-full text-xs">
 371 |           <thead>
 372 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 373 |               <th className="py-2 pr-3 font-medium">Tier</th>
 374 |               <th className="py-2 pr-3 font-medium">Policy Scope</th>
 375 |               <th className="py-2 font-medium">Representative Operations</th>
 376 |             </tr>
 377 |           </thead>
 378 |           <tbody className="divide-y divide-[var(--rule)]">
 379 |             <tr>
 380 |               <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--sage-strong)]">SUGGEST</td>
 381 |               <td className="py-2.5 pr-3 text-[var(--ink)]">Read-only, zero side effects</td>
 382 |               <td className="py-2.5 text-[var(--ink-secondary)]">Inspect cell, compare scenarios, explain fire spread</td>
 383 |             </tr>
 384 |             <tr>
 385 |               <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--ink)]">PREPARE</td>
 386 |               <td className="py-2.5 pr-3 text-[var(--ink)]">Drafts local immutable records</td>
 387 |               <td className="py-2.5 text-[var(--ink-secondary)]">Create scenario config, generate dispatch brief, prepare Adaption bundle</td>
 388 |             </tr>
 389 |             <tr>
 390 |               <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--fire)]">EXECUTE</td>
 391 |               <td className="py-2.5 pr-3 text-[var(--ink)]">Explicit initiation &amp; budget gate</td>
 392 |               <td className="py-2.5 text-[var(--ink-secondary)]">Start simulation run, toggle offline mode, external API inference</td>
 393 |             </tr>
 394 |           </tbody>
 395 |         </table>
 396 |       </section>
 397 | 
 398 |       <section className="surface p-4 overflow-x-auto">
 399 |         <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
 400 |           <Lock className="w-4 h-4 text-[var(--sage)]" />
 401 |           Server-Side Credential Presence (Values Never Exposed)
 402 |         </h2>
 403 |         <table className="w-full text-xs">
 404 |           <thead>
 405 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 406 |               <th className="py-2 pr-3 font-medium">Environment Variable</th>
 407 |               <th className="py-2 pr-3 font-medium">Adapter</th>
 408 |               <th className="py-2 font-medium text-right">Configured</th>
 409 |             </tr>
 410 |           </thead>
 411 |           <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
 412 |             {providers
 413 |               .filter((p) => p.envVarName !== "NONE")
 414 |               .map((p) => (
 415 |                 <tr key={p.providerId}>
 416 |                   <td className="py-2 pr-3 text-[var(--ink)]">{p.envVarName}</td>
 417 |                   <td className="py-2 pr-3 font-sans text-[var(--ink-secondary)]">{p.name}</td>
 418 |                   <td className={`py-2 text-right ${p.configured ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
 419 |                     {p.configured ? "CONFIGURED" : "UNSET"}
 420 |                   </td>
 421 |                 </tr>
 422 |               ))}
 423 |           </tbody>
 424 |         </table>
 425 |       </section>
 426 | 
 427 |       <section className="surface p-4 overflow-x-auto">
 428 |         <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
 429 |           Audit Log ({auditLogs.length})
 430 |         </h2>
 431 |         <table className="w-full text-[11px]">
 432 |           <thead>
 433 |             <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 434 |               <th className="py-2 pr-3 font-medium">Time</th>
 435 |               <th className="py-2 pr-3 font-medium">Actor</th>
 436 |               <th className="py-2 pr-3 font-medium">Tier</th>
 437 |               <th className="py-2 pr-3 font-medium">Action</th>
 438 |               <th className="py-2 pr-3 font-medium">Outcome</th>
 439 |               <th className="py-2 font-medium">Detail</th>
 440 |             </tr>
 441 |           </thead>
 442 |           <tbody className="divide-y divide-[var(--rule)] font-mono">
 443 |             {auditLogs.slice(0, 30).map((log) => (
 444 |               <tr key={log.auditId}>
 445 |                 <td className="py-2 pr-3 text-[var(--ink-muted)] whitespace-nowrap">
 446 |                   {new Date(log.at).toLocaleTimeString()}
 447 |                 </td>
 448 |                 <td className="py-2 pr-3 text-[var(--ink)] whitespace-nowrap">{log.actor}</td>
 449 |                 <td className="py-2 pr-3 text-[var(--fire)] whitespace-nowrap">{log.tier}</td>
 450 |                 <td className="py-2 pr-3 text-[var(--ink-secondary)] whitespace-nowrap">{log.action}</td>
 451 |                 <td className="py-2 pr-3 text-[var(--sage-strong)] whitespace-nowrap">{log.outcome}</td>
 452 |                 <td className="py-2 font-sans text-[var(--ink-secondary)]">{log.detail}</td>
 453 |               </tr>
 454 |             ))}
 455 |           </tbody>
 456 |         </table>
 457 |       </section>
 458 | 
 459 |       <div className="surface-terrain px-4 py-3 text-xs text-[var(--ink-secondary)]">
 460 |         Operational Safety Boundary: ALEX × FIRELINE is a software simulation and decision-support platform. Its outputs are not field-certified wildfire directives and are not connected to live emergency dispatch systems.
 461 |       </div>
 462 |     </div>
 463 |   );
 464 | }
 465 | 
```
