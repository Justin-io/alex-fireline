# Line-by-Line Atlas: `src/core/alexControl.ts`

- **File**: [`src/core/alexControl.ts`](../../src/core/alexControl.ts)
- **Total Lines**: `447`
- **Imports**: `1` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `2` · **Constants**: `8`



## Imports
- `L5–L5`: `import { z } from "zod";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L7–L7` | `export AlexViewModeSchema` | `export const AlexViewModeSchema = z.enum(["real", "2d", "3d"]);` |
| `L8–L8` | `export AlexBrushModeSchema` | `export const AlexBrushModeSchema = z.enum(["inspect", "ignite", "retardant", "water", "fireline"]);` |
| `L9–L9` | `export AlexRenderStyleSchema` | `export const AlexRenderStyleSchema = z.enum(["realistic", "voxel", "retro"]);` |
| `L10–L10` | `export AlexTimeOfDaySchema` | `export const AlexTimeOfDaySchema = z.enum(["day", "golden", "night"]);` |
| `L11–L11` | `export AlexCameraPresetSchema` | `export const AlexCameraPresetSchema = z.enum(["iso", "top", "low", "fire", "secondary"]);` |
| `L12–L20` | `export AlexBaseLayerSchema` | `export const AlexBaseLayerSchema = z.enum([` |
| `L21–L31` | `export AlexOverlayKeySchema` | `export const AlexOverlayKeySchema = z.enum([` |
| `L33–L37` | `export AlexControlActionSchema` | `export const AlexControlActionSchema = z.discriminatedUnion("type", [` |

## Types, Interfaces & Enums
### export type `AlexControlAction` (`L115–L115`)
```ts
export type AlexControlAction = z.infer<typeof AlexControlActionSchema>;
```

## Function, Class & Component Breakdown
### function `parseGridCoordPair` (`L117–L117`, 1 lines)
```ts
function parseGridCoordPair(text: string): { row: number; col: number } | null
```
- **Calls**: *(none)*

