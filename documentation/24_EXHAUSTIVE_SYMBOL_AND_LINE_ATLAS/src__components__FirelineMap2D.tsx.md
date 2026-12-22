# Line-by-Line Atlas: `src/components/FirelineMap2D.tsx`

- **File**: [`src/components/FirelineMap2D.tsx`](../../src/components/FirelineMap2D.tsx)
- **Total Lines**: `739`
- **Imports**: `6` · **Types/Interfaces/Enums**: `3` · **Functions/Classes/Components**: `2` · **Constants**: `1`



## Imports
- `L1–L1`: `import React, { useEffect, useRef, useState } from "react";`
- `L2–L2`: `import { Download } from "lucide-react";`
- `L3–L10`: `import {   DatasetVersion,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   TickSnapshot,   UnitState, } from "../core/contracts";`
- `L11–L11`: `import type { AccessCorridor } from "../core/dispatch";`
- `L12–L20`: `import {   DEFAULT_FLUID_PARAMS,   type FluidParams,   createFluidSolver,   resetFluidSolver,   sampleFluidVelocity,   setFluidTerrainObstacles, `
- `L21–L21`: `import { cellIndex } from "../core/rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L79–L86` | `VEG_SAGE_RGB` | `const VEG_SAGE_RGB: Record<number, [number, number, number]> = {` |

## Types, Interfaces & Enums
### export type `BaseLayerType` (`L23–L30`)
```ts
export type BaseLayerType =
  | "vegetation"
  | "elevation"
  | "slope"
  | "moisture"
  | "risk"
```

### export interface `OverlayFlags` (`L32–L43`)
- **Body (10 lines)**: `fireState: boolean;`, `suppression: boolean;`, `roads: boolean;`, `water: boolean;`, `assets: boolean;`, `units: boolean;`, `routes: boolean;`, `wind: boolean;`, `gridLines: boolean;`, `corridors?: boolean;`

### interface `FirelineMap2DProps` (`L45–L63`)
- **Body (17 lines)**: `dataset: DatasetVersion;`, `snapshot: TickSnapshot;`, `riskLayer: number[];`, `baseLayer: BaseLayerType;`, `overlays: OverlayFlags;`, `selectedCell: GridCoord \| null;`, `onSelectCell: (coord: GridCoord) => void;`, `dark: boolean;`, `corridors?: AccessCorridor[];`, `dnbrGrid?: number[];`, `maxWidthClass?: string;`, `secondaryIgnition?: GridCoord \| null;`, `previousWindFromDeg?: number \| null;`, `interactionMode?: "inspect" \| "ignite" \| "retardant" \| "w`, `onInteractCell?: (coord: GridCoord, mode: "inspect" \| "igni`, `enableFluid?: boolean;`, `fluidParams?: Partial<FluidParams> \| null;`

## Function, Class & Component Breakdown
### function `lerpRgb` (`L65–L76`, 12 lines)
```ts
function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number]
```
- **Calls**: `max`, `min`, `round`

