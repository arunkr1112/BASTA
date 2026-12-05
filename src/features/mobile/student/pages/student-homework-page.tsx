import { BookOpen, Upload } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { useAcademicsMutations, useHomework } from '@/features/academics/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';

import { TODAY, useStudentContext } from '../lib';

export function StudentHomeworkPage() {
  const ctx = useStudentContext();
  const homework = useHomework(ctx.studentId ? { studentId: ctx.studentId } : undefined);
  const { setSubmission } = useAcademicsMutations();
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  if (ctx.isLoading || homework.isLoading) return <MobilePage title="Homework"><CardSkeleton /></MobilePage>;
  if (ctx.isError || homework.isError) return <MobilePage title="Homework"><ErrorState onRetry={() => void Promise.all([ctx.refetch(), homework.refetch()])} /></MobilePage>;

  const list = [...(homework.data ?? [])].sort((a, b) => b.dueDate.localeCompare(a.dueDate));

  const submit = async (homeworkId: string) => {
    if (!ctx.studentId) return;
    setUploadingId(homeworkId);
    await setSubmission.mutateAsync({ homeworkId, studentId: ctx.studentId, patch: { status: TODAY <= (list.find((h) => h.id === homeworkId)?.dueDate ?? TODAY) ? 'Submitted' : 'Late', submittedOn: TODAY } });
    setUploadingId(null);
  };

  return (
    <MobilePage title="Homework">
      <DemoNotice>File upload is simulated — tapping "Mark submitted" records your submission instantly.</DemoNotice>
      {list.length === 0 ? (
        <EmptyState icon={BookOpen} title="No homework assigned" />
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((h) => {
            const mine = h.submissions.find((s) => s.studentId === ctx.studentId);
            const overdue = h.dueDate < TODAY && (!mine || mine.status === 'Pending');
            return (
              <PhoneCard key={h.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{h.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {ctx.lookup.subjectName(h.subjectId)} · due {formatDateShort(h.dueDate)}
                    </div>
                  </div>
                  <StatusBadge status={overdue ? 'Overdue' : (mine?.status ?? 'Pending')} />
                </div>
                {h.description ? <p className="mt-2 text-sm text-muted-foreground">{h.description}</p> : null}
                {!mine || mine.status === 'Pending' ? (
                  <Button
                    size="sm"
                    className="mt-3"
                    loading={uploadingId === h.id && setSubmission.isPending}
                    onClick={() => void submit(h.id)}
                    data-testid={`homework-submit-${h.id}`}
                  >
                    <Upload /> Mark submitted
                  </Button>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {mine.status} {mine.submittedOn ? `on ${formatDateShort(mine.submittedOn)}` : ''}
                  </p>
                )}
              </PhoneCard>
            );
          })}
        </div>
      )}
    </MobilePage>
  );
}
