import type { ZodType } from 'zod';

import { registerResetHandler, registerStoreKey } from '@/services/storage/registry';

export interface LocalStore<T> {
  /** Fully-qualified storage key including version, e.g. vidyalaya.students.v1 */
  key: string;
  read(): T;
  write(data: T): void;
  update(fn: (prev: T) => T): T;
  /** Replace stored data with fresh seed data. */
  reset(): T;
}

interface CreateLocalStoreOptions<T> {
  name: string;
  version: number;
  schema: ZodType<T>;
  seed: () => T;
}

const PREFIX = 'vidyalaya';

/**
 * Versioned, validated localStorage store.
 * - Each logical collection gets its own key (no single giant blob).
 * - Data is validated with Zod on read; invalid/missing data is replaced by seed data.
 * - Bumping `version` migrates by discarding the old key (acceptable for demo data).
 *
 * This is the ONLY place that touches window.localStorage for domain data.
 */
export function createLocalStore<T>({
  name,
  version,
  schema,
  seed,
}: CreateLocalStoreOptions<T>): LocalStore<T> {
  const key = `${PREFIX}.${name}.v${version}`;
  registerStoreKey(key);

  let cache: T | undefined;
  registerResetHandler(() => {
    cache = undefined;
  });

  const persist = (data: T) => {
    cache = data;
    try {
      window.localStorage.setItem(key, JSON.stringify(data));
    } catch (err) {
      if (import.meta.env.DEV) console.warn(`[local-store] write failed for ${key}`, err);
    }
  };

  const read = (): T => {
    if (cache !== undefined) return cache;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      raw = null;
    }
    if (raw !== null) {
      try {
        const parsed = schema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          cache = parsed.data;
          return parsed.data;
        }
        if (import.meta.env.DEV) console.warn(`[local-store] invalid data in ${key}, reseeding`, parsed.error);
      } catch {
        // fall through to reseed
      }
    }
    const fresh = seed();
    persist(fresh);
    return fresh;
  };

  return {
    key,
    read,
    write: persist,
    update(fn) {
      const next = fn(read());
      persist(next);
      return next;
    },
    reset() {
      const fresh = seed();
      persist(fresh);
      return fresh;
    },
  };
}
