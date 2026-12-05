import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { demoMeetingLink } from '@/features/academics/content-utils';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { emptyOnlineClassForm, onlineClassFormSchema, PLATFORMS, type OnlineClassFormValues } from '@/features/academics/schemas-content';
import { useStaffLookup } from '@/features/staff/hooks';

interface OnlineClassDialogProps {
  open: boolean;
  onClose: () => void;
}

export function OnlineClassDialog({ open, onClose }: OnlineClassDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>{open ? <ScheduleForm onDone={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function ScheduleForm({ onDone }: { onDone: () => void }) {
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();
  const { createOnlineClass } = useAcademicsMutations();

  const form = useForm<OnlineClassFormValues>({
    resolver: zodResolver(onlineClassFormSchema),
    defaultValues: emptyOnlineClassForm,
    mode: 'onBlur',
  });

  const sectionId = form.watch('sectionId');
  const subjectOptions = lookup.mappings.filter((m) => m.sectionId === sectionId);

  const submit = async (values: OnlineClassFormValues) => {
    try {
      await createOnlineClass.mutateAsync({ ...values, link: demoMeetingLink(values.platform), status: 'Scheduled' });
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Schedule online class</DialogTitle>
        <DialogDescription>A simulated meeting link is generated; no real video call is created.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="online-class-form">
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
                  <Select
                    onValueChange={(v) => {
                      field.onChange(v);
                      const teacherId = subjectOptions.find((m) => m.subjectId === v)?.teacherId;
                      if (teacherId) form.setValue('teacherId', teacherId);
                    }}
                    value={field.value}
                    disabled={!sectionId}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={sectionId ? 'Select subject' : 'Pick a section first'} />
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
            <FormField
              control={form.control}
              name="teacherId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teacher</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select teacher" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {staff.teachers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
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
              name="platform"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Platform</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PLATFORMS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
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
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onDone} disabled={createOnlineClass.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createOnlineClass.isPending} data-testid="online-class-submit">
              Schedule class
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
