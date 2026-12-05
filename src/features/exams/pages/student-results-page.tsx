import type { ColumnDef } from '@tanstack/react-table';
import { FileText } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ExamSelect } from '@/features/exams/components/exam-select';
import { ReportCardDialog } from '@/features/exams/components/report-card-dialog';
import { useExams, useResults } from '@/features/exams/hooks';
import type { StudentResult } from '@/features/exams/types';
import { subjectColumns } from '@/features/exams/utils';
import { ClassSelect, SectionSelect } from '@/features/shared/components/class-section-select';
import { useStudentsLookup } from '@/features/students/hooks';

export function StudentResultsPage() {
  const lookup = useAcademicsLookup();
  const studentsLookup = useStudentsLookup();
  const exams = useExams();
  const [classId, setClassId] = useState<string>();
  const [sectionId, setSectionId] = useState<string>();
  const [examId, setExamId] = useState<string>();
  const [reportFor, setReportFor] = useState<StudentResult | null>(null);

  const defaultExamId = useMemo(() => {
    const published = (exams.data ?? []).filter((e) => e.status === 'Published');
    return published[published.length - 1]?.id ?? exams.data?.[0]?.id;
  }, [exams.data]);
  const effectiveExamId = examId ?? defaultExamId;
  const exam = (exams.data ?? []).find((e) => e.id === effectiveExamId);

  const results = useResults(effectiveExamId, sectionId);
  const subjectIds = useMemo(() => subjectColumns(results.data ?? []), [results.data]);

  const columns = useMemo<ColumnDef<StudentResult>[]>(() => {
    const cols: ColumnDef<StudentResult>[] = [
      { accessorKey: 'rank', header: 'Rank', cell: ({ getValue }) => <span className="font-medium tabular">{getValue<number>()}</span>, size: 70 },
      {
        id: 'student',
        header: 'Student',
        accessorFn: (r) => studentsLookup.name(r.studentId),
        cell: ({ row }) => {
          const student = studentsLookup.get(row.original.studentId);
          return (
            <div>
              <div className="font-medium">{student?.name ?? row.original.studentId}</div>
              <div className="text-xs text-muted-foreground">
                {student?.admissionNo} · {lookup.sectionLabel(student?.sectionId)}
              </div>
            </div>
          );
        },
      },
    ];
    for (const subjectId of subjectIds) {
      cols.push({
        id: `subject-${subjectId}`,
        header: lookup.subjectName(subjectId),
        accessorFn: (r) => r.subjects.find((s) => s.subjectId === subjectId)?.percent ?? -1,
        cell: ({ row }) => {
          const s = row.original.subjects.find((x) => x.subjectId === subjectId);
          return s ? (
            <span className="tabular">
              {s.marks ?? 'AB'}/{s.maxMarks}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      });
    }
    cols.push(
      { id: 'percent', header: '%', accessorFn: (r) => r.percent, cell: ({ getValue }) => <span className="tabular">{getValue<number>()}%</span>, size: 80 },
      { id: 'grade', header: 'Grade', accessorFn: (r) => r.grade, cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 80 },
      { id: 'result', header: 'Result', accessorFn: (r) => (r.passed ? 'Pass' : 'Fail'), cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
      {
        id: 'report',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Button variant="ghost" size="icon-sm" aria-label={`Report card for ${studentsLookup.name(row.original.studentId)}`} onClick={() => setReportFor(row.original)}>
            <FileText />
          </Button>
        ),
        size: 60,
      },
    );
    return cols;
  }, [subjectIds, lookup, studentsLookup]);

  if (exams.isError) return <ErrorState onRetry={() => exams.refetch()} />;

  return (
    <>
      <PageHeader eyebrow="Students" title="Results & Report Cards" description="View exam results by class and section, and print individual report cards." />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label>Class &amp; section</Label>
          <div className="flex gap-2">
            <ClassSelect
              value={classId}
              onChange={(c) => {
                setClassId(c);
                setSectionId(undefined);
              }}
              allowAll
            />
            <SectionSelect classId={classId} value={sectionId} onChange={setSectionId} allowAll />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label>Exam</Label>
          <ExamSelect exams={exams.data ?? []} value={effectiveExamId} onChange={setExamId} testId="results-exam" />
        </div>
      </div>

      {!effectiveExamId ? (
        <EmptyState title="No exams yet" description="Create an exam under Exams & Marks to see results here." />
      ) : results.isError ? (
        <ErrorState onRetry={() => results.refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={results.data ?? []}
          loading={results.isLoading}
          getRowId={(r) => r.studentId}
          initialSorting={[{ id: 'rank', desc: false }]}
          emptyTitle="No results yet"
          emptyDescription={exam?.status === 'Published' ? 'No marks recorded for this selection.' : 'Results appear once this exam is published.'}
          testId="student-results-table"
        />
      )}

      <ReportCardDialog
        open={reportFor !== null}
        onOpenChange={(open) => {
          if (!open) setReportFor(null);
        }}
        result={reportFor}
        exam={exam}
      />
    </>
  );
}
