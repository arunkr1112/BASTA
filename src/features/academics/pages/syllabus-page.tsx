import type { ColumnDef } from '@tanstack/react-table';
import { BookOpen, FileCheck2, FilePlus2, FileX2, ListChecks } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { LessonPlanDialog } from '@/features/academics/components/lesson-plan-dialog';
import { BEHIND_THRESHOLD, coveragePercent } from '@/features/academics/content-utils';
import { useAcademicsLookup, useAcademicsMutations, useLessonPlans, useSyllabus } from '@/features/academics/hooks';
import type { LessonPlan, SyllabusChapter } from '@/features/academics/types';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { useStaffLookup } from '@/features/staff/hooks';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ANY = '__any__';
const CHAPTER_STATUSES: SyllabusChapter['status'][] = ['Not started', 'In progress', 'Completed'];

export function SyllabusPage() {
  const perms = usePermissions();
  const canEdit = perms.has('academics:edit');
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const [classId, setClassId] = useState<string>();
  const [subjectId, setSubjectId] = useState<string>();
  const [planDialogOpen, setPlanDialogOpen] = useState(false);

  const syllabus = useSyllabus({ classId, subjectId });
  const lessonPlans = useLessonPlans();
  const { updateChapter, updateLessonPlan } = useAcademicsMutations();

  const subjectOptions = useMemo(() => (classId ? lookup.subjects.filter((s) => s.classIds.includes(classId)) : lookup.subjects), [lookup.subjects, classId]);

  const kpis = useMemo(() => {
    const list = syllabus.data ?? [];
    const totalChapters = list.reduce((a, s) => a + s.chapters.length, 0);
    const doneChapters = list.reduce((a, s) => a + s.chapters.filter((c) => c.status === 'Completed').length, 0);
    const avgCoverage = list.length ? Math.round(list.reduce((a, s) => a + coveragePercent(s), 0) / list.length) : 0;
    const behind = list.filter((s) => coveragePercent(s) < BEHIND_THRESHOLD).length;
    return { avgCoverage, doneChapters, totalChapters, behind };
  }, [syllabus.data]);

  const pendingPlans = (lessonPlans.data ?? []).filter((p) => p.status === 'Submitted').length;

  const planColumns = useMemo<ColumnDef<LessonPlan>[]>(
    () => [
      { id: 'teacher', header: 'Teacher', accessorFn: (p) => staff.name(p.teacherId) },
      { id: 'section', header: 'Section', accessorFn: (p) => lookup.sectionLabel(p.sectionId), size: 90 },
      { id: 'subject', header: 'Subject', accessorFn: (p) => lookup.subjectName(p.subjectId) },
      { accessorKey: 'weekStart', header: 'Week of', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'topic', header: 'Topic' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          canEdit && row.original.status === 'Submitted' ? (
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateLessonPlan.mutate({ id: row.original.id, patch: { status: 'Returned' } })}
                disabled={updateLessonPlan.isPending}
              >
                <FileX2 /> Return
              </Button>
              <Button size="sm" onClick={() => updateLessonPlan.mutate({ id: row.original.id, patch: { status: 'Approved' } })} disabled={updateLessonPlan.isPending}>
                <FileCheck2 /> Approve
              </Button>
            </div>
          ) : null,
        size: 190,
      },
    ],
    [staff, lookup, canEdit, updateLessonPlan],
  );

  if (syllabus.isError) return <ErrorState onRetry={() => syllabus.refetch()} />;
  if (syllabus.isLoading && !syllabus.data) return <PageSkeleton />;

  return (
    <>
      <PageHeader
        eyebrow="Academics"
        title="Syllabus & Lesson Plans"
        description="Chapter-wise coverage per class and subject, and the weekly lesson plans teachers submit for review."
      />

      <StatGrid className="mb-6">
        <StatCard label="Syllabus coverage" value={`${kpis.avgCoverage}%`} tone={kpis.avgCoverage < BEHIND_THRESHOLD ? 'warning' : 'success'} icon={BookOpen} />
        <StatCard label="Chapters completed" value={`${kpis.doneChapters}/${kpis.totalChapters}`} icon={ListChecks} />
        <StatCard label="Behind schedule" value={kpis.behind} tone={kpis.behind ? 'warning' : 'default'} hint="subjects under 50% coverage" />
        <StatCard label="Lesson plans pending" value={pendingPlans} tone={pendingPlans ? 'warning' : 'default'} />
      </StatGrid>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <ClassSelect value={classId} onChange={(c) => { setClassId(c); setSubjectId(undefined); }} allowAll />
        <Select value={subjectId ?? ANY} onValueChange={(v) => setSubjectId(v === ANY ? undefined : v)}>
          <SelectTrigger className="w-[180px]" aria-label="Subject">
            <SelectValue placeholder="Subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>All subjects</SelectItem>
            {subjectOptions.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(syllabus.data ?? []).length === 0 ? (
        <EmptyState compact title="No syllabus entries match" description="Try a different class or subject." className="mb-6" />
      ) : (
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          {(syllabus.data ?? []).map((s) => {
            const pct = coveragePercent(s);
            return (
              <Section
                key={s.id}
                title={`${lookup.subjectName(s.subjectId)} · ${lookup.className(s.classId)}`}
                description={s.teacherId ? `Taught by ${staff.name(s.teacherId)}` : 'No teacher assigned'}
              >
                <div className="mb-3 flex items-center gap-3">
                  <Progress value={pct} className="h-2 flex-1" />
                  <span className="shrink-0 text-sm font-medium tabular">{pct}%</span>
                </div>
                <ul className="divide-y divide-line">
                  {s.chapters.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{c.title}</div>
                        <div className="text-xs text-muted-foreground">{c.plannedWeeks} week{c.plannedWeeks !== 1 ? 's' : ''} planned{c.completedOn ? ` · completed ${formatDate(c.completedOn)}` : ''}</div>
                      </div>
                      <Select
                        value={c.status}
                        onValueChange={(v) =>
                          updateChapter.mutate({
                            syllabusId: s.id,
                            chapterId: c.id,
                            patch: { status: v as SyllabusChapter['status'], completedOn: v === 'Completed' ? DEMO_TODAY_ISO : undefined },
                          })
                        }
                      >
                        <SelectTrigger className="w-[140px] shrink-0" aria-label={`Status for ${c.title}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CHAPTER_STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>
                              {st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </li>
                  ))}
                </ul>
              </Section>
            );
          })}
        </div>
      )}

      <Section
        title="Lesson plans"
        description="Weekly plans submitted by teachers for the subjects and sections they teach."
        actions={
          <Button onClick={() => setPlanDialogOpen(true)} data-testid="submit-lesson-plan">
            <FilePlus2 /> Submit lesson plan
          </Button>
        }
      >
        <DataTable
          columns={planColumns}
          data={lessonPlans.data ?? []}
          loading={lessonPlans.isLoading}
          getRowId={(p) => p.id}
          emptyTitle="No lesson plans yet"
          emptyDescription="Submitted plans will appear here for review."
          testId="lesson-plans-table"
          initialSorting={[{ id: 'weekStart', desc: true }]}
        />
      </Section>

      <LessonPlanDialog open={planDialogOpen} onClose={() => setPlanDialogOpen(false)} />
    </>
  );
}
