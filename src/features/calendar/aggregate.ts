import type { CalendarEvent as AcademicsCalendarEvent, PeriodDef, TimetableSlot } from '@/features/academics/types';
import type { AttendanceCancellation, AttendanceRecord, AttendanceStatus } from '@/features/attendance/types';
import type { CalendarBlock, CalendarEvent, CalendarEventStatus, CalendarEventType } from '@/features/calendar/types';
import { weekdayOf } from '@/features/calendar/utils';
import type { PtmEvent, SchoolEvent } from '@/features/communication/types';
import type { StaffAttendance, StaffLeave } from '@/features/staff/types';
import type { StudentLeave } from '@/features/students/types';
import type { Route, Stop, Trip } from '@/features/transport/types';

const ALL_DAY_START = '00:00';
const ALL_DAY_END = '23:59';

function mapAttendanceStatus(status?: AttendanceStatus): CalendarEventStatus | undefined {
  switch (status) {
    case 'Present':
    case 'Half day':
      return 'present';
    case 'Absent':
      return 'absent';
    case 'Late':
      return 'late';
    case 'Leave':
      return 'leave';
    default:
      return undefined;
  }
}

/** A class routine turned into calendar events for one date range. */
export function classRoutineEvents(params: {
  dates: string[];
  slots: TimetableSlot[];
  periods: PeriodDef[];
  sectionId?: string;
  personId?: string;
  attendanceByDate?: Map<string, AttendanceRecord>;
  staffAttendanceByDate?: Map<string, StaffAttendance>;
  cancellations: AttendanceCancellation[];
  subjectName: (id?: string) => string;
  sectionLabel: (id?: string) => string;
  roomName: (id?: string) => string;
  /** When set, the subject's section is appended to the title (teacher view). */
  showSection?: boolean;
}): CalendarEvent[] {
  const { dates, slots, periods, sectionId, personId, attendanceByDate, staffAttendanceByDate, cancellations, subjectName, sectionLabel, roomName, showSection } = params;
  const out: CalendarEvent[] = [];
  const periodByNumber = new Map(periods.map((p) => [p.period, p]));

  for (const date of dates) {
    const dow = weekdayOf(date);
    if (dow === 0) continue;
    const daySlots = slots.filter((s) => s.day === dow).sort((a, b) => a.period - b.period);
    if (!daySlots.length) continue;
    const dayStatus = attendanceByDate?.get(date)?.status ?? staffAttendanceByDate?.get(date)?.status;
    for (const slot of daySlots) {
      const period = periodByNumber.get(slot.period);
      if (!period || period.isBreak) continue;
      const targetSection = sectionId ?? slot.sectionId;
      const cancellation = cancellations.find(
        (c) => c.sectionId === targetSection && c.date === date && (!c.subjectId || c.subjectId === slot.subjectId),
      );
      const room = roomName(slot.roomId);
      out.push({
        id: `class_${slot.id}_${date}`,
        title: showSection ? `${subjectName(slot.subjectId)} · ${sectionLabel(slot.sectionId)}` : subjectName(slot.subjectId),
        date,
        start: period.start,
        end: period.end,
        type: cancellation ? 'cancelled' : 'class',
        status: cancellation ? 'cancelled' : mapAttendanceStatus(dayStatus),
        subject: subjectName(slot.subjectId),
        personId,
        details: cancellation ? `Cancelled — ${cancellation.reason}` : room !== '—' ? `Room ${room}` : undefined,
      });
    }
  }
  return out;
}

/** Student/staff leave spans rendered as an all-day banner for every day they cover. */
export function leaveEvents(params: {
  dates: string[];
  personId: string;
  leaves: (StudentLeave | StaffLeave)[];
}): CalendarEvent[] {
  const { dates, personId, leaves } = params;
  const out: CalendarEvent[] = [];
  for (const leave of leaves) {
    if (leave.status === 'Rejected') continue;
    for (const date of dates) {
      if (date < leave.from || date > leave.to) continue;
      out.push({
        id: `leave_${leave.id}_${date}`,
        title: `${leave.type} leave`,
        date,
        start: ALL_DAY_START,
        end: ALL_DAY_END,
        allDay: true,
        type: 'leave',
        status: leave.status === 'Approved' ? 'leave' : undefined,
        personId,
        details: leave.status === 'Pending' ? `Pending approval — ${leave.reason}` : leave.reason,
      });
    }
  }
  return out;
}

