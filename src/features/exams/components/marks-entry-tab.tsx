import { Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ExamSelect } from '@/features/exams/components/exam-select';
import { useEntryStatus } from '@/features/exams/hooks';
import type { MarksEntryStatus } from '@/features/exams/repository';
import type { Exam } from '@/features/exams/types';
import { pickActiveExam } from '@/features/exams/utils';
import { useStaffLookup } from '@/features/staff/hooks';
import { cn } from '@/lib/utils';

function cellTone(s: MarksEntryStatus) {
  if (s.total === 0) return 'bg-paper-2 text-muted-foreground';
  if (s.locked) return 'bg-teal-soft text-teal-ink';
  if (s.entered >= s.total) return 'bg-teal-soft text-teal-ink';
  if (s.entered > 0) return 'bg-amber-soft text-amber-ink';
  return 'bg-paper-2 text-muted-foreground';
}

export function MarksEntryTab({ exams }: { exams: Exam[] }) {
  const navigate = useNavigate();
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const [chosen, setChosen] = useState<string>();
  const examId = chosen ?? pickActiveExam(exams)?.id;
  const exam = exams.find((e) => e.id === examId);
  const status = useEntryStatus(examId);
  const canEnter = perms.has('exams:enter_marks') && exam?.status !== 'Published';

  const grid = useMemo(() => {
    const data = status.data ?? [];
    const classOrder = new Map(lookup.classes.map((c) => [c.id, c.order]));
    const sectionIds = [...new Set(data.map((s) => s.sectionId))].sort((a, b) => {
      const sa = lookup.sections.find((s) => s.id === a);
      const sb = lookup.sections.find((s) => s.id === b);
      return (classOrder.get(sa?.classId ?? '') ?? 0) - (classOrder.get(sb?.classId ?? '') ?? 0) || (sa?.name ?? '').localeCompare(sb?.name ?? '');
    });
    const subjectIds = [...new Set(data.map((s) => s.subjectId))].sort((a, b) => lookup.subjectName(a).localeCompare(lookup.subjectName(b)));
    const cells = new Map(data.map((s) => [`${s.sectionId}|${s.subjectId}`, s]));
    const pending = data.filter((s) => s.entered < s.total).length;
    const done = data.length - pending;
    return { sectionIds, subjectIds, cells, pending, done, total: data.length };
  }, [status.data, lookup]);

  const open = (s: MarksEntryStatus) => {
    if (!examId) return;
    navigate(`/exams/${examId}/marks?section=${encodeURIComponent(s.sectionId)}&subject=${encodeURIComponent(s.subjectId)}`);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label>Exam</Label>
          <ExamSelect exams={exams} value={examId} onChange={setChosen} testId="entry-exam" />
        </div>
        {status.data ? (
          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto" aria-live="polite">
            <Badge variant="success">Complete {grid.done}</Badge>
            <Badge variant={grid.pending ? 'warning' : 'outline'}>Pending {grid.pending}</Badge>
            <Badge variant="outline">{grid.total} section-subjects</Badge>
          </div>
        ) : null}
      </div>

      {!exam ? (
        <EmptyState compact title="No exam selected" description="Create an exam to start entering marks." />
      ) : status.isError ? (
        <ErrorState onRetry={() => status.refetch()} />
      ) : status.isLoading ? (
        <TableSkeleton cols={6} />
      ) : grid.sectionIds.length === 0 ? (
        <EmptyState compact title="Nothing to enter" description="No sections with mapped scholastic subjects are part of this exam." />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Each cell shows entered / total students and the subject teacher.{' '}
            {canEnter ? 'Click a cell to open the marks sheet.' : exam.status === 'Published' ? 'Results are published; marks are locked.' : 'You can view status but not enter marks.'}
          </p>
          <div className="overflow-x-auto rounded-xl border border-line" data-testid="entry-status-grid">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="bg-paper-2 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <th scope="col" className="sticky left-0 z-10 bg-paper-2 px-3 py-2">
                    Section
                  </th>
                  {grid.subjectIds.map((id) => (
                    <th key={id} scope="col" className="px-2 py-2 text-center whitespace-nowrap">
                      {lookup.subjectName(id)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.sectionIds.map((sectionId) => (
                  <tr key={sectionId} className="border-t border-line">
                    <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium whitespace-nowrap">
                      Class {lookup.sectionLabel(sectionId)}
                    </th>
                    {grid.subjectIds.map((subjectId) => {
                      const cell = grid.cells.get(`${sectionId}|${subjectId}`);
                      if (!cell) {
                        return (
                          <td key={subjectId} className="px-2 py-1.5 text-center text-muted-foreground">
                            —
                          </td>
                        );
                      }
                      const label = `${lookup.sectionLabel(sectionId)} ${lookup.subjectName(subjectId)}: ${cell.entered} of ${cell.total} entered${cell.locked ? ', locked' : ''}`;
                      const content = (
                        <>
                          <span className="flex items-center justify-center gap-1 font-medium tabular">
                            {cell.locked ? <Lock className="size-3" aria-hidden /> : null}
                            {cell.entered}/{cell.total}
                          </span>
                          <span className="block truncate text-[11px] opacity-80">{cell.teacherId ? staff.name(cell.teacherId) : 'Unassigned'}</span>
                        </>
                      );
                      return (
                        <td key={subjectId} className="p-1">
                          {canEnter ? (
                            <button
                              type="button"
                              onClick={() => open(cell)}
                              aria-label={label}
                              className={cn('w-full min-w-24 rounded-md px-2 py-1.5 text-center transition-colors outline-none hover:ring-2 hover:ring-ring/30 focus-visible:ring-2 focus-visible:ring-ring/40', cellTone(cell))}
                            >
                              {content}
                            </button>
                          ) : (
                            <div aria-label={label} className={cn('w-full min-w-24 rounded-md px-2 py-1.5 text-center', cellTone(cell))}>
                              {content}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-teal-soft" /> Complete
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-amber-soft" /> Partially entered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-paper-2 ring-1 ring-line" /> Not started
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-3" aria-hidden /> Locked
            </span>
          </div>
        </>
      )}
    </div>
  );
}
