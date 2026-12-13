import type { Tier } from "./schema.js";

/** Lower-cases the host, drops fragments, trailing slashes and utm_* parameters. */
export function normalizeUrl(u: string): string {
  try {
    const x = new URL(u);
    for (const k of [...x.searchParams.keys()]) if (k.startsWith("utm_")) x.searchParams.delete(k);
    x.hash = "";
    return (x.origin + x.pathname.replace(/\/+$/, "") + x.search).toLowerCase();
  } catch {
    return String(u).trim().toLowerCase();
  }
}

export function hostOf(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

const PRIVATE_V4: [number, number][] = [
  [0x00000000, 0x00ffffff], // 0.0.0.0/8
  [0x0a000000, 0x0affffff], // 10/8
  [0x64400000, 0x647fffff], // 100.64/10 (CGNAT)
  [0x7f000000, 0x7fffffff], // 127/8
  [0xa9fe0000, 0xa9feffff], // 169.254/16 (link-local, cloud metadata)
  [0xac100000, 0xac1fffff], // 172.16/12
  [0xc0a80000, 0xc0a8ffff], // 192.168/16
  [0xe0000000, 0xffffffff], // multicast + reserved
];

export function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((n) => n > 255)) return null;
  return ((parts[0]! << 24) >>> 0) + (parts[1]! << 16) + (parts[2]! << 8) + parts[3]!;
}

export function isPrivateIPv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return false;
  return PRIVATE_V4.some(([lo, hi]) => n >= lo && n <= hi);
}

export function isPrivateIPv6(ip: string): boolean {
  const s = ip.toLowerCase();
  if (s === "::" || s === "::1") return true;
  if (s.startsWith("fe8") || s.startsWith("fe9") || s.startsWith("fea") || s.startsWith("feb")) return true; // fe80::/10
  if (s.startsWith("fc") || s.startsWith("fd")) return true; // fc00::/7
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s);
  if (mapped) return isPrivateIPv4(mapped[1]!);
  return false;
}

/**
 * Syntactic check applied before the server fetches a cited page.
 * (DNS results are checked separately in server/verify.ts.)
 */
export function checkPublicHttpUrl(raw: string): { ok: true } | { ok: false; reason: string } {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, reason: "not a valid URL" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, reason: "only http(s) links are allowed" };
  if (u.username || u.password) return { ok: false, reason: "links with credentials are not allowed" };
  if (u.port && u.port !== "80" && u.port !== "443") return { ok: false, reason: "non-standard port" };
  const host = u.hostname.toLowerCase();
  if (host.startsWith("[")) return { ok: false, reason: "IPv6 literal hosts are not allowed" };
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".lan")) {
    return { ok: false, reason: "local host name" };
  }
  if (!host.includes(".")) return { ok: false, reason: "host name has no dot" };
  if (ipv4ToInt(host) !== null && isPrivateIPv4(host)) return { ok: false, reason: "private or reserved IP address" };
  return { ok: true };
}

const OFFICIAL_SUFFIXES = [".gov.in", ".nic.in", ".gov", ".mil", ".gov.uk", ".europa.eu"];
const OFFICIAL_HOSTS = new Set(["rbi.org.in", "who.int", "un.org", "data.gov.in", "uidai.gov.in", "isro.gov.in", "worldbank.org", "imf.org"]);
const NEWS_HOSTS = new Set([
  "thehindu.com", "indianexpress.com", "hindustantimes.com", "ndtv.com", "timesofindia.indiatimes.com", "economictimes.indiatimes.com",
  "livemint.com", "business-standard.com", "theprint.in", "scroll.in", "thewire.in", "thequint.com", "newslaundry.com", "deccanherald.com",
  "tribuneindia.com", "telegraphindia.com", "thehindubusinessline.com", "firstpost.com", "news18.com", "indiatoday.in", "aajtak.in",
  "jagran.com", "amarujala.com", "bhaskar.com", "reuters.com", "apnews.com", "bbc.com", "bbc.co.uk", "theguardian.com", "nytimes.com",
  "washingtonpost.com", "aljazeera.com", "pti.in", "ptinews.com", "ani.in", "aninews.in",
  // fact-check organisations are classified with news
  "altnews.in", "boomlive.in", "factly.in", "factchecker.in", "vishvasnews.com", "newschecker.in", "factcheck.org", "snopes.com", "politifact.com",
]);

/** Heuristic by domain only. This is deliberately not decided by the AI. */
export function classifyTier(url: string): Tier {
  const host = hostOf(url);
  if (!host) return "other";
  if (OFFICIAL_HOSTS.has(host) || OFFICIAL_SUFFIXES.some((s) => host.endsWith(s))) return "official";
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (NEWS_HOSTS.has(parts.slice(i).join("."))) return "news";
  }
  return "other";
}

/**
 * Citation firewall: only evidence whose URL appears in the search tool's own
 * citation list survives. Everything else is dropped and never displayed.
 */
export function groundEvidence<T extends { url: string }>(candidates: T[], cited: Iterable<string>): { kept: T[]; dropped: T[] } {
  const allowed = new Set<string>();
  for (const c of cited) allowed.add(normalizeUrl(c));
  const kept: T[] = [];
  const dropped: T[] = [];
  for (const c of candidates) (allowed.has(normalizeUrl(c.url)) ? kept : dropped).push(c);
  return { kept, dropped };
}

/** Collapse typographic variants so a verbatim quote survives HTML entity / quote-style differences. */
export function normalizeForQuote(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”‟″]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/ /g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function quoteAppearsIn(pageText: string, quote: string): boolean {
  const q = normalizeForQuote(quote).replace(/\.{3}|…/g, "").trim();
  if (q.length < 12) return false; // too short to mean anything
  return normalizeForQuote(pageText).includes(q);
}
