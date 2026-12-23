import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  Send,
  Sparkles,
  Square,
  Upload,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { api, type LiveGatewayStatusPayload } from "../lib/api";
import type { DatasetVersion } from "../core/contracts";
import type { AlexControlAction } from "../core/alexControl";
import { GeminiLiveClient, type LiveClientState } from "../lib/geminiLiveClient";

export interface AlexNavTarget {
  viewId: string;
  sectionId?: string;
  headingMatch?: string;
  sectionTitle?: string;
}

interface FeedItem {
  id: string;
  kind: "user" | "alex" | "tool" | "system";
  text: string;
  meta?: string;
  status?: string;
  suggestedView?: string;
  suggestedSection?: string;
  sectionTitle?: string;
  headingMatch?: string;
}

export interface AlexPanelHandle {
  endLiveSession: (reason?: string) => void;
}

interface AlexPanelProps {
  open: boolean;
  onClose: () => void;
  activeRunId: string | null;
  activeDatasetId?: string | null;
  activeView?: string;
  activeSection?: string | null;
  onNavigateView: (view: string) => void;
  onNavigateTarget?: (target: AlexNavTarget) => void;
  onControlActions?: (actions: AlexControlAction[]) => void;
  onLiveStateChange?: (state: LiveClientState) => void;
  onDatasetCreated?: (dataset: DatasetVersion, note?: string) => void;
}

const SUGGESTED_COMMANDS = [
  "Open Live Lab 3D",
  "Max liquid turbulence",
  "Flip wind 180",
  "Ignite spot at row 30 col 38",
  "Drop retardant at row 32 col 35",
  "Night thermal mode with auto orbit",
  "Start monsoon rain",
  "Evaluate proactive triggers & threat score",
];

