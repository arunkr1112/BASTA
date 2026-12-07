import { CalendarOff, ClipboardCheck, Clock, Percent, UserX, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { AttendanceTrendChart, SectionComparisonChart } from '@/features/attendance/components/attendance-charts';
import { AttendanceNavActions } from '@/features/attendance/components/attendance-nav';
import { SectionBreakdown } from '@/features/attendance/components/section-breakdown';
import {
  useAttendanceRules,
  useAttendanceTrend,
  useAttendanceTrendRange,
  useChronicAbsentees,
  useSectionPercents,
  useSectionSummaries,
} from '@/features/attendance/hooks';
import type { SectionDaySummary } from '@/features/attendance/types';
import { addDaysISO, isSunday, isValidISODate, percentTone } from '@/features/attendance/utils';
import { useStaffLookup } from '@/features/staff/hooks';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function AttendanceOverviewPage() {
  const perms = usePermissions();
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const [reminded, setReminded] = useState<Set<string>>(() => new Set());
  const [range, setRange] = useState(() => ({ from: addDaysISO(DEMO_TODAY_ISO, -29), to: DEMO_TODAY_ISO }));

  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const rules = useAttendanceRules();
  const minimumPercent = rules.data?.minimumPercent ?? 75;
  const summaries = useSectionSummaries(date);
  const trend = useAttendanceTrend(14);
  const trendRange = useAttendanceTrendRange(range.from, range.to);
  const sectionPercents = useSectionPercents();
  const chronic = useChronicAbsentees(minimumPercent);

  const sorted = useMemo(() => {
    const orderOf = (s: SectionDaySummary) => lookup.classOf(s.sectionId)?.order ?? Number.MAX_SAFE_INTEGER;
    return [...(summaries.data ?? [])]
      .filter((s) => s.total > 0)
      .sort((a, b) => orderOf(a) - orderOf(b) || lookup.sectionLabel(a.sectionId).localeCompare(lookup.sectionLabel(b.sectionId)));
  }, [summaries.data, lookup]);

  const stats = useMemo(() => {
    const marked = sorted.filter((s) => s.marked);
    const total = marked.reduce((n, s) => n + s.total, 0);
    const present = marked.reduce((n, s) => n + s.present, 0);
    return {
      percent: total ? Math.round((present / total) * 100) : 0,
      marked: marked.length,
      sections: sorted.length,
      absent: marked.reduce((n, s) => n + s.absent, 0),
      late: marked.reduce((n, s) => n + s.late, 0),
    };
  }, [sorted]);

  const comparison = useMemo(
    () => (sectionPercents.data ?? []).map((p) => ({ ...p, label: lookup.sectionLabel(p.sectionId) })),
    [sectionPercents.data, lookup],
  );

  const remindTeacher = (summary: SectionDaySummary) => {
    const section = lookup.sections.find((s) => s.id === summary.sectionId);
    const teacher = staff.name(section?.classTeacherId);
    setReminded((prev) => new Set(prev).add(summary.sectionId));
    toast.success(`Simulated SMS reminder sent to ${teacher === '—' ? 'the class teacher' : teacher} for Class ${lookup.sectionLabel(summary.sectionId)}`);
  };

  const teacherNameOf = (sectionId: string) => {
    const section = lookup.sections.find((x) => x.id === sectionId);
    const t = staff.name(section?.classTeacherId);
    return t === '—' ? undefined : t;
  };

  const sunday = isSunday(date);
  const canMark = perms.has('attendance:mark');

  if (summaries.isError) return <ErrorState onRetry={() => summaries.refetch()} />;
  if (summaries.isLoading && !summaries.data) return <PageSkeleton />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Attendance"
        description={`Daily attendance across all sections for ${formatDate(date)}. Mark pending sections, chase reminders and watch the trend.`}
        actions={<AttendanceNavActions current="overview" />}
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="attendance-date">Date</Label>
          <Input
            id="attendance-date"
            type="date"
            value={date}
            max={DEMO_TODAY_ISO}
            onChange={(e) => {
              if (isValidISODate(e.target.value)) setDate(e.target.value);
            }}
            className="w-44"
            data-testid="attendance-date"
          />
        </div>
        {date !== DEMO_TODAY_ISO ? (
          <button type="button" className="h-10 text-sm text-teal-ink underline-offset-4 hover:underline" onClick={() => setDate(DEMO_TODAY_ISO)}>
            Back to today
          </button>
        ) : null}
      </div>

      {sunday ? (
        <div role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-line bg-paper-2 px-3 py-2 text-sm text-muted-foreground">
          <CalendarOff className="size-4 shrink-0" aria-hidden />
          {formatDate(date)} is a Sunday. The school is closed and no attendance is expected.
        </div>
      ) : null}

      <StatGrid className="mb-6 xl:grid-cols-5">
        <StatCard
          label="Attendance today"
          value={stats.marked ? `${stats.percent}%` : '—'}
          hint={stats.marked ? `across ${stats.marked} marked sections` : 'no sections marked yet'}
          icon={Percent}
          tone={stats.marked ? percentTone(stats.percent, minimumPercent) : 'default'}
          testId="stat-percent"
        />
        <StatCard
          label="Sections marked"
          value={`${stats.marked} / ${stats.sections}`}
          hint={stats.sections - stats.marked > 0 ? `${stats.sections - stats.marked} pending` : 'all done'}
          icon={ClipboardCheck}
          tone={stats.marked === stats.sections ? 'success' : 'warning'}
          testId="stat-marked"
        />
        <StatCard label="Absent today" value={stats.absent} icon={Users} tone={stats.absent ? 'danger' : 'default'} testId="stat-absent" />
        <StatCard label="Late today" value={stats.late} icon={Clock} tone={stats.late ? 'warning' : 'default'} testId="stat-late" />
        <StatCard
          label="Chronic absentees"
          value={chronic.data?.length ?? '—'}
          hint={`below ${minimumPercent}% over the term`}
          icon={UserX}
          tone={chronic.data?.length ? 'danger' : 'success'}
          testId="stat-chronic"
        />
      </StatGrid>

      <Section
        title="Sections"
        description={`${stats.marked} of ${stats.sections} sections have marked attendance for ${formatDate(date)}.`}
        className="mb-6"
      >
        {reminded.size > 0 ? (
          <DemoNotice className="mb-4">
            Teacher reminders are simulated. In production this sends an SMS to the class teacher through the configured gateway; here it is only logged
            on this screen.
          </DemoNotice>
        ) : null}
        {sorted.length === 0 ? (
          <EmptyState compact title="No sections with students" description="Add classes and sections under Academics to start marking attendance." />
        ) : (
          <SectionBreakdown
            summaries={sorted}
            sectionLabel={lookup.sectionLabel}
            teacherName={teacherNameOf}
            minimumPercent={minimumPercent}
            canMark={canMark}
            reminded={reminded}
            onRemind={sunday ? undefined : remindTeacher}
          />
        )}
      </Section>

      <Section
        title="Attendance variation"
        description="Pick a date range to see how school-wide attendance moved day to day."
        className="mb-6"
      >
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="trend-from">From</Label>
            <Input
              id="trend-from"
              type="date"
              value={range.from}
              max={range.to}
              onChange={(e) => {
                if (isValidISODate(e.target.value)) setRange((r) => ({ ...r, from: e.target.value }));
              }}
              className="w-44"
              data-testid="trend-from"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="trend-to">To</Label>
            <Input
              id="trend-to"
              type="date"
              value={range.to}
              min={range.from}
              max={DEMO_TODAY_ISO}
              onChange={(e) => {
                if (isValidISODate(e.target.value)) setRange((r) => ({ ...r, to: e.target.value }));
              }}
              className="w-44"
              data-testid="trend-to"
            />
          </div>
        </div>
        {trendRange.isError ? (
          <ErrorState onRetry={() => trendRange.refetch()} />
        ) : (
          <AttendanceTrendChart data={trendRange.data ?? []} minimumPercent={minimumPercent} />
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Section title="14-day trend" description="School-wide attendance percentage per working day." className="lg:col-span-3">
          {trend.isError ? (
            <ErrorState onRetry={() => trend.refetch()} />
          ) : (
            <AttendanceTrendChart data={trend.data ?? []} minimumPercent={minimumPercent} />
          )}
        </Section>
        <Section title="Section comparison" description="Term-to-date attendance by section, lowest first." className="lg:col-span-2">
          {sectionPercents.isError ? (
            <ErrorState onRetry={() => sectionPercents.refetch()} />
          ) : (
            <SectionComparisonChart data={comparison} minimumPercent={minimumPercent} />
          )}
        </Section>
      </div>
    </>
  );
}
