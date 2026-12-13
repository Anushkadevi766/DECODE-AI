import { CONFIDENCE_LABEL, formatDate, STANCE_LABEL } from "../domain/format.js";
import { VERDICT_LABEL, type Investigation } from "../domain/schema.js";

/** Plain-text summary for pasting into a message. Sample reports say so on the first line. */
export function summaryText(inv: Investigation): string {
  const lines: string[] = [];
  if (inv.mode === "demo") lines.push("SAMPLE INVESTIGATION. All sources below are invented for demonstration; this is not live research.", "");
  lines.push(`Claim: ${inv.claimEnglish ?? inv.claim}`);
  lines.push(`Overall: ${VERDICT_LABEL[inv.overall.verdict]} (${CONFIDENCE_LABEL[inv.overall.confidence].toLowerCase()})`);
  lines.push(inv.overall.rationale, "");
  for (const s of inv.subclaims) {
    const r = inv.results.find((x) => x.subclaimId === s.id);
    if (!r) continue;
    lines.push(`${s.text}`);
    lines.push(`  ${VERDICT_LABEL[r.verdict]}: ${r.reason}`);
    for (const e of inv.evidence.filter((x) => x.subclaimId === s.id)) {
      lines.push(`  - ${STANCE_LABEL[e.stance]}: ${e.sourceTitle} (${e.publisher}, ${formatDate(e.date)})${e.isSample ? "" : ` ${e.sourceUrl}`}`);
    }
    lines.push("");
  }
  lines.push("Made with DECODE AI. Verdicts weigh the evidence found; “insufficient evidence” never means false.");
  return lines.join("\n");
}
