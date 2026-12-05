import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { MonthlyCollectionChart } from '@/features/fees/components/charts';
import { useCollectionSummary, useConcessionTypes, useDues, useMonthlyCollection, useReceipts, useStudentConcessions } from '@/features/fees/hooks';
import { PAYMENT_MODES, type Receipt, type StudentDues } from '@/features/fees/types';
import { usePrimaryGuardians } from '@/features/fees/use-primary-guardians';
import { headOfLabel, outstanding } from '@/features/fees/utils';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR, formatNumber } from '@/lib/format';

const MONTH_START = `${DEMO_TODAY_ISO.slice(0, 7)}-01`;

export function ReportsPage() {
  const monthly = useMonthlyCollection(12);
  return (
    <>
      <PageHeader eyebrow="Finance" title="Financial Reports" description="Daily, head-wise and defaulter reports — each exportable as CSV for the accountant." />
      <div className="flex flex-col gap-4">
        <Section title="Monthly collection trend" description="Paid receipts by month across the session.">
          {monthly.isError ? <ErrorState onRetry={() => monthly.refetch()} /> : <MonthlyCollectionChart data={monthly.data ?? []} />}
        </Section>
        <div className="grid gap-4 xl:grid-cols-2">
          <DailyCollectionReport />
          <HeadWiseReport />
        </div>
        <DefaulterReport />
        <ConcessionReport />
      </div>
    </>
  );
}

function DailyCollectionReport() {
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const summary = useCollectionSummary(date);
  const receipts = useReceipts({ date });
  const students = useStudentsLookup();

  const columns = useMemo<ColumnDef<Receipt>[]>(
    () => [
      { accessorKey: 'receiptNo', header: 'Receipt', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 120 },
      { id: 'student', header: 'Student', accessorFn: (r) => students.name(r.studentId) },
      { accessorKey: 'time', header: 'Time', size: 70 },
      { accessorKey: 'mode', header: 'Mode', size: 90 },
      { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular">{formatINR(getValue<number>())}</span>, size: 100 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
    ],
    [students],
  );

  const exportCsv = () =>
    downloadCsv(
      `daily-collection-${date}`,
      ['Receipt no', 'Student', 'Admission no', 'Time', 'Mode', 'Reference', 'Amount', 'Collected by', 'Status'],
      (receipts.data ?? []).map((r) => {
        const s = students.get(r.studentId);
        return [r.receiptNo, s?.name, s?.admissionNo, r.time, r.mode, r.reference, r.amount, r.collectedBy, r.status];
      }),
    );

  return (
    <Section
      title="Daily collection"
      description="Receipts and mode-wise totals for a day."
      actions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!receipts.data?.length}>
          <Download /> CSV
        </Button>
      }
    >
      <div className="mb-3 grid gap-1.5">
        <Label htmlFor="daily-date">Date</Label>
        <Input id="daily-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-[170px]" />
      </div>
      <KeyValueList
        className="mb-3"
        items={[
          ...PAYMENT_MODES.filter((m) => (summary.data?.byMode[m] ?? 0) > 0).map((m) => ({ label: m, value: formatINR(summary.data?.byMode[m] ?? 0) })),
          { label: `Total · ${formatNumber(summary.data?.count ?? 0)} receipts`, value: <span className="font-semibold">{formatINR(summary.data?.total ?? 0)}</span> },
        ]}
      />
      <DataTable columns={columns} data={receipts.data ?? []} loading={receipts.isLoading} searchable={false} pageSize={8} getRowId={(r) => r.id} emptyTitle="No receipts on this day" testId="daily-receipts-table" />
    </Section>
  );
}

function HeadWiseReport() {
  const [from, setFrom] = useState(MONTH_START);
  const [to, setTo] = useState(DEMO_TODAY_ISO);
  const receipts = useReceipts();

  const rows = useMemo(() => {
    const agg = new Map<string, { amount: number; count: number }>();
    for (const r of receipts.data ?? []) {
      if (r.status !== 'Paid' || r.date < from || r.date > to) continue;
      for (const it of r.items) {
        const head = headOfLabel(it.label);
        const cur = agg.get(head) ?? { amount: 0, count: 0 };
        agg.set(head, { amount: cur.amount + it.amount, count: cur.count + 1 });
      }
    }
    return [...agg.entries()].map(([head, v]) => ({ head, ...v })).sort((a, b) => b.amount - a.amount);
  }, [receipts.data, from, to]);
  const total = rows.reduce((a, r) => a + r.amount, 0);

  return (
    <Section
      title="Head-wise income"
      description="Receipt items grouped by fee head for a date range."
      actions={
        <Button variant="outline" size="sm" onClick={() => downloadCsv(`head-wise-${from}-to-${to}`, ['Fee head', 'Items', 'Amount', 'Share %'], rows.map((r) => [r.head, r.count, r.amount, total ? ((r.amount / total) * 100).toFixed(1) : '0']))} disabled={!rows.length}>
          <Download /> CSV
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="head-from">From</Label>
          <Input id="head-from" type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="w-[170px]" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="head-to">To</Label>
          <Input id="head-to" type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} className="w-[170px]" />
        </div>
      </div>
      {receipts.isError ? (
        <ErrorState onRetry={() => receipts.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState compact title="No income in this range" />
      ) : (
        <Table data-testid="head-wise-table">
          <TableHeader>
            <TableRow>
              <TableHead>Fee head</TableHead>
              <TableHead className="text-right">Items</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Share</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.head}>
                <TableCell className="font-medium">{r.head}</TableCell>
                <TableCell className="text-right tabular">{formatNumber(r.count)}</TableCell>
                <TableCell className="text-right tabular">{formatINR(r.amount)}</TableCell>
                <TableCell className="text-right tabular">{total ? ((r.amount / total) * 100).toFixed(1) : '0'}%</TableCell>
              </TableRow>
            ))}
            <TableRow className="font-semibold">
              <TableCell>Total</TableCell>
              <TableCell className="text-right tabular">{formatNumber(rows.reduce((a, r) => a + r.count, 0))}</TableCell>
              <TableCell className="text-right tabular">{formatINR(total)}</TableCell>
              <TableCell className="text-right">100%</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
    </Section>
  );
}

