import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { StudentPicker } from '@/features/students/components/student-picker';
import { useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import { DISCIPLINE_STATUSES, DISCIPLINE_TYPES, disciplineFormSchema, emptyDisciplineForm, type DisciplineFormValues } from '@/features/students/schemas';
import { useSession } from '@/store/session';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface LogIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LogIncidentDialog({ open, onOpenChange }: LogIncidentDialogProps) {
  const user = useSession((s) => s.user);
  const students = useStudentsLookup();
  const { createDiscipline } = useStudentMutations();
  const form = useForm<DisciplineFormValues>({ resolver: zodResolver(disciplineFormSchema), defaultValues: emptyDisciplineForm(DEMO_TODAY_ISO) });

  useEffect(() => {
    if (open) form.reset(emptyDisciplineForm(DEMO_TODAY_ISO));
  }, [open, form]);

  const studentId = form.watch('studentId');
  const selected = students.get(studentId);

  const submit = async (values: DisciplineFormValues) => {
    await createDiscipline.mutateAsync({
      studentId: values.studentId,
      date: values.date,
      type: values.type,
      description: values.description,
      action: values.action,
      status: values.status,
      followUpOn: values.followUpOn || undefined,
      recordedBy: user?.name ?? 'Admin',
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Log incident</DialogTitle>
          <DialogDescription>Recorded against the student's discipline and counselling history.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="discipline-form">
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <FormControl>
                    <StudentPicker value={selected} onSelect={(s) => field.onChange(s.id)} onClear={() => field.onChange('')} testId="discipline-student" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" max={DEMO_TODAY_ISO} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Incident type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DISCIPLINE_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DISCIPLINE_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What happened</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="Describe the incident" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="action"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Action taken</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Counselling session scheduled" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="followUpOn"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Follow-up date (optional)</FormLabel>
                  <FormControl>
                    <Input type="date" min={DEMO_TODAY_ISO} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createDiscipline.isPending} data-testid="discipline-submit">
                Log incident
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
