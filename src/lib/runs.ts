import { useSyncExternalStore } from "react";
import { DEMO_CLAIM } from "../providers/demo-data.js";
import { demoProvider } from "../providers/demo.js";
import { liveProvider } from "../providers/live.js";
import { ProviderError } from "../providers/errors.js";
import { runInvestigation } from "../providers/run.js";
import type { StageId } from "../providers/types.js";
import { saveInvestigation } from "./history.js";
import { navigate } from "./router";

/**
 * One investigation at a time. It is started from a click handler, never from an
 * effect, so React's double-invoked effects cannot trigger a second (paid) request.
 */
export type RunState =
  | { status: "idle" }
  | { status: "running"; claim: string; mode: "demo" | "live"; stage: StageId; reached: StageId[]; startedAt: number }
  | { status: "done"; id: string }
  | { status: "error"; claim: string; mode: "demo" | "live"; error: ProviderError };

let state: RunState = { status: "idle" };
let controller: AbortController | null = null;
const listeners = new Set<() => void>();

function set(next: RunState): void {
  state = next;
  for (const l of listeners) l();
}

export function startRun(claim: string, mode: "demo" | "live"): void {
  if (state.status === "running") return;
  const text = mode === "demo" ? DEMO_CLAIM : claim;
  const provider = mode === "demo" ? demoProvider : liveProvider;
  controller = new AbortController();
  const ctl = controller;
  set({ status: "running", claim: text, mode, stage: "read", reached: ["read"], startedAt: Date.now() });
  navigate({ name: "run" });

  runInvestigation(provider, text, {
    signal: ctl.signal,
    onStage: (stage) => {
      if (state.status !== "running" || ctl.signal.aborted) return;
      set({ ...state, stage, reached: state.reached.includes(stage) ? state.reached : [...state.reached, stage] });
    },
  })
    .then((inv) => {
      if (ctl.signal.aborted) return;
      saveInvestigation(inv);
      // The run page reacts to "done" and moves to the report; navigating here too would race with its redirect.
      set({ status: "done", id: inv.id });
    })
    .catch((e: unknown) => {
      if (ctl.signal.aborted) return;
      const error = e instanceof ProviderError ? e : new ProviderError("UPSTREAM_FAILED", "Unexpected error.");
      set({ status: "error", claim: text, mode, error });
    });
}

export function cancelRun(): void {
  controller?.abort();
  controller = null;
  set({ status: "idle" });
}

export function resetRun(): void {
  if (state.status === "error") set({ status: "idle" });
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useRun(): RunState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Text carried from the form to the "run" page when the user returns to edit it. */
let draft = "";
export const getDraft = () => draft;
export const setDraft = (s: string) => {
  draft = s;
};
