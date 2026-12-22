# Line-by-Line Atlas: `src/core/realGeo.test.ts`

- **File**: [`src/core/realGeo.test.ts`](../../src/core/realGeo.test.ts)
- **Total Lines**: `98`
- **Imports**: `8` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `3` · **Constants**: `0`

- **Tests**: `3`

## Imports
- `L1–L1`: `import assert from "node:assert/strict";`
- `L2–L2`: `import test from "node:test";`
- `L3–L3`: `import zlib from "node:zlib";`
- `L4–L4`: `import { computeBoundsForCenter, gridToLatLng, latLngToGrid } from "../lib/geoProjection";`
- `L5–L5`: `import type { DatasetVersion } from "./contracts";`
- `L6–L6`: `import { decodePng8Bit, loadCachedRealDatasets } from "../../server/realGeoIngest";`
- `L7–L7`: `import { createScenarioConfig, snapScenarioToDataset } from "./presets";`
- `L8–L8`: `import { cellIndex } from "./rng";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L48–L57` | decodePng8Bit decodes 8-bit RGB Terrarium elevation tiles accurately |
| `L59–L67` | computeBoundsForCenter and gridToLatLng/latLngToGrid roundtrip for any Earth location |
| `L69–L97` | snapScenarioToDataset moves ignitions off non-burnable cells onto contiguous burnable fuel |

## Function, Class & Component Breakdown
### function `crc32` (`L10–L17`, 8 lines)
```ts
function crc32(buf: Buffer): number
```
- **Calls**: *(none)*

### function `pngChunk` (`L19–L26`, 8 lines)
```ts
function pngChunk(type: string, data: Buffer): Buffer
```
- **Calls**: `alloc`, `concat`, `crc32`, `writeUInt32BE`

### function `makeTestRgbPng` (`L28–L46`, 19 lines)
```ts
function makeTestRgbPng(width: number, height: number, r: number, g: number, b: number): Buffer
```
- **Calls**: `alloc`, `concat`, `deflateSync`, `pngChunk`, `writeUInt32BE`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import assert from "node:assert/strict";
   2 | import test from "node:test";
   3 | import zlib from "node:zlib";
   4 | import { computeBoundsForCenter, gridToLatLng, latLngToGrid } from "../lib/geoProjection";
   5 | import type { DatasetVersion } from "./contracts";
   6 | import { decodePng8Bit, loadCachedRealDatasets } from "../../server/realGeoIngest";
   7 | import { createScenarioConfig, snapScenarioToDataset } from "./presets";
   8 | import { cellIndex } from "./rng";
   9 | 
  10 | function crc32(buf: Buffer): number {
  11 |   let c = 0xffffffff;
  12 |   for (let i = 0; i < buf.length; i++) {
  13 |     c ^= buf[i];
  14 |     for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  15 |   }
  16 |   return (c ^ 0xffffffff) >>> 0;
  17 | }
  18 | 
  19 | function pngChunk(type: string, data: Buffer): Buffer {
  20 |   const len = Buffer.alloc(4);
  21 |   len.writeUInt32BE(data.length, 0);
  22 |   const t = Buffer.from(type, "ascii");
  23 |   const crc = Buffer.alloc(4);
  24 |   crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  25 |   return Buffer.concat([len, t, data, crc]);
  26 | }
  27 | 
  28 | function makeTestRgbPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  29 |   const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  30 |   const ihdr = Buffer.alloc(13);
  31 |   ihdr.writeUInt32BE(width, 0);
  32 |   ihdr.writeUInt32BE(height, 4);
  33 |   ihdr[8] = 8; // bit depth
  34 |   ihdr[9] = 2; // RGB
  35 |   const raw = Buffer.alloc(height * (width * 3 + 1));
  36 |   for (let y = 0; y < height; y++) {
  37 |     const start = y * (width * 3 + 1);
  38 |     raw[start] = 0; // filter None
  39 |     for (let x = 0; x < width; x++) {
  40 |       raw[start + 1 + x * 3] = r;
  41 |       raw[start + 2 + x * 3] = g;
  42 |       raw[start + 3 + x * 3] = b;
  43 |     }
  44 |   }
  45 |   return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", zlib.deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0))]);
  46 | }
  47 | 
  48 | test("decodePng8Bit decodes 8-bit RGB Terrarium elevation tiles accurately", () => {
  49 |   // Terrarium encoding for 2200m: 2200 + 32768 = 34968 = 136 * 256 + 152
  50 |   const png = makeTestRgbPng(2, 2, 136, 152, 0);
  51 |   const decoded = decodePng8Bit(png);
  52 |   assert.equal(decoded.width, 2);
  53 |   assert.equal(decoded.height, 2);
  54 |   assert.equal(decoded.channels, 3);
  55 |   const elev = decoded.pixels[0] * 256 + decoded.pixels[1] + decoded.pixels[2] / 256 - 32768;
  56 |   assert.equal(elev, 2200);
  57 | });
  58 | 
  59 | test("computeBoundsForCenter and gridToLatLng/latLngToGrid roundtrip for any Earth location", () => {
  60 |   const bounds = computeBoundsForCenter(34.0489, -118.526, 3.2);
  61 |   assert.ok(bounds.north > bounds.south);
  62 |   assert.ok(bounds.east > bounds.west);
  63 |   const ll = gridToLatLng(20, 41, bounds);
  64 |   const back = latLngToGrid(ll.lat, ll.lng, bounds);
  65 |   assert.deepEqual(back, { row: 20, col: 41 });
  66 |   assert.equal(latLngToGrid(0, 0, bounds), null);
  67 | });
  68 | 
  69 | test("snapScenarioToDataset moves ignitions off non-burnable cells onto contiguous burnable fuel", () => {
  70 |   const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  71 |   if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  72 |   const ds: DatasetVersion = structuredClone(found);
  73 |   // Force cell (10,10) non-burnable
  74 |   const modified = {
  75 |     ...ds,
  76 |     burnableMask: [...ds.burnableMask],
  77 |     waterSources: [...ds.waterSources],
  78 |   };
  79 |   modified.burnableMask[cellIndex(10, 10)] = 0;
  80 |   modified.waterSources[cellIndex(51, 31)] = 1;
  81 | 
  82 |   const raw = createScenarioConfig({
  83 |     scenarioId: "SCN-SNAP",
  84 |     name: "Snap test",
  85 |     datasetVersionId: modified.datasetVersionId,
  86 |     ignitionCells: [{ row: 10, col: 10 }],
  87 |     durationMinutes: 60,
  88 |     randomSeed: 7,
  89 |     strategyId: "OPTIMISED_L3",
  90 |   });
  91 |   const snapped = snapScenarioToDataset(modified, raw);
  92 |   const ic = snapped.ignitionCells[0];
  93 |   assert.equal(modified.burnableMask[cellIndex(ic.row, ic.col)], 1);
  94 |   const u0 = snapped.units[0];
  95 |   assert.equal(modified.waterSources[cellIndex(u0.startRow, u0.startCol)], 0);
  96 |   assert.notEqual(snapped.configHash, raw.configHash);
  97 | });
  98 | 
```
