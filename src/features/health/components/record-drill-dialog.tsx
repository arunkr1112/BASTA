import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { NumberInput } from '@/features/health/components/number-input';
import { useHealthMutations } from '@/features/health/hooks';
import { completeDrillFormSchema, emptyCompleteDrillForm, type CompleteDrillFormValues } from '@/features/health/schemas';
import type { Drill } from '@/features/health/types';

interface RecordDrillDialogProps {
  drill?: Drill;
  onOpenChange: (open: boolean) => void;
}

const RESULTS = completeDrillFormSchema.shape.result.options;

/** Record the outcome of a scheduled drill. */
export function RecordDrillDialog({ drill, onOpenChange }: RecordDrillDialogProps) {
  return (
    <Dialog open={!!drill} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record drill result</DialogTitle>
          <DialogDescription>{drill ? `${drill.type} · ${drill.participants}` : ''}</DialogDescription>
        </DialogHeader>
        {drill ? (
          <RecordDrillForm key={drill.id} drillId={drill.id} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function RecordDrillForm({ drillId, onDone, onCancel }: { drillId: string; onDone: () => void; onCancel: () => void }) {
  const { completeDrill } = useHealthMutations();

  const form = useForm<z.input<typeof completeDrillFormSchema>, unknown, CompleteDrillFormValues>({
    resolver: zodResolver(completeDrillFormSchema),
    defaultValues: emptyCompleteDrillForm,
  });

  const submit = async (v: CompleteDrillFormValues) => {
    await completeDrill.mutateAsync({ id: drillId, patch: v });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="record-drill-form">
        <FormField
          control={form.control}
          name="durationMins"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Duration (minutes)</FormLabel>
              <FormControl>
                <NumberInput value={field.value as number} onChange={field.onChange} min={1} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="result"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Result</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="record-drill-result">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {RESULTS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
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
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (optional)</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder="Anything to improve for next time" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={completeDrill.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={completeDrill.isPending} data-testid="record-drill-submit">
            Save result
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
