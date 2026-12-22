# Line-by-Line Atlas: `src/components/AlexPanel.tsx`

- **File**: [`src/components/AlexPanel.tsx`](../../src/components/AlexPanel.tsx)
- **Total Lines**: `1119`
- **Imports**: `6` · **Types/Interfaces/Enums**: `4` · **Functions/Classes/Components**: `0` · **Constants**: `2`



## Imports
- `L1–L1`: `import React, { useEffect, useImperativeHandle, useRef, useState } from "react";`
- `L2–L20`: `import {   AlertTriangle,   ArrowUpRight,   ChevronLeft,   ChevronRight,   Compass,   Mic,   MicOff,   PhoneCall,   PhoneOff,   Radio,   Send,   `
- `L21–L21`: `import { api, type LiveGatewayStatusPayload } from "../lib/api";`
- `L22–L22`: `import type { DatasetVersion } from "../core/contracts";`
- `L23–L23`: `import type { AlexControlAction } from "../core/alexControl";`
- `L24–L24`: `import { GeminiLiveClient, type LiveClientState } from "../lib/geminiLiveClient";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L63–L72` | `SUGGESTED_COMMANDS` | `const SUGGESTED_COMMANDS = [` |
| `L74–L87` | `export AlexPanel` | `export const AlexPanel = React.forwardRef<AlexPanelHandle, AlexPanelProps>(function AlexPanel(` |

## Types, Interfaces & Enums
### export interface `AlexNavTarget` (`L26–L31`)
- **Body (4 lines)**: `viewId: string;`, `sectionId?: string;`, `headingMatch?: string;`, `sectionTitle?: string;`

### interface `FeedItem` (`L33–L43`)
- **Body (9 lines)**: `id: string;`, `kind: "user" \| "alex" \| "tool" \| "system";`, `text: string;`, `meta?: string;`, `status?: string;`, `suggestedView?: string;`, `suggestedSection?: string;`, `sectionTitle?: string;`, `headingMatch?: string;`

### export interface `AlexPanelHandle` (`L45–L47`)
- **Body (1 lines)**: `endLiveSession: (reason?: string) => void;`

