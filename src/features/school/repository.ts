import type { SchoolProfile } from '@/features/school/types';

export interface SchoolRepository {
  get(): Promise<SchoolProfile>;
  update(patch: Partial<Omit<SchoolProfile, 'updatedAt'>>): Promise<SchoolProfile>;
  setSetupDone(step: string, done: boolean): Promise<SchoolProfile>;
  goLive(): Promise<SchoolProfile>;
}
