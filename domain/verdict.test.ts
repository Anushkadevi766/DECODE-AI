import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, evidenceWeight, judgeSubclaim } from "./verdict.js";
import { demoFindings } from "../providers/demo-data.js";
import { buildInvestigation } from "./investigation.js";
import type { Evidence, Subclaim } from "./schema.js";

const sub = (id = "s1", centrality: Subclaim["centrality"] = "core"): Subclaim => ({ id, text: "Some checkable statement.", centrality, evidenceNeeded: null });
let n = 0;
const ev = (o: Partial<Evidence> & Pick<Evidence, "stance" | "tier">): Evidence => ({
  id: `e${++n}`,
  subclaimId: "s1",
  sourceTitle: "A page",
  sourceUrl: `https://host${n}.example/page`,
  publisher: "Publisher",
  date: "2026-01-01",
  quote: "A verbatim passage from the page.",
  quoteStatus: "verified",
  ...o,
});

test("weights: tier × quotation factor, neutral is zero", () => {
  assert.equal(evidenceWeight({ stance: "supports", tier: "official", quoteStatus: "verified" }), 3);
  assert.equal(evidenceWeight({ stance: "supports", tier: "news", quoteStatus: "verified" }), 2);
  assert.equal(evidenceWeight({ stance: "contradicts", tier: "other", quoteStatus: "not_rechecked" }), 0.5);
  assert.equal(evidenceWeight({ stance: "neutral", tier: "official", quoteStatus: "verified" }), 0);
});

test("no evidence → INSUFFICIENT, and the reason says it is not 'false'", () => {
  const r = judgeSubclaim(sub(), []);
  assert.equal(r.verdict, "INSUFFICIENT");
  assert.equal(r.confidence, "low");
  assert.match(r.reason, /does not mean the statement is false/);
});

test("neutral-only evidence → INSUFFICIENT", () => {
  const r = judgeSubclaim(sub(), [ev({ stance: "neutral", tier: "official" })]);
  assert.equal(r.verdict, "INSUFFICIENT");
});

test("one news report alone (weight 2) is not decisive", () => {
  const r = judgeSubclaim(sub(), [ev({ stance: "supports", tier: "news" })]);
  assert.equal(r.verdict, "INSUFFICIENT");
});

test("one verified official source is decisive", () => {
  const r = judgeSubclaim(sub(), [ev({ stance: "contradicts", tier: "official" })]);
  assert.equal(r.verdict, "CONTRADICTED");
});

test("unchecked quotations can never decide alone, even with enough raw weight", () => {
  const r = judgeSubclaim(sub(), [
    ev({ stance: "supports", tier: "official", quoteStatus: "not_rechecked" }),
    ev({ stance: "supports", tier: "official", quoteStatus: "not_rechecked" }),
  ]);
  assert.equal(r.verdict, "INSUFFICIENT");
  assert.match(r.reason, /could not be re-checked/);
  assert.ok(r.flags.includes("unchecked_quotes"));
});

test("a quotation-less item cannot be 'verified' (schema) and counts at half weight", () => {
  const r = judgeSubclaim(sub(), [ev({ stance: "supports", tier: "official", quote: null, quoteStatus: "not_rechecked" })]);
  assert.equal(r.supportWeight, 1.5);
  assert.equal(r.verdict, "INSUFFICIENT");
});

test("both sides credible → MIXED, medium confidence", () => {
  const r = judgeSubclaim(sub(), [ev({ stance: "supports", tier: "official" }), ev({ stance: "contradicts", tier: "official" })]);
  assert.equal(r.verdict, "MIXED");
  assert.equal(r.confidence, "medium");
});

test("MIXED flags a much newer source that disagrees with older ones", () => {
  const r = judgeSubclaim(sub(), [
    ev({ stance: "supports", tier: "official", date: "2026-09-02" }),
    ev({ stance: "contradicts", tier: "official", date: "2026-11-28" }),
  ]);
  assert.equal(r.verdict, "MIXED");
  assert.ok(r.flags.includes("newer_source_conflicts"));
  assert.match(r.reason, /28 Nov 2026/);
});

