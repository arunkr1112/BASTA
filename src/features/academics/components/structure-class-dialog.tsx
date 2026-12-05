import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/academics/components/structure-number-input';
import { useAcademicsMutations } from '@/features/academics/hooks';
import { CLASS_STAGES, classFormSchema, classToForm, emptyClassForm, type ClassFormValues } from '@/features/academics/schemas';
import type { SchoolClass } from '@/features/academics/types';

interface ClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the dialog edits this class instead of creating one. */
  editing?: SchoolClass;
  /** Suggested display order for a new class. */
  nextOrder: number;
}

export function ClassDialog({ open, onOpenChange, editing, nextOrder }: ClassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.name}` : 'Add class'}</DialogTitle>
          <DialogDescription>Classes group sections and decide the order they appear in across the app.</DialogDescription>
        </DialogHeader>
        <ClassForm editing={editing} nextOrder={nextOrder} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ClassForm({ editing, nextOrder, onDone }: { editing?: SchoolClass; nextOrder: number; onDone: () => void }) {
  const { createClass, updateClass } = useAcademicsMutations();
  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classFormSchema),
    defaultValues: editing ? classToForm(editing) : { ...emptyClassForm, order: nextOrder },
    mode: 'onBlur',
  });
  const pending = createClass.isPending || updateClass.isPending;

  const submit = async (values: ClassFormValues) => {
    const input = { name: values.name, stage: values.stage, order: values.order, stream: values.stream?.trim() || undefined };
    try {
      if (editing) await updateClass.mutateAsync({ id: editing.id, patch: input });
      else await createClass.mutateAsync(input);
      onDone();
    } catch {
      // Repository errors are already surfaced as toasts by useRepoMutation.
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="class-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Class name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Class 6" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="stage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stage</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CLASS_STAGES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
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
            name="order"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Display order</FormLabel>
                <FormControl>
                  <NumberInput min={1} max={99} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} />
                </FormControl>
                <FormDescription>Lower numbers appear first.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="stream"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Stream</FormLabel>
                <FormControl>
                  <Input placeholder="Optional, e.g. Science / Commerce" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormDescription>Used for Class 11 and 12 only.</FormDescription>
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="class-form-submit">
            {editing ? 'Save changes' : 'Add class'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
