import { z } from "zod";

/** Limits shared by the browser, the API handler and the tests. */
export const MIN_CLAIM_CHARS = 12;
export const MAX_CLAIM_CHARS = 600;
export const MAX_SUBCLAIMS = 4;
export const MAX_EVIDENCE_PER_SUBCLAIM = 5;

export const VerdictSchema = z.enum(["SUPPORTED", "CONTRADICTED", "MIXED", "INSUFFICIENT"]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const StanceSchema = z.enum(["supports", "contradicts", "neutral"]);
export type Stance = z.infer<typeof StanceSchema>;

/** Assigned by DECODE AI from the domain, never by the model. */
export const TierSchema = z.enum(["official", "news", "other"]);
export type Tier = z.infer<typeof TierSchema>;

/**
 * verified      – the quotation was found in the page text DECODE AI fetched itself.
 * not_rechecked – the page could not be fetched or checked. The citation link is
 *                 real (it came from the search tool) but the quotation is
 *                 exactly as the search tool returned it and must be labelled so.
 */
export const QuoteStatusSchema = z.enum(["verified", "not_rechecked"]);
export type QuoteStatus = z.infer<typeof QuoteStatusSchema>;

export const LanguageSchema = z.enum(["en", "hi", "hinglish", "other"]);
export type Language = z.infer<typeof LanguageSchema>;

export const CentralitySchema = z.enum(["core", "supporting"]);
export type Centrality = z.infer<typeof CentralitySchema>;

export const FlagSchema = z.enum(["newer_source_conflicts", "unchecked_quotes", "undated_sources"]);
export type Flag = z.infer<typeof FlagSchema>;

/** YYYY, YYYY-MM or YYYY-MM-DD. */
export const PartialDateSchema = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "date must be YYYY, YYYY-MM or YYYY-MM-DD");

export const SubclaimSchema = z.object({
  id: z.string().regex(/^s\d{1,2}$/),
  text: z.string().min(3).max(300),
  centrality: CentralitySchema,
  evidenceNeeded: z.string().max(300).nullable(),
});
export type Subclaim = z.infer<typeof SubclaimSchema>;

export const EvidenceSchema = z
  .object({
    id: z.string().regex(/^e\d{1,3}$/),
    subclaimId: z.string().regex(/^s\d{1,2}$/),
    sourceTitle: z.string().min(1).max(300),
    sourceUrl: z.string().url().max(2048),
    publisher: z.string().min(1).max(120),
    tier: TierSchema,
    stance: StanceSchema,
    date: PartialDateSchema.nullable(),
    quote: z.string().min(1).max(600).nullable(),
    quoteStatus: QuoteStatusSchema,
    /** True for invented demonstration sources. The UI never links these. */
    isSample: z.boolean().optional(),
  })
  .superRefine((e, ctx) => {
    if (e.quote === null && e.quoteStatus === "verified") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "an evidence item without a quotation cannot be 'verified'", path: ["quoteStatus"] });
    }
  });
export type Evidence = z.infer<typeof EvidenceSchema>;

export const UsageSchema = z.object({
  searches: z.number().int().min(0),
  inputTokens: z.number().nullable(),
  outputTokens: z.number().nullable(),
  estimatedCostUsd: z.number().nullable(),
  durationMs: z.number().min(0),
});
export type Usage = z.infer<typeof UsageSchema>;

export const SubclaimResultSchema = z.object({
  subclaimId: z.string(),
  verdict: VerdictSchema,
  confidence: ConfidenceSchema,
  supportWeight: z.number().min(0),
  contradictWeight: z.number().min(0),
  reason: z.string().min(1).max(800),
  flags: z.array(FlagSchema),
  newestDate: PartialDateSchema.nullable(),
});
export type SubclaimResult = z.infer<typeof SubclaimResultSchema>;

