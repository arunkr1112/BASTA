import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCreateBlock } from '@/features/calendar/hooks';
import { BLOCK_TYPES, emptyNewBlockForm, newBlockFormSchema, PERSON_SCOPES, type NewBlockFormValues, type PersonScope } from '@/features/calendar/schemas';
import { EVENT_TYPE_LABELS } from '@/features/calendar/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { useStudentsLookup } from '@/features/students/hooks';

const PERSON_SCOPE_LABELS: Record<PersonScope, string> = {
  me: 'Myself',
  none: 'No one in particular (school-wide)',
  student: 'A student',
  staff: 'A staff member',
};

interface NewBlockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate: string;
  selfPersonId?: string;
  /** Only admins/principals may block someone else's calendar. */
  allowAssignOthers?: boolean;
}

/** "New event/block" dialog — Teams-style "block time" for leave, a class, an event, or a task. */
export function NewBlockDialog({ open, onOpenChange, defaultDate, selfPersonId, allowAssignOthers }: NewBlockDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <BlockForm
            key={defaultDate}
            defaultDate={defaultDate}
            selfPersonId={selfPersonId}
            allowAssignOthers={!!allowAssignOthers}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function BlockForm({
  defaultDate,
  selfPersonId,
  allowAssignOthers,
  onDone,
}: {
  defaultDate: string;
  selfPersonId?: string;
  allowAssignOthers: boolean;
  onDone: () => void;
}) {
  const createBlock = useCreateBlock();
  const students = useStudentsLookup();
  const staff = useStaffLookup();

  const form = useForm<NewBlockFormValues>({
    resolver: zodResolver(newBlockFormSchema),
    defaultValues: emptyNewBlockForm(defaultDate),
    mode: 'onBlur',
  });

  const personScope = form.watch('personScope');

  const submit = async (values: NewBlockFormValues) => {
    const personId = values.personScope === 'me' ? selfPersonId : values.personScope === 'none' ? undefined : values.personId;
    try {
      await createBlock.mutateAsync({
        title: values.title,
        date: values.date,
        start: values.start,
        end: values.end,
        type: values.type,
        personId,
        details: values.details || undefined,
      });
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>New event / block</DialogTitle>
        <DialogDescription>Block time on the calendar for a leave, a class schedule, an event, or a task.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="new-block-form">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Sick leave, Parent meeting" autoFocus {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid gap-4 sm:grid-cols-3">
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
              name="start"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="end"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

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
                    {BLOCK_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {EVENT_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {allowAssignOthers ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="personScope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>For</FormLabel>
                    <Select
                      onValueChange={(v) => {
                        field.onChange(v);
                        form.setValue('personId', undefined);
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PERSON_SCOPES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {PERSON_SCOPE_LABELS[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {personScope === 'student' || personScope === 'staff' ? (
                <FormField
                  control={form.control}
                  name="personId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Person</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a person" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {personScope === 'student'
                            ? students.all.map((s) => (
                                <SelectItem key={s.id} value={s.id}>
                                  {s.name}
                                </SelectItem>
                              ))
                            : staff.all.map((s) => (
                                <SelectItem key={s.id} value={s.id}>
                                  {s.name}
                                </SelectItem>
                              ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}
            </div>
          ) : null}

          <FormField
            control={form.control}
            name="details"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Details</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="Optional notes" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onDone} disabled={createBlock.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={createBlock.isPending} data-testid="new-block-submit">
              Add to calendar
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}
