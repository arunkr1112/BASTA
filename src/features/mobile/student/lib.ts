import { getDay, parseISO } from 'date-fns';

import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStudent } from '@/features/students/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { useSession } from '@/store/session';

/** Operational "today" for the demo so seeded attendance, homework and exams line up. */
export const TODAY = DEMO_TODAY_ISO;

/** Timetable weekday (1 = Mon … 6 = Sat); 0 means Sunday / no school. */
export function weekdayOf(iso: string): number {
  const d = getDay(parseISO(iso));
  return d === 0 ? 0 : d;
}

export function greetingFor(hour = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Everything the student app needs: the signed-in student's own record and section. */
export function useStudentContext() {
  const user = useSession((s) => s.user);
  const studentId = user?.studentId;
  const lookup = useAcademicsLookup();
  const student = useStudent(studentId);

  const section = student.data ? lookup.sections.find((s) => s.id === student.data?.sectionId) : undefined;

  return {
    user,
    studentId,
    lookup,
    student: student.data,
    sectionId: student.data?.sectionId,
    classId: student.data?.classId,
    section,
    isLoading: student.isLoading,
    isError: student.isError,
    refetch: student.refetch,
  };
}
