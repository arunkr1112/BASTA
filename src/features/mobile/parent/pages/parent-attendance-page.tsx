import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { PhoneCard } from '@/layouts/mobile-page';
import { useStudentAttendance, useStudentAttendanceSummary } from '@/features/attendance/hooks';
import type { AttendanceStatus } from '@/features/attendance/types';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { emptyLeaveForm, LEAVE_TYPES, leaveFormSchema, type LeaveFormValues } from '@/features/mobile/parent/schemas';
import { useStudentLeaves, useStudentMutations } from '@/features/students/hooks';
import { formatDate, formatDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';

const CHIP: Record<AttendanceStatus, string> = {
  Present: 'bg-teal-soft text-teal-ink',
  Absent: 'bg-red-soft text-destructive',
  Late: 'bg-amber-soft text-amber-ink',
  Leave: 'bg-paper-2 text-ink-2',
  'Half day': 'bg-amber-soft text-amber-ink',
};

export function ParentAttendancePage() {
  const [params, setParams] = useSearchParams();
  // Open the dialog immediately when deep-linked from Home's "Apply leave".
  const [leaveOpen, setLeaveOpen] = useState(() => params.get('leave') === '1');

  // Strip the one-shot deep-link param after mount (router update, not React state).
  useEffect(() => {
    if (params.get('leave') === '1') {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('leave');
          return next;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ParentPage
      title="Attendance"
      actions={
        <Button size="sm" onClick={() => setLeaveOpen(true)} data-testid="apply-leave-open">
          <CalendarPlus /> Apply leave
        </Button>
      }
    >
      {(ctx) => <AttendanceBody childId={ctx.child.id} childName={ctx.child.name} leaveOpen={leaveOpen} setLeaveOpen={setLeaveOpen} />}
    </ParentPage>
  );
}

function AttendanceBody({ childId, childName, leaveOpen, setLeaveOpen }: { childId: string; childName: string; leaveOpen: boolean; setLeaveOpen: (o: boolean) => void }) {
  const summary = useStudentAttendanceSummary(childId);
  const records = useStudentAttendance(childId);
  const leaves = useStudentLeaves({ studentId: childId });
  const { requestLeave } = useStudentMutations();

  const form = useForm<LeaveFormValues>({ resolver: zodResolver(leaveFormSchema), defaultValues: emptyLeaveForm });

  const s = summary.data;
  const last30 = [...(records.data ?? []).slice(0, 30)].reverse();
  const absences = (records.data ?? []).filter((r) => r.status === 'Absent').slice(0, 10);
  const low = !!s && s.percent < 75;

  const submitLeave = async (values: LeaveFormValues) => {
    await requestLeave.mutateAsync({ studentId: childId, ...values, requestedBy: 'Parent' });
    form.reset(emptyLeaveForm);
    setLeaveOpen(false);
  };

  return (
    <>
      <PhoneCard>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs text-muted-foreground">This session</div>
            <div className={cn('font-display text-3xl font-semibold', low ? 'text-destructive' : 'text-teal-ink')}>{s ? `${s.percent}%` : '—'}</div>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            {s ? `${s.present} of ${s.workingDays} working days` : ''}
            {low ? <div className="font-medium text-destructive">Below 75% minimum</div> : null}
          </div>
        </div>
        <Progress value={s?.percent ?? 0} className="mt-3" indicatorClassName={low ? 'bg-destructive' : 'bg-teal'} />
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {[
            ['Present', s?.present],
            ['Absent', s?.absent],
            ['Late', s?.late],
            ['Leave', s?.leave],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-paper-2 py-2">
              <div className="text-lg font-semibold tabular">{value ?? '—'}</div>
              <div className="text-[11px] text-muted-foreground">{label}</div>
            </div>
          ))}
        </div>
      </PhoneCard>

      <PhoneCard title="Last 30 days">
        {last30.length ? (
          <>
            <div className="grid grid-cols-6 gap-1.5" data-testid="attendance-strip">
              {last30.map((r) => (
                <div key={r.id} title={`${formatDate(r.date)} · ${r.status}`} className={cn('flex flex-col items-center rounded-lg py-1.5 text-[10px] leading-tight', CHIP[r.status])}>
                  <span className="text-sm font-semibold">{r.date.slice(8)}</span>
                  <span>{formatDateShort(r.date).slice(3)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              {(Object.keys(CHIP) as AttendanceStatus[]).map((k) => (
                <span key={k} className="flex items-center gap-1">
                  <span className={cn('size-2.5 rounded-sm', CHIP[k])} /> {k}
                </span>
              ))}
            </div>
          </>
        ) : (
          <EmptyState compact title="No attendance recorded yet" />
        )}
      </PhoneCard>

      <PhoneCard title="Absences">
        {absences.length ? (
          <ul className="divide-y divide-line">
            {absences.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <div className="font-medium">{formatDate(r.date)}</div>
                  <div className="text-xs text-muted-foreground">{r.remark ?? (r.parentNotified ? 'SMS sent to you' : 'Marked by class teacher')}</div>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title="No absences" description="Full attendance so far." />
        )}
      </PhoneCard>

      <PhoneCard title="Leave requests" action={<Button variant="outline" size="sm" onClick={() => setLeaveOpen(true)}>New</Button>}>
        {leaves.data?.length ? (
          <ul className="divide-y divide-line">
            {leaves.data.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{l.type}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {formatDateShort(l.from)} – {formatDateShort(l.to)} · {l.reason}
                  </div>
                </div>
                <StatusBadge status={l.status} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState compact title="No leave requests" />
        )}
      </PhoneCard>

      <Sheet open={leaveOpen} onOpenChange={setLeaveOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Apply leave for {childName.split(' ')[0]}</SheetTitle>
            <SheetDescription>The class teacher approves leave requests. You will be notified in the app.</SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submitLeave)} className="flex flex-col gap-4 px-5 pb-6">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LEAVE_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="from"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From</FormLabel>
                      <FormControl>
                        <Input type="date" className="h-11" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="to"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>To</FormLabel>
                      <FormControl>
                        <Input type="date" className="h-11" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reason</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="e.g. Fever, doctor advised rest" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" loading={requestLeave.isPending} data-testid="apply-leave-submit">
                Submit request
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </>
  );
}
