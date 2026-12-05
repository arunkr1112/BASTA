import { AlertTriangle, ArrowRight, BookCopy, BookOpen, BookX, CalendarClock, Coins, Undo2, Users, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { CategoryMixChart, IssuesByClassChart, MonthlyCirculationChart } from '@/features/library/components/library-charts';
import { useLibraryStats } from '@/features/library/hooks';
import { pluralise } from '@/features/library/utils';
import { formatINR, formatNumber } from '@/lib/format';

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

export function LibraryDashboardPage() {
  const perms = usePermissions();
  const stats = useLibraryStats();
  const s = stats.data;

  const attention = useMemo<AttentionRow[]>(() => {
    if (!s) return [];
    const rows: AttentionRow[] = [];
    if (s.overdue > 0) rows.push({ id: 'overdue', icon: CalendarClock, severity: 'danger', text: `${pluralise(s.overdue, 'book is', 'books are')} overdue`, to: '/library/circulation?status=Overdue', linkLabel: 'Chase returns' });
    if (s.finesPending > 0) rows.push({ id: 'fines', icon: Coins, severity: 'warning', text: `${formatINR(s.finesPending)} in fines waiting to be collected`, to: '/library/fines', linkLabel: 'Collect fines' });
    if (s.lost > 0) rows.push({ id: 'lost', icon: BookX, severity: 'warning', text: `${pluralise(s.lost, 'book')} marked lost with charges pending`, to: '/library/fines', linkLabel: 'Review lost books' });
    return rows;
  }, [s]);

  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !s) return <ErrorState onRetry={() => stats.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Library Dashboard"
        description="Stock, circulation and fines at a glance. Figures update as books are issued and returned."
        actions={
          perms.has('library:issue') ? (
            <Button asChild>
              <Link to="/library/circulation" data-testid="dashboard-open-circulation">
                <BookOpen /> Issue & Return
              </Link>
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Titles / copies" value={`${formatNumber(s.totalTitles)} / ${formatNumber(s.totalCopies)}`} hint="In the catalogue" icon={BookCopy} testId="stat-titles" />
        <StatCard label="Issued now" value={formatNumber(s.issuedNow)} hint={`${formatNumber(s.totalCopies - s.issuedNow)} on the shelves`} icon={BookOpen} testId="stat-issued" />
        <StatCard label="Overdue" value={formatNumber(s.overdue)} hint={s.overdue ? 'Past due date' : 'All on time'} icon={CalendarClock} tone={s.overdue ? 'danger' : 'success'} testId="stat-overdue" />
        <StatCard label="Issued today" value={formatNumber(s.issuedToday)} icon={BookOpen} testId="stat-issued-today" />
        <StatCard label="Returned today" value={formatNumber(s.returnedToday)} icon={Undo2} testId="stat-returned-today" />
        <StatCard label="Fines pending" value={formatINR(s.finesPending)} hint={`${formatINR(s.finesCollectedThisMonth)} collected this month`} icon={Coins} tone={s.finesPending ? 'warning' : 'success'} testId="stat-fines" />
        <StatCard label="Active readers" value={formatNumber(s.activeReaders)} hint="Borrowed in the last 30 days" icon={Users} testId="stat-readers" />
        <StatCard label="Lost" value={formatNumber(s.lost)} hint={s.lost ? 'Charges raised' : 'None'} icon={BookX} tone={s.lost ? 'warning' : 'default'} testId="stat-lost" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Resolve these from the linked page.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="library-attention">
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
              <EmptyState compact icon={AlertTriangle} title="All clear" description="No overdue books, fines or losses outstanding." />
            )}
          </Section>

          <Section title="Monthly circulation" description="Books issued and returned, last six months">
            <MonthlyCirculationChart data={s.monthlyCirculation} />
          </Section>

          <Section title="Issues by class" description="Loans per class, all time">
            <IssuesByClassChart data={s.issuesByClass} />
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Category mix" description="Copies held per category">
            <CategoryMixChart data={s.categoryMix} />
          </Section>

          <Section title="Top titles" description="Most borrowed, all time">
            {s.topTitles.length ? (
              <ol className="divide-y divide-line" data-testid="top-titles">
                {s.topTitles.map((t, i) => (
                  <li key={t.title} className="flex items-center gap-3 py-2 text-sm">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-paper-2 text-xs font-semibold text-ink-2">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular">{pluralise(t.count, 'loan')}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState compact title="No loans yet" />
            )}
            <Button variant="link" size="sm" className="mt-2 px-0" asChild>
              <Link to="/library/catalogue">
                Open catalogue <ArrowRight />
              </Link>
            </Button>
          </Section>
        </div>
      </div>
    </>
  );
}
