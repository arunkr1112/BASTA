import { BellRing, ClipboardCheck, Pencil } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { SectionDaySummary } from '@/features/attendance/types';
import { percentTone, sectionPercent } from '@/features/attendance/utils';
import { cn } from '@/lib/utils';

interface SectionDayCardProps {
  summary: SectionDaySummary;
  label: string;
  teacherName?: string;
  minimumPercent: number;
  canMark: boolean;
  reminded?: boolean;
  onRemind?: (summary: SectionDaySummary) => void;
}

const INDICATOR: Record<ReturnType<typeof percentTone>, string> = {
  success: 'bg-teal',
  warning: 'bg-amber-ink',
  danger: 'bg-destructive',
};

export function SectionDayCard({ summary, label, teacherName, minimumPercent, canMark, reminded, onRemind }: SectionDayCardProps) {
  const percent = sectionPercent(summary);
  const tone = percentTone(percent, minimumPercent);
  const markHref = `/attendance/mark?section=${encodeURIComponent(summary.sectionId)}&date=${summary.date}`;

  return (
    <article
      data-testid={`section-card-${summary.sectionId}`}
      className={cn('flex flex-col gap-3 rounded-2xl border bg-card p-4', summary.marked ? 'border-line' : 'border-amber-ink/30')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold">Class {label}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {summary.total} students{teacherName ? ` · ${teacherName}` : ''}
          </p>
        </div>
        {summary.marked ? <Badge variant="success">Marked</Badge> : <Badge variant="warning">Not marked</Badge>}
      </div>

      {summary.marked ? (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-teal-soft px-2 py-1.5">
              <dt className="text-[11px] font-medium text-teal-ink uppercase">Present</dt>
              <dd className="font-display text-lg font-semibold text-teal-ink tabular">{summary.present}</dd>
            </div>
            <div className="rounded-lg bg-red-soft px-2 py-1.5">
              <dt className="text-[11px] font-medium text-destructive uppercase">Absent</dt>
              <dd className="font-display text-lg font-semibold text-destructive tabular">{summary.absent}</dd>
            </div>
            <div className="rounded-lg bg-amber-soft px-2 py-1.5">
              <dt className="text-[11px] font-medium text-amber-ink uppercase">Late</dt>
              <dd className="font-display text-lg font-semibold text-amber-ink tabular">{summary.late}</dd>
            </div>
          </dl>
          <div className="flex items-center gap-2">
            <Progress value={percent} aria-label={`${percent}% present`} indicatorClassName={INDICATOR[tone]} />
            <span className="w-10 shrink-0 text-right text-xs font-semibold tabular">{percent}%</span>
          </div>
        </>
      ) : (
        <p className="rounded-lg border border-dashed border-line-2 px-3 py-3 text-center text-xs text-muted-foreground">
          Attendance has not been recorded for this day.
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2">
        {canMark ? (
          <Button asChild size="sm" variant={summary.marked ? 'outline' : 'default'} className="flex-1">
            <Link to={markHref} data-testid={`mark-${summary.sectionId}`}>
              {summary.marked ? <Pencil /> : <ClipboardCheck />}
              {summary.marked ? 'Edit' : 'Mark'}
            </Link>
          </Button>
        ) : null}
        {!summary.marked && onRemind ? (
          <Button size="sm" variant="ghost" className="flex-1" onClick={() => onRemind(summary)} disabled={reminded} data-testid={`remind-${summary.sectionId}`}>
            <BellRing /> {reminded ? 'Reminder sent' : 'Remind teacher'}
          </Button>
        ) : null}
      </div>
    </article>
  );
}
