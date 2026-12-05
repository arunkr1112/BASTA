import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Lock, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ExamBanner } from '@/features/exams/components/exam-banner';
import { NumberInput } from '@/features/exams/components/number-input';
import { useExam, useExamsMutations, useMarks } from '@/features/exams/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { cn } from '@/lib/utils';

interface Entry {
  marks: number | null;
  absent: boolean;
}
type Draft = Record<string, Entry>;

function isEntered(e?: Entry): e is Entry {
  return !!e && (e.absent || (e.marks !== null && !Number.isNaN(e.marks)));
}

function sameDraft(a: Draft, b: Draft, ids: string[]) {
  return ids.every((id) => {
    const av = a[id];
    const bv = b[id];
    return (av?.absent ?? false) === (bv?.absent ?? false) && (av?.marks ?? null) === (bv?.marks ?? null);
  });
}

export function MarksEntryPage() {
  const { examId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const sectionId = params.get('section') ?? undefined;
  const subjectId = params.get('subject') ?? undefined;

  const lookup = useAcademicsLookup();
  const exam = useExam(examId);
  const students = useStudents(sectionId ? { sectionId } : undefined);
  const marksQuery = useMarks(examId, sectionId, subjectId);
  const { saveMarks, lockMarks } = useExamsMutations();

  const sectionOptions = useMemo(() => {
    if (!exam.data) return [];
    const classOrder = new Map(lookup.classes.map((c) => [c.id, c.order]));
    return lookup.sections
      .filter((s) => exam.data!.classIds.includes(s.classId))
      .sort((a, b) => (classOrder.get(a.classId) ?? 0) - (classOrder.get(b.classId) ?? 0) || a.name.localeCompare(b.name));
  }, [exam.data, lookup.classes, lookup.sections]);

  const subjectOptions = useMemo(() => {
    if (!sectionId) return [];
    const ids = new Set(lookup.mappings.filter((m) => m.sectionId === sectionId).map((m) => m.subjectId));
    return lookup.subjects.filter((s) => s.type === 'Scholastic' && ids.has(s.id));
  }, [sectionId, lookup.mappings, lookup.subjects]);

  const setParam = useCallback(
    (key: 'section' | 'subject', value?: string) => {
      const next = new URLSearchParams(params);
      if (value) next.set(key, value);
      else next.delete(key);
      if (key === 'section') next.delete('subject');
      setParams(next, { replace: true });
    },
    [params, setParams],
  );

  // Default to the first available section/subject so the sheet isn't blank on first visit.
  useEffect(() => {
    if (!sectionId && sectionOptions.length) setParam('section', sectionOptions[0]!.id);
  }, [sectionId, sectionOptions, setParam]);
  useEffect(() => {
    if (sectionId && !subjectId && subjectOptions.length) setParam('subject', subjectOptions[0]!.id);
  }, [sectionId, subjectId, subjectOptions, setParam]);

  const roster = useMemo(() => (sectionId ? [...(students.data ?? [])].sort((a, b) => a.rollNo - b.rollNo) : []), [students.data, sectionId]);
  const rosterIds = useMemo(() => roster.map((s) => s.id), [roster]);

  const baseline = useMemo<Draft>(() => {
    const map: Draft = {};
    for (const m of marksQuery.data ?? []) map[m.studentId] = { marks: m.marks, absent: m.absent };
    return map;
  }, [marksQuery.data]);
  const draftKey = `${examId}|${sectionId ?? ''}|${subjectId ?? ''}|${marksQuery.dataUpdatedAt}`;
  const [local, setLocal] = useState<{ key: string; draft: Draft }>({ key: '', draft: {} });
  const draft = local.key === draftKey ? local.draft : baseline;
  const dirty = local.key === draftKey && !sameDraft(local.draft, baseline, rosterIds);

  const update = useCallback(
    (studentId: string, patch: Partial<Entry>) =>
      setLocal((prev) => {
        const base = prev.key === draftKey ? prev.draft : baseline;
        return { key: draftKey, draft: { ...base, [studentId]: { marks: base[studentId]?.marks ?? null, absent: base[studentId]?.absent ?? false, ...patch } } };
      }),
    [draftKey, baseline],
  );

  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const focusNext = useCallback(
    (studentId: string) => {
      const idx = rosterIds.indexOf(studentId);
      const nextId = rosterIds[idx + 1];
      if (nextId) inputRefs.current[nextId]?.focus();
    },
    [rosterIds],
  );

  const maxMarks = exam.data?.maxMarks ?? 100;
  const anyLocked = (marksQuery.data ?? []).some((m) => m.locked);
  const published = exam.data?.status === 'Published';
  const readOnly = published || anyLocked;

  const invalidIds = useMemo(() => {
    const ids: string[] = [];
    for (const id of rosterIds) {
      const e = draft[id];
      if (!e || e.absent) continue;
      if (e.marks !== null && !Number.isNaN(e.marks) && (e.marks < 0 || e.marks > maxMarks)) ids.push(id);
    }
    return ids;
  }, [draft, rosterIds, maxMarks]);

  const stats = useMemo(() => {
    const nums: number[] = [];
    let enteredCount = 0;
    for (const id of rosterIds) {
      const e = draft[id];
      if (!isEntered(e)) continue;
      enteredCount++;
      if (!e.absent && e.marks !== null) nums.push(e.marks);
    }
    const average = nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;
    const highest = nums.length ? Math.max(...nums) : null;
    return { enteredCount, average, highest };
  }, [draft, rosterIds]);

  const [lockOpen, setLockOpen] = useState(false);

  const buildEntries = useCallback(() => {
    const out: { studentId: string; marks: number | null; absent: boolean }[] = [];
    for (const id of rosterIds) {
      const e = draft[id];
      if (!isEntered(e)) continue;
      out.push({ studentId: id, marks: e.absent ? null : e.marks, absent: e.absent });
    }
    return out;
  }, [draft, rosterIds]);

  const save = async () => {
    if (!sectionId || !subjectId || invalidIds.length) return;
    await saveMarks.mutateAsync({ examId, sectionId, subjectId, entries: buildEntries() });
    await marksQuery.refetch();
  };

  const saveAndLock = async () => {
    if (!sectionId || !subjectId || invalidIds.length) return;
    await saveMarks.mutateAsync({ examId, sectionId, subjectId, entries: buildEntries() });
    await lockMarks.mutateAsync({ examId, sectionId, subjectId });
    await marksQuery.refetch();
  };

  const columns = useMemo<ColumnDef<Student>[]>(
    () => [
      { accessorKey: 'rollNo', header: 'Roll', enableSorting: false, cell: ({ getValue }) => <span className="font-mono text-xs tabular">{getValue<number>()}</span>, size: 70 },
      { accessorKey: 'name', header: 'Student', enableSorting: false, cell: ({ row }) => <PersonCell name={row.original.name} sub={row.original.admissionNo} /> },
      {
        id: 'marks',
        header: `Marks (/${maxMarks})`,
        enableSorting: false,
        cell: ({ row }) => {
          const id = row.original.id;
          const e = draft[id];
          const invalid = invalidIds.includes(id);
          return (
            <NumberInput
              ref={(el) => {
                inputRefs.current[id] = el;
              }}
              value={e?.absent ? null : (e?.marks ?? null)}
              onChange={(v) => update(id, { marks: v })}
              disabled={readOnly || !!e?.absent}
              min={0}
              max={maxMarks}
              step={1}
              aria-label={`Marks for ${row.original.name}`}
              aria-invalid={invalid}
              className={cn('h-8 w-24', invalid && 'border-destructive ring-2 ring-destructive/20')}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === 'ArrowDown') {
                  ev.preventDefault();
                  focusNext(id);
                }
              }}
            />
          );
        },
        size: 150,
      },
      {
        id: 'absent',
        header: 'Absent',
        enableSorting: false,
        cell: ({ row }) => {
          const id = row.original.id;
          const e = draft[id];
          return (
            <Checkbox
              checked={!!e?.absent}
              disabled={readOnly}
              aria-label={`Mark ${row.original.name} absent`}
              onCheckedChange={(v) => update(id, { absent: v === true, marks: v === true ? null : (e?.marks ?? null) })}
            />
          );
        },
        size: 80,
      },
    ],
    [draft, update, invalidIds, maxMarks, readOnly, focusNext],
  );

  if (exam.isLoading) return <PageSkeleton />;
  if (exam.isError || !exam.data) return <ErrorState title="Exam not found" onRetry={() => exam.refetch()} />;

  const sectionLabel = sectionId ? lookup.sectionLabel(sectionId) : undefined;
  const subjectName = subjectId ? lookup.subjectName(subjectId) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Exams & Marks"
        title={`Marks entry · ${exam.data.name}`}
        description={sectionLabel && subjectName ? `Class ${sectionLabel} · ${subjectName} · Max marks ${maxMarks}` : 'Pick a section and subject to load the marks sheet.'}
        breadcrumbs={[{ label: 'Exams & Marks', to: '/exams' }, { label: 'Marks entry' }]}
      />

      <Section className="mb-6" contentClassName="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label>Section</Label>
            <Select value={sectionId ?? ''} onValueChange={(v) => setParam('section', v)}>
              <SelectTrigger className="w-[170px]" aria-label="Section" data-testid="marks-section">
                <SelectValue placeholder="Select section" />
              </SelectTrigger>
              <SelectContent>
                {sectionOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    Class {lookup.sectionLabel(s.id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Subject</Label>
            <Select value={subjectId ?? ''} onValueChange={(v) => setParam('subject', v)} disabled={!sectionId}>
              <SelectTrigger className="w-[180px]" aria-label="Subject" data-testid="marks-subject">
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {subjectOptions.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {published ? (
          <ExamBanner icon={Lock} tone="muted" testId="banner-published">
            Results for this exam are published; marks are read-only.
          </ExamBanner>
        ) : anyLocked ? (
          <ExamBanner icon={Lock} tone="muted" testId="banner-locked">
            Marks for this subject are locked. Ask an exam administrator to unlock before editing.
          </ExamBanner>
        ) : null}
      </Section>

      {!sectionId || !subjectId ? (
        <EmptyState title="Select a section and subject" description="Choose a section and subject above to load the marks sheet." />
      ) : students.isError || marksQuery.isError ? (
        <ErrorState
          onRetry={() => {
            void students.refetch();
            void marksQuery.refetch();
          }}
        />
      ) : (
        <Section
          title={`Roster · Class ${sectionLabel} · ${subjectName}`}
          description={`${roster.length} students. Press Enter or ↓ inside a marks field to move to the next student.`}
          contentClassName="flex flex-col gap-4"
        >
          <DataTable
            columns={columns}
            data={roster}
            loading={students.isLoading || marksQuery.isLoading}
            searchable={false}
            getRowId={(s) => s.id}
            paginate={false}
            emptyTitle="No students in this section"
            testId="marks-roster"
          />

          <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground" aria-live="polite" data-testid="marks-footer-stats">
              <span>
                Entered <span className="font-medium text-foreground tabular">{stats.enteredCount}/{roster.length}</span>
              </span>
              <span>
                Class average <span className="font-medium text-foreground tabular">{stats.average ?? '—'}</span>
              </span>
              <span>
                Highest <span className="font-medium text-foreground tabular">{stats.highest ?? '—'}</span>
              </span>
              {invalidIds.length ? (
                <span className="inline-flex items-center gap-1 text-destructive">
                  <AlertTriangle className="size-3.5" /> {invalidIds.length} invalid
                </span>
              ) : null}
            </div>
            {!readOnly ? (
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={save} disabled={!dirty || invalidIds.length > 0 || saveMarks.isPending} loading={saveMarks.isPending} data-testid="marks-save">
                  <Save /> Save
                </Button>
                <Button onClick={() => setLockOpen(true)} disabled={invalidIds.length > 0 || saveMarks.isPending || lockMarks.isPending} data-testid="marks-save-lock">
                  <Lock /> Save &amp; lock
                </Button>
              </div>
            ) : null}
          </div>
        </Section>
      )}

      <ConfirmDialog
        open={lockOpen}
        onOpenChange={setLockOpen}
        title={`Lock ${subjectName ?? 'subject'} for Class ${sectionLabel ?? ''}?`}
        description={
          stats.enteredCount < roster.length
            ? `${roster.length - stats.enteredCount} student(s) still have no marks recorded. Locking saves the current entries and prevents further edits until an administrator unlocks them.`
            : 'Saves the current entries and prevents further edits until an administrator unlocks them.'
        }
        confirmLabel="Save & lock"
        loading={saveMarks.isPending || lockMarks.isPending}
        onConfirm={saveAndLock}
      />
    </>
  );
}
