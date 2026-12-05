import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { createLocalRepositories, type Repositories } from '@/services/repositories';

const RepositoryContext = createContext<Repositories | null>(null);

export function RepositoryProvider({
  children,
  repositories,
}: {
  children: ReactNode;
  /** Override for tests or for the future API implementation. */
  repositories?: Repositories;
}) {
  const value = useMemo(() => repositories ?? createLocalRepositories(), [repositories]);
  return <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>;
}

export function useRepositories(): Repositories {
  const ctx = useContext(RepositoryContext);
  if (!ctx) throw new Error('useRepositories must be used within <RepositoryProvider>');
  return ctx;
}

export function useRepo<K extends keyof Repositories>(name: K): Repositories[K] {
  return useRepositories()[name];
}
