import type { ColumnDef } from '@tanstack/react-table';
import { Coins, Download, MessageSquare, Send } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useDues } from '@/features/fees/hooks';
import type { StudentDues } from '@/features/fees/types';
import { usePrimaryGuardians } from '@/features/fees/use-primary-guardians';
import { AGEING_OPTIONS, overdueTone, type AgeingBucket } from '@/features/fees/utils';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR, formatNumber } from '@/lib/format';

const toneVariant = { default: 'secondary', warning: 'warning', danger: 'destructive' } as const;

export function DuesPage() {
  const perms = usePermissions();
  const [classId, setClassId] = useState<string>();
  const [bucket, setBucket] = useState<AgeingBucket>('all');
  const [remindAllOpen, setRemindAllOpen] = useState(false);
  const [reminded, setReminded] = useState<Set<string>>(new Set());

  const minOverdueDays = AGEING_OPTIONS.find((o) => o.value === bucket)?.min ?? 0;
  const all = useDues();
  const filtered = useDues({ classId, minOverdueDays: minOverdueDays || undefined });
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const guardians = usePrimaryGuardians();

  const stats = useMemo(() => {
    const rows = all.data ?? [];
    return {
      outstanding: rows.reduce((a, r) => a + r.totalDue, 0),
      defaulters: rows.length,
      d30: rows.filter((r) => r.overdueDays >= 30).length,
      d60: rows.filter((r) => r.overdueDays >= 60).length,
      d90: rows.filter((r) => r.overdueDays >= 90).length,
    };
  }, [all.data]);

  const remind = useCallback(
    (ids: string[]) => {
      setReminded((prev) => new Set([...prev, ...ids]));
      toast.success(ids.length === 1 ? `Reminder sent to ${guardians.get(ids[0]!)?.name ?? 'guardian'} (simulated)` : `${ids.length} reminders queued (simulated)`);
    },
    [guardians],
  );

  const columns = useMemo<ColumnDef<StudentDues>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (d) => `${students.name(d.studentId)} ${students.get(d.studentId)?.admissionNo ?? ''}`,
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'class', header: 'Class', accessorFn: (d) => lookup.sectionLabel(students.get(d.studentId)?.sectionId), size: 100 },
      { accessorKey: 'totalDue', header: 'Total due', cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 120 },
      { accessorKey: 'oldestDueDate', header: 'Oldest due', cell: ({ getValue }) => formatDate(getValue<string | null>()), size: 120 },
      {
        accessorKey: 'overdueDays',
        header: 'Overdue',
        cell: ({ getValue }) => {
          const d = getValue<number>();
          return <Badge variant={toneVariant[overdueTone(d)]}>{d ? `${d} days` : 'Not yet'}</Badge>;
        },
        size: 110,
      },
      {
        id: 'guardian',
        header: 'Guardian mobile',
        accessorFn: (d) => guardians.get(d.studentId)?.mobile ?? '',
        cell: ({ row }) => {
          const g = guardians.get(row.original.studentId);
          return g ? (
            <div className="text-sm">
              <div>{g.name}</div>
              <div className="font-mono text-xs text-muted-foreground">{g.mobile}</div>
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {perms.has('fees:collect') ? (
              <Button asChild size="sm" variant="outline">
                <Link to={`/finance/collect?student=${row.original.studentId}`} onClick={(e) => e.stopPropagation()}>
                  <Coins /> Collect
                </Link>
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); remind([row.original.studentId]); }} aria-label="Send reminder">
              <MessageSquare /> {reminded.has(row.original.studentId) ? 'Sent' : 'Remind'}
            </Button>
          </div>
        ),
      },
    ],
    [students, lookup, guardians, perms, reminded, remind],
  );

  const exportCsv = () =>
    downloadCsv(
      'defaulters',
      ['Admission no', 'Student', 'Class', 'Total due', 'Oldest due date', 'Overdue days', 'Guardian', 'Mobile'],
      (filtered.data ?? []).map((d) => {
        const s = students.get(d.studentId);
        const g = guardians.get(d.studentId);
        return [s?.admissionNo, s?.name, lookup.sectionLabel(s?.sectionId), d.totalDue, d.oldestDueDate, d.overdueDays, g?.name, g?.mobile];
      }),
    );

  if (all.isError || filtered.isError) return <ErrorState onRetry={() => { void all.refetch(); void filtered.refetch(); }} />;

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Dues & Defaulters"
        description="Who owes what, how long it has been overdue and one-click reminders."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!filtered.data?.length}>
              <Download /> Export CSV
            </Button>
            <Button onClick={() => setRemindAllOpen(true)} disabled={!filtered.data?.length} data-testid="remind-all">
              <Send /> Remind all filtered
            </Button>
          </>
        }
      />

      <StatGrid className="mb-4 xl:grid-cols-5">
        <StatCard label="Total outstanding" value={formatINR(stats.outstanding)} tone="danger" />
        <StatCard label="Defaulters" value={formatNumber(stats.defaulters)} hint="students with dues" />
        <StatCard label="30+ days" value={formatNumber(stats.d30)} tone="warning" />
        <StatCard label="60+ days" value={formatNumber(stats.d60)} tone="warning" />
        <StatCard label="90+ days" value={formatNumber(stats.d90)} tone="danger" />
      </StatGrid>

      <DemoNotice className="mb-3">SMS/WhatsApp reminders are simulated — nothing is sent to parents.</DemoNotice>

      <DataTable
        columns={columns}
        data={filtered.data ?? []}
        loading={filtered.isLoading}
        searchPlaceholder="Search student or admission no"
        getRowId={(d) => d.studentId}
        emptyTitle="No dues match"
        emptyDescription="Every student in this view is paid up."
        testId="dues-table"
        initialSorting={[{ id: 'overdueDays', desc: true }]}
        toolbar={
          <>
            <ClassSelect value={classId} onChange={setClassId} allowAll />
            <Select value={bucket} onValueChange={(v) => setBucket(v as AgeingBucket)}>
              <SelectTrigger className="w-[140px]" aria-label="Ageing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AGEING_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ConfirmDialog
        open={remindAllOpen}
        onOpenChange={setRemindAllOpen}
        title="Send reminders to all filtered students?"
        description={`${filtered.data?.length ?? 0} guardians will receive a dues reminder. In demo mode this only records the action.`}
        confirmLabel="Send reminders"
        onConfirm={() => remind((filtered.data ?? []).map((d) => d.studentId))}
      />
    </>
  );
}
