import { Banknote, ClipboardCheck, GraduationCap, UserCheck, UserMinus, Users } from 'lucide-react';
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
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAppraisals, usePayrollRuns, useStaff, useStaffAttendance, useSubstitutions } from '@/features/staff/hooks';
import { formatINR, formatNumber } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const chartTooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--color-line)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { fill: 'var(--color-paper-2)' },
};

interface AttentionRow {
  id: string;
  icon: typeof ClipboardCheck;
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

const WORKLOAD_BUCKETS = [
  { label: '0', test: (n: number) => n === 0 },
  { label: '1–10', test: (n: number) => n >= 1 && n <= 10 },
  { label: '11–20', test: (n: number) => n >= 11 && n <= 20 },
  { label: '21–30', test: (n: number) => n >= 21 && n <= 30 },
  { label: '31+', test: (n: number) => n > 30 },
];

export function StaffDashboardPage() {
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const staff = useStaff({ status: 'Active' });
  const onLeave = useStaff({ status: 'On leave' });
  const attendance = useStaffAttendance(DEMO_TODAY_ISO);
  const substitutions = useSubstitutions(DEMO_TODAY_ISO);
  const payroll = usePayrollRuns();
  const appraisals = useAppraisals();

  const active = useMemo(() => staff.data ?? [], [staff.data]);
  const teaching = useMemo(() => active.filter((s) => s.isTeaching).length, [active]);
  const nonTeaching = active.length - teaching;

  const present = useMemo(() => (attendance.data ?? []).filter((a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half day').length, [attendance.data]);
  const uncovered = useMemo(() => (substitutions.data ?? []).filter((u) => !u.substitution.substituteStaffId), [substitutions.data]);

  const currentPayrollRun = useMemo(() => {
    const runs = payroll.data ?? [];
    const thisMonth = DEMO_TODAY_ISO.slice(0, 7);
    return runs.find((r) => r.month === thisMonth) ?? [...runs].sort((a, b) => b.month.localeCompare(a.month))[0];
  }, [payroll.data]);
  const payrollCost = currentPayrollRun?.lines.reduce((a, l) => a + l.net, 0) ?? 0;

  const appraisalsPending = useMemo(() => (appraisals.data ?? []).filter((a) => !a.selfReviewDone || !a.managerReviewDone).length, [appraisals.data]);

  const byDepartment = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of active) counts.set(s.department, (counts.get(s.department) ?? 0) + 1);
    return [...counts.entries()].map(([label, count]) => ({ label, count }));
  }, [active]);

  const workloadDistribution = useMemo(() => {
    const teachers = active.filter((s) => s.isTeaching);
    const loads = teachers.map((t) => lookup.mappings.filter((m) => m.teacherId === t.id).reduce((a, m) => a + m.periodsPerWeek, 0));
    return WORKLOAD_BUCKETS.map((b) => ({ label: b.label, count: loads.filter((n) => b.test(n)).length }));
  }, [active, lookup.mappings]);

  const attention = useMemo<AttentionRow[]>(() => {
    const rows: AttentionRow[] = [];
    if (uncovered.length > 0) {
      rows.push({ id: 'uncovered', icon: UserCheck, severity: 'danger', text: `${uncovered.length} period${uncovered.length === 1 ? '' : 's'} without a substitute teacher today`, to: '/staff/substitutions', linkLabel: 'Arrange cover' });
    }
    if (appraisalsPending > 0) {
      rows.push({ id: 'appraisals', icon: ClipboardCheck, severity: 'warning', text: `${appraisalsPending} appraisal review${appraisalsPending === 1 ? '' : 's'} still pending this cycle`, to: '/staff/appraisal', linkLabel: 'Review' });
    }
    return rows;
  }, [uncovered.length, appraisalsPending]);

  const keyLoading = staff.isLoading || attendance.isLoading || !lookup.ready;
  const keyError = staff.isError || attendance.isError;
  if (keyLoading) return <PageSkeleton />;
  if (keyError) {
    return (
      <ErrorState
        onRetry={() => {
          void staff.refetch();
          void attendance.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Staff Dashboard"
        description="Headcount, attendance and the coverage gaps that need a decision today."
        actions={
          perms.has('staff:view') ? (
            <Button variant="outline" asChild>
              <Link to="/staff">Open directory</Link>
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Headcount" value={formatNumber(active.length)} hint={`${onLeave.data?.length ?? 0} on leave`} icon={Users} />
        <StatCard label="Present today" value={attendance.isLoading ? '…' : formatNumber(present)} hint={`of ${active.length} active staff`} icon={UserCheck} tone={active.length && present / active.length < 0.9 ? 'warning' : 'default'} />
        <StatCard label="Teaching / Non-teaching" value={`${teaching} / ${nonTeaching}`} icon={GraduationCap} />
        <StatCard label="On leave today" value={onLeave.data?.length ?? 0} icon={UserMinus} tone={(onLeave.data?.length ?? 0) > 0 ? 'warning' : 'default'} />
        <StatCard label="Uncovered periods" value={substitutions.data ? uncovered.length : '—'} hint={substitutions.data ? `${substitutions.data.length} periods need cover today` : undefined} icon={ClipboardCheck} tone={uncovered.length ? 'danger' : 'success'} />
        <StatCard label="Payroll cost" value={currentPayrollRun ? formatINR(payrollCost) : '—'} hint={currentPayrollRun ? `${currentPayrollRun.month} · ${currentPayrollRun.status}` : 'No run generated yet'} icon={Banknote} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Staff by department" description="Active staff grouped by department.">
          {byDepartment.length ? (
            <div className="h-64" role="img" aria-label="Bar chart of staff count by department">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byDepartment} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="25%">
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...chartTooltipStyle} formatter={(v) => [v, 'Staff']} />
                  <Bar dataKey="count" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact title="No staff data" />
          )}
        </Section>

        <Section title="Workload distribution" description="Teachers grouped by periods taught per week.">
          {workloadDistribution.some((b) => b.count > 0) ? (
            <div className="h-64" role="img" aria-label="Bar chart of teacher count by weekly workload bucket">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadDistribution} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="25%">
                  <CartesianGrid vertical={false} stroke="var(--color-line)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip {...chartTooltipStyle} formatter={(v) => [v, 'Teachers']} />
                  <Bar dataKey="count" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact title="No workload data" />
          )}
        </Section>
      </div>

      <Section title="Needs attention" description="Items derived from today's data. Resolve them from the linked page." className="mt-4">
        {attention.length ? (
          <ul className="divide-y divide-line" data-testid="staff-attention-list">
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
