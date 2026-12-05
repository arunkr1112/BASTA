import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createLocalStore } from '@/services/storage/local-store';
import { clearAllStores, listStoreKeys } from '@/services/storage/registry';

const schema = z.object({ items: z.array(z.string()), count: z.number() });

describe('createLocalStore', () => {
  it('seeds when nothing is stored and writes to a versioned key', () => {
    const store = createLocalStore({ name: 'test-a', version: 2, schema, seed: () => ({ items: ['x'], count: 1 }) });
    expect(store.key).toBe('vidyalaya.test-a.v2');
    expect(store.read()).toEqual({ items: ['x'], count: 1 });
    expect(window.localStorage.getItem('vidyalaya.test-a.v2')).toContain('"count":1');
    expect(listStoreKeys()).toContain('vidyalaya.test-a.v2');
  });

  it('persists updates and reads them back after the cache is cleared', () => {
    const store = createLocalStore({ name: 'test-b', version: 1, schema, seed: () => ({ items: [], count: 0 }) });
    store.update((s) => ({ ...s, items: [...s.items, 'y'], count: s.count + 1 }));
    clearAllStores(); // clears caches AND storage keys in the registry
    window.localStorage.setItem('vidyalaya.test-b.v1', JSON.stringify({ items: ['y'], count: 1 }));
    expect(store.read()).toEqual({ items: ['y'], count: 1 });
  });

  it('replaces invalid stored data with seed data', () => {
    window.localStorage.setItem('vidyalaya.test-c.v1', JSON.stringify({ items: 'not-an-array' }));
    const store = createLocalStore({ name: 'test-c', version: 1, schema, seed: () => ({ items: ['seed'], count: 9 }) });
    expect(store.read()).toEqual({ items: ['seed'], count: 9 });
  });

  it('reset restores seed data', () => {
    const store = createLocalStore({ name: 'test-d', version: 1, schema, seed: () => ({ items: [], count: 0 }) });
    store.update((s) => ({ ...s, count: 5 }));
    expect(store.reset().count).toBe(0);
    expect(store.read().count).toBe(0);
  });
});
