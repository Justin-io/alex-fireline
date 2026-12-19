// Canonical ALEX Full-Control Action Contracts & Deterministic Offline Parser.
// Strictly validated with Zod so every voice tool call or text command produces
// safe, bounded UI/simulation directives without ever mutating core physics invariants directly.

import { z } from "zod";

export const AlexViewModeSchema = z.enum(["real", "2d", "3d"]);
export const AlexBrushModeSchema = z.enum(["inspect", "ignite", "retardant", "water", "fireline"]);
export const AlexRenderStyleSchema = z.enum(["realistic", "voxel", "retro"]);
export const AlexTimeOfDaySchema = z.enum(["day", "golden", "night"]);
export const AlexCameraPresetSchema = z.enum(["iso", "top", "low", "fire", "secondary"]);
export const AlexBaseLayerSchema = z.enum([
  "vegetation",
  "elevation",
  "slope",
  "moisture",
  "risk",
  "arrival",
  "dnbr",
]);
export const AlexOverlayKeySchema = z.enum([
  "fireState",
  "suppression",
  "roads",
  "water",
  "assets",
  "units",
  "routes",
  "wind",
  "gridLines",
]);

export const AlexControlActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("set_view_mode"),
    viewMode: AlexViewModeSchema,
  }),
  z.object({
    type: z.literal("enter_live_lab"),
    viewMode: AlexViewModeSchema.optional(),
    autoPlay: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("exit_live_lab"),
  }),
  z.object({
    type: z.literal("live_playback"),
    action: z.enum(["play", "pause", "step", "reset"]),
    steps: z.number().int().min(1).max(20).optional(),
    speedMs: z.number().int().min(120).max(2000).optional(),
  }),
  z.object({
    type: z.literal("set_weather"),
    preset: z.enum(["flip180", "foehn", "monsoon", "calm"]).optional(),
    windSpeedMps: z.number().min(0.5).max(35).optional(),
    windFromDeg: z.number().min(0).max(360).optional(),
    windDeltaDeg: z.number().min(-360).max(360).optional(),
    temperatureC: z.number().min(-5).max(52).optional(),
    relativeHumidityPct: z.number().min(5).max(100).optional(),
    precipitationMmPerHr: z.number().min(0).max(50).optional(),
  }),
  z.object({
    type: z.literal("set_physics_toggles"),
    enableCrownFire: z.boolean().optional(),
    enableSpotting: z.boolean().optional(),
    enableDynamicMoisture: z.boolean().optional(),
    enableFluid: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("set_fluid_params"),
    enableFluid: z.boolean().optional(),
    resetFluid: z.boolean().optional(),
    vorticity: z.number().min(0).max(45).optional(),
    buoyancy: z.number().min(0.2).max(3.5).optional(),
    viscosity: z.number().min(0).max(0.004).optional(),
    smokeDensityScale: z.number().min(0.2).max(2.5).optional(),
    windCoupling: z.number().min(0.1).max(2.5).optional(),
    showFluidSheets: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("apply_brush"),
    mode: AlexBrushModeSchema,
    row: z.number().int().min(0).max(63).optional(),
    col: z.number().int().min(0).max(63).optional(),
    radius: z.number().int().min(0).max(6).optional(),
  }),
  z.object({
    type: z.literal("set_render_style"),
    style: AlexRenderStyleSchema.optional(),
    timeOfDay: AlexTimeOfDaySchema.optional(),
    camera: AlexCameraPresetSchema.optional(),
    autoOrbit: z.boolean().optional(),
    exaggeration: z.number().min(0.6).max(3.0).optional(),
    showTrees: z.boolean().optional(),
    showParticles: z.boolean().optional(),
    showStreamlines: z.boolean().optional(),
    showContours: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("set_base_layer"),
    baseLayer: AlexBaseLayerSchema,
  }),
  z.object({
    type: z.literal("set_overlay"),
    overlay: AlexOverlayKeySchema,
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal("mission_control"),
    action: z.enum(["open", "step", "disrupt", "replan", "compare", "close"]),
    steps: z.number().int().min(1).max(30).optional(),
  }),
]);

export type AlexControlAction = z.infer<typeof AlexControlActionSchema>;

