import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStudents } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';

interface Row {
  sectionId: string;
  className: string;
  sectionName: string;
  capacity: number;
  enrolled: number;
  percentFilled: number;
}

export function StudentStrengthReport() {
  const students = useStudents({ status: 'Active' });
  const lookup = useAcademicsLookup();

  const rows = useMemo<Row[]>(() => {
    const bySection = new Map<string, number>();
    for (const s of students.data ?? []) bySection.set(s.sectionId, (bySection.get(s.sectionId) ?? 0) + 1);
    const classOrder = new Map(lookup.classes.map((c) => [c.id, c.order]));
    return lookup.sections
      .slice()
      .sort((a, b) => (classOrder.get(a.classId) ?? 0) - (classOrder.get(b.classId) ?? 0) || a.name.localeCompare(b.name))
      .map((sec) => {
        const enrolled = bySection.get(sec.id) ?? 0;
        return {
          sectionId: sec.id,
          className: lookup.className(sec.classId),
          sectionName: sec.name,
          capacity: sec.capacity,
          enrolled,
          percentFilled: sec.capacity ? Math.round((enrolled / sec.capacity) * 1000) / 10 : 0,
        };
      });
  }, [students.data, lookup]);

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'className', header: 'Class', size: 100 },
      { id: 'section', header: 'Section', accessorFn: (r) => `Section ${r.sectionName}`, size: 100 },
      { accessorKey: 'capacity', header: 'Capacity', size: 90 },
      { accessorKey: 'enrolled', header: 'Enrolled', size: 90 },
      {
        id: 'percentFilled',
        header: '% Filled',
        accessorFn: (r) => r.percentFilled,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Progress value={Math.min(100, row.original.percentFilled)} className="w-16" />
            <span className="text-xs tabular">{row.original.percentFilled}%</span>
          </div>
        ),
      },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv(
      'student-strength-by-class-section',
      ['Class', 'Section', 'Capacity', 'Enrolled', '% Filled'],
      rows.map((r) => [r.className, r.sectionName, r.capacity, r.enrolled, r.percentFilled]),
    );
  };

  if (students.isError) return <ErrorState onRetry={() => students.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export CSV
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        loading={students.isLoading}
        getRowId={(r) => r.sectionId}
        searchPlaceholder="Search class or section"
        emptyTitle="No sections found"
        testId="report-student-strength"
      />
    </div>
  );
}
