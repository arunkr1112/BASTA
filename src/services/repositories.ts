import type { AccessRepository } from '@/features/access/repository';
import { LocalAccessRepository } from '@/services/local/local-access-repository';

/**
 * The full set of data-access interfaces the UI depends on.
 * Swap `createLocalRepositories` for an API-backed factory when the
 * Spring Boot backend is available; pages and hooks stay unchanged.
 */
export interface Repositories {
  access: AccessRepository;
}

export function createLocalRepositories(): Repositories {
  return {
    access: new LocalAccessRepository(),
  };
}
