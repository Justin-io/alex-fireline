# 19 — Mission Views: THE BLACKOUT (`v4`) & Wind-Shift

Dedicated operational workspaces for the two competition missions.

| View | LOC | Atlas | Backend Endpoints |
|---|---:|---|---|
| [`BlackoutMissionView.tsx`](../src/views/BlackoutMissionView.tsx) | 1,241 | [`src__views__BlackoutMissionView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__BlackoutMissionView.tsx.md) | `/v1/blackout/*` (7 routes) |
| [`WindShiftMissionView.tsx`](../src/views/WindShiftMissionView.tsx) | 1,267 | [`src__views__WindShiftMissionView.tsx.md`](./24_EXHAUSTIVE_SYMBOL_AND_LINE_ATLAS/src__views__WindShiftMissionView.tsx.md) | `/v1/missions/*` (10 routes) |

## 1. `BlackoutMissionView.tsx` (1,241 LOC)

Visualizes **THE BLACKOUT v4** offline scientific stack (`blackout_models_v4.json`, double-nested LOCO-CV, coherent area bands, live spectral DS, PSI OOD blending).

### 1.1 Structure & Functions
- `L192:colorForValue` — colorblind-friendly continuous/diverging ramps for probabilities, assimilation lift, error residuals, staleness, and conflict.
- `L243:GridCanvas` — 64×64 HTML5 Canvas with cell inspection tooltip, `U1..U6` dispatch route overlays, and synchronized split-compare cursor.
- `L424:BlackoutMissionView` — loads `/v1/blackout/status` (`L444`), `/v1/blackout/terrain` (`L448`), and `/v1/blackout/checkpoint?scenario=&cutoff=` (`L466`), plus CSV download buttons for `/v1/blackout/export/:scenario`.

### 1.2 Exact 12 Spatial Map Layers (`LayerKey`, `L26–38`)
1. `burning` — $P(\text{burning\_now})$
2. `affected` — $P(\text{affected\_now})$
3. `new3` — $P(\text{new\_affected\_3}, +30\text{ min})$
4. `new6` — $P(\text{new\_affected\_6}, +60\text{ min})$
5. `error` — prediction minus truth residual (`CAL01`)
6. `truth` — ground-truth mask (`CAL01`)
7. `assimLift` — EnKF assimilation delta vs physics prior
8. `ensStd` — inter-hypothesis / inter-particle spread
9. `uncertainty` — composite predictive uncertainty
10. `staleness` — elapsed steps since last valid packet
11. `conflict` — cross-sensor disagreement score
12. `terrain` — elevation / fuel / rock mask

### 1.3 Exact 5 ML Lab Tabs (`LabTab`, `L25, L989–995`)
| Tab Key | Label | Content |
|---|---|---|
| `evolution` | **Model Evolution** | v1→v2→v3(leaky)→v4(nested) comparison bars, Murphy BSS (`BSS_clim`, `BSS_phys`), FSS `100–700m`, coherent vs naive σ, CRPS |
| `calibration` | **Calibration & PR/F1** | Reliability curves, ECE, PR/F1 threshold sweep, STACI stratified conformal bands (`global/perimeter/blackout/interior`) |
| `trajectory` | **Trajectories & Lift** | Per-checkpoint area progression with coherent 90% particle-sum bands (`coherentBurnBand90`, `coherentNew60Band90`), wind-shift event markers, counterfactual vs naive saved hectares |
| `sensors` | **Sensors & Features** | Spike-and-Slab `DRONE_A/DRONE_B/SAT_A/GROUND_A` fitted likelihood densities, spectral Dawid-Skene trust/rogue matrix (clean, 1-rogue, 50% 2-rogue), top-feature importances |
| `unknown` | **Unknown Data & OOD** | Embeds [`UnknownDatasetLabPanel`](../src/components/UnknownDatasetLabPanel.tsx) for zero-shot arbitrary uploads & unseen real NDWS chips + PSI OOD stress results |

## 2. `WindShiftMissionView.tsx` (1,267 LOC)

Interactive real-time mission cockpit for **Mission 01 — Wind Shift & Multi-Front Containment**:
- `L184:formatClock` — mission elapsed clock (`T+000..T+720`).
- `L268:WindShiftMissionView` — orchestrates session start (`/v1/missions/wind-shift/start`), step advance (`/advance`), mid-flight disruption injection (`/disrupt`: wind reversal, secondary ignition, unit failure), adaptive replanning (`/replan`), live weather overrides (`/environment`), evaluation scorecards (`/evaluation`), and forked-PRNG counterfactual baseline comparison (`/comparison`).
- Combines live `FirelineMap2D` / `FirelineTerrain3D`, `WindControlPanel`, `EChartBox` KPI progression charts, and proactive alert badges.
