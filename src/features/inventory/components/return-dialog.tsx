import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations } from '@/features/inventory/hooks';
import { emptyStockReturnForm, stockReturnSchema, type StockReturnValues } from '@/features/inventory/schemas';
import type { StockIssue } from '@/features/inventory/types';

interface ReturnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  issue?: StockIssue;
  itemName?: string;
}

export function ReturnDialog({ open, onOpenChange, issue, itemName }: ReturnDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Record return{itemName ? ` · ${itemName}` : ''}</DialogTitle>
          <DialogDescription>Returned quantity is added back to stock.</DialogDescription>
        </DialogHeader>
        {open && issue ? <ReturnForm key={issue.id} issue={issue} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReturnForm({ issue, onDone }: { issue: StockIssue; onDone: () => void }) {
  const { returnStock } = useInventoryMutations();
  const outstanding = issue.qty - issue.returnedQty;
  const form = useForm<StockReturnValues>({
    resolver: zodResolver(stockReturnSchema),
    defaultValues: { qty: Math.max(1, outstanding) } satisfies StockReturnValues,
    mode: 'onBlur',
  });

  const qty = form.watch('qty');
  const overOutstanding = qty > outstanding;

  const submit = async (values: StockReturnValues) => {
    await returnStock.mutateAsync({ id: issue.id, qty: values.qty });
    form.reset(emptyStockReturnForm);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="return-form">
        <FormField
          control={form.control}
          name="qty"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Quantity returned</FormLabel>
              <FormControl>
                <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} max={outstanding} step={1} />
              </FormControl>
              <FormDescription className={overOutstanding ? 'text-destructive' : undefined}>{outstanding} of {issue.qty} still outstanding</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={returnStock.isPending} disabled={overOutstanding || outstanding <= 0} data-testid="return-submit">
            Record return
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
