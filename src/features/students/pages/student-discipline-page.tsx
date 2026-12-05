import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { LogIncidentDialog } from '@/features/students/components/log-incident-dialog';
import { useDiscipline, useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import type { DisciplineRecord } from '@/features/students/types';
import { formatDate } from '@/lib/format';

const ANY = '__any__';
const STATUSES: DisciplineRecord['status'][] = ['Open', 'In progress', 'Resolved', 'Noted'];

const NEXT_STEP: Partial<Record<DisciplineRecord['status'], { label: string; next: DisciplineRecord['status'] }>> = {
  Open: { label: 'Mark in progress', next: 'In progress' },
  'In progress': { label: 'Mark resolved', next: 'Resolved' },
};

export function StudentDisciplinePage() {
  const perms = usePermissions();
  const [status, setStatus] = useState<DisciplineRecord['status'] | undefined>();
  const [logOpen, setLogOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string>();

  const discipline = useDiscipline();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const { updateDiscipline } = useStudentMutations();
  const canEdit = perms.has('students:edit');

  const rows = useMemo(() => (status ? (discipline.data ?? []).filter((d) => d.status === status) : discipline.data ?? []), [discipline.data, status]);

  const advance = useCallback(async (record: DisciplineRecord) => {
    const step = NEXT_STEP[record.status];
    if (!step) return;
    setPendingId(record.id);
    try {
      await updateDiscipline.mutateAsync({ id: record.id, patch: { status: step.next } });
    } finally {
      setPendingId(undefined);
    }
  }, [updateDiscipline]);

  const columns = useMemo<ColumnDef<DisciplineRecord>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (d) => students.name(d.studentId),
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s ? lookup.sectionLabel(s.sectionId) : undefined} />;
        },
      },
      { id: 'type', header: 'Type', accessorFn: (d) => d.type, cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 130 },
      { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <span className="line-clamp-2 text-sm">{getValue<string>()}</span> },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'action', header: 'Action taken', cell: ({ getValue }) => <span className="text-sm">{getValue<string>()}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }) => {
                const step = NEXT_STEP[row.original.status];
                if (!step) return null;
                return (
                  <Button size="sm" variant="outline" loading={pendingId === row.original.id} onClick={(e) => { e.stopPropagation(); void advance(row.original); }} data-testid="discipline-advance">
                    {step.label}
                  </Button>
                );
              },
              size: 150,
            } satisfies ColumnDef<DisciplineRecord>,
          ]
        : []),
    ],
    [students, lookup, canEdit, pendingId, advance],
  );

  if (discipline.isError) return <ErrorState onRetry={() => discipline.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Discipline & Counselling"
        description={`${rows.length} records on file.`}
        actions={
          canEdit ? (
            <Button onClick={() => setLogOpen(true)} data-testid="log-incident">
              <Plus /> Log incident
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={discipline.isLoading || !students.ready || !lookup.ready}
        searchPlaceholder="Search students"
        getRowId={(d) => d.id}
        emptyTitle="No records"
        emptyDescription="Nothing logged yet."
        testId="discipline-table"
        initialSorting={[{ id: 'date', desc: true }]}
        toolbar={
          <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as DisciplineRecord['status']))}>
            <SelectTrigger className="w-[160px]" aria-label="Status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <LogIncidentDialog open={logOpen} onOpenChange={setLogOpen} />
    </>
  );
}