export const OverallSchema = z.object({
  verdict: VerdictSchema,
  confidence: ConfidenceSchema,
  rationale: z.string().min(1).max(1200),
  counts: z.object({
    supported: z.number().int().min(0),
    contradicted: z.number().int().min(0),
    mixed: z.number().int().min(0),
    insufficient: z.number().int().min(0),
  }),
});
export type Overall = z.infer<typeof OverallSchema>;

const findingsShape = {
  claim: z.string().min(MIN_CLAIM_CHARS).max(MAX_CLAIM_CHARS),
  /** English reading of the claim when the input is Hindi, Hinglish or otherwise not English. */
  claimEnglish: z.string().min(1).max(1200).nullable(),
  language: LanguageSchema,
  subclaims: z.array(SubclaimSchema).min(1).max(MAX_SUBCLAIMS),
  evidence: z.array(EvidenceSchema).max(MAX_SUBCLAIMS * MAX_EVIDENCE_PER_SUBCLAIM),
  limitations: z.array(z.string().min(1).max(500)).max(10),
  usage: UsageSchema.nullable(),
};

type FindingsLike = {
  subclaims: { id: string; centrality: Centrality }[];
  evidence: { id: string; subclaimId: string }[];
};

function checkFindings(v: FindingsLike, ctx: z.RefinementCtx): void {
  const subIds = new Set<string>();
  for (const s of v.subclaims) {
    if (subIds.has(s.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate subclaim id ${s.id}`, path: ["subclaims"] });
    subIds.add(s.id);
  }
  if (!v.subclaims.some((s) => s.centrality === "core")) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "at least one subclaim must be 'core'", path: ["subclaims"] });
  }
  const evIds = new Set<string>();
  const perSub = new Map<string, number>();
  for (const e of v.evidence) {
    if (evIds.has(e.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate evidence id ${e.id}`, path: ["evidence"] });
    evIds.add(e.id);
    if (!subIds.has(e.subclaimId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `evidence ${e.id} points at unknown subclaim ${e.subclaimId}`, path: ["evidence"] });
    }
    perSub.set(e.subclaimId, (perSub.get(e.subclaimId) ?? 0) + 1);
  }
  for (const [id, n] of perSub) {
    if (n > MAX_EVIDENCE_PER_SUBCLAIM) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `subclaim ${id} has ${n} evidence items (max ${MAX_EVIDENCE_PER_SUBCLAIM})`, path: ["evidence"] });
    }
  }
}

/** What a provider returns: facts only. Verdicts are computed by DECODE AI, never taken from a provider. */
export const RawFindingsSchema = z.object(findingsShape).superRefine(checkFindings);
export type RawFindings = z.infer<typeof RawFindingsSchema>;

export const ProviderMetaSchema = z.object({
  id: z.enum(["demo", "live"]),
  model: z.string().max(80).optional(),
});

/** The stored, displayable investigation (history entries use this too). */
export const InvestigationSchema = z
  .object({
    ...findingsShape,
    schemaVersion: z.literal(1),
    id: z.string().min(8).max(64),
    createdAt: z.string().min(10).max(40),
    mode: z.enum(["demo", "live"]),
    provider: ProviderMetaSchema,
    results: z.array(SubclaimResultSchema).min(1),
    overall: OverallSchema,
  })
  .superRefine(checkFindings);
export type Investigation = z.infer<typeof InvestigationSchema>;

export const VERDICT_LABEL: Record<Verdict, string> = {
  SUPPORTED: "SUPPORTED",
  CONTRADICTED: "CONTRADICTED",
  MIXED: "MIXED EVIDENCE",
  INSUFFICIENT: "INSUFFICIENT EVIDENCE",
};

/** Request body accepted by /api/investigate. */
export const InvestigateRequestSchema = z.object({
  claim: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(MIN_CLAIM_CHARS, `Enter at least ${MIN_CLAIM_CHARS} characters.`).max(MAX_CLAIM_CHARS, `Keep the claim under ${MAX_CLAIM_CHARS} characters.`)),
});
export type InvestigateRequest = z.infer<typeof InvestigateRequestSchema>;
