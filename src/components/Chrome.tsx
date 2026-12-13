import { hrefFor, navigate } from "../lib/router";
import { useHistory } from "../lib/history";
import { Icon } from "./Icon";

export function Logomark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#172038" stroke="#32406a" />
      <path d="M16 6 7 26h4l1.6-4h6.8l1.6 4h4L16 6Zm0 8.2 2.4 5.8h-4.8L16 14.2Z" fill="#4d84ff" />
    </svg>
  );
}

export function Header() {
  const history = useHistory();
  return (
    <header className="sticky top-0 z-40 border-b border-ink-700 bg-ink-900/92 backdrop-blur supports-[backdrop-filter]:bg-ink-900/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href={hrefFor({ name: "home" })} className="flex items-center gap-2.5 no-underline" aria-label="DECODE AI, home">
          <Logomark />
          <span className="font-display text-[1.35rem] font-semibold tracking-[0.06em] text-fog-50">DECODE AI</span>
        </a>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <a
            href={hrefFor({ name: "history" })}
            className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-fog-300 no-underline transition-colors hover:bg-ink-800 hover:text-fog-50"
          >
            <Icon name="history" size={17} />
            History
            {history.length > 0 && (
              <span className="rounded-full bg-ink-700 px-2 py-0.5 text-xs text-fog-100" aria-label={`${history.length} saved`}>
                {history.length}
              </span>
            )}
          </a>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-ink-700">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-fog-500 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div className="flex gap-3">
          <Logomark size={24} />
          <div>
            <p className="font-display text-base text-fog-100">DECODE AI, the Detect, Examine, Corroborate, Organize, Determine, Explain</p>
            <p className="mt-1 max-w-md">Built for Rack It Up 2026, theme AI for Everyday India. Don’t just believe a claim. Investigate the evidence.</p>
          </div>
        </div>
        <p className="max-w-md md:justify-self-end">
          DECODE AI shows the evidence it found and how it weighed it. It is not a legal, medical or official ruling. Open the source links before you act on anything.
        </p>
      </div>
    </footer>
  );
}

export function PageShell({ children, width = "max-w-6xl" }: { children: React.ReactNode; width?: string }) {
  return <main className={`mx-auto w-full ${width} px-4 sm:px-6`}>{children}</main>;
}

export function BackLink({ to, children }: { to: Parameters<typeof hrefFor>[0]; children: React.ReactNode }) {
  return (
    <a href={hrefFor(to)} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fog-300 no-underline hover:text-fog-50">
      <Icon name="arrow-left" size={16} />
      {children}
    </a>
  );
}

export { navigate };
