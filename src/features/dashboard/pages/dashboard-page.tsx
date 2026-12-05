import { format } from 'date-fns';
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Coins,
  Inbox,
  MessageSquare,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { DESKTOP_NAV } from '@/app/navigation';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCalendar } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useEnquiries } from '@/features/admissions/hooks';
import { usePendingApprovalCount } from '@/features/approvals/hooks';
import { useAttendanceTrend, useChronicAbsentees, useSectionSummaries } from '@/features/attendance/hooks';
import { useEntryStatus, useExams } from '@/features/exams/hooks';
import { useCollectionSummary, useDues, useMonthlyCollection } from '@/features/fees/hooks';
import { useSchool } from '@/features/school/hooks';
import { useStaff, useStaffAttendance, useSubstitutions } from '@/features/staff/hooks';
import { useStudents } from '@/features/students/hooks';
import { useExpiringDocuments, useLivePositions } from '@/features/transport/hooks';
import { formatDate, formatDateShort, formatINR, formatNumber } from '@/lib/format';
import { DEMO_TODAY, DEMO_TODAY_ISO } from '@/mocks/rng';
import { useSession } from '@/store/session';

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
  cursor: { stroke: 'var(--color-line)' },
};

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const user = useSession((s) => s.user);
  const perms = usePermissions();
  const can = perms.has;

  const school = useSchool();
  const students = useStudents();
  const sections = useSectionSummaries(DEMO_TODAY_ISO);
  const staff = useStaff({ status: 'Active' });
  const staffAttendance = useStaffAttendance(DEMO_TODAY_ISO);
  const pendingApprovals = usePendingApprovalCount();
  const collection = useCollectionSummary(DEMO_TODAY_ISO);
  const dues = useDues();
  const substitutions = useSubstitutions(DEMO_TODAY_ISO);
  const enquiries = useEnquiries();
  const trend = useAttendanceTrend(14);
  const monthly = useMonthlyCollection();
  const calendar = useCalendar();
  const buses = useLivePositions(DEMO_TODAY_ISO);
  const expiringDocs = useExpiringDocuments(30);
  const chronic = useChronicAbsentees();
  const exams = useExams();

  const marksEntryExam = useMemo(() => (exams.data ?? []).find((e) => e.status === 'Marks entry'), [exams.data]);
  const entryStatus = useEntryStatus(marksEntryExam?.id);

  // ---- derived figures -------------------------------------------------
  const enrolled = (students.data ?? []).filter((s) => s.status === 'Active').length;

  const attendance = useMemo(() => {
    const rows = sections.data ?? [];
    const marked = rows.filter((r) => r.marked);
    const total = marked.reduce((a, r) => a + r.total, 0);
    const present = marked.reduce((a, r) => a + r.present + r.late, 0);
    return {
      percent: total ? Math.round((present / total) * 1000) / 10 : null,
      markedCount: marked.length,
      unmarkedCount: rows.length - marked.length,
      unmarkedSections: rows.filter((r) => !r.marked),
      present,
      total,
    };
  }, [sections.data]);

  const staffPresent = (staffAttendance.data ?? []).filter((a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half day').length;
  const staffTotal = (staff.data ?? []).length;

  const outstanding = (dues.data ?? []).reduce((a, d) => a + d.totalDue, 0);
  const defaulters60 = (dues.data ?? []).filter((d) => d.overdueDays > 60).length;

  const uncovered = (substitutions.data ?? []).filter((u) => !u.substitution.substituteStaffId);
  const openEnquiries = (enquiries.data ?? []).filter((e) => e.stage !== 'Admitted' && e.stage !== 'Lost').length;

  const pendingSubjects = (entryStatus.data ?? []).filter((e) => !e.locked && e.entered < e.total).length;

  const upcomingEvents = useMemo(
    () =>
      (calendar.data ?? [])
        .filter((e) => e.endDate >= DEMO_TODAY_ISO)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(0, 5),
    [calendar.data],
  );

  const busSummary = useMemo(() => {
    const rows = buses.data ?? [];
    const running = rows.filter((b) => b.status === 'Running');
    const delayed = rows.filter((b) => b.delayMins > 0);
    const onBoard = rows.reduce((a, b) => a + b.onBoard, 0);
    return { total: rows.length, running: running.length, delayed: delayed.length, onBoard };
  }, [buses.data]);

  const attention = useMemo<AttentionRow[]>(() => {
    const rows: AttentionRow[] = [];
    if (can('attendance:view') && attendance.unmarkedCount > 0) {
      rows.push({ id: 'unmarked', icon: CalendarCheck, severity: 'warning', text: `${attendance.unmarkedCount} section${attendance.unmarkedCount === 1 ? '' : 's'} have not marked attendance today`, to: '/attendance', linkLabel: 'Open attendance' });
    }
    if (can('staff:view') && uncovered.length > 0) {
      rows.push({ id: 'uncovered', icon: UserCheck, severity: 'danger', text: `${uncovered.length} period${uncovered.length === 1 ? '' : 's'} without a substitute teacher today`, to: '/staff/substitutions', linkLabel: 'Arrange cover' });
    }
    if (can('approvals:view') && (pendingApprovals.data ?? 0) > 0) {
      rows.push({ id: 'approvals', icon: Inbox, severity: 'info', text: `${pendingApprovals.data} approval${pendingApprovals.data === 1 ? '' : 's'} waiting for a decision`, to: '/approvals', linkLabel: 'Review' });
    }
    if (can('fees:view') && defaulters60 > 0) {
      rows.push({ id: 'defaulters', icon: Wallet, severity: 'danger', text: `${defaulters60} student${defaulters60 === 1 ? '' : 's'} with fees overdue more than 60 days`, to: '/finance/dues', linkLabel: 'See defaulters' });
    }
    if (can('exams:view') && marksEntryExam && pendingSubjects > 0) {
      rows.push({ id: 'marks', icon: ClipboardCheck, severity: 'warning', text: `${marksEntryExam.name}: ${pendingSubjects} subject${pendingSubjects === 1 ? '' : 's'} still awaiting marks`, to: '/exams', linkLabel: 'Track entry' });
    }
    if (can('transport:view') && (expiringDocs.data?.length ?? 0) > 0) {
      const n = expiringDocs.data!.length;
      rows.push({ id: 'docs', icon: Bus, severity: 'warning', text: `${n} vehicle document${n === 1 ? '' : 's'} expiring within 30 days`, to: '/transport/compliance', linkLabel: 'Check compliance' });
    }
    if (can('attendance:view') && (chronic.data?.length ?? 0) > 0) {
      const n = chronic.data!.length;
      rows.push({ id: 'chronic', icon: AlertTriangle, severity: 'warning', text: `${n} student${n === 1 ? '' : 's'} below 75% attendance this term`, to: '/students', linkLabel: 'View students' });
    }
    return rows;
  }, [can, attendance.unmarkedCount, uncovered.length, pendingApprovals.data, defaulters60, marksEntryExam, pendingSubjects, expiringDocs.data, chronic.data]);

  const quickLinks = useMemo(
    () =>
      DESKTOP_NAV.flatMap((g) => g.items.filter((i) => i.dashboard).map((i) => ({ ...i, groupLabel: g.label, icon: g.icon })))
        .filter((i) => !i.permission || perms.has(i.permission)),
    [perms],
  );

  const trendData = useMemo(() => (trend.data ?? []).map((d) => ({ ...d, label: formatDateShort(d.date) })), [trend.data]);
  const monthlyData = useMemo(() => (monthly.data ?? []).map((m) => ({ ...m, label: format(new Date(`${m.month}-01`), 'MMM') })), [monthly.data]);

  // ---- states ------------------------------------------------------------
  const keyLoading = school.isLoading || students.isLoading || sections.isLoading;
  const keyError = school.isError || students.isError || sections.isError;
  if (keyLoading) return <PageSkeleton />;
  if (keyError) {
    return (
      <ErrorState
        onRetry={() => {
          void school.refetch();
          void students.refetch();
          void sections.refetch();
        }}
      />
    );
  }

  const firstName = user?.name.split(' ')[0] ?? 'there';

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`${greetingFor(new Date().getHours())}, ${firstName}`}
        description={`${format(DEMO_TODAY, 'EEEE, dd MMMM yyyy')} · ${school.data?.name ?? 'Your school'}`}
        actions={
          can('approvals:view') ? (
            <Button variant="outline" asChild>
              <Link to="/approvals" data-testid="dashboard-open-approvals">
                <Inbox /> Approvals {pendingApprovals.data ? <Badge variant="warning">{pendingApprovals.data}</Badge> : null}
              </Link>
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        {can('students:view') ? (
          <StatCard label="Students enrolled" value={formatNumber(enrolled)} hint={`${(students.data?.length ?? 0) - enrolled} inactive`} icon={Users} testId="stat-students" />
        ) : null}
        {can('attendance:view') ? (
          <StatCard
            label="Attendance today"
            value={attendance.percent === null ? '—' : `${attendance.percent}%`}
            hint={sections.data?.length ? `${attendance.markedCount} marked · ${attendance.unmarkedCount} pending` : 'No sections'}
            icon={CalendarCheck}
            tone={attendance.percent !== null && attendance.percent < 85 ? 'warning' : 'default'}
            testId="stat-attendance"
          />
        ) : null}
        {can('staff:view') ? (
          <StatCard label="Staff present today" value={staffAttendance.isLoading ? '…' : formatNumber(staffPresent)} hint={staffTotal ? `of ${staffTotal} active staff` : undefined} icon={UserCheck} testId="stat-staff" />
        ) : null}
        {can('approvals:view') ? (
          <StatCard label="Pending approvals" value={pendingApprovals.data ?? '—'} hint={pendingApprovals.data ? 'Waiting for a decision' : 'Inbox zero'} icon={Inbox} tone={pendingApprovals.data ? 'warning' : 'success'} testId="stat-approvals" />
        ) : null}
        {can('fees:view') ? (
          <StatCard label="Collected today" value={collection.data ? formatINR(collection.data.total) : '—'} hint={collection.data ? `${collection.data.count} receipt${collection.data.count === 1 ? '' : 's'}` : undefined} icon={Coins} tone="success" testId="stat-collected" />
        ) : null}
        {can('fees:view') ? (
          <StatCard label="Outstanding dues" value={dues.data ? formatINR(outstanding) : '—'} hint={dues.data ? `${dues.data.length} students · ${defaulters60} over 60 days` : undefined} icon={Wallet} tone={outstanding > 0 ? 'warning' : 'success'} testId="stat-dues" />
        ) : null}
        {can('staff:view') ? (
          <StatCard label="Uncovered periods" value={substitutions.data ? uncovered.length : '—'} hint={substitutions.data ? `${substitutions.data.length} periods need cover today` : undefined} icon={ClipboardCheck} tone={uncovered.length ? 'danger' : 'success'} testId="stat-uncovered" />
        ) : null}
        {can('admissions:view') ? (
          <StatCard label="Open enquiries" value={enquiries.data ? openEnquiries : '—'} hint="Admissions pipeline" icon={MessageSquare} testId="stat-enquiries" />
        ) : null}
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Items derived from today's data. Resolve them from the linked page.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="attention-list">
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
              <EmptyState compact title="All clear" description="Nothing needs your attention right now." />
            )}
          </Section>

          <div className="grid gap-4 md:grid-cols-2">
            {can('attendance:view') ? (
              <Section title="Attendance trend" description="School-wide, last 14 working days">
                {trendData.length ? (
                  <div className="h-52" role="img" aria-label="Line chart of daily attendance percentage over the last 14 working days">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="attendance-fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="var(--color-line)" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                        <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit="%" />
                        <Tooltip {...chartTooltipStyle} formatter={(v) => [`${v}%`, 'Attendance']} />
                        <Area type="monotone" dataKey="percent" stroke="var(--chart-3)" strokeWidth={2} fill="url(#attendance-fill)" dot={false} activeDot={{ r: 4, stroke: 'var(--card)', strokeWidth: 2 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState compact title="No attendance data yet" />
                )}
              </Section>
            ) : null}

            {can('fees:view') ? (
              <Section title="Monthly collection" description="Fees collected per month this session">
                {monthlyData.length ? (
                  <div className="h-52" role="img" aria-label="Bar chart of fees collected per month">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
                        <CartesianGrid vertical={false} stroke="var(--color-line)" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : `${Math.round(v / 1000)}k`)} />
                        <Tooltip {...chartTooltipStyle} cursor={{ fill: 'var(--color-paper-2)' }} formatter={(v) => [formatINR(Number(v)), 'Collected']} />
                        <Bar dataKey="amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState compact title="No collections recorded" />
                )}
              </Section>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Today" description={formatDate(DEMO_TODAY_ISO)}>
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <CalendarDays className="size-3.5" aria-hidden /> Upcoming on the calendar
                </div>
                {upcomingEvents.length ? (
                  <ul className="divide-y divide-line">
                    {upcomingEvents.map((e) => (
                      <li key={e.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{e.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDateShort(e.startDate)}
                            {e.endDate !== e.startDate ? ` – ${formatDateShort(e.endDate)}` : ''} · {e.audience}
                          </div>
                        </div>
                        <StatusBadge status={e.type} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No upcoming events.</p>
                )}
                {can('academics:view') ? (
                  <Button variant="link" size="sm" className="px-0" asChild>
                    <Link to="/academics/calendar">Open calendar <ArrowRight /></Link>
                  </Button>
                ) : null}
              </div>

              {can('transport:view') ? (
                <div>
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <Bus className="size-3.5" aria-hidden /> Buses
                  </div>
                  {buses.data?.length ? (
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-paper-2 px-2 py-2">
                        <div className="font-display text-lg font-semibold tabular">{busSummary.running}</div>
                        <div className="text-xs text-muted-foreground">on road</div>
                      </div>
                      <div className="rounded-xl bg-paper-2 px-2 py-2">
                        <div className={`font-display text-lg font-semibold tabular ${busSummary.delayed ? 'text-amber-ink' : ''}`}>{busSummary.delayed}</div>
                        <div className="text-xs text-muted-foreground">delayed</div>
                      </div>
                      <div className="rounded-xl bg-paper-2 px-2 py-2">
                        <div className="font-display text-lg font-semibold tabular">{busSummary.onBoard}</div>
                        <div className="text-xs text-muted-foreground">on board</div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No trips running right now.</p>
                  )}
                  {can('transport:track') ? (
                    <Button variant="link" size="sm" className="px-0" asChild>
                      <Link to="/transport/tracking">Live tracking <ArrowRight /></Link>
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </Section>

          <Section title="Section dashboards" description="Jump to a module overview.">
            {quickLinks.length ? (
              <div className="grid grid-cols-2 gap-2" data-testid="quick-links">
                {quickLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm transition-colors outline-none hover:bg-paper-2/60 focus-visible:ring-2 focus-visible:ring-ring/30"
                  >
                    <l.icon className="size-4 shrink-0 text-teal-ink" aria-hidden />
                    <span className="truncate">{l.groupLabel}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState compact title="No dashboards available for your role" />
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
