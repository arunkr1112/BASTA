import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { ExamSelect } from '@/features/exams/components/exam-select';
import { useExamSchedule, useExamsMutations } from '@/features/exams/hooks';
import type { Exam, ExamSchedule } from '@/features/exams/types';
import { pickActiveExam } from '@/features/exams/utils';
import { formatDate } from '@/lib/format';

const NO_ROOM = '__none__';

interface ScheduleRow {
  id: string;
  classId: string;
  className: string;
  classOrder: number;
  subjectId: string;
  subjectName: string;
  schedule?: ExamSchedule;
}

export function ScheduleTab({ exams }: { exams: Exam[] }) {
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const [chosen, setChosen] = useState<string>();
  const [classFilter, setClassFilter] = useState<string>();
  const examId = chosen ?? pickActiveExam(exams)?.id;
  const exam = exams.find((e) => e.id === examId);
  const schedule = useExamSchedule(examId);
  const { upsertSchedule } = useExamsMutations();
  const editable = perms.has('exams:create');

  const rows = useMemo<ScheduleRow[]>(() => {
    if (!exam) return [];
    const byKey = new Map((schedule.data ?? []).map((s) => [`${s.classId}|${s.subjectId}`, s]));
    const out: ScheduleRow[] = [];
    for (const cls of lookup.classes.filter((c) => exam.classIds.includes(c.id)).sort((a, b) => a.order - b.order)) {
      if (classFilter && cls.id !== classFilter) continue;
      for (const sub of lookup.subjects.filter((s) => s.type === 'Scholastic' && s.classIds.includes(cls.id))) {
        out.push({ id: `${cls.id}|${sub.id}`, classId: cls.id, className: cls.name, classOrder: cls.order, subjectId: sub.id, subjectName: sub.name, schedule: byKey.get(`${cls.id}|${sub.id}`) });
      }
    }
    return out;
  }, [exam, schedule.data, lookup.classes, lookup.subjects, classFilter]);

  const commit = (row: ScheduleRow, patch: Partial<Pick<ExamSchedule, 'date' | 'startTime' | 'durationMins' | 'roomId'>>) => {
    if (!exam) return;
    const base = row.schedule ?? { date: exam.startDate, startTime: '09:00', durationMins: exam.maxMarks >= 100 ? 180 : 90, roomId: undefined };
    upsertSchedule.mutate({ id: row.schedule?.id, examId: exam.id, classId: row.classId, subjectId: row.subjectId, date: base.date, startTime: base.startTime, durationMins: base.durationMins, roomId: base.roomId, ...patch });
  };

  const columns = useMemo<ColumnDef<ScheduleRow>[]>(
    () => [
      { accessorKey: 'className', header: 'Class', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>, size: 110, sortingFn: (a, b) => a.original.classOrder - b.original.classOrder },
      { accessorKey: 'subjectName', header: 'Subject' },
      {
        id: 'date',
        header: 'Date',
        accessorFn: (r) => r.schedule?.date ?? '',
        cell: ({ row }) => {
          const r = row.original;
          if (!editable) return r.schedule ? formatDate(r.schedule.date) : <span className="text-muted-foreground">Not set</span>;
          return (
            <EditableField
              key={r.schedule?.date ?? ''}
              type="date"
              value={r.schedule?.date ?? ''}
              min={exam?.startDate}
              max={exam?.endDate}
              ariaLabel={`Date for ${r.className} ${r.subjectName}`}
              onCommit={(v) => commit(r, { date: v })}
            />
          );
        },
        size: 170,
      },
      {
        id: 'time',
        header: 'Time',
        accessorFn: (r) => r.schedule?.startTime ?? '',
        cell: ({ row }) => {
          const r = row.original;
          if (!editable) return r.schedule?.startTime ?? <span className="text-muted-foreground">—</span>;
          return (
            <EditableField
              key={r.schedule?.startTime ?? ''}
              type="time"
              value={r.schedule?.startTime ?? ''}
              disabled={!r.schedule}
              ariaLabel={`Start time for ${r.className} ${r.subjectName}`}
              onCommit={(v) => commit(r, { startTime: v })}
            />
          );
        },
        size: 130,
      },
      {
        id: 'duration',
        header: 'Duration',
        accessorFn: (r) => r.schedule?.durationMins ?? 0,
        cell: ({ row }) => {
          const r = row.original;
          if (!editable) return r.schedule ? `${r.schedule.durationMins} min` : <span className="text-muted-foreground">—</span>;
          return (
            <div className="flex items-center gap-1.5">
              <EditableField
                key={String(r.schedule?.durationMins ?? '')}
                type="number"
                value={r.schedule ? String(r.schedule.durationMins) : ''}
                disabled={!r.schedule}
                min="15"
                step="15"
                className="w-20"
                ariaLabel={`Duration in minutes for ${r.className} ${r.subjectName}`}
                onCommit={(v) => {
                  const n = Number(v);
                  if (Number.isFinite(n) && n >= 15) commit(r, { durationMins: n });
                }}
              />
              <span className="text-xs text-muted-foreground">min</span>
            </div>
          );
        },
        size: 130,
      },
      {
        id: 'room',
        header: 'Room',
        accessorFn: (r) => lookup.roomName(r.schedule?.roomId),
        cell: ({ row }) => {
          const r = row.original;
          if (!editable) return r.schedule?.roomId ? lookup.roomName(r.schedule.roomId) : <span className="text-muted-foreground">—</span>;
          return (
            <Select value={r.schedule?.roomId ?? NO_ROOM} onValueChange={(v) => commit(r, { roomId: v === NO_ROOM ? undefined : v })} disabled={!r.schedule}>
              <SelectTrigger className="h-8 w-40" aria-label={`Room for ${r.className} ${r.subjectName}`}>
                <SelectValue placeholder="Room" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_ROOM}>Not assigned</SelectItem>
                {lookup.rooms.map((room) => (
                  <SelectItem key={room.id} value={room.id}>
                    {room.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
        size: 180,
      },
    ],
    // commit is recreated each render but only closes over exam/upsertSchedule, which are stable per examId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editable, exam?.id, exam?.startDate, exam?.endDate, lookup],
  );

  if (schedule.isError) return <ErrorState onRetry={() => schedule.refetch()} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label>Exam</Label>
          <ExamSelect exams={exams} value={examId} onChange={(id) => { setChosen(id); setClassFilter(undefined); }} testId="schedule-exam" />
        </div>
        <div className="grid gap-1.5">
          <Label>Class</Label>
          <ClassSelect value={classFilter} onChange={setClassFilter} allowAll />
        </div>
        {exam ? (
          <p className="text-xs text-muted-foreground sm:ml-auto">
            Exam window {formatDate(exam.startDate)} – {formatDate(exam.endDate)}. {editable ? 'Set a date to create the slot, then adjust time, duration and room.' : 'Read-only view.'}
          </p>
        ) : null}
      </div>

      {!exam ? (
        <EmptyState compact title="No exam selected" description="Create an exam first, then schedule its papers here." />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          loading={schedule.isLoading}
          searchPlaceholder="Search subject"
          getRowId={(r) => r.id}
          paginate={false}
          initialSorting={[{ id: 'className', desc: false }]}
          emptyTitle="Nothing to schedule"
          emptyDescription="No scholastic subjects are mapped to the classes in this exam."
          testId="schedule-table"
        />
      )}
    </div>
  );
}

interface EditableFieldProps {
  type: 'date' | 'time' | 'number';
  value: string;
  onCommit: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
  min?: string;
  max?: string;
  step?: string;
  className?: string;
}

/** Uncontrolled-feeling input that commits on blur or Enter; remount (via key) when the saved value changes. */
function EditableField({ type, value, onCommit, ariaLabel, disabled, min, max, step, className }: EditableFieldProps) {
  const [draft, setDraft] = useState(value);
  const commit = () => {
    if (draft !== value && draft !== '') onCommit(draft);
  };
  return (
    <Input
      type={type}
      value={draft}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
      }}
      className={className ?? (type === 'date' ? 'h-8 w-40' : 'h-8 w-28')}
    />
  );
}
