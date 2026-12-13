import { FLAG_LABEL } from "../domain/format.js";
import type { Evidence, Subclaim, SubclaimResult } from "../domain/schema.js";
import { EvidenceCard } from "./EvidenceCard";
import { Icon } from "./Icon";
import { ConfidenceMark, VERDICT_STYLE, VerdictBadge } from "./verdict-ui";

function Column({ title, tone, items, empty }: { title: string; tone: "supports" | "contradicts"; items: Evidence[]; empty: string }) {
  const color = tone === "supports" ? "text-v-supported" : "text-v-contradicted";
  return (
    <div className="min-w-0">
      <h4 className={`mb-3 flex items-center gap-2 font-semibold ${color}`}>
        <Icon name={tone === "supports" ? "check" : "x"} size={16} />
        {title}
        <span className="rounded-full bg-ink-700 px-2 py-0.5 text-xs font-medium text-fog-100">{items.length}</span>
      </h4>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-ink-600 p-4 text-sm text-fog-500">{empty}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((e) => (
            <EvidenceCard key={e.id} evidence={e} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Weighted balance bar plus the two columns of evidence. */
export function Comparison({ result, evidence }: { result: SubclaimResult; evidence: Evidence[] }) {
  const sup = evidence.filter((e) => e.stance === "supports");
  const con = evidence.filter((e) => e.stance === "contradicts");
  const neu = evidence.filter((e) => e.stance === "neutral");
  const total = result.supportWeight + result.contradictWeight;
  const pS = total ? (result.supportWeight / total) * 100 : 0;
  const pC = total ? (result.contradictWeight / total) * 100 : 0;
  return (
    <div className="mt-6">
      <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium text-v-supported">Support weight {result.supportWeight}</span>
        <span className="font-medium text-v-contradicted">Contradiction weight {result.contradictWeight}</span>
      </div>
      <div
        role="img"
        aria-label={`Support weight ${result.supportWeight}, contradiction weight ${result.contradictWeight}`}
        className="flex h-2.5 overflow-hidden rounded-full bg-ink-700"
      >
        {total > 0 && (
          <>
            <span className="h-full bg-v-supported" style={{ width: `${pS}%` }} />
            <span className="h-full bg-v-contradicted" style={{ width: `${pC}%` }} />
          </>
        )}
      </div>
      {total === 0 && <p className="mt-1.5 text-sm text-fog-500">No evidence with weight on either side.</p>}

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <Column title="Supports" tone="supports" items={sup} empty="No supporting source found." />
        <Column title="Contradicts" tone="contradicts" items={con} empty="No contradicting source found." />
      </div>

      {neu.length > 0 && (
        <div className="mt-6">
          <h4 className="mb-3 flex items-center gap-2 font-semibold text-fog-300">
            <Icon name="info" size={16} />
            Context from neutral sources
            <span className="rounded-full bg-ink-700 px-2 py-0.5 text-xs font-medium text-fog-100">{neu.length}</span>
          </h4>
          <div className="grid gap-3 md:grid-cols-2">
            {neu.map((e) => (
              <EvidenceCard key={e.id} evidence={e} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SubclaimBlock({ subclaim, result, evidence }: { subclaim: Subclaim; result: SubclaimResult; evidence: Evidence[] }) {
  const v = VERDICT_STYLE[result.verdict];
  return (
    <section id={`part-${subclaim.id}`} className={`rounded-xl border border-ink-700 border-l-4 bg-ink-850/60 p-5 sm:p-7 ${v.rail}`} aria-labelledby={`part-${subclaim.id}-h`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <VerdictBadge verdict={result.verdict} />
        <ConfidenceMark level={result.confidence} />
        <span className="text-sm text-fog-500">{subclaim.centrality === "core" ? "Central to the claim" : "Supporting detail"}</span>
      </div>
      <h3 id={`part-${subclaim.id}-h`} className="mt-4 max-w-3xl font-display text-[1.55rem] font-medium leading-snug text-fog-50">
        {subclaim.text}
      </h3>
      <p className="mt-3 max-w-3xl text-[0.98rem] leading-relaxed text-fog-300">{result.reason}</p>
      {result.flags.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {result.flags.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-v-mixed">
              <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
              {FLAG_LABEL[f]}
            </li>
          ))}
        </ul>
      )}
      {subclaim.evidenceNeeded && <p className="mt-3 text-sm text-fog-500">What would settle it: {subclaim.evidenceNeeded}</p>}
      <Comparison result={result} evidence={evidence} />
    </section>
  );
}
