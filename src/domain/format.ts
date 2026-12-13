import type { Confidence, Evidence, Flag, Language, Stance, Tier } from "./schema.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-28" → "28 Nov 2026", "2026-11" → "Nov 2026", "2026" → "2026", null → "Undated". */
export function formatDate(d: string | null | undefined): string {
  if (!d) return "Undated";
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(d);
  if (!m) return "Undated";
  const [, y, mo, da] = m;
  const month = mo ? MONTHS[Number(mo) - 1] : undefined;
  if (!month) return y!;
  return da ? `${Number(da)} ${month} ${y}` : `${month} ${y}`;
}

/** Orderable timestamp for partial dates (missing parts count as the first of the period). */
export function dateToTime(d: string | null | undefined): number | null {
  if (!d) return null;
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(d);
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2] ?? "1") - 1, Number(m[3] ?? "1"));
  return Number.isNaN(t) ? null : t;
}

export function formatDateTime(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(t));
}

export function relativeTime(iso: string, now = Date.now()): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export const TIER_LABEL: Record<Tier, string> = {
  official: "Official source",
  news: "News or fact-check",
  other: "Other source",
};

export const STANCE_LABEL: Record<Stance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  neutral: "Neutral",
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
};

export const LANGUAGE_LABEL: Record<Language, string> = {
  en: "English",
  hi: "Hindi",
  hinglish: "Hinglish",
  other: "Other language",
};

export const FLAG_LABEL: Record<Flag, string> = {
  newer_source_conflicts: "The newest source disagrees with older ones. Older sources may have been superseded.",
  unchecked_quotes: "At least one quotation could not be re-checked against its page.",
  undated_sources: "At least one source shows no date.",
};

export function quoteLabel(e: Pick<Evidence, "quote" | "quoteStatus" | "isSample">): string {
  if (e.quote === null) return "No quotation available";
  if (e.quoteStatus === "not_rechecked") return "Quotation not re-checked";
  return e.isSample ? "Quotation matches the sample page" : "Quotation found in the page";
}
