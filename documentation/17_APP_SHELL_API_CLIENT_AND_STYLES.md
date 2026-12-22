# 17 — App Shell, API Client, Raster Utilities & Styles

| File | LOC | Atlas | Role |
|---|---:|---|---|
| [`src/main.tsx`](../src/main.tsx) | 28 | [`src__main.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__main.tsx.md) | React 19 root mount + CSS import |
| [`src/App.tsx`](../src/App.tsx) | 1,184 | [`src__App.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__App.tsx.md) | Global shell, sidebar navigation, SSE sync, 14 views + Mission 01 + Bonus: The Blackout (`v4`), ALEX drawer |
| [`src/lib/api.ts`](../src/lib/api.ts) | 712 | [`src__lib__api.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__lib__api.ts.md) | Typed REST client (`reqJson` at `L431`) covering system, datasets, ML, runs, missions, Earth, ALEX |
| [`src/lib/fireRasterDataUrl.ts`](../src/lib/fireRasterDataUrl.ts) | 156 | [`src__lib__fireRasterDataUrl.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__lib__fireRasterDataUrl.ts.md) | Canvas offscreen RGBA encoder (`L21:renderFireRasterDataUrl`) for Leaflet/Google Maps overlays |
| [`src/lib/geoProjection.ts`](../src/lib/geoProjection.ts) | 81 | [`src__lib__geoProjection.ts.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__lib__geoProjection.ts.md) | Bijective lat/lng ↔ 64×64 grid projection utilities |
| [`src/index.css`](../src/index.css) | 523 | *(CSS — not in TS/PY atlas)* | Design tokens (light/dark CSS custom properties), Tailwind v4 integration, glass/monospace typography |

## 1. `src/App.tsx` (1,184 LOC)

- State & navigation:
  - 14 canonical `ViewId` tabs (`L64–79`): `overview, map, earth, scenarios, datasets, predictions, tactical, optimisation, runs, comparisons, agents, adaption, providers, admin`.
  - Two dedicated full-screen mission overrides in sidebar:
    - **Wind-Shift Mission** (`mission01Open` → `WindShiftMissionView`)
    - **Bonus: The Blackout** (`blackoutOpen` at `L1116` with badge `v4` → `BlackoutMissionView`)
  - Live ALEX assistant panel wired via `AlexPanelHandle` ref so natural-language/voice actions directly switch views, jump to sections, toggle map overlays, adjust weather, or launch missions.
  - Real-time Server-Sent Events subscription to `/v1/events/stream` keeping runs, telemetry, and alerts synchronized without aggressive polling.

## 2. `src/lib/api.ts` (712 LOC)

- Centralized HTTP helper [`L431:reqJson`](../src/lib/api.ts#L431) enforcing JSON parsing, non-2xx error propagation, and typed DTO contracts matching `src/core/contracts.ts`.
- Note: `BlackoutMissionView.tsx` calls `/v1/blackout/*` directly via `fetch` to keep Blackout mission types isolated and lightweight.

## 3. `src/lib/geoProjection.ts` (81 LOC) & `src/lib/fireRasterDataUrl.ts` (156 LOC)

- `geoProjection.ts`:
  - `L30:getDatasetBounds`, `L34:boundsCenter`, `L41:computeBoundsForCenter` — bounding box math for any Earth location.
  - `L54:gridToLatLng`, `L64:latLngToGrid` — exact round-trip transforms (verified in `realGeo.test.ts L59`).
  - `L75:gridPathToLatLng`, `L79:formatCoordPair` — route polyline & UI formatting helpers.
- `fireRasterDataUrl.ts`:
  - `L21:renderFireRasterDataUrl` — paints 64×64 burn/intensity/risk rasters directly into RGBA PNG data URLs for crisp nearest-neighbor overlay projection onto geographic basemaps.

## 4. `src/index.css` (523 LOC)

- Uses Tailwind CSS v4 (`@tailwindcss/vite ^4.3.3`).
- Defines light and dark theme variables (`--bg-subtle`, `--rule-strong`, `--ink-secondary`, `--invert-bg`, `--invert-ink`, etc.) consumed across every view, canvas legend, and ECharts wrapper.
- Note: `index.html` (`24` LOC), `vite.config.ts` (`50` LOC), `tsconfig.json` (`28` LOC), `package.json` (`47` LOC), and `metadata.json` (`6` LOC) complete the root build configuration (`typescript 7.0.2`, `vite 8.3.0`, `react 19.0.1`).
