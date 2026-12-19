import React, { useRef, useState } from "react";
import { CloudRain, Flame, RotateCcw, Send, Wind } from "lucide-react";

export interface LiveWeatherControls {
  windSpeedMps: number;
  windFromDeg: number;
  windShiftPerHourDeg: number;
  temperatureC: number;
  relativeHumidityPct: number;
  precipitationMmPerHr: number;
}

interface WindControlPanelProps {
  value: LiveWeatherControls;
  onChange: (next: LiveWeatherControls) => void;
  onApplyToPhysics?: (next: LiveWeatherControls, note?: string) => Promise<void>;
  baseWindFromDeg?: number;
  baseWindSpeedMps?: number;
  applying?: boolean;
  disabled?: boolean;
}

const COMPASS_DIRS = [
  { label: "N", deg: 0 },
  { label: "NE", deg: 45 },
  { label: "E", deg: 90 },
  { label: "SE", deg: 135 },
  { label: "S", deg: 180 },
  { label: "SW", deg: 225 },
  { label: "W", deg: 270 },
  { label: "NW", deg: 315 },
];

export function WindControlPanel({
  value,
  onChange,
  onApplyToPhysics,
  baseWindFromDeg,
  baseWindSpeedMps,
  applying = false,
  disabled = false,
}: WindControlPanelProps) {
  const dialRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);

  const setBearingFromPointer = (clientX: number, clientY: number) => {
    const svg = dialRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    onChange({ ...value, windFromDeg: Math.round(deg) });
  };

  const toDeg = Math.round((value.windFromDeg + 180) % 360);
  const arrowRad = ((toDeg - 90) * Math.PI) / 180;
  const fromRad = ((value.windFromDeg - 90) * Math.PI) / 180;
  const ax = 60 + Math.cos(arrowRad) * 34;
  const ay = 60 + Math.sin(arrowRad) * 34;
  const fx = 60 + Math.cos(fromRad) * 38;
  const fy = 60 + Math.sin(fromRad) * 38;

  const applyPreset = (patch: Partial<LiveWeatherControls>, note: string) => {
    const next = { ...value, ...patch };
    onChange(next);
    if (onApplyToPhysics && !disabled) {
      void onApplyToPhysics(next, note);
    }
  };

  return (
    <div className="surface p-3.5 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
        <span className="inline-flex items-center gap-1.5 font-display font-semibold text-[var(--ink)]">
          <Wind className="w-3.5 h-3.5 text-[var(--fire)]" />
          Live Wind &amp; Atmosphere Studio
        </span>
        <span className="font-mono text-[10px] tnum text-[var(--fire)]">
          {value.windSpeedMps.toFixed(1)} m/s · {Math.round(value.windFromDeg)}°→{toDeg}°
        </span>
      </div>

      {/* Interactive Compass Dial + Quick Cardinal Controls */}
      <div className="flex items-center gap-3">
        <svg
          ref={dialRef}
          viewBox="0 0 120 120"
          className="w-24 h-24 shrink-0 cursor-grab active:cursor-grabbing select-none touch-none"
          onPointerDown={(e) => {
            setDragging(true);
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setBearingFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setBearingFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        >
          <circle cx="60" cy="60" r="52" fill="var(--bg-subtle)" stroke="var(--rule-strong)" strokeWidth="1.5" />
          <circle cx="60" cy="60" r="38" fill="none" stroke="var(--rule)" strokeWidth="1" strokeDasharray="2 3" />
          {/* Cardinal labels */}
          <text x="60" y="17" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">N</text>
          <text x="104" y="63" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">E</text>
          <text x="60" y="109" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">S</text>
          <text x="16" y="63" textAnchor="middle" fill="var(--ink-muted)" fontSize="8" fontFamily="monospace">W</text>

          {/* Base wind ghost line */}
          {typeof baseWindFromDeg === "number" && (
            <line
              x1="60"
              y1="60"
              x2={60 + Math.cos((((baseWindFromDeg + 180) - 90) * Math.PI) / 180) * 34}
              y2={60 + Math.sin((((baseWindFromDeg + 180) - 90) * Math.PI) / 180) * 34}
              stroke="#94a3b8"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          {/* Wind shaft blowing FROM -> TOWARD */}
          <line x1={fx} y1={fy} x2={ax} y2={ay} stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx={fx} cy={fy} r="4.5" fill="var(--bg-canvas)" stroke="#f97316" strokeWidth="2" />
          <circle cx={ax} cy={ay} r="3.5" fill="#f97316" />
          <circle cx="60" cy="60" r="2.2" fill="var(--ink)" />
        </svg>

        <div className="flex-1 space-y-2">
          <div className="grid grid-cols-4 gap-1">
            {COMPASS_DIRS.map((d) => (
              <button
                key={d.label}
                type="button"
                onClick={() => onChange({ ...value, windFromDeg: d.deg })}
                className={`py-0.5 text-[10px] font-mono border cursor-pointer ${
                  Math.abs(((value.windFromDeg - d.deg + 540) % 360) - 180) <= 15
                    ? "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)] font-semibold"
                    : "border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  { windFromDeg: (value.windFromDeg + 180) % 360 },
                  `Instant 180° wind reversal to ${(value.windFromDeg + 180) % 360}°`,
                )
              }
              className="flex-1 inline-flex items-center justify-center gap-1 py-1 px-2 text-[10px] font-mono font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              +180° Flip
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  {
                    windSpeedMps: 28,
                    relativeHumidityPct: 10,
                    temperatureC: 42,
                    precipitationMmPerHr: 0,
                  },
                  "Gale ember storm preset applied",
                )
              }
              className="py-1 px-2 text-[10px] font-mono border border-[var(--fire)] text-[var(--fire)] hover:bg-[var(--fire-soft)] cursor-pointer"
              title="Gale ember storm (28 m/s, 42°C, 10% RH)"
            >
              <Flame className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(
                  { precipitationMmPerHr: value.precipitationMmPerHr > 0 ? 0 : 12, relativeHumidityPct: 78 },
                  value.precipitationMmPerHr > 0 ? "Rain cleared" : "Heavy rain front (12 mm/hr)",
                )
              }
              className={`py-1 px-2 text-[10px] font-mono border cursor-pointer ${
                value.precipitationMmPerHr > 0
                  ? "border-sky-400 bg-sky-500/20 text-sky-400"
                  : "border-[var(--rule-strong)] text-[var(--ink-secondary)]"
              }`}
              title="Toggle heavy rain squall"
            >
              <CloudRain className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-2 text-[10px] font-mono tnum">
        <label className="block space-y-0.5">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>WIND SPEED</span>
            <span className="text-[var(--ink)]">
              {value.windSpeedMps.toFixed(1)} m/s ({(value.windSpeedMps * 3.6).toFixed(0)} km/h)
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={40}
            step={0.5}
            value={value.windSpeedMps}
            onChange={(e) => onChange({ ...value, windSpeedMps: Number(e.target.value) })}
            className="w-full"
          />
        </label>

        <label className="block space-y-0.5">
          <div className="flex justify-between text-[var(--ink-muted)]">
            <span>BEARING (FROM)</span>
            <span className="text-[var(--ink)]">{Math.round(value.windFromDeg)}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={Math.round(value.windFromDeg)}
            onChange={(e) => onChange({ ...value, windFromDeg: Number(e.target.value) })}
            className="w-full"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>DRIFT/HR</span>
              <span className="text-[var(--ink)]">{value.windShiftPerHourDeg}°</span>
            </div>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={value.windShiftPerHourDeg}
              onChange={(e) => onChange({ ...value, windShiftPerHourDeg: Number(e.target.value) })}
              className="w-full"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>RAIN</span>
              <span className="text-[var(--ink)]">{value.precipitationMmPerHr.toFixed(1)} mm/h</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={0.5}
              value={value.precipitationMmPerHr}
              onChange={(e) => onChange({ ...value, precipitationMmPerHr: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>TEMP</span>
              <span className="text-[var(--ink)]">{value.temperatureC}°C</span>
            </div>
            <input
              type="range"
              min={5}
              max={52}
              step={1}
              value={value.temperatureC}
              onChange={(e) => onChange({ ...value, temperatureC: Number(e.target.value) })}
              className="w-full"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[var(--ink-muted)]">
              <span>HUMIDITY</span>
              <span className="text-[var(--ink)]">{value.relativeHumidityPct}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={98}
              step={1}
              value={value.relativeHumidityPct}
              onChange={(e) => onChange({ ...value, relativeHumidityPct: Number(e.target.value) })}
              className="w-full"
            />
          </label>
        </div>
      </div>

      {onApplyToPhysics && (
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={disabled || applying}
            onClick={() => void onApplyToPhysics(value)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-40"
          >
            <Send className="w-3 h-3" />
            {applying ? "Applying..." : "Apply to Live Physics"}
          </button>
          {typeof baseWindFromDeg === "number" && typeof baseWindSpeedMps === "number" && (
            <button
              type="button"
              disabled={disabled || applying}
              onClick={() =>
                applyPreset(
                  { windFromDeg: baseWindFromDeg, windSpeedMps: baseWindSpeedMps, precipitationMmPerHr: 0 },
                  "Restored wind to base scenario values",
                )
              }
              className="py-1.5 px-2.5 text-[10px] font-mono border border-[var(--rule-strong)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
            >
              Base
            </button>
          )}
        </div>
      )}
    </div>
  );
}
