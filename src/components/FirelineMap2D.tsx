import React, { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import {
  DatasetVersion,
  GRID_HEIGHT,
  GRID_WIDTH,
  GridCoord,
  TickSnapshot,
  UnitState,
} from "../core/contracts";
import type { AccessCorridor } from "../core/dispatch";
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

export type BaseLayerType =
  | "vegetation"
  | "elevation"
  | "slope"
  | "moisture"
  | "risk"
  | "arrival"
  | "dnbr";

export interface OverlayFlags {
  fireState: boolean;
  suppression: boolean;
  roads: boolean;
  water: boolean;
  assets: boolean;
  units: boolean;
  routes: boolean;
  wind: boolean;
  gridLines: boolean;
  corridors?: boolean;
}

interface FirelineMap2DProps {
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  riskLayer: number[];
  baseLayer: BaseLayerType;
  overlays: OverlayFlags;
  selectedCell: GridCoord | null;
  onSelectCell: (coord: GridCoord) => void;
  dark: boolean;
  corridors?: AccessCorridor[];
  dnbrGrid?: number[];
  maxWidthClass?: string;
  secondaryIgnition?: GridCoord | null;
  previousWindFromDeg?: number | null;
  interactionMode?: "inspect" | "ignite" | "retardant" | "water" | "fireline";
  onInteractCell?: (coord: GridCoord, mode: "inspect" | "ignite" | "retardant" | "water" | "fireline") => void;
  enableFluid?: boolean;
  fluidParams?: Partial<FluidParams> | null;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const tt = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * tt),
    Math.round(a[1] + (b[1] - a[1]) * tt),
    Math.round(a[2] + (b[2] - a[2]) * tt),
  ];
}

// Cartographic sage / green-gray palette per vegetation class (zero garish rainbow tones)
const VEG_SAGE_RGB: Record<number, [number, number, number]> = {
  0: [48, 56, 48], // water/non-burnable handled separately
  1: [164, 173, 152], // grass / dry meadow
  2: [122, 136, 114], // shrubland
  3: [82, 99, 78], // eucalyptus / plantation
  4: [56, 72, 54], // dense shola forest
  5: [148, 153, 144], // rock / barren
};

