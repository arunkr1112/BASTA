import type { ColumnDef } from '@tanstack/react-table';
import { Coins } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useDues } from '@/features/fees/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { useAllocations, useTransportLookup } from '@/features/transport/hooks';
import { FEE_SLABS, SLAB_FEE, type TransportAllocation } from '@/features/transport/types';
import { SLAB_DISTANCE_BAND, TRANSPORT_EYEBROW } from '@/features/transport/utils';
import { formatINR } from '@/lib/format';

const TRANSPORT_HEAD_ID = 'fh_transport';

interface FeeRow {
  allocation: TransportAllocation;
  status: 'Due' | 'Paid';
  due: number;
}

export function TransportFeesPage() {
  const perms = usePermissions();
  const allocations = useAllocations({ status: 'Active' });
  const dues = useDues();
  const studentsLookup = useStudentsLookup();
  const academics = useAcademicsLookup();
  const lookup = useTransportLookup();

  const rows = useMemo<FeeRow[]>(() => {
    const duesByStudent = new Map((dues.data ?? []).map((d) => [d.studentId, d]));
    return (allocations.data ?? []).map((a) => {
      const studentDues = duesByStudent.get(a.studentId);
      const transportEntries = (studentDues?.entries ?? []).filter((e) => e.feeHeadId === TRANSPORT_HEAD_ID);
      const due = transportEntries.reduce((sum, e) => sum + Math.max(0, e.amount - e.concession - e.paid), 0);
      return { allocation: a, status: transportEntries.length ? 'Due' : 'Paid', due };
    });
  }, [allocations.data, dues.data]);

  const revenue = useMemo(() => (allocations.data ?? []).reduce((a, x) => a + x.monthlyFee, 0), [allocations.data]);
  const duesTotal = useMemo(() => rows.reduce((a, r) => a + r.due, 0), [rows]);
  const duesCount = useMemo(() => rows.filter((r) => r.status === 'Due').length, [rows]);

  const columns = useMemo<ColumnDef<FeeRow>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (r) => studentsLookup.name(r.allocation.studentId),
        cell: ({ row }) => {
          const s = studentsLookup.get(row.original.allocation.studentId);
          return <PersonCell name={s?.name ?? row.original.allocation.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'class', header: 'Class', accessorFn: (r) => academics.sectionLabel(studentsLookup.get(r.allocation.studentId)?.sectionId), size: 100 },
      { id: 'route', header: 'Route', accessorFn: (r) => lookup.routeName(r.allocation.routeId), size: 150 },
      { id: 'stop', header: 'Stop', accessorFn: (r) => lookup.stopName(r.allocation.stopId), size: 150 },
      { id: 'slab', header: 'Slab', cell: ({ row }) => <Badge variant="secondary">{row.original.allocation.slab}</Badge>, size: 90 },
      { id: 'fee', header: 'Monthly fee', accessorFn: (r) => r.allocation.monthlyFee, cell: ({ getValue }) => formatINR(getValue<number>()), size: 110 },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (r) => r.status,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <StatusBadge status={row.original.status} />
            {row.original.status === 'Due' ? <span className="text-xs text-muted-foreground">{formatINR(row.original.due)}</span> : null}
          </div>
        ),
        size: 160,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Due' && perms.has('fees:collect') ? (
            <div className="flex justify-end">
              <Button asChild size="sm" variant="outline">
                <Link to={`/finance/collect?student=${row.original.allocation.studentId}`} onClick={(e) => e.stopPropagation()}>
                  <Coins /> Collect
                </Link>
              </Button>
            </div>
          ) : null,
      },
    ],
    [studentsLookup, academics, lookup, perms],
  );

  if (allocations.isError || dues.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void allocations.refetch();
          void dues.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader eyebrow={TRANSPORT_EYEBROW} title="Transport Fees" description="Fee slabs by distance band and per-student transport fee status." />

      <StatGrid className="mb-4">
        <StatCard label="Monthly transport revenue" value={formatINR(revenue)} hint={`${allocations.data?.length ?? 0} active allocations`} icon={Coins} tone="success" testId="stat-transport-revenue" />
        <StatCard label="Students with dues" value={duesCount} hint={duesTotal ? formatINR(duesTotal) : undefined} tone={duesCount ? 'warning' : 'default'} testId="stat-transport-dues" />
      </StatGrid>

      <Section title="Fee slabs" description="Monthly fee by distance band" className="mb-4">
        <ul className="grid gap-2 sm:grid-cols-3">
          {FEE_SLABS.map((slab) => (
            <li key={slab} className="rounded-xl border border-line p-3">
              <div className="text-sm font-medium">{slab}</div>
              <div className="text-xs text-muted-foreground">{SLAB_DISTANCE_BAND[slab]}</div>
              <div className="mt-1 font-display text-lg font-semibold tabular">{formatINR(SLAB_FEE[slab])}/mo</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Student-wise transport fees">
        <DataTable
          columns={columns}
          data={rows}
          loading={allocations.isLoading || dues.isLoading}
          searchPlaceholder="Search students"
          getRowId={(r) => r.allocation.id}
          emptyTitle="No active transport allocations"
          testId="transport-fees-table"
        />
      </Section>
    </>
  );
}
