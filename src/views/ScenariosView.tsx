import React, { useState } from "react";
import { Play, GitCompare } from "lucide-react";
import { DispatchStrategyId, ScenarioConfig } from "../core/contracts";
import { SCENARIO_PRESETS, ScenarioPresetSpec, STRATEGY_METADATA } from "../core/presets";

interface ScenariosViewProps {
  datasetVersionId: string;
  scenarios: ScenarioConfig[];
  onRunSingle: (payload: Record<string, unknown>) => Promise<void>;
  onRunCompare: (payload: Record<string, unknown>) => Promise<void>;
}

export function ScenariosView({
  datasetVersionId,
  scenarios,
  onRunSingle,
  onRunCompare,
}: ScenariosViewProps) {
  const [name, setName] = useState("Dry NE Ridge Wind Event");
  const [ignitionRow, setIgnitionRow] = useState(34);
  const [ignitionCol, setIgnitionCol] = useState(36);
  const [durationMinutes, setDurationMinutes] = useState(180);
  const [windSpeedMps, setWindSpeedMps] = useState(10.5);
  const [windFromDeg, setWindFromDeg] = useState(225);
  const [temperatureC, setTemperatureC] = useState(34);
  const [relativeHumidityPct, setRelativeHumidityPct] = useState(22);
  const [fuelMoistureMultiplier, setFuelMoistureMultiplier] = useState(0.82);
  const [strategyId, setStrategyId] = useState<DispatchStrategyId>("OPTIMISED_L3");
  const [reserveUnitCount, setReserveUnitCount] = useState(1);
  const [randomSeed, setRandomSeed] = useState(41027);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>(SCENARIO_PRESETS[0].presetId);

  const applyPreset = (p: ScenarioPresetSpec) => {
    setActivePresetId(p.presetId);
    setName(p.label);
    setIgnitionRow(p.ignitionCells[0].row);
    setIgnitionCol(p.ignitionCells[0].col);
    setDurationMinutes(p.durationMinutes);
    setWindSpeedMps(p.windSpeedMps);
    setWindFromDeg(p.windFromDeg);
    setTemperatureC(p.temperatureC);
    setRelativeHumidityPct(p.relativeHumidityPct);
    setFuelMoistureMultiplier(p.fuelMoistureMultiplier);
    setReserveUnitCount(p.reserveUnitCount);
    setRandomSeed(p.randomSeed);
  };

  const buildPayload = () => ({
    name: name.trim(),
    datasetVersionId,
    ignitionRow: Number(ignitionRow),
    ignitionCol: Number(ignitionCol),
    durationMinutes: Number(durationMinutes),
    windSpeedMps: Number(windSpeedMps),
    windFromDeg: Number(windFromDeg),
    temperatureC: Number(temperatureC),
    relativeHumidityPct: Number(relativeHumidityPct),
    fuelMoistureMultiplier: Number(fuelMoistureMultiplier),
    strategyId,
    reserveUnitCount: Number(reserveUnitCount),
    randomSeed: Number(randomSeed),
  });

  const handleSingle = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError("Scenario name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    try {
      await onRunSingle(buildPayload());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run scenario");
    } finally {
      setBusy(false);
    }
  };

  const handleCompare = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError("Scenario name must be at least 2 characters.");
      return;
    }
    setBusy(true);
    try {
      await onRunCompare(buildPayload());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run comparison");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2 font-mono text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]";

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4">
        <h1 className="text-xl font-bold font-display text-[var(--ink)]">Scenario Builder</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Configure immutable simulation parameters bound to{" "}
          <span className="font-mono text-[var(--ink)]">{datasetVersionId}</span>. Firing a scenario automatically triggers proactive Earth Intelligence &amp; firefighter dispatch sizing when Auto-Dispatch is enabled.
        </p>
      </div>

      {error && (
        <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
          {error}
        </div>
      )}

      {/* Hyper-Detailed Incident Scenario Presets */}
      <section className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
          <span>Incident Scenario Presets (4 Profiles)</span>
          <span>8 NWCG Units · 10 Assets · 5 Water Staging Nodes</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {SCENARIO_PRESETS.map((p) => {
            const active = activePresetId === p.presetId;
            return (
              <button
                key={p.presetId}
                type="button"
                onClick={() => applyPreset(p)}
                className={`text-left p-3.5 border transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--fire)] bg-[var(--fire-soft)]"
                    : "border-[var(--rule)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold font-display text-[var(--ink)]">
                    {p.label}
                  </span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 border shrink-0 ${
                      p.severityTag === "EXTREME" || p.severityTag === "HIGH"
                        ? "border-[var(--fire)] text-[var(--fire)]"
                        : p.severityTag === "LOW"
                          ? "border-[var(--sage)] text-[var(--sage-strong)]"
                          : "border-[var(--rule-strong)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {p.severityTag}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] mt-1.5 leading-snug">
                  {p.description}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono tnum text-[var(--ink-secondary)]">
                  <span>{p.windSpeedMps} m/s</span>
                  <span>{p.relativeHumidityPct}% RH</span>
                  <span>{p.temperatureC}°C</span>
                  <span>{p.ignitionCells.length} ign</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 surface p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-[var(--ink-muted)]">Scenario Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Ignition Row (0–63)</span>
              <input type="number" min={0} max={63} value={ignitionRow} onChange={(e) => setIgnitionRow(Number(e.target.value))} className={inputClass} />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Ignition Column (0–63)</span>
              <input type="number" min={0} max={63} value={ignitionCol} onChange={(e) => setIgnitionCol(Number(e.target.value))} className={inputClass} />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Wind Speed (m/s)</span>
              <input type="number" min={0} max={40} step={0.5} value={windSpeedMps} onChange={(e) => setWindSpeedMps(Number(e.target.value))} className={inputClass} />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Wind From Bearing (° · 225=SW)</span>
              <input type="number" min={0} max={360} value={windFromDeg} onChange={(e) => setWindFromDeg(Number(e.target.value))} className={inputClass} />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Temperature (°C)</span>
              <input type="number" min={-10} max={55} value={temperatureC} onChange={(e) => setTemperatureC(Number(e.target.value))} className={inputClass} />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Relative Humidity (%)</span>
              <input type="number" min={5} max={100} value={relativeHumidityPct} onChange={(e) => setRelativeHumidityPct(Number(e.target.value))} className={inputClass} />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Duration (minutes, up to 1440 / 24h)</span>
              <input type="number" min={30} max={1440} step={10} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className={inputClass} />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Fuel Moisture Multiplier</span>
              <input type="number" min={0.3} max={2.0} step={0.05} value={fuelMoistureMultiplier} onChange={(e) => setFuelMoistureMultiplier(Number(e.target.value))} className={inputClass} />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Dispatch Strategy</span>
              <select value={strategyId} onChange={(e) => setStrategyId(e.target.value as DispatchStrategyId)} className={inputClass}>
                {Object.entries(STRATEGY_METADATA).map(([id, meta]) => (
                  <option key={id} value={id}>
                    {meta.level} — {meta.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[var(--ink-muted)]">Reserve Units (L2/L3)</span>
              <input type="number" min={0} max={3} value={reserveUnitCount} onChange={(e) => setReserveUnitCount(Number(e.target.value))} className={inputClass} />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-[var(--ink-muted)]">Deterministic Random Seed</span>
              <input type="number" min={1} value={randomSeed} onChange={(e) => setRandomSeed(Number(e.target.value))} className={inputClass} />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--rule)]">
            <button
              type="button"
              disabled={busy}
              onClick={handleSingle}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? "Executing..." : "Fire Scenario Quest"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleCompare}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:bg-[var(--bg-terrain)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Run Fair A / B / C Comparison
            </button>
          </div>
        </section>

        <section className="surface p-4">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
            Saved Configurations ({scenarios.length})
          </h2>
          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {scenarios.map((s) => (
              <div
                key={s.scenarioId}
                className="p-2.5 border border-[var(--rule)] bg-[var(--bg-subtle)] text-xs"
              >
                <p className="font-medium text-[var(--ink)]">{s.name}</p>
                <p className="text-[10px] font-mono text-[var(--ink-muted)] mt-1">
                  {s.strategyId} · {s.durationMinutes}m · seed {s.randomSeed}
                </p>
                <p className="text-[10px] font-mono text-[var(--ink-muted)]">
                  hash {s.configHash.slice(0, 12)} · ({s.ignitionCells[0]?.row},{s.ignitionCells[0]?.col})
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
