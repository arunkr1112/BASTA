import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { StudentPicker } from '@/features/hostel/components/student-picker';
import { useHostelMutations } from '@/features/hostel/hooks';
import { dietFormSchema, emptyDietForm, type DietFormValues } from '@/features/hostel/schemas';
import type { SpecialDiet } from '@/features/hostel/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';

interface DietDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pass an existing diet to edit it; omit to create a new one. */
  diet?: SpecialDiet | null;
}

/** Create or edit a boarder's special diet requirement. */
export function DietDialog({ open, onOpenChange, diet }: DietDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{diet ? 'Edit special diet' : 'Add special diet'}</DialogTitle>
          <DialogDescription>Flagged to the mess staff for every meal.</DialogDescription>
        </DialogHeader>
        {open ? <DietForm key={diet?.id ?? 'new'} diet={diet ?? undefined} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function DietForm({ diet, onDone, onCancel }: { diet?: SpecialDiet; onDone: () => void; onCancel: () => void }) {
  const studentsLookup = useStudentsLookup();
  const [student, setStudent] = useState<Student | undefined>(diet ? studentsLookup.get(diet.studentId) : undefined);
  const { upsertDiet } = useHostelMutations();
  const isEdit = !!diet;

  const form = useForm<z.input<typeof dietFormSchema>, unknown, DietFormValues>({
    resolver: zodResolver(dietFormSchema),
    defaultValues: diet ? { studentId: diet.studentId, diet: diet.diet, notes: diet.notes } : emptyDietForm,
  });

  const submit = async (v: DietFormValues) => {
    await upsertDiet.mutateAsync({ id: diet?.id, studentId: v.studentId, diet: v.diet, notes: v.notes ?? '' });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="diet-form">
        {!isEdit ? (
          student ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="diet-student-card">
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
              testId="diet-student-picker"
              onSelect={(s) => {
                setStudent(s);
                form.setValue('studentId', s.id);
              }}
            />
          )
        ) : student ? (
          <PersonCell name={student.name} sub={student.admissionNo} />
        ) : null}

        <FormField
          control={form.control}
          name="diet"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Diet</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Diabetic, Gluten-free" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea rows={2} placeholder="Optional details for the mess staff" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={upsertDiet.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={upsertDiet.isPending} disabled={!isEdit && !student} data-testid="diet-submit">
            Save diet
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
