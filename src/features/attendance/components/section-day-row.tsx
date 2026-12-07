import { BellRing, ClipboardCheck, Pencil } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { SectionDaySummary } from '@/features/attendance/types';
import { percentTone, sectionPercent } from '@/features/attendance/utils';
import { cn } from '@/lib/utils';

interface SectionDayRowProps {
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

/** Compact single-line alternative to `SectionDayCard`, for the list view. */
export function SectionDayRow({ summary, label, teacherName, minimumPercent, canMark, reminded, onRemind }: SectionDayRowProps) {
  const percent = sectionPercent(summary);
  const tone = percentTone(percent, minimumPercent);
  const markHref = `/attendance/mark?section=${encodeURIComponent(summary.sectionId)}&date=${summary.date}`;

  return (
    <div
      data-testid={`section-row-${summary.sectionId}`}
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2.5 sm:flex-nowrap',
        summary.marked ? 'border-line' : 'border-amber-ink/30',
      )}
    >
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate text-sm font-semibold">Class {label}</p>
        <p className="truncate text-xs text-muted-foreground">
          {summary.total} students{teacherName ? ` · ${teacherName}` : ''}
        </p>
      </div>

      {summary.marked ? (
        <>
          <div className="flex shrink-0 items-center gap-3 text-xs tabular">
            <span className="text-teal-ink">P {summary.present}</span>
            <span className="text-destructive">A {summary.absent}</span>
            <span className="text-amber-ink">L {summary.late}</span>
          </div>
          <div className="flex w-32 shrink-0 items-center gap-2">
            <Progress value={percent} aria-label={`${percent}% present`} indicatorClassName={INDICATOR[tone]} />
            <span className="w-9 shrink-0 text-right text-xs font-semibold tabular">{percent}%</span>
          </div>
        </>
      ) : (
        <Badge variant="warning" className="shrink-0">
          Not marked
        </Badge>
      )}

      <div className="flex shrink-0 items-center gap-2">
        {!summary.marked && onRemind ? (
          <Button size="sm" variant="ghost" onClick={() => onRemind(summary)} disabled={reminded} data-testid={`remind-${summary.sectionId}`}>
            <BellRing /> {reminded ? 'Sent' : 'Remind'}
          </Button>
        ) : null}
        {canMark ? (
          <Button asChild size="sm" variant={summary.marked ? 'outline' : 'default'}>
            <Link to={markHref} data-testid={`mark-${summary.sectionId}`}>
              {summary.marked ? <Pencil /> : <ClipboardCheck />}
              {summary.marked ? 'Edit' : 'Mark'}
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
