/**
 * Registry of every domain storage key, so "Reset demo data" can clear
 * exactly the keys the app owns without touching unrelated localStorage.
 */
const keys = new Set<string>();
const resetHandlers = new Set<() => void>();

export function registerStoreKey(key: string) {
  keys.add(key);
}

export function registerResetHandler(fn: () => void) {
  resetHandlers.add(fn);
  return () => resetHandlers.delete(fn);
}

export function listStoreKeys(): string[] {
  return [...keys];
}

/** Clears all registered domain keys. Session and UI preferences are kept. */
export function clearAllStores() {
  for (const key of keys) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  resetHandlers.forEach((fn) => fn());
}
