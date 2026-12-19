import React, { useState } from "react";
import { Cpu, Lock, Shield, Wifi, WifiOff } from "lucide-react";
import type {
  AgentTaskRecord,
  AuditLogEntry,
  MissionRecord,
} from "../core/contracts";
import type { ProvidersPayload, TelemetryPayload } from "../lib/api";
import { ToggleSwitch } from "../components/ToggleSwitch";

interface AgentIntelViewProps {
  agentTasks: AgentTaskRecord[];
  missions: MissionRecord[];
}

export function AgentIntelView({ agentTasks, missions }: AgentIntelViewProps) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4">
        <h1 className="text-xl font-bold font-display text-[var(--ink)]">Agent Intelligence</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Cognitive analytical workers coordinated by ALEX Cortex — distinct from simulated firefighting units inside FIRELINE.
        </p>
      </div>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
          Cognitive Worker Tasks ({agentTasks.length})
        </h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-medium">Task ID</th>
              <th className="py-2 pr-3 font-medium">Worker Role</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 pr-3 font-medium">Provider / Model</th>
              <th className="py-2 px-2 font-medium text-right">Latency</th>
              <th className="py-2 px-2 font-medium text-right">Cost (USD)</th>
              <th className="py-2 pl-3 font-medium">Summary &amp; Evidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)] text-[11px]">
            {agentTasks.map((t) => (
              <tr key={t.taskId}>
                <td className="py-2.5 pr-3 font-mono text-[var(--ink-secondary)] whitespace-nowrap">
                  {t.taskId}
                </td>
                <td className="py-2.5 pr-3 font-medium text-[var(--ink)] whitespace-nowrap">
                  {t.role}
                </td>
                <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                  <span
                    className={
                      t.status === "COMPLETED"
                        ? "text-[var(--sage-strong)]"
                        : "text-[var(--fire)]"
                    }
                  >
                    {t.status}
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">
                  {t.providerId} / {t.modelId}
                </td>
                <td className="py-2.5 px-2 text-right font-mono tnum whitespace-nowrap">
                  {t.latencyMs} ms
                </td>
                <td className="py-2.5 px-2 text-right font-mono tnum whitespace-nowrap">
                  ${t.estimatedCostUsd.toFixed(4)}
                </td>
                <td className="py-2.5 pl-3 text-[var(--ink-secondary)]">
                  <p>{t.summary}</p>
                  {t.evidenceRefs.length > 0 && (
                    <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-0.5">
                      Refs: {t.evidenceRefs.join(", ")}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="surface p-4 space-y-3">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
          Durable Mission Lifecycle ({missions.length})
        </h2>
        <div className="space-y-3">
          {missions.map((m) => (
            <div key={m.missionId} className="p-3 surface-subtle text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-[var(--fire)] mr-2">{m.missionId}</span>
                  <span className="font-medium text-[var(--ink)]">{m.title}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--sage-strong)]">{m.state}</span>
              </div>
              <p className="text-[var(--ink-secondary)]">{m.intent}</p>
              <div className="border-t border-[var(--rule)] pt-2 space-y-1 font-mono text-[10px] text-[var(--ink-muted)]">
                {m.history.map((h, i) => (
                  <div key={i} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {h.from} → <strong className="text-[var(--ink)]">{h.to}</strong> ({h.actor})
                    </span>
                    <span className="font-sans">{h.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

interface ProvidersViewProps {
  providersPayload: ProvidersPayload | null;
  telemetry: TelemetryPayload | null;
}

export function ProvidersView({ providersPayload, telemetry }: ProvidersViewProps) {
  const providers = providersPayload?.providers ?? [];
  const dailyBudget = telemetry?.dailyBudgetUsd ?? 10;
  const spent = telemetry?.spentTodayUsd ?? 0;
  const budgetPct = Math.min(100, dailyBudget > 0 ? (spent / dailyBudget) * 100 : 0);

  const renderRoutingTable = (
    title: string,
    rows: Array<{ providerId: string; name: string; eligible: boolean; score: number; ineligibleReason?: string }>,
  ) => (
    <div className="surface p-4 overflow-x-auto">
      <h3 className="text-xs font-semibold font-display text-[var(--ink)] mb-2">{title}</h3>
      <table className="w-full text-[11px]">
        <thead>
          <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
            <th className="py-1.5 pr-2 font-medium">Provider</th>
            <th className="py-1.5 px-2 font-medium text-right">Eligible</th>
            <th className="py-1.5 pl-2 font-medium text-right">Score</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--rule)] font-mono tnum">
          {rows.map((r) => (
            <tr key={r.providerId}>
              <td className="py-1.5 pr-2 font-sans text-[var(--ink)]">
                {r.name}
                {r.ineligibleReason && (
                  <span className="block text-[10px] text-[var(--ink-muted)]">{r.ineligibleReason}</span>
                )}
              </td>
              <td className={`py-1.5 px-2 text-right ${r.eligible ? "text-[var(--sage-strong)]" : "text-[var(--ink-muted)]"}`}>
                {r.eligible ? "YES" : "NO"}
              </td>
              <td className="py-1.5 pl-2 text-right text-[var(--ink)]">
                {r.eligible ? r.score.toFixed(3) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Provider Router</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Capability-based routing across cloud inference, Gemini Live voice, specialist training, and offline deterministic runtime.
          </p>
        </div>
        <span className="text-xs font-mono text-[var(--ink-muted)]">
          Mode: {providersPayload?.offlineMode ? "OFFLINE_LOCAL_ONLY" : "HYBRID_ONLINE_READY"}
        </span>
      </div>

      <section className="surface p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ink)]">Application Daily Spend Gate</span>
          <span className="font-mono tnum text-[var(--ink)]">
            ${spent.toFixed(4)} / ${dailyBudget.toFixed(2)} USD
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-[var(--rule)] overflow-hidden">
          <div className="meter-fill h-full rounded-full bg-[var(--fire)]" style={{ width: `${budgetPct}%` }} />
        </div>
        <p className="text-[11px] text-[var(--ink-muted)]">
          Optional external provider keys remain server-side only. Unconfigured providers report AWAITING_CREDENTIALS instead of simulated responses.
        </p>
      </section>

      <section className="surface-terrain p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Live Voice Model</span>
          <span className="font-mono font-semibold text-[var(--ink)]">gemini-4-live (v1beta)</span>
        </div>
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">WebSocket Gateway</span>
          <span className="font-mono text-[var(--ink)]">/ws/gemini-live</span>
        </div>
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Audio Protocol</span>
          <span className="font-mono text-[var(--ink)]">16 kHz in / 24 kHz out PCM</span>
        </div>
        <div>
          <span className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Live Tool Bridge</span>
          <span className="font-mono text-[var(--sage-strong)]">8 deterministic tools</span>
        </div>
      </section>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
          <Cpu className="w-4 h-4 text-[var(--sage)]" />
          Registered Provider Adapters
        </h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-medium">Provider</th>
              <th className="py-2 pr-3 font-medium">Role</th>
              <th className="py-2 pr-3 font-medium">Default Model</th>
              <th className="py-2 pr-3 font-medium">Configured</th>
              <th className="py-2 pr-3 font-medium">Health</th>
              <th className="py-2 font-medium text-right">Region</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)] text-[11px]">
            {providers.map((p) => (
              <tr key={p.providerId}>
                <td className="py-2.5 pr-3 font-medium text-[var(--ink)] whitespace-nowrap">{p.name}</td>
                <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">{p.role}</td>
                <td className="py-2.5 pr-3 font-mono text-[var(--ink-muted)] whitespace-nowrap">{p.defaultModel}</td>
                <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                  <span className={p.configured ? "text-[var(--sage-strong)]" : "text-[var(--ink-muted)]"}>
                    {p.configured ? "true" : "false"} ({p.envVarName})
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-mono whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] ${
                      p.health === "HEALTHY" || p.health === "LOCAL_READY"
                        ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                        : p.health === "OFFLINE"
                          ? "border-[var(--rule-strong)] text-[var(--ink-muted)]"
                          : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
                    }`}
                  >
                    {p.health}
                  </span>
                </td>
                <td className="py-2.5 text-right font-mono text-[var(--ink-muted)] whitespace-nowrap">{p.region}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {renderRoutingTable("Task: structured_json", providersPayload?.routingExampleText ?? [])}
        {renderRoutingTable("Task: voice_live", providersPayload?.routingExampleVoice ?? [])}
        {renderRoutingTable("Task: physics", providersPayload?.routingExamplePhysics ?? [])}
      </div>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
          Recent Model Call Telemetry ({telemetry?.items.length ?? 0})
        </h2>
        {(telemetry?.items.length ?? 0) === 0 ? (
          <p className="text-xs text-[var(--ink-muted)]">
            No external model calls logged yet. Use the Fireline Analyst or ALEX drawer to record telemetry.
          </p>
        ) : (
          <table className="w-full text-[11px] font-mono tnum">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-2 pr-3 font-medium">Request</th>
                <th className="py-2 pr-3 font-medium">Provider / Model</th>
                <th className="py-2 pr-3 font-medium">Task</th>
                <th className="py-2 px-2 font-medium text-right">Latency</th>
                <th className="py-2 px-2 font-medium text-right">Est. Cost</th>
                <th className="py-2 pl-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {telemetry!.items.slice(0, 20).map((item) => (
                <tr key={item.requestId}>
                  <td className="py-2 pr-3 text-[var(--ink-muted)]">{item.requestId}</td>
                  <td className="py-2 pr-3 text-[var(--ink)]">
                    {item.providerId} / {item.modelId}
                  </td>
                  <td className="py-2 pr-3 text-[var(--fire)]">{item.taskType}</td>
                  <td className="py-2 px-2 text-right">{item.latencyMs} ms</td>
                  <td className="py-2 px-2 text-right">${item.estimatedCostUsd.toFixed(4)}</td>
                  <td className="py-2 pl-3">
                    {item.status}
                    {item.fallbackReason ? ` (${item.fallbackReason})` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

interface AdminViewProps {
  offlineMode: boolean;
  providersPayload: ProvidersPayload | null;
  auditLogs: AuditLogEntry[];
  onToggleOffline: (next: boolean) => Promise<void>;
}

export function AdminView({ offlineMode, providersPayload, auditLogs, onToggleOffline }: AdminViewProps) {
  const [busy, setBusy] = useState(false);

  const handleToggle = async (online: boolean) => {
    setBusy(true);
    try {
      await onToggleOffline(!online);
    } finally {
      setBusy(false);
    }
  };

  const providers = providersPayload?.providers ?? [];

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--rule)] pb-4">
        <h1 className="text-xl font-bold font-display text-[var(--ink)]">Administration &amp; Governance</h1>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Offline runtime controls, server-side secret configuration checks, authorization tiers, and audit trail.
        </p>
      </div>

      <section className="surface p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {offlineMode ? (
            <WifiOff className="w-5 h-5 text-[var(--fire)] mt-0.5 shrink-0" />
          ) : (
            <Wifi className="w-5 h-5 text-[var(--sage)] mt-0.5 shrink-0" />
          )}
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              {offlineMode ? "Offline Local Mode Active" : "Connected Hybrid Mode Active"}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              When offline, external provider adapters are skipped and all operations run solely against the deterministic local physics engine and dispatch planner.
            </p>
          </div>
        </div>
        <ToggleSwitch
          checked={!offlineMode}
          disabled={busy}
          tone="sage"
          onChange={(online) => void handleToggle(online)}
          label={offlineMode ? "Offline Only" : "Cloud Enabled"}
        />
      </section>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
          <Shield className="w-4 h-4 text-[var(--sage)]" />
          Tool Authorization Tiers
        </h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-medium">Tier</th>
              <th className="py-2 pr-3 font-medium">Policy Scope</th>
              <th className="py-2 font-medium">Representative Operations</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            <tr>
              <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--sage-strong)]">SUGGEST</td>
              <td className="py-2.5 pr-3 text-[var(--ink)]">Read-only, zero side effects</td>
              <td className="py-2.5 text-[var(--ink-secondary)]">Inspect cell, compare scenarios, explain fire spread</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--ink)]">PREPARE</td>
              <td className="py-2.5 pr-3 text-[var(--ink)]">Drafts local immutable records</td>
              <td className="py-2.5 text-[var(--ink-secondary)]">Create scenario config, generate dispatch brief, prepare Adaption bundle</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--fire)]">EXECUTE</td>
              <td className="py-2.5 pr-3 text-[var(--ink)]">Explicit initiation &amp; budget gate</td>
              <td className="py-2.5 text-[var(--ink-secondary)]">Start simulation run, toggle offline mode, external API inference</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="flex items-center gap-2 text-sm font-semibold font-display text-[var(--ink)] mb-3">
          <Lock className="w-4 h-4 text-[var(--sage)]" />
          Server-Side Credential Presence (Values Never Exposed)
        </h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-medium">Environment Variable</th>
              <th className="py-2 pr-3 font-medium">Adapter</th>
              <th className="py-2 font-medium text-right">Configured</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
            {providers
              .filter((p) => p.envVarName !== "NONE")
              .map((p) => (
                <tr key={p.providerId}>
                  <td className="py-2 pr-3 text-[var(--ink)]">{p.envVarName}</td>
                  <td className="py-2 pr-3 font-sans text-[var(--ink-secondary)]">{p.name}</td>
                  <td className={`py-2 text-right ${p.configured ? "text-[var(--sage-strong)]" : "text-[var(--fire)]"}`}>
                    {p.configured ? "CONFIGURED" : "UNSET"}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>

      <section className="surface p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
          Audit Log ({auditLogs.length})
        </h2>
        <table className="w-full text-[11px]">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 pr-3 font-medium">Time</th>
              <th className="py-2 pr-3 font-medium">Actor</th>
              <th className="py-2 pr-3 font-medium">Tier</th>
              <th className="py-2 pr-3 font-medium">Action</th>
              <th className="py-2 pr-3 font-medium">Outcome</th>
              <th className="py-2 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)] font-mono">
            {auditLogs.slice(0, 30).map((log) => (
              <tr key={log.auditId}>
                <td className="py-2 pr-3 text-[var(--ink-muted)] whitespace-nowrap">
                  {new Date(log.at).toLocaleTimeString()}
                </td>
                <td className="py-2 pr-3 text-[var(--ink)] whitespace-nowrap">{log.actor}</td>
                <td className="py-2 pr-3 text-[var(--fire)] whitespace-nowrap">{log.tier}</td>
                <td className="py-2 pr-3 text-[var(--ink-secondary)] whitespace-nowrap">{log.action}</td>
                <td className="py-2 pr-3 text-[var(--sage-strong)] whitespace-nowrap">{log.outcome}</td>
                <td className="py-2 font-sans text-[var(--ink-secondary)]">{log.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="surface-terrain px-4 py-3 text-xs text-[var(--ink-secondary)]">
        Operational Safety Boundary: ALEX × FIRELINE is a software simulation and decision-support platform. Its outputs are not field-certified wildfire directives and are not connected to live emergency dispatch systems.
      </div>
    </div>
  );
}
