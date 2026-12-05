import type { ColumnDef } from '@tanstack/react-table';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { IssueDesk } from '@/features/library/components/issue-desk';
import { ReturnDesk } from '@/features/library/components/return-desk';
import { useBooks, useLibraryMembers, useLoans } from '@/features/library/hooks';
import type { Loan } from '@/features/library/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { formatDate, formatINR } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface TodayRow {
  loan: Loan;
  kind: 'Issued' | 'Returned';
  title: string;
  accNo: string;
  member: string;
  by: string;
}

export function CirculationPage() {
  const perms = usePermissions();
  const [params, setParams] = useSearchParams();
  const overdueOnly = params.get('status') === 'Overdue';
  const setOverdueOnly = useCallback(
    (v: boolean) => {
      setParams(
        (p) => {
          const next = new URLSearchParams(p);
          if (v) next.set('status', 'Overdue');
          else next.delete('status');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const loans = useLoans();
  const books = useBooks();
  const members = useLibraryMembers();
  const staff = useStaffLookup();

  const today = useMemo<TodayRow[]>(() => {
    const bookById = new Map((books.data ?? []).map((b) => [b.id, b]));
    const memberById = new Map((members.data ?? []).map((m) => [m.id, m]));
    const rows: TodayRow[] = [];
    for (const loan of loans.data ?? []) {
      const base = { loan, title: bookById.get(loan.bookId)?.title ?? loan.bookId, accNo: bookById.get(loan.bookId)?.accNo ?? '—', member: memberById.get(loan.memberId)?.name ?? loan.memberId, by: staff.name(loan.issuedBy) };
      if (loan.issuedOn === DEMO_TODAY_ISO) rows.push({ ...base, kind: 'Issued' });
      if (loan.returnedOn === DEMO_TODAY_ISO) rows.push({ ...base, kind: 'Returned' });
    }
    return rows.sort((a, b) => b.loan.updatedAt.localeCompare(a.loan.updatedAt));
  }, [loans.data, books.data, members.data, staff]);

  const columns = useMemo<ColumnDef<TodayRow>[]>(
    () => [
      { accessorKey: 'kind', header: 'Action', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { accessorKey: 'accNo', header: 'Acc no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 100 },
      { accessorKey: 'title', header: 'Book', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'member', header: 'Member' },
      { id: 'due', header: 'Due', accessorFn: (r) => r.loan.dueOn, cell: ({ row }) => formatDate(row.original.loan.dueOn), size: 110 },
      {
        id: 'fine',
        header: 'Fine',
        accessorFn: (r) => (r.kind === 'Returned' ? r.loan.fine : 0),
        cell: ({ row }) => (row.original.kind === 'Returned' && row.original.loan.fine ? <span className="text-destructive tabular">{formatINR(row.original.loan.fine)}</span> : <span className="text-muted-foreground">—</span>),
        size: 90,
      },
      { accessorKey: 'by', header: 'Issued by', size: 140 },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Issue & Return"
        description={`Circulation desk for ${formatDate(DEMO_TODAY_ISO)}. Issue on the left, return or renew on the right.`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <IssueDesk canIssue={perms.has('library:issue')} />
        <ReturnDesk canReturn={perms.has('library:return')} overdueOnly={overdueOnly} onOverdueOnlyChange={setOverdueOnly} />
      </div>

      <Section title="Today's transactions" description={`${today.length} issue${today.length === 1 ? '' : 's'} and returns recorded today`} className="mt-4">
        <DataTable
          columns={columns}
          data={today}
          loading={loans.isLoading || books.isLoading || members.isLoading}
          searchable={false}
          getRowId={(r) => `${r.loan.id}-${r.kind}`}
          emptyTitle="Nothing issued or returned yet today"
          pageSize={10}
          testId="today-transactions"
        />
      </Section>
    </>
  );
}
