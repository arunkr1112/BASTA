import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useStaffLeaves, useStaffMutations } from '@/features/staff/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';

import { useTeacherContext } from '../lib';
import { emptyStaffLeaveForm, STAFF_LEAVE_TYPES, staffLeaveFormSchema, type StaffLeaveFormValues } from '../schemas';

function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1);
}

export function TeacherLeavePage() {
  const { staffId } = useTeacherContext();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => params.get('apply') === '1');

  // Strip the one-shot deep-link param after mount (router update, not React state).
  useEffect(() => {
    if (params.get('apply') === '1') {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('apply');
          return next;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leaves = useStaffLeaves({ staffId });
  const { requestLeave } = useStaffMutations();
  const form = useForm<StaffLeaveFormValues>({ resolver: zodResolver(staffLeaveFormSchema), defaultValues: emptyStaffLeaveForm });

  const submit = async (values: StaffLeaveFormValues) => {
    if (!staffId) return;
    await requestLeave.mutateAsync({ staffId, ...values, days: daysBetween(values.from, values.to) });
    form.reset(emptyStaffLeaveForm);
    setOpen(false);
  };

  return (
    <MobilePage
      title="Leave"
      back
      actions={
        <Button size="sm" onClick={() => setOpen(true)} data-testid="teacher-apply-leave-open">
          <CalendarPlus /> Apply
        </Button>
      }
    >
      {leaves.isLoading ? (
        <CardSkeleton />
      ) : leaves.isError ? (
        <ErrorState onRetry={() => leaves.refetch()} />
      ) : (
        <PhoneCard title="My leave requests">
          {leaves.data?.length ? (
            <ul className="divide-y divide-line">
              {leaves.data.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium">{l.type}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {formatDateShort(l.from)} – {formatDateShort(l.to)} · {l.days} day{l.days > 1 ? 's' : ''} · {l.reason}
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="No leave requests yet" />
          )}
        </PhoneCard>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Apply for leave</SheetTitle>
            <SheetDescription>The Principal approves staff leave requests.</SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4 px-5 pb-6">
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
                        {STAFF_LEAVE_TYPES.map((t) => (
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
                      <Textarea rows={3} placeholder="e.g. Family function" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" loading={requestLeave.isPending} data-testid="teacher-apply-leave-submit">
                Submit request
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </MobilePage>
  );
}
