import { analyze } from "./verdict.js";
import { InvestigationSchema, RawFindingsSchema, type Investigation, type RawFindings } from "./schema.js";

/** Facts every live investigation carries, whatever the provider says. */
export const STANDARD_LIMITATIONS: string[] = [
  "DECODE AI reads only the pages the search tool returned. It can miss newer, older or offline sources.",
  "Source type (official, news, other) is assigned from the web domain by fixed rules, not by the AI, and is a rough guide.",
  "A verdict reflects the weight of the evidence found, not who made the claim or how widely it has spread. “Insufficient evidence” never means false.",
  "Dates are as shown on the page. A page can be updated without its date changing.",
];

export function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type BuildMeta = {
  mode: "demo" | "live";
  provider: { id: "demo" | "live"; model?: string };
  id?: string;
  createdAt?: string;
};

/** Raw facts in, validated and judged Investigation out. Throws a ZodError on bad input. */
export function buildInvestigation(rawInput: unknown, meta: BuildMeta): Investigation {
  const raw: RawFindings = RawFindingsSchema.parse(rawInput);
  const evidence = raw.evidence.map((e) => (meta.mode === "demo" ? { ...e, isSample: true } : e));
  const { results, overall } = analyze({ subclaims: raw.subclaims, evidence });
  return InvestigationSchema.parse({
    ...raw,
    evidence,
    schemaVersion: 1,
    id: meta.id ?? newId(),
    createdAt: meta.createdAt ?? new Date().toISOString(),
    mode: meta.mode,
    provider: meta.provider,
    results,
    overall,
  });
}
