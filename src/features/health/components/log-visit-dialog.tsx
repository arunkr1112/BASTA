import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { StudentSearch } from '@/features/health/components/student-search';
import { useHealthMutations } from '@/features/health/hooks';
import { emptyVisitForm, visitFormSchema, type VisitFormValues } from '@/features/health/schemas';
import { PersonCell } from '@/features/shared/components/person-cell';
import type { Student } from '@/features/students/types';
import { formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface LogVisitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Log a health-room visit: find the student, record the complaint and what was done. */
export function LogVisitDialog({ open, onOpenChange }: LogVisitDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log a health room visit</DialogTitle>
          <DialogDescription>Find the student, then record the complaint and what was done.</DialogDescription>
        </DialogHeader>
        {open ? <LogVisitForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function LogVisitForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [student, setStudent] = useState<Student>();
  const { logVisit } = useHealthMutations();

  const form = useForm<z.input<typeof visitFormSchema>, unknown, VisitFormValues>({
    resolver: zodResolver(visitFormSchema),
    defaultValues: emptyVisitForm(DEMO_TODAY_ISO, formatTime(new Date())),
  });

  const selectStudent = (s: Student) => {
    setStudent(s);
    form.setValue('studentId', s.id, { shouldValidate: true });
  };

  const submit = async (v: VisitFormValues) => {
    await logVisit.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="log-visit-form">
        <FormField
          control={form.control}
          name="studentId"
          render={() => (
            <FormItem>
              <FormLabel>Student</FormLabel>
              {student ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="log-visit-student-card">
                  <PersonCell name={student.name} sub={student.admissionNo} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Change student"
                    onClick={() => {
                      setStudent(undefined);
                      form.setValue('studentId', '');
                    }}
                  >
                    <X />
                  </Button>
                </div>
              ) : (
                <StudentSearch testId="log-visit-student-search" onSelect={selectStudent} />
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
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
                <FormLabel>Time</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="complaint"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Complaint</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Headache, fever" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="medicineGiven"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Medicine given (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Paracetamol 250mg" {...field} />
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
                <Textarea rows={2} placeholder="e.g. Rested in sick bay for 30 minutes, sent back to class" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="referredTo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Referred to (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. City Hospital, family doctor" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="parentNotified"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border border-line px-3 py-2.5">
              <FormLabel className="cursor-pointer">Parent notified</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={logVisit.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={logVisit.isPending} disabled={!student} data-testid="log-visit-submit">
            Log visit
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
