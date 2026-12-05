import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/academics/components/structure-number-input';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { NONE_VALUE, emptySectionForm, sectionFormSchema, type SectionFormValues } from '@/features/academics/schemas';
import { useStaffLookup } from '@/features/staff/hooks';

interface SectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selects the class when opened from a class group. */
  classId?: string;
}

export function SectionDialog({ open, onOpenChange, classId }: SectionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add section</DialogTitle>
          <DialogDescription>Section names must be unique within a class. Teacher and room can be changed later from the table.</DialogDescription>
        </DialogHeader>
        <SectionForm classId={classId} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SectionForm({ classId, onDone }: { classId?: string; onDone: () => void }) {
  const { classes, rooms } = useAcademicsLookup();
  const { teachers } = useStaffLookup();
  const { createSection } = useAcademicsMutations();
  const form = useForm<SectionFormValues>({
    resolver: zodResolver(sectionFormSchema),
    defaultValues: emptySectionForm(classId ?? classes[0]?.id ?? ''),
    mode: 'onBlur',
  });

  const submit = async (values: SectionFormValues) => {
    try {
      await createSection.mutateAsync({
        classId: values.classId,
        name: values.name.toUpperCase(),
        capacity: values.capacity,
        classTeacherId: values.classTeacherId || undefined,
        roomId: values.roomId || undefined,
      });
      onDone();
    } catch {
      // Conflict (duplicate section) is toasted by useRepoMutation.
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="section-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="classId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Class</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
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
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Section</FormLabel>
                <FormControl>
                  <Input placeholder="A" maxLength={3} className="uppercase" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="capacity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Capacity</FormLabel>
                <FormControl>
                  <NumberInput min={1} max={120} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} />
                </FormControl>
                <FormDescription>Maximum students this section can hold.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="roomId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Room</FormLabel>
                <Select onValueChange={(v) => field.onChange(v === NONE_VALUE ? undefined : v)} value={field.value ?? NONE_VALUE}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Not assigned</SelectItem>
                    {rooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} · {r.type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="classTeacherId"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Class teacher</FormLabel>
                <Select onValueChange={(v) => field.onChange(v === NONE_VALUE ? undefined : v)} value={field.value ?? NONE_VALUE}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>Assign later</SelectItem>
                    {teachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} · {t.designation}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={createSection.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createSection.isPending} data-testid="section-form-submit">
            Add section
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
