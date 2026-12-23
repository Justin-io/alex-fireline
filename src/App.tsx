import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bot,
  Cpu,
  Database,
  Flame,
  GitCompare,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Moon,
  PhoneOff,
  Radio,
  Satellite,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Users,
  Wind,
  X,
} from "lucide-react";
import type {
  AgentTaskRecord,
  AuditLogEntry,
  DatasetVersion,
  DomainEvent,
  MissionRecord,
  ScenarioComparisonResult,
  ScenarioConfig,
  SimulationRun,
  WindShiftMissionState,
} from "./core/contracts";
import {
  api,
  type AdaptionStatusPayload,
  type ProactiveDispatchSummary,
  type ProvidersPayload,
  type RunSummaryItem,
  type TelemetryPayload,
} from "./lib/api";
import { AlexPanel, type AlexNavTarget, type AlexPanelHandle } from "./components/AlexPanel";
import type { AlexControlAction } from "./core/alexControl";
import type { LiveClientState } from "./lib/geminiLiveClient";
import { createWebGpuDatasetEngine, type WebGpuComputeSummary } from "./lib/webgpuEngine";
import { ToggleSwitch } from "./components/ToggleSwitch";
import { OverviewView } from "./views/OverviewView";
import { CommandMapView } from "./views/CommandMapView";
import { EarthIntelView } from "./views/EarthIntelView";
import { ScenariosView } from "./views/ScenariosView";
import { DatasetsView } from "./views/DatasetsView";
import { PredictionsView } from "./views/PredictionsView";
import { TacticalView } from "./views/TacticalView";
import { OptimisationView } from "./views/OptimisationView";
import { RunsView } from "./views/RunsView";
import { ComparisonsView } from "./views/ComparisonsView";
import { WindShiftMissionView } from "./views/WindShiftMissionView";
import { BlackoutMissionView } from "./views/BlackoutMissionView";
import { AdaptionLabView } from "./views/AdaptionLabView";
import { AdminView, AgentIntelView, ProvidersView } from "./views/ProvidersAndAdminViews";

type ViewId =
  | "overview"
  | "map"
  | "earth"
  | "scenarios"
  | "datasets"
  | "predictions"
  | "tactical"
  | "optimisation"
  | "runs"
  | "comparisons"
  | "agents"
  | "adaption"
  | "providers"
  | "admin";

interface NavItem {
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Operations",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "map", label: "Command Map", icon: MapIcon },
      { id: "earth", label: "Earth Intel", icon: Satellite },
      { id: "scenarios", label: "Scenarios", icon: Layers },
      { id: "tactical", label: "Tactical", icon: Users },
      { id: "optimisation", label: "Optimisation", icon: Sliders },
    ],
  },
  {
    title: "Science & Data",
    items: [
      { id: "datasets", label: "Data Engine", icon: Database },
      { id: "predictions", label: "Predictions", icon: Sparkles },
      { id: "runs", label: "Runs", icon: Activity },
      { id: "comparisons", label: "Comparisons", icon: GitCompare },
    ],
  },
  {
    title: "Intelligence & System",
    items: [
      { id: "agents", label: "Agent Intel", icon: Bot },
      { id: "adaption", label: "Adaption Lab", icon: Flame },
      { id: "providers", label: "Providers", icon: Cpu },
      { id: "admin", label: "Administration", icon: ShieldCheck },
    ],
  },
];

interface ProactiveAlert {
  runId: string;
  summary: ProactiveDispatchSummary;
}