function DefaulterReport() {
  const dues = useDues({ minOverdueDays: 1 });
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const guardians = usePrimaryGuardians();

  const columns = useMemo<ColumnDef<StudentDues>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (d) => students.name(d.studentId),
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'class', header: 'Class', accessorFn: (d) => lookup.sectionLabel(students.get(d.studentId)?.sectionId), size: 100 },
      { id: 'lines', header: 'Lines', accessorFn: (d) => d.entries.length, size: 70 },
      { accessorKey: 'totalDue', header: 'Due', cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'oldestDueDate', header: 'Since', cell: ({ getValue }) => formatDate(getValue<string | null>()), size: 110 },
      { accessorKey: 'overdueDays', header: 'Days', size: 70 },
      { id: 'mobile', header: 'Guardian mobile', accessorFn: (d) => guardians.get(d.studentId)?.mobile ?? '—', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span> },
    ],
    [students, lookup, guardians],
  );

  const exportCsv = () =>
    downloadCsv(
      'defaulter-report',
      ['Admission no', 'Student', 'Class', 'Fee line', 'Due date', 'Outstanding', 'Overdue days', 'Guardian', 'Mobile'],
      (dues.data ?? []).flatMap((d) => {
        const s = students.get(d.studentId);
        const g = guardians.get(d.studentId);
        return d.entries.map((e) => [s?.admissionNo, s?.name, lookup.sectionLabel(s?.sectionId), e.label, e.dueDate, outstanding(e), d.overdueDays, g?.name, g?.mobile]);
      }),
    );

  return (
    <Section
      title="Defaulter list"
      description={`${formatNumber(dues.data?.length ?? 0)} students with overdue fees · ${formatINR((dues.data ?? []).reduce((a, d) => a + d.totalDue, 0))} outstanding.`}
      actions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!dues.data?.length}>
          <Download /> CSV (line-wise)
        </Button>
      }
    >
      {dues.isError ? (
        <ErrorState onRetry={() => dues.refetch()} />
      ) : (
        <DataTable columns={columns} data={dues.data ?? []} loading={dues.isLoading} searchPlaceholder="Search student" getRowId={(d) => d.studentId} emptyTitle="No defaulters" initialSorting={[{ id: 'overdueDays', desc: true }]} testId="defaulter-report-table" />
      )}
    </Section>
  );
}

function ConcessionReport() {
  const concessions = useStudentConcessions({ status: 'Approved' });
  const types = useConcessionTypes();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();

  const rows = useMemo(() => {
    const byType = new Map<string, { name: string; students: number; value: string }>();
    for (const c of concessions.data ?? []) {
      const t = types.data?.find((x) => x.id === c.concessionTypeId);
      if (!t) continue;
      const cur = byType.get(t.id) ?? { name: t.name, students: 0, value: t.method === 'Percent' ? `${t.value}%` : formatINR(t.value) };
      byType.set(t.id, { ...cur, students: cur.students + 1 });
    }
    return [...byType.values()].sort((a, b) => b.students - a.students);
  }, [concessions.data, types.data]);

  const exportCsv = () =>
    downloadCsv(
      'concession-report',
      ['Admission no', 'Student', 'Class', 'Concession', 'Value', 'Approved by', 'Since'],
      (concessions.data ?? []).map((c) => {
        const s = students.get(c.studentId);
        const t = types.data?.find((x) => x.id === c.concessionTypeId);
        return [s?.admissionNo, s?.name, lookup.sectionLabel(s?.sectionId), t?.name, t ? (t.method === 'Percent' ? `${t.value}%` : t.value) : '', c.approvedBy, c.updatedAt.slice(0, 10)];
      }),
    );

  return (
    <Section
      title="Concession report"
      description={`${formatNumber(concessions.data?.length ?? 0)} approved concessions across ${formatNumber(rows.length)} types.`}
      actions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!concessions.data?.length}>
          <Download /> CSV (student-wise)
        </Button>
      }
    >
      {rows.length === 0 ? (
        <EmptyState compact title="No approved concessions" />
      ) : (
        <Table data-testid="concession-report-table">
          <TableHeader>
            <TableRow>
              <TableHead>Concession</TableHead>
              <TableHead>Value</TableHead>
              <TableHead className="text-right">Students</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.name}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell>{r.value}</TableCell>
                <TableCell className="text-right tabular">{formatNumber(r.students)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Section>
  );
}
