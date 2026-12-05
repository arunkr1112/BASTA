import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCommunicationMutations } from '@/features/communication/hooks';
import { emptyTemplateForm, extractVariables, templateFormSchema, templateToForm, type TemplateFormValues } from '@/features/communication/schemas';
import { CHANNELS, type MessageTemplate } from '@/features/communication/types';

interface TemplateFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: MessageTemplate;
}

export function TemplateFormDialog({ open, onOpenChange, template }: TemplateFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{template ? 'Edit template' : 'New template'}</DialogTitle>
          <DialogDescription>Use {'{placeholders}'} such as {'{student}'} or {'{amount}'}; they are detected automatically.</DialogDescription>
        </DialogHeader>
        {open ? <TemplateForm key={template?.id ?? 'new'} template={template} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function TemplateForm({ template, onDone }: { template?: MessageTemplate; onDone: () => void }) {
  const { upsertTemplate } = useCommunicationMutations();
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema),
    defaultValues: template ? templateToForm(template) : emptyTemplateForm,
    mode: 'onBlur',
  });
  const body = form.watch('body');
  const channel = form.watch('channel');
  const variables = extractVariables(body);

  const submit = async (v: TemplateFormValues) => {
    await upsertTemplate.mutateAsync({
      id: template?.id,
      name: v.name.trim(),
      channel: v.channel,
      body: v.body.trim(),
      dltApproved: v.channel === 'SMS' ? v.dltApproved : true,
      variables: extractVariables(v.body),
    });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="template-form">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Exam reminder" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="channel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Channel</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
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
        </div>
        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Text</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="Dear parent, {student} …" {...field} />
              </FormControl>
              <FormDescription>{variables.length ? `Variables: ${variables.map((v) => `{${v}}`).join(', ')}` : 'No variables yet.'}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {channel === 'SMS' ? (
          <FormField
            control={form.control}
            name="dltApproved"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between gap-4 rounded-lg border border-line px-3 py-2">
                <div>
                  <FormLabel>DLT approved</FormLabel>
                  <FormDescription>Registered on the telecom DLT portal. Unapproved SMS templates cannot be sent.</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="DLT approved" />
                </FormControl>
              </FormItem>
            )}
          />
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={upsertTemplate.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={upsertTemplate.isPending} data-testid="template-submit">
            {template ? 'Save changes' : 'Create template'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
