import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useAcademicsLookup, useCalendar, useTeacherTimetable, useTimetable } from '@/features/academics/hooks';
import { useClassCancellations, useStudentAttendance } from '@/features/attendance/hooks';
import {
  blockEvents,
  classRoutineEvents,
  driverEvents,
  leaveEvents,
  schoolWideEvents,
  sortEvents,
} from '@/features/calendar/aggregate';
import type { CreateCalendarBlockInput } from '@/features/calendar/repository';
import type { CalendarEvent } from '@/features/calendar/types';
import { dateListBetween } from '@/features/calendar/utils';
import { usePtmEvents, useSchoolEvents } from '@/features/communication/hooks';
import { useStaffAttendanceHistory, useStaffLeaves } from '@/features/staff/hooks';
import { useStudent, useStudentLeaves } from '@/features/students/hooks';
import { useRoutes, useStops, useTrips } from '@/features/transport/hooks';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { calendarRepository } from '@/services/local/local-calendar-repository';
import { useSession } from '@/store/session';
import type { Role } from '@/types/auth';

/** Query-key prefix for calendar blocks (this feature is not registered on the shared `Repositories` map). */
const CALENDAR_BLOCKS_KEY = ['calendar', 'blocks'] as const;

export interface UseCalendarEventsParams {
  /** Single day view. Ignored when `range` is given. */
  date?: string;
  /** Week (or any) range view, inclusive. */
  range?: { from: string; to: string };
  /** Defaults to the signed-in user's active role. */
  role?: Role;
  /** Defaults to the signed-in user's own linked record for that role (studentId/staffId). Parents must pass their child's studentId explicitly. */
  personId?: string;
}

export interface UseCalendarEventsResult {
  events: CalendarEvent[];
  dates: string[];
  isLoading: boolean;
  isError: boolean;
}

/**
 * Merges the class/lecture routine, attendance status, leave records, school
 * calendar, PTMs/events and (for drivers) transport pickup/drop tasks with any
 * user-created blocks, for the given date or date range.
 */
