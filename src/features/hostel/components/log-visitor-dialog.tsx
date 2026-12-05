import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { StudentPicker } from '@/features/hostel/components/student-picker';
import { useHostelMutations } from '@/features/hostel/hooks';
import { emptyVisitorForm, visitorFormSchema, type VisitorFormValues } from '@/features/hostel/schemas';
import { PersonCell } from '@/features/shared/components/person-cell';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface LogVisitorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Log a visitor meeting a boarder today. */
export function LogVisitorDialog({ open, onOpenChange }: LogVisitorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log a visitor</DialogTitle>
          <DialogDescription>Record who is visiting, which boarder they are meeting, and why.</DialogDescription>
        </DialogHeader>
        {open ? <LogVisitorForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function LogVisitorForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [student, setStudent] = useState<Student>();
  const { logVisitor } = useHostelMutations();

  const form = useForm<z.input<typeof visitorFormSchema>, unknown, VisitorFormValues>({
    resolver: zodResolver(visitorFormSchema),
    defaultValues: emptyVisitorForm(DEMO_TODAY_ISO, format(new Date(), 'HH:mm')),
  });

  const submit = async (v: VisitorFormValues) => {
    await logVisitor.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="log-visitor-form">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="visitorName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Visitor name</FormLabel>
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
                <FormControl>
                  <Input placeholder="e.g. Father" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div>
          <FormLabel className="mb-1.5 block">Meeting which boarder?</FormLabel>
          {student ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="visitor-student-card">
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
            <StudentPicker
              testId="visitor-student-picker"
              onSelect={(s) => {
                setStudent(s);
                form.setValue('studentId', s.id);
              }}
            />
          )}
          {form.formState.errors.studentId ? <p className="mt-1.5 text-xs text-destructive">{form.formState.errors.studentId.message}</p> : null}
        </div>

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
            name="inTime"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time in</FormLabel>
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
          name="purpose"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Purpose</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Dropping off supplies" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={logVisitor.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={logVisitor.isPending} disabled={!student} data-testid="log-visitor-submit">
            Log visitor
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
