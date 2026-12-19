import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import {
  DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  TickSnapshot,
  UnitState,
} from "../core/contracts";
import { cellIndex } from "../core/rng";
import type { BaseLayerType } from "./FirelineMap2D";
import { ToggleSwitch } from "./ToggleSwitch";

interface FirelineTerrain3DProps {
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  riskLayer: number[];
  baseLayer: BaseLayerType;
  selectedCell: GridCoord | null;
  onSelectCell: (coord: GridCoord) => void;
  dark: boolean;
}

const WORLD_SIZE = 64;
const HALF = WORLD_SIZE / 2;

const _color = new THREE.Color();
const _roadColor = new THREE.Color(0xc8cdc2);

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

function unitColorHex(state: UnitState): number {
  switch (state) {
    case UnitState.SUPPRESSING:
      return 0xea580c;
    case UnitState.COOLDOWN:
      return 0x656d64;
    case UnitState.UNAVAILABLE:
      return 0x3a4038;
    default:
      return 0xf4f4f0;
  }
}

function buildUnitMarkerGroup(isAerial: boolean): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x161916, roughness: 0.85, metalness: 0.25 });
  const base = new THREE.Mesh(
    isAerial ? new THREE.CylinderGeometry(0.65, 0.75, 0.18, 12) : new THREE.BoxGeometry(0.95, 0.28, 1.25),
    baseMat,
  );
  base.position.y = isAerial ? 0.09 : 0.14;
  group.add(base);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.45, metalness: 0.25 });
  const hull = new THREE.Mesh(
    isAerial ? new THREE.CylinderGeometry(0.46, 0.6, 0.52, 10) : new THREE.BoxGeometry(0.76, 0.5, 1.05),
    hullMat,
  );
  hull.position.y = isAerial ? 0.48 : 0.52;
  hull.name = "unitHull";
  group.add(hull);

  const cabMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0a, roughness: 0.25, metalness: 0.65 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.46), cabMat);
  cab.position.set(0, isAerial ? 0.76 : 0.86, isAerial ? 0 : 0.16);
  group.add(cab);

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.3,
    metalness: 0.3,
    emissive: 0xea580c,
    emissiveIntensity: 0.45,
  });
  if (isAerial) {
    const bladeA = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.12), cabMat);
    bladeA.position.y = 0.96;
    const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.9), cabMat);
    bladeB.position.y = 0.96;
    group.add(bladeA, bladeB);
  } else {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), cabMat);
    mast.position.set(0, 1.32, -0.18);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), accentMat);
    beacon.position.set(0, 1.82, -0.18);
    group.add(mast, beacon);
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  return group;
}

function buildAssetLandmarkGroup(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x2a2f2a, roughness: 0.82, metalness: 0.15 });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f0,
    roughness: 0.4,
    metalness: 0.2,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.9), baseMat);
  plinth.position.y = 0.175;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.4, 8), baseMat);
  tower.position.y = 1.05;
  const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), topMat);
  cap.position.y = 1.98;
  g.add(plinth, tower, cap);
  return g;
}

