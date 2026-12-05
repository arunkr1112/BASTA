import type { ColumnDef } from '@tanstack/react-table';
import { Download, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LogVisitDialog } from '@/features/health/components/log-visit-dialog';
import { useHealthVisits } from '@/features/health/hooks';
import type { HealthVisit } from '@/features/health/types';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function HealthVisitsPage() {
  const perms = usePermissions();
  const [date, setDate] = useState<string | undefined>(DEMO_TODAY_ISO);
  const [logOpen, setLogOpen] = useState(false);

  const visits = useHealthVisits({ date });
  const students = useStudentsLookup();

  const columns = useMemo<ColumnDef<HealthVisit>[]>(
    () => [
      {
        id: 'when',
        header: 'Date / time',
        accessorFn: (v) => `${v.date} ${v.time}`,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-sm">
            {formatDate(row.original.date)} · {row.original.time}
          </span>
        ),
        size: 150,
      },
      {
        id: 'student',
        header: 'Student',
        accessorFn: (v) => students.name(v.studentId),
        cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>,
      },
      { accessorKey: 'complaint', header: 'Complaint' },
      { accessorKey: 'medicineGiven', header: 'Medicine', cell: ({ getValue }) => getValue<string>() || <span className="text-muted-foreground">—</span> },
      { accessorKey: 'action', header: 'Action', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>()}</span> },
      {
        id: 'parentNotified',
        header: 'Parent',
        accessorFn: (v) => (v.parentNotified ? 'Notified' : 'Not notified'),
        cell: ({ row }) => <Badge variant={row.original.parentNotified ? 'success' : 'secondary'}>{row.original.parentNotified ? 'Notified' : 'Not notified'}</Badge>,
        size: 120,
      },
      { accessorKey: 'referredTo', header: 'Referred to', cell: ({ getValue }) => getValue<string>() || <span className="text-muted-foreground">—</span> },
    ],
    [students],
  );

  const exportCsv = () =>
    downloadCsv(
      'health-visits',
      ['Date', 'Time', 'Student', 'Complaint', 'Medicine given', 'Action', 'Parent notified', 'Referred to'],
      (visits.data ?? []).map((v) => [v.date, v.time, students.name(v.studentId), v.complaint, v.medicineGiven, v.action, v.parentNotified ? 'Yes' : 'No', v.referredTo]),
    );

  if (visits.isError) return <ErrorState onRetry={() => visits.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Health & Safety"
        title="Health Room Visits"
        description={`${visits.data?.length ?? 0} visit${(visits.data?.length ?? 0) === 1 ? '' : 's'}${date ? ` on ${formatDate(date)}` : ''}.`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!visits.data?.length}>
              <Download /> Export CSV
            </Button>
            {perms.has('health:log') ? (
              <Button onClick={() => setLogOpen(true)} data-testid="log-visit-open">
                <Plus /> Log visit
              </Button>
            ) : null}
          </>
        }
      />

      <DataTable
        columns={columns}
        data={visits.data ?? []}
        loading={visits.isLoading}
        searchPlaceholder="Search complaint, action, student"
        getRowId={(v) => v.id}
        emptyTitle="No visits recorded"
        emptyDescription={date ? 'Try clearing the date filter.' : 'No health room visits match this view.'}
        testId="health-visits-table"
        toolbar={
          <>
            <Input type="date" value={date ?? ''} onChange={(e) => setDate(e.target.value || undefined)} className="w-[160px]" aria-label="Date" />
            {date ? (
              <Button variant="ghost" size="sm" onClick={() => setDate(undefined)}>
                All dates
              </Button>
            ) : null}
          </>
        }
      />

      <LogVisitDialog open={logOpen} onOpenChange={setLogOpen} />
    </>
  );
}
