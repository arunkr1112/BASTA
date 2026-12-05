import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Progress } from '@/components/ui/progress';
import { useStudentAttendance, useStudentAttendanceSummary } from '@/features/attendance/hooks';
import type { AttendanceStatus } from '@/features/attendance/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useStudentContext } from '../lib';

const CHIP: Record<AttendanceStatus, string> = {
  Present: 'bg-teal-soft text-teal-ink',
  Absent: 'bg-red-soft text-destructive',
  Late: 'bg-amber-soft text-amber-ink',
  Leave: 'bg-paper-2 text-ink-2',
  'Half day': 'bg-amber-soft text-amber-ink',
};

export function StudentAttendancePage() {
  const ctx = useStudentContext();
  const summary = useStudentAttendanceSummary(ctx.studentId);
  const records = useStudentAttendance(ctx.studentId);

  const loading = ctx.isLoading || summary.isLoading || records.isLoading;
  const errored = ctx.isError || summary.isError || records.isError;

  const s = summary.data;
  const last30 = [...(records.data ?? []).slice(0, 30)].reverse();
  const absences = (records.data ?? []).filter((r) => r.status === 'Absent').slice(0, 10);
  const low = !!s && s.percent < 75;

  return (
    <MobilePage title="Attendance" back>
      {loading ? (
        <CardSkeleton />
      ) : errored ? (
        <ErrorState onRetry={() => void Promise.all([ctx.refetch(), summary.refetch(), records.refetch()])} />
      ) : !ctx.studentId ? (
        <EmptyState title="No student record linked" />
      ) : (
        <>
          <PhoneCard>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs text-muted-foreground">This session</div>
                <div className={cn('font-display text-3xl font-semibold', low ? 'text-destructive' : 'text-teal-ink')}>{s ? `${s.percent}%` : '—'}</div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                {s ? `${s.present} of ${s.workingDays} working days` : ''}
                {low ? <div className="font-medium text-destructive">Below 75% minimum</div> : null}
              </div>
            </div>
            <Progress value={s?.percent ?? 0} className="mt-3" indicatorClassName={low ? 'bg-destructive' : 'bg-teal'} />
            <div className="mt-4 grid grid-cols-4 gap-2 text-center">
              {[
                ['Present', s?.present],
                ['Absent', s?.absent],
                ['Late', s?.late],
                ['Leave', s?.leave],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-paper-2 py-2">
                  <div className="text-lg font-semibold tabular">{value ?? '—'}</div>
                  <div className="text-[11px] text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
          </PhoneCard>

          <PhoneCard title="Last 30 days">
            {last30.length ? (
              <>
                <div className="grid grid-cols-6 gap-1.5" data-testid="attendance-strip">
                  {last30.map((r) => (
                    <div key={r.id} title={`${formatDate(r.date)} · ${r.status}`} className={cn('flex flex-col items-center rounded-lg py-1.5 text-[10px] leading-tight', CHIP[r.status])}>
                      <span className="text-sm font-semibold">{r.date.slice(8)}</span>
                      <span>{formatDateShort(r.date).slice(3)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  {(Object.keys(CHIP) as AttendanceStatus[]).map((k) => (
                    <span key={k} className="flex items-center gap-1">
                      <span className={cn('size-2.5 rounded-sm', CHIP[k])} /> {k}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState compact title="No attendance recorded yet" />
            )}
          </PhoneCard>

          <PhoneCard title="Absences">
            {absences.length ? (
              <ul className="divide-y divide-line">
                {absences.map((r) => (
                  <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <div className="font-medium">{formatDate(r.date)}</div>
                      <div className="text-xs text-muted-foreground">{r.remark ?? (r.parentNotified ? 'Parent was notified' : 'Marked by class teacher')}</div>
                    </div>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No absences" description="Full attendance so far." />
            )}
          </PhoneCard>
        </>
      )}
    </MobilePage>
  );
}
