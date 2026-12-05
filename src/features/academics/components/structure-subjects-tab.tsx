import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SubjectDialog } from '@/features/academics/components/structure-subject-dialog';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { SUBJECT_TYPES } from '@/features/academics/schemas';
import type { Subject } from '@/features/academics/types';

const ANY = '__any__';
const MAX_CHIPS = 4;

interface SubjectsTabProps {
  canEdit: boolean;
}

export function StructureSubjectsTab({ canEdit }: SubjectsTabProps) {
  const { subjects, classes, mappings, ready, className } = useAcademicsLookup();
  const { removeSubject } = useAcademicsMutations();
  const [type, setType] = useState<Subject['type']>();
  const [dialog, setDialog] = useState<{ open: boolean; editing?: Subject }>({ open: false });
  const [removing, setRemoving] = useState<Subject>();

  const classOrder = useMemo(() => new Map(classes.map((c) => [c.id, c.order])), [classes]);
  const data = useMemo(() => (type ? subjects.filter((s) => s.type === type) : subjects), [subjects, type]);
  const mappingCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of mappings) map.set(m.subjectId, (map.get(m.subjectId) ?? 0) + 1);
    return map;
  }, [mappings]);

  const columns = useMemo<ColumnDef<Subject>[]>(
    () => [
      { accessorKey: 'name', header: 'Subject', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 90 },
      { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
      {
        id: 'classes',
        header: 'Classes',
        enableSorting: false,
        accessorFn: (s) => s.classIds.map((id) => className(id)).join(' '),
        cell: ({ row }) => {
          const ids = [...row.original.classIds].sort((a, b) => (classOrder.get(a) ?? 0) - (classOrder.get(b) ?? 0));
          if (ids.length === 0) return <span className="text-xs text-muted-foreground">No classes</span>;
          const shown = ids.slice(0, MAX_CHIPS);
          const rest = ids.length - shown.length;
          return (
            <div className="flex flex-wrap gap-1">
              {shown.map((id) => (
                <Badge key={id} variant="info">
                  {className(id)}
                </Badge>
              ))}
              {rest > 0 ? (
                <Badge variant="outline" title={ids.slice(MAX_CHIPS).map((id) => className(id)).join(', ')}>
                  +{rest} more
                </Badge>
              ) : null}
            </div>
          );
        },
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
            } satisfies ColumnDef<Subject>,
          ]
        : []),
    ],
    [canEdit, className, classOrder],
  );

  const removingMappings = removing ? mappingCount.get(removing.id) ?? 0 : 0;

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        loading={!ready}
        searchPlaceholder="Search subjects"
        getRowId={(s) => s.id}
        initialSorting={[{ id: 'name', desc: false }]}
        emptyTitle="No subjects yet"
        emptyDescription="Add scholastic, co-scholastic and elective subjects, then map them to classes."
        emptyAction={
          canEdit ? (
            <Button size="sm" onClick={() => setDialog({ open: true })}>
              <Plus /> Add subject
            </Button>
          ) : undefined
        }
        testId="subjects-table"
        toolbar={
          <>
            <Select value={type ?? ANY} onValueChange={(v) => setType(v === ANY ? undefined : (v as Subject['type']))}>
              <SelectTrigger className="w-[150px]" aria-label="Subject type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All types</SelectItem>
                {SUBJECT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canEdit ? (
              <Button onClick={() => setDialog({ open: true })} data-testid="add-subject">
                <Plus /> Add subject
              </Button>
            ) : null}
          </>
        }
      />

      <SubjectDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} editing={dialog.editing} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove ${removing?.name ?? 'subject'}?`}
        description={
          removingMappings > 0
            ? `${removing?.name} is mapped to teachers in ${removingMappings} section${removingMappings === 1 ? '' : 's'}. Those mappings are removed too. This cannot be undone.`
            : 'The subject is removed from every class it is taught in. This cannot be undone.'
        }
        confirmLabel="Remove subject"
        destructive
        loading={removeSubject.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeSubject.mutateAsync(removing.id).catch(() => undefined);
        }}
      />
    </>
  );
}
