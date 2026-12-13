import { buildInvestigation } from "../domain/investigation.js";
import { InvestigateRequestSchema, type Investigation } from "../domain/schema.js";
import { ProviderError } from "./errors.js";
import type { InvestigationProvider, ProviderContext } from "./types.js";

/**
 * The single path every investigation takes, whichever provider runs it:
 *   validate input → provider → validate output → verdict engine → Investigation.
 * Provider output is never trusted: a result that fails the schema is discarded
 * with BAD_RESPONSE, and nothing is substituted for it.
 */
export async function runInvestigation(provider: InvestigationProvider, claim: string, ctx: ProviderContext): Promise<Investigation> {
  const parsed = InvestigateRequestSchema.safeParse({ claim });
  if (!parsed.success) {
    throw new ProviderError("INVALID_INPUT", parsed.error.issues[0]?.message ?? "Invalid claim.");
  }
  const { findings, model } = await provider.investigate(parsed.data, ctx);
  ctx.onStage("weigh");
  let inv: Investigation;
  try {
    inv = buildInvestigation(findings, { mode: provider.id, provider: { id: provider.id, model } });
  } catch {
    throw new ProviderError("BAD_RESPONSE", "The result did not pass validation.");
  }
  ctx.onStage("report");
  return inv;
}
