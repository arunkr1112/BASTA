import { Bus, Phone } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { useAllocations, useLivePositions, useTransportLookup } from '@/features/transport/hooks';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { useStaffLookup } from '@/features/staff/hooks';
import { PhoneCard } from '@/layouts/mobile-page';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function ParentTransportPage() {
  return (
    <ParentPage title="Transport" back>
      {(ctx) => <TransportBody studentId={ctx.child.id} />}
    </ParentPage>
  );
}

function TransportBody({ studentId }: { studentId: string }) {
  const allocations = useAllocations({ studentId, status: 'Active' });
  const transport = useTransportLookup();
  const staff = useStaffLookup();
  const live = useLivePositions(DEMO_TODAY_ISO);

  const allocation = allocations.data?.[0];
  if (!allocation) {
    return <EmptyState icon={Bus} title="No transport allocated" description="Your ward is not assigned to a bus route." />;
  }

  const stop = transport.stops.find((s) => s.id === allocation.stopId);
  const route = transport.routes.find((r) => r.id === allocation.routeId);
  const bus = live.data?.find((p) => p.routeId === allocation.routeId);

  return (
    <>
      <PhoneCard>
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-ink">
            <Bus className="size-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{transport.routeName(allocation.routeId)}</div>
            <div className="text-xs text-muted-foreground">
              {route?.startPoint} → {route?.endPoint}
            </div>
          </div>
          {bus ? <StatusBadge status={bus.status} /> : null}
        </div>
      </PhoneCard>

      <PhoneCard title="Your stop">
        <div className="flex items-center justify-between text-sm">
          <div>
            <div className="font-medium">{stop?.name ?? '—'}</div>
            <div className="text-xs text-muted-foreground">
              Pickup {stop?.pickupTime ?? '—'} · Drop {stop?.dropTime ?? '—'}
            </div>
          </div>
          <span className="text-xs text-muted-foreground">{allocation.slab}</span>
        </div>
      </PhoneCard>

      {bus ? (
        <PhoneCard title="Live status">
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Vehicle</span>
              <span className="font-medium">{bus.vehicleRegNo}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Driver</span>
              <span className="font-medium">{bus.driverName}</span>
            </div>
            {bus.status === 'Running' ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Current → Next</span>
                <span className="font-medium">
                  {bus.currentStop ?? 'Depot'} → {bus.nextStop ?? 'School'}
                </span>
              </div>
            ) : null}
            {bus.etaMins != null ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">ETA at your stop</span>
                <span className="font-medium">{bus.etaMins} min{bus.delayMins > 0 ? ` (${bus.delayMins} min late)` : ''}</span>
              </div>
            ) : null}
          </div>
          <DemoNotice className="mt-3">GPS positions are simulated from the trip's current stop.</DemoNotice>
        </PhoneCard>
      ) : null}

      <PhoneCard title="Contacts">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Driver</span>
          {route?.driverId && staff.get(route.driverId)?.mobile ? (
            <a href={`tel:${staff.get(route.driverId)!.mobile}`} className="flex items-center gap-1.5 font-medium text-teal-ink">
              <Phone className="size-3.5" aria-hidden /> {staff.name(route.driverId)}
            </a>
          ) : (
            <span className="font-medium">{staff.name(route?.driverId)}</span>
          )}
        </div>
        {route?.attendantId ? (
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Attendant</span>
            <span className="font-medium">{staff.name(route.attendantId)}</span>
          </div>
        ) : null}
      </PhoneCard>
    </>
  );
}
