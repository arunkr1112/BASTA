import { format } from 'date-fns';
import { AlertTriangle, ArrowRight, CalendarCheck, Coins, GraduationCap, MessageSquare, UserRound, Users, Wallet, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useEnquiries, useSeatMatrix } from '@/features/admissions/hooks';
import { useSectionPercents } from '@/features/attendance/hooks';
import { useExams, useResults } from '@/features/exams/hooks';
import { useDues, useMonthlyCollection } from '@/features/fees/hooks';
import { chartTooltipStyle } from '@/features/reports/components/chart-style';
import { useStaff } from '@/features/staff/hooks';
import { useStudents, useStudentsLookup } from '@/features/students/hooks';
import { formatINR, formatNumber, formatPercent } from '@/lib/format';

/** Targets this dashboard measures against; purely illustrative for the demo school. */
const TARGETS = {
  attendancePercent: 90,
  passPercent: 80,
  maxStudentStaffRatio: 20,
  admissionFillPercent: 80,
};

interface TargetRow {
  id: string;
  icon: LucideIcon;
  text: string;
  to: string;
  severity: 'danger' | 'warning' | 'info';
}

const severityClass: Record<TargetRow['severity'], string> = {
  danger: 'bg-red-soft text-destructive',
  warning: 'bg-amber-soft text-amber-ink',
  info: 'bg-paper-2 text-ink-2',
};

