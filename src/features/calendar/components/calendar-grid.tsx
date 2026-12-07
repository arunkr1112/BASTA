import { format, parseISO } from 'date-fns';
import { useMemo } from 'react';

import { colorsFor, type CalendarEvent } from '@/features/calendar/types';
import { GRID_END_HOUR, GRID_START_HOUR, HOUR_ROW_HEIGHT, formatHourLabel, isAllDay, layoutDayEvents, timeToMinutes } from '@/features/calendar/utils';
import { cn } from '@/lib/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const HOURS = Array.from({ length: GRID_END_HOUR - GRID_START_HOUR + 1 }, (_, i) => GRID_START_HOUR + i);
const GRID_HEIGHT = (GRID_END_HOUR - GRID_START_HOUR) * HOUR_ROW_HEIGHT;
const GRID_START_MIN = GRID_START_HOUR * 60;
const GRID_END_MIN = GRID_END_HOUR * 60;

function topPx(startMinutes: number): number {
  const clamped = Math.min(Math.max(startMinutes, GRID_START_MIN), GRID_END_MIN);
  return ((clamped - GRID_START_MIN) / 60) * HOUR_ROW_HEIGHT;
}

function heightPx(startMinutes: number, endMinutes: number): number {
  const top = topPx(startMinutes);
  const bottom = topPx(Math.max(endMinutes, startMinutes + 15));
  return Math.max(bottom - top, 22);
}

interface CalendarGridProps {
  dates: string[];
  events: CalendarEvent[];
  onEventClick: (event: CalendarEvent) => void;
  today?: string;
}

/** MS-Teams-style time grid: one column per date, hour rows, events absolutely positioned by time. */
export function CalendarGrid({ dates, events, onEventClick, today = DEMO_TODAY_ISO }: CalendarGridProps) {
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const date of dates) map.set(date, []);
    for (const event of events) {
      const list = map.get(event.date);
      if (list) list.push(event);
    }
    return map;
  }, [dates, events]);

  const isWeek = dates.length > 1;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex border-b border-line">
        <div className="w-14 shrink-0 border-r border-line sm:w-16" />
        {dates.map((date) => {
          const d = parseISO(date);
          const isToday = date === today;
          return (
            <div
              key={date}
              className={cn('min-w-0 flex-1 border-r border-line px-2 py-2 text-center last:border-r-0', isToday && 'bg-teal-soft')}
            >
              <div className="text-xs text-muted-foreground">{format(d, 'EEE')}</div>
              <div className={cn('font-display text-sm font-semibold', isToday && 'text-teal-ink')}>{format(d, isWeek ? 'd MMM' : 'd MMMM yyyy')}</div>
            </div>
          );
        })}
      </div>

      <AllDayRow dates={dates} eventsByDate={eventsByDate} onEventClick={onEventClick} />

      <div className="flex max-h-[70vh] overflow-y-auto">
        <div className="w-14 shrink-0 border-r border-line sm:w-16">
          {HOURS.map((hour) => (
            <div key={hour} className="relative border-b border-line/60 text-right" style={{ height: HOUR_ROW_HEIGHT }}>
              <span className="absolute -top-2 right-1.5 text-[11px] text-muted-foreground">{formatHourLabel(hour)}</span>
            </div>
          ))}
        </div>
        {dates.map((date) => (
          <DayColumn key={date} events={(eventsByDate.get(date) ?? []).filter((e) => !isAllDay(e))} onEventClick={onEventClick} />
        ))}
      </div>
    </div>
  );
}

function AllDayRow({
  dates,
  eventsByDate,
  onEventClick,
}: {
  dates: string[];
  eventsByDate: Map<string, CalendarEvent[]>;
  onEventClick: (event: CalendarEvent) => void;
}) {
  const hasAny = dates.some((d) => (eventsByDate.get(d) ?? []).some(isAllDay));
  if (!hasAny) return null;
  return (
    <div className="flex border-b border-line bg-paper-2/60">
      <div className="w-14 shrink-0 border-r border-line text-center text-[10px] text-muted-foreground sm:w-16">All day</div>
      {dates.map((date) => {
        const allDayEvents = (eventsByDate.get(date) ?? []).filter(isAllDay);
        return (
          <div key={date} className="min-w-0 flex-1 space-y-1 border-r border-line p-1 last:border-r-0">
            {allDayEvents.map((event) => {
              const colors = colorsFor(event);
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onEventClick(event)}
                  className={cn('block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium', colors.bg, colors.text)}
                  title={event.title}
                >
                  {event.title}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function DayColumn({ events, onEventClick }: { events: CalendarEvent[]; onEventClick: (event: CalendarEvent) => void }) {
  const laidOut = useMemo(() => layoutDayEvents(events), [events]);
  return (
    <div className="relative min-w-0 flex-1 border-r border-line last:border-r-0" style={{ height: GRID_HEIGHT }}>
      {HOURS.slice(0, -1).map((hour) => (
        <div key={hour} className="absolute inset-x-0 border-b border-line/60" style={{ top: (hour - GRID_START_HOUR) * HOUR_ROW_HEIGHT, height: HOUR_ROW_HEIGHT }} />
      ))}
      {laidOut.map(({ event, lane, lanes }) => {
        const start = timeToMinutes(event.start);
        const end = timeToMinutes(event.end);
        const colors = colorsFor(event);
        const widthPct = 100 / lanes;
        return (
          <button
            key={event.id}
            type="button"
            onClick={() => onEventClick(event)}
            className={cn(
              'absolute overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight shadow-xs transition-shadow hover:shadow-sm',
              colors.bg,
              colors.text,
              colors.border,
            )}
            style={{
              top: topPx(start),
              height: heightPx(start, end),
              left: `calc(${lane * widthPct}% + 2px)`,
              width: `calc(${widthPct}% - 4px)`,
            }}
            title={`${event.title} · ${event.start}–${event.end}`}
          >
            <div className="flex items-center gap-1 font-medium">
              {event.status ? <span className={cn('size-1.5 shrink-0 rounded-full', colors.dot)} aria-hidden /> : null}
              <span className="truncate">{event.title}</span>
            </div>
            <div className="truncate text-[10px] opacity-80">
              {event.start}–{event.end}
            </div>
          </button>
        );
      })}
    </div>
  );
}