### export function `parseAlexControlCommands` (`L137–L140`, 4 lines)
```ts
export function parseAlexControlCommands(rawMessage: string):
```
- **Comment**: Deterministic natural-language parser translating operator commands into validated AlexControlActions (works offline with zero API keys AND complements Gemini Live tools).
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Canonical ALEX Full-Control Action Contracts & Deterministic Offline Parser.
   2 | // Strictly validated with Zod so every voice tool call or text command produces
   3 | // safe, bounded UI/simulation directives without ever mutating core physics invariants directly.
   4 | 
   5 | import { z } from "zod";
   6 | 
   7 | export const AlexViewModeSchema = z.enum(["real", "2d", "3d"]);
   8 | export const AlexBrushModeSchema = z.enum(["inspect", "ignite", "retardant", "water", "fireline"]);
   9 | export const AlexRenderStyleSchema = z.enum(["realistic", "voxel", "retro"]);
  10 | export const AlexTimeOfDaySchema = z.enum(["day", "golden", "night"]);
  11 | export const AlexCameraPresetSchema = z.enum(["iso", "top", "low", "fire", "secondary"]);
  12 | export const AlexBaseLayerSchema = z.enum([
  13 |   "vegetation",
  14 |   "elevation",
  15 |   "slope",
  16 |   "moisture",
  17 |   "risk",
  18 |   "arrival",
  19 |   "dnbr",
  20 | ]);
  21 | export const AlexOverlayKeySchema = z.enum([
  22 |   "fireState",
  23 |   "suppression",
  24 |   "roads",
  25 |   "water",
  26 |   "assets",
  27 |   "units",
  28 |   "routes",
  29 |   "wind",
  30 |   "gridLines",
  31 | ]);
  32 | 
  33 | export const AlexControlActionSchema = z.discriminatedUnion("type", [
  34 |   z.object({
  35 |     type: z.literal("set_view_mode"),
  36 |     viewMode: AlexViewModeSchema,
  37 |   }),
  38 |   z.object({
  39 |     type: z.literal("enter_live_lab"),
  40 |     viewMode: AlexViewModeSchema.optional(),
  41 |     autoPlay: z.boolean().optional(),
  42 |   }),
  43 |   z.object({
  44 |     type: z.literal("exit_live_lab"),
  45 |   }),
  46 |   z.object({
  47 |     type: z.literal("live_playback"),
  48 |     action: z.enum(["play", "pause", "step", "reset"]),
  49 |     steps: z.number().int().min(1).max(20).optional(),
  50 |     speedMs: z.number().int().min(120).max(2000).optional(),
  51 |   }),
  52 |   z.object({
  53 |     type: z.literal("set_weather"),
  54 |     preset: z.enum(["flip180", "foehn", "monsoon", "calm"]).optional(),
  55 |     windSpeedMps: z.number().min(0.5).max(35).optional(),
  56 |     windFromDeg: z.number().min(0).max(360).optional(),
  57 |     windDeltaDeg: z.number().min(-360).max(360).optional(),
  58 |     temperatureC: z.number().min(-5).max(52).optional(),
  59 |     relativeHumidityPct: z.number().min(5).max(100).optional(),
  60 |     precipitationMmPerHr: z.number().min(0).max(50).optional(),
  61 |   }),
  62 |   z.object({
  63 |     type: z.literal("set_physics_toggles"),
  64 |     enableCrownFire: z.boolean().optional(),
  65 |     enableSpotting: z.boolean().optional(),
  66 |     enableDynamicMoisture: z.boolean().optional(),
  67 |     enableFluid: z.boolean().optional(),
  68 |   }),
  69 |   z.object({
  70 |     type: z.literal("set_fluid_params"),
  71 |     enableFluid: z.boolean().optional(),
  72 |     resetFluid: z.boolean().optional(),
  73 |     vorticity: z.number().min(0).max(45).optional(),
  74 |     buoyancy: z.number().min(0.2).max(3.5).optional(),
  75 |     viscosity: z.number().min(0).max(0.004).optional(),
  76 |     smokeDensityScale: z.number().min(0.2).max(2.5).optional(),
  77 |     windCoupling: z.number().min(0.1).max(2.5).optional(),
  78 |     showFluidSheets: z.boolean().optional(),
  79 |   }),
  80 |   z.object({
  81 |     type: z.literal("apply_brush"),
  82 |     mode: AlexBrushModeSchema,
  83 |     row: z.number().int().min(0).max(63).optional(),
  84 |     col: z.number().int().min(0).max(63).optional(),
  85 |     radius: z.number().int().min(0).max(6).optional(),
  86 |   }),
  87 |   z.object({
  88 |     type: z.literal("set_render_style"),
  89 |     style: AlexRenderStyleSchema.optional(),
  90 |     timeOfDay: AlexTimeOfDaySchema.optional(),
  91 |     camera: AlexCameraPresetSchema.optional(),
  92 |     autoOrbit: z.boolean().optional(),
  93 |     exaggeration: z.number().min(0.6).max(3.0).optional(),
  94 |     showTrees: z.boolean().optional(),
  95 |     showParticles: z.boolean().optional(),
  96 |     showStreamlines: z.boolean().optional(),
  97 |     showContours: z.boolean().optional(),
  98 |   }),
  99 |   z.object({
 100 |     type: z.literal("set_base_layer"),
 101 |     baseLayer: AlexBaseLayerSchema,
 102 |   }),
 103 |   z.object({
 104 |     type: z.literal("set_overlay"),
 105 |     overlay: AlexOverlayKeySchema,
 106 |     enabled: z.boolean(),
 107 |   }),
 108 |   z.object({
 109 |     type: z.literal("mission_control"),
 110 |     action: z.enum(["open", "step", "disrupt", "replan", "compare", "close"]),
 111 |     steps: z.number().int().min(1).max(30).optional(),
 112 |   }),
 113 | ]);
 114 | 
 115 | export type AlexControlAction = z.infer<typeof AlexControlActionSchema>;
 116 | 
 117 | function parseGridCoordPair(text: string): { row: number; col: number } | null {
 118 |   const mExplicit = text.match(/r(?:ow)?\s*[:=]?\s*(\d{1,2})\s*[,;/\s]+\s*c(?:ol(?:umn)?)?\s*[:=]?\s*(\d{1,2})/i);
 119 |   if (mExplicit) {
 120 |     const row = Number(mExplicit[1]);
 121 |     const col = Number(mExplicit[2]);
 122 |     if (row >= 0 && row <= 63 && col >= 0 && col <= 63) return { row, col };
 123 |   }
 124 |   const mPair = text.match(/(?:at|near|cell)\s*\(?\s*(\d{1,2})\s*[, ]\s*(\d{1,2})\s*\)?/i);
 125 |   if (mPair) {
 126 |     const row = Number(mPair[1]);
 127 |     const col = Number(mPair[2]);
 128 |     if (row >= 0 && row <= 63 && col >= 0 && col <= 63) return { row, col };
 129 |   }
 130 |   return null;
 131 | }
 132 | 
 133 | /**
 134 |  * Deterministic natural-language parser translating operator commands into validated
 135 |  * AlexControlActions (works offline with zero API keys AND complements Gemini Live tools).
 136 |  */
 137 | export function parseAlexControlCommands(rawMessage: string): {
 138 |   actions: AlexControlAction[];
 139 |   summary: string | null;
 140 | } {
 141 |   const text = rawMessage.trim();
 142 |   const lower = text.toLowerCase();
 143 |   const actions: AlexControlAction[] = [];
 144 |   const notes: string[] = [];
 145 | 
 146 |   const turnOff = /\b(off|disable|hide|stop|mute|remove|deactivate)\b/.test(lower);
 147 |   const turnOn = /\b(on|enable|show|activate|start)\b/.test(lower) && !turnOff;
 148 | 
 149 |   // Live Lab entry / exit
 150 |   if (/\b(live lab|sandbox|interactive sim|live sim|live mode)\b/.test(lower)) {
 151 |     if (/\b(exit|close|leave|stop)\b/.test(lower) && !/\b(start|open|enter)\b/.test(lower)) {
 152 |       actions.push({ type: "exit_live_lab" });
 153 |       notes.push("Exited Live Lab back to Replay");
 154 |     } else {
 155 |       const vm = /\b2d\b/.test(lower) ? "2d" : /\breal\s*map\b/.test(lower) ? "real" : "3d";
 156 |       actions.push({ type: "enter_live_lab", viewMode: vm, autoPlay: /\b(play|run|start)\b/.test(lower) });
 157 |       notes.push(`Opened Live Lab (${vm.toUpperCase()})`);
 158 |     }
 159 |   } else if (/\b(3d\s*terrain|3d\s*view|switch to 3d|open 3d|show 3d)\b/.test(lower)) {
 160 |     actions.push({ type: "set_view_mode", viewMode: "3d" });
 161 |     notes.push("Switched to 3D Terrain");
 162 |   } else if (/\b(2d\s*grid|2d\s*map|switch to 2d|open 2d|show 2d)\b/.test(lower)) {
 163 |     actions.push({ type: "set_view_mode", viewMode: "2d" });
 164 |     notes.push("Switched to 2D Grid");
 165 |   } else if (/\b(real\s*map|satellite\s*map|switch to real)\b/.test(lower)) {
 166 |     actions.push({ type: "set_view_mode", viewMode: "real" });
 167 |     notes.push("Switched to Real Map");
 168 |   }
 169 | 
 170 |   // Fluid / liquid motion controls
 171 |   if (/\b(fluid|liquid|navier|smoke physics|turbulence|vorticity|buoyancy|viscosity|swirl|billow)\b/.test(lower)) {
 172 |     const patch: Extract<AlexControlAction, { type: "set_fluid_params" }> = { type: "set_fluid_params" };
 173 |     if (/\breset\b/.test(lower)) {
 174 |       patch.resetFluid = true;
 175 |       notes.push("Reset fluid field");
 176 |     }
 177 |     if (/\b(off|disable|hide)\b/.test(lower)) {
 178 |       patch.enableFluid = false;
 179 |       notes.push("Disabled fluid solver");
 180 |     } else {
 181 |       patch.enableFluid = true;
 182 |       patch.showFluidSheets = true;
 183 |     }
 184 | 
 185 |     const vMatch = lower.match(/vorticity\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
 186 |     if (vMatch) {
 187 |       patch.vorticity = Math.max(0, Math.min(45, Number(vMatch[1])));
 188 |       notes.push(`Vorticity ${patch.vorticity}`);
 189 |     } else if (/\b(max|extreme|high|wild|intense)\s*(?:vorticity|turbulence|swirl|liquid)\b/.test(lower)) {
 190 |       patch.vorticity = 40;
 191 |       patch.buoyancy = 2.6;
 192 |       notes.push("Max liquid turbulence (vorticity 40, buoyancy 2.6)");
 193 |     } else if (/\b(calm|low|smooth|gentle)\s*(?:fluid|flow|vorticity|turbulence)\b/.test(lower)) {
 194 |       patch.vorticity = 6;
 195 |       patch.buoyancy = 0.85;
 196 |       notes.push("Gentle laminar flow (vorticity 6)");
 197 |     }
 198 | 
 199 |     const bMatch = lower.match(/buoyancy\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
 200 |     if (bMatch) {
 201 |       patch.buoyancy = Math.max(0.2, Math.min(3.5, Number(bMatch[1])));
 202 |       notes.push(`Buoyancy ${patch.buoyancy}`);
 203 |     }
 204 | 
 205 |     const viscMatch = lower.match(/viscosity\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
 206 |     if (viscMatch) {
 207 |       const val = Number(viscMatch[1]);
 208 |       patch.viscosity = Math.max(0, Math.min(0.004, val > 0.01 ? val / 1000 : val));
 209 |       notes.push(`Viscosity ${patch.viscosity}`);
 210 |     }
 211 | 
 212 |     if (/\b(thick|heavy|dense)\s*smoke\b/.test(lower)) {
 213 |       patch.smokeDensityScale = 2.1;
 214 |       notes.push("Thick smoke density (2.1×)");
 215 |     } else if (/\b(light|thin|clear)\s*smoke\b/.test(lower)) {
 216 |       patch.smokeDensityScale = 0.55;
 217 |       notes.push("Light smoke density (0.55×)");
 218 |     }
 219 |     actions.push(patch);
 220 |     if (notes.length === 0) notes.push("Enabled Navier-Stokes liquid fire & smoke solver");
 221 |   } else if (/\b(thick|heavy|dense)\s*smoke\b/.test(lower)) {
 222 |     actions.push({ type: "set_fluid_params", enableFluid: true, smokeDensityScale: 2.1, showFluidSheets: true });
 223 |     notes.push("Thick incompressible smoke (2.1×)");
 224 |   }
 225 | 
 226 |   // Tactical brush + coordinate actions (ignite, retardant, water, fireline)
 227 |   const coord = parseGridCoordPair(text);
 228 |   if (/\b(ignite|spot fire|light fire|burn)\b/.test(lower) && !/\b(burned|burnable|compare|metric)\b/.test(lower)) {
 229 |     actions.push({ type: "enter_live_lab" });
 230 |     actions.push({ type: "apply_brush", mode: "ignite", ...(coord ?? {}) });
 231 |     notes.push(coord ? `Ignited spot fire at (${coord.row}, ${coord.col})` : "Selected Ignite Spot brush");
 232 |   } else if (/\b(retardant|phos[- ]?chek|air drop|aerial drop)\b/.test(lower)) {
 233 |     actions.push({ type: "enter_live_lab" });
 234 |     actions.push({ type: "apply_brush", mode: "retardant", ...(coord ?? {}) });
 235 |     notes.push(coord ? `Dropped retardant at (${coord.row}, ${coord.col})` : "Selected Retardant Drop brush");
 236 |   } else if (/\b(water drop|drop water|douse|extinguish|spray)\b/.test(lower)) {
 237 |     actions.push({ type: "enter_live_lab" });
 238 |     actions.push({ type: "apply_brush", mode: "water", ...(coord ?? {}) });
 239 |     notes.push(coord ? `Dropped water at (${coord.row}, ${coord.col})` : "Selected Water Drop brush");
 240 |   } else if (/\b(fireline|cut line|dozer line|containment line|trench)\b/.test(lower)) {
 241 |     actions.push({ type: "enter_live_lab" });
 242 |     actions.push({ type: "apply_brush", mode: "fireline", ...(coord ?? {}) });
 243 |     notes.push(coord ? `Cut fireline at (${coord.row}, ${coord.col})` : "Selected Fireline brush");
 244 |   } else if (/\binspect\s*(?:mode|brush|tool)\b/.test(lower)) {
 245 |     actions.push({ type: "apply_brush", mode: "inspect" });
 246 |     notes.push("Selected Inspect brush");
 247 |   }
 248 | 
 249 |   // Live weather / wind commands
 250 |   const weatherPatch: Extract<AlexControlAction, { type: "set_weather" }> = { type: "set_weather" };
 251 |   let hasWeather = false;
 252 |   if (/\b(flip|reverse)\s*wind|180\s*(?:deg|°)?\s*(?:flip|wind|shift|reversal)\b/.test(lower)) {
 253 |     weatherPatch.preset = "flip180";
 254 |     hasWeather = true;
 255 |     notes.push("Reversed wind 180°");
 256 |   } else if (/\bfoehn|blowup gale|windstorm|gale\b/.test(lower)) {
 257 |     weatherPatch.preset = "foehn";
 258 |     hasWeather = true;
 259 |     notes.push("Applied Foehn Gale preset");
 260 |   } else if (/\bmonsoon|heavy rain|rainstorm|squall|pour\b/.test(lower)) {
 261 |     weatherPatch.preset = "monsoon";
 262 |     hasWeather = true;
 263 |     notes.push("Applied Monsoon Rain preset");
 264 |   } else if (/\bcalm weather|calm wind|stop wind\b/.test(lower)) {
 265 |     weatherPatch.preset = "calm";
 266 |     hasWeather = true;
 267 |     notes.push("Applied Calm weather preset");
 268 |   }
 269 |   const spdMatch = lower.match(/wind(?:\s+speed)?\s*(?:to|at|=)?\s*(\d+(?:\.\d+)?)\s*(?:m\/s|mps)?/);
 270 |   if (spdMatch && !weatherPatch.preset) {
 271 |     weatherPatch.windSpeedMps = Math.max(0.5, Math.min(35, Number(spdMatch[1])));
 272 |     hasWeather = true;
 273 |     notes.push(`Wind ${weatherPatch.windSpeedMps} m/s`);
 274 |   }
 275 |   const degMatch = lower.match(/(?:from|bearing|direction|dir)\s*(\d{1,3})\s*(?:deg|°)?/);
 276 |   if (degMatch) {
 277 |     weatherPatch.windFromDeg = ((Number(degMatch[1]) % 360) + 360) % 360;
 278 |     hasWeather = true;
 279 |     notes.push(`Wind from ${weatherPatch.windFromDeg}°`);
 280 |   }
 281 |   const tempMatch = lower.match(/temp(?:erature)?\s*(?:to|at|=)?\s*(\d{1,2})\s*°?c?/);
 282 |   if (tempMatch) {
 283 |     weatherPatch.temperatureC = Math.max(-5, Math.min(52, Number(tempMatch[1])));
 284 |     hasWeather = true;
 285 |     notes.push(`Temp ${weatherPatch.temperatureC}°C`);
 286 |   }
 287 |   const rhMatch = lower.match(/(?:rh|humidity)\s*(?:to|at|=)?\s*(\d{1,3})\s*%?/);
 288 |   if (rhMatch) {
 289 |     weatherPatch.relativeHumidityPct = Math.max(5, Math.min(100, Number(rhMatch[1])));
 290 |     hasWeather = true;
 291 |     notes.push(`RH ${weatherPatch.relativeHumidityPct}%`);
 292 |   }
 293 |   const rainMatch = lower.match(/rain\s*(?:to|at|=)?\s*(\d+(?:\.\d+)?)\s*(?:mm)?/);
 294 |   if (rainMatch && !weatherPatch.preset) {
 295 |     weatherPatch.precipitationMmPerHr = Math.max(0, Math.min(50, Number(rainMatch[1])));
 296 |     hasWeather = true;
 297 |     notes.push(`Rain ${weatherPatch.precipitationMmPerHr} mm/h`);
 298 |   }
 299 |   if (hasWeather) {
 300 |     actions.push(weatherPatch);
 301 |   }
 302 | 
 303 |   // Physics toggles
 304 |   if (/\bcrown\s*fire\b/.test(lower)) {
 305 |     actions.push({ type: "set_physics_toggles", enableCrownFire: !turnOff });
 306 |     notes.push(`Crown fire ${turnOff ? "off" : "on"}`);
 307 |   }
 308 |   if (/\b(?:ember\s*)?spotting\b/.test(lower)) {
 309 |     actions.push({ type: "set_physics_toggles", enableSpotting: !turnOff });
 310 |     notes.push(`Ember spotting ${turnOff ? "off" : "on"}`);
 311 |   }
 312 |   if (/\bemc\b|dynamic moisture/.test(lower)) {
 313 |     actions.push({ type: "set_physics_toggles", enableDynamicMoisture: !turnOff });
 314 |     notes.push(`Dynamic EMC ${turnOff ? "off" : "on"}`);
 315 |   }
 316 | 
 317 |   // Playback
 318 |   if (/\b(pause|freeze|halt)\s*(?:live|sim|simulation|playback)?\b/.test(lower) && !/\bmission\b/.test(lower)) {
 319 |     actions.push({ type: "live_playback", action: "pause" });
 320 |     notes.push("Paused simulation");
 321 |   } else if (/\b(play|resume|run)\s*(?:live|sim|simulation|playback)\b/.test(lower) || lower === "play") {
 322 |     actions.push({ type: "enter_live_lab", autoPlay: true });
 323 |     actions.push({ type: "live_playback", action: "play" });
 324 |     notes.push("Running live simulation");
 325 |   } else if (/\bstep\s*(\d+)?\s*(?:tick|ticks|step|steps|min|m)?\b/.test(lower) && !/\b(next step|tour|mission)\b/.test(lower)) {
 326 |     const sm = lower.match(/\bstep\s*(\d+)/);
 327 |     const steps = sm ? Math.max(1, Math.min(20, Number(sm[1]))) : 1;
 328 |     actions.push({ type: "enter_live_lab" });
 329 |     actions.push({ type: "live_playback", action: "step", steps });
 330 |     notes.push(`Stepped +${steps * 10}m`);
 331 |   } else if (/\breset\s*(?:live|sim|simulation)\b/.test(lower)) {
 332 |     actions.push({ type: "live_playback", action: "reset" });
 333 |     notes.push("Reset live simulation");
 334 |   }
 335 | 
 336 |   // Render style, time-of-day, camera & overlays
 337 |   const renderPatch: Extract<AlexControlAction, { type: "set_render_style" }> = { type: "set_render_style" };
 338 |   let hasRender = false;
 339 |   if (/\bvoxel\b/.test(lower)) {
 340 |     renderPatch.style = "voxel";
 341 |     hasRender = true;
 342 |     notes.push("Voxel 3D style");
 343 |   } else if (/\b(16[- ]?bit|retro|pixel)\b/.test(lower)) {
 344 |     renderPatch.style = "retro";
 345 |     hasRender = true;
 346 |     notes.push("16-bit retro style");
 347 |   } else if (/\brealistic(?:\s*3d|\s*style|\s*mode)?\b/.test(lower)) {
 348 |     renderPatch.style = "realistic";
 349 |     hasRender = true;
 350 |     notes.push("Realistic 3D style");
 351 |   }
 352 |   if (/\bnight(?:\s*thermal|\s*mode|\s*view)?\b/.test(lower)) {
 353 |     renderPatch.timeOfDay = "night";
 354 |     hasRender = true;
 355 |     notes.push("Night Thermal lighting");
 356 |   } else if (/\bgolden(?:\s*hour|\s*mode)?|sunset\b/.test(lower)) {
 357 |     renderPatch.timeOfDay = "golden";
 358 |     hasRender = true;
 359 |     notes.push("Golden Hour lighting");
 360 |   } else if (/\bdaylight|day mode|sunny\b/.test(lower)) {
 361 |     renderPatch.timeOfDay = "day";
 362 |     hasRender = true;
 363 |     notes.push("Daylight lighting");
 364 |   }
 365 |   if (/\btop[- ]?down|overhead\b/.test(lower)) {
 366 |     renderPatch.camera = "top";
 367 |     hasRender = true;
 368 |     notes.push("Top-down camera");
 369 |   } else if (/\bfocus\s*(?:on\s*)?fire|zoom\s*(?:to\s*)?fire\b/.test(lower)) {
 370 |     renderPatch.camera = "fire";
 371 |     hasRender = true;
 372 |     notes.push("Focused camera on fire front");
 373 |   } else if (/\blow\s*angle|cinematic low\b/.test(lower)) {
 374 |     renderPatch.camera = "low";
 375 |     hasRender = true;
 376 |     notes.push("Low cinematic camera");
 377 |   } else if (/\biso\s*(?:view|camera)|reset camera\b/.test(lower)) {
 378 |     renderPatch.camera = "iso";
 379 |     hasRender = true;
 380 |     notes.push("Isometric camera");
 381 |   }
 382 |   if (/\bauto[- ]?orbit|orbit camera|spin camera|orbit\b/.test(lower)) {
 383 |     renderPatch.autoOrbit = turnOff ? false : true;
 384 |     hasRender = true;
 385 |     notes.push(`Auto-orbit ${turnOff ? "off" : "on"}`);
 386 |   }
 387 |   if (/\bcontours?\b/.test(lower)) {
 388 |     renderPatch.showContours = !turnOff;
 389 |     hasRender = true;
 390 |     notes.push(`Contours ${turnOff ? "off" : "on"}`);
 391 |   }
 392 |   if (/\bstreamlines?\b/.test(lower)) {
 393 |     renderPatch.showStreamlines = !turnOff;
 394 |     hasRender = true;
 395 |     notes.push(`Wind streamlines ${turnOff ? "off" : "on"}`);
 396 |   }
 397 |   if (/\b(forest|trees)\b/.test(lower) && (turnOn || turnOff)) {
 398 |     renderPatch.showTrees = !turnOff;
 399 |     hasRender = true;
 400 |     notes.push(`Forest ${turnOff ? "off" : "on"}`);
 401 |   }
 402 |   if (hasRender) {
 403 |     actions.push(renderPatch);
 404 |   }
 405 | 
 406 |   // Base raster layer
 407 |   if (/\b(elevation|dem)\s*layer|show elevation\b/.test(lower)) {
 408 |     actions.push({ type: "set_base_layer", baseLayer: "elevation" });
 409 |     notes.push("Base layer: Elevation");
 410 |   } else if (/\bslope\s*layer|show slope\b/.test(lower)) {
 411 |     actions.push({ type: "set_base_layer", baseLayer: "slope" });
 412 |     notes.push("Base layer: Slope");
 413 |   } else if (/\bmoisture\s*layer|show moisture\b/.test(lower)) {
 414 |     actions.push({ type: "set_base_layer", baseLayer: "moisture" });
 415 |     notes.push("Base layer: Moisture");
 416 |   } else if (/\brisk\s*layer|show risk\b/.test(lower)) {
 417 |     actions.push({ type: "set_base_layer", baseLayer: "risk" });
 418 |     notes.push("Base layer: Ignition Risk");
 419 |   } else if (/\barrival\s*(?:layer|cone)|show arrival\b/.test(lower)) {
 420 |     actions.push({ type: "set_base_layer", baseLayer: "arrival" });
 421 |     notes.push("Base layer: Arrival Cone");
 422 |   } else if (/\bvegetation\s*layer|fuel\s*layer\b/.test(lower)) {
 423 |     actions.push({ type: "set_base_layer", baseLayer: "vegetation" });
 424 |     notes.push("Base layer: Vegetation");
 425 |   }
 426 | 
 427 |   // Mission 01 Wind Shift direct control
 428 |   if (/\b(disrupt|trigger wind shift|fire disruption)\b/.test(lower) && /\b(mission|wind|shift|disrupt)\b/.test(lower)) {
 429 |     actions.push({ type: "mission_control", action: "disrupt" });
 430 |     notes.push("Triggered Wind Shift mission disruption");
 431 |   } else if (/\breplan\b/.test(lower)) {
 432 |     actions.push({ type: "mission_control", action: "replan" });
 433 |     notes.push("Triggered autonomous mission replan");
 434 |   } else if (/\bcompare branch|run comparison branch\b/.test(lower)) {
 435 |     actions.push({ type: "mission_control", action: "compare" });
 436 |     notes.push("Running fair checkpoint-forked comparison");
 437 |   } else if (/\bopen\s*(?:mission\s*0?1|wind shift)\b/.test(lower)) {
 438 |     actions.push({ type: "mission_control", action: "open" });
 439 |     notes.push("Opened Mission 01: Wind Shift");
 440 |   }
 441 | 
 442 |   return {
 443 |     actions,
 444 |     summary: notes.length > 0 ? notes.join(" · ") : null,
 445 |   };
 446 | }
 447 | 
```
