import { AlertTriangle, Bus, Phone, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { useStaff } from '@/features/staff/hooks';
import { useTransportMutations } from '@/features/transport/hooks';
import type { Trip } from '@/features/transport/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate } from '@/lib/format';

import { TODAY, useDriverContext } from '../lib';

function tripFor(trips: Trip[], direction: Trip['direction']): Trip | undefined {
  return trips.find((t) => t.direction === direction);
}

export function DriverHomePage() {
  const navigate = useNavigate();
  const ctx = useDriverContext();
  const { startTrip } = useTransportMutations();
  const transportDesk = useStaff({ designation: 'Transport In-charge', status: 'Active' });

  if (ctx.isLoading) return <MobilePage title="Home"><PageSkeleton /></MobilePage>;
  if (ctx.isError) return <MobilePage title="Home"><ErrorState onRetry={ctx.refetch} /></MobilePage>;
  if (!ctx.route) return <MobilePage title="Home"><EmptyState title="No route assigned" description="Contact the transport in-charge to get assigned a route." /></MobilePage>;

  const pickup = tripFor(ctx.todaysTrips, 'Pickup');
  const drop = tripFor(ctx.todaysTrips, 'Drop');

  const start = async (direction: Trip['direction']) => {
    await startTrip.mutateAsync({ routeId: ctx.route!.id, date: TODAY, direction });
    navigate('/driver/trip');
  };

  const deskContact = transportDesk.data?.[0];

  return (
    <MobilePage title={`${ctx.user?.name.split(' ')[0] ?? 'Driver'}`} subtitle={formatDate(TODAY)}>
      <PhoneCard className="bg-navy text-white">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Bus className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold">{ctx.route.name}</div>
            <div className="text-xs text-white/70">
              {ctx.route.startPoint} → {ctx.route.endPoint}
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-white/80">
          <span>{ctx.vehicle?.regNo ?? '—'}</span>
          <span>{ctx.stops.length} stops</span>
        </div>
      </PhoneCard>

      <PhoneCard
        title="Vehicle check"
        action={<StatusBadge status={ctx.checkedToday ? (ctx.todaysCheck?.allOk ? 'All OK' : 'Issues found') : 'Pending'} />}
      >
        {ctx.checkedToday ? (
          <p className="text-sm text-muted-foreground">Submitted for today. {ctx.todaysCheck?.note ? `Note: ${ctx.todaysCheck.note}` : ''}</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Complete the pre-trip checklist before you can start a trip.</p>
            <Button className="mt-3 w-full" onClick={() => navigate('/driver/check')} data-testid="home-run-check">
              <ShieldCheck /> Run vehicle check
            </Button>
          </>
        )}
      </PhoneCard>

      <PhoneCard title="Today's trips">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium">Pickup</div>
              <div className="text-xs text-muted-foreground">{pickup ? pickup.status : 'Not started'}</div>
            </div>
            {pickup?.status === 'Running' ? (
              <Button size="sm" onClick={() => navigate('/driver/trip')} data-testid="home-view-pickup">
                View
              </Button>
            ) : pickup?.status === 'Completed' ? (
              <StatusBadge status="Completed" />
            ) : (
              <Button size="sm" disabled={!ctx.checkedToday || !!ctx.activeTrip} onClick={() => void start('Pickup')} loading={startTrip.isPending} data-testid="home-start-pickup">
                Start pickup
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium">Drop</div>
              <div className="text-xs text-muted-foreground">{drop ? drop.status : 'Not started'}</div>
            </div>
            {drop?.status === 'Running' ? (
              <Button size="sm" onClick={() => navigate('/driver/trip')} data-testid="home-view-drop">
                View
              </Button>
            ) : drop?.status === 'Completed' ? (
              <StatusBadge status="Completed" />
            ) : (
              <Button size="sm" disabled={!ctx.checkedToday || !!ctx.activeTrip} onClick={() => void start('Drop')} loading={startTrip.isPending} data-testid="home-start-drop">
                Start drop
              </Button>
            )}
          </div>
        </div>
      </PhoneCard>

      <PhoneCard title="Emergency">
        <div className="flex flex-col gap-2">
          <Button variant="destructive" className="h-12 w-full" onClick={() => navigate('/driver/sos')} data-testid="home-sos">
            <AlertTriangle /> SOS
          </Button>
          {deskContact?.mobile ? (
            <Button variant="outline" asChild>
              <a href={`tel:${deskContact.mobile}`}>
                <Phone /> Call transport in-charge
              </a>
            </Button>
          ) : null}
        </div>
      </PhoneCard>
    </MobilePage>
  );
}
