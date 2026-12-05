import { AlertTriangle, Bus, Clock, FileWarning, Gauge, ListChecks, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { RouteOccupancyChart, StopBoardingChart } from '@/features/transport/components/transport-charts';
import {
  useAllocations,
  useExpiringDocuments,
  useLivePositions,
  useRouteOccupancy,
  useRoutes,
  useStops,
  useTransportIncidents,
  useTransportLookup,
  useTrips,
} from '@/features/transport/hooks';
import { TRANSPORT_EYEBROW } from '@/features/transport/utils';
import { formatPercent } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function TransportDashboardPage() {
  const routes = useRoutes();
  const stops = useStops();
  const occupancy = useRouteOccupancy();
  const allocations = useAllocations();
  const trips = useTrips(DEMO_TODAY_ISO);
  const live = useLivePositions(DEMO_TODAY_ISO);
  const expiringDocs = useExpiringDocuments(30);
  const incidents = useTransportIncidents();
  const lookup = useTransportLookup();

  const waiting = useMemo(() => (allocations.data ?? []).filter((a) => a.status === 'Waiting'), [allocations.data]);
  const activeAllocations = useMemo(() => (allocations.data ?? []).filter((a) => a.status === 'Active'), [allocations.data]);
  const openIncidents = useMemo(() => (incidents.data ?? []).filter((i) => i.status !== 'Resolved'), [incidents.data]);

  const onTimeRate = useMemo(() => {
    const todays = trips.data ?? [];
    if (!todays.length) return null;
    const onTime = todays.filter((t) => t.delayMins <= 5).length;
    return Math.round((onTime / todays.length) * 1000) / 10;
  }, [trips.data]);

  const seatUtilisation = useMemo(() => {
    const rows = occupancy.data ?? [];
    const seats = rows.reduce((a, r) => a + r.seats, 0);
    const allocated = rows.reduce((a, r) => a + r.allocated, 0);
    return seats ? Math.round((allocated / seats) * 1000) / 10 : null;
  }, [occupancy.data]);

  const occupancyData = useMemo(
    () =>
      (occupancy.data ?? []).map((o) => ({
        name: lookup.routeName(o.routeId),
        allocated: o.allocated,
        seats: o.seats,
        waiting: o.waiting,
      })),
    [occupancy.data, lookup],
  );

  const stopBoardingData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of activeAllocations) counts.set(a.stopId, (counts.get(a.stopId) ?? 0) + 1);
    return (stops.data ?? [])
      .map((s) => ({ name: s.name, students: counts.get(s.id) ?? 0 }))
      .filter((s) => s.students > 0)
      .sort((a, b) => b.students - a.students)
      .slice(0, 8);
  }, [stops.data, activeAllocations]);

  const attention = useMemo(() => {
    const rows: { id: string; icon: typeof AlertTriangle; text: string; to: string; severity: 'danger' | 'warning' | 'info' }[] = [];
    const highIncidents = openIncidents.filter((i) => i.severity === 'High' || i.sos);
    if (highIncidents.length) rows.push({ id: 'sos', icon: AlertTriangle, severity: 'danger', text: `${highIncidents.length} high-severity incident${highIncidents.length === 1 ? '' : 's'} needs attention`, to: '/transport/compliance' });
    if (waiting.length) rows.push({ id: 'waiting', icon: Users, severity: 'warning', text: `${waiting.length} student${waiting.length === 1 ? '' : 's'} on the transport waiting list`, to: '/transport/allocation' });
    const criticalDocs = (expiringDocs.data ?? []).filter((d) => d.daysLeft <= 7);
    if (criticalDocs.length) rows.push({ id: 'docs', icon: FileWarning, severity: 'danger', text: `${criticalDocs.length} vehicle document${criticalDocs.length === 1 ? '' : 's'} expiring within a week`, to: '/transport/compliance' });
    const delayed = (live.data ?? []).filter((b) => b.delayMins > 5);
    if (delayed.length) rows.push({ id: 'delayed', icon: Clock, severity: 'warning', text: `${delayed.length} bus${delayed.length === 1 ? '' : 'es'} running more than 5 minutes late`, to: '/transport/tracking' });
    return rows;
  }, [openIncidents, waiting.length, expiringDocs.data, live.data]);

  const keyLoading = routes.isLoading || occupancy.isLoading || allocations.isLoading;
  const keyError = routes.isError || occupancy.isError || allocations.isError;

  if (keyLoading) return <PageSkeleton />;
  if (keyError) {
    return (
      <ErrorState
        onRetry={() => {
          void routes.refetch();
          void occupancy.refetch();
          void allocations.refetch();
        }}
      />
    );
  }

  const runningNow = (live.data ?? []).filter((b) => b.status === 'Running').length;

  return (
    <>
      <PageHeader eyebrow={TRANSPORT_EYEBROW} title="Transport Dashboard" description="Fleet status, seat utilisation and today's trips at a glance." />

      <StatGrid className="mb-6">
        <StatCard label="Buses on road now" value={runningNow} hint={`of ${(routes.data ?? []).filter((r) => r.active).length} active routes`} icon={Bus} testId="stat-buses-running" />
        <StatCard label="Students using transport" value={activeAllocations.length} hint={waiting.length ? `${waiting.length} waiting` : 'No waiting list'} icon={Users} tone={waiting.length ? 'warning' : 'default'} testId="stat-students-transport" />
        <StatCard label="On-time rate" value={onTimeRate === null ? '—' : formatPercent(onTimeRate)} hint="trips today within 5 min" icon={Clock} tone={onTimeRate !== null && onTimeRate < 80 ? 'warning' : 'default'} testId="stat-on-time" />
        <StatCard label="Seat utilisation" value={seatUtilisation === null ? '—' : formatPercent(seatUtilisation)} hint="allocated of total seats" icon={Gauge} testId="stat-seat-utilisation" />
        <StatCard label="Docs expiring (30d)" value={expiringDocs.data?.length ?? 0} hint="insurance, fitness, PUC, permit" icon={FileWarning} tone={(expiringDocs.data?.length ?? 0) > 0 ? 'warning' : 'default'} testId="stat-docs-expiring" />
        <StatCard label="Incidents open" value={openIncidents.length} icon={AlertTriangle} tone={openIncidents.length ? 'danger' : 'default'} testId="stat-incidents-open" />
        <StatCard label="Waiting list" value={waiting.length} icon={ListChecks} tone={waiting.length ? 'warning' : 'default'} testId="stat-waiting-list" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Route occupancy" description="Allocated students against available seats per route">
          <RouteOccupancyChart data={occupancyData} />
        </Section>
        <Section title="Boarding by stop" description="Top stops by number of students picked up">
          <StopBoardingChart data={stopBoardingData} />
        </Section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Needs attention" description="Items derived from today's data">
          {attention.length ? (
            <ul className="divide-y divide-line" data-testid="transport-attention-list">
              {attention.map((row) => (
                <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${row.severity === 'danger' ? 'bg-red-soft text-destructive' : row.severity === 'warning' ? 'bg-amber-soft text-amber-ink' : 'bg-paper-2 text-ink-2'}`}>
                    <row.icon className="size-4" aria-hidden />
                  </span>
                  <span className="flex-1">{row.text}</span>
                  <Link to={row.to} className="text-sm font-medium text-teal-ink hover:underline">
                    Review
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="All clear" description="Nothing needs your attention right now." />
          )}
        </Section>

        <Section title="Live now" description="Updates every 15 seconds">
          {live.data?.length ? (
            <ul className="space-y-2" data-testid="dashboard-live-strip">
              {live.data.map((b) => (
                <li key={b.routeId} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{b.routeName}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {b.currentStop ?? 'Depot'} → {b.nextStop ?? 'School'} · {b.vehicleRegNo}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {b.delayMins > 0 ? <Badge variant="warning">+{b.delayMins}m</Badge> : null}
                    <StatusBadge status={b.status} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="No trips today" />
          )}
        </Section>
      </div>
    </>
  );
}
