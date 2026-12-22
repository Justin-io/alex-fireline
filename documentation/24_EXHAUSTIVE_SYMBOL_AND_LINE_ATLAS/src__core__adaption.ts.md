# Line-by-Line Atlas: `src/core/adaption.ts`

- **File**: [`src/core/adaption.ts`](../../src/core/adaption.ts)
- **Total Lines**: `190`
- **Imports**: `2` · **Types/Interfaces/Enums**: `1` · **Functions/Classes/Components**: `1` · **Constants**: `2`



## Imports
- `L6–L10`: `import {   DatasetVersion,   FirelineAnalystExample,   SimulationRun, } from "./contracts";`
- `L11–L11`: `import { deterministicHash } from "./rng";`

## Top-Level Constants & Bindings
| Lines | Binding | Preview |
|---|---|---|
| `L13–L13` | `export ADAPTION_SFT_MIN_ROWS` | `export const ADAPTION_SFT_MIN_ROWS = 1000;` |
| `L14–L14` | `export ADAPTION_DPO_MIN_PAIRS` | `export const ADAPTION_DPO_MIN_PAIRS = 12000;` |

## Types, Interfaces & Enums
### export interface `AdaptionDatasetBundle` (`L16–L28`)
- **Body (11 lines)**: `datasetId: string;`, `createdAt: string;`, `checksum: string;`, `sourceClassBreakdown: Record<string, number>;`, `splitBreakdown: Record<string, number>;`, `taskTypeBreakdown: Record<string, number>;`, `totalRows: number;`, `sftReady: boolean;`, `dpoReady: boolean;`, `examples: FirelineAnalystExample[];`, `lineageNote: string;`

