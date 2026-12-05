import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { Section as SectionCard } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SectionDialog } from '@/features/academics/components/structure-section-dialog';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { NONE_VALUE } from '@/features/academics/schemas';
import type { Section } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudents } from '@/features/students/hooks';
import { cn } from '@/lib/utils';

interface SectionsTabProps {
  canEdit: boolean;
}

export function StructureSectionsTab({ canEdit }: SectionsTabProps) {
  const { classes, sections, rooms, ready } = useAcademicsLookup();
  const { teachers, name: staffName } = useStaffLookup();
  const students = useStudents();
  const { updateSection, removeSection } = useAcademicsMutations();
  const [dialog, setDialog] = useState<{ open: boolean; classId?: string }>({ open: false });
  const [removing, setRemoving] = useState<{ section: Section; label: string }>();

  const studentCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students.data ?? []) map.set(s.sectionId, (map.get(s.sectionId) ?? 0) + 1);
    return map;
  }, [students.data]);

  const groups = useMemo(
    () =>
      [...classes]
        .sort((a, b) => a.order - b.order)
        .map((c) => ({ cls: c, sections: sections.filter((s) => s.classId === c.id).sort((a, b) => a.name.localeCompare(b.name)) })),
    [classes, sections],
  );

  const patch = (id: string, p: Partial<Pick<Section, 'classTeacherId' | 'capacity' | 'roomId'>>) => updateSection.mutate({ id, patch: p });

  if (!ready || students.isLoading) return <TableSkeleton cols={6} />;

  if (classes.length === 0) {
    return <EmptyState title="Add classes first" description="Sections belong to a class. Create your classes on the Classes tab, then come back here." />;
  }

  return (
    <div className="space-y-4" data-testid="sections-groups">
      {canEdit ? (
        <div className="flex justify-end">
          <Button onClick={() => setDialog({ open: true })} data-testid="add-section">
            <Plus /> Add section
          </Button>
        </div>
      ) : null}

      {groups.map(({ cls, sections: list }) => {
        const total = list.reduce((n, s) => n + (studentCount.get(s.id) ?? 0), 0);
        return (
          <SectionCard
            key={cls.id}
            title={cls.name}
            description={`${list.length} section${list.length === 1 ? '' : 's'} · ${total} students · ${cls.stage}`}
            actions={
              canEdit ? (
                <Button variant="outline" size="sm" onClick={() => setDialog({ open: true, classId: cls.id })} aria-label={`Add section to ${cls.name}`}>
                  <Plus /> Section
                </Button>
              ) : undefined
            }
            contentClassName="px-0 pb-0"
          >
            {list.length === 0 ? (
              <div className="px-6 pb-6">
                <EmptyState compact title="No sections" description={`${cls.name} has no sections yet, so students cannot be admitted to it.`} />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-paper-2/60">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-24">Section</TableHead>
                      <TableHead className="min-w-56">Class teacher</TableHead>
                      <TableHead className="w-28">Capacity</TableHead>
                      <TableHead className="min-w-44">Room</TableHead>
                      <TableHead className="min-w-48">Students</TableHead>
                      {canEdit ? <TableHead className="w-14" /> : null}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((s) => {
                      const count = studentCount.get(s.id) ?? 0;
                      const fill = s.capacity > 0 ? Math.min(100, Math.round((count / s.capacity) * 100)) : 0;
                      const over = count > s.capacity;
                      const label = `${cls.name}-${s.name}`;
                      return (
                        <TableRow key={s.id} data-testid={`section-row-${s.id}`}>
                          <TableCell className="font-medium">{s.name}</TableCell>
                          <TableCell>
                            {canEdit ? (
                              <Select value={s.classTeacherId ?? NONE_VALUE} onValueChange={(v) => patch(s.id, { classTeacherId: v === NONE_VALUE ? undefined : v })}>
                                <SelectTrigger className="h-9" aria-label={`Class teacher for ${label}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={NONE_VALUE}>Not assigned</SelectItem>
                                  {teachers.map((t) => (
                                    <SelectItem key={t.id} value={t.id}>
                                      {t.name} · {t.designation}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className={cn(!s.classTeacherId && 'text-muted-foreground')}>{s.classTeacherId ? staffName(s.classTeacherId) : 'Not assigned'}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {canEdit ? (
                              <CapacityInput value={s.capacity} min={Math.max(1, count)} label={label} onCommit={(capacity) => patch(s.id, { capacity })} />
                            ) : (
                              <span className="tabular-nums">{s.capacity}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {canEdit ? (
                              <Select value={s.roomId ?? NONE_VALUE} onValueChange={(v) => patch(s.id, { roomId: v === NONE_VALUE ? undefined : v })}>
                                <SelectTrigger className="h-9" aria-label={`Room for ${label}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={NONE_VALUE}>Not assigned</SelectItem>
                                  {rooms.map((r) => (
                                    <SelectItem key={r.id} value={r.id}>
                                      {r.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className={cn(!s.roomId && 'text-muted-foreground')}>{s.roomId ? rooms.find((r) => r.id === s.roomId)?.name ?? '—' : 'Not assigned'}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={fill} className="h-1.5 w-24" indicatorClassName={over ? 'bg-destructive' : fill >= 90 ? 'bg-amber-ink' : 'bg-teal'} aria-label={`${count} of ${s.capacity} seats filled`} />
                              <span className={cn('text-xs tabular-nums', over ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
                                {count} / {s.capacity}
                              </span>
                            </div>
                          </TableCell>
                          {canEdit ? (
                            <TableCell>
                              <Button variant="ghost" size="icon-sm" aria-label={`Remove section ${label}`} onClick={() => setRemoving({ section: s, label })}>
                                <Trash2 />
                              </Button>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </SectionCard>
        );
      })}

      <SectionDialog open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} classId={dialog.classId} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove section ${removing?.label ?? ''}?`}
        description={
          removing && (studentCount.get(removing.section.id) ?? 0) > 0
            ? `${studentCount.get(removing.section.id)} students are still in this section. Move them to another section first; otherwise their records will point to a section that no longer exists.`
            : 'Its subject–teacher mapping and timetable slots are removed as well. This cannot be undone.'
        }
        confirmLabel="Remove section"
        destructive
        loading={removeSection.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeSection.mutateAsync(removing.section.id).catch(() => undefined);
        }}
      />
    </div>
  );
}

/** Capacity cell that commits on blur / Enter so each keystroke does not hit the repository. */
function CapacityInput({ value, min, label, onCommit }: { value: number; min: number; label: string; onCommit: (capacity: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setDraft(String(value));
  }

  const commit = () => {
    const n = Number(draft);
    if (!Number.isInteger(n) || n < min || n > 120 || n === value) {
      setDraft(String(value));
      return;
    }
    onCommit(n);
  };

  return (
    <Input
      type="number"
      inputMode="numeric"
      min={min}
      max={120}
      className="h-9 w-20 tabular-nums"
      aria-label={`Capacity for ${label}`}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setDraft(String(value));
      }}
    />
  );
}
