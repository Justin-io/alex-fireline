# Line-by-Line Atlas: `src/components/FirelineTerrain3D.tsx`

- **File**: [`src/components/FirelineTerrain3D.tsx`](../../src/components/FirelineTerrain3D.tsx)
- **Total Lines**: `2513`
- **Imports**: `10` · **Types/Interfaces/Enums**: `7` · **Functions/Classes/Components**: `15` · **Constants**: `19`



## Imports
- `L10–L10`: `import React, { useEffect, useRef, useState } from "react";`
- `L11–L11`: `import * as THREE from "three";`
- `L12–L12`: `import { OrbitControls } from "three/addons/controls/OrbitControls.js";`
- `L13–L13`: `import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";`
- `L14–L24`: `import {   ChevronDown,   ChevronUp,   Crosshair,   Film,   Moon,   RotateCcw,   Sparkles,   Sun,   Sunrise, } from "lucide-react";`
- `L25–L33`: `import {   DatasetVersion,   FireFrontCluster,   GRID_HEIGHT,   GRID_WIDTH,   GridCoord,   TickSnapshot,   UnitState, } from "../core/contracts";`
- `L34–L42`: `import {   DEFAULT_FLUID_PARAMS,   type FluidParams,   createFluidSolver,   resetFluidSolver,   sampleFluidVelocity,   setFluidTerrainObstacles, `
- `L43–L43`: `import { cellIndex } from "../core/rng";`
- `L44–L44`: `import type { BaseLayerType } from "./FirelineMap2D";`
- `L45–L45`: `import { ToggleSwitch } from "./ToggleSwitch";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L106–L106` | `WORLD_SIZE` | `const WORLD_SIZE = 64;` |
| `L107–L107` | `HALF` | `const HALF = WORLD_SIZE / 2;` |
| `L108–L108` | `HIGH_SEG` | `const HIGH_SEG = 127; // 128×128 smooth displaced DEM mesh` |
| `L109–L109` | `HIGH_VERTS` | `const HIGH_VERTS = (HIGH_SEG + 1) * (HIGH_SEG + 1);` |
| `L110–L110` | `MAX_CELLS` | `const MAX_CELLS = GRID_WIDTH * GRID_HEIGHT;` |
| `L111–L111` | `MAX_FLAMES` | `const MAX_FLAMES = 520;` |
| `L112–L112` | `MAX_SMOKE` | `const MAX_SMOKE = 300;` |
| `L113–L113` | `MAX_EMBERS` | `const MAX_EMBERS = 280;` |
| `L114–L114` | `MAX_DROP_PARTICLES` | `const MAX_DROP_PARTICLES = 120;` |
| `L115–L115` | `MAX_RAIN` | `const MAX_RAIN = 380;` |
| `L116–L116` | `STREAMLINE_COUNT` | `const STREAMLINE_COUNT = 72;` |
| `L118–L118` | `_color` | `const _color = new THREE.Color();` |
| `L119–L119` | `_c2` | `const _c2 = new THREE.Color();` |
| `L120–L120` | `_roadColor` | `const _roadColor = new THREE.Color(0x9ca39b);` |
| `L121–L121` | `_suppDark` | `const _suppDark = new THREE.Color(0xc5e3bf);` |
| `L122–L122` | `_suppLight` | `const _suppLight = new THREE.Color(0x3a5d3b);` |
| `L123–L123` | `_retardantColor` | `const _retardantColor = new THREE.Color(0xf472b6); // Phos-Chek aerial retardant tint` |
| `L124–L124` | `_emberGlow` | `const _emberGlow = new THREE.Color(0xea580c);` |
| `L125–L125` | `_scorchColor` | `const _scorchColor = new THREE.Color(0x7c2d12);` |

## Types, Interfaces & Enums
### export type `RenderStylePreset` (`L47–L47`)
```ts
export type RenderStylePreset = "realistic" | "voxel" | "retro";
```

### export type `TimeOfDayPreset` (`L48–L48`)
```ts
export type TimeOfDayPreset = "day" | "golden" | "night";
```

### export type `TerrainInteractionMode` (`L49–L49`)
```ts
export type TerrainInteractionMode = "inspect" | "ignite" | "retardant" | "water" | "fireline";
```

### export interface `LiveWindPreviewOverride` (`L51–L55`)
- **Body (3 lines)**: `windSpeedMps: number;`, `windFromDeg: number;`, `precipitationMmPerHr?: number;`

### export interface `TerrainCameraPose` (`L57–L60`)
- **Body (2 lines)**: `position: [number, number, number];`, `target: [number, number, number];`

### export interface `TerrainRemoteDirective` (`L62–L77`)
- **Body (14 lines)**: `seq: number;`, `style?: RenderStylePreset;`, `timeOfDay?: TimeOfDayPreset;`, `camera?: "iso" \| "top" \| "low" \| "fire" \| "secondary";`, `autoOrbit?: boolean;`, `exaggeration?: number;`, `showTrees?: boolean;`, `showParticles?: boolean;`, `showStreamlines?: boolean;`, `showContours?: boolean;`, `enableFluid?: boolean;`, `showFluidSheets?: boolean;`, `resetFluid?: boolean;`, `fluidParams?: Partial<FluidParams>;`

### interface `FirelineTerrain3DProps` (`L79–L104`)
- **Body (24 lines)**: `dataset: DatasetVersion;`, `snapshot: TickSnapshot;`, `riskLayer: number[];`, `baseLayer: BaseLayerType;`, `selectedCell: GridCoord \| null;`, `onSelectCell: (coord: GridCoord) => void;`, `dark: boolean;`, `secondaryIgnition?: GridCoord \| null;`, `previousWindFromDeg?: number \| null;`, `activeFronts?: Array<Omit<FireFrontCluster, "cells">>;`, `heightClass?: string;`, `defaultRenderStyle?: RenderStylePreset;`, `defaultTimeOfDay?: TimeOfDayPreset;`, `windOverride?: LiveWindPreviewOverride \| null;`, `interactionMode?: TerrainInteractionMode;`, `onInteractCell?: (coord: GridCoord, mode: TerrainInteraction`, `fluidParamsOverride?: Partial<FluidParams> \| null;`, `enableFluidDefault?: boolean;`

## Function, Class & Component Breakdown
### function `detectSoftwareGl` (`L127–L140`, 14 lines)
```ts
function detectSoftwareGl(): boolean
```
- **Calls**: `createElement`, `getContext`, `getExtension`, `getParameter`, `loseContext`, `test`

### function `hash01` (`L142–L146`, 5 lines)
```ts
function hash01(seed: number): number
```
- **Calls**: `imul`

### function `createPixelVoxelTexture` (`L148–L179`, 32 lines)
```ts
function createPixelVoxelTexture(): THREE.CanvasTexture
```
- **Calls**: `CanvasTexture`, `createElement`, `fillRect`, `getContext`, `hash01`

### function `createTerrainDetailBumpTexture` (`L182–L209`, 28 lines)
```ts
function createTerrainDetailBumpTexture(): THREE.CanvasTexture
```
- **Comment**: Tileable procedural terrain bump/roughness micro-detail map (offline, zero CDN)
- **Calls**: `CanvasTexture`, `cos`, `createElement`, `createImageData`, `getContext`, `hash01`, `max`, `min`, `putImageData`, `round`, `set`, `sin`

### function `createSoftCloudTexture` (`L212–L240`, 29 lines)
```ts
function createSoftCloudTexture(innerColor: string, midColor: string, outerColor: string): THREE.CanvasTexture
```
- **Comment**: Soft billowing radial Gaussian sprite texture for realistic smoke / flame / mist
- **Calls**: `CanvasTexture`, `addColorStop`, `cos`, `createElement`, `createRadialGradient`, `fillRect`, `getContext`, `rgba`, `sin`

### function `createSkyDomeShader` (`L242–L285`, 44 lines)
```ts
function createSkyDomeShader(): THREE.ShaderMaterial
```
- **Calls**: `Color`, `ShaderMaterial`, `Vector3`, `abs`, `clamp`, `dot`, `exp`, `main`, `max`, `mix`, `normalize`, `pow`, `vec4`

### function `createFlameShaderMaterial` (`L288–L371`, 84 lines)
```ts
function createFlameShaderMaterial(): THREE.ShaderMaterial
```
- **Comment**: Custom GLSL turbulent blackbody wildfire flame shader (1 draw call for 520 animated tongues)
- **Calls**: `ShaderMaterial`, `abs`, `clamp`, `dot`, `floor`, `fract`, `hash`, `main`, `max`, `mix`, `pow`, `sin`, `smoothstep`, `vec2`, `vec3`, `vec4`, `vnoise`

### function `createSmokeShaderMaterial` (`L374–L443`, 70 lines)
```ts
function createSmokeShaderMaterial(): THREE.ShaderMaterial
```
- **Comment**: Custom GLSL volumetric billowing smoke shader with fire underglow & atmospheric scatter
- **Calls**: `Color`, `ShaderMaterial`, `clamp`, `cos`, `dot`, `floor`, `fract`, `hash`, `length`, `main`, `max`, `mix`, `sin`, `smoothstep`, `vec2`, `vec3`, `vec4`, `vnoise`

### function `createFluidSheetMaterial` (`L447–L532`, 86 lines)
```ts
function createFluidSheetMaterial(layerFrac: number): THREE.ShaderMaterial
```
- **Comment**: Custom GLSL volumetric liquid fire & curling smoke advection sheet shader Samples the live 64×64 Navier-Stokes DataTexture (R=fuelGas, G=temp, B=smoke, A=coolantMist).
- **Calls**: `Color`, `North`, `ShaderMaterial`, `clamp`, `dot`, `floor`, `fract`, `hash`, `main`, `mix`, `sin`, `smoothstep`, `texture2D`, `vec2`, `vec3`, `vec4`, `vnoise`

### function `createWaterShaderMaterial` (`L535–L569`, 35 lines)
```ts
function createWaterShaderMaterial(): THREE.ShaderMaterial
```
- **Comment**: Custom GLSL animated water sheen shader reflecting sky & wildfire glow
- **Calls**: `Color`, `ShaderMaterial`, `cos`, `main`, `mix`, `sin`, `smoothstep`, `vec3`, `vec4`

### function `unitColorHex` (`L571–L584`, 14 lines)
```ts
function unitColorHex(state: UnitState, failed?: boolean): number
```
- **Calls**: *(none)*

### function `buildUnitModel` (`L586–L645`, 60 lines)
```ts
function buildUnitModel(isAerial: boolean): THREE.Group
```
- **Calls**: `BoxGeometry`, `CylinderGeometry`, `Group`, `Mesh`, `MeshBasicMaterial`, `MeshStandardMaterial`, `SphereGeometry`, `add`, `clone`, `set`

### function `buildAssetModel` (`L647–L670`, 24 lines)
```ts
function buildAssetModel(type: string, isNight: boolean): THREE.Group
```
- **Calls**: `BoxGeometry`, `ConeGeometry`, `Group`, `Mesh`, `MeshStandardMaterial`, `add`

### function `sampleElevBilinear` (`L672–L684`, 13 lines)
```ts
function sampleElevBilinear(elev: number[], rowF: number, colF: number): number
```
- **Calls**: `cellIndex`, `floor`, `max`, `min`

