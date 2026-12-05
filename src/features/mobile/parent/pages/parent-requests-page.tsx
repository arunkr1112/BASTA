import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquarePlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import { COMPLAINT_CATEGORIES } from '@/features/communication/types';
import { useComplaints, useCommunicationMutations } from '@/features/communication/hooks';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { emptyRequestForm, requestFormSchema, type RequestFormValues } from '@/features/mobile/parent/schemas';
import { PhoneCard } from '@/layouts/mobile-page';
import { formatDate } from '@/lib/format';

export function ParentRequestsPage() {
  return (
    <ParentPage title="Requests" back hideSwitcher>
      {(ctx) => <RequestsBody studentId={ctx.child.id} parentName={ctx.guardian?.name ?? 'Parent'} />}
    </ParentPage>
  );
}

function RequestsBody({ studentId, parentName }: { studentId: string; parentName: string }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => params.get('new') === '1');

  // Strip the one-shot deep-link param after mount (router update, not React state).
  useEffect(() => {
    if (params.get('new') === '1') {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('new');
          return next;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const complaints = useComplaints();
  const { createComplaint } = useCommunicationMutations();
  const form = useForm<RequestFormValues>({ resolver: zodResolver(requestFormSchema), defaultValues: emptyRequestForm });

  const mine = useMemo(() => [...(complaints.data ?? [])].filter((c) => c.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)), [complaints.data, studentId]);

  const submit = async (v: RequestFormValues) => {
    await createComplaint.mutateAsync({ parentName, studentId, ...v });
    form.reset(emptyRequestForm);
    setOpen(false);
  };

  return (
    <>
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)} data-testid="request-new-open">
          <MessageSquarePlus /> New request
        </Button>
      </div>

      {complaints.isLoading ? (
        <CardSkeleton />
      ) : complaints.isError ? (
        <ErrorState onRetry={() => complaints.refetch()} />
      ) : mine.length === 0 ? (
        <EmptyState icon={MessageSquarePlus} title="No requests yet" description="Raise a request and the front office will follow up." />
      ) : (
        <PhoneCard title="Your requests">
          <ul className="divide-y divide-line">
            {mine.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 py-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{c.subject}</span>
                  <StatusBadge status={c.status} />
                </div>
                <div className="text-xs text-muted-foreground">
                  {c.ticketNo} · {c.category} · {formatDate(c.date)}
                </div>
                {c.resolution ? <div className="text-xs text-teal-ink">Resolution: {c.resolution}</div> : null}
              </li>
            ))}
          </ul>
        </PhoneCard>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Raise a request</SheetTitle>
            <SheetDescription>The front office will respond within a few working days.</SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4 px-5 pb-6">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COMPLAINT_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <FormControl>
                      <Input className="h-11" placeholder="e.g. Bus late every morning" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Details</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="Tell us more" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" loading={createComplaint.isPending} data-testid="request-submit">
                Submit request
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </>
  );
}
