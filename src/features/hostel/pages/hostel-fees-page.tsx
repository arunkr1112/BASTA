import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { Coins, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useHostelAllocations, useHostelBlocks, useHostelFees, useHostelMutations, useHostelRooms } from '@/features/hostel/hooks';
import { HOSTEL_PLANS, type HostelAllocation, type HostelFeeLine } from '@/features/hostel/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatINR } from '@/lib/format';

const ANY = '__any__';

export function HostelFeesPage() {
  const perms = usePermissions();
  const canManage = perms.has('hostel:allot');
  const [statusFilter, setStatusFilter] = useState<'unpaid' | 'paid'>();

  const fees = useHostelFees();
  const allocations = useHostelAllocations();
  const rooms = useHostelRooms();
  const blocks = useHostelBlocks();
  const studentsLookup = useStudentsLookup();
  const { payFee } = useHostelMutations();

  const blockById = useMemo(() => new Map((blocks.data ?? []).map((b) => [b.id, b])), [blocks.data]);
  const roomById = useMemo(() => new Map((rooms.data ?? []).map((r) => [r.id, r])), [rooms.data]);
  const allocByStudent = useMemo(() => {
    const map = new Map<string, HostelAllocation>();
    for (const a of allocations.data ?? []) {
      if (!map.has(a.studentId) || a.status === 'Active') map.set(a.studentId, a);
    }
    return map;
  }, [allocations.data]);

  const { totalDues, totalCollected } = useMemo(() => {
    let dues = 0;
    let collected = 0;
    for (const f of fees.data ?? []) {
      if (f.paid) collected += f.amount;
      else dues += f.amount;
    }
    return { totalDues: dues, totalCollected: collected };
  }, [fees.data]);

  const rows = useMemo(() => (fees.data ?? []).filter((f) => (statusFilter === 'unpaid' ? !f.paid : statusFilter === 'paid' ? f.paid : true)), [fees.data, statusFilter]);

  const columns = useMemo<ColumnDef<HostelFeeLine>[]>(
    () => [
      { id: 'student', header: 'Student', accessorFn: (f) => studentsLookup.name(f.studentId), cell: ({ row }) => <PersonCell name={studentsLookup.name(row.original.studentId)} /> },
      {
        id: 'block',
        header: 'Block / Room',
        cell: ({ row }) => {
          const alloc = allocByStudent.get(row.original.studentId);
          const room = alloc ? roomById.get(alloc.roomId) : undefined;
          const block = room ? blockById.get(room.blockId) : undefined;
          return <span className="text-sm">{block ? `${block.name} · Room ${room?.number}` : '—'}</span>;
        },
      },
      {
        id: 'plan',
        header: 'Plan',
        accessorFn: (f) => allocByStudent.get(f.studentId)?.plan ?? '—',
      },
      { accessorKey: 'amount', header: 'Monthly amount', cell: ({ getValue }) => formatINR(getValue<number>()), size: 130 },
      { id: 'month', header: 'Month', cell: ({ row }) => format(new Date(`${row.original.month}-01T00:00:00`), 'MMM yyyy'), size: 100 },
      {
        id: 'paid',
        header: 'Status',
        cell: ({ row }) => (
          <span className={row.original.paid ? 'text-teal-ink' : 'text-destructive'}>{row.original.paid ? `Paid${row.original.paidOn ? ` · ${format(new Date(row.original.paidOn), 'dd MMM')}` : ''}` : 'Due'}</span>
        ),
        size: 140,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: HostelFeeLine } }) =>
                row.original.paid ? null : (
                  <Button size="sm" loading={payFee.isPending} onClick={() => payFee.mutate(row.original.id)}>
                    Collect
                  </Button>
                ),
              size: 100,
            } satisfies ColumnDef<HostelFeeLine>,
          ]
        : []),
    ],
    [studentsLookup, allocByStudent, roomById, blockById, canManage, payFee],
  );

  if (fees.isError) return <ErrorState onRetry={() => fees.refetch()} />;

  return (
    <>
      <PageHeader eyebrow="Hostel" title="Hostel Fees" description="Boarding plans and monthly hostel fee collection." />

      <StatGrid className="mb-6">
        <StatCard label="Total dues" value={formatINR(totalDues)} hint="Unpaid hostel fee lines" icon={Wallet} tone={totalDues ? 'warning' : 'success'} testId="stat-hostel-dues" />
        <StatCard label="Collected" value={formatINR(totalCollected)} hint="Paid hostel fee lines" icon={Coins} tone="success" testId="stat-hostel-collected" />
      </StatGrid>

      <Section title="Fee plans" className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(HOSTEL_PLANS).map(([name, amount]) => (
            <div key={name} className="rounded-2xl border border-line bg-card p-4">
              <div className="font-medium">{name}</div>
              <div className="font-display text-xl font-semibold tabular">{formatINR(amount)}<span className="ml-1 text-sm font-normal text-muted-foreground">/month</span></div>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Boarder-wise fees"
        actions={
          <Select value={statusFilter ?? ANY} onValueChange={(v) => setStatusFilter(v === ANY ? undefined : (v as 'unpaid' | 'paid'))}>
            <SelectTrigger className="w-[140px]" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All</SelectItem>
              <SelectItem value="unpaid">Unpaid</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        }
      >
        <DataTable columns={columns} data={rows} loading={fees.isLoading || allocations.isLoading} searchPlaceholder="Search boarders" getRowId={(f) => f.id} emptyTitle="No hostel fee lines" testId="hostel-fees-table" />
      </Section>
    </>
  );
}
