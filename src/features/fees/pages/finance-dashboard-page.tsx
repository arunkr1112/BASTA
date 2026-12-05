import { AlertTriangle, ArrowRight, BadgePercent, Coins, Receipt as ReceiptIcon, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { HorizontalBars, MonthlyCollectionChart, PaymentModePie } from '@/features/fees/components/charts';
import { useCollectionSummary, useConcessionTypes, useDues, useMonthlyCollection, useReceipts, useStudentConcessions } from '@/features/fees/hooks';
import { PAYMENT_MODES } from '@/features/fees/types';
import { sumReceipts } from '@/features/fees/utils';
import { useStudentsLookup } from '@/features/students/hooks';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { formatINR, formatNumber } from '@/lib/format';

const THIS_MONTH = DEMO_TODAY_ISO.slice(0, 7);

export function FinanceDashboardPage() {
  const perms = usePermissions();
  const navigate = useNavigate();
  const today = useCollectionSummary(DEMO_TODAY_ISO);
  const monthly = useMonthlyCollection(9);
  const receipts = useReceipts();
  const dues = useDues();
  const concessions = useStudentConcessions();
  const types = useConcessionTypes();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();

  const monthReceipts = useMemo(() => (receipts.data ?? []).filter((r) => r.date.startsWith(THIS_MONTH)), [receipts.data]);

  const stats = useMemo(() => {
    const paid = monthReceipts.filter((r) => r.status === 'Paid');
    const outstandingTotal = (dues.data ?? []).reduce((a, d) => a + d.totalDue, 0);
    const defaulters = (dues.data ?? []).filter((d) => d.overdueDays > 0).length;
    // Concession value this month: approved concessions applied on this month's ledger lines.
    const concessionValue = (dues.data ?? []).flatMap((d) => d.entries).filter((e) => e.period === THIS_MONTH).reduce((a, e) => a + e.concession, 0);
    const reversed = monthReceipts.filter((r) => r.status === 'Cancelled' || r.status === 'Refunded').length;
    const pendingRefunds = (receipts.data ?? []).filter((r) => r.status === 'Refund requested').length;
    const pendingConcessions = (concessions.data ?? []).filter((c) => c.status === 'Pending').length;
    return { month: sumReceipts(paid), outstandingTotal, defaulters, concessionValue, reversed, pendingRefunds, pendingConcessions };
  }, [monthReceipts, dues.data, receipts.data, concessions.data]);

  const modeSplit = useMemo(() => {
    const agg = Object.fromEntries(PAYMENT_MODES.map((m) => [m, 0])) as Record<string, number>;
    for (const r of monthReceipts) if (r.status === 'Paid') agg[r.mode] = (agg[r.mode] ?? 0) + r.amount;
    return PAYMENT_MODES.map((m) => ({ name: m, value: agg[m] ?? 0 }));
  }, [monthReceipts]);

  const classDues = useMemo(() => {
    const agg = new Map<string, number>();
    for (const d of dues.data ?? []) {
      const cid = students.get(d.studentId)?.classId;
      if (!cid) continue;
      agg.set(cid, (agg.get(cid) ?? 0) + d.totalDue);
    }
    return lookup.classes.filter((c) => agg.has(c.id)).map((c) => ({ name: c.name, value: agg.get(c.id) ?? 0 }));
  }, [dues.data, students, lookup.classes]);

  const concessionTypeNames = useMemo(() => new Map((types.data ?? []).map((t) => [t.id, t.name])), [types.data]);
  const topDefaulters = useMemo(() => (dues.data ?? []).slice(0, 5), [dues.data]);

  if (today.isError || receipts.isError || dues.isError) return <ErrorState onRetry={() => { void today.refetch(); void receipts.refetch(); void dues.refetch(); }} />;
  if (today.isLoading || receipts.isLoading || dues.isLoading) return <PageSkeleton />;

  const attention: { key: string; icon: typeof AlertTriangle; text: string; to: string; cta: string }[] = [];
  if (stats.pendingRefunds) attention.push({ key: 'refunds', icon: ReceiptIcon, text: `${formatNumber(stats.pendingRefunds)} refund request${stats.pendingRefunds > 1 ? 's' : ''} awaiting processing`, to: '/finance/receipts', cta: 'Review' });
  if (stats.pendingConcessions) attention.push({ key: 'concessions', icon: BadgePercent, text: `${formatNumber(stats.pendingConcessions)} concession request${stats.pendingConcessions > 1 ? 's' : ''} pending approval`, to: '/finance/concessions?tab=students', cta: 'Approve' });
  const d90 = (dues.data ?? []).filter((d) => d.overdueDays >= 90).length;
  if (d90) attention.push({ key: 'd90', icon: AlertTriangle, text: `${formatNumber(d90)} student${d90 > 1 ? 's' : ''} overdue by 90+ days`, to: '/finance/dues', cta: 'See defaulters' });
  for (const d of topDefaulters.slice(0, 3)) {
    const s = students.get(d.studentId);
    if (!s) continue;
    attention.push({ key: d.studentId, icon: Users, text: `${s.name} (${lookup.sectionLabel(s.sectionId)}) owes ${formatINR(d.totalDue)} · ${d.overdueDays} days`, to: perms.has('fees:collect') ? `/finance/collect?student=${d.studentId}` : '/finance/dues', cta: perms.has('fees:collect') ? 'Collect' : 'View' });
  }

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Finance Dashboard"
        description="Collections, outstanding dues and what needs attention today."
        actions={
          perms.has('fees:collect') ? (
            <Button asChild>
              <Link to="/finance/collect"><Coins /> Collect fees</Link>
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-4 xl:grid-cols-6">
        <StatCard label="Collected today" value={formatINR(today.data?.total ?? 0)} hint={`${formatNumber(today.data?.count ?? 0)} receipts`} tone="success" icon={Coins} />
        <StatCard label="This month" value={formatINR(stats.month)} />
        <StatCard label="Outstanding" value={formatINR(stats.outstandingTotal)} tone="danger" onClick={() => navigate('/finance/dues')} />
        <StatCard label="Defaulters" value={formatNumber(stats.defaulters)} tone={stats.defaulters ? 'warning' : 'default'} icon={Users} onClick={() => navigate('/finance/dues')} />
        <StatCard label="Concessions this month" value={formatINR(stats.concessionValue)} icon={BadgePercent} />
        <StatCard label="Cancelled / refunded" value={formatNumber(stats.reversed)} hint="this month" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-3">
        <Section title="Monthly collection" className="lg:col-span-2">
          <MonthlyCollectionChart data={monthly.data ?? []} />
        </Section>
        <Section title="Payment modes" description="This month’s paid receipts.">
          <PaymentModePie data={modeSplit} />
        </Section>
        <Section title="Dues by class" description="Outstanding balance per class.">
          <HorizontalBars data={classDues} />
        </Section>
        <Section title="Needs attention" className="lg:col-span-2">
          {attention.length === 0 ? (
            <EmptyState compact title="All clear" description="No pending refunds, approvals or long-overdue dues." />
          ) : (
            <ul className="divide-y divide-line" data-testid="needs-attention">
              {attention.map((a) => (
                <li key={a.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <a.icon className="size-4 shrink-0 text-amber-ink" aria-hidden />
                    <span>{a.text}</span>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to={a.to}>{a.cta} <ArrowRight /></Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {(concessions.data ?? []).filter((c) => c.status === 'Pending').length ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Pending: {(concessions.data ?? []).filter((c) => c.status === 'Pending').slice(0, 3).map((c) => `${students.name(c.studentId)} (${concessionTypeNames.get(c.concessionTypeId) ?? '—'})`).join(', ')}
            </p>
          ) : null}
        </Section>
      </div>
    </>
  );
}
