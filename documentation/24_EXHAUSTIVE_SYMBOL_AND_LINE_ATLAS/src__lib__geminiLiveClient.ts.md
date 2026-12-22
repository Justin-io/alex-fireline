# Line-by-Line Atlas: `src/lib/geminiLiveClient.ts`

- **File**: [`src/lib/geminiLiveClient.ts`](../../src/lib/geminiLiveClient.ts)
- **Total Lines**: `589`
- **Imports**: `0` · **Types/Interfaces/Enums**: `2` · **Functions/Classes/Components**: `5` · **Constants**: `2`



## Imports
*(none)*

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L44–L44` | `TARGET_INPUT_RATE` | `const TARGET_INPUT_RATE = 16000;` |
| `L45–L45` | `OUTPUT_SAMPLE_RATE` | `const OUTPUT_SAMPLE_RATE = 24000;` |

## Types, Interfaces & Enums
### export type `LiveClientState` (`L6–L15`)
- **Comment**: Browser WebSocket + Web Audio PCM client for Gemini Live 2-way voice & text. - Input: 16 kHz, 16-bit little-endian mono PCM (auto-resampled if hardware ctx differs). - Output: 24 kHz mono PCM scheduled gaplessly on a dedicated AudioContext with instant barge-i
```ts
export type LiveClientState =
  | "IDLE"
  | "CONNECTING"
  | "CONNECTED"
  | "ENDING"
  | "OFFLINE"
