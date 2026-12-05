import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useChronicAbsentees } from '@/features/attendance/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatPercent } from '@/lib/format';

const THRESHOLDS = [60, 65, 70, 75, 80, 85];

interface Row {
  studentId: string;
  name: string;
  admissionNo: string;
  classLabel: string;
  workingDays: number;
  present: number;
  percent: number;
}

export function ChronicAbsenteesReport() {
  const [threshold, setThreshold] = useState(75);
  const chronic = useChronicAbsentees(threshold);
  const studentsLookup = useStudentsLookup();
  const lookup = useAcademicsLookup();

  const rows = useMemo<Row[]>(() => {
    return (chronic.data ?? [])
      .map((c) => {
        const student = studentsLookup.get(c.studentId);
        return {
          studentId: c.studentId,
          name: student?.name ?? '—',
          admissionNo: student?.admissionNo ?? '—',
          classLabel: lookup.sectionLabel(student?.sectionId),
          workingDays: c.workingDays,
          present: c.present,
          percent: c.percent,
        };
      })
      .sort((a, b) => a.percent - b.percent);
  }, [chronic.data, studentsLookup, lookup]);

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'admissionNo', header: 'Adm no', size: 100 },
      { accessorKey: 'name', header: 'Student' },
      { accessorKey: 'classLabel', header: 'Class', size: 90 },
      { accessorKey: 'workingDays', header: 'Working days', size: 110 },
      { accessorKey: 'present', header: 'Present days', size: 110 },
      { id: 'percent', header: 'Attendance %', accessorFn: (r) => r.percent, cell: ({ getValue }) => <span className="font-medium text-destructive">{formatPercent(getValue<number>(), 1)}</span>, size: 110 },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv(
      `chronic-absentees-below-${threshold}pct`,
      ['Admission no', 'Student', 'Class', 'Working days', 'Present days', 'Attendance %'],
      rows.map((r) => [r.admissionNo, r.name, r.classLabel, r.workingDays, r.present, r.percent]),
    );
  };

  if (chronic.isError) return <ErrorState onRetry={() => chronic.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Select value={String(threshold)} onValueChange={(v) => setThreshold(Number(v))}>
          <SelectTrigger className="w-[160px]" aria-label="Attendance threshold">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {THRESHOLDS.map((t) => (
              <SelectItem key={t} value={String(t)}>
                Below {t}%
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export CSV
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        loading={chronic.isLoading}
        getRowId={(r) => r.studentId}
        searchPlaceholder="Search students"
        emptyTitle="No chronic absentees"
        emptyDescription={`No student is below ${threshold}% attendance this term.`}
        testId="report-chronic-absentees"
      />
    </div>
  );
}