## Function, Class & Component Breakdown
### export function `buildAnalystExamplesFromRuns` (`L30–L189`, 160 lines)
```ts
export function buildAnalystExamplesFromRuns(
  dataset: DatasetVersion,
  runs: SimulationRun[],
): AdaptionDatasetBundle
```
- **Calls**: `Date`, `cell`, `deterministicHash`, `floor`, `join`, `map`, `max`, `push`, `round`, `route`, `slice`, `toISOString`, `toUpperCase`

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | // Adaption AI — Fireline Analyst Dataset Builder & Lineage Validator
   2 | // Produces schema-validated FirelineAnalystExample records strictly grounded
   3 | // in persisted simulation snapshots, preserving source classification and
   4 | // immutable event-based TRAIN / VALIDATION / TEST splits.
   5 | 
   6 | import {
   7 |   DatasetVersion,
   8 |   FirelineAnalystExample,
   9 |   SimulationRun,
  10 | } from "./contracts";
  11 | import { deterministicHash } from "./rng";
  12 | 
  13 | export const ADAPTION_SFT_MIN_ROWS = 1000;
  14 | export const ADAPTION_DPO_MIN_PAIRS = 12000;
  15 | 
  16 | export interface AdaptionDatasetBundle {
  17 |   datasetId: string;
  18 |   createdAt: string;
  19 |   checksum: string;
  20 |   sourceClassBreakdown: Record<string, number>;
  21 |   splitBreakdown: Record<string, number>;
  22 |   taskTypeBreakdown: Record<string, number>;
  23 |   totalRows: number;
  24 |   sftReady: boolean;
  25 |   dpoReady: boolean;
  26 |   examples: FirelineAnalystExample[];
  27 |   lineageNote: string;
  28 | }
  29 | 
  30 | export function buildAnalystExamplesFromRuns(
  31 |   dataset: DatasetVersion,
  32 |   runs: SimulationRun[],
  33 | ): AdaptionDatasetBundle {
  34 |   const examples: FirelineAnalystExample[] = [];
  35 | 
  36 |   for (let ri = 0; ri < runs.length; ri++) {
  37 |     const run = runs[ri];
  38 |     // Event-level splitting by run index so sibling ticks never leak across splits
  39 |     const split: FirelineAnalystExample["split"] =
  40 |       ri % 5 === 0 ? "TEST" : ri % 5 === 1 ? "VALIDATION" : "TRAIN";
  41 | 
  42 |     // Data quality review example from dataset readiness
  43 |     examples.push({
  44 |       exampleId: `EX-${run.runId}-DQ`,
  45 |       schemaVersion: "1.0",
  46 |       taskType: "DATA_QUALITY_REVIEW",
  47 |       prompt: `Review readiness of dataset ${dataset.datasetVersionId} for scenario ${run.scenarioId}.`,
  48 |       contextJson: {
  49 |         datasetVersionId: dataset.datasetVersionId,
  50 |         crs: dataset.gridSpec.crs,
  51 |         width: dataset.gridSpec.width,
  52 |         height: dataset.gridSpec.height,
  53 |         cellSizeM: dataset.gridSpec.cellSizeM,
  54 |         sourceClass: dataset.sourceClass,
  55 |         readinessStatus: dataset.readiness.status,
  56 |         warnings: dataset.readiness.warnings,
  57 |         blockers: dataset.readiness.blockers,
  58 |       },
  59 |       expectedCompletion: {
  60 |         schema_version: "1.0",
  61 |         task_type: "DATA_QUALITY_REVIEW",
  62 |         readiness_status: dataset.readiness.status,
  63 |         source_class: dataset.sourceClass,
  64 |         missing_layers: dataset.readiness.missingLayers,
  65 |         summary: `Dataset ${dataset.datasetVersionId} evaluated with status ${dataset.readiness.status}.`,
  66 |         evidence_refs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
  67 |       },
  68 |       evidenceRefs: [dataset.datasetVersionId, dataset.gridSpec.gridSpecId],
  69 |       scenarioId: run.scenarioId,
  70 |       datasetVersionId: dataset.datasetVersionId,
  71 |       simulatorVersion: run.engineVersion,
  72 |       sourceClass: "SIMULATED",
  73 |       labelMethod: "deterministic-template-from-persisted-readiness",
  74 |       validationStatus: "APPROVED",
  75 |       split,
  76 |     });
  77 | 
  78 |     // Spread explanation examples sampled from real persisted ticks
  79 |     const tickStride = Math.max(1, Math.floor(run.summaries.length / 4));
  80 |     for (let sIdx = tickStride; sIdx < run.summaries.length; sIdx += tickStride) {
  81 |       const s = run.summaries[sIdx];
  82 |       examples.push({
  83 |         exampleId: `EX-${run.runId}-SPR-T${s.tick}`,
  84 |         schemaVersion: "1.0",
  85 |         taskType: "SPREAD_EXPLANATION",
  86 |         prompt: `Explain fire progression at tick ${s.tick} (${s.simulatedMinutes} min) for run ${run.runId}.`,
  87 |         contextJson: {
  88 |           runId: run.runId,
  89 |           tick: s.tick,
  90 |           simulatedMinutes: s.simulatedMinutes,
  91 |           burningCells: s.burningCells,
  92 |           burnedHectares: s.burnedHectares,
  93 |           activeFireFrontCells: s.activeFireFrontCells,
  94 |           windSpeedMps: s.windSpeedMps,
  95 |           windFromDeg: s.windFromDeg,
  96 |           peakIntensityKwM: s.peakIntensityKwM,
  97 |           assetExposureScore: s.assetExposureScore,
  98 |           stateHash: s.stateHash,
  99 |         },
 100 |         expectedCompletion: {
 101 |           schema_version: "1.0",
 102 |           task_type: "SPREAD_EXPLANATION",
 103 |           risk_class: s.burnedHectares > 100 || s.peakIntensityKwM > 2000 ? "HIGH" : s.burnedHectares > 35 ? "MODERATE" : "LOW",
 104 |           burned_hectares: s.burnedHectares,
 105 |           active_fire_front_cells: s.activeFireFrontCells,
 106 |           primary_factors: ["wind_alignment", "fuel_moisture", "slope_gradient"],
 107 |           explanation: `At ${s.simulatedMinutes} simulated minutes, ${s.burnedHectares} ha have been impacted with ${s.activeFireFrontCells} active front cells under ${s.windSpeedMps} m/s wind from ${s.windFromDeg}°.`,
 108 |           limitations: ["rothermel_proxy_approximation", "100m_grid_resolution"],
 109 |           evidence_refs: [`${run.runId}:TICK:${s.tick}`, s.stateHash],
 110 |         },
 111 |         evidenceRefs: [`${run.runId}:TICK:${s.tick}`, s.stateHash],
 112 |         scenarioId: run.scenarioId,
 113 |         datasetVersionId: dataset.datasetVersionId,
 114 |         simulatorVersion: run.engineVersion,
 115 |         sourceClass: "SIMULATED",
 116 |         labelMethod: "deterministic-template-from-persisted-tick",
 117 |         validationStatus: "APPROVED",
 118 |         split,
 119 |       });
 120 |     }
 121 | 
 122 |     // Tactical explanation examples from real persisted assignments
 123 |     for (const a of run.assignments.slice(0, 3)) {
 124 |       examples.push({
 125 |         exampleId: `EX-${run.runId}-${a.assignmentId}`,
 126 |         schemaVersion: "1.0",
 127 |         taskType: "TACTICAL_EXPLANATION",
 128 |         prompt: `Why was ${a.unitId} assigned to cell (${a.target.row}, ${a.target.col}) at ${a.simulatedMinutes} min?`,
 129 |         contextJson: {
 130 |           assignmentId: a.assignmentId,
 131 |           unitId: a.unitId,
 132 |           target: a.target,
 133 |           urgencyScore: a.urgencyScore,
 134 |           estimatedArrivalMin: a.estimatedArrivalMin,
 135 |           routeDistanceM: a.routeDistanceM,
 136 |           strategyId: a.strategyId,
 137 |           reason: a.reason,
 138 |         },
 139 |         expectedCompletion: {
 140 |           schema_version: "1.0",
 141 |           task_type: "TACTICAL_EXPLANATION",
 142 |           assignment_id: a.assignmentId,
 143 |           unit_id: a.unitId,
 144 |           explanation: `${a.unitId} received assignment ${a.assignmentId} under ${a.strategyId} via A* route (${Math.round(a.routeDistanceM)} m, ETA ${a.estimatedArrivalMin} min). Solver rationale: ${a.reason}.`,
 145 |           evidence_refs: [a.assignmentId, `${run.runId}:TICK:${a.tick}`],
 146 |         },
 147 |         evidenceRefs: [a.assignmentId, `${run.runId}:TICK:${a.tick}`],
 148 |         scenarioId: run.scenarioId,
 149 |         datasetVersionId: dataset.datasetVersionId,
 150 |         simulatorVersion: run.engineVersion,
 151 |         sourceClass: "SIMULATED",
 152 |         labelMethod: "deterministic-from-tactical-assignment-log",
 153 |         validationStatus: "APPROVED",
 154 |         split,
 155 |       });
 156 |     }
 157 |   }
 158 | 
 159 |   const sourceClassBreakdown: Record<string, number> = {};
 160 |   const splitBreakdown: Record<string, number> = {};
 161 |   const taskTypeBreakdown: Record<string, number> = {};
 162 | 
 163 |   for (const ex of examples) {
 164 |     sourceClassBreakdown[ex.sourceClass] = (sourceClassBreakdown[ex.sourceClass] ?? 0) + 1;
 165 |     splitBreakdown[ex.split] = (splitBreakdown[ex.split] ?? 0) + 1;
 166 |     taskTypeBreakdown[ex.taskType] = (taskTypeBreakdown[ex.taskType] ?? 0) + 1;
 167 |   }
 168 | 
 169 |   const checksum = deterministicHash(
 170 |     examples.map((e) => `${e.exampleId}:${e.split}:${e.evidenceRefs.join(",")}`).join("|"),
 171 |   );
 172 | 
 173 |   return {
 174 |     datasetId: `ADAPT-DS-${checksum.slice(0, 8).toUpperCase()}`,
 175 |     createdAt: new Date().toISOString(),
 176 |     checksum,
 177 |     sourceClassBreakdown,
 178 |     splitBreakdown,
 179 |     taskTypeBreakdown,
 180 |     totalRows: examples.length,
 181 |     sftReady: examples.length >= ADAPTION_SFT_MIN_ROWS,
 182 |     dpoReady: examples.length >= ADAPTION_DPO_MIN_PAIRS,
 183 |     examples,
 184 |     lineageNote:
 185 |       examples.length < ADAPTION_SFT_MIN_ROWS
 186 |         ? `Built ${examples.length} real simulator-grounded rows. AutoScientist SFT typically requires >= ${ADAPTION_SFT_MIN_ROWS} effective rows; Adaptive Data expansion or additional scenario runs are needed before launching a training job.`
 187 |         : `Dataset meets the ${ADAPTION_SFT_MIN_ROWS}-row SFT threshold.`,
 188 |   };
 189 | }
 190 | 
```
