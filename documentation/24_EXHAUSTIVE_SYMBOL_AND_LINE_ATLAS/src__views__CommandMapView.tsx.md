# Line-by-Line Atlas: `src/views/CommandMapView.tsx`

- **File**: [`src/views/CommandMapView.tsx`](../../src/views/CommandMapView.tsx)
- **Total Lines**: `1148`
- **Imports**: `13` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `2`



## Imports
- `L1–L1`: `import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";`
- `L2–L19`: `import {   Box,   CloudRain,   Droplets,   Flame,   FlaskConical,   Globe,   Layers,   Map as MapIcon,   MousePointer2,   Pause,   Play,   Rotate`
- `L20–L26`: `import {   DatasetVersion,   FUEL_MODELS,   GridCoord,   SimulationRun,   TickSnapshot, } from "../core/contracts";`
- `L27–L34`: `import {   FIRE_STATE_TO_CODE,   SimulationStateInternal,   buildSnapshot,   computeDynamicRiskLayer,   initSimulationState,   stepSimulationTick`
- `L35–L35`: `import { CROWN_STATE } from "../core/firePhysicsAdvanced";`
- `L36–L39`: `import {   DEFAULT_FLUID_PARAMS,   type FluidParams, } from "../core/fluidSolver";`
- `L40–L40`: `import type { AlexControlAction } from "../core/alexControl";`
- `L41–L41`: `import { cellIndex, clamp, inBounds } from "../core/rng";`
- `L42–L42`: `import { BaseLayerType, FirelineMap2D, OverlayFlags } from "../components/FirelineMap2D";`
- `L43–L47`: `import {   FirelineTerrain3D,   type TerrainInteractionMode,   type TerrainRemoteDirective, } from "../components/FirelineTerrain3D";`
- `L48–L48`: `import { RealGeoMap } from "../components/RealGeoMap";`
- `L49–L49`: `import { ToggleSwitch } from "../components/ToggleSwitch";`
- `L50–L50`: `import { api, CellDetailPayload } from "../lib/api";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L64–L64` | `STATE_LABELS` | `const STATE_LABELS = ["UNBURNED", "IGNITED", "BURNING", "BURNED", "NON_BURNABLE"];` |
| `L65–L65` | `CROWN_LABELS` | `const CROWN_LABELS = ["NONE", "SURFACE", "TORCHING", "ACTIVE CROWN"];` |

## Types, Interfaces & Enums
### interface `CommandMapViewProps` (`L52–L62`)
- **Body (9 lines)**: `dataset: DatasetVersion;`, `activeRun: SimulationRun;`, `riskLayer: number[];`, `dark: boolean;`, `offlineMode?: boolean;`, `onIngestRealLocation?: (lat: number, lng: number) => Promise`, `secondaryIgnition?: GridCoord \| null;`, `previousWindFromDeg?: number \| null;`, `alexControlBatch?: { seq: number; actions: AlexControlAction`

