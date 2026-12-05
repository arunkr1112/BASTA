import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsMutations, useHomework } from '@/features/academics/hooks';
import type { Homework, HomeworkSubmission } from '@/features/academics/types';
import { useStudents, useStudentsLookup } from '@/features/students/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';
import { cn } from '@/lib/utils';

import { TODAY, useTeacherContext } from '../lib';
import { emptyHomeworkForm, homeworkFormSchema, type HomeworkFormValues } from '../schemas';

const SUBMISSION_STATUSES: HomeworkSubmission['status'][] = ['Pending', 'Submitted', 'Late', 'Checked'];

export function TeacherHomeworkPage() {
  const { staffId } = useTeacherContext();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'assign' ? 'assign' : 'mine';

  return (
    <MobilePage title="Homework">
      <Tabs
        value={tab}
        onValueChange={(v) => {
          const p = new URLSearchParams(params);
          if (v === 'assign') p.set('tab', 'assign');
          else p.delete('tab');
          setParams(p, { replace: true });
        }}
      >
        <TabsList className="w-full">
          <TabsTrigger value="mine" className="h-9">
            Assigned by me
          </TabsTrigger>
          <TabsTrigger value="assign" className="h-9">
            Assign
          </TabsTrigger>
        </TabsList>
        <TabsContent value="mine">
          <AssignedList staffId={staffId} />
        </TabsContent>
        <TabsContent value="assign">
          <AssignForm onDone={() => setParams({}, { replace: true })} />
        </TabsContent>
      </Tabs>
    </MobilePage>
  );
}

function AssignedList({ staffId }: { staffId?: string }) {
  const { lookup } = useTeacherContext();
  const homework = useHomework(staffId ? { teacherId: staffId } : undefined);
  const [openId, setOpenId] = useState<string | null>(null);

  if (homework.isLoading) return <CardSkeleton />;
  if (homework.isError) return <ErrorState onRetry={() => homework.refetch()} />;

  const list = [...(homework.data ?? [])].sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const open = list.find((h) => h.id === openId) ?? null;

  if (list.length === 0) {
    return <EmptyState icon={BookOpen} title="Nothing assigned yet" description="Use the Assign tab to give your class homework." />;
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {list.map((h) => {
          const total = h.submissions.length;
          const done = h.submissions.filter((s) => s.status !== 'Pending').length;
          const checked = h.submissions.filter((s) => s.status === 'Checked').length;
          const overdue = h.dueDate < TODAY && done < total;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => setOpenId(h.id)}
              className="rounded-2xl border border-line bg-card p-4 text-left transition-colors hover:bg-muted"
              data-testid={`homework-${h.id}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">{h.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {lookup.subjectName(h.subjectId)} · Class {lookup.sectionLabel(h.sectionId)}
                  </div>
                </div>
                <StatusBadge status={overdue ? 'Overdue' : checked === total ? 'Checked' : `Due ${formatDateShort(h.dueDate)}`} />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Progress value={total ? (done / total) * 100 : 0} className="h-1.5" />
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {done}/{total} submitted · {checked} checked
                </span>
              </div>
            </button>
          );
        })}
      </div>
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto px-4 pb-6">
          {open ? <SubmissionsSheet homework={open} /> : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function SubmissionsSheet({ homework }: { homework: Homework }) {
  const { lookup } = useTeacherContext();
  const students = useStudentsLookup();
  const { setSubmission } = useAcademicsMutations();

  const rows = [...homework.submissions].sort((a, b) => (students.get(a.studentId)?.rollNo ?? 0) - (students.get(b.studentId)?.rollNo ?? 0));

  return (
    <>
      <SheetHeader className="px-0">
        <SheetTitle>{homework.title}</SheetTitle>
        <SheetDescription>
          {lookup.subjectName(homework.subjectId)} · Class {lookup.sectionLabel(homework.sectionId)} · due {formatDateShort(homework.dueDate)}
        </SheetDescription>
      </SheetHeader>
      {homework.description ? <p className="text-sm text-muted-foreground">{homework.description}</p> : null}
      <ul className="divide-y divide-line">
        {rows.map((s) => (
          <li key={s.studentId} className="flex flex-col gap-2 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium">
                {students.get(s.studentId)?.rollNo ?? '—'}. {students.name(s.studentId)}
              </span>
              {s.submittedOn ? <span className="text-xs text-muted-foreground">{formatDateShort(s.submittedOn)}</span> : null}
            </div>
            <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label={`Status for ${students.name(s.studentId)}`}>
              {SUBMISSION_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  role="radio"
                  aria-checked={s.status === st}
                  disabled={setSubmission.isPending}
                  onClick={() =>
                    setSubmission.mutate({
                      homeworkId: homework.id,
                      studentId: s.studentId,
                      patch: { status: st, submittedOn: st === 'Pending' ? undefined : (s.submittedOn ?? TODAY) },
                    })
                  }
                  className={cn(
                    'h-10 rounded-lg border text-xs font-medium transition-colors',
                    s.status === st
                      ? st === 'Checked'
                        ? 'border-teal-ink/30 bg-teal-soft text-teal-ink'
                        : st === 'Late'
                          ? 'border-amber-ink/30 bg-amber-soft text-amber-ink'
                          : st === 'Submitted'
                            ? 'border-navy/30 bg-navy/10 text-navy'
                            : 'border-line bg-paper-2 text-foreground'
                      : 'border-line text-muted-foreground hover:bg-muted',
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function AssignForm({ onDone }: { onDone: () => void }) {
  const { staffId, lookup, mySections, myMappings, classSection } = useTeacherContext();
  const { createHomework } = useAcademicsMutations();
  const defaultSection = classSection?.id ?? mySections[0]?.id ?? '';
  const defaultSubject = myMappings.find((m) => m.sectionId === defaultSection)?.subjectId ?? '';

  const form = useForm<HomeworkFormValues>({
    resolver: zodResolver(homeworkFormSchema),
    defaultValues: emptyHomeworkForm(defaultSection, defaultSubject),
  });
  const sectionId = form.watch('sectionId');
  const subjects = myMappings.filter((m) => m.sectionId === sectionId);
  const roster = useStudents(sectionId ? { sectionId, status: 'Active' } : undefined);

  const submit = async (v: HomeworkFormValues) => {
    if (!staffId) return;
    await createHomework.mutateAsync({
      ...v,
      teacherId: staffId,
      assignedOn: TODAY,
      studentIds: (roster.data ?? []).map((s) => s.id),
    });
    form.reset(emptyHomeworkForm(v.sectionId, v.subjectId));
    onDone();
  };

  if (mySections.length === 0) return <EmptyState title="No sections mapped to you" />;

  return (
    <PhoneCard title="New homework">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="homework-form">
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
                    <SelectTrigger className="h-11">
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
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder={subjects.length ? 'Select subject' : 'No subject mapped in this section'} />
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
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input className="h-11" placeholder="e.g. Chapter 4 exercises" {...field} />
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
                <FormLabel>Instructions</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="What should students do?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Due date</FormLabel>
                <FormControl>
                  <Input type="date" className="h-11" min={TODAY} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="text-xs text-muted-foreground">
            Will be assigned to {roster.data?.length ?? '—'} students of Class {lookup.sectionLabel(sectionId)}.
          </p>
          <Button type="submit" className="h-12 w-full" loading={createHomework.isPending} disabled={!roster.data?.length} data-testid="homework-submit">
            Assign homework
          </Button>
        </form>
      </Form>
    </PhoneCard>
  );
}
