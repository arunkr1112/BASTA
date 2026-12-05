import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { NumberInput } from '@/features/inventory/components/number-input';
import { useInventoryMutations, useItems, useVendors } from '@/features/inventory/hooks';
import { emptyPurchaseOrderForm, purchaseOrderFormSchema, type PoLineDraft, type PurchaseOrderFormValues } from '@/features/inventory/schemas';
import { formatINR } from '@/lib/format';

interface PurchaseOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PurchaseOrderDialog({ open, onOpenChange }: PurchaseOrderDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create purchase order</DialogTitle>
          <DialogDescription>Pick a vendor and add items to order. A PO number is assigned automatically.</DialogDescription>
        </DialogHeader>
        {open ? <PurchaseOrderForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function PurchaseOrderForm({ onDone }: { onDone: () => void }) {
  const items = useItems();
  const vendors = useVendors();
  const { createPurchaseOrder } = useInventoryMutations();
  const [lines, setLines] = useState<PoLineDraft[]>([]);
  const [lineError, setLineError] = useState<string>();

  const form = useForm<PurchaseOrderFormValues>({
    resolver: zodResolver(purchaseOrderFormSchema),
    defaultValues: emptyPurchaseOrderForm,
    mode: 'onBlur',
  });

  const total = lines.reduce((a, l) => a + l.qty * l.price, 0);

  const addLine = () => {
    const first = (items.data ?? [])[0];
    if (!first) return;
    setLines((prev) => [...prev, { itemId: first.id, name: first.name, qty: 1, price: first.unitPrice }]);
    setLineError(undefined);
  };

  const updateLine = (index: number, patch: Partial<PoLineDraft>) => {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  };

  const setLineItem = (index: number, itemId: string) => {
    const item = (items.data ?? []).find((i) => i.id === itemId);
    if (!item) return;
    updateLine(index, { itemId: item.id, name: item.name, price: item.unitPrice });
  };

  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const submit = async (values: PurchaseOrderFormValues) => {
    if (lines.length === 0) {
      setLineError('Add at least one line item');
      return;
    }
    await createPurchaseOrder.mutateAsync({ vendorId: values.vendorId, lines, note: values.note || undefined });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="purchase-order-form">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="vendorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vendor</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a vendor" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(vendors.data ?? []).map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name}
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
            name="note"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Note (optional)</FormLabel>
                <FormControl>
                  <Textarea rows={1} className="min-h-10" placeholder="Internal note" {...field} value={field.value ?? ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Line items</span>
            <Button type="button" variant="outline" size="sm" onClick={addLine} disabled={!items.data?.length}>
              <Plus /> Add line
            </Button>
          </div>

          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line-2 px-3 py-6 text-center text-sm text-muted-foreground">No line items yet. Add one to start the order.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {lines.map((line, index) => (
                <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border border-line p-2">
                  <div className="min-w-[180px] flex-1">
                    <label className="mb-1 block text-xs text-muted-foreground">Item</label>
                    <Select value={line.itemId} onValueChange={(v) => setLineItem(index, v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(items.data ?? []).map((i) => (
                          <SelectItem key={i.id} value={i.id}>
                            {i.name} · {i.code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    <label className="mb-1 block text-xs text-muted-foreground">Qty</label>
                    <NumberInput value={line.qty} onChange={(v) => updateLine(index, { qty: v })} min={1} step={1} />
                  </div>
                  <div className="w-28">
                    <label className="mb-1 block text-xs text-muted-foreground">Price (₹)</label>
                    <NumberInput value={line.price} onChange={(v) => updateLine(index, { price: v })} min={0} step={1} />
                  </div>
                  <div className="w-28 text-right text-sm">
                    <div className="mb-1 text-xs text-muted-foreground">Line total</div>
                    <span className="tabular font-medium">{formatINR(line.qty * line.price)}</span>
                  </div>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove line" onClick={() => removeLine(index)}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {lineError ? <p className="text-xs text-destructive">{lineError}</p> : null}

          <div className="flex items-center justify-end gap-2 border-t border-line pt-3 text-sm">
            <span className="text-muted-foreground">Order total</span>
            <span className="font-display text-lg font-semibold tabular">{formatINR(total)}</span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={createPurchaseOrder.isPending} data-testid="purchase-order-submit">
            Create PO
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
