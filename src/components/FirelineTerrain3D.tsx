// Hyper-Realistic 3D Wildfire Simulation & Dual Voxel Diorama Engine.
// Supports 3 live render styles:
//   - "realistic": 128×128 bilinear DEM terrain w/ procedural PBR bump/roughness, GLSL
//     atmospheric sky dome, swaying multi-tier instanced conifers, soft radial fire/smoke/ember
//     plumes, animated wind streamlines, water specular sheen, rain streaks, smooth unit lerp.
//   - "voxel": crisp terraced 64×64 InstancedMesh pixel-art diorama (16×16 NearestFilter tex).
//   - "retro": ultra-fast chunky 0.42× pixel-art tactical render.
// Zero external asset downloads — 100% offline procedural WebGL + graceful software-GL fallback.

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Film,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
} from "lucide-react";
import {
  DatasetVersion,
  FireFrontCluster,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  TickSnapshot,
  UnitState,
} from "../core/contracts";
import {
  DEFAULT_FLUID_PARAMS,
  type FluidParams,
  createFluidSolver,
  resetFluidSolver,
  sampleFluidVelocity,
  setFluidTerrainObstacles,
  stepFluidSolver,
} from "../core/fluidSolver";
import { cellIndex } from "../core/rng";
import type { BaseLayerType } from "./FirelineMap2D";
import { ToggleSwitch } from "./ToggleSwitch";

export type RenderStylePreset = "realistic" | "voxel" | "retro";
export type TimeOfDayPreset = "day" | "golden" | "night";
export type TerrainInteractionMode = "inspect" | "ignite" | "retardant" | "water" | "fireline";

export interface LiveWindPreviewOverride {
  windSpeedMps: number;
  windFromDeg: number;
  precipitationMmPerHr?: number;
}

export interface TerrainCameraPose {
  position: [number, number, number];
  target: [number, number, number];
}

export interface TerrainRemoteDirective {
  seq: number;
  style?: RenderStylePreset;
  timeOfDay?: TimeOfDayPreset;
  camera?: "iso" | "top" | "low" | "fire" | "secondary";
  autoOrbit?: boolean;
  exaggeration?: number;
  showTrees?: boolean;
  showParticles?: boolean;
  showStreamlines?: boolean;
  showContours?: boolean;
  enableFluid?: boolean;
  showFluidSheets?: boolean;
  resetFluid?: boolean;
  fluidParams?: Partial<FluidParams>;
}

interface FirelineTerrain3DProps {
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  riskLayer: number[];
  baseLayer: BaseLayerType;
  selectedCell: GridCoord | null;
  onSelectCell: (coord: GridCoord) => void;
  dark: boolean;
  secondaryIgnition?: GridCoord | null;
  previousWindFromDeg?: number | null;
  activeFronts?: Array<Omit<FireFrontCluster, "cells">>;
  heightClass?: string;
  defaultRenderStyle?: RenderStylePreset;
  defaultTimeOfDay?: TimeOfDayPreset;
  windOverride?: LiveWindPreviewOverride | null;
  interactionMode?: TerrainInteractionMode;
  onInteractCell?: (coord: GridCoord, mode: TerrainInteractionMode) => void;
  fluidParamsOverride?: Partial<FluidParams> | null;
  enableFluidDefault?: boolean;
  remoteDirective?: TerrainRemoteDirective | null;
  cinematicMode?: boolean;
  cleanHud?: boolean;
  timeScale?: number;
  cameraTargetPose?: TerrainCameraPose | null;
  timeOfDayOverride?: TimeOfDayPreset | null;
}

const WORLD_SIZE = 64;
const HALF = WORLD_SIZE / 2;
const HIGH_SEG = 127; // 128×128 smooth displaced DEM mesh
const HIGH_VERTS = (HIGH_SEG + 1) * (HIGH_SEG + 1);
const MAX_CELLS = GRID_WIDTH * GRID_HEIGHT;
const MAX_FLAMES = 520;
const MAX_SMOKE = 300;
const MAX_EMBERS = 280;
const MAX_DROP_PARTICLES = 120;
const MAX_RAIN = 380;
const STREAMLINE_COUNT = 72;

const _color = new THREE.Color();
const _c2 = new THREE.Color();
const _roadColor = new THREE.Color(0x9ca39b);
const _suppDark = new THREE.Color(0xc5e3bf);
const _suppLight = new THREE.Color(0x3a5d3b);
const _retardantColor = new THREE.Color(0xf472b6); // Phos-Chek aerial retardant tint
const _emberGlow = new THREE.Color(0xea580c);
const _scorchColor = new THREE.Color(0x7c2d12);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function hash01(seed: number): number {
  let x = (seed * 374761393) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function createPixelVoxelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ececec";
  ctx.fillRect(0, 0, 16, 16);
  for (let y = 1; y < 15; y++) {
    for (let x = 1; x < 15; x++) {
      const h = hash01(x * 31 + y * 97 + 13);
      if (h > 0.78) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, 1, 1);
      } else if (h < 0.2) {
        ctx.fillStyle = "#d9d9d9";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillStyle = "#b8b8b8";
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(15, 0, 1, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Tileable procedural terrain bump/roughness micro-detail map (offline, zero CDN)
function createTerrainDetailBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f1 = Math.sin(x * 0.14) * Math.cos(y * 0.14) * 0.2;
      const f2 = hash01(x * 131 + y * 977) * 0.55;
      const f3 = hash01((x >> 2) * 53 + (y >> 2) * 193) * 0.35;
      const v = Math.max(0, Math.min(255, Math.round((0.35 + f1 + f2 * 0.6 + f3 * 0.4) * 200)));
      const p = (y * size + x) * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  return tex;
}

// Soft billowing radial Gaussian sprite texture for realistic smoke / flame / mist
function createSoftCloudTexture(innerColor: string, midColor: string, outerColor: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(0.75, outerColor);
  grad.addColorStop(1.0, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  // Subtle billowing lobes
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lx = size / 2 + Math.cos(a) * 20;
    const ly = size / 2 + Math.sin(a) * 20;
    const g2 = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
    g2.addColorStop(0, midColor);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkyDomeShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1b3358) },
      horizonColor: { value: new THREE.Color(0xe69f68) },
      smokeHazeColor: { value: new THREE.Color(0x52392b) },
      smokeIntensity: { value: 0.2 },
      sunDir: { value: new THREE.Vector3(0.55, 0.32, 0.45).normalize() },
      sunColor: { value: new THREE.Color(0xffdfa8) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 smokeHazeColor;
      uniform float smokeIntensity;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y * 1.15, 0.0, 1.0);
        vec3 base = mix(horizonColor, topColor, pow(h, 0.58));
        // Blend wildfire smoke haze along horizon
        float hazeBand = exp(-abs(d.y) * 5.2) * smokeIntensity;
        base = mix(base, smokeHazeColor, clamp(hazeBand, 0.0, 0.72));
        // Mie sun halo + crisp disc
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        base += sunColor * pow(sunAmt, 14.0) * 0.42;
        base += sunColor * pow(sunAmt, 240.0) * 1.35;
        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
}

// Custom GLSL turbulent blackbody wildfire flame shader (1 draw call for 520 animated tongues)
function createFlameShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uWindLean: { value: 0.2 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aHeat;
      attribute float aPhase;
      attribute float aCrown;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vHeat;
      varying float vPhase;
      varying float vCrown;
      void main() {
        vHeat = aHeat;
        vPhase = aPhase;
        vCrown = aCrown;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float pulse = 0.88 + 0.22 * sin(uTime * 11.0 + aPhase * 6.2831);
        float crownScale = 1.0 + aCrown * 0.36;
        gl_PointSize = clamp((aSize * crownScale * pulse * uPixelRatio * 290.0) / max(1.0, -mvPosition.z), 4.0, 128.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWindLean;
      varying float vHeat;
      varying float vPhase;
      varying float vCrown;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        // Invert Y so uv.y = 0 at flame base, 1 at flame tip
        vec2 uv = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y);
        float shear = uv.y * uv.y * uWindLean * 0.28;
        float x = (uv.x - 0.5 - shear) * 2.1;
        float y = uv.y;
        float t = uTime * (4.2 + vCrown * 1.4) + vPhase * 12.0;

        float n1 = vnoise(vec2(x * 2.8 + vPhase * 7.0, y * 3.8 - t));
        float n2 = vnoise(vec2(x * 6.0 - vPhase * 4.0, y * 7.2 - t * 1.65));
        float turb = (n1 * 0.65 + n2 * 0.35 - 0.5) * (0.35 + y * 0.65);

        float width = mix(0.68, 0.04, pow(y, 0.85));
        float d = abs(x + turb * 0.82) / max(0.04, width);
        float body = smoothstep(1.05, 0.12, d) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.22, y);
        if (body < 0.02) discard;

        // Physically inspired blackbody temperature gradient
        float temp = clamp((1.0 - y * 0.92) * (0.55 + vHeat * 0.55 + vCrown * 0.22) - d * 0.28, 0.0, 1.0);
        vec3 colCrimson = vec3(0.58, 0.06, 0.01);
        vec3 colOrange = vec3(0.99, 0.34, 0.03);
        vec3 colGold = vec3(1.0, 0.78, 0.16);
        vec3 colWhite = vec3(1.0, 0.97, 0.82);

        vec3 col = mix(colCrimson, colOrange, smoothstep(0.0, 0.38, temp));
        col = mix(col, colGold, smoothstep(0.32, 0.68, temp));
        col = mix(col, colWhite, smoothstep(0.68, 0.96, temp));

        gl_FragColor = vec4(col, body * (0.72 + vHeat * 0.26));
      }
    `,
  });
}

// Custom GLSL volumetric billowing smoke shader with fire underglow & atmospheric scatter
function createSmokeShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uSunCol: { value: new THREE.Color(0xffdfa8) },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aLife;
      attribute float aSeed;
      uniform float uPixelRatio;
      varying float vLife;
      varying float vSeed;
      void main() {
        vLife = aLife;
        vSeed = aSeed;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float expand = 0.65 + aLife * 1.95;
        gl_PointSize = clamp((aSize * expand * uPixelRatio * 290.0) / max(1.0, -mvPosition.z), 6.0, 210.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunCol;
      varying float vLife;
      varying float vSeed;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float dist = length(p) * 2.0;
        if (dist > 1.0) discard;
        float a = vSeed * 6.2831 + uTime * 0.14;
        float cs = cos(a), sn = sin(a);
        vec2 rp = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);

        float billow = vnoise(rp * 4.5 + vSeed * 9.0 + uTime * 0.08) * 0.65 +
                       vnoise(rp * 9.0 - vSeed * 5.0) * 0.35;
        float alpha = smoothstep(1.0, 0.16, dist + (billow - 0.5) * 0.35);
        float lifeFade = smoothstep(0.0, 0.12, vLife) * smoothstep(1.0, 0.25, vLife);

        // Warm orange fire underglow near base -> dark soot -> sunlit ash anvil
        vec3 baseGlow = vec3(0.86, 0.36, 0.11);
        vec3 soot = vec3(0.14, 0.13, 0.12);
        vec3 ash = mix(vec3(0.46, 0.45, 0.44), uSunCol * 0.72, 0.28);
        vec3 col = mix(baseGlow, soot, smoothstep(0.0, 0.24, vLife));
        col = mix(col, ash, smoothstep(0.28, 0.88, vLife));
        col += vec3(0.12) * smoothstep(0.2, -0.4, p.y) * vLife;

        gl_FragColor = vec4(col, alpha * lifeFade * 0.46);
      }
    `,
  });
}

