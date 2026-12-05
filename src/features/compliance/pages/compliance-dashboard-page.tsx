import { CalendarClock, FileWarning, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useComplianceStats } from '@/features/compliance/hooks';
import { formatDate } from '@/lib/format';

export function ComplianceDashboardPage() {
  const stats = useComplianceStats();
  if (stats.isLoading || !stats.data) return <PageSkeleton />;
  const s = stats.data;

  const attention: { label: string; detail: string; to: string; cta: string }[] = [];
  if (s.returnsOverdue) attention.push({ label: 'Returns overdue', detail: `${s.returnsOverdue} government return(s) past the due date`, to: '/compliance/rte', cta: 'Review' });
  if (s.certificatesExpired) attention.push({ label: 'Certificates expired', detail: `${s.certificatesExpired} certificate(s) need renewal`, to: '/compliance/safety', cta: 'Open' });
  if (s.certificatesExpiring30) attention.push({ label: 'Expiring soon', detail: `${s.certificatesExpiring30} certificate(s) expire within 30 days`, to: '/compliance/safety', cta: 'Open' });
  if (s.returnsDue) attention.push({ label: 'Returns due', detail: `${s.returnsDue} return(s) pending submission`, to: '/compliance/rte', cta: 'Review' });
  if (s.apaarPercent < 100) attention.push({ label: 'APAAR IDs missing', detail: `${100 - s.apaarPercent}% of students have no APAAR ID`, to: '/compliance/udise', cta: 'Open' });

  return (
    <>
      <PageHeader eyebrow="Compliance" title="Compliance Dashboard" description="Government, board and safety obligations in one view." />
      <StatGrid className="mb-6">
        <StatCard label="UDISE+ completeness" value={`${s.udisePercent}%`} tone={s.udisePercent < 85 ? 'warning' : 'success'} icon={ShieldCheck} />
        <StatCard label="APAAR coverage" value={`${s.apaarPercent}%`} tone={s.apaarPercent < 90 ? 'warning' : 'success'} />
        <StatCard label="Affiliation" value={s.affiliationValid ? 'Valid' : 'Expired'} hint={s.affiliationExpires ? `until ${formatDate(s.affiliationExpires)}` : undefined} tone={s.affiliationValid ? 'success' : 'danger'} />
        <StatCard label="Certificates expiring" value={s.certificatesExpiring30} hint={`${s.certificatesExpired} expired`} tone={s.certificatesExpired ? 'danger' : s.certificatesExpiring30 ? 'warning' : 'success'} icon={CalendarClock} />
        <StatCard label="RTE admissions" value={`${s.rteEnrolled} / ${s.rteQuota}`} hint="quota" />
        <StatCard label="Returns pending" value={s.returnsDue + s.returnsOverdue} hint={`${s.returnsOverdue} overdue`} tone={s.returnsOverdue ? 'danger' : 'default'} icon={FileWarning} />
        <StatCard label="Staff verification" value={`${s.staffVerifiedPercent}%`} tone={s.staffVerifiedPercent < 90 ? 'warning' : 'success'} />
        <StatCard label="Parent consent (DPDP)" value={`${s.consentPercent}%`} tone={s.consentPercent < 80 ? 'warning' : 'success'} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Certificates by type">
          <div className="space-y-3">
            {s.byType.map((t) => {
              const total = t.valid + t.expiring + t.expired || 1;
              return (
                <div key={t.type}>
                  <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{t.type}</span><span className="text-xs text-muted-foreground">{t.valid} valid · {t.expiring} expiring · {t.expired} expired</span></div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-line">
                    <div className="bg-teal" style={{ width: `${(t.valid / total) * 100}%` }} />
                    <div className="bg-orange" style={{ width: `${(t.expiring / total) * 100}%` }} />
                    <div className="bg-destructive" style={{ width: `${(t.expired / total) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
        <Section title="Data completeness">
          <div className="space-y-4">
            <div><div className="mb-1 flex justify-between text-sm"><span>UDISE+ fields</span><span className="tabular text-muted-foreground">{s.udisePercent}%</span></div><Progress value={s.udisePercent} indicatorClassName={s.udisePercent < 85 ? 'bg-orange' : 'bg-teal'} /></div>
            <div><div className="mb-1 flex justify-between text-sm"><span>APAAR IDs assigned</span><span className="tabular text-muted-foreground">{s.apaarPercent}%</span></div><Progress value={s.apaarPercent} indicatorClassName={s.apaarPercent < 90 ? 'bg-orange' : 'bg-teal'} /></div>
            <div><div className="mb-1 flex justify-between text-sm"><span>Staff verification</span><span className="tabular text-muted-foreground">{s.staffVerifiedPercent}%</span></div><Progress value={s.staffVerifiedPercent} /></div>
            <div><div className="mb-1 flex justify-between text-sm"><span>Parent consent</span><span className="tabular text-muted-foreground">{s.consentPercent}%</span></div><Progress value={s.consentPercent} /></div>
          </div>
        </Section>
      </div>

      <Section title="Needs attention" className="mt-4">
        {attention.length ? (
          <ul className="divide-y divide-line">
            {attention.map((a, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-sm"><b>{a.label}:</b> {a.detail}</span>
                <Button variant="outline" size="sm" asChild><Link to={a.to}>{a.cta}</Link></Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center gap-2 text-teal-ink"><ShieldCheck className="size-5" /> Everything is in order.</div>
        )}
      </Section>
    </>
  );
}
