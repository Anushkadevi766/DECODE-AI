export type ProviderErrorCode =
  | "LIVE_NOT_CONFIGURED"
  | "LIVE_DISABLED"
  | "RATE_LIMITED"
  | "BUDGET_EXHAUSTED"
  | "UPSTREAM_FAILED"
  | "TIMEOUT"
  | "BAD_RESPONSE"
  | "INVALID_INPUT"
  | "NETWORK"
  | "ABORTED"
  | "DEMO_ONLY";

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  constructor(code: ProviderErrorCode, message: string) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
  }
}

export type ErrorCopy = {
  title: string;
  body: string;
  /** Whether the sample investigation is a sensible way forward from this error. */
  offerDemo: boolean;
  /** Whether trying the same claim again can help. */
  canRetry: boolean;
};

/** Plain-language copy for the UI. Says what happened and what to do; never apologises. */
export function describeError(code: ProviderErrorCode, serverMessage?: string): ErrorCopy {
  switch (code) {
    case "LIVE_NOT_CONFIGURED":
      return {
        title: "Live research is not set up on this deployment",
        body: "No search key is configured on the server, so DECODE AI cannot look anything up. Your claim was not investigated and no result was invented. You can still open the sample investigation to see how a finished report works.",
        offerDemo: true,
        canRetry: false,
      };
    case "LIVE_DISABLED":
      return {
        title: "Live research is switched off",
        body: "The server has a key but live research is turned off, to prevent accidental spending. Your claim was not investigated. The sample investigation still works.",
        offerDemo: true,
        canRetry: false,
      };
    case "RATE_LIMITED":
      return {
        title: "Too many investigations in a short time",
        body: serverMessage || "Wait a few minutes and try again, or open the sample investigation in the meantime.",
        offerDemo: true,
        canRetry: true,
      };
    case "BUDGET_EXHAUSTED":
      return {
        title: "Today’s live research allowance is used up",
        body: "This demo caps live investigations per day to keep costs down. It resets at midnight UTC. The sample investigation is always available.",
        offerDemo: true,
        canRetry: false,
      };
    case "TIMEOUT":
      return {
        title: "The investigation ran out of time",
        body: "The search took longer than the allowed limit and was stopped, so no result is shown. Try a shorter, more specific claim.",
        offerDemo: true,
        canRetry: true,
      };
    case "UPSTREAM_FAILED":
      return {
        title: "The research service did not answer",
        body: serverMessage || "The search provider returned an error. Nothing was invented to fill the gap. Try again in a minute.",
        offerDemo: true,
        canRetry: true,
      };
    case "BAD_RESPONSE":
      return {
        title: "The research result failed validation",
        body: "The service answered, but the answer did not pass DECODE AI’s checks, so it was discarded rather than shown. Try again; rewording the claim can help.",
        offerDemo: true,
        canRetry: true,
      };
    case "NETWORK":
      return {
        title: "Could not reach the research service",
        body: "Check your connection and try again. If this keeps happening, the live API may not be deployed here.",
        offerDemo: true,
        canRetry: true,
      };
    case "INVALID_INPUT":
      return { title: "That claim can’t be investigated yet", body: serverMessage || "Check the length of the claim and try again.", offerDemo: false, canRetry: true };
    case "DEMO_ONLY":
      return {
        title: "The sample only covers its own claim",
        body: "The sample investigation is a stored example about one claim. To check a different claim, live research must be set up.",
        offerDemo: true,
        canRetry: false,
      };
    case "ABORTED":
      return { title: "Investigation cancelled", body: "You stopped this investigation. Nothing was saved.", offerDemo: false, canRetry: true };
  }
}
