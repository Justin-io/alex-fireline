// Browser WebGPU Dataset & Fire-Physics Compute Engine (zero mock data).
// Uploads the active 64x64 real DatasetVersion arrays into GPU storage buffers and
// computes risk, directional ROS (m/min), and Byram intensity (kW/m) across all
// 4,096 cells in parallel via a single WGSL compute pass.
// Automatically falls back to parity CPU Float32Array math when WebGPU is unavailable
// or loses its device, and uses low-power preference on mobile devices.

import {
  type DatasetVersion,
  FUEL_MODELS,
  GRID_HEIGHT,
  GRID_WIDTH,
  TOTAL_CELLS,
} from "../core/contracts";

export interface WebGpuWeatherInput {
  temperatureC: number;
  relativeHumidityPct: number;
  windSpeedMps: number;
  windFromDeg: number;
  fuelMoistureMultiplier: number;
}

export interface WebGpuComputeSummary {
  backend: "webgpu" | "cpu";
  adapterName: string;
  datasetVersionId: string;
  totalCells: number;
  burnableCells: number;
  highRiskCells: number;
  meanRisk: number;
  maxRisk: number;
  peakRosMPerMin: number;
  peakIntensityKwM: number;
  uploadedBytes: number;
  computeMs: number;
  isMobileProfile: boolean;
  fallbackReason: string | null;
}

export interface WebGpuComputeResult {
  risk: number[];
  rosMPerMin: Float32Array;
  intensityKwM: Float32Array;
  summary: WebGpuComputeSummary;
}

// Narrow local WebGPU type declarations so strict tsc passes without extra @webgpu/types dep.
interface GpuBufferLike {
  mapAsync(mode: number): Promise<void>;
  getMappedRange(): ArrayBuffer;
  unmap(): void;
  destroy(): void;
}
interface GpuDeviceLike {
  lost: Promise<{ message?: string }>;
  createBuffer(desc: { size: number; usage: number }): GpuBufferLike;
  createShaderModule(desc: { code: string }): {
    getCompilationInfo?: () => Promise<{ messages: Array<{ type: string; message: string }> }>;
  };
  createComputePipelineAsync(desc: {
    layout: "auto";
    compute: { module: unknown; entryPoint: string };
  }): Promise<{ getBindGroupLayout(index: number): unknown }>;
  createBindGroup(desc: {
    layout: unknown;
    entries: Array<{ binding: number; resource: { buffer: GpuBufferLike } }>;
  }): unknown;
  createCommandEncoder(): {
    beginComputePass(): {
      setPipeline(pipeline: unknown): void;
      setBindGroup(index: number, bg: unknown): void;
      dispatchWorkgroups(x: number, y?: number, z?: number): void;
      end(): void;
    };
    copyBufferToBuffer(
      src: GpuBufferLike,
      srcOffset: number,
      dst: GpuBufferLike,
      dstOffset: number,
      size: number,
    ): void;
    finish(): unknown;
  };
  queue: {
    writeBuffer(buffer: GpuBufferLike, offset: number, data: ArrayBufferView): void;
    submit(commandBuffers: unknown[]): void;
  };
  destroy(): void;
}
interface GpuAdapterLike {
  requestDevice(): Promise<GpuDeviceLike>;
  info?: { vendor?: string; architecture?: string; description?: string; device?: string };
}
interface NavigatorGpuLike {
  requestAdapter(opts?: { powerPreference?: "low-power" | "high-performance" }): Promise<GpuAdapterLike | null>;
}

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
} as const;
const GPU_MAP_READ = 0x0001;

const DEG2RAD = Math.PI / 180;
const FLOAT_BYTES = TOTAL_CELLS * 4;
const UNIFORM_BYTES = 32; // 8 x f32 (16-byte aligned)

