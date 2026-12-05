import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { StudentPicker } from '@/features/students/components/student-picker';
import { useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import { PASS_RELATIONS, earlyPassFormSchema, emptyEarlyPassForm, type EarlyPassFormValues } from '@/features/students/schemas';
import { useSession } from '@/store/session';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface IssueEarlyPassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IssueEarlyPassDialog({ open, onOpenChange }: IssueEarlyPassDialogProps) {
  const user = useSession((s) => s.user);
  const students = useStudentsLookup();
  const { issueEarlyPass } = useStudentMutations();
  const form = useForm<EarlyPassFormValues>({ resolver: zodResolver(earlyPassFormSchema), defaultValues: emptyEarlyPassForm(DEMO_TODAY_ISO) });

  useEffect(() => {
    if (open) form.reset(emptyEarlyPassForm(DEMO_TODAY_ISO));
  }, [open, form]);

  const studentId = form.watch('studentId');
  const selected = students.get(studentId);

  const submit = async (values: EarlyPassFormValues) => {
    await issueEarlyPass.mutateAsync({
      studentId: values.studentId,
      date: values.date,
      time: values.time,
      pickedBy: values.pickedBy,
      relation: values.relation,
      reason: values.reason,
      issuedBy: user?.name ?? 'Admin',
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue early pass</DialogTitle>
          <DialogDescription>Generates a gate pass for the security desk to verify at exit.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="early-pass-form">
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <FormControl>
                    <StudentPicker value={selected} onSelect={(s) => field.onChange(s.id)} onClear={() => field.onChange('')} testId="early-pass-student" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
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
                    <FormLabel>Pickup time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="pickedBy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Picked up by</FormLabel>
                    <FormControl>
                      <Input placeholder="Full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="relation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relation</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Relation">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PASS_RELATIONS.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                    <Textarea rows={2} placeholder="e.g. Medical appointment" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DemoNotice>Gate verification is recorded here; there is no real turnstile or ID scan integration.</DemoNotice>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={issueEarlyPass.isPending} data-testid="early-pass-submit">
                Issue pass
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
