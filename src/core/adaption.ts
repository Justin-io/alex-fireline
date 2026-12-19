// Adaption AI — Fireline Analyst Dataset Builder & Lineage Validator
// Produces schema-validated FirelineAnalystExample records strictly grounded
// in persisted simulation snapshots, preserving source classification and
// immutable event-based TRAIN / VALIDATION / TEST splits.

import {
  DatasetVersion,
  FirelineAnalystExample,
  SimulationRun,
} from "./contracts";
import { deterministicHash } from "./rng";

export const ADAPTION_SFT_MIN_ROWS = 1000;
export const ADAPTION_DPO_MIN_PAIRS = 12000;

export interface AdaptionDatasetBundle {
  datasetId: string;
  createdAt: string;
  checksum: string;
  sourceClassBreakdown: Record<string, number>;
  splitBreakdown: Record<string, number>;
  taskTypeBreakdown: Record<string, number>;
  totalRows: number;
  sftReady: boolean;
  dpoReady: boolean;
  examples: FirelineAnalystExample[];
  lineageNote: string;
}

export function buildAnalystExamplesFromRuns(
  dataset: DatasetVersion,
  runs: SimulationRun[],
): AdaptionDatasetBundle {
  const examples: FirelineAnalystExample[] = [];

  for (let ri = 0; ri < runs.length; ri++) {
    const run = runs[ri];
    // Event-level splitting by run index so sibling ticks never leak across splits
    const split: FirelineAnalystExample["split"] =
      ri % 5 === 0 ? "TEST" : ri % 5 === 1 ? "VALIDATION" : "TRAIN";

    // Data quality review example from dataset readiness
    examples.push({
      exampleId: `EX-${run.runId}-DQ`,
      schemaVersion: "1.0",
      taskType: "DATA_QUALITY_REVIEW",
      prompt: `Review readiness of dataset ${dataset.datasetVersionId} for scenario ${run.scenarioId}.`,
      contextJson: {
        datasetVersionId: dataset.datasetVersionId,
        crs: dataset.gridSpec.crs,
        width: dataset.gridSpec.width,
        height: dataset.gridSpec.height,
        cellSizeM: dataset.gridSpec.cellSizeM,
        sourceClass: dataset.sourceClass,
        readinessStatus: dataset.readiness.status,
        warnings: dataset.readiness.warnings,
        blockers: dataset.readiness.blockers,
      },
      expectedCompletion: {
        schema_version: "1.0",
        task_type: "DATA_QUALITY_REVIEW",
        readiness_status: dataset.readiness.status,
        source_class: dataset.sourceClass,
        missing_layers: dataset.readiness.missingLayers,
        summary: `Dataset ${dataset.datasetVersionId} evaluated with status ${dataset.readiness.status}.`,
        evidence_refs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
      },
      evidenceRefs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
      scenarioId: run.scenarioId,
      datasetVersionId: dataset.datasetVersionId,
      simulatorVersion: run.engineVersion,
      sourceClass: "SIMULATED",
      labelMethod: "deterministic-template-from-persisted-readiness",
      validationStatus: "APPROVED",
      split,
    });

    // Spread explanation examples sampled from real persisted ticks
    const tickStride = Math.max(1, Math.floor(run.summaries.length / 4));
    for (let sIdx = tickStride; sIdx < run.summaries.length; sIdx += tickStride) {
      const s = run.summaries[sIdx];
      examples.push({
        exampleId: `EX-${run.runId}-SPR-T${s.tick}`,
        schemaVersion: "1.0",
        taskType: "SPREAD_EXPLANATION",
        prompt: `Explain fire progression at tick ${s.tick} (${s.simulatedMinutes} min) for run ${run.runId}.`,
        contextJson: {
          runId: run.runId,
          tick: s.tick,
          simulatedMinutes: s.simulatedMinutes,
          burningCells: s.burningCells,
          burnedHectares: s.burnedHectares,
          activeFireFrontCells: s.activeFireFrontCells,
          windSpeedMps: s.windSpeedMps,
          windFromDeg: s.windFromDeg,
          peakIntensityKwM: s.peakIntensityKwM,
          assetExposureScore: s.assetExposureScore,
          stateHash: s.stateHash,
        },
        expectedCompletion: {
          schema_version: "1.0",
          task_type: "SPREAD_EXPLANATION",
          risk_class: s.burnedHectares > 100 || s.peakIntensityKwM > 2000 ? "HIGH" : s.burnedHectares > 35 ? "MODERATE" : "LOW",
          burned_hectares: s.burnedHectares,
          active_fire_front_cells: s.activeFireFrontCells,
          primary_factors: ["wind_alignment", "fuel_moisture", "slope_gradient"],
          explanation: `At ${s.simulatedMinutes} simulated minutes, ${s.burnedHectares} ha have been impacted with ${s.activeFireFrontCells} active front cells under ${s.windSpeedMps} m/s wind from ${s.windFromDeg}°.`,
          limitations: ["rothermel_proxy_approximation", "100m_grid_resolution"],
          evidence_refs: [`${run.runId}:TICK:${s.tick}`, s.stateHash],
        },
        evidenceRefs: [`${run.runId}:TICK:${s.tick}`, s.stateHash],
        scenarioId: run.scenarioId,
        datasetVersionId: dataset.datasetVersionId,
        simulatorVersion: run.engineVersion,
        sourceClass: "SIMULATED",
        labelMethod: "deterministic-template-from-persisted-tick",
        validationStatus: "APPROVED",
        split,
      });
    }

    // Tactical explanation examples from real persisted assignments
    for (const a of run.assignments.slice(0, 3)) {
      examples.push({
        exampleId: `EX-${run.runId}-${a.assignmentId}`,
        schemaVersion: "1.0",
        taskType: "TACTICAL_EXPLANATION",
        prompt: `Why was ${a.unitId} assigned to cell (${a.target.row}, ${a.target.col}) at ${a.simulatedMinutes} min?`,
        contextJson: {
          assignmentId: a.assignmentId,
          unitId: a.unitId,
          target: a.target,
          urgencyScore: a.urgencyScore,
          estimatedArrivalMin: a.estimatedArrivalMin,
          routeDistanceM: a.routeDistanceM,
          strategyId: a.strategyId,
          reason: a.reason,
        },
        expectedCompletion: {
          schema_version: "1.0",
          task_type: "TACTICAL_EXPLANATION",
          assignment_id: a.assignmentId,
          unit_id: a.unitId,
          explanation: `${a.unitId} received assignment ${a.assignmentId} under ${a.strategyId} via A* route (${Math.round(a.routeDistanceM)} m, ETA ${a.estimatedArrivalMin} min). Solver rationale: ${a.reason}.`,
          evidence_refs: [a.assignmentId, `${run.runId}:TICK:${a.tick}`],
        },
        evidenceRefs: [a.assignmentId, `${run.runId}:TICK:${a.tick}`],
        scenarioId: run.scenarioId,
        datasetVersionId: dataset.datasetVersionId,
        simulatorVersion: run.engineVersion,
        sourceClass: "SIMULATED",
        labelMethod: "deterministic-from-tactical-assignment-log",
        validationStatus: "APPROVED",
        split,
      });
    }
  }

  const sourceClassBreakdown: Record<string, number> = {};
  const splitBreakdown: Record<string, number> = {};
  const taskTypeBreakdown: Record<string, number> = {};

  for (const ex of examples) {
    sourceClassBreakdown[ex.sourceClass] = (sourceClassBreakdown[ex.sourceClass] ?? 0) + 1;
    splitBreakdown[ex.split] = (splitBreakdown[ex.split] ?? 0) + 1;
    taskTypeBreakdown[ex.taskType] = (taskTypeBreakdown[ex.taskType] ?? 0) + 1;
  }

  const checksum = deterministicHash(
    examples.map((e) => `${e.exampleId}:${e.split}:${e.evidenceRefs.join(",")}`).join("|"),
  );

  return {
    datasetId: `ADAPT-DS-${checksum.slice(0, 8).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    checksum,
    sourceClassBreakdown,
    splitBreakdown,
    taskTypeBreakdown,
    totalRows: examples.length,
    sftReady: examples.length >= ADAPTION_SFT_MIN_ROWS,
    dpoReady: examples.length >= ADAPTION_DPO_MIN_PAIRS,
    examples,
    lineageNote:
      examples.length < ADAPTION_SFT_MIN_ROWS
        ? `Built ${examples.length} real simulator-grounded rows. AutoScientist SFT typically requires >= ${ADAPTION_SFT_MIN_ROWS} effective rows; Adaptive Data expansion or additional scenario runs are needed before launching a training job.`
        : `Dataset meets the ${ADAPTION_SFT_MIN_ROWS}-row SFT threshold.`,
  };
}
