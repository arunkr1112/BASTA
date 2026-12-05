import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { StudentSearch } from '@/features/communication/components/student-search';
import { useCommunicationMutations } from '@/features/communication/hooks';
import { complaintFormSchema, emptyComplaintForm, type ComplaintFormValues } from '@/features/communication/schemas';
import { COMPLAINT_CATEGORIES } from '@/features/communication/types';

interface ComplaintFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ComplaintFormDialog({ open, onOpenChange }: ComplaintFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log a request or complaint</DialogTitle>
          <DialogDescription>A ticket number is assigned automatically and the SLA clock starts today.</DialogDescription>
        </DialogHeader>
        {open ? <ComplaintForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ComplaintForm({ onDone }: { onDone: () => void }) {
  const { createComplaint } = useCommunicationMutations();
  const form = useForm<ComplaintFormValues>({ resolver: zodResolver(complaintFormSchema), defaultValues: emptyComplaintForm, mode: 'onBlur' });

  const submit = async (v: ComplaintFormValues) => {
    await createComplaint.mutateAsync({
      parentName: v.parentName.trim(),
      studentId: v.studentId || undefined,
      subject: v.subject.trim(),
      description: v.description.trim() || undefined,
      category: v.category,
    });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="complaint-form">
        <FormField
          control={form.control}
          name="parentName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Parent name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Mrs. Kavita Rao" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="studentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Student (optional)</FormLabel>
              <FormControl>
                <StudentSearch value={field.value || undefined} onChange={(id) => field.onChange(id ?? '')} testId="complaint-student" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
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
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Subject</FormLabel>
              <FormControl>
                <Input placeholder="Short summary" autoComplete="off" {...field} />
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
              <FormLabel>Description (optional)</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="Full details of the request or complaint" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={createComplaint.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createComplaint.isPending} data-testid="complaint-submit">
            Log complaint
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
