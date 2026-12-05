import type { ColumnDef } from '@tanstack/react-table';
import { Banknote, CheckCircle2, Download, FileText, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { usePayrollRuns, useStaffLookup, useStaffMutations } from '@/features/staff/hooks';
import type { PayrollLine, PayrollRun } from '@/features/staff/types';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

type MoneyKey = Exclude<keyof PayrollLine, 'staffId'>;
const sum = (lines: PayrollLine[], key: MoneyKey) => lines.reduce((a, l) => a + l[key], 0);

/** yyyy-MM one month after the given yyyy-MM. */
function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return DEMO_TODAY_ISO.slice(0, 7);
  const d = new Date(Date.UTC(y, m, 1));
  return d.toISOString().slice(0, 7);
}

export function PayrollPage() {
  const perms = usePermissions();
  const runs = usePayrollRuns();
  const staffLookup = useStaffLookup();
  const { generatePayroll, processPayroll, markPayrollPaid } = useStaffMutations();

  const [selectedId, setSelectedId] = useState<string>();
  const [processOpen, setProcessOpen] = useState(false);
  const [paidOpen, setPaidOpen] = useState(false);
  const [draftMonth, setDraftMonth] = useState<string>();

  const sorted = runs.data ?? [];
  const selected = sorted.find((r) => r.id === selectedId) ?? sorted[0];
  const suggestedMonth = sorted.length ? nextMonth(sorted[0]!.month) : DEMO_TODAY_ISO.slice(0, 7);
  const month = draftMonth ?? suggestedMonth;
  const monthTaken = sorted.some((r) => r.month === month);

  const totals = useMemo(() => {
    const lines = selected?.lines ?? [];
    return { gross: sum(lines, 'gross'), net: sum(lines, 'net'), pf: sum(lines, 'pf'), esi: sum(lines, 'esi'), tds: sum(lines, 'tds'), lop: sum(lines, 'lopAmount') };
  }, [selected]);

  const runColumns = useMemo<ColumnDef<PayrollRun>[]>(
    () => [
      { accessorKey: 'month', header: 'Month', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>, size: 100 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { id: 'staff', header: 'Staff', accessorFn: (r) => r.lines.length, size: 80 },
      { id: 'gross', header: 'Gross', accessorFn: (r) => sum(r.lines, 'gross'), cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span> },
      { id: 'net', header: 'Net', accessorFn: (r) => sum(r.lines, 'net'), cell: ({ getValue }) => <span className="font-semibold tabular">{formatINR(getValue<number>())}</span> },
      { id: 'processedBy', header: 'Processed by', accessorFn: (r) => r.processedBy ?? '', cell: ({ row }) => (row.original.processedBy ? <span>{row.original.processedBy}<span className="block text-xs text-muted-foreground">{formatDate(row.original.processedOn)}</span></span> : <span className="text-muted-foreground">—</span>) },
    ],
    [],
  );

  const lineRows = (run: PayrollRun) =>
    run.lines.map((l) => {
      const s = staffLookup.get(l.staffId);
      return { ...l, empCode: s?.empCode ?? l.staffId, name: s?.name ?? l.staffId, designation: s?.designation ?? '', bank: s?.bankMasked ?? '' };
    });

  const exportLines = (run: PayrollRun) =>
    downloadCsv(
      `payroll-${run.month}`,
      ['Emp code', 'Name', 'Designation', 'Gross', 'PF', 'ESI', 'TDS', 'LOP days', 'LOP amount', 'Net'],
      lineRows(run).map((l) => [l.empCode, l.name, l.designation, l.gross, l.pf, l.esi, l.tds, l.lopDays, l.lopAmount, l.net]),
    );

  const exportPayslips = (run: PayrollRun) =>
    downloadCsv(
      `payslips-${run.month}`,
      ['Month', 'Emp code', 'Name', 'Designation', 'Basic', 'HRA', 'DA', 'Allowances', 'Gross', 'PF', 'ESI', 'TDS', 'LOP', 'Net pay'],
      lineRows(run).map((l) => {
        const s = staffLookup.get(l.staffId);
        return [run.month, l.empCode, l.name, l.designation, s?.salary.basic, s?.salary.hra, s?.salary.da, s?.salary.allowances, l.gross, l.pf, l.esi, l.tds, l.lopAmount, l.net];
      }),
    );

  const exportBankAdvice = (run: PayrollRun) =>
    downloadCsv(
      `bank-advice-${run.month}`,
      ['Emp code', 'Beneficiary', 'Account (masked)', 'Amount', 'Narration'],
      lineRows(run).map((l) => [l.empCode, l.name, l.bank, l.net, `Salary ${run.month}`]),
    );

  if (!perms.has('staff:payroll')) return <ErrorState title="Payroll access required" description="Your role is missing staff:payroll." />;
  if (runs.isError) return <ErrorState onRetry={() => runs.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Payroll"
        description="Monthly runs move Draft → Processed → Paid. Deductions follow the demo PF / ESI / TDS rules; LOP is derived from absences."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="draft-month" className="sr-only">Month</Label>
            <Input id="draft-month" type="month" value={month} onChange={(e) => setDraftMonth(e.target.value)} className="w-[160px]" aria-label="Payroll month" />
            <Button onClick={() => generatePayroll.mutate(month)} loading={generatePayroll.isPending} disabled={monthTaken || !month} data-testid="payroll-generate" title={monthTaken ? `A run for ${month} already exists` : undefined}>
              <Plus /> Generate draft
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
        <Section title="Payroll runs" description="Select a run to see its lines.">
          <DataTable
            columns={runColumns}
            data={sorted}
            loading={runs.isLoading}
            searchable={false}
            paginate={false}
            onRowClick={(r) => setSelectedId(r.id)}
            getRowId={(r) => r.id}
            rowClassName={(row) => (row.original.id === selected?.id ? 'bg-teal-soft/40' : undefined)}
            emptyTitle="No payroll runs yet"
            emptyDescription="Generate a draft for the current month to get started."
            testId="payroll-runs"
          />
        </Section>

        <div className="space-y-4">
          {selected ? (
            <>
              <StatGrid>
                <StatCard label="Gross" value={formatINR(totals.gross)} hint={`${selected.lines.length} staff`} />
                <StatCard label="Deductions" value={formatINR(totals.pf + totals.esi + totals.tds)} hint={`PF ${formatINR(totals.pf)} · TDS ${formatINR(totals.tds)}`} />
                <StatCard label="LOP" value={formatINR(totals.lop)} tone={totals.lop ? 'warning' : 'default'} />
                <StatCard label="Net payable" value={formatINR(totals.net)} tone="success" />
              </StatGrid>

              <Section
                title={`${selected.month} · ${selected.status}`}
                description={selected.processedBy ? `Processed by ${selected.processedBy} on ${formatDate(selected.processedOn)}.` : 'Draft — review the lines before processing.'}
                actions={
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => exportLines(selected)}>
                      <Download /> CSV
                    </Button>
                    {selected.status === 'Draft' ? (
                      <Button size="sm" onClick={() => setProcessOpen(true)} data-testid="payroll-process">
                        <CheckCircle2 /> Process
                      </Button>
                    ) : null}
                    {selected.status === 'Processed' ? (
                      <Button size="sm" onClick={() => setPaidOpen(true)} data-testid="payroll-mark-paid">
                        <Banknote /> Mark paid
                      </Button>
                    ) : null}
                    {selected.status !== 'Draft' ? (
                      <>
                        <Button size="sm" variant="outline" onClick={() => exportPayslips(selected)}>
                          <FileText /> Payslips
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => exportBankAdvice(selected)}>
                          <Banknote /> Bank advice
                        </Button>
                      </>
                    ) : null}
                  </div>
                }
              >
                {selected.status !== 'Draft' ? <DemoNotice className="mb-3">Payslips and the bank advice file download as CSV. In production these would be PDF payslips and the bank’s NEFT upload format.</DemoNotice> : null}
                <Table data-testid="payroll-lines">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead className="text-right">Gross</TableHead>
                      <TableHead className="text-right">PF</TableHead>
                      <TableHead className="text-right">ESI</TableHead>
                      <TableHead className="text-right">TDS</TableHead>
                      <TableHead className="text-right">LOP</TableHead>
                      <TableHead className="text-right">Net</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineRows(selected).map((l) => (
                      <TableRow key={l.staffId}>
                        <TableCell>
                          <div className="font-medium">{l.name}</div>
                          <div className="font-mono text-xs text-muted-foreground">{l.empCode}</div>
                        </TableCell>
                        <TableCell className="text-right tabular">{formatINR(l.gross)}</TableCell>
                        <TableCell className="text-right tabular">{formatINR(l.pf)}</TableCell>
                        <TableCell className="text-right tabular">{formatINR(l.esi)}</TableCell>
                        <TableCell className="text-right tabular">{formatINR(l.tds)}</TableCell>
                        <TableCell className="text-right tabular">{l.lopDays ? `${formatINR(l.lopAmount)} (${l.lopDays}d)` : '—'}</TableCell>
                        <TableCell className="text-right font-semibold tabular">{formatINR(l.net)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Section>
            </>
          ) : (
            <Section>
              <EmptyState compact title="Select a payroll run" description="Lines, deductions and payouts appear here." />
            </Section>
          )}
        </div>
      </div>

      {selected ? (
        <>
          <ConfirmDialog
            open={processOpen}
            onOpenChange={setProcessOpen}
            title={`Process payroll for ${selected.month}?`}
            description={`Locks ${selected.lines.length} lines totalling ${formatINR(totals.net)} net. Lines cannot be regenerated after processing.`}
            confirmLabel="Process"
            loading={processPayroll.isPending}
            onConfirm={() => processPayroll.mutateAsync(selected.month).then(() => undefined)}
          />
          <ConfirmDialog
            open={paidOpen}
            onOpenChange={setPaidOpen}
            title={`Mark ${selected.month} as paid?`}
            description={`Confirms salary of ${formatINR(totals.net)} has been disbursed to ${selected.lines.length} staff.`}
            confirmLabel="Mark paid"
            loading={markPayrollPaid.isPending}
            onConfirm={() => markPayrollPaid.mutateAsync(selected.month).then(() => undefined)}
          />
        </>
      ) : null}
    </>
  );
}
