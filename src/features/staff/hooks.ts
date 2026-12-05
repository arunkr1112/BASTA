import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { StaffFilters } from '@/features/staff/repository';
import type { Applicant, Appraisal, Staff, StaffAttendance, StaffLeave, Vacancy } from '@/features/staff/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useStaff(filters?: StaffFilters) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: [...qk.staff.list(), filters ?? {}], queryFn: () => repo.list(filters) });
}

export function useStaffMember(id?: string) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: qk.staff.detail(id ?? ''), queryFn: () => repo.get(id!), enabled: !!id });
}

/** id → name lookup across all staff. */
export function useStaffLookup() {
  const { data } = useStaff();
  return useMemo(() => {
    const map = new Map((data ?? []).map((s) => [s.id, s]));
    return {
      ready: !!data,
      all: data ?? [],
      teachers: (data ?? []).filter((s) => s.isTeaching && s.status === 'Active'),
      name: (id?: string) => (id ? map.get(id)?.name ?? '—' : '—'),
      get: (id?: string) => (id ? map.get(id) : undefined),
    };
  }, [data]);
}

export function useStaffAttendance(date: string) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: qk.attendance.staff(date), queryFn: () => repo.attendanceForDate(date) });
}

export function useStaffAttendanceHistory(staffId?: string) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: [...qk.attendance.staff('history'), staffId ?? ''], queryFn: () => repo.attendanceForStaff(staffId!), enabled: !!staffId });
}

export function useStaffLeaves(filters?: { staffId?: string; status?: StaffLeave['status'] }) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: [...qk.staff.leave(), filters ?? {}], queryFn: () => repo.listLeaves(filters) });
}

export function useSubstitutions(date: string) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: qk.staff.substitutions(date), queryFn: () => repo.substitutionsForDate(date) });
}

export function usePayrollRuns() {
  const repo = useRepo('staff');
  return useQuery({ queryKey: qk.staff.payroll('all'), queryFn: () => repo.listPayrollRuns() });
}

export function useVacancies() {
  const repo = useRepo('staff');
  return useQuery({ queryKey: ['staff', 'vacancies'], queryFn: () => repo.listVacancies() });
}

export function useApplicants(vacancyId?: string) {
  const repo = useRepo('staff');
  return useQuery({ queryKey: ['staff', 'applicants', vacancyId ?? 'all'], queryFn: () => repo.listApplicants(vacancyId) });
}

export function useAppraisals() {
  const repo = useRepo('staff');
  return useQuery({ queryKey: ['staff', 'appraisals'], queryFn: () => repo.listAppraisals() });
}

export function useStaffMutations() {
  const repo = useRepo('staff');
  const inv = [qk.staff.all, qk.attendance.all, qk.approvals.all];
  return {
    create: useRepoMutation((i: Omit<CreateInput<Staff>, 'empCode'>) => repo.create(i), { invalidate: inv, success: (s) => `${s.name} added to staff` }),
    update: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Staff>> }) => repo.update(id, patch), { invalidate: inv, success: 'Staff record saved' }),
    remove: useRepoMutation((id: string) => repo.remove(id), { invalidate: inv, success: 'Marked as resigned' }),
    markAttendance: useRepoMutation(({ date, entries }: { date: string; entries: { staffId: string; status: StaffAttendance['status']; inTime?: string }[] }) => repo.markAttendance(date, entries), { invalidate: inv, success: 'Staff attendance saved' }),
    requestLeave: useRepoMutation((i: Omit<CreateInput<StaffLeave>, 'status' | 'approvalId'>) => repo.requestLeave(i), { invalidate: inv, success: 'Leave request submitted' }),
    decideLeave: useRepoMutation(({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) => repo.decideLeave(id, status), { invalidate: inv, success: (l) => `Leave ${l.status.toLowerCase()}` }),
    assignSubstitute: useRepoMutation(({ substitutionId, substituteStaffId }: { substitutionId: string; substituteStaffId: string }) => repo.assignSubstitute(substitutionId, substituteStaffId), { invalidate: inv, success: 'Substitute assigned and notified' }),
    generatePayroll: useRepoMutation((month: string) => repo.generatePayroll(month), { invalidate: inv, success: 'Payroll draft generated' }),
    processPayroll: useRepoMutation((month: string) => repo.processPayroll(month), { invalidate: inv, success: 'Payroll processed' }),
    markPayrollPaid: useRepoMutation((month: string) => repo.markPayrollPaid(month), { invalidate: inv, success: 'Payroll marked as paid' }),
    createVacancy: useRepoMutation((i: CreateInput<Vacancy>) => repo.createVacancy(i), { invalidate: inv, success: 'Vacancy posted' }),
    updateVacancy: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Vacancy>> }) => repo.updateVacancy(id, patch), { invalidate: inv, success: 'Vacancy updated' }),
    createApplicant: useRepoMutation((i: CreateInput<Applicant>) => repo.createApplicant(i), { invalidate: inv, success: 'Applicant added' }),
    updateApplicant: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Applicant>> }) => repo.updateApplicant(id, patch), { invalidate: inv, success: 'Applicant updated' }),
    updateAppraisal: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Appraisal>> }) => repo.updateAppraisal(id, patch), { invalidate: inv, success: 'Appraisal saved' }),
  };
}
