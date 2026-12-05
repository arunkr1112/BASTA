import { useQuery } from '@tanstack/react-query';

import type { Approval, ApprovalType } from '@/features/approvals/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { useRepo } from '@/services/repository-provider';

export function useApprovals(filters?: { status?: Approval['status']; type?: ApprovalType }) {
  const repo = useRepo('approvals');
  return useQuery({ queryKey: [...qk.approvals.list(), filters ?? {}], queryFn: () => repo.list(filters) });
}

export function usePendingApprovalCount() {
  const repo = useRepo('approvals');
  return useQuery({ queryKey: ['approvals', 'pending-count'], queryFn: () => repo.pendingCount(), staleTime: 10_000 });
}

export function useApprovalMutations() {
  const repo = useRepo('approvals');
  const inv = [qk.approvals.all, ['approvals'], qk.staff.all, qk.students.all, qk.fees.all, qk.admissions.all];
  return {
    create: useRepoMutation((i: { type: ApprovalType; title: string; detail: string; ref?: Approval['ref']; priority?: Approval['priority'] }) => repo.create(i), { invalidate: inv, success: 'Sent for approval' }),
    decide: useRepoMutation(({ id, decision, note }: { id: string; decision: 'Approved' | 'Rejected'; note?: string }) => repo.decide(id, decision, note), { invalidate: inv, success: (a) => `${a.status}: ${a.title}` }),
  };
}
