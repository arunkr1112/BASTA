import { CheckCheck, Save } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStaff, useStaffAttendance, useStaffMutations } from '@/features/staff/hooks';
import type { StaffAttendance } from '@/features/staff/types';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const STATUSES: StaffAttendance['status'][] = ['Present', 'Absent', 'Late', 'Leave', 'Half day'];
type Entry = { status: StaffAttendance['status']; inTime: string };
const DEFAULT_IN_TIME = '08:30';

function resolveEntry(edits: Record<string, Entry>, saved: Map<string, StaffAttendance>, staffId: string): Entry {
  const edit = edits[staffId];
  if (edit) return edit;
  const rec = saved.get(staffId);
  return rec ? { status: rec.status, inTime: rec.inTime ?? '' } : { status: 'Present', inTime: DEFAULT_IN_TIME };
}

export function StaffAttendancePage() {
  const perms = usePermissions();
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const [edits, setEdits] = useState<Record<string, Entry>>({});
  const staff = useStaff();
  const attendance = useStaffAttendance(date);
  const { markAttendance } = useStaffMutations();

  const rows = useMemo(() => (staff.data ?? []).filter((s) => s.status !== 'Resigned'), [staff.data]);
  const saved = useMemo(() => new Map((attendance.data ?? []).map((a) => [a.staffId, a])), [attendance.data]);

  const entryFor = (staffId: string): Entry => resolveEntry(edits, saved, staffId);

  const setEntry = (staffId: string, patch: Partial<Entry>) => setEdits((e) => ({ ...e, [staffId]: { ...resolveEntry(e, saved, staffId), ...patch } }));

  const changeDate = (next: string) => {
    setDate(next);
    setEdits({});
  };

  const markAllPresent = () => {
    const next: Record<string, Entry> = {};
    for (const s of rows) next[s.id] = { status: 'Present', inTime: saved.get(s.id)?.inTime ?? DEFAULT_IN_TIME };
    setEdits(next);
  };

  const counts = useMemo(() => {
    const c = { Present: 0, Absent: 0, Late: 0, Leave: 0, 'Half day': 0 } as Record<StaffAttendance['status'], number>;
    for (const s of rows) c[resolveEntry(edits, saved, s.id).status] += 1;
    return c;
  }, [rows, edits, saved]);

  const save = async () => {
    await markAttendance.mutateAsync({
      date,
      entries: rows.map((s) => {
        const e = entryFor(s.id);
        return { staffId: s.id, status: e.status, inTime: e.status === 'Absent' || e.status === 'Leave' ? undefined : e.inTime || undefined };
      }),
    });
    setEdits({});
  };

  const canMark = perms.has('staff:edit');
  const dirty = Object.keys(edits).length > 0;

  if (staff.isError) return <ErrorState onRetry={() => staff.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Staff Attendance"
        description={`Daily register for ${formatDate(date)}. ${saved.size ? `${saved.size} records saved.` : 'Not yet marked.'}`}
        actions={
          <>
            <div className="flex items-center gap-2">
              <Label htmlFor="att-date" className="sr-only">Date</Label>
              <Input id="att-date" type="date" value={date} onChange={(e) => changeDate(e.target.value)} className="w-[160px]" max={DEMO_TODAY_ISO} />
            </div>
            {canMark ? (
              <>
                <Button variant="outline" onClick={markAllPresent} disabled={!rows.length}>
                  <CheckCheck /> Mark all present
                </Button>
                <Button onClick={save} loading={markAttendance.isPending} disabled={!rows.length || (!dirty && saved.size > 0)} data-testid="attendance-save">
                  <Save /> Save
                </Button>
              </>
            ) : null}
          </>
        }
      />

      <DemoNotice className="mb-4">Biometric sync is simulated. Punches from the device would populate in-time automatically; here they are entered manually and stored as Manual records.</DemoNotice>

      <StatGrid className="mb-6">
        <StatCard label="Present" value={counts.Present + counts['Half day']} hint={counts['Half day'] ? `${counts['Half day']} half day` : undefined} tone="success" />
        <StatCard label="Absent" value={counts.Absent} tone={counts.Absent ? 'danger' : 'default'} />
        <StatCard label="Late" value={counts.Late} tone={counts.Late ? 'warning' : 'default'} />
        <StatCard label="On leave" value={counts.Leave} />
      </StatGrid>

      <Section title="Register" description={canMark ? 'Set a status and in-time for each staff member, then save.' : 'You can view the register but not mark it.'}>
        {staff.isLoading || attendance.isLoading ? (
          <TableSkeleton cols={5} />
        ) : rows.length ? (
          <Table data-testid="staff-attendance-table">
            <TableHeader>
              <TableRow>
                <TableHead>Staff member</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>In-time</TableHead>
                <TableHead>Saved</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => {
                const e = entryFor(s.id);
                const rec = saved.get(s.id);
                const noTime = e.status === 'Absent' || e.status === 'Leave';
                return (
                  <TableRow key={s.id}>
                    <TableCell><PersonCell name={s.name} sub={s.designation} /></TableCell>
                    <TableCell className="text-muted-foreground">{s.department}</TableCell>
                    <TableCell>
                      {canMark ? (
                        <Select value={e.status} onValueChange={(v) => setEntry(s.id, { status: v as StaffAttendance['status'] })}>
                          <SelectTrigger className="h-8 w-[130px]" aria-label={`Status for ${s.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUSES.map((st) => (
                              <SelectItem key={st} value={st}>
                                {st}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <StatusBadge status={rec?.status ?? 'Not marked'} />
                      )}
                    </TableCell>
                    <TableCell>
                      {canMark ? (
                        <Input type="time" value={noTime ? '' : e.inTime} disabled={noTime} onChange={(ev) => setEntry(s.id, { inTime: ev.target.value })} className="h-8 w-[120px]" aria-label={`In-time for ${s.name}`} />
                      ) : (
                        <span className="tabular">{rec?.inTime ?? '—'}</span>
                      )}
                    </TableCell>
                    <TableCell>{rec ? <StatusBadge status={rec.status} /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState compact title="No active staff" />
        )}
      </Section>
    </>
  );
}
