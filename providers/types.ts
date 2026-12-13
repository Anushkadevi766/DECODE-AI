import type { InvestigateRequest } from "../domain/schema.js";

export type StageId = "read" | "decompose" | "search" | "verify" | "weigh" | "report";

export const STAGES: { id: StageId; title: string; detail: string }[] = [
  { id: "read", title: "Reading the claim", detail: "Detecting the language and keeping your original wording." },
  { id: "decompose", title: "Splitting it into parts", detail: "Each part has to be checkable on its own." },
  { id: "search", title: "Searching the web", detail: "Official sources first, then news and fact-checks." },
  { id: "verify", title: "Checking quotations", detail: "Opening each cited page and looking for the quoted words." },
  { id: "weigh", title: "Weighing the evidence", detail: "Source type, quotation checks and dates feed fixed rules." },
  { id: "report", title: "Writing the report", detail: "Building the evidence graph and the summary." },
];

export type ProviderContext = {
  signal?: AbortSignal;
  onStage: (stage: StageId) => void;
};

export type ProviderResult = {
  /** Unvalidated. The runner parses it with RawFindingsSchema and rejects anything that does not fit. */
  findings: unknown;
  model?: string;
};

/**
 * The seam between the app and whatever does the research.
 * Implementations: demo (stored sample), live (calls /api/investigate, which runs Grok server-side).
 * To add another backend, implement this interface and register it in providers/index.ts.
 */
export interface InvestigationProvider {
  readonly id: "demo" | "live";
  readonly label: string;
  investigate(req: InvestigateRequest, ctx: ProviderContext): Promise<ProviderResult>;
}
