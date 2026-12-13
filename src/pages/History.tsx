import { useState } from "react";
import { formatDateTime } from "../domain/format.js";
import { BackLink, PageShell } from "../components/Chrome";
import { Icon } from "../components/Icon";
import { VerdictBadge, ModeBadge } from "../components/verdict-ui";
import { clearHistory, deleteInvestigation, useHistory } from "../lib/history";
import { hrefFor } from "../lib/router";
import { startRun } from "../lib/runs";

export default function History() {
  const items = useHistory();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <PageShell width="max-w-4xl">
      <div className="pb-4 pt-8">
        <BackLink to={{ name: "home" }}>New investigation</BackLink>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.2rem] font-medium leading-tight text-fog-50 sm:text-[2.8rem]">History</h1>
          <p className="mt-1 text-fog-500">Saved in this browser only. Nothing is uploaded or stored on a server.</p>
        </div>
        {items.length > 0 &&
          (confirmClear ? (
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-danger" onClick={() => { clearHistory(); setConfirmClear(false); }}>
                Delete all {items.length}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmClear(false)}>
                Keep them
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-quiet" onClick={() => setConfirmClear(true)}>
              <Icon name="trash" size={15} />
              Clear history
            </button>
          ))}
      </div>

      {items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-600 p-8 sm:p-10">
          <p className="font-display text-2xl text-fog-50">No investigations yet</p>
          <p className="mt-2 max-w-md text-fog-300">Finished investigations appear here so you can reopen them. Start with the sample to see what a report looks like.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={() => startRun("", "demo")}>
              <Icon name="play" size={15} />
              Open the sample investigation
            </button>
            <a href={hrefFor({ name: "home" })} className="btn btn-quiet">
              Investigate a claim
            </a>
          </div>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {items.map((inv) => (
            <li key={inv.id} className="flex flex-col gap-3 rounded-xl border border-ink-700 bg-ink-850/60 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
              <a href={hrefFor({ name: "report", id: inv.id })} className="min-w-0 flex-1 no-underline">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <VerdictBadge verdict={inv.overall.verdict} size="sm" />
                  <ModeBadge mode={inv.mode} />
                </div>
                <p className="line-clamp-2 font-display text-lg leading-snug text-fog-50">{inv.claimEnglish ?? inv.claim}</p>
                <p className="mt-1 text-sm text-fog-500">
                  {formatDateTime(inv.createdAt)}, {inv.subclaims.length} parts, {inv.evidence.length} sources
                </p>
              </a>
              <div className="flex gap-2">
                <a href={hrefFor({ name: "report", id: inv.id })} className="btn btn-quiet">
                  Open report
                </a>
                <button type="button" className="btn btn-quiet" aria-label="Delete this investigation" onClick={() => deleteInvestigation(inv.id)}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