const WGSL_FIRE_FIELDS = /* wgsl */ `
struct Params {
  width: f32,
  height: f32,
  temperatureC: f32,
  relativeHumidityPct: f32,
  windSpeedMps: f32,
  windFromDeg: f32,
  fuelMoistureMultiplier: f32,
  _pad: f32,
};

@group(0) @binding(0) var<uniform> u: Params;
@group(0) @binding(1) var<storage, read> slopeDeg: array<f32>;
@group(0) @binding(2) var<storage, read> aspectDeg: array<f32>;
@group(0) @binding(3) var<storage, read> fuelMoisture: array<f32>;
@group(0) @binding(4) var<storage, read> fuelLoad: array<f32>;
@group(0) @binding(5) var<storage, read> burnableMask: array<f32>;
@group(0) @binding(6) var<storage, read> baseRos: array<f32>;
@group(0) @binding(7) var<storage, read> extMoisture: array<f32>;
@group(0) @binding(8) var<storage, read> heatContent: array<f32>;
@group(0) @binding(9) var<storage, read_write> outRisk: array<f32>;
@group(0) @binding(10) var<storage, read_write> outRos: array<f32>;
@group(0) @binding(11) var<storage, read_write> outIntensity: array<f32>;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let w = u32(u.width);
  let h = u32(u.height);
  if (gid.x >= w || gid.y >= h) {
    return;
  }
  let idx = gid.y * w + gid.x;
  if (burnableMask[idx] < 0.5) {
    outRisk[idx] = 0.0;
    outRos[idx] = 0.0;
    outIntensity[idx] = 0.0;
    return;
  }

  let deg2rad = 0.017453292519943295;
  let extM = max(0.08, extMoisture[idx]);
  let moisture = clamp(fuelMoisture[idx] * u.fuelMoistureMultiplier, 0.04, 1.0);
  let moistureRisk = clamp(1.0 - moisture / extM, 0.0, 1.0);
  let slope = clamp(slopeDeg[idx], 0.0, 65.0);
  let slopeRisk = clamp(slope / 38.0, 0.0, 1.0);
  let aspectSolar = (cos((aspectDeg[idx] - 215.0) * deg2rad) + 1.0) * 0.5;
  let bRos = max(0.0, baseRos[idx]);
  let fuelRisk = clamp(bRos / 9.0, 0.0, 1.0);
  let windSpd = max(0.0, u.windSpeedMps);
  let weatherRisk = clamp(
    ((u.temperatureC - 15.0) / 28.0) * 0.4 +
    (1.0 - clamp(u.relativeHumidityPct, 0.0, 100.0) / 100.0) * 0.35 +
    clamp(windSpd / 16.0, 0.0, 1.0) * 0.25,
    0.0,
    1.0
  );
  let riskVal = clamp(
    0.34 * moistureRisk + 0.24 * fuelRisk + 0.16 * slopeRisk + 0.18 * weatherRisk + 0.08 * aspectSolar,
    0.0,
    1.0
  );

  let windToDeg = u.windFromDeg + 180.0;
  let windAlign = (cos((aspectDeg[idx] - windToDeg) * deg2rad) + 1.0) * 0.5;
  let windFactor = 1.0 + pow(windSpd * 0.28, 1.35) * (0.45 + 0.55 * windAlign);
  let tanSlope = tan(slope * deg2rad);
  let slopeFactor = 1.0 + 3.2 * pow(max(0.0, tanSlope), 1.4) * (0.4 + 0.6 * windAlign);
  let damp = clamp(1.0 - pow(moisture / extM, 1.6), 0.08, 1.0);
  let rosVal = max(0.0, bRos * damp * windFactor * slopeFactor);
  let intensityVal = max(0.0, max(0.0, heatContent[idx]) * max(0.0, fuelLoad[idx]) * (rosVal / 60.0));

  outRisk[idx] = riskVal;
  outRos[idx] = rosVal;
  outIntensity[idx] = intensityVal;
}
`;

export function isMobileProfile(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.matchMedia?.("(pointer: coarse)")?.matches === true ||
      window.innerWidth < 768
    );
  } catch {
    return false;
  }
}

function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return v < min ? min : v > max ? max : v;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

interface PackedDatasetArrays {
  slopeDeg: Float32Array;
  aspectDeg: Float32Array;
  fuelMoisture: Float32Array;
  fuelLoad: Float32Array;
  burnableMask: Float32Array;
  baseRos: Float32Array;
  extMoisture: Float32Array;
  heatContent: Float32Array;
}

