import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStaffLookup } from '@/features/staff/hooks';
import { ExpiryCell } from '@/features/transport/components/expiry-badge';
import { VehicleDialog } from '@/features/transport/components/vehicle-dialog';
import { useRoutes, useVehicles } from '@/features/transport/hooks';
import type { Vehicle } from '@/features/transport/types';
import { TRANSPORT_EYEBROW, daysUntil } from '@/features/transport/utils';
import { formatDate, formatNumber, maskPhone } from '@/lib/format';

export function TransportVehiclesPage() {
  const perms = usePermissions();
  const canManage = perms.has('transport:manage_routes');

  const vehicles = useVehicles();
  const routes = useRoutes();
  const staff = useStaffLookup();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | undefined>();

  const routeByDriver = useMemo(() => new Map((routes.data ?? []).filter((r) => r.driverId).map((r) => [r.driverId!, r])), [routes.data]);
  const drivers = useMemo(() => staff.all.filter((s) => s.designation === 'Driver' && s.status !== 'Resigned'), [staff.all]);

  const columns = useMemo<ColumnDef<Vehicle>[]>(
    () => [
      { accessorKey: 'regNo', header: 'Registration', cell: ({ getValue }) => <span className="font-mono text-sm">{getValue<string>()}</span> },
      { accessorKey: 'type', header: 'Type', size: 90 },
      { accessorKey: 'seats', header: 'Seats', size: 70 },
      { id: 'insurance', header: 'Insurance', cell: ({ row }) => <ExpiryCell date={row.original.insuranceExpiry} daysLeft={daysUntil(row.original.insuranceExpiry)} />, size: 130 },
      { id: 'fitness', header: 'Fitness', cell: ({ row }) => <ExpiryCell date={row.original.fitnessExpiry} daysLeft={daysUntil(row.original.fitnessExpiry)} />, size: 130 },
      { id: 'puc', header: 'PUC', cell: ({ row }) => <ExpiryCell date={row.original.pucExpiry} daysLeft={daysUntil(row.original.pucExpiry)} />, size: 130 },
      { id: 'permit', header: 'Permit', cell: ({ row }) => <ExpiryCell date={row.original.permitExpiry} daysLeft={daysUntil(row.original.permitExpiry)} />, size: 130 },
      {
        id: 'service',
        header: 'Last / next service',
        cell: ({ row }) => (
          <div className="text-xs">
            <div>{formatDate(row.original.lastServiceOn)}</div>
            <div className="text-muted-foreground">next {formatDate(row.original.nextServiceOn)}</div>
          </div>
        ),
        size: 130,
      },
      { id: 'odometer', header: 'Odometer', accessorFn: (v) => v.odometerKm, cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())} km</span>, size: 100 },
      { id: 'gps', header: 'GPS', cell: ({ row }) => <Badge variant={row.original.gpsLinked ? 'success' : 'secondary'}>{row.original.gpsLinked ? 'Linked' : 'Not linked'}</Badge>, size: 90 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: Vehicle } }) => (
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingVehicle(row.original);
                      setDialogOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<Vehicle>,
          ]
        : []),
    ],
    [canManage],
  );

  const driverColumns = useMemo<ColumnDef<(typeof drivers)[number]>[]>(
    () => [
      { accessorKey: 'name', header: 'Driver' },
      { id: 'licence', header: 'Licence', accessorFn: (s) => s.qualification ?? '—', size: 220 },
      { id: 'route', header: 'Route', accessorFn: (s) => routeByDriver.get(s.id)?.name ?? 'Unassigned', size: 180 },
      { id: 'mobile', header: 'Mobile', cell: ({ row }) => <span className="font-mono text-xs">{maskPhone(row.original.mobile)}</span>, size: 120 },
    ],
    [routeByDriver],
  );

  if (vehicles.isError) return <ErrorState onRetry={() => vehicles.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow={TRANSPORT_EYEBROW}
        title="Vehicles & Drivers"
        description="Fleet roster, document expiry and the drivers assigned to each route."
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditingVehicle(undefined);
                setDialogOpen(true);
              }}
              data-testid="add-vehicle"
            >
              <Plus /> Add vehicle
            </Button>
          ) : null
        }
      />

      <Section title="Vehicles" className="mb-4">
        <DataTable
          columns={columns}
          data={vehicles.data ?? []}
          loading={vehicles.isLoading}
          searchPlaceholder="Search registration number"
          getRowId={(v) => v.id}
          emptyTitle="No vehicles yet"
          emptyDescription={canManage ? 'Add a vehicle to get started.' : 'No vehicles configured.'}
          testId="vehicles-table"
        />
      </Section>

      <Section title="Drivers" description="Linked route and masked mobile number">
        <DataTable
          columns={driverColumns}
          data={drivers}
          loading={staff.all.length === 0 && vehicles.isLoading}
          searchPlaceholder="Search drivers"
          searchable
          getRowId={(s) => s.id}
          emptyTitle="No drivers on record"
          testId="drivers-table"
          paginate={false}
        />
      </Section>

      {canManage ? <VehicleDialog open={dialogOpen} onOpenChange={setDialogOpen} vehicle={editingVehicle} /> : null}
    </>
  );
}
