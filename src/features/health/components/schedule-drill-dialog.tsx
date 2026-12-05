import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useHealthMutations } from '@/features/health/hooks';
import { emptyScheduleDrillForm, scheduleDrillFormSchema, type ScheduleDrillFormValues } from '@/features/health/schemas';
import { DRILL_TYPES } from '@/features/health/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface ScheduleDrillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Schedule a safety drill. */
export function ScheduleDrillDialog({ open, onOpenChange }: ScheduleDrillDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule a drill</DialogTitle>
          <DialogDescription>It appears on the drills list as Scheduled until you record the result.</DialogDescription>
        </DialogHeader>
        {open ? <ScheduleDrillForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ScheduleDrillForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { scheduleDrill } = useHealthMutations();

  const form = useForm<z.input<typeof scheduleDrillFormSchema>, unknown, ScheduleDrillFormValues>({
    resolver: zodResolver(scheduleDrillFormSchema),
    defaultValues: emptyScheduleDrillForm(DEMO_TODAY_ISO),
  });

  const submit = async (v: ScheduleDrillFormValues) => {
    await scheduleDrill.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="schedule-drill-form">
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="schedule-drill-type">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {DRILL_TYPES.map((t) => (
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
          name="participants"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Participants</FormLabel>
              <FormControl>
                <Input placeholder="e.g. All classes, Block A staff" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={scheduleDrill.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={scheduleDrill.isPending} data-testid="schedule-drill-submit">
            Schedule drill
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
