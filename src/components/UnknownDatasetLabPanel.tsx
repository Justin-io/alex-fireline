import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, ShieldAlert, Sparkles } from "lucide-react";
import type { UniversalUnknownAnalysis } from "../core/universalBlackoutAdapter";
import { EChartBox } from "./EChartBox";

interface UnknownPanelProps {
  dark: boolean;
  oodStressTests: Record<string, unknown> | null;
  conformalSummary: Record<string, Record<string, { q90Residual: number; empiricalCov90Set: number; empiricalCov90Interval: number }>> | null;
  dawidSkeneBenchmark: {
    clean: { sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
    rogueInvertedDroneB: { rogueSourcesDetected: string[]; sources: Record<string, { tpr: number; fpr: number; youdenJ: number; trust: number; inverted: boolean }> };
  } | null;
  futureExtrapolation: Record<string, { enkfOnly: { rocAuc: number; logLoss: number }; causalBlend: { rocAuc: number; logLoss: number } }> | null;
  scenarioOodChecks: Record<string, { maxPsi: number; regime: string; psiWind: number; psiHumidity: number; psiThermal: number }> | null;
}

const DEMO_MESSY_CSV = (() => {
  const rows = ["sensor_id,grid_id,obs_step,heat_pct,wind_mph,temp_fahrenheit,alt_ft"];
  for (let i = 0; i < 42; i++) {
    const hot = i % 3 === 0;
    const cid = `C${2000 + i}`;
    rows.push(`UAV_NEW_1,${cid},20,${hot ? 84 + (i % 8) : 14 + (i % 9)},${18 + (i % 6)},${82 + (i % 5)},6200`);
    rows.push(`SAT_EXT_2,${cid},20,${hot ? 79 + (i % 10) : 18 + (i % 10)},${19 + (i % 5)},${83 + (i % 4)},6210`);
    rows.push(`TWR_EXT_3,${cid},20,${hot ? 88 + (i % 7) : 10 + (i % 8)},${17 + (i % 5)},${81 + (i % 5)},6195`);
    // Rogue unseen sensor emits inverted signal!
    rows.push(`ROGUE_SEN_X,${cid},20,${hot ? 9 + (i % 7) : 87 + (i % 8)},${18 + (i % 6)},${82 + (i % 4)},6205`);
  }
  rows.push("UAV_NEW_1,C2000,20,-999,20,84,6200");
  rows.push("SAT_EXT_2,C2001,20,165,20,84,6200");
  rows.push("TWR_EXT_3,C2002,20,NA,20,84,6200");
  rows.push("UAV_NEW_1,C2000,20,84,18,82,6200");
  return rows.join("\n");
})();

function MiniGridCanvas({ grid, label, colorMode }: { grid: number[]; label: string; colorMode: "fire" | "new" | "unc" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = 4;
    const size = 64 * scale;
    canvas.width = size;
    canvas.height = size;
    const img = ctx.createImageData(size, size);
    const buf = img.data;
    for (let r = 0; r < 64; r++) {
      for (let c = 0; c < 64; c++) {
        const t = Math.max(0, Math.min(1, grid[r * 64 + c] ?? 0));
        let R = 20, G = 24, B = 32;
        if (colorMode === "fire") { R = 20 + t * 235; G = 22 + t * 130; B = 28 + (1 - t) * 16; }
        else if (colorMode === "new") { R = 18 + t * 235; G = 38 + t * 135; B = 58 - t * 28; }
        else { R = 24 + t * 155; G = 34 + t * 70; B = 64 + t * 185; }
        const dy = (63 - r) * scale;
        const dx = c * scale;
        for (let py = 0; py < scale; py++) {
          for (let px = 0; px < scale; px++) {
            const p = ((dy + py) * size + (dx + px)) * 4;
            buf[p] = R; buf[p + 1] = G; buf[p + 2] = B; buf[p + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [grid, colorMode]);
  return (
    <div className="relative rounded-[12px] overflow-hidden border border-[var(--rule)] bg-[#0b0d0c]">
      <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/75 text-[9px] font-mono text-white">{label}</div>
      <canvas ref={ref} className="w-full aspect-square" style={{ imageRendering: "pixelated" }} />
    </div>
  );
}

export function UnknownDatasetLabPanel({
  dark,
  oodStressTests,
  conformalSummary,
  dawidSkeneBenchmark,
  futureExtrapolation,
  scenarioOodChecks,
}: UnknownPanelProps) {
  const [samples, setSamples] = useState<string[]>([]);
  const [result, setResult] = useState<UniversalUnknownAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/v1/blackout/unknown-samples")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => setSamples(j.items ?? []))
      .catch(() => {});
  }, []);

  const submitRaw = async (fileName: string, content: string) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/v1/blackout/ingest-unknown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, content }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setResult(j as UniversalUnknownAnalysis);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const runRealSample = async (name: string) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/v1/blackout/run-sample/${encodeURIComponent(name)}`, { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setResult(j as UniversalUnknownAnalysis);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") void submitRaw(file.name, reader.result);
    };
    reader.readAsText(file);
  };

  const dsBarOption = useMemo(() => {
    if (!result?.dawidSkene.active) return {};
    const srcs = result.dawidSkene.sources;
    return {
      grid: { left: 95, right: 18, top: 18, bottom: 26 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "value", min: 0, max: 1, name: "Trust" },
      yAxis: { type: "category", data: srcs.map((s) => s.sourceId) },
      series: [{
        type: "bar",
        data: srcs.map((s) => ({
          value: s.trust,
          itemStyle: { color: s.inverted ? "#ef4444" : s.trust > 0.7 ? "#10b981" : "#f59e0b" },
        })),
        label: { show: true, position: "right", fontSize: 10, color: dark ? "#e2e8f0" : "#0f172a" },
      }],
    };
  }, [result, dark]);

  const dsBenchOption = useMemo(() => {
    if (!dawidSkeneBenchmark) return {};
    const keys = Object.keys(dawidSkeneBenchmark.clean.sources);
    return {
      grid: { left: 48, right: 16, top: 28, bottom: 26 },
      tooltip: { trigger: "axis" },
      legend: { top: 0, textStyle: { color: dark ? "#cbd5e1" : "#334155", fontSize: 10 } },
      xAxis: { type: "category", data: keys },
      yAxis: { type: "value", min: 0, max: 1 },
      series: [
        { name: "Clean CAL01 Trust", type: "bar", data: keys.map((k) => dawidSkeneBenchmark.clean.sources[k]?.trust ?? 0), itemStyle: { color: "#10b981" } },
        { name: "Rogue Inverted DRONE_B", type: "bar", data: keys.map((k) => dawidSkeneBenchmark.rogueInvertedDroneB.sources[k]?.trust ?? 0), itemStyle: { color: "#ef4444" } },
      ],
    };
  }, [dawidSkeneBenchmark, dark]);

  const extBlack = oodStressTests?.extremeBlackout_CAL01_t42 as { packetsRetainedPct?: number; burning?: { rocAuc: number }; affected?: { rocAuc: number }; new60?: { rocAuc: number } } | undefined;
  const rogueT = oodStressTests?.rogueInvertedDroneB_CAL01_t42 as { rogueSourcesDetected?: string[]; droneBTrust?: number; burning?: { rocAuc: number }; affected?: { rocAuc: number } } | undefined;

  return (
    <div className="space-y-4">
      {/* v3 OOD & Generalization Proof Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
          <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" /> Zero-Label Dawid-Skene Rogue Proof
          </div>
          {dawidSkeneBenchmark ? (
            <EChartBox option={dsBenchOption} height={155} dark={dark} />
          ) : (
            <div className="text-[var(--ink-muted)]">Available after v3 training artifact loads.</div>
          )}
        </div>

        <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
          <div className="text-sky-400 font-semibold">OOD Stress Tests (Zero Fake Truth)</div>
          {extBlack && (
            <div>
              <strong className="text-[var(--ink)]">Extreme Blackout (-60% + SE wipe):</strong>{" "}
              {extBlack.packetsRetainedPct}% pkt kept → Burn AUC={extBlack.burning?.rocAuc.toFixed(4)}, Aff AUC={extBlack.affected?.rocAuc.toFixed(4)}, New60 AUC={extBlack.new60?.rocAuc.toFixed(4)}
            </div>
          )}
          {rogueT && (
            <div>
              <strong className="text-[var(--ink)]">Rogue Inverted DRONE_B:</strong>{" "}
              detected [{rogueT.rogueSourcesDetected?.join(", ")}] (trust={rogueT.droneBTrust}) → Burn AUC={rogueT.burning?.rocAuc.toFixed(4)}, Aff AUC={rogueT.affected?.rocAuc.toFixed(4)}
            </div>
          )}
          {futureExtrapolation && (
            <div>
              <strong className="text-[var(--ink)]">Future Extrap (Train t≤42 → 54,66):</strong>{" "}
              Burn AUC={futureExtrapolation.burning_now?.causalBlend.rocAuc.toFixed(4)}, Aff AUC={futureExtrapolation.affected_now?.causalBlend.rocAuc.toFixed(4)}, New60 AUC={futureExtrapolation.new_affected_6?.causalBlend.rocAuc.toFixed(4)}
            </div>
          )}
          {scenarioOodChecks && (
            <div className="pt-1 border-t border-[var(--rule)]/50 text-[var(--ink-muted)]">
              PSI Checks:{" "}
              {Object.entries(scenarioOodChecks)
                .map(([k, v]) => `${k}=${v.maxPsi.toFixed(3)}(${v.regime.replace("_DISTRIBUTION", "").replace("_SHIFT", "")})`)
                .join(" · ")}
            </div>
          )}
        </div>

        <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-3 space-y-1.5 text-[10px] font-mono">
          <div className="text-violet-400 font-semibold">Spatial Conformal Guarantees (STACI 90%)</div>
          {conformalSummary ? (
            <table className="w-full">
              <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
                <tr>
                  <th className="text-left py-0.5">Target</th>
                  <th className="text-right py-0.5">Perim q90</th>
                  <th className="text-right py-0.5">Blk q90</th>
                  <th className="text-right py-0.5">Cov90</th>
                </tr>
              </thead>
              <tbody>
                {(["burning_now", "affected_now", "new_affected_3", "new_affected_6"] as const).map((t) => (
                  <tr key={t} className="border-b border-[var(--rule)]/30">
                    <td className="py-0.5">{t.replace("affected_", "aff_")}</td>
                    <td className="py-0.5 text-right">{conformalSummary[t]?.perimeter?.q90Residual.toFixed(3)}</td>
                    <td className="py-0.5 text-right">{conformalSummary[t]?.blackout?.q90Residual.toFixed(3)}</td>
                    <td className="py-0.5 text-right text-emerald-400">{((conformalSummary[t]?.global?.empiricalCov90Set ?? 0) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-[var(--ink-muted)]">Conformal bounds load with v3 artifact.</div>
          )}
        </div>
      </div>

      {/* Universal Unknown-Dataset Dropzone */}
      <div className="rounded-[14px] border border-dashed border-[var(--rule-strong)] bg-[var(--bg-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[var(--fire)]" />
            Test Any Unknown Dataset (Offline Schema-Agnostic Adapter)
          </div>
          <p className="text-[10px] font-mono text-[var(--ink-muted)]">
            Upload any CSV / JSON / GeoJSON / 64×64 chip — auto-infers columns, normalizes mixed units (`ft/mph/°F/K/pct`), strips `-999/NA`, detects rogue sensors via Dawid-Skene EM, checks PSI OOD shift.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono bg-[var(--fire)] text-white cursor-pointer hover:opacity-90">
            <FileUp className="w-3.5 h-3.5" /> Upload File
            <input type="file" accept=".csv,.tsv,.json,.geojson,.txt" onChange={handleFile} className="hidden" />
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitRaw("stress_rogue_messy.csv", DEMO_MESSY_CSV)}
            className="px-3 py-1.5 rounded-full text-[11px] font-mono border border-rose-500/50 bg-rose-500/15 text-rose-300 cursor-pointer"
          >
            Run Messy + Rogue CSV
          </button>
          {samples.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => void runRealSample(s)}
              className="px-3 py-1.5 rounded-full text-[11px] font-mono border border-sky-500/50 bg-sky-500/15 text-sky-300 cursor-pointer"
            >
              {s.replace("NDWS-REAL-", "").replace(".json", "")}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-[12px] border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-300">{err}</div>
      )}
      {busy && <div className="text-xs font-mono text-[var(--ink-muted)]">Running universal adapter + Dawid-Skene EM + PSI check…</div>}

      {result && (
        <div className="space-y-3 rounded-[14px] border border-[var(--rule)] bg-[var(--bg-surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="font-semibold text-[var(--ink)]">{result.fileName}</span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">{result.detectedFormat}</span>
              <span
                className={`px-2 py-0.5 rounded-full border ${
                  result.oodCheck.regime === "IN_DISTRIBUTION"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : result.oodCheck.regime === "MODERATE_SHIFT"
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                }`}
              >
                {result.oodCheck.regime} (PSI={result.oodCheck.maxPsi.toFixed(3)})
              </span>
              <span className="text-[var(--ink-muted)]">
                {result.cleanRecordCount}/{result.rawRecordCount} clean · {result.duplicatesDropped} dup · {result.sentinelsRemoved} sentinel · {result.outliersFlagged} MAD outliers
              </span>
            </div>
          </div>

          {result.recommendations.length > 0 && (
            <div className="space-y-1 text-[10px] font-mono">
              {result.recommendations.map((rec, i) => (
                <div key={i} className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
                  {rec.toLowerCase().includes("rogue") || rec.toLowerCase().includes("severe") ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          )}

          {result.zeroShotGrid && (
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-[var(--ink-secondary)]">
                Zero-Shot 64×64 Forecast: {result.zeroShotGrid.activePrevCells} active → +{result.zeroShotGrid.expectedNew30m} ha (30m) / +{result.zeroShotGrid.expectedNew60m} ha (60m) @ {result.zeroShotGrid.windSpeedMs} m/s from {result.zeroShotGrid.windFromDeg}°
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <MiniGridCanvas grid={result.zeroShotGrid.pPrevActive} label="Active Input" colorMode="fire" />
                <MiniGridCanvas grid={result.zeroShotGrid.pNew30m} label="Zero-Shot +30m" colorMode="new" />
                <MiniGridCanvas grid={result.zeroShotGrid.pNew60m} label="Zero-Shot +60m" colorMode="new" />
                <MiniGridCanvas grid={result.zeroShotGrid.uncertainty} label="Uncertainty" colorMode="unc" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {result.columnProfiles.length > 0 && (
              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-[10px] font-mono">
                  <thead className="text-[var(--ink-muted)] border-b border-[var(--rule)]">
                    <tr>
                      <th className="text-left py-1">Column</th>
                      <th className="text-left py-1">Inferred Role</th>
                      <th className="text-left py-1">Unit Fix</th>
                      <th className="text-right py-1">NA</th>
                      <th className="text-right py-1">Sent</th>
                      <th className="text-right py-1">MAD</th>
                      <th className="text-right py-1">Range</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.columnProfiles.map((cp) => (
                      <tr key={cp.rawName} className="border-b border-[var(--rule)]/30">
                        <td className="py-1 font-semibold">{cp.rawName}</td>
                        <td className="py-1 text-sky-400">{cp.inferredRole}</td>
                        <td className="py-1 text-emerald-400">{cp.unitDetected ?? "—"}</td>
                        <td className="py-1 text-right">{cp.missingCount}</td>
                        <td className="py-1 text-right">{cp.sentinelCount}</td>
                        <td className="py-1 text-right">{cp.outlierCount}</td>
                        <td className="py-1 text-right text-[var(--ink-muted)]">
                          {cp.min !== null && cp.max !== null ? `${cp.min}..${cp.max}` : "text"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {result.dawidSkene.active && (
              <div className="lg:col-span-5 rounded-[12px] border border-[var(--rule)] bg-[var(--bg-subtle)] p-2.5">
                <div className="text-[10px] font-mono text-[var(--ink-secondary)] mb-1">
                  Unsupervised Dawid-Skene Trust ({result.dawidSkene.multiSourceGroups} groups)
                </div>
                <EChartBox option={dsBarOption} height={175} dark={dark} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
