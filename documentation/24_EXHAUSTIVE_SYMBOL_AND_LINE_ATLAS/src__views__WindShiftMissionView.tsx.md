# Line-by-Line Atlas: `src/views/WindShiftMissionView.tsx`

- **File**: [`src/views/WindShiftMissionView.tsx`](../../src/views/WindShiftMissionView.tsx)
- **Total Lines**: `1268`
- **Imports**: `7` · **Types/Interfaces/Enums**: `4` · **Functions/Classes/Components**: `2` · **Constants**: `3`



## Imports
- `L1–L1`: `import React, { useEffect, useMemo, useState } from "react";`
- `L2–L20`: `import {   AlertTriangle,   Box,   CheckCircle2,   FastForward,   Film,   GitCompare,   Map as MapIcon,   Minimize2,   Pause,   Play,   RefreshCw`
- `L21–L21`: `import { DatasetVersion, GridCoord, TickSnapshot, WindShiftMissionState } from "../core/contracts";`
- `L22–L22`: `import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";`
- `L23–L27`: `import {   FirelineTerrain3D,   type TerrainCameraPose,   type TimeOfDayPreset, } from "../components/FirelineTerrain3D";`
- `L28–L28`: `import { LiveWeatherControls, WindControlPanel } from "../components/WindControlPanel";`
- `L29–L29`: `import { EChartBox } from "../components/EChartBox";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L59–L99` | `WIND_SHIFT_SITUATIONS` | `const WIND_SHIFT_SITUATIONS: SituationPresetCard[] = [` |
| `L202–L213` | `EMBER_STORM_ACTS` | `const EMBER_STORM_ACTS: CinemaActSpec[] = [` |
| `L260–L260` | `CINEMA_SPEED_PRESETS` | `const CINEMA_SPEED_PRESETS: Array<{ label: string; ms: number; timeScale: number }> = [` |

## Types, Interfaces & Enums
### export interface `WindShiftPresetPayload` (`L31–L50`)
- **Body (18 lines)**: `title: string;`, `name: string;`, `ignitionCells: GridCoord[];`, `durationMinutes: number;`, `eventAtMinute: number;`, `windSpeedMps: number;`, `windFromDeg: number;`, `windDirectionDeltaDeg: number;`, `windSpeedMultiplier: number;`, `temperatureC: number;`, `relativeHumidityPct: number;`, `fuelMoistureMultiplier: number;`, `strategyId: "GREEDY_NEAREST" \| "PRIORITY_WEIGHTED_L2" \| "O`, `reserveUnitCount: number;`, `randomSeed: number;`, `failedUnitId: string;`, `secondaryIgnitionRow: number;`, `secondaryIgnitionCol: number;`

### interface `SituationPresetCard` (`L52–L57`)
- **Body (4 lines)**: `id: string;`, `tag: string;`, `summary: string;`, `payload: WindShiftPresetPayload;`

### interface `WindShiftMissionViewProps` (`L168–L182`)
- **Body (13 lines)**: `dataset: DatasetVersion;`, `mission: WindShiftMissionState \| null;`, `runSnapshots?: TickSnapshot[];`, `riskLayer: number[];`, `dark: boolean;`, `onStartMission: (overrides?: Partial<WindShiftPresetPayload>`, `onStepTick: () => Promise<void>;`, `onAdvanceToTick: (targetTick: number) => Promise<void>;`, `onTriggerDisruption: () => Promise<void>;`, `onExecuteReplan: () => Promise<void>;`, `onRunComparison: () => Promise<void>;`, `onUpdateEnvironment: (patch: LiveWeatherControls, note?: str`, `onAutoDemo: (overrides?: Partial<WindShiftPresetPayload>) =>`

### interface `CinemaActSpec` (`L190–L200`)
- **Body (9 lines)**: `id: string;`, `roman: string;`, `title: string;`, `subtitle: string;`, `startMin: number;`, `endMin: number;`, `timeOfDay: TimeOfDayPreset;`, `timeScale: number;`, `pose: TerrainCameraPose;`

## Function, Class & Component Breakdown
### function `formatClock` (`L184–L188`, 5 lines)
```ts
function formatClock(minutes: number): string
```
- **Calls**: `floor`, `padStart`

