import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { NumberInput } from '@/features/fees/components/number-input';
import { useFeeHeads, useFeesMutations } from '@/features/fees/hooks';
import { concessionTypeFormSchema, emptyConcessionTypeForm, type ConcessionTypeFormValues } from '@/features/fees/schemas';
import type { ConcessionType } from '@/features/fees/types';

interface ConcessionTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing type to edit; omit to create. */
  type?: ConcessionType;
}

export function ConcessionTypeDialog({ open, onOpenChange, type }: ConcessionTypeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{type ? 'Edit concession type' : 'New concession type'}</DialogTitle>
          <DialogDescription>Discounts and scholarships that can be applied to a student’s fee lines.</DialogDescription>
        </DialogHeader>
        {open ? <ConcessionTypeForm key={type?.id ?? 'new'} type={type} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ConcessionTypeForm({ type, onDone }: { type?: ConcessionType; onDone: () => void }) {
  const heads = useFeeHeads();
  const { upsertConcessionType } = useFeesMutations();
  const form = useForm<ConcessionTypeFormValues>({
    resolver: zodResolver(concessionTypeFormSchema),
    defaultValues: type
      ? { name: type.name, method: type.method, value: type.value, appliesToHeadIds: type.appliesToHeadIds, approver: type.approver, renewable: type.renewable }
      : emptyConcessionTypeForm,
    mode: 'onBlur',
  });
  const method = form.watch('method');

  const submit = async (values: ConcessionTypeFormValues) => {
    await upsertConcessionType.mutateAsync({ ...values, id: type?.id });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="concession-type-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl><Input placeholder="e.g. Sibling discount" autoComplete="off" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            control={form.control}
            name="method"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Method</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="Percent">Percent</SelectItem>
                    <SelectItem value="Fixed">Fixed amount</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{method === 'Percent' ? 'Percent' : 'Amount (₹)'}</FormLabel>
                <FormControl><NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={method === 'Percent' ? 100 : undefined} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="approver"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Approver</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="Auto">Auto-approve</SelectItem>
                    <SelectItem value="Principal">Principal</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="appliesToHeadIds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Applies to fee heads</FormLabel>
              <div className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-2">
                {(heads.data ?? []).map((h) => {
                  const checked = field.value.includes(h.id);
                  return (
                    <label key={h.id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(c) => field.onChange(c === true ? [...field.value, h.id] : field.value.filter((id) => id !== h.id))}
                        aria-label={h.name}
                      />
                      {h.name}
                    </label>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="renewable"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
              <div>
                <FormLabel>Renewable each session</FormLabel>
                <FormDescription>Carries over to the next academic year without a fresh request.</FormDescription>
              </div>
              <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
          <Button type="submit" loading={upsertConcessionType.isPending} data-testid="concession-type-submit">Save</Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
