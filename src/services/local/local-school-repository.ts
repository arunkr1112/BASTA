import type { SchoolRepository } from '@/features/school/repository';
import { schoolProfileSchema, type SchoolProfile } from '@/features/school/types';
import { getSeed } from '@/mocks/seed';
import { logAudit } from '@/services/local/local-audit-repository';
import { nowISO } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const schoolStore = createLocalStore<SchoolProfile>({
  name: 'school',
  version: 1,
  schema: schoolProfileSchema,
  seed: () => getSeed().school,
});

export class LocalSchoolRepository implements SchoolRepository {
  async get() {
    return schoolStore.read();
  }

  async update(patch: Partial<Omit<SchoolProfile, 'updatedAt'>>) {
    const next = schoolStore.update((s) => ({ ...s, ...patch, updatedAt: nowISO() }));
    logAudit('Settings', 'School profile updated', Object.keys(patch).join(', '));
    return next;
  }

  async setSetupDone(step: string, done: boolean) {
    return schoolStore.update((s) => ({ ...s, setupDone: { ...s.setupDone, [step]: done }, updatedAt: nowISO() }));
  }

  async goLive() {
    const next = schoolStore.update((s) => ({ ...s, live: true, setupDone: { ...s.setupDone, 'go-live': true }, updatedAt: nowISO() }));
    logAudit('Settings', 'School went live', 'Go-live switch turned on', true);
    return next;
  }
}
