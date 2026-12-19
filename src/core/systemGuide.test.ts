import test from "node:test";
import assert from "node:assert/strict";
import {
  SYSTEM_VIEWS,
  SYSTEM_TOUR_STEPS,
  getViewSpec,
  getSectionSpec,
  resolveNavigationTarget,
} from "./systemGuide";
import { buildFullSystemContext, formatSystemContextForLlm } from "../../server/systemContext";

test("SYSTEM_VIEWS covers all 14 views with unique sectionIds and non-empty headings", () => {
  assert.equal(SYSTEM_VIEWS.length, 14);
  const seenViewIds = new Set<string>();
  const seenSectionIds = new Set<string>();

  for (const view of SYSTEM_VIEWS) {
    assert.ok(!seenViewIds.has(view.viewId), `Duplicate viewId: ${view.viewId}`);
    seenViewIds.add(view.viewId);
    assert.ok(view.sections.length > 0, `View ${view.viewId} has no sections`);
    assert.ok(view.endpoints.length > 0, `View ${view.viewId} has no endpoints`);
    for (const sec of view.sections) {
      assert.ok(!seenSectionIds.has(sec.sectionId), `Duplicate sectionId: ${sec.sectionId}`);
      seenSectionIds.add(sec.sectionId);
      assert.ok(sec.headingMatch.trim().length > 0, `Empty headingMatch for ${sec.sectionId}`);
      assert.ok(sec.keywords.length > 0, `Empty keywords for ${sec.sectionId}`);
    }
  }

  assert.equal(SYSTEM_TOUR_STEPS.length, seenSectionIds.size);
  SYSTEM_TOUR_STEPS.forEach((step, idx) => {
    assert.equal(step.index, idx);
    assert.ok(getSectionSpec(step.viewId, step.sectionId));
  });
});

test("resolveNavigationTarget matches section keywords, exact IDs, and view aliases", () => {
  const trig = resolveNavigationTarget("show trigger policy");
  assert.ok(trig);
  assert.equal(trig.view.viewId, "earth");
  assert.equal(trig.section?.sectionId, "earth-triggers");
  assert.equal(trig.matchType, "section");

  const feat = resolveNavigationTarget("take me to feature importances");
  assert.ok(feat);
  assert.equal(feat.view.viewId, "predictions");
  assert.equal(feat.section?.sectionId, "predictions-features");

  const cleaner = resolveNavigationTarget("antigravity");
  assert.ok(cleaner);
  assert.equal(cleaner.view.viewId, "datasets");
  assert.equal(cleaner.section?.sectionId, "datasets-cleaner");

  const exact = resolveNavigationTarget("datasets-nasa");
  assert.ok(exact);
  assert.equal(exact.section?.sectionId, "datasets-nasa");

  const mlAlias = resolveNavigationTarget("open ml lab");
  assert.ok(mlAlias);
  assert.equal(mlAlias.view.viewId, "predictions");

  const admin = resolveNavigationTarget("go to admin");
  assert.ok(admin);
  assert.equal(admin.view.viewId, "admin");

  assert.equal(resolveNavigationTarget("   "), null);
  assert.equal(resolveNavigationTarget("nonexistent_quantum_widget_xyz"), null);
  assert.equal(getViewSpec("unknown-view"), null);
});

test("buildFullSystemContext & formatSystemContextForLlm aggregate all subsystems without leaking secrets", () => {
  const fakeGemini = "AIzaTEST_SECRET_DO_NOT_LEAK_987654";
  const fakeNasa = "NASA_TEST_SECRET_DO_NOT_LEAK_123456";
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevNasa = process.env.NASA_API_KEY;
  process.env.GEMINI_API_KEY = fakeGemini;
  process.env.NASA_API_KEY = fakeNasa;

  try {
    const ctx = buildFullSystemContext({
      currentView: "earth",
      currentSection: "earth-triggers",
    });

    assert.equal(ctx.screen.currentView, "earth");
    assert.equal(ctx.screen.currentSection, "earth-triggers");
    assert.equal(ctx.runtime.totalPages, 14);
    assert.ok(ctx.runtime.datasetCount >= 1);
    assert.ok(ctx.datasets.length >= 1);
    assert.ok(ctx.screen.sectionsOnCurrentPage.length >= 1);
    assert.ok(typeof ctx.cleaners.cliAvailable === "boolean");
    assert.ok(typeof ctx.cleaners.localMlAvailable === "boolean");

    const json = JSON.stringify(ctx);
    const prompt = formatSystemContextForLlm(ctx);

    assert.ok(!json.includes(fakeGemini), "Raw GEMINI_API_KEY leaked into system context JSON");
    assert.ok(!json.includes(fakeNasa), "Raw NASA_API_KEY leaked into system context JSON");
    assert.ok(!prompt.includes(fakeGemini), "Raw GEMINI_API_KEY leaked into LLM prompt");
    assert.ok(!prompt.includes(fakeNasa), "Raw NASA_API_KEY leaked into LLM prompt");
    assert.ok(prompt.includes("earth"));
    assert.ok(prompt.includes("SCREEN:"));
  } finally {
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
    if (prevNasa === undefined) delete process.env.NASA_API_KEY;
    else process.env.NASA_API_KEY = prevNasa;
  }
});
