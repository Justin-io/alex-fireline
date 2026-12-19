import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Database, Download, RefreshCw } from "lucide-react";
import type { AdaptionStatusPayload } from "../lib/api";

interface AdaptionLabViewProps {
  adaption: AdaptionStatusPayload | null;
  onPrepareDataset: () => Promise<void>;
}

export function AdaptionLabView({ adaption, onPrepareDataset }: AdaptionLabViewProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePrepare = async () => {
    setError(null);
    setBusy(true);
    try {
      await onPrepareDataset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to prepare Adaption dataset bundle");
    } finally {
      setBusy(false);
    }
  };

  const bundles = adaption?.bundles ?? [];
  const latest = bundles[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Adaption Lab</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Specialist Fireline Analyst training dataset preparation with event-level splits, checksum lineage, and SFT/DPO row gating.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handlePrepare}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-50 text-white whitespace-nowrap transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? "animate-spin" : ""}`} />
          {busy ? "Building Bundle..." : "Prepare Analyst Dataset"}
        </button>
      </div>

      {error && (
        <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Adaption API Integration</p>
          <div className="flex items-center gap-2 mt-1.5">
            {adaption?.configured ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--sage)] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[var(--fire)] shrink-0" />
            )}
            <span className="text-lg font-bold font-mono text-[var(--ink)]">
              {adaption?.status ?? "AWAITING_CREDENTIALS"}
            </span>
          </div>
          <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-1">
            Env var: {adaption?.envVar ?? "ADAPTION_API_KEY"}
          </p>
        </div>

        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">SFT Minimum Gate</p>
          <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
            {latest?.totalRows ?? 0}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">
              / {(adaption?.sftMinimumRows ?? 1000).toLocaleString()} rows
            </span>
          </p>
          <p className={`text-[11px] font-mono mt-0.5 ${latest?.sftReady ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
            {latest?.sftReady ? "SFT_THRESHOLD_MET" : "BELOW_SFT_MINIMUM (local bundle only)"}
          </p>
        </div>

        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">DPO Preference Gate</p>
          <p className="text-2xl font-display font-bold tnum text-[var(--ink)] mt-1">
            0
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1">
              / {(adaption?.dpoMinimumPairs ?? 12000).toLocaleString()} pairs
            </span>
          </p>
          <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-0.5">
            {latest?.dpoReady ? "DPO_READY" : "AWAITING_PREFERENCE_PAIRS"}
          </p>
        </div>
      </div>

      {adaption?.note && (
        <div className="surface-terrain px-4 py-3 text-xs text-[var(--ink-secondary)]">
          {adaption.note}
        </div>
      )}

      {bundles.length === 0 ? (
        <div className="p-8 text-center surface text-xs text-[var(--ink-muted)]">
          No analyst dataset bundles prepared yet. Click &ldquo;Prepare Analyst Dataset&rdquo; to derive rows from persisted simulation runs.
        </div>
      ) : (
        <div className="space-y-6">
          {bundles.map((bundle) => (
            <section key={bundle.datasetId} className="surface p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                    <Database className="w-4 h-4 text-[var(--sage)]" />
                    <span className="font-mono">{bundle.datasetId}</span>
                  </h2>
                  <p className="text-[11px] font-mono text-[var(--ink-muted)] break-all">
                    checksum: {bundle.checksum} · {bundle.totalRows} rows · {new Date(bundle.createdAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">{bundle.lineageNote}</p>
                </div>

                <a
                  href={`/v1/adaption/datasets/${encodeURIComponent(bundle.datasetId)}/export`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-subtle)] text-[var(--ink)] hover:border-[var(--fire)] hover:text-[var(--fire)] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSONL
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3 surface-subtle">
                  <p className="font-semibold text-[var(--ink)] mb-2">Event-Level Split</p>
                  <dl className="space-y-1 font-mono text-[11px] tnum">
                    {Object.entries(bundle.splitBreakdown).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <dt className="text-[var(--ink-muted)]">{k}</dt>
                        <dd className="text-[var(--ink)]">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="p-3 surface-subtle">
                  <p className="font-semibold text-[var(--ink)] mb-2">Source Classification</p>
                  <dl className="space-y-1 font-mono text-[11px] tnum">
                    {Object.entries(bundle.sourceClassBreakdown).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <dt className="text-[var(--ink-muted)]">{k}</dt>
                        <dd className="text-[var(--ink)]">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="p-3 surface-subtle">
                  <p className="font-semibold text-[var(--ink)] mb-2">Task Distribution</p>
                  <dl className="space-y-1 font-mono text-[11px] tnum">
                    {Object.entries(bundle.taskTypeBreakdown).map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <dt className="text-[var(--ink-muted)] truncate mr-2">{k}</dt>
                        <dd className="text-[var(--ink)]">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="overflow-x-auto">
                <h3 className="text-xs font-semibold text-[var(--ink)] mb-2">
                  Sample Grounded Analyst Examples ({bundle.sampleExamples.length} shown)
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                      <th className="py-2 pr-3 font-medium">Example ID</th>
                      <th className="py-2 pr-3 font-medium">Task</th>
                      <th className="py-2 pr-3 font-medium">Split</th>
                      <th className="py-2 pr-3 font-medium">Source</th>
                      <th className="py-2 pr-3 font-medium">Prompt</th>
                      <th className="py-2 font-medium text-right">Evidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--rule)] text-[11px]">
                    {bundle.sampleExamples.map((ex) => (
                      <tr key={ex.exampleId}>
                        <td className="py-2 pr-3 font-mono text-[var(--ink-secondary)] whitespace-nowrap">{ex.exampleId}</td>
                        <td className="py-2 pr-3 font-mono text-[var(--ink)] whitespace-nowrap">{ex.taskType}</td>
                        <td className="py-2 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">{ex.split}</td>
                        <td className="py-2 pr-3 font-mono text-[var(--fire)] whitespace-nowrap">{ex.sourceClass}</td>
                        <td className="py-2 pr-3 text-[var(--ink-secondary)] max-w-[220px] truncate">{ex.prompt}</td>
                        <td className="py-2 text-right font-mono text-[var(--ink-muted)] max-w-[160px] truncate">
                          {ex.evidenceRefs.slice(0, 2).join(", ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
