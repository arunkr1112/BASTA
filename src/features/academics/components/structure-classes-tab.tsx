import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { ClassDialog } from '@/features/academics/components/structure-class-dialog';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import type { SchoolClass } from '@/features/academics/types';
import { useStudents } from '@/features/students/hooks';

interface ClassesTabProps {
  canEdit: boolean;
}

export function StructureClassesTab({ canEdit }: ClassesTabProps) {
  const { classes, sections, ready } = useAcademicsLookup();
  const students = useStudents();
  const { removeClass } = useAcademicsMutations();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: SchoolClass }>({ open: false });
  const [removing, setRemoving] = useState<SchoolClass>();

  const counts = useMemo(() => {
    const sectionCount = new Map<string, number>();
    for (const s of sections) sectionCount.set(s.classId, (sectionCount.get(s.classId) ?? 0) + 1);
    const studentCount = new Map<string, number>();
    for (const s of students.data ?? []) studentCount.set(s.classId, (studentCount.get(s.classId) ?? 0) + 1);
    return { sectionCount, studentCount };
  }, [sections, students.data]);

  const nextOrder = useMemo(() => classes.reduce((max, c) => Math.max(max, c.order), 0) + 1, [classes]);

  const columns = useMemo<ColumnDef<SchoolClass>[]>(
    () => [
      { accessorKey: 'order', header: 'Order', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<number>()}</span>, size: 70 },
      {
        accessorKey: 'name',
        header: 'Class',
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.name}</div>
            {row.original.stream ? <div className="text-xs text-muted-foreground">{row.original.stream}</div> : null}
          </div>
        ),
      },
      { accessorKey: 'stage', header: 'Stage', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 150 },
      {
        id: 'sections',
        header: 'Sections',
        accessorFn: (c) => counts.sectionCount.get(c.id) ?? 0,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()}</span>,
        size: 100,
      },
      {
        id: 'students',
        header: 'Students',
        accessorFn: (c) => counts.studentCount.get(c.id) ?? 0,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()}</span>,
        size: 100,
      },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              size: 90,
              cell: ({ row }) => (
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Edit ${row.original.name}`} onClick={() => setDialog({ open: true, editing: row.original })}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${row.original.name}`} onClick={() => setRemoving(row.original)}>
                    <Trash2 />
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<SchoolClass>,
          ]
        : []),
    ],
    [canEdit, counts],
  );

  const removingSections = removing ? counts.sectionCount.get(removing.id) ?? 0 : 0;

  return (
    <>
      <DataTable
        columns={columns}
        data={classes}
        loading={!ready || students.isLoading}
        searchPlaceholder="Search classes"
        getRowId={(c) => c.id}
        initialSorting={[{ id: 'order', desc: false }]}
        paginate={false}
        emptyTitle="No classes yet"
        emptyDescription="Add the classes your school runs, from Pre-primary to Class 12."
        emptyAction={
          canEdit ? (
            <Button size="sm" onClick={() => setDialog({ open: true })}>
              <Plus /> Add class
            </Button>
          ) : undefined
        }
        testId="classes-table"
        toolbar={
          canEdit ? (
            <Button onClick={() => setDialog({ open: true })} data-testid="add-class">
              <Plus /> Add class
            </Button>
          ) : undefined
        }
      />

      <ClassDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} editing={dialog.editing} nextOrder={nextOrder} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove ${removing?.name ?? 'class'}?`}
        description={
          removingSections > 0
            ? `${removing?.name} still has ${removingSections} section${removingSections === 1 ? '' : 's'}. Remove those first; otherwise this will fail.`
            : 'This removes the class from every class list. Subjects stay, but are no longer applicable to it.'
        }
        confirmLabel="Remove class"
        destructive
        loading={removeClass.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeClass.mutateAsync(removing.id).catch(() => undefined);
        }}
      />
    </>
  );
}
