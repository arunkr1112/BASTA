import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useCommunicationMutations } from '@/features/communication/hooks';
import { emptyPtmForm, ptmFormSchema, type PtmFormValues } from '@/features/communication/schemas';
import { useStaffLookup } from '@/features/staff/hooks';

interface PtmScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PtmScheduleDialog({ open, onOpenChange }: PtmScheduleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Schedule a PTM</DialogTitle>
          <DialogDescription>A booking slot is created for every selected teacher across the time window.</DialogDescription>
        </DialogHeader>
        {open ? <PtmScheduleForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function PtmScheduleForm({ onDone }: { onDone: () => void }) {
  const { createPtm } = useCommunicationMutations();
  const { classes } = useAcademicsLookup();
  const { teachers } = useStaffLookup();
  const form = useForm<z.input<typeof ptmFormSchema>, unknown, PtmFormValues>({
    resolver: zodResolver(ptmFormSchema),
    defaultValues: emptyPtmForm,
    mode: 'onBlur',
  });

  const submit = async (v: PtmFormValues) => {
    await createPtm.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="ptm-schedule-form">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Term 2 Parent-Teacher Meeting" autoComplete="off" {...field} />
              </FormControl>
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
          name="classIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Classes</FormLabel>
              <div className="flex flex-wrap gap-3 rounded-lg border border-line p-3">
                {classes.length ? (
                  classes.map((c) => {
                    const value: string[] = field.value ?? [];
                    const checked = value.includes(c.id);
                    return (
                      <label key={c.id} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={checked} onCheckedChange={(v) => field.onChange(v ? [...value, c.id] : value.filter((x) => x !== c.id))} aria-label={c.name} />
                        {c.name}
                      </label>
                    );
                  })
                ) : (
                  <span className="text-sm text-muted-foreground">No classes found.</span>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="slotMins"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slot length (min)</FormLabel>
                <FormControl>
                  <Input type="number" min={5} max={60} step={5} inputMode="numeric" {...field} value={field.value as number} />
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
          name="teacherIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Teachers</FormLabel>
              <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-lg border border-line p-3">
                {teachers.length ? (
                  teachers.map((t) => {
                    const value: string[] = field.value ?? [];
                    const checked = value.includes(t.id);
                    return (
                      <label key={t.id} className="flex items-center gap-2 text-sm">
                        <Checkbox checked={checked} onCheckedChange={(v) => field.onChange(v ? [...value, t.id] : value.filter((x) => x !== t.id))} aria-label={t.name} />
                        {t.name}
                      </label>
                    );
                  })
                ) : (
                  <span className="text-sm text-muted-foreground">No teaching staff found.</span>
                )}
              </div>
              <FormDescription>A booking slot is generated for every teacher in each time window.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={createPtm.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={createPtm.isPending} data-testid="ptm-schedule-submit">
            Schedule PTM
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
