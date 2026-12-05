import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useExams, useResults } from '@/features/exams/hooks';
import type { StudentResult } from '@/features/exams/types';
import { SectionPicker } from '@/features/shared/components/class-section-select';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatPercent } from '@/lib/format';

export function ClassResultReport() {
  const exams = useExams();
  const publishedExams = useMemo(() => (exams.data ?? []).filter((e) => e.status === 'Published'), [exams.data]);
  const [examId, setExamId] = useState<string>();
  const [sectionId, setSectionId] = useState<string>();
  const studentsLookup = useStudentsLookup();

  const activeExamId = examId ?? publishedExams[0]?.id;
  const results = useResults(activeExamId, sectionId);

  const columns = useMemo<ColumnDef<StudentResult>[]>(
    () => [
      { id: 'rollNo', header: 'Roll', accessorFn: (r) => studentsLookup.get(r.studentId)?.rollNo ?? 0, size: 70 },
      { id: 'student', header: 'Student', accessorFn: (r) => studentsLookup.name(r.studentId) },
      { id: 'total', header: 'Marks', accessorFn: (r) => `${r.total}/${r.maxTotal}`, size: 100 },
      { id: 'percent', header: '%', accessorFn: (r) => r.percent, cell: ({ getValue }) => formatPercent(getValue<number>(), 1), size: 80 },
      { accessorKey: 'grade', header: 'Grade', size: 80 },
      { accessorKey: 'rank', header: 'Rank', size: 70 },
      {
        id: 'passed',
        header: 'Result',
        accessorFn: (r) => r.passed,
        cell: ({ getValue }) => <Badge variant={getValue<boolean>() ? 'success' : 'destructive'}>{getValue<boolean>() ? 'Pass' : 'Fail'}</Badge>,
        size: 90,
      },
    ],
    [studentsLookup],
  );

  const exportCsv = () => {
    downloadCsv(
      'class-result',
      ['Roll', 'Student', 'Marks', 'Max', '%', 'Grade', 'Rank', 'Result'],
      (results.data ?? []).map((r) => [
        studentsLookup.get(r.studentId)?.rollNo ?? '',
        studentsLookup.name(r.studentId),
        r.total,
        r.maxTotal,
        r.percent,
        r.grade,
        r.rank,
        r.passed ? 'Pass' : 'Fail',
      ]),
    );
  };

  if (exams.isError) return <ErrorState onRetry={() => exams.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <Select value={activeExamId} onValueChange={setExamId}>
            <SelectTrigger className="w-[200px]" aria-label="Exam">
              <SelectValue placeholder="Select exam" />
            </SelectTrigger>
            <SelectContent>
              {publishedExams.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <SectionPicker sectionId={sectionId} onChange={setSectionId} />
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!results.data?.length}>
          <Download /> Export CSV
        </Button>
      </div>
      {!publishedExams.length ? (
        <EmptyState compact title="No published exams" description="Results can be reported once an exam is published." />
      ) : !sectionId ? (
        <EmptyState compact title="Choose a class and section" description="Pick a class and section to see its results." />
      ) : (
        <DataTable
          columns={columns}
          data={results.data ?? []}
          loading={results.isLoading}
          getRowId={(r) => r.studentId}
          initialSorting={[{ id: 'rank', desc: false }]}
          searchPlaceholder="Search students"
          emptyTitle="No results found"
          emptyDescription="Marks may not be published for this section yet."
          testId="report-class-result"
        />
      )}
    </div>
  );
}
