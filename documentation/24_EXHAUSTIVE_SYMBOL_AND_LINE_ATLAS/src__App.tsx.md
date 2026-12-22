# Line-by-Line Atlas: `src/App.tsx`

- **File**: [`src/App.tsx`](../../src/App.tsx)
- **Total Lines**: `1185`
- **Imports**: `22` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `1` · **Constants**: `1`



## Imports
- `L1–L1`: `import React, { useCallback, useEffect, useState } from "react";`
- `L2–L25`: `import {   Activity,   Bot,   Cpu,   Database,   Flame,   GitCompare,   Layers,   LayoutDashboard,   Map as MapIcon,   Menu,   MessageSquare,   M`
- `L26–L36`: `import type {   AgentTaskRecord,   AuditLogEntry,   DatasetVersion,   DomainEvent,   MissionRecord,   ScenarioComparisonResult,   ScenarioConfig,`
- `L37–L44`: `import {   api,   type AdaptionStatusPayload,   type ProactiveDispatchSummary,   type ProvidersPayload,   type RunSummaryItem,   type TelemetryPa`
- `L45–L45`: `import { AlexPanel, type AlexNavTarget, type AlexPanelHandle } from "./components/AlexPanel";`
- `L46–L46`: `import type { AlexControlAction } from "./core/alexControl";`
- `L47–L47`: `import type { LiveClientState } from "./lib/geminiLiveClient";`
- `L48–L48`: `import { ToggleSwitch } from "./components/ToggleSwitch";`
- `L49–L49`: `import { OverviewView } from "./views/OverviewView";`
- `L50–L50`: `import { CommandMapView } from "./views/CommandMapView";`
- `L51–L51`: `import { EarthIntelView } from "./views/EarthIntelView";`
- `L52–L52`: `import { ScenariosView } from "./views/ScenariosView";`
- `L53–L53`: `import { DatasetsView } from "./views/DatasetsView";`
- `L54–L54`: `import { PredictionsView } from "./views/PredictionsView";`
- `L55–L55`: `import { TacticalView } from "./views/TacticalView";`
- `L56–L56`: `import { OptimisationView } from "./views/OptimisationView";`
- `L57–L57`: `import { RunsView } from "./views/RunsView";`
- `L58–L58`: `import { ComparisonsView } from "./views/ComparisonsView";`
- `L59–L59`: `import { WindShiftMissionView } from "./views/WindShiftMissionView";`
- `L60–L60`: `import { BlackoutMissionView } from "./views/BlackoutMissionView";`
- `L61–L61`: `import { AdaptionLabView } from "./views/AdaptionLabView";`
- `L62–L62`: `import { AdminView, AgentIntelView, ProvidersView } from "./views/ProvidersAndAdminViews";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L86–L86` | `NAV_GROUPS` | `const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [` |

## Types, Interfaces & Enums
### type `ViewId` (`L64–L78`)
```ts
type ViewId =
  | "overview"
  | "map"
  | "earth"
  | "scenarios"
  | "datasets"
```

### interface `NavItem` (`L80–L84`)
- **Body (3 lines)**: `id: ViewId;`, `label: string;`, `icon: React.ComponentType<{ className?: string }>;`

### interface `ProactiveAlert` (`L118–L121`)
- **Body (2 lines)**: `runId: string;`, `summary: ProactiveDispatchSummary;`

