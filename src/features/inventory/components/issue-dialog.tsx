import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations, useItems } from '@/features/inventory/hooks';
import { emptyStockIssueForm, stockIssueFormSchema, type StockIssueFormValues } from '@/features/inventory/schemas';

interface IssueDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function IssueDialog({ open, onOpenChange }: IssueDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue stock</DialogTitle>
          <DialogDescription>Issue items to a staff member or department. The quantity is deducted from stock immediately.</DialogDescription>
        </DialogHeader>
        {open ? <IssueForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function IssueForm({ onDone }: { onDone: () => void }) {
  const items = useItems();
  const { issueStock } = useInventoryMutations();
  const form = useForm<StockIssueFormValues>({
    resolver: zodResolver(stockIssueFormSchema),
    defaultValues: emptyStockIssueForm,
    mode: 'onBlur',
  });

  const itemId = form.watch('itemId');
  const qty = form.watch('qty');
  const selected = useMemo(() => (items.data ?? []).find((i) => i.id === itemId), [items.data, itemId]);
  const overAvailable = selected ? qty > selected.qty : false;

  const submit = async (values: StockIssueFormValues) => {
    await issueStock.mutateAsync(values);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="issue-form">
        <FormField
          control={form.control}
          name="itemId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Item</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an item" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {(items.data ?? []).map((it) => (
                    <SelectItem key={it.id} value={it.id}>
                      {it.name} · {it.qty} {it.unit} available
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="qty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quantity</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={1} step={1} />
                </FormControl>
                {selected ? <FormDescription className={overAvailable ? 'text-destructive' : undefined}>{selected.qty} {selected.unit} in stock</FormDescription> : null}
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
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="issuedTo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Issued to</FormLabel>
                <FormControl>
                  <Input placeholder="Name of staff/teacher" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="department"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Department</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Science Lab" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={issueStock.isPending} disabled={overAvailable} data-testid="issue-submit">
            Issue stock
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
