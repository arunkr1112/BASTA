import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { StudentPicker } from '@/features/hostel/components/student-picker';
import { useHostelMutations } from '@/features/hostel/hooks';
import { emptyPassForm, PASS_TYPES, passFormSchema, type PassFormValues } from '@/features/hostel/schemas';
import { PersonCell } from '@/features/shared/components/person-cell';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface IssuePassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Request a new leave pass for a boarder. */
export function IssuePassDialog({ open, onOpenChange }: IssuePassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue a leave pass</DialogTitle>
          <DialogDescription>New passes start as Pending until approved.</DialogDescription>
        </DialogHeader>
        {open ? <IssuePassForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function IssuePassForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [student, setStudent] = useState<Student>();
  const { issuePass } = useHostelMutations();

  const form = useForm<z.input<typeof passFormSchema>, unknown, PassFormValues>({
    resolver: zodResolver(passFormSchema),
    defaultValues: emptyPassForm(DEMO_TODAY_ISO),
  });

  const submit = async (v: PassFormValues) => {
    await issuePass.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="issue-pass-form">
        {student ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="pass-student-card">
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
            testId="pass-student-picker"
            onSelect={(s) => {
              setStudent(s);
              form.setValue('studentId', s.id);
            }}
          />
        )}

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="pass-type-select">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PASS_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="from"
            render={({ field }) => (
              <FormItem>
                <FormLabel>From</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="to"
            render={({ field }) => (
              <FormItem>
                <FormLabel>To</FormLabel>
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
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="Why is this leave needed?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="parentApproved"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border border-line px-3 py-2">
              <FormLabel className="font-normal">Parent has already approved</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={issuePass.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={issuePass.isPending} disabled={!student} data-testid="issue-pass-submit">
            Issue pass
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
