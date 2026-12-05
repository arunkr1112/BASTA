import { ChevronRight, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useEntryStatus, useExams, useExamsMutations, useMarks } from '@/features/exams/hooks';
import type { Exam, Mark } from '@/features/exams/types';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useTeacherContext } from '../lib';

const OPEN_STATUSES: Exam['status'][] = ['Marks entry', 'In progress', 'Scheduled'];

export function TeacherMarksPage() {
  const { lookup, myMappings } = useTeacherContext();
  const [params, setParams] = useSearchParams();
  const exams = useExams();

  const openExams = useMemo(
    () =>
      (exams.data ?? [])
        .filter((e) => OPEN_STATUSES.includes(e.status))
        .sort((a, b) => OPEN_STATUSES.indexOf(a.status) - OPEN_STATUSES.indexOf(b.status)),
    [exams.data],
  );
  const examId = params.get('exam') ?? openExams[0]?.id ?? '';
  const exam = openExams.find((e) => e.id === examId);
  const mappingId = params.get('mapping') ?? '';
  const mapping = myMappings.find((m) => m.id === mappingId);

  const status = useEntryStatus(examId || undefined);

  const update = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };

  if (exam && mapping) {
    const st = status.data?.find((s) => s.sectionId === mapping.sectionId && s.subjectId === mapping.subjectId);
    return (
      <MobilePage
        title={lookup.subjectName(mapping.subjectId)}
        subtitle={`${exam.name} · Class ${lookup.sectionLabel(mapping.sectionId)} · out of ${exam.maxMarks}`}
        back={`/teacher/marks?exam=${exam.id}`}
      >
        <MarksEntry
          key={`${exam.id}:${mapping.id}`}
          exam={exam}
          sectionId={mapping.sectionId}
          subjectId={mapping.subjectId}
          locked={!!st?.locked || exam.status === 'Published'}
        />
      </MobilePage>
    );
  }

  return (
    <MobilePage title="Marks entry" subtitle="Your subjects for the selected exam">
      {exams.isLoading ? (
        <CardSkeleton />
      ) : openExams.length === 0 ? (
        <EmptyState title="No exam open for marks entry" description="Published exams are read-only. Check back when the next exam is scheduled." />
      ) : (
        <>
          <Select value={examId} onValueChange={(v) => update({ exam: v, mapping: null })}>
            <SelectTrigger className="h-11" aria-label="Exam" data-testid="marks-exam">
              <SelectValue placeholder="Exam" />
            </SelectTrigger>
            <SelectContent>
              {openExams.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name} · {formatDateShort(e.startDate)} ({e.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {exam && exam.status !== 'Marks entry' ? (
            <p className="text-xs text-muted-foreground">
              This exam is {exam.status.toLowerCase()}. You can pre-fill marks; they will be reviewed when entry opens.
            </p>
          ) : null}

          {myMappings.length === 0 ? (
            <EmptyState title="No subjects mapped to you" />
          ) : status.isError ? (
            <ErrorState onRetry={() => status.refetch()} />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-line bg-card">
              <ul className="divide-y divide-line">
                {myMappings.map((m) => {
                  const st = status.data?.find((s) => s.sectionId === m.sectionId && s.subjectId === m.subjectId);
                  const pct = st && st.total ? Math.round((st.entered / st.total) * 100) : 0;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted"
                        onClick={() => update({ mapping: m.id })}
                        data-testid={`marks-mapping-${m.id}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{lookup.subjectName(m.subjectId)}</span>
                            {st?.locked ? <Lock className="size-3.5 text-muted-foreground" aria-label="Locked" /> : null}
                          </div>
                          <div className="text-xs text-muted-foreground">Class {lookup.sectionLabel(m.sectionId)}</div>
                          <div className="mt-2 flex items-center gap-2">
                            <Progress value={pct} className="h-1.5" indicatorClassName={pct === 100 ? 'bg-teal-ink' : undefined} />
                            <span className="w-12 shrink-0 text-right text-[11px] text-muted-foreground">
                              {st ? `${st.entered}/${st.total}` : '—'}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </>
      )}
    </MobilePage>
  );
}

interface Entry {
  marks: string;
  absent: boolean;
}

function MarksEntry({ exam, sectionId, subjectId, locked }: { exam: Exam; sectionId: string; subjectId: string; locked: boolean }) {
  const students = useStudents({ sectionId, status: 'Active' });
  const marks = useMarks(exam.id, sectionId, subjectId);
  const { saveMarks } = useExamsMutations();

  if (students.isLoading || marks.isLoading) return <CardSkeleton />;
  if (students.isError || marks.isError) return <ErrorState onRetry={() => void Promise.all([students.refetch(), marks.refetch()])} />;

  return (
    <MarksForm
      students={[...(students.data ?? [])].sort((a, b) => a.rollNo - b.rollNo)}
      existing={marks.data ?? []}
      maxMarks={exam.maxMarks}
      locked={locked}
      pending={saveMarks.isPending}
      onSave={(entries) => saveMarks.mutateAsync({ examId: exam.id, sectionId, subjectId, entries })}
    />
  );
}

function MarksForm({
  students,
  existing,
  maxMarks,
  locked,
  pending,
  onSave,
}: {
  students: Student[];
  existing: Mark[];
  maxMarks: number;
  locked: boolean;
  pending: boolean;
  onSave: (entries: { studentId: string; marks: number | null; absent: boolean }[]) => Promise<unknown>;
}) {
  const initial = useMemo(() => {
    const byStudent = new Map(existing.map((m) => [m.studentId, m]));
    const out: Record<string, Entry> = {};
    students.forEach((s) => {
      const m = byStudent.get(s.id);
      out[s.id] = { marks: m?.marks != null ? String(m.marks) : '', absent: m?.absent ?? false };
    });
    return out;
  }, [existing, students]);
  const [edits, setEdits] = useState<Record<string, Entry>>({});
  const entryOf = (id: string): Entry => edits[id] ?? initial[id] ?? { marks: '', absent: false };
  const setEntry = (id: string, patch: Partial<Entry>) => setEdits((e) => ({ ...e, [id]: { ...entryOf(id), ...patch } }));

  const invalid = students.filter((s) => {
    const e = entryOf(s.id);
    if (e.absent || e.marks === '') return false;
    const n = Number(e.marks);
    return Number.isNaN(n) || n < 0 || n > maxMarks;
  });
  const entered = students.filter((s) => {
    const e = entryOf(s.id);
    return e.absent || e.marks !== '';
  }).length;
  const dirty = Object.keys(edits).length > 0;

  const save = async () => {
    await onSave(
      students.map((s) => {
        const e = entryOf(s.id);
        return { studentId: s.id, marks: e.absent || e.marks === '' ? null : Number(e.marks), absent: e.absent };
      }),
    );
    setEdits({});
  };

  if (students.length === 0) return <EmptyState title="No active students" />;

  return (
    <>
      {locked ? (
        <PhoneCard className="border-amber-ink/20 bg-amber-soft">
          <div className="flex items-center gap-2 text-sm text-amber-ink">
            <Lock className="size-4" aria-hidden /> Marks are locked. Contact the exam cell to re-open entry.
          </div>
        </PhoneCard>
      ) : (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {entered}/{students.length} entered
          </span>
          <StatusBadge status={dirty ? 'Unsaved' : 'Saved'} />
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <ul className="divide-y divide-line">
          {students.map((s) => {
            const e = entryOf(s.id);
            const bad = invalid.includes(s);
            return (
              <li key={s.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-7 shrink-0 text-center text-xs font-semibold text-muted-foreground">{s.rollNo}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.name}</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={maxMarks}
                  step="0.5"
                  disabled={locked || e.absent}
                  value={e.absent ? '' : e.marks}
                  placeholder={e.absent ? 'AB' : `/${maxMarks}`}
                  aria-label={`Marks for ${s.name}`}
                  aria-invalid={bad}
                  onChange={(ev) => setEntry(s.id, { marks: ev.target.value })}
                  className={cn('h-11 w-20 text-center', bad && 'border-destructive')}
                />
                <label className="flex flex-col items-center gap-0.5 text-[10px] text-muted-foreground">
                  <Switch
                    checked={e.absent}
                    disabled={locked}
                    onCheckedChange={(v) => setEntry(s.id, { absent: v, marks: v ? '' : e.marks })}
                    aria-label={`${s.name} absent`}
                  />
                  Absent
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      {!locked ? (
        <div className="sticky bottom-24 z-10">
          <Button className="h-12 w-full shadow-lg" onClick={save} loading={pending} disabled={invalid.length > 0} data-testid="marks-save">
            {invalid.length ? `Fix ${invalid.length} invalid entr${invalid.length > 1 ? 'ies' : 'y'}` : 'Save marks'}
          </Button>
        </div>
      ) : null}
    </>
  );
}