/** School-wide calendar: academic calendar entries, PTMs and school events. */
export function schoolWideEvents(params: {
  dates: string[];
  academicsEvents: AcademicsCalendarEvent[];
  ptmEvents: PtmEvent[];
  schoolEvents: SchoolEvent[];
  audiences: AcademicsCalendarEvent['audience'][];
}): CalendarEvent[] {
  const { dates, academicsEvents, ptmEvents, schoolEvents, audiences } = params;
  const out: CalendarEvent[] = [];
  const typeMap: Partial<Record<AcademicsCalendarEvent['type'], CalendarEventType>> = {
    Holiday: 'other',
    Vacation: 'other',
    Exam: 'event',
    PTM: 'event',
    Event: 'event',
  };

  for (const e of academicsEvents) {
    const mapped = typeMap[e.type];
    if (!mapped) continue; // skips "Working day" markers
    if (!audiences.includes(e.audience) && e.audience !== 'All') continue;
    for (const date of dates) {
      if (date < e.startDate || date > e.endDate) continue;
      out.push({
        id: `acal_${e.id}_${date}`,
        title: e.title,
        date,
        start: ALL_DAY_START,
        end: ALL_DAY_END,
        allDay: true,
        type: mapped,
        details: e.description,
      });
    }
  }

  for (const p of ptmEvents) {
    if (!dates.includes(p.date)) continue;
    out.push({
      id: `ptm_${p.id}`,
      title: p.title,
      date: p.date,
      start: p.start,
      end: p.end,
      type: 'event',
      details: `${p.bookings.length} slot${p.bookings.length === 1 ? '' : 's'} booked`,
    });
  }

  for (const s of schoolEvents) {
    if (!dates.includes(s.date)) continue;
    out.push({
      id: `sevt_${s.id}`,
      title: s.title,
      date: s.date,
      start: ALL_DAY_START,
      end: ALL_DAY_END,
      allDay: true,
      type: 'event',
      details: s.venue,
    });
  }

  return out;
}

function minTime(a: string, b: string): string {
  return a <= b ? a : b;
}
function maxTime(a: string, b: string): string {
  return a >= b ? a : b;
}

/** A driver's recurring pickup/drop tasks, derived from their route's stop schedule. */
export function driverEvents(params: {
  dates: string[];
  route?: Route;
  stops: Stop[];
  personId: string;
  /** Real trips for exactly one date (the day being viewed up close), if any. */
  tripsForSingleDate?: { date: string; trips: Trip[] };
}): CalendarEvent[] {
  const { dates, route, stops, personId, tripsForSingleDate } = params;
  if (!route || !stops.length) return [];
  let pickupStart = stops[0]!.pickupTime;
  let pickupEnd = stops[0]!.pickupTime;
  let dropStart = stops[0]!.dropTime;
  let dropEnd = stops[0]!.dropTime;
  for (const stop of stops) {
    pickupStart = minTime(pickupStart, stop.pickupTime);
    pickupEnd = maxTime(pickupEnd, stop.pickupTime);
    dropStart = minTime(dropStart, stop.dropTime);
    dropEnd = maxTime(dropEnd, stop.dropTime);
  }

  const statusFor = (direction: Trip['direction'], date: string): CalendarEventStatus | undefined => {
    if (!tripsForSingleDate || tripsForSingleDate.date !== date) return undefined;
    const trip = tripsForSingleDate.trips.find((t) => t.routeId === route.id && t.direction === direction);
    if (!trip) return undefined;
    return trip.status === 'Completed' ? 'present' : undefined;
  };

  const out: CalendarEvent[] = [];
  for (const date of dates) {
    const dow = weekdayOf(date);
    if (dow === 0) continue;
    out.push({
      id: `drv_pickup_${route.id}_${date}`,
      title: `Pickup — ${route.name}`,
      date,
      start: pickupStart,
      end: pickupEnd,
      type: 'task',
      status: statusFor('Pickup', date),
      subject: route.name,
      personId,
      details: `${stops.length} stops · ${route.startPoint} → ${route.endPoint}`,
    });
    out.push({
      id: `drv_drop_${route.id}_${date}`,
      title: `Drop — ${route.name}`,
      date,
      start: dropStart,
      end: dropEnd,
      type: 'task',
      status: statusFor('Drop', date),
      subject: route.name,
      personId,
      details: `${stops.length} stops · ${route.endPoint} → ${route.startPoint}`,
    });
  }
  return out;
}

/** User-created blocks, scoped to the dates in view. */
export function blockEvents(params: { dates: string[]; blocks: CalendarBlock[] }): CalendarEvent[] {
  const { dates, blocks } = params;
  return blocks
    .filter((b) => dates.includes(b.date))
    .map((b) => ({
      id: `block_${b.id}`,
      title: b.title,
      date: b.date,
      start: b.start,
      end: b.end,
      type: b.type,
      status: b.type === 'leave' ? 'leave' : undefined,
      personId: b.personId,
      details: b.details,
      blockId: b.id,
    }));
}

export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) => (a.date === b.date ? a.start.localeCompare(b.start) : a.date.localeCompare(b.date)));
}
