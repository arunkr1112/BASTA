import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup, useTimetableClashes } from '@/features/academics/hooks';
import { DAY_LABELS, type PeriodDef } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';

interface ClashPanelProps {
  periods: PeriodDef[];
  onOpenSection: (sectionId: string) => void;
}

/** Teachers double-booked in the same day and period across sections. */
export function TimetableClashPanel({ periods, onOpenSection }: ClashPanelProps) {
  const clashes = useTimetableClashes();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const periodLabel = (n: number) => periods.find((p) => p.period === n)?.label ?? `P${n}`;
  const count = clashes.data?.length ?? 0;

  return (
    <Section
      title="Clashes"
      description={count ? `${count} teacher ${count === 1 ? 'clash' : 'clashes'} need fixing.` : 'No teacher is double-booked.'}
      className="print:hidden"
      id="clashes"
    >
      {clashes.isError ? (
        <ErrorState onRetry={() => clashes.refetch()} />
      ) : clashes.isLoading ? (
        <TableSkeleton rows={2} cols={3} />
      ) : count === 0 ? (
        <EmptyState compact icon={CheckCircle2} title="Timetable is clash-free" description="Every teacher has at most one section per period." />
      ) : (
        <ul className="divide-y divide-line" data-testid="clash-list">
          {clashes.data!.map((c, i) => (
            <li key={`${c.teacherId}-${c.day}-${c.period}-${c.sectionId}-${i}`} className="flex items-center gap-3 py-2 text-sm">
              <AlertTriangle className="size-4 shrink-0 text-destructive" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="font-medium">{staff.name(c.teacherId)}</div>
                <div className="text-xs text-muted-foreground">
                  {DAY_LABELS[c.day]} · {periodLabel(c.period)} · also booked for Class {lookup.sectionLabel(c.sectionId)}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => onOpenSection(c.sectionId)}>
                Open {lookup.sectionLabel(c.sectionId)}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
