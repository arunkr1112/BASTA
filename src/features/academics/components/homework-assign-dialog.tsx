import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { emptyHomeworkForm, homeworkFormSchema, UNASSIGNED_TEACHER, type HomeworkFormValues } from '@/features/academics/schemas-content';
import { useStudents } from '@/features/students/hooks';

interface HomeworkAssignDialogProps {
  open: boolean;
  defaultSectionId?: string;
  onClose: () => void;
}

export function HomeworkAssignDialog({ open, defaultSectionId, onClose }: HomeworkAssignDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>{open ? <AssignForm key={defaultSectionId ?? 'new'} defaultSectionId={defaultSectionId} onDone={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function AssignForm({ defaultSectionId, onDone }: { defaultSectionId?: string; onDone: () => void }) {
  const lookup = useAcademicsLookup();
  const { createHomework } = useAcademicsMutations();

  const form = useForm<HomeworkFormValues>({
    resolver: zodResolver(homeworkFormSchema),
    defaultValues: emptyHomeworkForm(defaultSectionId),
    mode: 'onBlur',
  });

  const sectionId = form.watch('sectionId');
  const subjectOptions = lookup.mappings.filter((m) => m.sectionId === sectionId);
  const roster = useStudents(sectionId ? { sectionId, status: 'Active' } : undefined);

  const submit = async (values: HomeworkFormValues) => {
    const teacherId = subjectOptions.find((m) => m.subjectId === values.subjectId)?.teacherId ?? UNASSIGNED_TEACHER;
    try {
      await createHomework.mutateAsync({
        ...values,
        teacherId,
        studentIds: (roster.data ?? []).map((s) => s.id),
      });
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Assign homework</DialogTitle>
        <DialogDescription>Assigned to every active student currently in the selected section.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="homework-assign-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="sectionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Section</FormLabel>
                  <Select
                    onValueChange={(v) => {
                      field.onChange(v);
                      form.setValue('subjectId', '');
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select section" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {lookup.sections.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          Class {lookup.sectionLabel(s.id)}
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
              name="subjectId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!sectionId || subjectOptions.length === 0}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={sectionId ? (subjectOptions.length ? 'Select subject' : 'No subjects mapped') : 'Pick a section first'} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjectOptions.map((m) => (
                        <SelectItem key={m.id} value={m.subjectId}>
                          {lookup.subjectName(m.subjectId)}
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
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Chapter 4 exercises" autoFocus {...field} />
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
                <FormLabel>Instructions</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="What should students do?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Due date</FormLabel>
                <FormControl>
                  <Input type="date" min={form.watch('assignedOn')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="text-xs text-muted-foreground">Will be assigned to {roster.data?.length ?? 0} student{roster.data?.length === 1 ? '' : 's'}.</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onDone} disabled={createHomework.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createHomework.isPending} disabled={!sectionId || !roster.data?.length} data-testid="homework-assign-submit">
              Assign homework
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
