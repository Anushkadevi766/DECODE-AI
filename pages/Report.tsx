import { lazy, Suspense, useState } from "react";
import { CONFIDENCE_LABEL, formatDateTime, LANGUAGE_LABEL } from "../domain/format.js";
import { VERDICT_LABEL, type Investigation } from "../domain/schema.js";
import { QUOTE_FACTOR, RULES, TIER_WEIGHT } from "../domain/verdict.js";
import { BackLink, PageShell } from "../components/Chrome";
import { Icon } from "../components/Icon";
import { SubclaimBlock } from "../components/SubclaimBlock";
import { ConfidenceMark, ModeBadge, VERDICT_STYLE } from "../components/verdict-ui";
import { deleteInvestigation, getInvestigation } from "../lib/history";
import { hrefFor, navigate } from "../lib/router";
import { startRun } from "../lib/runs";
import { summaryText } from "../lib/summary";

const EvidenceGraph = lazy(() => import("../components/EvidenceGraph"));

const NAV = [
  { id: "summary", label: "Summary" },
  { id: "parts", label: "Parts checked" },
  { id: "graph", label: "Evidence graph" },
  { id: "limits", label: "Limitations" },
  { id: "method", label: "How verdicts work" },
];

function jump(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

function NotFound() {
  return (
    <PageShell width="max-w-3xl">
      <div className="pb-4 pt-8">
        <BackLink to={{ name: "home" }}>Back to the claim form</BackLink>
      </div>
      <div className="rounded-xl border border-dashed border-ink-600 p-8">
        <p className="font-display text-2xl text-fog-50">This report isn’t in this browser</p>
        <p className="mt-2 max-w-md text-fog-300">Reports are saved only in the browser that made them. It may have been deleted, or opened on another device.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={hrefFor({ name: "history" })} className="btn btn-quiet">
            <Icon name="history" size={15} />
            Open history
          </a>
          <button type="button" className="btn btn-primary" onClick={() => startRun("", "demo")}>
            <Icon name="play" size={15} />
            Open the sample investigation
          </button>
        </div>
      </div>
    </PageShell>
  );
}

export default function Report({ id }: { id: string }) {
  const inv: Investigation | undefined = getInvestigation(id);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  if (!inv) return <NotFound />;

  const o = VERDICT_STYLE[inv.overall.verdict];
  const sources = inv.evidence.length;
  const hosts = new Set(inv.evidence.map((e) => new URL(e.sourceUrl).hostname.replace(/^www\./, ""))).size;

  async function copy() {
    try {
      await navigator.clipboard.writeText(summaryText(inv!));
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied("idle"), 2400);
  }

  return (
    <PageShell>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 pt-6">
        <BackLink to={{ name: "home" }}>New investigation</BackLink>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet" onClick={copy}>
            <Icon name={copied === "ok" ? "check" : "copy"} size={15} />
            {copied === "ok" ? "Summary copied" : copied === "fail" ? "Copy blocked by the browser" : "Copy summary"}
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            aria-label="Delete this investigation"
            onClick={() => {
              deleteInvestigation(inv.id);
              navigate({ name: "history" });
            }}
          >
            <Icon name="trash" size={15} />
            Delete
          </button>
        </div>
      </div>

      {inv.mode === "demo" && (
        <div role="note" className="mt-4 flex items-start gap-3 rounded-lg border border-dashed border-v-mixed/70 bg-v-mixed/8 p-4 text-sm text-fog-100">
          <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-v-mixed" />
          <p>
            <strong className="font-semibold text-v-mixed">This is a sample investigation, not live research.</strong> The scheme, the sources, the quotations and the dates are all invented
            for demonstration, and the web addresses do not exist. The verdicts below are computed by the same rules DECODE AI applies to real evidence.
          </p>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-24 flex flex-col border-l border-ink-700">
            {NAV.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => jump(n.id)} className="-ml-px w-full border-l border-transparent py-2 pl-4 text-left text-sm text-fog-300 hover:border-signal-400 hover:text-fog-50">
                  {n.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <section id="summary" aria-labelledby="summary-h">
            <div className="flex flex-wrap items-center gap-3 text-sm text-fog-500">
              <ModeBadge mode={inv.mode} />
              <span>{LANGUAGE_LABEL[inv.language]} input</span>
              <span>{formatDateTime(inv.createdAt)}</span>
            </div>
            <h1 id="summary-h" className="mt-4 max-w-4xl font-display text-[1.9rem] font-medium leading-[1.25] text-fog-50 sm:text-[2.35rem]">
              {inv.claimEnglish ?? inv.claim}
            </h1>
            {inv.claimEnglish && (
              <p className="mt-3 max-w-3xl border-l border-ink-600 pl-4 text-fog-300" lang={inv.language === "hi" ? "hi" : undefined}>
                <span className="text-fog-500">Original wording: </span>
                {inv.claim}
              </p>
            )}

            <div className={`mt-8 rounded-xl border ${o.border} ${o.softBg} p-6 sm:p-8`}>
              <p className="text-sm text-fog-300">Overall verdict on the claim</p>
              <p className={`stamp mt-2 flex items-center gap-3 text-[2.1rem] sm:text-[2.9rem] ${o.text}`}>
                <Icon name={o.icon} size={40} className="shrink-0" />
                {VERDICT_LABEL[inv.overall.verdict]}
              </p>
              <div className="mt-3">
                <ConfidenceMark level={inv.overall.confidence} />
              </div>
              <p className="prose-aura mt-5">{inv.overall.rationale}</p>

              <div className="mt-6" aria-label="Verdict for each part of the claim">
                <div className="flex gap-1.5">
                  {inv.subclaims.map((s) => {
                    const r = inv.results.find((x) => x.subclaimId === s.id)!;
                    const v = VERDICT_STYLE[r.verdict];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => jump(`part-${s.id}`)}
                        title={`${VERDICT_LABEL[r.verdict]}: ${s.text}`}
                        aria-label={`Jump to part: ${s.text}. ${VERDICT_LABEL[r.verdict]}`}
                        className={`flex h-9 flex-1 items-center justify-center rounded-md ${v.solidBg} text-ink-950 transition-transform hover:-translate-y-0.5`}
                      >
                        <Icon name={v.icon} size={18} />
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-sm text-fog-500">One block per part of the claim. Select one to jump to it.</p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-3 gap-4 border-y border-ink-700 py-4 text-sm sm:max-w-lg">
              <div>
                <dt className="text-fog-500">Parts</dt>
                <dd className="font-display text-2xl text-fog-50">{inv.subclaims.length}</dd>
              </div>
              <div>
                <dt className="text-fog-500">Sources</dt>
                <dd className="font-display text-2xl text-fog-50">{sources}</dd>
              </div>
              <div>
                <dt className="text-fog-500">Websites</dt>
                <dd className="font-display text-2xl text-fog-50">{hosts}</dd>
              </div>
            </dl>
          </section>

          <section id="parts" className="mt-16" aria-labelledby="parts-h">
            <h2 id="parts-h" className="font-display text-[1.9rem] font-medium text-fog-50">
              Parts checked
            </h2>
            <p className="mt-2 max-w-2xl text-fog-300">The claim was split into parts that can each be checked on its own. For each part, the evidence is split into what supports it and what contradicts it.</p>
            <div className="mt-8 flex flex-col gap-8">
              {inv.subclaims.map((s) => (
                <SubclaimBlock key={s.id} subclaim={s} result={inv.results.find((r) => r.subclaimId === s.id)!} evidence={inv.evidence.filter((e) => e.subclaimId === s.id)} />
              ))}
            </div>
          </section>

          <section id="graph" className="mt-16" aria-labelledby="graph-h">
            <h2 id="graph-h" className="font-display text-[1.9rem] font-medium text-fog-50">
              Evidence graph
            </h2>
            <p className="mt-2 max-w-2xl text-fog-300">The claim on the left, its parts in the middle, and every source on the right. Line style shows whether a source supports, contradicts or is neutral.</p>
            <div className="mt-6">
              <Suspense
                fallback={
                  <div className="flex h-[480px] items-center justify-center rounded-xl border border-ink-700 text-fog-500 md:h-[620px]" role="status">
                    <span className="spinner mr-3" />
                    Loading the graph
                  </div>
                }
              >
                <EvidenceGraph inv={inv} />
              </Suspense>
            </div>
          </section>

          <section id="limits" className="mt-16" aria-labelledby="limits-h">
            <h2 id="limits-h" className="font-display text-[1.9rem] font-medium text-fog-50">
              Limitations and confidence
            </h2>
            <p className="mt-2 max-w-2xl text-fog-300">
              Overall confidence is <strong className="font-semibold text-fog-50">{CONFIDENCE_LABEL[inv.overall.confidence].toLowerCase()}</strong>. It is the lowest confidence among the parts that decided the verdict.
            </p>
            <ul className="mt-5 flex max-w-3xl flex-col gap-3">
              {inv.limitations.map((l) => (
                <li key={l} className="flex gap-3 border-t border-ink-700 pt-3 text-[0.97rem] leading-relaxed text-fog-300">
                  <Icon name="info" size={17} className="mt-1 shrink-0 text-signal-400" />
                  {l}
                </li>
              ))}
            </ul>
            {inv.usage && (
              <p className="mt-5 text-sm text-fog-500">
                Cost of this run: {inv.usage.searches} web searches, {inv.usage.inputTokens ?? "?"} input and {inv.usage.outputTokens ?? "?"} output tokens
                {inv.usage.estimatedCostUsd !== null ? `, about $${inv.usage.estimatedCostUsd.toFixed(3)}` : ""}, {(inv.usage.durationMs / 1000).toFixed(1)} s.
              </p>
            )}
          </section>

          <section id="method" className="mt-16" aria-labelledby="method-h">
            <h2 id="method-h" className="font-display text-[1.9rem] font-medium text-fog-50">
              How verdicts are decided
            </h2>
            <div className="prose-aura mt-3">
              <p>
                The AI proposes sources and quotations. It never chooses the verdict. Plain code does, from this table, so the same evidence always gives the same answer.
              </p>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <table className="w-full max-w-md text-left text-sm">
                <caption className="mb-2 text-left font-semibold text-fog-100">Weight of one source</caption>
                <tbody className="divide-y divide-ink-700 border-y border-ink-700 text-fog-300">
                  <tr><th scope="row" className="py-2 pr-4 font-normal">Official source</th><td className="py-2 tabular-nums text-fog-50">{TIER_WEIGHT.official}</td></tr>
                  <tr><th scope="row" className="py-2 pr-4 font-normal">News or fact-check</th><td className="py-2 tabular-nums text-fog-50">{TIER_WEIGHT.news}</td></tr>
                  <tr><th scope="row" className="py-2 pr-4 font-normal">Other source</th><td className="py-2 tabular-nums text-fog-50">{TIER_WEIGHT.other}</td></tr>
                  <tr><th scope="row" className="py-2 pr-4 font-normal">Quotation found in the page</th><td className="py-2 tabular-nums text-fog-50">× {QUOTE_FACTOR.verified}</td></tr>
                  <tr><th scope="row" className="py-2 pr-4 font-normal">Quotation not re-checked</th><td className="py-2 tabular-nums text-fog-50">× {QUOTE_FACTOR.not_rechecked}</td></tr>
                  <tr><th scope="row" className="py-2 pr-4 font-normal">Neutral source</th><td className="py-2 tabular-nums text-fog-50">0</td></tr>
                </tbody>
              </table>
              <ul className="flex max-w-xl flex-col gap-3 text-[0.97rem] leading-relaxed text-fog-300">
                <li>A side needs a total weight of at least {RULES.decisive} to decide anything. One official source is enough. One news report is not.</li>
                <li>
                  If the weaker side reaches {RULES.minorityFloor} and at least {Math.round(RULES.mixedRatio * 100)}% of the stronger side, the verdict is mixed evidence.
                </li>
                <li>Evidence whose quotations could not be re-checked can never decide a verdict on its own.</li>
                <li>No evidence, or too little, gives insufficient evidence. It never gives “false”.</li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
