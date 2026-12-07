import { Section } from '@/components/section';
import { CalendarView } from '@/features/calendar/components/calendar-view';

export interface StudentCalendarProps {
  studentId: string;
}

/**
 * Embeddable MS-Teams-style calendar for one student: class routine (subject,
 * from–to time), attendance colour dots, leave and school-wide events. Meant
 * to be dropped into the student profile (e.g. replacing an "Attendance" tab).
 */
export function StudentCalendar({ studentId }: StudentCalendarProps) {
  return (
    <Section title="Calendar" description="Class routine, attendance and leave for this student.">
      <CalendarView role="student" personId={studentId} />
    </Section>
  );
}
