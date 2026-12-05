import type { ColumnDef } from '@tanstack/react-table';
import { MapPin, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStaffLookup } from '@/features/staff/hooks';
import { RouteDialog } from '@/features/transport/components/route-dialog';
import { RouteSchematic } from '@/features/transport/components/route-schematic';
import { StopDialog } from '@/features/transport/components/stop-dialog';
import { useRouteOccupancy, useRoutes, useStops, useTransportMutations, useVehicles } from '@/features/transport/hooks';
import type { Route, Stop } from '@/features/transport/types';
import { TRANSPORT_EYEBROW } from '@/features/transport/utils';
import { formatINR } from '@/lib/format';
import { SLAB_FEE } from '@/features/transport/types';

export function TransportRoutesPage() {
  const perms = usePermissions();
  const canManage = perms.has('transport:manage_routes');

  const routes = useRoutes();
  const stops = useStops();
  const vehicles = useVehicles();
  const occupancy = useRouteOccupancy();
  const staff = useStaffLookup();
  const { updateRoute, removeRoute, removeStop } = useTransportMutations();

  const [selectedRouteId, setSelectedRouteId] = useState<string>();
  const [routeDialogOpen, setRouteDialogOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | undefined>();
  const [confirmRemoveRoute, setConfirmRemoveRoute] = useState<Route | null>(null);

  const [stopDialogOpen, setStopDialogOpen] = useState(false);
  const [editingStop, setEditingStop] = useState<Stop | undefined>();
  const [confirmRemoveStop, setConfirmRemoveStop] = useState<Stop | null>(null);

  const vehicleById = useMemo(() => new Map((vehicles.data ?? []).map((v) => [v.id, v])), [vehicles.data]);
  const occupancyByRoute = useMemo(() => new Map((occupancy.data ?? []).map((o) => [o.routeId, o])), [occupancy.data]);
  const stopsByRoute = useMemo(() => {
    const map = new Map<string, Stop[]>();
    for (const s of stops.data ?? []) map.set(s.routeId, [...(map.get(s.routeId) ?? []), s]);
    for (const arr of map.values()) arr.sort((a, b) => a.order - b.order);
    return map;
  }, [stops.data]);

  // Default to the first route once routes load, unless the user picked one explicitly.
  const effectiveRouteId = selectedRouteId ?? routes.data?.[0]?.id;
  const selectedRoute = useMemo(() => (routes.data ?? []).find((r) => r.id === effectiveRouteId), [routes.data, effectiveRouteId]);
  const selectedStops = useMemo(() => stopsByRoute.get(effectiveRouteId ?? '') ?? [], [stopsByRoute, effectiveRouteId]);

  const columns = useMemo<ColumnDef<Route>[]>(
    () => [
      { accessorKey: 'name', header: 'Route' },
      { id: 'points', header: 'Start → End', accessorFn: (r) => `${r.startPoint} → ${r.endPoint}`, cell: ({ getValue }) => <span className="text-sm">{getValue<string>()}</span> },
      { id: 'vehicle', header: 'Vehicle', accessorFn: (r) => vehicleById.get(r.vehicleId ?? '')?.regNo ?? '—', size: 110 },
      { id: 'driver', header: 'Driver', accessorFn: (r) => staff.name(r.driverId), size: 130 },
      { id: 'attendant', header: 'Attendant', accessorFn: (r) => staff.name(r.attendantId), size: 130 },
      { accessorKey: 'distanceKm', header: 'Distance', cell: ({ getValue }) => `${getValue<number>()} km`, size: 90 },
      { id: 'stops', header: 'Stops', accessorFn: (r) => stopsByRoute.get(r.id)?.length ?? 0, size: 70 },
      {
        id: 'occupancy',
        header: 'Allocated / Seats',
        accessorFn: (r) => occupancyByRoute.get(r.id)?.allocated ?? 0,
        cell: ({ row }) => {
          const o = occupancyByRoute.get(row.original.id);
          return o ? (
            <span className="tabular">
              {o.allocated} / {o.seats || '—'} {o.waiting ? <Badge variant="warning" className="ml-1">+{o.waiting} waiting</Badge> : null}
            </span>
          ) : (
            '—'
          );
        },
        size: 160,
      },
      {
        id: 'active',
        header: 'Active',
        cell: ({ row }) =>
          canManage ? (
            <Switch
              checked={row.original.active}
              onCheckedChange={(checked) => updateRoute.mutate({ id: row.original.id, patch: { active: checked } })}
              aria-label={`${row.original.name} active`}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <Badge variant={row.original.active ? 'success' : 'secondary'}>{row.original.active ? 'Active' : 'Inactive'}</Badge>
          ),
        size: 80,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: Route } }) => (
                <div className="flex justify-end gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingRoute(row.original);
                      setRouteDialogOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmRemoveRoute(row.original);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<Route>,
          ]
        : []),
    ],
    [vehicleById, staff, stopsByRoute, occupancyByRoute, canManage, updateRoute],
  );

  if (routes.isError) return <ErrorState onRetry={() => routes.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow={TRANSPORT_EYEBROW}
        title="Routes & Stops"
        description="Manage transport routes, assigned vehicles and staff, and the stops along each route."
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditingRoute(undefined);
                setRouteDialogOpen(true);
              }}
              data-testid="add-route"
            >
              <Plus /> Add route
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={routes.data ?? []}
        loading={routes.isLoading}
        searchPlaceholder="Search routes"
        onRowClick={(r) => setSelectedRouteId(r.id)}
        getRowId={(r) => r.id}
        rowClassName={(row) => (row.original.id === effectiveRouteId ? 'bg-paper-2/60' : undefined)}
        emptyTitle="No routes yet"
        emptyDescription={canManage ? 'Add a route to get started.' : 'No transport routes configured.'}
        testId="routes-table"
        paginate={false}
      />

      {selectedRoute ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <Section
            title={`Stops · ${selectedRoute.name}`}
            description="Ordered along the route. The fee slab sets each student's monthly transport fee."
            actions={
              canManage ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingStop(undefined);
                    setStopDialogOpen(true);
                  }}
                  data-testid="add-stop"
                >
                  <Plus /> Add stop
                </Button>
              ) : null
            }
          >
            {selectedStops.length ? (
              <ul className="divide-y divide-line">
                {selectedStops.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-paper-2 text-xs font-semibold">{s.order}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground">
                        Pickup {s.pickupTime} · Drop {s.dropTime}
                      </div>
                    </div>
                    <Badge variant="secondary">{s.slab}</Badge>
                    <span className="w-20 shrink-0 text-right tabular">{formatINR(SLAB_FEE[s.slab])}/mo</span>
                    {canManage ? (
                      <div className="flex shrink-0 gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingStop(s);
                            setStopDialogOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmRemoveStop(s)}>
                          Remove
                        </Button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-6 text-center text-sm text-muted-foreground">No stops added to this route yet.</div>
            )}
          </Section>

          <Section title="Route map" description="Schematic layout, not a real map">
            <RouteSchematic
              stops={selectedStops}
              routeIds={[selectedRoute.id]}
              ariaLabel={`Schematic map of stops for ${selectedRoute.name}`}
            />
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden /> Positions are plotted from stop latitude/longitude; this is a schematic, not a real map.
            </div>
          </Section>
        </div>
      ) : null}

      <RouteDialog open={routeDialogOpen} onOpenChange={setRouteDialogOpen} route={editingRoute} />
      {selectedRoute ? (
        <StopDialog
          open={stopDialogOpen}
          onOpenChange={setStopDialogOpen}
          routeId={selectedRoute.id}
          routeName={selectedRoute.name}
          nextOrder={selectedStops.length + 1}
          stop={editingStop}
        />
      ) : null}

      <ConfirmDialog
        open={!!confirmRemoveRoute}
        onOpenChange={(open) => !open && setConfirmRemoveRoute(null)}
        title={`Remove ${confirmRemoveRoute?.name ?? 'this route'}?`}
        description="This also removes its stops. Routes with active student allocations cannot be removed."
        destructive
        confirmLabel="Remove route"
        onConfirm={() => {
          if (confirmRemoveRoute) removeRoute.mutate(confirmRemoveRoute.id);
        }}
      />
      <ConfirmDialog
        open={!!confirmRemoveStop}
        onOpenChange={(open) => !open && setConfirmRemoveStop(null)}
        title={`Remove ${confirmRemoveStop?.name ?? 'this stop'}?`}
        description="Stops with active student allocations cannot be removed."
        destructive
        confirmLabel="Remove stop"
        onConfirm={() => {
          if (confirmRemoveStop) removeStop.mutate(confirmRemoveStop.id);
        }}
      />
    </>
  );
}