function parseGridCoordPair(text: string): { row: number; col: number } | null {
  const mExplicit = text.match(/r(?:ow)?\s*[:=]?\s*(\d{1,2})\s*[,;/\s]+\s*c(?:ol(?:umn)?)?\s*[:=]?\s*(\d{1,2})/i);
  if (mExplicit) {
    const row = Number(mExplicit[1]);
    const col = Number(mExplicit[2]);
    if (row >= 0 && row <= 63 && col >= 0 && col <= 63) return { row, col };
  }
  const mPair = text.match(/(?:at|near|cell)\s*\(?\s*(\d{1,2})\s*[, ]\s*(\d{1,2})\s*\)?/i);
  if (mPair) {
    const row = Number(mPair[1]);
    const col = Number(mPair[2]);
    if (row >= 0 && row <= 63 && col >= 0 && col <= 63) return { row, col };
  }
  return null;
}

/**
 * Deterministic natural-language parser translating operator commands into validated
 * AlexControlActions (works offline with zero API keys AND complements Gemini Live tools).
 */
export function parseAlexControlCommands(rawMessage: string): {
  actions: AlexControlAction[];
  summary: string | null;
} {
  const text = rawMessage.trim();
  const lower = text.toLowerCase();
  const actions: AlexControlAction[] = [];
  const notes: string[] = [];

  const turnOff = /\b(off|disable|hide|stop|mute|remove|deactivate)\b/.test(lower);
  const turnOn = /\b(on|enable|show|activate|start)\b/.test(lower) && !turnOff;

  // Live Lab entry / exit
  if (/\b(live lab|sandbox|interactive sim|live sim|live mode)\b/.test(lower)) {
    if (/\b(exit|close|leave|stop)\b/.test(lower) && !/\b(start|open|enter)\b/.test(lower)) {
      actions.push({ type: "exit_live_lab" });
      notes.push("Exited Live Lab back to Replay");
    } else {
      const vm = /\b2d\b/.test(lower) ? "2d" : /\breal\s*map\b/.test(lower) ? "real" : "3d";
      actions.push({ type: "enter_live_lab", viewMode: vm, autoPlay: /\b(play|run|start)\b/.test(lower) });
      notes.push(`Opened Live Lab (${vm.toUpperCase()})`);
    }
  } else if (/\b(3d\s*terrain|3d\s*view|switch to 3d|open 3d|show 3d)\b/.test(lower)) {
    actions.push({ type: "set_view_mode", viewMode: "3d" });
    notes.push("Switched to 3D Terrain");
  } else if (/\b(2d\s*grid|2d\s*map|switch to 2d|open 2d|show 2d)\b/.test(lower)) {
    actions.push({ type: "set_view_mode", viewMode: "2d" });
    notes.push("Switched to 2D Grid");
  } else if (/\b(real\s*map|satellite\s*map|switch to real)\b/.test(lower)) {
    actions.push({ type: "set_view_mode", viewMode: "real" });
    notes.push("Switched to Real Map");
  }

  // Fluid / liquid motion controls
  if (/\b(fluid|liquid|navier|smoke physics|turbulence|vorticity|buoyancy|viscosity|swirl|billow)\b/.test(lower)) {
    const patch: Extract<AlexControlAction, { type: "set_fluid_params" }> = { type: "set_fluid_params" };
    if (/\breset\b/.test(lower)) {
      patch.resetFluid = true;
      notes.push("Reset fluid field");
    }
    if (/\b(off|disable|hide)\b/.test(lower)) {
      patch.enableFluid = false;
      notes.push("Disabled fluid solver");
    } else {
      patch.enableFluid = true;
      patch.showFluidSheets = true;
    }

    const vMatch = lower.match(/vorticity\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
    if (vMatch) {
      patch.vorticity = Math.max(0, Math.min(45, Number(vMatch[1])));
      notes.push(`Vorticity ${patch.vorticity}`);
    } else if (/\b(max|extreme|high|wild|intense)\s*(?:vorticity|turbulence|swirl|liquid)\b/.test(lower)) {
      patch.vorticity = 40;
      patch.buoyancy = 2.6;
      notes.push("Max liquid turbulence (vorticity 40, buoyancy 2.6)");
    } else if (/\b(calm|low|smooth|gentle)\s*(?:fluid|flow|vorticity|turbulence)\b/.test(lower)) {
      patch.vorticity = 6;
      patch.buoyancy = 0.85;
      notes.push("Gentle laminar flow (vorticity 6)");
    }

    const bMatch = lower.match(/buoyancy\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
    if (bMatch) {
      patch.buoyancy = Math.max(0.2, Math.min(3.5, Number(bMatch[1])));
      notes.push(`Buoyancy ${patch.buoyancy}`);
    }

    const viscMatch = lower.match(/viscosity\s*(?:to|=)?\s*(\d+(?:\.\d+)?)/);
    if (viscMatch) {
      const val = Number(viscMatch[1]);
      patch.viscosity = Math.max(0, Math.min(0.004, val > 0.01 ? val / 1000 : val));
      notes.push(`Viscosity ${patch.viscosity}`);
    }

    if (/\b(thick|heavy|dense)\s*smoke\b/.test(lower)) {
      patch.smokeDensityScale = 2.1;
      notes.push("Thick smoke density (2.1×)");
    } else if (/\b(light|thin|clear)\s*smoke\b/.test(lower)) {
      patch.smokeDensityScale = 0.55;
      notes.push("Light smoke density (0.55×)");
    }
    actions.push(patch);
    if (notes.length === 0) notes.push("Enabled Navier-Stokes liquid fire & smoke solver");
  } else if (/\b(thick|heavy|dense)\s*smoke\b/.test(lower)) {
    actions.push({ type: "set_fluid_params", enableFluid: true, smokeDensityScale: 2.1, showFluidSheets: true });
    notes.push("Thick incompressible smoke (2.1×)");
  }

  // Tactical brush + coordinate actions (ignite, retardant, water, fireline)
  const coord = parseGridCoordPair(text);
  if (/\b(ignite|spot fire|light fire|burn)\b/.test(lower) && !/\b(burned|burnable|compare|metric)\b/.test(lower)) {
    actions.push({ type: "enter_live_lab" });
    actions.push({ type: "apply_brush", mode: "ignite", ...(coord ?? {}) });
    notes.push(coord ? `Ignited spot fire at (${coord.row}, ${coord.col})` : "Selected Ignite Spot brush");
  } else if (/\b(retardant|phos[- ]?chek|air drop|aerial drop)\b/.test(lower)) {
    actions.push({ type: "enter_live_lab" });
    actions.push({ type: "apply_brush", mode: "retardant", ...(coord ?? {}) });
    notes.push(coord ? `Dropped retardant at (${coord.row}, ${coord.col})` : "Selected Retardant Drop brush");
  } else if (/\b(water drop|drop water|douse|extinguish|spray)\b/.test(lower)) {
    actions.push({ type: "enter_live_lab" });
    actions.push({ type: "apply_brush", mode: "water", ...(coord ?? {}) });
    notes.push(coord ? `Dropped water at (${coord.row}, ${coord.col})` : "Selected Water Drop brush");
  } else if (/\b(fireline|cut line|dozer line|containment line|trench)\b/.test(lower)) {
    actions.push({ type: "enter_live_lab" });
    actions.push({ type: "apply_brush", mode: "fireline", ...(coord ?? {}) });
    notes.push(coord ? `Cut fireline at (${coord.row}, ${coord.col})` : "Selected Fireline brush");
  } else if (/\binspect\s*(?:mode|brush|tool)\b/.test(lower)) {
    actions.push({ type: "apply_brush", mode: "inspect" });
    notes.push("Selected Inspect brush");
  }

  // Live weather / wind commands
  const weatherPatch: Extract<AlexControlAction, { type: "set_weather" }> = { type: "set_weather" };
  let hasWeather = false;
  if (/\b(flip|reverse)\s*wind|180\s*(?:deg|°)?\s*(?:flip|wind|shift|reversal)\b/.test(lower)) {
    weatherPatch.preset = "flip180";
    hasWeather = true;
    notes.push("Reversed wind 180°");
  } else if (/\bfoehn|blowup gale|windstorm|gale\b/.test(lower)) {
    weatherPatch.preset = "foehn";
    hasWeather = true;
    notes.push("Applied Foehn Gale preset");
  } else if (/\bmonsoon|heavy rain|rainstorm|squall|pour\b/.test(lower)) {
    weatherPatch.preset = "monsoon";
    hasWeather = true;
    notes.push("Applied Monsoon Rain preset");
  } else if (/\bcalm weather|calm wind|stop wind\b/.test(lower)) {
    weatherPatch.preset = "calm";
    hasWeather = true;
    notes.push("Applied Calm weather preset");
  }
  const spdMatch = lower.match(/wind(?:\s+speed)?\s*(?:to|at|=)?\s*(\d+(?:\.\d+)?)\s*(?:m\/s|mps)?/);
  if (spdMatch && !weatherPatch.preset) {
    weatherPatch.windSpeedMps = Math.max(0.5, Math.min(35, Number(spdMatch[1])));
    hasWeather = true;
    notes.push(`Wind ${weatherPatch.windSpeedMps} m/s`);
  }
  const degMatch = lower.match(/(?:from|bearing|direction|dir)\s*(\d{1,3})\s*(?:deg|°)?/);
  if (degMatch) {
    weatherPatch.windFromDeg = ((Number(degMatch[1]) % 360) + 360) % 360;
    hasWeather = true;
    notes.push(`Wind from ${weatherPatch.windFromDeg}°`);
  }
  const tempMatch = lower.match(/temp(?:erature)?\s*(?:to|at|=)?\s*(\d{1,2})\s*°?c?/);
  if (tempMatch) {
    weatherPatch.temperatureC = Math.max(-5, Math.min(52, Number(tempMatch[1])));
    hasWeather = true;
    notes.push(`Temp ${weatherPatch.temperatureC}°C`);
  }
  const rhMatch = lower.match(/(?:rh|humidity)\s*(?:to|at|=)?\s*(\d{1,3})\s*%?/);
  if (rhMatch) {
    weatherPatch.relativeHumidityPct = Math.max(5, Math.min(100, Number(rhMatch[1])));
    hasWeather = true;
    notes.push(`RH ${weatherPatch.relativeHumidityPct}%`);
  }
  const rainMatch = lower.match(/rain\s*(?:to|at|=)?\s*(\d+(?:\.\d+)?)\s*(?:mm)?/);
  if (rainMatch && !weatherPatch.preset) {
    weatherPatch.precipitationMmPerHr = Math.max(0, Math.min(50, Number(rainMatch[1])));
    hasWeather = true;
    notes.push(`Rain ${weatherPatch.precipitationMmPerHr} mm/h`);
  }
  if (hasWeather) {
    actions.push(weatherPatch);
  }

  // Physics toggles
  if (/\bcrown\s*fire\b/.test(lower)) {
    actions.push({ type: "set_physics_toggles", enableCrownFire: !turnOff });
    notes.push(`Crown fire ${turnOff ? "off" : "on"}`);
  }
  if (/\b(?:ember\s*)?spotting\b/.test(lower)) {
    actions.push({ type: "set_physics_toggles", enableSpotting: !turnOff });
    notes.push(`Ember spotting ${turnOff ? "off" : "on"}`);
  }
  if (/\bemc\b|dynamic moisture/.test(lower)) {
    actions.push({ type: "set_physics_toggles", enableDynamicMoisture: !turnOff });
    notes.push(`Dynamic EMC ${turnOff ? "off" : "on"}`);
  }

  // Playback
  if (/\b(pause|freeze|halt)\s*(?:live|sim|simulation|playback)?\b/.test(lower) && !/\bmission\b/.test(lower)) {
    actions.push({ type: "live_playback", action: "pause" });
    notes.push("Paused simulation");
  } else if (/\b(play|resume|run)\s*(?:live|sim|simulation|playback)\b/.test(lower) || lower === "play") {
    actions.push({ type: "enter_live_lab", autoPlay: true });
    actions.push({ type: "live_playback", action: "play" });
    notes.push("Running live simulation");
  } else if (/\bstep\s*(\d+)?\s*(?:tick|ticks|step|steps|min|m)?\b/.test(lower) && !/\b(next step|tour|mission)\b/.test(lower)) {
    const sm = lower.match(/\bstep\s*(\d+)/);
    const steps = sm ? Math.max(1, Math.min(20, Number(sm[1]))) : 1;
    actions.push({ type: "enter_live_lab" });
    actions.push({ type: "live_playback", action: "step", steps });
    notes.push(`Stepped +${steps * 10}m`);
  } else if (/\breset\s*(?:live|sim|simulation)\b/.test(lower)) {
    actions.push({ type: "live_playback", action: "reset" });
    notes.push("Reset live simulation");
  }

  // Render style, time-of-day, camera & overlays
  const renderPatch: Extract<AlexControlAction, { type: "set_render_style" }> = { type: "set_render_style" };
  let hasRender = false;
  if (/\bvoxel\b/.test(lower)) {
    renderPatch.style = "voxel";
    hasRender = true;
    notes.push("Voxel 3D style");
  } else if (/\b(16[- ]?bit|retro|pixel)\b/.test(lower)) {
    renderPatch.style = "retro";
    hasRender = true;
    notes.push("16-bit retro style");
  } else if (/\brealistic(?:\s*3d|\s*style|\s*mode)?\b/.test(lower)) {
    renderPatch.style = "realistic";
    hasRender = true;
    notes.push("Realistic 3D style");
  }
  if (/\bnight(?:\s*thermal|\s*mode|\s*view)?\b/.test(lower)) {
    renderPatch.timeOfDay = "night";
    hasRender = true;
    notes.push("Night Thermal lighting");
  } else if (/\bgolden(?:\s*hour|\s*mode)?|sunset\b/.test(lower)) {
    renderPatch.timeOfDay = "golden";
    hasRender = true;
    notes.push("Golden Hour lighting");
  } else if (/\bdaylight|day mode|sunny\b/.test(lower)) {
    renderPatch.timeOfDay = "day";
    hasRender = true;
    notes.push("Daylight lighting");
  }
  if (/\btop[- ]?down|overhead\b/.test(lower)) {
    renderPatch.camera = "top";
    hasRender = true;
    notes.push("Top-down camera");
  } else if (/\bfocus\s*(?:on\s*)?fire|zoom\s*(?:to\s*)?fire\b/.test(lower)) {
    renderPatch.camera = "fire";
    hasRender = true;
    notes.push("Focused camera on fire front");
  } else if (/\blow\s*angle|cinematic low\b/.test(lower)) {
    renderPatch.camera = "low";
    hasRender = true;
    notes.push("Low cinematic camera");
  } else if (/\biso\s*(?:view|camera)|reset camera\b/.test(lower)) {
    renderPatch.camera = "iso";
    hasRender = true;
    notes.push("Isometric camera");
  }
  if (/\bauto[- ]?orbit|orbit camera|spin camera|orbit\b/.test(lower)) {
    renderPatch.autoOrbit = turnOff ? false : true;
    hasRender = true;
    notes.push(`Auto-orbit ${turnOff ? "off" : "on"}`);
  }
  if (/\bcontours?\b/.test(lower)) {
    renderPatch.showContours = !turnOff;
    hasRender = true;
    notes.push(`Contours ${turnOff ? "off" : "on"}`);
  }
  if (/\bstreamlines?\b/.test(lower)) {
    renderPatch.showStreamlines = !turnOff;
    hasRender = true;
    notes.push(`Wind streamlines ${turnOff ? "off" : "on"}`);
  }
  if (/\b(forest|trees)\b/.test(lower) && (turnOn || turnOff)) {
    renderPatch.showTrees = !turnOff;
    hasRender = true;
    notes.push(`Forest ${turnOff ? "off" : "on"}`);
  }
  if (hasRender) {
    actions.push(renderPatch);
  }

  // Base raster layer
  if (/\b(elevation|dem)\s*layer|show elevation\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "elevation" });
    notes.push("Base layer: Elevation");
  } else if (/\bslope\s*layer|show slope\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "slope" });
    notes.push("Base layer: Slope");
  } else if (/\bmoisture\s*layer|show moisture\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "moisture" });
    notes.push("Base layer: Moisture");
  } else if (/\brisk\s*layer|show risk\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "risk" });
    notes.push("Base layer: Ignition Risk");
  } else if (/\barrival\s*(?:layer|cone)|show arrival\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "arrival" });
    notes.push("Base layer: Arrival Cone");
  } else if (/\bvegetation\s*layer|fuel\s*layer\b/.test(lower)) {
    actions.push({ type: "set_base_layer", baseLayer: "vegetation" });
    notes.push("Base layer: Vegetation");
  }

  // Mission 01 Wind Shift direct control
  if (/\b(disrupt|trigger wind shift|fire disruption)\b/.test(lower) && /\b(mission|wind|shift|disrupt)\b/.test(lower)) {
    actions.push({ type: "mission_control", action: "disrupt" });
    notes.push("Triggered Wind Shift mission disruption");
  } else if (/\breplan\b/.test(lower)) {
    actions.push({ type: "mission_control", action: "replan" });
    notes.push("Triggered autonomous mission replan");
  } else if (/\bcompare branch|run comparison branch\b/.test(lower)) {
    actions.push({ type: "mission_control", action: "compare" });
    notes.push("Running fair checkpoint-forked comparison");
  } else if (/\bopen\s*(?:mission\s*0?1|wind shift)\b/.test(lower)) {
    actions.push({ type: "mission_control", action: "open" });
    notes.push("Opened Mission 01: Wind Shift");
  }

  return {
    actions,
    summary: notes.length > 0 ? notes.join(" · ") : null,
  };
}
