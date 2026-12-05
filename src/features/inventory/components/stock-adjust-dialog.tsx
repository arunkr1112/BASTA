import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations } from '@/features/inventory/hooks';
import { emptyStockAdjustForm, stockAdjustSchema, type StockAdjustValues } from '@/features/inventory/schemas';
import type { Item } from '@/features/inventory/types';

interface StockAdjustDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: Item;
}

export function StockAdjustDialog({ open, onOpenChange, item }: StockAdjustDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust stock{item ? ` · ${item.name}` : ''}</DialogTitle>
          <DialogDescription>
            {item ? `Currently ${item.qty} ${item.unit} in stock. Enter a positive number to add, or a negative number to remove.` : 'Pick an item first.'}
          </DialogDescription>
        </DialogHeader>
        {open && item ? <StockAdjustForm key={item.id} item={item} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function StockAdjustForm({ item, onDone }: { item: Item; onDone: () => void }) {
  const { adjustStock } = useInventoryMutations();
  const form = useForm<StockAdjustValues>({
    resolver: zodResolver(stockAdjustSchema),
    defaultValues: emptyStockAdjustForm,
    mode: 'onBlur',
  });

  const delta = form.watch('delta');
  const resulting = item.qty + (Number.isFinite(delta) ? delta : 0);

  const submit = async (values: StockAdjustValues) => {
    await adjustStock.mutateAsync({ id: item.id, delta: values.delta, reason: values.reason });
    form.reset(emptyStockAdjustForm);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="stock-adjust-form">
        <FormField
          control={form.control}
          name="delta"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adjustment</FormLabel>
              <FormControl>
                <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} step={1} />
              </FormControl>
              <FormDescription>{resulting < 0 ? 'This would take stock below zero.' : `New quantity: ${resulting} ${item.unit}`}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Textarea placeholder="e.g. Physical count correction, damaged stock written off…" rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={adjustStock.isPending} disabled={resulting < 0} data-testid="stock-adjust-submit">
            Save adjustment
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
