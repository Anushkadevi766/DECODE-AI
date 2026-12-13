import { useEffect, useMemo, useState } from "react";
import { buildInvestigation } from "../domain/investigation.js";
import { VERDICT_LABEL, type Verdict } from "../domain/schema.js";
import { getLiveStatus, type LiveStatus } from "../providers/live.js";
import { demoFindings } from "../providers/demo-data.js";
import { ClaimForm } from "../components/ClaimForm";
import { Icon } from "../components/Icon";
import { VERDICT_STYLE } from "../components/verdict-ui";
import { startRun } from "../lib/runs";

/** The marked-up sample claim. Verdicts come from the same engine and data as the sample report. */
const SPANS: { id: string; text: string; note: string }[] = [
  { id: "s1", text: "Vidya Sahayata Yojana", note: "An official notification and a news report confirm the scheme exists." },
  { id: "s2", text: "every Class 12 student will get ₹50,000 with no conditions", note: "Official guidelines say ₹12,000 a year, with an income ceiling and an attendance rule." },
  { id: "s4", text: "directly into their bank account", note: "Only a forum post says so, and the payment method has not been announced." },
  { id: "s3", text: "Register before 31 December", note: "The circular says 31 December. A later notice moves it to 15 January." },
];

function Exhibit() {
  const inv = useMemo(() => buildInvestigation(demoFindings(), { mode: "demo", provider: { id: "demo" } }), []);
  const verdictOf = (id: string): Verdict => inv.results.find((r) => r.subclaimId === id)?.verdict ?? "INSUFFICIENT";
  const [active, setActive] = useState<string | null>(null);

  const span = (id: string, i: number) => {
    const s = SPANS.find((x) => x.id === id)!;
    const v = VERDICT_STYLE[verdictOf(id)];
    return (
      <span
        key={id}
        className="mark draw-in"
        tabIndex={0}
        style={{ ["--u" as string]: v.hex, ["--d" as string]: `${300 + i * 220}ms`, backgroundColor: active === id ? `${v.hex}26` : undefined }}
        onMouseEnter={() => setActive(id)}
        onMouseLeave={() => setActive(null)}
        onFocus={() => setActive(id)}
        onBlur={() => setActive(null)}
      >
        {s.text}
      </span>
    );
  };

  return (
    <figure className="rounded-xl border border-ink-700 bg-ink-850 p-5 sm:p-7" aria-label="A sample claim marked up with the verdict for each part">
      <figcaption className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-fog-500">
        <span>A forwarded claim, marked up part by part</span>
        <span className="rounded border border-dashed border-v-mixed/70 px-2 py-0.5 text-xs font-semibold text-v-mixed">Sample data</span>
      </figcaption>
      <p className="font-display text-[1.45rem] leading-[2.05] text-fog-50 sm:text-[1.6rem]">
        Under the {span("s1", 0)}, {span("s2", 1)}, paid {span("s4", 2)}. {span("s3", 3)} or you will not get the money.
      </p>
      <ul className="mt-6 divide-y divide-ink-700 border-t border-ink-700">
        {SPANS.map((s) => {
          const verdict = verdictOf(s.id);
          const v = VERDICT_STYLE[verdict];
          return (
            <li
              key={s.id}
              tabIndex={0}
              onMouseEnter={() => setActive(s.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s.id)}
              onBlur={() => setActive(null)}
              className={`flex gap-3 py-3 transition-colors ${active === s.id ? "bg-ink-800/70" : ""}`}
            >
              <Icon name={v.icon} size={20} className={`mt-0.5 shrink-0 ${v.text}`} />
              <div>
                <p className={`text-sm font-semibold ${v.text}`}>{VERDICT_LABEL[verdict]}</p>
                <p className="text-[0.95rem] text-fog-300">{s.note}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn btn-quiet mt-5 w-full sm:w-auto" onClick={() => startRun("", "demo")}>
        <Icon name="play" size={14} />
        Open the full sample report
      </button>
    </figure>
  );
}

const STEPS = [
  { t: "Split the claim", d: "A forward often says several things at once. DECODE AI separates them so each can be checked on its own." },
  { t: "Search for sources", d: "Official documents first, then news and fact-checks. Every link comes from the search itself, never from the AI’s memory." },
  { t: "Check the quotations", d: "DECODE AI opens each cited page and looks for the quoted words. If a page won’t open, the link stays and the quote is marked not re-checked." },
  { t: "Weigh the evidence", d: "Fixed rules weigh source type, quotation checks and dates. The AI proposes evidence; it never decides the verdict." },
];

const LIMITS = [
  "DECODE AI checks statements that sources can confirm or contradict. It cannot judge opinions, predictions or jokes.",
  "It reads what the search returns, so it can miss offline, paywalled or very recent sources.",
  "It does not replace a doctor, a lawyer or an official notice. Open the source links before you act.",
];

export default function Landing() {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    void getLiveStatus(ac.signal).then((s) => {
      if (!ac.signal.aborted) setStatus(s);
    });
    return () => ac.abort();
  }, []);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6 sm:pt-16 lg:pt-20">
        <h1 className="max-w-4xl font-display text-[2.6rem] font-medium leading-[1.04] tracking-[-0.02em] text-fog-300 sm:text-[3.6rem] lg:text-[4.6rem]">
          Don’t just believe a claim.
          <br />
          <span className="text-fog-50">Investigate the evidence.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fog-300">
          Paste a forward, a headline or a rumour, in English, हिन्दी or Hinglish. DECODE AI splits it into parts, looks for sources on each part, and shows what holds, what doesn’t, and what can’t be settled yet.
        </p>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14">
          <ClaimForm liveStatus={status} />
          <Exhibit />
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="how">
        <h2 id="how" className="max-w-2xl font-display text-[2rem] font-medium leading-tight text-fog-50 sm:text-[2.4rem]">
          How DECODE AI reads a claim
        </h2>
        <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="border-t border-ink-600 pt-4">
              <span className="font-display text-4xl text-signal-400" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="mt-2 font-display text-xl font-medium text-fog-50">{s.t}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-fog-300">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="verdicts">
        <h2 id="verdicts" className="max-w-2xl font-display text-[2rem] font-medium leading-tight text-fog-50 sm:text-[2.4rem]">
          Four verdicts, never just true or false
        </h2>
        <p className="mt-3 max-w-2xl text-fog-300">Missing evidence is not proof of falsehood, so DECODE AI keeps “not enough evidence” as an honest answer of its own.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {(["SUPPORTED", "CONTRADICTED", "MIXED", "INSUFFICIENT"] as Verdict[]).map((v) => {
            const s = VERDICT_STYLE[v];
            return (
              <div key={v} className={`rounded-xl border ${s.border} bg-ink-850/60 p-5`}>
                <p className={`stamp flex items-center gap-2.5 text-[1.45rem] ${s.text}`}>
                  <Icon name={s.icon} size={26} />
                  {VERDICT_LABEL[v]}
                </p>
                <p className="mt-2.5 max-w-md text-fog-300">{s.meaning}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="limits">
        <h2 id="limits" className="font-display text-[1.6rem] font-medium text-fog-50">
          What DECODE AI will not do
        </h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {LIMITS.map((l) => (
            <li key={l} className="flex gap-3 border-t border-ink-600 pt-4 text-[0.95rem] leading-relaxed text-fog-300">
              <Icon name="shield" size={18} className="mt-0.5 shrink-0 text-signal-400" />
              {l}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
