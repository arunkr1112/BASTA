import type { ColumnDef } from '@tanstack/react-table';
import { Award, CheckCircle2, Download, TrendingUp, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { SubjectAveragesChart } from '@/features/exams/components/subject-averages-chart';
import { useExam, useExamsMutations, useResults, useSubjectAverages } from '@/features/exams/hooks';
import type { StudentResult } from '@/features/exams/types';
import { marksLabel, subjectColumns, summariseResults } from '@/features/exams/utils';
import { SectionSelect } from '@/features/shared/components/class-section-select';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';

export function ExamResultsPage() {
  const { examId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const sectionId = params.get('section') ?? undefined;
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const studentsLookup = useStudentsLookup();
  const exam = useExam(examId);
  const results = useResults(examId, sectionId);
  const averages = useSubjectAverages(examId);
  const { publish } = useExamsMutations();
  const [publishOpen, setPublishOpen] = useState(false);

  const summary = useMemo(() => summariseResults(results.data ?? []), [results.data]);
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
        accessorFn: (r) => r.subjects.find((s) => s.subjectId === subjectId)?.marks ?? -1,
        cell: ({ row }) => {
          const subject = row.original.subjects.find((s) => s.subjectId === subjectId);
          if (!subject) return <span className="text-muted-foreground">—</span>;
          return (
            <span className="tabular">
              {marksLabel(subject.marks, subject.absent)}/{subject.maxMarks}
            </span>
          );
        },
        size: 100,
      });
    }
    cols.push(
      { id: 'total', header: 'Total', accessorFn: (r) => r.total, cell: ({ row }) => <span className="font-medium tabular">{row.original.total}/{row.original.maxTotal}</span>, size: 100 },
      { id: 'percent', header: '%', accessorFn: (r) => r.percent, cell: ({ getValue }) => <span className="tabular">{getValue<number>()}%</span>, size: 80 },
      { id: 'grade', header: 'Grade', accessorFn: (r) => r.grade, cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 80 },
      { id: 'result', header: 'Result', accessorFn: (r) => (r.passed ? 'Pass' : 'Fail'), cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
    );
    return cols;
  }, [subjectIds, lookup, studentsLookup]);

  const exportCsv = () => {
    const headers = ['Rank', 'Admission no', 'Name', 'Section', ...subjectIds.map((id) => lookup.subjectName(id)), 'Total', 'Max total', 'Percent', 'Grade', 'Result'];
    const rows = (results.data ?? []).map((r) => {
      const student = studentsLookup.get(r.studentId);
      return [
        r.rank,
        student?.admissionNo,
        student?.name,
        lookup.sectionLabel(student?.sectionId),
        ...subjectIds.map((id) => {
          const s = r.subjects.find((x) => x.subjectId === id);
          return s ? marksLabel(s.marks, s.absent) : '';
        }),
        r.total,
        r.maxTotal,
        r.percent,
        r.grade,
        r.passed ? 'Pass' : 'Fail',
      ];
    });
    downloadCsv(`${exam.data?.name ?? 'exam'}-results`, headers, rows);
  };

  if (exam.isLoading) return <PageSkeleton />;
  if (exam.isError || !exam.data) return <ErrorState title="Exam not found" onRetry={() => exam.refetch()} />;
  if (results.isError) return <ErrorState onRetry={() => results.refetch()} />;

  const canPublish = perms.has('exams:publish') && exam.data.status !== 'Published';

  return (
    <>
      <PageHeader
        eyebrow="Exams & Marks"
        title={`${exam.data.name} · Results`}
        description={`${results.data?.length ?? 0} students appeared.`}
        breadcrumbs={[{ label: 'Exams & Marks', to: '/exams' }, { label: 'Results' }]}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!results.data?.length}>
              <Download /> Export CSV
            </Button>
            {canPublish ? (
              <Button onClick={() => setPublishOpen(true)} data-testid="publish-results">
                <Upload /> Publish results
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SectionSelect
          value={sectionId}
          onChange={(v) => {
            const next = new URLSearchParams(params);
            if (v) next.set('section', v);
            else next.delete('section');
            setParams(next, { replace: true });
          }}
          allowAll
        />
        <StatusBadge status={exam.data.status} />
      </div>

      <StatGrid className="mb-6">
        <StatCard
          label="Pass %"
          value={`${summary.passPercent}%`}
          hint={`${summary.passCount}/${summary.count} passed`}
          icon={CheckCircle2}
          tone={summary.passPercent >= 80 ? 'success' : summary.passPercent >= 50 ? 'warning' : 'danger'}
        />
        <StatCard label="Class average" value={`${summary.averagePercent}%`} icon={TrendingUp} />
        {summary.toppers.map((t, i) => (
          <StatCard key={t.studentId} label={`Rank ${i + 1}`} value={studentsLookup.name(t.studentId)} hint={`${t.percent}% · ${t.grade}`} icon={Award} />
        ))}
      </StatGrid>

      <Section title="Subject-wise performance" description="Average percentage and pass rate per subject." className="mb-6">
        <SubjectAveragesChart data={(averages.data ?? []).map((a) => ({ subjectId: a.subjectId, label: lookup.subjectName(a.subjectId), average: a.average, passRate: a.passRate }))} />
      </Section>

      <Section title="Results">
        <DataTable
          columns={columns}
          data={results.data ?? []}
          loading={results.isLoading}
          getRowId={(r) => r.studentId}
          initialSorting={[{ id: 'rank', desc: false }]}
          emptyTitle="No results yet"
          emptyDescription="Marks need to be entered before results can be shown."
          testId="exam-results-table"
        />
      </Section>

      <ConfirmDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        title={`Publish results for ${exam.data.name}?`}
        description="Marks are locked for every subject and results become visible to students and parents. This cannot be undone from here."
        confirmLabel="Publish results"
        loading={publish.isPending}
        onConfirm={async () => {
          await publish.mutateAsync(examId).catch(() => undefined);
        }}
      />
    </>
  );
}
