import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { NumberInput } from '@/features/exams/components/number-input';
import { useExamsMutations } from '@/features/exams/hooks';
import { emptyExamForm, examFormSchema, type ExamFormValues } from '@/features/exams/schemas';
import type { Exam } from '@/features/exams/types';
import { useSchool } from '@/features/school/hooks';

interface ExamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam?: Exam;
}

export function ExamDialog({ open, onOpenChange, exam }: ExamDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{exam ? 'Edit exam' : 'Create exam'}</DialogTitle>
          <DialogDescription>
            {exam ? 'Changes apply to the schedule and marks sheets immediately.' : 'Set up the exam window, maximum marks and the classes that will sit it.'}
          </DialogDescription>
        </DialogHeader>
        {open ? <ExamForm key={exam?.id ?? 'new'} exam={exam} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ExamForm({ exam, onDone }: { exam?: Exam; onDone: () => void }) {
  const { createExam, updateExam } = useExamsMutations();
  const school = useSchool();
  const { classes } = useAcademicsLookup();
  const terms = school.data?.terms ?? [];
  const orderedClasses = useMemo(() => [...classes].sort((a, b) => a.order - b.order), [classes]);

  const form = useForm<ExamFormValues>({
    resolver: zodResolver(examFormSchema),
    defaultValues: exam
      ? { name: exam.name, termId: exam.termId, weightage: exam.weightage, maxMarks: exam.maxMarks, classIds: exam.classIds, startDate: exam.startDate, endDate: exam.endDate }
      : { ...emptyExamForm, termId: terms[0]?.id ?? '' },
    mode: 'onBlur',
  });
  const pending = createExam.isPending || updateExam.isPending;

  const submit = async (values: ExamFormValues) => {
    if (exam) await updateExam.mutateAsync({ id: exam.id, patch: values });
    else await createExam.mutateAsync({ ...values, status: 'Scheduled', hallTicketsIssued: false });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="exam-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Exam name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Unit Test 3" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="termId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Term</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select term" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {terms.map((t) => (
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="maxMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maximum marks per subject</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} step={1} disabled={!!exam && exam.status === 'Published'} />
                </FormControl>
                {exam?.status === 'Published' ? <FormDescription>Cannot change after results are published.</FormDescription> : null}
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="weightage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Weightage (%)</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={100} step={1} />
                </FormControl>
                <FormDescription>Share of the term's final grade.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="startDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="endDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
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
          name="classIds"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Classes</FormLabel>
                <div className="flex gap-2 text-xs">
                  <button type="button" className="text-teal-ink hover:underline" onClick={() => field.onChange(orderedClasses.map((c) => c.id))}>
                    Select all
                  </button>
                  <button type="button" className="text-muted-foreground hover:underline" onClick={() => field.onChange([])}>
                    Clear
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-line p-3 sm:grid-cols-4" role="group" aria-label="Classes">
                {orderedClasses.map((c) => {
                  const checked = field.value.includes(c.id);
                  const id = `exam-class-${c.id}`;
                  return (
                    <label key={c.id} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        id={id}
                        checked={checked}
                        onCheckedChange={(v) => field.onChange(v ? [...field.value, c.id] : field.value.filter((x) => x !== c.id))}
                      />
                      {c.name}
                    </label>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="exam-submit">
            {exam ? 'Save changes' : 'Create exam'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
