import { useQuery } from '@tanstack/react-query';

import type { Exam, ExamSchedule, GradeBand, Reevaluation } from '@/features/exams/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useExams() {
  const repo = useRepo('exams');
  return useQuery({ queryKey: qk.exams.list(), queryFn: () => repo.listExams() });
}

export function useExam(id?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: ['exams', 'detail', id ?? ''], queryFn: () => repo.getExam(id!), enabled: !!id });
}

export function useExamSchedule(examId?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: ['exams', 'schedule', examId ?? ''], queryFn: () => repo.listSchedule(examId!), enabled: !!examId });
}

export function useGrades() {
  const repo = useRepo('exams');
  return useQuery({ queryKey: qk.exams.grades(), queryFn: () => repo.grades() });
}

export function useMarks(examId?: string, sectionId?: string, subjectId?: string) {
  const repo = useRepo('exams');
  return useQuery({
    queryKey: [...qk.exams.marks(examId ?? '', sectionId), subjectId ?? 'all'],
    queryFn: () => repo.marks(examId!, sectionId!, subjectId),
    enabled: !!examId && !!sectionId,
  });
}

export function useEntryStatus(examId?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: ['exams', 'entry-status', examId ?? ''], queryFn: () => repo.entryStatus(examId!), enabled: !!examId });
}

export function useResults(examId?: string, sectionId?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: [...qk.exams.results(), examId ?? '', sectionId ?? 'all'], queryFn: () => repo.results(examId!, sectionId), enabled: !!examId });
}

export function useStudentResults(studentId?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: qk.exams.results(studentId), queryFn: () => repo.studentResults(studentId!), enabled: !!studentId });
}

export function useSubjectAverages(examId?: string) {
  const repo = useRepo('exams');
  return useQuery({ queryKey: ['exams', 'subject-averages', examId ?? ''], queryFn: () => repo.subjectAverages(examId!), enabled: !!examId });
}

export function useReevaluations() {
  const repo = useRepo('exams');
  return useQuery({ queryKey: ['exams', 'reevaluations'], queryFn: () => repo.listReevaluations() });
}

export function useExamsMutations() {
  const repo = useRepo('exams');
  const inv = [qk.exams.all, ['exams']];
  return {
    createExam: useRepoMutation((i: CreateInput<Exam>) => repo.createExam(i), { invalidate: inv, success: 'Exam created' }),
    updateExam: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Exam>> }) => repo.updateExam(id, patch), { invalidate: inv, success: 'Exam updated' }),
    removeExam: useRepoMutation((id: string) => repo.removeExam(id), { invalidate: inv, success: 'Exam removed' }),
    upsertSchedule: useRepoMutation((i: CreateInput<ExamSchedule> & { id?: string }) => repo.upsertSchedule(i), { invalidate: inv, silent: true }),
    updateGrades: useRepoMutation((bands: GradeBand[]) => repo.updateGrades(bands), { invalidate: inv, success: 'Grade scale saved' }),
    saveMarks: useRepoMutation(
      ({ examId, sectionId, subjectId, entries }: { examId: string; sectionId: string; subjectId: string; entries: { studentId: string; marks: number | null; absent: boolean }[] }) => repo.saveMarks(examId, sectionId, subjectId, entries),
      { invalidate: inv, success: (m) => `Marks saved for ${m.length} students` },
    ),
    lockMarks: useRepoMutation(({ examId, sectionId, subjectId }: { examId: string; sectionId: string; subjectId: string }) => repo.lockMarks(examId, sectionId, subjectId), { invalidate: inv, success: 'Marks locked' }),
    publish: useRepoMutation((examId: string) => repo.publish(examId), { invalidate: inv, success: (e) => `${e.name} results published` }),
    requestReevaluation: useRepoMutation((i: Omit<CreateInput<Reevaluation>, 'status' | 'oldMarks' | 'newMarks'>) => repo.requestReevaluation(i), { invalidate: inv, success: 'Re-evaluation requested' }),
    resolveReevaluation: useRepoMutation(({ id, newMarks, status }: { id: string; newMarks: number | null; status: 'Resolved' | 'Rejected' }) => repo.resolveReevaluation(id, newMarks, status), { invalidate: inv, success: 'Re-evaluation closed' }),
  };
}
