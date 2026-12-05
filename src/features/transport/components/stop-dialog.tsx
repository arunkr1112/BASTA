import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTransportMutations } from '@/features/transport/hooks';
import { emptyStopForm, numberFromInput, numberValue, stopFormSchema, type StopFormValues } from '@/features/transport/schemas';
import { FEE_SLABS, SLAB_FEE, type Stop } from '@/features/transport/types';
import { formatINR } from '@/lib/format';

interface StopDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routeId: string;
  routeName: string;
  /** Next free order when creating. */
  nextOrder: number;
  stop?: Stop;
}

function toForm(stop: Stop | undefined, nextOrder: number): StopFormValues {
  if (!stop) return emptyStopForm(nextOrder);
  return { name: stop.name, order: stop.order, pickupTime: stop.pickupTime, dropTime: stop.dropTime, slab: stop.slab, lat: stop.lat, lng: stop.lng };
}

export function StopDialog({ open, onOpenChange, routeId, routeName, nextOrder, stop }: StopDialogProps) {
  const { upsertStop } = useTransportMutations();
  const form = useForm<StopFormValues>({ resolver: zodResolver(stopFormSchema), defaultValues: toForm(stop, nextOrder) });

  useEffect(() => {
    if (open) form.reset(toForm(stop, nextOrder));
  }, [open, stop, nextOrder, form]);

  const submit = async (v: StopFormValues) => {
    await upsertStop.mutateAsync({ ...v, routeId, id: stop?.id });
    onOpenChange(false);
  };

  const slab = form.watch('slab');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{stop ? 'Edit stop' : 'Add stop'}</DialogTitle>
          <DialogDescription>{routeName}. The fee slab sets the monthly transport fee for students boarding here.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="stop-form">
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stop name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Hazratganj Crossing" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="order"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} step={1} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="pickupTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pickup time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dropTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Drop time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="slab"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fee slab</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Fee slab">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {FEE_SLABS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s} · {formatINR(SLAB_FEE[s])}/mo
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>{formatINR(SLAB_FEE[slab])} per month</FormDescription>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="lat"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Latitude</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.0001" min={-90} max={90} placeholder="26.8700" name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lng"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Longitude</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.0001" min={-180} max={180} placeholder="80.9600" name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={upsertStop.isPending} data-testid="stop-submit">
                {stop ? 'Save stop' : 'Add stop'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
