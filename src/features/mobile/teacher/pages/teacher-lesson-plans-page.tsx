import { zodResolver } from '@hookform/resolvers/zod';
import { BookMarked, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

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
import { useAcademicsMutations, useLessonPlans } from '@/features/academics/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateShort } from '@/lib/format';

import { useTeacherContext } from '../lib';
import { emptyLessonPlanForm, lessonPlanFormSchema, type LessonPlanFormValues } from '../schemas';

export function TeacherLessonPlansPage() {
  const { staffId, lookup, mySections, myMappings } = useTeacherContext();
  const plans = useLessonPlans({ teacherId: staffId });
  const { createLessonPlan } = useAcademicsMutations();
  const [open, setOpen] = useState(false);

  const list = useMemo(() => [...(plans.data ?? [])].sort((a, b) => b.weekStart.localeCompare(a.weekStart)), [plans.data]);

  const defaultSection = mySections[0]?.id ?? '';
  const form = useForm<LessonPlanFormValues>({
    resolver: zodResolver(lessonPlanFormSchema),
    defaultValues: emptyLessonPlanForm(defaultSection, myMappings.find((m) => m.sectionId === defaultSection)?.subjectId ?? ''),
  });
  const sectionId = form.watch('sectionId');
  const subjects = myMappings.filter((m) => m.sectionId === sectionId);

  const submit = async (v: LessonPlanFormValues) => {
    if (!staffId) return;
    await createLessonPlan.mutateAsync({ ...v, teacherId: staffId, status: 'Submitted' });
    form.reset(emptyLessonPlanForm(v.sectionId, v.subjectId));
    setOpen(false);
  };

  return (
    <MobilePage
      title="Lesson plans"
      back
      actions={
        <Button size="sm" onClick={() => setOpen(true)} data-testid="lesson-plan-open">
          <Plus /> New
        </Button>
      }
    >
      {plans.isLoading ? (
        <CardSkeleton />
      ) : plans.isError ? (
        <ErrorState onRetry={() => plans.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState icon={BookMarked} title="No lesson plans yet" description="Submit a weekly plan for your sections." />
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((p) => (
            <PhoneCard key={p.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-medium">{p.topic}</div>
                  <div className="text-xs text-muted-foreground">
                    {lookup.subjectName(p.subjectId)} · Class {lookup.sectionLabel(p.sectionId)} · week of {formatDateShort(p.weekStart)}
                  </div>
                </div>
                <StatusBadge status={p.status} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{p.objectives}</p>
            </PhoneCard>
          ))}
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Submit a lesson plan</SheetTitle>
            <SheetDescription>The coordinator reviews plans for the week.</SheetDescription>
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
              <FormField
                control={form.control}
                name="weekStart"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Week starting</FormLabel>
                    <FormControl>
                      <Input type="date" className="h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="topic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topic</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Fractions - addition and subtraction" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="objectives"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Objectives</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="What should students be able to do by the end of the week?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" size="lg" loading={createLessonPlan.isPending} data-testid="lesson-plan-submit">
                Submit plan
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </MobilePage>
  );
}
