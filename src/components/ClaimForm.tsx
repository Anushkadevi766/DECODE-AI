import { useId, useState } from "react";
import { InvestigateRequestSchema, MAX_CLAIM_CHARS } from "../domain/schema.js";
import type { LiveStatus } from "../providers/live.js";
import { getDraft, setDraft, startRun } from "../lib/runs";
import { Icon } from "./Icon";

const EXAMPLES: { label: string; text: string }[] = [
  { label: "Hinglish example", text: "Sarkar har student ko ₹50,000 ka grant de rahi hai, koi condition nahi." },
  { label: "Hindi example", text: "सरकार हर छात्र को ₹50,000 दे रही है, कोई शर्त नहीं।" },
  { label: "English example", text: "Drinking hot water with lemon every morning cures diabetes." },
];

export function ClaimForm({ liveStatus }: { liveStatus: LiveStatus | null }) {
  const id = useId();
  const [text, setText] = useState(getDraft());
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = InvestigateRequestSchema.safeParse({ claim: text });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the claim and try again.");
      return;
    }
    setError(null);
    setDraft(parsed.data.claim);
    startRun(parsed.data.claim, "live");
  }

  const liveOff = liveStatus !== null && !liveStatus.live;

  return (
    <form onSubmit={submit} noValidate aria-describedby={`${id}-help`} className="flex flex-col gap-4">
      <div>
        <label htmlFor={`${id}-claim`} className="mb-2 block font-display text-xl text-fog-50">
          Claim to investigate
        </label>
        <textarea
          id={`${id}-claim`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          rows={5}
          maxLength={MAX_CLAIM_CHARS + 200}
          placeholder="Paste a forwarded message, a headline, or something you heard."
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          lang="hi"
          className="w-full resize-y rounded-lg border border-ink-600 bg-ink-850 px-4 py-3 font-sans text-base leading-relaxed text-fog-50 placeholder:text-fog-500 focus:border-signal-500 focus:outline-none focus:ring-2 focus:ring-signal-500/40"
        />
        <div className="mt-1.5 flex items-start justify-between gap-4 text-sm">
          <p id={`${id}-help`} className="text-fog-500">
            English, हिन्दी and Hinglish all work.
          </p>
          <p className={`shrink-0 tabular-nums ${text.length > MAX_CLAIM_CHARS ? "text-v-contradicted" : "text-fog-500"}`}>
            {text.length} / {MAX_CLAIM_CHARS}
          </p>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 flex items-center gap-2 text-sm text-v-contradicted">
            <Icon name="alert" size={16} />
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Fill in an example">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => {
              setText(ex.text);
              setError(null);
            }}
            className="min-h-9 rounded-full border border-ink-600 px-3.5 text-sm text-fog-300 transition-colors hover:border-fog-500 hover:text-fog-50"
          >
            {ex.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button type="submit" className="btn btn-primary">
          <Icon name="search" size={17} />
          Investigate claim
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => startRun("", "demo")}>
          <Icon name="play" size={15} />
          Open the sample investigation
        </button>
      </div>

      <p className="flex items-start gap-2 text-sm text-fog-500" role="status">
        <Icon name="info" size={16} className="mt-0.5 shrink-0" />
        {liveStatus === null
          ? "Checking whether live research is available…"
          : liveOff
            ? "Live research is not set up on this deployment. Submitting a claim will say so; the sample investigation always works."
            : "Live research is on. Each investigation runs a limited number of web searches."}
      </p>
    </form>
  );
}
