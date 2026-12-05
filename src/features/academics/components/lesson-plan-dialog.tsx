import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { emptyLessonPlanForm, lessonPlanFormSchema, type LessonPlanFormValues } from '@/features/academics/schemas-content';
import { useStaffLookup } from '@/features/staff/hooks';

interface LessonPlanDialogProps {
  open: boolean;
  onClose: () => void;
}

/** "Submit lesson plan" dialog, available to anyone with academics:view. */
export function LessonPlanDialog({ open, onClose }: LessonPlanDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>{open ? <LessonPlanForm key={open ? 'open' : 'closed'} onDone={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function LessonPlanForm({ onDone }: { onDone: () => void }) {
  const { createLessonPlan } = useAcademicsMutations();
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();

  const form = useForm<LessonPlanFormValues>({
    resolver: zodResolver(lessonPlanFormSchema),
    defaultValues: emptyLessonPlanForm(),
    mode: 'onBlur',
  });

  const sectionId = form.watch('sectionId');
  const subjectOptions = lookup.mappings.filter((m) => m.sectionId === sectionId);

  const submit = async (values: LessonPlanFormValues) => {
    try {
      await createLessonPlan.mutateAsync({ ...values, status: 'Submitted' });
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Submit lesson plan</DialogTitle>
        <DialogDescription>Weekly plan submitted for the head of department to review.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="lesson-plan-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="teacherId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teacher</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select teacher" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {staff.teachers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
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
              name="sectionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Section</FormLabel>
                  <Select
                    onValueChange={(v) => {
                      field.onChange(v);
                      form.setValue('subjectId', '');
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select section" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {lookup.sections.map((s) => (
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
                  <Select onValueChange={field.onChange} value={field.value} disabled={!sectionId}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={sectionId ? 'Select subject' : 'Pick a section first'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjectOptions.map((m) => (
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
                  <FormLabel>Week of</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="topic"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Topic</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Fractions – addition and subtraction" {...field} />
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
                <FormLabel>Learning objectives</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="What should students be able to do by the end of the week?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onDone} disabled={createLessonPlan.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createLessonPlan.isPending} data-testid="lesson-plan-submit">
              Submit for review
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
