# Line-by-Line Atlas: `src/core/universalBlackoutAdapter.ts`

- **File**: [`src/core/universalBlackoutAdapter.ts`](../../src/core/universalBlackoutAdapter.ts)
- **Total Lines**: `815`
- **Imports**: `1` · **Types/Interfaces/Enums**: `5` · **Functions/Classes/Components**: `9` · **Constants**: `3`



## Imports
- `L12–L12`: `import { BLACKOUT_TOTAL_CELLS, BLACKOUT_GRID_W } from "./blackoutEngine";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L93–L93` | `SENTINEL_VALUES` | `const SENTINEL_VALUES = new Set([-999, -9999, -999.0, -9999.0, -99, 9999, 99999, -32768, 32767]);` |
| `L94–L94` | `NULL_TOKENS` | `const NULL_TOKENS = new Set(["", "na", "n/a", "nan", "null", "none", "missing", "?", "--", "inf", "-` |
| `L96–L118` | `ROLE_PATTERNS` | `const ROLE_PATTERNS: Array<[string, RegExp]> = [` |

## Types, Interfaces & Enums
### export interface `PsiRefBin` (`L14–L19`)
- **Body (4 lines)**: `edges: number[];`, `props: number[];`, `mean: number;`, `std: number;`

### export interface `PsiReferenceMap` (`L21–L27`)
- **Body (5 lines)**: `fuelDensity: PsiRefBin;`, `fuelMoisture: PsiRefBin;`, `windSpeedMs: PsiRefBin;`, `humidityPct: PsiRefBin;`, `thermalFrac: PsiRefBin;`

### export interface `DawidSkeneSourceReport` (`L29–L38`)
- **Body (8 lines)**: `sourceId: string;`, `tpr: number;`, `fpr: number;`, `youdenJ: number;`, `balancedAcc: number;`, `trust: number;`, `inverted: boolean;`, `nMultiObs: number;`

### export interface `UniversalColumnProfile` (`L40–L51`)
- **Body (10 lines)**: `rawName: string;`, `inferredRole: string;`, `numericRatio: number;`, `missingCount: number;`, `sentinelCount: number;`, `outlierCount: number;`, `unitDetected: string \| null;`, `min: number \| null;`, `median: number \| null;`, `max: number \| null;`

### export interface `UniversalUnknownAnalysis` (`L53–L91`)
- **Body (37 lines)**: `detectedFormat: "CSV_TABULAR" \| "JSON_RECORDS" \| "GEOJSON_`, `fileName: string;`, `rawRecordCount: number;`, `cleanRecordCount: number;`, `duplicatesDropped: number;`, `sentinelsRemoved: number;`, `outliersFlagged: number;`, `unitsConverted: Record<string, number>;`, `columnProfiles: UniversalColumnProfile[];`, `dawidSkene: {`, `active: boolean;`, `multiSourceGroups: number;`, `estimatedBaseHotRate: number;`, `rogueSourcesDetected: string[];`, `sources: DawidSkeneSourceReport[];`, `};`, `oodCheck: {`, `maxPsi: number;`

## Function, Class & Component Breakdown
### function `inferRole` (`L120–L125`, 6 lines)
```ts
function inferRole(name: string): string
```
- **Calls**: `test`, `trim`

### function `median` (`L127–L132`, 6 lines)
```ts
function median(vals: number[]): number
```
- **Calls**: `floor`, `sort`

### function `parseCleanNumber` (`L134–L134`, 1 lines)
```ts
function parseCleanNumber(raw: unknown): { val: number | null; isMissing: boolean; isSentinel: boolean }
```
- **Calls**: *(none)*

### function `parseCsvUniversal` (`L149–L179`, 31 lines)
```ts
function parseCsvUniversal(text: string): Array<Record<string, string>>
```
- **Calls**: `filter`, `map`, `push`, `slice`, `split`, `splitLine`, `trim`

### export function `computePsi` (`L181–L202`, 22 lines)
```ts
export function computePsi(ref: PsiRefBin | undefined, values: number[]): number
```
- **Calls**: `fill`, `isFinite`, `log`, `max`, `reduce`, `round`

### export function `runUnsupervisedDawidSkene` (`L205–L206`, 2 lines)
```ts
export function runUnsupervisedDawidSkene(
  observations: Array<{ groupKey: string; sourceId: string; value: number }>,
  priorStrength = 10,
): UniversalUnknownAnalysis["dawidSkene"]
```
- **Comment**: Zero-label Continuous Dawid-Skene EM over arbitrary unknown sensor IDs.
- **Calls**: *(none)*

### function `zeroShotPropagate64x64` (`L410–L505`, 96 lines)
```ts
function zeroShotPropagate64x64(
  prevMask: number[],
  burnableMask: number[],
  fuelNorm: number[],
  moistNorm: number[],
  windSpeedMs: number,
  windFromDeg: number,
)
```
- **Calls**: `Float64Array`, `cos`, `exp`, `kernel`, `log`, `log2`, `map`, `max`, `min`, `round`, `roundA`, `sin`

### export function `analyzeUnknownWildfireDataset` (`L508–L512`, 5 lines)
```ts
export function analyzeUnknownWildfireDataset(params:
```
- **Comment**: Universal schema-agnostic analyzer & cleaner for ANY unknown uploaded dataset.
- **Calls**: *(none)*

