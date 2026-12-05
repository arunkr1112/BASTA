import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useCommunicationMutations } from '@/features/communication/hooks';
import type { z } from 'zod';

import { topUpSchema, type TopUpValues } from '@/features/communication/schemas';
import { formatINR, formatNumber } from '@/lib/format';

const PRICE_PER_CREDIT = 0.18;
const PRESETS = [1000, 5000, 10000];

interface TopUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TopUpDialog({ open, onOpenChange }: TopUpDialogProps) {
  const { topUpCredits } = useCommunicationMutations();
  const form = useForm<z.input<typeof topUpSchema>, unknown, TopUpValues>({
    resolver: zodResolver(topUpSchema),
    defaultValues: { amount: 5000 },
  });
  const amount = Number(form.watch('amount')) || 0;

  const submit = async (v: TopUpValues) => {
    await topUpCredits.mutateAsync(v.amount);
    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Top up SMS credits</DialogTitle>
          <DialogDescription>Credits are consumed one per SMS segment per recipient.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="topup-form">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Credits</FormLabel>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <Button key={p} type="button" variant={amount === p ? 'default' : 'outline'} size="sm" onClick={() => field.onChange(p)}>
                        {formatNumber(p)}
                      </Button>
                    ))}
                  </div>
                  <FormControl>
                    <Input type="number" min={500} step={500} inputMode="numeric" {...field} value={field.value as number} />
                  </FormControl>
                  <FormDescription>Estimated cost {formatINR(amount * PRICE_PER_CREDIT)} at {formatINR(PRICE_PER_CREDIT * 100)} per 100 credits (excl. GST).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DemoNotice>The payment gateway is simulated — credits are added instantly and no charge is made.</DemoNotice>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={topUpCredits.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={topUpCredits.isPending} data-testid="topup-submit">
                Pay & add credits
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
