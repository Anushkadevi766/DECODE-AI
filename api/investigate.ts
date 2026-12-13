import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Server-side entry point for live research. It runs only on the server (a Vercel function,
 * or the Vite dev server), so XAI_API_KEY is never sent to the browser.
 *
 * Deliberately self-contained (no imports from src/) so the function builds on its own.
 *
 * STATUS: the Grok research pipeline is NOT wired yet. proof/probe.mjs has not been run against
 * the real API, so the response and citation shapes are unconfirmed. Until then this handler
 * answers honestly and never fabricates a result:
 *   no key               -> 503 LIVE_NOT_CONFIGURED
 *   key, not enabled     -> 503 LIVE_DISABLED
 *   key and enabled      -> 501 UPSTREAM_FAILED ("not wired yet")
 * It never calls xAI, so it cannot spend money.
 */

const MIN_CLAIM = 12;
const MAX_CLAIM = 600;

type Json = Record<string, unknown>;

function send(res: ServerResponse, status: number, body: Json): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function liveStatus(): { live: boolean; reason?: "not_configured" | "disabled"; model?: string } {
  if (!process.env.XAI_API_KEY?.trim()) return { live: false, reason: "not_configured" };
  if (process.env.AURA_ENABLE_LIVE !== "true") return { live: false, reason: "disabled" };
  return { live: true, model: process.env.XAI_MODEL || "grok-4.5" };
}

async function readBody(req: IncomingMessage, limit = 8192): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    const b = c as Buffer;
    size += b.length;
    if (size > limit) throw new Error("body too large");
    chunks.push(b);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method === "GET") return send(res, 200, liveStatus());
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: { code: "INVALID_INPUT", message: "Use POST with a JSON body." } });
  }

  let claim = "";
  try {
    const body = JSON.parse((await readBody(req)) || "{}") as { claim?: unknown };
    claim = typeof body.claim === "string" ? body.claim.replace(/\s+/g, " ").trim() : "";
  } catch {
    return send(res, 400, { error: { code: "INVALID_INPUT", message: "The request body must be small, valid JSON." } });
  }
  if (claim.length < MIN_CLAIM) return send(res, 400, { error: { code: "INVALID_INPUT", message: `Enter at least ${MIN_CLAIM} characters.` } });
  if (claim.length > MAX_CLAIM) return send(res, 400, { error: { code: "INVALID_INPUT", message: `Keep the claim under ${MAX_CLAIM} characters.` } });

  const s = liveStatus();
  if (!s.live) {
    return send(res, 503, {
      error: {
        code: s.reason === "disabled" ? "LIVE_DISABLED" : "LIVE_NOT_CONFIGURED",
        message: s.reason === "disabled" ? "Live research is switched off on the server." : "No search key is configured on the server.",
      },
    });
  }
  return send(res, 501, {
    error: { code: "UPSTREAM_FAILED", message: "Live research is enabled but the Grok pipeline is not wired yet. Nothing was searched and no result was invented." },
  });
}
