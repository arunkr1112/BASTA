import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import type { StudentDues } from '@/features/fees/types';
import { useDues } from '@/features/fees/hooks';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useGuardians, useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR } from '@/lib/format';

const ANY = '__any__';
const AGEING_BUCKETS = [
  { value: ANY, label: 'Any ageing', min: undefined },
  { value: '30', label: '30+ days overdue', min: 30 },
  { value: '60', label: '60+ days overdue', min: 60 },
  { value: '90', label: '90+ days overdue', min: 90 },
] as const;

export function StudentFeesPage() {
  const perms = usePermissions();
  const navigate = useNavigate();
  const [classId, setClassId] = useState<string>();
  const [ageing, setAgeing] = useState<string>(ANY);

  const minOverdueDays = AGEING_BUCKETS.find((b) => b.value === ageing)?.min;
  const dues = useDues({ classId, minOverdueDays });
  const students = useStudentsLookup();
  const guardians = useGuardians();
  const lookup = useAcademicsLookup();

  const primaryGuardian = useMemo(() => {
    const map = new Map<string, { mobile: string }>();
    for (const g of guardians.data ?? []) {
      for (const sid of g.studentIds) {
        if (g.isPrimary || !map.has(sid)) map.set(sid, { mobile: g.mobile });
      }
    }
    return map;
  }, [guardians.data]);

  const columns = useMemo<ColumnDef<StudentDues>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (d) => students.get(d.studentId)?.name ?? '',
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      {
        id: 'class',
        header: 'Class',
        accessorFn: (d) => lookup.sectionLabel(students.get(d.studentId)?.sectionId),
        cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>,
        size: 100,
      },
      { accessorKey: 'totalDue', header: 'Total due', cell: ({ getValue }) => <span className="font-semibold tabular">{formatINR(getValue<number>())}</span>, size: 120 },
      { accessorKey: 'oldestDueDate', header: 'Oldest due', cell: ({ getValue }) => formatDate(getValue<string | null>()), size: 110 },
      {
        accessorKey: 'overdueDays',
        header: 'Overdue',
        cell: ({ getValue }) => {
          const days = getValue<number>();
          return <Badge variant={days > 60 ? 'destructive' : days > 30 ? 'warning' : 'secondary'}>{days} days</Badge>;
        },
        size: 110,
      },
      {
        id: 'mobile',
        header: 'Mobile',
        accessorFn: (d) => primaryGuardian.get(d.studentId)?.mobile ?? '',
        cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>() || '—'}</span>,
        size: 110,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          perms.has('fees:collect') ? (
            <Button size="sm" variant="outline" asChild>
              <Link to={`/finance/collect?student=${row.original.studentId}`} onClick={(e) => e.stopPropagation()}>
                Collect
              </Link>
            </Button>
          ) : null,
        size: 100,
      },
    ],
    [students, lookup, primaryGuardian, perms],
  );

  const exportCsv = () => {
    downloadCsv(
      'student-dues',
      ['Admission no', 'Name', 'Class', 'Total due', 'Oldest due', 'Overdue days', 'Mobile'],
      (dues.data ?? []).map((d) => {
        const s = students.get(d.studentId);
        return [s?.admissionNo, s?.name, lookup.sectionLabel(s?.sectionId), d.totalDue, d.oldestDueDate, d.overdueDays, primaryGuardian.get(d.studentId)?.mobile];
      }),
    );
  };

  if (dues.isError) return <ErrorState onRetry={() => dues.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Fees & Dues"
        description={`${dues.data?.length ?? 0} students with outstanding fees${classId ? ` in ${lookup.className(classId)}` : ''}.`}
        actions={
          perms.has('fees:view') ? (
            <Button variant="outline" onClick={exportCsv} disabled={!dues.data?.length}>
              <Download /> Export CSV
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={dues.data ?? []}
        loading={dues.isLoading || !students.ready}
        searchPlaceholder="Search students"
        onRowClick={(d) => navigate(`/students/${d.studentId}?tab=fees`)}
        getRowId={(d) => d.studentId}
        emptyTitle="No outstanding dues"
        emptyDescription="Try clearing the filters."
        testId="student-dues-table"
        initialSorting={[{ id: 'overdueDays', desc: true }]}
        toolbar={
          <>
            <ClassSelect value={classId} onChange={setClassId} allowAll />
            <Select value={ageing} onValueChange={setAgeing}>
              <SelectTrigger className="w-[160px]" aria-label="Ageing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AGEING_BUCKETS.map((b) => (
                  <SelectItem key={b.value} value={b.value}>
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />
    </>
  );
}