export function FirelineMap2D({
  dataset,
  snapshot,
  riskLayer,
  baseLayer,
  overlays,
  selectedCell,
  onSelectCell,
  dark,
  corridors,
  dnbrGrid,
  maxWidthClass = "max-w-[540px]",
  secondaryIgnition = null,
  previousWindFromDeg = null,
  interactionMode = "inspect",
  onInteractCell,
  enableFluid = true,
  fluidParams = null,
}: FirelineMap2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fluidCanvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverCell, setHoverCell] = useState<GridCoord | null>(null);
  const fluidInputsRef = useRef({ dataset, snapshot, overlays, enableFluid, fluidParams, dark });
  fluidInputsRef.current = { dataset, snapshot, overlays, enableFluid, fluidParams, dark };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 640;
    const cellPx = size / GRID_WIDTH;
    canvas.width = size;
    canvas.height = size;

    const minElev = Math.min(...dataset.elevation);
    const maxElev = Math.max(...dataset.elevation);
    const elevRange = Math.max(1, maxElev - minElev);
    const baseTime = snapshot.simulatedMinutes;

    // 1. Base raster (monochrome + subtle sage gray-green terrain + singular fire orange)
    for (let r = 0; r < GRID_HEIGHT; r++) {
      for (let c = 0; c < GRID_WIDTH; c++) {
        const idx = cellIndex(r, c);
        let rgb: [number, number, number] = dark ? [22, 26, 22] : [228, 232, 224];

        if (baseLayer === "vegetation") {
          const vegCode = dataset.vegetation[idx];
          rgb = VEG_SAGE_RGB[vegCode] ?? (dark ? [72, 84, 70] : [140, 152, 134]);
          if (dark) {
            rgb = lerpRgb([18, 22, 18], rgb, 0.72);
          } else {
            rgb = lerpRgb(rgb, [238, 240, 234], 0.25);
          }
          // Subtle topographic hillshade relief
          const eR = dataset.elevation[cellIndex(r, Math.min(63, c + 1))];
          const eD = dataset.elevation[cellIndex(Math.min(63, r + 1), c)];
          const shade = Math.max(-24, Math.min(24, (dataset.elevation[idx] - (eR + eD) * 0.5) * 0.55));
          rgb = [
            Math.max(0, Math.min(255, Math.round(rgb[0] + shade))),
            Math.max(0, Math.min(255, Math.round(rgb[1] + shade))),
            Math.max(0, Math.min(255, Math.round(rgb[2] + shade))),
          ];
        } else if (baseLayer === "elevation") {
          const t = (dataset.elevation[idx] - minElev) / elevRange;
          rgb = dark
            ? lerpRgb([16, 20, 16], [198, 204, 194], t)
            : lerpRgb([72, 86, 70], [240, 242, 236], t);
        } else if (baseLayer === "slope") {
          const t = Math.min(1, dataset.slopeDeg[idx] / 42);
          rgb = dark
            ? lerpRgb([20, 24, 20], [225, 228, 220], t)
            : lerpRgb([232, 235, 228], [46, 52, 46], t);
        } else if (baseLayer === "moisture") {
          const t = Math.min(1, dataset.fuelMoisture[idx]);
          rgb = lerpRgb([145, 118, 96], [78, 108, 86], t);
        } else if (baseLayer === "risk") {
          const v = riskLayer[idx] ?? 0;
          rgb =
            v < 0.55
              ? lerpRgb(dark ? [20, 24, 20] : [228, 232, 224], [120, 130, 116], v / 0.55)
              : lerpRgb([120, 130, 116], [234, 88, 12], (v - 0.55) / 0.45);
        } else if (baseLayer === "arrival") {
          const eta = snapshot.arrivalTimeMin[idx];
          if (eta === null) {
            rgb = dark ? [18, 22, 18] : [230, 233, 226];
          } else {
            const delta = Math.max(0, eta - baseTime);
            const t = Math.min(1, delta / 180);
            rgb = lerpRgb([234, 88, 12], dark ? [58, 70, 56] : [188, 198, 184], t);
          }
        } else if (baseLayer === "dnbr") {
          const d = dnbrGrid?.[idx] ?? 0;
          if (d < 0.1) rgb = dark ? [24, 30, 24] : [222, 228, 218];
          else if (d < 0.27) rgb = [110, 126, 106];
          else if (d < 0.44) rgb = [166, 140, 114];
          else if (d < 0.66) rgb = [212, 104, 42];
          else rgb = [234, 88, 12];
        }

        // Water reservoirs (deep cool gray-sage slate)
        if (overlays.water && dataset.waterSources[idx] === 1) {
          rgb = dark ? [38, 48, 44] : [102, 118, 112];
        }

        // Road network (crisp neutral stone line)
        if (overlays.roads && dataset.roads[idx] === 1) {
          rgb = dark ? lerpRgb(rgb, [196, 200, 192], 0.5) : lerpRgb(rgb, [24, 28, 24], 0.42);
        }

        // Suppression footprint (distinct pale sage-white retardant/water line)
        if (overlays.suppression && snapshot.suppressionEffect[idx] > 8) {
          const eff = Math.min(1, snapshot.suppressionEffect[idx] / 100);
          rgb = lerpRgb(rgb, dark ? [216, 230, 214] : [48, 72, 48], 0.35 + eff * 0.45);
        }

        // Phos-Chek aerial retardant strip (distinctive coral-pink barrier)
        const ret = snapshot.retardantLevel ? snapshot.retardantLevel[idx] : 0;
        if (overlays.suppression && ret > 15 && snapshot.fireStates[idx] !== 3) {
          rgb = lerpRgb(rgb, [244, 114, 182], Math.min(0.68, ret / 105));
        }

        // Authoritative fire state overlay (singular Fire Orange accent + crown/smolder phases)
        if (overlays.fireState) {
          const fs = snapshot.fireStates[idx];
          if (fs === 3) {
            // BURNED char with residual smoldering ember rim
            const sm = snapshot.smolderHeat ? snapshot.smolderHeat[idx] / 100 : 0;
            rgb = dark ? [16, 16, 16] : [42, 44, 42];
            if (sm > 0.08) {
              rgb = lerpRgb(rgb, [217, 70, 12], Math.min(0.7, sm * 0.65));
            }
          } else if (fs === 2) {
            // BURNING active front (bright gold-white core for active crown fire!)
            const cr = snapshot.crownState ? snapshot.crownState[idx] : 1;
            const inten = Math.min(1, snapshot.intensities[idx] / 2600);
            rgb =
              cr >= 3
                ? [254, 240, 138]
                : cr === 2
                  ? lerpRgb([234, 88, 12], [253, 186, 116], 0.58)
                  : lerpRgb([234, 88, 12], [251, 146, 60], inten * 0.72);
          } else if (fs === 1) {
            // IGNITED
            rgb = [253, 186, 116];
          }
        }

        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx);

        // Topographic 50 m contour isolines on dry terrain
        if (baseLayer === "vegetation" && dataset.waterSources[idx] === 0 && overlays.gridLines) {
          const b0 = Math.floor(dataset.elevation[idx] / 50);
          if (c < GRID_WIDTH - 1 && Math.floor(dataset.elevation[cellIndex(r, c + 1)] / 50) !== b0) {
            ctx.fillStyle = dark ? "rgba(244,244,240,0.14)" : "rgba(10,11,10,0.14)";
            ctx.fillRect((c + 1) * cellPx - 0.8, r * cellPx, 1, cellPx);
          }
          if (r < GRID_HEIGHT - 1 && Math.floor(dataset.elevation[cellIndex(r + 1, c)] / 50) !== b0) {
            ctx.fillStyle = dark ? "rgba(244,244,240,0.14)" : "rgba(10,11,10,0.14)";
            ctx.fillRect(c * cellPx, (r + 1) * cellPx - 0.8, cellPx, 1);
          }
        }
      }
    }

    // 1b. Curved ballistic ember spotting arcs (Albini 1979 deterministic spots)
    if (overlays.fireState && snapshot.spottingEvents && snapshot.spottingEvents.length > 0) {
      const recent = snapshot.spottingEvents.slice(-16);
      ctx.save();
      for (const sp of recent) {
        const x0 = (sp.from.col + 0.5) * cellPx;
        const y0 = (sp.from.row + 0.5) * cellPx;
        const x2 = (sp.to.col + 0.5) * cellPx;
        const y2 = (sp.to.row + 0.5) * cellPx;
        const cx = (x0 + x2) * 0.5;
        const cy = (y0 + y2) * 0.5 - Math.min(36, Math.hypot(x2 - x0, y2 - y0) * 0.28);
        ctx.strokeStyle = "rgba(253,224,71,0.78)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Cartographic hairline grid lines (every 8 cells = 800 m)
    if (overlays.gridLines) {
      ctx.strokeStyle = dark ? "rgba(244,244,240,0.09)" : "rgba(10,11,10,0.1)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_WIDTH; i += 8) {
        const p = Math.round(i * cellPx) + 0.5;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
    }

    // 3. Wind direction vectors
    if (overlays.wind) {
      const toRad = (((snapshot.summary.windFromDeg + 180) % 360) - 90) * (Math.PI / 180);
      const len = 12 + Math.min(10, snapshot.summary.windSpeedMps * 0.7);
      ctx.strokeStyle = dark ? "rgba(244,244,240,0.34)" : "rgba(10,11,10,0.32)";
      ctx.lineWidth = 1.1;
      for (let r = 6; r < GRID_HEIGHT; r += 10) {
        for (let c = 6; c < GRID_WIDTH; c += 10) {
          const x = (c + 0.5) * cellPx;
          const y = (r + 0.5) * cellPx;
          const x2 = x + Math.cos(toRad) * len;
          const y2 = y + Math.sin(toRad) * len;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - Math.cos(toRad - 0.5) * 4, y2 - Math.sin(toRad - 0.5) * 4);
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - Math.cos(toRad + 0.5) * 4, y2 - Math.sin(toRad + 0.5) * 4);
          ctx.stroke();
        }
      }
    }

    // 4. Safe Firefighter Ingress/Egress Corridors (Earth Intelligence overlay)
    if (overlays.corridors && corridors && corridors.length > 0) {
      corridors.forEach((cor, idx) => {
        if (cor.route.length < 2) return;
        ctx.save();
        ctx.strokeStyle =
          cor.status === "CLEAR"
            ? dark
              ? "#f4f4f0"
              : "#0a0b0a"
            : cor.status === "CAUTION"
              ? "#8aa288"
              : "#656d64";
        ctx.lineWidth = idx === 0 ? 2.6 : 1.7;
        ctx.setLineDash(idx === 0 ? [] : [6, 4]);
        ctx.beginPath();
        cor.route.forEach((pt, i) => {
          const x = (pt.col + 0.5) * cellPx;
          const y = (pt.row + 0.5) * cellPx;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        // Staging gate marker
        const sx = (cor.start.col + 0.5) * cellPx;
        const sy = (cor.start.row + 0.5) * cellPx;
        ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
        ctx.strokeStyle = dark ? "#080908" : "#f6f6f3";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    // 5. Protected assets
    if (overlays.assets) {
      for (const a of dataset.assets) {
        const x = (a.col + 0.5) * cellPx;
        const y = (a.row + 0.5) * cellPx;
        ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
        ctx.strokeStyle = dark ? "#080908" : "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(x - 4, y - 4, 8, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = "600 9px 'Inter', sans-serif";
        const label = a.name.split(" ")[0];
        ctx.fillStyle = dark ? "rgba(8,9,8,0.82)" : "rgba(255,255,255,0.88)";
        ctx.fillRect(x + 7, y - 6, ctx.measureText(label).width + 6, 12);
        ctx.fillStyle = dark ? "#f4f4f0" : "#0a0b0a";
        ctx.fillText(label, x + 10, y + 3);
      }
    }

    // 6. Operational unit A* routes
    if (overlays.routes) {
      for (const u of snapshot.units) {
        if (!u.route || u.route.length < 2) continue;
        ctx.strokeStyle = dark ? "#f4f4f0" : "#0a0b0a";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        u.route.slice(u.routeIndex).forEach((pt, i) => {
          const x = (pt.col + 0.5) * cellPx;
          const y = (pt.row + 0.5) * cellPx;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 7. Operational units (monochrome crisp circular beacons, orange border only when actively suppressing)
    if (overlays.units) {
      for (const u of snapshot.units) {
        const x = (u.position.col + 0.5) * cellPx;
        const y = (u.position.row + 0.5) * cellPx;
        const isFailed = Boolean(u.failed) || u.state === UnitState.UNAVAILABLE;
        const fill = isFailed
          ? "#7f1d1d"
          : u.state === UnitState.SUPPRESSING
            ? "#ea580c"
            : u.state === UnitState.COOLDOWN
              ? "#656d64"
              : dark
                ? "#f4f4f0"
                : "#0a0b0a";
        ctx.fillStyle = fill;
        ctx.strokeStyle = isFailed ? "#ef4444" : dark ? "#080908" : "#ffffff";
        ctx.lineWidth = isFailed ? 2.2 : 1.8;
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "600 8px 'JetBrains Mono', monospace";
        ctx.fillStyle =
          isFailed || u.state === UnitState.SUPPRESSING
            ? "#ffffff"
            : dark && fill === "#f4f4f0"
              ? "#080908"
              : "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isFailed ? "X" : u.unitId.replace("UNIT-0", ""), x, y + 0.5);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
      }
    }

    // 7b. Wind Shift disruption overlays (secondary ignition ring + previous wind ghost vector)
    if (secondaryIgnition) {
      const sx = (secondaryIgnition.col + 0.5) * cellPx;
      const sy = (secondaryIgnition.row + 0.5) * cellPx;
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "700 9px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#f97316";
      ctx.fillText("2ND IGN", sx + 14, sy + 3);
    }

    if (previousWindFromDeg !== null && overlays.wind) {
      const cx = size - 54;
      const cy = 54;
      const prevToRad = (((previousWindFromDeg + 180) % 360) * Math.PI) / 180;
      const dx = Math.sin(prevToRad) * 28;
      const dy = -Math.cos(prevToRad) * 28;
      ctx.strokeStyle = dark ? "rgba(244,244,240,0.45)" : "rgba(10,11,10,0.45)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx - dx * 0.5, cy - dy * 0.5);
      ctx.lineTo(cx + dx * 0.8, cy + dy * 0.8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "600 8px 'JetBrains Mono', monospace";
      ctx.fillStyle = dark ? "rgba(244,244,240,0.6)" : "rgba(10,11,10,0.6)";
      ctx.textAlign = "center";
      ctx.fillText(`PREV ${Math.round(previousWindFromDeg)}°`, cx, cy + 38);
      ctx.textAlign = "left";
    }

    // 8. Selected & hover crosshairs
    if (selectedCell) {
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.strokeRect(selectedCell.col * cellPx, selectedCell.row * cellPx, cellPx, cellPx);
    }
    if (hoverCell) {
      ctx.strokeStyle = dark ? "rgba(244,244,240,0.85)" : "rgba(10,11,10,0.85)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(hoverCell.col * cellPx, hoverCell.row * cellPx, cellPx, cellPx);
    }
  }, [dataset, snapshot, riskLayer, baseLayer, overlays, selectedCell, hoverCell, dark, corridors, dnbrGrid, secondaryIgnition, previousWindFromDeg]);

  useEffect(() => {
    const fCanvas = fluidCanvasRef.current;
    if (!fCanvas) return;
    const fCtx = fCanvas.getContext("2d");
    if (!fCtx) return;

    const size = 640;
    fCanvas.width = size;
    fCanvas.height = size;
    const off = document.createElement("canvas");
    off.width = GRID_WIDTH;
    off.height = GRID_HEIGHT;
    const offCtx = off.getContext("2d")!;
    const img = offCtx.createImageData(GRID_WIDTH, GRID_HEIGHT);

    const fluid = createFluidSolver(GRID_WIDTH, GRID_HEIGHT);
    setFluidTerrainObstacles(fluid, fluidInputsRef.current.dataset.elevation);
    let lastDsId = fluidInputsRef.current.dataset.datasetVersionId;

    const streamPts = new Float32Array(42 * 2);
    for (let i = 0; i < 42; i++) {
      streamPts[i * 2] = ((i * 19.3) % (GRID_WIDTH - 2)) + 1;
      streamPts[i * 2 + 1] = ((i * 37.7) % (GRID_HEIGHT - 2)) + 1;
    }

    let rafId = 0;
    let lastNow = performance.now();
    let disposed = false;

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) * 0.001));
      lastNow = now;
      const { dataset: ds, snapshot: snap, overlays: ov, enableFluid: fOn, fluidParams: fp, dark: isDark } = fluidInputsRef.current;

      if (!fOn || !ov.fireState) {
        fCtx.clearRect(0, 0, size, size);
        rafId = requestAnimationFrame(loop);
        return;
      }
      if (ds.datasetVersionId !== lastDsId) {
        setFluidTerrainObstacles(fluid, ds.elevation);
        resetFluidSolver(fluid);
        lastDsId = ds.datasetVersionId;
      }

      const aerialList = snap.units
        .filter((u) => u.movementProfile === "AERIAL" && !u.failed)
        .map((u) => ({ row: u.position.row, col: u.position.col, suppressing: u.state === UnitState.SUPPRESSING }));

      stepFluidSolver(
        fluid,
        {
          fireStates: snap.fireStates,
          intensities: snap.intensities,
          crownState: snap.crownState,
          smolderHeat: snap.smolderHeat,
          retardantLevel: snap.retardantLevel,
          windSpeedMps: snap.summary.windSpeedMps,
          windFromDeg: snap.summary.windFromDeg,
          activeAerialUnits: aerialList,
        },
        dt,
        { ...DEFAULT_FLUID_PARAMS, pressureIterations: 8, ...(fp ?? {}) },
      );

      for (let i = 0; i < fluid.size; i++) {
        const fg = fluid.fuelGas[i];
        const tmp = fluid.temperature[i];
        const smk = fluid.smoke[i];
        const mist = fluid.coolantMist[i];
        const p = i * 4;
        if (fg > 0.08 || tmp > 0.12) {
          const heat = Math.min(1, fg * 0.55 + tmp * 0.45);
          img.data[p] = 255;
          img.data[p + 1] = Math.round(95 + heat * 145);
          img.data[p + 2] = Math.round(heat > 0.72 ? 120 * heat : 20);
          img.data[p + 3] = Math.round(Math.min(170, heat * 175));
        } else if (smk > 0.08) {
          const s = Math.min(1, smk * 0.65);
          const shade = isDark ? Math.round(110 + s * 65) : Math.round(70 + s * 55);
          img.data[p] = shade;
          img.data[p + 1] = shade;
          img.data[p + 2] = shade;
          img.data[p + 3] = Math.round(Math.min(135, s * 135));
        } else if (mist > 0.12) {
          img.data[p] = 244;
          img.data[p + 1] = 114;
          img.data[p + 2] = 182;
          img.data[p + 3] = Math.round(Math.min(110, mist * 95));
        } else {
          img.data[p + 3] = 0;
        }
      }
      offCtx.putImageData(img, 0, 0);
      fCtx.clearRect(0, 0, size, size);
      fCtx.imageSmoothingEnabled = true;
      fCtx.drawImage(off, 0, 0, size, size);

      if (ov.wind) {
        const cellPx = size / GRID_WIDTH;
        fCtx.strokeStyle = isDark ? "rgba(255,248,220,0.42)" : "rgba(18,22,18,0.34)";
        fCtx.lineWidth = 1.2;
        fCtx.beginPath();
        for (let i = 0; i < 42; i++) {
          let gx = streamPts[i * 2];
          let gy = streamPts[i * 2 + 1];
          const fv = sampleFluidVelocity(fluid, gx, gy);
          const x0 = gx * cellPx;
          const y0 = gy * cellPx;
          gx += fv.u * dt * 2.2;
          gy += fv.v * dt * 2.2;
          if (gx < 1 || gx > GRID_WIDTH - 2 || gy < 1 || gy > GRID_HEIGHT - 2) {
            gx = ((i * 23.1 + now * 0.01) % (GRID_WIDTH - 2)) + 1;
            gy = ((i * 41.3 + now * 0.007) % (GRID_HEIGHT - 2)) + 1;
          } else {
            const len = Math.max(0.2, Math.hypot(fv.u, fv.v));
            const tail = Math.min(26, 8 + len * 1.4);
            fCtx.moveTo(x0, y0);
            fCtx.lineTo(x0 + (fv.u / len) * tail, y0 + (fv.v / len) * tail);
          }
          streamPts[i * 2] = gx;
          streamPts[i * 2 + 1] = gy;
        }
        fCtx.stroke();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, []);

  const toGridCoord = (e: React.MouseEvent<HTMLCanvasElement>): GridCoord | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const col = Math.max(0, Math.min(GRID_WIDTH - 1, Math.floor(x * GRID_WIDTH)));
    const row = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.floor(y * GRID_HEIGHT)));
    return { row, col };
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `fireline-map-tick-${snapshot.tick}.png`;
    a.click();
  };

  return (
    <div className="relative flex flex-col items-center justify-start w-full surface-terrain p-3">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-2.5 text-[11px] font-mono tnum text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span>64×64 · 100 m/cell · 40.96 km²</span>
          <span className="text-[var(--rule-strong)]">|</span>
          <span>{dataset.gridSpec.crs}</span>
          {hoverCell && (
            <>
              <span className="text-[var(--rule-strong)]">|</span>
              <span className="text-[var(--fire)] font-semibold">
                R{String(hoverCell.row).padStart(2, "0")} C{String(hoverCell.col).padStart(2, "0")} ·{" "}
                {Math.round(dataset.elevation[cellIndex(hoverCell.row, hoverCell.col)])} m
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleExportPng}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--rule-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] transition-colors cursor-pointer"
          aria-label="Export 2D map as PNG"
        >
          <Download className="w-3 h-3" />
          Export PNG
        </button>
      </div>

      <div className={`relative w-full ${maxWidthClass} aspect-square`}>
        <canvas
          ref={canvasRef}
          data-testid="fireline-map-2d"
          onMouseMove={(e) => setHoverCell(toGridCoord(e))}
          onMouseLeave={() => setHoverCell(null)}
          onClick={(e) => {
            const pt = toGridCoord(e);
            if (!pt) return;
            onSelectCell(pt);
            if (interactionMode !== "inspect" && onInteractCell) {
              onInteractCell(pt, interactionMode);
            }
          }}
          className="w-full h-full cursor-crosshair border border-[var(--rule-strong)] block"
        />
        <canvas
          ref={fluidCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {/* Crisp Monochrome + Sage + Fire Orange Legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#FEF08A] border border-[#EA580C]" />
          Crown Fire
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#EA580C]" />
          Burning
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#FDBA74]" />
          Ignited / Spot
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#7C2D12]" />
          Smoldering
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#2A2C2A] border border-[var(--rule-strong)]" />
          Burned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#F472B6]" />
          Retardant
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--ink)]" />
          Unit (Ready)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--fire)]" />
          Unit (Suppressing)
        </span>
      </div>
    </div>
  );
}