## Function, Class & Component Breakdown
### export function `CommandMapView` (`L67–L77`, 11 lines)
```ts
export function CommandMapView(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
   2 | import {
   3 |   Box,
   4 |   CloudRain,
   5 |   Droplets,
   6 |   Flame,
   7 |   FlaskConical,
   8 |   Globe,
   9 |   Layers,
  10 |   Map as MapIcon,
  11 |   MousePointer2,
  12 |   Pause,
  13 |   Play,
  14 |   RotateCcw,
  15 |   Shield,
  16 |   SkipBack,
  17 |   SkipForward,
  18 |   Wind,
  19 | } from "lucide-react";
  20 | import {
  21 |   DatasetVersion,
  22 |   FUEL_MODELS,
  23 |   GridCoord,
  24 |   SimulationRun,
  25 |   TickSnapshot,
  26 | } from "../core/contracts";
  27 | import {
  28 |   FIRE_STATE_TO_CODE,
  29 |   SimulationStateInternal,
  30 |   buildSnapshot,
  31 |   computeDynamicRiskLayer,
  32 |   initSimulationState,
  33 |   stepSimulationTick,
  34 | } from "../core/physics";
  35 | import { CROWN_STATE } from "../core/firePhysicsAdvanced";
  36 | import {
  37 |   DEFAULT_FLUID_PARAMS,
  38 |   type FluidParams,
  39 | } from "../core/fluidSolver";
  40 | import type { AlexControlAction } from "../core/alexControl";
  41 | import { cellIndex, clamp, inBounds } from "../core/rng";
  42 | import { BaseLayerType, FirelineMap2D, OverlayFlags } from "../components/FirelineMap2D";
  43 | import {
  44 |   FirelineTerrain3D,
  45 |   type TerrainInteractionMode,
  46 |   type TerrainRemoteDirective,
  47 | } from "../components/FirelineTerrain3D";
  48 | import { RealGeoMap } from "../components/RealGeoMap";
  49 | import { ToggleSwitch } from "../components/ToggleSwitch";
  50 | import { api, CellDetailPayload } from "../lib/api";
  51 | 
  52 | interface CommandMapViewProps {
  53 |   dataset: DatasetVersion;
  54 |   activeRun: SimulationRun;
  55 |   riskLayer: number[];
  56 |   dark: boolean;
  57 |   offlineMode?: boolean;
  58 |   onIngestRealLocation?: (lat: number, lng: number) => Promise<unknown>;
  59 |   secondaryIgnition?: GridCoord | null;
  60 |   previousWindFromDeg?: number | null;
  61 |   alexControlBatch?: { seq: number; actions: AlexControlAction[] } | null;
  62 | }
  63 | 
  64 | const STATE_LABELS = ["UNBURNED", "IGNITED", "BURNING", "BURNED", "NON_BURNABLE"];
  65 | const CROWN_LABELS = ["NONE", "SURFACE", "TORCHING", "ACTIVE CROWN"];
  66 | 
  67 | export function CommandMapView({
  68 |   dataset,
  69 |   activeRun,
  70 |   riskLayer,
  71 |   dark,
  72 |   offlineMode = false,
  73 |   onIngestRealLocation,
  74 |   secondaryIgnition = null,
  75 |   previousWindFromDeg = null,
  76 |   alexControlBatch = null,
  77 | }: CommandMapViewProps) {
  78 |   const [simMode, setSimMode] = useState<"replay" | "live">("replay");
  79 |   const [viewMode, setViewMode] = useState<"real" | "2d" | "3d">("real");
  80 |   const [tickIndex, setTickIndex] = useState(Math.max(0, activeRun.snapshots.length - 1));
  81 |   const [playing, setPlaying] = useState(false);
  82 |   const [speedMs, setSpeedMs] = useState(550);
  83 |   const [baseLayer, setBaseLayer] = useState<BaseLayerType>("vegetation");
  84 |   const [overlays, setOverlays] = useState<OverlayFlags>({
  85 |     fireState: true,
  86 |     suppression: true,
  87 |     roads: true,
  88 |     water: true,
  89 |     assets: true,
  90 |     units: true,
  91 |     routes: true,
  92 |     wind: true,
  93 |     gridLines: true,
  94 |   });
  95 |   const [selectedCell, setSelectedCell] = useState<GridCoord>({ row: 34, col: 36 });
  96 |   const [cellDetail, setCellDetail] = useState<CellDetailPayload | null>(null);
  97 | 
  98 |   // Live Lab browser-side real-time physics engine state (zero backend mutation)
  99 |   const liveStateRef = useRef<SimulationStateInternal | null>(null);
 100 |   const [liveSnapshot, setLiveSnapshot] = useState<TickSnapshot | null>(null);
 101 |   const [liveRunning, setLiveRunning] = useState(false);
 102 |   const [liveSpeedMs, setLiveSpeedMs] = useState(750);
 103 |   const [interactionMode, setInteractionMode] = useState<TerrainInteractionMode>("ignite");
 104 |   const [enableCrownFire, setEnableCrownFire] = useState(true);
 105 |   const [enableSpotting, setEnableSpotting] = useState(true);
 106 |   const [enableDynamicMoisture, setEnableDynamicMoisture] = useState(true);
 107 |   const [enableFluid, setEnableFluid] = useState(true);
 108 |   const [fluidParams, setFluidParams] = useState<FluidParams>({ ...DEFAULT_FLUID_PARAMS });
 109 |   const [remoteDirective, setRemoteDirective] = useState<TerrainRemoteDirective | null>(null);
 110 |   const lastHandledSeqRef = useRef<number | null>(null);
 111 |   const [liveWeather, setLiveWeather] = useState({
 112 |     windSpeedMps: activeRun.scenario.weather.windSpeedMps,
 113 |     windFromDeg: activeRun.scenario.weather.windFromDeg,
 114 |     temperatureC: activeRun.scenario.weather.temperatureC,
 115 |     relativeHumidityPct: activeRun.scenario.weather.relativeHumidityPct,
 116 |     precipitationMmPerHr: activeRun.scenario.weather.precipitationMmPerHr,
 117 |   });
 118 | 
 119 |   const resetLiveLab = useCallback(() => {
 120 |     const internal = initSimulationState(dataset, activeRun.scenario, true);
 121 |     if (internal.runtimeEnvironment) {
 122 |       internal.runtimeEnvironment.windSpeedMps = activeRun.scenario.weather.windSpeedMps;
 123 |       internal.runtimeEnvironment.windFromDeg = activeRun.scenario.weather.windFromDeg;
 124 |       internal.runtimeEnvironment.temperatureC = activeRun.scenario.weather.temperatureC;
 125 |       internal.runtimeEnvironment.relativeHumidityPct = activeRun.scenario.weather.relativeHumidityPct;
 126 |       internal.runtimeEnvironment.precipitationMmPerHr = activeRun.scenario.weather.precipitationMmPerHr;
 127 |     }
 128 |     liveStateRef.current = internal;
 129 |     setLiveWeather({
 130 |       windSpeedMps: activeRun.scenario.weather.windSpeedMps,
 131 |       windFromDeg: activeRun.scenario.weather.windFromDeg,
 132 |       temperatureC: activeRun.scenario.weather.temperatureC,
 133 |       relativeHumidityPct: activeRun.scenario.weather.relativeHumidityPct,
 134 |       precipitationMmPerHr: activeRun.scenario.weather.precipitationMmPerHr,
 135 |     });
 136 |     setLiveRunning(false);
 137 |     setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
 138 |   }, [dataset, activeRun.scenario]);
 139 | 
 140 |   useEffect(() => {
 141 |     if (simMode === "live" && !liveStateRef.current) {
 142 |       resetLiveLab();
 143 |       if (viewMode === "real") setViewMode("3d");
 144 |     }
 145 |   }, [simMode, resetLiveLab, viewMode]);
 146 | 
 147 |   useEffect(() => {
 148 |     liveStateRef.current = null;
 149 |     setLiveSnapshot(null);
 150 |     setLiveRunning(false);
 151 |     setTickIndex(Math.max(0, activeRun.snapshots.length - 1));
 152 |     setPlaying(false);
 153 |   }, [activeRun.runId, activeRun.snapshots.length, dataset.datasetVersionId]);
 154 | 
 155 |   const applyLiveWeather = useCallback(
 156 |     (next: typeof liveWeather) => {
 157 |       setLiveWeather(next);
 158 |       const internal = liveStateRef.current;
 159 |       if (internal?.runtimeEnvironment) {
 160 |         internal.runtimeEnvironment.windSpeedMps = next.windSpeedMps;
 161 |         internal.runtimeEnvironment.windFromDeg = ((next.windFromDeg % 360) + 360) % 360;
 162 |         internal.runtimeEnvironment.temperatureC = next.temperatureC;
 163 |         internal.runtimeEnvironment.relativeHumidityPct = next.relativeHumidityPct;
 164 |         internal.runtimeEnvironment.precipitationMmPerHr = next.precipitationMmPerHr;
 165 |         internal.runtimeEnvironment.overrideActive = true;
 166 |         internal.runtimeEnvironment.updatedAtTick = internal.tick;
 167 |         internal.runtimeEnvironment.updatedAtMin = internal.simulatedMinutes;
 168 |         setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
 169 |       }
 170 |     },
 171 |     [dataset, activeRun.scenario],
 172 |   );
 173 | 
 174 |   const stepLiveOnce = useCallback(() => {
 175 |     const internal = liveStateRef.current;
 176 |     if (!internal) return;
 177 |     const snap = stepSimulationTick(dataset, activeRun.scenario, internal, {
 178 |       enableCrownFire,
 179 |       enableSpotting,
 180 |       enableDynamicMoisture,
 181 |     });
 182 |     setLiveSnapshot(snap);
 183 |   }, [dataset, activeRun.scenario, enableCrownFire, enableSpotting, enableDynamicMoisture]);
 184 | 
 185 |   useEffect(() => {
 186 |     if (simMode !== "live" || !liveRunning) return;
 187 |     const timer = window.setInterval(stepLiveOnce, liveSpeedMs);
 188 |     return () => clearInterval(timer);
 189 |   }, [simMode, liveRunning, liveSpeedMs, stepLiveOnce]);
 190 | 
 191 |   const handleInteractCell = useCallback(
 192 |     (coord: GridCoord, mode: TerrainInteractionMode) => {
 193 |       if (simMode !== "live" || mode === "inspect") return;
 194 |       const internal = liveStateRef.current;
 195 |       if (!internal) return;
 196 |       const radius = mode === "retardant" ? 2 : mode === "water" ? 2 : mode === "fireline" ? 1 : 0;
 197 |       for (let dr = -radius; dr <= radius; dr++) {
 198 |         for (let dc = -radius; dc <= radius; dc++) {
 199 |           const r = coord.row + dr;
 200 |           const c = coord.col + dc;
 201 |           if (!inBounds(r, c)) continue;
 202 |           if (Math.hypot(dr, dc) > radius + 0.25) continue;
 203 |           const idx = cellIndex(r, c);
 204 |           if (dataset.burnableMask[idx] !== 1) continue;
 205 |           if (mode === "ignite") {
 206 |             if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.UNBURNED) {
 207 |               internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
 208 |               internal.ignitionTimeMin[idx] = internal.simulatedMinutes;
 209 |               internal.intensities[idx] = Math.round(
 210 |                 FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.045,
 211 |               );
 212 |               internal.crownState[idx] = CROWN_STATE.SURFACE;
 213 |               internal.smolderHeat[idx] = 1.0;
 214 |             }
 215 |           } else if (mode === "retardant") {
 216 |             internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + 0.85, 0, 1.0);
 217 |             internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.72, 0, 0.96);
 218 |           } else if (mode === "water") {
 219 |             internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.88, 0, 0.96);
 220 |             internal.fuelMoisture[idx] = clamp(internal.fuelMoisture[idx] + 0.25, 0.05, 0.98);
 221 |             if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[idx] === FIRE_STATE_TO_CODE.IGNITED) {
 222 |               internal.intensities[idx] *= 0.2;
 223 |               internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
 224 |               internal.intensities[idx] = 0;
 225 |               internal.crownState[idx] = CROWN_STATE.NONE;
 226 |               internal.smolderHeat[idx] = 0.2;
 227 |             }
 228 |           } else if (mode === "fireline") {
 229 |             internal.suppressionEffect[idx] = 0.95;
 230 |             internal.remainingFuel[idx] = Math.min(internal.remainingFuel[idx], 0.05);
 231 |           }
 232 |         }
 233 |       }
 234 |       setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
 235 |     },
 236 |     [simMode, dataset, activeRun.scenario],
 237 |   );
 238 | 
 239 |   // Execute ALEX full-control batches (weather, fluid CFD, brushes, playback, render/camera, layers)
 240 |   useEffect(() => {
 241 |     if (!alexControlBatch || lastHandledSeqRef.current === alexControlBatch.seq) return;
 242 |     lastHandledSeqRef.current = alexControlBatch.seq;
 243 | 
 244 |     const ensureLive = () => {
 245 |       if (!liveStateRef.current) {
 246 |         const internal = initSimulationState(dataset, activeRun.scenario, true);
 247 |         liveStateRef.current = internal;
 248 |         setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
 249 |       }
 250 |       setPlaying(false);
 251 |       setSimMode("live");
 252 |     };
 253 | 
 254 |     let renderPatch: Partial<TerrainRemoteDirective> = {};
 255 |     let hasRenderPatch = false;
 256 |     const mergeRender = (p: Partial<TerrainRemoteDirective>) => {
 257 |       hasRenderPatch = true;
 258 |       renderPatch = { ...renderPatch, ...p };
 259 |     };
 260 | 
 261 |     for (const act of alexControlBatch.actions) {
 262 |       switch (act.type) {
 263 |         case "set_view_mode":
 264 |           setViewMode(act.viewMode);
 265 |           break;
 266 |         case "enter_live_lab":
 267 |           ensureLive();
 268 |           if (act.viewMode) setViewMode(act.viewMode);
 269 |           if (act.autoPlay) setLiveRunning(true);
 270 |           break;
 271 |         case "exit_live_lab":
 272 |           setLiveRunning(false);
 273 |           setSimMode("replay");
 274 |           break;
 275 |         case "live_playback":
 276 |           if (act.speedMs) setLiveSpeedMs(act.speedMs);
 277 |           if (act.action === "play") {
 278 |             ensureLive();
 279 |             setLiveRunning(true);
 280 |           } else if (act.action === "pause") {
 281 |             setLiveRunning(false);
 282 |             setPlaying(false);
 283 |           } else if (act.action === "reset") {
 284 |             resetLiveLab();
 285 |           } else if (act.action === "step") {
 286 |             ensureLive();
 287 |             const internal = liveStateRef.current;
 288 |             if (internal) {
 289 |               const count = act.steps ?? 1;
 290 |               let lastSnap: TickSnapshot | null = null;
 291 |               for (let k = 0; k < count; k++) {
 292 |                 lastSnap = stepSimulationTick(dataset, activeRun.scenario, internal, {
 293 |                   enableCrownFire,
 294 |                   enableSpotting,
 295 |                   enableDynamicMoisture,
 296 |                 });
 297 |               }
 298 |               if (lastSnap) setLiveSnapshot(lastSnap);
 299 |             }
 300 |           }
 301 |           break;
 302 |         case "set_weather": {
 303 |           ensureLive();
 304 |           const next = { ...liveWeather };
 305 |           if (act.preset === "flip180") {
 306 |             next.windFromDeg = (next.windFromDeg + 180) % 360;
 307 |             next.windSpeedMps = Math.min(30, next.windSpeedMps * 1.35);
 308 |           } else if (act.preset === "foehn") {
 309 |             next.windSpeedMps = 21;
 310 |             next.temperatureC = 40;
 311 |             next.relativeHumidityPct = 12;
 312 |             next.precipitationMmPerHr = 0;
 313 |           } else if (act.preset === "monsoon") {
 314 |             next.windSpeedMps = 8;
 315 |             next.relativeHumidityPct = 82;
 316 |             next.precipitationMmPerHr = 18;
 317 |           } else if (act.preset === "calm") {
 318 |             next.windSpeedMps = 2.5;
 319 |             next.temperatureC = 22;
 320 |             next.relativeHumidityPct = 55;
 321 |             next.precipitationMmPerHr = 0;
 322 |           }
 323 |           if (act.windSpeedMps !== undefined) next.windSpeedMps = act.windSpeedMps;
 324 |           if (act.windFromDeg !== undefined) next.windFromDeg = act.windFromDeg;
 325 |           if (act.windDeltaDeg !== undefined) next.windFromDeg = ((next.windFromDeg + act.windDeltaDeg) % 360 + 360) % 360;
 326 |           if (act.temperatureC !== undefined) next.temperatureC = act.temperatureC;
 327 |           if (act.relativeHumidityPct !== undefined) next.relativeHumidityPct = act.relativeHumidityPct;
 328 |           if (act.precipitationMmPerHr !== undefined) next.precipitationMmPerHr = act.precipitationMmPerHr;
 329 |           applyLiveWeather(next);
 330 |           break;
 331 |         }
 332 |         case "set_physics_toggles":
 333 |           if (typeof act.enableCrownFire === "boolean") setEnableCrownFire(act.enableCrownFire);
 334 |           if (typeof act.enableSpotting === "boolean") setEnableSpotting(act.enableSpotting);
 335 |           if (typeof act.enableDynamicMoisture === "boolean") setEnableDynamicMoisture(act.enableDynamicMoisture);
 336 |           if (typeof act.enableFluid === "boolean") {
 337 |             setEnableFluid(act.enableFluid);
 338 |             mergeRender({ enableFluid: act.enableFluid });
 339 |           }
 340 |           break;
 341 |         case "set_fluid_params":
 342 |           if (typeof act.enableFluid === "boolean") {
 343 |             setEnableFluid(act.enableFluid);
 344 |             mergeRender({ enableFluid: act.enableFluid });
 345 |           }
 346 |           if (typeof act.showFluidSheets === "boolean") mergeRender({ showFluidSheets: act.showFluidSheets });
 347 |           if (act.resetFluid) mergeRender({ resetFluid: true });
 348 |           setFluidParams((prev) => ({
 349 |             ...prev,
 350 |             ...(act.vorticity !== undefined ? { vorticity: act.vorticity } : {}),
 351 |             ...(act.buoyancy !== undefined ? { buoyancy: act.buoyancy } : {}),
 352 |             ...(act.viscosity !== undefined ? { viscosity: act.viscosity } : {}),
 353 |             ...(act.smokeDensityScale !== undefined ? { smokeDensityScale: act.smokeDensityScale } : {}),
 354 |             ...(act.windCoupling !== undefined ? { windCoupling: act.windCoupling } : {}),
 355 |           }));
 356 |           mergeRender({
 357 |             fluidParams: {
 358 |               ...(act.vorticity !== undefined ? { vorticity: act.vorticity } : {}),
 359 |               ...(act.buoyancy !== undefined ? { buoyancy: act.buoyancy } : {}),
 360 |               ...(act.viscosity !== undefined ? { viscosity: act.viscosity } : {}),
 361 |               ...(act.smokeDensityScale !== undefined ? { smokeDensityScale: act.smokeDensityScale } : {}),
 362 |               ...(act.windCoupling !== undefined ? { windCoupling: act.windCoupling } : {}),
 363 |             },
 364 |           });
 365 |           break;
 366 |         case "apply_brush":
 367 |           setInteractionMode(act.mode);
 368 |           if (act.row !== undefined && act.col !== undefined) {
 369 |             ensureLive();
 370 |             const target = { row: act.row, col: act.col };
 371 |             setSelectedCell(target);
 372 |             const internal = liveStateRef.current;
 373 |             if (internal) {
 374 |               const rad = act.radius ?? (act.mode === "retardant" || act.mode === "water" ? 2 : act.mode === "fireline" ? 1 : 0);
 375 |               for (let dr = -rad; dr <= rad; dr++) {
 376 |                 for (let dc = -rad; dc <= rad; dc++) {
 377 |                   const r = target.row + dr;
 378 |                   const c = target.col + dc;
 379 |                   if (!inBounds(r, c) || Math.hypot(dr, dc) > rad + 0.25) continue;
 380 |                   const idx = cellIndex(r, c);
 381 |                   if (dataset.burnableMask[idx] !== 1) continue;
 382 |                   if (act.mode === "ignite" && internal.fireStates[idx] === FIRE_STATE_TO_CODE.UNBURNED) {
 383 |                     internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNING;
 384 |                     internal.ignitionTimeMin[idx] = internal.simulatedMinutes;
 385 |                     internal.intensities[idx] = Math.round(FUEL_MODELS[dataset.vegetation[idx]].heatContentKjPerKg * 0.045);
 386 |                     internal.crownState[idx] = CROWN_STATE.SURFACE;
 387 |                     internal.smolderHeat[idx] = 1.0;
 388 |                   } else if (act.mode === "retardant") {
 389 |                     internal.retardantLevel[idx] = clamp(internal.retardantLevel[idx] + 0.85, 0, 1.0);
 390 |                     internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.72, 0, 0.96);
 391 |                   } else if (act.mode === "water") {
 392 |                     internal.suppressionEffect[idx] = clamp(internal.suppressionEffect[idx] + 0.88, 0, 0.96);
 393 |                     internal.fuelMoisture[idx] = clamp(internal.fuelMoisture[idx] + 0.25, 0.05, 0.98);
 394 |                     if (internal.fireStates[idx] === FIRE_STATE_TO_CODE.BURNING || internal.fireStates[idx] === FIRE_STATE_TO_CODE.IGNITED) {
 395 |                       internal.fireStates[idx] = FIRE_STATE_TO_CODE.BURNED;
 396 |                       internal.intensities[idx] = 0;
 397 |                       internal.crownState[idx] = CROWN_STATE.NONE;
 398 |                       internal.smolderHeat[idx] = 0.2;
 399 |                     }
 400 |                   } else if (act.mode === "fireline") {
 401 |                     internal.suppressionEffect[idx] = 0.95;
 402 |                     internal.remainingFuel[idx] = Math.min(internal.remainingFuel[idx], 0.05);
 403 |                   }
 404 |                 }
 405 |               }
 406 |               setLiveSnapshot(buildSnapshot(dataset, activeRun.scenario, internal));
 407 |             }
 408 |           }
 409 |           break;
 410 |         case "set_render_style":
 411 |           setViewMode("3d");
 412 |           mergeRender({
 413 |             style: act.style,
 414 |             timeOfDay: act.timeOfDay,
 415 |             camera: act.camera,
 416 |             autoOrbit: act.autoOrbit,
 417 |             exaggeration: act.exaggeration,
 418 |             showTrees: act.showTrees,
 419 |             showParticles: act.showParticles,
 420 |             showStreamlines: act.showStreamlines,
 421 |             showContours: act.showContours,
 422 |           });
 423 |           break;
 424 |         case "set_base_layer":
 425 |           setBaseLayer(act.baseLayer);
 426 |           break;
 427 |         case "set_overlay":
 428 |           setOverlays((prev) => ({ ...prev, [act.overlay]: act.enabled }));
 429 |           break;
 430 |         default:
 431 |           break;
 432 |       }
 433 |     }
 434 | 
 435 |     if (hasRenderPatch) {
 436 |       setRemoteDirective({ ...renderPatch, seq: alexControlBatch.seq });
 437 |     }
 438 |   }, [
 439 |     alexControlBatch,
 440 |     dataset,
 441 |     activeRun.scenario,
 442 |     liveWeather,
 443 |     enableCrownFire,
 444 |     enableSpotting,
 445 |     enableDynamicMoisture,
 446 |     resetLiveLab,
 447 |     applyLiveWeather,
 448 |   ]);
 449 | 
 450 |   const maxTick = Math.max(0, activeRun.snapshots.length - 1);
 451 |   const safeTick = Math.min(tickIndex, maxTick);
 452 |   const snapshot =
 453 |     simMode === "live" && liveSnapshot ? liveSnapshot : activeRun.snapshots[safeTick];
 454 | 
 455 |   const effectiveRiskLayer = useMemo(() => {
 456 |     if (simMode === "live" && liveStateRef.current?.runtimeEnvironment) {
 457 |       return computeDynamicRiskLayer(
 458 |         dataset,
 459 |         activeRun.scenario,
 460 |         liveStateRef.current.runtimeEnvironment,
 461 |         liveStateRef.current.simulatedMinutes,
 462 |         liveStateRef.current.fireStates,
 463 |         liveStateRef.current.intensities,
 464 |       );
 465 |     }
 466 |     return riskLayer;
 467 |   }, [simMode, dataset, activeRun.scenario, liveSnapshot, riskLayer]);
 468 | 
 469 |   useEffect(() => {
 470 |     if (!playing || simMode !== "replay") return;
 471 |     const timer = window.setInterval(() => {
 472 |       setTickIndex((prev) => {
 473 |         if (prev >= maxTick) {
 474 |           setPlaying(false);
 475 |           return maxTick;
 476 |         }
 477 |         return prev + 1;
 478 |       });
 479 |     }, speedMs);
 480 |     return () => clearInterval(timer);
 481 |   }, [playing, simMode, speedMs, maxTick]);
 482 | 
 483 |   useEffect(() => {
 484 |     if (simMode === "live") {
 485 |       setCellDetail(null);
 486 |       return;
 487 |     }
 488 |     let active = true;
 489 |     api
 490 |       .getCellDetail(activeRun.runId, selectedCell.row, selectedCell.col, safeTick)
 491 |       .then((d) => {
 492 |         if (active) setCellDetail(d);
 493 |       })
 494 |       .catch(() => {
 495 |         if (active) setCellDetail(null);
 496 |       });
 497 |     return () => {
 498 |       active = false;
 499 |     };
 500 |   }, [simMode, activeRun.runId, selectedCell.row, selectedCell.col, safeTick]);
 501 | 
 502 |   const toggleOverlay = (key: keyof OverlayFlags) => {
 503 |     setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
 504 |   };
 505 | 
 506 |   const selIdx = cellIndex(selectedCell.row, selectedCell.col);
 507 | 
 508 |   return (
 509 |     <div className="space-y-4">
 510 |       <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
 511 |         <div>
 512 |           <h1 className="text-lg font-bold font-display text-[var(--ink)]">Command Map</h1>
 513 |           <p className="text-[11px] font-mono tnum text-[var(--ink-muted)]">
 514 |             {activeRun.runId} · {activeRun.strategyId} · Seed {activeRun.randomSeed} ·{" "}
 515 |             {snapshot.summary.burnedHectares} ha impacted
 516 |           </p>
 517 |         </div>
 518 | 
 519 |         <div className="flex flex-wrap items-center gap-2">
 520 |           <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-xs">
 521 |             <button
 522 |               type="button"
 523 |               onClick={() => {
 524 |                 setLiveRunning(false);
 525 |                 setSimMode("replay");
 526 |               }}
 527 |               className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
 528 |                 simMode === "replay"
 529 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
 530 |                   : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 531 |               }`}
 532 |             >
 533 |               Replay
 534 |             </button>
 535 |             <button
 536 |               type="button"
 537 |               onClick={() => {
 538 |                 setPlaying(false);
 539 |                 setSimMode("live");
 540 |               }}
 541 |               className={`inline-flex items-center gap-1 px-3 py-1 rounded-full transition-colors cursor-pointer ${
 542 |                 simMode === "live"
 543 |                   ? "bg-[var(--fire)] text-white font-medium"
 544 |                   : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 545 |               }`}
 546 |             >
 547 |               <FlaskConical className="w-3 h-3" />
 548 |               Live Lab
 549 |             </button>
 550 |           </div>
 551 | 
 552 |           <div className="inline-flex p-0.5 rounded-full border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-xs">
 553 |             <button
 554 |               type="button"
 555 |               onClick={() => setViewMode("real")}
 556 |               className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
 557 |                 viewMode === "real"
 558 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
 559 |                   : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 560 |               }`}
 561 |             >
 562 |               <Globe className="w-3.5 h-3.5" />
 563 |               Real Map
 564 |             </button>
 565 |             <button
 566 |               type="button"
 567 |               onClick={() => setViewMode("2d")}
 568 |               className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
 569 |                 viewMode === "2d"
 570 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
 571 |                   : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 572 |               }`}
 573 |             >
 574 |               <MapIcon className="w-3.5 h-3.5" />
 575 |               2D Grid
 576 |             </button>
 577 |             <button
 578 |               type="button"
 579 |               onClick={() => setViewMode("3d")}
 580 |               className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
 581 |                 viewMode === "3d"
 582 |                   ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
 583 |                   : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 584 |               }`}
 585 |             >
 586 |               <Box className="w-3.5 h-3.5" />
 587 |               3D Terrain
 588 |             </button>
 589 |           </div>
 590 |         </div>
 591 |       </div>
 592 | 
 593 |       <div className="grid grid-cols-1 xl:grid-cols-[228px_1fr_276px] gap-4 items-start">
 594 |         {/* Layer Controls */}
 595 |         <section className="surface p-3.5 space-y-4">
 596 |           <div>
 597 |             <h2 className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
 598 |               <Layers className="w-3.5 h-3.5 text-[var(--sage)]" />
 599 |               Base Raster
 600 |             </h2>
 601 |             <div className="space-y-0.5">
 602 |               {(
 603 |                 [
 604 |                   ["vegetation", "Vegetation / Fuel Class"],
 605 |                   ["elevation", "Elevation (DEM)"],
 606 |                   ["slope", "Slope Angle (deg)"],
 607 |                   ["moisture", "Fuel Moisture"],
 608 |                   ["risk", "Ignition Risk Score"],
 609 |                   ["arrival", "Predicted Arrival Cone"],
 610 |                 ] as Array<[BaseLayerType, string]>
 611 |               ).map(([id, label]) => (
 612 |                 <button
 613 |                   key={id}
 614 |                   type="button"
 615 |                   onClick={() => setBaseLayer(id)}
 616 |                   className={`w-full text-left px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
 617 |                     baseLayer === id
 618 |                       ? "bg-[var(--invert-bg)] text-[var(--invert-ink)] font-medium"
 619 |                       : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
 620 |                   }`}
 621 |                 >
 622 |                   {label}
 623 |                 </button>
 624 |               ))}
 625 |             </div>
 626 |             {baseLayer === "risk" && (
 627 |               <p className="mt-2 text-[10px] text-[var(--fire)]">
 628 |                 Risk score is a predictive hazard layer, distinct from active simulated fire state.
 629 |               </p>
 630 |             )}
 631 |           </div>
 632 | 
 633 |           <div className="border-t border-[var(--rule)] pt-3">
 634 |             <h3 className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2.5">
 635 |               Overlays
 636 |             </h3>
 637 |             <div className="space-y-2">
 638 |               {(
 639 |                 [
 640 |                   ["fireState", "Active Fire State", "fire"],
 641 |                   ["suppression", "Suppression Line", "sage"],
 642 |                   ["units", "Operational Units", "ink"],
 643 |                   ["routes", "A* Unit Routes", "ink"],
 644 |                   ["assets", "Protected Assets", "ink"],
 645 |                   ["roads", "Road Network", "sage"],
 646 |                   ["water", "Water Sources", "sage"],
 647 |                   ["wind", "Wind Vectors", "ink"],
 648 |                   ["gridLines", "800 m Gridlines", "ink"],
 649 |                 ] as Array<[keyof OverlayFlags, string, "fire" | "sage" | "ink"]>
 650 |               ).map(([k, label, tone]) => (
 651 |                 <div key={k} className="flex items-center justify-between gap-2">
 652 |                   <span className="text-xs text-[var(--ink-secondary)]">{label}</span>
 653 |                   <ToggleSwitch
 654 |                     size="sm"
 655 |                     tone={tone}
 656 |                     checked={Boolean(overlays[k])}
 657 |                     onChange={() => toggleOverlay(k)}
 658 |                   />
 659 |                 </div>
 660 |               ))}
 661 |             </div>
 662 |           </div>
 663 |         </section>
 664 | 
 665 |         {/* Central Map / 3D Viewport */}
 666 |         <div className="min-h-[520px] flex flex-col gap-3">
 667 |           {simMode === "live" && (
 668 |             <div className="surface px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
 669 |               <div className="flex flex-wrap items-center gap-1">
 670 |                 {(
 671 |                   [
 672 |                     ["inspect", "Inspect", MousePointer2],
 673 |                     ["ignite", "Ignite Spot", Flame],
 674 |                     ["retardant", "Retardant", Shield],
 675 |                     ["water", "Water Drop", Droplets],
 676 |                     ["fireline", "Fireline", Layers],
 677 |                   ] as Array<[TerrainInteractionMode, string, React.ComponentType<{ className?: string }>]>
 678 |                 ).map(([id, label, Icon]) => (
 679 |                   <button
 680 |                     key={id}
 681 |                     type="button"
 682 |                     onClick={() => setInteractionMode(id)}
 683 |                     className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
 684 |                       interactionMode === id
 685 |                         ? "border-[var(--fire)] bg-[var(--fire)] text-white font-medium"
 686 |                         : "border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
 687 |                     }`}
 688 |                   >
 689 |                     <Icon className="w-3 h-3" />
 690 |                     {label}
 691 |                   </button>
 692 |                 ))}
 693 |               </div>
 694 |               <div className="flex flex-wrap items-center gap-2 font-mono tnum">
 695 |                 <ToggleSwitch size="sm" tone="fire" checked={enableCrownFire} onChange={setEnableCrownFire} label="Crown" />
 696 |                 <ToggleSwitch size="sm" tone="fire" checked={enableSpotting} onChange={setEnableSpotting} label="Spotting" />
 697 |                 <ToggleSwitch size="sm" tone="sage" checked={enableDynamicMoisture} onChange={setEnableDynamicMoisture} label="EMC" />
 698 |                 <ToggleSwitch size="sm" tone="fire" checked={enableFluid} onChange={setEnableFluid} label="Liquid CFD" />
 699 |               </div>
 700 |             </div>
 701 |           )}
 702 | 
 703 |           <div className="flex-1 min-h-[480px]">
 704 |             {viewMode === "real" ? (
 705 |               <RealGeoMap
 706 |                 dataset={dataset}
 707 |                 snapshot={snapshot}
 708 |                 riskLayer={effectiveRiskLayer}
 709 |                 baseLayer={baseLayer}
 710 |                 overlays={overlays}
 711 |                 selectedCell={selectedCell}
 712 |                 onSelectCell={setSelectedCell}
 713 |                 dark={dark}
 714 |                 offlineMode={offlineMode}
 715 |                 onIngestRealLocation={onIngestRealLocation}
 716 |                 heightClass="h-[520px]"
 717 |               />
 718 |             ) : viewMode === "2d" ? (
 719 |               <FirelineMap2D
 720 |                 dataset={dataset}
 721 |                 snapshot={snapshot}
 722 |                 riskLayer={effectiveRiskLayer}
 723 |                 baseLayer={baseLayer}
 724 |                 overlays={overlays}
 725 |                 selectedCell={selectedCell}
 726 |                 onSelectCell={setSelectedCell}
 727 |                 dark={dark}
 728 |                 secondaryIgnition={secondaryIgnition}
 729 |                 previousWindFromDeg={previousWindFromDeg}
 730 |                 interactionMode={simMode === "live" ? interactionMode : "inspect"}
 731 |                 onInteractCell={simMode === "live" ? handleInteractCell : undefined}
 732 |                 enableFluid={enableFluid}
 733 |                 fluidParams={fluidParams}
 734 |               />
 735 |             ) : (
 736 |               <FirelineTerrain3D
 737 |                 dataset={dataset}
 738 |                 snapshot={snapshot}
 739 |                 riskLayer={effectiveRiskLayer}
 740 |                 baseLayer={baseLayer}
 741 |                 selectedCell={selectedCell}
 742 |                 onSelectCell={setSelectedCell}
 743 |                 dark={dark}
 744 |                 secondaryIgnition={secondaryIgnition}
 745 |                 previousWindFromDeg={previousWindFromDeg}
 746 |                 windOverride={simMode === "live" ? liveWeather : null}
 747 |                 interactionMode={simMode === "live" ? interactionMode : "inspect"}
 748 |                 onInteractCell={simMode === "live" ? handleInteractCell : undefined}
 749 |                 enableFluidDefault={enableFluid}
 750 |                 fluidParamsOverride={fluidParams}
 751 |                 remoteDirective={remoteDirective}
 752 |               />
 753 |             )}
 754 |           </div>
 755 | 
 756 |           {/* Playback / Live Lab Bar */}
 757 |           {simMode === "live" ? (
 758 |             <div className="surface px-4 py-3 space-y-2.5 text-xs">
 759 |               <div className="flex flex-wrap items-center gap-2">
 760 |                 <button
 761 |                   type="button"
 762 |                   onClick={resetLiveLab}
 763 |                   className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
 764 |                   aria-label="Reset live lab simulation"
 765 |                 >
 766 |                   <RotateCcw className="w-3.5 h-3.5" />
 767 |                 </button>
 768 |                 <button
 769 |                   type="button"
 770 |                   onClick={() => setLiveRunning((r) => !r)}
 771 |                   className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white text-xs font-medium cursor-pointer"
 772 |                 >
 773 |                   {liveRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
 774 |                   {liveRunning ? "Pause Live" : "Run Live"}
 775 |                 </button>
 776 |                 <button
 777 |                   type="button"
 778 |                   onClick={stepLiveOnce}
 779 |                   className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] text-xs cursor-pointer"
 780 |                 >
 781 |                   <SkipForward className="w-3.5 h-3.5" />
 782 |                   +10m
 783 |                 </button>
 784 |                 <select
 785 |                   value={liveSpeedMs}
 786 |                   onChange={(e) => setLiveSpeedMs(Number(e.target.value))}
 787 |                   className="px-2 py-1 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
 788 |                 >
 789 |                   <option value={1400}>0.5×</option>
 790 |                   <option value={750}>1×</option>
 791 |                   <option value={380}>2×</option>
 792 |                   <option value={180}>4×</option>
 793 |                 </select>
 794 |                 <div className="flex flex-wrap items-center gap-1 ml-auto">
 795 |                   <button
 796 |                     type="button"
 797 |                     onClick={() =>
 798 |                       applyLiveWeather({
 799 |                         ...liveWeather,
 800 |                         windFromDeg: (liveWeather.windFromDeg + 180) % 360,
 801 |                         windSpeedMps: Math.min(30, liveWeather.windSpeedMps * 1.35),
 802 |                       })
 803 |                     }
 804 |                     className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire-soft)] font-mono text-[10px] cursor-pointer"
 805 |                   >
 806 |                     <Wind className="w-3 h-3" />
 807 |                     180° Flip
 808 |                   </button>
 809 |                   <button
 810 |                     type="button"
 811 |                     onClick={() =>
 812 |                       applyLiveWeather({
 813 |                         ...liveWeather,
 814 |                         windSpeedMps: 21,
 815 |                         temperatureC: 40,
 816 |                         relativeHumidityPct: 12,
 817 |                         precipitationMmPerHr: 0,
 818 |                       })
 819 |                     }
 820 |                     className="px-2.5 py-1 border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] font-mono text-[10px] cursor-pointer"
 821 |                   >
 822 |                     Foehn Gale
 823 |                   </button>
 824 |                   <button
 825 |                     type="button"
 826 |                     onClick={() =>
 827 |                       applyLiveWeather({
 828 |                         ...liveWeather,
 829 |                         windSpeedMps: 8,
 830 |                         relativeHumidityPct: 82,
 831 |                         precipitationMmPerHr: 18,
 832 |                       })
 833 |                     }
 834 |                     className="inline-flex items-center gap-1 px-2.5 py-1 border border-sky-500/60 text-sky-400 hover:bg-sky-500/10 font-mono text-[10px] cursor-pointer"
 835 |                   >
 836 |                     <CloudRain className="w-3 h-3" />
 837 |                     Monsoon
 838 |                   </button>
 839 |                 </div>
 840 |               </div>
 841 |               <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-[10px] tnum text-[var(--ink-secondary)]">
 842 |                 <label className="space-y-0.5">
 843 |                   <span>Wind {liveWeather.windSpeedMps.toFixed(1)} m/s</span>
 844 |                   <input
 845 |                     type="range"
 846 |                     min={1}
 847 |                     max={30}
 848 |                     step={0.5}
 849 |                     value={liveWeather.windSpeedMps}
 850 |                     onChange={(e) => applyLiveWeather({ ...liveWeather, windSpeedMps: Number(e.target.value) })}
 851 |                     className="w-full"
 852 |                   />
 853 |                 </label>
 854 |                 <label className="space-y-0.5">
 855 |                   <span>Bearing {Math.round(liveWeather.windFromDeg)}°</span>
 856 |                   <input
 857 |                     type="range"
 858 |                     min={0}
 859 |                     max={359}
 860 |                     step={5}
 861 |                     value={liveWeather.windFromDeg}
 862 |                     onChange={(e) => applyLiveWeather({ ...liveWeather, windFromDeg: Number(e.target.value) })}
 863 |                     className="w-full"
 864 |                   />
 865 |                 </label>
 866 |                 <label className="space-y-0.5">
 867 |                   <span>Temp {Math.round(liveWeather.temperatureC)}°C</span>
 868 |                   <input
 869 |                     type="range"
 870 |                     min={10}
 871 |                     max={48}
 872 |                     step={1}
 873 |                     value={liveWeather.temperatureC}
 874 |                     onChange={(e) => applyLiveWeather({ ...liveWeather, temperatureC: Number(e.target.value) })}
 875 |                     className="w-full"
 876 |                   />
 877 |                 </label>
 878 |                 <label className="space-y-0.5">
 879 |                   <span>RH {Math.round(liveWeather.relativeHumidityPct)}%</span>
 880 |                   <input
 881 |                     type="range"
 882 |                     min={5}
 883 |                     max={95}
 884 |                     step={1}
 885 |                     value={liveWeather.relativeHumidityPct}
 886 |                     onChange={(e) => applyLiveWeather({ ...liveWeather, relativeHumidityPct: Number(e.target.value) })}
 887 |                     className="w-full"
 888 |                   />
 889 |                 </label>
 890 |                 <label className="space-y-0.5">
 891 |                   <span>Rain {liveWeather.precipitationMmPerHr} mm/h</span>
 892 |                   <input
 893 |                     type="range"
 894 |                     min={0}
 895 |                     max={30}
 896 |                     step={1}
 897 |                     value={liveWeather.precipitationMmPerHr}
 898 |                     onChange={(e) => applyLiveWeather({ ...liveWeather, precipitationMmPerHr: Number(e.target.value) })}
 899 |                     className="w-full"
 900 |                   />
 901 |                 </label>
 902 |               </div>
 903 |             </div>
 904 |           ) : (
 905 |             <div className="surface px-4 py-3 flex flex-wrap items-center gap-3">
 906 |               <div className="flex items-center gap-1">
 907 |                 <button
 908 |                   type="button"
 909 |                   onClick={() => {
 910 |                     setPlaying(false);
 911 |                     setTickIndex(0);
 912 |                   }}
 913 |                   className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
 914 |                   aria-label="Reset playback to tick 0"
 915 |                 >
 916 |                   <RotateCcw className="w-3.5 h-3.5" />
 917 |                 </button>
 918 |                 <button
 919 |                   type="button"
 920 |                   onClick={() => {
 921 |                     setPlaying(false);
 922 |                     setTickIndex((t) => Math.max(0, t - 1));
 923 |                   }}
 924 |                   className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
 925 |                   aria-label="Previous 10-minute tick"
 926 |                 >
 927 |                   <SkipBack className="w-3.5 h-3.5" />
 928 |                 </button>
 929 |                 <button
 930 |                   type="button"
 931 |                   onClick={() => {
 932 |                     if (safeTick >= maxTick) setTickIndex(0);
 933 |                     setPlaying((p) => !p);
 934 |                   }}
 935 |                   className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white text-xs font-medium transition-colors cursor-pointer"
 936 |                 >
 937 |                   {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
 938 |                   {playing ? "Pause" : "Play"}
 939 |                 </button>
 940 |                 <button
 941 |                   type="button"
 942 |                   onClick={() => {
 943 |                     setPlaying(false);
 944 |                     setTickIndex((t) => Math.min(maxTick, t + 1));
 945 |                   }}
 946 |                   className="p-2 rounded-full border border-[var(--rule-strong)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] cursor-pointer"
 947 |                   aria-label="Next 10-minute tick"
 948 |                 >
 949 |                   <SkipForward className="w-3.5 h-3.5" />
 950 |                 </button>
 951 |               </div>
 952 | 
 953 |               <div className="flex-1 min-w-[180px] flex items-center gap-3">
 954 |                 <input
 955 |                   type="range"
 956 |                   min={0}
 957 |                   max={maxTick}
 958 |                   value={safeTick}
 959 |                   onChange={(e) => {
 960 |                     setPlaying(false);
 961 |                     setTickIndex(Number(e.target.value));
 962 |                   }}
 963 |                   className="flex-1"
 964 |                   aria-label="Simulation timeline tick"
 965 |                 />
 966 |                 <span className="text-xs font-mono tnum text-[var(--ink)] whitespace-nowrap">
 967 |                   T+{snapshot.simulatedMinutes}m ({safeTick}/{maxTick})
 968 |                 </span>
 969 |               </div>
 970 | 
 971 |               <select
 972 |                 value={speedMs}
 973 |                 onChange={(e) => setSpeedMs(Number(e.target.value))}
 974 |                 className="px-2 py-1 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)]"
 975 |                 aria-label="Playback speed"
 976 |               >
 977 |                 <option value={900}>0.5×</option>
 978 |                 <option value={550}>1×</option>
 979 |                 <option value={260}>2×</option>
 980 |                 <option value={120}>4×</option>
 981 |               </select>
 982 |             </div>
 983 |           )}
 984 |         </div>
 985 | 
 986 |         {/* Grid-Cell Inspector */}
 987 |         <section className="surface p-3.5">
 988 |           <h2 className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-3 pb-2 border-b border-[var(--rule)]">
 989 |             Cell Inspector · {cellDetail?.cellId ?? `R${selectedCell.row}C${selectedCell.col}`}
 990 |           </h2>
 991 | 
 992 |           {cellDetail ? (
 993 |             <dl className="space-y-1.5 text-xs">
 994 |               {[
 995 |                 ["Coordinates", `(${cellDetail.row}, ${cellDetail.col})`],
 996 |                 ["Projected X/Y", `${cellDetail.projectedX} / ${cellDetail.projectedY}`],
 997 |                 ["CRS", cellDetail.crs],
 998 |                 ["Elevation", `${cellDetail.elevationM} m`],
 999 |                 ["Slope / Aspect", `${cellDetail.slopeDeg}° / ${cellDetail.aspectDeg}°`],
1000 |                 ["Fuel Class", cellDetail.fuelClass],
1001 |                 ["Burnable", cellDetail.burnable ? "Yes" : "No"],
1002 |                 ["Fuel Load", `${cellDetail.fuelLoadKgM2} kg/m²`],
1003 |                 ["Remaining Fuel", `${cellDetail.remainingFuelKgM2} kg/m²`],
1004 |                 ["Fuel Moisture", `${(cellDetail.fuelMoisture * 100).toFixed(1)}%`],
1005 |                 ["Fire State", STATE_LABELS[cellDetail.fireStateCode] ?? "UNKNOWN"],
1006 |                 ["Intensity", `${cellDetail.fireIntensityKwM} kW/m`],
1007 |                 ["Suppression", `${cellDetail.suppressionEffectPct}%`],
1008 |                 [
1009 |                   "Arrival ETA",
1010 |                   cellDetail.predictedArrivalMin !== null
1011 |                     ? `T+${cellDetail.predictedArrivalMin}m`
1012 |                     : "Beyond 180m",
1013 |                 ],
1014 |                 ["Ignition Risk", `${(cellDetail.ignitionRisk * 100).toFixed(1)}%`],
1015 |                 [
1016 |                   "Canopy / Soil",
1017 |                   `${dataset.canopyCoverPct?.[cellDetail.row * 64 + cellDetail.col] ?? "—"}% / ${dataset.soilMoisturePct?.[cellDetail.row * 64 + cellDetail.col] ?? "—"}%`,
1018 |                 ],
1019 |                 [
1020 |                   "1-hr Dead FM",
1021 |                   dataset.deadFuelMoisture1h
1022 |                     ? `${(dataset.deadFuelMoisture1h[cellDetail.row * 64 + cellDetail.col] * 100).toFixed(1)}%`
1023 |                     : "—",
1024 |                 ],
1025 |                 [
1026 |                   "Road / Water",
1027 |                   `${
1028 |                     cellDetail.isRoad
1029 |                       ? ["None", "Trail", "Gravel", "Paved"][
1030 |                           dataset.roadClass?.[cellDetail.row * 64 + cellDetail.col] ?? 2
1031 |                         ]
1032 |                       : "—"
1033 |                   } / ${cellDetail.isWaterSource ? "Water" : "—"}`,
1034 |                 ],
1035 |                 ["Provenance", cellDetail.sourceProvenance],
1036 |               ].map(([k, v]) => (
1037 |                 <div
1038 |                   key={k}
1039 |                   className="flex items-start justify-between gap-2 border-b border-[var(--rule)] pb-1"
1040 |                 >
1041 |                   <dt className="text-[var(--ink-muted)] shrink-0">{k}</dt>
1042 |                   <dd className="font-mono tnum text-right text-[var(--ink)] break-words">
1043 |                     {v}
1044 |                   </dd>
1045 |                 </div>
1046 |               ))}
1047 |             </dl>
1048 |           ) : simMode === "live" ? (
1049 |             <dl className="space-y-1.5 text-xs">
1050 |               {[
1051 |                 ["Coordinates", `(${selectedCell.row}, ${selectedCell.col})`],
1052 |                 ["Elevation", `${Math.round(dataset.elevation[selIdx])} m`],
1053 |                 ["Slope / Aspect", `${Math.round(dataset.slopeDeg[selIdx])}° / ${Math.round(dataset.aspectDeg[selIdx])}°`],
1054 |                 ["Fuel Class", FUEL_MODELS[dataset.vegetation[selIdx]].name],
1055 |                 ["Fire State", STATE_LABELS[snapshot.fireStates[selIdx]] ?? "UNKNOWN"],
1056 |                 ["Flame Length", `${(snapshot.flameLengthM?.[selIdx] ?? 0).toFixed(1)} m`],
1057 |                 ["Intensity", `${snapshot.intensities[selIdx]} kW/m`],
1058 |                 ["Remaining Fuel", `${snapshot.remainingFuel[selIdx]} kg/m²`],
1059 |                 ["Suppression", `${snapshot.suppressionEffect[selIdx]}%`],
1060 |                 ["Ignition Risk", `${((effectiveRiskLayer[selIdx] ?? 0) * 100).toFixed(1)}%`],
1061 |                 ["Fine Fuel MC", `${(snapshot.summary.avgFineFuelMoisturePct ?? 0).toFixed(1)}% avg`],
1062 |                 ["Mode", `Live Lab (${interactionMode})`],
1063 |               ].map(([k, v]) => (
1064 |                 <div
1065 |                   key={k}
1066 |                   className="flex items-start justify-between gap-2 border-b border-[var(--rule)] pb-1"
1067 |                 >
1068 |                   <dt className="text-[var(--ink-muted)] shrink-0">{k}</dt>
1069 |                   <dd className="font-mono tnum text-right text-[var(--ink)] break-words">{v}</dd>
1070 |                 </div>
1071 |               ))}
1072 |             </dl>
1073 |           ) : (
1074 |             <p className="text-xs text-[var(--ink-muted)]">
1075 |               Click any cell on the 2D map or 3D terrain to inspect attributes.
1076 |             </p>
1077 |           )}
1078 | 
1079 |           <div className="mt-4 pt-3 border-t border-[var(--rule)] space-y-1 text-[11px] font-mono tnum text-[var(--ink-muted)]">
1080 |             <div className="flex justify-between">
1081 |               <span>Wind</span>
1082 |               <span className="text-[var(--ink)]">
1083 |                 {snapshot.summary.windSpeedMps} m/s from {snapshot.summary.windFromDeg}°
1084 |               </span>
1085 |             </div>
1086 |             <div className="flex justify-between">
1087 |               <span>Active Burning</span>
1088 |               <span className="text-[var(--fire)]">{snapshot.summary.burningCells} cells</span>
1089 |             </div>
1090 |             <div className="flex justify-between">
1091 |               <span>Crown / Torching</span>
1092 |               <span className="text-amber-400">
1093 |                 {snapshot.summary.crownCells ?? 0} / {snapshot.summary.torchingCells ?? 0}
1094 |               </span>
1095 |             </div>
1096 |             <div className="flex justify-between">
1097 |               <span>Max Flame Len</span>
1098 |               <span className="text-[var(--ink)]">
1099 |                 {(snapshot.summary.maxFlameLengthM ?? 0).toFixed(2)} m
1100 |               </span>
1101 |             </div>
1102 |             <div className="flex justify-between">
1103 |               <span>Spot Fires</span>
1104 |               <span className="text-yellow-300">{snapshot.summary.spotFireCount ?? 0}</span>
1105 |             </div>
1106 |             <div className="flex justify-between">
1107 |               <span>Plume Top</span>
1108 |               <span className="text-[var(--ink)]">{snapshot.summary.plumeTopM ?? 0} m</span>
1109 |             </div>
1110 |             <div className="flex justify-between">
1111 |               <span>VPD / L:B</span>
1112 |               <span className="text-[var(--ink)]">
1113 |                 {(snapshot.summary.vpdKpa ?? 0).toFixed(2)} kPa / {(snapshot.summary.lengthToBreadthRatio ?? 1).toFixed(2)}
1114 |               </span>
1115 |             </div>
1116 |             <div className="flex justify-between">
1117 |               <span>Total FRP</span>
1118 |               <span className="text-[var(--fire)]">{(snapshot.summary.totalFrpMw ?? 0).toFixed(0)} MW</span>
1119 |             </div>
1120 |             <div className="flex justify-between">
1121 |               <span>Cell Regime</span>
1122 |               <span className="text-[var(--ink)]">
1123 |                 {CROWN_LABELS[snapshot.crownState?.[selIdx] ?? 0]}
1124 |               </span>
1125 |             </div>
1126 |             <div className="flex justify-between">
1127 |               <span>Smolder / Ret.</span>
1128 |               <span className="text-[var(--ink)]">
1129 |                 {snapshot.smolderHeat?.[selIdx] ?? 0}% / {snapshot.retardantLevel?.[selIdx] ?? 0}%
1130 |               </span>
1131 |             </div>
1132 |             <div className="flex justify-between">
1133 |               <span>Suppressed</span>
1134 |               <span className="text-[var(--sage-strong)]">
1135 |                 {snapshot.summary.suppressedCells} cells
1136 |               </span>
1137 |             </div>
1138 |             <div className="flex justify-between">
1139 |               <span>State Hash</span>
1140 |               <span>{snapshot.summary.stateHash.slice(0, 10)}</span>
1141 |             </div>
1142 |           </div>
1143 |         </section>
1144 |       </div>
1145 |     </div>
1146 |   );
1147 | }
1148 | 
```
