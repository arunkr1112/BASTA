import type { ColumnDef } from '@tanstack/react-table';
import { addMonths, format, isSameMonth, startOfMonth, subMonths } from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight, LayoutGrid, TableProperties } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { CalendarEventDialog, type CalendarDialogState } from '@/features/academics/components/calendar-event-dialog';
import { CalendarMonthGrid } from '@/features/academics/components/calendar-month-grid';
import { EVENT_TYPE_CLASS, toISODate } from '@/features/academics/content-utils';
import { useCalendar } from '@/features/academics/hooks';
import { EVENT_AUDIENCES, EVENT_TYPES } from '@/features/academics/schemas-content';
import type { CalendarEvent } from '@/features/academics/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ANY = '__any__';

export function CalendarPage() {
  const perms = usePermissions();
  const canEdit = perms.has('academics:edit');
  const events = useCalendar();
  const [month, setMonth] = useState(() => startOfMonth(new Date(DEMO_TODAY_ISO)));
  const [view, setView] = useState<'month' | 'list'>('month');
  const [typeFilter, setTypeFilter] = useState<CalendarEvent['type']>();
  const [audienceFilter, setAudienceFilter] = useState<CalendarEvent['audience']>();
  const [dialog, setDialog] = useState<CalendarDialogState>(null);

  const filtered = useMemo(
    () => (events.data ?? []).filter((e) => (!typeFilter || e.type === typeFilter) && (!audienceFilter || e.audience === audienceFilter)),
    [events.data, typeFilter, audienceFilter],
  );

  const columns = useMemo<ColumnDef<CalendarEvent>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Event',
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.title}</div>
            {row.original.description ? <div className="truncate text-xs text-muted-foreground">{row.original.description}</div> : null}
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ getValue }) => {
          const type = getValue<CalendarEvent['type']>();
          return <span className={cn('inline-flex rounded px-1.5 py-0.5 text-xs font-medium', EVENT_TYPE_CLASS[type])}>{type}</span>;
        },
        size: 110,
      },
      {
        id: 'dates',
        header: 'Dates',
        accessorFn: (e) => e.startDate,
        cell: ({ row }) => (row.original.startDate === row.original.endDate ? formatDate(row.original.startDate) : `${formatDate(row.original.startDate)} – ${formatDate(row.original.endDate)}`),
      },
      { accessorKey: 'audience', header: 'Audience', size: 100 },
    ],
    [],
  );

  const addDefaultDate = isSameMonth(month, new Date(DEMO_TODAY_ISO)) ? DEMO_TODAY_ISO : toISODate(startOfMonth(month));

  return (
    <>
      <PageHeader
        eyebrow="Academics"
        title="Academic Calendar"
        description="Holidays, vacations, exams, PTMs and events shared with students, staff and parents."
        actions={
          canEdit ? (
            <Button onClick={() => setDialog({ mode: 'create', date: addDefaultDate })} data-testid="calendar-add-event">
              <CalendarPlus /> Add event
            </Button>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => subMonths(m, 1))} aria-label="Previous month">
            <ChevronLeft />
          </Button>
          <div className="min-w-[132px] text-center font-display font-semibold">{format(month, 'MMMM yyyy')}</div>
          <Button variant="outline" size="icon" onClick={() => setMonth((m) => addMonths(m, 1))} aria-label="Next month">
            <ChevronRight />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setMonth(startOfMonth(new Date(DEMO_TODAY_ISO)))} data-testid="calendar-today">
            Today
          </Button>
        </div>

        <div className="inline-flex rounded-lg border border-line p-0.5">
          <Button type="button" variant={view === 'month' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('month')} data-testid="calendar-view-month">
            <LayoutGrid /> Month
          </Button>
          <Button type="button" variant={view === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => setView('list')} data-testid="calendar-view-list">
            <TableProperties /> List
          </Button>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select value={typeFilter ?? ANY} onValueChange={(v) => setTypeFilter(v === ANY ? undefined : (v as CalendarEvent['type']))}>
            <SelectTrigger className="w-[140px]" aria-label="Filter by type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All types</SelectItem>
              {EVENT_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={audienceFilter ?? ANY} onValueChange={(v) => setAudienceFilter(v === ANY ? undefined : (v as CalendarEvent['audience']))}>
            <SelectTrigger className="w-[140px]" aria-label="Filter by audience">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All audiences</SelectItem>
              {EVENT_AUDIENCES.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {view === 'month' ? (
        <Section title={format(month, 'MMMM yyyy')} description={`${filtered.length} events match the current filters.`}>
          <CalendarMonthGrid
            month={month}
            events={filtered}
            onDayClick={canEdit ? (iso) => setDialog({ mode: 'create', date: iso }) : undefined}
            onEventClick={(event) => setDialog({ mode: 'edit', event })}
          />
        </Section>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          loading={events.isLoading}
          onRowClick={(event) => setDialog({ mode: 'edit', event })}
          getRowId={(e) => e.id}
          emptyTitle="No events match"
          emptyDescription="Try clearing the type or audience filter."
          testId="calendar-events-table"
          initialSorting={[{ id: 'dates', desc: false }]}
        />
      )}

      <CalendarEventDialog state={dialog} onClose={() => setDialog(null)} canEdit={canEdit} />
    </>
  );
}
