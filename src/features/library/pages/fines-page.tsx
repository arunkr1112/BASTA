import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ReasonDialog } from '@/features/library/components/reason-dialog';
import { RulesEditor } from '@/features/library/components/rules-editor';
import { useBooks, useLibraryMembers, useLibraryMutations, useLibraryRules, useLibraryStats, useLoans } from '@/features/library/hooks';
import type { Loan } from '@/features/library/types';
import { daysOverdue, outstandingFine } from '@/features/library/utils';
import { formatINR } from '@/lib/format';
import { BookX, Coins, Wallet } from 'lucide-react';

interface FineRow {
  loan: Loan;
  memberName: string;
  bookTitle: string;
  daysLate: number;
  fine: number;
}

export function FinesPage() {
  const perms = usePermissions();
  const canCollect = perms.has('library:return') || perms.has('library:issue');
  const canWaive = perms.has('library:report');
  const canEditRules = perms.has('library:catalogue');

  const stats = useLibraryStats();
  const rules = useLibraryRules();
  const loans = useLoans();
  const books = useBooks();
  const members = useLibraryMembers();
  const { collectFine, waiveFine } = useLibraryMutations();
  const [waiving, setWaiving] = useState<Loan>();

  const bookById = useMemo(() => new Map((books.data ?? []).map((b) => [b.id, b])), [books.data]);
  const memberById = useMemo(() => new Map((members.data ?? []).map((m) => [m.id, m])), [members.data]);

  const rows = useMemo<FineRow[]>(() => {
    const r = rules.data;
    return (loans.data ?? [])
      .filter((l) => l.status === 'Lost' || (l.fine > 0 && !l.finePaid && !l.fineWaived))
      .map((loan) => ({
        loan,
        memberName: memberById.get(loan.memberId)?.name ?? loan.memberId,
        bookTitle: bookById.get(loan.bookId)?.title ?? loan.bookId,
        daysLate: daysOverdue(loan),
        fine: r ? outstandingFine(loan, r) : loan.fine,
      }));
  }, [loans.data, bookById, memberById, rules.data]);

  const columns = useMemo<ColumnDef<FineRow>[]>(
    () => [
      { accessorKey: 'memberName', header: 'Member', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'bookTitle', header: 'Book' },
      {
        id: 'daysLate',
        header: 'Days overdue',
        accessorFn: (r) => r.daysLate,
        cell: ({ getValue }) => <span className="tabular">{getValue<number>() || '—'}</span>,
        size: 110,
      },
      {
        id: 'fine',
        header: 'Fine',
        accessorFn: (r) => r.fine,
        cell: ({ getValue }) => <span className="tabular font-medium text-destructive">{formatINR(getValue<number>())}</span>,
        size: 100,
      },
      { id: 'status', header: 'Status', accessorFn: (r) => r.loan.status, cell: ({ row }) => <StatusBadge status={row.original.loan.status} />, size: 100 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 190,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {canCollect ? (
              <Button
                size="sm"
                disabled={!row.original.fine || collectFine.isPending}
                onClick={(e) => {
                  e.stopPropagation();
                  collectFine.mutate(row.original.loan.id);
                }}
                data-testid="collect-fine"
              >
                Collect fine
              </Button>
            ) : null}
            {canWaive ? (
              <Button
                size="sm"
                variant="outline"
                disabled={!row.original.fine}
                onClick={(e) => {
                  e.stopPropagation();
                  setWaiving(row.original.loan);
                }}
                data-testid="waive-fine"
              >
                Waive
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [canCollect, canWaive, collectFine],
  );

  if (loans.isError || stats.isError) return <ErrorState onRetry={() => { loans.refetch(); stats.refetch(); }} />;

  return (
    <>
      <PageHeader eyebrow="Library" title="Fines & Lost Books" description="Collect or waive outstanding fines, and review books marked lost." />

      <StatGrid className="mb-6">
        <StatCard label="Fines pending" value={formatINR(stats.data?.finesPending ?? 0)} icon={Coins} tone={stats.data?.finesPending ? 'warning' : 'success'} testId="stat-fines-pending" />
        <StatCard label="Collected this month" value={formatINR(stats.data?.finesCollectedThisMonth ?? 0)} icon={Wallet} testId="stat-fines-collected" />
        <StatCard label="Lost books" value={stats.data?.lost ?? 0} icon={BookX} tone={stats.data?.lost ? 'warning' : 'default'} testId="stat-lost-books" />
      </StatGrid>

      <Section title="Outstanding fines & lost books" description={`${rows.length} loan${rows.length === 1 ? '' : 's'} need attention`} className="mb-6">
        <DataTable
          columns={columns}
          data={rows}
          loading={loans.isLoading || books.isLoading || members.isLoading}
          getRowId={(r) => r.loan.id}
          emptyTitle="Nothing outstanding"
          emptyDescription="No fines are pending and no books are marked lost."
          testId="fines-table"
          initialSorting={[{ id: 'fine', desc: true }]}
        />
      </Section>

      {rules.data ? <RulesEditor rules={rules.data} canEdit={canEditRules} key={rules.dataUpdatedAt} /> : null}

      <ReasonDialog
        open={!!waiving}
        onOpenChange={(o) => !o && setWaiving(undefined)}
        title="Waive this fine?"
        description={waiving ? `${formatINR(outstandingFine(waiving, rules.data ?? { finePerDay: 0, maxFine: 0 }))} will be written off.` : undefined}
        confirmLabel="Waive fine"
        destructive
        loading={waiveFine.isPending}
        testId="waive-fine-reason"
        onConfirm={async () => {
          if (!waiving) return;
          await waiveFine.mutateAsync(waiving.id);
        }}
      />
    </>
  );
}
