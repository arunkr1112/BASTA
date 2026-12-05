import { format } from 'date-fns';
import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePayrollRuns, useStaffLookup } from '@/features/staff/hooks';
import type { PayrollLine } from '@/features/staff/types';
import { downloadCsv } from '@/lib/csv';
import { formatINR } from '@/lib/format';

function monthLabel(month: string) {
  return format(new Date(`${month}-01`), 'MMMM yyyy');
}

export function PayrollSummaryReport() {
  const runs = usePayrollRuns();
  const staffLookup = useStaffLookup();
  const sortedRuns = useMemo(() => (runs.data ?? []).slice().sort((a, b) => b.month.localeCompare(a.month)), [runs.data]);
  const [month, setMonth] = useState<string>();
  const activeMonth = month ?? sortedRuns[0]?.month;
  const run = sortedRuns.find((r) => r.month === activeMonth);

  const columns = useMemo<ColumnDef<PayrollLine>[]>(
    () => [
      { id: 'staff', header: 'Staff', accessorFn: (l) => staffLookup.name(l.staffId) },
      { id: 'gross', header: 'Gross', accessorFn: (l) => l.gross, cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 100 },
      { accessorKey: 'pf', header: 'PF', cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 90 },
      { accessorKey: 'esi', header: 'ESI', cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 90 },
      { accessorKey: 'tds', header: 'TDS', cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 90 },
      { accessorKey: 'lopDays', header: 'LOP days', size: 90 },
      { id: 'net', header: 'Net pay', accessorFn: (l) => l.net, cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 110 },
    ],
    [staffLookup],
  );

  const exportCsv = () => {
    if (!run) return;
    downloadCsv(
      `payroll-summary-${run.month}`,
      ['Staff', 'Gross', 'PF', 'ESI', 'TDS', 'LOP days', 'LOP amount', 'Net pay'],
      run.lines.map((l) => [staffLookup.name(l.staffId), l.gross, l.pf, l.esi, l.tds, l.lopDays, l.lopAmount, l.net]),
    );
  };

  if (runs.isError) return <ErrorState onRetry={() => runs.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Select value={activeMonth} onValueChange={setMonth}>
            <SelectTrigger className="w-[180px]" aria-label="Payroll month">
              <SelectValue placeholder="Select month" />
            </SelectTrigger>
            <SelectContent>
              {sortedRuns.map((r) => (
                <SelectItem key={r.id} value={r.month}>
                  {monthLabel(r.month)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {run ? <StatusBadge status={run.status} /> : null}
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!run?.lines.length}>
          <Download /> Export CSV
        </Button>
      </div>
      {!sortedRuns.length ? (
        <EmptyState compact title="No payroll runs yet" description="Generate a payroll run from Staff → Payroll." />
      ) : (
        <DataTable
          columns={columns}
          data={run?.lines ?? []}
          loading={runs.isLoading}
          searchPlaceholder="Search staff"
          getRowId={(l) => l.staffId}
          emptyTitle="No payroll lines"
          testId="report-payroll-summary"
        />
      )}
    </div>
  );
}
