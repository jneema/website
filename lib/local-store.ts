import { useSyncExternalStore } from "react";

// Browser storage as a React external store: components re-render when a value
// changes, in this tab (writeLocal) or another one (the "storage" event). If
// localStorage is unavailable (private mode, quota), values live in memory for
// this page instead.

const memory = new Map<string, string | null>();
const listeners = new Set<() => void>();

export function readLocal(key: string): string | null {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key) memory.delete(e.key);
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The stored string for `key`: undefined while server rendering and hydrating
 * (storage isn't readable yet), null when nothing is stored.
 */
export function useLocal(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => readLocal(key),
    () => undefined,
  );
}
