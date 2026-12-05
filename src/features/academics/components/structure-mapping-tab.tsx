import { Copy, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { DEFAULT_MAX_MARKS, DEFAULT_PERIODS_PER_WEEK, MAX_MARKS_RANGE, NONE_VALUE, PERIODS_PER_WEEK_RANGE, SUBJECT_TEACHER_DESIGNATIONS } from '@/features/academics/schemas';
import type { Subject, SubjectMapping } from '@/features/academics/types';
import { SectionPicker } from '@/features/shared/components/class-section-select';
import { useStaffLookup } from '@/features/staff/hooks';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { cn } from '@/lib/utils';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

type MappingInput = CreateInput<SubjectMapping> & { id?: string };

/**
 * Silent variant of `useAcademicsMutations().upsertMapping`: the grid saves on every
 * change, so a toast per cell would be noise. Errors still surface as toasts.
 */
function useSilentUpsertMapping() {
  const repo = useRepo('academics');
  return useRepoMutation((i: MappingInput) => repo.upsertMapping(i), { invalidate: [qk.academics.all], silent: true });
}

interface MappingTabProps {
  canEdit: boolean;
}

export function StructureMappingTab({ canEdit }: MappingTabProps) {
  const lookup = useAcademicsLookup();
  const { classes, subjects, mappings, sections, ready, sectionLabel, classOf, sectionsOf } = lookup;
  const staff = useStaffLookup();
  const { removeMapping } = useAcademicsMutations();
  const upsert = useSilentUpsertMapping();
  const [picked, setPicked] = useState<string>();
  const [copyOpen, setCopyOpen] = useState(false);
  const [removing, setRemoving] = useState<{ mapping: SubjectMapping; subject: Subject }>();

  // Default to the first section of the lowest class once data is in.
  const firstSection = useMemo(() => {
    const cls = [...classes].sort((a, b) => a.order - b.order).find((c) => sections.some((s) => s.classId === c.id));
    return cls ? sectionsOf(cls.id)[0]?.id : undefined;
  }, [classes, sections, sectionsOf]);
  const sectionId = picked ?? firstSection;
  const cls = classOf(sectionId);

  const subjectTeachers = useMemo(() => {
    const allowed = new Set<string>(SUBJECT_TEACHER_DESIGNATIONS);
    return staff.teachers.filter((t) => allowed.has(t.designation));
  }, [staff.teachers]);

  const rows = useMemo(() => {
    if (!cls || !sectionId) return [];
    const bySubject = new Map(mappings.filter((m) => m.sectionId === sectionId).map((m) => [m.subjectId, m]));
    return subjects
      .filter((s) => s.classIds.includes(cls.id))
      .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name))
      .map((subject) => ({ subject, mapping: bySubject.get(subject.id) }));
  }, [cls, sectionId, subjects, mappings]);

  const otherSections = useMemo(() => (cls ? sectionsOf(cls.id).filter((s) => s.id !== sectionId) : []), [cls, sectionId, sectionsOf]);
  const mappedCount = rows.filter((r) => r.mapping).length;

  const save = (subject: Subject, mapping: SubjectMapping | undefined, patch: Partial<Pick<SubjectMapping, 'teacherId' | 'periodsPerWeek' | 'maxMarks'>>) => {
    if (!sectionId) return;
    upsert.mutate({
      id: mapping?.id,
      sectionId,
      subjectId: subject.id,
      teacherId: mapping?.teacherId,
      periodsPerWeek: mapping?.periodsPerWeek ?? DEFAULT_PERIODS_PER_WEEK,
      maxMarks: mapping?.maxMarks ?? (subject.type === 'Co-scholastic' ? 50 : DEFAULT_MAX_MARKS),
      ...patch,
    });
  };

  const copyToOthers = async () => {
    const source = rows.filter((r) => r.mapping).map((r) => r.mapping!);
    if (!source.length || !otherSections.length) return;
    try {
      await Promise.all(
        otherSections.flatMap((target) =>
          source.map((m) => upsert.mutateAsync({ sectionId: target.id, subjectId: m.subjectId, teacherId: m.teacherId, periodsPerWeek: m.periodsPerWeek, maxMarks: m.maxMarks })),
        ),
      );
      toast.success(`Copied ${source.length} mapping${source.length === 1 ? '' : 's'} to ${otherSections.length} section${otherSections.length === 1 ? '' : 's'}`);
    } catch {
      // Individual failures are toasted by the mutation.
    }
  };

  if (!ready || !staff.ready) return <TableSkeleton cols={5} />;

  if (sections.length === 0) {
    return <EmptyState title="No sections to map" description="Create classes and sections first, then assign a teacher to each subject here." />;
  }

  return (
    <div className="space-y-4" data-testid="mapping-tab">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SectionPicker sectionId={sectionId} onChange={setPicked} />
          {sectionId ? (
            <span className="text-sm text-muted-foreground">
              {mappedCount} of {rows.length} subjects mapped
            </span>
          ) : null}
        </div>
        {canEdit ? (
          <Button variant="outline" onClick={() => setCopyOpen(true)} disabled={!mappedCount || !otherSections.length} data-testid="copy-mapping">
            <Copy /> Copy to other sections of {cls?.name ?? 'class'}
          </Button>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          compact
          title="No subjects for this class"
          description={`Tick ${cls?.name ?? 'this class'} on the Subjects tab for every subject taught here, then map teachers.`}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-card">
          <Table data-testid="mapping-table">
            <TableHeader className="bg-paper-2/60">
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-44">Subject</TableHead>
                <TableHead className="min-w-56">Teacher</TableHead>
                <TableHead className="w-32">Periods / week</TableHead>
                <TableHead className="w-28">Max marks</TableHead>
                <TableHead className="w-28">Status</TableHead>
                {canEdit ? <TableHead className="w-14" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ subject, mapping }) => {
                const teacher = mapping?.teacherId ? staff.get(mapping.teacherId) : undefined;
                const options = teacher && !subjectTeachers.some((t) => t.id === teacher.id) ? [teacher, ...subjectTeachers] : subjectTeachers;
                return (
                  <TableRow key={subject.id} data-testid={`mapping-row-${subject.id}`}>
                    <TableCell>
                      <div className="font-medium">{subject.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {subject.code} · {subject.type}
                      </div>
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <Select value={mapping?.teacherId ?? NONE_VALUE} onValueChange={(v) => save(subject, mapping, { teacherId: v === NONE_VALUE ? undefined : v })}>
                          <SelectTrigger className="h-9" aria-label={`Teacher for ${subject.name}`}>
                            <SelectValue placeholder="Select teacher" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE_VALUE}>Not assigned</SelectItem>
                            {options.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.name} · {t.designation}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className={cn(!teacher && 'text-muted-foreground')}>{teacher?.name ?? 'Not assigned'}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <BoundedNumber
                          value={mapping?.periodsPerWeek ?? DEFAULT_PERIODS_PER_WEEK}
                          min={PERIODS_PER_WEEK_RANGE.min}
                          max={PERIODS_PER_WEEK_RANGE.max}
                          label={`Periods per week for ${subject.name}`}
                          onCommit={(periodsPerWeek) => save(subject, mapping, { periodsPerWeek })}
                        />
                      ) : (
                        <span className="tabular-nums">{mapping?.periodsPerWeek ?? '—'}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <BoundedNumber
                          value={mapping?.maxMarks ?? DEFAULT_MAX_MARKS}
                          min={MAX_MARKS_RANGE.min}
                          max={MAX_MARKS_RANGE.max}
                          label={`Max marks for ${subject.name}`}
                          onCommit={(maxMarks) => save(subject, mapping, { maxMarks })}
                        />
                      ) : (
                        <span className="tabular-nums">{mapping?.maxMarks ?? '—'}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={mapping ? (mapping.teacherId ? 'Mapped' : 'No teacher') : 'Not mapped'} className={mapping?.teacherId ? 'bg-teal-soft text-teal-ink' : mapping ? 'bg-amber-soft text-amber-ink' : undefined} />
                    </TableCell>
                    {canEdit ? (
                      <TableCell>
                        {mapping ? (
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove mapping for ${subject.name}`} onClick={() => setRemoving({ mapping, subject })}>
                            <Trash2 />
                          </Button>
                        ) : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ConfirmDialog
        open={copyOpen}
        onOpenChange={setCopyOpen}
        title={`Copy mapping from ${sectionLabel(sectionId)}?`}
        description={`Teacher, periods per week and max marks for ${mappedCount} subject${mappedCount === 1 ? '' : 's'} will be applied to ${otherSections
          .map((s) => `${cls?.name}-${s.name}`)
          .join(', ')}. Existing mappings in those sections are overwritten.`}
        confirmLabel="Copy mapping"
        loading={upsert.isPending}
        onConfirm={copyToOthers}
      />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove ${removing?.subject.name ?? 'subject'} from ${sectionLabel(sectionId)}?`}
        description="The teacher assignment for this subject in this section is cleared. Timetable slots are not changed."
        confirmLabel="Remove mapping"
        destructive
        loading={removeMapping.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeMapping.mutateAsync(removing.mapping.id).catch(() => undefined);
        }}
      />
    </div>
  );
}

/** Integer input that commits on blur / Enter and snaps back to the last saved value when out of range. */
function BoundedNumber({ value, min, max, label, onCommit }: { value: number; min: number; max: number; label: string; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setDraft(String(value));
  }
  const commit = () => {
    const n = Number(draft);
    if (!Number.isInteger(n) || n < min || n > max || n === value) {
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
      max={max}
      className="h-9 w-24 tabular-nums"
      aria-label={label}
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
