import { format, parseISO } from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { CalendarGrid } from '@/features/calendar/components/calendar-grid';
import { CalendarLegend } from '@/features/calendar/components/calendar-legend';
import { EventDetailDialog } from '@/features/calendar/components/event-detail-dialog';
import { NewBlockDialog } from '@/features/calendar/components/new-block-dialog';
import { useCalendarEvents } from '@/features/calendar/hooks';
import type { CalendarEvent } from '@/features/calendar/types';
import { addDaysISO, weekRangeOf } from '@/features/calendar/utils';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import type { Role } from '@/types/auth';

type ViewMode = 'day' | 'week';

export interface CalendarViewProps {
  role: Role;
  /** studentId (role === 'student') or staffId (every other role); undefined shows only school-wide items. */
  personId?: string;
  /** Who "Myself" resolves to in the new block dialog; defaults to `personId`. */
  selfPersonId?: string;
  /** Only admins/principals may block someone else's calendar. */
  allowAssignOthers?: boolean;
  /** Initial selected date; defaults to the demo "today". */
  initialDate?: string;
}

/** Shared day/week calendar: date nav, legend, time grid and the create/detail dialogs. Used by both the standalone Calendar page and the embeddable StudentCalendar. */
export function CalendarView({ role, personId, selfPersonId, allowAssignOthers, initialDate = DEMO_TODAY_ISO }: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [view, setView] = useState<ViewMode>('day');
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null);
  const [newBlockOpen, setNewBlockOpen] = useState(false);

  const week = useMemo(() => weekRangeOf(selectedDate), [selectedDate]);
  const { events, dates, isLoading, isError } = useCalendarEvents(
    view === 'week' ? { range: { from: week.from, to: week.to }, role, personId } : { date: selectedDate, role, personId },
  );

  const students = useStudentsLookup();
  const staff = useStaffLookup();
  const personName = (id?: string): string | undefined => {
    if (!id) return undefined;
    const s = students.name(id);
    if (s !== '—') return s;
    const st = staff.name(id);
    return st !== '—' ? st : undefined;
  };

  const step = view === 'week' ? 7 : 1;
  const headerLabel =
    view === 'week' ? `${format(parseISO(week.from), 'd MMM')} – ${format(parseISO(week.to), 'd MMM yyyy')}` : format(parseISO(selectedDate), 'EEEE, d MMMM yyyy');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => setSelectedDate((d) => addDaysISO(d, -step))} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <div className="min-w-[180px] text-center font-display text-sm font-semibold sm:text-base">{headerLabel}</div>
          <Button variant="outline" size="icon" onClick={() => setSelectedDate((d) => addDaysISO(d, step))} aria-label="Next">
            <ChevronRight />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setSelectedDate(DEMO_TODAY_ISO)} data-testid="calendar-today">
            Today
          </Button>
        </div>

        <div className="inline-flex rounded-lg border border-line p-0.5">
          <Button type="button" variant={view === 'day' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('day')} data-testid="calendar-view-day">
            Day
          </Button>
          <Button type="button" variant={view === 'week' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('week')} data-testid="calendar-view-week">
            Week
          </Button>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <Button onClick={() => setNewBlockOpen(true)} data-testid="calendar-new-block">
            <CalendarPlus /> New event/block
          </Button>
        </div>
      </div>

      <CalendarLegend />

      {isLoading ? (
        <PageSkeleton />
      ) : isError ? (
        <ErrorState title="Could not load the calendar" description="Try again, or reset demo data from Settings." />
      ) : (
        <CalendarGrid dates={dates} events={events} onEventClick={setDetailEvent} />
      )}

      <EventDetailDialog event={detailEvent} onClose={() => setDetailEvent(null)} personName={personName(detailEvent?.personId)} />
      <NewBlockDialog
        open={newBlockOpen}
        onOpenChange={setNewBlockOpen}
        defaultDate={selectedDate}
        selfPersonId={selfPersonId ?? personId}
        allowAssignOthers={allowAssignOthers}
      />
    </div>
  );
}