// Custom GLSL volumetric liquid fire & curling smoke advection sheet shader
// Samples the live 64×64 Navier-Stokes DataTexture (R=fuelGas, G=temp, B=smoke, A=coolantMist).
function createFluidSheetMaterial(layerFrac: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uFluidTex: { value: null },
      uTime: { value: 0 },
      uLayerFrac: { value: layerFrac },
      uSunColor: { value: new THREE.Color(0xffdfa8) },
    },
    vertexShader: `
      uniform sampler2D uFluidTex;
      uniform float uTime;
      uniform float uLayerFrac;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 f = texture2D(uFluidTex, vec2(uv.x, 1.0 - uv.y));
        vec3 displaced = position;
        float billowLift = (f.g * 2.8 + f.b * 3.4) * (0.35 + uLayerFrac * 1.15);
        float ripple = sin(uv.x * 28.0 + uTime * 2.6 + uv.y * 19.0) * 0.14 * (f.r + f.b);
        displaced.y += billowLift + ripple;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uFluidTex;
      uniform float uTime;
      uniform float uLayerFrac;
      uniform vec3 uSunColor;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      void main() {
        // Flip V to match grid row 0 = North (-Z)
        vec2 fUv = vec2(vUv.x, 1.0 - vUv.y);
        float swirl = vnoise(fUv * 12.0 + vec2(uTime * 0.25, -uTime * 0.3)) - 0.5;
        vec2 warped = clamp(fUv + vec2(swirl, -swirl) * (0.012 + uLayerFrac * 0.022), 0.0, 1.0);
        vec4 f = texture2D(uFluidTex, warped);
        float fuelGas = f.r;
        float temp = f.g;
        float smoke = f.b;
        float mist = f.a;

        // Lower slices render liquid blackbody fire ribbons; upper slices render curling smoke billows
        float fireMask = smoothstep(0.09, 0.65, fuelGas + temp * 0.55) * (1.0 - smoothstep(0.28, 0.82, uLayerFrac));
        float smokeMask = smoothstep(0.06, 0.62, smoke) * smoothstep(0.04, 0.42, uLayerFrac + 0.14);
        float mistMask = smoothstep(0.12, 0.68, mist) * (1.0 - uLayerFrac * 0.55);

        float tNorm = clamp((fuelGas * 0.7 + temp * 0.65) * (1.0 - uLayerFrac * 0.72), 0.0, 1.0);
        vec3 colCrimson = vec3(0.65, 0.08, 0.02);
        vec3 colOrange = vec3(1.0, 0.38, 0.04);
        vec3 colGold = vec3(1.0, 0.88, 0.36);
        vec3 fireCol = mix(colCrimson, colOrange, smoothstep(0.0, 0.42, tNorm));
        fireCol = mix(fireCol, colGold, smoothstep(0.45, 0.9, tNorm));

        vec3 soot = vec3(0.14, 0.13, 0.12);
        vec3 anvil = mix(vec3(0.54, 0.52, 0.50), uSunColor * 0.75, 0.3);
        vec3 underGlow = vec3(0.9, 0.38, 0.12);
        vec3 smokeCol = mix(soot, anvil, uLayerFrac);
        smokeCol = mix(smokeCol, underGlow, clamp(temp * (1.0 - uLayerFrac) * 0.85, 0.0, 0.72));

        vec3 mistCol = vec3(0.84, 0.58, 0.78);

        float alpha = clamp(fireMask * 0.58 + smokeMask * 0.44 + mistMask * 0.32, 0.0, 0.82);
        if (alpha < 0.025) discard;
        vec3 outCol = mix(smokeCol, fireCol, clamp(fireMask * 1.15, 0.0, 1.0));
        outCol = mix(outCol, mistCol, clamp(mistMask * 0.75, 0.0, 0.65));
        gl_FragColor = vec4(outCol, alpha);
      }
    `,
  });
}

