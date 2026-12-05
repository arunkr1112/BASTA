import { useQuery } from '@tanstack/react-query';

import type { AttendanceRules, AttendanceStatus } from '@/features/attendance/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { useRepo } from '@/services/repository-provider';

export function useAttendanceDay(sectionId?: string, date?: string) {
  const repo = useRepo('attendance');
  return useQuery({
    queryKey: qk.attendance.day(date ?? '', sectionId),
    queryFn: () => repo.getDay(sectionId!, date!),
    enabled: !!sectionId && !!date,
  });
}

export function useSectionSummaries(date: string) {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: [...qk.attendance.day(date), 'summaries'], queryFn: () => repo.sectionSummaries(date) });
}

export function useStudentAttendance(studentId?: string) {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: qk.attendance.student(studentId ?? ''), queryFn: () => repo.listForStudent(studentId!), enabled: !!studentId });
}

export function useStudentAttendanceSummary(studentId?: string) {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: [...qk.attendance.student(studentId ?? ''), 'summary'], queryFn: () => repo.studentSummary(studentId!), enabled: !!studentId });
}

export function useChronicAbsentees(threshold = 75) {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: ['attendance', 'chronic', threshold], queryFn: () => repo.chronicAbsentees(threshold) });
}

export function useSectionPercents() {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: ['attendance', 'section-percents'], queryFn: () => repo.sectionPercents() });
}

export function useAttendanceTrend(days = 14) {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: ['attendance', 'trend', days], queryFn: () => repo.dailyTrend(days) });
}

export function useAttendanceRules() {
  const repo = useRepo('attendance');
  return useQuery({ queryKey: ['attendance', 'rules'], queryFn: () => repo.rules() });
}

export function useAttendanceMutations() {
  const repo = useRepo('attendance');
  const inv = [qk.attendance.all, ['attendance']];
  return {
    markDay: useRepoMutation(
      ({ sectionId, date, entries }: { sectionId: string; date: string; entries: { studentId: string; status: AttendanceStatus; remark?: string }[] }) => repo.markDay(sectionId, date, entries),
      { invalidate: inv, success: (r) => `Attendance saved for ${r.length} students` },
    ),
    updateRules: useRepoMutation((patch: Partial<AttendanceRules>) => repo.updateRules(patch), { invalidate: inv, success: 'Attendance rules saved' }),
  };
}
