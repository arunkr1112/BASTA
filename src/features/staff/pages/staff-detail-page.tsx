import { Award, CalendarCheck, CalendarDays, Coins, Pencil, Plane, UserRound, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAcademicsLookup, useTeacherTimetable } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { AppraisalDialog } from '@/features/staff/components/appraisal-dialog';
import { LeaveDialog } from '@/features/staff/components/leave-dialog';
import { useAppraisals, usePayrollRuns, useStaffAttendanceHistory, useStaffLeaves, useStaffMember, useStaffMutations } from '@/features/staff/hooks';
import { grossOf } from '@/features/staff/schemas';
import type { Appraisal } from '@/features/staff/types';
import { formatDate, formatINR, initials } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const DAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StaffDetailPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const perms = usePermissions();
  const lookup = useAcademicsLookup();

  const staff = useStaffMember(id);
  const history = useStaffAttendanceHistory(id);
  const leaves = useStaffLeaves({ staffId: id });
  const timetable = useTeacherTimetable(staff.data?.isTeaching ? id : undefined);
  const runs = usePayrollRuns();
  const appraisals = useAppraisals();
  const { remove, decideLeave } = useStaffMutations();

  const [leaveOpen, setLeaveOpen] = useState(false);
  const [resignOpen, setResignOpen] = useState(false);
  const [editingAppraisal, setEditingAppraisal] = useState<Appraisal | null>(null);

  const month = DEMO_TODAY_ISO.slice(0, 7);
  const monthAttendance = useMemo(() => {
    const rows = (history.data ?? []).filter((a) => a.date.startsWith(month));
    const credit = rows.reduce((acc, a) => acc + (a.status === 'Present' || a.status === 'Late' ? 1 : a.status === 'Half day' ? 0.5 : 0), 0);
    return { rows, percent: rows.length ? Math.round((credit / rows.length) * 100) : null };
  }, [history.data, month]);

  const leaveDaysTaken = useMemo(() => (leaves.data ?? []).filter((l) => l.status === 'Approved').reduce((a, l) => a + l.days, 0), [leaves.data]);

  const payrollLines = useMemo(
    () =>
      (runs.data ?? []).flatMap((run) => {
        const line = run.lines.find((l) => l.staffId === id);
        return line ? [{ run, line }] : [];
      }),
    [runs.data, id],
  );
  const lastPay = payrollLines[0];

  const grid = useMemo(() => {
    const slots = timetable.data ?? [];
    const periodNos = lookup.periods.length ? lookup.periods.filter((p) => !p.isBreak).map((p) => p.period) : [...new Set(slots.map((s) => s.period))].sort((a, b) => a - b);
    const byKey = new Map(slots.map((s) => [`${s.day}-${s.period}`, s]));
    return { periodNos, byKey, count: slots.length };
  }, [timetable.data, lookup.periods]);

  const myAppraisals = (appraisals.data ?? []).filter((a) => a.staffId === id);
  const canDecide = perms.has('staff:edit') && (perms.activeRole === 'principal' || perms.activeRole === 'admin');

  if (staff.isLoading) return <PageSkeleton />;
  if (staff.isError || !staff.data) return <ErrorState title="Staff member not found" description="This record may have been removed." onRetry={() => staff.refetch()} />;
  const s = staff.data;
  const tab = params.get('tab') ?? 'profile';

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'Staff', to: '/staff' }, { label: s.name }]}
        title={s.name}
        description={`${s.empCode} · ${s.designation} · ${s.department}`}
        actions={
          <>
            {perms.has('staff:edit') ? (
              <Button variant="outline" asChild>
                <Link to={`/staff/${s.id}/edit`} data-testid="edit-staff">
                  <Pencil /> Edit
                </Link>
              </Button>
            ) : null}
            {perms.has('staff:delete') && s.status !== 'Resigned' ? (
              <Button variant="ghost" onClick={() => setResignOpen(true)} data-testid="mark-resigned">
                Mark resigned
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card p-4">
        <Avatar className="size-14">
          <AvatarFallback className="text-lg">{initials(s.name)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-1 flex-wrap gap-x-6 gap-y-1 text-sm">
          <span><span className="text-muted-foreground">Designation</span> {s.designation}</span>
          <span><span className="text-muted-foreground">Emp code</span> <span className="font-mono text-xs">{s.empCode}</span></span>
          <span><span className="text-muted-foreground">Mobile</span> {s.mobile}</span>
          <span><span className="text-muted-foreground">Joined</span> {formatDate(s.joiningDate)}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={s.status} />
          {s.isTeaching ? <Badge variant="info">Teaching</Badge> : null}
          <Badge variant="secondary">{s.employmentType}</Badge>
        </div>
      </div>

      <StatGrid className="mb-6">
        <StatCard label="Attendance" value={monthAttendance.percent === null ? '—' : `${monthAttendance.percent}%`} hint={monthAttendance.rows.length ? `${monthAttendance.rows.length} days this month` : 'No records this month'} icon={CalendarCheck} tone={monthAttendance.percent !== null && monthAttendance.percent < 80 ? 'warning' : 'default'} />
        <StatCard label="Leave taken" value={leaveDaysTaken} hint="Approved days this session" icon={Plane} />
        <StatCard label="Periods / week" value={s.isTeaching ? grid.count : '—'} hint={s.isTeaching ? (grid.count > 30 ? 'Overloaded' : 'From timetable') : 'Non-teaching'} icon={CalendarDays} tone={grid.count > 30 ? 'warning' : 'default'} />
        <StatCard label="Net pay (last run)" value={lastPay ? formatINR(lastPay.line.net) : '—'} hint={lastPay ? `${lastPay.run.month} · ${lastPay.run.status}` : 'No payroll yet'} icon={Wallet} />
      </StatGrid>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile"><UserRound /> Profile</TabsTrigger>
          <TabsTrigger value="attendance"><CalendarCheck /> Attendance</TabsTrigger>
          <TabsTrigger value="leave"><Plane /> Leave</TabsTrigger>
          {s.isTeaching ? <TabsTrigger value="timetable"><CalendarDays /> Timetable</TabsTrigger> : null}
          <TabsTrigger value="payroll"><Coins /> Payroll</TabsTrigger>
          <TabsTrigger value="appraisal"><Award /> Appraisal</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Employment">
              <KeyValueList items={[
                { label: 'Employee code', value: s.empCode },
                { label: 'Designation', value: s.designation },
                { label: 'Department', value: s.department },
                { label: 'Teaching staff', value: s.isTeaching ? 'Yes' : 'No' },
                { label: 'Employment type', value: s.employmentType },
                { label: 'Joining date', value: formatDate(s.joiningDate) },
                { label: 'Branch', value: s.branchId },
                { label: 'Status', value: <StatusBadge status={s.status} /> },
              ]} />
            </Section>
            <Section title="Personal and contact">
              <KeyValueList items={[
                { label: 'Gender', value: s.gender },
                { label: 'Date of birth', value: formatDate(s.dob) },
                { label: 'Mobile', value: s.mobile },
                { label: 'Email', value: s.email || '—' },
                { label: 'Qualification', value: s.qualification ?? '—' },
                { label: 'Experience', value: s.experienceYears !== undefined ? `${s.experienceYears} years` : '—' },
              ]} />
            </Section>
            <Section title="Salary structure" description="Monthly components. Bank details are masked.">
              <KeyValueList items={[
                { label: 'Basic', value: formatINR(s.salary.basic) },
                { label: 'HRA', value: formatINR(s.salary.hra) },
                { label: 'DA', value: formatINR(s.salary.da) },
                { label: 'Allowances', value: formatINR(s.salary.allowances) },
                { label: 'Gross', value: <span className="font-semibold">{formatINR(grossOf(s.salary))}</span> },
                { label: 'Bank account', value: s.bankMasked ?? '—' },
              ]} />
            </Section>
          </div>
        </TabsContent>

        <TabsContent value="attendance">
          <Section title="Attendance history" description="Most recent first. Biometric punches and manual marks are both shown.">
            {history.data?.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>In</TableHead><TableHead>Out</TableHead><TableHead>Source</TableHead></TableRow></TableHeader>
                <TableBody>
                  {history.data.slice(0, 40).map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>{formatDate(a.date)}</TableCell>
                      <TableCell><StatusBadge status={a.status} /></TableCell>
                      <TableCell className="tabular">{a.inTime ?? '—'}</TableCell>
                      <TableCell className="tabular">{a.outTime ?? '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{a.source}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No attendance recorded yet" />
            )}
          </Section>
        </TabsContent>

        <TabsContent value="leave">
          <Section
            title="Leave requests"
            description={`${leaveDaysTaken} approved days taken this session.`}
            actions={
              perms.has('staff:edit') || perms.has('staff:view') ? (
                <Button size="sm" onClick={() => setLeaveOpen(true)} data-testid="apply-leave">
                  <Plane /> Apply leave
                </Button>
              ) : null
            }
          >
            {leaves.data?.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>From</TableHead><TableHead>To</TableHead><TableHead>Days</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead>{canDecide ? <TableHead /> : null}</TableRow></TableHeader>
                <TableBody>
                  {leaves.data.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.type}</TableCell>
                      <TableCell>{formatDate(l.from)}</TableCell>
                      <TableCell>{formatDate(l.to)}</TableCell>
                      <TableCell className="tabular">{l.days}</TableCell>
                      <TableCell className="max-w-[260px] truncate text-muted-foreground">{l.reason}</TableCell>
                      <TableCell><StatusBadge status={l.status} /></TableCell>
                      {canDecide ? (
                        <TableCell className="text-right">
                          {l.status === 'Pending' ? (
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="outline" loading={decideLeave.isPending} onClick={() => decideLeave.mutate({ id: l.id, status: 'Approved' })}>Approve</Button>
                              <Button size="sm" variant="ghost" loading={decideLeave.isPending} onClick={() => decideLeave.mutate({ id: l.id, status: 'Rejected' })}>Reject</Button>
                            </div>
                          ) : null}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No leave requests" />
            )}
          </Section>
        </TabsContent>

        {s.isTeaching ? (
          <TabsContent value="timetable">
            <Section title="Weekly timetable" description={`${grid.count} periods per week.`}>
              {grid.count ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Day</TableHead>
                      {grid.periodNos.map((p) => <TableHead key={p} className="text-center">P{p}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[1, 2, 3, 4, 5, 6].map((day) => (
                      <TableRow key={day}>
                        <TableCell className="font-medium">{DAY_NAMES[day]}</TableCell>
                        {grid.periodNos.map((p) => {
                          const slot = grid.byKey.get(`${day}-${p}`);
                          return (
                            <TableCell key={p} className="text-center">
                              {slot ? (
                                <div className="inline-flex flex-col rounded-md bg-teal-soft px-2 py-1 text-xs text-teal-ink">
                                  <span className="font-medium">{lookup.sectionLabel(slot.sectionId)}</span>
                                  <span>{lookup.subjectName(slot.subjectId)}</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">·</span>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState compact title="No periods allotted" description="Allot subjects in Academics → Timetable." />
              )}
            </Section>
          </TabsContent>
        ) : null}

        <TabsContent value="payroll">
          <Section title="Payroll history" description="Lines for this staff member across payroll runs.">
            {payrollLines.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Month</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">PF</TableHead><TableHead className="text-right">ESI</TableHead><TableHead className="text-right">TDS</TableHead><TableHead className="text-right">LOP</TableHead><TableHead className="text-right">Net</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payrollLines.map(({ run, line }) => (
                    <TableRow key={run.id}>
                      <TableCell className="font-medium">{run.month}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(line.gross)}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(line.pf)}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(line.esi)}</TableCell>
                      <TableCell className="text-right tabular">{formatINR(line.tds)}</TableCell>
                      <TableCell className="text-right tabular">{line.lopDays ? `${formatINR(line.lopAmount)} (${line.lopDays}d)` : '—'}</TableCell>
                      <TableCell className="text-right font-semibold tabular">{formatINR(line.net)}</TableCell>
                      <TableCell><StatusBadge status={run.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No payroll lines" description="This staff member has not been included in a payroll run yet." />
            )}
          </Section>
        </TabsContent>

        <TabsContent value="appraisal">
          <Section title="Appraisal and training">
            {myAppraisals.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Cycle</TableHead><TableHead>Self review</TableHead><TableHead>Manager review</TableHead><TableHead>Rating</TableHead><TableHead>Increment</TableHead><TableHead>Trainings</TableHead>{perms.has('staff:edit') ? <TableHead /> : null}</TableRow></TableHeader>
                <TableBody>
                  {myAppraisals.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.cycle}</TableCell>
                      <TableCell><StatusBadge status={a.selfReviewDone ? 'Done' : 'Pending'} /></TableCell>
                      <TableCell><StatusBadge status={a.managerReviewDone ? 'Done' : 'Pending'} /></TableCell>
                      <TableCell className="tabular">{a.rating !== undefined ? `${a.rating} / 5` : '—'}</TableCell>
                      <TableCell className="tabular">{a.incrementPct !== undefined ? `${a.incrementPct}%` : '—'}</TableCell>
                      <TableCell>{a.trainings.length}</TableCell>
                      {perms.has('staff:edit') ? (
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" onClick={() => setEditingAppraisal(a)}>Edit</Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState compact title="No appraisal on file" />
            )}
          </Section>
        </TabsContent>
      </Tabs>

      <LeaveDialog staffId={s.id} staffName={s.name} open={leaveOpen} onOpenChange={setLeaveOpen} />
      <AppraisalDialog appraisal={editingAppraisal} staffName={s.name} onClose={() => setEditingAppraisal(null)} />
      <ConfirmDialog
        open={resignOpen}
        onOpenChange={setResignOpen}
        title={`Mark ${s.name} as resigned?`}
        description="The staff member is removed from attendance, timetable suggestions and future payroll runs. The record is kept for audit and experience letters."
        confirmLabel="Mark resigned"
        destructive
        loading={remove.isPending}
        onConfirm={async () => {
          await remove.mutateAsync(s.id);
          navigate('/staff');
        }}
      />
    </>
  );
}
