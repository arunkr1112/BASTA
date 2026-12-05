import { Check, Circle, CircleDot, MapPin } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { useAllocations, useTransportMutations } from '@/features/transport/hooks';
import type { Trip } from '@/features/transport/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { cn } from '@/lib/utils';

import { TODAY, useDriverContext } from '../lib';

export function DriverTripPage() {
  const ctx = useDriverContext();
  const { startTrip, advanceTrip, boardStudent, completeTrip } = useTransportMutations();
  const allocations = useAllocations(ctx.route ? { routeId: ctx.route.id, status: 'Active' } : undefined);
  const students = useStudentsLookup();
  const [direction, setDirection] = useState<Trip['direction']>('Pickup');

  if (ctx.isLoading || allocations.isLoading) return <MobilePage title="Trip" back><PageSkeleton /></MobilePage>;
  if (ctx.isError || allocations.isError) return <MobilePage title="Trip" back><ErrorState onRetry={() => { ctx.refetch(); void allocations.refetch(); }} /></MobilePage>;
  if (!ctx.route) return <MobilePage title="Trip" back><EmptyState title="No route assigned" /></MobilePage>;

  const trip = ctx.activeTrip ?? ctx.todaysTrips.find((t) => t.direction === direction);
  const stops = ctx.stops;

  if (!trip || trip.status === 'Not started') {
    return (
      <MobilePage title="Trip" subtitle={ctx.route.name} back>
        {!ctx.checkedToday ? (
          <EmptyState title="Vehicle check required" description="Run today's vehicle check before starting a trip." />
        ) : (
          <PhoneCard title="Start a trip">
            <div className="flex gap-2">
              {(['Pickup', 'Drop'] as const).map((d) => (
                <Button
                  key={d}
                  variant={direction === d ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => setDirection(d)}
                >
                  {d}
                </Button>
              ))}
            </div>
            <Button
              className="mt-3 h-12 w-full"
              loading={startTrip.isPending}
              onClick={() => void startTrip.mutateAsync({ routeId: ctx.route!.id, date: TODAY, direction })}
              data-testid="trip-start"
            >
              Start {direction.toLowerCase()}
            </Button>
          </PhoneCard>
        )}
      </MobilePage>
    );
  }

  if (trip.status === 'Completed') {
    return (
      <MobilePage title="Trip" subtitle={ctx.route.name} back>
        <EmptyState title={`${trip.direction} trip completed`} description={`${trip.boardedStudentIds.length} students boarded.`} />
      </MobilePage>
    );
  }

  const currentStop = stops[trip.currentStopIndex];
  const atStudents = allocations.data?.filter((a) => a.stopId === currentStop?.id) ?? [];
  const isLastStop = trip.currentStopIndex >= stops.length - 1;

  const next = async () => {
    if (isLastStop) await completeTrip.mutateAsync(trip.id);
    else await advanceTrip.mutateAsync(trip.id);
  };

  return (
    <MobilePage title={`${trip.direction} trip`} subtitle={ctx.route.name} back>
      <PhoneCard title="Stops">
        <ol className="flex flex-col gap-1">
          {stops.map((s, i) => {
            const done = i < trip.currentStopIndex;
            const current = i === trip.currentStopIndex;
            return (
              <li key={s.id} className="flex items-center gap-3 py-1.5">
                {done ? (
                  <Check className="size-4 shrink-0 text-teal-ink" aria-hidden />
                ) : current ? (
                  <CircleDot className="size-4 shrink-0 text-navy" aria-hidden />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className={cn('text-sm', current && 'font-semibold', done && 'text-muted-foreground line-through')}>{s.name}</span>
              </li>
            );
          })}
        </ol>
      </PhoneCard>

      <PhoneCard title={currentStop ? `At ${currentStop.name}` : 'Current stop'} action={<span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3.5" aria-hidden /> Stop {trip.currentStopIndex + 1}/{stops.length}</span>}>
        {atStudents.length === 0 ? (
          <EmptyState compact title="No students allocated to this stop" />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {atStudents.map((a) => {
              const boarded = trip.boardedStudentIds.includes(a.studentId);
              const s = students.get(a.studentId);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => void boardStudent.mutateAsync({ tripId: trip.id, studentId: a.studentId, boarded: !boarded })}
                  className={cn(
                    'flex min-h-14 flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors',
                    boarded ? 'border-teal-ink/30 bg-teal-soft text-teal-ink' : 'border-line bg-card hover:bg-muted',
                  )}
                  data-testid={`board-${a.studentId}`}
                >
                  <span className="truncate text-sm font-medium">{s?.name ?? a.studentId}</span>
                  <span className="text-[11px] opacity-80">{boarded ? 'Boarded' : 'Tap to board'}</span>
                </button>
              );
            })}
          </div>
        )}
      </PhoneCard>

      <Button className="h-12 w-full" onClick={() => void next()} loading={advanceTrip.isPending || completeTrip.isPending} data-testid="trip-next">
        {isLastStop ? 'Complete trip' : 'Next stop'}
      </Button>

      {trip.delayMins > 0 ? <StatusBadge status={`${trip.delayMins} min delay`} className="self-start" /> : null}

      <DemoNotice>GPS position is simulated from the current stop in this checklist.</DemoNotice>
    </MobilePage>
  );
}
