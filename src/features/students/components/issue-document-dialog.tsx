import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StudentPicker } from '@/features/students/components/student-picker';
import { useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import { documentRequestFormSchema, emptyDocumentRequestForm, type DocumentRequestFormValues } from '@/features/students/schemas';
import { DOCUMENT_TYPES } from '@/features/students/types';
import { useSession } from '@/store/session';

interface IssueDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IssueDocumentDialog({ open, onOpenChange }: IssueDocumentDialogProps) {
  const user = useSession((s) => s.user);
  const students = useStudentsLookup();
  const { requestDocument } = useStudentMutations();
  const form = useForm<DocumentRequestFormValues>({ resolver: zodResolver(documentRequestFormSchema), defaultValues: emptyDocumentRequestForm });

  useEffect(() => {
    if (open) form.reset(emptyDocumentRequestForm);
  }, [open, form]);

  const studentId = form.watch('studentId');
  const selected = students.get(studentId);

  const submit = async (values: DocumentRequestFormValues) => {
    await requestDocument.mutateAsync({ studentId: values.studentId, type: values.type, requestedBy: user?.name ?? 'Admin' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue document</DialogTitle>
          <DialogDescription>Request a certificate or ID card for a student. It starts in the processing queue.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="issue-document-form">
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <FormControl>
                    <StudentPicker
                      value={selected}
                      onSelect={(s) => field.onChange(s.id)}
                      onClear={() => field.onChange('')}
                      testId="issue-document-student"
                    />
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
                  <FormLabel>Document type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger aria-label="Document type">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {DOCUMENT_TYPES.map((t) => (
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
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={requestDocument.isPending} data-testid="issue-document-submit">
                Request document
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
