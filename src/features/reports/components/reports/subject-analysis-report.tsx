import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useExams, useSubjectAverages } from '@/features/exams/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatPercent } from '@/lib/format';

interface Row {
  subjectId: string;
  subjectName: string;
  average: number;
  passRate: number;
}

export function SubjectAnalysisReport() {
  const exams = useExams();
  const publishedExams = useMemo(() => (exams.data ?? []).filter((e) => e.status === 'Published'), [exams.data]);
  const [examId, setExamId] = useState<string>();
  const activeExamId = examId ?? publishedExams[0]?.id;
  const averages = useSubjectAverages(activeExamId);
  const lookup = useAcademicsLookup();

  const rows = useMemo<Row[]>(
    () =>
      (averages.data ?? [])
        .map((a) => ({ subjectId: a.subjectId, subjectName: lookup.subjectName(a.subjectId), average: a.average, passRate: a.passRate }))
        .sort((a, b) => b.average - a.average),
    [averages.data, lookup],
  );

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'subjectName', header: 'Subject' },
      {
        id: 'average',
        header: 'Average %',
        accessorFn: (r) => r.average,
        cell: ({ getValue }) => (
          <div className="flex items-center gap-2">
            <Progress value={Math.min(100, getValue<number>())} className="w-20" />
            <span className="text-xs tabular">{formatPercent(getValue<number>(), 1)}</span>
          </div>
        ),
      },
      {
        id: 'passRate',
        header: 'Pass rate',
        accessorFn: (r) => r.passRate,
        cell: ({ getValue }) => formatPercent(getValue<number>(), 1),
      },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv('subject-analysis', ['Subject', 'Average %', 'Pass rate %'], rows.map((r) => [r.subjectName, r.average, r.passRate]));
  };

  if (exams.isError) return <ErrorState onRetry={() => exams.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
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
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export CSV
        </Button>
      </div>
      {!publishedExams.length ? (
        <EmptyState compact title="No published exams" description="Subject analysis is available once an exam is published." />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          loading={averages.isLoading}
          searchable={false}
          paginate={false}
          getRowId={(r) => r.subjectId}
          emptyTitle="No subject data"
          testId="report-subject-analysis"
        />
      )}
    </div>
  );
}
