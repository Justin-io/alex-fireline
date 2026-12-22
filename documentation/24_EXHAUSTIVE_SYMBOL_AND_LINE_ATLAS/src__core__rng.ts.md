# Line-by-Line Atlas: `src/core/rng.ts`

- **File**: [`src/core/rng.ts`](../../src/core/rng.ts)
- **Total Lines**: `91`
- **Imports**: `0` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `10` · **Constants**: `0`



## Imports
*(none)*

## Types, Interfaces & Enums
### export interface `SeededRng` (`L4–L8`)
- **Comment**: Deterministic seeded PRNG (Mulberry32) and canonical stable hashing. Guarantees identical inputs + seed yield bit-exact simulation trajectories across runs.
- **Body (3 lines)**: `next(): number;`, `getState(): number;`, `clone(): SeededRng;`

## Function, Class & Component Breakdown
### export function `createForkableRng` (`L10–L26`, 17 lines)
```ts
export function createForkableRng(seed: number, initialState?: number): SeededRng
```
- **Calls**: `clone`, `createForkableRng`, `getState`, `imul`, `next`

### export function `createSeededRng` (`L28–L31`, 4 lines)
```ts
export function createSeededRng(seed: number): () => number
```
- **Calls**: `createForkableRng`, `next`

### export function `stableStringify` (`L33–L49`, 17 lines)
```ts
export function stableStringify(value: unknown): string
```
- **Calls**: `isArray`, `join`, `keys`, `map`, `sort`, `stableStringify`, `stringify`

### export function `deterministicHash` (`L53–L66`, 14 lines)
```ts
export function deterministicHash(input: string): string
```
- **Comment**: Fast deterministic 64-bit FNV-1a hex digest (browser & Node compatible). Server-side manifest exports additionally compute cryptographic SHA-256 digests.
- **Calls**: `charCodeAt`, `imul`, `padStart`, `toString`

### export function `hashObject` (`L68–L70`, 3 lines)
```ts
export function hashObject(value: unknown): string
```
- **Calls**: `deterministicHash`, `stableStringify`

### export function `cellIndex` (`L72–L74`, 3 lines)
```ts
export function cellIndex(row: number, col: number, width = 64): number
```
- **Calls**: *(none)*

### export function `inBounds` (`L76–L78`, 3 lines)
```ts
export function inBounds(row: number, col: number, width = 64, height = 64): boolean
```
- **Calls**: *(none)*

### export function `clamp` (`L80–L82`, 3 lines)
```ts
export function clamp(val: number, min: number, max: number): number
```
- **Calls**: `max`, `min`

### export function `round2` (`L84–L86`, 3 lines)
```ts
export function round2(val: number): number
```
- **Calls**: `round`

### export function `round3` (`L88–L90`, 3 lines)
```ts
export function round3(val: number): number
```
- **Calls**: `round`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Deterministic seeded PRNG (Mulberry32) and canonical stable hashing.
   2 | // Guarantees identical inputs + seed yield bit-exact simulation trajectories across runs.
   3 | 
   4 | export interface SeededRng {
   5 |   next(): number;
   6 |   getState(): number;
   7 |   clone(): SeededRng;
   8 | }
   9 | 
  10 | export function createForkableRng(seed: number, initialState?: number): SeededRng {
  11 |   let state = (initialState !== undefined ? initialState : seed) >>> 0;
  12 |   return {
  13 |     next(): number {
  14 |       state = (state + 0x6d2b79f5) >>> 0;
  15 |       let t = Math.imul(state ^ (state >>> 15), 1 | state);
  16 |       t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  17 |       return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  18 |     },
  19 |     getState(): number {
  20 |       return state >>> 0;
  21 |     },
  22 |     clone(): SeededRng {
  23 |       return createForkableRng(seed, state);
  24 |     },
  25 |   };
  26 | }
  27 | 
  28 | export function createSeededRng(seed: number): () => number {
  29 |   const rng = createForkableRng(seed);
  30 |   return () => rng.next();
  31 | }
  32 | 
  33 | export function stableStringify(value: unknown): string {
  34 |   if (value === null || typeof value !== "object") {
  35 |     return JSON.stringify(value);
  36 |   }
  37 |   if (Array.isArray(value)) {
  38 |     return "[" + value.map((item) => stableStringify(item)).join(",") + "]";
  39 |   }
  40 |   const obj = value as Record<string, unknown>;
  41 |   const keys = Object.keys(obj).sort();
  42 |   return (
  43 |     "{" +
  44 |     keys
  45 |       .map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
  46 |       .join(",") +
  47 |     "}"
  48 |   );
  49 | }
  50 | 
  51 | // Fast deterministic 64-bit FNV-1a hex digest (browser & Node compatible).
  52 | // Server-side manifest exports additionally compute cryptographic SHA-256 digests.
  53 | export function deterministicHash(input: string): string {
  54 |   let h1 = 0x811c9dc5;
  55 |   let h2 = 0x811c9dc5;
  56 |   for (let i = 0; i < input.length; i++) {
  57 |     const ch = input.charCodeAt(i);
  58 |     h1 ^= ch;
  59 |     h1 = Math.imul(h1, 0x01000193);
  60 |     h2 ^= ch ^ (i & 0xff);
  61 |     h2 = Math.imul(h2, 0x01000193);
  62 |   }
  63 |   const p1 = (h1 >>> 0).toString(16).padStart(8, "0");
  64 |   const p2 = (h2 >>> 0).toString(16).padStart(8, "0");
  65 |   return `${p1}${p2}`;
  66 | }
  67 | 
  68 | export function hashObject(value: unknown): string {
  69 |   return deterministicHash(stableStringify(value));
  70 | }
  71 | 
  72 | export function cellIndex(row: number, col: number, width = 64): number {
  73 |   return row * width + col;
  74 | }
  75 | 
  76 | export function inBounds(row: number, col: number, width = 64, height = 64): boolean {
  77 |   return row >= 0 && row < height && col >= 0 && col < width;
  78 | }
  79 | 
  80 | export function clamp(val: number, min: number, max: number): number {
  81 |   return Math.max(min, Math.min(max, val));
  82 | }
  83 | 
  84 | export function round2(val: number): number {
  85 |   return Math.round(val * 100) / 100;
  86 | }
  87 | 
  88 | export function round3(val: number): number {
  89 |   return Math.round(val * 1000) / 1000;
  90 | }
  91 | 
```
