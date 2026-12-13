import { hostOf } from "./citations.js";
import { dateToTime, formatDate } from "./format.js";
import type { Confidence, Evidence, Flag, Overall, RawFindings, Subclaim, SubclaimResult, Verdict } from "./schema.js";

/**
 * The verdict is computed here, in plain code, from evidence DECODE AI has already
 * grounded. A provider (demo or Grok) supplies facts; it never supplies a verdict.
 *
 * Weight of one evidence item = tier weight × quotation factor. Neutral items weigh 0.
 */
export const TIER_WEIGHT = { official: 3, news: 2, other: 1 } as const;
export const QUOTE_FACTOR = { verified: 1, not_rechecked: 0.5 } as const;

export const RULES = {
  /** The leading side needs at least this much weight to decide anything. One verified official source (3) or news + other (3) is enough; one news report (2) is not. */
  decisive: 2.5,
  /** The weaker side must reach this weight … */
  minorityFloor: 1.5,
  /** … and this share of the leading side to turn the verdict into MIXED. */
  mixedRatio: 0.4,
  /** Lead needed for "high" confidence, together with a tiny opposing share and two independent hosts. */
  strongLead: 5,
  strongMaxRatio: 0.15,
  /** A newer source this many days after the other side's newest source triggers the "may be superseded" flag. */
  staleGapDays: 30,
} as const;

