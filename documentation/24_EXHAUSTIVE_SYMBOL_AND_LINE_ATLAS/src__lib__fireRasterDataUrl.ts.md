# Line-by-Line Atlas: `src/lib/fireRasterDataUrl.ts`

- **File**: [`src/lib/fireRasterDataUrl.ts`](../../src/lib/fireRasterDataUrl.ts)
- **Total Lines**: `157`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `1`



## Imports
- `L4–L4`: `import type { DatasetVersion, TickSnapshot } from "../core/contracts";`
- `L5–L5`: `import type { BaseLayerType } from "../components/FirelineMap2D";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L7–L7` | `N` | `const N = 64;` |

## Types, Interfaces & Enums
### export interface `RasterOverlayOptions` (`L9–L19`)
- **Body (9 lines)**: `dataset: DatasetVersion;`, `snapshot: TickSnapshot;`, `riskLayer: number[];`, `baseLayer: BaseLayerType;`, `showFireState: boolean;`, `showSuppression: boolean;`, `dnbrGrid?: number[];`, `/** When true, unburned background stays transparent so sate`, `transparentBackdrop?: boolean;`

## Function, Class & Component Breakdown
### export function `renderFireRasterDataUrl` (`L21–L156`, 136 lines)
```ts
export function renderFireRasterDataUrl(opts: RasterOverlayOptions): string
```
- **Calls**: `BURNED`, `BURNING`, `createElement`, `createImageData`, `getContext`, `layer`, `max`, `min`, `overlay`, `putImageData`, `round`, `toDataURL`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Renders the aligned 64x64 FIRELINE simulation raster as a crisp RGBA PNG data URL
   2 | // suitable for overlaying onto real Google Maps (GroundOverlay) or open-source Leaflet (L.imageOverlay).
   3 | 
   4 | import type { DatasetVersion, TickSnapshot } from "../core/contracts";
   5 | import type { BaseLayerType } from "../components/FirelineMap2D";
   6 | 
   7 | const N = 64;
   8 | 
   9 | export interface RasterOverlayOptions {
  10 |   dataset: DatasetVersion;
  11 |   snapshot: TickSnapshot;
  12 |   riskLayer: number[];
  13 |   baseLayer: BaseLayerType;
  14 |   showFireState: boolean;
  15 |   showSuppression: boolean;
  16 |   dnbrGrid?: number[];
  17 |   /** When true, unburned background stays transparent so satellite/terrain maps show clearly underneath. */
  18 |   transparentBackdrop?: boolean;
  19 | }
  20 | 
  21 | export function renderFireRasterDataUrl(opts: RasterOverlayOptions): string {
  22 |   const {
  23 |     dataset,
  24 |     snapshot,
  25 |     riskLayer,
  26 |     baseLayer,
  27 |     showFireState,
  28 |     showSuppression,
  29 |     dnbrGrid,
  30 |     transparentBackdrop = true,
  31 |   } = opts;
  32 | 
  33 |   const canvas = document.createElement("canvas");
  34 |   canvas.width = N;
  35 |   canvas.height = N;
  36 |   const ctx = canvas.getContext("2d");
  37 |   if (!ctx) return "";
  38 | 
  39 |   const img = ctx.createImageData(N, N);
  40 |   const data = img.data;
  41 | 
  42 |   const water = dataset.waterSources;
  43 |   const elev = dataset.elevation;
  44 |   const slope = dataset.slopeDeg;
  45 |   const fuel = dataset.vegetation;
  46 |   const moist = dataset.fuelMoisture;
  47 |   const states = snapshot.fireStates;
  48 |   const supp = snapshot.suppressionEffect;
  49 |   const arrival = snapshot.arrivalTimeMin;
  50 | 
  51 |   for (let row = 0; row < N; row++) {
  52 |     for (let col = 0; col < N; col++) {
  53 |       const idx = row * N + col;
  54 |       const p = idx * 4;
  55 |       let r = 0;
  56 |       let g = 0;
  57 |       let b = 0;
  58 |       let a = 0;
  59 | 
  60 |       // Subtle base thematic layer (kept translucent over real maps)
  61 |       if (baseLayer === "dnbr" && dnbrGrid) {
  62 |         const d = dnbrGrid[idx] ?? 0;
  63 |         if (d > 0.66) {
  64 |           r = 234; g = 88; b = 12; a = 220;
  65 |         } else if (d > 0.44) {
  66 |           r = 212; g = 104; b = 42; a = 190;
  67 |         } else if (d > 0.27) {
  68 |           r = 166; g = 140; b = 114; a = 155;
  69 |         } else if (d > 0.1) {
  70 |           r = 110; g = 126; b = 106; a = 115;
  71 |         } else if (!transparentBackdrop) {
  72 |           r = 86; g = 95; b = 85; a = 40;
  73 |         }
  74 |       } else if (baseLayer === "risk") {
  75 |         const rv = riskLayer[idx] ?? 0;
  76 |         if (rv >= 0.68) {
  77 |           r = 234; g = 88; b = 12; a = 185;
  78 |         } else if (rv >= 0.45) {
  79 |           r = 194; g = 102; b = 46; a = 135;
  80 |         } else if (rv >= 0.25) {
  81 |           r = 110; g = 126; b = 106; a = 85;
  82 |         }
  83 |       } else if (baseLayer === "arrival") {
  84 |         const eta = arrival[idx];
  85 |         if (eta !== null && eta !== undefined) {
  86 |           if (eta <= 40) {
  87 |             r = 234; g = 88; b = 12; a = 175;
  88 |           } else if (eta <= 100) {
  89 |             r = 200; g = 118; b = 60; a = 130;
  90 |           } else if (eta <= 180) {
  91 |             r = 138; g = 162; b = 136; a = 95;
  92 |           }
  93 |         }
  94 |       } else if (baseLayer === "elevation") {
  95 |         const t = Math.max(0, Math.min(1, ((elev[idx] ?? 1300) - 1250) / 1100));
  96 |         const v = Math.round(45 + t * 185);
  97 |         r = v; g = v + 6; b = v - 4; a = 120;
  98 |       } else if (baseLayer === "slope") {
  99 |         const t = Math.max(0, Math.min(1, (slope[idx] ?? 0) / 42));
 100 |         r = Math.round(70 + t * 155);
 101 |         g = Math.round(92 + (1 - t) * 55);
 102 |         b = Math.round(72 + (1 - t) * 20);
 103 |         a = Math.round(60 + t * 120);
 104 |       } else if (baseLayer === "moisture") {
 105 |         const t = Math.max(0, Math.min(1, moist[idx] ?? 0.2));
 106 |         r = Math.round(190 - t * 115);
 107 |         g = Math.round(110 + t * 48);
 108 |         b = Math.round(78 + t * 65);
 109 |         a = 120;
 110 |       } else if (baseLayer === "vegetation") {
 111 |         if (!transparentBackdrop) {
 112 |           const fc = fuel[idx] ?? 0;
 113 |           if (water[idx] === 1) {
 114 |             r = 56; g = 74; b = 70; a = 130;
 115 |           } else if (fc === 0) {
 116 |             r = 72; g = 74; b = 72; a = 80;
 117 |           } else if (fc === 1) {
 118 |             r = 138; g = 152; b = 118; a = 60;
 119 |           } else if (fc === 2) {
 120 |             r = 104; g = 124; b = 96; a = 68;
 121 |           } else if (fc === 3) {
 122 |             r = 74; g = 96; b = 72; a = 78;
 123 |           }
 124 |         }
 125 |       }
 126 | 
 127 |       // Suppression line overlay (sage; suppressionEffect is 0..100 int percent)
 128 |       if (showSuppression && (supp[idx] ?? 0) > 12) {
 129 |         r = 110; g = 148; b = 108; a = Math.max(a, 185);
 130 |       }
 131 | 
 132 |       // Authoritative fire state always draws crispest on top
 133 |       if (showFireState) {
 134 |         const st = states[idx];
 135 |         if (st === 1) {
 136 |           // IGNITED
 137 |           r = 249; g = 115; b = 22; a = 225;
 138 |         } else if (st === 2) {
 139 |           // BURNING (bright fire orange)
 140 |           r = 234; g = 88; b = 12; a = 248;
 141 |         } else if (st === 3) {
 142 |           // BURNED (dark charcoal scar)
 143 |           r = 34; g = 37; b = 33; a = 205;
 144 |         }
 145 |       }
 146 | 
 147 |       data[p] = r;
 148 |       data[p + 1] = g;
 149 |       data[p + 2] = b;
 150 |       data[p + 3] = a;
 151 |     }
 152 |   }
 153 | 
 154 |   ctx.putImageData(img, 0, 0);
 155 |   return canvas.toDataURL("image/png");
 156 | }
 157 | 
```