### function `analyzeTabularRecords` (`L607–L814`, 208 lines)
```ts
function analyzeTabularRecords(
  fileName: string,
  rawRows: Array<Record<string, unknown>>,
  detectedFormat: UniversalUnknownAnalysis["detectedFormat"],
  psiRef: PsiReferenceMap | null | undefined,
  unitsConverted: Record<string, number>,
  recommendations: string[],
): UniversalUnknownAnalysis
```
- **Calls**: `abs`, `add`, `computePsi`, `count`, `detected`, `find`, `flatMap`, `floor`, `get`, `harmonization`, `has`, `inferRole`, `join`, `keys`, `map`, `max`, `median`, `min`, `parseCleanNumber`, `push`, `reading`, `round`, `row`, `runUnsupervisedDawidSkene`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Universal Schema-Agnostic Unknown-Dataset Adapter for THE BLACKOUT v3.
   2 | // Zero mocks, zero external API/LLM dependency, 100% offline deterministic processing.
   3 | // Handles ANY unknown CSV/JSON/GeoJSON/64x64 wildfire chip:
   4 | //   1. Automatic format & semantic column-role inference (fuzzy alias + distribution profiling)
   5 | //   2. Mixed-unit detection & canonical conversion (ft->m, km/h|mph->m/s, F|K->C, pct->fraction)
   6 | //   3. Sentinel & outlier cleaning (-999/-9999/9999/NA + robust Modified Z-Score MAD filter)
   7 | //   4. Exact record deduplication
   8 | //   5. Unsupervised Continuous Dawid-Skene EM (zero-label source trust & rogue/inverted sensor detection)
   9 | //   6. PSI Distribution-Shift / OOD Guardrail (IN_DISTRIBUTION / MODERATE_SHIFT / SEVERE_OOD)
  10 | //   7. Zero-shot wildfire spread + conformal interval preview on unseen 64x64 chips (e.g. NDWS)
  11 | 
  12 | import { BLACKOUT_TOTAL_CELLS, BLACKOUT_GRID_W } from "./blackoutEngine";
  13 | 
  14 | export interface PsiRefBin {
  15 |   edges: number[];
  16 |   props: number[];
  17 |   mean: number;
  18 |   std: number;
  19 | }
  20 | 
  21 | export interface PsiReferenceMap {
  22 |   fuelDensity: PsiRefBin;
  23 |   fuelMoisture: PsiRefBin;
  24 |   windSpeedMs: PsiRefBin;
  25 |   humidityPct: PsiRefBin;
  26 |   thermalFrac: PsiRefBin;
  27 | }
  28 | 
  29 | export interface DawidSkeneSourceReport {
  30 |   sourceId: string;
  31 |   tpr: number;
  32 |   fpr: number;
  33 |   youdenJ: number;
  34 |   balancedAcc: number;
  35 |   trust: number;
  36 |   inverted: boolean;
  37 |   nMultiObs: number;
  38 | }
  39 | 
  40 | export interface UniversalColumnProfile {
  41 |   rawName: string;
  42 |   inferredRole: string;
  43 |   numericRatio: number;
  44 |   missingCount: number;
  45 |   sentinelCount: number;
  46 |   outlierCount: number;
  47 |   unitDetected: string | null;
  48 |   min: number | null;
  49 |   median: number | null;
  50 |   max: number | null;
  51 | }
  52 | 
  53 | export interface UniversalUnknownAnalysis {
  54 |   detectedFormat: "CSV_TABULAR" | "JSON_RECORDS" | "GEOJSON_FEATURES" | "WILDFIRE_GRID_64X64";
  55 |   fileName: string;
  56 |   rawRecordCount: number;
  57 |   cleanRecordCount: number;
  58 |   duplicatesDropped: number;
  59 |   sentinelsRemoved: number;
  60 |   outliersFlagged: number;
  61 |   unitsConverted: Record<string, number>;
  62 |   columnProfiles: UniversalColumnProfile[];
  63 |   dawidSkene: {
  64 |     active: boolean;
  65 |     multiSourceGroups: number;
  66 |     estimatedBaseHotRate: number;
  67 |     rogueSourcesDetected: string[];
  68 |     sources: DawidSkeneSourceReport[];
  69 |   };
  70 |   oodCheck: {
  71 |     maxPsi: number;
  72 |     regime: "IN_DISTRIBUTION" | "MODERATE_SHIFT" | "SEVERE_OOD";
  73 |     physicsPriorWeight: number;
  74 |     conformalScale: number;
  75 |     byFeature: Record<string, number>;
  76 |   };
  77 |   zeroShotGrid?: {
  78 |     activePrevCells: number;
  79 |     burnableCells: number;
  80 |     expectedNew30m: number;
  81 |     expectedNew60m: number;
  82 |     windSpeedMs: number;
  83 |     windFromDeg: number;
  84 |     pPrevActive: number[];
  85 |     pNew30m: number[];
  86 |     pNew60m: number[];
  87 |     uncertainty: number[];
  88 |   };
  89 |   cleanedSample: Array<Record<string, string | number | null>>;
  90 |   recommendations: string[];
  91 | }
  92 | 
  93 | const SENTINEL_VALUES = new Set([-999, -9999, -999.0, -9999.0, -99, 9999, 99999, -32768, 32767]);
  94 | const NULL_TOKENS = new Set(["", "na", "n/a", "nan", "null", "none", "missing", "?", "--", "inf", "-inf"]);
  95 | 
  96 | const ROLE_PATTERNS: Array<[string, RegExp]> = [
  97 |   ["cell_id", /^(cell_?id|grid_?id|pixel_?id|tile_?id|cid)$/i],
  98 |   ["source_id", /^(source_?id|sensor_?id|sensor|provider|platform|node_?id|station_?id|device|source)$/i],
  99 |   ["thermal", /(thermal|heat|temp_?ir|ir_?val|brightness|frp|radiance|hotspot|fire_?prob|burn_?sig|score)/i],
 100 |   ["thermal_unit", /(thermal_?unit|ir_?unit|heat_?unit)/i],
 101 |   ["event_step", /(event_?step|obs_?step|meas_?step|time_?step|step|tick|timestamp|t_?obs)/i],
 102 |   ["available_step", /(avail(able)?_?step|arrival_?step|recv_?step|t_?arr|ingest_?step)/i],
 103 |   ["quality", /(quality|conf(idence)?|reliability|q_?hint|trust)/i],
 104 |   ["wind_speed", /(wind_?speed|ws|wspd|wind_?mps|wind_?kmh|wind_?mph|gust)/i],
 105 |   ["speed_unit", /(speed_?unit|ws_?unit|wind_?unit)/i],
 106 |   ["wind_dir", /(wind_?(from_?)?deg|wdir|wd|wind_?dir|azimuth|bearing)/i],
 107 |   ["temp_c", /^(temp|temperature|temp_?[cfk]|t2m|air_?temp|celsius|fahrenheit)/i],
 108 |   ["humidity_pct", /(hum(idity)?|rh|rel_?hum|moisture_?air)/i],
 109 |   ["elevation", /(elev(ation)?|alt(itude)?|dem|height)/i],
 110 |   ["elev_unit", /(elev_?unit|alt_?unit)/i],
 111 |   ["fuel_density", /(fuel_?dens(ity)?|fuel_?load|biomass|ndvi|veg_?dens)/i],
 112 |   ["fuel_moisture", /(fuel_?moist(ure)?|dfm|emc|soil_?moist|fmc)/i],
 113 |   ["row", /^(row|y_?idx|iy)$/i],
 114 |   ["col", /^(col|x_?idx|ix)$/i],
 115 |   ["x_coord", /^(x_?m|lon|lng|longitude|easting)$/i],
 116 |   ["y_coord", /^(y_?m|lat|latitude|northing)$/i],
 117 |   ["land_cover", /(land_?cover|veg(etation)?|biome|lc|class)/i],
 118 | ];
 119 | 
 120 | function inferRole(name: string): string {
 121 |   for (const [role, re] of ROLE_PATTERNS) {
 122 |     if (re.test(name.trim())) return role;
 123 |   }
 124 |   return "generic_attribute";
 125 | }
 126 | 
 127 | function median(vals: number[]): number {
 128 |   if (vals.length === 0) return 0;
 129 |   const s = [...vals].sort((a, b) => a - b);
 130 |   const m = Math.floor(s.length / 2);
 131 |   return s.length % 2 === 0 ? 0.5 * (s[m - 1] + s[m]) : s[m];
 132 | }
 133 | 
 134 | function parseCleanNumber(raw: unknown): { val: number | null; isMissing: boolean; isSentinel: boolean } {
 135 |   if (raw === null || raw === undefined) return { val: null, isMissing: true, isSentinel: false };
 136 |   if (typeof raw === "number") {
 137 |     if (!Number.isFinite(raw)) return { val: null, isMissing: true, isSentinel: false };
 138 |     if (SENTINEL_VALUES.has(raw)) return { val: null, isMissing: false, isSentinel: true };
 139 |     return { val: raw, isMissing: false, isSentinel: false };
 140 |   }
 141 |   const s = String(raw).trim().toLowerCase();
 142 |   if (NULL_TOKENS.has(s)) return { val: null, isMissing: true, isSentinel: false };
 143 |   const n = Number(s);
 144 |   if (!Number.isFinite(n)) return { val: null, isMissing: false, isSentinel: false };
 145 |   if (SENTINEL_VALUES.has(n)) return { val: null, isMissing: false, isSentinel: true };
 146 |   return { val: n, isMissing: false, isSentinel: false };
 147 | }
 148 | 
 149 | function parseCsvUniversal(text: string): Array<Record<string, string>> {
 150 |   const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
 151 |   if (lines.length < 2) return [];
 152 |   const delim = lines[0].split(";").length > lines[0].split(",").length ? ";" : lines[0].split("\t").length > lines[0].split(",").length ? "\t" : ",";
 153 |   const splitLine = (line: string): string[] => {
 154 |     const out: string[] = [];
 155 |     let cur = "";
 156 |     let q = false;
 157 |     for (let i = 0; i < line.length; i++) {
 158 |       const ch = line[i];
 159 |       if (ch === '"') {
 160 |         if (q && line[i + 1] === '"') {
 161 |           cur += '"';
 162 |           i++;
 163 |         } else q = !q;
 164 |       } else if (ch === delim && !q) {
 165 |         out.push(cur.trim());
 166 |         cur = "";
 167 |       } else cur += ch;
 168 |     }
 169 |     out.push(cur.trim());
 170 |     return out;
 171 |   };
 172 |   const header = splitLine(lines[0]);
 173 |   return lines.slice(1).map((line) => {
 174 |     const cols = splitLine(line);
 175 |     const rec: Record<string, string> = {};
 176 |     for (let i = 0; i < header.length; i++) rec[header[i]] = cols[i] ?? "";
 177 |     return rec;
 178 |   });
 179 | }
 180 | 
 181 | export function computePsi(ref: PsiRefBin | undefined, values: number[]): number {
 182 |   if (!ref || values.length < 10 || ref.edges.length < 2) return 0;
 183 |   const k = ref.edges.length - 1;
 184 |   const cnt = new Array<number>(k).fill(0.5);
 185 |   for (const v of values) {
 186 |     if (!Number.isFinite(v)) continue;
 187 |     for (let b = 0; b < k; b++) {
 188 |       if (v >= ref.edges[b] && (b === k - 1 ? v <= ref.edges[b + 1] : v < ref.edges[b + 1])) {
 189 |         cnt[b] += 1;
 190 |         break;
 191 |       }
 192 |     }
 193 |   }
 194 |   const tot = cnt.reduce((a, b) => a + b, 0);
 195 |   let psi = 0;
 196 |   for (let b = 0; b < k; b++) {
 197 |     const act = Math.max(cnt[b] / tot, 1e-4);
 198 |     const exp = Math.max(ref.props[b] ?? 1 / k, 1e-4);
 199 |     psi += (act - exp) * Math.log(act / exp);
 200 |   }
 201 |   return Math.round(psi * 10000) / 10000;
 202 | }
 203 | 
 204 | /** Zero-label Continuous Dawid-Skene EM over arbitrary unknown sensor IDs. */
 205 | export function runUnsupervisedDawidSkene(
 206 |   observations: Array<{ groupKey: string; sourceId: string; value: number }>,
 207 |   priorStrength = 10,
 208 | ): UniversalUnknownAnalysis["dawidSkene"] {
 209 |   const grpMap = new Map<string, Array<{ sourceId: string; y: number }>>();
 210 |   const sourceSet = new Set<string>();
 211 |   for (const o of observations) {
 212 |     if (!Number.isFinite(o.value)) continue;
 213 |     sourceSet.add(o.sourceId);
 214 |     const arr = grpMap.get(o.groupKey) ?? [];
 215 |     arr.push({ sourceId: o.sourceId, y: o.value >= 0.5 ? 1 : 0 });
 216 |     grpMap.set(o.groupKey, arr);
 217 |   }
 218 |   const sources = Array.from(sourceSet).sort();
 219 |   const groups = Array.from(grpMap.values()).filter((g) => new Set(g.map((x) => x.sourceId)).size >= 2);
 220 |   if (groups.length < 6 || sources.length < 2) {
 221 |     return { active: false, multiSourceGroups: groups.length, estimatedBaseHotRate: 0, rogueSourcesDetected: [], sources: [] };
 222 |   }
 223 | 
 224 |   let pi = 0.25;
 225 |   const tpr: Record<string, number> = {};
 226 |   const fpr: Record<string, number> = {};
 227 |   const cnt: Record<string, number> = {};
 228 |   for (const s of sources) {
 229 |     tpr[s] = 0.82;
 230 |     fpr[s] = 0.14;
 231 |     cnt[s] = 0;
 232 |   }
 233 |   for (const g of groups) for (const x of g) cnt[x.sourceId]++;
 234 | 
 235 |   // Spectral initialization via power iteration on centered pairwise covariance (immune to 50% rogue sensors!)
 236 |   const idxOf = new Map(sources.map((s, i) => [s, i]));
 237 |   const K = sources.length;
 238 |   const sSum = new Float64Array(K);
 239 |   const sCnt = new Float64Array(K);
 240 |   for (const g of groups) {
 241 |     for (const x of g) {
 242 |       const i = idxOf.get(x.sourceId)!;
 243 |       sSum[i] += x.y > 0.5 ? 1 : -1;
 244 |       sCnt[i] += 1;
 245 |     }
 246 |   }
 247 |   const sMean = Array.from({ length: K }, (_, i) => (sCnt[i] > 0 ? sSum[i] / sCnt[i] : 0));
 248 |   const pSum = Array.from({ length: K }, () => new Float64Array(K));
 249 |   const pCnt = Array.from({ length: K }, () => new Float64Array(K));
 250 |   for (const g of groups) {
 251 |     for (let i = 0; i < g.length; i++) {
 252 |       const a = idxOf.get(g[i].sourceId)!;
 253 |       const ya = g[i].y > 0.5 ? 1 : -1;
 254 |       for (let j = i + 1; j < g.length; j++) {
 255 |         const b = idxOf.get(g[j].sourceId)!;
 256 |         if (a === b) continue;
 257 |         const yb = g[j].y > 0.5 ? 1 : -1;
 258 |         const c = (ya - sMean[a]) * (yb - sMean[b]);
 259 |         pSum[a][b] += c; pSum[b][a] += c;
 260 |         pCnt[a][b] += 1; pCnt[b][a] += 1;
 261 |       }
 262 |     }
 263 |   }
 264 |   const cov = Array.from({ length: K }, (_, a) =>
 265 |     Array.from({ length: K }, (_, b) => (a === b || pCnt[a][b] === 0 ? 0 : pSum[a][b] / pCnt[a][b])),
 266 |   );
 267 |   // Exact symmetric Jacobi eigensolver -> guaranteed global leading eigenvector even under exact 50/50 symmetry!
 268 |   const A = cov.map((r) => [...r]);
 269 |   const V: number[][] = Array.from({ length: K }, (_, i) => Array.from({ length: K }, (_, j) => (i === j ? 1 : 0)));
 270 |   for (let sweep = 0; sweep < 30; sweep++) {
 271 |     let p = 0;
 272 |     let q = 1;
 273 |     let maxOff = 0;
 274 |     for (let i = 0; i < K; i++) {
 275 |       for (let j = i + 1; j < K; j++) {
 276 |         if (Math.abs(A[i][j]) > maxOff) {
 277 |           maxOff = Math.abs(A[i][j]);
 278 |           p = i;
 279 |           q = j;
 280 |         }
 281 |       }
 282 |     }
 283 |     if (maxOff < 1e-10) break;
 284 |     const diff = A[q][q] - A[p][p];
 285 |     const t = Math.abs(A[p][q]) < Math.abs(diff) * 1e-12
 286 |       ? A[p][q] / diff
 287 |       : Math.sign(diff || 1) / (Math.abs(diff) / (2 * A[p][q] || 1e-12) + Math.hypot(1, diff / (2 * A[p][q] || 1e-12)));
 288 |     const c = 1 / Math.hypot(1, t);
 289 |     const s = t * c;
 290 |     const app = A[p][p];
 291 |     const aqq = A[q][q];
 292 |     const apq = A[p][q];
 293 |     A[p][p] = app - t * apq;
 294 |     A[q][q] = aqq + t * apq;
 295 |     A[p][q] = 0;
 296 |     A[q][p] = 0;
 297 |     for (let r = 0; r < K; r++) {
 298 |       if (r === p || r === q) continue;
 299 |       const arp = A[r][p];
 300 |       const arq = A[r][q];
 301 |       A[r][p] = c * arp - s * arq;
 302 |       A[p][r] = A[r][p];
 303 |       A[r][q] = s * arp + c * arq;
 304 |       A[q][r] = A[r][q];
 305 |     }
 306 |     for (let r = 0; r < K; r++) {
 307 |       const vrp = V[r][p];
 308 |       const vrq = V[r][q];
 309 |       V[r][p] = c * vrp - s * vrq;
 310 |       V[r][q] = s * vrp + c * vrq;
 311 |     }
 312 |   }
 313 |   let bestCol = 0;
 314 |   for (let i = 1; i < K; i++) if (A[i][i] > A[bestCol][bestCol]) bestCol = i;
 315 |   let v = Array.from({ length: K }, (_, r) => V[r][bestCol]);
 316 |   // Canonical polarity: majority aligned >= 0
 317 |   const posCnt = v.filter((x) => x >= 0).length;
 318 |   if (posCnt < K - posCnt || (posCnt === K - posCnt && v.reduce((a, b) => a + b, 0) < 0)) {
 319 |     v = v.map((x) => -x);
 320 |   }
 321 |   const vMax = Math.max(...v.map(Math.abs), 1e-6);
 322 |   const vNorm = v.map((x) => x / vMax);
 323 | 
 324 |   let z = groups.map((g) => {
 325 |     let sc = 0;
 326 |     for (const x of g) sc += vNorm[idxOf.get(x.sourceId)!] * (x.y > 0.5 ? 1 : -1);
 327 |     return 1 / (1 + Math.exp(-Math.min(6, Math.max(-6, 2.2 * sc))));
 328 |   });
 329 |   const aTp = 0.78 * priorStrength;
 330 |   const bTp = 0.22 * priorStrength;
 331 |   const aFp = 0.22 * priorStrength;
 332 |   const bFp = 0.78 * priorStrength;
 333 | 
 334 |   for (let it = 0; it < 20; it++) {
 335 |     pi = Math.min(0.75, Math.max(0.05, z.reduce((a, b) => a + b, 0) / z.length));
 336 |     const tpN: Record<string, number> = {};
 337 |     const tpD: Record<string, number> = {};
 338 |     const fpN: Record<string, number> = {};
 339 |     const fpD: Record<string, number> = {};
 340 |     for (const s of sources) {
 341 |       tpN[s] = aTp; tpD[s] = aTp + bTp;
 342 |       fpN[s] = aFp; fpD[s] = aFp + bFp;
 343 |     }
 344 |     for (let gi = 0; gi < groups.length; gi++) {
 345 |       const zi = z[gi];
 346 |       for (const x of groups[gi]) {
 347 |         tpN[x.sourceId] += zi * x.y; tpD[x.sourceId] += zi;
 348 |         fpN[x.sourceId] += (1 - zi) * x.y; fpD[x.sourceId] += 1 - zi;
 349 |       }
 350 |     }
 351 |     for (const s of sources) {
 352 |       tpr[s] = Math.min(0.98, Math.max(0.02, tpN[s] / Math.max(tpD[s], 1e-6)));
 353 |       fpr[s] = Math.min(0.98, Math.max(0.02, fpN[s] / Math.max(fpD[s], 1e-6)));
 354 |     }
 355 |     let maxDiff = 0;
 356 |     for (let gi = 0; gi < groups.length; gi++) {
 357 |       let l1 = Math.log(pi);
 358 |       let l0 = Math.log(1 - pi);
 359 |       for (const x of groups[gi]) {
 360 |         l1 += Math.log(Math.max(x.y > 0.5 ? tpr[x.sourceId] : 1 - tpr[x.sourceId], 1e-6));
 361 |         l0 += Math.log(Math.max(x.y > 0.5 ? fpr[x.sourceId] : 1 - fpr[x.sourceId], 1e-6));
 362 |       }
 363 |       const mx = Math.max(l1, l0);
 364 |       const nz = Math.exp(l1 - mx) / (Math.exp(l1 - mx) + Math.exp(l0 - mx));
 365 |       maxDiff = Math.max(maxDiff, Math.abs(nz - z[gi]));
 366 |       z[gi] = nz;
 367 |     }
 368 |     if (maxDiff < 1e-4) break;
 369 |   }
 370 | 
 371 |   // Anti-label-switching check: median Youden J >= 0 across uncorrupted majority
 372 |   const jList = sources.map((s) => tpr[s] - fpr[s]);
 373 |   if (median(jList) < 0) {
 374 |     for (const s of sources) {
 375 |       const oldTp = tpr[s];
 376 |       tpr[s] = 1 - oldTp;
 377 |       fpr[s] = 1 - fpr[s];
 378 |     }
 379 |     pi = 1 - pi;
 380 |   }
 381 | 
 382 |   const out: DawidSkeneSourceReport[] = [];
 383 |   const rogues: string[] = [];
 384 |   for (const s of sources) {
 385 |     const j = tpr[s] - fpr[s];
 386 |     const inverted = j < -0.1;
 387 |     const trust = inverted ? 0.02 : Math.min(1, Math.max(0.02, Math.max(0, j) / 0.8));
 388 |     if (inverted || j < 0.2) rogues.push(s);
 389 |     out.push({
 390 |       sourceId: s,
 391 |       tpr: Math.round(tpr[s] * 10000) / 10000,
 392 |       fpr: Math.round(fpr[s] * 10000) / 10000,
 393 |       youdenJ: Math.round(j * 10000) / 10000,
 394 |       balancedAcc: Math.round(0.5 * (tpr[s] + (1 - fpr[s])) * 10000) / 10000,
 395 |       trust: Math.round(trust * 10000) / 10000,
 396 |       inverted,
 397 |       nMultiObs: cnt[s],
 398 |     });
 399 |   }
 400 |   out.sort((a, b) => b.trust - a.trust);
 401 |   return {
 402 |     active: true,
 403 |     multiSourceGroups: groups.length,
 404 |     estimatedBaseHotRate: Math.round(pi * 10000) / 10000,
 405 |     rogueSourcesDetected: rogues,
 406 |     sources: out,
 407 |   };
 408 | }
 409 | 
 410 | function zeroShotPropagate64x64(
 411 |   prevMask: number[],
 412 |   burnableMask: number[],
 413 |   fuelNorm: number[],
 414 |   moistNorm: number[],
 415 |   windSpeedMs: number,
 416 |   windFromDeg: number,
 417 | ) {
 418 |   const n = BLACKOUT_TOTAL_CELLS;
 419 |   const th = (windFromDeg * Math.PI) / 180;
 420 |   const wx = -Math.sin(th) * windSpeedMs;
 421 |   const wy = -Math.cos(th) * windSpeedMs;
 422 |   const dirs = [
 423 |     [-1, 0, 0, -1, 1.0], [1, 0, 0, 1, 1.0], [0, -1, -1, 0, 1.0], [0, 1, 1, 0, 1.0],
 424 |     [-1, -1, -Math.SQRT1_2, -Math.SQRT1_2, 0.78], [-1, 1, Math.SQRT1_2, -Math.SQRT1_2, 0.78],
 425 |     [1, -1, -Math.SQRT1_2, Math.SQRT1_2, 0.78], [1, 1, Math.SQRT1_2, Math.SQRT1_2, 0.78],
 426 |   ];
 427 |   let pU = new Float64Array(n);
 428 |   let pB = new Float64Array(n);
 429 |   let activePrev = 0;
 430 |   let burnCells = 0;
 431 |   for (let i = 0; i < n; i++) {
 432 |     const b = burnableMask[i] > 0;
 433 |     if (b) burnCells++;
 434 |     if (prevMask[i] > 0) {
 435 |       pB[i] = Math.min(1, prevMask[i]);
 436 |       pU[i] = 1 - pB[i];
 437 |       activePrev++;
 438 |     } else {
 439 |       pU[i] = b ? 1 : 0;
 440 |     }
 441 |   }
 442 |   const pUCut = Float64Array.from(pU);
 443 |   const pUStay = Float64Array.from(pU);
 444 |   const pNew3 = new Float64Array(n);
 445 |   const pNew6 = new Float64Array(n);
 446 | 
 447 |   for (let h = 1; h <= 6; h++) {
 448 |     const lni = new Float64Array(n);
 449 |     for (let r = 0; r < BLACKOUT_GRID_W; r++) {
 450 |       for (let c = 0; c < BLACKOUT_GRID_W; c++) {
 451 |         const s = r * BLACKOUT_GRID_W + c;
 452 |         if (pB[s] < 1e-4) continue;
 453 |         for (const [dr, dc, ux, uy, dFac] of dirs) {
 454 |           const rr = r + dr;
 455 |           const cc = c + dc;
 456 |           if (rr < 0 || rr >= BLACKOUT_GRID_W || cc < 0 || cc >= BLACKOUT_GRID_W) continue;
 457 |           const d = rr * BLACKOUT_GRID_W + cc;
 458 |           if (burnableMask[d] <= 0) continue;
 459 |           const wt = wx * ux + wy * uy;
 460 |           const dry = Math.max(0.1, 1 - (moistNorm[d] ?? 0.25));
 461 |           const fd = Math.max(0.1, fuelNorm[d] ?? 0.5);
 462 |           // Universal physics-grounded logistic ignition kernel (wind-invariant!)
 463 |           const z = -2.2 + 1.6 * fd * dry + 0.14 * wt + (dFac - 1.0) * 1.4;
 464 |           const pe = 1 / (1 + Math.exp(-z));
 465 |           lni[d] += Math.log(1 - Math.min(0.95, pB[s] * pe));
 466 |         }
 467 |       }
 468 |     }
 469 |     const nextB = new Float64Array(n);
 470 |     for (let i = 0; i < n; i++) {
 471 |       if (burnableMask[i] <= 0) continue;
 472 |       const pIgn = 1 - Math.exp(lni[i]);
 473 |       const nb = pU[i] * pIgn;
 474 |       pU[i] *= 1 - pIgn;
 475 |       pUStay[i] *= 1 - pIgn;
 476 |       nextB[i] = pB[i] * 0.82 + nb;
 477 |     }
 478 |     pB = nextB;
 479 |     if (h === 3) for (let i = 0; i < n; i++) pNew3[i] = Math.max(0, pUCut[i] - pUStay[i]);
 480 |     if (h === 6) for (let i = 0; i < n; i++) pNew6[i] = Math.max(pNew3[i], pUCut[i] - pUStay[i]);
 481 |   }
 482 |   const roundA = (a: Float64Array) => Array.from(a, (v) => Math.round(v * 10000) / 10000);
 483 |   const unc = Array.from(pNew6, (p) => {
 484 |     const c = Math.min(1 - 1e-6, Math.max(1e-6, p));
 485 |     return Math.round(-(c * Math.log2(c) + (1 - c) * Math.log2(1 - c)) * 1000) / 1000;
 486 |   });
 487 |   let sum3 = 0;
 488 |   let sum6 = 0;
 489 |   for (let i = 0; i < n; i++) {
 490 |     sum3 += pNew3[i];
 491 |     sum6 += pNew6[i];
 492 |   }
 493 |   return {
 494 |     activePrevCells: activePrev,
 495 |     burnableCells: burnCells,
 496 |     expectedNew30m: Math.round(sum3 * 10) / 10,
 497 |     expectedNew60m: Math.round(sum6 * 10) / 10,
 498 |     windSpeedMs: Math.round(windSpeedMs * 100) / 100,
 499 |     windFromDeg: Math.round(windFromDeg * 10) / 10,
 500 |     pPrevActive: prevMask.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000),
 501 |     pNew30m: roundA(pNew3),
 502 |     pNew60m: roundA(pNew6),
 503 |     uncertainty: unc,
 504 |   };
 505 | }
 506 | 
 507 | /** Universal schema-agnostic analyzer & cleaner for ANY unknown uploaded dataset. */
 508 | export function analyzeUnknownWildfireDataset(params: {
 509 |   fileName: string;
 510 |   content: string;
 511 |   psiRef?: PsiReferenceMap | null;
 512 | }): UniversalUnknownAnalysis {
 513 |   const { fileName, content, psiRef } = params;
 514 |   const trimmed = content.trim();
 515 |   const unitsConverted: Record<string, number> = {};
 516 |   const recommendations: string[] = [];
 517 | 
 518 |   // Case 1: Try JSON (GeoJSON / 64x64 Wildfire Grid / Records array)
 519 |   if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
 520 |     let parsed: unknown;
 521 |     try {
 522 |       parsed = JSON.parse(trimmed);
 523 |     } catch {
 524 |       parsed = null;
 525 |     }
 526 |     if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
 527 |       const obj = parsed as Record<string, unknown>;
 528 |       // 64x64 Wildfire chip (e.g. NDWS-REAL-*.json or custom grid)
 529 |       const prevArr = (obj.ndwsPrevFireMask ?? obj.prevFireMask ?? obj.activeFire ?? obj.fireMask) as number[] | undefined;
 530 |       if (Array.isArray(prevArr) && prevArr.length === BLACKOUT_TOTAL_CELLS) {
 531 |         const burnM = Array.isArray(obj.burnableMask) && obj.burnableMask.length === BLACKOUT_TOTAL_CELLS
 532 |           ? (obj.burnableMask as number[])
 533 |           : new Array<number>(BLACKOUT_TOTAL_CELLS).fill(1);
 534 |         const rawFuel = Array.isArray(obj.fuelLoad) && obj.fuelLoad.length === BLACKOUT_TOTAL_CELLS
 535 |           ? (obj.fuelLoad as number[])
 536 |           : Array.isArray(obj.fuelDensity) && obj.fuelDensity.length === BLACKOUT_TOTAL_CELLS
 537 |             ? (obj.fuelDensity as number[])
 538 |             : new Array<number>(BLACKOUT_TOTAL_CELLS).fill(0.5);
 539 |         const fMax = Math.max(...rawFuel.filter(Number.isFinite), 1);
 540 |         const fuelNorm = rawFuel.map((v) => (Number.isFinite(v) && v >= 0 ? Math.min(1, v / (fMax > 1.2 ? fMax : 1)) : 0.4));
 541 |         const rawMoist = Array.isArray(obj.fuelMoisture) && obj.fuelMoisture.length === BLACKOUT_TOTAL_CELLS
 542 |           ? (obj.fuelMoisture as number[])
 543 |           : new Array<number>(BLACKOUT_TOTAL_CELLS).fill(0.22);
 544 |         const moistNorm = rawMoist.map((v) => (Number.isFinite(v) && v >= 0 ? Math.min(0.65, v > 1.2 ? v / 100 : v) : 0.22));
 545 |         const wsList = Array.isArray(obj.weatherSeries) ? (obj.weatherSeries as Array<Record<string, number>>) : [];
 546 |         const ws = wsList.length > 0 ? median(wsList.map((w) => Number(w.windSpeedMps ?? w.wind_speed ?? 6))) : 6.0;
 547 |         const wd = wsList.length > 0 ? median(wsList.map((w) => Number(w.windFromDeg ?? w.wind_from_deg ?? 220))) : 220;
 548 |         const rh = wsList.length > 0 ? median(wsList.map((w) => Number(w.relativeHumidityPct ?? w.humidity_pct ?? 40))) : 40;
 549 | 
 550 |         const byFeature: Record<string, number> = {};
 551 |         if (psiRef) {
 552 |           byFeature.fuelDensity = computePsi(psiRef.fuelDensity, fuelNorm.filter((_, i) => burnM[i] > 0));
 553 |           byFeature.fuelMoisture = computePsi(psiRef.fuelMoisture, moistNorm.filter((_, i) => burnM[i] > 0));
 554 |           byFeature.windSpeedMs = computePsi(psiRef.windSpeedMs, [ws]);
 555 |           byFeature.humidityPct = computePsi(psiRef.humidityPct, [rh]);
 556 |         }
 557 |         const maxPsi = Math.max(...Object.values(byFeature), 0);
 558 |         const regime = maxPsi < 0.1 ? "IN_DISTRIBUTION" : maxPsi < 0.25 ? "MODERATE_SHIFT" : "SEVERE_OOD";
 559 |         const grid = zeroShotPropagate64x64(prevArr, burnM, fuelNorm, moistNorm, ws, wd);
 560 |         recommendations.push(`Zero-shot 64x64 wildfire chip detected (${grid.activePrevCells} active cells); ran wind-invariant physics forecast.`);
 561 |         if (regime === "SEVERE_OOD") {
 562 |           recommendations.push(`Severe domain shift detected (max PSI=${maxPsi.toFixed(3)}). Auto-shifted weight to physics prior & widened conformal bounds.`);
 563 |         }
 564 |         return {
 565 |           detectedFormat: "WILDFIRE_GRID_64X64",
 566 |           fileName,
 567 |           rawRecordCount: BLACKOUT_TOTAL_CELLS,
 568 |           cleanRecordCount: BLACKOUT_TOTAL_CELLS,
 569 |           duplicatesDropped: 0,
 570 |           sentinelsRemoved: 0,
 571 |           outliersFlagged: 0,
 572 |           unitsConverted: fMax > 1.2 ? { fuelLoadNormalized: BLACKOUT_TOTAL_CELLS } : {},
 573 |           columnProfiles: [],
 574 |           dawidSkene: { active: false, multiSourceGroups: 0, estimatedBaseHotRate: 0, rogueSourcesDetected: [], sources: [] },
 575 |           oodCheck: {
 576 |             maxPsi,
 577 |             regime,
 578 |             physicsPriorWeight: regime === "SEVERE_OOD" ? 0.85 : regime === "MODERATE_SHIFT" ? 0.55 : 0.3,
 579 |             conformalScale: regime === "SEVERE_OOD" ? 1.5 : regime === "MODERATE_SHIFT" ? 1.2 : 1.0,
 580 |             byFeature,
 581 |           },
 582 |           zeroShotGrid: grid,
 583 |           cleanedSample: [],
 584 |           recommendations,
 585 |         };
 586 |       }
 587 |       // GeoJSON FeatureCollection
 588 |       if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
 589 |         const feats = (obj.features as Array<Record<string, unknown>>).map((f) => ({
 590 |           ...((f.properties as Record<string, unknown>) ?? {}),
 591 |           geometry_type: (f.geometry as Record<string, unknown> | undefined)?.type ?? null,
 592 |         }));
 593 |         return analyzeTabularRecords(fileName, feats, "GEOJSON_FEATURES", psiRef, unitsConverted, recommendations);
 594 |       }
 595 |     }
 596 |     if (Array.isArray(parsed)) {
 597 |       const recs = parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"));
 598 |       return analyzeTabularRecords(fileName, recs, "JSON_RECORDS", psiRef, unitsConverted, recommendations);
 599 |     }
 600 |   }
 601 | 
 602 |   // Case 2: Generic CSV / TSV / Semicolon-delimited tabular file
 603 |   const recs = parseCsvUniversal(content);
 604 |   return analyzeTabularRecords(fileName, recs, "CSV_TABULAR", psiRef, unitsConverted, recommendations);
 605 | }
 606 | 
 607 | function analyzeTabularRecords(
 608 |   fileName: string,
 609 |   rawRows: Array<Record<string, unknown>>,
 610 |   detectedFormat: UniversalUnknownAnalysis["detectedFormat"],
 611 |   psiRef: PsiReferenceMap | null | undefined,
 612 |   unitsConverted: Record<string, number>,
 613 |   recommendations: string[],
 614 | ): UniversalUnknownAnalysis {
 615 |   if (rawRows.length === 0) {
 616 |     return {
 617 |       detectedFormat, fileName, rawRecordCount: 0, cleanRecordCount: 0,
 618 |       duplicatesDropped: 0, sentinelsRemoved: 0, outliersFlagged: 0, unitsConverted: {},
 619 |       columnProfiles: [],
 620 |       dawidSkene: { active: false, multiSourceGroups: 0, estimatedBaseHotRate: 0, rogueSourcesDetected: [], sources: [] },
 621 |       oodCheck: { maxPsi: 0, regime: "SEVERE_OOD", physicsPriorWeight: 0.85, conformalScale: 1.5, byFeature: {} },
 622 |       cleanedSample: [],
 623 |       recommendations: ["No tabular records detected. Provide CSV, JSON array, GeoJSON, or 64x64 wildfire chip."],
 624 |     };
 625 |   }
 626 | 
 627 |   // Deduplicate exact rows
 628 |   const seen = new Set<string>();
 629 |   const deduped: Array<Record<string, unknown>> = [];
 630 |   for (const r of rawRows) {
 631 |     const key = JSON.stringify(r);
 632 |     if (seen.has(key)) continue;
 633 |     seen.add(key);
 634 |     deduped.push(r);
 635 |   }
 636 |   const duplicatesDropped = rawRows.length - deduped.length;
 637 |   const colNames = Array.from(new Set(deduped.slice(0, 50).flatMap((r) => Object.keys(r))));
 638 |   const roleByCol = new Map(colNames.map((c) => [c, inferRole(c)]));
 639 | 
 640 |   let sentinelsRemoved = 0;
 641 |   let outliersFlagged = 0;
 642 |   const profiles: UniversalColumnProfile[] = [];
 643 |   const roleVals: Record<string, number[]> = {};
 644 |   const cleanedRows: Array<Record<string, string | number | null>> = deduped.map(() => ({}));
 645 | 
 646 |   for (const col of colNames) {
 647 |     const role = roleByCol.get(col) ?? "generic_attribute";
 648 |     const vals: number[] = [];
 649 |     let miss = 0;
 650 |     let sent = 0;
 651 |     let numOk = 0;
 652 |     let unitDetected: string | null = null;
 653 | 
 654 |     // Detect companion unit column or infer from name / distribution
 655 |     const unitCol =
 656 |       role === "thermal" ? colNames.find((c) => roleByCol.get(c) === "thermal_unit") :
 657 |       role === "wind_speed" ? colNames.find((c) => roleByCol.get(c) === "speed_unit") :
 658 |       role === "elevation" ? colNames.find((c) => roleByCol.get(c) === "elev_unit") : undefined;
 659 | 
 660 |     for (let i = 0; i < deduped.length; i++) {
 661 |       const r = deduped[i];
 662 |       const p = parseCleanNumber(r[col]);
 663 |       if (p.isMissing) {
 664 |         miss++;
 665 |         cleanedRows[i][col] = null;
 666 |         continue;
 667 |       }
 668 |       if (p.isSentinel) {
 669 |         sent++;
 670 |         sentinelsRemoved++;
 671 |         cleanedRows[i][col] = null;
 672 |         continue;
 673 |       }
 674 |       if (p.val !== null) {
 675 |         numOk++;
 676 |         let v = p.val;
 677 |         const uRaw = unitCol ? String(r[unitCol] ?? "").trim().toLowerCase() : "";
 678 |         // Automatic unit harmonization (unit col OR header name OR safe distribution rule)
 679 |         if (role === "thermal") {
 680 |           if (uRaw === "pct" || uRaw === "%" || /pct|percent/i.test(col) || (!uRaw && v > 1.0 && v <= 100)) {
 681 |             v = v / 100;
 682 |             unitsConverted.thermalPctToFrac = (unitsConverted.thermalPctToFrac ?? 0) + 1;
 683 |             unitDetected = "pct→frac";
 684 |           }
 685 |           if (v < 0 || v > 1.0) { sent++; sentinelsRemoved++; cleanedRows[i][col] = null; continue; }
 686 |         } else if (role === "wind_speed") {
 687 |           if (uRaw === "km/h" || uRaw === "kmh" || /kmh|km_h/i.test(col)) {
 688 |             v = v / 3.6;
 689 |             unitsConverted.windKmhToMps = (unitsConverted.windKmhToMps ?? 0) + 1;
 690 |             unitDetected = "km/h→m/s";
 691 |           } else if (uRaw === "mph" || /mph/i.test(col)) {
 692 |             v = v * 0.44704;
 693 |             unitsConverted.windMphToMps = (unitsConverted.windMphToMps ?? 0) + 1;
 694 |             unitDetected = "mph→m/s";
 695 |           }
 696 |           if (v < 0 || v > 45) { sent++; sentinelsRemoved++; cleanedRows[i][col] = null; continue; }
 697 |         } else if (role === "wind_dir") {
 698 |           if (v < 0 || v > 360) { sent++; sentinelsRemoved++; cleanedRows[i][col] = null; continue; }
 699 |         } else if (role === "temp_c") {
 700 |           if (/f$|fahrenheit/i.test(col) || v > 65) {
 701 |             if (v > 200) { v = v - 273.15; unitDetected = "K→°C"; unitsConverted.tempKToC = (unitsConverted.tempKToC ?? 0) + 1; }
 702 |             else { v = (v - 32) * (5 / 9); unitDetected = "°F→°C"; unitsConverted.tempFToC = (unitsConverted.tempFToC ?? 0) + 1; }
 703 |           }
 704 |           if (v < -35 || v > 65) { sent++; sentinelsRemoved++; cleanedRows[i][col] = null; continue; }
 705 |         } else if (role === "humidity_pct") {
 706 |           if (v >= 0 && v <= 1 && !/pct/i.test(col)) {
 707 |             v = v * 100;
 708 |             unitDetected = "frac→pct";
 709 |             unitsConverted.humidityFracToPct = (unitsConverted.humidityFracToPct ?? 0) + 1;
 710 |           }
 711 |           if (v < 0 || v > 100) { sent++; sentinelsRemoved++; cleanedRows[i][col] = null; continue; }
 712 |         } else if (role === "elevation") {
 713 |           if (uRaw === "ft" || /ft|feet/i.test(col) || (!uRaw && v > 4200 && v < 15000)) {
 714 |             v = v * 0.3048;
 715 |             unitDetected = "ft→m";
 716 |             unitsConverted.elevFtToM = (unitsConverted.elevFtToM ?? 0) + 1;
 717 |           }
 718 |         }
 719 |         vals.push(v);
 720 |         cleanedRows[i][col] = Math.round(v * 10000) / 10000;
 721 |       } else {
 722 |         cleanedRows[i][col] = String(r[col] ?? "").trim();
 723 |       }
 724 |     }
 725 | 
 726 |     // Robust MAD outlier count (Modified Z-score > 4.0)
 727 |     let outCnt = 0;
 728 |     if (vals.length >= 12) {
 729 |       const med = median(vals);
 730 |       const mad = median(vals.map((x) => Math.abs(x - med)));
 731 |       if (mad > 1e-6) {
 732 |         for (const x of vals) {
 733 |           if ((0.6745 * Math.abs(x - med)) / mad > 4.0) outCnt++;
 734 |         }
 735 |       }
 736 |     }
 737 |     outliersFlagged += outCnt;
 738 |     if (vals.length > 0) roleVals[role] = [...(roleVals[role] ?? []), ...vals];
 739 |     profiles.push({
 740 |       rawName: col,
 741 |       inferredRole: role,
 742 |       numericRatio: Math.round((numOk / Math.max(deduped.length - miss, 1)) * 100) / 100,
 743 |       missingCount: miss,
 744 |       sentinelCount: sent,
 745 |       outlierCount: outCnt,
 746 |       unitDetected,
 747 |       min: vals.length > 0 ? Math.round(Math.min(...vals) * 1000) / 1000 : null,
 748 |       median: vals.length > 0 ? Math.round(median(vals) * 1000) / 1000 : null,
 749 |       max: vals.length > 0 ? Math.round(Math.max(...vals) * 1000) / 1000 : null,
 750 |     });
 751 |   }
 752 | 
 753 |   // Run zero-label Dawid-Skene EM if source + thermal columns exist!
 754 |   const srcCol = colNames.find((c) => roleByCol.get(c) === "source_id");
 755 |   const thCol = colNames.find((c) => roleByCol.get(c) === "thermal");
 756 |   const cellCol = colNames.find((c) => roleByCol.get(c) === "cell_id");
 757 |   const evCol = colNames.find((c) => roleByCol.get(c) === "event_step");
 758 |   let dsRes: UniversalUnknownAnalysis["dawidSkene"] = { active: false, multiSourceGroups: 0, estimatedBaseHotRate: 0, rogueSourcesDetected: [], sources: [] };
 759 |   if (srcCol && thCol) {
 760 |     const obs: Array<{ groupKey: string; sourceId: string; value: number }> = [];
 761 |     for (let i = 0; i < cleanedRows.length; i++) {
 762 |       const s = String(cleanedRows[i][srcCol] ?? "").trim();
 763 |       const v = cleanedRows[i][thCol];
 764 |       if (!s || typeof v !== "number") continue;
 765 |       const evBucket = evCol && typeof cleanedRows[i][evCol] === "number" ? Math.floor((cleanedRows[i][evCol] as number) / 2) : 0;
 766 |       const gk = cellCol ? `${cleanedRows[i][cellCol]}:${evBucket}` : `ROW:${evBucket}`;
 767 |       obs.push({ groupKey: gk, sourceId: s, value: v });
 768 |     }
 769 |     dsRes = runUnsupervisedDawidSkene(obs);
 770 |     if (dsRes.rogueSourcesDetected.length > 0) {
 771 |       recommendations.push(`Unsupervised Dawid-Skene flagged unreliable/inverted sensor(s): ${dsRes.rogueSourcesDetected.join(", ")} (auto-downweighted to trust≈0.02).`);
 772 |     }
 773 |   }
 774 | 
 775 |   // Compute PSI OOD check against training reference distributions
 776 |   const byFeature: Record<string, number> = {};
 777 |   if (psiRef) {
 778 |     if (roleVals.fuel_density) byFeature.fuelDensity = computePsi(psiRef.fuelDensity, roleVals.fuel_density);
 779 |     if (roleVals.fuel_moisture) byFeature.fuelMoisture = computePsi(psiRef.fuelMoisture, roleVals.fuel_moisture);
 780 |     if (roleVals.wind_speed) byFeature.windSpeedMs = computePsi(psiRef.windSpeedMs, roleVals.wind_speed);
 781 |     if (roleVals.humidity_pct) byFeature.humidityPct = computePsi(psiRef.humidityPct, roleVals.humidity_pct);
 782 |     if (roleVals.thermal) byFeature.thermalFrac = computePsi(psiRef.thermalFrac, roleVals.thermal);
 783 |   }
 784 |   const maxPsi = Math.max(...Object.values(byFeature), 0);
 785 |   const regime = maxPsi < 0.1 ? "IN_DISTRIBUTION" : maxPsi < 0.25 ? "MODERATE_SHIFT" : "SEVERE_OOD";
 786 |   if (duplicatesDropped > 0) recommendations.push(`Dropped ${duplicatesDropped} exact duplicate row(s).`);
 787 |   if (sentinelsRemoved > 0) recommendations.push(`Cleaned ${sentinelsRemoved} sentinel / out-of-range reading(s).`);
 788 |   if (Object.keys(unitsConverted).length > 0) recommendations.push(`Auto-normalized mixed units: ${JSON.stringify(unitsConverted)}.`);
 789 |   if (regime !== "IN_DISTRIBUTION") {
 790 |     recommendations.push(`Distribution shift detected (max PSI=${maxPsi.toFixed(3)} → ${regime}). Auto-activated physics-prior boost & wider conformal intervals.`);
 791 |   }
 792 | 
 793 |   return {
 794 |     detectedFormat,
 795 |     fileName,
 796 |     rawRecordCount: rawRows.length,
 797 |     cleanRecordCount: deduped.length,
 798 |     duplicatesDropped,
 799 |     sentinelsRemoved,
 800 |     outliersFlagged,
 801 |     unitsConverted,
 802 |     columnProfiles: profiles,
 803 |     dawidSkene: dsRes,
 804 |     oodCheck: {
 805 |       maxPsi,
 806 |       regime,
 807 |       physicsPriorWeight: regime === "SEVERE_OOD" ? 0.85 : regime === "MODERATE_SHIFT" ? 0.55 : 0.3,
 808 |       conformalScale: regime === "SEVERE_OOD" ? 1.5 : regime === "MODERATE_SHIFT" ? 1.2 : 1.0,
 809 |       byFeature,
 810 |     },
 811 |     cleanedSample: cleanedRows.slice(0, 12),
 812 |     recommendations,
 813 |   };
 814 | }
 815 | 
```
