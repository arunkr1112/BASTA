import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StudentSearch } from '@/features/inventory/components/student-search';
import { useInventoryMutations, useShopItems } from '@/features/inventory/hooks';
import { emptySaleForm, SALE_MODES, saleFormSchema, type SaleFormValues, type SaleLineDraft } from '@/features/inventory/schemas';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { formatINR } from '@/lib/format';

interface SaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SaleDialog({ open, onOpenChange }: SaleDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New sale</DialogTitle>
          <DialogDescription>Record a shop counter sale. Stock is deducted immediately.</DialogDescription>
        </DialogHeader>
        {open ? <SaleForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function SaleForm({ onDone }: { onDone: () => void }) {
  const shopItems = useShopItems();
  const { sell } = useInventoryMutations();
  const lookup = useAcademicsLookup();
  const [lines, setLines] = useState<SaleLineDraft[]>([]);
  const [lineError, setLineError] = useState<string>();
  const [customerType, setCustomerType] = useState<'walkin' | 'student'>('walkin');
  const [student, setStudent] = useState<{ id: string; name: string; sectionId: string }>();

  const form = useForm<SaleFormValues>({
    resolver: zodResolver(saleFormSchema),
    defaultValues: emptySaleForm,
    mode: 'onBlur',
  });

  const total = lines.reduce((a, l) => a + l.qty * l.price, 0);
  const available = (shopItems.data ?? []).filter((i) => i.stock > 0);

  const addLine = () => {
    const first = available.find((i) => !lines.some((l) => l.shopItemId === i.id));
    if (!first) return;
    setLines((prev) => [...prev, { shopItemId: first.id, name: first.size ? `${first.name} (${first.size})` : first.name, qty: 1, price: first.price, maxStock: first.stock }]);
    setLineError(undefined);
  };

  const updateLine = (index: number, patch: Partial<SaleLineDraft>) => {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  };

  const setLineItem = (index: number, shopItemId: string) => {
    const item = (shopItems.data ?? []).find((i) => i.id === shopItemId);
    if (!item) return;
    updateLine(index, { shopItemId: item.id, name: item.size ? `${item.name} (${item.size})` : item.name, price: item.price, maxStock: item.stock, qty: Math.min(1, item.stock) });
  };

  const removeLine = (index: number) => setLines((prev) => prev.filter((_, i) => i !== index));

  const selectStudent = (s: { id: string; name: string; sectionId: string }) => {
    setStudent(s);
    form.setValue('studentId', s.id);
    form.setValue('customerName', s.name, { shouldValidate: true });
  };

  const clearStudent = () => {
    setStudent(undefined);
    form.setValue('studentId', undefined);
    form.setValue('customerName', '', { shouldValidate: true });
  };

  const submit = async (values: SaleFormValues) => {
    if (lines.length === 0) {
      setLineError('Add at least one item');
      return;
    }
    await sell.mutateAsync({ studentId: values.studentId, customerName: values.customerName, lines: lines.map((l) => ({ shopItemId: l.shopItemId, qty: l.qty })), mode: values.mode });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="sale-form">
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={customerType === 'walkin' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setCustomerType('walkin');
                clearStudent();
              }}
            >
              Walk-in
            </Button>
            <Button
              type="button"
              variant={customerType === 'student' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCustomerType('student')}
            >
              Student
            </Button>
          </div>

          {customerType === 'walkin' ? (
            <FormField
              control={form.control}
              name="customerName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Walk-in customer" autoComplete="off" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : student ? (
            <div className="flex items-center justify-between rounded-lg border border-line bg-card px-3 py-2">
              <PersonCell name={student.name} sub={lookup.sectionLabel(student.sectionId)} />
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Change student" onClick={clearStudent}>
                <X />
              </Button>
            </div>
          ) : (
            <StudentSearch onSelect={(s) => selectStudent({ id: s.id, name: s.name, sectionId: s.sectionId })} />
          )}
          {customerType === 'student' && form.formState.errors.customerName ? (
            <p className="text-xs text-destructive">{form.formState.errors.customerName.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Items</span>
            <Button type="button" variant="outline" size="sm" onClick={addLine} disabled={lines.length >= available.length}>
              <Plus /> Add item
            </Button>
          </div>

          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line-2 px-3 py-6 text-center text-sm text-muted-foreground">No items added yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {lines.map((line, index) => (
                <div key={index} className="flex flex-wrap items-end gap-2 rounded-lg border border-line p-2">
                  <div className="min-w-[180px] flex-1">
                    <label className="mb-1 block text-xs text-muted-foreground">Item</label>
                    <Select value={line.shopItemId} onValueChange={(v) => setLineItem(index, v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {available.map((i) => (
                          <SelectItem key={i.id} value={i.id}>
                            {i.size ? `${i.name} (${i.size})` : i.name} · {i.stock} left
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24">
                    <label className="mb-1 block text-xs text-muted-foreground">Qty</label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={line.maxStock}
                      value={line.qty}
                      onChange={(e) => updateLine(index, { qty: Math.max(1, Math.min(line.maxStock, Number(e.target.value) || 1)) })}
                    />
                  </div>
                  <div className="w-28 text-right text-sm">
                    <div className="mb-1 text-xs text-muted-foreground">Line total</div>
                    <span className="tabular font-medium">{formatINR(line.qty * line.price)}</span>
                  </div>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove item" onClick={() => removeLine(index)}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          )}
          {lineError ? <p className="text-xs text-destructive">{lineError}</p> : null}

          <div className="flex items-center justify-end gap-2 border-t border-line pt-3 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-display text-lg font-semibold tabular">{formatINR(total)}</span>
          </div>
        </div>

        <FormField
          control={form.control}
          name="mode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment mode</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {SALE_MODES.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={sell.isPending} data-testid="sale-submit">
            Complete sale
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