## Function, Class & Component Breakdown
### export function `App` (`L123–L1184`, 1062 lines)
```ts
export default function App()
```
- **Calls**: `Error`, `EventSource`, `Notice`, `add`, `addEventListener`, `advanceWindShiftMission`, `all`, `async`, `bezier`, `calc`, `clearTimeout`, `close`, `createScenario`, `disruptWindShiftMission`, `endLiveSession`, `escape`, `filter`, `find`, `floor`, `getAdaptionStatus`, `getAgentTasks`, `getAuditLogs`, `getComparisons`, `getDataset`

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useCallback, useEffect, useState } from "react";
   2 | import {
   3 |   Activity,
   4 |   Bot,
   5 |   Cpu,
   6 |   Database,
   7 |   Flame,
   8 |   GitCompare,
   9 |   Layers,
  10 |   LayoutDashboard,
  11 |   Map as MapIcon,
  12 |   Menu,
  13 |   MessageSquare,
  14 |   Moon,
  15 |   PhoneOff,
  16 |   Radio,
  17 |   Satellite,
  18 |   ShieldCheck,
  19 |   Sliders,
  20 |   Sparkles,
  21 |   Sun,
  22 |   Users,
  23 |   Wind,
  24 |   X,
  25 | } from "lucide-react";
  26 | import type {
  27 |   AgentTaskRecord,
  28 |   AuditLogEntry,
  29 |   DatasetVersion,
  30 |   DomainEvent,
  31 |   MissionRecord,
  32 |   ScenarioComparisonResult,
  33 |   ScenarioConfig,
  34 |   SimulationRun,
  35 |   WindShiftMissionState,
  36 | } from "./core/contracts";
  37 | import {
  38 |   api,
  39 |   type AdaptionStatusPayload,
  40 |   type ProactiveDispatchSummary,
  41 |   type ProvidersPayload,
  42 |   type RunSummaryItem,
  43 |   type TelemetryPayload,
  44 | } from "./lib/api";
  45 | import { AlexPanel, type AlexNavTarget, type AlexPanelHandle } from "./components/AlexPanel";
  46 | import type { AlexControlAction } from "./core/alexControl";
  47 | import type { LiveClientState } from "./lib/geminiLiveClient";
  48 | import { ToggleSwitch } from "./components/ToggleSwitch";
  49 | import { OverviewView } from "./views/OverviewView";
  50 | import { CommandMapView } from "./views/CommandMapView";
  51 | import { EarthIntelView } from "./views/EarthIntelView";
  52 | import { ScenariosView } from "./views/ScenariosView";
  53 | import { DatasetsView } from "./views/DatasetsView";
  54 | import { PredictionsView } from "./views/PredictionsView";
  55 | import { TacticalView } from "./views/TacticalView";
  56 | import { OptimisationView } from "./views/OptimisationView";
  57 | import { RunsView } from "./views/RunsView";
  58 | import { ComparisonsView } from "./views/ComparisonsView";
  59 | import { WindShiftMissionView } from "./views/WindShiftMissionView";
  60 | import { BlackoutMissionView } from "./views/BlackoutMissionView";
  61 | import { AdaptionLabView } from "./views/AdaptionLabView";
  62 | import { AdminView, AgentIntelView, ProvidersView } from "./views/ProvidersAndAdminViews";
  63 | 
  64 | type ViewId =
  65 |   | "overview"
  66 |   | "map"
  67 |   | "earth"
  68 |   | "scenarios"
  69 |   | "datasets"
  70 |   | "predictions"
  71 |   | "tactical"
  72 |   | "optimisation"
  73 |   | "runs"
  74 |   | "comparisons"
  75 |   | "agents"
  76 |   | "adaption"
  77 |   | "providers"
  78 |   | "admin";
  79 | 
  80 | interface NavItem {
  81 |   id: ViewId;
  82 |   label: string;
  83 |   icon: React.ComponentType<{ className?: string }>;
  84 | }
  85 | 
  86 | const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  87 |   {
  88 |     title: "Operations",
  89 |     items: [
  90 |       { id: "overview", label: "Overview", icon: LayoutDashboard },
  91 |       { id: "map", label: "Command Map", icon: MapIcon },
  92 |       { id: "earth", label: "Earth Intel", icon: Satellite },
  93 |       { id: "scenarios", label: "Scenarios", icon: Layers },
  94 |       { id: "tactical", label: "Tactical", icon: Users },
  95 |       { id: "optimisation", label: "Optimisation", icon: Sliders },
  96 |     ],
  97 |   },
  98 |   {
  99 |     title: "Science & Data",
 100 |     items: [
 101 |       { id: "datasets", label: "Data Engine", icon: Database },
 102 |       { id: "predictions", label: "Predictions", icon: Sparkles },
 103 |       { id: "runs", label: "Runs", icon: Activity },
 104 |       { id: "comparisons", label: "Comparisons", icon: GitCompare },
 105 |     ],
 106 |   },
 107 |   {
 108 |     title: "Intelligence & System",
 109 |     items: [
 110 |       { id: "agents", label: "Agent Intel", icon: Bot },
 111 |       { id: "adaption", label: "Adaption Lab", icon: Flame },
 112 |       { id: "providers", label: "Providers", icon: Cpu },
 113 |       { id: "admin", label: "Administration", icon: ShieldCheck },
 114 |     ],
 115 |   },
 116 | ];
 117 | 
 118 | interface ProactiveAlert {
 119 |   runId: string;
 120 |   summary: ProactiveDispatchSummary;
 121 | }
 122 | 
 123 | export default function App() {
 124 |   const [dark, setDark] = useState(true);
 125 |   const [autoDispatch, setAutoDispatch] = useState<boolean>(() => {
 126 |     try {
 127 |       const saved = localStorage.getItem("fireline_auto_dispatch");
 128 |       return saved === null ? true : saved === "true";
 129 |     } catch {
 130 |       return true;
 131 |     }
 132 |   });
 133 |   const [proactiveAlert, setProactiveAlert] = useState<ProactiveAlert | null>(null);
 134 |   const [activeView, setActiveView] = useState<ViewId>("overview");
 135 |   const [mission01Open, setMission01Open] = useState(false);
 136 |   const [blackoutOpen, setBlackoutOpen] = useState(false);
 137 |   const [windShiftMission, setWindShiftMission] = useState<WindShiftMissionState | null>(null);
 138 |   const [activeSection, setActiveSection] = useState<string | null>(null);
 139 |   const [spotlightReq, setSpotlightReq] = useState<{
 140 |     viewId: ViewId;
 141 |     sectionId?: string;
 142 |     headingMatch?: string;
 143 |     seq: number;
 144 |   } | null>(null);
 145 |   const [sidebarOpen, setSidebarOpen] = useState(false);
 146 |   const [alexOpen, setAlexOpen] = useState(false);
 147 |   const [alexControlBatch, setAlexControlBatch] = useState<{ seq: number; actions: AlexControlAction[] } | null>(null);
 148 |   const [liveSessionState, setLiveSessionState] = useState<LiveClientState>("IDLE");
 149 |   const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
 150 |   const alexRef = React.useRef<AlexPanelHandle | null>(null);
 151 | 
 152 |   const [loading, setLoading] = useState(true);
 153 |   const [loadError, setLoadError] = useState<string | null>(null);
 154 |   const [offlineMode, setOfflineMode] = useState(false);
 155 | 
 156 |   const [dataset, setDataset] = useState<DatasetVersion | null>(null);
 157 |   const [availableDatasets, setAvailableDatasets] = useState<
 158 |     Array<{ datasetVersionId: string; name: string; sourceClass: string }>
 159 |   >([]);
 160 |   const [scenarios, setScenarios] = useState<ScenarioConfig[]>([]);
 161 |   const [runSummaries, setRunSummaries] = useState<RunSummaryItem[]>([]);
 162 |   const [runsFull, setRunsFull] = useState<Record<string, SimulationRun>>({});
 163 |   const [activeRunId, setActiveRunId] = useState<string | null>(null);
 164 |   const [riskLayer, setRiskLayer] = useState<number[]>([]);
 165 |   const [comparisons, setComparisons] = useState<ScenarioComparisonResult[]>([]);
 166 |   const [missions, setMissions] = useState<MissionRecord[]>([]);
 167 |   const [agentTasks, setAgentTasks] = useState<AgentTaskRecord[]>([]);
 168 |   const [events, setEvents] = useState<DomainEvent[]>([]);
 169 |   const [providersPayload, setProvidersPayload] = useState<ProvidersPayload | null>(null);
 170 |   const [adaption, setAdaption] = useState<AdaptionStatusPayload | null>(null);
 171 |   const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
 172 |   const [telemetry, setTelemetry] = useState<TelemetryPayload | null>(null);
 173 | 
 174 |   useEffect(() => {
 175 |     const root = document.documentElement;
 176 |     if (dark) root.classList.add("dark");
 177 |     else root.classList.remove("dark");
 178 |   }, [dark]);
 179 | 
 180 |   useEffect(() => {
 181 |     const onQuota = () => setMapsQuotaExceeded(true);
 182 |     window.addEventListener("gmp-quota-exceeded", onQuota);
 183 |     return () => window.removeEventListener("gmp-quota-exceeded", onQuota);
 184 |   }, []);
 185 | 
 186 |   const handleToggleAutoDispatch = useCallback((next: boolean) => {
 187 |     setAutoDispatch(next);
 188 |     try {
 189 |       localStorage.setItem("fireline_auto_dispatch", String(next));
 190 |     } catch {
 191 |       // Ignore storage errors
 192 |     }
 193 |   }, []);
 194 | 
 195 |   const loadRunDetail = useCallback(async (runId: string) => {
 196 |     const [full, riskRes] = await Promise.all([api.getRun(runId), api.getRunRisk(runId)]);
 197 |     setRunsFull((prev) => ({ ...prev, [runId]: full }));
 198 |     setRiskLayer(riskRes.risk);
 199 |   }, []);
 200 | 
 201 |   const hydrateAll = useCallback(async () => {
 202 |     setLoadError(null);
 203 |     try {
 204 |       const [
 205 |         sys,
 206 |         dsListRes,
 207 |         scnRes,
 208 |         runsRes,
 209 |         cmpRes,
 210 |         misRes,
 211 |         taskRes,
 212 |         evRes,
 213 |         provRes,
 214 |         adpRes,
 215 |         audRes,
 216 |         telRes,
 217 |         wmsRes,
 218 |       ] = await Promise.all([
 219 |         api.getSystemStatus(),
 220 |         api.getDatasets(),
 221 |         api.getScenarios(),
 222 |         api.getRuns(),
 223 |         api.getComparisons(),
 224 |         api.getMissions(),
 225 |         api.getAgentTasks(),
 226 |         api.getEvents(),
 227 |         api.getProviders(),
 228 |         api.getAdaptionStatus(),
 229 |         api.getAuditLogs(),
 230 |         api.getTelemetry(),
 231 |         api.listWindShiftMissions().catch(() => ({ items: [] as WindShiftMissionState[] })),
 232 |       ]);
 233 | 
 234 |       const primaryDsItem =
 235 |         dsListRes.items.find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026") ??
 236 |         dsListRes.items.find((d) => d.sourceClass === "LIVE_INGESTED") ??
 237 |         dsListRes.items.find((d) => d.sourceClass === "UPLOADED") ??
 238 |         dsListRes.items[0];
 239 |       if (!primaryDsItem) {
 240 |         throw new Error("No dataset available in FIRELINE store.");
 241 |       }
 242 |       const ds = await api.getDataset(primaryDsItem.datasetVersionId);
 243 | 
 244 |       setOfflineMode(sys.offlineMode);
 245 |       setDataset(ds);
 246 |       setAvailableDatasets(
 247 |         dsListRes.items.map((d) => ({
 248 |           datasetVersionId: d.datasetVersionId,
 249 |           name: d.name,
 250 |           sourceClass: d.sourceClass,
 251 |         })),
 252 |       );
 253 |       setScenarios(scnRes.items);
 254 |       setRunSummaries(runsRes.items);
 255 |       setComparisons(cmpRes.items);
 256 |       setMissions(misRes.items);
 257 |       setAgentTasks(taskRes.items);
 258 |       setEvents(evRes.items);
 259 |       setProvidersPayload(provRes);
 260 |       setAdaption(adpRes);
 261 |       setAuditLogs(audRes.items);
 262 |       setTelemetry(telRes);
 263 |       if (wmsRes.items.length > 0) {
 264 |         setWindShiftMission(wmsRes.items[0]);
 265 |       }
 266 | 
 267 |       const initialRunId =
 268 |         cmpRes.items[0]?.runs[2]?.runId ??
 269 |         sys.activeRunId ??
 270 |         runsRes.items[0]?.runId ??
 271 |         null;
 272 | 
 273 |       if (initialRunId) {
 274 |         setActiveRunId(initialRunId);
 275 |         const idsToFetch = new Set<string>([initialRunId]);
 276 |         for (const r of cmpRes.items[0]?.runs ?? []) {
 277 |           idsToFetch.add(r.runId);
 278 |         }
 279 |         const fetched = await Promise.all(
 280 |           Array.from(idsToFetch).map((id) => api.getRun(id).catch(() => null)),
 281 |         );
 282 |         const map: Record<string, SimulationRun> = {};
 283 |         for (const item of fetched) {
 284 |           if (item) map[item.runId] = item;
 285 |         }
 286 |         setRunsFull((prev) => ({ ...prev, ...map }));
 287 |         const riskRes = await api.getRunRisk(initialRunId);
 288 |         setRiskLayer(riskRes.risk);
 289 |       }
 290 |     } catch (err) {
 291 |       setLoadError(err instanceof Error ? err.message : "Failed to load FIRELINE workspace");
 292 |     } finally {
 293 |       setLoading(false);
 294 |     }
 295 |   }, []);
 296 | 
 297 |   useEffect(() => {
 298 |     void hydrateAll();
 299 |   }, [hydrateAll]);
 300 | 
 301 |   useEffect(() => {
 302 |     const es = new EventSource("/v1/events/stream");
 303 |     es.onmessage = (msg) => {
 304 |       try {
 305 |         const ev = JSON.parse(msg.data) as DomainEvent;
 306 |         if (!ev || !ev.eventId) return;
 307 |         setEvents((prev) => {
 308 |           if (prev.some((p) => p.eventId === ev.eventId)) return prev;
 309 |           return [ev, ...prev].slice(0, 120);
 310 |         });
 311 |         if (ev.eventType === "trigger.alert.fired" && ev.runId && ev.payload?.severity === "CRITICAL") {
 312 |           setProactiveAlert((prev) => ({
 313 |             runId: ev.runId!,
 314 |             summary: {
 315 |               nwcgClass: `TRIGGER: ${String(ev.payload.triggerId ?? "CRITICAL")}`,
 316 |               totalPersonnel: prev?.summary.totalPersonnel ?? 0,
 317 |               primaryRoute: String(ev.payload.recommendedAction ?? "Open Earth Intel"),
 318 |               affectedAreaHa: prev?.summary.affectedAreaHa ?? 0,
 319 |               potentially120mHa: prev?.summary.potentially120mHa ?? 0,
 320 |             },
 321 |           }));
 322 |         }
 323 |         if (
 324 |           ev.missionId &&
 325 |           (ev.eventType === "mission.disruption.applied" ||
 326 |             ev.eventType === "mission.checkpoint.created" ||
 327 |             ev.eventType === "simulation.replan.completed" ||
 328 |             ev.eventType === "mission.evaluation.updated")
 329 |         ) {
 330 |           void api
 331 |             .getWindShiftMissionState(ev.missionId)
 332 |             .then((st) => setWindShiftMission(st))
 333 |             .catch(() => {
 334 |               // Ignore non-Wind-Shift missions
 335 |             });
 336 |         }
 337 |       } catch {
 338 |         // Ignore heartbeat frames
 339 |       }
 340 |     };
 341 |     return () => {
 342 |       es.close();
 343 |     };
 344 |   }, []);
 345 | 
 346 |   const refreshDispatchSideEffects = useCallback(async () => {
 347 |     const [taskRes, evRes, audRes] = await Promise.all([
 348 |       api.getAgentTasks(),
 349 |       api.getEvents(),
 350 |       api.getAuditLogs(),
 351 |     ]);
 352 |     setAgentTasks(taskRes.items);
 353 |     setEvents(evRes.items);
 354 |     setAuditLogs(audRes.items);
 355 |   }, []);
 356 | 
 357 |   const handleSelectRun = useCallback(
 358 |     async (runId: string, openMap = false) => {
 359 |       setActiveRunId(runId);
 360 |       if (!runsFull[runId]) {
 361 |         await loadRunDetail(runId);
 362 |       } else {
 363 |         const riskRes = await api.getRunRisk(runId);
 364 |         setRiskLayer(riskRes.risk);
 365 |       }
 366 |       if (openMap) setActiveView("map");
 367 |     },
 368 |     [runsFull, loadRunDetail],
 369 |   );
 370 | 
 371 |   const handleRunSingleScenario = useCallback(
 372 |     async (payload: Record<string, unknown>) => {
 373 |       const scenario = await api.createScenario(payload);
 374 |       const started = await api.startRun(scenario.scenarioId);
 375 |       await loadRunDetail(started.runId);
 376 |       const [scnRes, runsRes, misRes, evRes, audRes, taskRes] = await Promise.all([
 377 |         api.getScenarios(),
 378 |         api.getRuns(),
 379 |         api.getMissions(),
 380 |         api.getEvents(),
 381 |         api.getAuditLogs(),
 382 |         api.getAgentTasks(),
 383 |       ]);
 384 |       setScenarios(scnRes.items);
 385 |       setRunSummaries(runsRes.items);
 386 |       setMissions(misRes.items);
 387 |       setEvents(evRes.items);
 388 |       setAuditLogs(audRes.items);
 389 |       setAgentTasks(taskRes.items);
 390 |       setActiveRunId(started.runId);
 391 | 
 392 |       if (autoDispatch && started.proactiveDispatch) {
 393 |         setProactiveAlert({ runId: started.runId, summary: started.proactiveDispatch });
 394 |         setActiveView("earth");
 395 |       } else {
 396 |         setActiveView("map");
 397 |       }
 398 |     },
 399 |     [loadRunDetail, autoDispatch],
 400 |   );
 401 | 
 402 |   const handleRunComparison = useCallback(
 403 |     async (payload?: Record<string, unknown>) => {
 404 |       const res = await api.runComparison(
 405 |         payload ?? {
 406 |           name: "Baseline Fair A/B/C Comparison",
 407 |           datasetVersionId: dataset?.datasetVersionId,
 408 |           randomSeed: 41027,
 409 |         },
 410 |       );
 411 |       const fetched = await Promise.all(res.comparison.runs.map((r) => api.getRun(r.runId)));
 412 |       const map: Record<string, SimulationRun> = {};
 413 |       for (const r of fetched) map[r.runId] = r;
 414 |       setRunsFull((prev) => ({ ...prev, ...map }));
 415 | 
 416 |       const [cmpRes, runsRes, scnRes, evRes, audRes, taskRes] = await Promise.all([
 417 |         api.getComparisons(),
 418 |         api.getRuns(),
 419 |         api.getScenarios(),
 420 |         api.getEvents(),
 421 |         api.getAuditLogs(),
 422 |         api.getAgentTasks(),
 423 |       ]);
 424 |       setComparisons(cmpRes.items);
 425 |       setRunSummaries(runsRes.items);
 426 |       setScenarios(scnRes.items);
 427 |       setEvents(evRes.items);
 428 |       setAuditLogs(audRes.items);
 429 |       setAgentTasks(taskRes.items);
 430 | 
 431 |       const optRunId = res.comparison.runs[2]?.runId;
 432 |       if (optRunId) {
 433 |         setActiveRunId(optRunId);
 434 |         const riskRes = await api.getRunRisk(optRunId);
 435 |         setRiskLayer(riskRes.risk);
 436 |         if (autoDispatch && res.proactiveDispatch) {
 437 |           setProactiveAlert({ runId: optRunId, summary: res.proactiveDispatch });
 438 |         }
 439 |       }
 440 |       setActiveView("comparisons");
 441 |     },
 442 |     [dataset?.datasetVersionId, autoDispatch],
 443 |   );
 444 | 
 445 |   const handlePrepareAdaption = useCallback(async () => {
 446 |     await api.prepareAdaptionDataset();
 447 |     const [adpRes, audRes, evRes] = await Promise.all([
 448 |       api.getAdaptionStatus(),
 449 |       api.getAuditLogs(),
 450 |       api.getEvents(),
 451 |     ]);
 452 |     setAdaption(adpRes);
 453 |     setAuditLogs(audRes.items);
 454 |     setEvents(evRes.items);
 455 |   }, []);
 456 | 
 457 |   const handleSelectDataset = useCallback(async (datasetVersionId: string) => {
 458 |     const next = await api.getDataset(datasetVersionId);
 459 |     setDataset(next);
 460 |   }, []);
 461 | 
 462 |   const handleDatasetCreated = useCallback(
 463 |     async (next: DatasetVersion) => {
 464 |       setDataset(next);
 465 |       setAvailableDatasets((prev) => {
 466 |         const filtered = prev.filter((d) => d.datasetVersionId !== next.datasetVersionId);
 467 |         return [
 468 |           { datasetVersionId: next.datasetVersionId, name: next.name, sourceClass: next.sourceClass },
 469 |           ...filtered,
 470 |         ];
 471 |       });
 472 |       const [taskRes, evRes, audRes, telRes] = await Promise.all([
 473 |         api.getAgentTasks(),
 474 |         api.getEvents(),
 475 |         api.getAuditLogs(),
 476 |         api.getTelemetry(),
 477 |       ]);
 478 |       setAgentTasks(taskRes.items);
 479 |       setEvents(evRes.items);
 480 |       setAuditLogs(audRes.items);
 481 |       setTelemetry(telRes);
 482 |     },
 483 |     [],
 484 |   );
 485 | 
 486 |   const handleIngestRealLocation = useCallback(
 487 |     async (lat?: number, lon?: number, name?: string) => {
 488 |       const res = await api.ingestRealDataset({ lat, lon, name, runComparison: true });
 489 |       await handleDatasetCreated(res.datasetVersion);
 490 |       if (res.comparison?.runs[2]?.runId) {
 491 |         const fetched = await Promise.all(res.comparison.runs.map((r) => api.getRun(r.runId)));
 492 |         const map: Record<string, SimulationRun> = {};
 493 |         for (const r of fetched) map[r.runId] = r;
 494 |         setRunsFull((prev) => ({ ...prev, ...map }));
 495 |         const optRunId = res.comparison.runs[2].runId;
 496 |         setActiveRunId(optRunId);
 497 |         const riskRes = await api.getRunRisk(optRunId);
 498 |         setRiskLayer(riskRes.risk);
 499 |       }
 500 |       const [cmpRes, runsRes, scnRes] = await Promise.all([
 501 |         api.getComparisons(),
 502 |         api.getRuns(),
 503 |         api.getScenarios(),
 504 |       ]);
 505 |       setComparisons(cmpRes.items);
 506 |       setRunSummaries(runsRes.items);
 507 |       setScenarios(scnRes.items);
 508 |       return res;
 509 |     },
 510 |     [handleDatasetCreated],
 511 |   );
 512 | 
 513 |   const handleToggleOffline = useCallback(async (next: boolean) => {
 514 |     const res = await api.setOfflineMode(next);
 515 |     setOfflineMode(res.offlineMode);
 516 |     const [provRes, audRes] = await Promise.all([api.getProviders(), api.getAuditLogs()]);
 517 |     setProvidersPayload(provRes);
 518 |     setAuditLogs(audRes.items);
 519 |   }, []);
 520 | 
 521 |   const activeRun = activeRunId ? runsFull[activeRunId] ?? null : null;
 522 |   const allLoadedRuns = Object.values(runsFull);
 523 | 
 524 |   const syncMissionState = useCallback(
 525 |     async (state: WindShiftMissionState) => {
 526 |       setWindShiftMission(state);
 527 |       setActiveRunId(state.runId);
 528 |       await loadRunDetail(state.runId);
 529 |       const [runsRes, misRes, evRes, audRes] = await Promise.all([
 530 |         api.getRuns(),
 531 |         api.getMissions(),
 532 |         api.getEvents(),
 533 |         api.getAuditLogs(),
 534 |       ]);
 535 |       setRunSummaries(runsRes.items);
 536 |       setMissions(misRes.items);
 537 |       setEvents(evRes.items);
 538 |       setAuditLogs(audRes.items);
 539 |     },
 540 |     [loadRunDetail],
 541 |   );
 542 | 
 543 |   const handleStartWindShift = useCallback(
 544 |     async (overrides?: Parameters<typeof api.startWindShiftMission>[0]) => {
 545 |       const state = await api.startWindShiftMission({
 546 |         datasetVersionId: dataset?.datasetVersionId,
 547 |         ...overrides,
 548 |       });
 549 |       await syncMissionState(state);
 550 |       return state;
 551 |     },
 552 |     [dataset?.datasetVersionId, syncMissionState],
 553 |   );
 554 | 
 555 |   const handleStepWindShift = useCallback(async () => {
 556 |     if (!windShiftMission) return;
 557 |     await api.stepRun(windShiftMission.runId);
 558 |     const state = await api.getWindShiftMissionState(windShiftMission.missionId);
 559 |     await syncMissionState(state);
 560 |   }, [windShiftMission, syncMissionState]);
 561 | 
 562 |   const handleAdvanceWindShift = useCallback(
 563 |     async (targetTick: number) => {
 564 |       if (!windShiftMission) return;
 565 |       const state = await api.advanceWindShiftMission(windShiftMission.missionId, targetTick);
 566 |       await syncMissionState(state);
 567 |     },
 568 |     [windShiftMission, syncMissionState],
 569 |   );
 570 | 
 571 |   const handleDisruptWindShift = useCallback(async () => {
 572 |     if (!windShiftMission) return;
 573 |     const state = await api.disruptWindShiftMission(windShiftMission.missionId);
 574 |     await syncMissionState(state);
 575 |   }, [windShiftMission, syncMissionState]);
 576 | 
 577 |   const handleReplanWindShift = useCallback(async () => {
 578 |     if (!windShiftMission) return;
 579 |     const state = await api.replanWindShiftMission(windShiftMission.missionId);
 580 |     await syncMissionState(state);
 581 |   }, [windShiftMission, syncMissionState]);
 582 | 
 583 |   const handleCompareWindShift = useCallback(async () => {
 584 |     if (!windShiftMission) return;
 585 |     await api.getWindShiftComparison(windShiftMission.missionId, true);
 586 |     const state = await api.getWindShiftMissionState(windShiftMission.missionId);
 587 |     await syncMissionState(state);
 588 |   }, [windShiftMission, syncMissionState]);
 589 | 
 590 |   const navigateTo = useCallback((view: string) => {
 591 |     setMission01Open(false);
 592 |     setBlackoutOpen(false);
 593 |     setActiveView(view as ViewId);
 594 |     setActiveSection(null);
 595 |     setSpotlightReq(null);
 596 |     setSidebarOpen(false);
 597 |   }, []);
 598 | 
 599 |   const handleAlexControlActions = useCallback(
 600 |     (actions: AlexControlAction[]) => {
 601 |       if (!actions || actions.length === 0) return;
 602 |       const mapActions: AlexControlAction[] = [];
 603 |       for (const act of actions) {
 604 |         if (act.type === "mission_control") {
 605 |           setBlackoutOpen(false);
 606 |           if (act.action === "open") {
 607 |             setMission01Open(true);
 608 |           } else if (act.action === "close") {
 609 |             setMission01Open(false);
 610 |           } else if (act.action === "step") {
 611 |             setMission01Open(true);
 612 |             void handleStepWindShift();
 613 |           } else if (act.action === "disrupt") {
 614 |             setMission01Open(true);
 615 |             void handleDisruptWindShift();
 616 |           } else if (act.action === "replan") {
 617 |             setMission01Open(true);
 618 |             void handleReplanWindShift();
 619 |           } else if (act.action === "compare") {
 620 |             setMission01Open(true);
 621 |             void handleCompareWindShift();
 622 |           }
 623 |         } else {
 624 |           mapActions.push(act);
 625 |         }
 626 |       }
 627 |       if (mapActions.length > 0) {
 628 |         setMission01Open(false);
 629 |         setBlackoutOpen(false);
 630 |         setActiveView("map");
 631 |         setAlexControlBatch({ seq: Date.now() + Math.floor(Math.random() * 1000), actions: mapActions });
 632 |       }
 633 |     },
 634 |     [handleStepWindShift, handleDisruptWindShift, handleReplanWindShift, handleCompareWindShift],
 635 |   );
 636 | 
 637 |   const handleAlexNavigateTarget = useCallback((target: AlexNavTarget) => {
 638 |     const nextView = target.viewId as ViewId;
 639 |     setMission01Open(false);
 640 |     setBlackoutOpen(false);
 641 |     setActiveView(nextView);
 642 |     setActiveSection(target.sectionId ?? null);
 643 |     setSidebarOpen(false);
 644 |     if (target.sectionId || target.headingMatch) {
 645 |       setSpotlightReq({
 646 |         viewId: nextView,
 647 |         sectionId: target.sectionId,
 648 |         headingMatch: target.headingMatch,
 649 |         seq: Date.now(),
 650 |       });
 651 |     } else {
 652 |       setSpotlightReq(null);
 653 |     }
 654 |   }, []);
 655 | 
 656 |   useEffect(() => {
 657 |     if (!spotlightReq || spotlightReq.viewId !== activeView) return;
 658 |     let removeTimer: number | null = null;
 659 |     let highlightedEl: HTMLElement | null = null;
 660 | 
 661 |     const findTimer = window.setTimeout(() => {
 662 |       const mainEl = document.querySelector("main");
 663 |       if (!mainEl) return;
 664 | 
 665 |       let found: HTMLElement | null = null;
 666 |       if (spotlightReq.sectionId) {
 667 |         const safeId =
 668 |           typeof CSS !== "undefined" && typeof CSS.escape === "function"
 669 |             ? CSS.escape(spotlightReq.sectionId)
 670 |             : spotlightReq.sectionId.replace(/[^a-zA-Z0-9_-]/g, "");
 671 |         found = mainEl.querySelector<HTMLElement>(`[data-alex-section="${safeId}"]`);
 672 |       }
 673 | 
 674 |       if (!found && spotlightReq.headingMatch) {
 675 |         const needle = spotlightReq.headingMatch.trim().toLowerCase();
 676 |         const candidates = mainEl.querySelectorAll<HTMLElement>("h1, h2, h3, h4");
 677 |         for (const el of candidates) {
 678 |           if (el.textContent?.toLowerCase().includes(needle)) {
 679 |             found =
 680 |               el.closest<HTMLElement>(".surface, .surface-subtle, .surface-terrain, section, article") ??
 681 |               el;
 682 |             break;
 683 |           }
 684 |         }
 685 |       }
 686 | 
 687 |       if (!found) return;
 688 |       for (const prev of mainEl.querySelectorAll(".alex-spotlight")) {
 689 |         prev.classList.remove("alex-spotlight");
 690 |       }
 691 |       highlightedEl = found;
 692 |       found.scrollIntoView({ behavior: "smooth", block: "center" });
 693 |       found.classList.add("alex-spotlight");
 694 |       removeTimer = window.setTimeout(() => {
 695 |         highlightedEl?.classList.remove("alex-spotlight");
 696 |       }, 2700);
 697 |     }, 95);
 698 | 
 699 |     return () => {
 700 |       window.clearTimeout(findTimer);
 701 |       if (removeTimer !== null) window.clearTimeout(removeTimer);
 702 |       highlightedEl?.classList.remove("alex-spotlight");
 703 |     };
 704 |   }, [spotlightReq, activeView]);
 705 | 
 706 |   const renderMainContent = () => {
 707 |     if (loading) {
 708 |       return (
 709 |         <div className="flex items-center justify-center min-h-[380px] text-sm text-[var(--ink-muted)] font-mono">
 710 |           Initializing deterministic FIRELINE runtime…
 711 |         </div>
 712 |       );
 713 |     }
 714 | 
 715 |     if (loadError || !dataset) {
 716 |       return (
 717 |         <div className="p-6 border border-[var(--fire)] bg-[var(--fire-soft)] text-sm text-[var(--ink)] space-y-3">
 718 |           <p>{loadError ?? "Unable to load primary FIRELINE dataset."}</p>
 719 |           <button
 720 |             type="button"
 721 |             onClick={() => void hydrateAll()}
 722 |             className="px-3 py-1.5 text-xs bg-[var(--fire)] text-white cursor-pointer"
 723 |           >
 724 |             Retry Load
 725 |           </button>
 726 |         </div>
 727 |       );
 728 |     }
 729 | 
 730 |     if (blackoutOpen) {
 731 |       return <BlackoutMissionView dark={dark} />;
 732 |     }
 733 | 
 734 |     if (mission01Open) {
 735 |       return (
 736 |         <WindShiftMissionView
 737 |           dataset={dataset}
 738 |           mission={windShiftMission}
 739 |           runSnapshots={activeRun?.runId === windShiftMission?.runId ? activeRun?.snapshots ?? [] : []}
 740 |           riskLayer={riskLayer}
 741 |           dark={dark}
 742 |           onStartMission={handleStartWindShift}
 743 |           onStepTick={handleStepWindShift}
 744 |           onAdvanceToTick={handleAdvanceWindShift}
 745 |           onTriggerDisruption={handleDisruptWindShift}
 746 |           onExecuteReplan={handleReplanWindShift}
 747 |           onRunComparison={handleCompareWindShift}
 748 |           onUpdateEnvironment={async (patch, note) => {
 749 |             if (!windShiftMission) return;
 750 |             const next = await api.updateMissionEnvironment(windShiftMission.missionId, {
 751 |               ...patch,
 752 |               ...(note ? { note } : {}),
 753 |             });
 754 |             await syncMissionState(next);
 755 |           }}
 756 |           onAutoDemo={async (overrides) => {
 757 |             const started = await api.startWindShiftMission({
 758 |               datasetVersionId: dataset.datasetVersionId,
 759 |               ...overrides,
 760 |             });
 761 |             const disruptTick = started.disruptionAtTick;
 762 |             await api.advanceWindShiftMission(started.missionId, disruptTick);
 763 |             await api.disruptWindShiftMission(started.missionId);
 764 |             await api.replanWindShiftMission(started.missionId);
 765 |             await api.getWindShiftComparison(started.missionId, true);
 766 |             const finalState = await api.advanceWindShiftMission(started.missionId, started.totalTicks);
 767 |             await syncMissionState(finalState);
 768 |           }}
 769 |         />
 770 |       );
 771 |     }
 772 | 
 773 |     switch (activeView) {
 774 |       case "overview":
 775 |         return (
 776 |           <OverviewView
 777 |             activeRun={activeRun}
 778 |             comparison={comparisons[0] ?? null}
 779 |             events={events}
 780 |             missions={missions}
 781 |             providers={providersPayload?.providers ?? []}
 782 |             datasetReadiness={dataset.readiness.status}
 783 |             offlineMode={offlineMode}
 784 |             dark={dark}
 785 |             onNavigate={navigateTo}
 786 |           />
 787 |         );
 788 |       case "map":
 789 |         return activeRun ? (
 790 |           <CommandMapView
 791 |             dataset={dataset}
 792 |             activeRun={activeRun}
 793 |             riskLayer={riskLayer}
 794 |             dark={dark}
 795 |             offlineMode={offlineMode}
 796 |             onIngestRealLocation={(lat, lng) => handleIngestRealLocation(lat, lng)}
 797 |             secondaryIgnition={
 798 |               windShiftMission?.runId === activeRun.runId
 799 |                 ? windShiftMission.appliedSecondaryIgnition
 800 |                 : null
 801 |             }
 802 |             previousWindFromDeg={
 803 |               windShiftMission?.runId === activeRun.runId
 804 |                 ? windShiftMission.runtimeEnvironment.previousWindFromDeg
 805 |                 : null
 806 |             }
 807 |             alexControlBatch={alexControlBatch}
 808 |           />
 809 |         ) : (
 810 |           <div className="p-6 text-xs text-[var(--ink-muted)]">Select a simulation run to inspect the grid.</div>
 811 |         );
 812 |       case "earth":
 813 |         return activeRun ? (
 814 |           <EarthIntelView
 815 |             dataset={dataset}
 816 |             run={activeRun}
 817 |             riskLayer={riskLayer}
 818 |             dark={dark}
 819 |             offlineMode={offlineMode}
 820 |             autoDispatch={autoDispatch}
 821 |             onToggleAutoDispatch={handleToggleAutoDispatch}
 822 |             onDispatchCreated={() => void refreshDispatchSideEffects()}
 823 |             onIngestRealLocation={(lat, lng) => handleIngestRealLocation(lat, lng)}
 824 |           />
 825 |         ) : (
 826 |           <div className="p-6 text-xs text-[var(--ink-muted)]">Select a simulation run to launch Earth Intelligence.</div>
 827 |         );
 828 |       case "scenarios":
 829 |         return (
 830 |           <ScenariosView
 831 |             datasetVersionId={dataset.datasetVersionId}
 832 |             scenarios={scenarios}
 833 |             onRunSingle={handleRunSingleScenario}
 834 |             onRunCompare={handleRunComparison}
 835 |           />
 836 |         );
 837 |       case "datasets":
 838 |         return (
 839 |           <DatasetsView
 840 |             dataset={dataset}
 841 |             availableDatasets={availableDatasets}
 842 |             onSelectDataset={(id) => void handleSelectDataset(id)}
 843 |             onDatasetCreated={(next) => void handleDatasetCreated(next)}
 844 |             onIngestRealLocation={handleIngestRealLocation}
 845 |           />
 846 |         );
 847 |       case "predictions":
 848 |         return activeRun ? (
 849 |           <PredictionsView activeRun={activeRun} riskLayer={riskLayer} dark={dark} />
 850 |         ) : null;
 851 |       case "tactical":
 852 |         return activeRun ? <TacticalView activeRun={activeRun} dark={dark} /> : null;
 853 |       case "optimisation":
 854 |         return (
 855 |           <OptimisationView
 856 |             datasetVersionId={dataset.datasetVersionId}
 857 |             onRunComparisonWithWeights={handleRunComparison}
 858 |           />
 859 |         );
 860 |       case "runs":
 861 |         return (
 862 |           <RunsView
 863 |             runs={runSummaries}
 864 |             activeRunId={activeRunId}
 865 |             onSelectRun={(id, openMap) => void handleSelectRun(id, openMap)}
 866 |           />
 867 |         );
 868 |       case "comparisons":
 869 |         return (
 870 |           <ComparisonsView
 871 |             comparisons={comparisons}
 872 |             runs={allLoadedRuns}
 873 |             dark={dark}
 874 |             onRunNewComparison={() => handleRunComparison()}
 875 |             onSelectRun={(id) => void handleSelectRun(id, true)}
 876 |             windShiftComparison={windShiftMission?.comparison ?? null}
 877 |           />
 878 |         );
 879 |       case "agents":
 880 |         return <AgentIntelView agentTasks={agentTasks} missions={missions} />;
 881 |       case "adaption":
 882 |         return <AdaptionLabView adaption={adaption} onPrepareDataset={handlePrepareAdaption} />;
 883 |       case "providers":
 884 |         return <ProvidersView providersPayload={providersPayload} telemetry={telemetry} />;
 885 |       case "admin":
 886 |         return (
 887 |           <AdminView
 888 |             offlineMode={offlineMode}
 889 |             providersPayload={providersPayload}
 890 |             auditLogs={auditLogs}
 891 |             onToggleOffline={handleToggleOffline}
 892 |           />
 893 |         );
 894 |       default:
 895 |         return null;
 896 |     }
 897 |   };
 898 | 
 899 |   return (
 900 |     <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink)]">
 901 |       {/* Sculpted Curved Top Bar */}
 902 |       <header className="sticky top-0 z-30 h-14 shrink-0 flex items-center justify-between gap-3 px-3 sm:px-5 border-b border-[var(--rule)] glass-sheet">
 903 |         <div className="flex items-center gap-2.5 min-w-0">
 904 |           <button
 905 |             type="button"
 906 |             onClick={() => setSidebarOpen((v) => !v)}
 907 |             className="lg:hidden p-2 rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
 908 |             aria-label="Toggle navigation menu"
 909 |           >
 910 |             {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
 911 |           </button>
 912 | 
 913 |           <button
 914 |             type="button"
 915 |             onClick={() => navigateTo("overview")}
 916 |             className="flex items-center gap-2 shrink-0 cursor-pointer"
 917 |           >
 918 |             <Flame className="w-4 h-4 text-[var(--fire)]" />
 919 |             <span className="text-sm font-bold font-display tracking-tight whitespace-nowrap text-[var(--ink)]">
 920 |               ALEX <span className="text-[var(--ink-muted)] font-normal">×</span> FIRELINE
 921 |             </span>
 922 |           </button>
 923 | 
 924 |           {activeRun && (
 925 |             <div className="hidden md:flex items-center gap-2 pl-3 ml-2 border-l border-[var(--rule)]">
 926 |               <label htmlFor="active-run-select" className="text-[11px] font-mono text-[var(--ink-muted)] whitespace-nowrap">
 927 |                 RUN
 928 |               </label>
 929 |               <select
 930 |                 id="active-run-select"
 931 |                 value={activeRunId ?? ""}
 932 |                 onChange={(e) => void handleSelectRun(e.target.value, false)}
 933 |                 className="max-w-[300px] px-3 py-1.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
 934 |               >
 935 |                 {runSummaries.map((r) => (
 936 |                   <option key={r.runId} value={r.runId}>
 937 |                     {r.runId} ({r.strategyId})
 938 |                   </option>
 939 |                 ))}
 940 |               </select>
 941 |             </div>
 942 |           )}
 943 |         </div>
 944 | 
 945 |         <div className="flex items-center gap-2.5 shrink-0">
 946 |           <div className="hidden xl:flex items-center gap-2 pr-3 border-r border-[var(--rule)]">
 947 |             <ToggleSwitch
 948 |               id="topbar-auto-dispatch"
 949 |               size="sm"
 950 |               tone="fire"
 951 |               checked={autoDispatch}
 952 |               onChange={handleToggleAutoDispatch}
 953 |               label="Auto-Dispatch"
 954 |             />
 955 |           </div>
 956 | 
 957 |           <div className="hidden sm:flex items-center gap-2">
 958 |             <ToggleSwitch
 959 |               id="topbar-offline-mode"
 960 |               size="sm"
 961 |               tone="sage"
 962 |               checked={!offlineMode}
 963 |               onChange={(online) => void handleToggleOffline(!online)}
 964 |               label={offlineMode ? "Offline" : "Local+Cloud"}
 965 |             />
 966 |           </div>
 967 | 
 968 |           <button
 969 |             type="button"
 970 |             onClick={() => setDark((d) => !d)}
 971 |             className="p-2 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--bg-terrain)] cursor-pointer"
 972 |             aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
 973 |             title={dark ? "Light cartographic paper theme" : "Dark obsidian tactical theme"}
 974 |           >
 975 |             {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
 976 |           </button>
 977 | 
 978 |           {(liveSessionState === "CONNECTED" || liveSessionState === "ENDING") && (
 979 |             <button
 980 |               type="button"
 981 |               onClick={() => alexRef.current?.endLiveSession("Operator clicked End Live in header")}
 982 |               className="msg-enter inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
 983 |               title="End the connected Gemini Live voice session (active simulations continue)"
 984 |             >
 985 |               <PhoneOff className="w-3.5 h-3.5" />
 986 |               <span className="hidden sm:inline">{liveSessionState === "ENDING" ? "Ending…" : "End Live"}</span>
 987 |             </button>
 988 |           )}
 989 | 
 990 |           <button
 991 |             type="button"
 992 |             onClick={() => setAlexOpen((v) => !v)}
 993 |             className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
 994 |               alexOpen
 995 |                 ? "bg-[var(--fire)] text-white"
 996 |                 : "border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:border-[var(--fire)] hover:text-white"
 997 |             }`}
 998 |           >
 999 |             <MessageSquare className="w-3.5 h-3.5" />
1000 |             ALEX
1001 |             {liveSessionState === "CONNECTED" && (
1002 |               <span className="w-2 h-2 rounded-full bg-white dispatch-pulse" aria-label="Live session connected" />
1003 |             )}
1004 |           </button>
1005 |         </div>
1006 |       </header>
1007 | 
1008 |       {/* Google Maps Quota Notice (automatically falls back to open-source map) */}
1009 |       {mapsQuotaExceeded && (
1010 |         <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-14 z-50 shadow-sm">
1011 |           <span>
1012 |             Google Maps Platform quota reached. If you are the app owner, visit{" "}
1013 |             <a
1014 |               href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
1015 |               target="_blank"
1016 |               rel="noopener noreferrer"
1017 |               className="underline font-semibold text-amber-950 hover:text-amber-800"
1018 |             >
1019 |               maps developer site
1020 |             </a>{" "}
1021 |             for instructions to update your account. Open-source fallback map is active.
1022 |           </span>
1023 |         </div>
1024 |       )}
1025 | 
1026 |       {/* Proactive Autonomous Dispatch Alert Toast */}
1027 |       {proactiveAlert && (
1028 |         <div className="toast-enter mx-3 sm:mx-5 mt-3 rounded-[18px] border border-[var(--fire)] bg-[var(--fire-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
1029 |           <div className="flex items-center gap-2.5 min-w-0">
1030 |             <Radio className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 dispatch-pulse" />
1031 |             <span className="font-mono text-[var(--fire)] font-semibold uppercase">
1032 |               {proactiveAlert.summary.nwcgClass}
1033 |             </span>
1034 |             <span className="text-[var(--ink)] truncate">
1035 |               Proactive dispatch ready for <strong>{proactiveAlert.runId}</strong> ·{" "}
1036 |               {proactiveAlert.summary.affectedAreaHa} ha affected ·{" "}
1037 |               {proactiveAlert.summary.potentially120mHa} ha at risk (120m) ·{" "}
1038 |               {proactiveAlert.summary.totalPersonnel} personnel via{" "}
1039 |               <strong>{proactiveAlert.summary.primaryRoute}</strong>
1040 |             </span>
1041 |           </div>
1042 |           <div className="flex items-center gap-2 shrink-0">
1043 |             <button
1044 |               type="button"
1045 |               onClick={() => {
1046 |                 navigateTo("earth");
1047 |                 setProactiveAlert(null);
1048 |               }}
1049 |               className="px-3 py-1 rounded-full bg-[var(--fire)] text-white text-[11px] font-medium hover:bg-[var(--fire-strong)] cursor-pointer"
1050 |             >
1051 |               Open Dispatch Brief
1052 |             </button>
1053 |             <button
1054 |               type="button"
1055 |               onClick={() => setProactiveAlert(null)}
1056 |               className="p-1.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
1057 |               aria-label="Dismiss dispatch alert"
1058 |             >
1059 |               <X className="w-3.5 h-3.5" />
1060 |             </button>
1061 |           </div>
1062 |         </div>
1063 |       )}
1064 | 
1065 |       {/* Body Shell: Sidebar + Main Workspace */}
1066 |       <div className="flex-1 flex min-h-0 relative">
1067 |         {sidebarOpen && (
1068 |           <div
1069 |             onClick={() => setSidebarOpen(false)}
1070 |             className="fixed inset-0 top-12 z-20 bg-black/50 lg:hidden"
1071 |           />
1072 |         )}
1073 | 
1074 |         <aside
1075 |           className={`${
1076 |             sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
1077 |           } fixed lg:sticky lg:self-start lg:h-[calc(100vh-3.5rem)] top-14 bottom-0 left-0 z-30 w-56 shrink-0 border-r border-[var(--rule)] bg-[var(--bg-surface)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-y-auto flex flex-col justify-between`}
1078 |         >
1079 |           <nav className="p-3 space-y-5" aria-label="Primary console navigation">
1080 |             <button
1081 |               type="button"
1082 |               onClick={() => {
1083 |                 setBlackoutOpen(false);
1084 |                 setMission01Open(true);
1085 |                 setSidebarOpen(false);
1086 |               }}
1087 |               className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
1088 |                 mission01Open && !blackoutOpen
1089 |                   ? "bg-[var(--fire)] border-[var(--fire)] text-white"
1090 |                   : "border-[var(--fire)]/60 bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white"
1091 |               }`}
1092 |             >
1093 |               <span className="inline-flex items-center gap-2">
1094 |                 <Wind className="w-3.5 h-3.5 shrink-0" />
1095 |                 Mission 01: Wind Shift
1096 |               </span>
1097 |               {windShiftMission && (
1098 |                 <span className="font-mono text-[10px]">T+{windShiftMission.currentSimulatedMinutes}m</span>
1099 |               )}
1100 |             </button>
1101 |             <button
1102 |               type="button"
1103 |               onClick={() => {
1104 |                 setMission01Open(false);
1105 |                 setBlackoutOpen(true);
1106 |                 setSidebarOpen(false);
1107 |               }}
1108 |               className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
1109 |                 blackoutOpen
1110 |                   ? "bg-indigo-600 border-indigo-500 text-white"
1111 |                   : "border-indigo-500/60 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-600 hover:text-white"
1112 |               }`}
1113 |             >
1114 |               <span className="inline-flex items-center gap-2">
1115 |                 <Radio className="w-3.5 h-3.5 shrink-0" />
1116 |                 Bonus: The Blackout
1117 |               </span>
1118 |               <span className="font-mono text-[10px]">v4</span>
1119 |             </button>
1120 |             {NAV_GROUPS.map((group) => (
1121 |               <div key={group.title}>
1122 |                 <p className="px-3 mb-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
1123 |                   {group.title}
1124 |                 </p>
1125 |                 <div className="space-y-0.5">
1126 |                   {group.items.map((item) => {
1127 |                     const Icon = item.icon;
1128 |                     const active = !mission01Open && !blackoutOpen && activeView === item.id;
1129 |                     return (
1130 |                       <button
1131 |                         key={item.id}
1132 |                         type="button"
1133 |                         onClick={() => navigateTo(item.id)}
1134 |                         className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-full text-xs whitespace-nowrap cursor-pointer ${
1135 |                           active
1136 |                             ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium translate-x-0.5"
1137 |                             : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] hover:translate-x-0.5"
1138 |                         }`}
1139 |                       >
1140 |                         <Icon
1141 |                           className={`w-3.5 h-3.5 shrink-0 ${
1142 |                             item.id === "earth" ? "text-[var(--fire)]" : ""
1143 |                           }`}
1144 |                         />
1145 |                         <span>{item.label}</span>
1146 |                       </button>
1147 |                     );
1148 |                   })}
1149 |                 </div>
1150 |               </div>
1151 |             ))}
1152 |           </nav>
1153 | 
1154 |           <div className="m-3 p-3 rounded-[16px] bg-[var(--bg-subtle)] border border-[var(--rule)] text-[10px] font-mono text-[var(--ink-muted)] space-y-1">
1155 |             <div>GRID: 64×64 · 100 m · 40.96 km²</div>
1156 |             <div>CRS: {dataset?.gridSpec.crs ?? "EPSG:32643"}</div>
1157 |             <div>ENGINE: local deterministic v1</div>
1158 |           </div>
1159 |         </aside>
1160 | 
1161 |         <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden">
1162 |           <div key={blackoutOpen ? "blackout" : mission01Open ? "mission-01" : activeView} className="view-enter max-w-[1440px] mx-auto">
1163 |             {renderMainContent()}
1164 |           </div>
1165 |         </main>
1166 |       </div>
1167 | 
1168 |       <AlexPanel
1169 |         ref={alexRef}
1170 |         open={alexOpen}
1171 |         onClose={() => setAlexOpen(false)}
1172 |         activeRunId={activeRunId}
1173 |         activeDatasetId={dataset?.datasetVersionId ?? null}
1174 |         activeView={activeView}
1175 |         activeSection={activeSection}
1176 |         onNavigateView={navigateTo}
1177 |         onNavigateTarget={handleAlexNavigateTarget}
1178 |         onControlActions={handleAlexControlActions}
1179 |         onLiveStateChange={setLiveSessionState}
1180 |         onDatasetCreated={(next) => void handleDatasetCreated(next)}
1181 |       />
1182 |     </div>
1183 |   );
1184 | }
1185 | 
```
