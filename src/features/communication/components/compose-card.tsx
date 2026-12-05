import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AudiencePicker, useAudienceLabel } from '@/features/communication/components/audience-picker';
import { useAudienceSize, useCommunicationMutations, useCredits, useTemplates } from '@/features/communication/hooks';
import { composeSchema, emptyComposeForm, type ComposeValues } from '@/features/communication/schemas';
import { CHANNELS, type Channel } from '@/features/communication/types';
import { formatNumber } from '@/lib/format';

const CUSTOM = '__custom__';
const DEFAULT_VARIABLES = ['student', 'class', 'amount', 'date', 'time', 'link'];
const SMS_SEGMENT = 160;

interface ComposeCardProps {
  /** Optional prefill, e.g. from an event's "Send invitations" link. */
  initial?: Partial<ComposeValues>;
}

export function ComposeCard({ initial }: ComposeCardProps) {
  const templates = useTemplates();
  const credits = useCredits();
  const { sendMessage } = useCommunicationMutations();
  const label = useAudienceLabel();
  const [confirm, setConfirm] = useState(false);

  const form = useForm<ComposeValues>({
    resolver: zodResolver(composeSchema),
    defaultValues: { ...emptyComposeForm, ...initial },
    mode: 'onBlur',
  });
  const channel = form.watch('channel');
  const templateId = form.watch('templateId');
  const body = form.watch('body');
  const audience = form.watch('audience');

  const forChannel = useMemo(() => (templates.data ?? []).filter((t) => t.channel === channel), [templates.data, channel]);
  const template = forChannel.find((t) => t.id === templateId);
  const size = useAudienceSize(/^(class|section):$/.test(audience) ? undefined : audience);
  const recipients = size.data ?? 0;

  const available = channel === 'SMS' ? credits.data?.sms : channel === 'WhatsApp' ? credits.data?.whatsapp : undefined;
  const shortfall = available !== undefined && recipients > available;
  const variables = template?.variables.length ? template.variables : DEFAULT_VARIABLES;
  const segments = channel === 'SMS' ? Math.max(1, Math.ceil(body.length / SMS_SEGMENT)) : 1;

  const pickTemplate = (id: string) => {
    form.setValue('templateId', id === CUSTOM ? '' : id);
    const t = forChannel.find((x) => x.id === id);
    if (t) form.setValue('body', t.body, { shouldValidate: true });
  };
  const insertVariable = (v: string) => {
    form.setValue('body', `${body}${body && !body.endsWith(' ') ? ' ' : ''}{${v}}`, { shouldValidate: true });
  };

  const send = async () => {
    const v = form.getValues();
    await sendMessage.mutateAsync({ channel: v.channel, templateId: v.templateId || undefined, body: v.body.trim(), audience: v.audience });
    form.reset({ ...emptyComposeForm, channel: v.channel, audience: v.audience });
  };

  return (
    <Section title="Compose" description="Pick a channel and template, personalise the text, then choose who receives it.">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(() => setConfirm(true))} className="space-y-4" noValidate data-testid="compose-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="channel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Channel</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v as Channel);
                      form.setValue('templateId', '');
                    }}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="compose-channel">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CHANNELS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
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
              name="templateId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template</FormLabel>
                  <Select value={field.value || CUSTOM} onValueChange={pickTemplate}>
                    <FormControl>
                      <SelectTrigger data-testid="compose-template">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={CUSTOM}>Custom message</SelectItem>
                      {forChannel.map((t) => (
                        <SelectItem key={t.id} value={t.id} disabled={channel === 'SMS' && !t.dltApproved}>
                          <span className="flex items-center gap-2">
                            {t.name}
                            {t.channel === 'SMS' ? <Badge variant={t.dltApproved ? 'success' : 'warning'}>{t.dltApproved ? 'DLT' : 'DLT pending'}</Badge> : null}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {channel === 'SMS' ? 'Only DLT-approved SMS templates can be sent — TRAI rules block unregistered content.' : 'Templates pre-fill the text; you can still edit it.'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="body"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <FormControl>
                  <Textarea rows={4} placeholder="Type your message" data-testid="compose-body" {...field} />
                </FormControl>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Insert:</span>
                  {variables.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="rounded-md border border-line bg-paper-2 px-2 py-0.5 font-mono text-xs hover:bg-muted"
                      aria-label={`Insert ${v} placeholder`}
                    >
                      {`{${v}}`}
                    </button>
                  ))}
                  <span className="ml-auto text-xs text-muted-foreground tabular">
                    {body.length} chars{channel === 'SMS' ? ` · ${segments} SMS segment${segments === 1 ? '' : 's'}` : ''}
                  </span>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="audience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Send to</FormLabel>
                <AudiencePicker value={field.value} onChange={field.onChange} />
                <FormDescription>
                  {size.isFetching ? 'Counting recipients…' : size.data !== undefined ? `${formatNumber(size.data)} recipient${size.data === 1 ? '' : 's'}` : 'Choose an audience to see the recipient count.'}
                  {channel === 'SMS' && size.data ? ` · ${formatNumber(size.data * segments)} credits needed` : ''}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {shortfall ? (
            <div className="flex items-start gap-2 rounded-lg bg-red-soft px-3 py-2 text-sm text-destructive" role="alert">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Not enough {channel} credits: {formatNumber(available ?? 0)} available, {formatNumber(recipients)} needed. Top up before sending.
              </span>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={!recipients || shortfall} data-testid="compose-send">
              <Send /> Send
            </Button>
          </div>
        </form>
      </Form>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Send ${channel} to ${formatNumber(recipients)} recipient${recipients === 1 ? '' : 's'}?`}
        description={
          <>
            {label(audience)} · {template ? template.name : 'Custom message'}
            {channel === 'SMS' ? ` · ${formatNumber(recipients * segments)} credits will be used.` : ''}
            <span className="mt-2 block rounded-md bg-paper-2 p-2 text-xs whitespace-pre-wrap text-foreground">{body}</span>
          </>
        }
        confirmLabel="Send now"
        loading={sendMessage.isPending}
        onConfirm={send}
      />
    </Section>
  );
}
