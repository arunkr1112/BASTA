import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, ClipboardCheck } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStaffLookup } from '@/features/staff/hooks';
import { DaysLeftBadge } from '@/features/transport/components/expiry-badge';
import { IncidentDialog } from '@/features/transport/components/incident-dialog';
import { VehicleCheckDialog } from '@/features/transport/components/vehicle-check-dialog';
import { useExpiringDocuments, useTransportIncidents, useTransportLookup, useTransportMutations, useVehicleChecks, useVehicles } from '@/features/transport/hooks';
import type { TransportIncident, VehicleCheck } from '@/features/transport/types';
import { TRANSPORT_EYEBROW, daysUntil } from '@/features/transport/utils';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const INCIDENT_STATUSES: TransportIncident['status'][] = ['Open', 'In progress', 'Resolved'];

export function TransportCompliancePage() {
  const expiringDocs = useExpiringDocuments(365);
  const vehicles = useVehicles();
  const checks = useVehicleChecks(DEMO_TODAY_ISO);
  const incidents = useTransportIncidents();
  const lookup = useTransportLookup();
  const staff = useStaffLookup();
  const { updateIncident } = useTransportMutations();

  const [incidentDialogOpen, setIncidentDialogOpen] = useState(false);
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);

  const docColumns = useMemo<ColumnDef<NonNullable<typeof expiringDocs.data>[number]>[]>(
    () => [
      { accessorKey: 'regNo', header: 'Vehicle', cell: ({ getValue }) => <span className="font-mono text-sm">{getValue<string>()}</span> },
      { accessorKey: 'document', header: 'Document', size: 120 },
      { accessorKey: 'expiresOn', header: 'Expires on', cell: ({ getValue }) => formatDate(getValue<string>()), size: 130 },
      { id: 'daysLeft', header: 'Status', cell: ({ row }) => <DaysLeftBadge daysLeft={row.original.daysLeft} />, size: 140 },
    ],
    [],
  );

  const serviceColumns = useMemo<ColumnDef<NonNullable<typeof vehicles.data>[number]>[]>(
    () => [
      { accessorKey: 'regNo', header: 'Vehicle', cell: ({ getValue }) => <span className="font-mono text-sm">{getValue<string>()}</span> },
      { accessorKey: 'type', header: 'Type', size: 100 },
      { accessorKey: 'lastServiceOn', header: 'Last service', cell: ({ getValue }) => formatDate(getValue<string>()), size: 130 },
      { accessorKey: 'nextServiceOn', header: 'Next service due', cell: ({ getValue }) => formatDate(getValue<string>()), size: 140 },
      { id: 'daysLeft', header: 'Status', cell: ({ row }) => <DaysLeftBadge daysLeft={daysUntil(row.original.nextServiceOn)} />, size: 140 },
    ],
    [],
  );

  const checkColumns = useMemo<ColumnDef<VehicleCheck>[]>(
    () => [
      { id: 'vehicle', header: 'Vehicle', accessorFn: (c) => lookup.vehicleReg(c.vehicleId), size: 110 },
      { id: 'route', header: 'Route', accessorFn: (c) => lookup.routeName(c.routeId), size: 150 },
      { id: 'checkedBy', header: 'Checked by', accessorFn: (c) => staff.name(c.checkedBy), size: 140 },
      { id: 'result', header: 'Result', cell: ({ row }) => <Badge variant={row.original.allOk ? 'success' : 'destructive'}>{row.original.allOk ? 'All OK' : 'Issues found'}</Badge>, size: 120 },
      { accessorKey: 'note', header: 'Note', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>() || '—'}</span> },
    ],
    [lookup, staff],
  );

  const incidentColumns = useMemo<ColumnDef<TransportIncident>[]>(
    () => [
      { id: 'when', header: 'Date / time', accessorFn: (i) => `${i.date} ${i.time}`, cell: ({ row }) => (
        <div className="text-sm">
          <div>{formatDate(row.original.date)}</div>
          <div className="text-xs text-muted-foreground">{row.original.time}</div>
        </div>
      ), size: 110 },
      { id: 'route', header: 'Route', accessorFn: (i) => lookup.routeName(i.routeId), size: 150 },
      { accessorKey: 'type', header: 'Type', size: 110 },
      {
        accessorKey: 'severity',
        header: 'Severity',
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <StatusBadge status={row.original.severity} />
            {row.original.sos ? <Badge variant="destructive">SOS</Badge> : null}
          </div>
        ),
        size: 140,
      },
      { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <span className="text-sm">{getValue<string>()}</span> },
      { accessorKey: 'reportedBy', header: 'Reported by', size: 130 },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <Select value={row.original.status} onValueChange={(v) => updateIncident.mutate({ id: row.original.id, patch: { status: v as TransportIncident['status'] } })}>
            <SelectTrigger className="w-[130px]" aria-label={`Status for incident ${row.original.id}`} onClick={(e) => e.stopPropagation()}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INCIDENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ),
        size: 150,
      },
    ],
    [lookup, updateIncident],
  );

  if (expiringDocs.isError || vehicles.isError || incidents.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void expiringDocs.refetch();
          void vehicles.refetch();
          void incidents.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={TRANSPORT_EYEBROW}
        title="Maintenance & Compliance"
        description="Document expiry, service schedule, daily vehicle checks and incident reports."
        actions={
          <>
            <Button variant="outline" onClick={() => setCheckDialogOpen(true)} data-testid="record-check">
              <ClipboardCheck /> Record vehicle check
            </Button>
            <Button onClick={() => setIncidentDialogOpen(true)} data-testid="report-incident">
              <AlertTriangle /> Report incident
            </Button>
          </>
        }
      />

      <Section title="Document expiry tracker" description="Insurance, fitness, PUC and permit, within the next 12 months" className="mb-4">
        <DataTable
          columns={docColumns}
          data={expiringDocs.data ?? []}
          loading={expiringDocs.isLoading}
          searchable={false}
          getRowId={(d) => `${d.vehicleId}-${d.document}`}
          emptyTitle="Nothing expiring"
          emptyDescription="All vehicle documents are valid for the next 12 months."
          testId="document-expiry-table"
          paginate={false}
          initialSorting={[{ id: 'daysLeft', desc: false }]}
        />
      </Section>

      <Section title="Service schedule" className="mb-4">
        <DataTable
          columns={serviceColumns}
          data={vehicles.data ?? []}
          loading={vehicles.isLoading}
          searchable={false}
          getRowId={(v) => v.id}
          emptyTitle="No vehicles configured"
          testId="service-schedule-table"
          paginate={false}
        />
      </Section>

      <Section title="Vehicle checks today" description={formatDate(DEMO_TODAY_ISO)} className="mb-4">
        <DataTable
          columns={checkColumns}
          data={checks.data ?? []}
          loading={checks.isLoading}
          searchable={false}
          getRowId={(c) => c.id}
          emptyTitle="No checks recorded today"
          emptyDescription="Record a pre-trip safety check for each vehicle in service."
          testId="vehicle-checks-table"
          paginate={false}
        />
      </Section>

      <Section title="Incidents">
        <DataTable
          columns={incidentColumns}
          data={incidents.data ?? []}
          loading={incidents.isLoading}
          searchPlaceholder="Search incidents"
          getRowId={(i) => i.id}
          emptyTitle="No incidents reported"
          testId="incidents-table"
        />
      </Section>

      <IncidentDialog open={incidentDialogOpen} onOpenChange={setIncidentDialogOpen} />
      <VehicleCheckDialog open={checkDialogOpen} onOpenChange={setCheckDialogOpen} />
    </>
  );
}
