// Deterministic seeded PRNG (Mulberry32) and canonical stable hashing.
// Guarantees identical inputs + seed yield bit-exact simulation trajectories across runs.

export interface SeededRng {
  next(): number;
  getState(): number;
  clone(): SeededRng;
}

export function createForkableRng(seed: number, initialState?: number): SeededRng {
  let state = (initialState !== undefined ? initialState : seed) >>> 0;
  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    getState(): number {
      return state >>> 0;
    },
    clone(): SeededRng {
      return createForkableRng(seed, state);
    },
  };
}

export function createSeededRng(seed: number): () => number {
  const rng = createForkableRng(seed);
  return () => rng.next();
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map((item) => stableStringify(item)).join(",") + "]";
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return (
    "{" +
    keys
      .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
      .join(",") +
    "}"
  );
}

// Fast deterministic 64-bit FNV-1a hex digest (browser & Node compatible).
// Server-side manifest exports additionally compute cryptographic SHA-256 digests.
export function deterministicHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const p2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${p1}${p2}`;
}

export function hashObject(value: unknown): string {
  return deterministicHash(stableStringify(value));
}

export function cellIndex(row: number, col: number, width = 64): number {
  return row * width + col;
}

export function inBounds(row: number, col: number, width = 64, height = 64): boolean {
  return row >= 0 && row < height && col >= 0 && col < width;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function round3(val: number): number {
  return Math.round(val * 1000) / 1000;
}
