// Browser WebSocket + Web Audio PCM client for Gemini Live 2-way voice & text.
// - Input: 16 kHz, 16-bit little-endian mono PCM (auto-resampled if hardware ctx differs).
// - Output: 24 kHz mono PCM scheduled gaplessly on a dedicated AudioContext with instant barge-in flush.
// - Connects strictly to same-origin /ws/gemini-live — API key never enters browser code.

import { api } from "./api";

export type LiveClientState =
  | "IDLE"
  | "CONNECTING"
  | "CONNECTED"
  | "ENDING"
  | "OFFLINE"
  | "AWAITING_CREDENTIALS"
  | "RECONNECTING"
  | "ERROR"
  | "CLOSED";

export interface LiveClientCallbacks {
  onStateChange: (state: LiveClientState, message?: string) => void;
  onInputTranscript: (text: string, isInterim: boolean) => void;
  onOutputTranscript: (text: string) => void;
  onToolCall: (event: { id: string; name: string; args: Record<string, unknown> }) => void;
  onToolResult: (event: {
    id: string;
    name: string;
    status: string;
    message: string;
    suggestedView?: string;
    suggestedSection?: string;
    sectionTitle?: string;
    headingMatch?: string;
    controlActions?: import("../core/alexControl").AlexControlAction[];
    runId?: string;
    evidenceRefs?: string[];
  }) => void;
  onTurnComplete: () => void;
  onInterrupted: (message?: string) => void;
  onSessionEnding?: (info: { by: "model" | "operator"; reason: string; message: string }) => void;
  onSessionEnded?: (info: { by: "model" | "operator"; reason: string }) => void;
  onError: (code: string, message: string, retryable: boolean) => void;
  onMicLevel: (level: number) => void;
  onOutputLevel: (level: number) => void;
}

const TARGET_INPUT_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

