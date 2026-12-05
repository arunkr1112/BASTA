import { AlertTriangle, BookOpen, CalendarClock, ClipboardCheck, FileWarning } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { PercentBarChart } from '@/features/academics/components/content-charts';
import { BEHIND_THRESHOLD, coveragePercent, demoWeekRange, homeworkCompletion, isInRange, isOverdue } from '@/features/academics/content-utils';
import { useAcademicsLookup, useHomework, useLessonPlans, useOnlineClasses, useSyllabus, useTimetableClashes } from '@/features/academics/hooks';
import { formatDate } from '@/lib/format';

export function AcademicDashboardPage() {
  const lookup = useAcademicsLookup();
  const syllabus = useSyllabus();
  const homework = useHomework();
  const lessonPlans = useLessonPlans();
  const onlineClasses = useOnlineClasses();
  const clashes = useTimetableClashes();

  const loading = syllabus.isLoading || homework.isLoading || lessonPlans.isLoading || onlineClasses.isLoading;
  const hasError = syllabus.isError || homework.isError || lessonPlans.isError || onlineClasses.isError;

  const kpis = useMemo(() => {
    const syl = syllabus.data ?? [];
    const hw = homework.data ?? [];
    const week = demoWeekRange();
    const syllabusCoverage = syl.length ? Math.round(syl.reduce((a, s) => a + coveragePercent(s), 0) / syl.length) : 0;
    const homeworkCompletionAvg = hw.length ? Math.round(hw.reduce((a, h) => a + homeworkCompletion(h).percent, 0) / hw.length) : 0;
    const lessonPlansPending = (lessonPlans.data ?? []).filter((p) => p.status === 'Submitted').length;
    const liveClassesThisWeek = (onlineClasses.data ?? []).filter((c) => isInRange(c.date, week.start, week.end) && c.status !== 'Cancelled').length;
    return { syllabusCoverage, homeworkCompletionAvg, lessonPlansPending, liveClassesThisWeek };
  }, [syllabus.data, homework.data, lessonPlans.data, onlineClasses.data]);

  const coverageByClass = useMemo(() => {
    const byClass = new Map<string, number[]>();
    for (const s of syllabus.data ?? []) {
      const arr = byClass.get(s.classId) ?? [];
      arr.push(coveragePercent(s));
      byClass.set(s.classId, arr);
    }
    return lookup.classes
      .filter((c) => byClass.has(c.id))
      .map((c) => {
        const values = byClass.get(c.id) ?? [];
        return { name: c.name, value: Math.round(values.reduce((a, v) => a + v, 0) / values.length) };
      });
  }, [syllabus.data, lookup.classes]);

  const completionBySection = useMemo(() => {
    const bySection = new Map<string, number[]>();
    for (const h of homework.data ?? []) {
      const arr = bySection.get(h.sectionId) ?? [];
      arr.push(homeworkCompletion(h).percent);
      bySection.set(h.sectionId, arr);
    }
    return lookup.sections
      .filter((s) => bySection.has(s.id))
      .map((s) => {
        const values = bySection.get(s.id) ?? [];
        return { name: lookup.sectionLabel(s.id), value: Math.round(values.reduce((a, v) => a + v, 0) / values.length) };
      });
  }, [homework.data, lookup]);

  const attention = useMemo(() => {
    const items: { key: string; icon: typeof AlertTriangle; text: string; to: string; cta: string }[] = [];
    const behind = (syllabus.data ?? []).filter((s) => coveragePercent(s) < BEHIND_THRESHOLD);
    for (const s of behind.slice(0, 4)) {
      items.push({
        key: `syl-${s.id}`,
        icon: BookOpen,
        text: `${lookup.subjectName(s.subjectId)} · ${lookup.className(s.classId)} is only ${coveragePercent(s)}% through the syllabus`,
        to: '/academics/syllabus',
        cta: 'Review',
      });
    }
    const overdueHomework = (homework.data ?? []).filter((h) => isOverdue(h) && homeworkCompletion(h).done < homeworkCompletion(h).total);
    for (const h of overdueHomework.slice(0, 4)) {
      items.push({
        key: `hw-${h.id}`,
        icon: FileWarning,
        text: `"${h.title}" (Class ${lookup.sectionLabel(h.sectionId)}) was due ${formatDate(h.dueDate)} with submissions pending`,
        to: '/academics/homework',
        cta: 'Follow up',
      });
    }
    const pendingPlans = (lessonPlans.data ?? []).filter((p) => p.status === 'Submitted').length;
    if (pendingPlans) {
      items.push({ key: 'plans', icon: ClipboardCheck, text: `${pendingPlans} lesson plan${pendingPlans > 1 ? 's' : ''} awaiting approval`, to: '/academics/syllabus', cta: 'Review' });
    }
    if (kpis.liveClassesThisWeek === 0) {
      items.push({ key: 'no-classes', icon: CalendarClock, text: 'No online classes scheduled this week', to: '/academics/online', cta: 'Schedule' });
    }
    return items;
  }, [syllabus.data, homework.data, lessonPlans.data, kpis.liveClassesThisWeek, lookup]);

  if (hasError) {
    return (
      <ErrorState
        onRetry={() => {
          void syllabus.refetch();
          void homework.refetch();
          void lessonPlans.refetch();
          void onlineClasses.refetch();
        }}
      />
    );
  }
  if (loading) return <PageSkeleton />;

  return (
    <>
      <PageHeader eyebrow="Academics" title="Academic Dashboard" description="A snapshot of syllabus progress, homework completion and what needs attention today." />

      <StatGrid className="mb-6 xl:grid-cols-5">
        <StatCard label="Syllabus coverage" value={`${kpis.syllabusCoverage}%`} tone={kpis.syllabusCoverage < BEHIND_THRESHOLD ? 'warning' : 'success'} icon={BookOpen} />
        <StatCard label="Homework completion" value={`${kpis.homeworkCompletionAvg}%`} tone={kpis.homeworkCompletionAvg < 50 ? 'warning' : 'success'} icon={ClipboardCheck} />
        <StatCard label="Lesson plans pending" value={kpis.lessonPlansPending} tone={kpis.lessonPlansPending ? 'warning' : 'default'} />
        <StatCard label="Live classes this week" value={kpis.liveClassesThisWeek} icon={CalendarClock} />
        <StatCard label="Timetable clashes" value={clashes.data?.length ?? 0} tone={(clashes.data?.length ?? 0) ? 'danger' : 'default'} icon={AlertTriangle} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Syllabus coverage by class" description="Average chapter completion across subjects.">
          <PercentBarChart data={coverageByClass} />
        </Section>
        <Section title="Homework completion by section" description="Average submission rate across assignments.">
          <PercentBarChart data={completionBySection} color="var(--chart-3)" />
        </Section>
        <Section title="Needs attention" className="lg:col-span-2">
          {attention.length === 0 ? (
            <EmptyState compact title="All clear" description="No subjects behind schedule, no overdue homework and classes are scheduled." />
          ) : (
            <ul className="divide-y divide-line" data-testid="needs-attention">
              {attention.map((a) => (
                <li key={a.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <a.icon className="size-4 shrink-0 text-amber-ink" aria-hidden />
                    <span>{a.text}</span>
                  </div>
                  <Button asChild variant="ghost" size="sm">
                    <Link to={a.to}>{a.cta}</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
