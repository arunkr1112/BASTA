import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { NumberInput } from '@/features/fees/components/number-input';
import { useFeesMutations } from '@/features/fees/hooks';
import { emptyFeeHeadForm, feeHeadFormSchema, type FeeHeadFormValues } from '@/features/fees/schemas';
import { FEE_FREQUENCIES, type FeeHead } from '@/features/fees/types';

interface FeeHeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  head?: FeeHead;
  /** Suggested order for a new head (last + 1). */
  nextOrder?: number;
}

export function FeeHeadDialog({ open, onOpenChange, head, nextOrder }: FeeHeadDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{head ? 'Edit fee head' : 'New fee head'}</DialogTitle>
          <DialogDescription>A fee head is a billable item such as tuition or transport.</DialogDescription>
        </DialogHeader>
        {open ? <FeeHeadForm key={head?.id ?? 'new'} head={head} nextOrder={nextOrder} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function FeeHeadForm({ head, nextOrder, onDone }: { head?: FeeHead; nextOrder?: number; onDone: () => void }) {
  const { createHead, updateHead } = useFeesMutations();
  const form = useForm<FeeHeadFormValues>({
    resolver: zodResolver(feeHeadFormSchema),
    defaultValues: head
      ? { name: head.name, frequency: head.frequency, taxable: head.taxable, refundable: head.refundable, order: head.order }
      : { ...emptyFeeHeadForm, order: nextOrder ?? 1 },
    mode: 'onBlur',
  });
  const pending = createHead.isPending || updateHead.isPending;

  const submit = async (values: FeeHeadFormValues) => {
    if (head) await updateHead.mutateAsync({ id: head.id, patch: values });
    else await createHead.mutateAsync(values);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="fee-head-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl><Input placeholder="e.g. Lab fee" autoComplete="off" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Frequency</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    {FEE_FREQUENCIES.map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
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
                <FormControl><NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} step={1} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="taxable"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
                <div>
                  <FormLabel>Taxable</FormLabel>
                  <FormDescription>GST applies on this head.</FormDescription>
                </div>
                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="refundable"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
                <div>
                  <FormLabel>Refundable</FormLabel>
                  <FormDescription>Can be refunded on withdrawal.</FormDescription>
                </div>
                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
          <Button type="submit" loading={pending} data-testid="fee-head-submit">Save</Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
