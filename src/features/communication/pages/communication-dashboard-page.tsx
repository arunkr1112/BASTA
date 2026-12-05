import { AlertTriangle, Coins, FileText, MessageSquareWarning, Percent, Send, ShieldCheck, Smartphone, TicketCheck, Timer, Users, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { ByChannelChart, ReadRateByCategoryChart } from '@/features/communication/components/communication-charts';
import { useCommunicationStats } from '@/features/communication/hooks';
import { formatNumber, formatPercent } from '@/lib/format';

const LOW_CREDITS = 1000;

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

export function CommunicationDashboardPage() {
  const stats = useCommunicationStats();
  const s = stats.data;

  const attention = useMemo<AttentionRow[]>(() => {
    if (!s) return [];
    const rows: AttentionRow[] = [];
    if (s.smsCredits < LOW_CREDITS) rows.push({ id: 'credits', icon: Coins, severity: 'warning', text: `Only ${formatNumber(s.smsCredits)} SMS credits left`, to: '/communication/messages', linkLabel: 'Top up credits' });
    if (s.openComplaints > 0) rows.push({ id: 'complaints', icon: MessageSquareWarning, severity: s.openComplaints > 5 ? 'danger' : 'warning', text: `${s.openComplaints} complaint${s.openComplaints === 1 ? '' : 's'} still open · avg response ${s.avgResponseDays}d`, to: '/communication/complaints', linkLabel: 'Review complaints' });
    if (s.consentCoverage < 100) rows.push({ id: 'consent', icon: ShieldCheck, severity: 'info', text: `${100 - s.consentCoverage}% of parents haven't given DPDP consent yet`, to: '/communication/parents', linkLabel: 'Review consent' });
    if (s.noticesThisWeek === 0) rows.push({ id: 'notices', icon: FileText, severity: 'info', text: 'No notices published this week', to: '/communication/notices', linkLabel: 'Create notice' });
    return rows;
  }, [s]);

  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !s) return <ErrorState onRetry={() => stats.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="Communication Dashboard"
        description="Delivery, reach and open items across notices, messages, PTMs and complaints."
        actions={
          <Button asChild>
            <Link to="/communication/notices" data-testid="dashboard-create-notice">
              <Send /> Create notice
            </Link>
          </Button>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Messages this month" value={formatNumber(s.messagesThisMonth)} icon={Send} testId="stat-messages" />
        <StatCard label="Delivery rate" value={formatPercent(s.deliveryRate)} tone={s.deliveryRate < 90 ? 'warning' : 'success'} icon={Percent} testId="stat-delivery" />
        <StatCard label="App adoption" value={formatPercent(s.appAdoption)} hint="Primary guardians with the app" icon={Smartphone} testId="stat-adoption" />
        <StatCard label="Notice read rate" value={formatPercent(s.readRate)} icon={FileText} testId="stat-read-rate" />
        <StatCard label="SMS credits" value={formatNumber(s.smsCredits)} tone={s.smsCredits < LOW_CREDITS ? 'warning' : 'default'} hint={s.smsCredits < LOW_CREDITS ? 'Running low — top up' : 'Available'} icon={Coins} testId="stat-sms-credits" />
        <StatCard label="Notices this week" value={formatNumber(s.noticesThisWeek)} icon={FileText} testId="stat-notices-week" />
        <StatCard label="Open complaints" value={formatNumber(s.openComplaints)} tone={s.openComplaints > 0 ? 'warning' : 'success'} icon={MessageSquareWarning} testId="stat-open-complaints" />
        <StatCard label="Avg. response time" value={`${s.avgResponseDays}d`} icon={Timer} testId="stat-avg-response" />
        <StatCard label="PTM slots booked" value={formatPercent(s.ptmBookedPercent)} icon={Users} testId="stat-ptm-booked" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Resolve these from the linked page.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="communication-attention">
                {attention.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${severityClass[row.severity]}`}>
                      <row.icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1">{row.text}</span>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={row.to}>{row.linkLabel}</Link>
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact icon={TicketCheck} title="All clear" description="No low credits, open complaints or pending consent." />
            )}
          </Section>

          <Section title="Sent vs. delivered" description="By channel, all time">
            <ByChannelChart data={s.byChannel} />
          </Section>
        </div>

        <Section title="Read rate by category" description="Published notices, all time">
          <ReadRateByCategoryChart data={s.readRateByCategory} />
          {s.readRateByCategory.length === 0 ? null : (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden /> Categories below 70% read rate may need a reminder push.
            </p>
          )}
        </Section>
      </div>
    </>
  );
}