function resampleFloat32(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const ratio = fromRate / toRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

function float32ToInt16Base64(samples: Float32Array): string {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLen = binary.length;
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLen / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
}

interface DirectLiveSessionLike {
  sendRealtimeInput(input: { audio?: { data: string; mimeType: string }; text?: string }): void;
  sendToolResponse(input: {
    functionResponses: Array<{ id?: string; name: string; response: Record<string, unknown> }>;
  }): void;
  close(): void;
}

export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private directSession: DirectLiveSessionLike | null = null;
  private connectGen = 0;
  private screen: {
    runId: string | null;
    datasetId: string | null;
    view: string | null;
    section: string | null;
  } = { runId: null, datasetId: null, view: null, section: null };
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private nextStartTime = 0;
  private muted = false;
  private micActive = false;
  private micStarting = false;
  private pendingModelEnd: { reason: string; sawOutputAfterTool: boolean } | null = null;
  private pendingEndTimer: number | null = null;
  private endedNotified = false;
  private state: LiveClientState = "IDLE";
  private callbacks: LiveClientCallbacks;

  constructor(callbacks: LiveClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getState(): LiveClientState {
    return this.state;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMicActive(): boolean {
    return this.micActive;
  }

  private setState(next: LiveClientState, message?: string) {
    this.state = next;
    this.callbacks.onStateChange(next, message);
  }

  public async connect(options: {
    runId: string | null;
    datasetId?: string | null;
    view?: string | null;
    section?: string | null;
    voice: string;
    enableMic?: boolean;
    transport?: "direct-ephemeral" | "server-ws";
  }): Promise<void> {
    this.disconnect();
    this.endedNotified = false;
    this.pendingModelEnd = null;
    this.screen = {
      runId: options.runId,
      datasetId: options.datasetId ?? null,
      view: options.view ?? null,
      section: options.section ?? null,
    };
    if (this.pendingEndTimer !== null) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }

    // Initialize dedicated 24 kHz output context inside user gesture handler.
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.outputCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
      if (this.outputCtx.state === "suspended") {
        await this.outputCtx.resume();
      }
      this.nextStartTime = this.outputCtx.currentTime;
    } catch {
      this.outputCtx = null;
    }

    let transport = options.transport;
    if (!transport) {
      try {
        const status = await api.getLiveStatus();
        transport = status.transport ?? "server-ws";
      } catch {
        transport = "server-ws";
      }
    }

    if (transport === "direct-ephemeral") {
      await this.connectDirect(options);
      return;
    }

    this.setState("CONNECTING", "Connecting to server Gemini Live gateway...");

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const params = new URLSearchParams();
    if (options.runId) params.set("runId", options.runId);
    if (options.datasetId) params.set("datasetId", options.datasetId);
    if (options.view) params.set("view", options.view);
    if (options.section) params.set("section", options.section);
    if (options.voice) params.set("voice", options.voice);
    const wsUrl = `${protocol}//${window.location.host}/ws/gemini-live?${params.toString()}`;

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? "");
      switch (type) {
        case "status": {
          const next = String(msg.state ?? "CONNECTED") as LiveClientState;
          this.setState(next, typeof msg.message === "string" ? msg.message : undefined);
          if (next === "CONNECTED" && options.enableMic !== false) {
            void this.startMic();
          }
          break;
        }
        case "audio": {
          if (typeof msg.data === "string" && msg.data.length > 0) {
            if (this.pendingModelEnd) {
              this.pendingModelEnd.sawOutputAfterTool = true;
            }
            this.playOutputChunk(msg.data);
          }
          break;
        }
        case "transcript_in_interim": {
          if (typeof msg.text === "string") {
            this.callbacks.onInputTranscript(msg.text, true);
          }
          break;
        }
        case "transcript_in": {
          if (typeof msg.text === "string") {
            this.callbacks.onInputTranscript(msg.text, false);
          }
          break;
        }
        case "transcript_out": {
          if (typeof msg.text === "string") {
            if (this.pendingModelEnd) {
              this.pendingModelEnd.sawOutputAfterTool = true;
            }
            this.callbacks.onOutputTranscript(msg.text);
          }
          break;
        }
        case "tool_call": {
          this.callbacks.onToolCall({
            id: String(msg.id ?? ""),
            name: String(msg.name ?? "tool"),
            args: (msg.args ?? {}) as Record<string, unknown>,
          });
          break;
        }
        case "tool_result": {
          this.callbacks.onToolResult({
            id: String(msg.id ?? ""),
            name: String(msg.name ?? "tool"),
            status: String(msg.status ?? "ok"),
            message: String(msg.message ?? ""),
            suggestedView: typeof msg.suggestedView === "string" ? msg.suggestedView : undefined,
            suggestedSection: typeof msg.suggestedSection === "string" ? msg.suggestedSection : undefined,
            sectionTitle: typeof msg.sectionTitle === "string" ? msg.sectionTitle : undefined,
            headingMatch: typeof msg.headingMatch === "string" ? msg.headingMatch : undefined,
            controlActions: Array.isArray(msg.controlActions)
              ? (msg.controlActions as import("../core/alexControl").AlexControlAction[])
              : undefined,
            runId: typeof msg.runId === "string" ? msg.runId : undefined,
            evidenceRefs: Array.isArray(msg.evidenceRefs)
              ? (msg.evidenceRefs as string[])
              : undefined,
          });
          break;
        }
        case "session_ending": {
          const reason = typeof msg.reason === "string" ? msg.reason : "Model ended session";
          const message =
            typeof msg.message === "string"
              ? msg.message
              : "ALEX is closing the live session after its sign-off.";
          this.stopMic();
          this.pendingModelEnd = { reason, sawOutputAfterTool: false };
          this.setState("ENDING", message);
          this.callbacks.onSessionEnding?.({
            by: msg.by === "operator" ? "operator" : "model",
            reason,
            message,
          });
          if (this.pendingEndTimer !== null) window.clearTimeout(this.pendingEndTimer);
          this.pendingEndTimer = window.setTimeout(() => {
            this.finalizeModelEnd();
          }, 8500);
          break;
        }
        case "session_ended": {
          const by = msg.by === "model" ? "model" : "operator";
          const reason = typeof msg.reason === "string" ? msg.reason : "Live session ended";
          if (!this.endedNotified) {
            this.endedNotified = true;
            this.callbacks.onSessionEnded?.({ by, reason });
          }
          break;
        }
        case "interrupted": {
          this.flushOutput();
          this.callbacks.onInterrupted(typeof msg.message === "string" ? msg.message : undefined);
          break;
        }
        case "turn_complete": {
          this.callbacks.onOutputLevel(0);
          this.callbacks.onTurnComplete();
          if (this.pendingModelEnd && this.pendingModelEnd.sawOutputAfterTool) {
            this.scheduleDrainAndClose();
          }
          break;
        }
        case "error": {
          this.callbacks.onError(
            String(msg.code ?? "LIVE_ERROR"),
            String(msg.message ?? "Gemini Live error"),
            Boolean(msg.retryable),
          );
          break;
        }
        default:
          break;
      }
    };

    ws.onerror = () => {
      if (this.state !== "OFFLINE" && this.state !== "AWAITING_CREDENTIALS" && this.state !== "CLOSED") {
        this.callbacks.onError("WS_ERROR", "WebSocket transport error on /ws/gemini-live.", true);
      }
    };

    ws.onclose = () => {
      this.stopMic();
      this.flushOutput();
      if (
        this.state !== "OFFLINE" &&
        this.state !== "AWAITING_CREDENTIALS" &&
        this.state !== "ERROR" &&
        this.state !== "IDLE"
      ) {
        this.setState("CLOSED", "Live voice session closed.");
      }
      this.ws = null;
    };
  }

  private async connectDirect(options: {
    runId: string | null;
    datasetId?: string | null;
    view?: string | null;
    section?: string | null;
    voice: string;
    enableMic?: boolean;
  }): Promise<void> {
    const gen = ++this.connectGen;
    this.setState("CONNECTING", "Minting single-use Gemini Live token...");
    try {
      const tokenPayload = await api.createLiveToken({
        runId: options.runId,
        datasetId: options.datasetId ?? null,
        view: options.view ?? null,
        section: options.section ?? null,
        voice: options.voice,
      });
      if (gen !== this.connectGen) return;

      const { GoogleGenAI, Modality } = await import("@google/genai");
      if (gen !== this.connectGen) return;
      const client = new GoogleGenAI({
        apiKey: tokenPayload.token,
        httpOptions: { apiVersion: tokenPayload.apiVersion },
      });

      let closed = false;
      const session = await client.live.connect({
        model: tokenPayload.modelId,
        config: {
          responseModalities: [Modality.AUDIO],
        },
        callbacks: {
          onopen: () => {
            // Authoritative CONNECTED emitted after live.connect() resolves.
          },
          onmessage: (message) => {
            if (closed) return;
            const content = message.serverContent;
            if (content?.interimInputTranscription?.text) {
              this.callbacks.onInputTranscript(content.interimInputTranscription.text, true);
            }
            if (content?.inputTranscription?.text) {
              this.callbacks.onInputTranscript(content.inputTranscription.text, false);
            }
            if (content?.outputTranscription?.text) {
              if (this.pendingModelEnd) this.pendingModelEnd.sawOutputAfterTool = true;
              this.callbacks.onOutputTranscript(content.outputTranscription.text);
            }
            const parts = content?.modelTurn?.parts ?? [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                if (this.pendingModelEnd) this.pendingModelEnd.sawOutputAfterTool = true;
                this.playOutputChunk(part.inlineData.data);
              } else if (part.text) {
                if (this.pendingModelEnd) this.pendingModelEnd.sawOutputAfterTool = true;
                this.callbacks.onOutputTranscript(part.text);
              }
            }
            if (content?.interrupted) {
              this.flushOutput();
              this.callbacks.onInterrupted("Audio output interrupted (active FIRELINE simulation unaffected).");
            }
            if (content?.turnComplete) {
              this.callbacks.onOutputLevel(0);
              this.callbacks.onTurnComplete();
              if (this.pendingModelEnd && this.pendingModelEnd.sawOutputAfterTool) {
                this.scheduleDrainAndClose();
              }
            }
            if (message.goAway) {
              this.setState("RECONNECTING", "Gemini Live session window ending soon. Reconnect to continue.");
            }
            const calls = message.toolCall?.functionCalls ?? [];
            if (calls.length > 0 && this.directSession) {
              void (async () => {
                const responses: Array<{ id?: string; name: string; response: Record<string, unknown> }> = [];
                for (const call of calls) {
                  const callName = call.name ?? "unknown";
                  const callArgs = (call.args ?? {}) as Record<string, unknown>;
                  this.callbacks.onToolCall({ id: call.id ?? "", name: callName, args: callArgs });
                  try {
                    const res = await api.executeLiveTool({
                      id: call.id,
                      name: callName,
                      args: callArgs,
                      runId: this.screen.runId,
                      datasetId: this.screen.datasetId,
                      view: this.screen.view,
                      section: this.screen.section,
                    });
                    if (res.runId) this.screen.runId = res.runId;
                    if (res.suggestedView) this.screen.view = res.suggestedView;
                    if (res.suggestedSection) this.screen.section = res.suggestedSection;
                    this.callbacks.onToolResult({
                      id: res.id,
                      name: res.name,
                      status: res.status,
                      message: res.message,
                      suggestedView: res.suggestedView ?? undefined,
                      suggestedSection: res.suggestedSection ?? undefined,
                      sectionTitle: res.sectionTitle ?? undefined,
                      headingMatch: res.headingMatch ?? undefined,
                      controlActions: res.controlActions ?? undefined,
                      runId: res.runId ?? undefined,
                      evidenceRefs: res.evidenceRefs,
                    });
                    if (callName === "end_live_session" && res.status === "ok") {
                      const reason =
                        typeof res.data.reason === "string"
                          ? res.data.reason
                          : "Operator requested end of live session";
                      this.stopMic();
                      this.pendingModelEnd = { reason, sawOutputAfterTool: false };
                      this.setState("ENDING", "ALEX is closing the live session after completing its sign-off.");
                      this.callbacks.onSessionEnding?.({
                        by: "model",
                        reason,
                        message: "ALEX is closing the live session after completing its sign-off.",
                      });
                      if (this.pendingEndTimer !== null) window.clearTimeout(this.pendingEndTimer);
                      this.pendingEndTimer = window.setTimeout(() => this.finalizeModelEnd(), 8500);
                    }
                    responses.push({
                      id: call.id,
                      name: callName,
                      response: {
                        status: res.status,
                        retryable: res.retryable,
                        message: res.message,
                        run_id: res.runId,
                        data: res.data,
                        evidence_refs: res.evidenceRefs,
                      },
                    });
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : "Tool execution failed";
                    responses.push({
                      id: call.id,
                      name: callName,
                      response: { status: "error", retryable: true, message: msg, data: {}, evidence_refs: [] },
                    });
                  }
                }
                if (!closed && this.directSession) {
                  this.directSession.sendToolResponse({ functionResponses: responses });
                }
              })();
            }
          },
          onerror: (ev) => {
            if (!closed) {
              const msg = ev && typeof ev === "object" && "message" in ev ? String((ev as { message?: unknown }).message) : "Direct Gemini Live WebSocket error.";
              this.callbacks.onError("LIVE_DIRECT_ERROR", msg, true);
            }
          },
          onclose: () => {
            closed = true;
            this.directSession = null;
            this.stopMic();
            this.flushOutput();
            if (
              this.state !== "OFFLINE" &&
              this.state !== "AWAITING_CREDENTIALS" &&
              this.state !== "ERROR" &&
              this.state !== "IDLE"
            ) {
              this.setState("CLOSED", "Live voice session closed.");
            }
          },
        },
      });

      if (gen !== this.connectGen) {
        try {
          session.close();
        } catch {
          // ignore
        }
        return;
      }
      this.directSession = session as unknown as DirectLiveSessionLike;
      this.setState("CONNECTED", `Connected directly to ${tokenPayload.modelId} (${tokenPayload.voiceName}, ephemeral token).`);
      if (options.enableMic !== false) {
        void this.startMic();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to open direct Gemini Live session.";
      this.setState("ERROR", msg);
      this.callbacks.onError("LIVE_TOKEN_ERROR", msg, true);
    }
  }

  public async startMic(): Promise<boolean> {
    if (this.micActive || this.micStarting) return this.micActive;
    this.micStarting = true;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      this.micStarting = false;
      this.callbacks.onError(
        "MIC_UNAVAILABLE",
        "Microphone API is unavailable in this browser context. You can still send 2-way text over the live Gemini session.",
        false,
      );
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: TARGET_INPUT_RATE,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.micStream = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: TARGET_INPUT_RATE });
      this.inputCtx = inputCtx;

      const source = inputCtx.createMediaStreamSource(stream);
      this.sourceNode = source;

      // 2048 samples @ 16 kHz = 128 ms chunks (bounded latency, widely supported without external worklet file)
      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      this.processorNode = processor;

      processor.onaudioprocess = (ev) => {
        const wsReady = this.ws && this.ws.readyState === WebSocket.OPEN;
        const directReady = this.directSession !== null;
        if ((!wsReady && !directReady) || this.muted) {
          this.callbacks.onMicLevel(0);
          return;
        }
        const raw = ev.inputBuffer.getChannelData(0);
        const level = computeRms(raw);
        this.callbacks.onMicLevel(level);
        const resampled = resampleFloat32(raw, inputCtx.sampleRate, TARGET_INPUT_RATE);
        const b64 = float32ToInt16Base64(resampled);
        if (directReady && this.directSession) {
          this.directSession.sendRealtimeInput({
            audio: { data: b64, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (wsReady && this.ws) {
          this.ws.send(JSON.stringify({ type: "audio", data: b64 }));
        }
      };

      // Route through a zero-gain sink so onaudioprocess fires without local mic feedback!
      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;
      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);

      this.micActive = true;
      this.micStarting = false;
      return true;
    } catch (err) {
      this.micStarting = false;
      this.callbacks.onError(
        "MIC_DENIED",
        err instanceof Error
          ? `Microphone permission denied or unavailable: ${err.message}. Live text remains active.`
          : "Microphone permission denied. Live text remains active.",
        false,
      );
      return false;
    }
  }

  public stopMic() {
    this.micActive = false;
    this.micStarting = false;
    this.callbacks.onMicLevel(0);
    if (this.processorNode) {
      this.processorNode.onaudioprocess = null;
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    if (this.inputCtx) {
      void this.inputCtx.close().catch(() => {});
      this.inputCtx = null;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.callbacks.onMicLevel(0);
  }

  public sendText(text: string): boolean {
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (this.directSession) {
      this.directSession.sendRealtimeInput({ text: trimmed });
      return true;
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify({ type: "text", text: trimmed }));
    return true;
  }

  public updateContext(
    runId: string | null,
    extra?: { datasetId?: string | null; view?: string | null; section?: string | null },
  ) {
    if (runId !== undefined && runId !== null) this.screen.runId = runId;
    if (extra?.datasetId !== undefined) this.screen.datasetId = extra.datasetId;
    if (extra?.view !== undefined) this.screen.view = extra.view;
    if (extra?.section !== undefined) this.screen.section = extra.section;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "context", runId, ...(extra ?? {}) }));
  }

  public interrupt() {
    this.flushOutput();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "interrupt" }));
    }
  }

  private playOutputChunk(base64: string) {
    const ctx = this.outputCtx;
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    const samples = base64Pcm16ToFloat32(base64);
    if (samples.length === 0) return;

    this.callbacks.onOutputLevel(computeRms(samples));

    const buffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }
    const startAt = this.nextStartTime;
    source.start(startAt);
    this.nextStartTime = startAt + buffer.duration;
    this.activeSources.push(source);

    source.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== source);
      if (this.activeSources.length === 0) {
        this.callbacks.onOutputLevel(0);
      }
    };
  }

  public flushOutput() {
    for (const node of this.activeSources) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeSources = [];
    this.callbacks.onOutputLevel(0);
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    }
  }

  private scheduleDrainAndClose() {
    if (!this.pendingModelEnd) return;
    if (this.pendingEndTimer !== null) {
      window.clearTimeout(this.pendingEndTimer);
    }
    const remainingMs = this.outputCtx
      ? Math.max(0, (this.nextStartTime - this.outputCtx.currentTime) * 1000)
      : 0;
    this.pendingEndTimer = window.setTimeout(() => {
      this.finalizeModelEnd();
    }, Math.min(6000, Math.round(remainingMs + 280)));
  }

  private finalizeModelEnd() {
    const info = this.pendingModelEnd;
    this.pendingModelEnd = null;
    if (this.pendingEndTimer !== null) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }
    const reason = info?.reason ?? "ALEX ended live session";
    if (!this.endedNotified) {
      this.endedNotified = true;
      this.callbacks.onSessionEnded?.({ by: "model", reason });
    }
    this.disconnect();
    this.setState("CLOSED", `Session ended by ALEX (${reason}).`);
  }

  public endSession(reason = "Operator ended live session") {
    if (this.pendingEndTimer !== null) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }
    this.pendingModelEnd = null;
    this.stopMic();
    this.flushOutput();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: "end_session", reason }));
      } catch {
        // ignore
      }
    }
    if (!this.endedNotified) {
      this.endedNotified = true;
      this.callbacks.onSessionEnded?.({ by: "operator", reason });
    }
    this.disconnect();
    this.setState("CLOSED", `Session ended (${reason}). Active simulation runs continue unaffected.`);
  }

  public disconnect() {
    this.connectGen++;
    if (this.pendingEndTimer !== null) {
      window.clearTimeout(this.pendingEndTimer);
      this.pendingEndTimer = null;
    }
    this.pendingModelEnd = null;
    this.stopMic();
    this.flushOutput();
    if (this.directSession) {
      try {
        this.directSession.close();
      } catch {
        // ignore
      }
      this.directSession = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: "close" }));
        }
        this.ws.close(1000, "Operator closed");
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.outputCtx) {
      void this.outputCtx.close().catch(() => {});
      this.outputCtx = null;
    }
    this.state = "IDLE";
  }
}