### export function `FirelineTerrain3D` (`L686–L711`, 26 lines)
```ts
export function FirelineTerrain3D(
```
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | // Hyper-Realistic 3D Wildfire Simulation & Dual Voxel Diorama Engine.
   2 | // Supports 3 live render styles:
   3 | //   - "realistic": 128×128 bilinear DEM terrain w/ procedural PBR bump/roughness, GLSL
   4 | //     atmospheric sky dome, swaying multi-tier instanced conifers, soft radial fire/smoke/ember
   5 | //     plumes, animated wind streamlines, water specular sheen, rain streaks, smooth unit lerp.
   6 | //   - "voxel": crisp terraced 64×64 InstancedMesh pixel-art diorama (16×16 NearestFilter tex).
   7 | //   - "retro": ultra-fast chunky 0.42× pixel-art tactical render.
   8 | // Zero external asset downloads — 100% offline procedural WebGL + graceful software-GL fallback.
   9 | 
  10 | import React, { useEffect, useRef, useState } from "react";
  11 | import * as THREE from "three";
  12 | import { OrbitControls } from "three/addons/controls/OrbitControls.js";
  13 | import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
  14 | import {
  15 |   ChevronDown,
  16 |   ChevronUp,
  17 |   Crosshair,
  18 |   Film,
  19 |   Moon,
  20 |   RotateCcw,
  21 |   Sparkles,
  22 |   Sun,
  23 |   Sunrise,
  24 | } from "lucide-react";
  25 | import {
  26 |   DatasetVersion,
  27 |   FireFrontCluster,
  28 |   GRID_HEIGHT,
  29 |   GRID_WIDTH,
  30 |   GridCoord,
  31 |   TickSnapshot,
  32 |   UnitState,
  33 | } from "../core/contracts";
  34 | import {
  35 |   DEFAULT_FLUID_PARAMS,
  36 |   type FluidParams,
  37 |   createFluidSolver,
  38 |   resetFluidSolver,
  39 |   sampleFluidVelocity,
  40 |   setFluidTerrainObstacles,
  41 |   stepFluidSolver,
  42 | } from "../core/fluidSolver";
  43 | import { cellIndex } from "../core/rng";
  44 | import type { BaseLayerType } from "./FirelineMap2D";
  45 | import { ToggleSwitch } from "./ToggleSwitch";
  46 | 
  47 | export type RenderStylePreset = "realistic" | "voxel" | "retro";
  48 | export type TimeOfDayPreset = "day" | "golden" | "night";
  49 | export type TerrainInteractionMode = "inspect" | "ignite" | "retardant" | "water" | "fireline";
  50 | 
  51 | export interface LiveWindPreviewOverride {
  52 |   windSpeedMps: number;
  53 |   windFromDeg: number;
  54 |   precipitationMmPerHr?: number;
  55 | }
  56 | 
  57 | export interface TerrainCameraPose {
  58 |   position: [number, number, number];
  59 |   target: [number, number, number];
  60 | }
  61 | 
  62 | export interface TerrainRemoteDirective {
  63 |   seq: number;
  64 |   style?: RenderStylePreset;
  65 |   timeOfDay?: TimeOfDayPreset;
  66 |   camera?: "iso" | "top" | "low" | "fire" | "secondary";
  67 |   autoOrbit?: boolean;
  68 |   exaggeration?: number;
  69 |   showTrees?: boolean;
  70 |   showParticles?: boolean;
  71 |   showStreamlines?: boolean;
  72 |   showContours?: boolean;
  73 |   enableFluid?: boolean;
  74 |   showFluidSheets?: boolean;
  75 |   resetFluid?: boolean;
  76 |   fluidParams?: Partial<FluidParams>;
  77 | }
  78 | 
  79 | interface FirelineTerrain3DProps {
  80 |   dataset: DatasetVersion;
  81 |   snapshot: TickSnapshot;
  82 |   riskLayer: number[];
  83 |   baseLayer: BaseLayerType;
  84 |   selectedCell: GridCoord | null;
  85 |   onSelectCell: (coord: GridCoord) => void;
  86 |   dark: boolean;
  87 |   secondaryIgnition?: GridCoord | null;
  88 |   previousWindFromDeg?: number | null;
  89 |   activeFronts?: Array<Omit<FireFrontCluster, "cells">>;
  90 |   heightClass?: string;
  91 |   defaultRenderStyle?: RenderStylePreset;
  92 |   defaultTimeOfDay?: TimeOfDayPreset;
  93 |   windOverride?: LiveWindPreviewOverride | null;
  94 |   interactionMode?: TerrainInteractionMode;
  95 |   onInteractCell?: (coord: GridCoord, mode: TerrainInteractionMode) => void;
  96 |   fluidParamsOverride?: Partial<FluidParams> | null;
  97 |   enableFluidDefault?: boolean;
  98 |   remoteDirective?: TerrainRemoteDirective | null;
  99 |   cinematicMode?: boolean;
 100 |   cleanHud?: boolean;
 101 |   timeScale?: number;
 102 |   cameraTargetPose?: TerrainCameraPose | null;
 103 |   timeOfDayOverride?: TimeOfDayPreset | null;
 104 | }
 105 | 
 106 | const WORLD_SIZE = 64;
 107 | const HALF = WORLD_SIZE / 2;
 108 | const HIGH_SEG = 127; // 128×128 smooth displaced DEM mesh
 109 | const HIGH_VERTS = (HIGH_SEG + 1) * (HIGH_SEG + 1);
 110 | const MAX_CELLS = GRID_WIDTH * GRID_HEIGHT;
 111 | const MAX_FLAMES = 520;
 112 | const MAX_SMOKE = 300;
 113 | const MAX_EMBERS = 280;
 114 | const MAX_DROP_PARTICLES = 120;
 115 | const MAX_RAIN = 380;
 116 | const STREAMLINE_COUNT = 72;
 117 | 
 118 | const _color = new THREE.Color();
 119 | const _c2 = new THREE.Color();
 120 | const _roadColor = new THREE.Color(0x9ca39b);
 121 | const _suppDark = new THREE.Color(0xc5e3bf);
 122 | const _suppLight = new THREE.Color(0x3a5d3b);
 123 | const _retardantColor = new THREE.Color(0xf472b6); // Phos-Chek aerial retardant tint
 124 | const _emberGlow = new THREE.Color(0xea580c);
 125 | const _scorchColor = new THREE.Color(0x7c2d12);
 126 | 
 127 | function detectSoftwareGl(): boolean {
 128 |   try {
 129 |     const canvas = document.createElement("canvas");
 130 |     const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
 131 |     if (!gl) return true;
 132 |     const ext = gl.getExtension("WEBGL_debug_renderer_info");
 133 |     const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
 134 |     const gpu = String(gl.getParameter(param) || "");
 135 |     gl.getExtension("WEBGL_lose_context")?.loseContext();
 136 |     return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
 137 |   } catch {
 138 |     return true;
 139 |   }
 140 | }
 141 | 
 142 | function hash01(seed: number): number {
 143 |   let x = (seed * 374761393) >>> 0;
 144 |   x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
 145 |   return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
 146 | }
 147 | 
 148 | function createPixelVoxelTexture(): THREE.CanvasTexture {
 149 |   const c = document.createElement("canvas");
 150 |   c.width = 16;
 151 |   c.height = 16;
 152 |   const ctx = c.getContext("2d")!;
 153 |   ctx.fillStyle = "#ececec";
 154 |   ctx.fillRect(0, 0, 16, 16);
 155 |   for (let y = 1; y < 15; y++) {
 156 |     for (let x = 1; x < 15; x++) {
 157 |       const h = hash01(x * 31 + y * 97 + 13);
 158 |       if (h > 0.78) {
 159 |         ctx.fillStyle = "#ffffff";
 160 |         ctx.fillRect(x, y, 1, 1);
 161 |       } else if (h < 0.2) {
 162 |         ctx.fillStyle = "#d9d9d9";
 163 |         ctx.fillRect(x, y, 1, 1);
 164 |       }
 165 |     }
 166 |   }
 167 |   ctx.fillStyle = "#ffffff";
 168 |   ctx.fillRect(0, 0, 16, 1);
 169 |   ctx.fillRect(0, 0, 1, 16);
 170 |   ctx.fillStyle = "#b8b8b8";
 171 |   ctx.fillRect(0, 15, 16, 1);
 172 |   ctx.fillRect(15, 0, 1, 16);
 173 |   const tex = new THREE.CanvasTexture(c);
 174 |   tex.magFilter = THREE.NearestFilter;
 175 |   tex.minFilter = THREE.NearestFilter;
 176 |   tex.generateMipmaps = false;
 177 |   tex.colorSpace = THREE.SRGBColorSpace;
 178 |   return tex;
 179 | }
 180 | 
 181 | // Tileable procedural terrain bump/roughness micro-detail map (offline, zero CDN)
 182 | function createTerrainDetailBumpTexture(): THREE.CanvasTexture {
 183 |   const size = 256;
 184 |   const c = document.createElement("canvas");
 185 |   c.width = size;
 186 |   c.height = size;
 187 |   const ctx = c.getContext("2d")!;
 188 |   const img = ctx.createImageData(size, size);
 189 |   for (let y = 0; y < size; y++) {
 190 |     for (let x = 0; x < size; x++) {
 191 |       const f1 = Math.sin(x * 0.14) * Math.cos(y * 0.14) * 0.2;
 192 |       const f2 = hash01(x * 131 + y * 977) * 0.55;
 193 |       const f3 = hash01((x >> 2) * 53 + (y >> 2) * 193) * 0.35;
 194 |       const v = Math.max(0, Math.min(255, Math.round((0.35 + f1 + f2 * 0.6 + f3 * 0.4) * 200)));
 195 |       const p = (y * size + x) * 4;
 196 |       img.data[p] = v;
 197 |       img.data[p + 1] = v;
 198 |       img.data[p + 2] = v;
 199 |       img.data[p + 3] = 255;
 200 |     }
 201 |   }
 202 |   ctx.putImageData(img, 0, 0);
 203 |   const tex = new THREE.CanvasTexture(c);
 204 |   tex.wrapS = THREE.RepeatWrapping;
 205 |   tex.wrapT = THREE.RepeatWrapping;
 206 |   tex.repeat.set(14, 14);
 207 |   tex.needsUpdate = true;
 208 |   return tex;
 209 | }
 210 | 
 211 | // Soft billowing radial Gaussian sprite texture for realistic smoke / flame / mist
 212 | function createSoftCloudTexture(innerColor: string, midColor: string, outerColor: string): THREE.CanvasTexture {
 213 |   const size = 128;
 214 |   const c = document.createElement("canvas");
 215 |   c.width = size;
 216 |   c.height = size;
 217 |   const ctx = c.getContext("2d")!;
 218 |   const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
 219 |   grad.addColorStop(0.0, innerColor);
 220 |   grad.addColorStop(0.38, midColor);
 221 |   grad.addColorStop(0.75, outerColor);
 222 |   grad.addColorStop(1.0, "rgba(0,0,0,0)");
 223 |   ctx.fillStyle = grad;
 224 |   ctx.fillRect(0, 0, size, size);
 225 |   // Subtle billowing lobes
 226 |   for (let i = 0; i < 6; i++) {
 227 |     const a = (i / 6) * Math.PI * 2;
 228 |     const lx = size / 2 + Math.cos(a) * 20;
 229 |     const ly = size / 2 + Math.sin(a) * 20;
 230 |     const g2 = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
 231 |     g2.addColorStop(0, midColor);
 232 |     g2.addColorStop(1, "rgba(0,0,0,0)");
 233 |     ctx.fillStyle = g2;
 234 |     ctx.fillRect(0, 0, size, size);
 235 |   }
 236 |   const tex = new THREE.CanvasTexture(c);
 237 |   tex.colorSpace = THREE.SRGBColorSpace;
 238 |   tex.needsUpdate = true;
 239 |   return tex;
 240 | }
 241 | 
 242 | function createSkyDomeShader(): THREE.ShaderMaterial {
 243 |   return new THREE.ShaderMaterial({
 244 |     side: THREE.BackSide,
 245 |     depthWrite: false,
 246 |     uniforms: {
 247 |       topColor: { value: new THREE.Color(0x1b3358) },
 248 |       horizonColor: { value: new THREE.Color(0xe69f68) },
 249 |       smokeHazeColor: { value: new THREE.Color(0x52392b) },
 250 |       smokeIntensity: { value: 0.2 },
 251 |       sunDir: { value: new THREE.Vector3(0.55, 0.32, 0.45).normalize() },
 252 |       sunColor: { value: new THREE.Color(0xffdfa8) },
 253 |     },
 254 |     vertexShader: `
 255 |       varying vec3 vWorldPos;
 256 |       void main() {
 257 |         vec4 wp = modelMatrix * vec4(position, 1.0);
 258 |         vWorldPos = wp.xyz;
 259 |         gl_Position = projectionMatrix * viewMatrix * wp;
 260 |       }
 261 |     `,
 262 |     fragmentShader: `
 263 |       uniform vec3 topColor;
 264 |       uniform vec3 horizonColor;
 265 |       uniform vec3 smokeHazeColor;
 266 |       uniform float smokeIntensity;
 267 |       uniform vec3 sunDir;
 268 |       uniform vec3 sunColor;
 269 |       varying vec3 vWorldPos;
 270 |       void main() {
 271 |         vec3 d = normalize(vWorldPos);
 272 |         float h = clamp(d.y * 1.15, 0.0, 1.0);
 273 |         vec3 base = mix(horizonColor, topColor, pow(h, 0.58));
 274 |         // Blend wildfire smoke haze along horizon
 275 |         float hazeBand = exp(-abs(d.y) * 5.2) * smokeIntensity;
 276 |         base = mix(base, smokeHazeColor, clamp(hazeBand, 0.0, 0.72));
 277 |         // Mie sun halo + crisp disc
 278 |         float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
 279 |         base += sunColor * pow(sunAmt, 14.0) * 0.42;
 280 |         base += sunColor * pow(sunAmt, 240.0) * 1.35;
 281 |         gl_FragColor = vec4(base, 1.0);
 282 |       }
 283 |     `,
 284 |   });
 285 | }
 286 | 
 287 | // Custom GLSL turbulent blackbody wildfire flame shader (1 draw call for 520 animated tongues)
 288 | function createFlameShaderMaterial(): THREE.ShaderMaterial {
 289 |   return new THREE.ShaderMaterial({
 290 |     transparent: true,
 291 |     depthWrite: false,
 292 |     blending: THREE.AdditiveBlending,
 293 |     uniforms: {
 294 |       uTime: { value: 0 },
 295 |       uPixelRatio: { value: 1 },
 296 |       uWindLean: { value: 0.2 },
 297 |     },
 298 |     vertexShader: `
 299 |       attribute float aSize;
 300 |       attribute float aHeat;
 301 |       attribute float aPhase;
 302 |       attribute float aCrown;
 303 |       uniform float uTime;
 304 |       uniform float uPixelRatio;
 305 |       varying float vHeat;
 306 |       varying float vPhase;
 307 |       varying float vCrown;
 308 |       void main() {
 309 |         vHeat = aHeat;
 310 |         vPhase = aPhase;
 311 |         vCrown = aCrown;
 312 |         vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
 313 |         float pulse = 0.88 + 0.22 * sin(uTime * 11.0 + aPhase * 6.2831);
 314 |         float crownScale = 1.0 + aCrown * 0.36;
 315 |         gl_PointSize = clamp((aSize * crownScale * pulse * uPixelRatio * 290.0) / max(1.0, -mvPosition.z), 4.0, 128.0);
 316 |         gl_Position = projectionMatrix * mvPosition;
 317 |       }
 318 |     `,
 319 |     fragmentShader: `
 320 |       uniform float uTime;
 321 |       uniform float uWindLean;
 322 |       varying float vHeat;
 323 |       varying float vPhase;
 324 |       varying float vCrown;
 325 | 
 326 |       float hash(vec2 p) {
 327 |         return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
 328 |       }
 329 |       float vnoise(vec2 p) {
 330 |         vec2 i = floor(p);
 331 |         vec2 f = fract(p);
 332 |         f = f * f * (3.0 - 2.0 * f);
 333 |         float a = hash(i);
 334 |         float b = hash(i + vec2(1.0, 0.0));
 335 |         float c = hash(i + vec2(0.0, 1.0));
 336 |         float d = hash(i + vec2(1.0, 1.0));
 337 |         return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
 338 |       }
 339 |       void main() {
 340 |         // Invert Y so uv.y = 0 at flame base, 1 at flame tip
 341 |         vec2 uv = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y);
 342 |         float shear = uv.y * uv.y * uWindLean * 0.28;
 343 |         float x = (uv.x - 0.5 - shear) * 2.1;
 344 |         float y = uv.y;
 345 |         float t = uTime * (4.2 + vCrown * 1.4) + vPhase * 12.0;
 346 | 
 347 |         float n1 = vnoise(vec2(x * 2.8 + vPhase * 7.0, y * 3.8 - t));
 348 |         float n2 = vnoise(vec2(x * 6.0 - vPhase * 4.0, y * 7.2 - t * 1.65));
 349 |         float turb = (n1 * 0.65 + n2 * 0.35 - 0.5) * (0.35 + y * 0.65);
 350 | 
 351 |         float width = mix(0.68, 0.04, pow(y, 0.85));
 352 |         float d = abs(x + turb * 0.82) / max(0.04, width);
 353 |         float body = smoothstep(1.05, 0.12, d) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.22, y);
 354 |         if (body < 0.02) discard;
 355 | 
 356 |         // Physically inspired blackbody temperature gradient
 357 |         float temp = clamp((1.0 - y * 0.92) * (0.55 + vHeat * 0.55 + vCrown * 0.22) - d * 0.28, 0.0, 1.0);
 358 |         vec3 colCrimson = vec3(0.58, 0.06, 0.01);
 359 |         vec3 colOrange = vec3(0.99, 0.34, 0.03);
 360 |         vec3 colGold = vec3(1.0, 0.78, 0.16);
 361 |         vec3 colWhite = vec3(1.0, 0.97, 0.82);
 362 | 
 363 |         vec3 col = mix(colCrimson, colOrange, smoothstep(0.0, 0.38, temp));
 364 |         col = mix(col, colGold, smoothstep(0.32, 0.68, temp));
 365 |         col = mix(col, colWhite, smoothstep(0.68, 0.96, temp));
 366 | 
 367 |         gl_FragColor = vec4(col, body * (0.72 + vHeat * 0.26));
 368 |       }
 369 |     `,
 370 |   });
 371 | }
 372 | 
 373 | // Custom GLSL volumetric billowing smoke shader with fire underglow & atmospheric scatter
 374 | function createSmokeShaderMaterial(): THREE.ShaderMaterial {
 375 |   return new THREE.ShaderMaterial({
 376 |     transparent: true,
 377 |     depthWrite: false,
 378 |     uniforms: {
 379 |       uTime: { value: 0 },
 380 |       uPixelRatio: { value: 1 },
 381 |       uSunCol: { value: new THREE.Color(0xffdfa8) },
 382 |     },
 383 |     vertexShader: `
 384 |       attribute float aSize;
 385 |       attribute float aLife;
 386 |       attribute float aSeed;
 387 |       uniform float uPixelRatio;
 388 |       varying float vLife;
 389 |       varying float vSeed;
 390 |       void main() {
 391 |         vLife = aLife;
 392 |         vSeed = aSeed;
 393 |         vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
 394 |         float expand = 0.65 + aLife * 1.95;
 395 |         gl_PointSize = clamp((aSize * expand * uPixelRatio * 290.0) / max(1.0, -mvPosition.z), 6.0, 210.0);
 396 |         gl_Position = projectionMatrix * mvPosition;
 397 |       }
 398 |     `,
 399 |     fragmentShader: `
 400 |       uniform float uTime;
 401 |       uniform vec3 uSunCol;
 402 |       varying float vLife;
 403 |       varying float vSeed;
 404 | 
 405 |       float hash(vec2 p) {
 406 |         return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
 407 |       }
 408 |       float vnoise(vec2 p) {
 409 |         vec2 i = floor(p);
 410 |         vec2 f = fract(p);
 411 |         f = f * f * (3.0 - 2.0 * f);
 412 |         return mix(
 413 |           mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
 414 |           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
 415 |           f.y
 416 |         );
 417 |       }
 418 |       void main() {
 419 |         vec2 p = gl_PointCoord - 0.5;
 420 |         float dist = length(p) * 2.0;
 421 |         if (dist > 1.0) discard;
 422 |         float a = vSeed * 6.2831 + uTime * 0.14;
 423 |         float cs = cos(a), sn = sin(a);
 424 |         vec2 rp = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
 425 | 
 426 |         float billow = vnoise(rp * 4.5 + vSeed * 9.0 + uTime * 0.08) * 0.65 +
 427 |                        vnoise(rp * 9.0 - vSeed * 5.0) * 0.35;
 428 |         float alpha = smoothstep(1.0, 0.16, dist + (billow - 0.5) * 0.35);
 429 |         float lifeFade = smoothstep(0.0, 0.12, vLife) * smoothstep(1.0, 0.25, vLife);
 430 | 
 431 |         // Warm orange fire underglow near base -> dark soot -> sunlit ash anvil
 432 |         vec3 baseGlow = vec3(0.86, 0.36, 0.11);
 433 |         vec3 soot = vec3(0.14, 0.13, 0.12);
 434 |         vec3 ash = mix(vec3(0.46, 0.45, 0.44), uSunCol * 0.72, 0.28);
 435 |         vec3 col = mix(baseGlow, soot, smoothstep(0.0, 0.24, vLife));
 436 |         col = mix(col, ash, smoothstep(0.28, 0.88, vLife));
 437 |         col += vec3(0.12) * smoothstep(0.2, -0.4, p.y) * vLife;
 438 | 
 439 |         gl_FragColor = vec4(col, alpha * lifeFade * 0.46);
 440 |       }
 441 |     `,
 442 |   });
 443 | }
 444 | 
 445 | // Custom GLSL volumetric liquid fire & curling smoke advection sheet shader
 446 | // Samples the live 64×64 Navier-Stokes DataTexture (R=fuelGas, G=temp, B=smoke, A=coolantMist).
 447 | function createFluidSheetMaterial(layerFrac: number): THREE.ShaderMaterial {
 448 |   return new THREE.ShaderMaterial({
 449 |     transparent: true,
 450 |     depthWrite: false,
 451 |     side: THREE.DoubleSide,
 452 |     uniforms: {
 453 |       uFluidTex: { value: null },
 454 |       uTime: { value: 0 },
 455 |       uLayerFrac: { value: layerFrac },
 456 |       uSunColor: { value: new THREE.Color(0xffdfa8) },
 457 |     },
 458 |     vertexShader: `
 459 |       uniform sampler2D uFluidTex;
 460 |       uniform float uTime;
 461 |       uniform float uLayerFrac;
 462 |       varying vec2 vUv;
 463 |       void main() {
 464 |         vUv = uv;
 465 |         vec4 f = texture2D(uFluidTex, vec2(uv.x, 1.0 - uv.y));
 466 |         vec3 displaced = position;
 467 |         float billowLift = (f.g * 2.8 + f.b * 3.4) * (0.35 + uLayerFrac * 1.15);
 468 |         float ripple = sin(uv.x * 28.0 + uTime * 2.6 + uv.y * 19.0) * 0.14 * (f.r + f.b);
 469 |         displaced.y += billowLift + ripple;
 470 |         gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
 471 |       }
 472 |     `,
 473 |     fragmentShader: `
 474 |       uniform sampler2D uFluidTex;
 475 |       uniform float uTime;
 476 |       uniform float uLayerFrac;
 477 |       uniform vec3 uSunColor;
 478 |       varying vec2 vUv;
 479 | 
 480 |       float hash(vec2 p) {
 481 |         return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
 482 |       }
 483 |       float vnoise(vec2 p) {
 484 |         vec2 i = floor(p);
 485 |         vec2 f = fract(p);
 486 |         f = f * f * (3.0 - 2.0 * f);
 487 |         return mix(
 488 |           mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
 489 |           mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
 490 |           f.y
 491 |         );
 492 |       }
 493 |       void main() {
 494 |         // Flip V to match grid row 0 = North (-Z)
 495 |         vec2 fUv = vec2(vUv.x, 1.0 - vUv.y);
 496 |         float swirl = vnoise(fUv * 12.0 + vec2(uTime * 0.25, -uTime * 0.3)) - 0.5;
 497 |         vec2 warped = clamp(fUv + vec2(swirl, -swirl) * (0.012 + uLayerFrac * 0.022), 0.0, 1.0);
 498 |         vec4 f = texture2D(uFluidTex, warped);
 499 |         float fuelGas = f.r;
 500 |         float temp = f.g;
 501 |         float smoke = f.b;
 502 |         float mist = f.a;
 503 | 
 504 |         // Lower slices render liquid blackbody fire ribbons; upper slices render curling smoke billows
 505 |         float fireMask = smoothstep(0.09, 0.65, fuelGas + temp * 0.55) * (1.0 - smoothstep(0.28, 0.82, uLayerFrac));
 506 |         float smokeMask = smoothstep(0.06, 0.62, smoke) * smoothstep(0.04, 0.42, uLayerFrac + 0.14);
 507 |         float mistMask = smoothstep(0.12, 0.68, mist) * (1.0 - uLayerFrac * 0.55);
 508 | 
 509 |         float tNorm = clamp((fuelGas * 0.7 + temp * 0.65) * (1.0 - uLayerFrac * 0.72), 0.0, 1.0);
 510 |         vec3 colCrimson = vec3(0.65, 0.08, 0.02);
 511 |         vec3 colOrange = vec3(1.0, 0.38, 0.04);
 512 |         vec3 colGold = vec3(1.0, 0.88, 0.36);
 513 |         vec3 fireCol = mix(colCrimson, colOrange, smoothstep(0.0, 0.42, tNorm));
 514 |         fireCol = mix(fireCol, colGold, smoothstep(0.45, 0.9, tNorm));
 515 | 
 516 |         vec3 soot = vec3(0.14, 0.13, 0.12);
 517 |         vec3 anvil = mix(vec3(0.54, 0.52, 0.50), uSunColor * 0.75, 0.3);
 518 |         vec3 underGlow = vec3(0.9, 0.38, 0.12);
 519 |         vec3 smokeCol = mix(soot, anvil, uLayerFrac);
 520 |         smokeCol = mix(smokeCol, underGlow, clamp(temp * (1.0 - uLayerFrac) * 0.85, 0.0, 0.72));
 521 | 
 522 |         vec3 mistCol = vec3(0.84, 0.58, 0.78);
 523 | 
 524 |         float alpha = clamp(fireMask * 0.58 + smokeMask * 0.44 + mistMask * 0.32, 0.0, 0.82);
 525 |         if (alpha < 0.025) discard;
 526 |         vec3 outCol = mix(smokeCol, fireCol, clamp(fireMask * 1.15, 0.0, 1.0));
 527 |         outCol = mix(outCol, mistCol, clamp(mistMask * 0.75, 0.0, 0.65));
 528 |         gl_FragColor = vec4(outCol, alpha);
 529 |       }
 530 |     `,
 531 |   });
 532 | }
 533 | 
 534 | // Custom GLSL animated water sheen shader reflecting sky & wildfire glow
 535 | function createWaterShaderMaterial(): THREE.ShaderMaterial {
 536 |   return new THREE.ShaderMaterial({
 537 |     transparent: true,
 538 |     depthWrite: false,
 539 |     uniforms: {
 540 |       uTime: { value: 0 },
 541 |       uSkyColor: { value: new THREE.Color(0x38bdf8) },
 542 |       uFireColor: { value: new THREE.Color(0xf97316) },
 543 |       uFireGlow: { value: 0.2 },
 544 |     },
 545 |     vertexShader: `
 546 |       varying vec2 vUv;
 547 |       void main() {
 548 |         vUv = uv;
 549 |         gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
 550 |       }
 551 |     `,
 552 |     fragmentShader: `
 553 |       uniform float uTime;
 554 |       uniform vec3 uSkyColor;
 555 |       uniform vec3 uFireColor;
 556 |       uniform float uFireGlow;
 557 |       varying vec2 vUv;
 558 |       void main() {
 559 |         float w1 = sin(vUv.x * 26.0 + uTime * 2.2) * cos(vUv.y * 22.0 - uTime * 1.7);
 560 |         float w2 = sin((vUv.x + vUv.y) * 34.0 - uTime * 2.8);
 561 |         float spec = smoothstep(0.45, 0.98, (w1 + w2) * 0.5 + 0.35);
 562 |         vec3 deep = vec3(0.03, 0.16, 0.28);
 563 |         vec3 col = mix(deep, uSkyColor * 0.85, spec * 0.48);
 564 |         col = mix(col, uFireColor, spec * uFireGlow * 0.45);
 565 |         gl_FragColor = vec4(col, 0.82);
 566 |       }
 567 |     `,
 568 |   });
 569 | }
 570 | 
 571 | function unitColorHex(state: UnitState, failed?: boolean): number {
 572 |   if (failed || state === UnitState.UNAVAILABLE) return 0x991b1b;
 573 |   switch (state) {
 574 |     case UnitState.SUPPRESSING:
 575 |       return 0xf97316;
 576 |     case UnitState.COOLDOWN:
 577 |       return 0x64748b;
 578 |     case UnitState.MOVING:
 579 |     case UnitState.ASSIGNED:
 580 |       return 0x38bdf8;
 581 |     default:
 582 |       return 0xf8fafc;
 583 |   }
 584 | }
 585 | 
 586 | function buildUnitModel(isAerial: boolean): THREE.Group {
 587 |   const group = new THREE.Group();
 588 |   const darkMat = new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.7, metalness: 0.4 });
 589 |   const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
 590 |   const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
 591 |   const accentMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
 592 | 
 593 |   if (isAerial) {
 594 |     const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.6), darkMat);
 595 |     skidL.position.set(-0.46, 0.05, 0);
 596 |     const skidR = skidL.clone();
 597 |     skidR.position.x = 0.46;
 598 |     const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 1.4), hullMat);
 599 |     body.position.set(0, 0.48, 0);
 600 |     body.name = "unitHull";
 601 |     const nose = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), glassMat);
 602 |     nose.position.set(0, 0.5, 0.55);
 603 |     nose.scale.set(1.0, 0.72, 0.9);
 604 |     const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.45, 6), hullMat);
 605 |     tail.rotation.x = Math.PI / 2;
 606 |     tail.position.set(0, 0.54, -1.2);
 607 |     const rotor = new THREE.Group();
 608 |     rotor.position.set(0, 1.0, 0);
 609 |     rotor.name = "unitRotor";
 610 |     rotor.add(
 611 |       new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.16), darkMat),
 612 |       new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 3.2), darkMat),
 613 |       new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 8), accentMat),
 614 |     );
 615 |     const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), accentMat);
 616 |     beacon.position.set(0, 0.95, 0.2);
 617 |     beacon.name = "unitBeacon";
 618 |     group.add(skidL, skidR, body, nose, tail, rotor, beacon);
 619 |   } else {
 620 |     const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.26, 1.56), darkMat);
 621 |     chassis.position.y = 0.2;
 622 |     const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 1.3), hullMat);
 623 |     body.position.set(0, 0.56, -0.04);
 624 |     body.name = "unitHull";
 625 |     const cab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.44), glassMat);
 626 |     cab.position.set(0, 0.62, 0.52);
 627 |     const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.16), accentMat);
 628 |     bar.position.set(0, 0.9, 0.44);
 629 |     bar.name = "unitBeacon";
 630 |     group.add(chassis, body, cab, bar);
 631 |   }
 632 | 
 633 |   const failMarker = new THREE.Group();
 634 |   failMarker.name = "failMarker";
 635 |   const xMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
 636 |   const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.22), xMat);
 637 |   b1.rotation.z = Math.PI / 4;
 638 |   const b2 = b1.clone();
 639 |   b2.rotation.z = -Math.PI / 4;
 640 |   failMarker.add(b1, b2);
 641 |   failMarker.position.y = 2.3;
 642 |   failMarker.visible = false;
 643 |   group.add(failMarker);
 644 |   return group;
 645 | }
 646 | 
 647 | function buildAssetModel(type: string, isNight: boolean): THREE.Group {
 648 |   const g = new THREE.Group();
 649 |   const baseMat = new THREE.MeshStandardMaterial({ color: 0x2a2f2a, roughness: 0.8 });
 650 |   const wallMat = new THREE.MeshStandardMaterial({
 651 |     color: type === "WATER_SOURCE" ? 0x38bdf8 : type === "SETTLEMENT" ? 0xe7e5e4 : 0xcbd5e1,
 652 |     roughness: 0.65,
 653 |     emissive: type === "SETTLEMENT" && isNight ? 0xf59e0b : 0x000000,
 654 |     emissiveIntensity: type === "SETTLEMENT" && isNight ? 0.55 : 0,
 655 |   });
 656 |   const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), baseMat);
 657 |   plinth.position.y = 0.15;
 658 |   const body = new THREE.Mesh(
 659 |     new THREE.BoxGeometry(0.76, type === "INFRASTRUCTURE" ? 1.6 : 0.82, 0.76),
 660 |     wallMat,
 661 |   );
 662 |   body.position.y = type === "INFRASTRUCTURE" ? 1.05 : 0.71;
 663 |   const roof = new THREE.Mesh(
 664 |     type === "INFRASTRUCTURE" ? new THREE.ConeGeometry(0.62, 0.55, 6) : new THREE.BoxGeometry(0.86, 0.22, 0.86),
 665 |     new THREE.MeshStandardMaterial({ color: type === "SETTLEMENT" ? 0xb45309 : 0x334155, roughness: 0.75 }),
 666 |   );
 667 |   roof.position.y = type === "INFRASTRUCTURE" ? 2.1 : 1.22;
 668 |   g.add(plinth, body, roof);
 669 |   return g;
 670 | }
 671 | 
 672 | function sampleElevBilinear(elev: number[], rowF: number, colF: number): number {
 673 |   const r0 = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.floor(rowF)));
 674 |   const c0 = Math.max(0, Math.min(GRID_WIDTH - 1, Math.floor(colF)));
 675 |   const r1 = Math.min(GRID_HEIGHT - 1, r0 + 1);
 676 |   const c1 = Math.min(GRID_WIDTH - 1, c0 + 1);
 677 |   const fr = rowF - r0;
 678 |   const fc = colF - c0;
 679 |   const a = elev[cellIndex(r0, c0)];
 680 |   const b = elev[cellIndex(r0, c1)];
 681 |   const c = elev[cellIndex(r1, c0)];
 682 |   const d = elev[cellIndex(r1, c1)];
 683 |   return a * (1 - fr) * (1 - fc) + b * (1 - fr) * fc + c * fr * (1 - fc) + d * fr * fc;
 684 | }
 685 | 
 686 | export function FirelineTerrain3D({
 687 |   dataset,
 688 |   snapshot,
 689 |   riskLayer,
 690 |   baseLayer,
 691 |   selectedCell,
 692 |   onSelectCell,
 693 |   dark,
 694 |   secondaryIgnition = null,
 695 |   previousWindFromDeg = null,
 696 |   activeFronts = [],
 697 |   heightClass = "min-h-[500px]",
 698 |   defaultRenderStyle = "realistic",
 699 |   defaultTimeOfDay = "golden",
 700 |   windOverride = null,
 701 |   interactionMode = "inspect",
 702 |   onInteractCell,
 703 |   fluidParamsOverride = null,
 704 |   enableFluidDefault = true,
 705 |   remoteDirective = null,
 706 |   cinematicMode = false,
 707 |   cleanHud = false,
 708 |   timeScale = 1.0,
 709 |   cameraTargetPose = null,
 710 |   timeOfDayOverride = null,
 711 | }: FirelineTerrain3DProps) {
 712 |   const mountRef = useRef<HTMLDivElement>(null);
 713 |   const [renderStyle, setRenderStyle] = useState<RenderStylePreset>(defaultRenderStyle);
 714 |   const [timeOfDay, setTimeOfDay] = useState<TimeOfDayPreset>(defaultTimeOfDay);
 715 |   const [exaggeration, setExaggeration] = useState(1.8);
 716 |   const [autoOrbit, setAutoOrbit] = useState(false);
 717 |   const [showTrees, setShowTrees] = useState(true);
 718 |   const [showParticles, setShowParticles] = useState(true);
 719 |   const [showStreamlines, setShowStreamlines] = useState(true);
 720 |   const [showContours, setShowContours] = useState(true);
 721 |   const [enableFluid, setEnableFluid] = useState(enableFluidDefault);
 722 |   const [showFluidSheets, setShowFluidSheets] = useState(true);
 723 |   const [fluidVorticity, setFluidVorticity] = useState(DEFAULT_FLUID_PARAMS.vorticity);
 724 |   const [fluidBuoyancy, setFluidBuoyancy] = useState(DEFAULT_FLUID_PARAMS.buoyancy);
 725 |   const [fluidViscosity, setFluidViscosity] = useState(DEFAULT_FLUID_PARAMS.viscosity);
 726 |   const [fluidSmokeScale, setFluidSmokeScale] = useState(DEFAULT_FLUID_PARAMS.smokeDensityScale);
 727 |   const [showRoutes, setShowRoutes] = useState(true);
 728 |   const [showUnits, setShowUnits] = useState(true);
 729 |   const [dockOpen, setDockOpen] = useState(true);
 730 |   const [contextLost, setContextLost] = useState(false);
 731 |   const [perfStats, setPerfStats] = useState({ fps: 60, drawCalls: 0, trees: 0, flames: 0, maxU: 0, div: 0 });
 732 | 
 733 |   const propsRef = useRef({
 734 |     dataset,
 735 |     snapshot,
 736 |     riskLayer,
 737 |     baseLayer,
 738 |     selectedCell,
 739 |     onSelectCell,
 740 |     dark,
 741 |     renderStyle,
 742 |     timeOfDay,
 743 |     exaggeration,
 744 |     autoOrbit,
 745 |     showTrees,
 746 |     showParticles,
 747 |     showStreamlines,
 748 |     showContours,
 749 |     enableFluid,
 750 |     showFluidSheets,
 751 |     fluidParams: {
 752 |       ...DEFAULT_FLUID_PARAMS,
 753 |       vorticity: fluidVorticity,
 754 |       buoyancy: fluidBuoyancy,
 755 |       viscosity: fluidViscosity,
 756 |       smokeDensityScale: fluidSmokeScale,
 757 |       ...(fluidParamsOverride ?? {}),
 758 |     },
 759 |     showRoutes,
 760 |     showUnits,
 761 |     secondaryIgnition,
 762 |     previousWindFromDeg,
 763 |     activeFronts,
 764 |     windOverride,
 765 |     interactionMode,
 766 |     onInteractCell,
 767 |     cinematicMode,
 768 |     timeScale,
 769 |     cameraTargetPose,
 770 |   });
 771 |   propsRef.current = {
 772 |     dataset,
 773 |     snapshot,
 774 |     riskLayer,
 775 |     baseLayer,
 776 |     selectedCell,
 777 |     onSelectCell,
 778 |     dark,
 779 |     renderStyle,
 780 |     timeOfDay: timeOfDayOverride ?? timeOfDay,
 781 |     exaggeration,
 782 |     autoOrbit,
 783 |     showTrees,
 784 |     showParticles,
 785 |     showStreamlines,
 786 |     showContours,
 787 |     enableFluid,
 788 |     showFluidSheets,
 789 |     fluidParams: {
 790 |       ...DEFAULT_FLUID_PARAMS,
 791 |       vorticity: fluidVorticity,
 792 |       buoyancy: fluidBuoyancy,
 793 |       viscosity: fluidViscosity,
 794 |       smokeDensityScale: fluidSmokeScale,
 795 |       ...(fluidParamsOverride ?? {}),
 796 |     },
 797 |     showRoutes,
 798 |     showUnits,
 799 |     secondaryIgnition,
 800 |     previousWindFromDeg,
 801 |     activeFronts,
 802 |     windOverride,
 803 |     interactionMode,
 804 |     onInteractCell,
 805 |     cinematicMode,
 806 |     timeScale,
 807 |     cameraTargetPose,
 808 |   };
 809 | 
 810 |   const apiRef = useRef<{
 811 |     syncScene: () => void;
 812 |     applyRenderStyle: (s: RenderStylePreset) => void;
 813 |     setCameraView: (preset: "iso" | "top" | "low" | "fire" | "secondary") => void;
 814 |     resetFluid: () => void;
 815 |   } | null>(null);
 816 | 
 817 |   useEffect(() => {
 818 |     if (!remoteDirective) return;
 819 |     if (remoteDirective.style) setRenderStyle(remoteDirective.style);
 820 |     if (remoteDirective.timeOfDay) setTimeOfDay(remoteDirective.timeOfDay);
 821 |     if (typeof remoteDirective.autoOrbit === "boolean") setAutoOrbit(remoteDirective.autoOrbit);
 822 |     if (typeof remoteDirective.exaggeration === "number") setExaggeration(remoteDirective.exaggeration);
 823 |     if (typeof remoteDirective.showTrees === "boolean") setShowTrees(remoteDirective.showTrees);
 824 |     if (typeof remoteDirective.showParticles === "boolean") setShowParticles(remoteDirective.showParticles);
 825 |     if (typeof remoteDirective.showStreamlines === "boolean") setShowStreamlines(remoteDirective.showStreamlines);
 826 |     if (typeof remoteDirective.showContours === "boolean") setShowContours(remoteDirective.showContours);
 827 |     if (typeof remoteDirective.enableFluid === "boolean") setEnableFluid(remoteDirective.enableFluid);
 828 |     if (typeof remoteDirective.showFluidSheets === "boolean") setShowFluidSheets(remoteDirective.showFluidSheets);
 829 |     if (remoteDirective.fluidParams?.vorticity !== undefined) setFluidVorticity(remoteDirective.fluidParams.vorticity);
 830 |     if (remoteDirective.fluidParams?.buoyancy !== undefined) setFluidBuoyancy(remoteDirective.fluidParams.buoyancy);
 831 |     if (remoteDirective.fluidParams?.viscosity !== undefined) setFluidViscosity(remoteDirective.fluidParams.viscosity);
 832 |     if (remoteDirective.fluidParams?.smokeDensityScale !== undefined) setFluidSmokeScale(remoteDirective.fluidParams.smokeDensityScale);
 833 |     if (remoteDirective.resetFluid) apiRef.current?.resetFluid();
 834 |     if (remoteDirective.camera) apiRef.current?.setCameraView(remoteDirective.camera);
 835 |   }, [remoteDirective]);
 836 | 
 837 |   useEffect(() => {
 838 |     const container = mountRef.current;
 839 |     if (!container) return;
 840 | 
 841 |     const isSoftwareGl = detectSoftwareGl();
 842 |     const width = Math.max(320, container.clientWidth);
 843 |     const height = Math.max(300, container.clientHeight);
 844 | 
 845 |     const renderer = new THREE.WebGLRenderer({
 846 |       antialias: !isSoftwareGl,
 847 |       powerPreference: "high-performance",
 848 |       alpha: false,
 849 |     });
 850 |     renderer.outputColorSpace = THREE.SRGBColorSpace;
 851 |     renderer.toneMapping = THREE.ACESFilmicToneMapping;
 852 |     renderer.toneMappingExposure = 1.12;
 853 |     renderer.shadowMap.enabled = !isSoftwareGl;
 854 |     renderer.shadowMap.type = THREE.PCFSoftShadowMap;
 855 |     renderer.domElement.style.width = "100%";
 856 |     renderer.domElement.style.height = "100%";
 857 |     renderer.domElement.style.display = "block";
 858 | 
 859 |     const applyQuality = (style: RenderStylePreset) => {
 860 |       const baseDpr = isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2);
 861 |       const scale = style === "realistic" ? 1.0 : style === "voxel" ? 0.65 : 0.42;
 862 |       renderer.setPixelRatio(Math.max(0.35, baseDpr * scale));
 863 |       renderer.domElement.style.imageRendering = style === "realistic" ? "auto" : "pixelated";
 864 |       renderer.setSize(
 865 |         Math.max(320, container.clientWidth),
 866 |         Math.max(300, container.clientHeight),
 867 |         false,
 868 |       );
 869 |     };
 870 |     applyQuality(propsRef.current.renderStyle);
 871 |     container.innerHTML = "";
 872 |     container.appendChild(renderer.domElement);
 873 | 
 874 |     const scene = new THREE.Scene();
 875 |     const fog = new THREE.FogExp2(0x1f252c, 0.0046);
 876 |     scene.fog = fog;
 877 | 
 878 |     // Sky dome shader
 879 |     const skyMat = createSkyDomeShader();
 880 |     const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 28, 16), skyMat);
 881 |     scene.add(skyDome);
 882 | 
 883 |     const pmrem = new THREE.PMREMGenerator(renderer);
 884 |     scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
 885 |     pmrem.dispose();
 886 | 
 887 |     const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 420);
 888 |     camera.position.set(44, 34, 58);
 889 | 
 890 |     const controls = new OrbitControls(camera, renderer.domElement);
 891 |     controls.enableDamping = !isSoftwareGl;
 892 |     controls.dampingFactor = 0.08;
 893 |     controls.maxPolarAngle = Math.PI * 0.485;
 894 |     controls.minDistance = 10;
 895 |     controls.maxDistance = 150;
 896 |     controls.target.set(0, 2.5, 0);
 897 |     controls.autoRotateSpeed = 0.65;
 898 |     controls.update();
 899 | 
 900 |     // Lighting rig
 901 |     const hemi = new THREE.HemisphereLight(0xffecd2, 0x1e2920, 0.85);
 902 |     const keyLight = new THREE.DirectionalLight(0xffdcb0, 1.85);
 903 |     keyLight.position.set(46, 38, 34);
 904 |     if (!isSoftwareGl) {
 905 |       keyLight.castShadow = true;
 906 |       keyLight.shadow.mapSize.set(2048, 2048);
 907 |       keyLight.shadow.camera.left = -42;
 908 |       keyLight.shadow.camera.right = 42;
 909 |       keyLight.shadow.camera.top = 42;
 910 |       keyLight.shadow.camera.bottom = -42;
 911 |       keyLight.shadow.bias = -0.0005;
 912 |     }
 913 |     const rimLight = new THREE.DirectionalLight(0x94a3b8, 0.48);
 914 |     rimLight.position.set(-48, 22, -40);
 915 |     const fireLightA = new THREE.PointLight(0xf97316, 0, 34, 1.6);
 916 |     const fireLightB = new THREE.PointLight(0xfb923c, 0, 28, 1.6);
 917 |     scene.add(hemi, keyLight, rimLight, fireLightA, fireLightB);
 918 | 
 919 |     // Cutaway geological plinth slab
 920 |     const plinthGeo = new THREE.BoxGeometry(WORLD_SIZE + 1.4, 3.2, WORLD_SIZE + 1.4);
 921 |     const plinthMat = new THREE.MeshStandardMaterial({ color: 0x131614, roughness: 0.92, metalness: 0.05 });
 922 |     const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
 923 |     plinthMesh.position.y = -2.25;
 924 |     scene.add(plinthMesh);
 925 | 
 926 |     const voxelTex = createPixelVoxelTexture();
 927 |     const bumpTex = createTerrainDetailBumpTexture();
 928 |     const smokeCloudTex = createSoftCloudTexture(
 929 |       "rgba(255,255,255,0.92)",
 930 |       "rgba(225,220,215,0.48)",
 931 |       "rgba(180,175,170,0.08)",
 932 |     );
 933 |     const flameGlowTex = createSoftCloudTexture(
 934 |       "rgba(255,250,200,1.0)",
 935 |       "rgba(255,130,30,0.85)",
 936 |       "rgba(220,40,10,0.0)",
 937 |     );
 938 | 
 939 |     // ---- 1A. HIGH-RES REALISTIC 128×128 CONTINUOUS TERRAIN ----
 940 |     const realGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, HIGH_SEG, HIGH_SEG);
 941 |     realGeo.rotateX(-Math.PI / 2);
 942 |     const realColorAttr = new THREE.BufferAttribute(new Float32Array(HIGH_VERTS * 3), 3);
 943 |     realGeo.setAttribute("color", realColorAttr);
 944 |     const realMat = new THREE.MeshStandardMaterial({
 945 |       vertexColors: true,
 946 |       roughness: 0.88,
 947 |       metalness: 0.04,
 948 |       bumpMap: bumpTex,
 949 |       bumpScale: 0.16,
 950 |       side: THREE.FrontSide,
 951 |     });
 952 |     const realTerrainMesh = new THREE.Mesh(realGeo, realMat);
 953 |     realTerrainMesh.receiveShadow = !isSoftwareGl;
 954 |     scene.add(realTerrainMesh);
 955 | 
 956 |     // ---- 1B. VOXEL 64×64 TERRACED COLUMNS ----
 957 |     const colGeo = new THREE.BoxGeometry(0.985, 1.0, 0.985);
 958 |     colGeo.translate(0, 0.5, 0);
 959 |     const colMat = new THREE.MeshLambertMaterial({ map: voxelTex, color: 0xffffff });
 960 |     const voxelTerrain = new THREE.InstancedMesh(colGeo, colMat, MAX_CELLS);
 961 |     voxelTerrain.receiveShadow = !isSoftwareGl;
 962 |     voxelTerrain.frustumCulled = false;
 963 |     scene.add(voxelTerrain);
 964 | 
 965 |     // ---- 2. INSTANCED SWAYING FOREST (Realistic cones vs Voxel cubes) ----
 966 |     const trunkGeo = new THREE.CylinderGeometry(0.06, 0.11, 0.7, 5);
 967 |     trunkGeo.translate(0, 0.35, 0);
 968 |     const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2d22 });
 969 |     const treeTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_CELLS);
 970 |     treeTrunks.frustumCulled = false;
 971 |     scene.add(treeTrunks);
 972 | 
 973 |     const coneCrownGeo = new THREE.ConeGeometry(0.46, 1.35, 6);
 974 |     coneCrownGeo.translate(0, 1.15, 0);
 975 |     const realCrowns = new THREE.InstancedMesh(
 976 |       coneCrownGeo,
 977 |       new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
 978 |       MAX_CELLS,
 979 |     );
 980 |     realCrowns.frustumCulled = false;
 981 |     scene.add(realCrowns);
 982 | 
 983 |     const upperConeGeo = new THREE.ConeGeometry(0.32, 1.05, 6);
 984 |     upperConeGeo.translate(0, 1.72, 0);
 985 |     const upperCrowns = new THREE.InstancedMesh(
 986 |       upperConeGeo,
 987 |       new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
 988 |       MAX_CELLS,
 989 |     );
 990 |     upperCrowns.frustumCulled = false;
 991 |     scene.add(upperCrowns);
 992 | 
 993 |     const voxelCrownGeo = new THREE.BoxGeometry(0.66, 0.72, 0.66);
 994 |     voxelCrownGeo.translate(0, 0.92, 0);
 995 |     const voxelCrowns = new THREE.InstancedMesh(
 996 |       voxelCrownGeo,
 997 |       new THREE.MeshLambertMaterial({ map: voxelTex, color: 0xffffff }),
 998 |       MAX_CELLS,
 999 |     );
