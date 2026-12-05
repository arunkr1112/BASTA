import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useStaffLookup } from '@/features/staff/hooks';
import { useTransportMutations, useVehicles } from '@/features/transport/hooks';
import { NO_SELECTION, emptyRouteForm, numberFromInput, numberValue, refOrUndefined, routeFormSchema, type RouteFormValues } from '@/features/transport/schemas';
import type { Route } from '@/features/transport/types';

interface RouteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set the dialog edits this route; otherwise it creates one. */
  route?: Route;
}

function toForm(route?: Route): RouteFormValues {
  if (!route) return emptyRouteForm;
  return {
    name: route.name,
    startPoint: route.startPoint,
    endPoint: route.endPoint,
    vehicleId: route.vehicleId ?? NO_SELECTION,
    driverId: route.driverId ?? NO_SELECTION,
    attendantId: route.attendantId ?? NO_SELECTION,
    distanceKm: route.distanceKm,
    active: route.active,
  };
}

export function RouteDialog({ open, onOpenChange, route }: RouteDialogProps) {
  const { createRoute, updateRoute } = useTransportMutations();
  const vehicles = useVehicles();
  const staff = useStaffLookup();
  const form = useForm<RouteFormValues>({ resolver: zodResolver(routeFormSchema), defaultValues: toForm(route) });

  useEffect(() => {
    if (open) form.reset(toForm(route));
  }, [open, route, form]);

  const drivers = useMemo(() => staff.all.filter((s) => s.designation === 'Driver' && s.status !== 'Resigned'), [staff.all]);
  const attendants = useMemo(() => staff.all.filter((s) => s.designation === 'Attendant' && s.status !== 'Resigned'), [staff.all]);
  const pending = createRoute.isPending || updateRoute.isPending;

  const submit = async (v: RouteFormValues) => {
    const input = { ...v, vehicleId: refOrUndefined(v.vehicleId), driverId: refOrUndefined(v.driverId), attendantId: refOrUndefined(v.attendantId) };
    if (route) await updateRoute.mutateAsync({ id: route.id, patch: input });
    else await createRoute.mutateAsync(input);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{route ? 'Edit route' : 'Add route'}</DialogTitle>
          <DialogDescription>Assign a vehicle, driver and attendant. Stops are added from the route's stop list.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="route-form">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Route name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Route 4 — Hazratganj" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="startPoint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start point</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endPoint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End point</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="distanceKm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Distance (km)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step={0.1} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="vehicleId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Vehicle">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_SELECTION}>Unassigned</SelectItem>
                        {(vehicles.data ?? []).map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.regNo} · {v.seats} seats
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
                name="driverId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Driver</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Driver">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_SELECTION}>Unassigned</SelectItem>
                        {drivers.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name}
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
                name="attendantId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Attendant</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Attendant">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_SELECTION}>Unassigned</SelectItem>
                        {attendants.map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
                  <div>
                    <FormLabel>Active</FormLabel>
                    <p className="text-xs text-muted-foreground">Inactive routes are hidden from allocation and tracking.</p>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Route active" />
                  </FormControl>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={pending} data-testid="route-submit">
                {route ? 'Save changes' : 'Create route'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
