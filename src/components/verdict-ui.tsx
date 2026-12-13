import { CONFIDENCE_LABEL } from "../domain/format.js";
import { VERDICT_LABEL, type Confidence, type Stance, type Verdict } from "../domain/schema.js";
import { Icon, type IconName } from "./Icon";

/**
 * Class names are written out in full so Tailwind can see them.
 * Every verdict has its own shape (icon) and word as well as a colour.
 */
export const VERDICT_STYLE: Record<
  Verdict,
  { text: string; border: string; softBg: string; solidBg: string; rail: string; hex: string; icon: IconName; meaning: string }
> = {
  SUPPORTED: {
    text: "text-v-supported",
    border: "border-v-supported/45",
    softBg: "bg-v-supported/10",
    solidBg: "bg-v-supported",
    rail: "border-l-v-supported",
    hex: "#46c8a0",
    icon: "verdict-supported",
    meaning: "Credible sources back this up and nothing credible contradicts it.",
  },
  CONTRADICTED: {
    text: "text-v-contradicted",
    border: "border-v-contradicted/45",
    softBg: "bg-v-contradicted/10",
    solidBg: "bg-v-contradicted",
    rail: "border-l-v-contradicted",
    hex: "#f5776a",
    icon: "verdict-contradicted",
    meaning: "Credible sources show this is wrong, and nothing credible backs it up.",
  },
  MIXED: {
    text: "text-v-mixed",
    border: "border-v-mixed/45",
    softBg: "bg-v-mixed/10",
    solidBg: "bg-v-mixed",
    rail: "border-l-v-mixed",
    hex: "#e8b64d",
    icon: "verdict-mixed",
    meaning: "Credible sources disagree. Both sides are shown; DECODE AI does not pick one.",
  },
  INSUFFICIENT: {
    text: "text-v-insufficient",
    border: "border-v-insufficient/45",
    softBg: "bg-v-insufficient/10",
    solidBg: "bg-v-insufficient",
    rail: "border-l-v-insufficient",
    hex: "#98a4c4",
    icon: "verdict-insufficient",
    meaning: "Not enough reliable evidence either way. This never means the claim is false.",
  },
};

export const STANCE_STYLE: Record<Stance, { text: string; border: string; icon: IconName; hex: string }> = {
  supports: { text: "text-v-supported", border: "border-v-supported/40", icon: "check", hex: "#46c8a0" },
  contradicts: { text: "text-v-contradicted", border: "border-v-contradicted/40", icon: "x", hex: "#f5776a" },
  neutral: { text: "text-fog-300", border: "border-ink-600", icon: "info", hex: "#8591b0" },
};

export function VerdictBadge({ verdict, size = "md" }: { verdict: Verdict; size?: "sm" | "md" }) {
  const s = VERDICT_STYLE[verdict];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${s.border} ${s.softBg} ${s.text} font-semibold ${
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"
      }`}
    >
      <Icon name={s.icon} size={size === "sm" ? 14 : 16} />
      {VERDICT_LABEL[verdict]}
    </span>
  );
}

export function ConfidenceMark({ level }: { level: Confidence }) {
  const n = level === "high" ? 3 : level === "medium" ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-2 text-sm text-fog-300" title={CONFIDENCE_LABEL[level]}>
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-3 w-1.5 rounded-[1px] ${i <= n ? "bg-signal-400" : "bg-ink-600"}`} />
        ))}
      </span>
      {CONFIDENCE_LABEL[level]}
    </span>
  );
}

export function ModeBadge({ mode }: { mode: "demo" | "live" }) {
  return mode === "demo" ? (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-v-mixed/70 bg-v-mixed/10 px-2.5 py-1 text-xs font-semibold text-v-mixed">
      <Icon name="doc" size={13} />
      Sample data, not live research
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-signal-500/50 bg-signal-500/10 px-2.5 py-1 text-xs font-semibold text-signal-400">
      <Icon name="search" size={13} />
      Live web research
    </span>
  );
}
