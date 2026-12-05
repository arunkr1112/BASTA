import { z } from 'zod';

/** Fields every persisted entity carries. */
export const baseEntitySchema = z.object({
  id: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type BaseEntity = z.infer<typeof baseEntitySchema>;

export function nowISO(): string {
  return new Date().toISOString();
}

export function stamp<T extends object>(data: T, id: string): T & BaseEntity {
  const t = nowISO();
  return { ...data, id, createdAt: t, updatedAt: t };
}

export function touch<T extends BaseEntity>(
  entity: T,
  patch: Partial<Omit<T, keyof BaseEntity>>,
): T {
  return { ...entity, ...patch, id: entity.id, createdAt: entity.createdAt, updatedAt: nowISO() };
}
