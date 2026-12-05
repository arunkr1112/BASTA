import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { IncidentDetailSheet } from '@/features/health/components/incident-detail-sheet';
import { ReportIncidentDialog } from '@/features/health/components/report-incident-dialog';
import { useSafetyIncidents } from '@/features/health/hooks';
import { INCIDENT_STATUSES } from '@/features/health/schemas';
import { INCIDENT_TYPES, type SafetyIncident } from '@/features/health/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';

const ALL = '__all__';

export function HealthIncidentsPage() {
  const perms = usePermissions();
  const [status, setStatus] = useState<SafetyIncident['status']>();
  const [type, setType] = useState<SafetyIncident['type']>();
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<SafetyIncident>();

  const incidents = useSafetyIncidents({ status, type });
  const students = useStudentsLookup();
  const canEdit = perms.has('health:incidents');

  const columns = useMemo<ColumnDef<SafetyIncident>[]>(
    () => [
      {
        id: 'when',
        header: 'Date / time',
        accessorFn: (i) => `${i.date} ${i.time}`,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-sm">
            {formatDate(row.original.date)} · {row.original.time}
          </span>
        ),
        size: 150,
      },
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'location', header: 'Location' },
      { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <span className="line-clamp-2 text-sm text-muted-foreground">{getValue<string>()}</span> },
      { accessorKey: 'severity', header: 'Severity', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { accessorKey: 'reportedBy', header: 'Reported by' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
    ],
    [],
  );

  if (incidents.isError) return <ErrorState onRetry={() => incidents.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Health & Safety"
        title="Incidents & Safety"
        description={`${incidents.data?.length ?? 0} incident${(incidents.data?.length ?? 0) === 1 ? '' : 's'} matching this view.`}
        actions={
          canEdit ? (
            <Button onClick={() => setReportOpen(true)} data-testid="report-incident-open">
              <Plus /> Report incident
            </Button>
          ) : undefined
        }
      />

      <DataTable
        columns={columns}
        data={incidents.data ?? []}
        loading={incidents.isLoading}
        searchPlaceholder="Search type, location, description"
        onRowClick={(i) => setSelected(i)}
        getRowId={(i) => i.id}
        emptyTitle="No incidents match"
        emptyDescription="Try clearing the filters."
        testId="incidents-table"
        toolbar={
          <>
            <Select value={status ?? ALL} onValueChange={(v) => setStatus(v === ALL ? undefined : (v as SafetyIncident['status']))}>
              <SelectTrigger className="w-[140px]" aria-label="Status filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                {INCIDENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={type ?? ALL} onValueChange={(v) => setType(v === ALL ? undefined : (v as SafetyIncident['type']))}>
              <SelectTrigger className="w-[160px]" aria-label="Type filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All types</SelectItem>
                {INCIDENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ReportIncidentDialog open={reportOpen} onOpenChange={setReportOpen} />
      <IncidentDetailSheet incident={selected} studentName={selected?.studentId ? students.name(selected.studentId) : undefined} canEdit={canEdit} onClose={() => setSelected(undefined)} />
    </>
  );
}