test("a tiny opposing source does not turn a clear result into MIXED", () => {
  const r = judgeSubclaim(sub(), [
    ev({ stance: "contradicts", tier: "official" }),
    ev({ stance: "contradicts", tier: "news" }),
    ev({ stance: "supports", tier: "other", quoteStatus: "not_rechecked" }),
  ]);
  assert.equal(r.verdict, "CONTRADICTED");
});

test("high confidence needs a big lead, a tiny opposing share and two independent hosts", () => {
  const two = judgeSubclaim(sub(), [ev({ stance: "supports", tier: "official" }), ev({ stance: "supports", tier: "news" })]);
  assert.equal(two.verdict, "SUPPORTED");
  assert.equal(two.confidence, "high");
  const sameHost = judgeSubclaim(sub(), [
    ev({ stance: "supports", tier: "official", sourceUrl: "https://same.example/a" }),
    ev({ stance: "supports", tier: "official", sourceUrl: "https://same.example/b" }),
  ]);
  assert.equal(sameHost.confidence, "medium");
});

test("sample investigation yields all four verdicts, as designed", () => {
  const raw = demoFindings();
  const { results, overall } = analyze(raw);
  const v = Object.fromEntries(results.map((r) => [r.subclaimId, r.verdict]));
  assert.deepEqual(v, { s1: "SUPPORTED", s2: "CONTRADICTED", s3: "MIXED", s4: "INSUFFICIENT" });
  assert.equal(results.find((r) => r.subclaimId === "s2")!.confidence, "high");
  assert.ok(results.find((r) => r.subclaimId === "s3")!.flags.includes("newer_source_conflicts"));
  assert.equal(overall.verdict, "CONTRADICTED");
  assert.equal(overall.confidence, "high");
  assert.deepEqual(overall.counts, { supported: 1, contradicted: 1, mixed: 1, insufficient: 1 });
});

test("overall: core all supported but a supporting detail contradicted → MIXED", () => {
  const subs = [sub("s1", "core"), sub("s2", "supporting")];
  const evidence = [
    ev({ subclaimId: "s1", stance: "supports", tier: "official" }),
    ev({ subclaimId: "s1", stance: "supports", tier: "news" }),
    ev({ subclaimId: "s2", stance: "contradicts", tier: "official" }),
  ];
  assert.equal(analyze({ subclaims: subs, evidence }).overall.verdict, "MIXED");
});

test("overall: one core contradicted and another supported → MIXED, not CONTRADICTED", () => {
  const subs = [sub("s1"), sub("s2")];
  const evidence = [
    ev({ subclaimId: "s1", stance: "supports", tier: "official" }),
    ev({ subclaimId: "s2", stance: "contradicts", tier: "official" }),
  ];
  assert.equal(analyze({ subclaims: subs, evidence }).overall.verdict, "MIXED");
});

test("overall: nothing settled → INSUFFICIENT with an explicit 'not false' statement", () => {
  const { overall } = analyze({ subclaims: [sub("s1"), sub("s2")], evidence: [] });
  assert.equal(overall.verdict, "INSUFFICIENT");
  assert.match(overall.rationale, /does not mean the claim is false/);
});

test("buildInvestigation: demo evidence is marked sample, schema validates, bad input throws", () => {
  const inv = buildInvestigation(demoFindings(), { mode: "demo", provider: { id: "demo" } });
  assert.equal(inv.mode, "demo");
  assert.ok(inv.evidence.every((e) => e.isSample === true));
  assert.throws(() => buildInvestigation({ ...demoFindings(), subclaims: [] }, { mode: "demo", provider: { id: "demo" } }));
  const bad = demoFindings();
  bad.evidence[0]!.subclaimId = "s9";
  assert.throws(() => buildInvestigation(bad, { mode: "demo", provider: { id: "demo" } }));
});