export function useCalendarEvents(params: UseCalendarEventsParams = {}): UseCalendarEventsResult {
  const sessionUser = useSession((s) => s.user);
  const role = params.role ?? sessionUser?.activeRole ?? 'student';
  const personId = params.personId ?? (role === 'student' ? sessionUser?.studentId : sessionUser?.staffId);

  const singleDate = params.range ? (params.range.from === params.range.to ? params.range.from : undefined) : (params.date ?? DEMO_TODAY_ISO);
  const from = params.range?.from ?? params.date ?? DEMO_TODAY_ISO;
  const to = params.range?.to ?? params.date ?? DEMO_TODAY_ISO;
  const dates = useMemo(() => dateListBetween(from, to), [from, to]);

  const studentId = role === 'student' ? personId : undefined;
  const driverId = role === 'driver' ? personId : undefined;
  const staffId = role !== 'student' && role !== 'driver' ? personId : undefined;

  const academicsLookup = useAcademicsLookup();
  const academicsCalendarQ = useCalendar();
  const ptmQ = usePtmEvents();
  const schoolEventsQ = useSchoolEvents();
  const cancellationsQ = useClassCancellations({ from, to });

  const blocksQ = useQuery({
    queryKey: [...CALENDAR_BLOCKS_KEY, personId ?? 'all', from, to],
    queryFn: () => calendarRepository.listBlocks({ from, to, personId }),
  });

  const studentQ = useStudent(studentId);
  const studentTimetableQ = useTimetable(studentQ.data?.sectionId);
  const studentAttendanceQ = useStudentAttendance(studentId);
  const studentLeavesQ = useStudentLeaves(studentId ? { studentId } : undefined);

  const teacherTimetableQ = useTeacherTimetable(staffId);
  const staffAttendanceHistoryQ = useStaffAttendanceHistory(staffId);
  const staffLeavesQ = useStaffLeaves(staffId ? { staffId } : undefined);

  const routesQ = useRoutes();
  const route = useMemo(() => routesQ.data?.find((r) => r.driverId === driverId), [routesQ.data, driverId]);
  const stopsQ = useStops(route?.id);
  const tripsQ = useTrips(singleDate ?? '');

  const audiences = useMemo<('All' | 'Students' | 'Staff' | 'Parents')[]>(() => {
    if (role === 'student') return ['Students'];
    if (role === 'parent') return ['Parents'];
    return ['Staff'];
  }, [role]);

  const events = useMemo(() => {
    if (!academicsLookup.ready) return [];
    const periods = academicsLookup.periods;
    const cancellations = cancellationsQ.data ?? [];
    const out: CalendarEvent[] = [];

    if (studentId) {
      const attendanceByDate = new Map((studentAttendanceQ.data ?? []).map((r) => [r.date, r] as const));
      out.push(
        ...classRoutineEvents({
          dates,
          slots: studentTimetableQ.data ?? [],
          periods,
          sectionId: studentQ.data?.sectionId,
          personId: studentId,
          attendanceByDate,
          cancellations,
          subjectName: academicsLookup.subjectName,
          sectionLabel: academicsLookup.sectionLabel,
          roomName: academicsLookup.roomName,
        }),
      );
      out.push(...leaveEvents({ dates, personId: studentId, leaves: studentLeavesQ.data ?? [] }));
    }

    if (staffId) {
      const staffAttendanceByDate = new Map((staffAttendanceHistoryQ.data ?? []).map((r) => [r.date, r] as const));
      out.push(
        ...classRoutineEvents({
          dates,
          slots: teacherTimetableQ.data ?? [],
          periods,
          personId: staffId,
          staffAttendanceByDate,
          cancellations,
          subjectName: academicsLookup.subjectName,
          sectionLabel: academicsLookup.sectionLabel,
          roomName: academicsLookup.roomName,
          showSection: true,
        }),
      );
      out.push(...leaveEvents({ dates, personId: staffId, leaves: staffLeavesQ.data ?? [] }));
    }

    if (driverId) {
      out.push(
        ...driverEvents({
          dates,
          route,
          stops: stopsQ.data ?? [],
          personId: driverId,
          tripsForSingleDate: singleDate ? { date: singleDate, trips: tripsQ.data ?? [] } : undefined,
        }),
      );
    }

    out.push(
      ...schoolWideEvents({
        dates,
        academicsEvents: academicsCalendarQ.data ?? [],
        ptmEvents: ptmQ.data ?? [],
        schoolEvents: schoolEventsQ.data ?? [],
        audiences,
      }),
    );

    out.push(...blockEvents({ dates, blocks: blocksQ.data ?? [] }));

    return sortEvents(out);
  }, [
    academicsLookup.ready,
    academicsLookup.periods,
    academicsLookup.subjectName,
    academicsLookup.sectionLabel,
    academicsLookup.roomName,
    cancellationsQ.data,
    dates,
    studentId,
    staffId,
    driverId,
    studentAttendanceQ.data,
    studentTimetableQ.data,
    studentQ.data,
    studentLeavesQ.data,
    staffAttendanceHistoryQ.data,
    teacherTimetableQ.data,
    staffLeavesQ.data,
    route,
    stopsQ.data,
    singleDate,
    tripsQ.data,
    academicsCalendarQ.data,
    ptmQ.data,
    schoolEventsQ.data,
    audiences,
    blocksQ.data,
  ]);

  const isLoading =
    !academicsLookup.ready ||
    academicsCalendarQ.isLoading ||
    ptmQ.isLoading ||
    schoolEventsQ.isLoading ||
    blocksQ.isLoading ||
    cancellationsQ.isLoading ||
    (!!studentId && (studentQ.isLoading || studentTimetableQ.isLoading || studentAttendanceQ.isLoading || studentLeavesQ.isLoading)) ||
    (!!staffId && (teacherTimetableQ.isLoading || staffAttendanceHistoryQ.isLoading || staffLeavesQ.isLoading)) ||
    (!!driverId && (routesQ.isLoading || stopsQ.isLoading));

  const isError =
    academicsCalendarQ.isError ||
    ptmQ.isError ||
    schoolEventsQ.isError ||
    blocksQ.isError ||
    cancellationsQ.isError ||
    (!!studentId && (studentQ.isError || studentTimetableQ.isError || studentAttendanceQ.isError || studentLeavesQ.isError)) ||
    (!!staffId && (teacherTimetableQ.isError || staffAttendanceHistoryQ.isError || staffLeavesQ.isError)) ||
    (!!driverId && (routesQ.isError || stopsQ.isError));

  return { events, dates, isLoading, isError };
}

export function useCreateBlock() {
  return useRepoMutation((input: CreateCalendarBlockInput) => calendarRepository.createBlock(input), {
    invalidate: [CALENDAR_BLOCKS_KEY],
    success: 'Added to the calendar',
  });
}

export function useRemoveBlock() {
  return useRepoMutation((id: string) => calendarRepository.removeBlock(id), {
    invalidate: [CALENDAR_BLOCKS_KEY],
    success: 'Removed from the calendar',
  });
}