function packDatasetArrays(dataset: DatasetVersion): PackedDatasetArrays {
  const slopeDeg = new Float32Array(TOTAL_CELLS);
  const aspectDeg = new Float32Array(TOTAL_CELLS);
  const fuelMoisture = new Float32Array(TOTAL_CELLS);
  const fuelLoad = new Float32Array(TOTAL_CELLS);
  const burnableMask = new Float32Array(TOTAL_CELLS);
  const baseRos = new Float32Array(TOTAL_CELLS);
  const extMoisture = new Float32Array(TOTAL_CELLS);
  const heatContent = new Float32Array(TOTAL_CELLS);

  for (let i = 0; i < TOTAL_CELLS; i++) {
    slopeDeg[i] = Number.isFinite(dataset.slopeDeg[i]) ? dataset.slopeDeg[i] : 0;
    aspectDeg[i] = Number.isFinite(dataset.aspectDeg[i]) ? dataset.aspectDeg[i] : 0;
    fuelMoisture[i] = Number.isFinite(dataset.fuelMoisture[i]) ? dataset.fuelMoisture[i] : 0.25;
    fuelLoad[i] = Number.isFinite(dataset.fuelLoad[i]) ? dataset.fuelLoad[i] : 0;
    burnableMask[i] = dataset.burnableMask[i] === 1 ? 1 : 0;
    const fuel = FUEL_MODELS[dataset.vegetation[i]];
    baseRos[i] = fuel?.baseRosMPerMin ?? 0;
    extMoisture[i] = fuel?.extinctionMoisture ?? 0.2;
    heatContent[i] = fuel?.heatContentKjPerKg ?? 0;
  }

  return {
    slopeDeg,
    aspectDeg,
    fuelMoisture,
    fuelLoad,
    burnableMask,
    baseRos,
    extMoisture,
    heatContent,
  };
}

function summarizeFields(
  riskArr: Float32Array,
  rosArr: Float32Array,
  intensityArr: Float32Array,
  burnableMask: Float32Array,
  meta: Omit<
    WebGpuComputeSummary,
    "totalCells" | "burnableCells" | "highRiskCells" | "meanRisk" | "maxRisk" | "peakRosMPerMin" | "peakIntensityKwM"
  >,
): WebGpuComputeResult {
  const risk = new Array<number>(TOTAL_CELLS);
  let burnableCells = 0;
  let highRiskCells = 0;
  let sumRisk = 0;
  let maxRisk = 0;
  let peakRos = 0;
  let peakInt = 0;

  for (let i = 0; i < TOTAL_CELLS; i++) {
    const r = round3(clampNum(riskArr[i], 0, 1));
    risk[i] = r;
    if (burnableMask[i] >= 0.5) {
      burnableCells++;
      sumRisk += r;
      if (r > maxRisk) maxRisk = r;
      if (r >= 0.65) highRiskCells++;
    }
    const ros = Number.isFinite(rosArr[i]) && rosArr[i] > 0 ? rosArr[i] : 0;
    const inten = Number.isFinite(intensityArr[i]) && intensityArr[i] > 0 ? intensityArr[i] : 0;
    if (ros > peakRos) peakRos = ros;
    if (inten > peakInt) peakInt = inten;
  }

  return {
    risk,
    rosMPerMin: rosArr,
    intensityKwM: intensityArr,
    summary: {
      ...meta,
      totalCells: TOTAL_CELLS,
      burnableCells,
      highRiskCells,
      meanRisk: burnableCells > 0 ? round3(sumRisk / burnableCells) : 0,
      maxRisk: round3(maxRisk),
      peakRosMPerMin: Math.round(peakRos * 100) / 100,
      peakIntensityKwM: Math.round(peakInt),
    },
  };
}

