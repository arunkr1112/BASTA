import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Ban, CheckCheck, Lock, LogOut, Save, Undo2, UserX } from 'lucide-react';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { AttendanceNavActions } from '@/features/attendance/components/attendance-nav';
import { ClassCancellationDialog } from '@/features/attendance/components/class-cancellation-dialog';
import { StatusSegmented } from '@/features/attendance/components/status-segmented';
import { useAttendanceDay, useAttendanceMutations, useAttendanceRules, useClassCancellations } from '@/features/attendance/hooks';
import { ATTENDANCE_STATUSES, type AttendanceStatus } from '@/features/attendance/types';
import { daysBetween, isSunday, isValidISODate, normalizeDateParam, REMARK_STATUSES } from '@/features/attendance/utils';
import { SectionPicker } from '@/features/shared/components/class-section-select';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { formatDate, formatDateTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface Entry {
  status?: AttendanceStatus;
  remark: string;
}

type Draft = Record<string, Entry>;

function sameDraft(a: Draft, b: Draft, ids: string[]) {
  return ids.every((id) => a[id]?.status === b[id]?.status && (a[id]?.remark ?? '') === (b[id]?.remark ?? ''));
}

export function MarkAttendancePage() {
  const [params, setParams] = useSearchParams();
  const sectionId = params.get('section') ?? undefined;
  const date = normalizeDateParam(params.get('date'));

  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const rules = useAttendanceRules();
  const students = useStudents(sectionId ? { sectionId } : undefined);
  const day = useAttendanceDay(sectionId, date);
  const cancellations = useClassCancellations(sectionId ? { sectionId, date } : undefined);
  const cancelled = cancellations.data?.[0];
  const { markDay, cancelSession, removeCancellation } = useAttendanceMutations();
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const roster = useMemo(() => (sectionId ? [...(students.data ?? [])].sort((a, b) => a.rollNo - b.rollNo) : []), [students.data, sectionId]);
  const rosterIds = useMemo(() => roster.map((s) => s.id), [roster]);

  // Baseline comes from the server; the draft is keyed so it resets whenever the section, date or fetched data changes.
  const draftKey = `${sectionId ?? ''}|${date}|${day.dataUpdatedAt}`;
  const baseline = useMemo<Draft>(() => {
    const map: Draft = {};
    for (const r of day.data ?? []) map[r.studentId] = { status: r.status, remark: r.remark ?? '' };
    return map;
  }, [day.data]);
  const [local, setLocal] = useState<{ key: string; draft: Draft }>({ key: '', draft: {} });
  const draft = local.key === draftKey ? local.draft : baseline;
  const dirty = local.key === draftKey && !sameDraft(local.draft, baseline, rosterIds);

  const update = useCallback(
    (studentId: string, patch: Partial<Entry>) =>
      setLocal({ key: draftKey, draft: { ...draft, [studentId]: { status: draft[studentId]?.status, remark: draft[studentId]?.remark ?? '', ...patch } } }),
    [draft, draftKey],
  );

  const markAll = (status: AttendanceStatus) => {
    const next: Draft = { ...draft };
    for (const id of rosterIds) next[id] = { status, remark: '' };
    setLocal({ key: draftKey, draft: next });
  };
  const markAllPresent = () => markAll('Present');
  const markAllAbsent = () => markAll('Absent');
  const markAllLeave = () => markAll('Leave');

  const handleCancelSession = async (reason: string) => {
    if (!sectionId) return;
    await cancelSession.mutateAsync({ sectionId, date, reason });
  };

  const handleUndoCancellation = () => {
    if (!sectionId) return;
    removeCancellation.mutate({ sectionId, date });
  };

  const counts = useMemo(() => {
    const c: Record<AttendanceStatus | 'Unmarked', number> = { Present: 0, Absent: 0, Late: 0, Leave: 0, 'Half day': 0, Unmarked: 0 };
    for (const id of rosterIds) {
      const s = draft[id]?.status;
      if (s) c[s]++;
      else c.Unmarked++;
    }
    return c;
  }, [draft, rosterIds]);

  // Navigation guard for section/date changes while the draft is dirty.
  const [pending, setPending] = useState<{ section?: string; date?: string } | null>(null);
  const applyParams = (next: { section?: string; date?: string }) => {
    const p = new URLSearchParams();
    const s = 'section' in next ? next.section : sectionId;
    const d = 'date' in next ? next.date : date;
    if (s) p.set('section', s);
    if (d) p.set('date', d);
    setParams(p, { replace: true });
  };
  const requestChange = (next: { section?: string; date?: string }) => {
    if (dirty) setPending(next);
    else applyParams(next);
  };

  const lockAfterDays = rules.data?.lockAfterDays ?? 0;
  const age = daysBetween(date, DEMO_TODAY_ISO);
  const future = age < 0;
  const locked = lockAfterDays > 0 && age > lockAfterDays;
  const sunday = isSunday(date);
  const blocked = future || locked;
  const complete = rosterIds.length > 0 && counts.Unmarked === 0;
  const canSave = !blocked && dirty && complete && !markDay.isPending;

  const save = async () => {
    if (!sectionId || !canSave) return;
    const entries = rosterIds.flatMap((id) => {
      const e = draft[id];
      if (!e?.status) return [];
      const remark = REMARK_STATUSES.has(e.status) && e.remark.trim() ? e.remark.trim() : undefined;
      return [{ studentId: id, status: e.status, remark }];
    });
    await markDay.mutateAsync({ sectionId, date, entries });
    await day.refetch();
  };

  const markedInfo = useMemo(() => {
    const first = day.data?.[0];
    if (!first) return null;
    const latest = day.data!.reduce((acc, r) => (r.updatedAt > acc.updatedAt ? r : acc), first);
    return { by: staff.name(latest.markedBy), at: latest.updatedAt };
  }, [day.data, staff]);

  const columns = useMemo<ColumnDef<Student>[]>(
    () => [
      { accessorKey: 'rollNo', header: 'Roll', cell: ({ getValue }) => <span className="font-mono text-xs tabular">{getValue<number>()}</span>, size: 70 },
      {
        accessorKey: 'name',
        header: 'Student',
        cell: ({ row }) => <PersonCell name={row.original.name} sub={row.original.admissionNo} />,
      },
      {
        id: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => (
          <StatusSegmented
            label={row.original.name}
            value={draft[row.original.id]?.status}
            disabled={blocked}
            onChange={(status) => update(row.original.id, { status, remark: REMARK_STATUSES.has(status) ? (draft[row.original.id]?.remark ?? '') : '' })}
          />
        ),
        size: 320,
      },
      {
        id: 'remark',
        header: 'Remark',
        enableSorting: false,
        cell: ({ row }) => {
          const entry = draft[row.original.id];
          if (!entry?.status || !REMARK_STATUSES.has(entry.status)) return <span className="text-muted-foreground">—</span>;
          return (
            <Input
              value={entry.remark}
              onChange={(e) => update(row.original.id, { remark: e.target.value })}
              placeholder={entry.status === 'Leave' ? 'Reason for leave' : 'Reason, if known'}
              aria-label={`Remark for ${row.original.name}`}
              disabled={blocked}
              className="h-8 min-w-40"
              maxLength={120}
            />
          );
        },
      },
    ],
    [draft, update, blocked],
  );

  const sectionLabel = sectionId ? lookup.sectionLabel(sectionId) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Mark attendance"
        description={sectionLabel ? `Class ${sectionLabel} · ${formatDate(date)}` : 'Pick a class and section to load the roster.'}
        breadcrumbs={[{ label: 'Attendance', to: '/attendance' }, { label: 'Mark' }]}
        actions={<AttendanceNavActions current="mark" />}
      />

      <Section className="mb-6" contentClassName="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label>Class &amp; section</Label>
            <SectionPicker sectionId={sectionId} onChange={(s) => requestChange({ section: s })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="mark-date">Date</Label>
            <Input
              id="mark-date"
              type="date"
              value={date}
              onChange={(e) => {
                if (isValidISODate(e.target.value)) requestChange({ date: e.target.value });
              }}
              className="w-44"
              data-testid="mark-date"
            />
          </div>
          {markedInfo ? (
            <p className="text-xs text-muted-foreground sm:ml-auto">
              Last marked by <span className="font-medium text-foreground">{markedInfo.by}</span> · {formatDateTime(markedInfo.at)}
            </p>
          ) : null}
        </div>

        {future ? (
          <Banner icon={AlertTriangle} tone="warning" testId="banner-future">
            {formatDate(date)} is in the future. Attendance can only be recorded for today or earlier, so saving is disabled.
          </Banner>
        ) : locked ? (
          <Banner icon={Lock} tone="warning" testId="banner-locked">
            This day is {age} days old and attendance locks after {lockAfterDays} days. Saving is disabled; an administrator can adjust the lock window under
            Attendance rules.
          </Banner>
        ) : sunday ? (
          <Banner icon={AlertTriangle} tone="muted" testId="banner-sunday">
            {formatDate(date)} is a Sunday. You can still record attendance for a special working day.
          </Banner>
        ) : null}
      </Section>

      {!sectionId ? (
        <EmptyState title="Select a section" description="Choose a class and section above to load its roster." />
      ) : students.isError || day.isError ? (
        <ErrorState
          onRetry={() => {
            void students.refetch();
            void day.refetch();
          }}
        />
      ) : (
        <Section
          title={`Roster · Class ${sectionLabel}`}
          description={
            cancelled
              ? `${formatDate(date)} · this session is cancelled.`
              : `${roster.length} active students. Use the arrow keys inside a row to change status.`
          }
          actions={
            cancelled ? (
              <Button variant="outline" size="sm" onClick={handleUndoCancellation} loading={removeCancellation.isPending} data-testid="undo-cancellation">
                <Undo2 /> Undo cancellation
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={markAllPresent} disabled={blocked || roster.length === 0} data-testid="mark-all-present">
                  <CheckCheck /> Mark all present
                </Button>
                <Button variant="outline" size="sm" onClick={markAllAbsent} disabled={blocked || roster.length === 0} data-testid="mark-all-absent">
                  <UserX /> Mark all absent
                </Button>
                <Button variant="outline" size="sm" onClick={markAllLeave} disabled={blocked || roster.length === 0} data-testid="mark-all-leave">
                  <LogOut /> Mark all leave
                </Button>
                <Button variant="outline" size="sm" onClick={() => setCancelDialogOpen(true)} disabled={blocked} data-testid="class-cancelled">
                  <Ban /> Class cancelled
                </Button>
              </>
            )
          }
          contentClassName="flex flex-col gap-4"
        >
          {cancelled ? (
            <div
              role="status"
              data-testid="banner-cancelled"
              className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-amber-ink/30 bg-amber-soft px-6 py-10 text-center"
            >
              <Ban className="size-8 text-amber-ink" aria-hidden />
              <p className="text-base font-semibold text-amber-ink">Class cancelled — {cancelled.reason}</p>
              <p className="text-sm text-muted-foreground">No attendance is required for this session.</p>
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={roster}
                loading={students.isLoading || day.isLoading}
                searchPlaceholder="Find a student"
                getRowId={(s) => s.id}
                paginate={false}
                emptyTitle="No students in this section"
                emptyDescription="Active students assigned to this section will appear here."
                testId="attendance-roster"
                toolbar={
                  <div className="flex flex-wrap items-center gap-1.5" aria-live="polite" data-testid="status-counts">
                    {ATTENDANCE_STATUSES.map((s) => (
                      <Badge key={s} variant={counts[s] ? badgeVariant(s) : 'outline'}>
                        {s} {counts[s]}
                      </Badge>
                    ))}
                    {counts.Unmarked ? <Badge variant="warning">Unmarked {counts.Unmarked}</Badge> : null}
                  </div>
                }
              />

              <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {blocked
                    ? 'Saving is disabled for this date.'
                    : !complete && roster.length
                      ? `${counts.Unmarked} student${counts.Unmarked === 1 ? '' : 's'} still unmarked. Every student needs a status before saving.`
                      : dirty
                        ? 'You have unsaved changes.'
                        : 'No changes to save.'}
                </p>
                <Button onClick={save} disabled={!canSave} loading={markDay.isPending} data-testid="attendance-save">
                  <Save /> Save attendance
                </Button>
              </div>
            </>
          )}
        </Section>
      )}

      {sectionId ? (
        <ClassCancellationDialog
          open={cancelDialogOpen}
          onOpenChange={setCancelDialogOpen}
          sectionLabel={sectionLabel ?? ''}
          date={date}
          loading={cancelSession.isPending}
          onConfirm={handleCancelSession}
        />
      ) : null}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Discard unsaved changes?"
        description="You have unsaved attendance marks for this section. Switching will throw them away."
        confirmLabel="Discard and switch"
        destructive
        onConfirm={() => {
          if (pending) applyParams(pending);
          setPending(null);
        }}
      />
    </>
  );
}

function badgeVariant(status: AttendanceStatus): 'success' | 'destructive' | 'warning' | 'info' | 'secondary' {
  switch (status) {
    case 'Present':
      return 'success';
    case 'Absent':
      return 'destructive';
    case 'Late':
      return 'warning';
    case 'Leave':
      return 'info';
    default:
      return 'secondary';
  }
}

function Banner({ icon: Icon, tone, children, testId }: { icon: typeof AlertTriangle; tone: 'warning' | 'muted'; children: ReactNode; testId?: string }) {
  return (
    <div
      role="status"
      data-testid={testId}
      className={
        tone === 'warning'
          ? 'flex items-start gap-2 rounded-lg border border-amber-ink/20 bg-amber-soft px-3 py-2 text-sm text-amber-ink'
          : 'flex items-start gap-2 rounded-lg border border-line bg-paper-2 px-3 py-2 text-sm text-muted-foreground'
      }
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </div>
  );
}