1000 |     voxelCrowns.frustumCulled = false;
1001 |     scene.add(voxelCrowns);
1002 | 
1003 |     // ---- 2B. ANIMATED GLSL WATER RESERVOIR OVERLAY ----
1004 |     const waterTileGeo = new THREE.PlaneGeometry(1.04, 1.04);
1005 |     waterTileGeo.rotateX(-Math.PI / 2);
1006 |     const waterMat = createWaterShaderMaterial();
1007 |     const waterMesh = new THREE.InstancedMesh(waterTileGeo, waterMat, MAX_CELLS);
1008 |     waterMesh.frustumCulled = false;
1009 |     scene.add(waterMesh);
1010 | 
1011 |     // ---- 2C. REAL NAVIER-STOKES STABLE FLUIDS SOLVER + VOLUMETRIC LIQUID SHEETS ----
1012 |     const fluidState = createFluidSolver(GRID_WIDTH, GRID_HEIGHT);
1013 |     setFluidTerrainObstacles(fluidState, propsRef.current.dataset.elevation);
1014 |     let lastFluidDatasetId = propsRef.current.dataset.datasetVersionId;
1015 |     const fluidTex = new THREE.DataTexture(
1016 |       fluidState.rgbaBuffer,
1017 |       GRID_WIDTH,
1018 |       GRID_HEIGHT,
1019 |       THREE.RGBAFormat,
1020 |       THREE.UnsignedByteType,
1021 |     );
1022 |     fluidTex.magFilter = THREE.LinearFilter;
1023 |     fluidTex.minFilter = THREE.LinearFilter;
1024 |     fluidTex.wrapS = THREE.ClampToEdgeWrapping;
1025 |     fluidTex.wrapT = THREE.ClampToEdgeWrapping;
1026 |     fluidTex.needsUpdate = true;
1027 | 
1028 |     const FLUID_SHEET_HEIGHTS = [0.65, 1.9, 3.6, 5.7, 8.2];
1029 |     const fluidSheetGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 63, 63);
1030 |     fluidSheetGeo.rotateX(-Math.PI / 2);
1031 |     const fluidSheetsGroup = new THREE.Group();
1032 |     const fluidSheetMats: THREE.ShaderMaterial[] = [];
1033 |     FLUID_SHEET_HEIGHTS.forEach((_, sIdx) => {
1034 |       const mat = createFluidSheetMaterial(sIdx / Math.max(1, FLUID_SHEET_HEIGHTS.length - 1));
1035 |       mat.uniforms.uFluidTex.value = fluidTex;
1036 |       fluidSheetMats.push(mat);
1037 |       const mesh = new THREE.Mesh(fluidSheetGeo, mat);
1038 |       mesh.renderOrder = 2 + sIdx;
1039 |       fluidSheetsGroup.add(mesh);
1040 |     });
1041 |     scene.add(fluidSheetsGroup);
1042 | 
1043 |     // Track continuous fluid-advected streamline head positions (cells 0..63)
1044 |     const streamHeads = new Float32Array(STREAMLINE_COUNT * 3);
1045 |     for (let i = 0; i < STREAMLINE_COUNT; i++) {
1046 |       streamHeads[i * 3] = hash01(i * 19 + 5) * (GRID_WIDTH - 2) + 1;
1047 |       streamHeads[i * 3 + 1] = hash01(i * 31 + 3) * (GRID_HEIGHT - 2) + 1;
1048 |       streamHeads[i * 3 + 2] = 6.5 + hash01(i * 23 + 11) * 14;
1049 |     }
1050 | 
1051 |     // ---- 3. CUSTOM GLSL VOLUMETRIC FLAMES / SMOKE / EMBERS / DROP CASCADE ----
1052 |     const flamePos = new Float32Array(MAX_FLAMES * 3);
1053 |     const flameSize = new Float32Array(MAX_FLAMES);
1054 |     const flameHeat = new Float32Array(MAX_FLAMES);
1055 |     const flamePhase = new Float32Array(MAX_FLAMES);
1056 |     const flameCrown = new Float32Array(MAX_FLAMES);
1057 |     const flamePtGeo = new THREE.BufferGeometry();
1058 |     flamePtGeo.setAttribute("position", new THREE.BufferAttribute(flamePos, 3));
1059 |     flamePtGeo.setAttribute("aSize", new THREE.BufferAttribute(flameSize, 1));
1060 |     flamePtGeo.setAttribute("aHeat", new THREE.BufferAttribute(flameHeat, 1));
1061 |     flamePtGeo.setAttribute("aPhase", new THREE.BufferAttribute(flamePhase, 1));
1062 |     flamePtGeo.setAttribute("aCrown", new THREE.BufferAttribute(flameCrown, 1));
1063 |     const flameShaderMat = createFlameShaderMaterial();
1064 |     const flamePoints = new THREE.Points(flamePtGeo, flameShaderMat);
1065 |     flamePoints.frustumCulled = false;
1066 |     scene.add(flamePoints);
1067 | 
1068 |     const smokePos = new Float32Array(MAX_SMOKE * 3);
1069 |     const smokeSize = new Float32Array(MAX_SMOKE);
1070 |     const smokeLife = new Float32Array(MAX_SMOKE);
1071 |     const smokeSeed = new Float32Array(MAX_SMOKE);
1072 |     const smokePtGeo = new THREE.BufferGeometry();
1073 |     smokePtGeo.setAttribute("position", new THREE.BufferAttribute(smokePos, 3));
1074 |     smokePtGeo.setAttribute("aSize", new THREE.BufferAttribute(smokeSize, 1));
1075 |     smokePtGeo.setAttribute("aLife", new THREE.BufferAttribute(smokeLife, 1));
1076 |     smokePtGeo.setAttribute("aSeed", new THREE.BufferAttribute(smokeSeed, 1));
1077 |     const smokeShaderMat = createSmokeShaderMaterial();
1078 |     const smokePoints = new THREE.Points(smokePtGeo, smokeShaderMat);
1079 |     smokePoints.frustumCulled = false;
1080 |     scene.add(smokePoints);
1081 | 
1082 |     // Helicopter water/retardant drop cascade particles
1083 |     const dropPos = new Float32Array(MAX_DROP_PARTICLES * 3);
1084 |     const dropGeo = new THREE.BufferGeometry();
1085 |     dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
1086 |     const dropMat = new THREE.PointsMaterial({
1087 |       size: 1.05,
1088 |       map: smokeCloudTex,
1089 |       color: 0xf472b6,
1090 |       transparent: true,
1091 |       opacity: 0.72,
1092 |       depthWrite: false,
1093 |       sizeAttenuation: true,
1094 |     });
1095 |     const dropPoints = new THREE.Points(dropGeo, dropMat);
1096 |     dropPoints.frustumCulled = false;
1097 |     scene.add(dropPoints);
1098 | 
1099 |     // Ballistic ember spotting arcs + flying firebrands
1100 |     const spottingArcsGroup = new THREE.Group();
1101 |     scene.add(spottingArcsGroup);
1102 |     const spotBrandsPos = new Float32Array(48 * 3);
1103 |     const spotBrandsGeo = new THREE.BufferGeometry();
1104 |     spotBrandsGeo.setAttribute("position", new THREE.BufferAttribute(spotBrandsPos, 3));
1105 |     const spotBrandsMat = new THREE.PointsMaterial({
1106 |       size: 1.35,
1107 |       map: flameGlowTex,
1108 |       color: 0xfef08a,
1109 |       transparent: true,
1110 |       blending: THREE.AdditiveBlending,
1111 |       depthWrite: false,
1112 |       sizeAttenuation: true,
1113 |     });
1114 |     const spotBrandsPoints = new THREE.Points(spotBrandsGeo, spotBrandsMat);
1115 |     spotBrandsPoints.frustumCulled = false;
1116 |     scene.add(spotBrandsPoints);
1117 | 
1118 |     const emberPos = new Float32Array(MAX_EMBERS * 3);
1119 |     const emberPtGeo = new THREE.BufferGeometry();
1120 |     emberPtGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
1121 |     const emberPtMat = new THREE.PointsMaterial({
1122 |       size: 0.85,
1123 |       map: flameGlowTex,
1124 |       color: 0xfde047,
1125 |       transparent: true,
1126 |       blending: THREE.AdditiveBlending,
1127 |       depthWrite: false,
1128 |       sizeAttenuation: true,
1129 |     });
1130 |     const emberPoints = new THREE.Points(emberPtGeo, emberPtMat);
1131 |     emberPoints.frustumCulled = false;
1132 |     scene.add(emberPoints);
1133 | 
1134 |     // ---- 3B. VOXEL FLAME / SMOKE / EMBER INSTANCES ----
1135 |     const vFlameGeo = new THREE.BoxGeometry(0.56, 0.95, 0.56);
1136 |     vFlameGeo.translate(0, 0.475, 0);
1137 |     const vFlameMesh = new THREE.InstancedMesh(vFlameGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_FLAMES);
1138 |     vFlameMesh.frustumCulled = false;
1139 |     scene.add(vFlameMesh);
1140 | 
1141 |     const vSmokeGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
1142 |     const vSmokeMesh = new THREE.InstancedMesh(
1143 |       vSmokeGeo,
1144 |       new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.52, depthWrite: false }),
1145 |       MAX_SMOKE,
1146 |     );
1147 |     vSmokeMesh.frustumCulled = false;
1148 |     scene.add(vSmokeMesh);
1149 | 
1150 |     // ---- 4. RAIN STREAKS (InstancedMesh, visible when precipitationMmPerHr > 0) ----
1151 |     const rainGeo = new THREE.BoxGeometry(0.05, 1.8, 0.05);
1152 |     const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.52, depthWrite: false });
1153 |     const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
1154 |     rainMesh.frustumCulled = false;
1155 |     scene.add(rainMesh);
1156 | 
1157 |     // ---- 5. 3D WIND STREAMLINE RIBBONS ----
1158 |     const streamPositions = new Float32Array(STREAMLINE_COUNT * 2 * 3);
1159 |     const streamGeo = new THREE.BufferGeometry();
1160 |     streamGeo.setAttribute("position", new THREE.BufferAttribute(streamPositions, 3));
1161 |     const streamMat = new THREE.LineBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.52 });
1162 |     const streamlineLines = new THREE.LineSegments(streamGeo, streamMat);
1163 |     streamlineLines.frustumCulled = false;
1164 |     scene.add(streamlineLines);
1165 | 
1166 |     const selRing = new THREE.LineSegments(
1167 |       new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 0.48, 1.18)),
1168 |       new THREE.LineBasicMaterial({ color: 0xf97316 }),
1169 |     );
1170 |     selRing.visible = false;
1171 |     scene.add(selRing);
1172 | 
1173 |     const beaconGeo = new THREE.CylinderGeometry(0.14, 0.34, 18, 12);
1174 |     beaconGeo.translate(0, 9, 0);
1175 |     const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.36, depthWrite: false });
1176 |     const secondaryBeacon = new THREE.Mesh(beaconGeo, beaconMat);
1177 |     secondaryBeacon.visible = false;
1178 |     scene.add(secondaryBeacon);
1179 | 
1180 |     const secondaryRing = new THREE.Mesh(
1181 |       new THREE.RingGeometry(1.2, 1.65, 24),
1182 |       new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, depthWrite: false }),
1183 |     );
1184 |     secondaryRing.rotation.x = -Math.PI / 2;
1185 |     secondaryRing.visible = false;
1186 |     scene.add(secondaryRing);
1187 | 
1188 |     const unitsGroup = new THREE.Group();
1189 |     const assetsGroup = new THREE.Group();
1190 |     const routesGroup = new THREE.Group();
1191 |     const windArrowsGroup = new THREE.Group();
1192 |     const frontsGroup = new THREE.Group();
1193 |     scene.add(unitsGroup, assetsGroup, routesGroup, windArrowsGroup, frontsGroup);
1194 | 
1195 |     const unitMarkerMap = new Map<string, THREE.Group>();
1196 |     const unitSmoothPos = new Map<string, THREE.Vector3>();
1197 |     const activeBurningCoords: Array<{ x: number; y: number; z: number; inten: number; crown: number }> = [];
1198 |     const activeDropOrigins: Array<{ x: number; y: number; z: number; isAerial: boolean }> = [];
1199 |     const activeSpotCurves: Array<{ p0: THREE.Vector3; p1: THREE.Vector3; p2: THREE.Vector3 }> = [];
1200 |     const treeSeeds: Array<{ idx: number; wx: number; wz: number; baseY: number; scale: number; phase: number; colorHex: number }> = [];
1201 |     let minDatasetElev = 0;
1202 | 
1203 |     const gridToWorldX = (col: number) => col - HALF + 0.5;
1204 |     const gridToWorldZ = (row: number) => row - HALF + 0.5;
1205 |     const getTopY = (r: number, c: number) => {
1206 |       const ds = propsRef.current.dataset;
1207 |       const elev = ds.elevation[cellIndex(Math.max(0, Math.min(63, Math.round(r))), Math.max(0, Math.min(63, Math.round(c))))];
1208 |       return Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
1209 |     };
1210 | 
1211 |     const dummy = new THREE.Object3D();
1212 | 
1213 |     const applyAtmosphere = (tod: TimeOfDayPreset, smokeFrac: number) => {
1214 |       if (tod === "day") {
1215 |         skyMat.uniforms.topColor.value.setHex(0x2563eb);
1216 |         skyMat.uniforms.horizonColor.value.setHex(0xcbd5e1);
1217 |         skyMat.uniforms.sunColor.value.setHex(0xfffbeb);
1218 |         skyMat.uniforms.sunDir.value.set(0.45, 0.72, 0.35);
1219 |         keyLight.color.setHex(0xfff7ed);
1220 |         keyLight.intensity = 1.9;
1221 |         keyLight.position.set(42, 68, 30);
1222 |         hemi.color.setHex(0xe0f2fe);
1223 |         hemi.groundColor.setHex(0x334133);
1224 |         hemi.intensity = 0.9;
1225 |         fog.color.setHex(0xc4ccd4);
1226 |         fog.density = 0.0034 + smokeFrac * 0.0032;
1227 |         plinthMat.color.setHex(0x272d27);
1228 |       } else if (tod === "night") {
1229 |         skyMat.uniforms.topColor.value.setHex(0x020617);
1230 |         skyMat.uniforms.horizonColor.value.setHex(0x1e293b);
1231 |         skyMat.uniforms.sunColor.value.setHex(0x64748b);
1232 |         skyMat.uniforms.sunDir.value.set(-0.35, 0.4, -0.6);
1233 |         keyLight.color.setHex(0x93c5fd);
1234 |         keyLight.intensity = 0.52;
1235 |         keyLight.position.set(-40, 48, -32);
1236 |         hemi.color.setHex(0x1e293b);
1237 |         hemi.groundColor.setHex(0x080b08);
1238 |         hemi.intensity = 0.5;
1239 |         fog.color.setHex(0x0f172a);
1240 |         fog.density = 0.0048 + smokeFrac * 0.0035;
1241 |         plinthMat.color.setHex(0x090b0a);
1242 |       } else {
1243 |         // Golden hour cinematic default
1244 |         skyMat.uniforms.topColor.value.setHex(0x1b3358);
1245 |         skyMat.uniforms.horizonColor.value.setHex(0xe0965c);
1246 |         skyMat.uniforms.sunColor.value.setHex(0xffdfa8);
1247 |         skyMat.uniforms.sunDir.value.set(0.58, 0.25, 0.42);
1248 |         keyLight.color.setHex(0xffcfa0);
1249 |         keyLight.intensity = 1.95;
1250 |         keyLight.position.set(54, 28, 36);
1251 |         hemi.color.setHex(0xfde6c4);
1252 |         hemi.groundColor.setHex(0x1d241c);
1253 |         hemi.intensity = 0.78;
1254 |         fog.color.setHex(0xb48466);
1255 |         fog.density = 0.004 + smokeFrac * 0.004;
1256 |         plinthMat.color.setHex(0x141715);
1257 |       }
1258 |       skyMat.uniforms.smokeIntensity.value = Math.min(0.85, 0.14 + smokeFrac * 0.75);
1259 |     };
1260 | 
1261 |     const colorForCell = (
1262 |       ds: DatasetVersion,
1263 |       snap: TickSnapshot,
1264 |       risk: number[],
1265 |       layer: BaseLayerType,
1266 |       idx: number,
1267 |       isDark: boolean,
1268 |     ) => {
1269 |       if (layer === "vegetation") {
1270 |         const v = ds.vegetation[idx];
1271 |         if (v === 6) _color.setHex(isDark ? 0x1c3a26 : 0x285135);
1272 |         else if (v === 5) _color.setHex(isDark ? 0x294c31 : 0x3b6944);
1273 |         else if (v === 4) _color.setHex(isDark ? 0x3f5731 : 0x57753b);
1274 |         else if (v === 3) _color.setHex(isDark ? 0x566c33 : 0x7c9c46);
1275 |         else if (v === 7) _color.setHex(isDark ? 0x62552b : 0x8e7c3a);
1276 |         else if (v === 2) _color.setHex(isDark ? 0x475569 : 0x94a3b8);
1277 |         else if (v === 1) _color.setHex(isDark ? 0x4b5563 : 0x71717a);
1278 |         else _color.setHex(isDark ? 0x174166 : 0x2563eb);
1279 |         // Granite rock shading on steep slopes
1280 |         if (ds.slopeDeg[idx] > 26 && v !== 0) {
1281 |           _c2.setHex(0x5c5b57);
1282 |           _color.lerp(_c2, Math.min(0.65, (ds.slopeDeg[idx] - 26) / 24));
1283 |         }
1284 |       } else if (layer === "elevation") {
1285 |         const t = (ds.elevation[idx] - minDatasetElev) / 600;
1286 |         const s = Math.min(1, Math.max(0.18, 0.2 + t * 0.68));
1287 |         _color.setRGB(s * 0.94, s, s * 0.9);
1288 |       } else if (layer === "slope") {
1289 |         const t = Math.min(1, ds.slopeDeg[idx] / 42);
1290 |         const s = 0.2 + t * 0.66;
1291 |         _color.setRGB(s, s * 0.96, s * 0.9);
1292 |       } else if (layer === "moisture") {
1293 |         const t = Math.min(1, ds.fuelMoisture[idx]);
1294 |         _color.setRGB(0.56 * (1 - t) + 0.16 * t, 0.44 * (1 - t) + 0.46 * t, 0.28 * (1 - t) + 0.56 * t);
1295 |       } else if (layer === "risk") {
1296 |         const v = risk[idx] ?? 0;
1297 |         if (v < 0.45) {
1298 |           const s = 0.16 + (v / 0.45) * 0.24;
1299 |           _color.setRGB(s, s * 1.12, s * 0.95);
1300 |         } else {
1301 |           const t = Math.min(1, (v - 0.45) / 0.55);
1302 |           _color.setRGB(0.38 + t * 0.6, 0.44 - t * 0.16, 0.32 - t * 0.26);
1303 |         }
1304 |       } else {
1305 |         const eta = snap.arrivalTimeMin[idx];
1306 |         if (eta === null) _color.setHex(isDark ? 0x1b211b : 0xcbd0c6);
1307 |         else {
1308 |           const t = Math.min(1, Math.max(0, eta - snap.simulatedMinutes) / 180);
1309 |           _color.setRGB(0.95 * (1 - t) + 0.24 * t, 0.36 * (1 - t) + 0.34 * t, 0.05 * (1 - t) + 0.28 * t);
1310 |         }
1311 |       }
1312 | 
1313 |       if (ds.waterSources[idx] === 1) _color.setHex(0x0c4a6e);
1314 |       else if (ds.roads[idx] === 1) _color.lerp(_roadColor, 0.48);
1315 | 
1316 |       // Subtle topographic contour lines (every 50 m elevation band)
1317 |       if (propsRef.current.showContours && ds.waterSources[idx] === 0 && layer === "vegetation") {
1318 |         const elevBand = Math.abs((ds.elevation[idx] % 50) - 25);
1319 |         if (elevBand > 22.8) {
1320 |           _c2.setHex(isDark ? 0x0b0e0b : 0x2f362e);
1321 |           _color.lerp(_c2, 0.28);
1322 |         }
1323 |       }
1324 | 
1325 |       if (snap.suppressionEffect[idx] > 8) {
1326 |         const eff = Math.min(1, snap.suppressionEffect[idx] / 100);
1327 |         _color.lerp(isDark ? _suppDark : _suppLight, eff * 0.52);
1328 |       }
1329 | 
1330 |       // Distinctive pink-coral Phos-Chek retardant strips from aerial drops
1331 |       const ret = snap.retardantLevel ? snap.retardantLevel[idx] : 0;
1332 |       if (ret > 15 && snap.fireStates[idx] !== 3) {
1333 |         _color.lerp(_retardantColor, Math.min(0.62, ret / 110));
1334 |       }
1335 | 
1336 |       const fs = snap.fireStates[idx];
1337 |       if (fs === 3) {
1338 |         // Freshly burned char retains glowing ember fissures (smolderHeat)
1339 |         const sm = snap.smolderHeat ? snap.smolderHeat[idx] / 100 : 0;
1340 |         _color.setHex(isDark ? 0x11110f : 0x252422);
1341 |         if (sm > 0.08) {
1342 |           _color.lerp(_emberGlow, Math.min(0.75, sm * 0.68));
1343 |         }
1344 |       } else if (fs === 2) {
1345 |         const cr = snap.crownState ? snap.crownState[idx] : 1;
1346 |         _color.setHex(cr >= 3 ? 0xfef08a : cr === 2 ? 0xfb923c : 0xea580c);
1347 |       } else if (fs === 1) {
1348 |         _color.setHex(0xfdba74);
1349 |       }
1350 |     };
1351 | 
1352 |     const syncScene = () => {
1353 |       const {
1354 |         dataset: ds,
1355 |         snapshot: snap,
1356 |         riskLayer: risk,
1357 |         baseLayer: layer,
1358 |         selectedCell: sel,
1359 |         dark: isDark,
1360 |         renderStyle: style,
1361 |         timeOfDay: tod,
1362 |         showTrees: treesVisible,
1363 |         secondaryIgnition: secIgn,
1364 |         previousWindFromDeg: prevWind,
1365 |         activeFronts: fronts,
1366 |         windOverride: wOv,
1367 |       } = propsRef.current;
1368 | 
1369 |       const isRealistic = style === "realistic";
1370 |       realTerrainMesh.visible = isRealistic;
1371 |       voxelTerrain.visible = !isRealistic;
1372 |       realCrowns.visible = isRealistic && treesVisible;
1373 |       upperCrowns.visible = isRealistic && treesVisible;
1374 |       voxelCrowns.visible = !isRealistic && treesVisible;
1375 |       treeTrunks.visible = treesVisible;
1376 |       waterMesh.visible = isRealistic;
1377 |       flamePoints.visible = isRealistic;
1378 |       smokePoints.visible = isRealistic;
1379 |       emberPoints.visible = isRealistic;
1380 |       dropPoints.visible = true;
1381 |       spottingArcsGroup.visible = true;
1382 |       spotBrandsPoints.visible = true;
1383 |       vFlameMesh.visible = !isRealistic;
1384 |       vSmokeMesh.visible = !isRealistic;
1385 | 
1386 |       minDatasetElev = Math.min(...ds.elevation);
1387 |       if (ds.datasetVersionId !== lastFluidDatasetId) {
1388 |         setFluidTerrainObstacles(fluidState, ds.elevation);
1389 |         resetFluidSolver(fluidState);
1390 |         lastFluidDatasetId = ds.datasetVersionId;
1391 |       }
1392 |       // Drape the 5 volumetric liquid advection sheets cleanly over terrain elevation
1393 |       const sheetPos = fluidSheetGeo.attributes.position as THREE.BufferAttribute;
1394 |       for (let gz = 0; gz < GRID_HEIGHT; gz++) {
1395 |         for (let gx = 0; gx < GRID_WIDTH; gx++) {
1396 |           const vi = gz * GRID_WIDTH + gx;
1397 |           const elev = ds.elevation[cellIndex(gz, gx)];
1398 |           const yBase = Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
1399 |           sheetPos.setY(vi, yBase);
1400 |         }
1401 |       }
1402 |       sheetPos.needsUpdate = true;
1403 |       fluidSheetsGroup.children.forEach((child, sIdx) => {
1404 |         child.position.y = FLUID_SHEET_HEIGHTS[sIdx];
1405 |       });
1406 | 
1407 |       // Update 128×128 continuous terrain mesh if in realistic mode
1408 |       if (isRealistic) {
1409 |         const pos = realGeo.attributes.position as THREE.BufferAttribute;
1410 |         const col = realGeo.attributes.color as THREE.BufferAttribute;
1411 |         const side = HIGH_SEG + 1;
1412 |         for (let gz = 0; gz < side; gz++) {
1413 |           const rf = (gz / HIGH_SEG) * (GRID_HEIGHT - 1);
1414 |           const ri = Math.round(rf);
1415 |           for (let gx = 0; gx < side; gx++) {
1416 |             const cf = (gx / HIGH_SEG) * (GRID_WIDTH - 1);
1417 |             const ci = Math.round(cf);
1418 |             const vi = gz * side + gx;
1419 |             const elev = sampleElevBilinear(ds.elevation, rf, cf);
1420 |             const y = Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
1421 |             pos.setY(vi, y);
1422 |             colorForCell(ds, snap, risk, layer, cellIndex(ri, ci), isDark);
1423 |             col.setXYZ(vi, _color.r, _color.g, _color.b);
1424 |           }
1425 |         }
1426 |         pos.needsUpdate = true;
1427 |         col.needsUpdate = true;
1428 |         realGeo.computeVertexNormals();
1429 |       }
1430 | 
1431 |       // Update 64×64 voxel grid + gather trees + water tiles + active fire coords
1432 |       treeSeeds.length = 0;
1433 |       activeBurningCoords.length = 0;
1434 |       let fireSumX = 0, fireSumY = 0, fireSumZ = 0;
1435 |       let treeCount = 0;
1436 |       let waterCount = 0;
1437 | 
1438 |       for (let r = 0; r < GRID_HEIGHT; r++) {
1439 |         for (let c = 0; c < GRID_WIDTH; c++) {
1440 |           const idx = cellIndex(r, c);
1441 |           const fs = snap.fireStates[idx];
1442 |           const wx = gridToWorldX(c);
1443 |           const wz = gridToWorldZ(r);
1444 |           const topY = getTopY(r, c);
1445 |           const h = Math.max(0.4, Math.round((topY + 0.7) * 5) / 5);
1446 |           const surfY = isRealistic ? topY : h - 0.7;
1447 | 
1448 |           if (!isRealistic) {
1449 |             dummy.position.set(wx, -0.7, wz);
1450 |             dummy.scale.set(1, h, 1);
1451 |             dummy.rotation.set(0, 0, 0);
1452 |             dummy.updateMatrix();
1453 |             voxelTerrain.setMatrixAt(idx, dummy.matrix);
1454 |             colorForCell(ds, snap, risk, layer, idx, isDark);
1455 |             voxelTerrain.setColorAt(idx, _color);
1456 |           } else if (ds.waterSources[idx] === 1) {
1457 |             dummy.position.set(wx, topY + 0.06, wz);
1458 |             dummy.scale.set(1, 1, 1);
1459 |             dummy.rotation.set(0, 0, 0);
1460 |             dummy.updateMatrix();
1461 |             waterMesh.setMatrixAt(waterCount++, dummy.matrix);
1462 |           }
1463 | 
1464 |           if (fs === 2 || fs === 1) {
1465 |             const cr = snap.crownState ? snap.crownState[idx] : 1;
1466 |             activeBurningCoords.push({
1467 |               x: wx,
1468 |               y: surfY,
1469 |               z: wz,
1470 |               inten: fs === 2 ? snap.intensities[idx] : Math.max(300, snap.intensities[idx]),
1471 |               crown: cr,
1472 |             });
1473 |             fireSumX += wx;
1474 |             fireSumY += surfY;
1475 |             fireSumZ += wz;
1476 |           }
1477 | 
1478 |           const veg = ds.vegetation[idx];
1479 |           if (treesVisible && (veg === 5 || veg === 6 || (veg === 4 && hash01(idx) > 0.56)) && ds.roads[idx] === 0 && ds.waterSources[idx] === 0 && fs !== 3) {
1480 |             const tScale = (veg === 6 ? 1.18 : veg === 5 ? 0.94 : 0.68) * (0.82 + hash01(idx + 7) * 0.42);
1481 |             const cHex = fs === 2 || fs === 1 ? 0x9a3412 : veg === 6 ? 0x1e4628 : veg === 5 ? 0x2f5e35 : 0x4b6e39;
1482 |             // Heat scorch browning adjacent to burning cells
1483 |             let scorched = false;
1484 |             if (fs === 0 && r > 0 && r < 63 && c > 0 && c < 63) {
1485 |               if (
1486 |                 snap.fireStates[idx - 1] === 2 ||
1487 |                 snap.fireStates[idx + 1] === 2 ||
1488 |                 snap.fireStates[idx - GRID_WIDTH] === 2 ||
1489 |                 snap.fireStates[idx + GRID_WIDTH] === 2
1490 |               ) {
1491 |                 scorched = true;
1492 |               }
1493 |             }
1494 |             const crownCode = snap.crownState ? snap.crownState[idx] : 0;
1495 |             treeSeeds.push({ idx, wx, wz, baseY: surfY, scale: tScale, phase: hash01(idx * 17) * Math.PI * 2, colorHex: cHex });
1496 |             _color.setHex(crownCode >= 3 ? 0xf97316 : crownCode === 2 ? 0xc2410c : cHex);
1497 |             if (scorched && fs === 0) _color.lerp(_scorchColor, 0.58);
1498 |             realCrowns.setColorAt(treeCount, _color);
1499 |             _c2.copy(_color).multiplyScalar(1.16);
1500 |             upperCrowns.setColorAt(treeCount, _c2);
1501 |             voxelCrowns.setColorAt(treeCount, _color);
1502 |             treeCount++;
1503 |           }
1504 |         }
1505 |       }
1506 | 
1507 |       waterMesh.count = waterCount;
1508 |       waterMesh.instanceMatrix.needsUpdate = true;
1509 | 
1510 |       if (!isRealistic) {
1511 |         voxelTerrain.instanceMatrix.needsUpdate = true;
1512 |         if (voxelTerrain.instanceColor) voxelTerrain.instanceColor.needsUpdate = true;
1513 |       }
1514 |       treeTrunks.count = treeCount;
1515 |       realCrowns.count = treeCount;
1516 |       upperCrowns.count = treeCount;
1517 |       voxelCrowns.count = treeCount;
1518 |       if (realCrowns.instanceColor) realCrowns.instanceColor.needsUpdate = true;
1519 |       if (upperCrowns.instanceColor) upperCrowns.instanceColor.needsUpdate = true;
1520 |       if (voxelCrowns.instanceColor) voxelCrowns.instanceColor.needsUpdate = true;
1521 | 
1522 |       // Rebuild ballistic parabolic ember spotting arcs (clean disposal to prevent GPU leaks)
1523 |       while (spottingArcsGroup.children.length > 0) {
1524 |         const ch = spottingArcsGroup.children[0] as THREE.Line;
1525 |         ch.geometry?.dispose();
1526 |         (ch.material as THREE.Material | undefined)?.dispose();
1527 |         spottingArcsGroup.remove(ch);
1528 |       }
1529 |       activeSpotCurves.length = 0;
1530 |       const spots = (snap.spottingEvents ?? []).slice(-16);
1531 |       for (const sp of spots) {
1532 |         const sx = gridToWorldX(sp.from.col);
1533 |         const sz = gridToWorldZ(sp.from.row);
1534 |         const sy = getTopY(sp.from.row, sp.from.col) + 1.4;
1535 |         const tx = gridToWorldX(sp.to.col);
1536 |         const tz = gridToWorldZ(sp.to.row);
1537 |         const ty = getTopY(sp.to.row, sp.to.col) + 0.4;
1538 |         const arcHeight = Math.max(4.5, Math.min(16, sp.distanceM * 0.015));
1539 |         const p0 = new THREE.Vector3(sx, sy, sz);
1540 |         const p2 = new THREE.Vector3(tx, ty, tz);
1541 |         const p1 = new THREE.Vector3((sx + tx) * 0.5, Math.max(sy, ty) + arcHeight, (sz + tz) * 0.5);
1542 |         activeSpotCurves.push({ p0, p1, p2 });
1543 |         const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
1544 |         const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(18));
1545 |         const arcMat = new THREE.LineBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.52 });
1546 |         spottingArcsGroup.add(new THREE.Line(arcGeo, arcMat));
1547 |       }
1548 | 
1549 |       // Dynamic fire bounce lighting (dual front glow!)
1550 |       const smokeFrac = Math.min(1, activeBurningCoords.length / 45);
1551 |       applyAtmosphere(tod, smokeFrac);
1552 |       if (activeBurningCoords.length > 0) {
1553 |         fireLightA.position.set(fireSumX / activeBurningCoords.length, fireSumY / activeBurningCoords.length + 3.8, fireSumZ / activeBurningCoords.length);
1554 |         fireLightA.intensity = (tod === "night" ? 42 : 22) * Math.min(1.6, 0.5 + activeBurningCoords.length * 0.05);
1555 |       } else {
1556 |         fireLightA.intensity = 0;
1557 |       }
1558 |       if (secIgn) {
1559 |         fireLightB.position.set(gridToWorldX(secIgn.col), getTopY(secIgn.row, secIgn.col) + 4, gridToWorldZ(secIgn.row));
1560 |         fireLightB.intensity = tod === "night" ? 28 : 14;
1561 |       } else {
1562 |         fireLightB.intensity = 0;
1563 |       }
1564 | 
1565 |       // Assets
1566 |       while (assetsGroup.children.length > 0) assetsGroup.remove(assetsGroup.children[0]);
1567 |       for (const a of ds.assets) {
1568 |         const grp = buildAssetModel(a.type, tod === "night");
1569 |         grp.position.set(gridToWorldX(a.col), getTopY(a.row, a.col), gridToWorldZ(a.row));
1570 |         assetsGroup.add(grp);
1571 |       }
1572 | 
1573 |       // Units & routes
1574 |       unitsGroup.visible = propsRef.current.showUnits;
1575 |       routesGroup.visible = propsRef.current.showRoutes;
1576 |       while (routesGroup.children.length > 0) {
1577 |         const ch = routesGroup.children[0] as THREE.Line;
1578 |         ch.geometry?.dispose();
1579 |         routesGroup.remove(ch);
1580 |       }
1581 |       // Track actively suppressing units for falling water/retardant drop cascades
1582 |       activeDropOrigins.length = 0;
1583 |       const activeIds = new Set<string>();
1584 |       for (const u of snap.units) {
1585 |         activeIds.add(u.unitId);
1586 |         let group = unitMarkerMap.get(u.unitId);
1587 |         if (!group) {
1588 |           group = buildUnitModel(u.movementProfile === "AERIAL");
1589 |           unitMarkerMap.set(u.unitId, group);
1590 |           unitsGroup.add(group);
1591 |         }
1592 |         const isFailed = Boolean(u.failed) || u.state === UnitState.UNAVAILABLE;
1593 |         const surfY = getTopY(u.position.row, u.position.col);
1594 |         const target = new THREE.Vector3(
1595 |           gridToWorldX(u.position.col),
1596 |           surfY + (u.movementProfile === "AERIAL" && !isFailed ? 4.2 : 0.08),
1597 |           gridToWorldZ(u.position.row),
1598 |         );
1599 |         if (u.state === UnitState.SUPPRESSING && !isFailed) {
1600 |           activeDropOrigins.push({
1601 |             x: target.x,
1602 |             y: target.y,
1603 |             z: target.z,
1604 |             isAerial: u.movementProfile === "AERIAL",
1605 |           });
1606 |         }
1607 |         if (!unitSmoothPos.has(u.unitId)) {
1608 |           unitSmoothPos.set(u.unitId, target.clone());
1609 |           group.position.copy(target);
1610 |         }
1611 |         group.userData.targetPos = target;
1612 |         group.userData.isFailed = isFailed;
1613 |         group.rotation.z = isFailed ? 0.28 : 0;
1614 | 
1615 |         const hull = group.getObjectByName("unitHull") as THREE.Mesh | undefined;
1616 |         if (hull && hull.material instanceof THREE.MeshStandardMaterial) {
1617 |           hull.material.color.setHex(unitColorHex(u.state, u.failed));
1618 |         }
1619 |         const failMarker = group.getObjectByName("failMarker");
1620 |         if (failMarker) failMarker.visible = isFailed;
1621 | 
1622 |         if (!isFailed && u.route && u.route.length > 1) {
1623 |           const pts = u.route.slice(u.routeIndex).map(
1624 |             (pt) => new THREE.Vector3(gridToWorldX(pt.col), getTopY(pt.row, pt.col) + 0.52, gridToWorldZ(pt.row)),
1625 |           );
1626 |           if (pts.length > 1) {
1627 |             const rGeo = new THREE.BufferGeometry().setFromPoints(pts);
1628 |             const rMat = new THREE.LineBasicMaterial({
1629 |               color: u.state === UnitState.SUPPRESSING ? 0xf97316 : 0x38bdf8,
1630 |               transparent: true,
1631 |               opacity: 0.92,
1632 |             });
1633 |             routesGroup.add(new THREE.Line(rGeo, rMat));
1634 |           }
1635 |         }
1636 |       }
1637 |       for (const [uid, grp] of unitMarkerMap.entries()) {
1638 |         if (!activeIds.has(uid)) {
1639 |           unitsGroup.remove(grp);
1640 |           unitMarkerMap.delete(uid);
1641 |           unitSmoothPos.delete(uid);
1642 |         }
1643 |       }
1644 | 
1645 |       // Wind arrow helpers (live wind override aware!)
1646 |       const liveFrom = wOv?.windFromDeg ?? snap.summary.windFromDeg;
1647 |       const liveSpeed = wOv?.windSpeedMps ?? snap.summary.windSpeedMps;
1648 |       while (windArrowsGroup.children.length > 0) windArrowsGroup.remove(windArrowsGroup.children[0]);
1649 |       windArrowsGroup.visible = propsRef.current.showStreamlines;
1650 |       const toRad = ((liveFrom + 180) * Math.PI) / 180;
1651 |       const wDir = new THREE.Vector3(Math.sin(toRad), 0, -Math.cos(toRad)).normalize();
1652 |       for (let r = 14; r < GRID_HEIGHT; r += 20) {
1653 |         for (let c = 14; c < GRID_WIDTH; c += 20) {
1654 |           const origin = new THREE.Vector3(gridToWorldX(c), getTopY(r, c) + 9.2, gridToWorldZ(r));
1655 |           windArrowsGroup.add(new THREE.ArrowHelper(wDir, origin, Math.min(7.5, 3.0 + liveSpeed * 0.2), prevWind !== null ? 0xf97316 : 0xfef3c7, 1.1, 0.65));
1656 |         }
1657 |       }
1658 |       if (prevWind !== null) {
1659 |         const pRad = ((prevWind + 180) * Math.PI) / 180;
1660 |         const pDir = new THREE.Vector3(Math.sin(pRad), 0, -Math.cos(pRad)).normalize();
1661 |         windArrowsGroup.add(new THREE.ArrowHelper(pDir, new THREE.Vector3(0, 14.5, 0), 8.2, 0x94a3b8, 1.0, 0.6));
1662 |       }
1663 | 
1664 |       // Secondary beacon & fronts
1665 |       if (secIgn) {
1666 |         const sx = gridToWorldX(secIgn.col);
1667 |         const sz = gridToWorldZ(secIgn.row);
1668 |         const sy = getTopY(secIgn.row, secIgn.col);
1669 |         secondaryBeacon.visible = true;
1670 |         secondaryBeacon.position.set(sx, sy, sz);
1671 |         secondaryRing.visible = true;
1672 |         secondaryRing.position.set(sx, sy + 0.35, sz);
1673 |       } else {
1674 |         secondaryBeacon.visible = false;
1675 |         secondaryRing.visible = false;
1676 |       }
1677 | 
1678 |       while (frontsGroup.children.length > 0) {
1679 |         const ch = frontsGroup.children[0] as THREE.Mesh;
1680 |         ch.geometry?.dispose();
1681 |         frontsGroup.remove(ch);
1682 |       }
1683 |       fronts.forEach((f, idx) => {
1684 |         const rad = Math.max(2.0, Math.min(8.5, Math.sqrt(f.cellCount) * 0.95));
1685 |         const ring = new THREE.Mesh(
1686 |           new THREE.RingGeometry(rad, rad + 0.3, 28),
1687 |           new THREE.MeshBasicMaterial({
1688 |             color: idx === 0 ? 0xf97316 : 0xfacc15,
1689 |             side: THREE.DoubleSide,
1690 |             transparent: true,
1691 |             opacity: 0.72,
1692 |             depthWrite: false,
1693 |           }),
1694 |         );
1695 |         ring.rotation.x = -Math.PI / 2;
1696 |         ring.position.set(gridToWorldX(f.centroid.col), getTopY(f.centroid.row, f.centroid.col) + 0.38, gridToWorldZ(f.centroid.row));
1697 |         frontsGroup.add(ring);
1698 |       });
1699 | 
1700 |       if (sel) {
1701 |         selRing.visible = true;
1702 |         selRing.position.set(gridToWorldX(sel.col), getTopY(sel.row, sel.col) + 0.25, gridToWorldZ(sel.row));
1703 |       } else {
1704 |         selRing.visible = false;
1705 |       }
1706 |     };
1707 | 
1708 |     // Animated real-time loop
1709 |     let frameId = 0;
1710 |     let disposed = false;
1711 |     let lastPerf = performance.now();
1712 |     let frames = 0;
1713 | 
1714 |     let lastFrameNow = performance.now();
1715 |     let simTimeSec = 0;
1716 |     const desiredCamPos = new THREE.Vector3();
1717 |     const desiredCamTarget = new THREE.Vector3();
1718 |     let userDragging = false;
1719 |     controls.addEventListener("start", () => { userDragging = true; });
1720 |     controls.addEventListener("end", () => { userDragging = false; });
1721 | 
1722 |     const tickLoop = (now: number) => {
1723 |       if (disposed) return;
1724 |       const rawDtSec = Math.min(0.05, Math.max(0.008, (now - lastFrameNow) * 0.001));
1725 |       lastFrameNow = now;
1726 |       const {
1727 |         snapshot: snap,
1728 |         renderStyle: style,
1729 |         showParticles: showP,
1730 |         showStreamlines: showS,
1731 |         autoOrbit: orbit,
1732 |         windOverride: wOv,
1733 |         enableFluid: fluidOn,
1734 |         showFluidSheets: sheetsOn,
1735 |         fluidParams: fParams,
1736 |         cinematicMode: isCinema,
1737 |         timeScale: tScale,
1738 |         cameraTargetPose: camPose,
1739 |       } = propsRef.current;
1740 | 
1741 |       const effectiveScale = Math.max(0.15, Math.min(2.5, tScale));
1742 |       const dtSec = rawDtSec * effectiveScale;
1743 |       simTimeSec += dtSec;
1744 |       const tSec = simTimeSec;
1745 | 
1746 |       if (isCinema && camPose && !userDragging) {
1747 |         // Ultra-smooth slow damped cinematic camera glide (never snaps!)
1748 |         desiredCamPos.set(camPose.position[0], camPose.position[1], camPose.position[2]);
1749 |         desiredCamTarget.set(camPose.target[0], camPose.target[1], camPose.target[2]);
1750 |         const alpha = 1 - Math.exp(-rawDtSec * 0.85);
1751 |         camera.position.lerp(desiredCamPos, alpha);
1752 |         controls.target.lerp(desiredCamTarget, alpha);
1753 |         controls.autoRotate = false;
1754 |       } else {
1755 |         controls.autoRotate = isCinema ? true : orbit;
1756 |         controls.autoRotateSpeed = isCinema ? 0.24 : 0.65;
1757 |       }
1758 |       controls.update();
1759 | 
1760 |       const liveFrom = wOv?.windFromDeg ?? snap.summary.windFromDeg;
1761 |       const liveSpeed = wOv?.windSpeedMps ?? snap.summary.windSpeedMps;
1762 |       const rainMm = wOv?.precipitationMmPerHr ?? 0;
1763 |       const toRad = ((liveFrom + 180) * Math.PI) / 180;
1764 |       const wdx = Math.sin(toRad);
1765 |       const wdz = -Math.cos(toRad);
1766 |       const windPush = Math.min(2.6, 0.28 + liveSpeed * 0.095);
1767 |       const isRealistic = style === "realistic";
1768 | 
1769 |       // Step real Navier-Stokes incompressible liquid/smoke fluid solver
1770 |       if (fluidOn) {
1771 |         const aerialList = snap.units
1772 |           .filter((u) => u.movementProfile === "AERIAL" && !u.failed)
1773 |           .map((u) => ({ row: u.position.row, col: u.position.col, suppressing: u.state === UnitState.SUPPRESSING }));
1774 |         stepFluidSolver(
1775 |           fluidState,
1776 |           {
1777 |             fireStates: snap.fireStates,
1778 |             intensities: snap.intensities,
1779 |             crownState: snap.crownState,
1780 |             smolderHeat: snap.smolderHeat,
1781 |             retardantLevel: snap.retardantLevel,
1782 |             windSpeedMps: liveSpeed,
1783 |             windFromDeg: liveFrom,
1784 |             precipitationMmPerHr: rainMm,
1785 |             activeAerialUnits: aerialList,
1786 |           },
1787 |           dtSec,
1788 |           isSoftwareGl ? { ...fParams, pressureIterations: 6 } : fParams,
1789 |         );
1790 |         fluidTex.needsUpdate = true;
1791 |       }
1792 |       fluidSheetsGroup.visible = fluidOn && sheetsOn && showP && isRealistic;
1793 |       for (const sm of fluidSheetMats) {
1794 |         sm.uniforms.uTime.value = tSec;
1795 |         sm.uniforms.uSunColor.value.copy(skyMat.uniforms.sunColor.value);
1796 |       }
1797 | 
1798 |       // Smooth unit lerp + rotor spin + helicopter bank
1799 |       for (const u of snap.units) {
1800 |         const grp = unitMarkerMap.get(u.unitId);
1801 |         if (!grp) continue;
1802 |         const tgt = grp.userData.targetPos as THREE.Vector3 | undefined;
1803 |         if (tgt) {
1804 |           grp.position.lerp(tgt, 0.14);
1805 |         }
1806 |         if (u.movementProfile === "AERIAL" && !u.failed && u.state !== UnitState.UNAVAILABLE) {
1807 |           const rotor = grp.getObjectByName("unitRotor");
1808 |           if (rotor) rotor.rotation.y = tSec * 16;
1809 |           grp.position.y += Math.sin(tSec * 2.5 + u.position.row) * 0.015;
1810 |         }
1811 |       }
1812 | 
1813 |       // Wind-swaying instanced forest (2-tier conifers!)
1814 |       const swayAmt = Math.min(0.24, 0.02 + liveSpeed * 0.006);
1815 |       const tCount = treeSeeds.length;
1816 |       for (let i = 0; i < tCount; i++) {
1817 |         const ts = treeSeeds[i];
1818 |         const sway = Math.sin(tSec * (1.8 + windPush * 0.9) + ts.phase) * swayAmt;
1819 |         dummy.position.set(ts.wx, ts.baseY, ts.wz);
1820 |         dummy.scale.set(ts.scale, ts.scale, ts.scale);
1821 |         dummy.rotation.set(wdz * sway, 0, -wdx * sway);
1822 |         dummy.updateMatrix();
1823 |         treeTrunks.setMatrixAt(i, dummy.matrix);
1824 |         if (isRealistic) {
1825 |           realCrowns.setMatrixAt(i, dummy.matrix);
1826 |           upperCrowns.setMatrixAt(i, dummy.matrix);
1827 |         } else {
1828 |           voxelCrowns.setMatrixAt(i, dummy.matrix);
1829 |         }
1830 |       }
1831 |       treeTrunks.instanceMatrix.needsUpdate = true;
1832 |       if (isRealistic) {
1833 |         realCrowns.instanceMatrix.needsUpdate = true;
1834 |         upperCrowns.instanceMatrix.needsUpdate = true;
1835 |       } else {
1836 |         voxelCrowns.instanceMatrix.needsUpdate = true;
1837 |       }
1838 | 
1839 |       // Advance GLSL shader uniforms
1840 |       const pxRatio = renderer.getPixelRatio();
1841 |       flameShaderMat.uniforms.uTime.value = tSec;
1842 |       flameShaderMat.uniforms.uPixelRatio.value = pxRatio;
1843 |       flameShaderMat.uniforms.uWindLean.value = wdx * windPush * 0.85;
1844 |       smokeShaderMat.uniforms.uTime.value = tSec;
1845 |       smokeShaderMat.uniforms.uPixelRatio.value = pxRatio;
1846 |       smokeShaderMat.uniforms.uSunCol.value.copy(skyMat.uniforms.sunColor.value);
1847 |       waterMat.uniforms.uTime.value = tSec;
1848 |       waterMat.uniforms.uSkyColor.value.copy(skyMat.uniforms.horizonColor.value);
1849 |       waterMat.uniforms.uFireGlow.value = Math.min(1, activeBurningCoords.length / 30);
1850 | 
1851 |       // Animated flying firebrands tracing ballistic spotting curves
1852 |       if (activeSpotCurves.length > 0) {
1853 |         const count = Math.min(48, activeSpotCurves.length);
1854 |         for (let i = 0; i < count; i++) {
1855 |           const sc = activeSpotCurves[i];
1856 |           const u = (tSec * 0.42 + i * 0.27) % 1.0;
1857 |           const inv = 1 - u;
1858 |           spotBrandsPos[i * 3] = inv * inv * sc.p0.x + 2 * inv * u * sc.p1.x + u * u * sc.p2.x;
1859 |           spotBrandsPos[i * 3 + 1] = inv * inv * sc.p0.y + 2 * inv * u * sc.p1.y + u * u * sc.p2.y;
1860 |           spotBrandsPos[i * 3 + 2] = inv * inv * sc.p0.z + 2 * inv * u * sc.p1.z + u * u * sc.p2.z;
1861 |         }
1862 |         spotBrandsGeo.setDrawRange(0, count);
1863 |         spotBrandsGeo.attributes.position.needsUpdate = true;
1864 |       } else {
1865 |         spotBrandsGeo.setDrawRange(0, 0);
1866 |       }
1867 | 
1868 |       // Shimmering helicopter aerial retardant / ground water drop cascade
1869 |       if (activeDropOrigins.length > 0) {
1870 |         let dIdx = 0;
1871 |         const perUnit = Math.max(4, Math.floor(MAX_DROP_PARTICLES / activeDropOrigins.length));
1872 |         for (const orig of activeDropOrigins) {
1873 |           for (let k = 0; k < perUnit && dIdx < MAX_DROP_PARTICLES; k++) {
1874 |             const life = (tSec * 1.4 + hash01(dIdx * 17 + 9)) % 1.0;
1875 |             const spread = (hash01(dIdx * 31 + 3) - 0.5) * (orig.isAerial ? 2.4 : 1.1);
1876 |             const spreadZ = (hash01(dIdx * 47 + 7) - 0.5) * (orig.isAerial ? 2.4 : 1.1);
1877 |             dropPos[dIdx * 3] = orig.x + spread + wdx * life * (orig.isAerial ? 1.8 : 0.6);
1878 |             dropPos[dIdx * 3 + 1] = orig.y - (orig.isAerial ? life * 4.2 : -Math.sin(life * Math.PI) * 1.2);
1879 |             dropPos[dIdx * 3 + 2] = orig.z + spreadZ + wdz * life * (orig.isAerial ? 1.8 : 0.6);
1880 |             dIdx++;
1881 |           }
1882 |         }
1883 |         dropGeo.setDrawRange(0, dIdx);
1884 |         dropGeo.attributes.position.needsUpdate = true;
1885 |       } else {
1886 |         dropGeo.setDrawRange(0, 0);
1887 |       }
1888 | 
1889 |       // Secondary beacon pulse
1890 |       if (secondaryRing.visible) {
1891 |         const p = 0.85 + Math.sin(tSec * 4.5) * 0.25;
1892 |         secondaryRing.scale.set(p, p, 1);
1893 |       }
1894 | 
1895 |       // Flicker fire point light
1896 |       if (fireLightA.intensity > 0) {
1897 |         fireLightA.intensity *= 0.94 + Math.sin(tSec * 11) * 0.06;
1898 |       }
1899 | 
1900 |       // Rain streaks when precipitation > 0
1901 |       rainMesh.visible = rainMm > 0;
1902 |       if (rainMm > 0) {
1903 |         const rCount = Math.min(MAX_RAIN, Math.round(60 + rainMm * 14));
1904 |         const rainTilt = Math.min(0.55, liveSpeed * 0.02);
1905 |         for (let i = 0; i < rCount; i++) {
1906 |           const rx = (hash01(i * 41) - 0.5) * WORLD_SIZE;
1907 |           const rz = (hash01(i * 59) - 0.5) * WORLD_SIZE;
1908 |           const fall = ((tSec * 28 + hash01(i * 73) * 32) % 32);
1909 |           dummy.position.set(rx + wdx * fall * 0.3, 30 - fall, rz + wdz * fall * 0.3);
1910 |           dummy.scale.set(1, 1, 1);
1911 |           dummy.rotation.set(wdz * rainTilt, 0, -wdx * rainTilt);
1912 |           dummy.updateMatrix();
1913 |           rainMesh.setMatrixAt(i, dummy.matrix);
1914 |         }
1915 |         rainMesh.count = rCount;
1916 |         rainMesh.instanceMatrix.needsUpdate = true;
1917 |       }
1918 | 
1919 |       // 3D Fluid-Advected Wind Streamline Ribbons (deflect around terrain ridges & swirl in vortices!)
1920 |       streamlineLines.visible = showS;
1921 |       if (showS) {
1922 |         const arr = streamGeo.attributes.position as THREE.BufferAttribute;
1923 |         for (let i = 0; i < STREAMLINE_COUNT; i++) {
1924 |           let gx = streamHeads[i * 3];
1925 |           let gy = streamHeads[i * 3 + 1];
1926 |           const alt = streamHeads[i * 3 + 2];
1927 |           let ux = wdx * (4.0 + liveSpeed * 0.5);
1928 |           let uy = wdz * (4.0 + liveSpeed * 0.5);
1929 |           if (fluidOn) {
1930 |             const fs = sampleFluidVelocity(fluidState, gx, gy);
1931 |             ux = fs.u;
1932 |             uy = fs.v;
1933 |           }
1934 |           gx += ux * dtSec * 2.2;
1935 |           gy += uy * dtSec * 2.2;
1936 |           if (gx < 1 || gx > GRID_WIDTH - 2 || gy < 1 || gy > GRID_HEIGHT - 2) {
1937 |             gx = hash01(i * 19 + Math.floor(tSec * 3) * 13) * (GRID_WIDTH - 2) + 1;
1938 |             gy = hash01(i * 41 + Math.floor(tSec * 3) * 7) * (GRID_HEIGHT - 2) + 1;
1939 |           }
1940 |           streamHeads[i * 3] = gx;
1941 |           streamHeads[i * 3 + 1] = gy;
1942 |           const x1 = gx - HALF + 0.5;
1943 |           const z1 = gy - HALF + 0.5;
1944 |           const len = Math.max(0.15, Math.hypot(ux, uy));
1945 |           const tailLen = Math.min(6.5, 1.8 + len * 0.35);
1946 |           const wave = Math.sin(tSec * 2.2 + i) * 0.35;
1947 |           arr.setXYZ(i * 2, x1, alt + wave, z1);
1948 |           arr.setXYZ(i * 2 + 1, x1 + (ux / len) * tailLen, alt + wave + 0.12, z1 + (uy / len) * tailLen);
1949 |         }
1950 |         arr.needsUpdate = true;
1951 |       }
1952 | 
1953 |       // Fire / Smoke / Ember plumes (advected by live Navier-Stokes velocity + curl!)
1954 |       const activeLen = activeBurningCoords.length;
1955 |       let activeFlames = 0;
1956 |       if (!showP || activeLen === 0) {
1957 |         flamePtGeo.setDrawRange(0, 0);
1958 |         smokePtGeo.setDrawRange(0, 0);
1959 |         emberPtGeo.setDrawRange(0, 0);
1960 |         vFlameMesh.count = 0;
1961 |         vSmokeMesh.count = 0;
1962 |       } else if (isRealistic) {
1963 |         const fStride = Math.max(1, Math.ceil(activeLen / MAX_FLAMES));
1964 |         let fIdx = 0;
1965 |         for (let i = 0; i < activeLen && fIdx < MAX_FLAMES; i += fStride) {
1966 |           const b = activeBurningCoords[i];
1967 |           const crownBoost = b.crown >= 3 ? 1.0 : b.crown === 2 ? 0.55 : 0.0;
1968 |           const heatNorm = Math.min(1.0, b.inten / 2800);
1969 |           const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
1970 |           const leanX = fv ? fv.u * 0.12 : wdx * windPush * 0.28;
1971 |           const leanZ = fv ? fv.v * 0.12 : wdz * windPush * 0.28;
1972 |           flamePos[fIdx * 3] = b.x + leanX;
1973 |           flamePos[fIdx * 3 + 1] = b.y + 0.85 + heatNorm * 0.9 + crownBoost * 0.95;
1974 |           flamePos[fIdx * 3 + 2] = b.z + leanZ;
1975 |           flameSize[fIdx] = 2.6 + heatNorm * 2.4 + crownBoost * 1.4;
1976 |           flameHeat[fIdx] = Math.max(0.22, heatNorm);
1977 |           flamePhase[fIdx] = hash01(i * 19 + 11);
1978 |           flameCrown[fIdx] = crownBoost;
1979 |           fIdx++;
1980 |         }
1981 |         activeFlames = fIdx;
1982 |         flamePtGeo.setDrawRange(0, fIdx);
1983 |         flamePtGeo.attributes.position.needsUpdate = true;
1984 |         flamePtGeo.attributes.aSize.needsUpdate = true;
1985 |         flamePtGeo.attributes.aHeat.needsUpdate = true;
1986 |         flamePtGeo.attributes.aPhase.needsUpdate = true;
1987 |         flamePtGeo.attributes.aCrown.needsUpdate = true;
1988 | 
1989 |         const plumeRiseScale = Math.max(1.0, Math.min(2.1, ((snap.summary.plumeTopM ?? 1400) / 1800) + 0.35));
1990 |         const sLimit = isSoftwareGl ? 100 : MAX_SMOKE;
1991 |         for (let i = 0; i < sLimit; i++) {
1992 |           const b = activeBurningCoords[(i * 7) % activeLen];
1993 |           const life = (tSec * 0.26 + hash01(i * 19 + 3)) % 1.0;
1994 |           const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
1995 |           const swirlX = fv ? Math.cos(tSec * 1.4 + i) * Math.min(2.5, Math.abs(fv.curl) * 0.16) : Math.sin(tSec * 0.8 + i) * (0.4 + life * 1.2);
1996 |           const swirlZ = fv ? Math.sin(tSec * 1.4 + i) * Math.min(2.5, Math.abs(fv.curl) * 0.16) : Math.cos(tSec * 0.65 + i) * (0.4 + life * 1.2);
1997 |           const driftX = fv ? fv.u * life * 2.15 : wdx * Math.pow(life, 1.15) * 16.5 * windPush;
1998 |           const driftZ = fv ? fv.v * life * 2.15 : wdz * Math.pow(life, 1.15) * 16.5 * windPush;
1999 |           const rise = life * 13.5 * plumeRiseScale + 1.5;
2000 |           smokePos[i * 3] = b.x + driftX + swirlX;
2001 |           smokePos[i * 3 + 1] = b.y + rise;
2002 |           smokePos[i * 3 + 2] = b.z + driftZ + swirlZ;
2003 |           smokeSize[i] = (3.2 + (b.crown >= 2 ? 1.8 : 0.6)) * (0.75 + fParams.smokeDensityScale * 0.32);
2004 |           smokeLife[i] = life;
2005 |           smokeSeed[i] = hash01(i * 43 + 7);
2006 |         }
2007 |         smokePtGeo.setDrawRange(0, sLimit);
2008 |         smokePtGeo.attributes.position.needsUpdate = true;
2009 |         smokePtGeo.attributes.aSize.needsUpdate = true;
2010 |         smokePtGeo.attributes.aLife.needsUpdate = true;
2011 |         smokePtGeo.attributes.aSeed.needsUpdate = true;
2012 | 
2013 |         const eLimit = isSoftwareGl ? 70 : MAX_EMBERS;
2014 |         for (let i = 0; i < eLimit; i++) {
2015 |           const b = activeBurningCoords[(i * 11) % activeLen];
2016 |           const life = (tSec * 0.85 + hash01(i * 29 + 5)) % 1.0;
2017 |           const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
2018 |           const driftX = fv ? fv.u * life * 2.3 : wdx * life * 18.5 * windPush;
2019 |           const driftZ = fv ? fv.v * life * 2.3 : wdz * life * 18.5 * windPush;
2020 |           emberPos[i * 3] = b.x + driftX;
2021 |           emberPos[i * 3 + 1] = b.y + 1.0 + Math.sin(life * Math.PI) * (6.5 + (b.crown >= 2 ? 3.5 : 0));
2022 |           emberPos[i * 3 + 2] = b.z + driftZ;
2023 |         }
2024 |         emberPtGeo.setDrawRange(0, eLimit);
2025 |         emberPtGeo.attributes.position.needsUpdate = true;
2026 |       } else {
2027 |         // Voxel cube plumes
2028 |         const fStride = Math.max(1, Math.ceil(activeLen / MAX_FLAMES));
2029 |         let fIdx = 0;
2030 |         for (let i = 0; i < activeLen && fIdx < MAX_FLAMES; i += fStride) {
2031 |           const b = activeBurningCoords[i];
2032 |           const flicker = 0.7 + 0.55 * Math.abs(Math.sin(tSec * 7.5 + i * 1.7));
2033 |           dummy.position.set(b.x + wdx * windPush * 0.18, b.y, b.z + wdz * windPush * 0.18);
2034 |           dummy.scale.set(0.85, Math.min(2.6, (0.55 + b.inten / 1600) * flicker), 0.85);
2035 |           dummy.rotation.set(0, (i * 0.9) % Math.PI, 0);
2036 |           dummy.updateMatrix();
2037 |           vFlameMesh.setMatrixAt(fIdx, dummy.matrix);
2038 |           _color.setHex(flicker > 1.08 ? 0xfde047 : flicker > 0.9 ? 0xf97316 : 0xdc2626);
2039 |           vFlameMesh.setColorAt(fIdx, _color);
2040 |           fIdx++;
2041 |         }
2042 |         activeFlames = fIdx;
2043 |         vFlameMesh.count = fIdx;
2044 |         vFlameMesh.instanceMatrix.needsUpdate = true;
2045 |         if (vFlameMesh.instanceColor) vFlameMesh.instanceColor.needsUpdate = true;
2046 | 
2047 |         const sLimit = isSoftwareGl ? 80 : MAX_SMOKE;
2048 |         for (let i = 0; i < sLimit; i++) {
2049 |           const b = activeBurningCoords[(i * 7) % activeLen];
2050 |           const life = (tSec * 0.4 + hash01(i * 19 + 3)) % 1.0;
2051 |           const sz = 0.42 + life * 1.4;
2052 |           dummy.position.set(b.x + wdx * life * 9 * windPush, b.y + life * 10 + 1, b.z + wdz * life * 9 * windPush);
2053 |           dummy.scale.set(sz, sz * 0.85, sz);
2054 |           dummy.rotation.set(life, life * 1.2, 0);
2055 |           dummy.updateMatrix();
2056 |           vSmokeMesh.setMatrixAt(i, dummy.matrix);
2057 |           const sh = 0.18 + life * 0.28;
2058 |           _color.setRGB(sh, sh * 0.98, sh * 0.94);
2059 |           vSmokeMesh.setColorAt(i, _color);
2060 |         }
2061 |         vSmokeMesh.count = sLimit;
2062 |         vSmokeMesh.instanceMatrix.needsUpdate = true;
2063 |         if (vSmokeMesh.instanceColor) vSmokeMesh.instanceColor.needsUpdate = true;
2064 |       }
2065 | 
2066 |       renderer.render(scene, camera);
2067 | 
2068 |       frames++;
2069 |       if (now - lastPerf >= 700) {
2070 |         setPerfStats({
2071 |           fps: Math.round((frames * 1000) / Math.max(1, now - lastPerf)),
2072 |           drawCalls: renderer.info.render.calls,
2073 |           trees: tCount,
2074 |           flames: activeFlames,
2075 |           maxU: Math.round(fluidState.maxSpeed * 10) / 10,
2076 |           div: Math.round(fluidState.meanDivergence * 1000) / 1000,
2077 |         });
2078 |         frames = 0;
2079 |         lastPerf = now;
2080 |       }
2081 | 
2082 |       frameId = isSoftwareGl
2083 |         ? window.setTimeout(() => tickLoop(performance.now()), 90)
2084 |         : requestAnimationFrame(tickLoop);
2085 |     };
2086 | 
2087 |     apiRef.current = {
2088 |       syncScene,
2089 |       resetFluid: () => {
2090 |         resetFluidSolver(fluidState);
2091 |         fluidTex.needsUpdate = true;
2092 |       },
2093 |       applyRenderStyle: (s) => {
2094 |         applyQuality(s);
2095 |         syncScene();
2096 |       },
2097 |       setCameraView: (preset) => {
2098 |         if (preset === "iso") {
2099 |           camera.position.set(44, 34, 58);
2100 |           controls.target.set(0, 2.5, 0);
2101 |         } else if (preset === "top") {
2102 |           camera.position.set(0, 86, 4);
2103 |           controls.target.set(0, 2, 0);
2104 |         } else if (preset === "low") {
2105 |           camera.position.set(34, 12, 36);
2106 |           controls.target.set(0, 4, 0);
2107 |         } else if (preset === "secondary" && propsRef.current.secondaryIgnition) {
2108 |           const s = propsRef.current.secondaryIgnition;
2109 |           const wx = gridToWorldX(s.col);
2110 |           const wz = gridToWorldZ(s.row);
2111 |           const wy = getTopY(s.row, s.col);
2112 |           controls.target.set(wx, wy, wz);
2113 |           camera.position.set(wx + 16, wy + 12, wz + 18);
2114 |         } else {
2115 |           const snap = propsRef.current.snapshot;
2116 |           let sumR = 0, sumC = 0, cnt = 0;
2117 |           for (let i = 0; i < snap.fireStates.length; i++) {
2118 |             if (snap.fireStates[i] === 2 || snap.fireStates[i] === 1) {
2119 |               sumR += Math.floor(i / GRID_WIDTH);
2120 |               sumC += i % GRID_WIDTH;
2121 |               cnt++;
2122 |             }
2123 |           }
2124 |           const tr = cnt > 0 ? sumR / cnt : 28;
2125 |           const tc = cnt > 0 ? sumC / cnt : 34;
2126 |           const wx = gridToWorldX(tc);
2127 |           const wz = gridToWorldZ(tr);
2128 |           const wy = getTopY(tr, tc);
2129 |           controls.target.set(wx, wy, wz);
2130 |           camera.position.set(wx + 18, wy + 14, wz + 20);
2131 |         }
2132 |         controls.update();
2133 |       },
2134 |     };
2135 | 
2136 |     const raycaster = new THREE.Raycaster();
2137 |     const pointer = new THREE.Vector2();
2138 |     let downX = 0, downY = 0;
2139 |     const onDown = (e: PointerEvent) => { downX = e.clientX; downY = e.clientY; };
2140 |     const onUp = (e: PointerEvent) => {
2141 |       if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
2142 |       const rect = renderer.domElement.getBoundingClientRect();
2143 |       pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
2144 |       pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
2145 |       raycaster.setFromCamera(pointer, camera);
2146 |       if (propsRef.current.renderStyle === "realistic") {
2147 |         const hits = raycaster.intersectObject(realTerrainMesh, false);
2148 |         if (hits.length > 0) {
2149 |           const p = hits[0].point;
2150 |           const col = Math.max(0, Math.min(63, Math.round(p.x + HALF - 0.5)));
2151 |           const row = Math.max(0, Math.min(63, Math.round(p.z + HALF - 0.5)));
2152 |           const coord = { row, col };
2153 |           propsRef.current.onSelectCell(coord);
2154 |           if (propsRef.current.interactionMode !== "inspect" && propsRef.current.onInteractCell) {
2155 |             propsRef.current.onInteractCell(coord, propsRef.current.interactionMode);
2156 |           }
2157 |         }
2158 |       } else {
2159 |         const hits = raycaster.intersectObject(voxelTerrain, false);
2160 |         if (hits.length > 0 && hits[0].instanceId !== undefined) {
2161 |           const idx = hits[0].instanceId;
2162 |           const coord = { row: Math.floor(idx / GRID_WIDTH), col: idx % GRID_WIDTH };
2163 |           propsRef.current.onSelectCell(coord);
2164 |           if (propsRef.current.interactionMode !== "inspect" && propsRef.current.onInteractCell) {
2165 |             propsRef.current.onInteractCell(coord, propsRef.current.interactionMode);
2166 |           }
2167 |         }
2168 |       }
2169 |     };
2170 |     renderer.domElement.addEventListener("pointerdown", onDown);
2171 |     renderer.domElement.addEventListener("pointerup", onUp);
2172 | 
2173 |     const onLost = (e: Event) => { e.preventDefault(); setContextLost(true); };
2174 |     const onRestored = () => { setContextLost(false); syncScene(); };
2175 |     renderer.domElement.addEventListener("webglcontextlost", onLost);
2176 |     renderer.domElement.addEventListener("webglcontextrestored", onRestored);
2177 | 
2178 |     const ro = new ResizeObserver(() => {
2179 |       if (disposed || !container) return;
2180 |       const w = Math.max(320, container.clientWidth);
2181 |       const h = Math.max(300, container.clientHeight);
2182 |       camera.aspect = w / h;
2183 |       camera.updateProjectionMatrix();
2184 |       applyQuality(propsRef.current.renderStyle);
2185 |     });
2186 |     ro.observe(container);
2187 | 
2188 |     syncScene();
2189 |     frameId = isSoftwareGl
2190 |       ? window.setTimeout(() => tickLoop(performance.now()), 60)
2191 |       : requestAnimationFrame(tickLoop);
2192 | 
2193 |     return () => {
2194 |       disposed = true;
2195 |       cancelAnimationFrame(frameId);
2196 |       clearTimeout(frameId);
2197 |       ro.disconnect();
2198 |       controls.dispose();
2199 |       renderer.domElement.removeEventListener("pointerdown", onDown);
2200 |       renderer.domElement.removeEventListener("pointerup", onUp);
2201 |       renderer.domElement.removeEventListener("webglcontextlost", onLost);
2202 |       renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
2203 |       voxelTex.dispose();
2204 |       bumpTex.dispose();
2205 |       smokeCloudTex.dispose();
2206 |       flameGlowTex.dispose();
2207 |       skyMat.dispose();
2208 |       realGeo.dispose();
2209 |       realMat.dispose();
2210 |       colGeo.dispose();
2211 |       colMat.dispose();
2212 |       trunkGeo.dispose();
2213 |       trunkMat.dispose();
2214 |       coneCrownGeo.dispose();
2215 |       upperConeGeo.dispose();
2216 |       voxelCrownGeo.dispose();
2217 |       waterTileGeo.dispose();
2218 |       waterMat.dispose();
2219 |       fluidTex.dispose();
2220 |       fluidSheetGeo.dispose();
2221 |       for (const sm of fluidSheetMats) sm.dispose();
2222 |       flamePtGeo.dispose();
2223 |       flameShaderMat.dispose();
2224 |       smokePtGeo.dispose();
2225 |       smokeShaderMat.dispose();
2226 |       dropGeo.dispose();
2227 |       dropMat.dispose();
2228 |       spotBrandsGeo.dispose();
2229 |       spotBrandsMat.dispose();
2230 |       while (spottingArcsGroup.children.length > 0) {
2231 |         const ch = spottingArcsGroup.children[0] as THREE.Line;
2232 |         ch.geometry?.dispose();
2233 |         (ch.material as THREE.Material | undefined)?.dispose();
2234 |         spottingArcsGroup.remove(ch);
2235 |       }
2236 |       emberPtGeo.dispose();
2237 |       emberPtMat.dispose();
2238 |       vFlameGeo.dispose();
2239 |       vSmokeGeo.dispose();
2240 |       rainGeo.dispose();
2241 |       rainMat.dispose();
2242 |       streamGeo.dispose();
2243 |       streamMat.dispose();
2244 |       plinthGeo.dispose();
2245 |       plinthMat.dispose();
2246 |       beaconGeo.dispose();
2247 |       beaconMat.dispose();
2248 |       renderer.dispose();
2249 |       apiRef.current = null;
2250 |     };
2251 |   }, []);
2252 | 
2253 |   useEffect(() => {
2254 |     apiRef.current?.syncScene();
2255 |   }, [
2256 |     dataset,
2257 |     snapshot,
2258 |     riskLayer,
2259 |     baseLayer,
2260 |     selectedCell,
2261 |     dark,
2262 |     timeOfDay,
2263 |     timeOfDayOverride,
2264 |     exaggeration,
2265 |     showTrees,
2266 |     showParticles,
2267 |     showStreamlines,
2268 |     showContours,
2269 |     showRoutes,
2270 |     showUnits,
2271 |     secondaryIgnition,
2272 |     previousWindFromDeg,
2273 |     activeFronts,
2274 |     windOverride,
2275 |     cinematicMode,
2276 |   ]);
2277 | 
2278 |   useEffect(() => {
2279 |     apiRef.current?.applyRenderStyle(renderStyle);
2280 |   }, [renderStyle]);
2281 | 
2282 |   const liveFrom = windOverride?.windFromDeg ?? snapshot.summary.windFromDeg;
2283 |   const liveSpeed = windOverride?.windSpeedMps ?? snapshot.summary.windSpeedMps;
2284 | 
2285 |   return (
2286 |     <div className={`relative w-full h-full ${heightClass} border border-[var(--rule)] overflow-hidden bg-[var(--bg-terrain)]`}>
2287 |       <div ref={mountRef} data-testid="fireline-terrain-3d" className={`w-full h-full ${heightClass}`} />
2288 | 
2289 |       {contextLost && (
2290 |         <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink)] text-sm">
2291 |           WebGL context lost. Switch to 2D map or restore hardware acceleration.
2292 |         </div>
2293 |       )}
2294 | 
2295 |       {/* Subtle cinematic vignette when in clean cinema mode */}
2296 |       {cinematicMode && (
2297 |         <div
2298 |           className="absolute inset-0 pointer-events-none"
2299 |           style={{
2300 |             background:
2301 |               "radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,0.48) 100%)",
2302 |           }}
2303 |         />
2304 |       )}
2305 | 
2306 |       {/* Top HUD Telemetry Strip (hidden in clean cinema mode) */}
2307 |       {!cleanHud && (
2308 |         <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
2309 |           <div className="px-2.5 py-1 bg-black/65 backdrop-blur-sm border border-white/15 text-[10px] font-mono tnum text-white flex flex-wrap items-center gap-x-2.5">
2310 |             <span className="text-orange-400 font-semibold uppercase">{renderStyle} 3D</span>
2311 |             <span>T+{snapshot.simulatedMinutes}m</span>
2312 |             <span>{liveSpeed.toFixed(1)}m/s @{Math.round(liveFrom)}°</span>
2313 |             {snapshot.summary.maxFlameLengthM !== undefined && snapshot.summary.maxFlameLengthM > 0 && (
2314 |               <span className="text-amber-300">FL {snapshot.summary.maxFlameLengthM.toFixed(1)}m</span>
2315 |             )}
2316 |             {(snapshot.summary.crownCells ?? 0) > 0 && (
2317 |               <span className="text-red-400">CRN {snapshot.summary.crownCells}</span>
2318 |             )}
2319 |             {(snapshot.summary.spotFireCount ?? 0) > 0 && (
2320 |               <span className="text-yellow-300">SPOT {snapshot.summary.spotFireCount}</span>
2321 |             )}
2322 |             {(snapshot.summary.plumeTopM ?? 0) > 0 && (
2323 |               <span className="text-white/75">PLM {snapshot.summary.plumeTopM}m</span>
2324 |             )}
2325 |             {previousWindFromDeg !== null && (
2326 |               <span className="text-emerald-300">REV from {Math.round(previousWindFromDeg)}°</span>
2327 |             )}
2328 |             {(windOverride?.precipitationMmPerHr ?? 0) > 0 && (
2329 |               <span className="text-sky-300">RAIN {windOverride?.precipitationMmPerHr}mm/h</span>
2330 |             )}
2331 |           </div>
2332 |           <div className="px-2.5 py-1 bg-black/65 backdrop-blur-sm border border-white/15 text-[10px] font-mono tnum text-white/80 flex items-center gap-2">
2333 |             <span>{perfStats.fps} FPS</span>
2334 |             <span>{perfStats.drawCalls} dc</span>
2335 |             <span>{perfStats.trees} trees</span>
2336 |             <span className="text-orange-400">{perfStats.flames} flames</span>
2337 |             {enableFluid && (
2338 |               <span className="text-cyan-300" title="Navier-Stokes fluid speed & divergence">
2339 |                 CFD {perfStats.maxU}u · ∇{perfStats.div}
2340 |               </span>
2341 |             )}
2342 |           </div>
2343 |         </div>
2344 |       )}
2345 | 
2346 |       {/* Camera & Time-of-Day Strip */}
2347 |       {!cleanHud && (
2348 |         <div className="absolute top-11 left-2.5 flex flex-wrap items-center gap-1">
2349 |         {(
2350 |           [
2351 |             ["iso", "ISO"],
2352 |             ["top", "TOP"],
2353 |             ["low", "LOW"],
2354 |             ["fire", "FIRE"],
2355 |           ] as const
2356 |         ).map(([id, label]) => (
2357 |           <button
2358 |             key={id}
2359 |             type="button"
2360 |             onClick={() => apiRef.current?.setCameraView(id)}
2361 |             className="px-2 py-0.5 text-[10px] font-mono border border-white/20 bg-black/55 backdrop-blur-sm hover:bg-orange-500 hover:border-orange-500 text-white cursor-pointer"
2362 |           >
2363 |             {label}
2364 |           </button>
2365 |         ))}
2366 |         {secondaryIgnition && (
2367 |           <button
2368 |             type="button"
2369 |             onClick={() => apiRef.current?.setCameraView("secondary")}
2370 |             className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border border-orange-400 bg-orange-500/25 hover:bg-orange-500 text-white cursor-pointer"
2371 |           >
2372 |             <Crosshair className="w-2.5 h-2.5" />
2373 |             2ND IGN
2374 |           </button>
2375 |         )}
2376 |         <button
2377 |           type="button"
2378 |           onClick={() => setAutoOrbit((o) => !o)}
2379 |           className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
2380 |             autoOrbit
2381 |               ? "border-orange-400 bg-orange-500 text-white font-semibold"
2382 |               : "border-white/20 bg-black/55 text-white hover:bg-white/20"
2383 |           }`}
2384 |           title="Cinematic auto-orbit camera"
2385 |         >
2386 |           <Film className="w-2.5 h-2.5" />
2387 |           Orbit
2388 |         </button>
2389 |       </div>
2390 |       )}
2391 | 
2392 |       {/* Bottom Controls Dock */}
2393 |       {!cleanHud && (
2394 |       <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[97%]">
2395 |         <button
2396 |           type="button"
2397 |           onClick={() => setDockOpen((v) => !v)}
2398 |           className="inline-flex items-center gap-1 px-2.5 py-0.5 border border-b-0 border-white/20 bg-black/75 text-[10px] font-mono text-white/80 hover:text-white cursor-pointer"
2399 |         >
2400 |           {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
2401 |           {dockOpen ? "Hide Studio Dock" : "Studio Dock"}
2402 |         </button>
2403 | 
2404 |         {dockOpen && (
2405 |           <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 px-3 py-1.5 border border-white/20 bg-black/75 backdrop-blur-md text-[10px] text-white">
2406 |             {/* Render Style Switcher */}
2407 |             <div className="inline-flex border border-white/25">
2408 |               {(
2409 |                 [
2410 |                   ["realistic", "Realistic"],
2411 |                   ["voxel", "Voxel"],
2412 |                   ["retro", "16-Bit"],
2413 |                 ] as Array<[RenderStylePreset, string]>
2414 |               ).map(([id, label]) => (
2415 |                 <button
2416 |                   key={id}
2417 |                   type="button"
2418 |                   onClick={() => setRenderStyle(id)}
2419 |                   className={`px-2 py-0.5 font-mono cursor-pointer ${
2420 |                     renderStyle === id ? "bg-orange-500 text-white font-semibold" : "text-white/70 hover:text-white"
2421 |                   }`}
2422 |                 >
2423 |                   {label}
2424 |                 </button>
2425 |               ))}
2426 |             </div>
2427 | 
2428 |             {/* Time of Day */}
2429 |             <div className="inline-flex border border-white/25">
2430 |               <button
2431 |                 type="button"
2432 |                 onClick={() => setTimeOfDay("day")}
2433 |                 title="Daylight"
2434 |                 className={`p-1 cursor-pointer ${timeOfDay === "day" ? "bg-white text-black" : "text-white/70"}`}
2435 |               >
2436 |                 <Sun className="w-3 h-3" />
2437 |               </button>
2438 |               <button
2439 |                 type="button"
2440 |                 onClick={() => setTimeOfDay("golden")}
2441 |                 title="Golden Hour"
2442 |                 className={`p-1 cursor-pointer ${timeOfDay === "golden" ? "bg-amber-400 text-black" : "text-white/70"}`}
2443 |               >
2444 |                 <Sunrise className="w-3 h-3" />
2445 |               </button>
2446 |               <button
2447 |                 type="button"
2448 |                 onClick={() => setTimeOfDay("night")}
2449 |                 title="Night Thermal"
2450 |                 className={`p-1 cursor-pointer ${timeOfDay === "night" ? "bg-indigo-400 text-black" : "text-white/70"}`}
2451 |               >
2452 |                 <Moon className="w-3 h-3" />
2453 |               </button>
2454 |             </div>
2455 | 
2456 |             <label className="flex items-center gap-1 whitespace-nowrap">
2457 |               <span className="font-mono text-white/70">Z×{exaggeration.toFixed(1)}</span>
2458 |               <input
2459 |                 type="range"
2460 |                 min={0.6}
2461 |                 max={3.0}
2462 |                 step={0.2}
2463 |                 value={exaggeration}
2464 |                 onChange={(e) => setExaggeration(Number(e.target.value))}
2465 |                 className="w-14"
2466 |               />
2467 |             </label>
2468 | 
2469 |             <ToggleSwitch size="sm" tone="sage" checked={showTrees} onChange={setShowTrees} label="Forest" />
2470 |             <ToggleSwitch size="sm" tone="fire" checked={showParticles} onChange={setShowParticles} label="Plume" />
2471 |             <ToggleSwitch size="sm" tone="fire" checked={enableFluid} onChange={setEnableFluid} label="Fluid" />
2472 |             <ToggleSwitch size="sm" tone="sage" checked={showFluidSheets} onChange={setShowFluidSheets} label="Sheets" />
2473 |             <ToggleSwitch size="sm" tone="ink" checked={showStreamlines} onChange={setShowStreamlines} label="Wind" />
2474 |             <ToggleSwitch size="sm" tone="sage" checked={showContours} onChange={setShowContours} label="Contours" />
2475 |             <ToggleSwitch size="sm" tone="ink" checked={showUnits} onChange={setShowUnits} label="Units" />
2476 |             <ToggleSwitch size="sm" tone="sage" checked={showRoutes} onChange={setShowRoutes} label="Routes" />
2477 |             <label className="flex items-center gap-1 whitespace-nowrap" title="Vorticity Confinement (curl strength)">
2478 |               <span className="font-mono text-cyan-300">CURL {Math.round(fluidVorticity)}</span>
2479 |               <input
2480 |                 type="range"
2481 |                 min={0}
2482 |                 max={45}
2483 |                 step={1}
2484 |                 value={fluidVorticity}
2485 |                 onChange={(e) => setFluidVorticity(Number(e.target.value))}
2486 |                 className="w-12"
2487 |               />
2488 |             </label>
2489 | 
2490 |             <button
2491 |               type="button"
2492 |               onClick={() => apiRef.current?.setCameraView("fire")}
2493 |               className="inline-flex items-center gap-1 px-2 py-0.5 border border-orange-400 text-orange-300 hover:bg-orange-500 hover:text-white font-mono cursor-pointer"
2494 |             >
2495 |               <Sparkles className="w-2.5 h-2.5" />
2496 |               Focus
2497 |             </button>
2498 |             <button
2499 |               type="button"
2500 |               onClick={() => apiRef.current?.setCameraView("iso")}
2501 |               className="inline-flex items-center gap-1 px-2 py-0.5 border border-white/25 text-white/80 hover:text-white font-mono cursor-pointer"
2502 |             >
2503 |               <RotateCcw className="w-2.5 h-2.5" />
2504 |               Reset
2505 |             </button>
2506 |           </div>
2507 |         )}
2508 |       </div>
2509 |       )}
2510 |     </div>
2511 |   );
2512 | }
2513 | 
```
