import { AlertTriangle, CalendarCheck, FileWarning, GraduationCap, Users, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAttendanceTrend, useChronicAbsentees, useSectionPercents } from '@/features/attendance/hooks';
import { useDues } from '@/features/fees/hooks';
import { useStudents } from '@/features/students/hooks';
import { formatDateShort, formatNumber, formatPercent } from '@/lib/format';

const chartTooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--color-line)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { fill: 'var(--color-paper-2)' },
};

interface AttentionRow {
  id: string;
  icon: typeof AlertTriangle;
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

export function StudentDashboardPage() {
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const students = useStudents();
  const sectionPercents = useSectionPercents();
  const chronic = useChronicAbsentees();
  const dues = useDues();
  const trend = useAttendanceTrend(14);

  const active = useMemo(() => (students.data ?? []).filter((s) => s.status === 'Active'), [students.data]);

  const genderCounts = useMemo(() => {
    const female = active.filter((s) => s.gender === 'Female').length;
    const male = active.filter((s) => s.gender === 'Male').length;
    const other = active.length - female - male;
    return { female, male, other };
  }, [active]);

  const rteCount = useMemo(() => active.filter((s) => s.rteAdmission).length, [active]);
  const missingDocsCount = useMemo(() => active.filter((s) => s.documentsMissing.length > 0).length, [active]);

  const avgAttendance = useMemo(() => {
    const rows = sectionPercents.data ?? [];
    if (!rows.length) return null;
    return Math.round((rows.reduce((a, r) => a + r.percent, 0) / rows.length) * 10) / 10;
  }, [sectionPercents.data]);

  const duesCount = dues.data?.length ?? 0;
  const dues60 = useMemo(() => (dues.data ?? []).filter((d) => d.overdueDays > 60).length, [dues.data]);

  const strengthByClass = useMemo(() => {
    return [...lookup.classes]
      .sort((a, b) => a.order - b.order)
      .map((c) => ({ label: c.name, count: active.filter((s) => s.classId === c.id).length }));
  }, [lookup.classes, active]);

  const trendData = useMemo(() => (trend.data ?? []).map((d) => ({ ...d, label: formatDateShort(d.date) })), [trend.data]);

  const attention = useMemo<AttentionRow[]>(() => {
    const rows: AttentionRow[] = [];
    if ((chronic.data?.length ?? 0) > 0) {
      const n = chronic.data!.length;
      rows.push({ id: 'chronic', icon: AlertTriangle, severity: 'warning', text: `${n} student${n === 1 ? '' : 's'} below 75% attendance this term`, to: '/attendance/absentees', linkLabel: 'View absentees' });
    }
    if (missingDocsCount > 0) {
      rows.push({ id: 'docs', icon: FileWarning, severity: 'warning', text: `${missingDocsCount} student${missingDocsCount === 1 ? '' : 's'} missing admission documents`, to: '/students/documents', linkLabel: 'Review documents' });
    }
    if (dues60 > 0) {
      rows.push({ id: 'dues', icon: Wallet, severity: 'danger', text: `${dues60} student${dues60 === 1 ? '' : 's'} with fees overdue more than 60 days`, to: '/students/fees', linkLabel: 'See defaulters' });
    }
    return rows;
  }, [chronic.data, missingDocsCount, dues60]);

  const keyLoading = students.isLoading || !lookup.ready;
  const keyError = students.isError || sectionPercents.isError;
  if (keyLoading) return <PageSkeleton />;
  if (keyError) {
    return (
      <ErrorState
        onRetry={() => {
          void students.refetch();
          void sectionPercents.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Student Dashboard"
        description="Enrolment, attendance and the items that need a decision today."
        actions={
          perms.has('students:view') ? (
            <Button variant="outline" asChild>
              <Link to="/students">Open directory</Link>
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Students enrolled" value={formatNumber(active.length)} hint={`${(students.data?.length ?? 0) - active.length} inactive`} icon={Users} />
        <StatCard
          label="Attendance avg"
          value={avgAttendance === null ? '—' : formatPercent(avgAttendance, 1)}
          hint={sectionPercents.data?.length ? `across ${sectionPercents.data.length} sections` : undefined}
          icon={CalendarCheck}
          tone={avgAttendance !== null && avgAttendance < 85 ? 'warning' : 'default'}
        />
        <StatCard label="Chronic absentees" value={chronic.data?.length ?? 0} hint="Below 75% this term" icon={AlertTriangle} tone={(chronic.data?.length ?? 0) > 0 ? 'warning' : 'success'} />
        <StatCard label="Students with dues" value={duesCount} hint={dues60 ? `${dues60} over 60 days` : 'None overdue 60+ days'} icon={Wallet} tone={duesCount > 0 ? 'warning' : 'success'} />
        <StatCard label="RTE admissions" value={rteCount} icon={GraduationCap} />
        <StatCard label="Gender split" value={`${genderCounts.female} : ${genderCounts.male}`} hint={`Female : Male${genderCounts.other ? ` · ${genderCounts.other} other` : ''}`} icon={Users} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Strength by class" description="Active students currently enrolled per class.">
          {strengthByClass.length ? (
            <div className="h-64" role="img" aria-label="Bar chart of student strength by class">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={strengthByClass} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="25%">
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...chartTooltipStyle} formatter={(v) => [v, 'Students']} />
                  <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact title="No class data" />
          )}
        </Section>

        <Section title="Attendance trend" description="School-wide, last 14 working days">
          {trendData.length ? (
            <div className="h-64" role="img" aria-label="Area chart of daily attendance percentage over the last 14 working days">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="student-dashboard-attendance" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit="%" />
                  <Tooltip {...chartTooltipStyle} cursor={{ stroke: 'var(--color-line)' }} formatter={(v) => [`${v}%`, 'Attendance']} />
                  <Area type="monotone" dataKey="percent" stroke="var(--chart-3)" strokeWidth={2} fill="url(#student-dashboard-attendance)" dot={false} activeDot={{ r: 4, stroke: 'var(--card)', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact title="No attendance data yet" />
          )}
        </Section>
      </div>

      <Section title="Needs attention" description="Items derived from today's data. Resolve them from the linked page." className="mt-4">
        {attention.length ? (
          <ul className="divide-y divide-line" data-testid="student-attention-list">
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
          <EmptyState compact title="All clear" description="Nothing needs your attention right now." />
        )}
      </Section>
    </>
  );
}
