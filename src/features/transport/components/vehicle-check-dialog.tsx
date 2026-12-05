import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useRoutes, useTransportMutations, useVehicles } from '@/features/transport/hooks';
import { vehicleCheckFormSchema, type VehicleCheckFormValues } from '@/features/transport/schemas';
import { VEHICLE_CHECK_ITEMS } from '@/features/transport/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface VehicleCheckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const defaults = (): VehicleCheckFormValues => ({ vehicleId: '', routeId: '', items: VEHICLE_CHECK_ITEMS.map((label) => ({ label, ok: true })), note: '' });

export function VehicleCheckDialog({ open, onOpenChange }: VehicleCheckDialogProps) {
  const { submitCheck } = useTransportMutations();
  const vehicles = useVehicles();
  const routes = useRoutes();
  const form = useForm<VehicleCheckFormValues>({ resolver: zodResolver(vehicleCheckFormSchema), defaultValues: defaults() });

  useEffect(() => {
    if (open) form.reset(defaults());
  }, [open, form]);

  const items = form.watch('items');
  const issues = items.filter((i) => !i.ok).length;

  // Picking a vehicle pre-selects the route that uses it.
  const vehicleId = form.watch('vehicleId');
  useEffect(() => {
    if (!vehicleId || form.getValues('routeId')) return;
    const r = (routes.data ?? []).find((x) => x.vehicleId === vehicleId);
    if (r) form.setValue('routeId', r.id, { shouldValidate: true });
  }, [vehicleId, routes.data, form]);

  const submit = async (v: VehicleCheckFormValues) => {
    await submitCheck.mutateAsync({ vehicleId: v.vehicleId, routeId: v.routeId, date: DEMO_TODAY_ISO, items: v.items, note: v.note?.trim() || undefined });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record vehicle check</DialogTitle>
          <DialogDescription>Pre-trip safety checklist for today. Untick anything that failed.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="vehicle-check-form">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="vehicleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Vehicle">
                          <SelectValue placeholder="Select vehicle" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(vehicles.data ?? []).map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.regNo}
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
                name="routeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Route</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Route">
                          <SelectValue placeholder="Select route" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(routes.data ?? []).map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Checklist</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {items.map((item, idx) => (
                  <Label key={item.label} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-normal">
                    <Checkbox checked={item.ok} onCheckedChange={(c) => form.setValue(`items.${idx}.ok`, c === true, { shouldDirty: true })} aria-label={item.label} />
                    {item.label}
                  </Label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{issues ? `${issues} item${issues === 1 ? '' : 's'} flagged` : 'All items OK'}</p>
            </fieldset>
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note (optional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} placeholder="e.g. Rear left tyre pressure low, topped up" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitCheck.isPending} data-testid="vehicle-check-submit">
                Submit check
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
