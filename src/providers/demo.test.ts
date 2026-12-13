import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemoProvider } from "./demo.js";
import { DEMO_CLAIM, demoFindings } from "./demo-data.js";
import { runInvestigation } from "./run.js";
import { ProviderError, describeError, type ProviderErrorCode } from "./errors.js";
import type { InvestigationProvider, StageId } from "./types.js";

const fast = createDemoProvider({ stepMs: 0 });

test("sample runs end to end through the shared pipeline, with every stage in order", async () => {
  const stages: StageId[] = [];
  const inv = await runInvestigation(fast, DEMO_CLAIM, { onStage: (s) => stages.push(s) });
  assert.deepEqual(stages, ["read", "decompose", "search", "verify", "weigh", "report"]);
  assert.equal(inv.mode, "demo");
  assert.equal(inv.provider.id, "demo");
  assert.equal(inv.overall.verdict, "CONTRADICTED");
  assert.ok(inv.evidence.every((e) => e.isSample));
  assert.ok(inv.evidence.every((e) => new URL(e.sourceUrl).hostname.endsWith(".example")), "sample URLs must be on the reserved .example TLD");
  assert.match(inv.limitations[0]!, /stored sample/);
});

test("sample never stands in for a different claim", async () => {
  await assert.rejects(
    runInvestigation(fast, "Petrol will cost ₹50 per litre from next month, forward to all.", { onStage: () => {} }),
    (e: unknown) => e instanceof ProviderError && e.code === "DEMO_ONLY",
  );
});

test("input is validated before any provider runs", async () => {
  let called = false;
  const spy: InvestigationProvider = { id: "live", label: "spy", investigate: async () => ((called = true), { findings: {} }) };
  await assert.rejects(runInvestigation(spy, "short", { onStage: () => {} }), (e: unknown) => e instanceof ProviderError && e.code === "INVALID_INPUT");
  await assert.rejects(runInvestigation(spy, "x".repeat(601), { onStage: () => {} }), (e: unknown) => e instanceof ProviderError && e.code === "INVALID_INPUT");
  assert.equal(called, false);
});

test("provider output that fails the schema is discarded, never shown", async () => {
  const bad: InvestigationProvider = {
    id: "live",
    label: "bad",
    investigate: async () => ({ findings: { ...demoFindings(), evidence: [{ id: "e1", subclaimId: "s1", sourceTitle: "x", sourceUrl: "not-a-url", publisher: "p", tier: "official", stance: "supports", date: null, quote: null, quoteStatus: "verified" }] } }),
  };
  await assert.rejects(runInvestigation(bad, DEMO_CLAIM, { onStage: () => {} }), (e: unknown) => e instanceof ProviderError && e.code === "BAD_RESPONSE");
});

test("a provider may not smuggle in its own verdict: engine output always wins", async () => {
  const sneaky: InvestigationProvider = {
    id: "live",
    label: "sneaky",
    investigate: async () => ({ findings: { ...demoFindings(), overall: { verdict: "SUPPORTED" }, results: [] } }),
  };
  const inv = await runInvestigation(sneaky, DEMO_CLAIM, { onStage: () => {} });
  assert.equal(inv.overall.verdict, "CONTRADICTED");
  assert.equal(inv.mode, "live");
});

test("abort stops the sample replay", async () => {
  const ac = new AbortController();
  const slow = createDemoProvider({ stepMs: 50 });
  const p = runInvestigation(slow, DEMO_CLAIM, { onStage: () => ac.abort(), signal: ac.signal });
  await assert.rejects(p, (e: unknown) => e instanceof ProviderError && e.code === "ABORTED");
});

test("every error code has plain-language copy", () => {
  const codes: ProviderErrorCode[] = ["LIVE_NOT_CONFIGURED", "LIVE_DISABLED", "RATE_LIMITED", "BUDGET_EXHAUSTED", "UPSTREAM_FAILED", "TIMEOUT", "BAD_RESPONSE", "INVALID_INPUT", "NETWORK", "ABORTED", "DEMO_ONLY"];
  for (const c of codes) {
    const d = describeError(c);
    assert.ok(d.title.length > 5 && d.body.length > 20, c);
    assert.ok(!/sorry|oops|unfortunately/i.test(d.title + d.body), `${c} apologises`);
  }
  assert.equal(describeError("LIVE_NOT_CONFIGURED").offerDemo, true);
});
