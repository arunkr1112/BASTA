import { useQuery } from '@tanstack/react-query';

import type { AuditFilters } from '@/features/audit/repository';
import { qk } from '@/lib/query-keys';
import { useRepo } from '@/services/repository-provider';

export function useAuditEvents(filters?: AuditFilters) {
  const repo = useRepo('audit');
  return useQuery({ queryKey: [...qk.audit.list(), filters ?? {}], queryFn: () => repo.list(filters) });
}

export function useAuditModules() {
  const repo = useRepo('audit');
  return useQuery({ queryKey: ['audit', 'modules'], queryFn: () => repo.modules() });
}
