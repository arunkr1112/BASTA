import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useHealthMutations } from '@/features/health/hooks';
import { checkInFormSchema, emptyCheckInForm, type CheckInFormValues } from '@/features/health/schemas';

interface CheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PURPOSES = checkInFormSchema.shape.purpose.options;

/** Issue a gate pass and check a visitor into campus. */
export function CheckInDialog({ open, onOpenChange }: CheckInDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Check in a visitor</DialogTitle>
          <DialogDescription>Issues a gate pass and records the visitor as on campus.</DialogDescription>
        </DialogHeader>
        {open ? <CheckInForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CheckInForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { checkIn } = useHealthMutations();

  const form = useForm<z.input<typeof checkInFormSchema>, unknown, CheckInFormValues>({
    resolver: zodResolver(checkInFormSchema),
    defaultValues: emptyCheckInForm,
  });

  const submit = async (v: CheckInFormValues) => {
    await checkIn.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="check-in-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Visitor name</FormLabel>
              <FormControl>
                <Input placeholder="Full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="phoneLast4"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone (last 4 digits)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 4821" maxLength={4} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="toMeet"
            render={({ field }) => (
              <FormItem>
                <FormLabel>To meet</FormLabel>
                <FormControl>
                  <Input placeholder="Staff member or student" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="purpose"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Purpose of visit</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="check-in-purpose">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PURPOSES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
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
          name="preApproved"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border border-line px-3 py-2.5">
              <FormLabel className="cursor-pointer">Pre-approved visit</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="idVerified"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border border-line px-3 py-2.5">
              <FormLabel className="cursor-pointer">Photo ID verified</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <DemoNotice>Gate barcode scanning and ID verification are simulated — the toggles above just record what the guard confirmed.</DemoNotice>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={checkIn.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={checkIn.isPending} data-testid="check-in-submit">
            Issue pass &amp; check in
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
