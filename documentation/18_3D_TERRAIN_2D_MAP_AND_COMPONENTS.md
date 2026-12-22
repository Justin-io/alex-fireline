# 18 — 3D Terrain, 2D Maps & Reusable UI Components

All **8** reusable components in [`src/components/`](../src/components/) (`6,480` total LOC).

| Component | LOC | Atlas | Purpose |
|---|---:|---|---|
| [`FirelineTerrain3D.tsx`](../src/components/FirelineTerrain3D.tsx) | 2,512 | [`src__components__FirelineTerrain3D.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__FirelineTerrain3D.tsx.md) | Three.js WebGL 3D voxel/smooth terrain, custom GLSL fire/smoke/water/fluid shaders, 3D units & assets |
| [`RealGeoMap.tsx`](../src/components/RealGeoMap.tsx) | 1,254 | [`src__components__RealGeoMap.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__RealGeoMap.tsx.md) | Dual-engine real-world map: Google Maps (`@vis.gl/react-google-maps`) + open-source Leaflet fallback |
| [`AlexPanel.tsx`](../src/components/AlexPanel.tsx) | 1,118 | [`src__components__AlexPanel.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__AlexPanel.tsx.md) | Interactive ALEX voice/chat drawer, live PCM16 visualizer, proactive trigger feed, tour runner |
| [`FirelineMap2D.tsx`](../src/components/FirelineMap2D.tsx) | 738 | [`src__components__FirelineMap2D.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__FirelineMap2D.tsx.md) | High-speed 64×64 HTML5 Canvas tactical map with wind vectors, dispatch routes, inspection |
| [`UnknownDatasetLabPanel.tsx`](../src/components/UnknownDatasetLabPanel.tsx) | 393 | [`src__components__UnknownDatasetLabPanel.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__UnknownDatasetLabPanel.tsx.md) | Drag-drop unknown CSV/JSON/GeoJSON uploader, real NDWS chip runner, Dawid-Skene & PSI readout |
| [`WindControlPanel.tsx`](../src/components/WindControlPanel.tsx) | 335 | [`src__components__WindControlPanel.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__WindControlPanel.tsx.md) | Interactive wind-rose compass, gust/humidity/rain sliders, live override dispatch |
| [`EChartBox.tsx`](../src/components/EChartBox.tsx) | 73 | [`src__components__EChartBox.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__EChartBox.tsx.md) | Responsive ResizeObserver wrapper around Apache ECharts 6 (`echarts ^6.1.0`) |
| [`ToggleSwitch.tsx`](../src/components/ToggleSwitch.tsx) | 57 | [`src__components__ToggleSwitch.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__components__ToggleSwitch.tsx.md) | Accessible themed toggle switch |

## 1. `FirelineTerrain3D.tsx` (2,512 LOC)

Built on `three ^0.187.0` with custom GLSL shaders and software-WebGL detection:
- `L127:detectSoftwareGl` — degrades shadow/shader cost automatically on SwiftShader/headless GPUs.
- Procedural textures: `L142:hash01`, `L148:createPixelVoxelTexture`, `L182:createTerrainDetailBumpTexture`, `L212:createSoftCloudTexture`.
- Custom shaders:
  - `L242:createSkyDomeShader` — day/dusk/night atmospheric scattering.
  - `L288:createFlameShaderMaterial` — animated fire front flames scaling with intensity/crown regime.
  - `L374:createSmokeShaderMaterial` — wind-advected buoyant plume shader.
  - `L447:createFluidSheetMaterial` — visualizes live Navier-Stokes CFD velocity/temperature/suppressant fields.
  - `L535:createWaterShaderMaterial` — animated river/lake specular shader.
- 3D actors & sampling: `L571:unitColorHex`, `L586:buildUnitModel`, `L647:buildAssetModel`, `L672:sampleElevBilinear`, `L686:FirelineTerrain3D`.

## 2. `RealGeoMap.tsx` (1,254 LOC)

Zero lock-in real-geography rendering:
- `L99:MapsErrorBoundary` — catches Google Maps API key/network errors and falls back seamlessly to Leaflet.
- `L128:haversineDistanceKm`, `L140:unitShortCode`.
- `L151:GoogleVectorAndRasterLayers` — `@vis.gl/react-google-maps` overlay layers using `renderFireRasterDataUrl`.
- `L350:OpenSourceLeafletMap` — works with open tiles offline/keyless via `leaflet ^1.9.4`.
- `L701:RealGeoMap` — unified prop surface bridging both engines.

## 3. `UnknownDatasetLabPanel.tsx` (393 LOC)

Embedded directly inside the **`Unknown Data & OOD`** tab of `BlackoutMissionView`:
- `L36:MiniGridCanvas` — renders zero-shot 64×64 propagated fire/fuel/uncertainty rasters.
- `L76:UnknownDatasetLabPanel` — lists real unseen NDWS chips from `GET /v1/blackout/unknown-samples`, runs `POST /v1/blackout/run-sample/:name`, accepts drag-and-drop arbitrary files via `POST /v1/blackout/ingest-unknown`, and visualizes inferred role mappings, hygiene counters, spectral Dawid-Skene trust scores (highlighting inverted rogues), and PSI `IN_DISTRIBUTION / MODERATE_SHIFT / SEVERE_OOD` badges.

## 4. Remaining Tactical Components

- **`AlexPanel.tsx` (1,118 LOC)**: text/voice interface connected to `GeminiLiveClient` + `/v1/alex/command` + `/v1/alex/analyst`, exposing guided tours through `systemGuide.ts`.
- **`FirelineMap2D.tsx` (738 LOC)**: fast canvas renderer with `L65:lerpRgb` palette interpolation, dispatch corridor lines, hover cell readouts, and brush interaction.
- **`WindControlPanel.tsx` (335 LOC)**: compass drag control synced to `wind_from_deg` geographic convention (`wx = -sin(θ)v, wy = -cos(θ)v`).
- **`EChartBox.tsx` (73 LOC)**: lifecycle-safe ECharts mount/resize/dispose preventing memory leaks across rapid view switches.
