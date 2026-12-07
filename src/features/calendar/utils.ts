import { addDays, eachDayOfInterval, endOfWeek, format, getDay, parseISO, startOfWeek } from 'date-fns';

import type { CalendarEvent } from '@/features/calendar/types';

/** The time grid shows this window; events outside it are clamped into view. */
export const GRID_START_HOUR = 7;
export const GRID_END_HOUR = 18;
/** Pixel height of one hour row. */
export const HOUR_ROW_HEIGHT = 56;

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

export function addDaysISO(dateISO: string, days: number): string {
  return toISODate(addDays(parseISO(dateISO), days));
}

/** date-fns getDay (0=Sun..6=Sat) — matches TimetableSlot.day (1=Mon..6=Sat; 0=Sun has no classes). */
export function weekdayOf(dateISO: string): number {
  return getDay(parseISO(dateISO));
}

/** Monday-start week containing the given date, plus every date in it. */
export function weekRangeOf(dateISO: string): { from: string; to: string; dates: string[] } {
  const d = parseISO(dateISO);
  const start = startOfWeek(d, { weekStartsOn: 1 });
  const end = endOfWeek(d, { weekStartsOn: 1 });
  return {
    from: toISODate(start),
    to: toISODate(end),
    dates: eachDayOfInterval({ start, end }).map(toISODate),
  };
}

/** Every ISO date from `from` to `to`, inclusive. */
export function dateListBetween(from: string, to: string): string[] {
  return eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map(toISODate);
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':');
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

export function formatHourLabel(hour: number): string {
  const h = ((hour + 11) % 12) + 1;
  const suffix = hour < 12 || hour === 24 ? 'AM' : 'PM';
  return `${h} ${suffix}`;
}

export interface LaidOutEvent {
  event: CalendarEvent;
  lane: number;
  lanes: number;
}

/**
 * Teams-style overlap layout: events that overlap in time share the row,
 * each getting an equal-width lane. Events are first grouped into clusters of
 * mutually-overlapping events, then lanes are assigned greedily within each
 * cluster so non-overlapping events can still reuse a lane.
 */
export function layoutDayEvents(events: CalendarEvent[]): LaidOutEvent[] {
  const sorted = [...events].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const out: LaidOutEvent[] = [];
  let cluster: CalendarEvent[] = [];
  let clusterEnd = -1;

  const flush = () => {
    if (!cluster.length) return;
    const laneEnds: number[] = [];
    const placed: { event: CalendarEvent; lane: number }[] = [];
    for (const event of cluster) {
      const start = timeToMinutes(event.start);
      let lane = laneEnds.findIndex((end) => end <= start);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(timeToMinutes(event.end));
      } else {
        laneEnds[lane] = timeToMinutes(event.end);
      }
      placed.push({ event, lane });
    }
    const lanes = laneEnds.length || 1;
    for (const p of placed) out.push({ event: p.event, lane: p.lane, lanes });
    cluster = [];
  };

  for (const event of sorted) {
    const start = timeToMinutes(event.start);
    if (cluster.length === 0 || start < clusterEnd) {
      cluster.push(event);
      clusterEnd = Math.max(clusterEnd === -1 ? 0 : clusterEnd, timeToMinutes(event.end));
    } else {
      flush();
      cluster.push(event);
      clusterEnd = timeToMinutes(event.end);
    }
  }
  flush();
  return out;
}

export function isAllDay(event: Pick<CalendarEvent, 'allDay' | 'start' | 'end'>): boolean {
  return !!event.allDay || (event.start === '00:00' && (event.end === '23:59' || event.end === '00:00'));
}