export function ManagementDashboardPage() {
  const students = useStudents({ status: 'Active' });
  const studentsLookup = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const staff = useStaff({ status: 'Active' });
  const sectionPercents = useSectionPercents();
  const monthly = useMonthlyCollection();
  const dues = useDues();
  const exams = useExams();
  const seatMatrix = useSeatMatrix();
  const enquiries = useEnquiries();

  const halfYearlyExam = useMemo(() => {
    const published = (exams.data ?? []).filter((e) => e.status === 'Published');
    return published.find((e) => e.name.toLowerCase().includes('half')) ?? published[published.length - 1];
  }, [exams.data]);
  const results = useResults(halfYearlyExam?.id);

  const enrolled = students.data?.length ?? 0;
  const capacity = useMemo(() => lookup.sections.reduce((a, s) => a + s.capacity, 0), [lookup.sections]);
  const enrolmentFillPercent = capacity ? Math.round((enrolled / capacity) * 1000) / 10 : 0;

  const attendanceAverage = useMemo(() => {
    const rows = sectionPercents.data ?? [];
    if (!rows.length) return null;
    return Math.round((rows.reduce((a, r) => a + r.percent, 0) / rows.length) * 10) / 10;
  }, [sectionPercents.data]);

  const collectionThisMonth = useMemo(() => {
    const rows = monthly.data ?? [];
    return rows.length ? rows[rows.length - 1].amount : null;
  }, [monthly.data]);
  const outstanding = useMemo(() => (dues.data ?? []).reduce((a, d) => a + d.totalDue, 0), [dues.data]);

  const passPercent = useMemo(() => {
    const rows = results.data ?? [];
    if (!halfYearlyExam || !rows.length) return null;
    return Math.round((rows.filter((r) => r.passed).length / rows.length) * 1000) / 10;
  }, [results.data, halfYearlyExam]);

  const teachingStaffCount = useMemo(() => (staff.data ?? []).filter((s) => s.isTeaching).length, [staff.data]);
  const studentStaffRatio = teachingStaffCount ? Math.round((enrolled / teachingStaffCount) * 10) / 10 : null;

  const seatsTotal = useMemo(() => (seatMatrix.data ?? []).reduce((a, r) => a + r.capacity, 0), [seatMatrix.data]);
  const admittedThisSession = useMemo(() => (enquiries.data ?? []).filter((e) => e.stage === 'Admitted').length, [enquiries.data]);

  const classStrengthData = useMemo(() => {
    const sectionToClass = new Map(lookup.sections.map((s) => [s.id, s.classId]));
    const byClass = new Map<string, number>();
    for (const s of students.data ?? []) {
      const classId = sectionToClass.get(s.sectionId);
      if (!classId) continue;
      byClass.set(classId, (byClass.get(classId) ?? 0) + 1);
    }
    return lookup.classes
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((c) => ({ className: c.name, count: byClass.get(c.id) ?? 0 }));
  }, [students.data, lookup.sections, lookup.classes]);

  const monthlyData = useMemo(
    () => (monthly.data ?? []).map((m) => ({ ...m, label: format(new Date(`${m.month}-01`), 'MMM') })),
    [monthly.data],
  );

  const classPerformanceData = useMemo(() => {
    const bySection = new Map<string, { total: number; count: number }>();
    for (const r of results.data ?? []) {
      const sectionId = studentsLookup.get(r.studentId)?.sectionId;
      if (!sectionId) continue;
      const agg = bySection.get(sectionId) ?? { total: 0, count: 0 };
      agg.total += r.percent;
      agg.count += 1;
      bySection.set(sectionId, agg);
    }
    return Array.from(bySection.entries())
      .map(([sectionId, agg]) => ({ sectionId, label: lookup.sectionLabel(sectionId), average: Math.round((agg.total / agg.count) * 10) / 10 }))
      .sort((a, b) => b.average - a.average);
  }, [results.data, studentsLookup, lookup]);

  const targets = useMemo<TargetRow[]>(() => {
    const rows: TargetRow[] = [];
    if (attendanceAverage !== null && attendanceAverage < TARGETS.attendancePercent) {
      rows.push({
        id: 'attendance',
        icon: CalendarCheck,
        severity: attendanceAverage < 80 ? 'danger' : 'warning',
        text: `School attendance average is ${formatPercent(attendanceAverage, 1)}, below the ${TARGETS.attendancePercent}% target`,
        to: '/attendance',
      });
    }
    if (passPercent !== null && passPercent < TARGETS.passPercent) {
      rows.push({
        id: 'pass',
        icon: GraduationCap,
        severity: passPercent < 60 ? 'danger' : 'warning',
        text: `${halfYearlyExam?.name ?? 'Exam'} pass rate is ${formatPercent(passPercent, 1)}, below the ${TARGETS.passPercent}% target`,
        to: '/exams',
      });
    }
    if (outstanding > 0) {
      rows.push({
        id: 'dues',
        icon: Wallet,
        severity: 'warning',
        text: `${formatINR(outstanding)} in outstanding fee dues across ${dues.data?.length ?? 0} students`,
        to: '/finance/dues',
      });
    }
    if (studentStaffRatio !== null && studentStaffRatio > TARGETS.maxStudentStaffRatio) {
      rows.push({
        id: 'ratio',
        icon: UserRound,
        severity: 'warning',
        text: `Student-staff ratio is ${studentStaffRatio}:1, above the ${TARGETS.maxStudentStaffRatio}:1 target`,
        to: '/staff',
      });
    }
    if (seatsTotal > 0 && (admittedThisSession / seatsTotal) * 100 < TARGETS.admissionFillPercent) {
      rows.push({
        id: 'admissions',
        icon: MessageSquare,
        severity: 'info',
        text: `Admissions this session (${admittedThisSession}) are below ${TARGETS.admissionFillPercent}% of ${seatsTotal} seats`,
        to: '/admissions',
      });
    }
    if (capacity > 0 && enrolmentFillPercent > 95) {
      rows.push({
        id: 'capacity',
        icon: Users,
        severity: 'info',
        text: `Enrolment is at ${formatPercent(enrolmentFillPercent, 1)} of capacity; review section capacities before next admission cycle`,
        to: '/academics/structure',
      });
    }
    return rows;
  }, [attendanceAverage, passPercent, halfYearlyExam, outstanding, dues.data, studentStaffRatio, seatsTotal, admittedThisSession, capacity, enrolmentFillPercent]);

  const keyLoading = students.isLoading || !lookup.ready || staff.isLoading;
  const keyError = students.isError || staff.isError;
  if (keyLoading) return <PageSkeleton />;
  if (keyError) {
    return (
      <ErrorState
        onRetry={() => {
          void students.refetch();
          void staff.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Management Dashboard"
        description="An executive snapshot of enrolment, attendance, fees, exam performance and staffing."
        actions={
          <Link to="/reports" className="text-sm font-medium text-teal-ink hover:underline">
            Open Report Center <ArrowRight className="inline size-3.5" />
          </Link>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Enrolment vs capacity" value={`${formatNumber(enrolled)} / ${formatNumber(capacity)}`} hint={`${formatPercent(enrolmentFillPercent, 1)} filled`} icon={Users} testId="mgmt-stat-enrolment" />
        <StatCard
          label="Attendance average"
          value={attendanceAverage !== null ? formatPercent(attendanceAverage, 1) : '—'}
          hint={sectionPercents.data ? `Across ${sectionPercents.data.length} sections` : undefined}
          icon={CalendarCheck}
          tone={attendanceAverage !== null && attendanceAverage < TARGETS.attendancePercent ? 'warning' : 'success'}
          testId="mgmt-stat-attendance"
        />
        <StatCard
          label="Collected this month"
          value={collectionThisMonth !== null ? formatINR(collectionThisMonth) : '—'}
          hint="Latest month on record"
          icon={Coins}
          tone="success"
          testId="mgmt-stat-collection"
        />
        <StatCard label="Outstanding dues" value={dues.data ? formatINR(outstanding) : '—'} hint={dues.data ? `${dues.data.length} students with dues` : undefined} icon={Wallet} tone={outstanding > 0 ? 'warning' : 'success'} testId="mgmt-stat-outstanding" />
        <StatCard
          label="Exam pass rate"
          value={passPercent !== null ? formatPercent(passPercent, 1) : '—'}
          hint={halfYearlyExam ? halfYearlyExam.name : 'No published exam'}
          icon={GraduationCap}
          tone={passPercent !== null && passPercent < TARGETS.passPercent ? 'warning' : 'success'}
          testId="mgmt-stat-pass"
        />
        <StatCard
          label="Student-staff ratio"
          value={studentStaffRatio !== null ? `${studentStaffRatio}:1` : '—'}
          hint={`${formatNumber(teachingStaffCount)} teaching staff`}
          icon={UserRound}
          tone={studentStaffRatio !== null && studentStaffRatio > TARGETS.maxStudentStaffRatio ? 'warning' : 'default'}
          testId="mgmt-stat-ratio"
        />
        <StatCard
          label="Admissions this session"
          value={seatMatrix.data ? `${formatNumber(admittedThisSession)} / ${formatNumber(seatsTotal)}` : '—'}
          hint="Admitted vs total seats"
          icon={MessageSquare}
          testId="mgmt-stat-admissions"
        />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Targets at risk" description="Metrics currently short of their target, with a link to act on them.">
            {targets.length ? (
              <ul className="divide-y divide-line" data-testid="targets-list">
                {targets.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${severityClass[row.severity]}`}>
                      <row.icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1">{row.text}</span>
                    <Link to={row.to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-teal-ink hover:underline">
                      View <ArrowRight className="size-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="All targets on track" description="Every tracked metric is at or above target." />
            )}
          </Section>

          <div className="grid gap-4 md:grid-cols-2">
            <Section title="Class strength" description="Enrolled students per class">
              {classStrengthData.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of enrolled students per class">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={classStrengthData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="30%">
                      <CartesianGrid vertical={false} stroke="var(--color-line)" />
                      <XAxis dataKey="className" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval={0} angle={-35} textAnchor="end" height={40} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                      <Tooltip {...chartTooltipStyle} cursor={{ fill: 'var(--color-paper-2)' }} formatter={(v) => [formatNumber(Number(v)), 'Students']} />
                      <Bar dataKey="count" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState compact title="No class data" />
              )}
            </Section>

            <Section title="Monthly collection" description="Fees collected per month this session">
              {monthlyData.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of fees collected per month">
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
          </div>
        </div>

        <Section title="Class performance ranking" description={halfYearlyExam ? `Average % by section · ${halfYearlyExam.name}` : 'No published exam yet'}>
          {classPerformanceData.length ? (
            <div style={{ height: Math.max(220, classPerformanceData.length * 28) }} role="img" aria-label="Bar chart ranking sections by average exam percentage">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classPerformanceData} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
                  <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit="%" />
                  <YAxis type="category" dataKey="label" width={64} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                  <Tooltip {...chartTooltipStyle} cursor={{ fill: 'var(--color-paper-2)' }} formatter={(v) => [`${v}%`, 'Average']} />
                  <Bar dataKey="average" fill="var(--chart-3)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState compact icon={AlertTriangle} title="No results yet" description="Publish the half-yearly exam to see section rankings." />
          )}
        </Section>
      </div>
    </>
  );
}
