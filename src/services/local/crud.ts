import { newId } from '@/lib/id';
import { NotFoundError } from '@/services/errors';
import { stamp, touch, type BaseEntity } from '@/services/storage/base-schema';
import type { LocalStore } from '@/services/storage/local-store';

export type CreateInput<T extends BaseEntity> = Omit<T, keyof BaseEntity>;

/**
 * Helpers for stores whose state is an object holding several entity arrays
 * (e.g. `{ students: [], guardians: [] }`). `key` names the array to touch.
 */
export function addToCollection<S extends object, T extends BaseEntity>(
  store: LocalStore<S>,
  key: keyof S,
  input: CreateInput<T>,
  idPrefix: string,
): T {
  const entity = stamp(input, newId(idPrefix)) as T;
  store.update((s) => ({ ...s, [key]: [...(s[key] as unknown as T[]), entity] }));
  return entity;
}

export function patchInCollection<S extends object, T extends BaseEntity>(
  store: LocalStore<S>,
  key: keyof S,
  id: string,
  patch: Partial<CreateInput<T>>,
  entityName: string,
): T {
  const state = store.read();
  const arr = state[key] as unknown as T[];
  const idx = arr.findIndex((x) => x.id === id);
  if (idx < 0) throw new NotFoundError(entityName, id);
  const updated = touch(arr[idx]!, patch as Partial<Omit<T, keyof BaseEntity>>);
  const next = [...arr];
  next[idx] = updated;
  store.write({ ...state, [key]: next });
  return updated;
}

export function removeFromCollection<S extends object>(store: LocalStore<S>, key: keyof S, id: string) {
  store.update((s) => ({ ...s, [key]: (s[key] as unknown as BaseEntity[]).filter((x) => x.id !== id) }));
}

/**
 * Generic CRUD over a localStorage-backed array. Feature repositories compose
 * this and add domain-specific queries on top.
 */
export interface CrudRepository<T extends BaseEntity> {
  list(): Promise<T[]>;
  get(id: string): Promise<T>;
  create(input: CreateInput<T>): Promise<T>;
  createMany(inputs: CreateInput<T>[]): Promise<T[]>;
  update(id: string, patch: Partial<CreateInput<T>>): Promise<T>;
  remove(id: string): Promise<void>;
}

export function createLocalCrud<T extends BaseEntity>(
  store: LocalStore<T[]>,
  entityName: string,
  idPrefix: string,
): CrudRepository<T> & { store: LocalStore<T[]>; find(pred: (t: T) => boolean): T[] } {
  return {
    store,
    find: (pred) => store.read().filter(pred),
    async list() {
      return store.read();
    },
    async get(id) {
      const item = store.read().find((x) => x.id === id);
      if (!item) throw new NotFoundError(entityName, id);
      return item;
    },
    async create(input) {
      const entity = stamp(input, newId(idPrefix)) as T;
      store.update((items) => [...items, entity]);
      return entity;
    },
    async createMany(inputs) {
      const entities = inputs.map((i) => stamp(i, newId(idPrefix)) as T);
      store.update((items) => [...items, ...entities]);
      return entities;
    },
    async update(id, patch) {
      const items = store.read();
      const idx = items.findIndex((x) => x.id === id);
      if (idx < 0) throw new NotFoundError(entityName, id);
      const updated = touch(items[idx]!, patch as Partial<Omit<T, keyof BaseEntity>>);
      const next = [...items];
      next[idx] = updated;
      store.write(next);
      return updated;
    },
    async remove(id) {
      const items = store.read();
      if (!items.some((x) => x.id === id)) throw new NotFoundError(entityName, id);
      store.write(items.filter((x) => x.id !== id));
    },
  };
}
