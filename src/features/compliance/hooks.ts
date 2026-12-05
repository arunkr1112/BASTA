import { useQuery } from '@tanstack/react-query';

import type { Certificate, GovReturn, Inspection } from '@/features/compliance/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useCertificates(filters?: { type?: Certificate['type'] }) {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: [...qk.compliance.certificates(), filters ?? {}], queryFn: () => repo.listCertificates(filters) });
}
export function useGovReturns() {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: qk.compliance.returns(), queryFn: () => repo.listReturns() });
}
export function useInspections() {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: ['compliance', 'inspections'], queryFn: () => repo.listInspections() });
}
export function useUdiseCompleteness() {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: ['compliance', 'udise'], queryFn: () => repo.udiseCompleteness() });
}
export function useRteSummary() {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: ['compliance', 'rte'], queryFn: () => repo.rteSummary() });
}
export function useComplianceStats() {
  const repo = useRepo('compliance');
  return useQuery({ queryKey: ['compliance', 'stats'], queryFn: () => repo.stats() });
}

export function useComplianceMutations() {
  const repo = useRepo('compliance');
  const inv = [qk.compliance.all, qk.audit.all];
  return {
    upsertCertificate: useRepoMutation((i: CreateInput<Certificate> & { id?: string }) => repo.upsertCertificate(i), { invalidate: inv, success: 'Certificate saved' }),
    removeCertificate: useRepoMutation((id: string) => repo.removeCertificate(id), { invalidate: inv, success: 'Certificate removed' }),
    upsertReturn: useRepoMutation((i: CreateInput<GovReturn> & { id?: string }) => repo.upsertReturn(i), { invalidate: inv, success: 'Return saved' }),
    markSubmitted: useRepoMutation(({ id, reference }: { id: string; reference: string }) => repo.markSubmitted(id, reference), { invalidate: inv, success: 'Marked as submitted' }),
    upsertInspection: useRepoMutation((i: CreateInput<Inspection> & { id?: string }) => repo.upsertInspection(i), { invalidate: inv, success: 'Inspection saved' }),
    exportUdise: useRepoMutation(() => repo.exportUdise(), { invalidate: inv, success: (r) => `${r.fileName} generated with ${r.rows} rows` }),
  };
}