```

### export interface `LiveClientCallbacks` (`L17–L42`)
- **Body (24 lines)**: `onStateChange: (state: LiveClientState, message?: string) =>`, `onInputTranscript: (text: string, isInterim: boolean) => voi`, `onOutputTranscript: (text: string) => void;`, `onToolCall: (event: { id: string; name: string; args: Record`, `onToolResult: (event: {`, `id: string;`, `name: string;`, `status: string;`, `message: string;`, `suggestedView?: string;`, `suggestedSection?: string;`, `sectionTitle?: string;`, `headingMatch?: string;`, `controlActions?: import("../core/alexControl").AlexControlAc`, `runId?: string;`, `evidenceRefs?: string[];`, `}) => void;`, `onTurnComplete: () => void;`

## Function, Class & Component Breakdown
### function `resampleFloat32` (`L47–L61`, 15 lines)
```ts
function resampleFloat32(input: Float32Array, fromRate: number, toRate: number): Float32Array
```
- **Calls**: `Float32Array`, `floor`, `max`, `min`, `round`

### function `float32ToInt16Base64` (`L63–L77`, 15 lines)
```ts
function float32ToInt16Base64(samples: Float32Array): string
```
- **Calls**: `ArrayBuffer`, `DataView`, `Uint8Array`, `btoa`, `fromCharCode`, `max`, `min`, `setInt16`, `subarray`

### function `base64Pcm16ToFloat32` (`L79–L93`, 15 lines)
```ts
function base64Pcm16ToFloat32(base64: string): Float32Array
```
- **Calls**: `DataView`, `Float32Array`, `Uint8Array`, `atob`, `charCodeAt`, `floor`, `getInt16`

### function `computeRms` (`L95–L102`, 8 lines)
```ts
function computeRms(samples: Float32Array): number
```
- **Calls**: `min`, `sqrt`

### export class `GeminiLiveClient` (`L104–L588`, 485 lines)


## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Browser WebSocket + Web Audio PCM client for Gemini Live 2-way voice & text.
   2 | // - Input: 16 kHz, 16-bit little-endian mono PCM (auto-resampled if hardware ctx differs).
   3 | // - Output: 24 kHz mono PCM scheduled gaplessly on a dedicated AudioContext with instant barge-in flush.
   4 | // - Connects strictly to same-origin /ws/gemini-live — API key never enters browser code.
   5 | 
   6 | export type LiveClientState =
   7 |   | "IDLE"
   8 |   | "CONNECTING"
   9 |   | "CONNECTED"
  10 |   | "ENDING"
  11 |   | "OFFLINE"
  12 |   | "AWAITING_CREDENTIALS"
  13 |   | "RECONNECTING"
  14 |   | "ERROR"
  15 |   | "CLOSED";
  16 | 
  17 | export interface LiveClientCallbacks {
  18 |   onStateChange: (state: LiveClientState, message?: string) => void;
  19 |   onInputTranscript: (text: string, isInterim: boolean) => void;
  20 |   onOutputTranscript: (text: string) => void;
  21 |   onToolCall: (event: { id: string; name: string; args: Record<string, unknown> }) => void;
  22 |   onToolResult: (event: {
  23 |     id: string;
  24 |     name: string;
  25 |     status: string;
  26 |     message: string;
  27 |     suggestedView?: string;
  28 |     suggestedSection?: string;
  29 |     sectionTitle?: string;
  30 |     headingMatch?: string;
  31 |     controlActions?: import("../core/alexControl").AlexControlAction[];
  32 |     runId?: string;
  33 |     evidenceRefs?: string[];
  34 |   }) => void;
  35 |   onTurnComplete: () => void;
  36 |   onInterrupted: (message?: string) => void;
  37 |   onSessionEnding?: (info: { by: "model" | "operator"; reason: string; message: string }) => void;
  38 |   onSessionEnded?: (info: { by: "model" | "operator"; reason: string }) => void;
  39 |   onError: (code: string, message: string, retryable: boolean) => void;
  40 |   onMicLevel: (level: number) => void;
  41 |   onOutputLevel: (level: number) => void;
  42 | }
  43 | 
  44 | const TARGET_INPUT_RATE = 16000;
  45 | const OUTPUT_SAMPLE_RATE = 24000;
  46 | 
  47 | function resampleFloat32(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  48 |   if (fromRate === toRate || input.length === 0) return input;
  49 |   const ratio = fromRate / toRate;
  50 |   const outputLength = Math.max(1, Math.round(input.length / ratio));
  51 |   const output = new Float32Array(outputLength);
  52 |   for (let i = 0; i < outputLength; i++) {
  53 |     const pos = i * ratio;
  54 |     const idx = Math.floor(pos);
  55 |     const frac = pos - idx;
  56 |     const s0 = input[idx] ?? 0;
  57 |     const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
  58 |     output[i] = s0 + (s1 - s0) * frac;
  59 |   }
  60 |   return output;
  61 | }
  62 | 
  63 | function float32ToInt16Base64(samples: Float32Array): string {
  64 |   const buffer = new ArrayBuffer(samples.length * 2);
  65 |   const view = new DataView(buffer);
  66 |   for (let i = 0; i < samples.length; i++) {
  67 |     const clamped = Math.max(-1, Math.min(1, samples[i]));
  68 |     view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  69 |   }
  70 |   const bytes = new Uint8Array(buffer);
  71 |   let binary = "";
  72 |   const chunkSize = 0x8000;
  73 |   for (let i = 0; i < bytes.length; i += chunkSize) {
  74 |     binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  75 |   }
  76 |   return btoa(binary);
  77 | }
  78 | 
  79 | function base64Pcm16ToFloat32(base64: string): Float32Array {
  80 |   const binary = atob(base64);
  81 |   const byteLen = binary.length;
  82 |   const bytes = new Uint8Array(byteLen);
  83 |   for (let i = 0; i < byteLen; i++) {
  84 |     bytes[i] = binary.charCodeAt(i);
  85 |   }
  86 |   const view = new DataView(bytes.buffer);
  87 |   const sampleCount = Math.floor(byteLen / 2);
  88 |   const out = new Float32Array(sampleCount);
  89 |   for (let i = 0; i < sampleCount; i++) {
  90 |     out[i] = view.getInt16(i * 2, true) / 0x8000;
  91 |   }
  92 |   return out;
  93 | }
  94 | 
  95 | function computeRms(samples: Float32Array): number {
  96 |   if (samples.length === 0) return 0;
  97 |   let sum = 0;
  98 |   for (let i = 0; i < samples.length; i++) {
  99 |     sum += samples[i] * samples[i];
 100 |   }
 101 |   return Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
 102 | }
 103 | 
 104 | export class GeminiLiveClient {
 105 |   private ws: WebSocket | null = null;
 106 |   private inputCtx: AudioContext | null = null;
 107 |   private outputCtx: AudioContext | null = null;
 108 |   private micStream: MediaStream | null = null;
 109 |   private sourceNode: MediaStreamAudioSourceNode | null = null;
 110 |   private processorNode: ScriptProcessorNode | null = null;
 111 |   private activeSources: AudioBufferSourceNode[] = [];
 112 |   private nextStartTime = 0;
 113 |   private muted = false;
 114 |   private micActive = false;
 115 |   private micStarting = false;
 116 |   private pendingModelEnd: { reason: string; sawOutputAfterTool: boolean } | null = null;
 117 |   private pendingEndTimer: number | null = null;
 118 |   private endedNotified = false;
 119 |   private state: LiveClientState = "IDLE";
 120 |   private callbacks: LiveClientCallbacks;
 121 | 
 122 |   constructor(callbacks: LiveClientCallbacks) {
 123 |     this.callbacks = callbacks;
 124 |   }
 125 | 
 126 |   public getState(): LiveClientState {
 127 |     return this.state;
 128 |   }
 129 | 
 130 |   public isMuted(): boolean {
 131 |     return this.muted;
 132 |   }
 133 | 
 134 |   public isMicActive(): boolean {
 135 |     return this.micActive;
 136 |   }
 137 | 
 138 |   private setState(next: LiveClientState, message?: string) {
 139 |     this.state = next;
 140 |     this.callbacks.onStateChange(next, message);
 141 |   }
 142 | 
 143 |   public async connect(options: {
 144 |     runId: string | null;
 145 |     datasetId?: string | null;
 146 |     view?: string | null;
 147 |     section?: string | null;
 148 |     voice: string;
 149 |     enableMic?: boolean;
 150 |   }): Promise<void> {
 151 |     this.disconnect();
 152 |     this.endedNotified = false;
 153 |     this.pendingModelEnd = null;
 154 |     if (this.pendingEndTimer !== null) {
 155 |       window.clearTimeout(this.pendingEndTimer);
 156 |       this.pendingEndTimer = null;
 157 |     }
 158 |     this.setState("CONNECTING", "Connecting to server Gemini Live gateway...");
 159 | 
 160 |     const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
 161 |     const params = new URLSearchParams();
 162 |     if (options.runId) params.set("runId", options.runId);
 163 |     if (options.datasetId) params.set("datasetId", options.datasetId);
 164 |     if (options.view) params.set("view", options.view);
 165 |     if (options.section) params.set("section", options.section);
 166 |     if (options.voice) params.set("voice", options.voice);
 167 |     const wsUrl = `${protocol}//${window.location.host}/ws/gemini-live?${params.toString()}`;
 168 | 
 169 |     // Initialize dedicated 24 kHz output context inside user gesture handler.
 170 |     try {
 171 |       const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
 172 |       this.outputCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
 173 |       if (this.outputCtx.state === "suspended") {
 174 |         await this.outputCtx.resume();
 175 |       }
 176 |       this.nextStartTime = this.outputCtx.currentTime;
 177 |     } catch {
 178 |       this.outputCtx = null;
 179 |     }
 180 | 
 181 |     const ws = new WebSocket(wsUrl);
 182 |     this.ws = ws;
 183 | 
 184 |     ws.onmessage = (event) => {
 185 |       let msg: Record<string, unknown>;
 186 |       try {
 187 |         msg = JSON.parse(String(event.data)) as Record<string, unknown>;
 188 |       } catch {
 189 |         return;
 190 |       }
 191 |       const type = String(msg.type ?? "");
 192 |       switch (type) {
 193 |         case "status": {
 194 |           const next = String(msg.state ?? "CONNECTED") as LiveClientState;
 195 |           this.setState(next, typeof msg.message === "string" ? msg.message : undefined);
 196 |           if (next === "CONNECTED" && options.enableMic !== false) {
 197 |             void this.startMic();
 198 |           }
 199 |           break;
 200 |         }
 201 |         case "audio": {
 202 |           if (typeof msg.data === "string" && msg.data.length > 0) {
 203 |             if (this.pendingModelEnd) {
 204 |               this.pendingModelEnd.sawOutputAfterTool = true;
 205 |             }
 206 |             this.playOutputChunk(msg.data);
 207 |           }
 208 |           break;
 209 |         }
 210 |         case "transcript_in_interim": {
 211 |           if (typeof msg.text === "string") {
 212 |             this.callbacks.onInputTranscript(msg.text, true);
 213 |           }
 214 |           break;
 215 |         }
 216 |         case "transcript_in": {
 217 |           if (typeof msg.text === "string") {
 218 |             this.callbacks.onInputTranscript(msg.text, false);
 219 |           }
 220 |           break;
 221 |         }
 222 |         case "transcript_out": {
 223 |           if (typeof msg.text === "string") {
 224 |             if (this.pendingModelEnd) {
 225 |               this.pendingModelEnd.sawOutputAfterTool = true;
 226 |             }
 227 |             this.callbacks.onOutputTranscript(msg.text);
 228 |           }
 229 |           break;
 230 |         }
 231 |         case "tool_call": {
 232 |           this.callbacks.onToolCall({
 233 |             id: String(msg.id ?? ""),
 234 |             name: String(msg.name ?? "tool"),
 235 |             args: (msg.args ?? {}) as Record<string, unknown>,
 236 |           });
 237 |           break;
 238 |         }
 239 |         case "tool_result": {
 240 |           this.callbacks.onToolResult({
 241 |             id: String(msg.id ?? ""),
 242 |             name: String(msg.name ?? "tool"),
 243 |             status: String(msg.status ?? "ok"),
 244 |             message: String(msg.message ?? ""),
 245 |             suggestedView: typeof msg.suggestedView === "string" ? msg.suggestedView : undefined,
 246 |             suggestedSection: typeof msg.suggestedSection === "string" ? msg.suggestedSection : undefined,
 247 |             sectionTitle: typeof msg.sectionTitle === "string" ? msg.sectionTitle : undefined,
 248 |             headingMatch: typeof msg.headingMatch === "string" ? msg.headingMatch : undefined,
 249 |             controlActions: Array.isArray(msg.controlActions)
 250 |               ? (msg.controlActions as import("../core/alexControl").AlexControlAction[])
 251 |               : undefined,
 252 |             runId: typeof msg.runId === "string" ? msg.runId : undefined,
 253 |             evidenceRefs: Array.isArray(msg.evidenceRefs)
 254 |               ? (msg.evidenceRefs as string[])
 255 |               : undefined,
 256 |           });
 257 |           break;
 258 |         }
 259 |         case "session_ending": {
 260 |           const reason = typeof msg.reason === "string" ? msg.reason : "Model ended session";
 261 |           const message =
 262 |             typeof msg.message === "string"
 263 |               ? msg.message
 264 |               : "ALEX is closing the live session after its sign-off.";
 265 |           this.stopMic();
 266 |           this.pendingModelEnd = { reason, sawOutputAfterTool: false };
 267 |           this.setState("ENDING", message);
 268 |           this.callbacks.onSessionEnding?.({
 269 |             by: msg.by === "operator" ? "operator" : "model",
 270 |             reason,
 271 |             message,
 272 |           });
 273 |           if (this.pendingEndTimer !== null) window.clearTimeout(this.pendingEndTimer);
 274 |           this.pendingEndTimer = window.setTimeout(() => {
 275 |             this.finalizeModelEnd();
 276 |           }, 8500);
 277 |           break;
 278 |         }
 279 |         case "session_ended": {
 280 |           const by = msg.by === "model" ? "model" : "operator";
 281 |           const reason = typeof msg.reason === "string" ? msg.reason : "Live session ended";
 282 |           if (!this.endedNotified) {
 283 |             this.endedNotified = true;
 284 |             this.callbacks.onSessionEnded?.({ by, reason });
 285 |           }
 286 |           break;
 287 |         }
 288 |         case "interrupted": {
 289 |           this.flushOutput();
 290 |           this.callbacks.onInterrupted(typeof msg.message === "string" ? msg.message : undefined);
 291 |           break;
 292 |         }
 293 |         case "turn_complete": {
 294 |           this.callbacks.onOutputLevel(0);
 295 |           this.callbacks.onTurnComplete();
 296 |           if (this.pendingModelEnd && this.pendingModelEnd.sawOutputAfterTool) {
 297 |             this.scheduleDrainAndClose();
 298 |           }
 299 |           break;
 300 |         }
 301 |         case "error": {
 302 |           this.callbacks.onError(
 303 |             String(msg.code ?? "LIVE_ERROR"),
 304 |             String(msg.message ?? "Gemini Live error"),
 305 |             Boolean(msg.retryable),
 306 |           );
 307 |           break;
 308 |         }
 309 |         default:
 310 |           break;
 311 |       }
 312 |     };
 313 | 
 314 |     ws.onerror = () => {
 315 |       if (this.state !== "OFFLINE" && this.state !== "AWAITING_CREDENTIALS" && this.state !== "CLOSED") {
 316 |         this.callbacks.onError("WS_ERROR", "WebSocket transport error on /ws/gemini-live.", true);
 317 |       }
 318 |     };
 319 | 
 320 |     ws.onclose = () => {
 321 |       this.stopMic();
 322 |       this.flushOutput();
 323 |       if (
 324 |         this.state !== "OFFLINE" &&
 325 |         this.state !== "AWAITING_CREDENTIALS" &&
 326 |         this.state !== "ERROR" &&
 327 |         this.state !== "IDLE"
 328 |       ) {
 329 |         this.setState("CLOSED", "Live voice session closed.");
 330 |       }
 331 |       this.ws = null;
 332 |     };
 333 |   }
 334 | 
 335 |   public async startMic(): Promise<boolean> {
 336 |     if (this.micActive || this.micStarting) return this.micActive;
 337 |     this.micStarting = true;
 338 |     if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
 339 |       this.micStarting = false;
 340 |       this.callbacks.onError(
 341 |         "MIC_UNAVAILABLE",
 342 |         "Microphone API is unavailable in this browser context. You can still send 2-way text over the live Gemini session.",
 343 |         false,
 344 |       );
 345 |       return false;
 346 |     }
 347 | 
 348 |     try {
 349 |       const stream = await navigator.mediaDevices.getUserMedia({
 350 |         audio: {
 351 |           sampleRate: TARGET_INPUT_RATE,
 352 |           channelCount: 1,
 353 |           echoCancellation: true,
 354 |           noiseSuppression: true,
 355 |           autoGainControl: true,
 356 |         },
 357 |       });
 358 |       this.micStream = stream;
 359 | 
 360 |       const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
 361 |       const inputCtx = new AudioCtx({ sampleRate: TARGET_INPUT_RATE });
 362 |       this.inputCtx = inputCtx;
 363 | 
 364 |       const source = inputCtx.createMediaStreamSource(stream);
 365 |       this.sourceNode = source;
 366 | 
 367 |       // 2048 samples @ 16 kHz = 128 ms chunks (bounded latency, widely supported without external worklet file)
 368 |       const processor = inputCtx.createScriptProcessor(2048, 1, 1);
 369 |       this.processorNode = processor;
 370 | 
 371 |       processor.onaudioprocess = (ev) => {
 372 |         if (!this.ws || this.ws.readyState !== WebSocket.OPEN || this.muted) {
 373 |           this.callbacks.onMicLevel(0);
 374 |           return;
 375 |         }
 376 |         const raw = ev.inputBuffer.getChannelData(0);
 377 |         const level = computeRms(raw);
 378 |         this.callbacks.onMicLevel(level);
 379 |         const resampled = resampleFloat32(raw, inputCtx.sampleRate, TARGET_INPUT_RATE);
 380 |         const b64 = float32ToInt16Base64(resampled);
 381 |         this.ws.send(JSON.stringify({ type: "audio", data: b64 }));
 382 |       };
 383 | 
 384 |       // Route through a zero-gain sink so onaudioprocess fires without local mic feedback!
 385 |       const silentGain = inputCtx.createGain();
 386 |       silentGain.gain.value = 0;
 387 |       source.connect(processor);
 388 |       processor.connect(silentGain);
 389 |       silentGain.connect(inputCtx.destination);
 390 | 
 391 |       this.micActive = true;
 392 |       this.micStarting = false;
 393 |       return true;
 394 |     } catch (err) {
 395 |       this.micStarting = false;
 396 |       this.callbacks.onError(
 397 |         "MIC_DENIED",
 398 |         err instanceof Error
 399 |           ? `Microphone permission denied or unavailable: ${err.message}. Live text remains active.`
 400 |           : "Microphone permission denied. Live text remains active.",
 401 |         false,
 402 |       );
 403 |       return false;
 404 |     }
 405 |   }
 406 | 
 407 |   public stopMic() {
 408 |     this.micActive = false;
 409 |     this.micStarting = false;
 410 |     this.callbacks.onMicLevel(0);
 411 |     if (this.processorNode) {
 412 |       this.processorNode.onaudioprocess = null;
 413 |       this.processorNode.disconnect();
 414 |       this.processorNode = null;
 415 |     }
 416 |     if (this.sourceNode) {
 417 |       this.sourceNode.disconnect();
 418 |       this.sourceNode = null;
 419 |     }
 420 |     if (this.micStream) {
 421 |       for (const track of this.micStream.getTracks()) {
 422 |         track.stop();
 423 |       }
 424 |       this.micStream = null;
 425 |     }
 426 |     if (this.inputCtx) {
 427 |       void this.inputCtx.close().catch(() => {});
 428 |       this.inputCtx = null;
 429 |     }
 430 |   }
 431 | 
 432 |   public setMuted(muted: boolean) {
 433 |     this.muted = muted;
 434 |     if (muted) this.callbacks.onMicLevel(0);
 435 |   }
 436 | 
 437 |   public sendText(text: string): boolean {
 438 |     if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
 439 |     const trimmed = text.trim();
 440 |     if (!trimmed) return false;
 441 |     this.ws.send(JSON.stringify({ type: "text", text: trimmed }));
 442 |     return true;
 443 |   }
 444 | 
 445 |   public updateContext(
 446 |     runId: string | null,
 447 |     extra?: { datasetId?: string | null; view?: string | null; section?: string | null },
 448 |   ) {
 449 |     if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
 450 |     this.ws.send(JSON.stringify({ type: "context", runId, ...(extra ?? {}) }));
 451 |   }
 452 | 
 453 |   public interrupt() {
 454 |     this.flushOutput();
 455 |     if (this.ws && this.ws.readyState === WebSocket.OPEN) {
 456 |       this.ws.send(JSON.stringify({ type: "interrupt" }));
 457 |     }
 458 |   }
 459 | 
 460 |   private playOutputChunk(base64: string) {
 461 |     const ctx = this.outputCtx;
 462 |     if (!ctx) return;
 463 |     if (ctx.state === "suspended") {
 464 |       void ctx.resume().catch(() => {});
 465 |     }
 466 |     const samples = base64Pcm16ToFloat32(base64);
 467 |     if (samples.length === 0) return;
 468 | 
 469 |     this.callbacks.onOutputLevel(computeRms(samples));
 470 | 
 471 |     const buffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
 472 |     buffer.getChannelData(0).set(samples);
 473 | 
 474 |     const source = ctx.createBufferSource();
 475 |     source.buffer = buffer;
 476 |     source.connect(ctx.destination);
 477 | 
 478 |     const now = ctx.currentTime;
 479 |     if (this.nextStartTime < now) {
 480 |       this.nextStartTime = now + 0.02;
 481 |     }
 482 |     const startAt = this.nextStartTime;
 483 |     source.start(startAt);
 484 |     this.nextStartTime = startAt + buffer.duration;
 485 |     this.activeSources.push(source);
 486 | 
 487 |     source.onended = () => {
 488 |       this.activeSources = this.activeSources.filter((s) => s !== source);
 489 |       if (this.activeSources.length === 0) {
 490 |         this.callbacks.onOutputLevel(0);
 491 |       }
 492 |     };
 493 |   }
 494 | 
 495 |   public flushOutput() {
 496 |     for (const node of this.activeSources) {
 497 |       try {
 498 |         node.stop();
 499 |         node.disconnect();
 500 |       } catch {
 501 |         // already stopped
 502 |       }
 503 |     }
 504 |     this.activeSources = [];
 505 |     this.callbacks.onOutputLevel(0);
 506 |     if (this.outputCtx) {
 507 |       this.nextStartTime = this.outputCtx.currentTime;
 508 |     }
 509 |   }
 510 | 
 511 |   private scheduleDrainAndClose() {
 512 |     if (!this.pendingModelEnd) return;
 513 |     if (this.pendingEndTimer !== null) {
 514 |       window.clearTimeout(this.pendingEndTimer);
 515 |     }
 516 |     const remainingMs = this.outputCtx
 517 |       ? Math.max(0, (this.nextStartTime - this.outputCtx.currentTime) * 1000)
 518 |       : 0;
 519 |     this.pendingEndTimer = window.setTimeout(() => {
 520 |       this.finalizeModelEnd();
 521 |     }, Math.min(6000, Math.round(remainingMs + 280)));
 522 |   }
 523 | 
 524 |   private finalizeModelEnd() {
 525 |     const info = this.pendingModelEnd;
 526 |     this.pendingModelEnd = null;
 527 |     if (this.pendingEndTimer !== null) {
 528 |       window.clearTimeout(this.pendingEndTimer);
 529 |       this.pendingEndTimer = null;
 530 |     }
 531 |     const reason = info?.reason ?? "ALEX ended live session";
 532 |     if (!this.endedNotified) {
 533 |       this.endedNotified = true;
 534 |       this.callbacks.onSessionEnded?.({ by: "model", reason });
 535 |     }
 536 |     this.disconnect();
 537 |     this.setState("CLOSED", `Session ended by ALEX (${reason}).`);
 538 |   }
 539 | 
 540 |   public endSession(reason = "Operator ended live session") {
 541 |     if (this.pendingEndTimer !== null) {
 542 |       window.clearTimeout(this.pendingEndTimer);
 543 |       this.pendingEndTimer = null;
 544 |     }
 545 |     this.pendingModelEnd = null;
 546 |     this.stopMic();
 547 |     this.flushOutput();
 548 |     if (this.ws && this.ws.readyState === WebSocket.OPEN) {
 549 |       try {
 550 |         this.ws.send(JSON.stringify({ type: "end_session", reason }));
 551 |       } catch {
 552 |         // ignore
 553 |       }
 554 |     }
 555 |     if (!this.endedNotified) {
 556 |       this.endedNotified = true;
 557 |       this.callbacks.onSessionEnded?.({ by: "operator", reason });
 558 |     }
 559 |     this.disconnect();
 560 |     this.setState("CLOSED", `Session ended (${reason}). Active simulation runs continue unaffected.`);
 561 |   }
 562 | 
 563 |   public disconnect() {
 564 |     if (this.pendingEndTimer !== null) {
 565 |       window.clearTimeout(this.pendingEndTimer);
 566 |       this.pendingEndTimer = null;
 567 |     }
 568 |     this.pendingModelEnd = null;
 569 |     this.stopMic();
 570 |     this.flushOutput();
 571 |     if (this.ws) {
 572 |       try {
 573 |         if (this.ws.readyState === WebSocket.OPEN) {
 574 |           this.ws.send(JSON.stringify({ type: "close" }));
 575 |         }
 576 |         this.ws.close(1000, "Operator closed");
 577 |       } catch {
 578 |         // ignore
 579 |       }
 580 |       this.ws = null;
 581 |     }
 582 |     if (this.outputCtx) {
 583 |       void this.outputCtx.close().catch(() => {});
 584 |       this.outputCtx = null;
 585 |     }
 586 |     this.state = "IDLE";
 587 |   }
 588 | }
 589 | 
```
