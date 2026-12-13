import { ProviderError, type ProviderErrorCode } from "./errors.js";
import type { InvestigationProvider, StageId } from "./types.js";

const CODES: ProviderErrorCode[] = [
  "LIVE_NOT_CONFIGURED", "LIVE_DISABLED", "RATE_LIMITED", "BUDGET_EXHAUSTED", "UPSTREAM_FAILED",
  "TIMEOUT", "BAD_RESPONSE", "INVALID_INPUT", "NETWORK", "ABORTED", "DEMO_ONLY",
];
const STAGE_IDS: StageId[] = ["read", "decompose", "search", "verify", "weigh", "report"];

function toError(payload: unknown, fallback: ProviderErrorCode = "UPSTREAM_FAILED"): ProviderError {
  const e = (payload as { error?: { code?: string; message?: string } } | null)?.error;
  const code = CODES.find((c) => c === e?.code) ?? fallback;
  return new ProviderError(code, typeof e?.message === "string" ? e.message : "The research service returned an error.");
}

export type LiveStatus = { live: boolean; model?: string; reason?: "not_configured" | "disabled" | "unreachable" };

/** Asks the server whether live research is available. Never exposes the key. */
export async function getLiveStatus(signal?: AbortSignal): Promise<LiveStatus> {
  try {
    const res = await fetch("/api/investigate", { method: "GET", headers: { Accept: "application/json" }, signal });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("application/json")) return { live: false, reason: "unreachable" };
    const j = (await res.json()) as LiveStatus;
    return { live: j.live === true, model: j.model, reason: j.reason };
  } catch {
    return { live: false, reason: "unreachable" };
  }
}

/**
 * Calls the server function, which holds the key and runs the Grok pipeline.
 * The response is newline-delimited JSON: stage events, then one result or error.
 */
export const liveProvider: InvestigationProvider = {
  id: "live",
  label: "Live web research",
  async investigate(req, ctx) {
    let res: Response;
    try {
      res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson, application/json" },
        body: JSON.stringify({ claim: req.claim }),
        signal: ctx.signal,
      });
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") throw new ProviderError("ABORTED", "cancelled");
      throw new ProviderError("NETWORK", "Network request failed.");
    }

    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("ndjson") && !type.includes("json")) {
      // A static host answers /api/* with index.html. Say so instead of failing mysteriously.
      throw new ProviderError("NETWORK", "The research API is not deployed here.");
    }
    if (!res.ok) throw toError(await res.json().catch(() => null));
    if (!res.body) throw new ProviderError("BAD_RESPONSE", "Empty response.");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let result: { findings: unknown; model?: string } | null = null;

    const handle = (line: string) => {
      if (!line.trim()) return;
      let msg: { type?: string; stage?: string; findings?: unknown; model?: string; error?: unknown };
      try {
        msg = JSON.parse(line);
      } catch {
        throw new ProviderError("BAD_RESPONSE", "Unreadable response from the server.");
      }
      if (msg.type === "stage" && STAGE_IDS.includes(msg.stage as StageId)) ctx.onStage(msg.stage as StageId);
      else if (msg.type === "result") result = { findings: msg.findings, model: msg.model };
      else if (msg.type === "error") throw toError(msg);
    };

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          handle(buf.slice(0, nl));
          buf = buf.slice(nl + 1);
        }
      }
      handle(buf);
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      if ((e as { name?: string })?.name === "AbortError") throw new ProviderError("ABORTED", "cancelled");
      throw new ProviderError("NETWORK", "The connection dropped before the result arrived.");
    }
    if (!result) throw new ProviderError("BAD_RESPONSE", "The server finished without a result.");
    return result;
  },
};
