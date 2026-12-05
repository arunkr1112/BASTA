import { CalendarDays, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useCommunicationMutations, usePtmEvents } from '@/features/communication/hooks';
import type { PtmEvent } from '@/features/communication/types';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { useStaffLookup } from '@/features/staff/hooks';
import { PhoneCard } from '@/layouts/mobile-page';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

function slotsOf(event: PtmEvent): string[] {
  const out: string[] = [];
  const [sh, sm] = event.start.split(':').map(Number);
  const [eh, em] = event.end.split(':').map(Number);
  let mins = (sh ?? 0) * 60 + (sm ?? 0);
  const end = (eh ?? 0) * 60 + (em ?? 0);
  while (mins < end) {
    out.push(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
    mins += event.slotMins;
  }
  return out;
}

export function ParentPtmPage() {
  return (
    <ParentPage title="Parent-teacher meetings" back hideSwitcher>
      {(ctx) => <PtmBody studentId={ctx.child.id} classId={ctx.classId} guardianName={ctx.guardian?.name} />}
    </ParentPage>
  );
}

function PtmBody({ studentId, classId, guardianName }: { studentId: string; classId?: string; guardianName?: string }) {
  const ptm = usePtmEvents();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const { bookSlot } = useCommunicationMutations();
  const [eventId, setEventId] = useState<string | null>(null);
  const [teacherId, setTeacherId] = useState<string | null>(null);

  const events = useMemo(() => [...(ptm.data ?? [])].filter((e) => classId && e.classIds.includes(classId)).sort((a, b) => a.date.localeCompare(b.date)), [ptm.data, classId]);
  const event = events.find((e) => e.id === eventId) ?? null;

  const teacherIds = useMemo(() => {
    if (!classId) return [];
    const sections = lookup.sectionsOf(classId);
    const ids = new Set<string>();
    lookup.mappings.forEach((m) => {
      if (sections.some((s) => s.id === m.sectionId) && m.teacherId) ids.add(m.teacherId);
    });
    return [...ids];
  }, [lookup, classId]);

  if (ptm.isLoading) return <CardSkeleton />;
  if (ptm.isError) return <ErrorState onRetry={() => ptm.refetch()} />;

  const myBookings = (ptm.data ?? []).flatMap((e) => e.bookings.filter((b) => b.studentId === studentId).map((b) => ({ event: e, booking: b })));

  const book = async (time: string) => {
    if (!event || !teacherId) return;
    await bookSlot.mutateAsync({ ptmId: event.id, time, teacherId, studentId, guardianName: guardianName ?? 'Parent' });
    setTeacherId(null);
    setEventId(null);
  };

  return (
    <>
      {myBookings.length ? (
        <PhoneCard title="Your bookings">
          <ul className="divide-y divide-line">
            {myBookings.map(({ event: e, booking: b }, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{e.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(e.date)} · {b.time} · {staff.name(b.teacherId)}
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </li>
            ))}
          </ul>
        </PhoneCard>
      ) : null}

      <PhoneCard title="Scheduled PTMs">
        {events.length === 0 ? (
          <EmptyState compact icon={Users} title="No PTM scheduled" />
        ) : (
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{e.title}</div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden /> {formatDate(e.date)} · {e.start}–{e.end}
                  </div>
                </div>
                {e.status === 'Scheduled' ? (
                  <Button size="sm" variant="outline" onClick={() => setEventId(e.id)} data-testid={`ptm-book-${e.id}`}>
                    Book
                  </Button>
                ) : (
                  <StatusBadge status={e.status} />
                )}
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>

      <Sheet
        open={!!event}
        onOpenChange={(o) => {
          if (!o) {
            setEventId(null);
            setTeacherId(null);
          }
        }}
      >
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>{event?.title}</SheetTitle>
            <SheetDescription>Pick a teacher, then an open slot.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-5 pb-6">
            <div className="flex flex-wrap gap-2">
              {teacherIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTeacherId(id)}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                    teacherId === id ? 'border-navy bg-navy text-white' : 'border-line bg-card hover:bg-muted',
                  )}
                >
                  {staff.name(id)}
                </button>
              ))}
            </div>
            {teacherId && event ? (
              <div className="grid grid-cols-3 gap-2">
                {slotsOf(event).map((t) => {
                  const taken = event.bookings.some((b) => b.teacherId === teacherId && b.time === t && b.status !== 'No-show');
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={taken || bookSlot.isPending}
                      onClick={() => void book(t)}
                      className={cn(
                        'h-11 rounded-lg border text-sm font-medium transition-colors',
                        taken ? 'cursor-not-allowed border-line bg-paper-2 text-muted-foreground' : 'border-line bg-card hover:bg-muted',
                      )}
                      data-testid={`ptm-slot-${t}`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
