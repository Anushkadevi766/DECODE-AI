import { ProviderError } from "./errors.js";
import type { InvestigationProvider, StageId } from "./types.js";
import { DEMO_CLAIM, demoFindings } from "./demo-data.js";

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ProviderError("ABORTED", "cancelled"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new ProviderError("ABORTED", "cancelled"));
      },
      { once: true },
    );
  });
}

/**
 * Replays the stored sample. It makes no network calls and refuses any claim other
 * than its own, so it can never stand in for a real investigation of the user's text.
 */
export function createDemoProvider(opts: { stepMs?: number } = {}): InvestigationProvider {
  const stepMs = opts.stepMs ?? 550;
  return {
    id: "demo",
    label: "Sample investigation (stored data)",
    async investigate(req, ctx) {
      if (norm(req.claim) !== norm(DEMO_CLAIM)) {
        throw new ProviderError("DEMO_ONLY", "The sample provider only replays its own claim.");
      }
      const pre: StageId[] = ["read", "decompose", "search", "verify"];
      for (const s of pre) {
        ctx.onStage(s);
        await sleep(stepMs, ctx.signal);
      }
      return { findings: demoFindings() };
    },
  };
}

export const demoProvider = createDemoProvider();
