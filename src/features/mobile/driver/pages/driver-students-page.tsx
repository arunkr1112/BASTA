import { Check, Users } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { useAllocations } from '@/features/transport/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';

import { useDriverContext } from '../lib';

export function DriverStudentsPage() {
  const ctx = useDriverContext();
  const allocations = useAllocations(ctx.route ? { routeId: ctx.route.id, status: 'Active' } : undefined);
  const students = useStudentsLookup();

  if (ctx.isLoading || allocations.isLoading) return <MobilePage title="Students" back><PageSkeleton /></MobilePage>;
  if (ctx.isError || allocations.isError) {
    return (
      <MobilePage title="Students" back>
        <ErrorState
          onRetry={() => {
            ctx.refetch();
            void allocations.refetch();
          }}
        />
      </MobilePage>
    );
  }
  if (!ctx.route) return <MobilePage title="Students" back><EmptyState title="No route assigned" /></MobilePage>;

  const trip = ctx.activeTrip;

  return (
    <MobilePage title="Students by stop" subtitle={ctx.route.name} back>
      {ctx.stops.length === 0 ? (
        <EmptyState icon={Users} title="No stops defined for this route" />
      ) : (
        ctx.stops.map((stop) => {
          const atStop = (allocations.data ?? []).filter((a) => a.stopId === stop.id);
          return (
            <PhoneCard key={stop.id} title={stop.name} action={<span className="text-xs text-muted-foreground">{atStop.length} students</span>}>
              {atStop.length === 0 ? (
                <p className="text-sm text-muted-foreground">No students allocated.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {atStop.map((a) => {
                    const s = students.get(a.studentId);
                    const boarded = trip?.boardedStudentIds.includes(a.studentId);
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{s?.name ?? a.studentId}</div>
                          <div className="text-xs text-muted-foreground">
                            Roll {s?.rollNo ?? '—'} · {a.slab}
                          </div>
                        </div>
                        {trip ? boarded ? <Check className="size-4 shrink-0 text-teal-ink" aria-hidden /> : <span className="text-xs text-muted-foreground">Not boarded</span> : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </PhoneCard>
          );
        })
      )}
    </MobilePage>
  );
}