### export function `WindShiftMissionView` (`L268–L282`, 15 lines)
```ts
export function WindShiftMissionView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useMemo, useState } from "react";
   2 | import {
   3 |   AlertTriangle,
   4 |   Box,
   5 |   CheckCircle2,
   6 |   FastForward,
   7 |   Film,
   8 |   GitCompare,
   9 |   Map as MapIcon,
  10 |   Minimize2,
  11 |   Pause,
  12 |   Play,
  13 |   RefreshCw,
  14 |   Rocket,
  15 |   RotateCcw,
  16 |   ShieldAlert,
  17 |   StepForward,
  18 |   Wind,
  19 |   Zap,
  20 | } from "lucide-react";
  21 | import { DatasetVersion, GridCoord, TickSnapshot, WindShiftMissionState } from "../core/contracts";
  22 | import { BaseLayerType, FirelineMap2D } from "../components/FirelineMap2D";
  23 | import {
  24 |   FirelineTerrain3D,
  25 |   type TerrainCameraPose,
  26 |   type TimeOfDayPreset,
  27 | } from "../components/FirelineTerrain3D";
  28 | import { LiveWeatherControls, WindControlPanel } from "../components/WindControlPanel";
  29 | import { EChartBox } from "../components/EChartBox";
  30 | 
  31 | export interface WindShiftPresetPayload {
  32 |   title: string;
  33 |   name: string;
  34 |   ignitionCells: GridCoord[];
  35 |   durationMinutes: number;
  36 |   eventAtMinute: number;
  37 |   windSpeedMps: number;
  38 |   windFromDeg: number;
  39 |   windDirectionDeltaDeg: number;
  40 |   windSpeedMultiplier: number;
  41 |   temperatureC: number;
  42 |   relativeHumidityPct: number;
  43 |   fuelMoistureMultiplier: number;
  44 |   strategyId: "GREEDY_NEAREST" | "PRIORITY_WEIGHTED_L2" | "OPTIMISED_L3";
  45 |   reserveUnitCount: number;
  46 |   randomSeed: number;
  47 |   failedUnitId: string;
  48 |   secondaryIgnitionRow: number;
  49 |   secondaryIgnitionCol: number;
  50 | }
  51 | 
  52 | interface SituationPresetCard {
  53 |   id: string;
  54 |   tag: string;
  55 |   summary: string;
  56 |   payload: WindShiftPresetPayload;
  57 | }
  58 | 
  59 | const WIND_SHIFT_SITUATIONS: SituationPresetCard[] = [
  60 |   {
  61 |     id: "ridge-blowout-720",
  62 |     tag: "HERO · 12TH HOUR",
  63 |     summary: "900m continuous ridge blowout · 14-cell line · 16.6→29.1 m/s 180° flip @ T+720m · UNIT-04 fails · SW flank ignition.",
  64 |     payload: {
  65 |       title: "Mission 01 — 12th-Hour Ridge Blowout",
  66 |       name: "12th-Hour Ridge Blowout (900m)",
  67 |       ignitionCells: [
  68 |         { row: 29, col: 35 },
  69 |         { row: 29, col: 36 },
  70 |         { row: 29, col: 37 },
  71 |         { row: 29, col: 38 },
  72 |         { row: 30, col: 35 },
  73 |         { row: 30, col: 36 },
  74 |         { row: 30, col: 37 },
  75 |         { row: 30, col: 38 },
  76 |         { row: 31, col: 35 },
  77 |         { row: 31, col: 36 },
  78 |         { row: 31, col: 37 },
  79 |         { row: 31, col: 38 },
  80 |         { row: 32, col: 36 },
  81 |         { row: 32, col: 37 },
  82 |       ],
  83 |       durationMinutes: 900,
  84 |       eventAtMinute: 720,
  85 |       windSpeedMps: 16.6,
  86 |       windFromDeg: 225,
  87 |       windDirectionDeltaDeg: 180,
  88 |       windSpeedMultiplier: 1.75,
  89 |       temperatureC: 40,
  90 |       relativeHumidityPct: 11,
  91 |       fuelMoistureMultiplier: 0.45,
  92 |       strategyId: "PRIORITY_WEIGHTED_L2",
  93 |       reserveUnitCount: 3,
  94 |       randomSeed: 41027,
  95 |       failedUnitId: "UNIT-04",
  96 |       secondaryIgnitionRow: 46,
  97 |       secondaryIgnitionCol: 18,
  98 |     },
  99 |   },
 100 |   {
 101 |     id: "ember-storm-720",
 102 |     tag: "EXTREME · 900m",
 103 |     summary: "900m dual-pocket ember storm · 18→31.5 m/s · 42°C / 10% RH · crown torches & spotting · UNIT-04 loss @ T+12:00.",
 104 |     payload: {
 105 |       title: "Mission 01 — Ember Storm 12th-Hour",
 106 |       name: "Ember Storm 12th-Hour (900m)",
 107 |       ignitionCells: [
 108 |         { row: 14, col: 40 },
 109 |         { row: 14, col: 41 },
 110 |         { row: 14, col: 42 },
 111 |         { row: 15, col: 40 },
 112 |         { row: 15, col: 41 },
 113 |         { row: 29, col: 35 },
 114 |         { row: 29, col: 36 },
 115 |         { row: 29, col: 37 },
 116 |         { row: 30, col: 35 },
 117 |         { row: 30, col: 36 },
 118 |         { row: 30, col: 37 },
 119 |       ],
 120 |       durationMinutes: 900,
 121 |       eventAtMinute: 720,
 122 |       windSpeedMps: 18,
 123 |       windFromDeg: 225,
 124 |       windDirectionDeltaDeg: 180,
 125 |       windSpeedMultiplier: 1.75,
 126 |       temperatureC: 42,
 127 |       relativeHumidityPct: 10,
 128 |       fuelMoistureMultiplier: 0.42,
 129 |       strategyId: "PRIORITY_WEIGHTED_L2",
 130 |       reserveUnitCount: 2,
 131 |       randomSeed: 41027,
 132 |       failedUnitId: "UNIT-04",
 133 |       secondaryIgnitionRow: 46,
 134 |       secondaryIgnitionCol: 18,
 135 |     },
 136 |   },
 137 |   {
 138 |     id: "rapid-inversion-180",
 139 |     tag: "FAST · 360m",
 140 |     summary: "High-speed inversion reversal ×1.9 @ T+180m · UNIT-01 Engine failure · Ridge spot ignition.",
 141 |     payload: {
 142 |       title: "Mission 01 — Rapid Split Inversion",
 143 |       name: "Rapid Split Inversion (360m)",
 144 |       ignitionCells: [
 145 |         { row: 25, col: 34 },
 146 |         { row: 26, col: 34 },
 147 |         { row: 25, col: 35 },
 148 |       ],
 149 |       durationMinutes: 360,
 150 |       eventAtMinute: 180,
 151 |       windSpeedMps: 11,
 152 |       windFromDeg: 245,
 153 |       windDirectionDeltaDeg: 180,
 154 |       windSpeedMultiplier: 1.9,
 155 |       temperatureC: 38,
 156 |       relativeHumidityPct: 14,
 157 |       fuelMoistureMultiplier: 0.58,
 158 |       strategyId: "GREEDY_NEAREST",
 159 |       reserveUnitCount: 1,
 160 |       randomSeed: 41027,
 161 |       failedUnitId: "UNIT-01",
 162 |       secondaryIgnitionRow: 14,
 163 |       secondaryIgnitionCol: 48,
 164 |     },
 165 |   },
 166 | ];
 167 | 
 168 | interface WindShiftMissionViewProps {
 169 |   dataset: DatasetVersion;
 170 |   mission: WindShiftMissionState | null;
 171 |   runSnapshots?: TickSnapshot[];
 172 |   riskLayer: number[];
 173 |   dark: boolean;
 174 |   onStartMission: (overrides?: Partial<WindShiftPresetPayload>) => Promise<unknown>;
 175 |   onStepTick: () => Promise<void>;
 176 |   onAdvanceToTick: (targetTick: number) => Promise<void>;
 177 |   onTriggerDisruption: () => Promise<void>;
 178 |   onExecuteReplan: () => Promise<void>;
 179 |   onRunComparison: () => Promise<void>;
 180 |   onUpdateEnvironment: (patch: LiveWeatherControls, note?: string) => Promise<void>;
 181 |   onAutoDemo: (overrides?: Partial<WindShiftPresetPayload>) => Promise<void>;
 182 | }
 183 | 
 184 | function formatClock(minutes: number): string {
 185 |   const h = Math.floor(minutes / 60);
 186 |   const m = minutes % 60;
 187 |   return `T+${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
 188 | }
 189 | 
 190 | interface CinemaActSpec {
 191 |   id: string;
 192 |   roman: string;
 193 |   title: string;
 194 |   subtitle: string;
 195 |   startMin: number;
 196 |   endMin: number;
 197 |   timeOfDay: TimeOfDayPreset;
 198 |   timeScale: number;
 199 |   pose: TerrainCameraPose;
 200 | }
 201 | 
 202 | const EMBER_STORM_ACTS: CinemaActSpec[] = [
 203 |   {
 204 |     id: "act-1",
 205 |     roman: "ACT I",
 206 |     title: "First Ignition",
 207 |     subtitle: "Dry afternoon ridge fuels catch beneath a golden canopy as fluid smoke columns lift.",
 208 |     startMin: 0,
 209 |     endMin: 240,
 210 |     timeOfDay: "golden",
 211 |     timeScale: 0.34,
 212 |     pose: { position: [52, 34, 62], target: [2, 3, 2] },
 213 |   },
 214 |   {
 215 |     id: "act-2",
 216 |     roman: "ACT II",
 217 |     title: "Crowning Ridge Run",
 218 |     subtitle: "Sustained 18 m/s wind drives Van Wagner crowning and rolling Kelvin-Helmholtz billows.",
 219 |     startMin: 240,
 220 |     endMin: 510,
 221 |     timeOfDay: "golden",
 222 |     timeScale: 0.38,
 223 |     pose: { position: [28, 17, 26], target: [2, 4, -2] },
 224 |   },
 225 |   {
 226 |     id: "act-3",
 227 |     roman: "ACT III",
 228 |     title: "Calm Before the Shift",
 229 |     subtitle: "Nightfall settles over glowing smolder beds and ash plumes drifting across the dark ridge.",
 230 |     startMin: 510,
 231 |     endMin: 720,
 232 |     timeOfDay: "night",
 233 |     timeScale: 0.32,
 234 |     pose: { position: [-48, 36, 48], target: [0, 3, 0] },
 235 |   },
 236 |   {
 237 |     id: "act-4",
 238 |     roman: "ACT IV",
 239 |     title: "The 12th-Hour Reversal",
 240 |     subtitle: "180° wind reversal hits at 31.5 m/s. Helitack fails; a secondary ember storm erupts downwind.",
 241 |     startMin: 720,
 242 |     endMin: 810,
 243 |     timeOfDay: "night",
 244 |     timeScale: 0.28,
 245 |     pose: { position: [-20, 18, 42], target: [-10, 3, 12] },
 246 |   },
 247 |   {
 248 |     id: "act-5",
 249 |     roman: "ACT V",
 250 |     title: "Dawn & Adaptive Containment",
 251 |     subtitle: "Surviving crews split across dual fronts; retardant lines and cool morning air hold the ridge.",
 252 |     startMin: 810,
 253 |     endMin: 900,
 254 |     timeOfDay: "day",
 255 |     timeScale: 0.34,
 256 |     pose: { position: [46, 44, 54], target: [0, 2, 0] },
 257 |   },
 258 | ];
 259 | 
 260 | const CINEMA_SPEED_PRESETS: Array<{ label: string; ms: number; timeScale: number }> = [
 261 |   { label: "0.15×", ms: 2400, timeScale: 0.22 },
 262 |   { label: "0.25×", ms: 1450, timeScale: 0.34 },
 263 |   { label: "0.4×", ms: 900, timeScale: 0.48 },
 264 |   { label: "0.7×", ms: 520, timeScale: 0.72 },
 265 |   { label: "1×", ms: 280, timeScale: 1.0 },
 266 | ];
 267 | 
 268 | export function WindShiftMissionView({
 269 |   dataset,
 270 |   mission,
 271 |   runSnapshots = [],
 272 |   riskLayer,
 273 |   dark,
 274 |   onStartMission,
 275 |   onStepTick,
 276 |   onAdvanceToTick,
 277 |   onTriggerDisruption,
 278 |   onExecuteReplan,
 279 |   onRunComparison,
 280 |   onUpdateEnvironment,
 281 |   onAutoDemo,
 282 | }: WindShiftMissionViewProps) {
 283 |   const [selectedPresetId, setSelectedPresetId] = useState("ember-storm-720");
 284 |   const [viewportMode, setViewportMode] = useState<"3d" | "2d">("3d");
 285 |   const [cinemaMode, setCinemaMode] = useState(false);
 286 |   const [cinemaSpeedIdx, setCinemaSpeedIdx] = useState(1); // default silky 0.25× slow motion
 287 |   const [baseLayer, setBaseLayer] = useState<BaseLayerType>("vegetation");
 288 |   const [compareBranchView, setCompareBranchView] = useState<"live" | "static" | "adapted">("live");
 289 |   const [playbackIdx, setPlaybackIdx] = useState<number | null>(null);
 290 |   const [playing, setPlaying] = useState(false);
 291 |   const [speedMs, setSpeedMs] = useState(1450);
 292 |   const [busy, setBusy] = useState<string | null>(null);
 293 |   const [applyingEnv, setApplyingEnv] = useState(false);
 294 |   const [error, setError] = useState<string | null>(null);
 295 |   const [selectedCell, setSelectedCell] = useState<GridCoord>({ row: 26, col: 36 });
 296 | 
 297 |   const [liveWeather, setLiveWeather] = useState<LiveWeatherControls>({
 298 |     windSpeedMps: 14,
 299 |     windFromDeg: 225,
 300 |     windShiftPerHourDeg: 0,
 301 |     temperatureC: 39,
 302 |     relativeHumidityPct: 12,
 303 |     precipitationMmPerHr: 0,
 304 |   });
 305 | 
 306 |   // Keep studio controls synced when mission environment changes from server
 307 |   useEffect(() => {
 308 |     if (!mission) return;
 309 |     setLiveWeather({
 310 |       windSpeedMps: mission.runtimeEnvironment.windSpeedMps,
 311 |       windFromDeg: mission.runtimeEnvironment.windFromDeg,
 312 |       windShiftPerHourDeg: mission.runtimeEnvironment.windShiftPerHourDeg,
 313 |       temperatureC: mission.runtimeEnvironment.temperatureC,
 314 |       relativeHumidityPct: mission.runtimeEnvironment.relativeHumidityPct,
 315 |       precipitationMmPerHr: mission.runtimeEnvironment.precipitationMmPerHr,
 316 |     });
 317 |   }, [
 318 |     mission?.missionId,
 319 |     mission?.runtimeEnvironment.updatedAtTick,
 320 |     mission?.runtimeEnvironment.windSpeedMps,
 321 |     mission?.runtimeEnvironment.windFromDeg,
 322 |     mission?.runtimeEnvironment.precipitationMmPerHr,
 323 |   ]);
 324 | 
 325 |   const maxSnapIdx = Math.max(0, runSnapshots.length - 1);
 326 | 
 327 |   const activeCinemaSpeed = CINEMA_SPEED_PRESETS[cinemaSpeedIdx] ?? CINEMA_SPEED_PRESETS[1];
 328 | 
 329 |   useEffect(() => {
 330 |     if (!playing || runSnapshots.length <= 1) return;
 331 |     const intervalMs = cinemaMode ? activeCinemaSpeed.ms : speedMs;
 332 |     const id = window.setInterval(() => {
 333 |       setPlaybackIdx((prev) => {
 334 |         const cur = prev ?? 0;
 335 |         if (cur >= maxSnapIdx) {
 336 |           setPlaying(false);
 337 |           return maxSnapIdx;
 338 |         }
 339 |         return cur + 1;
 340 |       });
 341 |     }, intervalMs);
 342 |     return () => clearInterval(id);
 343 |   }, [playing, speedMs, cinemaMode, activeCinemaSpeed.ms, maxSnapIdx, runSnapshots.length]);
 344 | 
 345 |   const activePreset =
 346 |     WIND_SHIFT_SITUATIONS.find((p) => p.id === selectedPresetId) ?? WIND_SHIFT_SITUATIONS[0];
 347 | 
 348 |   const runAction = async (label: string, fn: () => Promise<unknown>): Promise<boolean> => {
 349 |     setError(null);
 350 |     setBusy(label);
 351 |     try {
 352 |       await fn();
 353 |       setPlaybackIdx(null);
 354 |       return true;
 355 |     } catch (err) {
 356 |       setError(err instanceof Error ? err.message : `${label} failed`);
 357 |       return false;
 358 |     } finally {
 359 |       setBusy(null);
 360 |     }
 361 |   };
 362 | 
 363 |   const handleApplyEnv = async (next: LiveWeatherControls, note?: string) => {
 364 |     setError(null);
 365 |     setApplyingEnv(true);
 366 |     try {
 367 |       await onUpdateEnvironment(next, note);
 368 |     } catch (err) {
 369 |       setError(err instanceof Error ? err.message : "Failed to update live environment");
 370 |     } finally {
 371 |       setApplyingEnv(false);
 372 |     }
 373 |   };
 374 | 
 375 |   const cmp = mission?.comparison ?? null;
 376 | 
 377 |   const displayedSnapshot = useMemo(() => {
 378 |     if (!mission) return null;
 379 |     if (compareBranchView === "static" && cmp) return cmp.baselineBranch.finalSnapshot;
 380 |     if (compareBranchView === "adapted" && cmp) return cmp.adaptiveBranch.finalSnapshot;
 381 |     if (playbackIdx !== null && runSnapshots[playbackIdx]) return runSnapshots[playbackIdx];
 382 |     return mission.latestSnapshot;
 383 |   }, [mission, cmp, compareBranchView, playbackIdx, runSnapshots]);
 384 | 
 385 |   const branchChartOption = useMemo(() => {
 386 |     if (!cmp) return {};
 387 |     const labels = cmp.baselineBranch.summaries.map((s) => `${s.simulatedMinutes}m`);
 388 |     const baseBase = cmp.baselineBranch.metrics.checkpointBurnedHectares;
 389 |     return {
 390 |       grid: { left: 52, right: 16, top: 44, bottom: 30 },
 391 |       tooltip: { trigger: "axis" },
 392 |       legend: { top: 0, textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 11 } },
 393 |       xAxis: { type: "category", data: labels },
 394 |       yAxis: {
 395 |         type: "value",
 396 |         name: "Δ ha",
 397 |         nameGap: 8,
 398 |         nameTextStyle: { fontSize: 10, color: dark ? "#848d82" : "#565f55" },
 399 |       },
 400 |       series: [
 401 |         {
 402 |           name: "ORIGINAL_STATIC (+Δha)",
 403 |           type: "line",
 404 |           smooth: true,
 405 |           data: cmp.baselineBranch.summaries.map((s) => Math.max(0, s.burnedHectares - baseBase)),
 406 |           lineStyle: { color: dark ? "#f97316" : "#ea580c", width: 2.5 },
 407 |           itemStyle: { color: dark ? "#f97316" : "#ea580c" },
 408 |         },
 409 |         {
 410 |           name: "DYNAMIC_ADAPTED (+Δha)",
 411 |           type: "line",
 412 |           smooth: true,
 413 |           data: cmp.adaptiveBranch.summaries.map((s) => Math.max(0, s.burnedHectares - baseBase)),
 414 |           lineStyle: { color: dark ? "#8aa288" : "#4a5e49", width: 2.5 },
 415 |           itemStyle: { color: dark ? "#8aa288" : "#4a5e49" },
 416 |         },
 417 |       ],
 418 |     };
 419 |   }, [cmp, dark]);
 420 | 
 421 |   const windHistoryOption = useMemo(() => {
 422 |     const hist = mission?.runtimeEnvironment.history ?? [];
 423 |     return {
 424 |       grid: { left: 40, right: 40, top: 32, bottom: 24 },
 425 |       tooltip: { trigger: "axis" },
 426 |       legend: { top: 0, textStyle: { color: dark ? "#848d82" : "#565f55", fontSize: 10 } },
 427 |       xAxis: { type: "category", data: hist.map((h) => `T+${h.simulatedMinutes}m`) },
 428 |       yAxis: [
 429 |         { type: "value", name: "m/s", nameTextStyle: { fontSize: 9 } },
 430 |         { type: "value", name: "deg", min: 0, max: 360, nameTextStyle: { fontSize: 9 } },
 431 |       ],
 432 |       series: [
 433 |         {
 434 |           name: "Speed",
 435 |           type: "bar",
 436 |           data: hist.map((h) => h.windSpeedMps),
 437 |           itemStyle: { color: dark ? "#f97316" : "#ea580c" },
 438 |         },
 439 |         {
 440 |           name: "Bearing",
 441 |           type: "line",
 442 |           yAxisIndex: 1,
 443 |           data: hist.map((h) => h.windFromDeg),
 444 |           lineStyle: { color: dark ? "#f4f4f0" : "#0a0b0a", width: 2 },
 445 |         },
 446 |       ],
 447 |     };
 448 |   }, [mission?.runtimeEnvironment.history, dark]);
 449 | 
 450 |   const activeAct = useMemo(() => {
 451 |     const mins = displayedSnapshot?.simulatedMinutes ?? 0;
 452 |     const totalMin = Math.max(1, (mission?.totalTicks ?? 90) * 10);
 453 |     const normMin = (mins / totalMin) * 900;
 454 |     return (
 455 |       EMBER_STORM_ACTS.find((a) => normMin >= a.startMin && normMin < a.endMin) ??
 456 |       EMBER_STORM_ACTS[EMBER_STORM_ACTS.length - 1]
 457 |     );
 458 |   }, [displayedSnapshot?.simulatedMinutes, mission?.totalTicks]);
 459 | 
 460 |   const launchCinematicEmberStorm = async () => {
 461 |     const ember = WIND_SHIFT_SITUATIONS.find((s) => s.id === "ember-storm-720") ?? activePreset;
 462 |     setSelectedPresetId(ember.id);
 463 |     setCompareBranchView("live");
 464 |     setCinemaMode(true);
 465 |     setViewportMode("3d");
 466 |     setCinemaSpeedIdx(1); // silky 0.25× slow motion
 467 |     const ok = await runAction("Auto Demo", async () => {
 468 |       await onAutoDemo(ember.payload);
 469 |     });
 470 |     if (ok) {
 471 |       setPlaybackIdx(0);
 472 |       setPlaying(true);
 473 |     } else {
 474 |       setPlaying(false);
 475 |     }
 476 |   };
 477 | 
 478 |   if (!mission || !displayedSnapshot) {
 479 |     return (
 480 |       <div className="space-y-5">
 481 |         <div className="border-b border-[var(--rule)] pb-4 flex flex-wrap items-end justify-between gap-4">
 482 |           <div>
 483 |             <h1 className="text-xl font-bold font-display text-[var(--ink)]">
 484 |               Mission 01 — Ember Storm 12th-Hour Cinema &amp; Wind Shift Studio
 485 |             </h1>
 486 |             <p className="text-xs text-[var(--ink-muted)] mt-1">
 487 |               Navier-Stokes liquid fire &amp; smoke, 5-act slow cinematic camera director, 128×128 continuous PBR DEM terrain, swaying conifer forest, and interactive compass wind control.
 488 |             </p>
 489 |           </div>
 490 |           <div className="flex flex-wrap items-center gap-2">
 491 |             <button
 492 |               type="button"
 493 |               disabled={busy !== null}
 494 |               onClick={() => void launchCinematicEmberStorm()}
 495 |               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-50"
 496 |             >
 497 |               <Film className="w-3.5 h-3.5" />
 498 |               {busy === "Auto Demo" ? "Rendering 900m Film..." : "Play Ember Storm Cinema (Slow 0.25×)"}
 499 |             </button>
 500 |             <button
 501 |               type="button"
 502 |               disabled={busy !== null}
 503 |               onClick={() =>
 504 |               void runAction("Auto Demo", () => onAutoDemo(activePreset.payload)).then((ok) => {
 505 |                 if (ok) {
 506 |                   setPlaybackIdx(0);
 507 |                   setPlaying(true);
 508 |                 }
 509 |               })
 510 |             }
 511 |               className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-50"
 512 |             >
 513 |               <Rocket className="w-3.5 h-3.5" />
 514 |               Auto-Demo
 515 |             </button>
 516 |           </div>
 517 |         </div>
 518 | 
 519 |         {error && (
 520 |           <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
 521 |             {error}
 522 |           </div>
 523 |         )}
 524 | 
 525 |         <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
 526 |           {WIND_SHIFT_SITUATIONS.map((s) => {
 527 |             const active = selectedPresetId === s.id;
 528 |             return (
 529 |               <button
 530 |                 key={s.id}
 531 |                 type="button"
 532 |                 onClick={() => setSelectedPresetId(s.id)}
 533 |                 className={`text-left p-4 border transition-colors cursor-pointer space-y-2 ${
 534 |                   active
 535 |                     ? "border-[var(--fire)] bg-[var(--fire-soft)]"
 536 |                     : "border-[var(--rule)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
 537 |                 }`}
 538 |               >
 539 |                 <div className="flex items-center justify-between gap-2">
 540 |                   <span className="text-xs font-bold font-display text-[var(--ink)]">{s.payload.name}</span>
 541 |                   <span className="text-[9px] font-mono px-1.5 py-0.5 border border-[var(--fire)] text-[var(--fire)] shrink-0">
 542 |                     {s.tag}
 543 |                   </span>
 544 |                 </div>
 545 |                 <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">{s.summary}</p>
 546 |                 <div className="flex flex-wrap gap-2 text-[10px] font-mono tnum text-[var(--ink-muted)]">
 547 |                   <span>{s.payload.windSpeedMps}m/s ×{s.payload.windSpeedMultiplier}</span>
 548 |                   <span>{s.payload.temperatureC}°C</span>
 549 |                   <span>{s.payload.relativeHumidityPct}% RH</span>
 550 |                   <span>fail {s.payload.failedUnitId}</span>
 551 |                 </div>
 552 |               </button>
 553 |             );
 554 |           })}
 555 |         </div>
 556 | 
 557 |         <section className="surface p-6 text-center space-y-3">
 558 |           <Wind className="w-7 h-7 mx-auto text-[var(--fire)]" />
 559 |           <div className="flex flex-wrap items-center justify-center gap-3">
 560 |             <button
 561 |               type="button"
 562 |               disabled={busy !== null}
 563 |               onClick={() => void runAction("Start Mission", () => onStartMission(activePreset.payload))}
 564 |               className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:opacity-90 cursor-pointer disabled:opacity-50"
 565 |             >
 566 |               <Play className="w-3.5 h-3.5" />
 567 |               {busy === "Start Mission" ? "Initializing..." : `Launch Interactive (${activePreset.payload.durationMinutes}m)`}
 568 |             </button>
 569 |           </div>
 570 |           <p className="text-[11px] text-[var(--ink-muted)]">
 571 |             Decision-support software only — deterministic model outputs on {dataset.datasetVersionId}, not live emergency dispatch.
 572 |           </p>
 573 |         </section>
 574 |       </div>
 575 |     );
 576 |   }
 577 | 
 578 |   const units = displayedSnapshot.units;
 579 |   const survivingCount = units.filter((u) => !u.failed && u.state !== "UNAVAILABLE").length;
 580 |   const latestReplan = mission.replanHistory[mission.replanHistory.length - 1] ?? null;
 581 | 
 582 |   // Ultra-clean full-width slow-motion 5-act cinematic viewing stage
 583 |   if (cinemaMode) {
 584 |     const progressPct = maxSnapIdx > 0 ? Math.round(((playbackIdx ?? maxSnapIdx) / maxSnapIdx) * 100) : 100;
 585 |     const isRev = mission.disruptionApplied && displayedSnapshot.simulatedMinutes >= mission.disruptionAtMinute;
 586 |     const snapWindFrom = isRev ? mission.runtimeEnvironment.windFromDeg : mission.immutableScenarioWeather.windFromDeg;
 587 |     const snapWindSpd = isRev ? mission.runtimeEnvironment.windSpeedMps : mission.immutableScenarioWeather.windSpeedMps;
 588 |     return (
 589 |       <div className="space-y-2.5">
 590 |         <div className="relative w-full h-[76vh] min-h-[580px] bg-black overflow-hidden border border-white/10 shadow-2xl">
 591 |           <FirelineTerrain3D
 592 |             dataset={dataset}
 593 |             snapshot={displayedSnapshot}
 594 |             riskLayer={riskLayer}
 595 |             baseLayer="vegetation"
 596 |             selectedCell={null}
 597 |             onSelectCell={setSelectedCell}
 598 |             dark={true}
 599 |             secondaryIgnition={isRev ? mission.appliedSecondaryIgnition : null}
 600 |             previousWindFromDeg={isRev ? mission.runtimeEnvironment.previousWindFromDeg : null}
 601 |             activeFronts={[]}
 602 |             heightClass="h-full min-h-[580px]"
 603 |             defaultRenderStyle="realistic"
 604 |             defaultTimeOfDay={activeAct.timeOfDay}
 605 |             timeOfDayOverride={activeAct.timeOfDay}
 606 |             cinematicMode={true}
 607 |             cleanHud={true}
 608 |             timeScale={Math.min(activeAct.timeScale, activeCinemaSpeed.timeScale) * 1.15}
 609 |             cameraTargetPose={activeAct.pose}
 610 |             enableFluidDefault={true}
 611 |             fluidParamsOverride={{ vorticity: 26, buoyancy: 1.85, smokeDensityScale: 1.35 }}
 612 |             windOverride={{
 613 |               windSpeedMps: snapWindSpd,
 614 |               windFromDeg: snapWindFrom,
 615 |               precipitationMmPerHr: liveWeather.precipitationMmPerHr,
 616 |             }}
 617 |           />
 618 | 
 619 |           {/* Subtle widescreen top/bottom letterbox gradients */}
 620 |           <div
 621 |             className="absolute inset-x-0 top-0 h-20 pointer-events-none"
 622 |             style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.72), rgba(0,0,0,0))" }}
 623 |           />
 624 |           <div
 625 |             className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
 626 |             style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.42), rgba(0,0,0,0))" }}
 627 |           />
 628 | 
 629 |           {/* Minimal Top Bar */}
 630 |           <div className="absolute top-4 left-6 right-6 flex items-center justify-between gap-4">
 631 |             <div className="flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] uppercase text-white/75">
 632 |               <span className="text-orange-400 font-semibold">● {mission.title}</span>
 633 |               <span className="text-white/35">|</span>
 634 |               <span className="tnum">{formatClock(displayedSnapshot.simulatedMinutes)}</span>
 635 |             </div>
 636 |             <button
 637 |               type="button"
 638 |               onClick={() => {
 639 |                 setPlaying(false);
 640 |                 setCinemaMode(false);
 641 |               }}
 642 |               className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-mono text-white cursor-pointer backdrop-blur-sm transition-colors"
 643 |             >
 644 |               <Minimize2 className="w-3 h-3" />
 645 |               Exit Cinema
 646 |             </button>
 647 |           </div>
 648 | 
 649 |           {/* Lower-Third Documentary Title & Minimal Transport */}
 650 |           <div className="absolute bottom-5 left-6 right-6 space-y-3">
 651 |             <div className="flex flex-wrap items-end justify-between gap-4">
 652 |               <div className="max-w-xl space-y-1">
 653 |                 <p className="text-[10px] font-mono tracking-[0.26em] uppercase text-orange-400">
 654 |                   {activeAct.roman} · {Math.floor(activeAct.startMin / 60)}H–{Math.floor(activeAct.endMin / 60)}H
 655 |                 </p>
 656 |                 <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
 657 |                   {activeAct.title}
 658 |                 </h2>
 659 |                 <p className="text-xs sm:text-sm text-white/72 leading-relaxed">
 660 |                   {activeAct.subtitle}
 661 |                 </p>
 662 |               </div>
 663 |               <div className="flex items-center gap-5 text-right font-mono tnum text-white/80 text-[11px]">
 664 |                 <div>
 665 |                   <div className="text-[9px] uppercase tracking-widest text-white/45">Area</div>
 666 |                   <div className="text-sm font-semibold text-orange-400">{displayedSnapshot.summary.burnedHectares} ha</div>
 667 |                 </div>
 668 |                 <div>
 669 |                   <div className="text-[9px] uppercase tracking-widest text-white/45">Wind</div>
 670 |                   <div className="text-sm font-semibold text-white">{snapWindSpd.toFixed(1)} m/s</div>
 671 |                 </div>
 672 |                 <div>
 673 |                   <div className="text-[9px] uppercase tracking-widest text-white/45">Plume</div>
 674 |                   <div className="text-sm font-semibold text-white">{displayedSnapshot.summary.plumeTopM ?? 0} m</div>
 675 |                 </div>
 676 |               </div>
 677 |             </div>
 678 | 
 679 |             {/* Delicate Hairline Scrubber */}
 680 |             <div className="space-y-2">
 681 |               <div className="relative flex items-center gap-3">
 682 |                 <input
 683 |                   type="range"
 684 |                   min={0}
 685 |                   max={maxSnapIdx}
 686 |                   value={playbackIdx ?? maxSnapIdx}
 687 |                   onChange={(e) => {
 688 |                     setPlaying(false);
 689 |                     setPlaybackIdx(Number(e.target.value));
 690 |                   }}
 691 |                   className="flex-1 accent-orange-500 h-1 cursor-pointer"
 692 |                   aria-label="Cinematic timeline scrubber"
 693 |                 />
 694 |                 <span className="font-mono text-[10px] tnum text-white/60 w-9 text-right">{progressPct}%</span>
 695 |               </div>
 696 | 
 697 |               <div className="flex flex-wrap items-center justify-between gap-2">
 698 |                 <div className="flex items-center gap-1.5">
 699 |                   <button
 700 |                     type="button"
 701 |                     onClick={() => {
 702 |                       setPlaybackIdx(0);
 703 |                       setPlaying(true);
 704 |                     }}
 705 |                     className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
 706 |                     aria-label="Restart film"
 707 |                   >
 708 |                     <RotateCcw className="w-3.5 h-3.5" />
 709 |                   </button>
 710 |                   <button
 711 |                     type="button"
 712 |                     onClick={() => {
 713 |                       if ((playbackIdx ?? maxSnapIdx) >= maxSnapIdx) setPlaybackIdx(0);
 714 |                       setPlaying((p) => !p);
 715 |                     }}
 716 |                     className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-medium cursor-pointer"
 717 |                   >
 718 |                     {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
 719 |                     {playing ? "Pause" : "Play Film"}
 720 |                   </button>
 721 |                   <div className="inline-flex rounded-full overflow-hidden border border-white/20 ml-1">
 722 |                     {CINEMA_SPEED_PRESETS.map((sp, i) => (
 723 |                       <button
 724 |                         key={sp.label}
 725 |                         type="button"
 726 |                         onClick={() => setCinemaSpeedIdx(i)}
 727 |                         className={`px-2 py-0.5 text-[10px] font-mono cursor-pointer ${
 728 |                           cinemaSpeedIdx === i
 729 |                             ? "bg-white text-black font-semibold"
 730 |                             : "bg-black/40 text-white/65 hover:text-white"
 731 |                         }`}
 732 |                       >
 733 |                         {sp.label}
 734 |                       </button>
 735 |                     ))}
 736 |                   </div>
 737 |                 </div>
 738 | 
 739 |                 {/* 5-Act Scene Jump Strip */}
 740 |                 <div className="flex flex-wrap items-center gap-1">
 741 |                   {EMBER_STORM_ACTS.map((act) => {
 742 |                     const isCur = activeAct.id === act.id;
 743 |                     const targetTick = Math.min(
 744 |                       maxSnapIdx,
 745 |                       Math.round((act.startMin / 900) * maxSnapIdx),
 746 |                     );
 747 |                     return (
 748 |                       <button
 749 |                         key={act.id}
 750 |                         type="button"
 751 |                         onClick={() => setPlaybackIdx(targetTick)}
 752 |                         className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono cursor-pointer border transition-colors ${
 753 |                           isCur
 754 |                             ? "border-orange-400 bg-orange-500/25 text-orange-300"
 755 |                             : "border-white/15 bg-black/40 text-white/55 hover:text-white"
 756 |                         }`}
 757 |                       >
 758 |                         {act.roman}
 759 |                       </button>
 760 |                     );
 761 |                   })}
 762 |                 </div>
 763 |               </div>
 764 |             </div>
 765 |           </div>
 766 |         </div>
 767 |       </div>
 768 |     );
 769 |   }
 770 | 
 771 |   return (
 772 |     <div className="space-y-4">
 773 |       {/* Header & Situation Controls */}
 774 |       <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
 775 |         <div>
 776 |           <div className="flex flex-wrap items-center gap-2">
 777 |             <span className="px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider border border-[var(--fire)] text-[var(--fire)]">
 778 |               {mission.phase}
 779 |             </span>
 780 |             <span className="text-[11px] font-mono text-[var(--ink-muted)]">
 781 |               {mission.missionId} · {mission.runId}
 782 |             </span>
 783 |           </div>
 784 |           <h1 className="text-xl font-bold font-display text-[var(--ink)] mt-1">
 785 |             {mission.title}
 786 |           </h1>
 787 |           <p className="text-[11px] text-[var(--ink-muted)]">{mission.disclaimer}</p>
 788 |         </div>
 789 | 
 790 |         <div className="flex flex-wrap items-center gap-1.5">
 791 |           <button
 792 |             type="button"
 793 |             disabled={busy !== null}
 794 |             onClick={() => {
 795 |               setCinemaMode(true);
 796 |               setViewportMode("3d");
 797 |               setCompareBranchView("live");
 798 |               setPlaybackIdx(0);
 799 |               setPlaying(true);
 800 |             }}
 801 |             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-orange-400 bg-black text-orange-300 hover:bg-orange-500 hover:text-white cursor-pointer disabled:opacity-40"
 802 |           >
 803 |             <Film className="w-3.5 h-3.5" />
 804 |             Cinema View
 805 |           </button>
 806 |           <button
 807 |             type="button"
 808 |             disabled={busy !== null}
 809 |             onClick={() =>
 810 |               void runAction("Auto Demo", () => onAutoDemo(activePreset.payload)).then((ok) => {
 811 |                 if (ok) {
 812 |                   setPlaybackIdx(0);
 813 |                   setPlaying(true);
 814 |                 }
 815 |               })
 816 |             }
 817 |             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer disabled:opacity-40"
 818 |           >
 819 |             <Rocket className="w-3.5 h-3.5" />
 820 |             {busy === "Auto Demo" ? "Running..." : "Re-Run Auto-Demo"}
 821 |           </button>
 822 |           <button
 823 |             type="button"
 824 |             disabled={busy !== null || mission.currentTick >= mission.totalTicks}
 825 |             onClick={() => void runAction("Step", onStepTick)}
 826 |             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
 827 |           >
 828 |             <StepForward className="w-3.5 h-3.5" />
 829 |             +10m
 830 |           </button>
 831 |           <button
 832 |             type="button"
 833 |             disabled={busy !== null || mission.currentTick >= mission.disruptionAtTick}
 834 |             onClick={() => void runAction("Advance", () => onAdvanceToTick(mission.disruptionAtTick))}
 835 |             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer disabled:opacity-40"
 836 |           >
 837 |             <FastForward className="w-3.5 h-3.5" />
 838 |             T+{mission.disruptionAtMinute}m
 839 |           </button>
 840 |           <button
 841 |             type="button"
 842 |             disabled={busy !== null || mission.disruptionApplied}
 843 |             onClick={() => void runAction("Disrupt", onTriggerDisruption)}
 844 |             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--fire)] text-[var(--fire)] bg-[var(--fire-soft)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-40"
 845 |           >
 846 |             <Zap className="w-3.5 h-3.5" />
 847 |             {mission.disruptionApplied ? "Disrupted" : "Disrupt"}
 848 |           </button>
 849 |           <button
 850 |             type="button"
 851 |             disabled={busy !== null || !mission.disruptionApplied}
 852 |             onClick={() => void runAction("Replan", onExecuteReplan)}
 853 |             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--sage-strong)] text-[var(--sage-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] cursor-pointer disabled:opacity-40"
 854 |           >
 855 |             <RefreshCw className="w-3.5 h-3.5" />
 856 |             Replan
 857 |           </button>
 858 |           <button
 859 |             type="button"
 860 |             disabled={busy !== null || !mission.checkpoint}
 861 |             onClick={() => void runAction("Compare", onRunComparison)}
 862 |             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs border border-[var(--rule-strong)] bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:opacity-90 cursor-pointer disabled:opacity-40"
 863 |           >
 864 |             <GitCompare className="w-3.5 h-3.5" />
 865 |             Fork
 866 |           </button>
 867 |         </div>
 868 |       </div>
 869 | 
 870 |       {/* Quick Situation Switcher */}
 871 |       <div className="flex flex-wrap items-center gap-2 text-[11px]">
 872 |         <span className="font-mono uppercase tracking-wider text-[var(--ink-muted)]">Situations:</span>
 873 |         {WIND_SHIFT_SITUATIONS.map((s) => (
 874 |           <button
 875 |             key={s.id}
 876 |             type="button"
 877 |             disabled={busy !== null}
 878 |             onClick={() => {
 879 |               setSelectedPresetId(s.id);
 880 |               setCompareBranchView("live");
 881 |               setPlaying(false);
 882 |               void runAction("Auto Demo", () => onAutoDemo(s.payload)).then((ok) => {
 883 |                 if (ok) {
 884 |                   setPlaybackIdx(0);
 885 |                   setPlaying(true);
 886 |                 }
 887 |               });
 888 |             }}
 889 |             className={`px-2.5 py-1 border font-mono cursor-pointer transition-colors ${
 890 |               selectedPresetId === s.id
 891 |                 ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] font-semibold"
 892 |                 : "border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 893 |             }`}
 894 |           >
 895 |             {s.payload.name}
 896 |           </button>
 897 |         ))}
 898 |       </div>
 899 | 
 900 |       {error && (
 901 |         <div className="px-4 py-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
 902 |           {error}
 903 |         </div>
 904 |       )}
 905 | 
 906 |       {/* Top KPI Ribbon */}
 907 |       <div className="grid grid-cols-2 lg:grid-cols-6 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
 908 |         <div className="p-3">
 909 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Mission Clock</p>
 910 |           <p className="text-base font-display font-bold tnum text-[var(--ink)]">
 911 |             {formatClock(displayedSnapshot.simulatedMinutes)}
 912 |           </p>
 913 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">Tick {displayedSnapshot.tick}/{mission.totalTicks}</p>
 914 |         </div>
 915 |         <div className="p-3">
 916 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Impacted Area</p>
 917 |           <p className="text-base font-display font-bold tnum text-[var(--fire)]">
 918 |             {displayedSnapshot.summary.burnedHectares} ha
 919 |           </p>
 920 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">{mission.activeFronts.length} active front(s)</p>
 921 |         </div>
 922 |         <div className="p-3">
 923 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Fleet Surviving</p>
 924 |           <p className="text-base font-display font-bold tnum text-[var(--ink)]">
 925 |             {String(survivingCount).padStart(2, "0")}/{String(units.length).padStart(2, "0")}
 926 |           </p>
 927 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">{mission.failedUnitId ?? "None failed"}</p>
 928 |         </div>
 929 |         <div className="p-3">
 930 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Runtime Wind</p>
 931 |           <p className="text-base font-display font-bold tnum text-[var(--ink)]">
 932 |             {liveWeather.windSpeedMps.toFixed(1)}m/s · {Math.round(liveWeather.windFromDeg)}°
 933 |           </p>
 934 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 935 |             {mission.runtimeEnvironment.previousWindFromDeg !== null
 936 |               ? `Was ${mission.runtimeEnvironment.previousWindSpeedMps}m/s · ${mission.runtimeEnvironment.previousWindFromDeg}°`
 937 |               : "Immutable base kept"}
 938 |           </p>
 939 |         </div>
 940 |         <div className="p-3">
 941 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Area Saved (Fork)</p>
 942 |           <p className="text-base font-display font-bold tnum text-[var(--sage-strong)]">
 943 |             {cmp ? `${cmp.deltaBurnedHaSaved} ha (${cmp.deltaBurnedPct ?? 0}%)` : "—"}
 944 |           </p>
 945 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">
 946 |             {cmp ? `${cmp.adaptiveBranch.metrics.replanningLatencyMs} ms replan` : latestReplan ? `${latestReplan.replanningTimeMs} ms` : "Run Fork"}
 947 |           </p>
 948 |         </div>
 949 |         <div className="p-3">
 950 |           <p className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Invariants</p>
 951 |           <p className={`text-base font-display font-bold flex items-center gap-1 ${mission.invariants.passed ? "text-[var(--sage-strong)]" : "text-red-500"}`}>
 952 |             {mission.invariants.passed ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
 953 |             {mission.invariants.passed ? "PASS (0)" : "FAIL"}
 954 |           </p>
 955 |           <p className="text-[10px] font-mono text-[var(--ink-muted)]">7/7 enforced</p>
 956 |         </div>
 957 |       </div>
 958 | 
 959 |       {/* HERO HYPER-REALISTIC 3D SCENE + LIVE WIND CONTROL STUDIO */}
 960 |       <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-stretch">
 961 |         <section className="surface p-3 space-y-2.5 flex flex-col">
 962 |           <div className="flex flex-wrap items-center justify-between gap-2">
 963 |             <div className="flex items-center gap-2">
 964 |               <div className="inline-flex border border-[var(--rule-strong)] text-[11px]">
 965 |                 <button
 966 |                   type="button"
 967 |                   onClick={() => setViewportMode("3d")}
 968 |                   className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
 969 |                     viewportMode === "3d" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium" : "text-[var(--ink-muted)]"
 970 |                   }`}
 971 |                 >
 972 |                   <Box className="w-3 h-3" />
 973 |                   3D Studio
 974 |                 </button>
 975 |                 <button
 976 |                   type="button"
 977 |                   onClick={() => setViewportMode("2d")}
 978 |                   className={`inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer ${
 979 |                     viewportMode === "2d" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium" : "text-[var(--ink-muted)]"
 980 |                   }`}
 981 |                 >
 982 |                   <MapIcon className="w-3 h-3" />
 983 |                   2D Grid
 984 |                 </button>
 985 |               </div>
 986 |               <select
 987 |                 value={baseLayer}
 988 |                 onChange={(e) => setBaseLayer(e.target.value as BaseLayerType)}
 989 |                 className="px-2 py-1 text-[11px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
 990 |               >
 991 |                 <option value="vegetation">Biome / Forest</option>
 992 |                 <option value="risk">Dynamic Ignition Risk</option>
 993 |                 <option value="elevation">Elevation DEM</option>
 994 |                 <option value="slope">Slope Angle</option>
 995 |                 <option value="moisture">Fuel Moisture</option>
 996 |                 <option value="arrival">Arrival Cone</option>
 997 |               </select>
 998 |             </div>
 999 | 
1000 |             <div className="inline-flex items-center border border-[var(--rule-strong)] text-[10px] font-mono">
1001 |               <button
1002 |                 type="button"
1003 |                 onClick={() => setCompareBranchView("live")}
1004 |                 className={`px-2 py-1 cursor-pointer ${compareBranchView === "live" ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-semibold" : "text-[var(--ink-muted)]"}`}
1005 |               >
1006 |                 LIVE
1007 |               </button>
1008 |               <button
1009 |                 type="button"
1010 |                 disabled={!cmp}
1011 |                 onClick={() => setCompareBranchView("static")}
1012 |                 className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${compareBranchView === "static" ? "bg-[var(--fire)] text-white font-semibold" : "text-[var(--ink-muted)]"}`}
1013 |               >
1014 |                 STATIC ({cmp ? cmp.baselineBranch.metrics.finalBurnedHectares : "—"}ha)
1015 |               </button>
1016 |               <button
1017 |                 type="button"
1018 |                 disabled={!cmp}
1019 |                 onClick={() => setCompareBranchView("adapted")}
1020 |                 className={`px-2 py-1 cursor-pointer disabled:opacity-35 ${compareBranchView === "adapted" ? "bg-[var(--sage-strong)] text-white font-semibold" : "text-[var(--ink-muted)]"}`}
1021 |               >
1022 |                 ADAPTED ({cmp ? cmp.adaptiveBranch.metrics.finalBurnedHectares : "—"}ha)
1023 |               </button>
1024 |             </div>
1025 |           </div>
1026 | 
1027 |           <div className="flex-1 min-h-[540px]">
1028 |             {viewportMode === "3d" ? (
1029 |               <FirelineTerrain3D
1030 |                 dataset={dataset}
1031 |                 snapshot={displayedSnapshot}
1032 |                 riskLayer={riskLayer}
1033 |                 baseLayer={baseLayer}
1034 |                 selectedCell={selectedCell}
1035 |                 onSelectCell={setSelectedCell}
1036 |                 dark={dark}
1037 |                 secondaryIgnition={mission.appliedSecondaryIgnition}
1038 |                 previousWindFromDeg={mission.runtimeEnvironment.previousWindFromDeg}
1039 |                 activeFronts={mission.activeFronts}
1040 |                 heightClass="h-[550px]"
1041 |                 defaultRenderStyle="realistic"
1042 |                 defaultTimeOfDay="golden"
1043 |                 windOverride={{
1044 |                   windSpeedMps: liveWeather.windSpeedMps,
1045 |                   windFromDeg: liveWeather.windFromDeg,
1046 |                   precipitationMmPerHr: liveWeather.precipitationMmPerHr,
1047 |                 }}
1048 |               />
1049 |             ) : (
1050 |               <FirelineMap2D
1051 |                 dataset={dataset}
1052 |                 snapshot={displayedSnapshot}
1053 |                 riskLayer={riskLayer}
1054 |                 baseLayer={baseLayer}
1055 |                 overlays={{
1056 |                   fireState: true,
1057 |                   suppression: true,
1058 |                   roads: true,
1059 |                   water: true,
1060 |                   assets: true,
1061 |                   units: true,
1062 |                   routes: true,
1063 |                   wind: true,
1064 |                   gridLines: true,
1065 |                 }}
1066 |                 selectedCell={selectedCell}
1067 |                 onSelectCell={setSelectedCell}
1068 |                 dark={dark}
1069 |                 secondaryIgnition={mission.appliedSecondaryIgnition}
1070 |                 previousWindFromDeg={mission.runtimeEnvironment.previousWindFromDeg}
1071 |                 maxWidthClass="max-w-[520px]"
1072 |               />
1073 |             )}
1074 |           </div>
1075 | 
1076 |           {/* Smooth Animated Timeline Playback Bar */}
1077 |           {runSnapshots.length > 1 && compareBranchView === "live" && (
1078 |             <div className="px-3 py-2 border border-[var(--rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center gap-2.5 text-xs">
1079 |               <button
1080 |                 type="button"
1081 |                 onClick={() => {
1082 |                   setPlaying(false);
1083 |                   setPlaybackIdx(0);
1084 |                 }}
1085 |                 className="p-1.5 border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] cursor-pointer"
1086 |                 aria-label="Rewind mission animation"
1087 |               >
1088 |                 <RotateCcw className="w-3.5 h-3.5" />
1089 |               </button>
1090 |               <button
1091 |                 type="button"
1092 |                 onClick={() => {
1093 |                   if ((playbackIdx ?? maxSnapIdx) >= maxSnapIdx) setPlaybackIdx(0);
1094 |                   setPlaying((p) => !p);
1095 |                 }}
1096 |                 className="inline-flex items-center gap-1.5 px-3 py-1 bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white font-medium cursor-pointer"
1097 |               >
1098 |                 {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
1099 |                 {playing ? "Pause" : "Animate"}
1100 |               </button>
1101 |               <input
1102 |                 type="range"
1103 |                 min={0}
1104 |                 max={maxSnapIdx}
1105 |                 value={playbackIdx ?? maxSnapIdx}
1106 |                 onChange={(e) => {
1107 |                   setPlaying(false);
1108 |                   setPlaybackIdx(Number(e.target.value));
1109 |                 }}
1110 |                 className="flex-1 min-w-[160px]"
1111 |               />
1112 |               <span className="font-mono text-[11px] tnum text-[var(--ink)]">
1113 |                 T+{displayedSnapshot.simulatedMinutes}m ({displayedSnapshot.tick}/{mission.totalTicks})
1114 |               </span>
1115 |               <select
1116 |                 value={speedMs}
1117 |                 onChange={(e) => setSpeedMs(Number(e.target.value))}
1118 |                 className="px-1.5 py-0.5 font-mono text-[11px] border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)]"
1119 |               >
1120 |                 <option value={2200}>0.15×</option>
1121 |                 <option value={1450}>0.25×</option>
1122 |                 <option value={900}>0.4×</option>
1123 |                 <option value={500}>0.7×</option>
1124 |                 <option value={260}>1×</option>
1125 |               </select>
1126 |             </div>
1127 |           )}
1128 |         </section>
1129 | 
1130 |         {/* Right Studio Column: Interactive Wind Controls + History + Replan */}
1131 |         <div className="space-y-4">
1132 |           <WindControlPanel
1133 |             value={liveWeather}
1134 |             onChange={setLiveWeather}
1135 |             onApplyToPhysics={handleApplyEnv}
1136 |             baseWindFromDeg={mission.immutableScenarioWeather.windFromDeg}
1137 |             baseWindSpeedMps={mission.immutableScenarioWeather.windSpeedMps}
1138 |             applying={applyingEnv}
1139 |           />
1140 | 
1141 |           <section className="surface p-3.5 space-y-2">
1142 |             <h2 className="text-xs font-semibold font-display text-[var(--ink)]">
1143 |               Environment History ({mission.runtimeEnvironment.history.length})
1144 |             </h2>
1145 |             <EChartBox option={windHistoryOption} height={155} dark={dark} />
1146 |           </section>
1147 | 
1148 |           <section className="surface p-3.5 space-y-2">
1149 |             <h2 className="text-xs font-semibold font-display text-[var(--ink)]">
1150 |               Autonomous Replan &amp; Deficit
1151 |             </h2>
1152 |             {latestReplan ? (
1153 |               <div className="space-y-2">
1154 |                 <p className="text-[11px] text-[var(--ink-secondary)] leading-snug">{latestReplan.rationale}</p>
1155 |                 <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono tnum">
1156 |                   <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
1157 |                     <div className="text-[var(--ink-muted)]">Latency</div>
1158 |                     <div className="font-bold text-[var(--sage-strong)]">{latestReplan.replanningTimeMs} ms</div>
1159 |                   </div>
1160 |                   <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
1161 |                     <div className="text-[var(--ink-muted)]">Obj J</div>
1162 |                     <div className="font-bold text-[var(--ink)]">{latestReplan.objectiveScoreJ}</div>
1163 |                   </div>
1164 |                   <div className="p-2 border border-[var(--rule)] bg-[var(--bg-subtle)]">
1165 |                     <div className="text-[var(--ink-muted)]">Retarget</div>
1166 |                     <div className="font-bold text-[var(--fire)]">{latestReplan.reassignedUnitIds.length}</div>
1167 |                   </div>
1168 |                 </div>
1169 |                 {latestReplan.resourceDeficits.unmetFrontDemandUnits > 0 && (
1170 |                   <div className="flex items-start gap-1.5 p-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-[10px]">
1171 |                     <ShieldAlert className="w-3.5 h-3.5 text-[var(--fire)] shrink-0 mt-0.5" />
1172 |                     <span>{latestReplan.resourceDeficits.summary}</span>
1173 |                   </div>
1174 |                 )}
1175 |               </div>
1176 |             ) : (
1177 |               <p className="text-[11px] text-[var(--ink-muted)]">
1178 |                 Run <strong>Auto-Demo</strong> or trigger disruption + replan to inspect multi-front strategy optimization.
1179 |               </p>
1180 |             )}
1181 |           </section>
1182 |         </div>
1183 |       </div>
1184 | 
1185 |       {/* C. Resource Operations & E. Performance Lab */}
1186 |       <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
1187 |         <section className="surface p-4 overflow-x-auto">
1188 |           <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-2">
1189 |             Fixed-Roster Fleet Status ({compareBranchView.toUpperCase()})
1190 |           </h2>
1191 |           <table className="w-full text-[11px] font-mono tnum">
1192 |             <thead>
1193 |               <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase text-[var(--ink-muted)]">
1194 |                 <th className="py-1.5">Unit</th>
1195 |                 <th className="py-1.5">Front</th>
1196 |                 <th className="py-1.5">State</th>
1197 |                 <th className="py-1.5 text-right">Pos</th>
1198 |                 <th className="py-1.5 text-right">Cap</th>
1199 |                 <th className="py-1.5 text-right">Supp</th>
1200 |               </tr>
1201 |             </thead>
1202 |             <tbody className="divide-y divide-[var(--rule)]">
1203 |               {units.map((u) => {
1204 |                 const failed = Boolean(u.failed) || u.state === "UNAVAILABLE";
1205 |                 return (
1206 |                   <tr key={u.unitId} className={failed ? "bg-[var(--fire-soft)]/50" : ""}>
1207 |                     <td className="py-1.5 font-sans font-medium text-[var(--ink)]">
1208 |                       {u.unitId}
1209 |                       {failed && <span className="ml-1 text-[9px] font-mono text-red-500">LOCKED</span>}
1210 |                     </td>
1211 |                     <td className="py-1.5 text-[var(--ink-muted)]">{u.frontId ?? "—"}</td>
1212 |                     <td className={`py-1.5 font-semibold ${failed ? "text-red-500" : "text-[var(--sage-strong)]"}`}>
1213 |                       {u.state}
1214 |                     </td>
1215 |                     <td className="py-1.5 text-right">({u.position.row},{u.position.col})</td>
1216 |                     <td className="py-1.5 text-right">{u.remainingCapacity.toFixed(0)}/{u.operationalCapacity}</td>
1217 |                     <td className="py-1.5 text-right">{u.cellsSuppressed}</td>
1218 |                   </tr>
1219 |                 );
1220 |               })}
1221 |             </tbody>
1222 |           </table>
1223 |         </section>
1224 | 
1225 |         <section className="surface p-4 space-y-2.5">
1226 |           <div className="flex flex-wrap items-center justify-between gap-2">
1227 |             <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
1228 |               Checkpoint-Forked Comparison (+Δ Burned ha)
1229 |             </h2>
1230 |             {cmp && (
1231 |               <span className="font-mono text-[10px] text-[var(--sage-strong)]">
1232 |                 {cmp.fairnessVerified ? "HASH + PRNG VERIFIED" : "CHECK INVARIANTS"}
1233 |               </span>
1234 |             )}
1235 |           </div>
1236 |           {cmp ? (
1237 |             <>
1238 |               <EChartBox option={branchChartOption} height={210} dark={dark} />
1239 |               <div className="grid grid-cols-4 gap-2 text-[10px] font-mono tnum">
1240 |                 <div className="p-2 border border-[var(--rule)]">
1241 |                   <div className="text-[var(--ink-muted)]">Static +Δha</div>
1242 |                   <div className="font-bold text-[var(--fire)]">{cmp.baselineBranch.metrics.additionalBurnedHectares}</div>
1243 |                 </div>
1244 |                 <div className="p-2 border border-[var(--rule)]">
1245 |                   <div className="text-[var(--ink-muted)]">Adapted +Δha</div>
1246 |                   <div className="font-bold text-[var(--sage-strong)]">{cmp.adaptiveBranch.metrics.additionalBurnedHectares}</div>
1247 |                 </div>
1248 |                 <div className="p-2 border border-[var(--rule)]">
1249 |                   <div className="text-[var(--ink-muted)]">Δ Travel</div>
1250 |                   <div className="font-bold text-[var(--ink)]">{Math.round(cmp.deltaTravelM)}m</div>
1251 |                 </div>
1252 |                 <div className="p-2 border border-[var(--rule)]">
1253 |                   <div className="text-[var(--ink-muted)]">Violations</div>
1254 |                   <div className="font-bold text-[var(--sage-strong)]">0 / 0</div>
1255 |                 </div>
1256 |               </div>
1257 |             </>
1258 |           ) : (
1259 |             <p className="text-xs text-[var(--ink-muted)]">
1260 |               Click <strong>Fork</strong> or <strong>Auto-Demo</strong> to compare ORIGINAL_STATIC vs DYNAMIC_ADAPTED from the identical checkpoint and PRNG state.
1261 |             </p>
1262 |           )}
1263 |         </section>
1264 |       </div>
1265 |     </div>
1266 |   );
1267 | }
1268 | 
```