/** Deterministic CPU parity implementation matching the WGSL shader math exactly. */
export function computeDatasetFieldsCpu(
  dataset: DatasetVersion,
  weather: WebGpuWeatherInput,
  fallbackReason: string | null = null,
  packedOverride?: PackedDatasetArrays,
): WebGpuComputeResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const packed = packedOverride ?? packDatasetArrays(dataset);
  const riskArr = new Float32Array(TOTAL_CELLS);
  const rosArr = new Float32Array(TOTAL_CELLS);
  const intensityArr = new Float32Array(TOTAL_CELLS);

  const tempC = Number.isFinite(weather.temperatureC) ? weather.temperatureC : 25;
  const rhPct = clampNum(weather.relativeHumidityPct, 0, 100);
  const windSpd = Math.max(0, Number.isFinite(weather.windSpeedMps) ? weather.windSpeedMps : 0);
  const windFromDeg = Number.isFinite(weather.windFromDeg) ? weather.windFromDeg : 0;
  const windToDeg = windFromDeg + 180;
  const mult = clampNum(weather.fuelMoistureMultiplier, 0.1, 4.0);
  const weatherRisk = clampNum(
    ((tempC - 15) / 28) * 0.4 +
      (1 - rhPct / 100) * 0.35 +
      clampNum(windSpd / 16, 0, 1) * 0.25,
    0,
    1,
  );

  for (let i = 0; i < TOTAL_CELLS; i++) {
    if (packed.burnableMask[i] < 0.5) continue;
    const extM = Math.max(0.08, packed.extMoisture[i]);
    const moisture = clampNum(packed.fuelMoisture[i] * mult, 0.04, 1.0);
    const moistureRisk = clampNum(1 - moisture / extM, 0, 1);
    const slope = clampNum(packed.slopeDeg[i], 0, 65);
    const slopeRisk = clampNum(slope / 38, 0, 1);
    const aspectSolar = (Math.cos((packed.aspectDeg[i] - 215) * DEG2RAD) + 1) * 0.5;
    const bRos = Math.max(0, packed.baseRos[i]);
    const fuelRisk = clampNum(bRos / 9, 0, 1);
    riskArr[i] = clampNum(
      0.34 * moistureRisk + 0.24 * fuelRisk + 0.16 * slopeRisk + 0.18 * weatherRisk + 0.08 * aspectSolar,
      0,
      1,
    );

    const windAlign = (Math.cos((packed.aspectDeg[i] - windToDeg) * DEG2RAD) + 1) * 0.5;
    const windFactor = 1 + Math.pow(windSpd * 0.28, 1.35) * (0.45 + 0.55 * windAlign);
    const tanSlope = Math.max(0, Math.tan(slope * DEG2RAD));
    const slopeFactor = 1 + 3.2 * Math.pow(tanSlope, 1.4) * (0.4 + 0.6 * windAlign);
    const damp = clampNum(1 - Math.pow(moisture / extM, 1.6), 0.08, 1);
    const rosVal = Math.max(0, bRos * damp * windFactor * slopeFactor);
    rosArr[i] = rosVal;
    intensityArr[i] = Math.max(0, Math.max(0, packed.heatContent[i]) * Math.max(0, packed.fuelLoad[i]) * (rosVal / 60));
  }

  const dt = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  return summarizeFields(riskArr, rosArr, intensityArr, packed.burnableMask, {
    backend: "cpu",
    adapterName: "JS Float32Array Parity Engine",
    datasetVersionId: dataset.datasetVersionId,
    uploadedBytes: FLOAT_BYTES * 8,
    computeMs: Math.round(dt * 100) / 100,
    isMobileProfile: isMobileProfile(),
    fallbackReason,
  });
}

export class WebGpuDatasetEngine {
  private device: GpuDeviceLike | null = null;
  private pipeline: { getBindGroupLayout(index: number): unknown } | null = null;
  private adapterName = "Unavailable";
  private initPromise: Promise<boolean> | null = null;
  private fallbackReason: string | null = null;
  private disposed = false;
  private uploadedDatasetKey: string | null = null;
  private packedCache: PackedDatasetArrays | null = null;
  private generation = 0;

  private bufParams: GpuBufferLike | null = null;
  private inputBuffers: GpuBufferLike[] = [];
  private outputBuffers: GpuBufferLike[] = [];
  private readBuffers: GpuBufferLike[] = [];
  private bindGroup: unknown = null;

