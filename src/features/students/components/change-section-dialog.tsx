import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { StudentPicker } from '@/features/students/components/student-picker';
import { useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import { changeSectionFormSchema, emptyChangeSectionForm, type ChangeSectionFormValues } from '@/features/students/schemas';

interface ChangeSectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangeSectionDialog({ open, onOpenChange }: ChangeSectionDialogProps) {
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const { changeSection } = useStudentMutations();
  const form = useForm<ChangeSectionFormValues>({ resolver: zodResolver(changeSectionFormSchema), defaultValues: emptyChangeSectionForm });

  useEffect(() => {
    if (open) form.reset(emptyChangeSectionForm);
  }, [open, form]);

  const studentId = form.watch('studentId');
  const selected = students.get(studentId);
  const sectionOptions = selected ? lookup.sectionsOf(selected.classId) : [];

  const submit = async (values: ChangeSectionFormValues) => {
    await changeSection.mutateAsync({ id: values.studentId, sectionId: values.sectionId });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change section</DialogTitle>
          <DialogDescription>Moves a student to a different section within the same class.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="change-section-form">
            <FormField
              control={form.control}
              name="studentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <FormControl>
                    <StudentPicker
                      value={selected}
                      onSelect={(s) => {
                        field.onChange(s.id);
                        form.setValue('sectionId', '');
                      }}
                      onClear={() => {
                        field.onChange('');
                        form.setValue('sectionId', '');
                      }}
                      testId="change-section-student"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selected ? (
              <p className="text-xs text-muted-foreground">
                Currently in <span className="font-medium text-foreground">{lookup.sectionLabel(selected.sectionId)}</span>
              </p>
            ) : null}
            <FormField
              control={form.control}
              name="sectionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New section</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!selected}>
                    <FormControl>
                      <SelectTrigger aria-label="New section">
                        <SelectValue placeholder={selected ? 'Select a section' : 'Select a student first'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sectionOptions
                        .filter((s) => s.id !== selected?.sectionId)
                        .map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {lookup.sectionLabel(s.id)}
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
              <Button type="submit" loading={changeSection.isPending} data-testid="change-section-submit">
                Change section
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
