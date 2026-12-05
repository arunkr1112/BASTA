import { useQuery } from '@tanstack/react-query';

import type { CollectInput, DuesFilters } from '@/features/fees/repository';
import type { ConcessionType, Expense, FeeHead, FeeStructure, Receipt, StudentConcession } from '@/features/fees/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useFeeHeads() {
  const repo = useRepo('fees');
  return useQuery({ queryKey: qk.fees.heads(), queryFn: () => repo.listHeads() });
}

export function useFeeStructure(classId?: string) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.structure(), classId ?? 'all'], queryFn: () => repo.listStructure(classId) });
}

export function useConcessionTypes() {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.concessions(), 'types'], queryFn: () => repo.listConcessionTypes() });
}

export function useStudentConcessions(filters?: { studentId?: string; status?: StudentConcession['status'] }) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.concessions(), filters ?? {}], queryFn: () => repo.listStudentConcessions(filters) });
}

export function useLedger(studentId?: string) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: qk.fees.ledger(studentId), queryFn: () => repo.ledgerFor(studentId!), enabled: !!studentId });
}

export function useDues(filters?: DuesFilters) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.dues(), filters ?? {}], queryFn: () => repo.dues(filters) });
}

export function useReceipts(filters?: { studentId?: string; date?: string; search?: string; status?: Receipt['status'] }) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.receipts(), filters ?? {}], queryFn: () => repo.listReceipts(filters) });
}

export function useReceipt(id?: string) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: [...qk.fees.receipts(), 'detail', id ?? ''], queryFn: () => repo.getReceipt(id!), enabled: !!id });
}

export function useCollectionSummary(date: string) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: ['fees', 'summary', date], queryFn: () => repo.collectionSummary(date) });
}

export function useMonthlyCollection(months = 9) {
  const repo = useRepo('fees');
  return useQuery({ queryKey: ['fees', 'monthly', months], queryFn: () => repo.monthlyCollection(months) });
}

export function useExpenses() {
  const repo = useRepo('fees');
  return useQuery({ queryKey: qk.fees.expenses(), queryFn: () => repo.listExpenses() });
}

export function useDayCloses() {
  const repo = useRepo('fees');
  return useQuery({ queryKey: ['fees', 'day-closes'], queryFn: () => repo.listDayCloses() });
}

export function useFeesMutations() {
  const repo = useRepo('fees');
  const inv = [qk.fees.all, ['fees'], qk.approvals.all];
  return {
    createHead: useRepoMutation((i: CreateInput<FeeHead>) => repo.createHead(i), { invalidate: inv, success: 'Fee head added' }),
    updateHead: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<FeeHead>> }) => repo.updateHead(id, patch), { invalidate: inv, success: 'Fee head updated' }),
    removeHead: useRepoMutation((id: string) => repo.removeHead(id), { invalidate: inv, success: 'Fee head removed' }),
    upsertStructure: useRepoMutation((i: CreateInput<FeeStructure> & { id?: string }) => repo.upsertStructure(i), { invalidate: inv, silent: true }),
    removeStructure: useRepoMutation((id: string) => repo.removeStructure(id), { invalidate: inv, silent: true }),
    upsertConcessionType: useRepoMutation((i: CreateInput<ConcessionType> & { id?: string }) => repo.upsertConcessionType(i), { invalidate: inv, success: 'Concession type saved' }),
    requestConcession: useRepoMutation((i: { studentId: string; concessionTypeId: string; note?: string }) => repo.requestConcession(i), { invalidate: inv, success: (c) => (c.status === 'Approved' ? 'Concession applied' : 'Sent for approval') }),
    decideConcession: useRepoMutation(({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) => repo.decideConcession(id, status), { invalidate: inv, success: (c) => `Concession ${c.status.toLowerCase()}` }),
    collect: useRepoMutation((i: CollectInput) => repo.collect(i), { invalidate: inv, success: (r) => `Receipt ${r.receiptNo} issued` }),
    cancelReceipt: useRepoMutation(({ id, reason }: { id: string; reason: string }) => repo.cancelReceipt(id, reason), { invalidate: inv, success: 'Receipt cancelled' }),
    requestRefund: useRepoMutation(({ id, reason }: { id: string; reason: string }) => repo.requestRefund(id, reason), { invalidate: inv, success: 'Refund requested' }),
    refund: useRepoMutation((id: string) => repo.refund(id), { invalidate: inv, success: 'Refund processed' }),
    generateMonth: useRepoMutation((month: string) => repo.generateMonth(month), { invalidate: inv, success: (n) => `${n} fee entries generated` }),
    createExpense: useRepoMutation((i: Omit<CreateInput<Expense>, 'recordedBy'>) => repo.createExpense(i), { invalidate: inv, success: 'Expense recorded' }),
    updateExpense: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Expense>> }) => repo.updateExpense(id, patch), { invalidate: inv, success: 'Expense updated' }),
    removeExpense: useRepoMutation((id: string) => repo.removeExpense(id), { invalidate: inv, success: 'Expense removed' }),
    closeDay: useRepoMutation((i: { date: string; countedCash: number; denominations: Record<string, number>; note?: string }) => repo.closeDay(i), { invalidate: inv, success: 'Day closed' }),
  };
}