export default function App() {
  const [dark, setDark] = useState(true);
  const [autoDispatch, setAutoDispatch] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("fireline_auto_dispatch");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [proactiveAlert, setProactiveAlert] = useState<ProactiveAlert | null>(null);
  const [activeView, setActiveView] = useState<ViewId>("overview");
  const [mission01Open, setMission01Open] = useState(false);
  const [blackoutOpen, setBlackoutOpen] = useState(false);
  const [windShiftMission, setWindShiftMission] = useState<WindShiftMissionState | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [spotlightReq, setSpotlightReq] = useState<{
    viewId: ViewId;
    sectionId?: string;
    headingMatch?: string;
    seq: number;
  } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alexOpen, setAlexOpen] = useState(false);
  const [alexControlBatch, setAlexControlBatch] = useState<{ seq: number; actions: AlexControlAction[] } | null>(null);
  const [liveSessionState, setLiveSessionState] = useState<LiveClientState>("IDLE");
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const alexRef = React.useRef<AlexPanelHandle | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);

  const [dataset, setDataset] = useState<DatasetVersion | null>(null);
  const [availableDatasets, setAvailableDatasets] = useState<
    Array<{ datasetVersionId: string; name: string; sourceClass: string }>
  >([]);
  const [scenarios, setScenarios] = useState<ScenarioConfig[]>([]);
  const [runSummaries, setRunSummaries] = useState<RunSummaryItem[]>([]);
  const [runsFull, setRunsFull] = useState<Record<string, SimulationRun>>({});
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [riskLayer, setRiskLayer] = useState<number[]>([]);
  const [gpuSummary, setGpuSummary] = useState<WebGpuComputeSummary | null>(null);
  const gpuEngineRef = React.useRef<ReturnType<typeof createWebGpuDatasetEngine> | null>(null);

  useEffect(() => {
    const engine = createWebGpuDatasetEngine();
    gpuEngineRef.current = engine;
    return () => {
      engine.dispose();
      gpuEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!dataset) return;
    const engine = gpuEngineRef.current;
    if (!engine) return;
    const activeRunObj = activeRunId ? runsFull[activeRunId] : null;
    const wx = activeRunObj?.scenario.weather ?? dataset.weatherSeries?.[0];
    if (!wx) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void engine
        .uploadAndCompute(dataset, {
          temperatureC: wx.temperatureC,
          relativeHumidityPct: wx.relativeHumidityPct,
          windSpeedMps: wx.windSpeedMps,
          windFromDeg: wx.windFromDeg,
          fuelMoistureMultiplier: activeRunObj?.scenario.fuelMoistureMultiplier ?? 0.85,
        })
        .then((res) => {
          if (cancelled || !res) return;
          setRiskLayer(res.risk);
          setGpuSummary(res.summary);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [dataset, activeRunId, runsFull]);
  const [comparisons, setComparisons] = useState<ScenarioComparisonResult[]>([]);
  const [missions, setMissions] = useState<MissionRecord[]>([]);
  const [agentTasks, setAgentTasks] = useState<AgentTaskRecord[]>([]);
  const [events, setEvents] = useState<DomainEvent[]>([]);
  const [providersPayload, setProvidersPayload] = useState<ProvidersPayload | null>(null);
  const [adaption, setAdaption] = useState<AdaptionStatusPayload | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryPayload | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [dark]);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuota);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuota);
  }, []);

  const handleToggleAutoDispatch = useCallback((next: boolean) => {
    setAutoDispatch(next);
    try {
      localStorage.setItem("fireline_auto_dispatch", String(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadRunDetail = useCallback(async (runId: string) => {
    const [full, riskRes] = await Promise.all([api.getRun(runId), api.getRunRisk(runId)]);
    setRunsFull((prev) => ({ ...prev, [runId]: full }));
    setRiskLayer(riskRes.risk);
  }, []);

  const hydrateAll = useCallback(async () => {
    setLoadError(null);
    try {
      const [
        sys,
        dsListRes,
        scnRes,
        runsRes,
        cmpRes,
        misRes,
        taskRes,
        evRes,
        provRes,
        adpRes,
        audRes,
        telRes,
        wmsRes,
      ] = await Promise.all([
        api.getSystemStatus(),
        api.getDatasets(),
        api.getScenarios(),
        api.getRuns(),
        api.getComparisons(),
        api.getMissions(),
        api.getAgentTasks(),
        api.getEvents(),
        api.getProviders(),
        api.getAdaptionStatus(),
        api.getAuditLogs(),
        api.getTelemetry(),
        api.listWindShiftMissions().catch(() => ({ items: [] as WindShiftMissionState[] })),
      ]);

      const primaryDsItem =
        dsListRes.items.find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026") ??
        dsListRes.items.find((d) => d.sourceClass === "LIVE_INGESTED") ??
        dsListRes.items.find((d) => d.sourceClass === "UPLOADED") ??
        dsListRes.items[0];
      if (!primaryDsItem) {
        throw new Error("No dataset available in FIRELINE store.");
      }
      const ds = await api.getDataset(primaryDsItem.datasetVersionId);

      setOfflineMode(sys.offlineMode);
      setDataset(ds);
      setAvailableDatasets(
        dsListRes.items.map((d) => ({
          datasetVersionId: d.datasetVersionId,
          name: d.name,
          sourceClass: d.sourceClass,
        })),
      );
      setScenarios(scnRes.items);
      setRunSummaries(runsRes.items);
      setComparisons(cmpRes.items);
      setMissions(misRes.items);
      setAgentTasks(taskRes.items);
      setEvents(evRes.items);
      setProvidersPayload(provRes);
      setAdaption(adpRes);
      setAuditLogs(audRes.items);
      setTelemetry(telRes);
      if (wmsRes.items.length > 0) {
        setWindShiftMission(wmsRes.items[0]);
      }

      const initialRunId =
        cmpRes.items[0]?.runs[2]?.runId ??
        sys.activeRunId ??
        runsRes.items[0]?.runId ??
        null;

      if (initialRunId) {
        setActiveRunId(initialRunId);
        const idsToFetch = new Set<string>([initialRunId]);
        for (const r of cmpRes.items[0]?.runs ?? []) {
          idsToFetch.add(r.runId);
        }
        const fetched = await Promise.all(
          Array.from(idsToFetch).map((id) => api.getRun(id).catch(() => null)),
        );
        const map: Record<string, SimulationRun> = {};
        for (const item of fetched) {
          if (item) map[item.runId] = item;
        }
        setRunsFull((prev) => ({ ...prev, ...map }));
        const riskRes = await api.getRunRisk(initialRunId).catch(() => ({ risk: [] as number[] }));
        if (riskRes.risk.length > 0) setRiskLayer(riskRes.risk);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load FIRELINE workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void hydrateAll();
  }, [hydrateAll]);

  useEffect(() => {
    const es = new EventSource("/v1/events/stream");
    es.onmessage = (msg) => {
      try {
        const ev = JSON.parse(msg.data) as DomainEvent;
        if (!ev || !ev.eventId) return;
        setEvents((prev) => {
          if (prev.some((p) => p.eventId === ev.eventId)) return prev;
          return [ev, ...prev].slice(0, 120);
        });
        if (ev.eventType === "trigger.alert.fired" && ev.runId && ev.payload?.severity === "CRITICAL") {
          setProactiveAlert((prev) => ({
            runId: ev.runId!,
            summary: {
              nwcgClass: `TRIGGER: ${String(ev.payload.triggerId ?? "CRITICAL")}`,
              totalPersonnel: prev?.summary.totalPersonnel ?? 0,
              primaryRoute: String(ev.payload.recommendedAction ?? "Open Earth Intel"),
              affectedAreaHa: prev?.summary.affectedAreaHa ?? 0,
              potentially120mHa: prev?.summary.potentially120mHa ?? 0,
            },
          }));
        }
        if (
          ev.missionId &&
          (ev.eventType === "mission.disruption.applied" ||
            ev.eventType === "mission.checkpoint.created" ||
            ev.eventType === "simulation.replan.completed" ||
            ev.eventType === "mission.evaluation.updated")
        ) {
          void api
            .getWindShiftMissionState(ev.missionId)
            .then((st) => setWindShiftMission(st))
            .catch(() => {
              // Ignore non-Wind-Shift missions
            });
        }
      } catch {
        // Ignore heartbeat frames
      }
    };
    return () => {
      es.close();
    };
  }, []);

  const refreshDispatchSideEffects = useCallback(async () => {
    const [taskRes, evRes, audRes] = await Promise.all([
      api.getAgentTasks(),
      api.getEvents(),
      api.getAuditLogs(),
    ]);
    setAgentTasks(taskRes.items);
    setEvents(evRes.items);
    setAuditLogs(audRes.items);
  }, []);

  const handleSelectRun = useCallback(
    async (runId: string, openMap = false) => {
      setActiveRunId(runId);
      if (!runsFull[runId]) {
        await loadRunDetail(runId);
      } else {
        const riskRes = await api.getRunRisk(runId);
        setRiskLayer(riskRes.risk);
      }
      if (openMap) setActiveView("map");
    },
    [runsFull, loadRunDetail],
  );

  const handleRunSingleScenario = useCallback(
    async (payload: Record<string, unknown>) => {
      const scenario = await api.createScenario(payload);
      const started = await api.startRun(scenario.scenarioId);
      await loadRunDetail(started.runId);
      const [scnRes, runsRes, misRes, evRes, audRes, taskRes] = await Promise.all([
        api.getScenarios(),
        api.getRuns(),
        api.getMissions(),
        api.getEvents(),
        api.getAuditLogs(),
        api.getAgentTasks(),
      ]);
      setScenarios(scnRes.items);
      setRunSummaries(runsRes.items);
      setMissions(misRes.items);
      setEvents(evRes.items);
      setAuditLogs(audRes.items);
      setAgentTasks(taskRes.items);
      setActiveRunId(started.runId);

      if (autoDispatch && started.proactiveDispatch) {
        setProactiveAlert({ runId: started.runId, summary: started.proactiveDispatch });
        setActiveView("earth");
      } else {
        setActiveView("map");
      }
    },
    [loadRunDetail, autoDispatch],
  );

  const handleRunComparison = useCallback(
    async (payload?: Record<string, unknown>) => {
      const res = await api.runComparison(
        payload ?? {
          name: "Baseline Fair A/B/C Comparison",
          datasetVersionId: dataset?.datasetVersionId,
          randomSeed: 41027,
        },
      );
      const fetched = await Promise.all(res.comparison.runs.map((r) => api.getRun(r.runId)));
      const map: Record<string, SimulationRun> = {};
      for (const r of fetched) map[r.runId] = r;
      setRunsFull((prev) => ({ ...prev, ...map }));

      const [cmpRes, runsRes, scnRes, evRes, audRes, taskRes] = await Promise.all([
        api.getComparisons(),
        api.getRuns(),
        api.getScenarios(),
        api.getEvents(),
        api.getAuditLogs(),
        api.getAgentTasks(),
      ]);
      setComparisons(cmpRes.items);
      setRunSummaries(runsRes.items);
      setScenarios(scnRes.items);
      setEvents(evRes.items);
      setAuditLogs(audRes.items);
      setAgentTasks(taskRes.items);

      const optRunId = res.comparison.runs[2]?.runId;
      if (optRunId) {
        setActiveRunId(optRunId);
        const riskRes = await api.getRunRisk(optRunId);
        setRiskLayer(riskRes.risk);
        if (autoDispatch && res.proactiveDispatch) {
          setProactiveAlert({ runId: optRunId, summary: res.proactiveDispatch });
        }
      }
      setActiveView("comparisons");
    },
    [dataset?.datasetVersionId, autoDispatch],
  );

  const handlePrepareAdaption = useCallback(async () => {
    await api.prepareAdaptionDataset();
    const [adpRes, audRes, evRes] = await Promise.all([
      api.getAdaptionStatus(),
      api.getAuditLogs(),
      api.getEvents(),
    ]);
    setAdaption(adpRes);
    setAuditLogs(audRes.items);
    setEvents(evRes.items);
  }, []);

  const handleSelectDataset = useCallback(async (datasetVersionId: string) => {
    const next = await api.getDataset(datasetVersionId);
    setDataset(next);
  }, []);

  const handleDatasetCreated = useCallback(
    async (next: DatasetVersion) => {
      setDataset(next);
      setAvailableDatasets((prev) => {
        const filtered = prev.filter((d) => d.datasetVersionId !== next.datasetVersionId);
        return [
          { datasetVersionId: next.datasetVersionId, name: next.name, sourceClass: next.sourceClass },
          ...filtered,
        ];
      });
      const [taskRes, evRes, audRes, telRes] = await Promise.all([
        api.getAgentTasks(),
        api.getEvents(),
        api.getAuditLogs(),
        api.getTelemetry(),
      ]);
      setAgentTasks(taskRes.items);
      setEvents(evRes.items);
      setAuditLogs(audRes.items);
      setTelemetry(telRes);
    },
    [],
  );

  const handleIngestRealLocation = useCallback(
    async (lat?: number, lon?: number, name?: string) => {
      const res = await api.ingestRealDataset({ lat, lon, name, runComparison: true });
      await handleDatasetCreated(res.datasetVersion);
      if (res.comparison?.runs[2]?.runId) {
        const fetched = await Promise.all(res.comparison.runs.map((r) => api.getRun(r.runId)));
        const map: Record<string, SimulationRun> = {};
        for (const r of fetched) map[r.runId] = r;
        setRunsFull((prev) => ({ ...prev, ...map }));
        const optRunId = res.comparison.runs[2].runId;
        setActiveRunId(optRunId);
        const riskRes = await api.getRunRisk(optRunId);
        setRiskLayer(riskRes.risk);
      }
      const [cmpRes, runsRes, scnRes] = await Promise.all([
        api.getComparisons(),
        api.getRuns(),
        api.getScenarios(),
      ]);
      setComparisons(cmpRes.items);
      setRunSummaries(runsRes.items);
      setScenarios(scnRes.items);
      return res;
    },
    [handleDatasetCreated],
  );

  const handleToggleOffline = useCallback(async (next: boolean) => {
    const res = await api.setOfflineMode(next);
    setOfflineMode(res.offlineMode);
    const [provRes, audRes] = await Promise.all([api.getProviders(), api.getAuditLogs()]);
    setProvidersPayload(provRes);
    setAuditLogs(audRes.items);
  }, []);

  const activeRun = activeRunId ? runsFull[activeRunId] ?? null : null;
  const allLoadedRuns = Object.values(runsFull);

  const syncMissionState = useCallback(
    async (state: WindShiftMissionState) => {
      setWindShiftMission(state);
      setActiveRunId(state.runId);
      await loadRunDetail(state.runId);
      const [runsRes, misRes, evRes, audRes] = await Promise.all([
        api.getRuns(),
        api.getMissions(),
        api.getEvents(),
        api.getAuditLogs(),
      ]);
      setRunSummaries(runsRes.items);
      setMissions(misRes.items);
      setEvents(evRes.items);
      setAuditLogs(audRes.items);
    },
    [loadRunDetail],
  );

  const handleStartWindShift = useCallback(
    async (overrides?: Parameters<typeof api.startWindShiftMission>[0]) => {
      const state = await api.startWindShiftMission({
        datasetVersionId: dataset?.datasetVersionId,
        ...overrides,
      });
      await syncMissionState(state);
      return state;
    },
    [dataset?.datasetVersionId, syncMissionState],
  );

  const handleStepWindShift = useCallback(async () => {
    if (!windShiftMission) return;
    await api.stepRun(windShiftMission.runId);
    const state = await api.getWindShiftMissionState(windShiftMission.missionId);
    await syncMissionState(state);
  }, [windShiftMission, syncMissionState]);

  const handleAdvanceWindShift = useCallback(
    async (targetTick: number) => {
      if (!windShiftMission) return;
      const state = await api.advanceWindShiftMission(windShiftMission.missionId, targetTick);
      await syncMissionState(state);
    },
    [windShiftMission, syncMissionState],
  );

  const handleDisruptWindShift = useCallback(async () => {
    if (!windShiftMission) return;
    const state = await api.disruptWindShiftMission(windShiftMission.missionId);
    await syncMissionState(state);
  }, [windShiftMission, syncMissionState]);

  const handleReplanWindShift = useCallback(async () => {
    if (!windShiftMission) return;
    const state = await api.replanWindShiftMission(windShiftMission.missionId);
    await syncMissionState(state);
  }, [windShiftMission, syncMissionState]);

  const handleCompareWindShift = useCallback(async () => {
    if (!windShiftMission) return;
    await api.getWindShiftComparison(windShiftMission.missionId, true);
    const state = await api.getWindShiftMissionState(windShiftMission.missionId);
    await syncMissionState(state);
  }, [windShiftMission, syncMissionState]);

  const navigateTo = useCallback((view: string) => {
    setMission01Open(false);
    setBlackoutOpen(false);
    setActiveView(view as ViewId);
    setActiveSection(null);
    setSpotlightReq(null);
    setSidebarOpen(false);
  }, []);

  const handleAlexControlActions = useCallback(
    (actions: AlexControlAction[]) => {
      if (!actions || actions.length === 0) return;
      const mapActions: AlexControlAction[] = [];
      for (const act of actions) {
        if (act.type === "mission_control") {
          setBlackoutOpen(false);
          if (act.action === "open") {
            setMission01Open(true);
          } else if (act.action === "close") {
            setMission01Open(false);
          } else if (act.action === "step") {
            setMission01Open(true);
            void handleStepWindShift();
          } else if (act.action === "disrupt") {
            setMission01Open(true);
            void handleDisruptWindShift();
          } else if (act.action === "replan") {
            setMission01Open(true);
            void handleReplanWindShift();
          } else if (act.action === "compare") {
            setMission01Open(true);
            void handleCompareWindShift();
          }
        } else {
          mapActions.push(act);
        }
      }
      if (mapActions.length > 0) {
        setMission01Open(false);
        setBlackoutOpen(false);
        setActiveView("map");
        setAlexControlBatch({ seq: Date.now() + Math.floor(Math.random() * 1000), actions: mapActions });
      }
    },
    [handleStepWindShift, handleDisruptWindShift, handleReplanWindShift, handleCompareWindShift],
  );

  const handleAlexNavigateTarget = useCallback((target: AlexNavTarget) => {
    const nextView = target.viewId as ViewId;
    setMission01Open(false);
    setBlackoutOpen(false);
    setActiveView(nextView);
    setActiveSection(target.sectionId ?? null);
    setSidebarOpen(false);
    if (target.sectionId || target.headingMatch) {
      setSpotlightReq({
        viewId: nextView,
        sectionId: target.sectionId,
        headingMatch: target.headingMatch,
        seq: Date.now(),
      });
    } else {
      setSpotlightReq(null);
    }
  }, []);

  useEffect(() => {
    if (!spotlightReq || spotlightReq.viewId !== activeView) return;
    let removeTimer: number | null = null;
    let highlightedEl: HTMLElement | null = null;

    const findTimer = window.setTimeout(() => {
      const mainEl = document.querySelector("main");
      if (!mainEl) return;

      let found: HTMLElement | null = null;
      if (spotlightReq.sectionId) {
        const safeId =
          typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape(spotlightReq.sectionId)
            : spotlightReq.sectionId.replace(/[^a-zA-Z0-9_-]/g, "");
        found = mainEl.querySelector<HTMLElement>(`[data-alex-section="${safeId}"]`);
      }

      if (!found && spotlightReq.headingMatch) {
        const needle = spotlightReq.headingMatch.trim().toLowerCase();
        const candidates = mainEl.querySelectorAll<HTMLElement>("h1, h2, h3, h4");
        for (const el of candidates) {
          if (el.textContent?.toLowerCase().includes(needle)) {
            found =
              el.closest<HTMLElement>(".surface, .surface-subtle, .surface-terrain, section, article") ??
              el;
            break;
          }
        }
      }

      if (!found) return;
      for (const prev of mainEl.querySelectorAll(".alex-spotlight")) {
        prev.classList.remove("alex-spotlight");
      }
      highlightedEl = found;
      found.scrollIntoView({ behavior: "smooth", block: "center" });
      found.classList.add("alex-spotlight");
      removeTimer = window.setTimeout(() => {
        highlightedEl?.classList.remove("alex-spotlight");
      }, 2700);
    }, 95);

    return () => {
      window.clearTimeout(findTimer);
      if (removeTimer !== null) window.clearTimeout(removeTimer);
      highlightedEl?.classList.remove("alex-spotlight");
    };
  }, [spotlightReq, activeView]);

  const renderMainContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-[380px] text-sm text-[var(--ink-muted)] font-mono">
          Initializing deterministic FIRELINE runtime…
        </div>
      );
    }

    if (loadError || !dataset) {
      return (
        <div className="p-6 border border-[var(--fire)] bg-[var(--fire-soft)] text-sm text-[var(--ink)] space-y-3">
          <p>{loadError ?? "Unable to load primary FIRELINE dataset."}</p>
          <button
            type="button"
            onClick={() => void hydrateAll()}
            className="px-3 py-1.5 text-xs bg-[var(--fire)] text-white cursor-pointer"
          >
            Retry Load
          </button>
        </div>
      );
    }

    if (blackoutOpen) {
      return <BlackoutMissionView dark={dark} />;
    }

    if (mission01Open) {
      return (
        <WindShiftMissionView
          dataset={dataset}
          mission={windShiftMission}
          runSnapshots={activeRun?.runId === windShiftMission?.runId ? activeRun?.snapshots ?? [] : []}
          riskLayer={riskLayer}
          dark={dark}
          onStartMission={handleStartWindShift}
          onStepTick={handleStepWindShift}
          onAdvanceToTick={handleAdvanceWindShift}
          onTriggerDisruption={handleDisruptWindShift}
          onExecuteReplan={handleReplanWindShift}
          onRunComparison={handleCompareWindShift}
          onUpdateEnvironment={async (patch, note) => {
            if (!windShiftMission) return;
            const next = await api.updateMissionEnvironment(windShiftMission.missionId, {
              ...patch,
              ...(note ? { note } : {}),
            });
            await syncMissionState(next);
          }}
          onAutoDemo={async (overrides) => {
            const started = await api.startWindShiftMission({
              datasetVersionId: dataset.datasetVersionId,
              ...overrides,
            });
            const disruptTick = started.disruptionAtTick;
            await api.advanceWindShiftMission(started.missionId, disruptTick);
            await api.disruptWindShiftMission(started.missionId);
            await api.replanWindShiftMission(started.missionId);
            await api.getWindShiftComparison(started.missionId, true);
            const finalState = await api.advanceWindShiftMission(started.missionId, started.totalTicks);
            await syncMissionState(finalState);
          }}
        />
      );
    }

    switch (activeView) {
      case "overview":
        return (
          <OverviewView
            activeRun={activeRun}
            comparison={comparisons[0] ?? null}
            events={events}
            missions={missions}
            providers={providersPayload?.providers ?? []}
            datasetReadiness={dataset.readiness.status}
            gpuSummary={gpuSummary}
            offlineMode={offlineMode}
            dark={dark}
            onNavigate={navigateTo}
          />
        );
      case "map":
        return activeRun ? (
          <CommandMapView
            dataset={dataset}
            activeRun={activeRun}
            riskLayer={riskLayer}
            dark={dark}
            offlineMode={offlineMode}
            onIngestRealLocation={(lat, lng) => handleIngestRealLocation(lat, lng)}
            secondaryIgnition={
              windShiftMission?.runId === activeRun.runId
                ? windShiftMission.appliedSecondaryIgnition
                : null
            }
            previousWindFromDeg={
              windShiftMission?.runId === activeRun.runId
                ? windShiftMission.runtimeEnvironment.previousWindFromDeg
                : null
            }
            alexControlBatch={alexControlBatch}
          />
        ) : (
          <div className="p-6 text-xs text-[var(--ink-muted)]">Select a simulation run to inspect the grid.</div>
        );
      case "earth":
        return activeRun ? (
          <EarthIntelView
            dataset={dataset}
            run={activeRun}
            riskLayer={riskLayer}
            dark={dark}
            offlineMode={offlineMode}
            autoDispatch={autoDispatch}
            onToggleAutoDispatch={handleToggleAutoDispatch}
            onDispatchCreated={() => void refreshDispatchSideEffects()}
            onIngestRealLocation={(lat, lng) => handleIngestRealLocation(lat, lng)}
          />
        ) : (
          <div className="p-6 text-xs text-[var(--ink-muted)]">Select a simulation run to launch Earth Intelligence.</div>
        );
      case "scenarios":
        return (
          <ScenariosView
            datasetVersionId={dataset.datasetVersionId}
            scenarios={scenarios}
            onRunSingle={handleRunSingleScenario}
            onRunCompare={handleRunComparison}
          />
        );
      case "datasets":
        return (
          <DatasetsView
            dataset={dataset}
            availableDatasets={availableDatasets}
            onSelectDataset={(id) => void handleSelectDataset(id)}
            onDatasetCreated={(next) => void handleDatasetCreated(next)}
            onIngestRealLocation={handleIngestRealLocation}
          />
        );
      case "predictions":
        return activeRun ? (
          <PredictionsView activeRun={activeRun} riskLayer={riskLayer} dark={dark} />
        ) : null;
      case "tactical":
        return activeRun ? <TacticalView activeRun={activeRun} dark={dark} /> : null;
      case "optimisation":
        return (
          <OptimisationView
            datasetVersionId={dataset.datasetVersionId}
            dark={dark}
            availableDatasetIds={availableDatasets.map((d) => d.datasetVersionId)}
            onSelectDataset={(id) => void handleSelectDataset(id)}
            onRunComparisonWithWeights={handleRunComparison}
          />
        );
      case "runs":
        return (
          <RunsView
            runs={runSummaries}
            activeRunId={activeRunId}
            onSelectRun={(id, openMap) => void handleSelectRun(id, openMap)}
          />
        );
      case "comparisons":
        return (
          <ComparisonsView
            comparisons={comparisons}
            runs={allLoadedRuns}
            dark={dark}
            onRunNewComparison={() => handleRunComparison()}
            onSelectRun={(id) => void handleSelectRun(id, true)}
            windShiftComparison={windShiftMission?.comparison ?? null}
          />
        );
      case "agents":
        return <AgentIntelView agentTasks={agentTasks} missions={missions} />;
      case "adaption":
        return <AdaptionLabView adaption={adaption} onPrepareDataset={handlePrepareAdaption} />;
      case "providers":
        return <ProvidersView providersPayload={providersPayload} telemetry={telemetry} />;
      case "admin":
        return (
          <AdminView
            offlineMode={offlineMode}
            providersPayload={providersPayload}
            auditLogs={auditLogs}
            onToggleOffline={handleToggleOffline}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink)]">
      {/* Sculpted Curved Top Bar */}
      <header className="sticky top-0 z-30 h-14 shrink-0 flex items-center justify-between gap-3 px-3 sm:px-5 border-b border-[var(--rule)] glass-sheet">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden p-2 rounded-full text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => navigateTo("overview")}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Flame className="w-4 h-4 text-[var(--fire)]" />
            <span className="text-sm font-bold font-display tracking-tight whitespace-nowrap text-[var(--ink)]">
              ALEX <span className="text-[var(--ink-muted)] font-normal">×</span> FIRELINE
            </span>
          </button>

          {activeRun && (
            <div className="hidden md:flex items-center gap-2 pl-3 ml-2 border-l border-[var(--rule)]">
              <label htmlFor="active-run-select" className="text-[11px] font-mono text-[var(--ink-muted)] whitespace-nowrap">
                RUN
              </label>
              <select
                id="active-run-select"
                value={activeRunId ?? ""}
                onChange={(e) => void handleSelectRun(e.target.value, false)}
                className="max-w-[300px] px-3 py-1.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
              >
                {runSummaries.map((r) => (
                  <option key={r.runId} value={r.runId}>
                    {r.runId} ({r.strategyId})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden xl:flex items-center gap-2 pr-3 border-r border-[var(--rule)]">
            <ToggleSwitch
              id="topbar-auto-dispatch"
              size="sm"
              tone="fire"
              checked={autoDispatch}
              onChange={handleToggleAutoDispatch}
              label="Auto-Dispatch"
            />
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <ToggleSwitch
              id="topbar-offline-mode"
              size="sm"
              tone="sage"
              checked={!offlineMode}
              onChange={(online) => void handleToggleOffline(!online)}
              label={offlineMode ? "Offline" : "Local+Cloud"}
            />
          </div>

          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="p-2 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--bg-terrain)] cursor-pointer"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Light cartographic paper theme" : "Dark obsidian tactical theme"}
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          {(liveSessionState === "CONNECTED" || liveSessionState === "ENDING") && (
            <button
              type="button"
              onClick={() => alexRef.current?.endLiveSession("Operator clicked End Live in header")}
              className="msg-enter inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white whitespace-nowrap cursor-pointer"
              title="End the connected Gemini Live voice session (active simulations continue)"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{liveSessionState === "ENDING" ? "Ending…" : "End Live"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAlexOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
              alexOpen
                ? "bg-[var(--fire)] text-white"
                : "border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:border-[var(--fire)] hover:text-white"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            ALEX
            {liveSessionState === "CONNECTED" && (
              <span className="w-2 h-2 rounded-full bg-white dispatch-pulse" aria-label="Live session connected" />
            )}
          </button>
        </div>
      </header>

      {/* Google Maps Quota Notice (automatically falls back to open-source map) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-14 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{" "}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{" "}
            for instructions to update your account. Open-source fallback map is active.
          </span>
        </div>
      )}

      {/* Proactive Autonomous Dispatch Alert Toast */}
      {proactiveAlert && (
        <div className="toast-enter mx-3 sm:mx-5 mt-3 rounded-[18px] border border-[var(--fire)] bg-[var(--fire-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 dispatch-pulse" />
            <span className="font-mono text-[var(--fire)] font-semibold uppercase">
              {proactiveAlert.summary.nwcgClass}
            </span>
            <span className="text-[var(--ink)] truncate">
              Proactive dispatch ready for <strong>{proactiveAlert.runId}</strong> ·{" "}
              {proactiveAlert.summary.affectedAreaHa} ha affected ·{" "}
              {proactiveAlert.summary.potentially120mHa} ha at risk (120m) ·{" "}
              {proactiveAlert.summary.totalPersonnel} personnel via{" "}
              <strong>{proactiveAlert.summary.primaryRoute}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigateTo("earth");
                setProactiveAlert(null);
              }}
              className="px-3 py-1 rounded-full bg-[var(--fire)] text-white text-[11px] font-medium hover:bg-[var(--fire-strong)] cursor-pointer"
            >
              Open Dispatch Brief
            </button>
            <button
              type="button"
              onClick={() => setProactiveAlert(null)}
              className="p-1.5 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Dismiss dispatch alert"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Body Shell: Sidebar + Main Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 top-12 z-20 bg-black/50 lg:hidden"
          />
        )}

        <aside
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          } fixed lg:sticky lg:self-start lg:h-[calc(100vh-3.5rem)] top-14 bottom-0 left-0 z-30 w-56 shrink-0 border-r border-[var(--rule)] bg-[var(--bg-surface)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-y-auto flex flex-col justify-between`}
        >
          <nav className="p-3 space-y-5" aria-label="Primary console navigation">
            <button
              type="button"
              onClick={() => {
                setBlackoutOpen(false);
                setMission01Open(true);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                mission01Open && !blackoutOpen
                  ? "bg-[var(--fire)] border-[var(--fire)] text-white"
                  : "border-[var(--fire)]/60 bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Wind className="w-3.5 h-3.5 shrink-0" />
                Mission 01: Wind Shift
              </span>
              {windShiftMission && (
                <span className="font-mono text-[10px]">T+{windShiftMission.currentSimulatedMinutes}m</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMission01Open(false);
                setBlackoutOpen(true);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                blackoutOpen
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : "border-indigo-500/60 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-600 hover:text-white"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 shrink-0" />
                Bonus: The Blackout
              </span>
              <span className="font-mono text-[10px]">v4</span>
            </button>
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-3 mb-1.5 text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = !mission01Open && !blackoutOpen && activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-full text-xs whitespace-nowrap cursor-pointer ${
                          active
                            ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium translate-x-0.5"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] hover:translate-x-0.5"
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            item.id === "earth" ? "text-[var(--fire)]" : ""
                          }`}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="m-3 p-3 rounded-[16px] bg-[var(--bg-subtle)] border border-[var(--rule)] text-[10px] font-mono text-[var(--ink-muted)] space-y-1">
            <div>GRID: 64×64 · 100 m · 40.96 km²</div>
            <div>CRS: {dataset?.gridSpec.crs ?? "EPSG:32643"}</div>
            <div>ENGINE: local deterministic v1</div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden">
          <div key={blackoutOpen ? "blackout" : mission01Open ? "mission-01" : activeView} className="view-enter max-w-[1440px] mx-auto">
            {renderMainContent()}
          </div>
        </main>
      </div>

      <AlexPanel
        ref={alexRef}
        open={alexOpen}
        onClose={() => setAlexOpen(false)}
        activeRunId={activeRunId}
        activeDatasetId={dataset?.datasetVersionId ?? null}
        activeView={activeView}
        activeSection={activeSection}
        onNavigateView={navigateTo}
        onNavigateTarget={handleAlexNavigateTarget}
        onControlActions={handleAlexControlActions}
        onLiveStateChange={setLiveSessionState}
        onDatasetCreated={(next) => void handleDatasetCreated(next)}
      />
    </div>
  );
}
