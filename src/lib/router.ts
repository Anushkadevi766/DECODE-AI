import { useSyncExternalStore } from "react";

/** Hash routing: works on any static host with no rewrite rules, and survives a refresh. */
export type Route =
  | { name: "home" }
  | { name: "history" }
  | { name: "run" }
  | { name: "report"; id: string };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").split("?")[0] ?? "";
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "history") return { name: "history" };
  if (parts[0] === "run") return { name: "run" };
  if (parts[0] === "report" && parts[1]) return { name: "report", id: decodeURIComponent(parts[1]) };
  return { name: "home" };
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "history":
      return "#/history";
    case "run":
      return "#/run";
    case "report":
      return `#/report/${encodeURIComponent(route.id)}`;
  }
}

export function navigate(route: Route, opts: { replace?: boolean } = {}): void {
  const href = hrefFor(route);
  if (opts.replace) {
    const url = new URL(window.location.href);
    url.hash = href;
    window.location.replace(url.toString());
  } else {
    window.location.hash = href;
  }
  window.scrollTo({ top: 0 });
}

function subscribe(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

let lastHash = "";
let lastRoute: Route = { name: "home" };
function getSnapshot(): Route {
  const h = window.location.hash;
  if (h !== lastHash) {
    lastHash = h;
    lastRoute = parseHash(h);
  }
  return lastRoute;
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, getSnapshot, () => ({ name: "home" }) as Route);
}
