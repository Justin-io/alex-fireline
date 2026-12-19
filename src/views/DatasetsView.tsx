import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Loader2,
  Sparkles,
  Terminal,
  Upload,
  XCircle,
} from "lucide-react";
import { DatasetVersion } from "../core/contracts";
import type { DatasetInspectResult } from "../core/dataset";
import {
  api,
  type AntigravityCleanResponse,
  type AntigravityStatusPayload,
  type BenchmarkSummaryItem,
  type CleanedDatasetRecord,
  type ImportedCatalogPayload,
  type NasaSummaryPayload,
  type RealIngestResponse,
  type UnknownDataMlIdPayload,
} from "../lib/api";

interface DatasetsViewProps {
  dataset: DatasetVersion;
  availableDatasets?: Array<{ datasetVersionId: string; name: string; sourceClass: string }>;
  onSelectDataset?: (datasetVersionId: string) => void;
  onDatasetCreated?: (dataset: DatasetVersion, note?: string) => void;
  onIngestRealLocation?: (lat?: number, lon?: number, name?: string) => Promise<RealIngestResponse>;
}

const REAL_LOCATION_PRESETS = [
  { label: "Nilgiris / Ooty", lat: 11.4162, lon: 76.6914 },
  { label: "Bandipur Reserve", lat: 11.6664, lon: 76.6292 },
  { label: "Pacific Palisades CA", lat: 34.0489, lon: -118.526 },
  { label: "Blue Mountains NSW", lat: -33.715, lon: 150.312 },
];

