# DECODE AI — Detect, Examine, Corroborate, Organize, Determine, Explain

> Don't just believe a claim. Investigate the evidence.

Paste a claim (English, Hindi or Hinglish). DECODE AI splits it into independently checkable parts, shows the
evidence for and against each part, and gives one of four verdicts: **SUPPORTED**, **CONTRADICTED**,
**MIXED EVIDENCE**, **INSUFFICIENT EVIDENCE**. "Insufficient" never means "false".

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 34 offline tests: verdict engine, citation firewall, SSRF guard, graph, sample pipeline
npm run typecheck    # tsc --noEmit
npm run build        # vite build  (build:checked also type-checks first)
```

## Honest status

| Part | Status |
|---|---|
| Landing, claim form, loading stages, report, evidence cards, comparison, React Flow graph, history | Working |
| Sample investigation | Working. Stored data about an **invented** scheme; every source is invented and uses `.example` URLs. Always labelled. |
| Live research (Grok `web_search`) | **Not wired.** `api/investigate.ts` answers honestly (not configured / disabled / not wired) and never calls xAI. |

The verdict is computed by plain code (`src/domain/verdict.ts`) from grounded evidence. A provider supplies facts only.

## Where things live

- `src/domain` schemas (Zod), verdict engine, citation firewall + SSRF guard, graph layout. Framework-free and unit-tested.
- `src/providers` the adapter seam: `demo` (stored sample) and `live` (calls `/api/investigate`). Add a backend by implementing `InvestigationProvider`.
- `api/investigate.ts` server-side function. Keys live only here (`.env.example`; never `VITE_` prefixed).
- `proof/probe.mjs` standalone script to verify the xAI key, model, web search and citation shape before wiring live mode.

## Deploy

```bash
npm i -g vercel
vercel --prod
```
