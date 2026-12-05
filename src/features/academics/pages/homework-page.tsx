import type { ColumnDef } from '@tanstack/react-table';
import { BookOpen, ClipboardCheck, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Progress } from '@/components/ui/progress';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { HomeworkAssignDialog } from '@/features/academics/components/homework-assign-dialog';
import { HomeworkSubmissionsSheet } from '@/features/academics/components/homework-submissions-sheet';
import { homeworkCompletion, isThisDemoWeek } from '@/features/academics/content-utils';
import { useAcademicsLookup, useAcademicsMutations, useHomework } from '@/features/academics/hooks';
import type { Homework } from '@/features/academics/types';
import { SectionSelect } from '@/features/shared/components/class-section-select';
import { useStaffLookup } from '@/features/staff/hooks';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ANY = '__any__';

export function HomeworkPage() {
  const perms = usePermissions();
  const canAssign = perms.has('academics:homework');
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const [sectionId, setSectionId] = useState<string>();
  const [teacherId, setTeacherId] = useState<string>();
  const [assignOpen, setAssignOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  const homework = useHomework({ sectionId, teacherId });
  const { removeHomework } = useAcademicsMutations();

  const kpis = useMemo(() => {
    const list = homework.data ?? [];
    const assignedThisWeek = list.filter((h) => isThisDemoWeek(h.assignedOn)).length;
    const dueToday = list.filter((h) => h.dueDate === DEMO_TODAY_ISO).length;
    const avgCompletion = list.length ? Math.round(list.reduce((a, h) => a + homeworkCompletion(h).percent, 0) / list.length) : 0;
    return { assignedThisWeek, dueToday, avgCompletion };
  }, [homework.data]);

  const columns = useMemo<ColumnDef<Homework>[]>(
    () => [
      { accessorKey: 'title', header: 'Title' },
      { id: 'subject', header: 'Subject', accessorFn: (h) => lookup.subjectName(h.subjectId) },
      { id: 'section', header: 'Section', accessorFn: (h) => lookup.sectionLabel(h.sectionId), size: 90 },
      { id: 'teacher', header: 'Teacher', accessorFn: (h) => staff.name(h.teacherId) },
      { accessorKey: 'assignedOn', header: 'Assigned', cell: ({ getValue }) => formatDate(getValue<string>()), size: 100 },
      { accessorKey: 'dueDate', header: 'Due', cell: ({ getValue }) => formatDate(getValue<string>()), size: 100 },
      {
        id: 'submissions',
        header: 'Submissions',
        accessorFn: (h) => homeworkCompletion(h).percent,
        cell: ({ row }) => {
          const { done, total, percent } = homeworkCompletion(row.original);
          return (
            <div className="flex items-center gap-2">
              <Progress value={percent} className="h-1.5 w-20" />
              <span className="shrink-0 text-xs text-muted-foreground tabular">
                {done}/{total}
              </span>
            </div>
          );
        },
        size: 140,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          canAssign ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive"
              aria-label={`Remove ${row.original.title}`}
              onClick={(e) => {
                e.stopPropagation();
                setRemoveId(row.original.id);
              }}
            >
              <Trash2 />
            </Button>
          ) : null,
        size: 50,
      },
    ],
    [lookup, staff, canAssign],
  );

  const activeHomework = (homework.data ?? []).find((h) => h.id === activeId) ?? null;
  const removeTarget = (homework.data ?? []).find((h) => h.id === removeId) ?? null;

  return (
    <>
      <PageHeader
        eyebrow="Academics"
        title="Homework & Assignments"
        description="Track what has been assigned, who has submitted, and how classes are keeping up."
        actions={
          canAssign ? (
            <Button onClick={() => setAssignOpen(true)} data-testid="assign-homework">
              <Plus /> Assign homework
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6 md:grid-cols-3">
        <StatCard label="Assigned this week" value={kpis.assignedThisWeek} icon={BookOpen} />
        <StatCard label="Due today" value={kpis.dueToday} tone={kpis.dueToday ? 'warning' : 'default'} />
        <StatCard label="Average completion" value={`${kpis.avgCompletion}%`} tone={kpis.avgCompletion < 50 ? 'warning' : 'success'} icon={ClipboardCheck} />
      </StatGrid>

      <DataTable
        columns={columns}
        data={homework.data ?? []}
        loading={homework.isLoading}
        onRowClick={(h) => setActiveId(h.id)}
        getRowId={(h) => h.id}
        emptyTitle="No homework matches"
        emptyDescription="Try a different section or teacher filter."
        testId="homework-table"
        initialSorting={[{ id: 'dueDate', desc: true }]}
        toolbar={
          <>
            <SectionSelect value={sectionId} onChange={setSectionId} allowAll />
            <Select value={teacherId ?? ANY} onValueChange={(v) => setTeacherId(v === ANY ? undefined : v)}>
              <SelectTrigger className="w-[160px]" aria-label="Teacher">
                <SelectValue placeholder="All teachers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All teachers</SelectItem>
                {staff.teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <HomeworkSubmissionsSheet homework={activeHomework} onClose={() => setActiveId(null)} canEdit={canAssign} />
      <HomeworkAssignDialog open={assignOpen} defaultSectionId={sectionId} onClose={() => setAssignOpen(false)} />

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveId(null)}
        title={`Remove "${removeTarget?.title}"?`}
        description="Every student submission recorded against this homework will be lost. This cannot be undone."
        confirmLabel="Remove homework"
        destructive
        loading={removeHomework.isPending}
        onConfirm={async () => {
          if (removeTarget) await removeHomework.mutateAsync(removeTarget.id);
          setRemoveId(null);
        }}
      />
    </>
  );
}
