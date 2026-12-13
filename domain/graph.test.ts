import { test } from "node:test";
import assert from "node:assert/strict";
import { buildGraph } from "./graph.js";
import { buildInvestigation } from "./investigation.js";
import { demoFindings } from "../providers/demo-data.js";

const inv = buildInvestigation(demoFindings(), { mode: "demo", provider: { id: "demo" } });

test("graph has one claim node, one node per subclaim and per evidence item", () => {
  const g = buildGraph(inv);
  assert.equal(g.nodes.filter((n) => n.kind === "claim").length, 1);
  assert.equal(g.nodes.filter((n) => n.kind === "subclaim").length, inv.subclaims.length);
  assert.equal(g.nodes.filter((n) => n.kind === "evidence").length, inv.evidence.length);
  assert.equal(g.edges.length, inv.subclaims.length + inv.evidence.length);
});

test("every edge connects existing nodes, and node ids are unique", () => {
  const g = buildGraph(inv);
  const ids = new Set(g.nodes.map((n) => n.id));
  assert.equal(ids.size, g.nodes.length);
  for (const e of g.edges) assert.ok(ids.has(e.source) && ids.has(e.target), e.id);
});

test("nodes in the same column never overlap, and the layout starts at y = 0", () => {
  const g = buildGraph(inv);
  for (const kind of ["claim", "subclaim", "evidence"] as const) {
    const col = g.nodes.filter((n) => n.kind === kind).sort((a, b) => a.y - b.y);
    for (let i = 1; i < col.length; i++) assert.ok(col[i]!.y >= col[i - 1]!.y + col[i - 1]!.height, `${kind} ${i} overlaps`);
  }
  assert.equal(Math.min(...g.nodes.map((n) => n.y)), 0);
  assert.ok(g.height > 0 && g.width > 0);
});

test("claim and subclaim nodes carry the engine's verdicts; evidence edges carry the stance", () => {
  const g = buildGraph(inv);
  const claim = g.nodes.find((n) => n.kind === "claim")!;
  assert.equal(claim.kind === "claim" && claim.verdict, inv.overall.verdict);
  const s3 = g.nodes.find((n) => n.id === "sub-s3")!;
  assert.equal(s3.kind === "subclaim" && s3.verdict, "MIXED");
  assert.equal(g.edges.find((e) => e.id === "edge-s2-e3")!.stance, "contradicts");
  assert.equal(g.edges.find((e) => e.id === "edge-s1-e1")!.stance, "supports");
  assert.equal(g.edges.find((e) => e.id === "edge-s3-e9")!.stance, "neutral");
});
