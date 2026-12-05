import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useRoutes, useTransportMutations } from '@/features/transport/hooks';
import { emptyIncidentForm, incidentFormSchema, type IncidentFormValues } from '@/features/transport/schemas';
import type { TransportIncident } from '@/features/transport/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface IncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRouteId?: string;
}

const INCIDENT_TYPES: TransportIncident['type'][] = ['Delay', 'Breakdown', 'Accident', 'Misbehaviour', 'SOS', 'Other'];
const SEVERITIES: TransportIncident['severity'][] = ['Low', 'Medium', 'High'];

export function IncidentDialog({ open, onOpenChange, defaultRouteId }: IncidentDialogProps) {
  const { reportIncident } = useTransportMutations();
  const routes = useRoutes();
  const form = useForm<IncidentFormValues>({ resolver: zodResolver(incidentFormSchema), defaultValues: { ...emptyIncidentForm(DEMO_TODAY_ISO), routeId: defaultRouteId ?? '' } });

  useEffect(() => {
    if (open) form.reset({ ...emptyIncidentForm(DEMO_TODAY_ISO), routeId: defaultRouteId ?? '' });
  }, [open, defaultRouteId, form]);

  const sos = form.watch('sos');

  const submit = async (v: IncidentFormValues) => {
    await reportIncident.mutateAsync(v);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Report incident</DialogTitle>
          <DialogDescription>Logged against the route and visible to the Transport In-charge.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="incident-form">
            <FormField
              control={form.control}
              name="routeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Route</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger aria-label="Route">
                        <SelectValue placeholder="Select a route" />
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
            <div className="grid gap-4 sm:grid-cols-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl>
                      <Input type="date" max={DEMO_TODAY_ISO} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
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
                        <SelectTrigger aria-label="Incident type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {INCIDENT_TYPES.map((t) => (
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
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Severity</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger aria-label="Severity">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SEVERITIES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What happened</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="Location, students involved, action taken" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sos"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-3 rounded-lg border border-line px-3 py-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} aria-label="Raise SOS" />
                  </FormControl>
                  <div>
                    <FormLabel>Raise SOS alert</FormLabel>
                    <p className="text-xs text-muted-foreground">Flags the Transport In-charge and Principal immediately.</p>
                  </div>
                </FormItem>
              )}
            />
            {sos ? <DemoNotice>SOS alerts are simulated. In production this pushes an SMS/app notification; here it is recorded in the audit log only.</DemoNotice> : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant={sos ? 'destructive' : 'default'} loading={reportIncident.isPending} data-testid="incident-submit">
                {sos ? 'Send SOS' : 'Submit report'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
