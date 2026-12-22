# Line-by-Line Atlas: `src/core/systemGuide.test.ts`

- **File**: [`src/core/systemGuide.test.ts`](../../src/core/systemGuide.test.ts)
- **Total Lines**: `110`
- **Imports**: `4` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `0` · **Constants**: `0`

- **Tests**: `3`

## Imports
- `L1–L1`: `import test from "node:test";`
- `L2–L2`: `import assert from "node:assert/strict";`
- `L3–L9`: `import {   SYSTEM_VIEWS,   SYSTEM_TOUR_STEPS,   getViewSpec,   getSectionSpec,   resolveNavigationTarget, } from "./systemGuide";`
- `L10–L10`: `import { buildFullSystemContext, formatSystemContextForLlm } from "../../server/systemContext";`

## Registered Tests
| Lines | Test Case |
|---|---|
| `L12–L35` | SYSTEM_VIEWS covers all 14 views with unique sectionIds and non-empty headings |
| `L37–L69` | resolveNavigationTarget matches section keywords, exact IDs, and view aliases |
| `L71–L109` | buildFullSystemContext & formatSystemContextForLlm aggregate all subsystems without leaking secrets |

## Function, Class & Component Breakdown
*(no top-level functions/classes)*

## Complete Numbered Source Reference (Line-by-Line)
```ts
   1 | import test from "node:test";
   2 | import assert from "node:assert/strict";
   3 | import {
   4 |   SYSTEM_VIEWS,
   5 |   SYSTEM_TOUR_STEPS,
   6 |   getViewSpec,
   7 |   getSectionSpec,
   8 |   resolveNavigationTarget,
   9 | } from "./systemGuide";
  10 | import { buildFullSystemContext, formatSystemContextForLlm } from "../../server/systemContext";
  11 | 
  12 | test("SYSTEM_VIEWS covers all 14 views with unique sectionIds and non-empty headings", () => {
  13 |   assert.equal(SYSTEM_VIEWS.length, 14);
  14 |   const seenViewIds = new Set<string>();
  15 |   const seenSectionIds = new Set<string>();
  16 | 
  17 |   for (const view of SYSTEM_VIEWS) {
  18 |     assert.ok(!seenViewIds.has(view.viewId), `Duplicate viewId: ${view.viewId}`);
  19 |     seenViewIds.add(view.viewId);
  20 |     assert.ok(view.sections.length > 0, `View ${view.viewId} has no sections`);
  21 |     assert.ok(view.endpoints.length > 0, `View ${view.viewId} has no endpoints`);
  22 |     for (const sec of view.sections) {
  23 |       assert.ok(!seenSectionIds.has(sec.sectionId), `Duplicate sectionId: ${sec.sectionId}`);
  24 |       seenSectionIds.add(sec.sectionId);
  25 |       assert.ok(sec.headingMatch.trim().length > 0, `Empty headingMatch for ${sec.sectionId}`);
  26 |       assert.ok(sec.keywords.length > 0, `Empty keywords for ${sec.sectionId}`);
  27 |     }
  28 |   }
  29 | 
  30 |   assert.equal(SYSTEM_TOUR_STEPS.length, seenSectionIds.size);
  31 |   SYSTEM_TOUR_STEPS.forEach((step, idx) => {
  32 |     assert.equal(step.index, idx);
  33 |     assert.ok(getSectionSpec(step.viewId, step.sectionId));
  34 |   });
  35 | });
  36 | 
  37 | test("resolveNavigationTarget matches section keywords, exact IDs, and view aliases", () => {
  38 |   const trig = resolveNavigationTarget("show trigger policy");
  39 |   assert.ok(trig);
  40 |   assert.equal(trig.view.viewId, "earth");
  41 |   assert.equal(trig.section?.sectionId, "earth-triggers");
  42 |   assert.equal(trig.matchType, "section");
  43 | 
  44 |   const feat = resolveNavigationTarget("take me to feature importances");
  45 |   assert.ok(feat);
  46 |   assert.equal(feat.view.viewId, "predictions");
  47 |   assert.equal(feat.section?.sectionId, "predictions-features");
  48 | 
  49 |   const cleaner = resolveNavigationTarget("antigravity");
  50 |   assert.ok(cleaner);
  51 |   assert.equal(cleaner.view.viewId, "datasets");
  52 |   assert.equal(cleaner.section?.sectionId, "datasets-cleaner");
  53 | 
  54 |   const exact = resolveNavigationTarget("datasets-nasa");
  55 |   assert.ok(exact);
  56 |   assert.equal(exact.section?.sectionId, "datasets-nasa");
  57 | 
  58 |   const mlAlias = resolveNavigationTarget("open ml lab");
  59 |   assert.ok(mlAlias);
  60 |   assert.equal(mlAlias.view.viewId, "predictions");
  61 | 
  62 |   const admin = resolveNavigationTarget("go to admin");
  63 |   assert.ok(admin);
  64 |   assert.equal(admin.view.viewId, "admin");
  65 | 
  66 |   assert.equal(resolveNavigationTarget("   "), null);
  67 |   assert.equal(resolveNavigationTarget("nonexistent_quantum_widget_xyz"), null);
  68 |   assert.equal(getViewSpec("unknown-view"), null);
  69 | });
  70 | 
  71 | test("buildFullSystemContext & formatSystemContextForLlm aggregate all subsystems without leaking secrets", () => {
  72 |   const fakeGemini = "AIzaTEST_SECRET_DO_NOT_LEAK_987654";
  73 |   const fakeNasa = "NASA_TEST_SECRET_DO_NOT_LEAK_123456";
  74 |   const prevGemini = process.env.GEMINI_API_KEY;
  75 |   const prevNasa = process.env.NASA_API_KEY;
  76 |   process.env.GEMINI_API_KEY = fakeGemini;
  77 |   process.env.NASA_API_KEY = fakeNasa;
  78 | 
  79 |   try {
  80 |     const ctx = buildFullSystemContext({
  81 |       currentView: "earth",
  82 |       currentSection: "earth-triggers",
  83 |     });
  84 | 
  85 |     assert.equal(ctx.screen.currentView, "earth");
  86 |     assert.equal(ctx.screen.currentSection, "earth-triggers");
  87 |     assert.equal(ctx.runtime.totalPages, 14);
  88 |     assert.ok(ctx.runtime.datasetCount >= 1);
  89 |     assert.ok(ctx.datasets.length >= 1);
  90 |     assert.ok(ctx.screen.sectionsOnCurrentPage.length >= 1);
  91 |     assert.ok(typeof ctx.cleaners.cliAvailable === "boolean");
  92 |     assert.ok(typeof ctx.cleaners.localMlAvailable === "boolean");
  93 | 
  94 |     const json = JSON.stringify(ctx);
  95 |     const prompt = formatSystemContextForLlm(ctx);
  96 | 
  97 |     assert.ok(!json.includes(fakeGemini), "Raw GEMINI_API_KEY leaked into system context JSON");
  98 |     assert.ok(!json.includes(fakeNasa), "Raw NASA_API_KEY leaked into system context JSON");
  99 |     assert.ok(!prompt.includes(fakeGemini), "Raw GEMINI_API_KEY leaked into LLM prompt");
 100 |     assert.ok(!prompt.includes(fakeNasa), "Raw NASA_API_KEY leaked into LLM prompt");
 101 |     assert.ok(prompt.includes("earth"));
 102 |     assert.ok(prompt.includes("SCREEN:"));
 103 |   } finally {
 104 |     if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
 105 |     else process.env.GEMINI_API_KEY = prevGemini;
 106 |     if (prevNasa === undefined) delete process.env.NASA_API_KEY;
 107 |     else process.env.NASA_API_KEY = prevNasa;
 108 |   }
 109 | });
 110 | 
```
