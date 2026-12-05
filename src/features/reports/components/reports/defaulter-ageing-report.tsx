import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { useDues } from '@/features/fees/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR } from '@/lib/format';

function ageingBucket(overdueDays: number): string {
  if (overdueDays <= 30) return '0-30 days';
  if (overdueDays <= 60) return '31-60 days';
  if (overdueDays <= 90) return '61-90 days';
  return 'Over 90 days';
}

interface Row {
  studentId: string;
  name: string;
  admissionNo: string;
  classLabel: string;
  totalDue: number;
  oldestDueDate: string | null;
  overdueDays: number;
  bucket: string;
}

export function DefaulterAgeingReport() {
  const [classId, setClassId] = useState<string>();
  const dues = useDues({ classId });
  const studentsLookup = useStudentsLookup();
  const lookup = useAcademicsLookup();

  const rows = useMemo<Row[]>(() => {
    return (dues.data ?? [])
      .filter((d) => d.totalDue > 0)
      .map((d) => {
        const student = studentsLookup.get(d.studentId);
        return {
          studentId: d.studentId,
          name: student?.name ?? '—',
          admissionNo: student?.admissionNo ?? '—',
          classLabel: lookup.sectionLabel(student?.sectionId),
          totalDue: d.totalDue,
          oldestDueDate: d.oldestDueDate,
          overdueDays: d.overdueDays,
          bucket: ageingBucket(d.overdueDays),
        };
      })
      .sort((a, b) => b.overdueDays - a.overdueDays);
  }, [dues.data, studentsLookup, lookup]);

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'admissionNo', header: 'Adm no', size: 100 },
      { accessorKey: 'name', header: 'Student' },
      { accessorKey: 'classLabel', header: 'Class', size: 90 },
      { id: 'totalDue', header: 'Total due', accessorFn: (r) => r.totalDue, cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 120 },
      { accessorKey: 'oldestDueDate', header: 'Oldest due', cell: ({ getValue }) => formatDate(getValue<string | null>()), size: 110 },
      { accessorKey: 'overdueDays', header: 'Overdue days', size: 110 },
      {
        accessorKey: 'bucket',
        header: 'Ageing',
        cell: ({ row, getValue }) => (
          <Badge variant={row.original.overdueDays > 60 ? 'destructive' : row.original.overdueDays > 30 ? 'warning' : 'secondary'} className="whitespace-nowrap">
            {getValue<string>()}
          </Badge>
        ),
        size: 130,
      },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv(
      'defaulter-list-by-ageing',
      ['Admission no', 'Student', 'Class', 'Total due', 'Oldest due date', 'Overdue days', 'Ageing'],
      rows.map((r) => [r.admissionNo, r.name, r.classLabel, r.totalDue, r.oldestDueDate ? formatDate(r.oldestDueDate) : '', r.overdueDays, r.bucket]),
    );
  };

  if (dues.isError) return <ErrorState onRetry={() => dues.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <ClassSelect value={classId} onChange={setClassId} allowAll />
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export CSV
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        loading={dues.isLoading}
        getRowId={(r) => r.studentId}
        searchPlaceholder="Search students"
        emptyTitle="No outstanding dues"
        testId="report-defaulter-ageing"
      />
    </div>
  );
}