### export function `FirelineMap2D` (`L88–L106`, 19 lines)
```ts
export function FirelineMap2D(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import React, { useEffect, useRef, useState } from "react";
   2 | import { Download } from "lucide-react";
   3 | import {
   4 |   DatasetVersion,
   5 |   GRID_HEIGHT,
   6 |   GRID_WIDTH,
   7 |   GridCoord,
   8 |   TickSnapshot,
   9 |   UnitState,
  10 | } from "../core/contracts";
  11 | import type { AccessCorridor } from "../core/dispatch";
  12 | import {
  13 |   DEFAULT_FLUID_PARAMS,
  14 |   type FluidParams,
  15 |   createFluidSolver,
  16 |   resetFluidSolver,
  17 |   sampleFluidVelocity,
  18 |   setFluidTerrainObstacles,
  19 |   stepFluidSolver,
  20 | } from "../core/fluidSolver";
  21 | import { cellIndex } from "../core/rng";
  22 | 
  23 | export type BaseLayerType =
  24 |   | "vegetation"
  25 |   | "elevation"
  26 |   | "slope"
  27 |   | "moisture"
  28 |   | "risk"
  29 |   | "arrival"
  30 |   | "dnbr";
  31 | 
  32 | export interface OverlayFlags {
  33 |   fireState: boolean;
  34 |   suppression: boolean;
  35 |   roads: boolean;
  36 |   water: boolean;
  37 |   assets: boolean;
  38 |   units: boolean;
  39 |   routes: boolean;
  40 |   wind: boolean;
  41 |   gridLines: boolean;
  42 |   corridors?: boolean;
  43 | }
  44 | 
  45 | interface FirelineMap2DProps {
  46 |   dataset: DatasetVersion;
  47 |   snapshot: TickSnapshot;
  48 |   riskLayer: number[];
  49 |   baseLayer: BaseLayerType;
  50 |   overlays: OverlayFlags;
  51 |   selectedCell: GridCoord | null;
  52 |   onSelectCell: (coord: GridCoord) => void;
  53 |   dark: boolean;
  54 |   corridors?: AccessCorridor[];
  55 |   dnbrGrid?: number[];
  56 |   maxWidthClass?: string;
  57 |   secondaryIgnition?: GridCoord | null;
  58 |   previousWindFromDeg?: number | null;
  59 |   interactionMode?: "inspect" | "ignite" | "retardant" | "water" | "fireline";
  60 |   onInteractCell?: (coord: GridCoord, mode: "inspect" | "ignite" | "retardant" | "water" | "fireline") => void;
  61 |   enableFluid?: boolean;
  62 |   fluidParams?: Partial<FluidParams> | null;
  63 | }
  64 | 
  65 | function lerpRgb(
  66 |   a: [number, number, number],
  67 |   b: [number, number, number],
  68 |   t: number,
  69 | ): [number, number, number] {
  70 |   const tt = Math.max(0, Math.min(1, t));
  71 |   return [
  72 |     Math.round(a[0] + (b[0] - a[0]) * tt),
  73 |     Math.round(a[1] + (b[1] - a[1]) * tt),
  74 |     Math.round(a[2] + (b[2] - a[2]) * tt),
  75 |   ];
  76 | }
  77 | 
  78 | // Cartographic sage / green-gray palette per vegetation class (zero garish rainbow tones)
  79 | const VEG_SAGE_RGB: Record<number, [number, number, number]> = {
  80 |   0: [48, 56, 48], // water/non-burnable handled separately
  81 |   1: [164, 173, 152], // grass / dry meadow
  82 |   2: [122, 136, 114], // shrubland
  83 |   3: [82, 99, 78], // eucalyptus / plantation
  84 |   4: [56, 72, 54], // dense shola forest
  85 |   5: [148, 153, 144], // rock / barren
  86 | };
  87 | 
  88 | export function FirelineMap2D({
  89 |   dataset,
  90 |   snapshot,
  91 |   riskLayer,
  92 |   baseLayer,
  93 |   overlays,
  94 |   selectedCell,
  95 |   onSelectCell,
  96 |   dark,
  97 |   corridors,
  98 |   dnbrGrid,
  99 |   maxWidthClass = "max-w-[540px]",
 100 |   secondaryIgnition = null,
 101 |   previousWindFromDeg = null,
 102 |   interactionMode = "inspect",
 103 |   onInteractCell,
 104 |   enableFluid = true,
 105 |   fluidParams = null,
 106 | }: FirelineMap2DProps) {
 107 |   const canvasRef = useRef<HTMLCanvasElement>(null);
 108 |   const fluidCanvasRef = useRef<HTMLCanvasElement>(null);
 109 |   const [hoverCell, setHoverCell] = useState<GridCoord | null>(null);
 110 |   const fluidInputsRef = useRef({ dataset, snapshot, overlays, enableFluid, fluidParams, dark });
 111 |   fluidInputsRef.current = { dataset, snapshot, overlays, enableFluid, fluidParams, dark };
 112 | 
 113 |   useEffect(() => {
 114 |     const canvas = canvasRef.current;
 115 |     if (!canvas) return;
 116 |     const ctx = canvas.getContext("2d");
 117 |     if (!ctx) return;
 118 | 
 119 |     const size = 640;
 120 |     const cellPx = size / GRID_WIDTH;
 121 |     canvas.width = size;
 122 |     canvas.height = size;
 123 | 
 124 |     const minElev = Math.min(...dataset.elevation);
 125 |     const maxElev = Math.max(...dataset.elevation);
 126 |     const elevRange = Math.max(1, maxElev - minElev);
 127 |     const baseTime = snapshot.simulatedMinutes;
 128 | 
 129 |     // 1. Base raster (monochrome + subtle sage gray-green terrain + singular fire orange)
 130 |     for (let r = 0; r < GRID_HEIGHT; r++) {
 131 |       for (let c = 0; c < GRID_WIDTH; c++) {
 132 |         const idx = cellIndex(r, c);
 133 |         let rgb: [number, number, number] = dark ? [22, 26, 22] : [228, 232, 224];
 134 | 
 135 |         if (baseLayer === "vegetation") {
 136 |           const vegCode = dataset.vegetation[idx];
 137 |           rgb = VEG_SAGE_RGB[vegCode] ?? (dark ? [72, 84, 70] : [140, 152, 134]);
 138 |           if (dark) {
 139 |             rgb = lerpRgb([18, 22, 18], rgb, 0.72);
 140 |           } else {
 141 |             rgb = lerpRgb(rgb, [238, 240, 234], 0.25);
 142 |           }
 143 |           // Subtle topographic hillshade relief
 144 |           const eR = dataset.elevation[cellIndex(r, Math.min(63, c + 1))];
 145 |           const eD = dataset.elevation[cellIndex(Math.min(63, r + 1), c)];
 146 |           const shade = Math.max(-24, Math.min(24, (dataset.elevation[idx] - (eR + eD) * 0.5) * 0.55));
 147 |           rgb = [
 148 |             Math.max(0, Math.min(255, Math.round(rgb[0] + shade))),
 149 |             Math.max(0, Math.min(255, Math.round(rgb[1] + shade))),
 150 |             Math.max(0, Math.min(255, Math.round(rgb[2] + shade))),
 151 |           ];
 152 |         } else if (baseLayer === "elevation") {
 153 |           const t = (dataset.elevation[idx] - minElev) / elevRange;
 154 |           rgb = dark
 155 |             ? lerpRgb([16, 20, 16], [198, 204, 194], t)
 156 |             : lerpRgb([72, 86, 70], [240, 242, 236], t);
 157 |         } else if (baseLayer === "slope") {
 158 |           const t = Math.min(1, dataset.slopeDeg[idx] / 42);
 159 |           rgb = dark
 160 |             ? lerpRgb([20, 24, 20], [225, 228, 220], t)
 161 |             : lerpRgb([232, 235, 228], [46, 52, 46], t);
 162 |         } else if (baseLayer === "moisture") {
 163 |           const t = Math.min(1, dataset.fuelMoisture[idx]);
 164 |           rgb = lerpRgb([145, 118, 96], [78, 108, 86], t);
 165 |         } else if (baseLayer === "risk") {
 166 |           const v = riskLayer[idx] ?? 0;
 167 |           rgb =
 168 |             v < 0.55
 169 |               ? lerpRgb(dark ? [20, 24, 20] : [228, 232, 224], [120, 130, 116], v / 0.55)
 170 |               : lerpRgb([120, 130, 116], [234, 88, 12], (v - 0.55) / 0.45);
 171 |         } else if (baseLayer === "arrival") {
 172 |           const eta = snapshot.arrivalTimeMin[idx];
 173 |           if (eta === null) {
 174 |             rgb = dark ? [18, 22, 18] : [230, 233, 226];
 175 |           } else {
 176 |             const delta = Math.max(0, eta - baseTime);
 177 |             const t = Math.min(1, delta / 180);
 178 |             rgb = lerpRgb([234, 88, 12], dark ? [58, 70, 56] : [188, 198, 184], t);
 179 |           }
 180 |         } else if (baseLayer === "dnbr") {
 181 |           const d = dnbrGrid?.[idx] ?? 0;
 182 |           if (d < 0.1) rgb = dark ? [24, 30, 24] : [222, 228, 218];
 183 |           else if (d < 0.27) rgb = [110, 126, 106];
 184 |           else if (d < 0.44) rgb = [166, 140, 114];
 185 |           else if (d < 0.66) rgb = [212, 104, 42];
 186 |           else rgb = [234, 88, 12];
 187 |         }
 188 | 
 189 |         // Water reservoirs (deep cool gray-sage slate)
 190 |         if (overlays.water && dataset.waterSources[idx] === 1) {
 191 |           rgb = dark ? [38, 48, 44] : [102, 118, 112];
 192 |         }
 193 | 
 194 |         // Road network (crisp neutral stone line)
 195 |         if (overlays.roads && dataset.roads[idx] === 1) {
 196 |           rgb = dark ? lerpRgb(rgb, [196, 200, 192], 0.5) : lerpRgb(rgb, [24, 28, 24], 0.42);
 197 |         }
 198 | 
 199 |         // Suppression footprint (distinct pale sage-white retardant/water line)
 200 |         if (overlays.suppression && snapshot.suppressionEffect[idx] > 8) {
 201 |           const eff = Math.min(1, snapshot.suppressionEffect[idx] / 100);
 202 |           rgb = lerpRgb(rgb, dark ? [216, 230, 214] : [48, 72, 48], 0.35 + eff * 0.45);
 203 |         }
 204 | 
 205 |         // Phos-Chek aerial retardant strip (distinctive coral-pink barrier)
 206 |         const ret = snapshot.retardantLevel ? snapshot.retardantLevel[idx] : 0;
 207 |         if (overlays.suppression && ret > 15 && snapshot.fireStates[idx] !== 3) {
 208 |           rgb = lerpRgb(rgb, [244, 114, 182], Math.min(0.68, ret / 105));
 209 |         }
 210 | 
 211 |         // Authoritative fire state overlay (singular Fire Orange accent + crown/smolder phases)
 212 |         if (overlays.fireState) {
 213 |           const fs = snapshot.fireStates[idx];
 214 |           if (fs === 3) {
 215 |             // BURNED char with residual smoldering ember rim
 216 |             const sm = snapshot.smolderHeat ? snapshot.smolderHeat[idx] / 100 : 0;
 217 |             rgb = dark ? [16, 16, 16] : [42, 44, 42];
 218 |             if (sm > 0.08) {
 219 |               rgb = lerpRgb(rgb, [217, 70, 12], Math.min(0.7, sm * 0.65));
 220 |             }
 221 |           } else if (fs === 2) {
 222 |             // BURNING active front (bright gold-white core for active crown fire!)
 223 |             const cr = snapshot.crownState ? snapshot.crownState[idx] : 1;
 224 |             const inten = Math.min(1, snapshot.intensities[idx] / 2600);
 225 |             rgb =
 226 |               cr >= 3
 227 |                 ? [254, 240, 138]
 228 |                 : cr === 2
 229 |                   ? lerpRgb([234, 88, 12], [253, 186, 116], 0.58)
 230 |                   : lerpRgb([234, 88, 12], [251, 146, 60], inten * 0.72);
 231 |           } else if (fs === 1) {
 232 |             // IGNITED
 233 |             rgb = [253, 186, 116];
 234 |           }
 235 |         }
 236 | 
 237 |         ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
 238 |         ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx);
 239 | 
 240 |         // Topographic 50 m contour isolines on dry terrain
 241 |         if (baseLayer === "vegetation" && dataset.waterSources[idx] === 0 && overlays.gridLines) {
 242 |           const b0 = Math.floor(dataset.elevation[idx] / 50);
 243 |           if (c < GRID_WIDTH - 1 && Math.floor(dataset.elevation[cellIndex(r, c + 1)] / 50) !== b0) {
 244 |             ctx.fillStyle = dark ? "rgba(244,244,240,0.14)" : "rgba(10,11,10,0.14)";
 245 |             ctx.fillRect((c + 1) * cellPx - 0.8, r * cellPx, 1, cellPx);
 246 |           }
 247 |           if (r < GRID_HEIGHT - 1 && Math.floor(dataset.elevation[cellIndex(r + 1, c)] / 50) !== b0) {
 248 |             ctx.fillStyle = dark ? "rgba(244,244,240,0.14)" : "rgba(10,11,10,0.14)";
 249 |             ctx.fillRect(c * cellPx, (r + 1) * cellPx - 0.8, cellPx, 1);
 250 |           }
 251 |         }
 252 |       }
 253 |     }
 254 | 
 255 |     // 1b. Curved ballistic ember spotting arcs (Albini 1979 deterministic spots)
 256 |     if (overlays.fireState && snapshot.spottingEvents && snapshot.spottingEvents.length > 0) {
 257 |       const recent = snapshot.spottingEvents.slice(-16);
 258 |       ctx.save();
 259 |       for (const sp of recent) {
 260 |         const x0 = (sp.from.col + 0.5) * cellPx;
 261 |         const y0 = (sp.from.row + 0.5) * cellPx;
 262 |         const x2 = (sp.to.col + 0.5) * cellPx;
 263 |         const y2 = (sp.to.row + 0.5) * cellPx;
 264 |         const cx = (x0 + x2) * 0.5;
 265 |         const cy = (y0 + y2) * 0.5 - Math.min(36, Math.hypot(x2 - x0, y2 - y0) * 0.28);
 266 |         ctx.strokeStyle = "rgba(253,224,71,0.78)";
 267 |         ctx.lineWidth = 1.4;
 268 |         ctx.setLineDash([4, 3]);
 269 |         ctx.beginPath();
 270 |         ctx.moveTo(x0, y0);
 271 |         ctx.quadraticCurveTo(cx, cy, x2, y2);
 272 |         ctx.stroke();
 273 |         ctx.setLineDash([]);
 274 |         ctx.fillStyle = "#fde047";
 275 |         ctx.beginPath();
 276 |         ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
 277 |         ctx.fill();
 278 |       }
 279 |       ctx.restore();
 280 |     }
 281 | 
 282 |     // 2. Cartographic hairline grid lines (every 8 cells = 800 m)
 283 |     if (overlays.gridLines) {
 284 |       ctx.strokeStyle = dark ? "rgba(244,244,240,0.09)" : "rgba(10,11,10,0.1)";
 285 |       ctx.lineWidth = 1;
 286 |       for (let i = 0; i <= GRID_WIDTH; i += 8) {
 287 |         const p = Math.round(i * cellPx) + 0.5;
 288 |         ctx.beginPath();
 289 |         ctx.moveTo(p, 0);
 290 |         ctx.lineTo(p, size);
 291 |         ctx.stroke();
 292 |         ctx.beginPath();
 293 |         ctx.moveTo(0, p);
 294 |         ctx.lineTo(size, p);
 295 |         ctx.stroke();
 296 |       }
 297 |     }
 298 | 
 299 |     // 3. Wind direction vectors
 300 |     if (overlays.wind) {
 301 |       const toRad = (((snapshot.summary.windFromDeg + 180) % 360) - 90) * (Math.PI / 180);
 302 |       const len = 12 + Math.min(10, snapshot.summary.windSpeedMps * 0.7);
 303 |       ctx.strokeStyle = dark ? "rgba(244,244,240,0.34)" : "rgba(10,11,10,0.32)";
 304 |       ctx.lineWidth = 1.1;
 305 |       for (let r = 6; r < GRID_HEIGHT; r += 10) {
 306 |         for (let c = 6; c < GRID_WIDTH; c += 10) {
 307 |           const x = (c + 0.5) * cellPx;
 308 |           const y = (r + 0.5) * cellPx;
 309 |           const x2 = x + Math.cos(toRad) * len;
 310 |           const y2 = y + Math.sin(toRad) * len;
 311 |           ctx.beginPath();
 312 |           ctx.moveTo(x, y);
 313 |           ctx.lineTo(x2, y2);
 314 |           ctx.stroke();
 315 |           ctx.beginPath();
 316 |           ctx.moveTo(x2, y2);
 317 |           ctx.lineTo(x2 - Math.cos(toRad - 0.5) * 4, y2 - Math.sin(toRad - 0.5) * 4);
 318 |           ctx.moveTo(x2, y2);
 319 |           ctx.lineTo(x2 - Math.cos(toRad + 0.5) * 4, y2 - Math.sin(toRad + 0.5) * 4);
 320 |           ctx.stroke();
 321 |         }
 322 |       }
 323 |     }
 324 | 
 325 |     // 4. Safe Firefighter Ingress/Egress Corridors (Earth Intelligence overlay)
 326 |     if (overlays.corridors && corridors && corridors.length > 0) {
 327 |       corridors.forEach((cor, idx) => {
 328 |         if (cor.route.length < 2) return;
 329 |         ctx.save();
 330 |         ctx.strokeStyle =
 331 |           cor.status === "CLEAR"
 332 |             ? dark
 333 |               ? "#f4f4f0"
 334 |               : "#0a0b0a"
 335 |             : cor.status === "CAUTION"
 336 |               ? "#8aa288"
 337 |               : "#656d64";
 338 |         ctx.lineWidth = idx === 0 ? 2.6 : 1.7;
 339 |         ctx.setLineDash(idx === 0 ? [] : [6, 4]);
 340 |         ctx.beginPath();
 341 |         cor.route.forEach((pt, i) => {
 342 |           const x = (pt.col + 0.5) * cellPx;
 343 |           const y = (pt.row + 0.5) * cellPx;
 344 |           if (i === 0) ctx.moveTo(x, y);
 345 |           else ctx.lineTo(x, y);
 346 |         });
 347 |         ctx.stroke();
 348 |         ctx.setLineDash([]);
 349 | 
 350 |         // Staging gate marker
 351 |         const sx = (cor.start.col + 0.5) * cellPx;
 352 |         const sy = (cor.start.row + 0.5) * cellPx;
 353 |         ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
 354 |         ctx.strokeStyle = dark ? "#080908" : "#f6f6f3";
 355 |         ctx.lineWidth = 1.5;
 356 |         ctx.beginPath();
 357 |         ctx.arc(sx, sy, 5, 0, Math.PI * 2);
 358 |         ctx.fill();
 359 |         ctx.stroke();
 360 |         ctx.restore();
 361 |       });
 362 |     }
 363 | 
 364 |     // 5. Protected assets
 365 |     if (overlays.assets) {
 366 |       for (const a of dataset.assets) {
 367 |         const x = (a.col + 0.5) * cellPx;
 368 |         const y = (a.row + 0.5) * cellPx;
 369 |         ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
 370 |         ctx.strokeStyle = dark ? "#080908" : "#ffffff";
 371 |         ctx.lineWidth = 1.5;
 372 |         ctx.beginPath();
 373 |         ctx.rect(x - 4, y - 4, 8, 8);
 374 |         ctx.fill();
 375 |         ctx.stroke();
 376 | 
 377 |         ctx.font = "600 9px 'Inter', sans-serif";
 378 |         const label = a.name.split(" ")[0];
 379 |         ctx.fillStyle = dark ? "rgba(8,9,8,0.82)" : "rgba(255,255,255,0.88)";
 380 |         ctx.fillRect(x + 7, y - 6, ctx.measureText(label).width + 6, 12);
 381 |         ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
 382 |         ctx.fillText(label, x + 10, y + 3);
 383 |       }
 384 |     }
 385 | 
 386 |     // 6. Operational unit A* routes
 387 |     if (overlays.routes) {
 388 |       for (const u of snapshot.units) {
 389 |         if (!u.route || u.route.length < 2) continue;
 390 |         ctx.strokeStyle = dark ? "#f4f4f0" : "#0a0b0a";
 391 |         ctx.lineWidth = 1.8;
 392 |         ctx.setLineDash([4, 3]);
 393 |         ctx.beginPath();
 394 |         u.route.slice(u.routeIndex).forEach((pt, i) => {
 395 |           const x = (pt.col + 0.5) * cellPx;
 396 |           const y = (pt.row + 0.5) * cellPx;
 397 |           if (i === 0) ctx.moveTo(x, y);
 398 |           else ctx.lineTo(x, y);
 399 |         });
 400 |         ctx.stroke();
 401 |         ctx.setLineDash([]);
 402 |       }
 403 |     }
 404 | 
 405 |     // 7. Operational units (monochrome crisp circular beacons, orange border only when actively suppressing)
 406 |     if (overlays.units) {
 407 |       for (const u of snapshot.units) {
 408 |         const x = (u.position.col + 0.5) * cellPx;
 409 |         const y = (u.position.row + 0.5) * cellPx;
 410 |         const isFailed = Boolean(u.failed) || u.state === UnitState.UNAVAILABLE;
 411 |         const fill = isFailed
 412 |           ? "#7f1d1d"
 413 |           : u.state === UnitState.SUPPRESSING
 414 |             ? "#ea580c"
 415 |             : u.state === UnitState.COOLDOWN
 416 |               ? "#656d64"
 417 |               : dark
 418 |                 ? "#f4f4f0"
 419 |                 : "#0a0b0a";
 420 |         ctx.fillStyle = fill;
 421 |         ctx.strokeStyle = isFailed ? "#ef4444" : dark ? "#080908" : "#ffffff";
 422 |         ctx.lineWidth = isFailed ? 2.2 : 1.8;
 423 |         ctx.beginPath();
 424 |         ctx.arc(x, y, 6.5, 0, Math.PI * 2);
 425 |         ctx.fill();
 426 |         ctx.stroke();
 427 | 
 428 |         ctx.font = "600 8px 'JetBrains Mono', monospace";
 429 |         ctx.fillStyle =
 430 |           isFailed || u.state === UnitState.SUPPRESSING
 431 |             ? "#ffffff"
 432 |             : dark && fill === "#f4f4f0"
 433 |               ? "#080908"
 434 |               : "#ffffff";
 435 |         ctx.textAlign = "center";
 436 |         ctx.textBaseline = "middle";
 437 |         ctx.fillText(isFailed ? "X" : u.unitId.replace("UNIT-0", ""), x, y + 0.5);
 438 |         ctx.textAlign = "left";
 439 |         ctx.textBaseline = "alphabetic";
 440 |       }
 441 |     }
 442 | 
 443 |     // 7b. Wind Shift disruption overlays (secondary ignition ring + previous wind ghost vector)
 444 |     if (secondaryIgnition) {
 445 |       const sx = (secondaryIgnition.col + 0.5) * cellPx;
 446 |       const sy = (secondaryIgnition.row + 0.5) * cellPx;
 447 |       ctx.strokeStyle = "#f97316";
 448 |       ctx.lineWidth = 2;
 449 |       ctx.setLineDash([3, 2]);
 450 |       ctx.beginPath();
 451 |       ctx.arc(sx, sy, 12, 0, Math.PI * 2);
 452 |       ctx.stroke();
 453 |       ctx.setLineDash([]);
 454 |       ctx.font = "700 9px 'JetBrains Mono', monospace";
 455 |       ctx.fillStyle = "#f97316";
 456 |       ctx.fillText("2ND IGN", sx + 14, sy + 3);
 457 |     }
 458 | 
 459 |     if (previousWindFromDeg !== null && overlays.wind) {
 460 |       const cx = size - 54;
 461 |       const cy = 54;
 462 |       const prevToRad = (((previousWindFromDeg + 180) % 360) * Math.PI) / 180;
 463 |       const dx = Math.sin(prevToRad) * 28;
 464 |       const dy = -Math.cos(prevToRad) * 28;
 465 |       ctx.strokeStyle = dark ? "rgba(244,244,240,0.45)" : "rgba(10,11,10,0.45)";
 466 |       ctx.lineWidth = 1.6;
 467 |       ctx.setLineDash([3, 3]);
 468 |       ctx.beginPath();
 469 |       ctx.moveTo(cx - dx * 0.5, cy - dy * 0.5);
 470 |       ctx.lineTo(cx + dx * 0.8, cy + dy * 0.8);
 471 |       ctx.stroke();
 472 |       ctx.setLineDash([]);
 473 |       ctx.font = "600 8px 'JetBrains Mono', monospace";
 474 |       ctx.fillStyle = dark ? "rgba(244,244,240,0.6)" : "rgba(10,11,10,0.6)";
 475 |       ctx.textAlign = "center";
 476 |       ctx.fillText(`PREV ${Math.round(previousWindFromDeg)}°`, cx, cy + 38);
 477 |       ctx.textAlign = "left";
 478 |     }
 479 | 
 480 |     // 8. Selected & hover crosshairs
 481 |     if (selectedCell) {
 482 |       ctx.strokeStyle = "#f97316";
 483 |       ctx.lineWidth = 2;
 484 |       ctx.strokeRect(selectedCell.col * cellPx, selectedCell.row * cellPx, cellPx, cellPx);
 485 |     }
 486 |     if (hoverCell) {
 487 |       ctx.strokeStyle = dark ? "rgba(244,244,240,0.85)" : "rgba(10,11,10,0.85)";
 488 |       ctx.lineWidth = 1.2;
 489 |       ctx.strokeRect(hoverCell.col * cellPx, hoverCell.row * cellPx, cellPx, cellPx);
 490 |     }
 491 |   }, [dataset, snapshot, riskLayer, baseLayer, overlays, selectedCell, hoverCell, dark, corridors, dnbrGrid, secondaryIgnition, previousWindFromDeg]);
 492 | 
 493 |   useEffect(() => {
 494 |     const fCanvas = fluidCanvasRef.current;
 495 |     if (!fCanvas) return;
 496 |     const fCtx = fCanvas.getContext("2d");
 497 |     if (!fCtx) return;
 498 | 
 499 |     const size = 640;
 500 |     fCanvas.width = size;
 501 |     fCanvas.height = size;
 502 |     const off = document.createElement("canvas");
 503 |     off.width = GRID_WIDTH;
 504 |     off.height = GRID_HEIGHT;
 505 |     const offCtx = off.getContext("2d")!;
 506 |     const img = offCtx.createImageData(GRID_WIDTH, GRID_HEIGHT);
 507 | 
 508 |     const fluid = createFluidSolver(GRID_WIDTH, GRID_HEIGHT);
 509 |     setFluidTerrainObstacles(fluid, fluidInputsRef.current.dataset.elevation);
 510 |     let lastDsId = fluidInputsRef.current.dataset.datasetVersionId;
 511 | 
 512 |     const streamPts = new Float32Array(42 * 2);
 513 |     for (let i = 0; i < 42; i++) {
 514 |       streamPts[i * 2] = ((i * 19.3) % (GRID_WIDTH - 2)) + 1;
 515 |       streamPts[i * 2 + 1] = ((i * 37.7) % (GRID_HEIGHT - 2)) + 1;
 516 |     }
 517 | 
 518 |     let rafId = 0;
 519 |     let lastNow = performance.now();
 520 |     let disposed = false;
 521 | 
 522 |     const loop = (now: number) => {
 523 |       if (disposed) return;
 524 |       const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) * 0.001));
 525 |       lastNow = now;
 526 |       const { dataset: ds, snapshot: snap, overlays: ov, enableFluid: fOn, fluidParams: fp, dark: isDark } = fluidInputsRef.current;
 527 | 
 528 |       if (!fOn || !ov.fireState) {
 529 |         fCtx.clearRect(0, 0, size, size);
 530 |         rafId = requestAnimationFrame(loop);
 531 |         return;
 532 |       }
 533 |       if (ds.datasetVersionId !== lastDsId) {
 534 |         setFluidTerrainObstacles(fluid, ds.elevation);
 535 |         resetFluidSolver(fluid);
 536 |         lastDsId = ds.datasetVersionId;
 537 |       }
 538 | 
 539 |       const aerialList = snap.units
 540 |         .filter((u) => u.movementProfile === "AERIAL" && !u.failed)
 541 |         .map((u) => ({ row: u.position.row, col: u.position.col, suppressing: u.state === UnitState.SUPPRESSING }));
 542 | 
 543 |       stepFluidSolver(
 544 |         fluid,
 545 |         {
 546 |           fireStates: snap.fireStates,
 547 |           intensities: snap.intensities,
 548 |           crownState: snap.crownState,
 549 |           smolderHeat: snap.smolderHeat,
 550 |           retardantLevel: snap.retardantLevel,
 551 |           windSpeedMps: snap.summary.windSpeedMps,
 552 |           windFromDeg: snap.summary.windFromDeg,
 553 |           activeAerialUnits: aerialList,
 554 |         },
 555 |         dt,
 556 |         { ...DEFAULT_FLUID_PARAMS, pressureIterations: 8, ...(fp ?? {}) },
 557 |       );
 558 | 
 559 |       for (let i = 0; i < fluid.size; i++) {
 560 |         const fg = fluid.fuelGas[i];
 561 |         const tmp = fluid.temperature[i];
 562 |         const smk = fluid.smoke[i];
 563 |         const mist = fluid.coolantMist[i];
 564 |         const p = i * 4;
 565 |         if (fg > 0.08 || tmp > 0.12) {
 566 |           const heat = Math.min(1, fg * 0.55 + tmp * 0.45);
 567 |           img.data[p] = 255;
 568 |           img.data[p + 1] = Math.round(95 + heat * 145);
 569 |           img.data[p + 2] = Math.round(heat > 0.72 ? 120 * heat : 20);
 570 |           img.data[p + 3] = Math.round(Math.min(170, heat * 175));
 571 |         } else if (smk > 0.08) {
 572 |           const s = Math.min(1, smk * 0.65);
 573 |           const shade = isDark ? Math.round(110 + s * 65) : Math.round(70 + s * 55);
 574 |           img.data[p] = shade;
 575 |           img.data[p + 1] = shade;
 576 |           img.data[p + 2] = shade;
 577 |           img.data[p + 3] = Math.round(Math.min(135, s * 135));
 578 |         } else if (mist > 0.12) {
 579 |           img.data[p] = 244;
 580 |           img.data[p + 1] = 114;
 581 |           img.data[p + 2] = 182;
 582 |           img.data[p + 3] = Math.round(Math.min(110, mist * 95));
 583 |         } else {
 584 |           img.data[p + 3] = 0;
 585 |         }
 586 |       }
 587 |       offCtx.putImageData(img, 0, 0);
 588 |       fCtx.clearRect(0, 0, size, size);
 589 |       fCtx.imageSmoothingEnabled = true;
 590 |       fCtx.drawImage(off, 0, 0, size, size);
 591 | 
 592 |       if (ov.wind) {
 593 |         const cellPx = size / GRID_WIDTH;
 594 |         fCtx.strokeStyle = isDark ? "rgba(255,248,220,0.42)" : "rgba(18,22,18,0.34)";
 595 |         fCtx.lineWidth = 1.2;
 596 |         fCtx.beginPath();
 597 |         for (let i = 0; i < 42; i++) {
 598 |           let gx = streamPts[i * 2];
 599 |           let gy = streamPts[i * 2 + 1];
 600 |           const fv = sampleFluidVelocity(fluid, gx, gy);
 601 |           const x0 = gx * cellPx;
 602 |           const y0 = gy * cellPx;
 603 |           gx += fv.u * dt * 2.2;
 604 |           gy += fv.v * dt * 2.2;
 605 |           if (gx < 1 || gx > GRID_WIDTH - 2 || gy < 1 || gy > GRID_HEIGHT - 2) {
 606 |             gx = ((i * 23.1 + now * 0.01) % (GRID_WIDTH - 2)) + 1;
 607 |             gy = ((i * 41.3 + now * 0.007) % (GRID_HEIGHT - 2)) + 1;
 608 |           } else {
 609 |             const len = Math.max(0.2, Math.hypot(fv.u, fv.v));
 610 |             const tail = Math.min(26, 8 + len * 1.4);
 611 |             fCtx.moveTo(x0, y0);
 612 |             fCtx.lineTo(x0 + (fv.u / len) * tail, y0 + (fv.v / len) * tail);
 613 |           }
 614 |           streamPts[i * 2] = gx;
 615 |           streamPts[i * 2 + 1] = gy;
 616 |         }
 617 |         fCtx.stroke();
 618 |       }
 619 | 
 620 |       rafId = requestAnimationFrame(loop);
 621 |     };
 622 |     rafId = requestAnimationFrame(loop);
 623 |     return () => {
 624 |       disposed = true;
 625 |       cancelAnimationFrame(rafId);
 626 |     };
 627 |   }, []);
 628 | 
 629 |   const toGridCoord = (e: React.MouseEvent<HTMLCanvasElement>): GridCoord | null => {
 630 |     const canvas = canvasRef.current;
 631 |     if (!canvas) return null;
 632 |     const rect = canvas.getBoundingClientRect();
 633 |     const x = (e.clientX - rect.left) / rect.width;
 634 |     const y = (e.clientY - rect.top) / rect.height;
 635 |     const col = Math.max(0, Math.min(GRID_WIDTH - 1, Math.floor(x * GRID_WIDTH)));
 636 |     const row = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.floor(y * GRID_HEIGHT)));
 637 |     return { row, col };
 638 |   };
 639 | 
 640 |   const handleExportPng = () => {
 641 |     const canvas = canvasRef.current;
 642 |     if (!canvas) return;
 643 |     const url = canvas.toDataURL("image/png");
 644 |     const a = document.createElement("a");
 645 |     a.href = url;
 646 |     a.download = `fireline-map-tick-${snapshot.tick}.png`;
 647 |     a.click();
 648 |   };
 649 | 
 650 |   return (
 651 |     <div className="relative flex flex-col items-center justify-start w-full surface-terrain p-3">
 652 |       <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-2.5 text-[11px] font-mono tnum text-[var(--ink-secondary)]">
 653 |         <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
 654 |           <span>64×64 · 100 m/cell · 40.96 km²</span>
 655 |           <span className="text-[var(--rule-strong)]">|</span>
 656 |           <span>{dataset.gridSpec.crs}</span>
 657 |           {hoverCell && (
 658 |             <>
 659 |               <span className="text-[var(--rule-strong)]">|</span>
 660 |               <span className="text-[var(--fire)] font-semibold">
 661 |                 R{String(hoverCell.row).padStart(2, "0")} C{String(hoverCell.col).padStart(2, "0")} ·{" "}
 662 |                 {Math.round(dataset.elevation[cellIndex(hoverCell.row, hoverCell.col)])} m
 663 |               </span>
 664 |             </>
 665 |           )}
 666 |         </div>
 667 |         <button
 668 |           type="button"
 669 |           onClick={handleExportPng}
 670 |           className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] transition-colors cursor-pointer"
 671 |           aria-label="Export 2D map as PNG"
 672 |         >
 673 |           <Download className="w-3 h-3" />
 674 |           Export PNG
 675 |         </button>
 676 |       </div>
 677 | 
 678 |       <div className={`relative w-full ${maxWidthClass} aspect-square`}>
 679 |         <canvas
 680 |           ref={canvasRef}
 681 |           data-testid="fireline-map-2d"
 682 |           onMouseMove={(e) => setHoverCell(toGridCoord(e))}
 683 |           onMouseLeave={() => setHoverCell(null)}
 684 |           onClick={(e) => {
 685 |             const pt = toGridCoord(e);
 686 |             if (!pt) return;
 687 |             onSelectCell(pt);
 688 |             if (interactionMode !== "inspect" && onInteractCell) {
 689 |               onInteractCell(pt, interactionMode);
 690 |             }
 691 |           }}
 692 |           className="w-full h-full cursor-crosshair border border-[var(--rule-strong)] block"
 693 |         />
 694 |         <canvas
 695 |           ref={fluidCanvasRef}
 696 |           className="absolute inset-0 w-full h-full pointer-events-none"
 697 |           aria-hidden="true"
 698 |         />
 699 |       </div>
 700 | 
 701 |       {/* Crisp Monochrome + Sage + Fire Orange Legend */}
 702 |       <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)]">
 703 |         <span className="inline-flex items-center gap-1.5">
 704 |           <span className="w-2.5 h-2.5 bg-[#FEF08A] border border-[#EA580C]" />
 705 |           Crown Fire
 706 |         </span>
 707 |         <span className="inline-flex items-center gap-1.5">
 708 |           <span className="w-2.5 h-2.5 bg-[#EA580C]" />
 709 |           Burning
 710 |         </span>
 711 |         <span className="inline-flex items-center gap-1.5">
 712 |           <span className="w-2.5 h-2.5 bg-[#FDBA74]" />
 713 |           Ignited / Spot
 714 |         </span>
 715 |         <span className="inline-flex items-center gap-1.5">
 716 |           <span className="w-2.5 h-2.5 bg-[#7C2D12]" />
 717 |           Smoldering
 718 |         </span>
 719 |         <span className="inline-flex items-center gap-1.5">
 720 |           <span className="w-2.5 h-2.5 bg-[#2A2C2A] border border-[var(--rule-strong)]" />
 721 |           Burned
 722 |         </span>
 723 |         <span className="inline-flex items-center gap-1.5">
 724 |           <span className="w-2.5 h-2.5 bg-[#F472B6]" />
 725 |           Retardant
 726 |         </span>
 727 |         <span className="inline-flex items-center gap-1.5">
 728 |           <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" />
 729 |           Unit (Ready)
 730 |         </span>
 731 |         <span className="inline-flex items-center gap-1.5">
 732 |           <span className="w-2.5 h-2.5 rounded-full bg-[var(--fire)]" />
 733 |           Unit (Suppressing)
 734 |         </span>
 735 |       </div>
 736 |     </div>
 737 |   );
 738 | }
 739 | 
```
