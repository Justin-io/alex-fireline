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
}: FirelineMap2DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverCell, setHoverCell] = useState<GridCoord | null>(null);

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

        // Authoritative fire state overlay (singular Fire Orange accent)
        if (overlays.fireState) {
          const fs = snapshot.fireStates[idx];
          if (fs === 3) {
            // BURNED char
            rgb = dark ? [16, 16, 16] : [42, 44, 42];
          } else if (fs === 2) {
            // BURNING active front
            const inten = Math.min(1, snapshot.intensities[idx] / 2600);
            rgb = lerpRgb([234, 88, 12], [251, 146, 60], inten * 0.72);
          } else if (fs === 1) {
            // IGNITED
            rgb = [253, 186, 116];
          }
        }

        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx);
      }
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
        const fill =
          u.state === UnitState.SUPPRESSING
            ? "#ea580c"
            : u.state === UnitState.COOLDOWN
              ? "#656d64"
              : u.state === UnitState.UNAVAILABLE
                ? "#3f453e"
                : dark
                  ? "#f4f4f0"
                  : "#0a0b0a";
        ctx.fillStyle = fill;
        ctx.strokeStyle = dark ? "#080908" : "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "600 8px 'JetBrains Mono', monospace";
        ctx.fillStyle =
          u.state === UnitState.SUPPRESSING
            ? "#ffffff"
            : dark && fill === "#f4f4f0"
              ? "#080908"
              : "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(u.unitId.replace("UNIT-0", ""), x, y + 0.5);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
      }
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
  }, [dataset, snapshot, riskLayer, baseLayer, overlays, selectedCell, hoverCell, dark, corridors, dnbrGrid]);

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
            if (pt) onSelectCell(pt);
          }}
          className="w-full h-full cursor-crosshair border border-[var(--rule-strong)] block"
        />
      </div>

      {/* Crisp Monochrome + Sage + Fire Orange Legend */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#EA580C]" />
          Burning
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#FDBA74]" />
          Ignited
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[#2A2C2A] border border-[var(--rule-strong)]" />
          Burned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 bg-[var(--sage)]" />
          Terrain / Sage
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-[2px] bg-[var(--ink)]" />
          Safe Route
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
