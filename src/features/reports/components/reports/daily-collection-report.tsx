import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCollectionSummary, useReceipts } from '@/features/fees/hooks';
import type { Receipt } from '@/features/fees/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatINR, formatPercent } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface ModeRow {
  mode: string;
  amount: number;
  share: number;
}

export function DailyCollectionReport() {
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const summary = useCollectionSummary(date);
  const receipts = useReceipts({ date });
  const studentsLookup = useStudentsLookup();

  const modeRows = useMemo<ModeRow[]>(() => {
    const total = summary.data?.total ?? 0;
    return Object.entries(summary.data?.byMode ?? {})
      .filter(([, amount]) => amount > 0)
      .map(([mode, amount]) => ({ mode, amount, share: total ? Math.round((amount / total) * 1000) / 10 : 0 }))
      .sort((a, b) => b.amount - a.amount);
  }, [summary.data]);

  const modeColumns = useMemo<ColumnDef<ModeRow>[]>(
    () => [
      { accessorKey: 'mode', header: 'Mode' },
      { id: 'amount', header: 'Amount', accessorFn: (r) => r.amount, cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span> },
      { id: 'share', header: '% of day', accessorFn: (r) => r.share, cell: ({ getValue }) => formatPercent(getValue<number>(), 1) },
    ],
    [],
  );

  const receiptColumns = useMemo<ColumnDef<Receipt>[]>(
    () => [
      { accessorKey: 'receiptNo', header: 'Receipt no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 120 },
      { id: 'student', header: 'Student', accessorFn: (r) => studentsLookup.name(r.studentId) },
      { accessorKey: 'mode', header: 'Mode', size: 90 },
      { id: 'amount', header: 'Amount', accessorFn: (r) => r.amount, cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'time', header: 'Time', size: 90 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
    ],
    [studentsLookup],
  );

  const exportCsv = () => {
    downloadCsv(
      `daily-collection-${date}`,
      ['Receipt no', 'Student', 'Mode', 'Amount', 'Time', 'Status'],
      (receipts.data ?? []).map((r) => [r.receiptNo, studentsLookup.name(r.studentId), r.mode, r.amount, r.time, r.status]),
    );
  };

  if (summary.isError || receipts.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void summary.refetch();
          void receipts.refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Label htmlFor="collection-date">Date</Label>
          <Input id="collection-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-[160px]" />
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!receipts.data?.length}>
          <Download /> Export CSV
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {summary.data ? (
          <>
            Total collected <span className="font-medium text-foreground">{formatINR(summary.data.total)}</span> across {summary.data.count} receipt{summary.data.count === 1 ? '' : 's'}.
          </>
        ) : null}
      </p>
      <DataTable
        columns={modeColumns}
        data={modeRows}
        loading={summary.isLoading}
        searchable={false}
        paginate={false}
        getRowId={(r) => r.mode}
        emptyTitle="No collections on this date"
        testId="report-daily-collection-mode"
      />
      <Section title="Receipts" description="Individual receipts issued on this date" contentClassName="p-0">
        <DataTable
          columns={receiptColumns}
          data={receipts.data ?? []}
          loading={receipts.isLoading}
          searchable={false}
          getRowId={(r) => r.id}
          emptyTitle="No receipts on this date"
          testId="report-daily-collection-receipts"
        />
      </Section>
    </div>
  );
}
