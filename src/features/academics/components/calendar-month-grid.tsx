import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { useMemo } from 'react';

import { EVENT_TYPE_CLASS, toISODate } from '@/features/academics/content-utils';
import type { CalendarEvent } from '@/features/academics/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_CHIPS = 3;

interface CalendarMonthGridProps {
  month: Date;
  events: CalendarEvent[];
  onDayClick?: (iso: string) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export function CalendarMonthGrid({ month, events, onDayClick, onEventClick }: CalendarMonthGridProps) {
  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end }).map((d) => ({ date: d, iso: toISODate(d) }));
  }, [month]);

  const eventsOn = (iso: string) => events.filter((e) => e.startDate <= iso && e.endDate >= iso);

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="min-w-[640px] overflow-hidden rounded-xl border border-line bg-card" role="grid" aria-label={format(month, 'MMMM yyyy')} data-testid="calendar-month">
        <div className="grid grid-cols-7 border-b border-line bg-paper-2/60 text-xs font-semibold text-muted-foreground" role="row">
          {WEEKDAYS.map((w) => (
            <div key={w} role="columnheader" className="px-2 py-2 text-center">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7" role="rowgroup">
          {days.map(({ date, iso }) => {
            const inMonth = isSameMonth(date, month);
            const today = iso === DEMO_TODAY_ISO;
            const sunday = date.getDay() === 0;
            const dayEvents = eventsOn(iso);
            const extra = dayEvents.length - MAX_CHIPS;
            return (
              <div
                key={iso}
                role="gridcell"
                aria-label={`${format(date, 'd MMMM')}, ${dayEvents.length} events`}
                className={cn(
                  'flex min-h-24 flex-col gap-1 border-b border-r border-line p-1.5 text-xs',
                  !inMonth && 'bg-paper-2/40 text-muted-foreground',
                  sunday && inMonth && 'bg-paper-2/20',
                )}
              >
                {onDayClick ? (
                  <button
                    type="button"
                    onClick={() => onDayClick(iso)}
                    aria-label={`Add event on ${format(date, 'd MMMM')}`}
                    className={cn(
                      'inline-flex size-6 items-center justify-center self-start rounded-full font-medium tabular hover:bg-paper-2',
                      today && 'bg-navy text-primary-foreground hover:bg-navy-2',
                    )}
                  >
                    {date.getDate()}
                  </button>
                ) : (
                  <span className={cn('inline-flex size-6 items-center justify-center self-start rounded-full font-medium tabular', today && 'bg-navy text-primary-foreground')}>
                    {date.getDate()}
                  </span>
                )}
                {dayEvents.slice(0, MAX_CHIPS).map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => onEventClick(e)}
                    title={`${e.title} (${e.type})`}
                    className={cn('w-full truncate rounded px-1.5 py-0.5 text-left font-medium outline-none hover:ring-2 hover:ring-navy/30 focus-visible:ring-2 focus-visible:ring-ring/40', EVENT_TYPE_CLASS[e.type])}
                  >
                    {e.title}
                  </button>
                ))}
                {extra > 0 ? <span className="px-1 text-muted-foreground">+{extra} more</span> : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