export function evidenceWeight(e: Pick<Evidence, "stance" | "tier" | "quoteStatus">): number {
  if (e.stance === "neutral") return 0;
  return TIER_WEIGHT[e.tier] * QUOTE_FACTOR[e.quoteStatus];
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function describe(list: Evidence[]): string {
  const t = { official: 0, news: 0, other: 0 };
  for (const e of list) t[e.tier]++;
  const parts: string[] = [];
  if (t.official) parts.push(plural(t.official, "official source", "official sources"));
  if (t.news) parts.push(plural(t.news, "news or fact-check report", "news or fact-check reports"));
  if (t.other) parts.push(plural(t.other, "other source", "other sources"));
  if (parts.length === 0) return "no sources";
  if (parts.length === 1) return parts[0]!;
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Third-person verb agreement for a group of sources: "supports" for one, "support" for several. */
const agree = (list: unknown[], singular: string, many: string) => (list.length === 1 ? singular : many);

function newest(list: Evidence[]): { date: string; time: number } | null {
  let best: { date: string; time: number } | null = null;
  for (const e of list) {
    const t = dateToTime(e.date);
    if (e.date && t !== null && (!best || t > best.time)) best = { date: e.date, time: t };
  }
  return best;
}

export function judgeSubclaim(sub: Subclaim, allEvidence: Evidence[]): SubclaimResult {
  const ev = allEvidence.filter((e) => e.subclaimId === sub.id);
  const sup = ev.filter((e) => e.stance === "supports");
  const con = ev.filter((e) => e.stance === "contradicts");
  const S = round1(sum(sup.map(evidenceWeight)));
  const C = round1(sum(con.map(evidenceWeight)));
  const lead = Math.max(S, C);
  const other = Math.min(S, C);
  const leadList = S >= C ? sup : con;
  const otherList = S >= C ? con : sup;
  const hasVerifiedLead = leadList.some((e) => e.quoteStatus === "verified");
  const decided = [...sup, ...con];
  const leadHosts = new Set(leadList.map((e) => hostOf(e.sourceUrl)).filter(Boolean));

  const flags: Flag[] = [];
  if (decided.some((e) => e.quoteStatus === "not_rechecked")) flags.push("unchecked_quotes");
  if (decided.some((e) => e.date === null)) flags.push("undated_sources");

  let verdict: Verdict;
  let confidence: Confidence;
  let reason: string;

  if (lead < RULES.decisive) {
    verdict = "INSUFFICIENT";
    confidence = "low";
    if (decided.length === 0) {
      reason =
        ev.length === 0
          ? "No source that clearly supports or contradicts this was found. That does not mean the statement is false."
          : "The sources found are neutral. None clearly supports or contradicts this statement.";
    } else {
      const side = S >= C ? "supports" : "contradicts";
      reason = `Only ${describe(decided)} ${agree(decided, "bears", "bear")} on this, and the weight is too small to decide it. The strongest signal ${side} it. That does not mean the statement is false.`;
    }
  } else if (other >= RULES.minorityFloor && other / lead >= RULES.mixedRatio) {
    verdict = "MIXED";
    confidence = "medium";
    reason = `Credible sources disagree: ${describe(sup)} ${agree(sup, "supports", "support")} it, while ${describe(con)} ${agree(con, "contradicts", "contradict")} it.`;
    const ns = newest(sup);
    const nc = newest(con);
    const newer = ns && nc ? (ns.time >= nc.time ? { side: "supports", t: ns, other: nc } : { side: "contradicts", t: nc, other: ns }) : null;
    if (newer && (newer.t.time - newer.other.time) / 86_400_000 >= RULES.staleGapDays) {
      flags.push("newer_source_conflicts");
      reason += ` The most recent source (${formatDate(newer.t.date)}) ${newer.side} it, so older sources may have been superseded.`;
    }
  } else if (!hasVerifiedLead) {
    verdict = "INSUFFICIENT";
    confidence = "low";
    reason = `The leading evidence (${describe(leadList)}) rests on quotations that could not be re-checked against their pages, so it cannot decide this alone.`;
  } else {
    verdict = S > C ? "SUPPORTED" : "CONTRADICTED";
    const verb = S > C ? "Supported" : "Contradicted";
    reason = `${verb} by ${describe(leadList)}.`;
    if (other > 0) {
      reason += ` ${cap(describe(otherList))} ${agree(otherList, "points", "point")} the other way but ${agree(otherList, "carries", "carry")} too little weight to change the result.`;
    } else {
      reason += ` No source on the other side was found.`;
    }
    if (lead >= RULES.strongLead && other / lead < RULES.strongMaxRatio && leadHosts.size >= 2) confidence = "high";
    else confidence = lead >= 3.5 ? "medium" : "low";
  }

  const nw = newest(decided);
  return {
    subclaimId: sub.id,
    verdict,
    confidence,
    supportWeight: S,
    contradictWeight: C,
    reason,
    flags,
    newestDate: nw?.date ?? null,
  };
}

const CONF_RANK: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };
const minConfidence = (xs: Confidence[]): Confidence => xs.reduce((a, b) => (CONF_RANK[b] < CONF_RANK[a] ? b : a), "high" as Confidence);

export function judgeOverall(subclaims: Subclaim[], results: SubclaimResult[]): Overall {
  const byId = new Map(results.map((r) => [r.subclaimId, r]));
  const counts = {
    supported: results.filter((r) => r.verdict === "SUPPORTED").length,
    contradicted: results.filter((r) => r.verdict === "CONTRADICTED").length,
    mixed: results.filter((r) => r.verdict === "MIXED").length,
    insufficient: results.filter((r) => r.verdict === "INSUFFICIENT").length,
  };
  const core = subclaims.filter((s) => s.centrality === "core");
  const coreRes = core.map((s) => byId.get(s.id)).filter((r): r is SubclaimResult => Boolean(r));
  const supporting = subclaims.filter((s) => s.centrality === "supporting").map((s) => byId.get(s.id)).filter((r): r is SubclaimResult => Boolean(r));

  const anyCon = coreRes.some((r) => r.verdict === "CONTRADICTED");
  const anySup = coreRes.some((r) => r.verdict === "SUPPORTED");
  const anyMixed = coreRes.some((r) => r.verdict === "MIXED");
  const allSup = coreRes.length > 0 && coreRes.every((r) => r.verdict === "SUPPORTED");

  let verdict: Verdict;
  let confidence: Confidence;
  let lead: string;

  const textOf = (r: SubclaimResult) => subclaims.find((s) => s.id === r.subclaimId)?.text ?? r.subclaimId;

  if (allSup) {
    if (supporting.some((r) => r.verdict === "CONTRADICTED")) {
      verdict = "MIXED";
      confidence = "medium";
      lead = "The central parts of the claim are supported, but a supporting detail is contradicted.";
    } else {
      verdict = "SUPPORTED";
      confidence = minConfidence(coreRes.map((r) => r.confidence));
      lead = "Every central part of the claim is supported by the evidence found.";
    }
  } else if (anyCon) {
    const deciding = coreRes.filter((r) => r.verdict === "CONTRADICTED");
    if (anySup) {
      verdict = "MIXED";
      confidence = "medium";
      lead = "Some central parts of the claim hold and others do not.";
    } else {
      verdict = "CONTRADICTED";
      confidence = minConfidence(deciding.map((r) => r.confidence));
      lead = `The central claim does not hold: “${textOf(deciding[0]!).replace(/[.!?]+$/, "")}” is contradicted by the evidence found.`;
    }
  } else if (anyMixed) {
    verdict = "MIXED";
    confidence = "medium";
    lead = "Credible sources disagree on a central part of the claim.";
  } else {
    verdict = "INSUFFICIENT";
    confidence = "low";
    lead = "The central parts of the claim could not be settled with the evidence found. This does not mean the claim is false.";
  }

  const n = results.length;
  const tally = [
    counts.supported && `${counts.supported} supported`,
    counts.contradicted && `${counts.contradicted} contradicted`,
    counts.mixed && `${counts.mixed} mixed`,
    counts.insufficient && `${counts.insufficient} without enough evidence`,
  ].filter(Boolean).join(", ");

  return {
    verdict,
    confidence,
    rationale: `${lead} Of ${plural(n, "part", "parts")} checked: ${tally}.`,
    counts,
  };
}

export function analyze(raw: Pick<RawFindings, "subclaims" | "evidence">): { results: SubclaimResult[]; overall: Overall } {
  const results = raw.subclaims.map((s) => judgeSubclaim(s, raw.evidence));
  return { results, overall: judgeOverall(raw.subclaims, results) };
}
