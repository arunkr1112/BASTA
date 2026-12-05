import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useHealthMutations } from '@/features/health/hooks';
import { broadcastFormSchema, emptyBroadcastForm, type BroadcastFormValues } from '@/features/health/schemas';

interface BroadcastAlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Broadcast an emergency alert to the contacts list. Sending is simulated. */
export function BroadcastAlertDialog({ open, onOpenChange }: BroadcastAlertDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Broadcast emergency alert</DialogTitle>
          <DialogDescription>Sent to every emergency contact on file.</DialogDescription>
        </DialogHeader>
        {open ? <BroadcastForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function BroadcastForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { broadcastAlert } = useHealthMutations();

  const form = useForm<z.input<typeof broadcastFormSchema>, unknown, BroadcastFormValues>({
    resolver: zodResolver(broadcastFormSchema),
    defaultValues: emptyBroadcastForm,
  });

  const submit = async (v: BroadcastFormValues) => {
    await broadcastAlert.mutateAsync(v.message);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="broadcast-alert-form">
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="e.g. Fire alarm triggered in Block B, evacuate to the assembly point." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DemoNotice>Sending is simulated — no real calls, SMS or push notifications go out.</DemoNotice>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={broadcastAlert.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" loading={broadcastAlert.isPending} data-testid="broadcast-alert-submit">
            Broadcast alert
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
