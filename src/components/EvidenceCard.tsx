import { formatDate, quoteLabel, STANCE_LABEL, TIER_LABEL } from "../domain/format.js";
import { hostOf } from "../domain/citations.js";
import type { Evidence } from "../domain/schema.js";
import { Icon } from "./Icon";
import { STANCE_STYLE } from "./verdict-ui";

export function EvidenceCard({ evidence: e, selected = false }: { evidence: Evidence; selected?: boolean }) {
  const st = STANCE_STYLE[e.stance];
  const host = hostOf(e.sourceUrl);
  const unchecked = e.quote !== null && e.quoteStatus === "not_rechecked";
  return (
    <article
      id={`evidence-${e.id}`}
      className={`rounded-lg border bg-ink-850 border-l-[3px] p-4 sm:p-5 ${selected ? "border-signal-500" : "border-ink-700"}`}
      style={{ borderLeftColor: st.hex }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
        <span className={`inline-flex items-center gap-1.5 font-semibold ${st.text}`}>
          <Icon name={st.icon} size={15} />
          {STANCE_LABEL[e.stance]}
        </span>
        <span className="text-fog-500">{TIER_LABEL[e.tier]}</span>
        <span className="inline-flex items-center gap-1.5 text-fog-500">
          <Icon name="clock" size={14} />
          {formatDate(e.date)}
        </span>
        {e.isSample && (
          <span className="rounded border border-dashed border-v-mixed/70 px-1.5 py-0.5 text-xs font-semibold text-v-mixed">Sample source</span>
        )}
      </div>

      <h4 className="mt-2.5 font-display text-[1.15rem] font-medium leading-snug text-fog-50">
        {e.isSample ? (
          e.sourceTitle
        ) : (
          <a
            href={e.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline items-baseline gap-1.5 text-fog-50 underline decoration-ink-600 decoration-1 underline-offset-4 hover:decoration-signal-400"
          >
            {e.sourceTitle}
            <Icon name="external" size={14} className="ml-1.5 inline align-[-1px] text-signal-400" />
          </a>
        )}
      </h4>
      <p className="mt-1 text-sm text-fog-300">
        {e.publisher}
        {host && <span className="text-fog-500"> on {host}</span>}
      </p>

      {e.quote ? (
        <figure className="mt-3.5">
          <blockquote className="border-l border-ink-600 pl-4 font-display text-[1.02rem] leading-relaxed text-fog-100">
            “{e.quote}”
          </blockquote>
          <figcaption
            className={`mt-2 inline-flex items-center gap-1.5 text-xs font-medium ${unchecked ? "text-v-mixed" : "text-fog-500"}`}
          >
            <Icon name={unchecked ? "alert" : "check"} size={13} />
            {quoteLabel(e)}
          </figcaption>
          {unchecked && (
            <p className="mt-1 max-w-prose text-xs text-fog-500">
              DECODE AI could not open this page to confirm the wording. The link is the one the search returned. The evidence counts at half weight.
            </p>
          )}
        </figure>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-v-mixed">
          <Icon name="alert" size={13} />
          No quotation available. The link is kept, and the item counts at half weight.
        </p>
      )}

      <p className="mt-3 break-all text-xs text-fog-500">
        {e.isSample ? (
          <>Sample address, does not exist: {e.sourceUrl}</>
        ) : (
          <>
            <Icon name="link" size={12} className="mr-1 inline align-[-1px]" />
            {e.sourceUrl}
          </>
        )}
      </p>
    </article>
  );
}