export const AlexPanel = React.forwardRef<AlexPanelHandle, AlexPanelProps>(function AlexPanel(
  {
    open,
    onClose,
    activeRunId,
    activeDatasetId,
    activeView = "overview",
    activeSection = null,
    onNavigateView,
    onNavigateTarget,
    onControlActions,
    onLiveStateChange,
    onDatasetCreated,
  },
  ref,
) {
  const [mode, setMode] = useState<"live" | "command">("live");

  // Live 2-Way Gateway state
  const [gatewayStatus, setGatewayStatus] = useState<LiveGatewayStatusPayload | null>(null);
  const [liveState, setLiveState] = useState<LiveClientState>("IDLE");
  const [liveNote, setLiveNote] = useState<string>("");
  const [liveError, setLiveError] = useState<{ code: string; message: string } | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<string>("Zephyr");
  const [muted, setMuted] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [outputLevel, setOutputLevel] = useState<number>(0);
  const [interimInput, setInterimInput] = useState<string>("");
  const [lastEndedInfo, setLastEndedInfo] = useState<{ by: "model" | "operator"; reason: string } | null>(null);
  const [liveFeed, setLiveFeed] = useState<FeedItem[]>([
    {
      id: "live-intro",
      kind: "system",
      text: "Two-way Gemini Live gateway ready. Connect for 16 kHz PCM mic streaming, 24 kHz audio replies, live transcripts, and deterministic FIRELINE tool calling. You or ALEX can end the session anytime.",
      meta: "Conversation decoupled from simulation clock",
    },
  ]);

  // Command (deterministic REST) state
  const [cmdMessages, setCmdMessages] = useState<FeedItem[]>([
    {
      id: "welcome",
      kind: "alex",
      text: "ALEX offline-safe command console ready. Executes deterministic local tools without requiring a live voice session.",
      meta: "Local deterministic policy gate",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [showCleanerDrawer, setShowCleanerDrawer] = useState(false);
  const [cleanerFileName, setCleanerFileName] = useState("unknown-data.txt");
  const [cleanerContent, setCleanerContent] = useState("");
  const [cleaningUnknown, setCleaningUnknown] = useState(false);

  const clientRef = useRef<GeminiLiveClient | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const liveOutputAccumRef = useRef<string>("");
  const liveOutputItemIdRef = useRef<string | null>(null);

  const notifyLiveState = (next: LiveClientState) => {
    setLiveState(next);
    onLiveStateChange?.(next);
  };

  useImperativeHandle(ref, () => ({
    endLiveSession: (reason = "Ended from top bar") => {
      if (clientRef.current && (liveState === "CONNECTED" || liveState === "ENDING" || liveState === "CONNECTING")) {
        clientRef.current.endSession(reason);
        setMicLevel(0);
        setOutputLevel(0);
        setInterimInput("");
      }
    },
  }));

  // Check Live Gateway status whenever drawer opens
  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .getLiveStatus()
      .then((res) => {
        if (!active) return;
        setGatewayStatus(res);
      })
      .catch(() => {
        if (!active) return;
        setGatewayStatus(null);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const triggerNav = (target: AlexNavTarget) => {
    if (onNavigateTarget) {
      onNavigateTarget(target);
    } else {
      onNavigateView(target.viewId);
    }
  };

  // Sync run/dataset/view/section mid-session without reconnecting
  useEffect(() => {
    if (clientRef.current && liveState === "CONNECTED") {
      clientRef.current.updateContext(activeRunId, {
        datasetId: activeDatasetId ?? null,
        view: activeView,
        section: activeSection,
      });
    }
  }, [activeRunId, activeDatasetId, activeView, activeSection, liveState]);

  // Auto-scroll active feed
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [liveFeed, cmdMessages, interimInput, mode]);

  // Clean unmount teardown
  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
      clientRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!open) return null;

  const appendLiveItem = (item: FeedItem) => {
    setLiveFeed((prev) => [...prev.slice(-80), item]);
  };

  const connectLive = async () => {
    setLiveError(null);
    setLastEndedInfo(null);
    setMuted(false);
    setInterimInput("");
    liveOutputAccumRef.current = "";
    liveOutputItemIdRef.current = null;

    if (!clientRef.current) {
      clientRef.current = new GeminiLiveClient({
        onStateChange: (state, message) => {
          notifyLiveState(state);
          if (message) setLiveNote(message);
        },
        onInputTranscript: (text, isInterim) => {
          if (isInterim) {
            setInterimInput(text);
          } else {
            setInterimInput("");
            if (text.trim()) {
              appendLiveItem({
                id: `u-live-${Date.now()}-${Math.random()}`,
                kind: "user",
                text: text.trim(),
                meta: "voice · 16 kHz PCM",
              });
            }
          }
        },
        onOutputTranscript: (text) => {
          if (!text) return;
          liveOutputAccumRef.current += text;
          const accumulated = liveOutputAccumRef.current;
          const activeId = liveOutputItemIdRef.current;
          if (!activeId) {
            const newId = `a-live-${Date.now()}`;
            liveOutputItemIdRef.current = newId;
            setLiveFeed((prev) => [
              ...prev.slice(-80),
              {
                id: newId,
                kind: "alex",
                text: accumulated,
                meta: `${gatewayStatus?.modelId ?? "gemini-4-live"} · 24 kHz PCM`,
              },
            ]);
          } else {
            setLiveFeed((prev) =>
              prev.map((item) => (item.id === activeId ? { ...item, text: accumulated } : item)),
            );
          }
        },
        onToolCall: (evt) => {
          const argSummary = Object.entries(evt.args)
            .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
            .join(", ");
          appendLiveItem({
            id: `tc-${evt.id || Date.now()}`,
            kind: "tool",
            text: `Calling ${evt.name}(${argSummary})`,
            meta: `tool_call · id ${evt.id.slice(0, 8)}`,
            status: "RUNNING",
          });
        },
        onToolResult: (evt) => {
          appendLiveItem({
            id: `tr-${evt.id || Date.now()}`,
            kind: "tool",
            text: evt.message,
            meta: `${evt.name} · ${evt.status}${evt.evidenceRefs?.length ? ` · ${evt.evidenceRefs.slice(0, 2).join(", ")}` : ""}`,
            status: evt.status.toUpperCase(),
            suggestedView: evt.suggestedView,
            suggestedSection: evt.suggestedSection,
            sectionTitle: evt.sectionTitle,
            headingMatch: evt.headingMatch,
          });
          if (evt.controlActions && evt.controlActions.length > 0) {
            onControlActions?.(evt.controlActions);
          }
          if (evt.suggestedView) {
            triggerNav({
              viewId: evt.suggestedView,
              sectionId: evt.suggestedSection,
              headingMatch: evt.headingMatch,
              sectionTitle: evt.sectionTitle,
            });
          }
        },
        onTurnComplete: () => {
          liveOutputAccumRef.current = "";
          liveOutputItemIdRef.current = null;
        },
        onInterrupted: (message) => {
          liveOutputAccumRef.current = "";
          liveOutputItemIdRef.current = null;
          appendLiveItem({
            id: `int-${Date.now()}`,
            kind: "system",
            text: message ?? "Speech interrupted — active FIRELINE simulation continues unaffected.",
            meta: "barge-in",
          });
        },
        onSessionEnding: (info) => {
          setLiveNote(info.message);
          appendLiveItem({
            id: `ending-${Date.now()}`,
            kind: "system",
            text: info.message,
            meta: `ending · ${info.by}`,
          });
        },
        onSessionEnded: (info) => {
          setLastEndedInfo(info);
          setLiveError(null);
          setMicLevel(0);
          setOutputLevel(0);
          setInterimInput("");
          liveOutputAccumRef.current = "";
          liveOutputItemIdRef.current = null;
          appendLiveItem({
            id: `ended-${Date.now()}`,
            kind: "system",
            text:
              info.by === "model"
                ? `Session ended by ALEX (${info.reason}). Active simulations continue unaffected.`
                : `Session ended by operator (${info.reason}). Active simulations continue unaffected.`,
            meta: `session_ended · ${info.by}`,
          });
        },
        onError: (code, message) => {
          setLiveError({ code, message });
          if (code !== "MIC_DENIED" && code !== "MIC_UNAVAILABLE") {
            appendLiveItem({
              id: `err-${Date.now()}`,
              kind: "system",
              text: `[${code}] ${message}`,
              meta: "gateway error",
            });
          }
        },
        onMicLevel: (level) => setMicLevel(level),
        onOutputLevel: (level) => setOutputLevel(level),
      });
    }

    await clientRef.current.connect({
      runId: activeRunId,
      datasetId: activeDatasetId ?? null,
      view: activeView,
      section: activeSection,
      voice: selectedVoice,
      enableMic: true,
      transport: gatewayStatus?.transport,
    });
  };

  const endLiveSession = (reason = "Operator ended live session") => {
    if (clientRef.current) {
      clientRef.current.endSession(reason);
    } else {
      notifyLiveState("CLOSED");
    }
    setLiveNote("Session ended. Active simulation runs continue unaffected.");
    setMicLevel(0);
    setOutputLevel(0);
    setInterimInput("");
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    clientRef.current?.setMuted(next);
  };

  const interruptLive = () => {
    clientRef.current?.interrupt();
  };

  const askAlexToEnd = () => {
    if (liveState !== "CONNECTED" || !clientRef.current) return;
    const prompt = "Please wrap up and end this live session now.";
    if (clientRef.current.sendText(prompt)) {
      appendLiveItem({
        id: `u-end-${Date.now()}`,
        kind: "user",
        text: prompt,
        meta: "text · requesting model sign-off",
      });
    }
  };

  const stopLocalSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setLocalSpeaking(false);
  };

  const speakLocalText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.03;
    utter.onend = () => setLocalSpeaking(false);
    utter.onerror = () => setLocalSpeaking(false);
    setLocalSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const sendCommandMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed) return;
    setInput("");

    if (mode === "live") {
      if (liveState === "CONNECTED" && clientRef.current?.sendText(trimmed)) {
        appendLiveItem({
          id: `u-txt-${Date.now()}`,
          kind: "user",
          text: trimmed,
          meta: "text · live session",
        });
        return;
      }
      setLiveError({
        code: "SESSION_NOT_CONNECTED",
        message: "Live session is not connected yet. Click Connect Live above, or switch to Command mode for instant offline tools.",
      });
      return;
    }

    if (sending) return;
    setCmdMessages((prev) => [...prev, { id: `u-${Date.now()}`, kind: "user", text: trimmed }]);
    setSending(true);
    try {
      const res = await api.sendAlexCommand(trimmed, activeRunId, {
        activeDatasetId: activeDatasetId ?? null,
        currentView: activeView,
        currentSection: activeSection,
        tourStep,
      });
      if (typeof res.tourStep === "number") {
        setTourStep(res.tourStep);
      } else if (res.tourStep === null) {
        setTourStep(null);
      }
      setCmdMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          kind: "alex",
          text: res.replyText,
          meta: `${res.providerUsed}${res.toolInvoked ? ` · ${res.toolInvoked}` : ""}${
            res.evidenceRefs.length ? ` · ${res.evidenceRefs.slice(0, 2).join(", ")}` : ""
          }`,
          suggestedView: res.suggestedView,
          suggestedSection: res.suggestedSection,
          sectionTitle: res.sectionTitle,
          headingMatch: res.headingMatch,
        },
      ]);
      if (res.controlActions && res.controlActions.length > 0) {
        onControlActions?.(res.controlActions);
      }
      if (res.suggestedView) {
        triggerNav({
          viewId: res.suggestedView,
          sectionId: res.suggestedSection,
          headingMatch: res.headingMatch,
          sectionTitle: res.sectionTitle,
        });
      }
    } catch (err) {
      setCmdMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          kind: "system",
          text: `Command error: ${err instanceof Error ? err.message : "Failed to execute"}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const isConnected = liveState === "CONNECTED";
  const isEnding = liveState === "ENDING";
  const isBusyConnecting = liveState === "CONNECTING";
  const effectiveStatusLabel =
    isConnected
      ? "CONNECTED"
      : isEnding
        ? "ENDING"
        : liveState !== "IDLE"
          ? liveState.replaceAll("_", " ")
          : gatewayStatus?.status === "READY"
            ? "READY"
            : gatewayStatus?.status === "OFFLINE"
              ? "OFFLINE"
              : "AWAITING KEY";

  const statusToneClass =
    isConnected || gatewayStatus?.status === "READY"
      ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
      : isEnding || liveState === "ERROR" || liveState === "AWAITING_CREDENTIALS" || gatewayStatus?.status === "AWAITING_CREDENTIALS"
        ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
        : "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]";

  const activeFeed = mode === "live" ? liveFeed : cmdMessages;
  const activeEnergy = Math.max(micLevel, outputLevel);
  const orbScale = isConnected ? 1 + activeEnergy * 0.24 : isEnding ? 0.92 : 1;
  const isSpeaking = outputLevel > 0.04;
  const waveHeights = [0.42, 0.72, 1, 0.74, 0.44].map((w) => {
    const dynamic = isConnected ? Math.max(0.24, Math.min(1, w * (0.28 + activeEnergy * 1.15))) : isEnding ? 0.28 : 0.22;
    return Math.round(dynamic * 26);
  });

  return (
    <aside
      aria-label="ALEX Command Assistant"
      className="drawer-enter glass-sheet fixed right-0 sm:right-3 top-14 sm:top-16 bottom-0 sm:bottom-3 w-full sm:w-[420px] z-40 flex flex-col border border-[var(--rule-strong)] rounded-t-[26px] sm:rounded-[26px] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--rule)] shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold font-display text-[var(--ink)]">ALEX Supervisor</h2>
            <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border whitespace-nowrap ${statusToneClass}`}>
              {effectiveStatusLabel}
            </span>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
            {mode === "live"
              ? `${gatewayStatus?.modelId ?? "gemini-4-live"} · /ws/gemini-live · 16/24 kHz PCM`
              : "Deterministic local tool bridge · offline capable"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {localSpeaking && (
            <button
              type="button"
              onClick={stopLocalSpeech}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-full border border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)] hover:bg-[var(--fire)] hover:text-white cursor-pointer"
              aria-label="Stop speech"
            >
              <Square className="w-3 h-3" />
              Stop
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close ALEX panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Context Strip: Active Screen / Section / Tour */}
      <div className="px-4 py-1.5 border-b border-[var(--rule)] bg-[var(--bg-canvas)]/90 flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <Compass className="w-3 h-3 text-[var(--fire)] shrink-0" />
          <span className="truncate">
            VIEW: <strong className="text-[var(--ink)]">{activeView}</strong>
            {" · "}
            SEC: <strong className="text-[var(--ink)]">{activeSection ?? "top"}</strong>
          </span>
        </div>
        {tourStep !== null && (
          <span className="px-2 py-0.5 rounded-full border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] shrink-0">
            TOUR #{tourStep + 1}
          </span>
        )}
      </div>

      {/* Liquid Sliding Mode Switch */}
      <div className="px-4 py-2.5 border-b border-[var(--rule)] bg-[var(--bg-terrain)]/60 shrink-0">
        <div className="liquid-segment" data-index={mode === "live" ? "0" : "1"}>
          <div className="liquid-segment-thumb" />
          <button
            type="button"
            onClick={() => setMode("live")}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-mono cursor-pointer ${
              mode === "live" ? "text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
            }`}
          >
            <Radio className="w-3 h-3" />
            Live 2-Way
          </button>
          <button
            type="button"
            onClick={() => setMode("command")}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-mono cursor-pointer ${
              mode === "command" ? "text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
            }`}
          >
            <Wrench className="w-3 h-3" />
            Command
          </button>
        </div>
      </div>

      {/* Live 2-Way Sculpted Voice Control Card */}
      {mode === "live" && (
        <div className="px-4 py-3.5 border-b border-[var(--rule)] bg-[var(--bg-surface)]/80 space-y-3 shrink-0">
          {/* Liquid Morphing Orb + Wave Bars */}
          <div className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-[18px] border border-[var(--rule)] bg-[var(--bg-subtle)]">
            <div
              className={`liquid-orb w-10 h-10 shrink-0 flex items-center justify-center border ${
                isSpeaking
                  ? "liquid-orb-active bg-[var(--fire)] border-[var(--fire)] text-white"
                  : isConnected
                    ? "liquid-orb-active bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--sage-strong)]"
                    : isEnding
                      ? "bg-[var(--fire-soft)] border-[var(--fire)] text-[var(--fire)]"
                      : "bg-[var(--bg-surface)] border-[var(--rule-strong)] text-[var(--ink-muted)]"
              }`}
              style={{ transform: `scale(${orbScale.toFixed(3)})` }}
            >
              <Radio className="w-4 h-4" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold font-display text-[var(--ink)] truncate">
                  {isEnding
                    ? "ALEX signing off…"
                    : isSpeaking
                      ? "ALEX speaking (24 kHz)"
                      : isConnected
                        ? muted
                          ? "Connected · Mic muted"
                          : "Listening live (16 kHz)"
                        : lastEndedInfo
                          ? `Ended by ${lastEndedInfo.by === "model" ? "ALEX" : "operator"}`
                          : "Ready for 2-way voice"}
                </span>
                <span className="text-[10px] font-mono text-[var(--ink-muted)] shrink-0">
                  {gatewayStatus?.tools.length ?? 13} tools
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-1 h-7">
                {waveHeights.map((h, i) => (
                  <span
                    key={i}
                    className={`liquid-wave-bar w-1.5 ${
                      isSpeaking
                        ? "bg-[var(--fire)]"
                        : isConnected
                          ? muted
                            ? "bg-[var(--rule-strong)]"
                            : "bg-[var(--sage-strong)] liquid-wave-idle"
                          : "bg-[var(--rule-strong)]"
                    }`}
                    style={{
                      height: `${h}px`,
                      animationDelay: `${i * 120}ms`,
                    }}
                  />
                ))}
                <span className="ml-2 text-[10px] font-mono text-[var(--ink-muted)] truncate">
                  run {activeRunId ?? "none"}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Call Controls */}
          <div className="flex items-center gap-2">
            {!isConnected && !isEnding ? (
              <button
                type="button"
                disabled={isBusyConnecting}
                onClick={() => void connectLive()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                {isBusyConnecting ? "Connecting…" : lastEndedInfo ? "Start New Session" : "Connect Live"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => endLiveSession("Operator clicked End Session")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                {isEnding ? "Close Now" : "End Session"}
              </button>
            )}

            <button
              type="button"
              disabled={!isConnected}
              onClick={toggleMute}
              className={`p-2.5 rounded-full border cursor-pointer disabled:opacity-35 ${
                muted
                  ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                  : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
              title={muted ? "Unmute microphone" : "Mute microphone"}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
            >
              {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              disabled={!isConnected}
              onClick={interruptLive}
              className="px-3 py-2.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-35 cursor-pointer whitespace-nowrap"
              title="Barge-in: stops ALEX speech without pausing the active simulation"
            >
              Interrupt
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)]">
            <label className="flex items-center gap-1.5">
              <span>Voice</span>
              <select
                value={selectedVoice}
                disabled={isConnected || isEnding || isBusyConnecting}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] px-2.5 py-0.5 rounded-full text-[10px] font-mono focus:outline-none focus:border-[var(--fire)] disabled:opacity-60"
              >
                {(gatewayStatus?.voices ?? ["Zephyr", "Kore", "Puck", "Charon", "Fenrir"]).map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {isConnected && (
              <button
                type="button"
                onClick={askAlexToEnd}
                className="text-[10px] font-mono text-[var(--ink-secondary)] hover:text-[var(--fire)] underline underline-offset-2 cursor-pointer"
                title="Ask ALEX itself to give a farewell and call end_live_session"
              >
                Ask ALEX to end
              </button>
            )}
          </div>

          {/* Flat PCM level meters */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[9px] font-mono text-[var(--ink-muted)] mb-1">
                <span>MIC IN 16 kHz</span>
                <span>{muted ? "MUTED" : `${Math.round(micLevel * 100)}%`}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--sage-strong)] transition-[width] duration-100"
                  style={{ width: `${muted ? 0 : Math.min(100, Math.round(micLevel * 100))}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] font-mono text-[var(--ink-muted)] mb-1">
                <span>ALEX OUT 24 kHz</span>
                <span>{Math.round(outputLevel * 100)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--fire)] transition-[width] duration-100"
                  style={{ width: `${Math.min(100, Math.round(outputLevel * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {liveNote && !liveError && (
            <p className="text-[10px] font-mono text-[var(--ink-muted)] leading-snug">{liveNote}</p>
          )}

          {liveError && (
            <div className="msg-enter rounded-[16px] border border-[var(--fire)] bg-[var(--fire-soft)] px-3 py-2 text-[11px] space-y-1.5">
              <div className="flex items-start gap-1.5 text-[var(--fire)] font-medium">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{liveError.message}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLiveError(null);
                  setMode("command");
                }}
                className="text-[10px] font-mono underline text-[var(--ink)] hover:text-[var(--fire)] cursor-pointer"
              >
                Switch to offline-safe Command mode
              </button>
            </div>
          )}
        </div>
      )}

      {/* Conversation / Tool Call Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {activeFeed.map((m) => (
          <div
            key={m.id}
            className={`msg-enter border px-3.5 py-2.5 text-xs leading-relaxed ${
              m.kind === "user"
                ? "ml-6 rounded-[18px] rounded-br-[6px] bg-[var(--invert-bg)] border-[var(--invert-bg)] text-[var(--invert-ink)]"
                : m.kind === "tool"
                  ? "mr-2 rounded-[16px] bg-[var(--bg-terrain)] border-[var(--sage)] text-[var(--ink)]"
                  : m.kind === "system"
                    ? "rounded-[14px] bg-[var(--bg-canvas)] border-[var(--rule)] text-[var(--ink-muted)] text-[11px]"
                    : "mr-4 rounded-[18px] rounded-bl-[6px] bg-[var(--bg-subtle)] border-[var(--rule)] text-[var(--ink)]"
            }`}
          >
            {m.kind === "tool" && (
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[var(--sage-strong)]">
                  <Wrench className="w-3 h-3" />
                  {m.status ?? "TOOL"}
                </span>
                {m.suggestedView && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerNav({
                        viewId: m.suggestedView!,
                        sectionId: m.suggestedSection,
                        headingMatch: m.headingMatch,
                        sectionTitle: m.sectionTitle,
                      })
                    }
                    className="inline-flex items-center gap-0.5 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer"
                  >
                    {m.sectionTitle ? `Show ${m.sectionTitle}` : `Open ${m.suggestedView}`}
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
            <p className="whitespace-pre-wrap">{m.text}</p>
            {m.meta && (
              <div className="mt-1.5 pt-1 border-t border-[var(--rule)] flex items-center justify-between gap-2">
                <p
                  className={`text-[10px] font-mono truncate ${
                    m.kind === "user" ? "text-[var(--invert-ink)] opacity-75" : "text-[var(--ink-muted)]"
                  }`}
                >
                  {m.meta}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  {m.kind === "alex" && m.suggestedView && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerNav({
                          viewId: m.suggestedView!,
                          sectionId: m.suggestedSection,
                          headingMatch: m.headingMatch,
                          sectionTitle: m.sectionTitle,
                        })
                      }
                      className="inline-flex items-center gap-0.5 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer"
                    >
                      {m.sectionTitle ? `Show ${m.sectionTitle}` : m.suggestedView}
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                  {m.kind === "alex" && mode === "command" && (
                    <button
                      type="button"
                      onClick={() => speakLocalText(m.text)}
                      className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--ink-muted)] hover:text-[var(--fire)] cursor-pointer shrink-0"
                      title="Read aloud via browser speech"
                    >
                      <Volume2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {mode === "live" && interimInput && (
          <div className="msg-enter ml-6 rounded-[18px] rounded-br-[6px] border border-dashed border-[var(--rule-strong)] px-3.5 py-2 text-xs text-[var(--ink-muted)] italic">
            {interimInput}...
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Quick Prompts (Command mode) */}
      {mode === "command" && (
        <div className="px-4 py-2.5 border-t border-[var(--rule)] bg-[var(--bg-terrain)]/60 space-y-2 shrink-0">
          {/* Guided Section-by-Section Tour Controls */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => void sendCommandMessage("prev")}
              disabled={sending}
              className="inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="w-3 h-3" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => void sendCommandMessage("start tour")}
              disabled={sending}
              className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-1 rounded-full border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] hover:bg-[var(--sage)] hover:text-white disabled:opacity-45 cursor-pointer font-semibold"
            >
              <Compass className="w-3 h-3" />
              Tour
            </button>
            <button
              type="button"
              onClick={() => void sendCommandMessage("next")}
              disabled={sending}
              className="inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
            >
              Next
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => void sendCommandMessage("explain this page")}
              disabled={sending}
              className="text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
            >
              Explain Page
            </button>
            <button
              type="button"
              onClick={() => void sendCommandMessage("full status")}
              disabled={sending}
              className="text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
            >
              Full Status
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setShowCleanerDrawer((v) => !v)}
              className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
                showCleanerDrawer
                  ? "border-[var(--fire)] bg-[var(--fire)] text-white"
                  : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white"
              }`}
            >
              <Sparkles className="w-3 h-3" />
              Analyse Unknown Data
            </button>
            {SUGGESTED_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => void sendCommandMessage(cmd)}
                className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] cursor-pointer"
              >
                {cmd}
              </button>
            ))}
          </div>

          {showCleanerDrawer && (
            <div className="p-2.5 rounded-[14px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  Unknown Data Cleaner (CLI / Local ML)
                </span>
                <label className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer">
                  <Upload className="w-3 h-3" />
                  Load File
                  <input
                    type="file"
                    accept=".csv,.json,.geojson,.txt,.tsv,.ndjson,.log"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 4_000_000) return;
                      setCleanerFileName(file.name);
                      setCleanerContent(await file.text());
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={cleanerFileName}
                onChange={(e) => setCleanerFileName(e.target.value)}
                placeholder="unknown-data.txt"
                className="w-full px-2.5 py-1 text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-canvas)] text-[var(--ink)] rounded-md focus:outline-none focus:border-[var(--fire)]"
              />
              <textarea
                value={cleanerContent}
                onChange={(e) => setCleanerContent(e.target.value)}
                rows={3}
                placeholder="Paste raw / unknown CSV, JSON, GeoJSON, or unstructured data…"
                className="w-full px-2.5 py-1.5 text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-canvas)] text-[var(--ink)] rounded-md focus:outline-none focus:border-[var(--fire)]"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateView("datasets")}
                  className="text-[10px] font-mono underline text-[var(--ink-muted)] hover:text-[var(--fire)] cursor-pointer"
                >
                  Open Data Engine
                </button>
                <button
                  type="button"
                  disabled={cleaningUnknown || !cleanerContent.trim()}
                  onClick={async () => {
                    const targetName = cleanerFileName.trim() || "unknown-data.txt";
                    setCleaningUnknown(true);
                    setCmdMessages((prev) => [
                      ...prev,
                      {
                        id: `u-cln-${Date.now()}`,
                        kind: "user",
                        text: `Analyse & clean unknown data: ${targetName}`,
                      },
                    ]);
                    try {
                      const res = await api.cleanUnknownDataWithAntigravity({
                        fileName: targetName,
                        content: cleanerContent,
                        applyToActiveDataset: true,
                        baseDatasetVersionId: activeDatasetId ?? undefined,
                      });
                      if (res.datasetVersion) {
                        onDatasetCreated?.(
                          res.datasetVersion,
                          res.appliedSummary ?? `Loaded ${res.datasetVersion.datasetVersionId}`,
                        );
                      }
                      setCmdMessages((prev) => [
                        ...prev,
                        {
                          id: `t-cln-${Date.now()}`,
                          kind: "tool",
                          status: "UNKNOWN_DATA_CLEANER",
                          suggestedView: "datasets",
                          text: `${res.record.analysis.dataType} / ${res.record.analysis.domainCategory} (${res.record.analysis.inputCondition}) cleaned in ${res.record.durationMs} ms via ${res.record.providerId}. Rows: ${res.record.analysis.rowCountBefore} → ${res.record.analysis.rowCountAfter}. Readiness: ${res.record.beforeReadiness} → ${res.record.afterReadiness}. ML route: ${res.routing.mlClass} → ${res.routing.targetSection} (${res.routing.reason})\n${res.record.analysis.summary}${res.appliedSummary ? `\nApplied: ${res.appliedSummary}` : ""}`,
                          meta: `${res.record.cleanedFileName} · ${res.record.appliedDatasetVersionId ?? res.record.cleanedId}`,
                        },
                      ]);
                      setShowCleanerDrawer(false);
                      setCleanerContent("");
                    } catch (err) {
                      setCmdMessages((prev) => [
                        ...prev,
                        {
                          id: `e-cln-${Date.now()}`,
                          kind: "system",
                          text: `Unknown-data cleaner failed: ${err instanceof Error ? err.message : "unknown error"}`,
                        },
                      ]);
                    } finally {
                      setCleaningUnknown(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  {cleaningUnknown ? "Cleaning…" : "Analyse & Clean"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendCommandMessage();
        }}
        className="p-3 border-t border-[var(--rule)] flex items-center gap-2 bg-[var(--bg-surface)]/90 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            mode === "live"
              ? isConnected
                ? "Speak, type live, or say 'end session'…"
                : "Connect Live first, or switch to Command…"
              : "Ask for dispatch, clear routes, density…"
          }
          className="flex-1 min-w-0 px-4 py-2.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
        />
        <button
          type="submit"
          disabled={(mode === "command" && sending) || !input.trim()}
          className="p-2.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-40 text-white cursor-pointer"
          aria-label={mode === "live" ? "Send live text message" : "Send ALEX command"}
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
});
