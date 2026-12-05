import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { DemoNotice } from '@/components/section';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAcademicsMutations, useOnlineClasses } from '@/features/academics/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort, formatTime } from '@/lib/format';

import { TODAY, useTeacherContext } from '../lib';
import { emptyOnlineClassForm, ONLINE_PLATFORMS, onlineClassFormSchema, type OnlineClassFormValues } from '../schemas';

export function TeacherOnlinePage() {
  const { staffId, lookup, mySections, myMappings } = useTeacherContext();
  const online = useOnlineClasses();
  const { createOnlineClass } = useAcademicsMutations();
  const [open, setOpen] = useState(false);

  const mine = useMemo(
    () => [...(online.data ?? [])].filter((c) => c.teacherId === staffId).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)),
    [online.data, staffId],
  );
  const upcoming = mine.filter((c) => c.date >= TODAY && c.status !== 'Cancelled');
  const past = mine.filter((c) => c.date < TODAY || c.status === 'Cancelled');

  const defaultSection = mySections[0]?.id ?? '';
  const form = useForm<OnlineClassFormValues>({
    resolver: zodResolver(onlineClassFormSchema),
    defaultValues: emptyOnlineClassForm(defaultSection, myMappings.find((m) => m.sectionId === defaultSection)?.subjectId ?? ''),
  });
  const sectionId = form.watch('sectionId');
  const subjects = myMappings.filter((m) => m.sectionId === sectionId);

  const submit = async (v: OnlineClassFormValues) => {
    if (!staffId) return;
    await createOnlineClass.mutateAsync({ ...v, teacherId: staffId, status: 'Scheduled' });
    form.reset(emptyOnlineClassForm(v.sectionId, v.subjectId));
    setOpen(false);
  };

  return (
    <MobilePage
      title="Online classes"
      back
      actions={
        <Button size="sm" onClick={() => setOpen(true)} data-testid="online-schedule-open">
          <Plus /> Schedule
        </Button>
      }
    >
      {online.isLoading ? (
        <CardSkeleton />
      ) : online.isError ? (
        <ErrorState onRetry={() => online.refetch()} />
      ) : (
        <>
          <PhoneCard title="Upcoming">
            {upcoming.length === 0 ? (
              <EmptyState compact icon={Video} title="Nothing scheduled" />
            ) : (
              <ul className="divide-y divide-line">
                {upcoming.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium">
                        {lookup.subjectName(c.subjectId)} · {lookup.sectionLabel(c.sectionId)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateShort(c.date)} · {formatTime(`${c.date}T${c.time}`)} · {c.platform}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" asChild>
                      <a href={c.link || '#'} target="_blank" rel="noreferrer">
                        Join
                      </a>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </PhoneCard>
          {past.length ? (
            <PhoneCard title="Past">
              <ul className="divide-y divide-line">
                {past.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium">
                        {lookup.subjectName(c.subjectId)} · {lookup.sectionLabel(c.sectionId)}
                      </div>
                      <div className="text-xs text-muted-foreground">{formatDateShort(c.date)}</div>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            </PhoneCard>
          ) : null}
        </>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Schedule an online class</SheetTitle>
            <SheetDescription>Students and parents see the join link once scheduled.</SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-4 px-5 pb-6">
              <FormField
                control={form.control}
                name="sectionId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Section</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        form.setValue('subjectId', myMappings.find((m) => m.sectionId === v)?.subjectId ?? '');
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue placeholder="Select section" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mySections.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            Class {lookup.sectionLabel(s.id)}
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
                name="subjectId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange} disabled={subjects.length === 0}>
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subjects.map((m) => (
                          <SelectItem key={m.id} value={m.subjectId}>
                            {lookup.subjectName(m.subjectId)}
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
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" className="h-11" min={TODAY} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Time</FormLabel>
                      <FormControl>
                        <Input type="time" className="h-11" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="platform"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Platform</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="h-11 w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ONLINE_PLATFORMS.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p}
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
                name="link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meeting link</FormLabel>
                    <FormControl>
                      <Input placeholder="https://meet.google.com/..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DemoNotice>The meeting link is stored as-is; no real video call is created.</DemoNotice>
              <Button type="submit" size="lg" loading={createOnlineClass.isPending} data-testid="online-schedule-submit">
                Schedule class
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </MobilePage>
  );
}
