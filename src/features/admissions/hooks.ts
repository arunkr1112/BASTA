import { useQuery } from '@tanstack/react-query';

import type { EnquiryFilters } from '@/features/admissions/repository';
import type { Enquiry, EnquiryStage, SeatMatrixRow } from '@/features/admissions/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useEnquiries(filters?: EnquiryFilters) {
  const repo = useRepo('admissions');
  return useQuery({ queryKey: [...qk.admissions.list(), filters ?? {}], queryFn: () => repo.list(filters) });
}

export function useEnquiry(id?: string) {
  const repo = useRepo('admissions');
  return useQuery({ queryKey: ['admissions', 'detail', id ?? ''], queryFn: () => repo.get(id!), enabled: !!id });
}

export function useSeatMatrix() {
  const repo = useRepo('admissions');
  return useQuery({ queryKey: ['admissions', 'seats'], queryFn: () => repo.seatMatrix() });
}

export function useAdmissionsMutations() {
  const repo = useRepo('admissions');
  const inv = [qk.admissions.all, qk.students.all, qk.approvals.all];
  return {
    create: useRepoMutation((i: Omit<CreateInput<Enquiry>, 'enquiryNo' | 'history' | 'stage'> & { stage?: EnquiryStage }) => repo.create(i), { invalidate: inv, success: (e) => `Enquiry ${e.enquiryNo} created` }),
    update: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Enquiry>> }) => repo.update(id, patch), { invalidate: inv, success: 'Enquiry updated' }),
    moveStage: useRepoMutation(({ id, stage, note }: { id: string; stage: EnquiryStage; note?: string }) => repo.moveStage(id, stage, note), { invalidate: inv, success: (e) => `Moved to ${e.stage}` }),
    convert: useRepoMutation(({ id, sectionId }: { id: string; sectionId: string }) => repo.convertToStudent(id, sectionId), { invalidate: inv, success: 'Student record created' }),
    updateSeatMatrix: useRepoMutation((rows: SeatMatrixRow[]) => repo.updateSeatMatrix(rows), { invalidate: inv, success: 'Seat matrix saved' }),
  };
}
