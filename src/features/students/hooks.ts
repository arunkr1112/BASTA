import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { CreateStudentInput } from '@/features/students/repository';
import type { DisciplineRecord, EarlyPass, Guardian, Student, StudentDocument, StudentFilters, StudentLeave } from '@/features/students/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useStudents(filters?: StudentFilters) {
  const repo = useRepo('students');
  return useQuery({ queryKey: qk.students.list(filters), queryFn: () => repo.list(filters) });
}

export function useStudent(id?: string) {
  const repo = useRepo('students');
  return useQuery({ queryKey: qk.students.detail(id ?? ''), queryFn: () => repo.get(id!), enabled: !!id });
}

/** id → student lookup for the full active roster. */
export function useStudentsLookup() {
  const { data } = useStudents();
  return useMemo(() => {
    const map = new Map((data ?? []).map((s) => [s.id, s]));
    return {
      ready: !!data,
      all: data ?? [],
      get: (id?: string) => (id ? map.get(id) : undefined),
      name: (id?: string) => (id ? map.get(id)?.name ?? '—' : '—'),
      bySection: (sectionId?: string) => (data ?? []).filter((s) => s.sectionId === sectionId),
    };
  }, [data]);
}

export function useGuardians(filters?: { studentId?: string; search?: string }) {
  const repo = useRepo('students');
  return useQuery({ queryKey: [...qk.students.parents(), filters ?? {}], queryFn: () => repo.listGuardians(filters) });
}

export function useStudentDocuments(filters?: { studentId?: string; status?: StudentDocument['status'] }) {
  const repo = useRepo('students');
  return useQuery({ queryKey: [...qk.students.documents(), filters ?? {}], queryFn: () => repo.listDocuments(filters) });
}

export function useDiscipline(filters?: { studentId?: string }) {
  const repo = useRepo('students');
  return useQuery({ queryKey: [...qk.students.discipline(), filters ?? {}], queryFn: () => repo.listDiscipline(filters) });
}

export function useStudentLeaves(filters?: { studentId?: string; status?: StudentLeave['status'] }) {
  const repo = useRepo('students');
  return useQuery({ queryKey: [...qk.students.leave(), filters ?? {}], queryFn: () => repo.listLeaves(filters) });
}

export function useEarlyPasses(date?: string) {
  const repo = useRepo('students');
  return useQuery({ queryKey: ['students', 'early-passes', date ?? 'all'], queryFn: () => repo.listEarlyPasses(date) });
}

export function useStudentMutations() {
  const repo = useRepo('students');
  const inv = [qk.students.all, qk.attendance.all, qk.fees.all, qk.approvals.all, qk.admissions.all];
  return {
    create: useRepoMutation((i: CreateStudentInput) => repo.create(i), { invalidate: inv, success: (s) => `${s.name} admitted as ${s.admissionNo}` }),
    importMany: useRepoMutation(
      async (inputs: CreateStudentInput[]) => {
        // Created sequentially (not Promise.all) so each admission/roll number is assigned off the latest state.
        const created: Student[] = [];
        for (const i of inputs) created.push(await repo.create(i));
        return created;
      },
      { invalidate: inv, success: (list) => `${list.length} student${list.length === 1 ? '' : 's'} imported` },
    ),
    update: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Student>> }) => repo.update(id, patch), { invalidate: inv, success: 'Student record saved' }),
    markLeft: useRepoMutation(({ id, reason }: { id: string; reason: string }) => repo.markLeft(id, reason), { invalidate: inv, success: 'Student marked as left' }),
    changeSection: useRepoMutation(({ id, sectionId }: { id: string; sectionId: string }) => repo.changeSection(id, sectionId), { invalidate: inv, success: 'Section changed' }),
    promote: useRepoMutation(({ studentIds, toClassId, toSectionId }: { studentIds: string[]; toClassId: string; toSectionId: string }) => repo.promote(studentIds, toClassId, toSectionId), { invalidate: inv, success: (n) => `${n} students promoted` }),
    upsertGuardian: useRepoMutation((i: CreateInput<Guardian> & { id?: string }) => repo.upsertGuardian(i), { invalidate: inv, success: 'Guardian saved' }),
    removeGuardian: useRepoMutation((id: string) => repo.removeGuardian(id), { invalidate: inv, success: 'Guardian removed' }),
    requestDocument: useRepoMutation((i: Pick<StudentDocument, 'studentId' | 'type' | 'requestedBy'>) => repo.requestDocument(i), { invalidate: inv, success: 'Document requested' }),
    updateDocument: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<StudentDocument>> }) => repo.updateDocument(id, patch), { invalidate: inv, success: 'Document updated' }),
    createDiscipline: useRepoMutation((i: CreateInput<DisciplineRecord>) => repo.createDiscipline(i), { invalidate: inv, success: 'Record added' }),
    updateDiscipline: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<DisciplineRecord>> }) => repo.updateDiscipline(id, patch), { invalidate: inv, success: 'Record updated' }),
    requestLeave: useRepoMutation((i: Omit<CreateInput<StudentLeave>, 'status' | 'approvalId'>) => repo.requestLeave(i), { invalidate: inv, success: 'Leave request submitted' }),
    decideLeave: useRepoMutation(({ id, status }: { id: string; status: 'Approved' | 'Rejected' }) => repo.decideLeave(id, status), { invalidate: inv, success: (l) => `Leave ${l.status.toLowerCase()}` }),
    issueEarlyPass: useRepoMutation((i: Omit<CreateInput<EarlyPass>, 'passNo' | 'verifiedAtGate'>) => repo.issueEarlyPass(i), { invalidate: inv, success: (p) => `Gate pass ${p.passNo} issued` }),
    verifyEarlyPass: useRepoMutation((id: string) => repo.verifyEarlyPass(id), { invalidate: inv, success: 'Verified at gate' }),
  };
}
