import { ArrowRight, Play, SkipForward, Square } from 'lucide-react';
import { useMemo } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SchematicMarker } from '@/features/transport/components/route-schematic';
import { RouteSchematic } from '@/features/transport/components/route-schematic';
import { useLivePositions, useRoutes, useStops, useTransportMutations, useTrips } from '@/features/transport/hooks';
import type { LiveBusPosition, Trip } from '@/features/transport/types';
import { TRANSPORT_EYEBROW } from '@/features/transport/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const markerTone: Record<Trip['status'], SchematicMarker['tone']> = {
  'Not started': 'idle',
  Running: 'running',
  Completed: 'completed',
};

export function TransportTrackingPage() {
  const routes = useRoutes();
  const stops = useStops();
  const live = useLivePositions(DEMO_TODAY_ISO);
  const trips = useTrips(DEMO_TODAY_ISO);
  const { startTrip, advanceTrip, completeTrip } = useTransportMutations();

  const tripByRoute = useMemo(() => new Map((trips.data ?? []).map((t) => [t.routeId, t])), [trips.data]);

  const markers = useMemo<SchematicMarker[]>(
    () => (live.data ?? []).map((b) => ({ id: b.routeId, label: `${b.routeName} · ${b.vehicleRegNo}`, lat: b.lat, lng: b.lng, tone: markerTone[b.status] })),
    [live.data],
  );

  const routeLabel = useMemo(() => {
    const names = new Map((routes.data ?? []).map((r) => [r.id, r.name]));
    return (id: string) => names.get(id) ?? id;
  }, [routes.data]);

  if (routes.isError || live.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void routes.refetch();
          void live.refetch();
        }}
      />
    );
  }

  const renderControls = (b: LiveBusPosition) => {
    const trip = tripByRoute.get(b.routeId);
    if (!trip || trip.status === 'Not started') {
      return (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => startTrip.mutate({ routeId: b.routeId, date: DEMO_TODAY_ISO, direction: 'Pickup' })} loading={startTrip.isPending}>
            <Play /> Start pickup
          </Button>
          <Button size="sm" variant="outline" onClick={() => startTrip.mutate({ routeId: b.routeId, date: DEMO_TODAY_ISO, direction: 'Drop' })} loading={startTrip.isPending}>
            <Play /> Start drop
          </Button>
        </div>
      );
    }
    if (trip.status === 'Running') {
      return (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => advanceTrip.mutate(trip.id)} loading={advanceTrip.isPending}>
            <SkipForward /> Next stop
          </Button>
          <Button size="sm" variant="destructive" onClick={() => completeTrip.mutate(trip.id)} loading={completeTrip.isPending}>
            <Square /> Complete trip
          </Button>
        </div>
      );
    }
    return <span className="text-sm text-muted-foreground">Trip completed</span>;
  };

  return (
    <>
      <PageHeader eyebrow={TRANSPORT_EYEBROW} title="Live Tracking" description="Bus positions refresh automatically every 15 seconds." />

      <DemoNotice className="mb-4">GPS positions are simulated from each trip's current stop — no real device location is used.</DemoNotice>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-3" data-testid="tracking-cards">
          {live.data?.length ? (
            live.data.map((b) => (
              <Section key={b.routeId} title={b.routeName} description={`${b.vehicleRegNo} · Driver ${b.driverName}`}>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={b.status} />
                  {b.delayMins > 0 ? <Badge variant="warning">+{b.delayMins} min delay</Badge> : null}
                </div>
                <div className="my-3 flex items-center gap-2 text-sm">
                  <span className="font-medium">{b.currentStop ?? 'Depot'}</span>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  <span className="text-muted-foreground">{b.nextStop ?? 'School'}</span>
                </div>
                <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-paper-2 px-2 py-1.5">
                    <div className="text-xs text-muted-foreground">ETA next stop</div>
                    <div className="font-medium tabular">{b.etaMins !== null ? `${b.etaMins} min` : '—'}</div>
                  </div>
                  <div className="rounded-lg bg-paper-2 px-2 py-1.5">
                    <div className="text-xs text-muted-foreground">On board</div>
                    <div className="font-medium tabular">{b.onBoard}</div>
                  </div>
                </div>
                {renderControls(b)}
              </Section>
            ))
          ) : (
            <EmptyState compact title="No live trips" description="No routes are configured for tracking." />
          )}
        </div>

        <Section title="Fleet map" description="Schematic only">
          <RouteSchematic stops={stops.data ?? []} routeIds={(routes.data ?? []).map((r) => r.id)} routeLabel={routeLabel} markers={markers} ariaLabel="Schematic map of all routes with live bus positions" />
        </Section>
      </div>
    </>
  );
}
