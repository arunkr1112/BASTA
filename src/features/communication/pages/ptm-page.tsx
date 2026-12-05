import type { ColumnDef } from '@tanstack/react-table';
import { Calendar, CalendarCheck, MoreHorizontal, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/status-badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import { BookSlotDialog } from '@/features/communication/components/book-slot-dialog';
import { EventFormDialog } from '@/features/communication/components/event-form-dialog';
import { PtmScheduleDialog } from '@/features/communication/components/ptm-schedule-dialog';
import { useCommunicationMutations, usePtmEvents, useSchoolEvents } from '@/features/communication/hooks';
import type { PtmBooking, PtmEvent, SchoolEvent } from '@/features/communication/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';

const TABS = ['ptm', 'events'] as const;
type Tab = (typeof TABS)[number];

export function PtmPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'ptm';
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });

  const perms = usePermissions();
  const canManage = perms.has('communication:ptm');

  const [selectedPtmId, setSelectedPtmId] = useState<string>();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [bookingCell, setBookingCell] = useState<{ time: string; teacherId: string }>();
  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<SchoolEvent>();
  const [removingEvent, setRemovingEvent] = useState<SchoolEvent>();

  const ptm = usePtmEvents();
  const events = useSchoolEvents();
  const { className } = useAcademicsLookup();
  const { name: teacherName } = useStaffLookup();
  const label = useAudienceLabel();
  const { removeEvent } = useCommunicationMutations();

  const selected = useMemo(() => ptm.data?.find((p) => p.id === selectedPtmId) ?? ptm.data?.[0], [ptm.data, selectedPtmId]);

  const eventColumns = useMemo<ColumnDef<SchoolEvent>[]>(
    () => [
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'title', header: 'Title' },
      { accessorKey: 'venue', header: 'Venue', size: 150 },
      { id: 'audience', header: 'Audience', accessorFn: (e) => label(e.audience), size: 130 },
      {
        id: 'rsvp',
        header: 'RSVP',
        accessorFn: (e) => e.rsvpYes + e.rsvpNo,
        cell: ({ row }) => (
          <span className="tabular">
            <span className="text-teal-ink">{row.original.rsvpYes} yes</span> · <span className="text-muted-foreground">{row.original.rsvpNo} no</span>
          </span>
        ),
        size: 140,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 48,
        cell: ({ row }) => {
          const e = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${e.title}`} onClick={(ev) => ev.stopPropagation()}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(ev) => ev.stopPropagation()}>
                {canManage ? (
                  <DropdownMenuItem onSelect={() => setEditingEvent(e)}>
                    <Pencil /> Edit
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem asChild>
                  <Link to={`/communication/messages?tab=compose&audience=${encodeURIComponent(e.audience)}&body=${encodeURIComponent(`You're invited: ${e.title} on ${formatDate(e.date)} at ${e.venue}.`)}&channel=App`}>
                    <Send /> Send invitations
                  </Link>
                </DropdownMenuItem>
                {canManage ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setRemovingEvent(e)}>
                      <Trash2 /> Remove
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [label, canManage],
  );

  if (ptm.isError || events.isError) return <ErrorState onRetry={() => { void ptm.refetch(); void events.refetch(); }} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="PTM & Events"
        description="Schedule parent-teacher meetings with bookable slots, and manage the school events calendar."
        actions={
          canManage ? (
            tab === 'ptm' ? (
              <Button onClick={() => setScheduleOpen(true)} data-testid="schedule-ptm">
                <Plus /> Schedule PTM
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingEvent(undefined);
                  setEventFormOpen(true);
                }}
                data-testid="add-event"
              >
                <Plus /> Add event
              </Button>
            )
          ) : null
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="ptm" data-testid="tab-ptm">
            <CalendarCheck /> PTM
          </TabsTrigger>
          <TabsTrigger value="events" data-testid="tab-events">
            <Calendar /> Events
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ptm">
          {ptm.data?.length ? (
            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="ptm-events">
                {ptm.data.map((p) => (
                  <PtmCard key={p.id} event={p} selected={p.id === selected?.id} onSelect={() => setSelectedPtmId(p.id)} />
                ))}
              </div>

              {selected ? (
                <Section
                  title={selected.title}
                  description={`${formatDate(selected.date)} · ${selected.classIds.map((id) => className(id)).join(', ')}`}
                >
                  <SlotGrid
                    event={selected}
                    teacherName={teacherName}
                    canManage={canManage}
                    onBook={(time, teacherIdValue) => setBookingCell({ time, teacherId: teacherIdValue })}
                  />
                </Section>
              ) : null}
            </div>
          ) : (
            <EmptyState title="No PTMs scheduled" description={canManage ? 'Schedule one to start collecting bookings.' : 'Nothing has been scheduled yet.'} />
          )}
        </TabsContent>

        <TabsContent value="events">
          <DataTable
            columns={eventColumns}
            data={events.data ?? []}
            loading={events.isLoading}
            searchPlaceholder="Search events"
            getRowId={(e) => e.id}
            onRowClick={canManage ? (e) => setEditingEvent(e) : undefined}
            emptyTitle="No events yet"
            emptyDescription="Add the first school event for the parent app calendar."
            testId="events-table"
          />
        </TabsContent>
      </Tabs>

      <PtmScheduleDialog open={scheduleOpen} onOpenChange={setScheduleOpen} />
      {bookingCell && selected ? (
        <BookSlotDialog
          open={!!bookingCell}
          onOpenChange={(o) => !o && setBookingCell(undefined)}
          ptmId={selected.id}
          time={bookingCell.time}
          teacherId={bookingCell.teacherId}
          teacherName={teacherName(bookingCell.teacherId)}
          classIds={selected.classIds}
        />
      ) : null}
      <EventFormDialog open={eventFormOpen || !!editingEvent} onOpenChange={(o) => { if (!o) { setEventFormOpen(false); setEditingEvent(undefined); } }} event={editingEvent} />
      <ConfirmDialog
        open={!!removingEvent}
        onOpenChange={(o) => !o && setRemovingEvent(undefined)}
        title={`Remove “${removingEvent?.title}”?`}
        description="The event is removed from the parent app calendar."
        confirmLabel="Remove"
        destructive
        loading={removeEvent.isPending}
        onConfirm={async () => {
          if (removingEvent) await removeEvent.mutateAsync(removingEvent.id);
          setRemovingEvent(undefined);
        }}
      />
    </>
  );
}

function PtmCard({ event, selected, onSelect }: { event: PtmEvent; selected: boolean; onSelect: () => void }) {
  const total = event.bookings.length;
  const booked = event.bookings.filter((b) => b.status !== 'Open').length;
  const pct = total ? Math.round((booked / total) * 100) : 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`ptm-card-${event.id}`}
      className={`flex flex-col gap-2 rounded-2xl border p-4 text-left shadow-[0_1px_2px_rgba(18,22,58,0.04)] transition-colors ${selected ? 'border-teal bg-teal-soft/40' : 'border-line bg-card hover:bg-paper-2/60'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-medium">{event.title}</div>
          <div className="text-xs text-muted-foreground">{formatDate(event.date)}</div>
        </div>
        <StatusBadge status={event.status} />
      </div>
      <Progress value={pct} />
      <div className="text-xs text-muted-foreground tabular">
        {booked} / {total} slots booked ({pct}%)
      </div>
    </button>
  );
}

function SlotGrid({ event, teacherName, canManage, onBook }: { event: PtmEvent; teacherName: (id?: string) => string; canManage: boolean; onBook: (time: string, teacherId: string) => void }) {
  const students = useStudentsLookup();
  const { markSlot } = useCommunicationMutations();
  const times = useMemo(() => [...new Set(event.bookings.map((b) => b.time))].sort(), [event.bookings]);
  const teacherIds = useMemo(() => [...new Set(event.bookings.map((b) => b.teacherId))], [event.bookings]);

  if (!teacherIds.length || !times.length) return <EmptyState compact title="No slots generated" />;

  const find = (time: string, teacherId: string): PtmBooking | undefined => event.bookings.find((b) => b.time === time && b.teacherId === teacherId);

  return (
    <div className="overflow-x-auto rounded-xl border border-line" data-testid="ptm-slot-grid">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">Time</TableHead>
            {teacherIds.map((tid) => (
              <TableHead key={tid}>{teacherName(tid)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {times.map((time) => (
            <TableRow key={time}>
              <TableCell className="font-medium tabular">{time}</TableCell>
              {teacherIds.map((tid) => {
                const booking = find(time, tid);
                if (!booking || booking.status === 'Open') {
                  return (
                    <TableCell key={tid}>
                      {canManage ? (
                        <Button variant="outline" size="sm" onClick={() => onBook(time, tid)} data-testid={`book-${time}-${tid}`}>
                          Book
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Open</span>
                      )}
                    </TableCell>
                  );
                }
                return (
                  <TableCell key={tid}>
                    <div className="flex flex-col gap-1">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{booking.guardianName}</div>
                        <div className="truncate text-xs text-muted-foreground">{students.name(booking.studentId)}</div>
                      </div>
                      {canManage ? (
                        <Select
                          value={booking.status === 'Booked' ? '' : booking.status}
                          onValueChange={(v) => markSlot.mutate({ ptmId: event.id, time, teacherId: tid, status: v as 'Attended' | 'No-show' })}
                        >
                          <SelectTrigger className="h-7 w-[120px] text-xs" aria-label={`Mark attendance for ${booking.guardianName}`}>
                            <SelectValue placeholder="Mark" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Attended">Attended</SelectItem>
                            <SelectItem value="No-show">No-show</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <StatusBadge status={booking.status} />
                      )}
                    </div>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
