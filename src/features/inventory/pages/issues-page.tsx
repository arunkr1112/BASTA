import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { IssueDialog } from '@/features/inventory/components/issue-dialog';
import { ReturnDialog } from '@/features/inventory/components/return-dialog';
import { useItems, useStockIssues } from '@/features/inventory/hooks';
import type { StockIssue } from '@/features/inventory/types';
import { formatDate } from '@/lib/format';

function issueStatus(issue: StockIssue): string {
  if (issue.returnedQty <= 0) return 'Issued';
  if (issue.returnedQty >= issue.qty) return 'Returned';
  return 'Partially returned';
}

export function IssuesPage() {
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [returning, setReturning] = useState<StockIssue>();

  const issues = useStockIssues();
  const items = useItems();

  const itemName = useMemo(() => new Map((items.data ?? []).map((i) => [i.id, i.name])), [items.data]);

  const columns = useMemo<ColumnDef<StockIssue>[]>(
    () => [
      { id: 'item', header: 'Item', accessorFn: (i) => itemName.get(i.itemId) ?? '—', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'qty', header: 'Qty', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 80 },
      { accessorKey: 'issuedTo', header: 'Issued to' },
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (i) => issueStatus(i),
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
        size: 150,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 100,
        cell: ({ row }) =>
          row.original.returnedQty < row.original.qty ? (
            <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <Button variant="outline" size="sm" onClick={() => setReturning(row.original)} data-testid="issue-record-return">
                <Undo2 /> Return
              </Button>
            </div>
          ) : null,
      },
    ],
    [itemName],
  );

  if (issues.isError) return <ErrorState onRetry={() => issues.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Assets"
        title="Issues & Returns"
        description="Track stock issued to staff and departments, and record returns."
        actions={
          <Button onClick={() => setIssueDialogOpen(true)} data-testid="add-issue">
            <Plus /> Issue item
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={issues.data ?? []}
        loading={issues.isLoading}
        searchPlaceholder="Search issues"
        getRowId={(i) => i.id}
        emptyTitle="No stock issued yet"
        emptyDescription="Issue an item to a staff member or department to get started."
        testId="issues-table"
        initialSorting={[{ id: 'date', desc: true }]}
      />

      <IssueDialog open={issueDialogOpen} onOpenChange={setIssueDialogOpen} />
      <ReturnDialog open={!!returning} issue={returning} itemName={returning ? itemName.get(returning.itemId) : undefined} onOpenChange={(open) => !open && setReturning(undefined)} />
    </>
  );
}