// Custom GLSL animated water sheen shader reflecting sky & wildfire glow
function createWaterShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSkyColor: { value: new THREE.Color(0x38bdf8) },
      uFireColor: { value: new THREE.Color(0xf97316) },
      uFireGlow: { value: 0.2 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSkyColor;
      uniform vec3 uFireColor;
      uniform float uFireGlow;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 26.0 + uTime * 2.2) * cos(vUv.y * 22.0 - uTime * 1.7);
        float w2 = sin((vUv.x + vUv.y) * 34.0 - uTime * 2.8);
        float spec = smoothstep(0.45, 0.98, (w1 + w2) * 0.5 + 0.35);
        vec3 deep = vec3(0.03, 0.16, 0.28);
        vec3 col = mix(deep, uSkyColor * 0.85, spec * 0.48);
        col = mix(col, uFireColor, spec * uFireGlow * 0.45);
        gl_FragColor = vec4(col, 0.82);
      }
    `,
  });
}

function unitColorHex(state: UnitState, failed?: boolean): number {
  if (failed || state === UnitState.UNAVAILABLE) return 0x991b1b;
  switch (state) {
    case UnitState.SUPPRESSING:
      return 0xf97316;
    case UnitState.COOLDOWN:
      return 0x64748b;
    case UnitState.MOVING:
    case UnitState.ASSIGNED:
      return 0x38bdf8;
    default:
      return 0xf8fafc;
  }
}

function buildUnitModel(isAerial: boolean): THREE.Group {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.7, metalness: 0.4 });
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  if (isAerial) {
    const skidL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 1.6), darkMat);
    skidL.position.set(-0.46, 0.05, 0);
    const skidR = skidL.clone();
    skidR.position.x = 0.46;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 1.4), hullMat);
    body.position.set(0, 0.48, 0);
    body.name = "unitHull";
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), glassMat);
    nose.position.set(0, 0.5, 0.55);
    nose.scale.set(1.0, 0.72, 0.9);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.45, 6), hullMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, 0.54, -1.2);
    const rotor = new THREE.Group();
    rotor.position.set(0, 1.0, 0);
    rotor.name = "unitRotor";
    rotor.add(
      new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.16), darkMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 3.2), darkMat),
      new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 8), accentMat),
    );
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), accentMat);
    beacon.position.set(0, 0.95, 0.2);
    beacon.name = "unitBeacon";
    group.add(skidL, skidR, body, nose, tail, rotor, beacon);
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.26, 1.56), darkMat);
    chassis.position.y = 0.2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 1.3), hullMat);
    body.position.set(0, 0.56, -0.04);
    body.name = "unitHull";
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.44), glassMat);
    cab.position.set(0, 0.62, 0.52);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.16), accentMat);
    bar.position.set(0, 0.9, 0.44);
    bar.name = "unitBeacon";
    group.add(chassis, body, cab, bar);
  }

  const failMarker = new THREE.Group();
  failMarker.name = "failMarker";
  const xMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.22), xMat);
  b1.rotation.z = Math.PI / 4;
  const b2 = b1.clone();
  b2.rotation.z = -Math.PI / 4;
  failMarker.add(b1, b2);
  failMarker.position.y = 2.3;
  failMarker.visible = false;
  group.add(failMarker);
  return group;
}

function buildAssetModel(type: string, isNight: boolean): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2a2f2a, roughness: 0.8 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: type === "WATER_SOURCE" ? 0x38bdf8 : type === "SETTLEMENT" ? 0xe7e5e4 : 0xcbd5e1,
    roughness: 0.65,
    emissive: type === "SETTLEMENT" && isNight ? 0xf59e0b : 0x000000,
    emissiveIntensity: type === "SETTLEMENT" && isNight ? 0.55 : 0,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), baseMat);
  plinth.position.y = 0.15;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, type === "INFRASTRUCTURE" ? 1.6 : 0.82, 0.76),
    wallMat,
  );
  body.position.y = type === "INFRASTRUCTURE" ? 1.05 : 0.71;
  const roof = new THREE.Mesh(
    type === "INFRASTRUCTURE" ? new THREE.ConeGeometry(0.62, 0.55, 6) : new THREE.BoxGeometry(0.86, 0.22, 0.86),
    new THREE.MeshStandardMaterial({ color: type === "SETTLEMENT" ? 0xb45309 : 0x334155, roughness: 0.75 }),
  );
  roof.position.y = type === "INFRASTRUCTURE" ? 2.1 : 1.22;
  g.add(plinth, body, roof);
  return g;
}

function sampleElevBilinear(elev: number[], rowF: number, colF: number): number {
  const r0 = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.floor(rowF)));
  const c0 = Math.max(0, Math.min(GRID_WIDTH - 1, Math.floor(colF)));
  const r1 = Math.min(GRID_HEIGHT - 1, r0 + 1);
  const c1 = Math.min(GRID_WIDTH - 1, c0 + 1);
  const fr = rowF - r0;
  const fc = colF - c0;
  const a = elev[cellIndex(r0, c0)];
  const b = elev[cellIndex(r0, c1)];
  const c = elev[cellIndex(r1, c0)];
  const d = elev[cellIndex(r1, c1)];
  return a * (1 - fr) * (1 - fc) + b * (1 - fr) * fc + c * fr * (1 - fc) + d * fr * fc;
}

export function FirelineTerrain3D({
  dataset,
  snapshot,
  riskLayer,
  baseLayer,
  selectedCell,
  onSelectCell,
  dark,
  secondaryIgnition = null,
  previousWindFromDeg = null,
  activeFronts = [],
  heightClass = "min-h-[500px]",
  defaultRenderStyle = "realistic",
  defaultTimeOfDay = "golden",
  windOverride = null,
  interactionMode = "inspect",
  onInteractCell,
  fluidParamsOverride = null,
  enableFluidDefault = true,
  remoteDirective = null,
  cinematicMode = false,
  cleanHud = false,
  timeScale = 1.0,
  cameraTargetPose = null,
  timeOfDayOverride = null,
}: FirelineTerrain3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [renderStyle, setRenderStyle] = useState<RenderStylePreset>(defaultRenderStyle);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayPreset>(defaultTimeOfDay);
  const [exaggeration, setExaggeration] = useState(1.8);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [showTrees, setShowTrees] = useState(true);
  const [showParticles, setShowParticles] = useState(true);
  const [showStreamlines, setShowStreamlines] = useState(true);
  const [showContours, setShowContours] = useState(true);
  const [enableFluid, setEnableFluid] = useState(enableFluidDefault);
  const [showFluidSheets, setShowFluidSheets] = useState(true);
  const [fluidVorticity, setFluidVorticity] = useState(DEFAULT_FLUID_PARAMS.vorticity);
  const [fluidBuoyancy, setFluidBuoyancy] = useState(DEFAULT_FLUID_PARAMS.buoyancy);
  const [fluidViscosity, setFluidViscosity] = useState(DEFAULT_FLUID_PARAMS.viscosity);
  const [fluidSmokeScale, setFluidSmokeScale] = useState(DEFAULT_FLUID_PARAMS.smokeDensityScale);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showUnits, setShowUnits] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [perfStats, setPerfStats] = useState({ fps: 60, drawCalls: 0, trees: 0, flames: 0, maxU: 0, div: 0 });

  const propsRef = useRef({
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    selectedCell,
    onSelectCell,
    dark,
    renderStyle,
    timeOfDay,
    exaggeration,
    autoOrbit,
    showTrees,
    showParticles,
    showStreamlines,
    showContours,
    enableFluid,
    showFluidSheets,
    fluidParams: {
      ...DEFAULT_FLUID_PARAMS,
      vorticity: fluidVorticity,
      buoyancy: fluidBuoyancy,
      viscosity: fluidViscosity,
      smokeDensityScale: fluidSmokeScale,
      ...(fluidParamsOverride ?? {}),
    },
    showRoutes,
    showUnits,
    secondaryIgnition,
    previousWindFromDeg,
    activeFronts,
    windOverride,
    interactionMode,
    onInteractCell,
    cinematicMode,
    timeScale,
    cameraTargetPose,
  });
  propsRef.current = {
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    selectedCell,
    onSelectCell,
    dark,
    renderStyle,
    timeOfDay: timeOfDayOverride ?? timeOfDay,
    exaggeration,
    autoOrbit,
    showTrees,
    showParticles,
    showStreamlines,
    showContours,
    enableFluid,
    showFluidSheets,
    fluidParams: {
      ...DEFAULT_FLUID_PARAMS,
      vorticity: fluidVorticity,
      buoyancy: fluidBuoyancy,
      viscosity: fluidViscosity,
      smokeDensityScale: fluidSmokeScale,
      ...(fluidParamsOverride ?? {}),
    },
    showRoutes,
    showUnits,
    secondaryIgnition,
    previousWindFromDeg,
    activeFronts,
    windOverride,
    interactionMode,
    onInteractCell,
    cinematicMode,
    timeScale,
    cameraTargetPose,
  };

  const apiRef = useRef<{
    syncScene: () => void;
    applyRenderStyle: (s: RenderStylePreset) => void;
    setCameraView: (preset: "iso" | "top" | "low" | "fire" | "secondary") => void;
    resetFluid: () => void;
  } | null>(null);

  useEffect(() => {
    if (!remoteDirective) return;
    if (remoteDirective.style) setRenderStyle(remoteDirective.style);
    if (remoteDirective.timeOfDay) setTimeOfDay(remoteDirective.timeOfDay);
    if (typeof remoteDirective.autoOrbit === "boolean") setAutoOrbit(remoteDirective.autoOrbit);
    if (typeof remoteDirective.exaggeration === "number") setExaggeration(remoteDirective.exaggeration);
    if (typeof remoteDirective.showTrees === "boolean") setShowTrees(remoteDirective.showTrees);
    if (typeof remoteDirective.showParticles === "boolean") setShowParticles(remoteDirective.showParticles);
    if (typeof remoteDirective.showStreamlines === "boolean") setShowStreamlines(remoteDirective.showStreamlines);
    if (typeof remoteDirective.showContours === "boolean") setShowContours(remoteDirective.showContours);
    if (typeof remoteDirective.enableFluid === "boolean") setEnableFluid(remoteDirective.enableFluid);
    if (typeof remoteDirective.showFluidSheets === "boolean") setShowFluidSheets(remoteDirective.showFluidSheets);
    if (remoteDirective.fluidParams?.vorticity !== undefined) setFluidVorticity(remoteDirective.fluidParams.vorticity);
    if (remoteDirective.fluidParams?.buoyancy !== undefined) setFluidBuoyancy(remoteDirective.fluidParams.buoyancy);
    if (remoteDirective.fluidParams?.viscosity !== undefined) setFluidViscosity(remoteDirective.fluidParams.viscosity);
    if (remoteDirective.fluidParams?.smokeDensityScale !== undefined) setFluidSmokeScale(remoteDirective.fluidParams.smokeDensityScale);
    if (remoteDirective.resetFluid) apiRef.current?.resetFluid();
    if (remoteDirective.camera) apiRef.current?.setCameraView(remoteDirective.camera);
  }, [remoteDirective]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isMobile =
      window.matchMedia?.("(pointer: coarse)")?.matches === true ||
      window.innerWidth < 768;
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isMobile,
      powerPreference: isMobile ? "low-power" : "high-performance",
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl && window.innerWidth >= 640;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const applyQuality = (style: RenderStylePreset) => {
      const baseDpr = isSoftwareGl
        ? 0.75
        : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      const scale = style === "realistic" ? 1.0 : style === "voxel" ? 0.65 : 0.42;
      renderer.setPixelRatio(Math.max(0.35, baseDpr * scale));
      renderer.domElement.style.imageRendering = style === "realistic" ? "auto" : "pixelated";
      renderer.setSize(
        Math.max(320, container.clientWidth),
        Math.max(300, container.clientHeight),
        false,
      );
    };
    applyQuality(propsRef.current.renderStyle);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x1f252c, 0.0046);
    scene.fog = fog;

    // Sky dome shader
    const skyMat = createSkyDomeShader();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 28, 16), skyMat);
    scene.add(skyDome);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 420);
    camera.position.set(44, 34, 58);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 10;
    controls.maxDistance = 150;
    controls.target.set(0, 2.5, 0);
    controls.autoRotateSpeed = 0.65;
    controls.update();

    // Lighting rig
    const hemi = new THREE.HemisphereLight(0xffecd2, 0x1e2920, 0.85);
    const keyLight = new THREE.DirectionalLight(0xffdcb0, 1.85);
    keyLight.position.set(46, 38, 34);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -42;
      keyLight.shadow.camera.right = 42;
      keyLight.shadow.camera.top = 42;
      keyLight.shadow.camera.bottom = -42;
      keyLight.shadow.bias = -0.0005;
    }
    const rimLight = new THREE.DirectionalLight(0x94a3b8, 0.48);
    rimLight.position.set(-48, 22, -40);
    const fireLightA = new THREE.PointLight(0xf97316, 0, 34, 1.6);
    const fireLightB = new THREE.PointLight(0xfb923c, 0, 28, 1.6);
    scene.add(hemi, keyLight, rimLight, fireLightA, fireLightB);

    // Cutaway geological plinth slab
    const plinthGeo = new THREE.BoxGeometry(WORLD_SIZE + 1.4, 3.2, WORLD_SIZE + 1.4);
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x131614, roughness: 0.92, metalness: 0.05 });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -2.25;
    scene.add(plinthMesh);

    const voxelTex = createPixelVoxelTexture();
    const bumpTex = createTerrainDetailBumpTexture();
    const smokeCloudTex = createSoftCloudTexture(
      "rgba(255,255,255,0.92)",
      "rgba(225,220,215,0.48)",
      "rgba(180,175,170,0.08)",
    );
    const flameGlowTex = createSoftCloudTexture(
      "rgba(255,250,200,1.0)",
      "rgba(255,130,30,0.85)",
      "rgba(220,40,10,0.0)",
    );

    // ---- 1A. HIGH-RES REALISTIC 128×128 CONTINUOUS TERRAIN ----
    const realGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, HIGH_SEG, HIGH_SEG);
    realGeo.rotateX(-Math.PI / 2);
    const realColorAttr = new THREE.BufferAttribute(new Float32Array(HIGH_VERTS * 3), 3);
    realGeo.setAttribute("color", realColorAttr);
    const realMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      bumpMap: bumpTex,
      bumpScale: 0.16,
      side: THREE.FrontSide,
    });
    const realTerrainMesh = new THREE.Mesh(realGeo, realMat);
    realTerrainMesh.receiveShadow = !isSoftwareGl;
    scene.add(realTerrainMesh);

    // ---- 1B. VOXEL 64×64 TERRACED COLUMNS ----
    const colGeo = new THREE.BoxGeometry(0.985, 1.0, 0.985);
    colGeo.translate(0, 0.5, 0);
    const colMat = new THREE.MeshLambertMaterial({ map: voxelTex, color: 0xffffff });
    const voxelTerrain = new THREE.InstancedMesh(colGeo, colMat, MAX_CELLS);
    voxelTerrain.receiveShadow = !isSoftwareGl;
    voxelTerrain.frustumCulled = false;
    scene.add(voxelTerrain);

    // ---- 2. INSTANCED SWAYING FOREST (Realistic cones vs Voxel cubes) ----
    const trunkGeo = new THREE.CylinderGeometry(0.06, 0.11, 0.7, 5);
    trunkGeo.translate(0, 0.35, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2d22 });
    const treeTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_CELLS);
    treeTrunks.frustumCulled = false;
    scene.add(treeTrunks);

    const coneCrownGeo = new THREE.ConeGeometry(0.46, 1.35, 6);
    coneCrownGeo.translate(0, 1.15, 0);
    const realCrowns = new THREE.InstancedMesh(
      coneCrownGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      MAX_CELLS,
    );
    realCrowns.frustumCulled = false;
    scene.add(realCrowns);

    const upperConeGeo = new THREE.ConeGeometry(0.32, 1.05, 6);
    upperConeGeo.translate(0, 1.72, 0);
    const upperCrowns = new THREE.InstancedMesh(
      upperConeGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
      MAX_CELLS,
    );
    upperCrowns.frustumCulled = false;
    scene.add(upperCrowns);

    const voxelCrownGeo = new THREE.BoxGeometry(0.66, 0.72, 0.66);
    voxelCrownGeo.translate(0, 0.92, 0);
    const voxelCrowns = new THREE.InstancedMesh(
      voxelCrownGeo,
      new THREE.MeshLambertMaterial({ map: voxelTex, color: 0xffffff }),
      MAX_CELLS,
    );
    voxelCrowns.frustumCulled = false;
    scene.add(voxelCrowns);

    // ---- 2B. ANIMATED GLSL WATER RESERVOIR OVERLAY ----
    const waterTileGeo = new THREE.PlaneGeometry(1.04, 1.04);
    waterTileGeo.rotateX(-Math.PI / 2);
    const waterMat = createWaterShaderMaterial();
    const waterMesh = new THREE.InstancedMesh(waterTileGeo, waterMat, MAX_CELLS);
    waterMesh.frustumCulled = false;
    scene.add(waterMesh);

    // ---- 2C. REAL NAVIER-STOKES STABLE FLUIDS SOLVER + VOLUMETRIC LIQUID SHEETS ----
    const fluidState = createFluidSolver(GRID_WIDTH, GRID_HEIGHT);
    setFluidTerrainObstacles(fluidState, propsRef.current.dataset.elevation);
    let lastFluidDatasetId = propsRef.current.dataset.datasetVersionId;
    const fluidTex = new THREE.DataTexture(
      fluidState.rgbaBuffer,
      GRID_WIDTH,
      GRID_HEIGHT,
      THREE.RGBAFormat,
      THREE.UnsignedByteType,
    );
    fluidTex.magFilter = THREE.LinearFilter;
    fluidTex.minFilter = THREE.LinearFilter;
    fluidTex.wrapS = THREE.ClampToEdgeWrapping;
    fluidTex.wrapT = THREE.ClampToEdgeWrapping;
    fluidTex.needsUpdate = true;

    const FLUID_SHEET_HEIGHTS = [0.65, 1.9, 3.6, 5.7, 8.2];
    const fluidSheetGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 63, 63);
    fluidSheetGeo.rotateX(-Math.PI / 2);
    const fluidSheetsGroup = new THREE.Group();
    const fluidSheetMats: THREE.ShaderMaterial[] = [];
    FLUID_SHEET_HEIGHTS.forEach((_, sIdx) => {
      const mat = createFluidSheetMaterial(sIdx / Math.max(1, FLUID_SHEET_HEIGHTS.length - 1));
      mat.uniforms.uFluidTex.value = fluidTex;
      fluidSheetMats.push(mat);
      const mesh = new THREE.Mesh(fluidSheetGeo, mat);
      mesh.renderOrder = 2 + sIdx;
      fluidSheetsGroup.add(mesh);
    });
    scene.add(fluidSheetsGroup);

    // Track continuous fluid-advected streamline head positions (cells 0..63)
    const streamHeads = new Float32Array(STREAMLINE_COUNT * 3);
    for (let i = 0; i < STREAMLINE_COUNT; i++) {
      streamHeads[i * 3] = hash01(i * 19 + 5) * (GRID_WIDTH - 2) + 1;
      streamHeads[i * 3 + 1] = hash01(i * 31 + 3) * (GRID_HEIGHT - 2) + 1;
      streamHeads[i * 3 + 2] = 6.5 + hash01(i * 23 + 11) * 14;
    }

    // ---- 3. CUSTOM GLSL VOLUMETRIC FLAMES / SMOKE / EMBERS / DROP CASCADE ----
    const flamePos = new Float32Array(MAX_FLAMES * 3);
    const flameSize = new Float32Array(MAX_FLAMES);
    const flameHeat = new Float32Array(MAX_FLAMES);
    const flamePhase = new Float32Array(MAX_FLAMES);
    const flameCrown = new Float32Array(MAX_FLAMES);
    const flamePtGeo = new THREE.BufferGeometry();
    flamePtGeo.setAttribute("position", new THREE.BufferAttribute(flamePos, 3));
    flamePtGeo.setAttribute("aSize", new THREE.BufferAttribute(flameSize, 1));
    flamePtGeo.setAttribute("aHeat", new THREE.BufferAttribute(flameHeat, 1));
    flamePtGeo.setAttribute("aPhase", new THREE.BufferAttribute(flamePhase, 1));
    flamePtGeo.setAttribute("aCrown", new THREE.BufferAttribute(flameCrown, 1));
    const flameShaderMat = createFlameShaderMaterial();
    const flamePoints = new THREE.Points(flamePtGeo, flameShaderMat);
    flamePoints.frustumCulled = false;
    scene.add(flamePoints);

    const smokePos = new Float32Array(MAX_SMOKE * 3);
    const smokeSize = new Float32Array(MAX_SMOKE);
    const smokeLife = new Float32Array(MAX_SMOKE);
    const smokeSeed = new Float32Array(MAX_SMOKE);
    const smokePtGeo = new THREE.BufferGeometry();
    smokePtGeo.setAttribute("position", new THREE.BufferAttribute(smokePos, 3));
    smokePtGeo.setAttribute("aSize", new THREE.BufferAttribute(smokeSize, 1));
    smokePtGeo.setAttribute("aLife", new THREE.BufferAttribute(smokeLife, 1));
    smokePtGeo.setAttribute("aSeed", new THREE.BufferAttribute(smokeSeed, 1));
    const smokeShaderMat = createSmokeShaderMaterial();
    const smokePoints = new THREE.Points(smokePtGeo, smokeShaderMat);
    smokePoints.frustumCulled = false;
    scene.add(smokePoints);

    // Helicopter water/retardant drop cascade particles
    const dropPos = new Float32Array(MAX_DROP_PARTICLES * 3);
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
    const dropMat = new THREE.PointsMaterial({
      size: 1.05,
      map: smokeCloudTex,
      color: 0xf472b6,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dropPoints = new THREE.Points(dropGeo, dropMat);
    dropPoints.frustumCulled = false;
    scene.add(dropPoints);

    // Ballistic ember spotting arcs + flying firebrands
    const spottingArcsGroup = new THREE.Group();
    scene.add(spottingArcsGroup);
    const spotBrandsPos = new Float32Array(48 * 3);
    const spotBrandsGeo = new THREE.BufferGeometry();
    spotBrandsGeo.setAttribute("position", new THREE.BufferAttribute(spotBrandsPos, 3));
    const spotBrandsMat = new THREE.PointsMaterial({
      size: 1.35,
      map: flameGlowTex,
      color: 0xfef08a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const spotBrandsPoints = new THREE.Points(spotBrandsGeo, spotBrandsMat);
    spotBrandsPoints.frustumCulled = false;
    scene.add(spotBrandsPoints);

    const emberPos = new Float32Array(MAX_EMBERS * 3);
    const emberPtGeo = new THREE.BufferGeometry();
    emberPtGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
    const emberPtMat = new THREE.PointsMaterial({
      size: 0.85,
      map: flameGlowTex,
      color: 0xfde047,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const emberPoints = new THREE.Points(emberPtGeo, emberPtMat);
    emberPoints.frustumCulled = false;
    scene.add(emberPoints);

    // ---- 3B. VOXEL FLAME / SMOKE / EMBER INSTANCES ----
    const vFlameGeo = new THREE.BoxGeometry(0.56, 0.95, 0.56);
    vFlameGeo.translate(0, 0.475, 0);
    const vFlameMesh = new THREE.InstancedMesh(vFlameGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX_FLAMES);
    vFlameMesh.frustumCulled = false;
    scene.add(vFlameMesh);

    const vSmokeGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
    const vSmokeMesh = new THREE.InstancedMesh(
      vSmokeGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.52, depthWrite: false }),
      MAX_SMOKE,
    );
    vSmokeMesh.frustumCulled = false;
    scene.add(vSmokeMesh);

    // ---- 4. RAIN STREAKS (InstancedMesh, visible when precipitationMmPerHr > 0) ----
    const rainGeo = new THREE.BoxGeometry(0.05, 1.8, 0.05);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.52, depthWrite: false });
    const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
    rainMesh.frustumCulled = false;
    scene.add(rainMesh);

    // ---- 5. 3D WIND STREAMLINE RIBBONS ----
    const streamPositions = new Float32Array(STREAMLINE_COUNT * 2 * 3);
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute("position", new THREE.BufferAttribute(streamPositions, 3));
    const streamMat = new THREE.LineBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.52 });
    const streamlineLines = new THREE.LineSegments(streamGeo, streamMat);
    streamlineLines.frustumCulled = false;
    scene.add(streamlineLines);

    const selRing = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, 0.48, 1.18)),
      new THREE.LineBasicMaterial({ color: 0xf97316 }),
    );
    selRing.visible = false;
    scene.add(selRing);

    const beaconGeo = new THREE.CylinderGeometry(0.14, 0.34, 18, 12);
    beaconGeo.translate(0, 9, 0);
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.36, depthWrite: false });
    const secondaryBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    secondaryBeacon.visible = false;
    scene.add(secondaryBeacon);

    const secondaryRing = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.65, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, depthWrite: false }),
    );
    secondaryRing.rotation.x = -Math.PI / 2;
    secondaryRing.visible = false;
    scene.add(secondaryRing);

    const unitsGroup = new THREE.Group();
    const assetsGroup = new THREE.Group();
    const routesGroup = new THREE.Group();
    const windArrowsGroup = new THREE.Group();
    const frontsGroup = new THREE.Group();
    scene.add(unitsGroup, assetsGroup, routesGroup, windArrowsGroup, frontsGroup);

    const unitMarkerMap = new Map<string, THREE.Group>();
    const unitSmoothPos = new Map<string, THREE.Vector3>();
    const activeBurningCoords: Array<{ x: number; y: number; z: number; inten: number; crown: number }> = [];
    const activeDropOrigins: Array<{ x: number; y: number; z: number; isAerial: boolean }> = [];
    const activeSpotCurves: Array<{ p0: THREE.Vector3; p1: THREE.Vector3; p2: THREE.Vector3 }> = [];
    const treeSeeds: Array<{ idx: number; wx: number; wz: number; baseY: number; scale: number; phase: number; colorHex: number }> = [];
    let minDatasetElev = 0;

    const gridToWorldX = (col: number) => col - HALF + 0.5;
    const gridToWorldZ = (row: number) => row - HALF + 0.5;
    const getTopY = (r: number, c: number) => {
      const ds = propsRef.current.dataset;
      const elev = ds.elevation[cellIndex(Math.max(0, Math.min(63, Math.round(r))), Math.max(0, Math.min(63, Math.round(c))))];
      return Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
    };

    const dummy = new THREE.Object3D();

    const applyAtmosphere = (tod: TimeOfDayPreset, smokeFrac: number) => {
      if (tod === "day") {
        skyMat.uniforms.topColor.value.setHex(0x2563eb);
        skyMat.uniforms.horizonColor.value.setHex(0xcbd5e1);
        skyMat.uniforms.sunColor.value.setHex(0xfffbeb);
        skyMat.uniforms.sunDir.value.set(0.45, 0.72, 0.35);
        keyLight.color.setHex(0xfff7ed);
        keyLight.intensity = 1.9;
        keyLight.position.set(42, 68, 30);
        hemi.color.setHex(0xe0f2fe);
        hemi.groundColor.setHex(0x334133);
        hemi.intensity = 0.9;
        fog.color.setHex(0xc4ccd4);
        fog.density = 0.0034 + smokeFrac * 0.0032;
        plinthMat.color.setHex(0x272d27);
      } else if (tod === "night") {
        skyMat.uniforms.topColor.value.setHex(0x020617);
        skyMat.uniforms.horizonColor.value.setHex(0x1e293b);
        skyMat.uniforms.sunColor.value.setHex(0x64748b);
        skyMat.uniforms.sunDir.value.set(-0.35, 0.4, -0.6);
        keyLight.color.setHex(0x93c5fd);
        keyLight.intensity = 0.52;
        keyLight.position.set(-40, 48, -32);
        hemi.color.setHex(0x1e293b);
        hemi.groundColor.setHex(0x080b08);
        hemi.intensity = 0.5;
        fog.color.setHex(0x0f172a);
        fog.density = 0.0048 + smokeFrac * 0.0035;
        plinthMat.color.setHex(0x090b0a);
      } else {
        // Golden hour cinematic default
        skyMat.uniforms.topColor.value.setHex(0x1b3358);
        skyMat.uniforms.horizonColor.value.setHex(0xe0965c);
        skyMat.uniforms.sunColor.value.setHex(0xffdfa8);
        skyMat.uniforms.sunDir.value.set(0.58, 0.25, 0.42);
        keyLight.color.setHex(0xffcfa0);
        keyLight.intensity = 1.95;
        keyLight.position.set(54, 28, 36);
        hemi.color.setHex(0xfde6c4);
        hemi.groundColor.setHex(0x1d241c);
        hemi.intensity = 0.78;
        fog.color.setHex(0xb48466);
        fog.density = 0.004 + smokeFrac * 0.004;
        plinthMat.color.setHex(0x141715);
      }
      skyMat.uniforms.smokeIntensity.value = Math.min(0.85, 0.14 + smokeFrac * 0.75);
    };

    const colorForCell = (
      ds: DatasetVersion,
      snap: TickSnapshot,
      risk: number[],
      layer: BaseLayerType,
      idx: number,
      isDark: boolean,
    ) => {
      if (layer === "vegetation") {
        const v = ds.vegetation[idx];
        if (v === 6) _color.setHex(isDark ? 0x1c3a26 : 0x285135);
        else if (v === 5) _color.setHex(isDark ? 0x294c31 : 0x3b6944);
        else if (v === 4) _color.setHex(isDark ? 0x3f5731 : 0x57753b);
        else if (v === 3) _color.setHex(isDark ? 0x566c33 : 0x7c9c46);
        else if (v === 7) _color.setHex(isDark ? 0x62552b : 0x8e7c3a);
        else if (v === 2) _color.setHex(isDark ? 0x475569 : 0x94a3b8);
        else if (v === 1) _color.setHex(isDark ? 0x4b5563 : 0x71717a);
        else _color.setHex(isDark ? 0x174166 : 0x2563eb);
        // Granite rock shading on steep slopes
        if (ds.slopeDeg[idx] > 26 && v !== 0) {
          _c2.setHex(0x5c5b57);
          _color.lerp(_c2, Math.min(0.65, (ds.slopeDeg[idx] - 26) / 24));
        }
      } else if (layer === "elevation") {
        const t = (ds.elevation[idx] - minDatasetElev) / 600;
        const s = Math.min(1, Math.max(0.18, 0.2 + t * 0.68));
        _color.setRGB(s * 0.94, s, s * 0.9);
      } else if (layer === "slope") {
        const t = Math.min(1, ds.slopeDeg[idx] / 42);
        const s = 0.2 + t * 0.66;
        _color.setRGB(s, s * 0.96, s * 0.9);
      } else if (layer === "moisture") {
        const t = Math.min(1, ds.fuelMoisture[idx]);
        _color.setRGB(0.56 * (1 - t) + 0.16 * t, 0.44 * (1 - t) + 0.46 * t, 0.28 * (1 - t) + 0.56 * t);
      } else if (layer === "risk") {
        const v = risk[idx] ?? 0;
        if (v < 0.45) {
          const s = 0.16 + (v / 0.45) * 0.24;
          _color.setRGB(s, s * 1.12, s * 0.95);
        } else {
          const t = Math.min(1, (v - 0.45) / 0.55);
          _color.setRGB(0.38 + t * 0.6, 0.44 - t * 0.16, 0.32 - t * 0.26);
        }
      } else {
        const eta = snap.arrivalTimeMin[idx];
        if (eta === null) _color.setHex(isDark ? 0x1b211b : 0xcbd0c6);
        else {
          const t = Math.min(1, Math.max(0, eta - snap.simulatedMinutes) / 180);
          _color.setRGB(0.95 * (1 - t) + 0.24 * t, 0.36 * (1 - t) + 0.34 * t, 0.05 * (1 - t) + 0.28 * t);
        }
      }

      if (ds.waterSources[idx] === 1) _color.setHex(0x0c4a6e);
      else if (ds.roads[idx] === 1) _color.lerp(_roadColor, 0.48);

      // Subtle topographic contour lines (every 50 m elevation band)
      if (propsRef.current.showContours && ds.waterSources[idx] === 0 && layer === "vegetation") {
        const elevBand = Math.abs((ds.elevation[idx] % 50) - 25);
        if (elevBand > 22.8) {
          _c2.setHex(isDark ? 0x0b0e0b : 0x2f362e);
          _color.lerp(_c2, 0.28);
        }
      }

      if (snap.suppressionEffect[idx] > 8) {
        const eff = Math.min(1, snap.suppressionEffect[idx] / 100);
        _color.lerp(isDark ? _suppDark : _suppLight, eff * 0.52);
      }

      // Distinctive pink-coral Phos-Chek retardant strips from aerial drops
      const ret = snap.retardantLevel ? snap.retardantLevel[idx] : 0;
      if (ret > 15 && snap.fireStates[idx] !== 3) {
        _color.lerp(_retardantColor, Math.min(0.62, ret / 110));
      }

      const fs = snap.fireStates[idx];
      if (fs === 3) {
        // Freshly burned char retains glowing ember fissures (smolderHeat)
        const sm = snap.smolderHeat ? snap.smolderHeat[idx] / 100 : 0;
        _color.setHex(isDark ? 0x11110f : 0x252422);
        if (sm > 0.08) {
          _color.lerp(_emberGlow, Math.min(0.75, sm * 0.68));
        }
      } else if (fs === 2) {
        const cr = snap.crownState ? snap.crownState[idx] : 1;
        _color.setHex(cr >= 3 ? 0xfef08a : cr === 2 ? 0xfb923c : 0xea580c);
      } else if (fs === 1) {
        _color.setHex(0xfdba74);
      }
    };

    const syncScene = () => {
      const {
        dataset: ds,
        snapshot: snap,
        riskLayer: risk,
        baseLayer: layer,
        selectedCell: sel,
        dark: isDark,
        renderStyle: style,
        timeOfDay: tod,
        showTrees: treesVisible,
        secondaryIgnition: secIgn,
        previousWindFromDeg: prevWind,
        activeFronts: fronts,
        windOverride: wOv,
      } = propsRef.current;

      const isRealistic = style === "realistic";
      realTerrainMesh.visible = isRealistic;
      voxelTerrain.visible = !isRealistic;
      realCrowns.visible = isRealistic && treesVisible;
      upperCrowns.visible = isRealistic && treesVisible;
      voxelCrowns.visible = !isRealistic && treesVisible;
      treeTrunks.visible = treesVisible;
      waterMesh.visible = isRealistic;
      flamePoints.visible = isRealistic;
      smokePoints.visible = isRealistic;
      emberPoints.visible = isRealistic;
      dropPoints.visible = true;
      spottingArcsGroup.visible = true;
      spotBrandsPoints.visible = true;
      vFlameMesh.visible = !isRealistic;
      vSmokeMesh.visible = !isRealistic;

      minDatasetElev = Math.min(...ds.elevation);
      if (ds.datasetVersionId !== lastFluidDatasetId) {
        setFluidTerrainObstacles(fluidState, ds.elevation);
        resetFluidSolver(fluidState);
        lastFluidDatasetId = ds.datasetVersionId;
      }
      // Drape the 5 volumetric liquid advection sheets cleanly over terrain elevation
      const sheetPos = fluidSheetGeo.attributes.position as THREE.BufferAttribute;
      for (let gz = 0; gz < GRID_HEIGHT; gz++) {
        for (let gx = 0; gx < GRID_WIDTH; gx++) {
          const vi = gz * GRID_WIDTH + gx;
          const elev = ds.elevation[cellIndex(gz, gx)];
          const yBase = Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
          sheetPos.setY(vi, yBase);
        }
      }
      sheetPos.needsUpdate = true;
      fluidSheetsGroup.children.forEach((child, sIdx) => {
        child.position.y = FLUID_SHEET_HEIGHTS[sIdx];
      });

      // Update 128×128 continuous terrain mesh if in realistic mode
      if (isRealistic) {
        const pos = realGeo.attributes.position as THREE.BufferAttribute;
        const col = realGeo.attributes.color as THREE.BufferAttribute;
        const side = HIGH_SEG + 1;
        for (let gz = 0; gz < side; gz++) {
          const rf = (gz / HIGH_SEG) * (GRID_HEIGHT - 1);
          const ri = Math.round(rf);
          for (let gx = 0; gx < side; gx++) {
            const cf = (gx / HIGH_SEG) * (GRID_WIDTH - 1);
            const ci = Math.round(cf);
            const vi = gz * side + gx;
            const elev = sampleElevBilinear(ds.elevation, rf, cf);
            const y = Math.max(0.35, ((elev - minDatasetElev) / 100) * (0.9 + propsRef.current.exaggeration * 0.85) + 0.55);
            pos.setY(vi, y);
            colorForCell(ds, snap, risk, layer, cellIndex(ri, ci), isDark);
            col.setXYZ(vi, _color.r, _color.g, _color.b);
          }
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
        realGeo.computeVertexNormals();
      }

      // Update 64×64 voxel grid + gather trees + water tiles + active fire coords
      treeSeeds.length = 0;
      activeBurningCoords.length = 0;
      let fireSumX = 0, fireSumY = 0, fireSumZ = 0;
      let treeCount = 0;
      let waterCount = 0;

      for (let r = 0; r < GRID_HEIGHT; r++) {
        for (let c = 0; c < GRID_WIDTH; c++) {
          const idx = cellIndex(r, c);
          const fs = snap.fireStates[idx];
          const wx = gridToWorldX(c);
          const wz = gridToWorldZ(r);
          const topY = getTopY(r, c);
          const h = Math.max(0.4, Math.round((topY + 0.7) * 5) / 5);
          const surfY = isRealistic ? topY : h - 0.7;

          if (!isRealistic) {
            dummy.position.set(wx, -0.7, wz);
            dummy.scale.set(1, h, 1);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            voxelTerrain.setMatrixAt(idx, dummy.matrix);
            colorForCell(ds, snap, risk, layer, idx, isDark);
            voxelTerrain.setColorAt(idx, _color);
          } else if (ds.waterSources[idx] === 1) {
            dummy.position.set(wx, topY + 0.06, wz);
            dummy.scale.set(1, 1, 1);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            waterMesh.setMatrixAt(waterCount++, dummy.matrix);
          }

          if (fs === 2 || fs === 1) {
            const cr = snap.crownState ? snap.crownState[idx] : 1;
            activeBurningCoords.push({
              x: wx,
              y: surfY,
              z: wz,
              inten: fs === 2 ? snap.intensities[idx] : Math.max(300, snap.intensities[idx]),
              crown: cr,
            });
            fireSumX += wx;
            fireSumY += surfY;
            fireSumZ += wz;
          }

          const veg = ds.vegetation[idx];
          if (treesVisible && (veg === 5 || veg === 6 || (veg === 4 && hash01(idx) > 0.56)) && ds.roads[idx] === 0 && ds.waterSources[idx] === 0 && fs !== 3) {
            const tScale = (veg === 6 ? 1.18 : veg === 5 ? 0.94 : 0.68) * (0.82 + hash01(idx + 7) * 0.42);
            const cHex = fs === 2 || fs === 1 ? 0x9a3412 : veg === 6 ? 0x1e4628 : veg === 5 ? 0x2f5e35 : 0x4b6e39;
            // Heat scorch browning adjacent to burning cells
            let scorched = false;
            if (fs === 0 && r > 0 && r < 63 && c > 0 && c < 63) {
              if (
                snap.fireStates[idx - 1] === 2 ||
                snap.fireStates[idx + 1] === 2 ||
                snap.fireStates[idx - GRID_WIDTH] === 2 ||
                snap.fireStates[idx + GRID_WIDTH] === 2
              ) {
                scorched = true;
              }
            }
            const crownCode = snap.crownState ? snap.crownState[idx] : 0;
            treeSeeds.push({ idx, wx, wz, baseY: surfY, scale: tScale, phase: hash01(idx * 17) * Math.PI * 2, colorHex: cHex });
            _color.setHex(crownCode >= 3 ? 0xf97316 : crownCode === 2 ? 0xc2410c : cHex);
            if (scorched && fs === 0) _color.lerp(_scorchColor, 0.58);
            realCrowns.setColorAt(treeCount, _color);
            _c2.copy(_color).multiplyScalar(1.16);
            upperCrowns.setColorAt(treeCount, _c2);
            voxelCrowns.setColorAt(treeCount, _color);
            treeCount++;
          }
        }
      }

      waterMesh.count = waterCount;
      waterMesh.instanceMatrix.needsUpdate = true;

      if (!isRealistic) {
        voxelTerrain.instanceMatrix.needsUpdate = true;
        if (voxelTerrain.instanceColor) voxelTerrain.instanceColor.needsUpdate = true;
      }
      treeTrunks.count = treeCount;
      realCrowns.count = treeCount;
      upperCrowns.count = treeCount;
      voxelCrowns.count = treeCount;
      if (realCrowns.instanceColor) realCrowns.instanceColor.needsUpdate = true;
      if (upperCrowns.instanceColor) upperCrowns.instanceColor.needsUpdate = true;
      if (voxelCrowns.instanceColor) voxelCrowns.instanceColor.needsUpdate = true;

      // Rebuild ballistic parabolic ember spotting arcs (clean disposal to prevent GPU leaks)
      while (spottingArcsGroup.children.length > 0) {
        const ch = spottingArcsGroup.children[0] as THREE.Line;
        ch.geometry?.dispose();
        (ch.material as THREE.Material | undefined)?.dispose();
        spottingArcsGroup.remove(ch);
      }
      activeSpotCurves.length = 0;
      const spots = (snap.spottingEvents ?? []).slice(-16);
      for (const sp of spots) {
        const sx = gridToWorldX(sp.from.col);
        const sz = gridToWorldZ(sp.from.row);
        const sy = getTopY(sp.from.row, sp.from.col) + 1.4;
        const tx = gridToWorldX(sp.to.col);
        const tz = gridToWorldZ(sp.to.row);
        const ty = getTopY(sp.to.row, sp.to.col) + 0.4;
        const arcHeight = Math.max(4.5, Math.min(16, sp.distanceM * 0.015));
        const p0 = new THREE.Vector3(sx, sy, sz);
        const p2 = new THREE.Vector3(tx, ty, tz);
        const p1 = new THREE.Vector3((sx + tx) * 0.5, Math.max(sy, ty) + arcHeight, (sz + tz) * 0.5);
        activeSpotCurves.push({ p0, p1, p2 });
        const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
        const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(18));
        const arcMat = new THREE.LineBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.52 });
        spottingArcsGroup.add(new THREE.Line(arcGeo, arcMat));
      }

      // Dynamic fire bounce lighting (dual front glow!)
      const smokeFrac = Math.min(1, activeBurningCoords.length / 45);
      applyAtmosphere(tod, smokeFrac);
      if (activeBurningCoords.length > 0) {
        fireLightA.position.set(fireSumX / activeBurningCoords.length, fireSumY / activeBurningCoords.length + 3.8, fireSumZ / activeBurningCoords.length);
        fireLightA.intensity = (tod === "night" ? 42 : 22) * Math.min(1.6, 0.5 + activeBurningCoords.length * 0.05);
      } else {
        fireLightA.intensity = 0;
      }
      if (secIgn) {
        fireLightB.position.set(gridToWorldX(secIgn.col), getTopY(secIgn.row, secIgn.col) + 4, gridToWorldZ(secIgn.row));
        fireLightB.intensity = tod === "night" ? 28 : 14;
      } else {
        fireLightB.intensity = 0;
      }

      // Assets
      while (assetsGroup.children.length > 0) assetsGroup.remove(assetsGroup.children[0]);
      for (const a of ds.assets) {
        const grp = buildAssetModel(a.type, tod === "night");
        grp.position.set(gridToWorldX(a.col), getTopY(a.row, a.col), gridToWorldZ(a.row));
        assetsGroup.add(grp);
      }

      // Units & routes
      unitsGroup.visible = propsRef.current.showUnits;
      routesGroup.visible = propsRef.current.showRoutes;
      while (routesGroup.children.length > 0) {
        const ch = routesGroup.children[0] as THREE.Line;
        ch.geometry?.dispose();
        routesGroup.remove(ch);
      }
      // Track actively suppressing units for falling water/retardant drop cascades
      activeDropOrigins.length = 0;
      const activeIds = new Set<string>();
      for (const u of snap.units) {
        activeIds.add(u.unitId);
        let group = unitMarkerMap.get(u.unitId);
        if (!group) {
          group = buildUnitModel(u.movementProfile === "AERIAL");
          unitMarkerMap.set(u.unitId, group);
          unitsGroup.add(group);
        }
        const isFailed = Boolean(u.failed) || u.state === UnitState.UNAVAILABLE;
        const surfY = getTopY(u.position.row, u.position.col);
        const target = new THREE.Vector3(
          gridToWorldX(u.position.col),
          surfY + (u.movementProfile === "AERIAL" && !isFailed ? 4.2 : 0.08),
          gridToWorldZ(u.position.row),
        );
        if (u.state === UnitState.SUPPRESSING && !isFailed) {
          activeDropOrigins.push({
            x: target.x,
            y: target.y,
            z: target.z,
            isAerial: u.movementProfile === "AERIAL",
          });
        }
        if (!unitSmoothPos.has(u.unitId)) {
          unitSmoothPos.set(u.unitId, target.clone());
          group.position.copy(target);
        }
        group.userData.targetPos = target;
        group.userData.isFailed = isFailed;
        group.rotation.z = isFailed ? 0.28 : 0;

        const hull = group.getObjectByName("unitHull") as THREE.Mesh | undefined;
        if (hull && hull.material instanceof THREE.MeshStandardMaterial) {
          hull.material.color.setHex(unitColorHex(u.state, u.failed));
        }
        const failMarker = group.getObjectByName("failMarker");
        if (failMarker) failMarker.visible = isFailed;

        if (!isFailed && u.route && u.route.length > 1) {
          const pts = u.route.slice(u.routeIndex).map(
            (pt) => new THREE.Vector3(gridToWorldX(pt.col), getTopY(pt.row, pt.col) + 0.52, gridToWorldZ(pt.row)),
          );
          if (pts.length > 1) {
            const rGeo = new THREE.BufferGeometry().setFromPoints(pts);
            const rMat = new THREE.LineBasicMaterial({
              color: u.state === UnitState.SUPPRESSING ? 0xf97316 : 0x38bdf8,
              transparent: true,
              opacity: 0.92,
            });
            routesGroup.add(new THREE.Line(rGeo, rMat));
          }
        }
      }
      for (const [uid, grp] of unitMarkerMap.entries()) {
        if (!activeIds.has(uid)) {
          unitsGroup.remove(grp);
          unitMarkerMap.delete(uid);
          unitSmoothPos.delete(uid);
        }
      }

      // Wind arrow helpers (live wind override aware!)
      const liveFrom = wOv?.windFromDeg ?? snap.summary.windFromDeg;
      const liveSpeed = wOv?.windSpeedMps ?? snap.summary.windSpeedMps;
      while (windArrowsGroup.children.length > 0) windArrowsGroup.remove(windArrowsGroup.children[0]);
      windArrowsGroup.visible = propsRef.current.showStreamlines;
      const toRad = ((liveFrom + 180) * Math.PI) / 180;
      const wDir = new THREE.Vector3(Math.sin(toRad), 0, -Math.cos(toRad)).normalize();
      for (let r = 14; r < GRID_HEIGHT; r += 20) {
        for (let c = 14; c < GRID_WIDTH; c += 20) {
          const origin = new THREE.Vector3(gridToWorldX(c), getTopY(r, c) + 9.2, gridToWorldZ(r));
          windArrowsGroup.add(new THREE.ArrowHelper(wDir, origin, Math.min(7.5, 3.0 + liveSpeed * 0.2), prevWind !== null ? 0xf97316 : 0xfef3c7, 1.1, 0.65));
        }
      }
      if (prevWind !== null) {
        const pRad = ((prevWind + 180) * Math.PI) / 180;
        const pDir = new THREE.Vector3(Math.sin(pRad), 0, -Math.cos(pRad)).normalize();
        windArrowsGroup.add(new THREE.ArrowHelper(pDir, new THREE.Vector3(0, 14.5, 0), 8.2, 0x94a3b8, 1.0, 0.6));
      }

      // Secondary beacon & fronts
      if (secIgn) {
        const sx = gridToWorldX(secIgn.col);
        const sz = gridToWorldZ(secIgn.row);
        const sy = getTopY(secIgn.row, secIgn.col);
        secondaryBeacon.visible = true;
        secondaryBeacon.position.set(sx, sy, sz);
        secondaryRing.visible = true;
        secondaryRing.position.set(sx, sy + 0.35, sz);
      } else {
        secondaryBeacon.visible = false;
        secondaryRing.visible = false;
      }

      while (frontsGroup.children.length > 0) {
        const ch = frontsGroup.children[0] as THREE.Mesh;
        ch.geometry?.dispose();
        frontsGroup.remove(ch);
      }
      fronts.forEach((f, idx) => {
        const rad = Math.max(2.0, Math.min(8.5, Math.sqrt(f.cellCount) * 0.95));
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rad, rad + 0.3, 28),
          new THREE.MeshBasicMaterial({
            color: idx === 0 ? 0xf97316 : 0xfacc15,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
            depthWrite: false,
          }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(gridToWorldX(f.centroid.col), getTopY(f.centroid.row, f.centroid.col) + 0.38, gridToWorldZ(f.centroid.row));
        frontsGroup.add(ring);
      });

      if (sel) {
        selRing.visible = true;
        selRing.position.set(gridToWorldX(sel.col), getTopY(sel.row, sel.col) + 0.25, gridToWorldZ(sel.row));
      } else {
        selRing.visible = false;
      }
    };

    // Animated real-time loop
    let frameId = 0;
    let disposed = false;
    let lastPerf = performance.now();
    let frames = 0;

    let lastFrameNow = performance.now();
    let simTimeSec = 0;
    const desiredCamPos = new THREE.Vector3();
    const desiredCamTarget = new THREE.Vector3();
    let userDragging = false;
    controls.addEventListener("start", () => { userDragging = true; });
    controls.addEventListener("end", () => { userDragging = false; });

    const tickLoop = (now: number) => {
      if (disposed) return;
      const rawDtSec = Math.min(0.05, Math.max(0.008, (now - lastFrameNow) * 0.001));
      lastFrameNow = now;
      const {
        snapshot: snap,
        renderStyle: style,
        showParticles: showP,
        showStreamlines: showS,
        autoOrbit: orbit,
        windOverride: wOv,
        enableFluid: fluidOn,
        showFluidSheets: sheetsOn,
        fluidParams: fParams,
        cinematicMode: isCinema,
        timeScale: tScale,
        cameraTargetPose: camPose,
      } = propsRef.current;

      const effectiveScale = Math.max(0.15, Math.min(2.5, tScale));
      const dtSec = rawDtSec * effectiveScale;
      simTimeSec += dtSec;
      const tSec = simTimeSec;

      if (isCinema && camPose && !userDragging) {
        // Ultra-smooth slow damped cinematic camera glide (never snaps!)
        desiredCamPos.set(camPose.position[0], camPose.position[1], camPose.position[2]);
        desiredCamTarget.set(camPose.target[0], camPose.target[1], camPose.target[2]);
        const alpha = 1 - Math.exp(-rawDtSec * 0.85);
        camera.position.lerp(desiredCamPos, alpha);
        controls.target.lerp(desiredCamTarget, alpha);
        controls.autoRotate = false;
      } else {
        controls.autoRotate = isCinema ? true : orbit;
        controls.autoRotateSpeed = isCinema ? 0.24 : 0.65;
      }
      controls.update();

      const liveFrom = wOv?.windFromDeg ?? snap.summary.windFromDeg;
      const liveSpeed = wOv?.windSpeedMps ?? snap.summary.windSpeedMps;
      const rainMm = wOv?.precipitationMmPerHr ?? 0;
      const toRad = ((liveFrom + 180) * Math.PI) / 180;
      const wdx = Math.sin(toRad);
      const wdz = -Math.cos(toRad);
      const windPush = Math.min(2.6, 0.28 + liveSpeed * 0.095);
      const isRealistic = style === "realistic";

      // Step real Navier-Stokes incompressible liquid/smoke fluid solver
      if (fluidOn) {
        const aerialList = snap.units
          .filter((u) => u.movementProfile === "AERIAL" && !u.failed)
          .map((u) => ({ row: u.position.row, col: u.position.col, suppressing: u.state === UnitState.SUPPRESSING }));
        stepFluidSolver(
          fluidState,
          {
            fireStates: snap.fireStates,
            intensities: snap.intensities,
            crownState: snap.crownState,
            smolderHeat: snap.smolderHeat,
            retardantLevel: snap.retardantLevel,
            windSpeedMps: liveSpeed,
            windFromDeg: liveFrom,
            precipitationMmPerHr: rainMm,
            activeAerialUnits: aerialList,
          },
          dtSec,
          isSoftwareGl ? { ...fParams, pressureIterations: 6 } : fParams,
        );
        fluidTex.needsUpdate = true;
      }
      fluidSheetsGroup.visible = fluidOn && sheetsOn && showP && isRealistic;
      for (const sm of fluidSheetMats) {
        sm.uniforms.uTime.value = tSec;
        sm.uniforms.uSunColor.value.copy(skyMat.uniforms.sunColor.value);
      }

      // Smooth unit lerp + rotor spin + helicopter bank
      for (const u of snap.units) {
        const grp = unitMarkerMap.get(u.unitId);
        if (!grp) continue;
        const tgt = grp.userData.targetPos as THREE.Vector3 | undefined;
        if (tgt) {
          grp.position.lerp(tgt, 0.14);
        }
        if (u.movementProfile === "AERIAL" && !u.failed && u.state !== UnitState.UNAVAILABLE) {
          const rotor = grp.getObjectByName("unitRotor");
          if (rotor) rotor.rotation.y = tSec * 16;
          grp.position.y += Math.sin(tSec * 2.5 + u.position.row) * 0.015;
        }
      }

      // Wind-swaying instanced forest (2-tier conifers!)
      const swayAmt = Math.min(0.24, 0.02 + liveSpeed * 0.006);
      const tCount = treeSeeds.length;
      for (let i = 0; i < tCount; i++) {
        const ts = treeSeeds[i];
        const sway = Math.sin(tSec * (1.8 + windPush * 0.9) + ts.phase) * swayAmt;
        dummy.position.set(ts.wx, ts.baseY, ts.wz);
        dummy.scale.set(ts.scale, ts.scale, ts.scale);
        dummy.rotation.set(wdz * sway, 0, -wdx * sway);
        dummy.updateMatrix();
        treeTrunks.setMatrixAt(i, dummy.matrix);
        if (isRealistic) {
          realCrowns.setMatrixAt(i, dummy.matrix);
          upperCrowns.setMatrixAt(i, dummy.matrix);
        } else {
          voxelCrowns.setMatrixAt(i, dummy.matrix);
        }
      }
      treeTrunks.instanceMatrix.needsUpdate = true;
      if (isRealistic) {
        realCrowns.instanceMatrix.needsUpdate = true;
        upperCrowns.instanceMatrix.needsUpdate = true;
      } else {
        voxelCrowns.instanceMatrix.needsUpdate = true;
      }

      // Advance GLSL shader uniforms
      const pxRatio = renderer.getPixelRatio();
      flameShaderMat.uniforms.uTime.value = tSec;
      flameShaderMat.uniforms.uPixelRatio.value = pxRatio;
      flameShaderMat.uniforms.uWindLean.value = wdx * windPush * 0.85;
      smokeShaderMat.uniforms.uTime.value = tSec;
      smokeShaderMat.uniforms.uPixelRatio.value = pxRatio;
      smokeShaderMat.uniforms.uSunCol.value.copy(skyMat.uniforms.sunColor.value);
      waterMat.uniforms.uTime.value = tSec;
      waterMat.uniforms.uSkyColor.value.copy(skyMat.uniforms.horizonColor.value);
      waterMat.uniforms.uFireGlow.value = Math.min(1, activeBurningCoords.length / 30);

      // Animated flying firebrands tracing ballistic spotting curves
      if (activeSpotCurves.length > 0) {
        const count = Math.min(48, activeSpotCurves.length);
        for (let i = 0; i < count; i++) {
          const sc = activeSpotCurves[i];
          const u = (tSec * 0.42 + i * 0.27) % 1.0;
          const inv = 1 - u;
          spotBrandsPos[i * 3] = inv * inv * sc.p0.x + 2 * inv * u * sc.p1.x + u * u * sc.p2.x;
          spotBrandsPos[i * 3 + 1] = inv * inv * sc.p0.y + 2 * inv * u * sc.p1.y + u * u * sc.p2.y;
          spotBrandsPos[i * 3 + 2] = inv * inv * sc.p0.z + 2 * inv * u * sc.p1.z + u * u * sc.p2.z;
        }
        spotBrandsGeo.setDrawRange(0, count);
        spotBrandsGeo.attributes.position.needsUpdate = true;
      } else {
        spotBrandsGeo.setDrawRange(0, 0);
      }

      // Shimmering helicopter aerial retardant / ground water drop cascade
      if (activeDropOrigins.length > 0) {
        let dIdx = 0;
        const perUnit = Math.max(4, Math.floor(MAX_DROP_PARTICLES / activeDropOrigins.length));
        for (const orig of activeDropOrigins) {
          for (let k = 0; k < perUnit && dIdx < MAX_DROP_PARTICLES; k++) {
            const life = (tSec * 1.4 + hash01(dIdx * 17 + 9)) % 1.0;
            const spread = (hash01(dIdx * 31 + 3) - 0.5) * (orig.isAerial ? 2.4 : 1.1);
            const spreadZ = (hash01(dIdx * 47 + 7) - 0.5) * (orig.isAerial ? 2.4 : 1.1);
            dropPos[dIdx * 3] = orig.x + spread + wdx * life * (orig.isAerial ? 1.8 : 0.6);
            dropPos[dIdx * 3 + 1] = orig.y - (orig.isAerial ? life * 4.2 : -Math.sin(life * Math.PI) * 1.2);
            dropPos[dIdx * 3 + 2] = orig.z + spreadZ + wdz * life * (orig.isAerial ? 1.8 : 0.6);
            dIdx++;
          }
        }
        dropGeo.setDrawRange(0, dIdx);
        dropGeo.attributes.position.needsUpdate = true;
      } else {
        dropGeo.setDrawRange(0, 0);
      }

      // Secondary beacon pulse
      if (secondaryRing.visible) {
        const p = 0.85 + Math.sin(tSec * 4.5) * 0.25;
        secondaryRing.scale.set(p, p, 1);
      }

      // Flicker fire point light
      if (fireLightA.intensity > 0) {
        fireLightA.intensity *= 0.94 + Math.sin(tSec * 11) * 0.06;
      }

      // Rain streaks when precipitation > 0
      rainMesh.visible = rainMm > 0;
      if (rainMm > 0) {
        const rCount = Math.min(MAX_RAIN, Math.round(60 + rainMm * 14));
        const rainTilt = Math.min(0.55, liveSpeed * 0.02);
        for (let i = 0; i < rCount; i++) {
          const rx = (hash01(i * 41) - 0.5) * WORLD_SIZE;
          const rz = (hash01(i * 59) - 0.5) * WORLD_SIZE;
          const fall = ((tSec * 28 + hash01(i * 73) * 32) % 32);
          dummy.position.set(rx + wdx * fall * 0.3, 30 - fall, rz + wdz * fall * 0.3);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(wdz * rainTilt, 0, -wdx * rainTilt);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
        }
        rainMesh.count = rCount;
        rainMesh.instanceMatrix.needsUpdate = true;
      }

      // 3D Fluid-Advected Wind Streamline Ribbons (deflect around terrain ridges & swirl in vortices!)
      streamlineLines.visible = showS;
      if (showS) {
        const arr = streamGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < STREAMLINE_COUNT; i++) {
          let gx = streamHeads[i * 3];
          let gy = streamHeads[i * 3 + 1];
          const alt = streamHeads[i * 3 + 2];
          let ux = wdx * (4.0 + liveSpeed * 0.5);
          let uy = wdz * (4.0 + liveSpeed * 0.5);
          if (fluidOn) {
            const fs = sampleFluidVelocity(fluidState, gx, gy);
            ux = fs.u;
            uy = fs.v;
          }
          gx += ux * dtSec * 2.2;
          gy += uy * dtSec * 2.2;
          if (gx < 1 || gx > GRID_WIDTH - 2 || gy < 1 || gy > GRID_HEIGHT - 2) {
            gx = hash01(i * 19 + Math.floor(tSec * 3) * 13) * (GRID_WIDTH - 2) + 1;
            gy = hash01(i * 41 + Math.floor(tSec * 3) * 7) * (GRID_HEIGHT - 2) + 1;
          }
          streamHeads[i * 3] = gx;
          streamHeads[i * 3 + 1] = gy;
          const x1 = gx - HALF + 0.5;
          const z1 = gy - HALF + 0.5;
          const len = Math.max(0.15, Math.hypot(ux, uy));
          const tailLen = Math.min(6.5, 1.8 + len * 0.35);
          const wave = Math.sin(tSec * 2.2 + i) * 0.35;
          arr.setXYZ(i * 2, x1, alt + wave, z1);
          arr.setXYZ(i * 2 + 1, x1 + (ux / len) * tailLen, alt + wave + 0.12, z1 + (uy / len) * tailLen);
        }
        arr.needsUpdate = true;
      }

      // Fire / Smoke / Ember plumes (advected by live Navier-Stokes velocity + curl!)
      const activeLen = activeBurningCoords.length;
      let activeFlames = 0;
      if (!showP || activeLen === 0) {
        flamePtGeo.setDrawRange(0, 0);
        smokePtGeo.setDrawRange(0, 0);
        emberPtGeo.setDrawRange(0, 0);
        vFlameMesh.count = 0;
        vSmokeMesh.count = 0;
      } else if (isRealistic) {
        const fStride = Math.max(1, Math.ceil(activeLen / MAX_FLAMES));
        let fIdx = 0;
        for (let i = 0; i < activeLen && fIdx < MAX_FLAMES; i += fStride) {
          const b = activeBurningCoords[i];
          const crownBoost = b.crown >= 3 ? 1.0 : b.crown === 2 ? 0.55 : 0.0;
          const heatNorm = Math.min(1.0, b.inten / 2800);
          const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
          const leanX = fv ? fv.u * 0.12 : wdx * windPush * 0.28;
          const leanZ = fv ? fv.v * 0.12 : wdz * windPush * 0.28;
          flamePos[fIdx * 3] = b.x + leanX;
          flamePos[fIdx * 3 + 1] = b.y + 0.85 + heatNorm * 0.9 + crownBoost * 0.95;
          flamePos[fIdx * 3 + 2] = b.z + leanZ;
          flameSize[fIdx] = 2.6 + heatNorm * 2.4 + crownBoost * 1.4;
          flameHeat[fIdx] = Math.max(0.22, heatNorm);
          flamePhase[fIdx] = hash01(i * 19 + 11);
          flameCrown[fIdx] = crownBoost;
          fIdx++;
        }
        activeFlames = fIdx;
        flamePtGeo.setDrawRange(0, fIdx);
        flamePtGeo.attributes.position.needsUpdate = true;
        flamePtGeo.attributes.aSize.needsUpdate = true;
        flamePtGeo.attributes.aHeat.needsUpdate = true;
        flamePtGeo.attributes.aPhase.needsUpdate = true;
        flamePtGeo.attributes.aCrown.needsUpdate = true;

        const plumeRiseScale = Math.max(1.0, Math.min(2.1, ((snap.summary.plumeTopM ?? 1400) / 1800) + 0.35));
        const sLimit = isSoftwareGl ? 100 : MAX_SMOKE;
        for (let i = 0; i < sLimit; i++) {
          const b = activeBurningCoords[(i * 7) % activeLen];
          const life = (tSec * 0.26 + hash01(i * 19 + 3)) % 1.0;
          const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
          const swirlX = fv ? Math.cos(tSec * 1.4 + i) * Math.min(2.5, Math.abs(fv.curl) * 0.16) : Math.sin(tSec * 0.8 + i) * (0.4 + life * 1.2);
          const swirlZ = fv ? Math.sin(tSec * 1.4 + i) * Math.min(2.5, Math.abs(fv.curl) * 0.16) : Math.cos(tSec * 0.65 + i) * (0.4 + life * 1.2);
          const driftX = fv ? fv.u * life * 2.15 : wdx * Math.pow(life, 1.15) * 16.5 * windPush;
          const driftZ = fv ? fv.v * life * 2.15 : wdz * Math.pow(life, 1.15) * 16.5 * windPush;
          const rise = life * 13.5 * plumeRiseScale + 1.5;
          smokePos[i * 3] = b.x + driftX + swirlX;
          smokePos[i * 3 + 1] = b.y + rise;
          smokePos[i * 3 + 2] = b.z + driftZ + swirlZ;
          smokeSize[i] = (3.2 + (b.crown >= 2 ? 1.8 : 0.6)) * (0.75 + fParams.smokeDensityScale * 0.32);
          smokeLife[i] = life;
          smokeSeed[i] = hash01(i * 43 + 7);
        }
        smokePtGeo.setDrawRange(0, sLimit);
        smokePtGeo.attributes.position.needsUpdate = true;
        smokePtGeo.attributes.aSize.needsUpdate = true;
        smokePtGeo.attributes.aLife.needsUpdate = true;
        smokePtGeo.attributes.aSeed.needsUpdate = true;

        const eLimit = isSoftwareGl ? 70 : MAX_EMBERS;
        for (let i = 0; i < eLimit; i++) {
          const b = activeBurningCoords[(i * 11) % activeLen];
          const life = (tSec * 0.85 + hash01(i * 29 + 5)) % 1.0;
          const fv = fluidOn ? sampleFluidVelocity(fluidState, b.x + HALF - 0.5, b.z + HALF - 0.5) : null;
          const driftX = fv ? fv.u * life * 2.3 : wdx * life * 18.5 * windPush;
          const driftZ = fv ? fv.v * life * 2.3 : wdz * life * 18.5 * windPush;
          emberPos[i * 3] = b.x + driftX;
          emberPos[i * 3 + 1] = b.y + 1.0 + Math.sin(life * Math.PI) * (6.5 + (b.crown >= 2 ? 3.5 : 0));
          emberPos[i * 3 + 2] = b.z + driftZ;
        }
        emberPtGeo.setDrawRange(0, eLimit);
        emberPtGeo.attributes.position.needsUpdate = true;
      } else {
        // Voxel cube plumes
        const fStride = Math.max(1, Math.ceil(activeLen / MAX_FLAMES));
        let fIdx = 0;
        for (let i = 0; i < activeLen && fIdx < MAX_FLAMES; i += fStride) {
          const b = activeBurningCoords[i];
          const flicker = 0.7 + 0.55 * Math.abs(Math.sin(tSec * 7.5 + i * 1.7));
          dummy.position.set(b.x + wdx * windPush * 0.18, b.y, b.z + wdz * windPush * 0.18);
          dummy.scale.set(0.85, Math.min(2.6, (0.55 + b.inten / 1600) * flicker), 0.85);
          dummy.rotation.set(0, (i * 0.9) % Math.PI, 0);
          dummy.updateMatrix();
          vFlameMesh.setMatrixAt(fIdx, dummy.matrix);
          _color.setHex(flicker > 1.08 ? 0xfde047 : flicker > 0.9 ? 0xf97316 : 0xdc2626);
          vFlameMesh.setColorAt(fIdx, _color);
          fIdx++;
        }
        activeFlames = fIdx;
        vFlameMesh.count = fIdx;
        vFlameMesh.instanceMatrix.needsUpdate = true;
        if (vFlameMesh.instanceColor) vFlameMesh.instanceColor.needsUpdate = true;

        const sLimit = isSoftwareGl ? 80 : MAX_SMOKE;
        for (let i = 0; i < sLimit; i++) {
          const b = activeBurningCoords[(i * 7) % activeLen];
          const life = (tSec * 0.4 + hash01(i * 19 + 3)) % 1.0;
          const sz = 0.42 + life * 1.4;
          dummy.position.set(b.x + wdx * life * 9 * windPush, b.y + life * 10 + 1, b.z + wdz * life * 9 * windPush);
          dummy.scale.set(sz, sz * 0.85, sz);
          dummy.rotation.set(life, life * 1.2, 0);
          dummy.updateMatrix();
          vSmokeMesh.setMatrixAt(i, dummy.matrix);
          const sh = 0.18 + life * 0.28;
          _color.setRGB(sh, sh * 0.98, sh * 0.94);
          vSmokeMesh.setColorAt(i, _color);
        }
        vSmokeMesh.count = sLimit;
        vSmokeMesh.instanceMatrix.needsUpdate = true;
        if (vSmokeMesh.instanceColor) vSmokeMesh.instanceColor.needsUpdate = true;
      }

      renderer.render(scene, camera);

      frames++;
      if (now - lastPerf >= 700) {
        setPerfStats({
          fps: Math.round((frames * 1000) / Math.max(1, now - lastPerf)),
          drawCalls: renderer.info.render.calls,
          trees: tCount,
          flames: activeFlames,
          maxU: Math.round(fluidState.maxSpeed * 10) / 10,
          div: Math.round(fluidState.meanDivergence * 1000) / 1000,
        });
        frames = 0;
        lastPerf = now;
      }

      frameId = isSoftwareGl
        ? window.setTimeout(() => tickLoop(performance.now()), 90)
        : requestAnimationFrame(tickLoop);
    };

    apiRef.current = {
      syncScene,
      resetFluid: () => {
        resetFluidSolver(fluidState);
        fluidTex.needsUpdate = true;
      },
      applyRenderStyle: (s) => {
        applyQuality(s);
        syncScene();
      },
      setCameraView: (preset) => {
        if (preset === "iso") {
          camera.position.set(44, 34, 58);
          controls.target.set(0, 2.5, 0);
        } else if (preset === "top") {
          camera.position.set(0, 86, 4);
          controls.target.set(0, 2, 0);
        } else if (preset === "low") {
          camera.position.set(34, 12, 36);
          controls.target.set(0, 4, 0);
        } else if (preset === "secondary" && propsRef.current.secondaryIgnition) {
          const s = propsRef.current.secondaryIgnition;
          const wx = gridToWorldX(s.col);
          const wz = gridToWorldZ(s.row);
          const wy = getTopY(s.row, s.col);
          controls.target.set(wx, wy, wz);
          camera.position.set(wx + 16, wy + 12, wz + 18);
        } else {
          const snap = propsRef.current.snapshot;
          let sumR = 0, sumC = 0, cnt = 0;
          for (let i = 0; i < snap.fireStates.length; i++) {
            if (snap.fireStates[i] === 2 || snap.fireStates[i] === 1) {
              sumR += Math.floor(i / GRID_WIDTH);
              sumC += i % GRID_WIDTH;
              cnt++;
            }
          }
          const tr = cnt > 0 ? sumR / cnt : 28;
          const tc = cnt > 0 ? sumC / cnt : 34;
          const wx = gridToWorldX(tc);
          const wz = gridToWorldZ(tr);
          const wy = getTopY(tr, tc);
          controls.target.set(wx, wy, wz);
          camera.position.set(wx + 18, wy + 14, wz + 20);
        }
        controls.update();
      },
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0, downY = 0;
    const onDown = (e: PointerEvent) => { downX = e.clientX; downY = e.clientY; };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (propsRef.current.renderStyle === "realistic") {
        const hits = raycaster.intersectObject(realTerrainMesh, false);
        if (hits.length > 0) {
          const p = hits[0].point;
          const col = Math.max(0, Math.min(63, Math.round(p.x + HALF - 0.5)));
          const row = Math.max(0, Math.min(63, Math.round(p.z + HALF - 0.5)));
          const coord = { row, col };
          propsRef.current.onSelectCell(coord);
          if (propsRef.current.interactionMode !== "inspect" && propsRef.current.onInteractCell) {
            propsRef.current.onInteractCell(coord, propsRef.current.interactionMode);
          }
        }
      } else {
        const hits = raycaster.intersectObject(voxelTerrain, false);
        if (hits.length > 0 && hits[0].instanceId !== undefined) {
          const idx = hits[0].instanceId;
          const coord = { row: Math.floor(idx / GRID_WIDTH), col: idx % GRID_WIDTH };
          propsRef.current.onSelectCell(coord);
          if (propsRef.current.interactionMode !== "inspect" && propsRef.current.onInteractCell) {
            propsRef.current.onInteractCell(coord, propsRef.current.interactionMode);
          }
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const onLost = (e: Event) => { e.preventDefault(); setContextLost(true); };
    const onRestored = () => { setContextLost(false); syncScene(); };
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      applyQuality(propsRef.current.renderStyle);
    });
    ro.observe(container);

    syncScene();
    frameId = isSoftwareGl
      ? window.setTimeout(() => tickLoop(performance.now()), 60)
      : requestAnimationFrame(tickLoop);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
      voxelTex.dispose();
      bumpTex.dispose();
      smokeCloudTex.dispose();
      flameGlowTex.dispose();
      skyMat.dispose();
      realGeo.dispose();
      realMat.dispose();
      colGeo.dispose();
      colMat.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      coneCrownGeo.dispose();
      upperConeGeo.dispose();
      voxelCrownGeo.dispose();
      waterTileGeo.dispose();
      waterMat.dispose();
      fluidTex.dispose();
      fluidSheetGeo.dispose();
      for (const sm of fluidSheetMats) sm.dispose();
      flamePtGeo.dispose();
      flameShaderMat.dispose();
      smokePtGeo.dispose();
      smokeShaderMat.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      spotBrandsGeo.dispose();
      spotBrandsMat.dispose();
      while (spottingArcsGroup.children.length > 0) {
        const ch = spottingArcsGroup.children[0] as THREE.Line;
        ch.geometry?.dispose();
        (ch.material as THREE.Material | undefined)?.dispose();
        spottingArcsGroup.remove(ch);
      }
      emberPtGeo.dispose();
      emberPtMat.dispose();
      vFlameGeo.dispose();
      vSmokeGeo.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.syncScene();
  }, [
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    selectedCell,
    dark,
    timeOfDay,
    timeOfDayOverride,
    exaggeration,
    showTrees,
    showParticles,
    showStreamlines,
    showContours,
    showRoutes,
    showUnits,
    secondaryIgnition,
    previousWindFromDeg,
    activeFronts,
    windOverride,
    cinematicMode,
  ]);

  useEffect(() => {
    apiRef.current?.applyRenderStyle(renderStyle);
  }, [renderStyle]);

  const liveFrom = windOverride?.windFromDeg ?? snapshot.summary.windFromDeg;
  const liveSpeed = windOverride?.windSpeedMps ?? snapshot.summary.windSpeedMps;

  return (
    <div className={`relative w-full h-full ${heightClass} border border-[var(--rule)] overflow-hidden bg-[var(--bg-terrain)]`}>
      <div ref={mountRef} data-testid="fireline-terrain-3d" className={`w-full h-full ${heightClass}`} />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink)] text-sm">
          WebGL context lost. Switch to 2D map or restore hardware acceleration.
        </div>
      )}

      {/* Subtle cinematic vignette when in clean cinema mode */}
      {cinematicMode && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,0.48) 100%)",
          }}
        />
      )}

      {/* Top HUD Telemetry Strip (hidden in clean cinema mode) */}
      {!cleanHud && (
        <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          <div className="px-2.5 py-1 bg-black/65 backdrop-blur-sm border border-white/15 text-[10px] font-mono tnum text-white flex flex-wrap items-center gap-x-2.5">
            <span className="text-orange-400 font-semibold uppercase">{renderStyle} 3D</span>
            <span>T+{snapshot.simulatedMinutes}m</span>
            <span>{liveSpeed.toFixed(1)}m/s @{Math.round(liveFrom)}°</span>
            {snapshot.summary.maxFlameLengthM !== undefined && snapshot.summary.maxFlameLengthM > 0 && (
              <span className="text-amber-300">FL {snapshot.summary.maxFlameLengthM.toFixed(1)}m</span>
            )}
            {(snapshot.summary.crownCells ?? 0) > 0 && (
              <span className="text-red-400">CRN {snapshot.summary.crownCells}</span>
            )}
            {(snapshot.summary.spotFireCount ?? 0) > 0 && (
              <span className="text-yellow-300">SPOT {snapshot.summary.spotFireCount}</span>
            )}
            {(snapshot.summary.plumeTopM ?? 0) > 0 && (
              <span className="text-white/75">PLM {snapshot.summary.plumeTopM}m</span>
            )}
            {previousWindFromDeg !== null && (
              <span className="text-emerald-300">REV from {Math.round(previousWindFromDeg)}°</span>
            )}
            {(windOverride?.precipitationMmPerHr ?? 0) > 0 && (
              <span className="text-sky-300">RAIN {windOverride?.precipitationMmPerHr}mm/h</span>
            )}
          </div>
          <div className="px-2.5 py-1 bg-black/65 backdrop-blur-sm border border-white/15 text-[10px] font-mono tnum text-white/80 flex items-center gap-2">
            <span>{perfStats.fps} FPS</span>
            <span>{perfStats.drawCalls} dc</span>
            <span>{perfStats.trees} trees</span>
            <span className="text-orange-400">{perfStats.flames} flames</span>
            {enableFluid && (
              <span className="text-cyan-300" title="Navier-Stokes fluid speed & divergence">
                CFD {perfStats.maxU}u · ∇{perfStats.div}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Camera & Time-of-Day Strip */}
      {!cleanHud && (
        <div className="absolute top-11 left-2.5 flex flex-wrap items-center gap-1">
        {(
          [
            ["iso", "ISO"],
            ["top", "TOP"],
            ["low", "LOW"],
            ["fire", "FIRE"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => apiRef.current?.setCameraView(id)}
            className="px-2 py-0.5 text-[10px] font-mono border border-white/20 bg-black/55 backdrop-blur-sm hover:bg-orange-500 hover:border-orange-500 text-white cursor-pointer"
          >
            {label}
          </button>
        ))}
        {secondaryIgnition && (
          <button
            type="button"
            onClick={() => apiRef.current?.setCameraView("secondary")}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border border-orange-400 bg-orange-500/25 hover:bg-orange-500 text-white cursor-pointer"
          >
            <Crosshair className="w-2.5 h-2.5" />
            2ND IGN
          </button>
        )}
        <button
          type="button"
          onClick={() => setAutoOrbit((o) => !o)}
          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
            autoOrbit
              ? "border-orange-400 bg-orange-500 text-white font-semibold"
              : "border-white/20 bg-black/55 text-white hover:bg-white/20"
          }`}
          title="Cinematic auto-orbit camera"
        >
          <Film className="w-2.5 h-2.5" />
          Orbit
        </button>
      </div>
      )}

      {/* Bottom Controls Dock */}
      {!cleanHud && (
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[97%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 border border-b-0 border-white/20 bg-black/75 text-[10px] font-mono text-white/80 hover:text-white cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? "Hide Studio Dock" : "Studio Dock"}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 px-3 py-1.5 border border-white/20 bg-black/75 backdrop-blur-md text-[10px] text-white">
            {/* Render Style Switcher */}
            <div className="inline-flex border border-white/25">
              {(
                [
                  ["realistic", "Realistic"],
                  ["voxel", "Voxel"],
                  ["retro", "16-Bit"],
                ] as Array<[RenderStylePreset, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRenderStyle(id)}
                  className={`px-2 py-0.5 font-mono cursor-pointer ${
                    renderStyle === id ? "bg-orange-500 text-white font-semibold" : "text-white/70 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Time of Day */}
            <div className="inline-flex border border-white/25">
              <button
                type="button"
                onClick={() => setTimeOfDay("day")}
                title="Daylight"
                className={`p-1 cursor-pointer ${timeOfDay === "day" ? "bg-white text-black" : "text-white/70"}`}
              >
                <Sun className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay("golden")}
                title="Golden Hour"
                className={`p-1 cursor-pointer ${timeOfDay === "golden" ? "bg-amber-400 text-black" : "text-white/70"}`}
              >
                <Sunrise className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setTimeOfDay("night")}
                title="Night Thermal"
                className={`p-1 cursor-pointer ${timeOfDay === "night" ? "bg-indigo-400 text-black" : "text-white/70"}`}
              >
                <Moon className="w-3 h-3" />
              </button>
            </div>

            <label className="flex items-center gap-1 whitespace-nowrap">
              <span className="font-mono text-white/70">Z×{exaggeration.toFixed(1)}</span>
              <input
                type="range"
                min={0.6}
                max={3.0}
                step={0.2}
                value={exaggeration}
                onChange={(e) => setExaggeration(Number(e.target.value))}
                className="w-14"
              />
            </label>

            <ToggleSwitch size="sm" tone="sage" checked={showTrees} onChange={setShowTrees} label="Forest" />
            <ToggleSwitch size="sm" tone="fire" checked={showParticles} onChange={setShowParticles} label="Plume" />
            <ToggleSwitch size="sm" tone="fire" checked={enableFluid} onChange={setEnableFluid} label="Fluid" />
            <ToggleSwitch size="sm" tone="sage" checked={showFluidSheets} onChange={setShowFluidSheets} label="Sheets" />
            <ToggleSwitch size="sm" tone="ink" checked={showStreamlines} onChange={setShowStreamlines} label="Wind" />
            <ToggleSwitch size="sm" tone="sage" checked={showContours} onChange={setShowContours} label="Contours" />
            <ToggleSwitch size="sm" tone="ink" checked={showUnits} onChange={setShowUnits} label="Units" />
            <ToggleSwitch size="sm" tone="sage" checked={showRoutes} onChange={setShowRoutes} label="Routes" />
            <label className="flex items-center gap-1 whitespace-nowrap" title="Vorticity Confinement (curl strength)">
              <span className="font-mono text-cyan-300">CURL {Math.round(fluidVorticity)}</span>
              <input
                type="range"
                min={0}
                max={45}
                step={1}
                value={fluidVorticity}
                onChange={(e) => setFluidVorticity(Number(e.target.value))}
                className="w-12"
              />
            </label>

            <button
              type="button"
              onClick={() => apiRef.current?.setCameraView("fire")}
              className="inline-flex items-center gap-1 px-2 py-0.5 border border-orange-400 text-orange-300 hover:bg-orange-500 hover:text-white font-mono cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5" />
              Focus
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.setCameraView("iso")}
              className="inline-flex items-center gap-1 px-2 py-0.5 border border-white/25 text-white/80 hover:text-white font-mono cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Reset
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