### interface `AlexPanelProps` (`L49–L61`)
- **Body (11 lines)**: `open: boolean;`, `onClose: () => void;`, `activeRunId: string \| null;`, `activeDatasetId?: string \| null;`, `activeView?: string;`, `activeSection?: string \| null;`, `onNavigateView: (view: string) => void;`, `onNavigateTarget?: (target: AlexNavTarget) => void;`, `onControlActions?: (actions: AlexControlAction[]) => void;`, `onLiveStateChange?: (state: LiveClientState) => void;`, `onDatasetCreated?: (dataset: DatasetVersion, note?: string) `

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
   2 | import {
   3 |   AlertTriangle,
   4 |   ArrowUpRight,
   5 |   ChevronLeft,
   6 |   ChevronRight,
   7 |   Compass,
   8 |   Mic,
   9 |   MicOff,
  10 |   PhoneCall,
  11 |   PhoneOff,
  12 |   Radio,
  13 |   Send,
  14 |   Sparkles,
  15 |   Square,
  16 |   Upload,
  17 |   Volume2,
  18 |   Wrench,
  19 |   X,
  20 | } from "lucide-react";
  21 | import { api, type LiveGatewayStatusPayload } from "../lib/api";
  22 | import type { DatasetVersion } from "../core/contracts";
  23 | import type { AlexControlAction } from "../core/alexControl";
  24 | import { GeminiLiveClient, type LiveClientState } from "../lib/geminiLiveClient";
  25 | 
  26 | export interface AlexNavTarget {
  27 |   viewId: string;
  28 |   sectionId?: string;
  29 |   headingMatch?: string;
  30 |   sectionTitle?: string;
  31 | }
  32 | 
  33 | interface FeedItem {
  34 |   id: string;
  35 |   kind: "user" | "alex" | "tool" | "system";
  36 |   text: string;
  37 |   meta?: string;
  38 |   status?: string;
  39 |   suggestedView?: string;
  40 |   suggestedSection?: string;
  41 |   sectionTitle?: string;
  42 |   headingMatch?: string;
  43 | }
  44 | 
  45 | export interface AlexPanelHandle {
  46 |   endLiveSession: (reason?: string) => void;
  47 | }
  48 | 
  49 | interface AlexPanelProps {
  50 |   open: boolean;
  51 |   onClose: () => void;
  52 |   activeRunId: string | null;
  53 |   activeDatasetId?: string | null;
  54 |   activeView?: string;
  55 |   activeSection?: string | null;
  56 |   onNavigateView: (view: string) => void;
  57 |   onNavigateTarget?: (target: AlexNavTarget) => void;
  58 |   onControlActions?: (actions: AlexControlAction[]) => void;
  59 |   onLiveStateChange?: (state: LiveClientState) => void;
  60 |   onDatasetCreated?: (dataset: DatasetVersion, note?: string) => void;
  61 | }
  62 | 
  63 | const SUGGESTED_COMMANDS = [
  64 |   "Open Live Lab 3D",
  65 |   "Max liquid turbulence",
  66 |   "Flip wind 180",
  67 |   "Ignite spot at row 30 col 38",
  68 |   "Drop retardant at row 32 col 35",
  69 |   "Night thermal mode with auto orbit",
  70 |   "Start monsoon rain",
  71 |   "Evaluate proactive triggers & threat score",
  72 | ];
  73 | 
  74 | export const AlexPanel = React.forwardRef<AlexPanelHandle, AlexPanelProps>(function AlexPanel(
  75 |   {
  76 |     open,
  77 |     onClose,
  78 |     activeRunId,
  79 |     activeDatasetId,
  80 |     activeView = "overview",
  81 |     activeSection = null,
  82 |     onNavigateView,
  83 |     onNavigateTarget,
  84 |     onControlActions,
  85 |     onLiveStateChange,
  86 |     onDatasetCreated,
  87 |   },
  88 |   ref,
  89 | ) {
  90 |   const [mode, setMode] = useState<"live" | "command">("live");
  91 | 
  92 |   // Live 2-Way Gateway state
  93 |   const [gatewayStatus, setGatewayStatus] = useState<LiveGatewayStatusPayload | null>(null);
  94 |   const [liveState, setLiveState] = useState<LiveClientState>("IDLE");
  95 |   const [liveNote, setLiveNote] = useState<string>("");
  96 |   const [liveError, setLiveError] = useState<{ code: string; message: string } | null>(null);
  97 |   const [selectedVoice, setSelectedVoice] = useState<string>("Zephyr");
  98 |   const [muted, setMuted] = useState<boolean>(false);
  99 |   const [micLevel, setMicLevel] = useState<number>(0);
 100 |   const [outputLevel, setOutputLevel] = useState<number>(0);
 101 |   const [interimInput, setInterimInput] = useState<string>("");
 102 |   const [lastEndedInfo, setLastEndedInfo] = useState<{ by: "model" | "operator"; reason: string } | null>(null);
 103 |   const [liveFeed, setLiveFeed] = useState<FeedItem[]>([
 104 |     {
 105 |       id: "live-intro",
 106 |       kind: "system",
 107 |       text: "Two-way Gemini Live gateway ready. Connect for 16 kHz PCM mic streaming, 24 kHz audio replies, live transcripts, and deterministic FIRELINE tool calling. You or ALEX can end the session anytime.",
 108 |       meta: "Conversation decoupled from simulation clock",
 109 |     },
 110 |   ]);
 111 | 
 112 |   // Command (deterministic REST) state
 113 |   const [cmdMessages, setCmdMessages] = useState<FeedItem[]>([
 114 |     {
 115 |       id: "welcome",
 116 |       kind: "alex",
 117 |       text: "ALEX offline-safe command console ready. Executes deterministic local tools without requiring a live voice session.",
 118 |       meta: "Local deterministic policy gate",
 119 |     },
 120 |   ]);
 121 |   const [input, setInput] = useState("");
 122 |   const [sending, setSending] = useState(false);
 123 |   const [tourStep, setTourStep] = useState<number | null>(null);
 124 |   const [localSpeaking, setLocalSpeaking] = useState(false);
 125 |   const [showCleanerDrawer, setShowCleanerDrawer] = useState(false);
 126 |   const [cleanerFileName, setCleanerFileName] = useState("unknown-data.txt");
 127 |   const [cleanerContent, setCleanerContent] = useState("");
 128 |   const [cleaningUnknown, setCleaningUnknown] = useState(false);
 129 | 
 130 |   const clientRef = useRef<GeminiLiveClient | null>(null);
 131 |   const scrollEndRef = useRef<HTMLDivElement | null>(null);
 132 |   const liveOutputAccumRef = useRef<string>("");
 133 |   const liveOutputItemIdRef = useRef<string | null>(null);
 134 | 
 135 |   const notifyLiveState = (next: LiveClientState) => {
 136 |     setLiveState(next);
 137 |     onLiveStateChange?.(next);
 138 |   };
 139 | 
 140 |   useImperativeHandle(ref, () => ({
 141 |     endLiveSession: (reason = "Ended from top bar") => {
 142 |       if (clientRef.current && (liveState === "CONNECTED" || liveState === "ENDING" || liveState === "CONNECTING")) {
 143 |         clientRef.current.endSession(reason);
 144 |         setMicLevel(0);
 145 |         setOutputLevel(0);
 146 |         setInterimInput("");
 147 |       }
 148 |     },
 149 |   }));
 150 | 
 151 |   // Check Live Gateway status whenever drawer opens
 152 |   useEffect(() => {
 153 |     if (!open) return;
 154 |     let active = true;
 155 |     api
 156 |       .getLiveStatus()
 157 |       .then((res) => {
 158 |         if (!active) return;
 159 |         setGatewayStatus(res);
 160 |       })
 161 |       .catch(() => {
 162 |         if (!active) return;
 163 |         setGatewayStatus(null);
 164 |       });
 165 |     return () => {
 166 |       active = false;
 167 |     };
 168 |   }, [open]);
 169 | 
 170 |   const triggerNav = (target: AlexNavTarget) => {
 171 |     if (onNavigateTarget) {
 172 |       onNavigateTarget(target);
 173 |     } else {
 174 |       onNavigateView(target.viewId);
 175 |     }
 176 |   };
 177 | 
 178 |   // Sync run/dataset/view/section mid-session without reconnecting
 179 |   useEffect(() => {
 180 |     if (clientRef.current && liveState === "CONNECTED") {
 181 |       clientRef.current.updateContext(activeRunId, {
 182 |         datasetId: activeDatasetId ?? null,
 183 |         view: activeView,
 184 |         section: activeSection,
 185 |       });
 186 |     }
 187 |   }, [activeRunId, activeDatasetId, activeView, activeSection, liveState]);
 188 | 
 189 |   // Auto-scroll active feed
 190 |   useEffect(() => {
 191 |     scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
 192 |   }, [liveFeed, cmdMessages, interimInput, mode]);
 193 | 
 194 |   // Clean unmount teardown
 195 |   useEffect(() => {
 196 |     return () => {
 197 |       clientRef.current?.disconnect();
 198 |       clientRef.current = null;
 199 |       if (typeof window !== "undefined" && "speechSynthesis" in window) {
 200 |         window.speechSynthesis.cancel();
 201 |       }
 202 |     };
 203 |   }, []);
 204 | 
 205 |   if (!open) return null;
 206 | 
 207 |   const appendLiveItem = (item: FeedItem) => {
 208 |     setLiveFeed((prev) => [...prev.slice(-80), item]);
 209 |   };
 210 | 
 211 |   const connectLive = async () => {
 212 |     setLiveError(null);
 213 |     setLastEndedInfo(null);
 214 |     setMuted(false);
 215 |     setInterimInput("");
 216 |     liveOutputAccumRef.current = "";
 217 |     liveOutputItemIdRef.current = null;
 218 | 
 219 |     if (!clientRef.current) {
 220 |       clientRef.current = new GeminiLiveClient({
 221 |         onStateChange: (state, message) => {
 222 |           notifyLiveState(state);
 223 |           if (message) setLiveNote(message);
 224 |         },
 225 |         onInputTranscript: (text, isInterim) => {
 226 |           if (isInterim) {
 227 |             setInterimInput(text);
 228 |           } else {
 229 |             setInterimInput("");
 230 |             if (text.trim()) {
 231 |               appendLiveItem({
 232 |                 id: `u-live-${Date.now()}-${Math.random()}`,
 233 |                 kind: "user",
 234 |                 text: text.trim(),
 235 |                 meta: "voice · 16 kHz PCM",
 236 |               });
 237 |             }
 238 |           }
 239 |         },
 240 |         onOutputTranscript: (text) => {
 241 |           if (!text) return;
 242 |           liveOutputAccumRef.current += text;
 243 |           const accumulated = liveOutputAccumRef.current;
 244 |           const activeId = liveOutputItemIdRef.current;
 245 |           if (!activeId) {
 246 |             const newId = `a-live-${Date.now()}`;
 247 |             liveOutputItemIdRef.current = newId;
 248 |             setLiveFeed((prev) => [
 249 |               ...prev.slice(-80),
 250 |               {
 251 |                 id: newId,
 252 |                 kind: "alex",
 253 |                 text: accumulated,
 254 |                 meta: `${gatewayStatus?.modelId ?? "gemini-4-live"} · 24 kHz PCM`,
 255 |               },
 256 |             ]);
 257 |           } else {
 258 |             setLiveFeed((prev) =>
 259 |               prev.map((item) => (item.id === activeId ? { ...item, text: accumulated } : item)),
 260 |             );
 261 |           }
 262 |         },
 263 |         onToolCall: (evt) => {
 264 |           const argSummary = Object.entries(evt.args)
 265 |             .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
 266 |             .join(", ");
 267 |           appendLiveItem({
 268 |             id: `tc-${evt.id || Date.now()}`,
 269 |             kind: "tool",
 270 |             text: `Calling ${evt.name}(${argSummary})`,
 271 |             meta: `tool_call · id ${evt.id.slice(0, 8)}`,
 272 |             status: "RUNNING",
 273 |           });
 274 |         },
 275 |         onToolResult: (evt) => {
 276 |           appendLiveItem({
 277 |             id: `tr-${evt.id || Date.now()}`,
 278 |             kind: "tool",
 279 |             text: evt.message,
 280 |             meta: `${evt.name} · ${evt.status}${evt.evidenceRefs?.length ? ` · ${evt.evidenceRefs.slice(0, 2).join(", ")}` : ""}`,
 281 |             status: evt.status.toUpperCase(),
 282 |             suggestedView: evt.suggestedView,
 283 |             suggestedSection: evt.suggestedSection,
 284 |             sectionTitle: evt.sectionTitle,
 285 |             headingMatch: evt.headingMatch,
 286 |           });
 287 |           if (evt.controlActions && evt.controlActions.length > 0) {
 288 |             onControlActions?.(evt.controlActions);
 289 |           }
 290 |           if (evt.suggestedView) {
 291 |             triggerNav({
 292 |               viewId: evt.suggestedView,
 293 |               sectionId: evt.suggestedSection,
 294 |               headingMatch: evt.headingMatch,
 295 |               sectionTitle: evt.sectionTitle,
 296 |             });
 297 |           }
 298 |         },
 299 |         onTurnComplete: () => {
 300 |           liveOutputAccumRef.current = "";
 301 |           liveOutputItemIdRef.current = null;
 302 |         },
 303 |         onInterrupted: (message) => {
 304 |           liveOutputAccumRef.current = "";
 305 |           liveOutputItemIdRef.current = null;
 306 |           appendLiveItem({
 307 |             id: `int-${Date.now()}`,
 308 |             kind: "system",
 309 |             text: message ?? "Speech interrupted — active FIRELINE simulation continues unaffected.",
 310 |             meta: "barge-in",
 311 |           });
 312 |         },
 313 |         onSessionEnding: (info) => {
 314 |           setLiveNote(info.message);
 315 |           appendLiveItem({
 316 |             id: `ending-${Date.now()}`,
 317 |             kind: "system",
 318 |             text: info.message,
 319 |             meta: `ending · ${info.by}`,
 320 |           });
 321 |         },
 322 |         onSessionEnded: (info) => {
 323 |           setLastEndedInfo(info);
 324 |           setLiveError(null);
 325 |           setMicLevel(0);
 326 |           setOutputLevel(0);
 327 |           setInterimInput("");
 328 |           liveOutputAccumRef.current = "";
 329 |           liveOutputItemIdRef.current = null;
 330 |           appendLiveItem({
 331 |             id: `ended-${Date.now()}`,
 332 |             kind: "system",
 333 |             text:
 334 |               info.by === "model"
 335 |                 ? `Session ended by ALEX (${info.reason}). Active simulations continue unaffected.`
 336 |                 : `Session ended by operator (${info.reason}). Active simulations continue unaffected.`,
 337 |             meta: `session_ended · ${info.by}`,
 338 |           });
 339 |         },
 340 |         onError: (code, message) => {
 341 |           setLiveError({ code, message });
 342 |           if (code !== "MIC_DENIED" && code !== "MIC_UNAVAILABLE") {
 343 |             appendLiveItem({
 344 |               id: `err-${Date.now()}`,
 345 |               kind: "system",
 346 |               text: `[${code}] ${message}`,
 347 |               meta: "gateway error",
 348 |             });
 349 |           }
 350 |         },
 351 |         onMicLevel: (level) => setMicLevel(level),
 352 |         onOutputLevel: (level) => setOutputLevel(level),
 353 |       });
 354 |     }
 355 | 
 356 |     await clientRef.current.connect({
 357 |       runId: activeRunId,
 358 |       datasetId: activeDatasetId ?? null,
 359 |       view: activeView,
 360 |       section: activeSection,
 361 |       voice: selectedVoice,
 362 |       enableMic: true,
 363 |     });
 364 |   };
 365 | 
 366 |   const endLiveSession = (reason = "Operator ended live session") => {
 367 |     if (clientRef.current) {
 368 |       clientRef.current.endSession(reason);
 369 |     } else {
 370 |       notifyLiveState("CLOSED");
 371 |     }
 372 |     setLiveNote("Session ended. Active simulation runs continue unaffected.");
 373 |     setMicLevel(0);
 374 |     setOutputLevel(0);
 375 |     setInterimInput("");
 376 |   };
 377 | 
 378 |   const toggleMute = () => {
 379 |     const next = !muted;
 380 |     setMuted(next);
 381 |     clientRef.current?.setMuted(next);
 382 |   };
 383 | 
 384 |   const interruptLive = () => {
 385 |     clientRef.current?.interrupt();
 386 |   };
 387 | 
 388 |   const askAlexToEnd = () => {
 389 |     if (liveState !== "CONNECTED" || !clientRef.current) return;
 390 |     const prompt = "Please wrap up and end this live session now.";
 391 |     if (clientRef.current.sendText(prompt)) {
 392 |       appendLiveItem({
 393 |         id: `u-end-${Date.now()}`,
 394 |         kind: "user",
 395 |         text: prompt,
 396 |         meta: "text · requesting model sign-off",
 397 |       });
 398 |     }
 399 |   };
 400 | 
 401 |   const stopLocalSpeech = () => {
 402 |     if (typeof window !== "undefined" && "speechSynthesis" in window) {
 403 |       window.speechSynthesis.cancel();
 404 |     }
 405 |     setLocalSpeaking(false);
 406 |   };
 407 | 
 408 |   const speakLocalText = (text: string) => {
 409 |     if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
 410 |     window.speechSynthesis.cancel();
 411 |     const utter = new SpeechSynthesisUtterance(text);
 412 |     utter.rate = 1.03;
 413 |     utter.onend = () => setLocalSpeaking(false);
 414 |     utter.onerror = () => setLocalSpeaking(false);
 415 |     setLocalSpeaking(true);
 416 |     window.speechSynthesis.speak(utter);
 417 |   };
 418 | 
 419 |   const sendCommandMessage = async (textOverride?: string) => {
 420 |     const trimmed = (textOverride ?? input).trim();
 421 |     if (!trimmed) return;
 422 |     setInput("");
 423 | 
 424 |     if (mode === "live") {
 425 |       if (liveState === "CONNECTED" && clientRef.current?.sendText(trimmed)) {
 426 |         appendLiveItem({
 427 |           id: `u-txt-${Date.now()}`,
 428 |           kind: "user",
 429 |           text: trimmed,
 430 |           meta: "text · live session",
 431 |         });
 432 |         return;
 433 |       }
 434 |       setLiveError({
 435 |         code: "SESSION_NOT_CONNECTED",
 436 |         message: "Live session is not connected yet. Click Connect Live above, or switch to Command mode for instant offline tools.",
 437 |       });
 438 |       return;
 439 |     }
 440 | 
 441 |     if (sending) return;
 442 |     setCmdMessages((prev) => [...prev, { id: `u-${Date.now()}`, kind: "user", text: trimmed }]);
 443 |     setSending(true);
 444 |     try {
 445 |       const res = await api.sendAlexCommand(trimmed, activeRunId, {
 446 |         activeDatasetId: activeDatasetId ?? null,
 447 |         currentView: activeView,
 448 |         currentSection: activeSection,
 449 |         tourStep,
 450 |       });
 451 |       if (typeof res.tourStep === "number") {
 452 |         setTourStep(res.tourStep);
 453 |       } else if (res.tourStep === null) {
 454 |         setTourStep(null);
 455 |       }
 456 |       setCmdMessages((prev) => [
 457 |         ...prev,
 458 |         {
 459 |           id: `a-${Date.now()}`,
 460 |           kind: "alex",
 461 |           text: res.replyText,
 462 |           meta: `${res.providerUsed}${res.toolInvoked ? ` · ${res.toolInvoked}` : ""}${
 463 |             res.evidenceRefs.length ? ` · ${res.evidenceRefs.slice(0, 2).join(", ")}` : ""
 464 |           }`,
 465 |           suggestedView: res.suggestedView,
 466 |           suggestedSection: res.suggestedSection,
 467 |           sectionTitle: res.sectionTitle,
 468 |           headingMatch: res.headingMatch,
 469 |         },
 470 |       ]);
 471 |       if (res.controlActions && res.controlActions.length > 0) {
 472 |         onControlActions?.(res.controlActions);
 473 |       }
 474 |       if (res.suggestedView) {
 475 |         triggerNav({
 476 |           viewId: res.suggestedView,
 477 |           sectionId: res.suggestedSection,
 478 |           headingMatch: res.headingMatch,
 479 |           sectionTitle: res.sectionTitle,
 480 |         });
 481 |       }
 482 |     } catch (err) {
 483 |       setCmdMessages((prev) => [
 484 |         ...prev,
 485 |         {
 486 |           id: `e-${Date.now()}`,
 487 |           kind: "system",
 488 |           text: `Command error: ${err instanceof Error ? err.message : "Failed to execute"}`,
 489 |         },
 490 |       ]);
 491 |     } finally {
 492 |       setSending(false);
 493 |     }
 494 |   };
 495 | 
 496 |   const isConnected = liveState === "CONNECTED";
 497 |   const isEnding = liveState === "ENDING";
 498 |   const isBusyConnecting = liveState === "CONNECTING";
 499 |   const effectiveStatusLabel =
 500 |     isConnected
 501 |       ? "CONNECTED"
 502 |       : isEnding
 503 |         ? "ENDING"
 504 |         : liveState !== "IDLE"
 505 |           ? liveState.replaceAll("_", " ")
 506 |           : gatewayStatus?.status === "READY"
 507 |             ? "READY"
 508 |             : gatewayStatus?.status === "OFFLINE"
 509 |               ? "OFFLINE"
 510 |               : "AWAITING KEY";
 511 | 
 512 |   const statusToneClass =
 513 |     isConnected || gatewayStatus?.status === "READY"
 514 |       ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
 515 |       : isEnding || liveState === "ERROR" || liveState === "AWAITING_CREDENTIALS" || gatewayStatus?.status === "AWAITING_CREDENTIALS"
 516 |         ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 517 |         : "border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]";
 518 | 
 519 |   const activeFeed = mode === "live" ? liveFeed : cmdMessages;
 520 |   const activeEnergy = Math.max(micLevel, outputLevel);
 521 |   const orbScale = isConnected ? 1 + activeEnergy * 0.24 : isEnding ? 0.92 : 1;
 522 |   const isSpeaking = outputLevel > 0.04;
 523 |   const waveHeights = [0.42, 0.72, 1, 0.74, 0.44].map((w) => {
 524 |     const dynamic = isConnected ? Math.max(0.24, Math.min(1, w * (0.28 + activeEnergy * 1.15))) : isEnding ? 0.28 : 0.22;
 525 |     return Math.round(dynamic * 26);
 526 |   });
 527 | 
 528 |   return (
 529 |     <aside
 530 |       aria-label="ALEX Command Assistant"
 531 |       className="drawer-enter glass-sheet fixed right-0 sm:right-3 top-14 sm:top-16 bottom-0 sm:bottom-3 w-full sm:w-[420px] z-40 flex flex-col border border-[var(--rule-strong)] rounded-t-[26px] sm:rounded-[26px] overflow-hidden"
 532 |     >
 533 |       {/* Header */}
 534 |       <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--rule)] shrink-0">
 535 |         <div className="min-w-0">
 536 |           <div className="flex items-center gap-2">
 537 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">ALEX Supervisor</h2>
 538 |             <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border whitespace-nowrap ${statusToneClass}`}>
 539 |               {effectiveStatusLabel}
 540 |             </span>
 541 |           </div>
 542 |           <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
 543 |             {mode === "live"
 544 |               ? `${gatewayStatus?.modelId ?? "gemini-4-live"} · /ws/gemini-live · 16/24 kHz PCM`
 545 |               : "Deterministic local tool bridge · offline capable"}
 546 |           </p>
 547 |         </div>
 548 |         <div className="flex items-center gap-1.5 shrink-0">
 549 |           {localSpeaking && (
 550 |             <button
 551 |               type="button"
 552 |               onClick={stopLocalSpeech}
 553 |               className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-full border border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)] hover:bg-[var(--fire)] hover:text-white cursor-pointer"
 554 |               aria-label="Stop speech"
 555 |             >
 556 |               <Square className="w-3 h-3" />
 557 |               Stop
 558 |             </button>
 559 |           )}
 560 |           <button
 561 |             type="button"
 562 |             onClick={onClose}
 563 |             className="p-2 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
 564 |             aria-label="Close ALEX panel"
 565 |           >
 566 |             <X className="w-4 h-4" />
 567 |           </button>
 568 |         </div>
 569 |       </div>
 570 | 
 571 |       {/* Context Strip: Active Screen / Section / Tour */}
 572 |       <div className="px-4 py-1.5 border-b border-[var(--rule)] bg-[var(--bg-canvas)]/90 flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)] shrink-0">
 573 |         <div className="flex items-center gap-1.5 min-w-0 truncate">
 574 |           <Compass className="w-3 h-3 text-[var(--fire)] shrink-0" />
 575 |           <span className="truncate">
 576 |             VIEW: <strong className="text-[var(--ink)]">{activeView}</strong>
 577 |             {" · "}
 578 |             SEC: <strong className="text-[var(--ink)]">{activeSection ?? "top"}</strong>
 579 |           </span>
 580 |         </div>
 581 |         {tourStep !== null && (
 582 |           <span className="px-2 py-0.5 rounded-full border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] shrink-0">
 583 |             TOUR #{tourStep + 1}
 584 |           </span>
 585 |         )}
 586 |       </div>
 587 | 
 588 |       {/* Liquid Sliding Mode Switch */}
 589 |       <div className="px-4 py-2.5 border-b border-[var(--rule)] bg-[var(--bg-terrain)]/60 shrink-0">
 590 |         <div className="liquid-segment" data-index={mode === "live" ? "0" : "1"}>
 591 |           <div className="liquid-segment-thumb" />
 592 |           <button
 593 |             type="button"
 594 |             onClick={() => setMode("live")}
 595 |             className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-mono cursor-pointer ${
 596 |               mode === "live" ? "text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
 597 |             }`}
 598 |           >
 599 |             <Radio className="w-3 h-3" />
 600 |             Live 2-Way
 601 |           </button>
 602 |           <button
 603 |             type="button"
 604 |             onClick={() => setMode("command")}
 605 |             className={`relative z-10 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[11px] font-mono cursor-pointer ${
 606 |               mode === "command" ? "text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-secondary)]"
 607 |             }`}
 608 |           >
 609 |             <Wrench className="w-3 h-3" />
 610 |             Command
 611 |           </button>
 612 |         </div>
 613 |       </div>
 614 | 
 615 |       {/* Live 2-Way Sculpted Voice Control Card */}
 616 |       {mode === "live" && (
 617 |         <div className="px-4 py-3.5 border-b border-[var(--rule)] bg-[var(--bg-surface)]/80 space-y-3 shrink-0">
 618 |           {/* Liquid Morphing Orb + Wave Bars */}
 619 |           <div className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-[18px] border border-[var(--rule)] bg-[var(--bg-subtle)]">
 620 |             <div
 621 |               className={`liquid-orb w-10 h-10 shrink-0 flex items-center justify-center border ${
 622 |                 isSpeaking
 623 |                   ? "liquid-orb-active bg-[var(--fire)] border-[var(--fire)] text-white"
 624 |                   : isConnected
 625 |                     ? "liquid-orb-active bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--sage-strong)]"
 626 |                     : isEnding
 627 |                       ? "bg-[var(--fire-soft)] border-[var(--fire)] text-[var(--fire)]"
 628 |                       : "bg-[var(--bg-surface)] border-[var(--rule-strong)] text-[var(--ink-muted)]"
 629 |               }`}
 630 |               style={{ transform: `scale(${orbScale.toFixed(3)})` }}
 631 |             >
 632 |               <Radio className="w-4 h-4" />
 633 |             </div>
 634 | 
 635 |             <div className="flex-1 min-w-0">
 636 |               <div className="flex items-center justify-between gap-2">
 637 |                 <span className="text-[11px] font-semibold font-display text-[var(--ink)] truncate">
 638 |                   {isEnding
 639 |                     ? "ALEX signing off…"
 640 |                     : isSpeaking
 641 |                       ? "ALEX speaking (24 kHz)"
 642 |                       : isConnected
 643 |                         ? muted
 644 |                           ? "Connected · Mic muted"
 645 |                           : "Listening live (16 kHz)"
 646 |                         : lastEndedInfo
 647 |                           ? `Ended by ${lastEndedInfo.by === "model" ? "ALEX" : "operator"}`
 648 |                           : "Ready for 2-way voice"}
 649 |                 </span>
 650 |                 <span className="text-[10px] font-mono text-[var(--ink-muted)] shrink-0">
 651 |                   {gatewayStatus?.tools.length ?? 13} tools
 652 |                 </span>
 653 |               </div>
 654 |               <div className="mt-1.5 flex items-center gap-1 h-7">
 655 |                 {waveHeights.map((h, i) => (
 656 |                   <span
 657 |                     key={i}
 658 |                     className={`liquid-wave-bar w-1.5 ${
 659 |                       isSpeaking
 660 |                         ? "bg-[var(--fire)]"
 661 |                         : isConnected
 662 |                           ? muted
 663 |                             ? "bg-[var(--rule-strong)]"
 664 |                             : "bg-[var(--sage-strong)] liquid-wave-idle"
 665 |                           : "bg-[var(--rule-strong)]"
 666 |                     }`}
 667 |                     style={{
 668 |                       height: `${h}px`,
 669 |                       animationDelay: `${i * 120}ms`,
 670 |                     }}
 671 |                   />
 672 |                 ))}
 673 |                 <span className="ml-2 text-[10px] font-mono text-[var(--ink-muted)] truncate">
 674 |                   run {activeRunId ?? "none"}
 675 |                 </span>
 676 |               </div>
 677 |             </div>
 678 |           </div>
 679 | 
 680 |           {/* Primary Call Controls */}
 681 |           <div className="flex items-center gap-2">
 682 |             {!isConnected && !isEnding ? (
 683 |               <button
 684 |                 type="button"
 685 |                 disabled={isBusyConnecting}
 686 |                 onClick={() => void connectLive()}
 687 |                 className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white cursor-pointer"
 688 |               >
 689 |                 <PhoneCall className="w-3.5 h-3.5" />
 690 |                 {isBusyConnecting ? "Connecting…" : lastEndedInfo ? "Start New Session" : "Connect Live"}
 691 |               </button>
 692 |             ) : (
 693 |               <button
 694 |                 type="button"
 695 |                 onClick={() => endLiveSession("Operator clicked End Session")}
 696 |                 className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer"
 697 |               >
 698 |                 <PhoneOff className="w-3.5 h-3.5" />
 699 |                 {isEnding ? "Close Now" : "End Session"}
 700 |               </button>
 701 |             )}
 702 | 
 703 |             <button
 704 |               type="button"
 705 |               disabled={!isConnected}
 706 |               onClick={toggleMute}
 707 |               className={`p-2.5 rounded-full border cursor-pointer disabled:opacity-35 ${
 708 |                 muted
 709 |                   ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
 710 |                   : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
 711 |               }`}
 712 |               title={muted ? "Unmute microphone" : "Mute microphone"}
 713 |               aria-label={muted ? "Unmute microphone" : "Mute microphone"}
 714 |             >
 715 |               {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
 716 |             </button>
 717 | 
 718 |             <button
 719 |               type="button"
 720 |               disabled={!isConnected}
 721 |               onClick={interruptLive}
 722 |               className="px-3 py-2.5 rounded-full text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-35 cursor-pointer whitespace-nowrap"
 723 |               title="Barge-in: stops ALEX speech without pausing the active simulation"
 724 |             >
 725 |               Interrupt
 726 |             </button>
 727 |           </div>
 728 | 
 729 |           <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--ink-muted)]">
 730 |             <label className="flex items-center gap-1.5">
 731 |               <span>Voice</span>
 732 |               <select
 733 |                 value={selectedVoice}
 734 |                 disabled={isConnected || isEnding || isBusyConnecting}
 735 |                 onChange={(e) => setSelectedVoice(e.target.value)}
 736 |                 className="border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] px-2.5 py-0.5 rounded-full text-[10px] font-mono focus:outline-none focus:border-[var(--fire)] disabled:opacity-60"
 737 |               >
 738 |                 {(gatewayStatus?.voices ?? ["Zephyr", "Kore", "Puck", "Charon", "Fenrir"]).map((v) => (
 739 |                   <option key={v} value={v}>
 740 |                     {v}
 741 |                   </option>
 742 |                 ))}
 743 |               </select>
 744 |             </label>
 745 |             {isConnected && (
 746 |               <button
 747 |                 type="button"
 748 |                 onClick={askAlexToEnd}
 749 |                 className="text-[10px] font-mono text-[var(--ink-secondary)] hover:text-[var(--fire)] underline underline-offset-2 cursor-pointer"
 750 |                 title="Ask ALEX itself to give a farewell and call end_live_session"
 751 |               >
 752 |                 Ask ALEX to end
 753 |               </button>
 754 |             )}
 755 |           </div>
 756 | 
 757 |           {/* Flat PCM level meters */}
 758 |           <div className="grid grid-cols-2 gap-3">
 759 |             <div>
 760 |               <div className="flex justify-between text-[9px] font-mono text-[var(--ink-muted)] mb-1">
 761 |                 <span>MIC IN 16 kHz</span>
 762 |                 <span>{muted ? "MUTED" : `${Math.round(micLevel * 100)}%`}</span>
 763 |               </div>
 764 |               <div className="h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
 765 |                 <div
 766 |                   className="h-full rounded-full bg-[var(--sage-strong)] transition-[width] duration-100"
 767 |                   style={{ width: `${muted ? 0 : Math.min(100, Math.round(micLevel * 100))}%` }}
 768 |                 />
 769 |               </div>
 770 |             </div>
 771 |             <div>
 772 |               <div className="flex justify-between text-[9px] font-mono text-[var(--ink-muted)] mb-1">
 773 |                 <span>ALEX OUT 24 kHz</span>
 774 |                 <span>{Math.round(outputLevel * 100)}%</span>
 775 |               </div>
 776 |               <div className="h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
 777 |                 <div
 778 |                   className="h-full rounded-full bg-[var(--fire)] transition-[width] duration-100"
 779 |                   style={{ width: `${Math.min(100, Math.round(outputLevel * 100))}%` }}
 780 |                 />
 781 |               </div>
 782 |             </div>
 783 |           </div>
 784 | 
 785 |           {liveNote && !liveError && (
 786 |             <p className="text-[10px] font-mono text-[var(--ink-muted)] leading-snug">{liveNote}</p>
 787 |           )}
 788 | 
 789 |           {liveError && (
 790 |             <div className="msg-enter rounded-[16px] border border-[var(--fire)] bg-[var(--fire-soft)] px-3 py-2 text-[11px] space-y-1.5">
 791 |               <div className="flex items-start gap-1.5 text-[var(--fire)] font-medium">
 792 |                 <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
 793 |                 <span>{liveError.message}</span>
 794 |               </div>
 795 |               <button
 796 |                 type="button"
 797 |                 onClick={() => {
 798 |                   setLiveError(null);
 799 |                   setMode("command");
 800 |                 }}
 801 |                 className="text-[10px] font-mono underline text-[var(--ink)] hover:text-[var(--fire)] cursor-pointer"
 802 |               >
 803 |                 Switch to offline-safe Command mode
 804 |               </button>
 805 |             </div>
 806 |           )}
 807 |         </div>
 808 |       )}
 809 | 
 810 |       {/* Conversation / Tool Call Feed */}
 811 |       <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
 812 |         {activeFeed.map((m) => (
 813 |           <div
 814 |             key={m.id}
 815 |             className={`msg-enter border px-3.5 py-2.5 text-xs leading-relaxed ${
 816 |               m.kind === "user"
 817 |                 ? "ml-6 rounded-[18px] rounded-br-[6px] bg-[var(--invert-bg)] border-[var(--invert-bg)] text-[var(--invert-ink)]"
 818 |                 : m.kind === "tool"
 819 |                   ? "mr-2 rounded-[16px] bg-[var(--bg-terrain)] border-[var(--sage)] text-[var(--ink)]"
 820 |                   : m.kind === "system"
 821 |                     ? "rounded-[14px] bg-[var(--bg-canvas)] border-[var(--rule)] text-[var(--ink-muted)] text-[11px]"
 822 |                     : "mr-4 rounded-[18px] rounded-bl-[6px] bg-[var(--bg-subtle)] border-[var(--rule)] text-[var(--ink)]"
 823 |             }`}
 824 |           >
 825 |             {m.kind === "tool" && (
 826 |               <div className="flex items-center justify-between gap-2 mb-1">
 827 |                 <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[var(--sage-strong)]">
 828 |                   <Wrench className="w-3 h-3" />
 829 |                   {m.status ?? "TOOL"}
 830 |                 </span>
 831 |                 {m.suggestedView && (
 832 |                   <button
 833 |                     type="button"
 834 |                     onClick={() =>
 835 |                       triggerNav({
 836 |                         viewId: m.suggestedView!,
 837 |                         sectionId: m.suggestedSection,
 838 |                         headingMatch: m.headingMatch,
 839 |                         sectionTitle: m.sectionTitle,
 840 |                       })
 841 |                     }
 842 |                     className="inline-flex items-center gap-0.5 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer"
 843 |                   >
 844 |                     {m.sectionTitle ? `Show ${m.sectionTitle}` : `Open ${m.suggestedView}`}
 845 |                     <ArrowUpRight className="w-3 h-3" />
 846 |                   </button>
 847 |                 )}
 848 |               </div>
 849 |             )}
 850 |             <p className="whitespace-pre-wrap">{m.text}</p>
 851 |             {m.meta && (
 852 |               <div className="mt-1.5 pt-1 border-t border-[var(--rule)] flex items-center justify-between gap-2">
 853 |                 <p
 854 |                   className={`text-[10px] font-mono truncate ${
 855 |                     m.kind === "user" ? "text-[var(--invert-ink)] opacity-75" : "text-[var(--ink-muted)]"
 856 |                   }`}
 857 |                 >
 858 |                   {m.meta}
 859 |                 </p>
 860 |                 <div className="flex items-center gap-2 shrink-0">
 861 |                   {m.kind === "alex" && m.suggestedView && (
 862 |                     <button
 863 |                       type="button"
 864 |                       onClick={() =>
 865 |                         triggerNav({
 866 |                           viewId: m.suggestedView!,
 867 |                           sectionId: m.suggestedSection,
 868 |                           headingMatch: m.headingMatch,
 869 |                           sectionTitle: m.sectionTitle,
 870 |                         })
 871 |                       }
 872 |                       className="inline-flex items-center gap-0.5 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer"
 873 |                     >
 874 |                       {m.sectionTitle ? `Show ${m.sectionTitle}` : m.suggestedView}
 875 |                       <ArrowUpRight className="w-3 h-3" />
 876 |                     </button>
 877 |                   )}
 878 |                   {m.kind === "alex" && mode === "command" && (
 879 |                     <button
 880 |                       type="button"
 881 |                       onClick={() => speakLocalText(m.text)}
 882 |                       className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--ink-muted)] hover:text-[var(--fire)] cursor-pointer shrink-0"
 883 |                       title="Read aloud via browser speech"
 884 |                     >
 885 |                       <Volume2 className="w-3 h-3" />
 886 |                     </button>
 887 |                   )}
 888 |                 </div>
 889 |               </div>
 890 |             )}
 891 |           </div>
 892 |         ))}
 893 | 
 894 |         {mode === "live" && interimInput && (
 895 |           <div className="msg-enter ml-6 rounded-[18px] rounded-br-[6px] border border-dashed border-[var(--rule-strong)] px-3.5 py-2 text-xs text-[var(--ink-muted)] italic">
 896 |             {interimInput}...
 897 |           </div>
 898 |         )}
 899 |         <div ref={scrollEndRef} />
 900 |       </div>
 901 | 
 902 |       {/* Quick Prompts (Command mode) */}
 903 |       {mode === "command" && (
 904 |         <div className="px-4 py-2.5 border-t border-[var(--rule)] bg-[var(--bg-terrain)]/60 space-y-2 shrink-0">
 905 |           {/* Guided Section-by-Section Tour Controls */}
 906 |           <div className="flex items-center gap-1.5 flex-wrap">
 907 |             <button
 908 |               type="button"
 909 |               onClick={() => void sendCommandMessage("prev")}
 910 |               disabled={sending}
 911 |               className="inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
 912 |             >
 913 |               <ChevronLeft className="w-3 h-3" />
 914 |               Prev
 915 |             </button>
 916 |             <button
 917 |               type="button"
 918 |               onClick={() => void sendCommandMessage("start tour")}
 919 |               disabled={sending}
 920 |               className="inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-1 rounded-full border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] hover:bg-[var(--sage)] hover:text-white disabled:opacity-45 cursor-pointer font-semibold"
 921 |             >
 922 |               <Compass className="w-3 h-3" />
 923 |               Tour
 924 |             </button>
 925 |             <button
 926 |               type="button"
 927 |               onClick={() => void sendCommandMessage("next")}
 928 |               disabled={sending}
 929 |               className="inline-flex items-center gap-0.5 text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
 930 |             >
 931 |               Next
 932 |               <ChevronRight className="w-3 h-3" />
 933 |             </button>
 934 |             <button
 935 |               type="button"
 936 |               onClick={() => void sendCommandMessage("explain this page")}
 937 |               disabled={sending}
 938 |               className="text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
 939 |             >
 940 |               Explain Page
 941 |             </button>
 942 |             <button
 943 |               type="button"
 944 |               onClick={() => void sendCommandMessage("full status")}
 945 |               disabled={sending}
 946 |               className="text-[10px] font-mono px-2 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] disabled:opacity-45 cursor-pointer"
 947 |             >
 948 |               Full Status
 949 |             </button>
 950 |           </div>
 951 | 
 952 |           <div className="flex flex-wrap gap-1.5">
 953 |             <button
 954 |               type="button"
 955 |               onClick={() => setShowCleanerDrawer((v) => !v)}
 956 |               className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
 957 |                 showCleanerDrawer
 958 |                   ? "border-[var(--fire)] bg-[var(--fire)] text-white"
 959 |                   : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] hover:bg-[var(--fire)] hover:text-white"
 960 |               }`}
 961 |             >
 962 |               <Sparkles className="w-3 h-3" />
 963 |               Analyse Unknown Data
 964 |             </button>
 965 |             {SUGGESTED_COMMANDS.map((cmd) => (
 966 |               <button
 967 |                 key={cmd}
 968 |                 type="button"
 969 |                 onClick={() => void sendCommandMessage(cmd)}
 970 |                 className="text-[11px] px-2.5 py-1 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] cursor-pointer"
 971 |               >
 972 |                 {cmd}
 973 |               </button>
 974 |             ))}
 975 |           </div>
 976 | 
 977 |           {showCleanerDrawer && (
 978 |             <div className="p-2.5 rounded-[14px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] space-y-2">
 979 |               <div className="flex items-center justify-between gap-2">
 980 |                 <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
 981 |                   Unknown Data Cleaner (CLI / Local ML)
 982 |                 </span>
 983 |                 <label className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--fire)] hover:underline cursor-pointer">
 984 |                   <Upload className="w-3 h-3" />
 985 |                   Load File
 986 |                   <input
 987 |                     type="file"
 988 |                     accept=".csv,.json,.geojson,.txt,.tsv,.ndjson,.log"
 989 |                     className="hidden"
 990 |                     onChange={async (e) => {
 991 |                       const file = e.target.files?.[0];
 992 |                       if (!file) return;
 993 |                       if (file.size > 4_000_000) return;
 994 |                       setCleanerFileName(file.name);
 995 |                       setCleanerContent(await file.text());
 996 |                     }}
 997 |                   />
 998 |                 </label>
 999 |               </div>
1000 |               <input
1001 |                 type="text"
1002 |                 value={cleanerFileName}
1003 |                 onChange={(e) => setCleanerFileName(e.target.value)}
1004 |                 placeholder="unknown-data.txt"
1005 |                 className="w-full px-2.5 py-1 text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-canvas)] text-[var(--ink)] rounded-md focus:outline-none focus:border-[var(--fire)]"
1006 |               />
1007 |               <textarea
1008 |                 value={cleanerContent}
1009 |                 onChange={(e) => setCleanerContent(e.target.value)}
1010 |                 rows={3}
1011 |                 placeholder="Paste raw / unknown CSV, JSON, GeoJSON, or unstructured data…"
1012 |                 className="w-full px-2.5 py-1.5 text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-canvas)] text-[var(--ink)] rounded-md focus:outline-none focus:border-[var(--fire)]"
1013 |               />
1014 |               <div className="flex items-center justify-between gap-2">
1015 |                 <button
1016 |                   type="button"
1017 |                   onClick={() => onNavigateView("datasets")}
1018 |                   className="text-[10px] font-mono underline text-[var(--ink-muted)] hover:text-[var(--fire)] cursor-pointer"
1019 |                 >
1020 |                   Open Data Engine
1021 |                 </button>
1022 |                 <button
1023 |                   type="button"
1024 |                   disabled={cleaningUnknown || !cleanerContent.trim()}
1025 |                   onClick={async () => {
1026 |                     const targetName = cleanerFileName.trim() || "unknown-data.txt";
1027 |                     setCleaningUnknown(true);
1028 |                     setCmdMessages((prev) => [
1029 |                       ...prev,
1030 |                       {
1031 |                         id: `u-cln-${Date.now()}`,
1032 |                         kind: "user",
1033 |                         text: `Analyse & clean unknown data: ${targetName}`,
1034 |                       },
1035 |                     ]);
1036 |                     try {
1037 |                       const res = await api.cleanUnknownDataWithAntigravity({
1038 |                         fileName: targetName,
1039 |                         content: cleanerContent,
1040 |                         applyToActiveDataset: true,
1041 |                         baseDatasetVersionId: activeDatasetId ?? undefined,
1042 |                       });
1043 |                       if (res.datasetVersion) {
1044 |                         onDatasetCreated?.(
1045 |                           res.datasetVersion,
1046 |                           res.appliedSummary ?? `Loaded ${res.datasetVersion.datasetVersionId}`,
1047 |                         );
1048 |                       }
1049 |                       setCmdMessages((prev) => [
1050 |                         ...prev,
1051 |                         {
1052 |                           id: `t-cln-${Date.now()}`,
1053 |                           kind: "tool",
1054 |                           status: "UNKNOWN_DATA_CLEANER",
1055 |                           suggestedView: "datasets",
1056 |                           text: `${res.record.analysis.dataType} / ${res.record.analysis.domainCategory} (${res.record.analysis.inputCondition}) cleaned in ${res.record.durationMs} ms via ${res.record.providerId}. Rows: ${res.record.analysis.rowCountBefore} → ${res.record.analysis.rowCountAfter}. Readiness: ${res.record.beforeReadiness} → ${res.record.afterReadiness}. ML route: ${res.routing.mlClass} → ${res.routing.targetSection} (${res.routing.reason})\n${res.record.analysis.summary}${res.appliedSummary ? `\nApplied: ${res.appliedSummary}` : ""}`,
1057 |                           meta: `${res.record.cleanedFileName} · ${res.record.appliedDatasetVersionId ?? res.record.cleanedId}`,
1058 |                         },
1059 |                       ]);
1060 |                       setShowCleanerDrawer(false);
1061 |                       setCleanerContent("");
1062 |                     } catch (err) {
1063 |                       setCmdMessages((prev) => [
1064 |                         ...prev,
1065 |                         {
1066 |                           id: `e-cln-${Date.now()}`,
1067 |                           kind: "system",
1068 |                           text: `Unknown-data cleaner failed: ${err instanceof Error ? err.message : "unknown error"}`,
1069 |                         },
1070 |                       ]);
1071 |                     } finally {
1072 |                       setCleaningUnknown(false);
1073 |                     }
1074 |                   }}
1075 |                   className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white cursor-pointer"
1076 |                 >
1077 |                   <Sparkles className="w-3 h-3" />
1078 |                   {cleaningUnknown ? "Cleaning…" : "Analyse & Clean"}
1079 |                 </button>
1080 |               </div>
1081 |             </div>
1082 |           )}
1083 |         </div>
1084 |       )}
1085 | 
1086 |       {/* Input Composer */}
1087 |       <form
1088 |         onSubmit={(e) => {
1089 |           e.preventDefault();
1090 |           void sendCommandMessage();
1091 |         }}
1092 |         className="p-3 border-t border-[var(--rule)] flex items-center gap-2 bg-[var(--bg-surface)]/90 shrink-0"
1093 |       >
1094 |         <input
1095 |           type="text"
1096 |           value={input}
1097 |           onChange={(e) => setInput(e.target.value)}
1098 |           placeholder={
1099 |             mode === "live"
1100 |               ? isConnected
1101 |                 ? "Speak, type live, or say 'end session'…"
1102 |                 : "Connect Live first, or switch to Command…"
1103 |               : "Ask for dispatch, clear routes, density…"
1104 |           }
1105 |           className="flex-1 min-w-0 px-4 py-2.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
1106 |         />
1107 |         <button
1108 |           type="submit"
1109 |           disabled={(mode === "command" && sending) || !input.trim()}
1110 |           className="p-2.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-40 text-white cursor-pointer"
1111 |           aria-label={mode === "live" ? "Send live text message" : "Send ALEX command"}
1112 |         >
1113 |           <Send className="w-4 h-4" />
1114 |         </button>
1115 |       </form>
1116 |     </aside>
1117 |   );
1118 | });
1119 | 
```
