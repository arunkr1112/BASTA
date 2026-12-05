import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStaff } from '@/features/staff/hooks';

const MAX_PERIODS = 30;

interface WorkloadRow {
  id: string;
  name: string;
  designation: string;
  periodsPerWeek: number;
  sections: string[];
  subjects: string[];
  classTeacherOf: string[];
}

export function WorkloadPage() {
  const navigate = useNavigate();
  const staff = useStaff({ teachingOnly: true, status: 'Active' });
  const lookup = useAcademicsLookup();

  const rows = useMemo<WorkloadRow[]>(() => {
    return (staff.data ?? []).map((t) => {
      const mine = lookup.mappings.filter((m) => m.teacherId === t.id);
      const sections = [...new Set(mine.map((m) => m.sectionId))].map((id) => lookup.sectionLabel(id)).sort();
      const subjects = [...new Set(mine.map((m) => m.subjectId))].map((id) => lookup.subjectName(id)).sort();
      const classTeacherOf = lookup.sections.filter((s) => s.classTeacherId === t.id).map((s) => lookup.sectionLabel(s.id)).sort();
      return {
        id: t.id,
        name: t.name,
        designation: t.designation,
        periodsPerWeek: mine.reduce((a, m) => a + m.periodsPerWeek, 0),
        sections,
        subjects,
        classTeacherOf,
      };
    });
  }, [staff.data, lookup]);

  const overloaded = rows.filter((r) => r.periodsPerWeek > MAX_PERIODS).length;
  const unassigned = rows.filter((r) => r.periodsPerWeek === 0).length;
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.periodsPerWeek, 0) / rows.length) : 0;

  const columns = useMemo<ColumnDef<WorkloadRow>[]>(
    () => [
      { accessorKey: 'name', header: 'Teacher', cell: ({ row }) => <PersonCell name={row.original.name} sub={row.original.designation} /> },
      {
        accessorKey: 'periodsPerWeek',
        header: 'Periods / week',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-semibold tabular">{row.original.periodsPerWeek}</span>
            {row.original.periodsPerWeek > MAX_PERIODS ? <Badge variant="destructive">Overload</Badge> : row.original.periodsPerWeek === 0 ? <Badge variant="warning">Unassigned</Badge> : null}
          </div>
        ),
        size: 150,
      },
      {
        id: 'sections',
        header: 'Sections taught',
        accessorFn: (r) => r.sections.length,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.sections.length ? row.original.sections.map((s) => <Badge key={s} variant="info">{s}</Badge>) : <span className="text-muted-foreground">—</span>}
          </div>
        ),
      },
      {
        id: 'subjects',
        header: 'Subjects',
        accessorFn: (r) => r.subjects.join(', '),
        cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>() || '—'}</span>,
      },
      {
        id: 'classTeacherOf',
        header: 'Class teacher of',
        accessorFn: (r) => r.classTeacherOf.join(', '),
        cell: ({ getValue }) => <span className="font-medium">{getValue<string>() || '—'}</span>,
        size: 140,
      },
    ],
    [],
  );

  if (staff.isError) return <ErrorState onRetry={() => staff.refetch()} />;

  return (
    <>
      <PageHeader eyebrow="Teachers & Staff" title="Workload & Mapping" description={`Weekly periods per teacher from subject mappings. More than ${MAX_PERIODS} periods a week is flagged as overload.`} />

      <StatGrid className="mb-6">
        <StatCard label="Teachers" value={rows.length} />
        <StatCard label="Average load" value={`${avg} / wk`} />
        <StatCard label="Overloaded" value={overloaded} tone={overloaded ? 'danger' : 'success'} />
        <StatCard label="Unassigned" value={unassigned} tone={unassigned ? 'warning' : 'default'} />
      </StatGrid>

      <DataTable
        columns={columns}
        data={rows}
        loading={staff.isLoading || !lookup.ready}
        searchPlaceholder="Search teachers"
        onRowClick={(r) => navigate(`/staff/${r.id}?tab=timetable`)}
        getRowId={(r) => r.id}
        initialSorting={[{ id: 'periodsPerWeek', desc: true }]}
        emptyTitle="No teaching staff"
        testId="workload-table"
        pageSize={25}
      />
    </>
  );
}
