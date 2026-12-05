import type { AuditFilters, AuditRepository } from '@/features/audit/repository';
import { auditStateSchema, type AuditEvent, type AuditState } from '@/features/audit/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { nowISO, stamp } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const auditStore = createLocalStore<AuditState>({
  name: 'audit',
  version: 1,
  schema: auditStateSchema,
  seed: () => getSeed().audit,
});

/** Fire-and-forget audit entry used by other local repositories. */
export function logAudit(module: string, action: string, detail: string, sensitive = false): AuditEvent {
  const actor = currentActor();
  const event = stamp({ at: nowISO(), actor: actor.name, role: actor.role, module, action, detail, sensitive }, newId('aud'));
  auditStore.update((s) => ({ events: [event, ...s.events].slice(0, 2000) }));
  return event;
}

export class LocalAuditRepository implements AuditRepository {
  async list(filters: AuditFilters = {}) {
    const q = filters.search?.toLowerCase().trim();
    return auditStore
      .read()
      .events.filter((e) => !filters.module || e.module === filters.module)
      .filter((e) => !filters.sensitiveOnly || e.sensitive)
      .filter((e) => !filters.from || e.at >= filters.from)
      .filter((e) => !filters.to || e.at <= filters.to + 'T23:59:59')
      .filter((e) => !q || [e.actor, e.module, e.action, e.detail].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.at.localeCompare(a.at));
  }

  async log(input: { module: string; action: string; detail: string; sensitive?: boolean }) {
    return logAudit(input.module, input.action, input.detail, input.sensitive);
  }

  async modules() {
    return [...new Set(auditStore.read().events.map((e) => e.module))].sort();
  }
}
