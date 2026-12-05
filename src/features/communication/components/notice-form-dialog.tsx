import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useApprovalMutations } from '@/features/approvals/hooks';
import { AudiencePicker, useAudienceLabel } from '@/features/communication/components/audience-picker';
import { useAudienceSize, useCommunicationMutations } from '@/features/communication/hooks';
import { emptyNoticeForm, NOTICE_CATEGORIES, noticeFormSchema, noticeToForm, type NoticeFormValues } from '@/features/communication/schemas';
import { CHANNELS, type Notice } from '@/features/communication/types';

interface NoticeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the dialog edits this notice (Draft/Scheduled only). */
  notice?: Notice;
}

export function NoticeFormDialog({ open, onOpenChange, notice }: NoticeFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{notice ? 'Edit notice' : 'Create notice'}</DialogTitle>
          <DialogDescription>
            {notice
              ? 'Update the text, audience or channels before it goes out.'
              : 'Drafts stay private until you publish. Pick a future date to schedule, or send it for approval first.'}
          </DialogDescription>
        </DialogHeader>
        {open ? <NoticeForm key={notice?.id ?? 'new'} notice={notice} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function NoticeForm({ notice, onDone }: { notice?: Notice; onDone: () => void }) {
  const { createNotice, updateNotice } = useCommunicationMutations();
  const approvals = useApprovalMutations();
  const label = useAudienceLabel();
  const form = useForm<NoticeFormValues>({
    resolver: zodResolver(noticeFormSchema),
    defaultValues: notice ? noticeToForm(notice) : emptyNoticeForm,
    mode: 'onBlur',
  });
  const audience = form.watch('audience');
  const size = useAudienceSize(/^(class|section):$/.test(audience) ? undefined : audience);
  const pending = createNotice.isPending || updateNotice.isPending || approvals.create.isPending;

  const submit = async (v: NoticeFormValues) => {
    const base = { title: v.title.trim(), body: v.body.trim(), category: v.category, audience: v.audience, channels: v.channels, publishOn: v.publishOn };
    const needsApproval = v.requiresApproval && (!notice || notice.status !== 'Pending approval');
    let id = notice?.id;
    if (notice) {
      await updateNotice.mutateAsync({ id: notice.id, patch: needsApproval ? { ...base, status: 'Pending approval' } : base });
    } else {
      const created = await createNotice.mutateAsync(v.requiresApproval ? { ...base, status: 'Pending approval' } : base);
      id = created.id;
    }
    if (needsApproval && id) {
      await approvals.create.mutateAsync({
        type: 'Notice',
        title: `Notice: ${base.title}`,
        detail: `${v.category} notice to ${label(v.audience)} via ${v.channels.join(', ')} on ${v.publishOn}`,
        ref: { module: 'communication.notice', id },
        priority: v.category === 'Urgent' ? 'High' : 'Normal',
      });
    }
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="notice-form">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Winter break schedule" autoComplete="off" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="body"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notice text</FormLabel>
              <FormControl>
                <Textarea rows={5} placeholder="What parents, students or staff need to know" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {NOTICE_CATEGORIES.map((c) => (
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
            name="publishOn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Publish on</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormDescription>A future date schedules the notice.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="audience"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Audience</FormLabel>
              <AudiencePicker value={field.value} onChange={field.onChange} />
              <FormDescription>{size.data !== undefined ? `${size.data} recipient${size.data === 1 ? '' : 's'}` : 'Choose who should receive this notice.'}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="channels"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Channels</FormLabel>
              <div className="flex flex-wrap gap-4">
                {CHANNELS.map((c) => {
                  const checked = field.value.includes(c);
                  return (
                    <label key={c} className="flex items-center gap-2 text-sm">
                      <Checkbox checked={checked} onCheckedChange={(v) => field.onChange(v ? [...field.value, c] : field.value.filter((x) => x !== c))} aria-label={c} />
                      {c}
                    </label>
                  );
                })}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        {!notice || notice.status === 'Draft' || notice.status === 'Scheduled' ? (
          <FormField
            control={form.control}
            name="requiresApproval"
            render={({ field }) => (
              <FormItem>
                <label className="flex items-start gap-2 text-sm">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <span>
                    <span className="font-medium">Send for approval before publishing</span>
                    <FormDescription>Creates an approval request for the Principal; the notice stays unpublished until it is approved.</FormDescription>
                  </span>
                </label>
              </FormItem>
            )}
          />
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending} data-testid="notice-submit">
            {notice ? 'Save changes' : 'Save notice'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
