import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useExams, useExamsMutations, useStudentResults } from '@/features/exams/hooks';
import type { Exam, StudentResult, SubjectResult } from '@/features/exams/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';

import { useStudentContext } from '../lib';

const reevalFormSchema = z.object({ reason: z.string().min(5, 'Tell us why (at least 5 characters)') });
type ReevalFormValues = z.infer<typeof reevalFormSchema>;

export function StudentResultsPage() {
  const ctx = useStudentContext();
  const exams = useExams();
  const results = useStudentResults(ctx.studentId);
  const [openExamId, setOpenExamId] = useState<string | null>(null);

  const loading = ctx.isLoading || exams.isLoading || results.isLoading;
  const errored = ctx.isError || exams.isError || results.isError;

  return (
    <MobilePage title="Results" subtitle="Published exam results">
      {loading ? (
        <CardSkeleton />
      ) : errored ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), exams.refetch(), results.refetch()])} />
      ) : !ctx.studentId ? (
        <EmptyState title="No student record linked" />
      ) : (
        <ResultsBody studentId={ctx.studentId} exams={exams.data ?? []} results={results.data ?? []} openExamId={openExamId} setOpenExamId={setOpenExamId} />
      )}
    </MobilePage>
  );
}

function ResultsBody({
  studentId,
  exams,
  results,
  openExamId,
  setOpenExamId,
}: {
  studentId: string;
  exams: Exam[];
  results: StudentResult[];
  openExamId: string | null;
  setOpenExamId: (id: string | null) => void;
}) {
  const examById = new Map(exams.map((e) => [e.id, e]));
  const rows = results
    .filter((r) => examById.get(r.examId)?.status === 'Published')
    .map((r) => ({ result: r, exam: examById.get(r.examId)! }))
    .sort((a, b) => b.exam.startDate.localeCompare(a.exam.startDate));

  const open = rows.find((r) => r.exam.id === openExamId) ?? null;

  if (rows.length === 0) {
    return <EmptyState icon={ClipboardList} title="No published results yet" description="Results appear here once the school publishes them." />;
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {rows.map(({ result, exam }) => (
          <button
            key={exam.id}
            type="button"
            onClick={() => setOpenExamId(exam.id)}
            className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 text-left transition-colors hover:bg-muted"
            data-testid={`result-${exam.id}`}
          >
            <div className="min-w-0 flex-1">
              <div className="font-medium">{exam.name}</div>
              <div className="text-xs text-muted-foreground">
                {result.total}/{result.maxTotal} · {result.percent}% · Rank {result.rank}
              </div>
            </div>
            <StatusBadge status={result.passed ? 'Passed' : 'Failed'} />
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        ))}
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenExamId(null)}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto px-4 pb-6">
          {open ? <ResultDetail studentId={studentId} exam={open.exam} result={open.result} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function ResultDetail({ studentId, exam, result }: { studentId: string; exam: Exam; result: StudentResult }) {
  const lookup = useAcademicsLookup();
  const [reevalFor, setReevalFor] = useState<SubjectResult | null>(null);
  const { requestReevaluation } = useExamsMutations();
  const form = useForm<ReevalFormValues>({ resolver: zodResolver(reevalFormSchema), defaultValues: { reason: '' } });

  const submit = async (v: ReevalFormValues) => {
    if (!reevalFor) return;
    await requestReevaluation.mutateAsync({ examId: exam.id, studentId, subjectId: reevalFor.subjectId, reason: v.reason });
    form.reset({ reason: '' });
    setReevalFor(null);
  };

  return (
    <>
      <SheetHeader className="px-0">
        <SheetTitle>{exam.name}</SheetTitle>
        <SheetDescription>
          {result.total}/{result.maxTotal} · {result.percent}% · Grade {result.grade} · Rank {result.rank}
        </SheetDescription>
      </SheetHeader>
      <PhoneCard>
        <ul className="divide-y divide-line">
          {result.subjects.map((s) => (
            <li key={s.subjectId} className="flex items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <div className="font-medium">{lookup.subjectName(s.subjectId)}</div>
                <div className="text-xs text-muted-foreground">
                  {s.absent ? 'Absent' : `${s.marks}/${s.maxMarks}`} · Grade {s.grade}
                </div>
              </div>
              {!s.absent ? (
                <Button variant="outline" size="sm" onClick={() => setReevalFor(s)} data-testid={`reeval-${s.subjectId}`}>
                  Re-evaluate
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </PhoneCard>

      <Sheet open={!!reevalFor} onOpenChange={(o) => !o && setReevalFor(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Request re-evaluation</SheetTitle>
            <SheetDescription>
              {reevalFor ? lookup.subjectName(reevalFor.subjectId) : ''} · {exam.name}
            </SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4 px-5 pb-6">
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="Why do you think the marks should be reviewed?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" loading={requestReevaluation.isPending} data-testid="reeval-submit">
                Submit request
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </>
  );
}
