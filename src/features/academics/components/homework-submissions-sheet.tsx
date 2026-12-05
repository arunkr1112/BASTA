import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import type { Homework, HomeworkSubmission } from '@/features/academics/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const SUBMISSION_STATUSES: HomeworkSubmission['status'][] = ['Pending', 'Submitted', 'Late', 'Checked'];

interface HomeworkSubmissionsSheetProps {
  homework: Homework | null;
  onClose: () => void;
  canEdit: boolean;
}

/** Per-student submission status, opened from a homework row. */
export function HomeworkSubmissionsSheet({ homework, onClose, canEdit }: HomeworkSubmissionsSheetProps) {
  return (
    <Sheet open={!!homework} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg" data-testid="homework-submissions-sheet">
        {homework ? <SheetBody homework={homework} canEdit={canEdit} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function SheetBody({ homework, canEdit }: { homework: Homework; canEdit: boolean }) {
  const lookup = useAcademicsLookup();
  const students = useStudentsLookup();
  const { setSubmission } = useAcademicsMutations();

  const rows = [...homework.submissions].sort((a, b) => (students.get(a.studentId)?.rollNo ?? 0) - (students.get(b.studentId)?.rollNo ?? 0));

  return (
    <>
      <SheetHeader className="pr-10">
        <SheetTitle>{homework.title}</SheetTitle>
        <SheetDescription>
          {lookup.subjectName(homework.subjectId)} · Class {lookup.sectionLabel(homework.sectionId)} · due {formatDate(homework.dueDate)}
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-3 px-5 pb-5">
        {homework.description ? <p className="text-sm text-muted-foreground">{homework.description}</p> : null}
        <ul className="divide-y divide-line">
          {rows.map((s) => (
            <li key={s.studentId} className="flex flex-col gap-2 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {students.get(s.studentId)?.rollNo ?? '—'}. {students.name(s.studentId)}
                </span>
                {s.submittedOn ? <span className="text-xs text-muted-foreground">{formatDate(s.submittedOn)}</span> : null}
              </div>
              <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label={`Status for ${students.name(s.studentId)}`}>
                {SUBMISSION_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    role="radio"
                    aria-checked={s.status === st}
                    disabled={!canEdit || setSubmission.isPending}
                    onClick={() =>
                      setSubmission.mutate({
                        homeworkId: homework.id,
                        studentId: s.studentId,
                        patch: { status: st, submittedOn: st === 'Pending' ? undefined : (s.submittedOn ?? DEMO_TODAY_ISO) },
                      })
                    }
                    className={cn(
                      'h-9 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                      s.status === st
                        ? st === 'Checked'
                          ? 'border-teal-ink/30 bg-teal-soft text-teal-ink'
                          : st === 'Late'
                            ? 'border-amber-ink/30 bg-amber-soft text-amber-ink'
                            : st === 'Submitted'
                              ? 'border-navy/30 bg-navy/10 text-navy'
                              : 'border-line bg-paper-2 text-foreground'
                        : 'border-line text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
