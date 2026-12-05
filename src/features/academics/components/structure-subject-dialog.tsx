import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { SUBJECT_TYPES, emptySubjectForm, subjectFormSchema, subjectToForm, type SubjectFormValues } from '@/features/academics/schemas';
import type { Subject } from '@/features/academics/types';

interface SubjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: Subject;
}

export function SubjectDialog({ open, onOpenChange, editing }: SubjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.name}` : 'Add subject'}</DialogTitle>
          <DialogDescription>Tick the classes this subject is taught in. Only those classes will show it in subject mapping, exams and timetable.</DialogDescription>
        </DialogHeader>
        <SubjectForm editing={editing} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SubjectForm({ editing, onDone }: { editing?: Subject; onDone: () => void }) {
  const { classes } = useAcademicsLookup();
  const { createSubject, updateSubject } = useAcademicsMutations();
  const form = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: editing ? subjectToForm(editing) : emptySubjectForm,
    mode: 'onBlur',
  });
  const pending = createSubject.isPending || updateSubject.isPending;
  const sorted = [...classes].sort((a, b) => a.order - b.order);

  const submit = async (values: SubjectFormValues) => {
    const input = { name: values.name, code: values.code.toUpperCase(), type: values.type, classIds: values.classIds };
    try {
      if (editing) await updateSubject.mutateAsync({ id: editing.id, patch: input });
      else await createSubject.mutateAsync(input);
      onDone();
    } catch {
      // Repository errors are toasted by useRepoMutation.
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="subject-form">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Subject name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Mathematics" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Code</FormLabel>
                <FormControl>
                  <Input placeholder="MATH" maxLength={8} className="uppercase" {...field} />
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
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SUBJECT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>Co-scholastic subjects are graded, not marked.</FormDescription>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="classIds"
            render={({ field }) => {
              const selected = new Set(field.value);
              const toggle = (id: string, on: boolean) => {
                const next = new Set(selected);
                if (on) next.add(id);
                else next.delete(id);
                field.onChange(sorted.filter((c) => next.has(c.id)).map((c) => c.id));
              };
              return (
                <FormItem className="sm:col-span-3">
                  <div className="flex items-center justify-between">
                    <FormLabel>Taught in classes</FormLabel>
                    <div className="flex gap-1">
                      <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => field.onChange(sorted.map((c) => c.id))}>
                        Select all
                      </Button>
                      <span className="text-xs text-muted-foreground">·</span>
                      <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => field.onChange([])}>
                        Clear
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-3" role="group" aria-label="Classes">
                    {sorted.map((c) => (
                      <Label key={c.id} className="cursor-pointer font-normal">
                        <Checkbox checked={selected.has(c.id)} onCheckedChange={(v) => toggle(c.id, v === true)} aria-label={c.name} />
                        {c.name}
                      </Label>
                    ))}
                    {sorted.length === 0 ? <p className="text-xs text-muted-foreground sm:col-span-3">Add classes first.</p> : null}
                  </div>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="subject-form-submit">
            {editing ? 'Save changes' : 'Add subject'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