  private async ensureGpuReady(): Promise<boolean> {
    if (this.disposed) return false;
    if (this.device && this.pipeline) return true;
    if (this.fallbackReason) return false;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const nav = typeof navigator !== "undefined" ? (navigator as unknown as { gpu?: NavigatorGpuLike }) : null;
        if (!nav?.gpu) {
          this.fallbackReason = "WebGPU API unavailable in this browser";
          return false;
        }
        const mobile = isMobileProfile();
        const adapter = await nav.gpu.requestAdapter({
          powerPreference: mobile ? "low-power" : "high-performance",
        });
        if (!adapter) {
          this.fallbackReason = "No WebGPU adapter exposed";
          return false;
        }
        const info = adapter.info;
        const label = [info?.vendor, info?.architecture, info?.description || info?.device]
          .filter(Boolean)
          .join(" ");
        this.adapterName = label || (mobile ? "Mobile WebGPU Adapter" : "WebGPU Adapter");

        const device = await adapter.requestDevice();
        if (this.disposed) {
          device.destroy();
          return false;
        }
        device.lost
          .then((lost) => {
            if (!this.disposed) {
              this.releaseBuffers();
              this.device = null;
              this.pipeline = null;
              this.fallbackReason = lost.message || "WebGPU device lost";
            }
          })
          .catch(() => {
            // Ignore device-lost promise rejection during teardown
          });

        const shader = device.createShaderModule({ code: WGSL_FIRE_FIELDS });
        if (shader.getCompilationInfo) {
          const comp = await shader.getCompilationInfo();
          const err = comp.messages.find((m) => m.type === "error");
          if (err) {
            device.destroy();
            this.fallbackReason = `WGSL compile error: ${err.message}`;
            return false;
          }
        }

        const pipeline = await device.createComputePipelineAsync({
          layout: "auto",
          compute: { module: shader, entryPoint: "main" },
        });

        this.device = device;
        this.pipeline = pipeline;
        return true;
      } catch (err) {
        this.fallbackReason = err instanceof Error ? err.message : "WebGPU initialization failed";
        return false;
      }
    })();

    return this.initPromise;
  }

  private releaseBuffers(): void {
    this.bufParams?.destroy();
    this.bufParams = null;
    for (const b of this.inputBuffers) b.destroy();
    for (const b of this.outputBuffers) b.destroy();
    for (const b of this.readBuffers) b.destroy();
    this.inputBuffers = [];
    this.outputBuffers = [];
    this.readBuffers = [];
    this.bindGroup = null;
    this.uploadedDatasetKey = null;
  }

  private ensureBuffersUploaded(dataset: DatasetVersion, packed: PackedDatasetArrays): void {
    const device = this.device!;
    const pipeline = this.pipeline!;
    const key = `${dataset.datasetVersionId}:${dataset.gridSpec.gridHash}`;
    if (this.uploadedDatasetKey === key && this.bindGroup) return;

    this.releaseBuffers();
    this.bufParams = device.createBuffer({
      size: UNIFORM_BYTES,
      usage: GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST,
    });

    const arrays = [
      packed.slopeDeg,
      packed.aspectDeg,
      packed.fuelMoisture,
      packed.fuelLoad,
      packed.burnableMask,
      packed.baseRos,
      packed.extMoisture,
      packed.heatContent,
    ];
    this.inputBuffers = arrays.map((arr) => {
      const buf = device.createBuffer({
        size: FLOAT_BYTES,
        usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_DST,
      });
      device.queue.writeBuffer(buf, 0, arr);
      return buf;
    });

    this.outputBuffers = [0, 1, 2].map(() =>
      device.createBuffer({
        size: FLOAT_BYTES,
        usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC,
      }),
    );
    this.readBuffers = [0, 1, 2].map(() =>
      device.createBuffer({
        size: FLOAT_BYTES,
        usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST,
      }),
    );

    const entries: Array<{ binding: number; resource: { buffer: GpuBufferLike } }> = [
      { binding: 0, resource: { buffer: this.bufParams } },
      ...this.inputBuffers.map((buf, i) => ({ binding: i + 1, resource: { buffer: buf } })),
      ...this.outputBuffers.map((buf, i) => ({ binding: i + 9, resource: { buffer: buf } })),
    ];
    this.bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries,
    });
    this.uploadedDatasetKey = key;
  }

  async uploadAndCompute(
    dataset: DatasetVersion,
    weather: WebGpuWeatherInput,
  ): Promise<WebGpuComputeResult | null> {
    if (this.disposed) return null;
    const gen = ++this.generation;
    const dsKey = `${dataset.datasetVersionId}:${dataset.gridSpec.gridHash}`;
    if (!this.packedCache || this.uploadedDatasetKey !== dsKey) {
      this.packedCache = packDatasetArrays(dataset);
    }
    const packed = this.packedCache;

    const gpuOk = await this.ensureGpuReady();
    if (this.disposed || gen !== this.generation) return null;

    if (!gpuOk || !this.device || !this.pipeline) {
      return computeDatasetFieldsCpu(dataset, weather, this.fallbackReason, packed);
    }

    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      this.ensureBuffersUploaded(dataset, packed);
      const uniforms = new Float32Array([
        GRID_WIDTH,
        GRID_HEIGHT,
        Number.isFinite(weather.temperatureC) ? weather.temperatureC : 25,
        clampNum(weather.relativeHumidityPct, 0, 100),
        Math.max(0, Number.isFinite(weather.windSpeedMps) ? weather.windSpeedMps : 0),
        Number.isFinite(weather.windFromDeg) ? weather.windFromDeg : 0,
        clampNum(weather.fuelMoistureMultiplier, 0.1, 4.0),
        0,
      ]);
      this.device.queue.writeBuffer(this.bufParams!, 0, uniforms);

      const encoder = this.device.createCommandEncoder();
      const pass = encoder.beginComputePass();
      pass.setPipeline(this.pipeline);
      pass.setBindGroup(0, this.bindGroup);
      pass.dispatchWorkgroups(Math.ceil(GRID_WIDTH / 8), Math.ceil(GRID_HEIGHT / 8), 1);
      pass.end();
      for (let i = 0; i < 3; i++) {
        encoder.copyBufferToBuffer(this.outputBuffers[i], 0, this.readBuffers[i], 0, FLOAT_BYTES);
      }
      this.device.queue.submit([encoder.finish()]);

      await Promise.all(this.readBuffers.map((b) => b.mapAsync(GPU_MAP_READ)));
      if (this.disposed || gen !== this.generation) {
        for (const b of this.readBuffers) {
          try {
            b.unmap();
          } catch {
            // Already unmapped or destroyed
          }
        }
        return null;
      }

      const riskOut = new Float32Array(this.readBuffers[0].getMappedRange().slice(0));
      const rosOut = new Float32Array(this.readBuffers[1].getMappedRange().slice(0));
      const intOut = new Float32Array(this.readBuffers[2].getMappedRange().slice(0));
      for (const b of this.readBuffers) b.unmap();

      const dt = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
      return summarizeFields(riskOut, rosOut, intOut, packed.burnableMask, {
        backend: "webgpu",
        adapterName: this.adapterName,
        datasetVersionId: dataset.datasetVersionId,
        uploadedBytes: FLOAT_BYTES * 11 + UNIFORM_BYTES,
        computeMs: Math.round(dt * 100) / 100,
        isMobileProfile: isMobileProfile(),
        fallbackReason: null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "WebGPU dispatch failed";
      this.releaseBuffers();
      this.device = null;
      this.pipeline = null;
      this.fallbackReason = msg;
      return computeDatasetFieldsCpu(dataset, weather, msg, packed);
    }
  }

  dispose(): void {
    this.disposed = true;
    this.generation++;
    this.releaseBuffers();
    this.device?.destroy();
    this.device = null;
    this.pipeline = null;
    this.packedCache = null;
  }
}

export function createWebGpuDatasetEngine(): WebGpuDatasetEngine {
  return new WebGpuDatasetEngine();
}
