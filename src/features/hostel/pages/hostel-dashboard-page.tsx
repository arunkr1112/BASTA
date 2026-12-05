import { AlertTriangle, ArrowRight, BedDouble, ClipboardCheck, Coins, DoorOpen, LogOut, Soup, Users, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BlockOccupancyChart } from '@/features/hostel/components/block-occupancy-chart';
import { useHostelStats } from '@/features/hostel/hooks';
import { formatINR } from '@/lib/format';

interface AttentionRow {
  id: string;
  icon: LucideIcon;
  text: string;
  to: string;
  linkLabel: string;
  severity: 'danger' | 'warning' | 'info';
}

const severityClass: Record<AttentionRow['severity'], string> = {
  danger: 'bg-red-soft text-destructive',
  warning: 'bg-amber-soft text-amber-ink',
  info: 'bg-paper-2 text-ink-2',
};

export function HostelDashboardPage() {
  const stats = useHostelStats();
  const s = stats.data;

  const attention = useMemo<AttentionRow[]>(() => {
    if (!s) return [];
    const rows: AttentionRow[] = [];
    if (s.passesPending > 0) rows.push({ id: 'passes', icon: DoorOpen, severity: 'warning', text: `${s.passesPending} leave pass${s.passesPending === 1 ? '' : 'es'} waiting for a decision`, to: '/hostel/passes', linkLabel: 'Review passes' });
    if (s.roomsToInspect > 0) rows.push({ id: 'inspect', icon: ClipboardCheck, severity: 'warning', text: `${s.roomsToInspect} room${s.roomsToInspect === 1 ? '' : 's'} due for inspection`, to: '/hostel/rooms', linkLabel: 'Inspect rooms' });
    if (s.duesStudents > 0) rows.push({ id: 'dues', icon: Coins, severity: 'danger', text: `${s.duesStudents} boarder${s.duesStudents === 1 ? '' : 's'} with ${formatINR(s.duesTotal)} in hostel fees due`, to: '/hostel/fees', linkLabel: 'Collect fees' });
    return rows;
  }, [s]);

  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !s) return <ErrorState onRetry={() => stats.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Hostel"
        title="Hostel Dashboard"
        description="Occupancy, mess, passes and fees at a glance."
      />

      <StatGrid className="mb-6">
        <StatCard label="Occupancy" value={`${s.occupancyPercent}%`} hint={`${s.occupied} of ${s.capacity} beds`} icon={BedDouble} testId="stat-occupancy" />
        <StatCard label="On leave now" value={s.onLeaveNow} hint="Boarders currently out on pass" icon={LogOut} testId="stat-on-leave" />
        <StatCard label="Passes pending" value={s.passesPending} hint={s.passesPending ? 'Awaiting a decision' : 'None pending'} icon={DoorOpen} tone={s.passesPending ? 'warning' : 'success'} testId="stat-passes-pending" />
        <StatCard label="Visitors today" value={s.visitorsToday} icon={Users} testId="stat-visitors" />
        <StatCard label="Hostel dues" value={formatINR(s.duesTotal)} hint={`${s.duesStudents} boarders`} icon={Coins} tone={s.duesTotal ? 'warning' : 'success'} testId="stat-dues" />
        <StatCard label="Special diets" value={s.specialDiets} hint="Flagged for the mess" icon={Soup} testId="stat-diets" />
        <StatCard label="Rooms to inspect" value={s.roomsToInspect} icon={ClipboardCheck} tone={s.roomsToInspect ? 'warning' : 'success'} testId="stat-rooms-to-inspect" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Items derived from today's data. Resolve them from the linked page.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="hostel-attention">
                {attention.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${severityClass[row.severity]}`}>
                      <row.icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1">{row.text}</span>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={row.to}>
                        {row.linkLabel} <ArrowRight />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={AlertTriangle} title="All clear" description="Nothing needs your attention right now." />
            )}
          </Section>

          <Section title="Occupancy by block" description="Occupied vs capacity beds">
            <BlockOccupancyChart data={s.byBlock} />
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Mess today" description="Meal-wise attendance recorded so far">
            {s.messToday.length ? (
              <ul className="space-y-3" data-testid="mess-today">
                {s.messToday.map((m) => {
                  const pct = m.total > 0 ? Math.round((m.present / m.total) * 100) : 0;
                  return (
                    <li key={m.meal}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium">{m.meal}</span>
                        <span className="text-muted-foreground tabular">{m.present} / {m.total}</span>
                      </div>
                      <Progress value={pct} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState compact title="No meals recorded yet today" />
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
