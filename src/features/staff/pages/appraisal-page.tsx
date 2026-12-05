import type { ColumnDef } from '@tanstack/react-table';
import { Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { AppraisalDialog } from '@/features/staff/components/appraisal-dialog';
import { useAppraisals, useStaffLookup } from '@/features/staff/hooks';
import type { Appraisal } from '@/features/staff/types';

export function AppraisalPage() {
  const perms = usePermissions();
  const appraisals = useAppraisals();
  const staffLookup = useStaffLookup();
  const [editing, setEditing] = useState<Appraisal | null>(null);
  const canEdit = perms.has('staff:edit');

  const rows = useMemo(() => appraisals.data ?? [], [appraisals.data]);
  const stats = useMemo(() => {
    const rated = rows.filter((a) => a.rating !== undefined);
    return {
      total: rows.length,
      selfPending: rows.filter((a) => !a.selfReviewDone).length,
      managerPending: rows.filter((a) => !a.managerReviewDone).length,
      avgRating: rated.length ? (rated.reduce((s, a) => s + (a.rating ?? 0), 0) / rated.length).toFixed(1) : '—',
      trainings: rows.reduce((s, a) => s + a.trainings.length, 0),
    };
  }, [rows]);

  const columns = useMemo<ColumnDef<Appraisal>[]>(
    () => [
      {
        id: 'staff',
        header: 'Staff member',
        accessorFn: (a) => staffLookup.name(a.staffId),
        cell: ({ row }) => {
          const s = staffLookup.get(row.original.staffId);
          return <PersonCell name={s?.name ?? row.original.staffId} sub={s ? `${s.designation} · ${s.department}` : undefined} />;
        },
      },
      { accessorKey: 'cycle', header: 'Cycle', size: 100 },
      { id: 'self', header: 'Self review', accessorFn: (a) => (a.selfReviewDone ? 1 : 0), cell: ({ row }) => <StatusBadge status={row.original.selfReviewDone ? 'Done' : 'Pending'} />, size: 110 },
      { id: 'manager', header: 'Manager review', accessorFn: (a) => (a.managerReviewDone ? 1 : 0), cell: ({ row }) => <StatusBadge status={row.original.managerReviewDone ? 'Done' : 'Pending'} />, size: 130 },
      { accessorKey: 'rating', header: 'Rating', cell: ({ getValue }) => { const r = getValue<number | undefined>(); return <span className="tabular">{r !== undefined ? `${r} / 5` : '—'}</span>; }, size: 90 },
      { accessorKey: 'incrementPct', header: 'Increment', cell: ({ getValue }) => { const r = getValue<number | undefined>(); return <span className="tabular">{r !== undefined ? `${r}%` : '—'}</span>; }, size: 100 },
      { id: 'trainings', header: 'Trainings', accessorFn: (a) => a.trainings.length, cell: ({ row }) => { const t = row.original.trainings; const certs = t.filter((x) => x.certificateUploaded).length; return <span>{t.length}{t.length ? <span className="text-xs text-muted-foreground"> · {certs} cert</span> : null}</span>; }, size: 100 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }) => (
                <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setEditing(row.original); }} aria-label={`Edit appraisal for ${staffLookup.name(row.original.staffId)}`}>
                  <Pencil /> Edit
                </Button>
              ),
              size: 90,
            } satisfies ColumnDef<Appraisal>,
          ]
        : []),
    ],
    [staffLookup, canEdit],
  );

  if (appraisals.isError) return <ErrorState onRetry={() => appraisals.refetch()} />;

  return (
    <>
      <PageHeader eyebrow="Teachers & Staff" title="Appraisal & Training" description="Annual review cycle: self review, manager review, rating and increment. Trainings attended are tracked per staff member." />

      <StatGrid className="mb-6">
        <StatCard label="In cycle" value={stats.total} />
        <StatCard label="Self reviews pending" value={stats.selfPending} tone={stats.selfPending ? 'warning' : 'success'} />
        <StatCard label="Manager reviews pending" value={stats.managerPending} tone={stats.managerPending ? 'warning' : 'success'} />
        <StatCard label="Average rating" value={stats.avgRating} hint={`${stats.trainings} trainings logged`} />
      </StatGrid>

      <DataTable
        columns={columns}
        data={rows}
        loading={appraisals.isLoading || !staffLookup.ready}
        searchPlaceholder="Search staff"
        onRowClick={canEdit ? (a) => setEditing(a) : undefined}
        getRowId={(a) => a.id}
        emptyTitle="No appraisals in this cycle"
        testId="appraisals-table"
        pageSize={25}
      />

      <AppraisalDialog appraisal={editing} staffName={editing ? staffLookup.name(editing.staffId) : ''} onClose={() => setEditing(null)} />
    </>
  );
}