export function FirelineTerrain3D({
  dataset,
  snapshot,
  riskLayer,
  baseLayer,
  selectedCell,
  onSelectCell,
  dark,
}: FirelineTerrain3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [exaggeration, setExaggeration] = useState(1.6);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showUnits, setShowUnits] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    selectedCell,
    onSelectCell,
    dark,
    exaggeration,
    showRoutes,
    showUnits,
    showWind,
  });
  propsRef.current = {
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    selectedCell,
    onSelectCell,
    dark,
    exaggeration,
    showRoutes,
    showUnits,
    showWind,
  };

  const apiRef = useRef<{
    syncScene: () => void;
    resetCamera: () => void;
    focusFire: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = propsRef.current.dark ? 0x080908 : 0xe4e8e1;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.0044);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 420);
    camera.position.set(44, 44, 66);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 12;
    controls.maxDistance = 145;
    controls.target.set(0, 1, 6);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xeef1ec, 0x1d201c, 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.45);
    keyLight.position.set(48, 62, 30);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -45;
      keyLight.shadow.camera.right = 45;
      keyLight.shadow.camera.top = 45;
      keyLight.shadow.camera.bottom = -45;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa3b39f, 0.45);
    rimLight.position.set(-40, 22, -40);
    scene.add(rimLight);

    const datumGeo = new THREE.PlaneGeometry(360, 360);
    datumGeo.rotateX(-Math.PI / 2);
    const datumMat = new THREE.MeshStandardMaterial({
      color: propsRef.current.dark ? 0x0c0e0c : 0xd5dad0,
      roughness: 0.96,
      metalness: 0.02,
    });
    const datumMesh = new THREE.Mesh(datumGeo, datumMat);
    datumMesh.position.y = -0.6;
    scene.add(datumMesh);

    const terrainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, GRID_WIDTH - 1, GRID_HEIGHT - 1);
    terrainGeo.rotateX(-Math.PI / 2);
    const colorAttr = new THREE.BufferAttribute(new Float32Array(GRID_WIDTH * GRID_HEIGHT * 3), 3);
    terrainGeo.setAttribute("color", colorAttr);

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = !isSoftwareGl;
    scene.add(terrainMesh);

    const blockBorderMat = new THREE.LineBasicMaterial({ color: 0x5c665b, transparent: true, opacity: 0.65 });
    const borderPts = [
      new THREE.Vector3(-HALF, -0.5, -HALF),
      new THREE.Vector3(HALF, -0.5, -HALF),
      new THREE.Vector3(HALF, -0.5, HALF),
      new THREE.Vector3(-HALF, -0.5, HALF),
      new THREE.Vector3(-HALF, -0.5, -HALF),
    ];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(borderPts), blockBorderMat));

    const maxFlames = 800;
    const flameGeo = new THREE.ConeGeometry(0.42, 1.35, 6);
    flameGeo.translate(0, 0.67, 0);
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.35,
      roughness: 0.45,
      transparent: true,
      opacity: 0.92,
    });
    const flameInstances = new THREE.InstancedMesh(flameGeo, flameMat, maxFlames);
    flameInstances.frustumCulled = false;
    scene.add(flameInstances);

    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, depthWrite: false }),
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.visible = false;
    scene.add(selRing);

    const unitsGroup = new THREE.Group();
    const assetsGroup = new THREE.Group();
    const routesGroup = new THREE.Group();
    const windGroup = new THREE.Group();
    scene.add(unitsGroup, assetsGroup, routesGroup, windGroup);

    const unitMarkerMap = new Map<string, THREE.Group>();

    const getElevationY = (r: number, c: number) => {
      const ds = propsRef.current.dataset;
      const minE = 1180;
      const elev = ds.elevation[cellIndex(r, c)];
      return ((elev - minE) / 100) * (0.9 + propsRef.current.exaggeration * 0.75);
    };

    const gridToWorldX = (col: number) => (col / (GRID_WIDTH - 1)) * WORLD_SIZE - HALF;
    const gridToWorldZ = (row: number) => (row / (GRID_HEIGHT - 1)) * WORLD_SIZE - HALF;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const syncScene = () => {
      const { dataset: ds, snapshot: snap, riskLayer: risk, baseLayer: layer, selectedCell: sel, dark: isDark } =
        propsRef.current;

      const bg = isDark ? 0x080908 : 0xe4e8e1;
      scene.background = new THREE.Color(bg);
      scene.fog = new THREE.FogExp2(bg, 0.0044);
      datumMat.color.setHex(isDark ? 0x0c0e0c : 0xd5dad0);

      const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
      const colAttr = terrainGeo.attributes.color as THREE.BufferAttribute;
      const minE = Math.min(...ds.elevation);
      const maxE = Math.max(...ds.elevation);
      const eSpan = Math.max(1, maxE - minE);

      let flameCount = 0;
      const dummy = new THREE.Object3D();

      for (let r = 0; r < GRID_HEIGHT; r++) {
        for (let c = 0; c < GRID_WIDTH; c++) {
          const idx = cellIndex(r, c);
          const y = getElevationY(r, c);
          posAttr.setY(idx, y);

          if (layer === "vegetation") {
            const v = ds.vegetation[idx];
            const shade = v === 4 ? 0.24 : v === 3 ? 0.34 : v === 2 ? 0.44 : 0.56;
            _color.setRGB(shade * 0.92, shade * 1.0, shade * 0.88);
          } else if (layer === "elevation") {
            const t = (ds.elevation[idx] - minE) / eSpan;
            const s = 0.2 + t * 0.58;
            _color.setRGB(s * 0.94, s, s * 0.9);
          } else if (layer === "slope") {
            const t = Math.min(1, ds.slopeDeg[idx] / 42);
            const s = 0.22 + t * 0.58;
            _color.setRGB(s, s, s * 0.96);
          } else if (layer === "moisture") {
            const t = Math.min(1, ds.fuelMoisture[idx]);
            _color.setRGB(0.54 * (1 - t) + 0.3 * t, 0.46 * (1 - t) + 0.42 * t, 0.38 * (1 - t) + 0.32 * t);
          } else if (layer === "risk") {
            const v = risk[idx] ?? 0;
            if (v < 0.55) {
              const s = 0.18 + (v / 0.55) * 0.28;
              _color.setRGB(s, s * 1.04, s * 0.96);
            } else {
              const t = (v - 0.55) / 0.45;
              _color.setRGB(0.44 + t * 0.48, 0.46 - t * 0.12, 0.42 - t * 0.37);
            }
          } else {
            const eta = snap.arrivalTimeMin[idx];
            if (eta === null) _color.setHex(isDark ? 0x1a1e1a : 0xcbd0c6);
            else {
              const t = Math.min(1, Math.max(0, eta - snap.simulatedMinutes) / 180);
              _color.setRGB(0.92 * (1 - t) + 0.32 * t, 0.34 * (1 - t) + 0.38 * t, 0.05 * (1 - t) + 0.32 * t);
            }
          }

          if (ds.waterSources[idx] === 1) _color.setHex(isDark ? 0x26322d : 0x62736b);
          else if (ds.roads[idx] === 1) _color.lerp(_roadColor, 0.45);

          if (snap.suppressionEffect[idx] > 8) {
            const eff = Math.min(1, snap.suppressionEffect[idx] / 100);
            _color.lerp(new THREE.Color(isDark ? 0xdde6da : 0x3b4d3a), eff * 0.65);
          }

          const fs = snap.fireStates[idx];
          if (fs === 3) {
            _color.setHex(0x161716);
          } else if (fs === 2) {
            _color.setHex(0xea580c);
            if (flameCount < maxFlames) {
              const intensityNorm = Math.min(1.6, 0.45 + snap.intensities[idx] / 1800);
              dummy.position.set(gridToWorldX(c), y + 0.05, gridToWorldZ(r));
              dummy.scale.set(0.85, intensityNorm, 0.85);
              dummy.rotation.y = (idx * 1.13) % (Math.PI * 2);
              dummy.updateMatrix();
              flameInstances.setMatrixAt(flameCount++, dummy.matrix);
            }
          } else if (fs === 1) {
            _color.setHex(0xfdba74);
          }

          colAttr.setXYZ(idx, _color.r, _color.g, _color.b);
        }
      }

      dummy.position.set(0, -100, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      flameInstances.count = flameCount;
      flameInstances.instanceMatrix.needsUpdate = true;

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      terrainGeo.computeVertexNormals();
      terrainGeo.computeBoundingSphere();

      while (assetsGroup.children.length > 0) assetsGroup.remove(assetsGroup.children[0]);
      for (const asset of ds.assets) {
        const marker = buildAssetLandmarkGroup();
        marker.position.set(gridToWorldX(asset.col), getElevationY(asset.row, asset.col), gridToWorldZ(asset.row));
        assetsGroup.add(marker);
      }

      unitsGroup.visible = propsRef.current.showUnits;
      routesGroup.visible = propsRef.current.showRoutes;
      while (routesGroup.children.length > 0) {
        const child = routesGroup.children[0] as THREE.Line;
        child.geometry?.dispose();
        routesGroup.remove(child);
      }

      const activeIds = new Set<string>();
      for (const u of snap.units) {
        activeIds.add(u.unitId);
        let group = unitMarkerMap.get(u.unitId);
        if (!group) {
          group = buildUnitMarkerGroup(u.movementProfile === "AERIAL");
          unitMarkerMap.set(u.unitId, group);
          unitsGroup.add(group);
        }
        const uy = getElevationY(u.position.row, u.position.col) + (u.movementProfile === "AERIAL" ? 3.2 : 0.05);
        group.position.set(gridToWorldX(u.position.col), uy, gridToWorldZ(u.position.row));
        const hull = group.getObjectByName("unitHull") as THREE.Mesh | undefined;
        if (hull && hull.material instanceof THREE.MeshStandardMaterial) {
          hull.material.color.setHex(unitColorHex(u.state));
        }

        if (u.route && u.route.length > 1) {
          const pts = u.route.slice(u.routeIndex).map(
            (pt) => new THREE.Vector3(gridToWorldX(pt.col), getElevationY(pt.row, pt.col) + 0.6, gridToWorldZ(pt.row)),
          );
          if (pts.length > 1) {
            const rGeo = new THREE.BufferGeometry().setFromPoints(pts);
            const rMat = new THREE.LineBasicMaterial({ color: isDark ? 0xf4f4f0 : 0x0a0b0a, transparent: true, opacity: 0.9 });
            routesGroup.add(new THREE.Line(rGeo, rMat));
          }
        }
      }
      for (const [uid, grp] of unitMarkerMap.entries()) {
        if (!activeIds.has(uid)) {
          unitsGroup.remove(grp);
          unitMarkerMap.delete(uid);
        }
      }

      windGroup.visible = propsRef.current.showWind;
      while (windGroup.children.length > 0) windGroup.remove(windGroup.children[0]);
      const toRad = ((snap.summary.windFromDeg + 180) * Math.PI) / 180;
      const windDir = new THREE.Vector3(Math.sin(toRad), 0, -Math.cos(toRad)).normalize();
      for (let r = 12; r < GRID_HEIGHT; r += 20) {
        for (let c = 12; c < GRID_WIDTH; c += 20) {
          const origin = new THREE.Vector3(gridToWorldX(c), getElevationY(r, c) + 6.5, gridToWorldZ(r));
          windGroup.add(new THREE.ArrowHelper(windDir, origin, 4.2, isDark ? 0x9aa399 : 0x3f453e, 0.9, 0.55));
        }
      }

      if (sel) {
        selRing.visible = true;
        selRing.position.set(gridToWorldX(sel.col), getElevationY(sel.row, sel.col) + 0.25, gridToWorldZ(sel.row));
      } else {
        selRing.visible = false;
      }

      requestRender();
    };

    apiRef.current = {
      syncScene,
      resetCamera: () => {
        camera.position.set(44, 44, 66);
        controls.target.set(0, 1, 6);
        controls.update();
        requestRender();
      },
      focusFire: () => {
        const snap = propsRef.current.snapshot;
        let sumR = 0;
        let sumC = 0;
        let cnt = 0;
        for (let i = 0; i < snap.fireStates.length; i++) {
          if (snap.fireStates[i] === 2 || snap.fireStates[i] === 1) {
            sumR += Math.floor(i / GRID_WIDTH);
            sumC += i % GRID_WIDTH;
            cnt++;
          }
        }
        const tr = cnt > 0 ? sumR / cnt : 34;
        const tc = cnt > 0 ? sumC / cnt : 36;
        const wx = gridToWorldX(tc);
        const wz = gridToWorldZ(tr);
        const wy = getElevationY(Math.round(tr), Math.round(tc));
        controls.target.set(wx, wy, wz);
        camera.position.set(wx + 20, wy + 18, wz + 22);
        controls.update();
        requestRender();
      },
    };

    controls.addEventListener("change", requestRender);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(terrainMesh, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const col = Math.max(0, Math.min(GRID_WIDTH - 1, Math.round(((pt.x + HALF) / WORLD_SIZE) * (GRID_WIDTH - 1))));
        const row = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.round(((pt.z + HALF) / WORLD_SIZE) * (GRID_HEIGHT - 1))));
        propsRef.current.onSelectCell({ row, col });
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      syncScene();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    syncScene();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      terrainGeo.dispose();
      terrainMat.dispose();
      datumGeo.dispose();
      datumMat.dispose();
      flameGeo.dispose();
      flameMat.dispose();
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.syncScene();
  }, [dataset, snapshot, riskLayer, baseLayer, selectedCell, dark, exaggeration, showRoutes, showUnits, showWind]);

  return (
    <div className="relative w-full h-full min-h-[480px] border border-[var(--rule)] overflow-hidden bg-[var(--bg-terrain)]">
      <div
        ref={mountRef}
        data-testid="fireline-terrain-3d"
        className="w-full h-full min-h-[480px]"
      />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink)] text-sm">
          WebGL context lost. Switch to 2D map or restore hardware acceleration.
        </div>
      )}

      <div className="absolute top-3 left-3 px-2.5 py-1 bg-[var(--bg-surface)] border border-[var(--rule-strong)] text-[11px] font-mono tnum text-[var(--ink)] pointer-events-none">
        64×64 Terrain · 100 m/cell · T+{snapshot.simulatedMinutes}m
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 border border-b-0 border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? "Hide 3D Controls" : "Show 3D Controls"}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2 border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-xs text-[var(--ink)]">
            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[var(--ink-muted)] font-mono tnum">Z ×{exaggeration.toFixed(1)}</span>
              <input
                type="range"
                min={0.6}
                max={3.0}
                step={0.2}
                value={exaggeration}
                onChange={(e) => setExaggeration(Number(e.target.value))}
                className="w-20"
              />
            </label>
            <ToggleSwitch size="sm" tone="ink" checked={showUnits} onChange={setShowUnits} label="Units" />
            <ToggleSwitch size="sm" tone="sage" checked={showRoutes} onChange={setShowRoutes} label="Routes" />
            <ToggleSwitch size="sm" tone="ink" checked={showWind} onChange={setShowWind} label="Wind" />
            <button
              type="button"
              onClick={() => apiRef.current?.focusFire()}
              className="px-2.5 py-1 border border-[var(--fire)] bg-[var(--fire-soft)] hover:bg-[var(--fire)] hover:text-white text-[var(--fire)] text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer"
            >
              Focus Fire
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.resetCamera()}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-terrain)] text-[var(--ink)] text-[11px] whitespace-nowrap transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset View
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
