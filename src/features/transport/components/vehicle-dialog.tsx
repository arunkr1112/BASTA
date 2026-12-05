import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useTransportMutations } from '@/features/transport/hooks';
import { emptyVehicleForm, numberFromInput, numberValue, vehicleFormSchema, type VehicleFormValues } from '@/features/transport/schemas';
import type { Vehicle } from '@/features/transport/types';

interface VehicleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle;
}

const VEHICLE_TYPES: Vehicle['type'][] = ['Bus', 'Mini bus', 'Van'];
const VEHICLE_STATUSES: Vehicle['status'][] = ['Active', 'In workshop', 'Retired'];
const DATE_FIELDS: { name: keyof Pick<VehicleFormValues, 'insuranceExpiry' | 'fitnessExpiry' | 'pucExpiry' | 'permitExpiry' | 'lastServiceOn' | 'nextServiceOn'>; label: string }[] = [
  { name: 'insuranceExpiry', label: 'Insurance expiry' },
  { name: 'fitnessExpiry', label: 'Fitness expiry' },
  { name: 'pucExpiry', label: 'PUC expiry' },
  { name: 'permitExpiry', label: 'Permit expiry' },
  { name: 'lastServiceOn', label: 'Last service' },
  { name: 'nextServiceOn', label: 'Next service due' },
];

function toForm(v?: Vehicle): VehicleFormValues {
  if (!v) return emptyVehicleForm;
  return {
    regNo: v.regNo,
    type: v.type,
    seats: v.seats,
    insuranceExpiry: v.insuranceExpiry,
    fitnessExpiry: v.fitnessExpiry,
    pucExpiry: v.pucExpiry,
    permitExpiry: v.permitExpiry,
    lastServiceOn: v.lastServiceOn,
    nextServiceOn: v.nextServiceOn,
    odometerKm: v.odometerKm,
    gpsLinked: v.gpsLinked,
    status: v.status,
  };
}

export function VehicleDialog({ open, onOpenChange, vehicle }: VehicleDialogProps) {
  const { createVehicle, updateVehicle } = useTransportMutations();
  const form = useForm<VehicleFormValues>({ resolver: zodResolver(vehicleFormSchema), defaultValues: toForm(vehicle) });

  useEffect(() => {
    if (open) form.reset(toForm(vehicle));
  }, [open, vehicle, form]);

  const pending = createVehicle.isPending || updateVehicle.isPending;
  const submit = async (v: VehicleFormValues) => {
    if (vehicle) await updateVehicle.mutateAsync({ id: vehicle.id, patch: v });
    else await createVehicle.mutateAsync(v);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{vehicle ? `Edit ${vehicle.regNo}` : 'Add vehicle'}</DialogTitle>
          <DialogDescription>Document expiry dates feed the compliance tracker and dashboard alerts.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="vehicle-form">
            <div className="grid gap-4 sm:grid-cols-4">
              <FormField
                control={form.control}
                name="regNo"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Registration no</FormLabel>
                    <FormControl>
                      <Input placeholder="UP32 AB 4567" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Vehicle type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {VEHICLE_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="seats"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Seats</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} step={1} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {DATE_FIELDS.map((d) => (
                <FormField
                  key={d.name}
                  control={form.control}
                  name={d.name}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{d.label}</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="odometerKm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Odometer (km)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step={1} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Vehicle status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {VEHICLE_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gpsLinked"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
                    <FormLabel>GPS linked</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="GPS linked" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={pending} data-testid="vehicle-submit">
                {vehicle ? 'Save changes' : 'Add vehicle'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
