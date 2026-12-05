import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsMutations } from '@/features/academics/hooks';
import {
  EVENT_AUDIENCES,
  EVENT_TYPES,
  calendarEventFormSchema,
  calendarEventToForm,
  emptyCalendarEventForm,
  type CalendarEventFormValues,
} from '@/features/academics/schemas-content';
import type { CalendarEvent } from '@/features/academics/types';
import { formatDate } from '@/lib/format';

export type CalendarDialogState = { mode: 'create'; date: string } | { mode: 'edit'; event: CalendarEvent } | null;

interface CalendarEventDialogProps {
  state: CalendarDialogState;
  onClose: () => void;
  canEdit: boolean;
}

export function CalendarEventDialog({ state, onClose, canEdit }: CalendarEventDialogProps) {
  return (
    <Dialog open={!!state} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>
        {state ? <EventForm key={state.mode === 'edit' ? state.event.id : `new-${state.date}`} state={state} onDone={onClose} canEdit={canEdit} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EventForm({ state, onDone, canEdit }: { state: NonNullable<CalendarDialogState>; onDone: () => void; canEdit: boolean }) {
  const { createCalendarEvent, updateCalendarEvent, removeCalendarEvent } = useAcademicsMutations();
  const [confirmRemove, setConfirmRemove] = useState(false);
  const editing = state.mode === 'edit' ? state.event : undefined;
  const readOnly = !canEdit;

  const form = useForm<CalendarEventFormValues>({
    resolver: zodResolver(calendarEventFormSchema),
    defaultValues: editing ? calendarEventToForm(editing) : emptyCalendarEventForm(state.mode === 'create' ? state.date : undefined),
    mode: 'onBlur',
    disabled: readOnly,
  });

  const submit = async (values: CalendarEventFormValues) => {
    const payload = { ...values, description: values.description || undefined };
    try {
      if (editing) await updateCalendarEvent.mutateAsync({ id: editing.id, patch: payload });
      else await createCalendarEvent.mutateAsync(payload);
      onDone();
    } catch {
      // toasted by useRepoMutation
    }
  };

  const pending = createCalendarEvent.isPending || updateCalendarEvent.isPending || removeCalendarEvent.isPending;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing ? (readOnly ? editing.title : 'Edit event') : 'Add calendar event'}</DialogTitle>
        <DialogDescription>
          {editing
            ? `${editing.type} · ${formatDate(editing.startDate)}${editing.endDate !== editing.startDate ? ` – ${formatDate(editing.endDate)}` : ''} · ${editing.audience}`
            : 'Holidays, exams, PTMs and events appear on the shared academic calendar.'}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="calendar-event-form">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Republic Day" autoFocus={!readOnly} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EVENT_TYPES.map((t) => (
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
            <FormField
              control={form.control}
              name="audience"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Audience</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={readOnly}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EVENT_AUDIENCES.map((a) => (
                        <SelectItem key={a} value={a}>
                          {a}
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
              name="startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End date</FormLabel>
                  <FormControl>
                    <Input type="date" min={form.watch('startDate')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="Optional details shown to the audience" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter className="sm:justify-between">
            <div>
              {editing && canEdit ? (
                <Button type="button" variant="ghost" className="text-destructive" onClick={() => setConfirmRemove(true)} disabled={pending} data-testid="calendar-event-remove">
                  <Trash2 /> Remove
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
                {readOnly ? 'Close' : 'Cancel'}
              </Button>
              {!readOnly ? (
                <Button type="submit" loading={createCalendarEvent.isPending || updateCalendarEvent.isPending} data-testid="calendar-event-submit">
                  {editing ? 'Save changes' : 'Add event'}
                </Button>
              ) : null}
            </div>
          </DialogFooter>
        </form>
      </Form>

      {editing ? (
        <ConfirmDialog
          open={confirmRemove}
          onOpenChange={setConfirmRemove}
          title={`Remove "${editing.title}"?`}
          description="The event disappears from the calendar for everyone. This cannot be undone."
          confirmLabel="Remove event"
          destructive
          loading={removeCalendarEvent.isPending}
          onConfirm={async () => {
            await removeCalendarEvent.mutateAsync(editing.id);
            onDone();
          }}
        />
      ) : null}
    </>
  );
}
