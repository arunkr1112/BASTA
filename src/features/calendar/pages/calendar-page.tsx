import { PageHeader } from '@/components/page-header';
import { CalendarView } from '@/features/calendar/components/calendar-view';
import { useParentChild } from '@/features/mobile/parent/use-parent-child';
import { useSession } from '@/store/session';

/**
 * Standalone, role-aware Calendar page (MS-Teams style): every signed-in user
 * sees their own day/week — class routine for students, lectures for teachers,
 * pickup/drop tasks for drivers — plus school-wide events, leave and any
 * blocks created from "New event/block".
 */
export function CalendarPage() {
  const user = useSession((s) => s.user);
  const role = user?.activeRole ?? 'student';
  const parent = useParentChild();

  const effectiveRole = role === 'parent' ? 'student' : role;
  const personId = role === 'student' ? user?.studentId : role === 'parent' ? parent.childId : user?.staffId;
  const allowAssignOthers = role === 'admin' || role === 'principal';

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Calendar"
        description="Your day at a glance — classes, attendance, leave, school events and tasks, all in one place."
      />
      <CalendarView role={effectiveRole} personId={personId} allowAssignOthers={allowAssignOthers} />
    </>
  );
}
