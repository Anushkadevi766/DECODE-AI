import { useSyncExternalStore } from "react";
import { InvestigationSchema, type Investigation } from "../domain/schema.js";

/**
 * Investigation history in localStorage (no database, no account).
 * Every read is re-validated with Zod: entries that no longer fit the schema are
 * ignored, never rendered. If storage is blocked (private window, quota), results
 * still work for the current session through the in-memory map.
 */
const KEY = "aura.history.v1";
const MAX_ENTRIES = 25;

const memory = new Map<string, Investigation>();
const listeners = new Set<() => void>();
let snapshot: Investigation[] | null = null;

function emit(): void {
  snapshot = null;
  for (const l of listeners) l();
}

function readStored(): Investigation[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out: Investigation[] = [];
    for (const item of arr) {
      const p = InvestigationSchema.safeParse(item);
      if (p.success) out.push(p.data);
    }
    return out;
  } catch {
    return [];
  }
}

function writeStored(list: Investigation[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage full or blocked: the in-memory copy still serves this session
  }
}

export function listInvestigations(): Investigation[] {
  const stored = readStored();
  const ids = new Set(stored.map((i) => i.id));
  const extra = [...memory.values()].filter((i) => !ids.has(i.id));
  return [...extra, ...stored].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function getInvestigation(id: string): Investigation | undefined {
  return memory.get(id) ?? readStored().find((i) => i.id === id);
}

export function saveInvestigation(inv: Investigation): void {
  memory.set(inv.id, inv);
  const next = [inv, ...readStored().filter((i) => i.id !== inv.id)].slice(0, MAX_ENTRIES);
  writeStored(next);
  emit();
}

export function deleteInvestigation(id: string): void {
  memory.delete(id);
  writeStored(readStored().filter((i) => i.id !== id));
  emit();
}

export function clearHistory(): void {
  memory.clear();
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Investigation[] {
  if (snapshot === null) snapshot = listInvestigations();
  return snapshot;
}

const EMPTY: Investigation[] = [];

export function useHistory(): Investigation[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}