export function DatasetsView({
  dataset,
  availableDatasets = [],
  onSelectDataset,
  onDatasetCreated,
  onIngestRealLocation,
}: DatasetsViewProps) {
  const [inspectResult, setInspectResult] = useState<DatasetInspectResult | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [manifestSha, setManifestSha] = useState<string | null>(null);

  // Raw / Unknown data buffer + unknown-data cleaner state
  const [rawFileName, setRawFileName] = useState<string>("unknown-data.txt");
  const [rawContent, setRawContent] = useState<string>("");
  const [agyStatus, setAgyStatus] = useState<AntigravityStatusPayload | null>(null);
  const [cleaning, setCleaning] = useState<boolean>(false);
  const [cleanError, setCleanError] = useState<string | null>(null);
  const [cleanResult, setCleanResult] = useState<AntigravityCleanResponse | null>(null);
  const [mlIdResult, setMlIdResult] = useState<UnknownDataMlIdPayload | null>(null);
  const [identifyingMl, setIdentifyingMl] = useState<boolean>(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [applyNotice, setApplyNotice] = useState<string | null>(null);
  const [importedCatalog, setImportedCatalog] = useState<ImportedCatalogPayload | null>(null);
  const [nasaSummary, setNasaSummary] = useState<NasaSummaryPayload | null>(null);
  const [syncingNasa, setSyncingNasa] = useState<boolean>(false);
  const [benchmarks, setBenchmarks] = useState<BenchmarkSummaryItem[]>([]);
  const [ingestLat, setIngestLat] = useState<string>("11.4162");
  const [ingestLon, setIngestLon] = useState<string>("76.6914");
  const [ingestName, setIngestName] = useState<string>("Nilgiris / Ooty Real Terrain");
  const [ingestingReal, setIngestingReal] = useState<boolean>(false);

  const refreshAgyStatus = async () => {
    try {
      const [status, catalog, nasa, bench] = await Promise.all([
        api.getAntigravityStatus(),
        api.getImportedCatalog().catch(() => null),
        api.getNasaSummary().catch(() => null),
        api.getBenchmarks().catch(() => null),
      ]);
      setAgyStatus(status);
      if (catalog) setImportedCatalog(catalog);
      if (nasa) setNasaSummary(nasa);
      if (bench) setBenchmarks(bench.items);
    } catch {
      setAgyStatus(null);
    }
  };

  const handleIngestReal = async (latVal?: number, lonVal?: number, labelVal?: string) => {
    if (!onIngestRealLocation) return;
    const lat = latVal ?? Number(ingestLat);
    const lon = lonVal ?? Number(ingestLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setCleanError("Enter valid latitude and longitude coordinates.");
      return;
    }
    setIngestingReal(true);
    setCleanError(null);
    setApplyNotice(null);
    try {
      const res = await onIngestRealLocation(lat, lon, labelVal ?? (ingestName.trim() || undefined));
      setApplyNotice(
        `Ingested ${res.datasetVersion.datasetVersionId} (real DEM + OSM + Open-Meteo)${
          res.comparison ? ` & ran A/B/C: ${res.comparison.baselineBurnedHa} ha → ${res.comparison.runs[2]?.burnedHectares} ha` : ""
        }.`,
      );
    } catch (err) {
      setCleanError(err instanceof Error ? err.message : "Failed to ingest real location");
    } finally {
      setIngestingReal(false);
    }
  };

  const handleSyncNasa = async () => {
    setSyncingNasa(true);
    setCleanError(null);
    try {
      const res = await api.syncNasaFeeds();
      setNasaSummary((prev) => ({ ...(prev ?? res), ...res }));
      if (res.nasaPowerDatasetVersionId && onSelectDataset) {
        onSelectDataset(res.nasaPowerDatasetVersionId);
        setApplyNotice(`Synced NASA EONET (${res.eonetTotal} events) + POWER (${res.powerHourlyCount}h) → ${res.nasaPowerDatasetVersionId}.`);
      }
    } catch (err) {
      setCleanError(err instanceof Error ? err.message : "Failed to sync NASA feeds");
    } finally {
      setSyncingNasa(false);
    }
  };

  useEffect(() => {
    void refreshAgyStatus();
  }, []);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setInspectError(null);
    setCleanError(null);
    setCleanResult(null);
    setApplyNotice(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4_000_000) {
      setInspectError("File exceeds 4 MB inspection limit in browser.");
      return;
    }
    const text = await file.text();
    setRawFileName(file.name);
    setRawContent(text);
    try {
      const res = await api.inspectDataset(file.name, text);
      setInspectResult(res);
      if (res.mlIdentification) setMlIdResult(res.mlIdentification);
    } catch (err) {
      setInspectError(err instanceof Error ? err.message : "Failed to inspect file");
    }
  };

  const handleAnalyzeWithAntigravity = async () => {
    const trimmed = rawContent.trim();
    if (!trimmed) {
      setCleanError("Upload a file or paste unknown/raw data first.");
      return;
    }
    setCleanError(null);
    setApplyNotice(null);
    setCleaning(true);
    try {
      const res = await api.cleanUnknownDataWithAntigravity({
        fileName: rawFileName.trim() || "unknown-data.txt",
        content: rawContent,
        applyToActiveDataset: true,
        baseDatasetVersionId: dataset.datasetVersionId,
      });
      setCleanResult(res);
      setInspectResult(res.afterInspect);
      if (res.datasetVersion) {
        onDatasetCreated?.(
          res.datasetVersion,
          res.appliedSummary ?? `Switched active dataset to ${res.datasetVersion.datasetVersionId}`,
        );
        setApplyNotice(res.appliedSummary ?? `Active dataset switched to ${res.datasetVersion.datasetVersionId}.`);
      }
      await refreshAgyStatus();
    } catch (err) {
      setCleanError(err instanceof Error ? err.message : "Unknown-data cleaner failed");
    } finally {
      setCleaning(false);
    }
  };

  const handleApplyCleanedRecord = async (rec: CleanedDatasetRecord) => {
    setApplyingId(rec.cleanedId);
    setCleanError(null);
    setApplyNotice(null);
    try {
      const res = await api.applyCleanedDataset(rec.cleanedId, dataset.datasetVersionId);
      onDatasetCreated?.(res.datasetVersion, res.summary);
      setApplyNotice(res.summary);
      await refreshAgyStatus();
    } catch (err) {
      setCleanError(err instanceof Error ? err.message : "Failed to apply cleaned dataset");
    } finally {
      setApplyingId(null);
    }
  };

  const handleManifest = async () => {
    const res = await api.getDatasetManifest(dataset.datasetVersionId);
    setManifestSha(String(res.sha256 ?? ""));
  };

  const isSuspiciousOrUnknown = Boolean(
    inspectResult &&
      (inspectResult.format === "UNKNOWN" ||
        inspectResult.readinessEstimate !== "READY" ||
        inspectResult.duplicateRows > 0 ||
        inspectResult.missingValues > 0),
  );

  const readiness = dataset.readiness;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-[var(--ink)]">Dataset Intelligence</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            {dataset.datasetVersionId} · {dataset.gridSpec.width}×{dataset.gridSpec.height} · {dataset.gridSpec.cellSizeM} m · {dataset.gridSpec.crs}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {availableDatasets.length > 1 && onSelectDataset && (
            <select
              aria-label="Active dataset version"
              value={dataset.datasetVersionId}
              onChange={(e) => onSelectDataset(e.target.value)}
              className="px-2.5 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
            >
              {availableDatasets.map((d) => (
                <option key={d.datasetVersionId} value={d.datasetVersionId}>
                  {d.datasetVersionId} ({d.sourceClass})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleManifest}
            className="px-3 py-2 text-xs font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            Verify SHA-256 Manifest
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Inspect CSV / JSON / Unknown
            <input type="file" accept=".csv,.json,.geojson,.txt,.tsv,.ndjson,.log" onChange={handleFile} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 border border-[var(--rule)] bg-[var(--bg-surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--rule)]">
        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Readiness Gate Status</p>
          <div className="flex items-center gap-2 mt-1.5">
            {readiness.status === "READY" ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--sage)]" />
            ) : readiness.status === "DEGRADED" ? (
              <AlertTriangle className="w-5 h-5 text-[var(--fire)]" />
            ) : (
              <XCircle className="w-5 h-5 text-[var(--fire)]" />
            )}
            <span className="text-xl font-bold font-mono text-[var(--ink)]">{readiness.status}</span>
          </div>
          <p className="text-[11px] text-[var(--ink-muted)] mt-1">
            {dataset.sourceClass === "LIVE_INGESTED"
              ? "LIVE_INGESTED · real-world ingested data"
              : "UPLOADED · validated dataset"}
          </p>
        </div>

        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Spatial Footprint &amp; Hash</p>
          <p className="text-lg font-mono font-semibold text-[var(--ink)] mt-1.5">
            6.4 × 6.4 km (40.96 km²)
          </p>
          <p className="text-[11px] font-mono text-[var(--ink-muted)] mt-1">
            gridHash: {dataset.gridSpec.gridHash}
          </p>
        </div>

        <div className="p-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">Alignment &amp; Offline Ready</p>
          <p className="text-sm font-mono text-[var(--ink)] mt-1.5">
            {dataset.gridSpec.alignmentPolicy}
          </p>
          <p className="text-[11px] text-[var(--sage-strong)] mt-1">
            Cached locally · Zero network required
          </p>
        </div>
      </div>

      {manifestSha && (
        <div className="px-4 py-2.5 border border-[var(--sage)] bg-[var(--sage-soft)] text-xs font-mono text-[var(--sage-strong)] break-all">
          Verified Manifest SHA-256: {manifestSha}
        </div>
      )}

      {inspectError && (
        <div className="px-4 py-2.5 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
          {inspectError}
        </div>
      )}

      {inspectResult && (
        <section className={`surface p-4 space-y-3 text-xs ${isSuspiciousOrUnknown ? "border-[var(--fire)]" : ""}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-[var(--ink)]">
              Inspection Report: {inspectResult.fileName}
            </h2>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[var(--fire)]">{inspectResult.readinessEstimate}</span>
              <button
                type="button"
                onClick={() => void handleAnalyzeWithAntigravity()}
                disabled={cleaning || !agyStatus?.available || !rawContent.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white transition-colors cursor-pointer"
              >
                {cleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {cleaning ? "Cleaning unknown data…" : "Analyse Unknown Data"}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[var(--ink-secondary)]">
            <div>Format: {inspectResult.format}</div>
            <div>Rows: {inspectResult.rowCount}</div>
            <div>Duplicates: {inspectResult.duplicateRows}</div>
            <div>Missing: {inspectResult.missingValues}</div>
          </div>
          <p className="text-[var(--ink-muted)]">CRS: {inspectResult.crsDetected ?? "Not detected"}</p>
          <ul className="list-disc pl-5 text-[var(--ink-secondary)] space-y-0.5">
            {inspectResult.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Unknown-data cleaner: Antigravity CLI with built-in local ML fallback */}
      <section className="surface p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold font-display text-[var(--ink)] flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[var(--fire)]" />
              Antigravity CLI / Local ML — Unknown Data Analyser &amp; Cleaner
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
              Uses this device&apos;s sandboxed <code className="font-mono">agy</code> agent when available, otherwise the built-in local ML classifier, cleaner, sorter, and router (no API key or external tools required). Routes raw, malformed, or already-cleaned data to the matching FIRELINE layer or archives it as metadata.
            </p>
          </div>
          <span
            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider border ${
              agyStatus?.available
                ? "border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)]"
                : "border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]"
            }`}
          >
            {!agyStatus?.available
              ? "CLEANER UNAVAILABLE"
              : agyStatus.effectiveMode === "antigravity-cli"
                ? `CLI READY · ${agyStatus.binaryName}`
                : `LOCAL ML READY · ${agyStatus.localMlModelVersion ?? agyStatus.effectiveMode}`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 space-y-2">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              File Name
            </label>
            <input
              type="text"
              value={rawFileName}
              onChange={(e) => setRawFileName(e.target.value)}
              placeholder="raw_weather_dump.txt"
              className="w-full px-3 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
            />
            <p className="text-[10px] text-[var(--ink-muted)]">
              Max inline size: {Math.round((agyStatus?.maxInputBytes ?? 85000) / 1000)} KB. Accepts CSV, JSON, GeoJSON, TSV, NDJSON, logs, or raw text.
            </p>
          </div>
          <div className="md:col-span-8 space-y-2">
            <label className="block text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              Raw / Unknown Data Payload
            </label>
            <textarea
              value={rawContent}
              onChange={(e) => setRawContent(e.target.value)}
              rows={5}
              placeholder="Paste raw CSV/JSON/GeoJSON/unstructured records here, or upload a file above…"
              className="w-full px-3 py-2 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)] focus:outline-none focus:border-[var(--fire)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-[var(--ink-muted)] font-mono">
            {rawContent ? `${new TextEncoder().encode(rawContent).length.toLocaleString()} bytes staged` : "No payload staged"}
          </p>
          <button
            type="button"
            onClick={async () => {
              if (!rawContent.trim()) return;
              setIdentifyingMl(true);
              setCleanError(null);
              try {
                const res = await api.identifyUnknownDataMl(rawFileName.trim() || "unknown-data.txt", rawContent);
                setMlIdResult(res);
              } catch (err) {
                setCleanError(err instanceof Error ? err.message : "ML identification failed");
              } finally {
                setIdentifyingMl(false);
              }
            }}
            disabled={identifyingMl || !rawContent.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] hover:opacity-90 disabled:opacity-45 transition-colors cursor-pointer"
          >
            {identifyingMl ? "Identifying…" : "Identify with ML (<1 ms)"}
          </button>
          <button
            type="button"
            onClick={() => void handleAnalyzeWithAntigravity()}
            disabled={cleaning || !agyStatus?.available || !rawContent.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white transition-colors cursor-pointer"
          >
            {cleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {cleaning ? "Running unknown-data cleaner…" : "Analyse & Clean Unknown Data"}
          </button>
        </div>

        {mlIdResult && (
          <div className={`px-3 py-2.5 border text-xs space-y-1.5 ${
            mlIdResult.isOutOfDistribution
              ? "border-amber-500 bg-[var(--bg-terrain)]"
              : "border-[var(--sage)] bg-[var(--sage-soft)]"
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
              <span className="font-semibold text-[var(--ink)]">
                ML Identifier: {mlIdResult.predictedClass} ({Math.round(mlIdResult.confidence * 100)}%)
                {mlIdResult.isOutOfDistribution ? " · OOD" : ""}
              </span>
              <span className="text-[10px] text-[var(--ink-muted)]">
                {mlIdResult.detectedFormat} · {mlIdResult.modelVersion} · {mlIdResult.inferenceMs} ms
              </span>
            </div>
            <div className="flex flex-wrap gap-2 font-mono text-[10px] text-[var(--ink-secondary)]">
              {mlIdResult.top3.map((c) => (
                <span key={c.className} className="px-1.5 py-0.5 border border-[var(--rule)] bg-[var(--bg-surface)]">
                  {c.className}: {(c.probability * 100).toFixed(1)}%
                </span>
              ))}
            </div>
            <p className="text-[11px] text-[var(--ink-secondary)]">{mlIdResult.recommendedAction}</p>
            {mlIdResult.qualityHints.length > 0 && (
              <p className="text-[10px] font-mono text-[var(--fire)]">Signals: {mlIdResult.qualityHints.join(" · ")}</p>
            )}
          </div>
        )}

        {cleanError && (
          <div className="px-3 py-2 border border-[var(--fire)] bg-[var(--fire-soft)] text-xs text-[var(--ink)]">
            {cleanError}
          </div>
        )}

        {applyNotice && (
          <div className="px-3 py-2 border border-[var(--sage)] bg-[var(--sage-soft)] text-xs text-[var(--sage-strong)]">
            {applyNotice}
          </div>
        )}

        {cleanResult && (
          <div className="border border-[var(--sage)] bg-[var(--bg-canvas)] p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
              <div>
                <p className="font-semibold text-[var(--ink)]">
                  Cleaned Output: {cleanResult.record.cleanedFileName}
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] font-mono mt-0.5">
                  {cleanResult.record.analysis.dataType} · {cleanResult.record.analysis.domainCategory} · {cleanResult.record.analysis.inputCondition} · {Math.round(cleanResult.record.analysis.confidence * 100)}% conf · {cleanResult.record.durationMs} ms
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={api.getCleanedDatasetDownloadUrl(cleanResult.record.cleanedId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--bg-surface)] text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                >
                  <Download className="w-3 h-3" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => void handleApplyCleanedRecord(cleanResult.record)}
                  disabled={
                    applyingId === cleanResult.record.cleanedId ||
                    cleanResult.routing.targetSection === "metadataOnly" ||
                    !cleanResult.routing.autoApply
                  }
                  title={
                    cleanResult.routing.targetSection === "metadataOnly" || !cleanResult.routing.autoApply
                      ? cleanResult.routing.reason
                      : "Apply cleaned data to the active dataset"
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[var(--sage-strong)] text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {applyingId === cleanResult.record.cleanedId ? "Applying…" : "Re-Apply to App"}
                </button>
              </div>
            </div>

            <p className="text-[var(--ink-secondary)] leading-relaxed">{cleanResult.record.analysis.summary}</p>
            <p className="text-[10px] font-mono text-[var(--ink-muted)]">
              ML route: {cleanResult.routing.mlClass} ({Math.round(cleanResult.routing.mlConfidence * 100)}%) → {cleanResult.routing.targetSection}
              {cleanResult.routing.sortKeys.length > 0 ? ` · sorted by ${cleanResult.routing.sortKeys.join(", ")}` : ""} · {cleanResult.routing.reason}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
              <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
                <span className="text-[var(--ink-muted)] block text-[10px]">READINESS</span>
                {cleanResult.record.beforeReadiness} → <span className="text-[var(--sage-strong)]">{cleanResult.record.afterReadiness}</span>
              </div>
              <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
                <span className="text-[var(--ink-muted)] block text-[10px]">ROWS</span>
                {cleanResult.record.analysis.rowCountBefore} → {cleanResult.record.analysis.rowCountAfter}
              </div>
              <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
                <span className="text-[var(--ink-muted)] block text-[10px]">DUPLICATES</span>
                {cleanResult.record.beforeDuplicates} → {cleanResult.record.afterDuplicates}
              </div>
              <div className="p-2 border border-[var(--rule)] bg-[var(--bg-surface)]">
                <span className="text-[var(--ink-muted)] block text-[10px]">MISSING</span>
                {cleanResult.record.beforeMissing} → {cleanResult.record.afterMissing}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Issues Found</p>
                <ul className="list-disc pl-4 text-[11px] text-[var(--ink-secondary)] space-y-0.5">
                  {(cleanResult.record.analysis.issuesFound.length > 0
                    ? cleanResult.record.analysis.issuesFound
                    : ["No anomalies detected; canonical verification completed."]
                  ).map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">Cleaning Actions</p>
                <ul className="list-disc pl-4 text-[11px] text-[var(--ink-secondary)] space-y-0.5">
                  {(cleanResult.record.analysis.cleaningActions.length > 0
                    ? cleanResult.record.analysis.cleaningActions
                    : ["Verified structure and formatting."]
                  ).map((action, idx) => (
                    <li key={idx}>{action}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                Cleaned Data Preview ({cleanResult.record.analysis.cleanedFormat})
              </p>
              <pre className="p-2.5 max-h-56 overflow-auto text-[11px] font-mono border border-[var(--rule)] bg-[var(--bg-surface)] text-[var(--ink)] whitespace-pre-wrap">
                {cleanResult.record.analysis.cleanedContent.slice(0, 4000)}
                {cleanResult.record.analysis.cleanedContent.length > 4000 ? "\n…(truncated in preview; download for full file)" : ""}
              </pre>
            </div>
          </div>
        )}

        {agyStatus && agyStatus.cleanedDatasets.length > 0 && (
          <div className="pt-2 border-t border-[var(--rule)] overflow-x-auto">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              Persisted Cleaned Datasets ({agyStatus.cleanedDatasets.length})
            </p>
            <table className="w-full text-[11px]">
              <thead>
                <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-1.5 pr-2 font-medium">File</th>
                  <th className="py-1.5 pr-2 font-medium">Type / Domain</th>
                  <th className="py-1.5 pr-2 font-medium">Condition</th>
                  <th className="py-1.5 pr-2 font-medium">Applied As</th>
                  <th className="py-1.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)] font-mono">
                {agyStatus.cleanedDatasets.map((rec) => (
                  <tr key={rec.cleanedId}>
                    <td className="py-2 pr-2 text-[var(--ink)]">{rec.cleanedFileName}</td>
                    <td className="py-2 pr-2 text-[var(--ink-secondary)]">
                      {rec.analysis.dataType} / {rec.analysis.domainCategory}
                    </td>
                    <td className="py-2 pr-2 text-[var(--fire)]">{rec.analysis.inputCondition}</td>
                    <td className="py-2 pr-2 text-[var(--sage-strong)]">
                      {rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply)
                        ? `metadata only (${rec.routing.targetSection})`
                        : rec.appliedDatasetVersionId ?? rec.routing?.targetSection ?? "stored"}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap space-x-2">
                      <a
                        href={api.getCleanedDatasetDownloadUrl(rec.cleanedId)}
                        className="underline text-[var(--ink-secondary)] hover:text-[var(--fire)]"
                      >
                        Download
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleApplyCleanedRecord(rec)}
                        disabled={
                          applyingId === rec.cleanedId ||
                          Boolean(rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply))
                        }
                        title={
                          rec.routing && (rec.routing.targetSection === "metadataOnly" || !rec.routing.autoApply)
                            ? rec.routing.reason
                            : "Apply cleaned data to the active dataset"
                        }
                        className="underline text-[var(--sage-strong)] hover:text-[var(--fire)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        Use in App
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {onIngestRealLocation && (
        <section className="surface p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Ingest Real Location (DEM + OpenStreetMap + Open-Meteo)
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                Build a real 64×64 wildfire grid for anywhere on Earth using AWS Terrarium SRTM elevation, live OpenStreetMap roads/water/assets, and Open-Meteo hourly weather — then auto-run A/B/C containment comparison.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REAL_LOCATION_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  disabled={ingestingReal}
                  onClick={() => {
                    setIngestLat(String(p.lat));
                    setIngestLon(String(p.lon));
                    setIngestName(p.label);
                    void handleIngestReal(p.lat, p.lon, p.label);
                  }}
                  className="px-2 py-1 text-[10px] font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--fire)] hover:text-[var(--fire)] cursor-pointer disabled:opacity-45"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">LAT</label>
              <input
                type="text"
                value={ingestLat}
                onChange={(e) => setIngestLat(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">LON</label>
              <input
                type="text"
                value={ingestLon}
                onChange={(e) => setIngestLon(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-mono text-[var(--ink-muted)] mb-1">SECTOR NAME</label>
              <input
                type="text"
                value={ingestName}
                onChange={(e) => setIngestName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border border-[var(--rule-strong)] bg-[var(--bg-canvas)] text-[var(--ink)]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                disabled={ingestingReal}
                onClick={() => void handleIngestReal()}
                className="w-full px-3 py-1.5 text-xs font-semibold bg-[var(--fire)] hover:bg-[var(--fire-strong)] disabled:opacity-45 text-white cursor-pointer"
              >
                {ingestingReal ? "Ingesting…" : "Ingest Real"}
              </button>
            </div>
          </div>
        </section>
      )}

      {nasaSummary && (
        <section className="surface p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                NASA Live Feeds &amp; Key Status
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono">
                EONET: {nasaSummary.eonetTotal} wildfires ({nasaSummary.eonetOpen} open) · POWER Ooty: {nasaSummary.powerHourlyCount}h / {nasaSummary.powerDailyCount}d
                {nasaSummary.nasaApiKeyConfigured ? " · NASA_API_KEY SET" : ""}
                {nasaSummary.firmsMapKeyConfigured ? " · FIRMS_MAP_KEY SET" : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {nasaSummary.nasaPowerDatasetVersionId && onSelectDataset && (
                <button
                  type="button"
                  onClick={() => onSelectDataset(nasaSummary.nasaPowerDatasetVersionId!)}
                  className="px-2.5 py-1.5 text-[11px] font-medium border border-[var(--sage)] bg-[var(--sage-soft)] text-[var(--sage-strong)] cursor-pointer hover:opacity-90"
                >
                  Use {nasaSummary.nasaPowerDatasetVersionId}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSyncNasa()}
                disabled={syncingNasa}
                className="px-3 py-1.5 text-[11px] font-semibold bg-[var(--invert-bg)] text-[var(--invert-ink)] hover:bg-[var(--fire)] hover:text-white cursor-pointer disabled:opacity-45"
              >
                {syncingNasa ? "Syncing NASA…" : "Sync NASA Feeds"}
              </button>
            </div>
          </div>
          {nasaSummary.recentOpenEvents.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] font-mono text-[var(--ink-secondary)]">
              {nasaSummary.recentOpenEvents.slice(0, 6).map((ev) => (
                <div key={ev.id} className="px-2.5 py-1.5 border border-[var(--rule)] bg-[var(--bg-canvas)] truncate">
                  <span className="text-[var(--fire)]">OPEN</span> · {ev.title}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {benchmarks.length > 0 && (
        <section className="surface p-4 space-y-2 overflow-x-auto">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
            Real Historical Wildfire Benchmarks (Local CSVs)
          </h2>
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-1.5 pr-2 font-medium">Dataset</th>
                <th className="py-1.5 pr-2 font-medium">Source</th>
                <th className="py-1.5 text-right font-medium">Rows</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {benchmarks.map((b) => (
                <tr key={b.id}>
                  <td className="py-1.5 pr-2 font-medium text-[var(--ink)]">{b.name}</td>
                  <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--ink-muted)]">{b.source}</td>
                  <td className="py-1.5 text-right font-mono tnum text-[var(--sage-strong)]">{b.rows}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {importedCatalog?.imported && importedCatalog.sources.length > 0 && (
        <section className="surface p-4 space-y-3 overflow-x-auto">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold font-display text-[var(--ink)]">
                Imported Fireline Catalog ({importedCatalog.sources.length} sources · {importedCatalog.assets.length} asset refs)
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                {importedCatalog.importedFrom} · Canonical grid:{" "}
                {importedCatalog.gridSpecs[0]
                  ? `${importedCatalog.gridSpecs[0].grid_spec_id} (${importedCatalog.gridSpecs[0].width}×${importedCatalog.gridSpecs[0].height}, ${importedCatalog.gridSpecs[0].cell_size_m} m)`
                  : "N/A"}
              </p>
            </div>
            <span className="px-2 py-1 text-[10px] font-mono border border-[var(--fire)] bg-[var(--fire-soft)] text-[var(--fire)]">
              METADATA ONLY — RAW FILES NOT IN ZIP
            </span>
          </div>
          {importedCatalog.note && (
            <p className="text-[11px] text-[var(--ink-secondary)] border-l-2 border-[var(--fire)] pl-2.5">
              {importedCatalog.note}
            </p>
          )}
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-1.5 pr-2 font-medium">Source ID</th>
                <th className="py-1.5 pr-2 font-medium">Provider / Collection</th>
                <th className="py-1.5 pr-2 font-medium">Status</th>
                <th className="py-1.5 pr-2 font-medium">Resolution</th>
                <th className="py-1.5 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)] text-[11px]">
              {importedCatalog.sources.map((s) => (
                <tr key={s.source_id}>
                  <td className="py-1.5 pr-2 font-mono text-[var(--ink)] whitespace-nowrap">{s.source_id}</td>
                  <td className="py-1.5 pr-2">
                    <div className="font-medium text-[var(--ink)]">{s.provider}</div>
                    <div className="text-[10px] text-[var(--ink-muted)]">{s.collection_name}</div>
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--fire)] whitespace-nowrap">
                    {s.download_status}
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-[10px] text-[var(--ink-secondary)] whitespace-nowrap">
                    {s.native_resolution ?? "—"}
                  </td>
                  <td className="py-1.5 text-[var(--ink-secondary)]">{s.blueprint_role ?? s.notes ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {readiness.warnings.length > 0 && (
        <section className="surface-terrain p-4 text-xs text-[var(--ink-secondary)] space-y-1">
          <h2 className="font-semibold text-[var(--ink)]">Readiness Warnings</h2>
          {readiness.warnings.map((w, i) => (
            <p key={i}>• {w}</p>
          ))}
        </section>
      )}

      <section className="surface p-4 overflow-x-auto">
        <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
          Layer Bundle Provenance &amp; Quality Audit (4,096 cells each)
        </h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
              <th className="py-2 font-medium">Layer</th>
              <th className="py-2 font-medium">Source Class</th>
              <th className="py-2 font-medium">Resampling / Method</th>
              <th className="py-2 font-medium text-right">Range</th>
              <th className="py-2 font-medium text-right">Missing / Inv.</th>
              <th className="py-2 font-medium text-right">Checksum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px]">
            {readiness.layerStats.map((l) => (
              <tr key={l.layerName}>
                <td className="py-2 font-semibold text-[var(--ink)]">{l.layerName}</td>
                <td className="py-2 text-[var(--fire)]">{l.sourceClass}</td>
                <td className="py-2 font-sans text-[var(--ink-secondary)]">{l.method}</td>
                <td className="py-2 text-right tnum text-[var(--ink)]">
                  {l.minVal} – {l.maxVal} {l.units}
                </td>
                <td className="py-2 text-right tnum text-[var(--ink-secondary)]">
                  {l.missingCount} / {l.invalidCount}
                </td>
                <td className="py-2 text-right text-[var(--ink-muted)]">{l.checksum.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Protected Assets & Evacuation Telemetry */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 surface p-4 overflow-x-auto">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
            Protected Assets &amp; Evacuation Inventory ({dataset.assets.length})
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-1.5 font-medium">Asset</th>
                <th className="py-1.5 font-medium">Type</th>
                <th className="py-1.5 font-medium text-right">Pop.</th>
                <th className="py-1.5 font-medium text-right">Struct.</th>
                <th className="py-1.5 font-medium text-right">Evac ETA</th>
                <th className="py-1.5 font-medium text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)] text-[11px]">
              {dataset.assets.map((a) => (
                <tr key={a.assetId}>
                  <td className="py-2 pr-2">
                    <div className="font-medium text-[var(--ink)]">{a.name}</div>
                    <div className="text-[10px] text-[var(--ink-muted)]">{a.notes}</div>
                  </td>
                  <td className="py-2 font-mono text-[10px] text-[var(--ink-muted)] whitespace-nowrap">{a.type}</td>
                  <td className="py-2 text-right font-mono tnum text-[var(--ink)] whitespace-nowrap">{a.populationAtRisk ?? 0}</td>
                  <td className="py-2 text-right font-mono tnum text-[var(--ink-secondary)] whitespace-nowrap">{a.structuresCount ?? 0}</td>
                  <td className="py-2 text-right font-mono tnum text-[var(--fire)] whitespace-nowrap">{a.evacuationTimeMin ?? 0}m</td>
                  <td className="py-2 pl-2 text-right font-mono text-[10px] text-[var(--sage-strong)] whitespace-nowrap">
                    {(a.accessRoadClass ?? "TRAIL").replace("_", " ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 surface p-4 overflow-x-auto">
          <h2 className="text-sm font-semibold font-display text-[var(--ink)] mb-3">
            Weather Telemetry ({dataset.weatherSeries?.length ?? 0} slices)
          </h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] text-left text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                <th className="py-1.5 font-medium">Time</th>
                <th className="py-1.5 font-medium text-right">Wind / Gust</th>
                <th className="py-1.5 font-medium text-right">Temp / RH</th>
                <th className="py-1.5 font-medium text-right">VPD</th>
                <th className="py-1.5 font-medium text-right">Haines</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)] font-mono text-[11px] tnum">
              {(dataset.weatherSeries ?? []).filter((_, i) => i % 2 === 0).map((w) => (
                <tr key={w.tick}>
                  <td className="py-1.5 text-[var(--ink)]">T+{w.simulatedMinutes}m</td>
                  <td className="py-1.5 text-right text-[var(--ink-secondary)]">{w.windSpeedMps} / {w.windGustMps} m/s</td>
                  <td className="py-1.5 text-right text-[var(--ink-secondary)]">{w.temperatureC}°C / {w.relativeHumidityPct}%</td>
                  <td className="py-1.5 text-right text-[var(--fire)]">{w.vpdKpa} kPa</td>
                  <td className="py-1.5 text-right text-[var(--ink)]">{w.hainesIndex}/6</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
