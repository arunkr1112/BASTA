import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Siren } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useTransportIncidents, useTransportMutations } from '@/features/transport/hooks';
import { MobilePage, PhoneCard } from '@/layouts/mobile-page';
import { formatDateTime } from '@/lib/format';

import { TODAY, useDriverContext } from '../lib';

const ISSUE_TYPES = ['Delay', 'Breakdown', 'Misbehaviour', 'Other'] as const;
const SEVERITIES = ['Low', 'Medium', 'High'] as const;

const issueFormSchema = z.object({
  type: z.enum(ISSUE_TYPES),
  severity: z.enum(SEVERITIES),
  description: z.string().min(5, 'Describe what happened (at least 5 characters)'),
});
type IssueFormValues = z.infer<typeof issueFormSchema>;

function nowHHMM(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function DriverSosPage() {
  const ctx = useDriverContext();
  const incidents = useTransportIncidents();
  const { reportIncident } = useTransportMutations();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const form = useForm<IssueFormValues>({ resolver: zodResolver(issueFormSchema), defaultValues: { type: 'Delay', severity: 'Low', description: '' } });

  if (ctx.isLoading || incidents.isLoading) return <MobilePage title="SOS" back><PageSkeleton /></MobilePage>;
  if (ctx.isError || incidents.isError) return <MobilePage title="SOS" back><ErrorState onRetry={() => { ctx.refetch(); void incidents.refetch(); }} /></MobilePage>;
  if (!ctx.route) return <MobilePage title="SOS" back><EmptyState title="No route assigned" /></MobilePage>;

  const mine = [...(incidents.data ?? [])].filter((i) => i.routeId === ctx.route!.id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));

  const sendSos = async () => {
    await reportIncident.mutateAsync({
      routeId: ctx.route!.id,
      date: TODAY,
      time: nowHHMM(),
      type: 'SOS',
      description: 'Emergency SOS triggered by the driver.',
      severity: 'High',
      sos: true,
    });
    setConfirmOpen(false);
  };

  const submitIssue = async (v: IssueFormValues) => {
    await reportIncident.mutateAsync({ routeId: ctx.route!.id, date: TODAY, time: nowHHMM(), type: v.type, description: v.description, severity: v.severity, sos: false });
    form.reset({ type: 'Delay', severity: 'Low', description: '' });
  };

  return (
    <MobilePage title="SOS" subtitle={ctx.route.name} back>
      <Button variant="destructive" className="h-20 w-full text-lg" onClick={() => setConfirmOpen(true)} data-testid="sos-button">
        <Siren className="size-6" /> SOS — Emergency
      </Button>

      <PhoneCard title="Report an issue">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submitIssue)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="h-11 w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ISSUE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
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
              name="severity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Severity</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="h-11 w-full">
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
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>What happened?</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" loading={reportIncident.isPending} data-testid="issue-submit">
              <AlertTriangle /> Send report
            </Button>
          </form>
        </Form>
      </PhoneCard>

      <PhoneCard title="Recent incidents">
        {mine.length === 0 ? (
          <EmptyState compact title="No incidents reported" />
        ) : (
          <ul className="divide-y divide-line">
            {mine.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">
                    {i.type} {i.sos ? '· SOS' : ''}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {formatDateTime(`${i.date}T${i.time}`)} · {i.description}
                  </div>
                </div>
                <StatusBadge status={i.status} />
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Send emergency SOS?"
        description="This immediately alerts the Transport In-charge and the Principal with your route and current stop. Only use this in a genuine emergency."
        confirmLabel="Send SOS"
        destructive
        loading={reportIncident.isPending}
        onConfirm={sendSos}
      />
    </MobilePage>
  );
}
