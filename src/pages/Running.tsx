import { useEffect, useState } from "react";
import { describeError } from "../providers/errors.js";
import { STAGES } from "../providers/types.js";
import { BackLink, PageShell, navigate } from "../components/Chrome";
import { Icon } from "../components/Icon";
import { ModeBadge } from "../components/verdict-ui";
import { cancelRun, resetRun, setDraft, startRun, useRun } from "../lib/runs";

export default function Running() {
  const run = useRun();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (run.status !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [run.status]);

  useEffect(() => {
    if (run.status === "idle") navigate({ name: "home" }, { replace: true });
    else if (run.status === "done") navigate({ name: "report", id: run.id }, { replace: true });
  }, [run]);

  if (run.status === "idle" || run.status === "done") return null;

  if (run.status === "error") {
    const copy = describeError(run.error.code, run.error.message);
    return (
      <PageShell width="max-w-3xl">
        <div className="pb-4 pt-8">
          <BackLink to={{ name: "home" }}>Back to the claim form</BackLink>
        </div>
        <div role="alert" className="rounded-xl border border-v-contradicted/45 bg-v-contradicted/8 p-6 sm:p-8">
          <p className="flex items-center gap-2.5 font-display text-[1.7rem] font-medium leading-tight text-fog-50">
            <Icon name="alert" size={26} className="shrink-0 text-v-contradicted" />
            {copy.title}
          </p>
          <p className="mt-3 max-w-xl text-fog-300">{copy.body}</p>
          {run.mode === "live" && (
            <blockquote className="mt-5 border-l border-ink-600 pl-4 font-display text-fog-300">“{run.claim}”</blockquote>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            {copy.offerDemo && (
              <button type="button" className="btn btn-primary" onClick={() => { resetRun(); startRun("", "demo"); }}>
                <Icon name="play" size={15} />
                Open the sample investigation
              </button>
            )}
            {copy.canRetry && run.mode === "live" && (
              <button type="button" className="btn btn-quiet" onClick={() => { resetRun(); startRun(run.claim, "live"); }}>
                <Icon name="refresh" size={15} />
                Try again
              </button>
            )}
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                if (run.mode === "live") setDraft(run.claim);
                resetRun();
                navigate({ name: "home" });
              }}
            >
              <Icon name="edit" size={15} />
              Edit the claim
            </button>
          </div>
          <p className="mt-5 text-xs text-fog-500">Error code: {run.error.code}</p>
        </div>
      </PageShell>
    );
  }

  const idx = STAGES.findIndex((s) => s.id === run.stage);
  const elapsed = Math.max(0, Math.round((now - run.startedAt) / 1000));

  return (
    <PageShell width="max-w-3xl">
      <div className="pb-6 pt-8">
        <BackLink to={{ name: "home" }}>Back to the claim form</BackLink>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <ModeBadge mode={run.mode} />
        <span className="text-sm text-fog-500">{elapsed} s</span>
      </div>
      <h1 className="mt-4 font-display text-[2.1rem] font-medium leading-tight text-fog-50 sm:text-[2.6rem]">Investigating this claim</h1>
      <blockquote className="mt-4 max-w-2xl border-l-2 border-signal-500 pl-4 font-display text-lg leading-relaxed text-fog-300">“{run.claim}”</blockquote>

      {run.mode === "demo" ? (
        <p className="mt-5 flex items-start gap-2 text-sm text-v-mixed">
          <Icon name="info" size={16} className="mt-0.5 shrink-0" />
          Replaying a stored sample. No web searches are made and no sources are fetched.
        </p>
      ) : (
        <p className="mt-5 flex items-start gap-2 text-sm text-fog-500">
          <Icon name="info" size={16} className="mt-0.5 shrink-0" />
          Live research can take up to a minute. It stops on its own if it runs over the limit.
        </p>
      )}

      <ol className="mt-8 flex flex-col" aria-live="polite" aria-label="Investigation progress">
        {STAGES.map((s, i) => {
          const done = run.reached.includes(s.id) && i < idx;
          const active = i === idx;
          return (
            <li key={s.id} className={`flex gap-4 border-t border-ink-700 py-4 ${!done && !active ? "opacity-45" : ""}`} aria-current={active ? "step" : undefined}>
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
                {done ? (
                  <Icon name="check" size={20} className="text-v-supported" label="Done" />
                ) : active ? (
                  <span className="spinner" role="status" aria-label="In progress" />
                ) : (
                  <span className="h-3 w-3 rounded-full border border-ink-600" aria-label="Waiting" role="img" />
                )}
              </span>
              <div>
                <p className={`font-display text-xl ${active ? "text-fog-50" : "text-fog-100"}`}>{s.title}</p>
                {(active || done) && <p className="rise mt-0.5 text-sm text-fog-500">{s.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 border-t border-ink-700 pt-6">
        <button type="button" className="btn btn-quiet" onClick={() => { cancelRun(); navigate({ name: "home" }); }}>
          <Icon name="x" size={15} />
          Cancel
        </button>
      </div>
    </PageShell>
  );
}
