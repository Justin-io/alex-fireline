# 16 — ALEX Analyst, Live Voice Gateway & Control Stack

| File | LOC | Atlas | Layer |
|---|---:|---|---|
| [`server/providers.ts`](../server/providers.ts) | 944 | [`server__providers.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__providers.ts.md) | Multi-provider LLM ranking, budget gate, analyst reports, command routing |
| [`server/liveGateway.ts`](../server/liveGateway.ts) | 1,627 | [`server__liveGateway.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__liveGateway.ts.md) | Bidirectional Gemini Live WebSocket proxy (`/ws/gemini-live`) + live tool execution |
| [`server/systemContext.ts`](../server/systemContext.ts) | 503 | [`server__systemContext.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/server__systemContext.ts.md) | Live non-secret platform context aggregator for LLMs |
| [`src/core/proactiveIntel.ts`](../src/core/proactiveIntel.ts) | 533 | [`src__core__proactiveIntel.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__proactiveIntel.ts.md) | 8-trigger autonomous tactical alerting engine |
| [`src/core/alexControl.ts`](../src/core/alexControl.ts) | 446 | [`src__core__alexControl.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__alexControl.ts.md) | Zod-validated UI/map/CFD/mission command parser |
| [`src/core/systemGuide.ts`](../src/core/systemGuide.ts) | 589 | [`src__core__systemGuide.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__core__systemGuide.ts.md) | Canonical 14-view navigation & tour-stop registry |
| [`src/lib/geminiLiveClient.ts`](../src/lib/geminiLiveClient.ts) | 588 | [`src__lib__geminiLiveClient.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__lib__geminiLiveClient.ts.md) | Browser PCM16 audio resampling, VAD RMS, WS reconnect client |

## 1. Architecture Flow

```mermaid
flowchart LR
  MIC["Browser Mic / Text"] --> GLC["geminiLiveClient.ts (PCM16)"]
  GLC <-->|"/ws/gemini-live"| LGW["server/liveGateway.ts"]
  LGW -->|"executeLiveTool()"| STORE["FirelineStore & Simulation"]
  LGW --> SYS["systemContext.ts (Secret-free)"]
  UI["AlexPanel.tsx"] -->|"POST /v1/alex/command"| PROV["server/providers.ts"]
  PROV --> CTRL["alexControl.ts (Zod Actions)"]
  CTRL --> APP["App.tsx / Views / 3D Map / CFD"]
  SYS --> GUIDE["systemGuide.ts (14 Views)"]
```

## 2. Backend Intelligence Modules

### 2.1 `server/providers.ts` (944 LOC)
- `L25:getGeminiClient`, `L39:isKeyConfigured` — zero-leak env inspection.
- `L47:getProviderDescriptors`, `L213:rankProvidersForCapability` — orders available providers by capability and offline fallback.
- `L266:checkBudgetGate` — guards external token spend.
- `L287:generateFirelineAnalystReport` — grounded incident briefing using live run/dataset state.
- `L471:summarizeViewLive` — live per-view briefing summary.
- `L511:processAlexCommand` — translates user speech/text into structured `AlexControlAction[]` commands.

### 2.2 `server/liveGateway.ts` (1,627 LOC)
- `L37:readConfiguredGeminiKey`, `L46:getLiveGeminiClient`, `L330:getLiveGatewayStatus`.
- `L360:buildSystemInstruction` — injects [`systemGuide.ts`](../src/core/systemGuide.ts) + secret-free context.
- `L399:executeLiveTool` — server-side tool dispatcher bridging Gemini Live function calls to simulation steps, replanning, weather overrides, CFD brushes, dataset inspection, and navigation.
- `L1144:sendJson`, `L1150:attachGeminiLiveGateway` — attaches `ws` server onto Node HTTP server at `/ws/gemini-live`.

### 2.3 `server/systemContext.ts` (503 LOC)
- `L195:buildFullSystemContext` — aggregates store runs, missions, datasets, ML status, providers, and proactive triggers while explicitly omitting API keys/tokens (verified by `systemGuide.test.ts L71`).
- `L469:formatSystemContextForLlm` — semantically compressed prompt serialization.

## 3. Core Reasoning & Voice Modules

### 3.1 `src/core/proactiveIntel.ts` (533 LOC)
- `L123:angularDiffDeg` — wrap-safe circular angle difference (`0°/360°`).
- `L128:severityRank`, `L135:computeWeatherShiftOutlook`.
- `L188:evaluateProactiveIntelligence` — evaluates **8 autonomous triggers** under configurable thresholds (including wrap-around wind shifts and `WIND_SHIFT` mission guardrails that never fabricate extra engines beyond fixed unit pool).

### 3.2 `src/core/alexControl.ts` (446 LOC)
- Strict Zod schemas (`L7..33`): `AlexViewModeSchema`, `AlexBrushModeSchema`, `AlexRenderStyleSchema`, `AlexTimeOfDaySchema`, `AlexCameraPresetSchema`, `AlexBaseLayerSchema`, `AlexOverlayKeySchema`, `AlexControlActionSchema`.
- `L117:parseGridCoordPair`, `L137:parseAlexControlCommands` — deterministic command parser covering Live Lab, liquid fluid CFD, brushes, weather, camera presets, layers, and mission actions.

### 3.3 `src/core/systemGuide.ts` (589 LOC)
- Single source of truth for all **14 views**: `overview, map, earth, scenarios, tactical, optimisation, datasets, predictions, runs, comparisons, agents, adaption, providers, admin`.
- `L522:getViewSpec`, `L527:getSectionSpec`, `L542:resolveNavigationTarget` — alias/keyword section jump resolver.

### 3.4 `src/lib/geminiLiveClient.ts` (588 LOC)
- `L47:resampleFloat32`, `L63:float32ToInt16Base64`, `L79:base64Pcm16ToFloat32`, `L95:computeRms`.
- `L104:GeminiLiveClient` — manages WebSocket lifecycle, mic capture, bidirectional PCM16 streaming, barge-in interruption, and tool-call acknowledgments.
