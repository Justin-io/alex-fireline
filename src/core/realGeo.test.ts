import assert from "node:assert/strict";
import test from "node:test";
import zlib from "node:zlib";
import { computeBoundsForCenter, gridToLatLng, latLngToGrid } from "../lib/geoProjection";
import type { DatasetVersion } from "./contracts";
import { decodePng8Bit, loadCachedRealDatasets } from "../../server/realGeoIngest";
import { createScenarioConfig, snapScenarioToDataset } from "./presets";
import { cellIndex } from "./rng";

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function makeTestRgbPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    const start = y * (width * 3 + 1);
    raw[start] = 0; // filter None
    for (let x = 0; x < width; x++) {
      raw[start + 1 + x * 3] = r;
      raw[start + 2 + x * 3] = g;
      raw[start + 3 + x * 3] = b;
    }
  }
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", zlib.deflateSync(raw)), pngChunk("IEND", Buffer.alloc(0))]);
}

test("decodePng8Bit decodes 8-bit RGB Terrarium elevation tiles accurately", () => {
  // Terrarium encoding for 2200m: 2200 + 32768 = 34968 = 136 * 256 + 152
  const png = makeTestRgbPng(2, 2, 136, 152, 0);
  const decoded = decodePng8Bit(png);
  assert.equal(decoded.width, 2);
  assert.equal(decoded.height, 2);
  assert.equal(decoded.channels, 3);
  const elev = decoded.pixels[0] * 256 + decoded.pixels[1] + decoded.pixels[2] / 256 - 32768;
  assert.equal(elev, 2200);
});

test("computeBoundsForCenter and gridToLatLng/latLngToGrid roundtrip for any Earth location", () => {
  const bounds = computeBoundsForCenter(34.0489, -118.526, 3.2);
  assert.ok(bounds.north > bounds.south);
  assert.ok(bounds.east > bounds.west);
  const ll = gridToLatLng(20, 41, bounds);
  const back = latLngToGrid(ll.lat, ll.lng, bounds);
  assert.deepEqual(back, { row: 20, col: 41 });
  assert.equal(latLngToGrid(0, 0, bounds), null);
});

test("snapScenarioToDataset moves ignitions off non-burnable cells onto contiguous burnable fuel", () => {
  const found = loadCachedRealDatasets().find((d) => d.datasetVersionId === "REAL-NILGIRIS-2026");
  if (!found) throw new Error("Real Nilgiris dataset missing from storage/datasets/real");
  const ds: DatasetVersion = structuredClone(found);
  // Force cell (10,10) non-burnable
  const modified = {
    ...ds,
    burnableMask: [...ds.burnableMask],
    waterSources: [...ds.waterSources],
  };
  modified.burnableMask[cellIndex(10, 10)] = 0;
  modified.waterSources[cellIndex(51, 31)] = 1;

  const raw = createScenarioConfig({
    scenarioId: "SCN-SNAP",
    name: "Snap test",
    datasetVersionId: modified.datasetVersionId,
    ignitionCells: [{ row: 10, col: 10 }],
    durationMinutes: 60,
    randomSeed: 7,
    strategyId: "OPTIMISED_L3",
  });
  const snapped = snapScenarioToDataset(modified, raw);
  const ic = snapped.ignitionCells[0];
  assert.equal(modified.burnableMask[cellIndex(ic.row, ic.col)], 1);
  const u0 = snapped.units[0];
  assert.equal(modified.waterSources[cellIndex(u0.startRow, u0.startCol)], 0);
  assert.notEqual(snapped.configHash, raw.configHash);
});
