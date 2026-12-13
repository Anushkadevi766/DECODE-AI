import type { Evidence, Investigation, Stance, Verdict } from "./schema.js";

/**
 * Framework-free graph model. EvidenceGraph.tsx maps this onto React Flow, so the
 * layout can be unit-tested without a browser.
 *
 * Layout: three fixed columns, left to right.
 *   claim  →  subclaims  →  evidence (each shows its publisher and domain)
 */
export type GraphNode =
  | { id: string; kind: "claim"; x: number; y: number; width: number; height: number; text: string; verdict: Verdict }
  | { id: string; kind: "subclaim"; x: number; y: number; width: number; height: number; subclaimId: string; text: string; verdict: Verdict; core: boolean }
  | { id: string; kind: "evidence"; x: number; y: number; width: number; height: number; evidence: Evidence };

export type GraphEdge = { id: string; source: string; target: string; stance: Stance | "decompose" };

export const GRAPH = {
  colX: [0, 400, 800] as const,
  claim: { w: 320, h: 170 },
  sub: { w: 320, h: 130 },
  ev: { w: 320, h: 128 },
  gap: 22,
} as const;

export function buildGraph(inv: Pick<Investigation, "claim" | "claimEnglish" | "subclaims" | "evidence" | "results" | "overall">): { nodes: GraphNode[]; edges: GraphEdge[]; width: number; height: number } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const verdictOf = new Map(inv.results.map((r) => [r.subclaimId, r.verdict] as const));

  // Evidence column first: stack the items of each subclaim, with a larger gap between groups.
  let y = 0;
  const subCenters: number[] = [];
  for (const s of inv.subclaims) {
    const group = inv.evidence.filter((e) => e.subclaimId === s.id);
    const groupTop = y;
    for (const e of group) {
      nodes.push({ id: `ev-${e.id}`, kind: "evidence", x: GRAPH.colX[2], y, width: GRAPH.ev.w, height: GRAPH.ev.h, evidence: e });
      edges.push({ id: `edge-${s.id}-${e.id}`, source: `sub-${s.id}`, target: `ev-${e.id}`, stance: e.stance });
      y += GRAPH.ev.h + GRAPH.gap;
    }
    const groupBottom = group.length ? y - GRAPH.gap : groupTop + GRAPH.sub.h;
    const center = (groupTop + groupBottom) / 2;
    subCenters.push(center);
    y = Math.max(y, groupTop + GRAPH.sub.h + GRAPH.gap) + 28;
  }

  inv.subclaims.forEach((s, i) => {
    nodes.push({
      id: `sub-${s.id}`,
      kind: "subclaim",
      x: GRAPH.colX[1],
      y: subCenters[i]! - GRAPH.sub.h / 2,
      width: GRAPH.sub.w,
      height: GRAPH.sub.h,
      subclaimId: s.id,
      text: s.text,
      verdict: verdictOf.get(s.id) ?? "INSUFFICIENT",
      core: s.centrality === "core",
    });
    edges.push({ id: `edge-claim-${s.id}`, source: "claim", target: `sub-${s.id}`, stance: "decompose" });
  });

  const mid = subCenters.length ? (Math.min(...subCenters) + Math.max(...subCenters)) / 2 : 0;
  nodes.push({
    id: "claim",
    kind: "claim",
    x: GRAPH.colX[0],
    y: mid - GRAPH.claim.h / 2,
    width: GRAPH.claim.w,
    height: GRAPH.claim.h,
    text: inv.claimEnglish ?? inv.claim,
    verdict: inv.overall.verdict,
  });

  const top = Math.min(...nodes.map((n) => n.y));
  const bottom = Math.max(...nodes.map((n) => n.y + n.height));
  // Shift so the graph starts at y = 0.
  for (const n of nodes) n.y -= top;
  return { nodes, edges, width: GRAPH.colX[2] + GRAPH.ev.w, height: bottom - top };
}
