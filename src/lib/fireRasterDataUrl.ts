// Renders the aligned 64x64 FIRELINE simulation raster as a crisp RGBA PNG data URL
// suitable for overlaying onto real Google Maps (GroundOverlay) or open-source Leaflet (L.imageOverlay).

import type { DatasetVersion, TickSnapshot } from "../core/contracts";
import type { BaseLayerType } from "../components/FirelineMap2D";

const N = 64;

export interface RasterOverlayOptions {
  dataset: DatasetVersion;
  snapshot: TickSnapshot;
  riskLayer: number[];
  baseLayer: BaseLayerType;
  showFireState: boolean;
  showSuppression: boolean;
  dnbrGrid?: number[];
  /** When true, unburned background stays transparent so satellite/terrain maps show clearly underneath. */
  transparentBackdrop?: boolean;
}

export function renderFireRasterDataUrl(opts: RasterOverlayOptions): string {
  const {
    dataset,
    snapshot,
    riskLayer,
    baseLayer,
    showFireState,
    showSuppression,
    dnbrGrid,
    transparentBackdrop = true,
  } = opts;

  const canvas = document.createElement("canvas");
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = ctx.createImageData(N, N);
  const data = img.data;

  const water = dataset.waterSources;
  const elev = dataset.elevation;
  const slope = dataset.slopeDeg;
  const fuel = dataset.vegetation;
  const moist = dataset.fuelMoisture;
  const states = snapshot.fireStates;
  const supp = snapshot.suppressionEffect;
  const arrival = snapshot.arrivalTimeMin;

  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const idx = row * N + col;
      const p = idx * 4;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;

      // Subtle base thematic layer (kept translucent over real maps)
      if (baseLayer === "dnbr" && dnbrGrid) {
        const d = dnbrGrid[idx] ?? 0;
        if (d > 0.66) {
          r = 234; g = 88; b = 12; a = 220;
        } else if (d > 0.44) {
          r = 212; g = 104; b = 42; a = 190;
        } else if (d > 0.27) {
          r = 166; g = 140; b = 114; a = 155;
        } else if (d > 0.1) {
          r = 110; g = 126; b = 106; a = 115;
        } else if (!transparentBackdrop) {
          r = 86; g = 95; b = 85; a = 40;
        }
      } else if (baseLayer === "risk") {
        const rv = riskLayer[idx] ?? 0;
        if (rv >= 0.68) {
          r = 234; g = 88; b = 12; a = 185;
        } else if (rv >= 0.45) {
          r = 194; g = 102; b = 46; a = 135;
        } else if (rv >= 0.25) {
          r = 110; g = 126; b = 106; a = 85;
        }
      } else if (baseLayer === "arrival") {
        const eta = arrival[idx];
        if (eta !== null && eta !== undefined) {
          if (eta <= 40) {
            r = 234; g = 88; b = 12; a = 175;
          } else if (eta <= 100) {
            r = 200; g = 118; b = 60; a = 130;
          } else if (eta <= 180) {
            r = 138; g = 162; b = 136; a = 95;
          }
        }
      } else if (baseLayer === "elevation") {
        const t = Math.max(0, Math.min(1, ((elev[idx] ?? 1300) - 1250) / 1100));
        const v = Math.round(45 + t * 185);
        r = v; g = v + 6; b = v - 4; a = 120;
      } else if (baseLayer === "slope") {
        const t = Math.max(0, Math.min(1, (slope[idx] ?? 0) / 42));
        r = Math.round(70 + t * 155);
        g = Math.round(92 + (1 - t) * 55);
        b = Math.round(72 + (1 - t) * 20);
        a = Math.round(60 + t * 120);
      } else if (baseLayer === "moisture") {
        const t = Math.max(0, Math.min(1, moist[idx] ?? 0.2));
        r = Math.round(190 - t * 115);
        g = Math.round(110 + t * 48);
        b = Math.round(78 + t * 65);
        a = 120;
      } else if (baseLayer === "vegetation") {
        if (!transparentBackdrop) {
          const fc = fuel[idx] ?? 0;
          if (water[idx] === 1) {
            r = 56; g = 74; b = 70; a = 130;
          } else if (fc === 0) {
            r = 72; g = 74; b = 72; a = 80;
          } else if (fc === 1) {
            r = 138; g = 152; b = 118; a = 60;
          } else if (fc === 2) {
            r = 104; g = 124; b = 96; a = 68;
          } else if (fc === 3) {
            r = 74; g = 96; b = 72; a = 78;
          }
        }
      }

      // Suppression line overlay (sage; suppressionEffect is 0..100 int percent)
      if (showSuppression && (supp[idx] ?? 0) > 12) {
        r = 110; g = 148; b = 108; a = Math.max(a, 185);
      }

      // Authoritative fire state always draws crispest on top
      if (showFireState) {
        const st = states[idx];
        if (st === 1) {
          // IGNITED
          r = 249; g = 115; b = 22; a = 225;
        } else if (st === 2) {
          // BURNING (bright fire orange)
          r = 234; g = 88; b = 12; a = 248;
        } else if (st === 3) {
          // BURNED (dark charcoal scar)
          r = 34; g = 37; b = 33; a = 205;
        }
      }

      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = a;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}
