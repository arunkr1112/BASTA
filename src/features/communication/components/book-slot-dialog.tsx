import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useCommunicationMutations } from '@/features/communication/hooks';
import { bookSlotSchema, type BookSlotValues } from '@/features/communication/schemas';
import { StudentSearch } from '@/features/communication/components/student-search';
import { useStudentsLookup } from '@/features/students/hooks';

interface BookSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ptmId: string;
  time: string;
  teacherId: string;
  teacherName: string;
  classIds: string[];
}

export function BookSlotDialog({ open, onOpenChange, ptmId, time, teacherId, teacherName, classIds }: BookSlotDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Book {time} with {teacherName}
          </DialogTitle>
          <DialogDescription>Search for the student; the guardian name defaults to the primary parent.</DialogDescription>
        </DialogHeader>
        {open ? <BookSlotForm ptmId={ptmId} time={time} teacherId={teacherId} classIds={classIds} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function BookSlotForm({ ptmId, time, teacherId, classIds, onDone }: { ptmId: string; time: string; teacherId: string; classIds: string[]; onDone: () => void }) {
  const { bookSlot } = useCommunicationMutations();
  const students = useStudentsLookup();
  const form = useForm<BookSlotValues>({ resolver: zodResolver(bookSlotSchema), defaultValues: { studentId: '', guardianName: '' }, mode: 'onBlur' });
  const studentId = form.watch('studentId');

  useEffect(() => {
    if (!studentId || form.formState.dirtyFields.guardianName) return;
    const name = students.get(studentId)?.name;
    if (name) form.setValue('guardianName', `Parent of ${name}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const submit = async (v: BookSlotValues) => {
    await bookSlot.mutateAsync({ ptmId, time, teacherId, studentId: v.studentId, guardianName: v.guardianName });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="book-slot-form">
        <FormField
          control={form.control}
          name="studentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Student</FormLabel>
              <FormControl>
                <StudentSearch value={field.value} onChange={(id) => field.onChange(id ?? '')} classIds={classIds} testId="book-slot-student" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="guardianName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Guardian name</FormLabel>
              <FormControl>
                <Input placeholder="Parent of …" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={bookSlot.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={bookSlot.isPending} data-testid="book-slot-submit">
            Book slot
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
