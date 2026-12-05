import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  ShieldAlert,
  Stethoscope,
  Syringe,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useHealthStats } from '@/features/health/hooks';

const chartTooltipStyle = {
  contentStyle: {
    background: 'var(--card)',
    border: '1px solid var(--color-line)',
    borderRadius: 10,
    fontSize: 12,
    color: 'var(--foreground)',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { fill: 'var(--color-paper-2)' },
};

interface AttentionRow {
  id: string;
  text: string;
  to: string;
  linkLabel: string;
}

export function HealthDashboardPage() {
  const stats = useHealthStats();

  const attention = useMemo<AttentionRow[]>(() => {
    const s = stats.data;
    if (!s) return [];
    const rows: AttentionRow[] = [];
    if (s.vaccinationsDue > 0) {
      rows.push({ id: 'vaccinations', text: `${s.vaccinationsDue} student${s.vaccinationsDue === 1 ? '' : 's'} due for a vaccination`, to: '/health/visits', linkLabel: 'Open visits' });
    }
    if (s.openIncidents > 0) {
      rows.push({ id: 'incidents', text: `${s.openIncidents} safety incident${s.openIncidents === 1 ? '' : 's'} still open`, to: '/health/incidents', linkLabel: 'Review incidents' });
    }
    if (s.visitorsOnCampus > 0) {
      rows.push({ id: 'visitors', text: `${s.visitorsOnCampus} visitor${s.visitorsOnCampus === 1 ? '' : 's'} currently on campus`, to: '/health/visitors', linkLabel: 'View gate log' });
    }
    return rows;
  }, [stats.data]);

  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !stats.data) return <ErrorState onRetry={() => stats.refetch()} />;

  const s = stats.data;

  return (
    <>
      <PageHeader eyebrow="Health & Safety" title="Health & Safety Dashboard" description="Health room activity, campus visitors, incidents and drill readiness at a glance." />

      <StatGrid className="mb-6">
        <StatCard label="Visits today" value={s.visitsToday} hint={`${s.visitsThisWeek} this week`} icon={Stethoscope} testId="stat-visits-today" />
        <StatCard label="Students with conditions" value={s.studentsWithConditions} icon={Activity} testId="stat-conditions" />
        <StatCard label="Students with allergies" value={s.studentsWithAllergies} icon={ShieldAlert} testId="stat-allergies" />
        <StatCard label="Vaccinations due" value={s.vaccinationsDue} icon={Syringe} tone={s.vaccinationsDue > 0 ? 'warning' : 'success'} testId="stat-vaccinations" />
        <StatCard label="Incidents this month" value={s.incidentsThisMonth} hint={`${s.openIncidents} open`} icon={AlertTriangle} tone={s.openIncidents > 0 ? 'danger' : 'default'} testId="stat-incidents" />
        <StatCard label="Drills" value={`${s.drillsDone}/${s.drillsPlanned}`} hint="Completed of planned" icon={ClipboardCheck} testId="stat-drills" />
        <StatCard label="Visitors on campus" value={s.visitorsOnCampus} hint={`${s.visitorsToday} today`} icon={UserCheck} testId="stat-visitors" />
        <StatCard label="Visitors today" value={s.visitorsToday} icon={Users} testId="stat-visitors-today" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Items derived from today's data. Resolve them from the linked page.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="attention-list">
                {attention.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-soft text-amber-ink">
                      <AlertTriangle className="size-4" aria-hidden />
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
              <EmptyState compact title="All clear" description="Nothing needs your attention right now." />
            )}
          </Section>

          <div className="grid gap-4 md:grid-cols-2">
            <Section title="Visits by class" description="Health room visits, current data set">
              {s.visitsByClass.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of health room visits by class">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={s.visitsByClass} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
                      <CartesianGrid vertical={false} stroke="var(--color-line)" />
                      <XAxis dataKey="classLabel" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip {...chartTooltipStyle} formatter={(v) => [v, 'Visits']} />
                      <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState compact title="No visits recorded" />
              )}
            </Section>

            <Section title="Incident types" description="This month">
              {s.incidentTypes.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of incidents by type">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={s.incidentTypes} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }} barCategoryGap="30%">
                      <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <YAxis dataKey="type" type="category" width={90} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                      <Tooltip {...chartTooltipStyle} formatter={(v) => [v, 'Incidents']} />
                      <Bar dataKey="count" fill="var(--chart-2)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState compact title="No incidents recorded" />
              )}
            </Section>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Common complaints" description="Most frequent reasons for a health room visit">
            {s.commonComplaints.length ? (
              <ul className="divide-y divide-line" data-testid="common-complaints">
                {s.commonComplaints.map((c) => (
                  <li key={c.complaint} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="truncate">{c.complaint}</span>
                    <span className="shrink-0 font-medium tabular">{c.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No complaints recorded" />
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
