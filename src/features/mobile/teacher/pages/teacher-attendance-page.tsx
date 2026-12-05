import { CheckCheck, Lock } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAttendanceDay, useAttendanceMutations } from '@/features/attendance/hooks';
import type { AttendanceRecord, AttendanceStatus } from '@/features/attendance/types';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { cn } from '@/lib/utils';

import { TODAY, useTeacherContext } from '../lib';

const OPTIONS: { value: AttendanceStatus; short: string; active: string }[] = [
  { value: 'Present', short: 'P', active: 'bg-teal-soft text-teal-ink border-teal-ink/30' },
  { value: 'Absent', short: 'A', active: 'bg-red-soft text-destructive border-destructive/30' },
  { value: 'Late', short: 'L', active: 'bg-amber-soft text-amber-ink border-amber-ink/30' },
  { value: 'Leave', short: 'Lv', active: 'bg-navy/10 text-navy border-navy/30' },
];

export function TeacherAttendancePage() {
  const { lookup, classSection, mySections, canMark } = useTeacherContext();
  const [params, setParams] = useSearchParams();

  const sectionId = params.get('section') ?? classSection?.id ?? mySections[0]?.id ?? '';
  const date = params.get('date') ?? TODAY;
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    setParams(next, { replace: true });
  };

  const students = useStudents(sectionId ? { sectionId, status: 'Active' } : undefined);
  const day = useAttendanceDay(sectionId || undefined, date);
  const allowed = canMark(sectionId);

  return (
    <MobilePage title="Attendance" subtitle={sectionId ? `Class ${lookup.sectionLabel(sectionId)}` : 'Pick a section'}>
      <div className="grid grid-cols-2 gap-2">
        <Select value={sectionId} onValueChange={(v) => setParam('section', v)}>
          <SelectTrigger className="h-11" aria-label="Section" data-testid="attendance-section">
            <SelectValue placeholder="Section" />
          </SelectTrigger>
          <SelectContent>
            {mySections.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {lookup.sectionLabel(s.id)}
                {s.id === classSection?.id ? ' (my class)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          className="h-11"
          value={date}
          max={TODAY}
          aria-label="Date"
          onChange={(e) => e.target.value && setParam('date', e.target.value)}
        />
      </div>

      {!sectionId ? (
        <EmptyState title="No sections assigned" description="Ask the office to map you to a section." />
      ) : !allowed ? (
        <PhoneCard>
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 size-5 text-muted-foreground" aria-hidden />
            <div className="text-sm">
              <div className="font-medium">You cannot mark this section</div>
              <p className="text-muted-foreground">Only the class teacher or a subject teacher mapped to {lookup.sectionLabel(sectionId)} can mark attendance.</p>
            </div>
          </div>
        </PhoneCard>
      ) : students.isLoading || day.isLoading ? (
        <CardSkeleton />
      ) : students.isError || day.isError ? (
        <ErrorState onRetry={() => void Promise.all([students.refetch(), day.refetch()])} />
      ) : (
        <Roster key={`${sectionId}:${date}`} sectionId={sectionId} date={date} students={students.data ?? []} records={day.data ?? []} />
      )}
    </MobilePage>
  );
}

function Roster({
  sectionId,
  date,
  students,
  records,
}: {
  sectionId: string;
  date: string;
  students: Student[];
  records: AttendanceRecord[];
}) {
  const { markDay } = useAttendanceMutations();
  const [edits, setEdits] = useState<Record<string, AttendanceStatus>>({});
  const saved = useMemo(() => new Map(records.map((r) => [r.studentId, r])), [records]);
  const roster = useMemo(() => [...students].sort((a, b) => a.rollNo - b.rollNo), [students]);

  const statusOf = (id: string): AttendanceStatus => edits[id] ?? saved.get(id)?.status ?? 'Present';
  const dirty = Object.keys(edits).length > 0;
  const alreadyMarked = records.length > 0;

  const counts = roster.reduce(
    (acc, s) => {
      const st = statusOf(s.id);
      if (st === 'Present' || st === 'Half day') acc.present += 1;
      else if (st === 'Absent') acc.absent += 1;
      else if (st === 'Late') acc.late += 1;
      else acc.leave += 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0, leave: 0 },
  );

  const setAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    roster.forEach((s) => (next[s.id] = 'Present'));
    setEdits(next);
  };

  const save = async () => {
    await markDay.mutateAsync({
      sectionId,
      date,
      entries: roster.map((s) => ({ studentId: s.id, status: statusOf(s.id) })),
    });
    setEdits({});
  };

  if (roster.length === 0) return <EmptyState title="No active students in this section" />;

  return (
    <>
      <PhoneCard className="py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <span className="font-medium text-teal-ink">{counts.present} present</span>
            <span className="font-medium text-destructive">{counts.absent} absent</span>
            <span className="font-medium text-amber-ink">{counts.late} late</span>
            <span className="font-medium text-navy">{counts.leave} leave</span>
          </div>
          <StatusBadge status={alreadyMarked && !dirty ? 'Saved' : dirty ? 'Unsaved' : 'Pending'} />
        </div>
        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={setAllPresent} data-testid="attendance-all-present">
          <CheckCheck /> Mark all present
        </Button>
      </PhoneCard>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <ul className="divide-y divide-line">
          {roster.map((s) => {
            const current = statusOf(s.id);
            return (
              <li key={s.id} className="flex items-center gap-2 px-3 py-2">
                <span className="w-7 shrink-0 text-center text-xs font-semibold text-muted-foreground">{s.rollNo}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.name}</span>
                <div className="flex gap-1" role="radiogroup" aria-label={`Status for ${s.name}`}>
                  {OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={current === o.value}
                      aria-label={o.value}
                      onClick={() => setEdits((e) => ({ ...e, [s.id]: o.value }))}
                      className={cn(
                        'flex size-11 items-center justify-center rounded-lg border text-xs font-semibold transition-colors',
                        current === o.value ? o.active : 'border-line bg-card text-muted-foreground hover:bg-muted',
                      )}
                    >
                      {o.short}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sticky bottom-24 z-10">
        <Button className="h-12 w-full shadow-lg" onClick={save} loading={markDay.isPending} data-testid="attendance-save">
          {alreadyMarked ? 'Update attendance' : 'Save attendance'} · {roster.length} students
        </Button>
      </div>
    </>
  );
}
