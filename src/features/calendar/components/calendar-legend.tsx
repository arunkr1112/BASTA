import { CALENDAR_EVENT_STATUSES, STATUS_COLORS, STATUS_LABELS } from '@/features/calendar/types';
import { cn } from '@/lib/utils';

/** Status dot + label legend, kept visually consistent with every status dot elsewhere on the calendar. */
export function CalendarLegend({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground', className)}>
      {CALENDAR_EVENT_STATUSES.map((status) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <span className={cn('size-2.5 rounded-full', STATUS_COLORS[status].dot)} aria-hidden />
          {STATUS_LABELS[status]}
        </span>
      ))}
    </div>
  );
}
