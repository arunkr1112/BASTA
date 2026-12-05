import { zodResolver } from '@hookform/resolvers/zod';
import { CreditCard, FileText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router';
import { z } from 'zod';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { CardSkeleton } from '@/components/loading-state';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useFeesMutations, useLedger, useReceipts } from '@/features/fees/hooks';
import type { LedgerEntry } from '@/features/fees/types';
import { ParentPage } from '@/features/mobile/parent/components/parent-page';
import { PrintableDialog } from '@/features/mobile/parent/components/printable-dialog';
import { isDueLine, outstanding } from '@/features/mobile/parent/utils';
import { PhoneCard } from '@/layouts/mobile-page';
import { formatDate, formatDateShort, formatINR } from '@/lib/format';

const payFormSchema = z.object({ amount: z.coerce.number().min(1, 'Enter an amount to pay') });
type PayFormValues = z.infer<typeof payFormSchema>;

export function ParentFeesPage() {
  const [params, setParams] = useSearchParams();
  const [payOpen, setPayOpen] = useState(() => params.get('pay') === '1');

  // Strip the one-shot deep-link param after mount (router update, not React state).
  useEffect(() => {
    if (params.get('pay') === '1') {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('pay');
          return next;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ParentPage title="Fees">
      {(ctx) => <FeesBody studentId={ctx.child.id} payOpen={payOpen} setPayOpen={setPayOpen} />}
    </ParentPage>
  );
}

function FeesBody({ studentId, payOpen, setPayOpen }: { studentId: string; payOpen: boolean; setPayOpen: (o: boolean) => void }) {
  const ledger = useLedger(studentId);
  const receipts = useReceipts({ studentId });
  const { collect } = useFeesMutations();
  const [payLine, setPayLine] = useState<LedgerEntry | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const form = useForm<z.input<typeof payFormSchema>, unknown, PayFormValues>({
    resolver: zodResolver(payFormSchema),
    defaultValues: { amount: 0 },
  });

  const dueLines = useMemo(() => [...(ledger.data ?? [])].filter(isDueLine).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [ledger.data]);
  const paidLines = useMemo(() => [...(ledger.data ?? [])].filter((e) => !isDueLine(e)), [ledger.data]);
  const totalDue = dueLines.reduce((a, e) => a + outstanding(e), 0);

  if (ledger.isLoading || receipts.isLoading) return <CardSkeleton />;
  if (ledger.isError || receipts.isError) return <ErrorState onRetry={() => void Promise.all([ledger.refetch(), receipts.refetch()])} />;

  const openPay = (line: LedgerEntry) => {
    setPayLine(line);
    form.reset({ amount: outstanding(line) });
  };

  const submitPay = async (v: PayFormValues) => {
    if (!payLine) return;
    const receipt = await collect.mutateAsync({
      studentId,
      ledgerEntryIds: [payLine.id],
      amount: v.amount,
      mode: 'Online',
    });
    setPayLine(null);
    setReceiptId(receipt.id);
  };

  const receiptList = [...(receipts.data ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const openReceipt = receiptList.find((r) => r.id === receiptId) ?? null;

  return (
    <>
      <PhoneCard className={totalDue > 0 ? 'bg-amber-soft' : 'bg-teal-soft'}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Total outstanding</div>
            <div className={totalDue > 0 ? 'font-display text-2xl font-semibold text-amber-ink' : 'font-display text-2xl font-semibold text-teal-ink'}>
              {formatINR(totalDue)}
            </div>
          </div>
          {totalDue > 0 ? (
            <Button variant="accent" onClick={() => openPay(dueLines[0]!)} data-testid="fees-pay-now">
              <CreditCard /> Pay now
            </Button>
          ) : null}
        </div>
      </PhoneCard>

      <PhoneCard title="Due">
        {dueLines.length === 0 ? (
          <EmptyState compact title="No dues" description="All fees are paid up." />
        ) : (
          <ul className="divide-y divide-line">
            {dueLines.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{l.label}</div>
                  <div className="text-xs text-muted-foreground">Due {formatDateShort(l.dueDate)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatINR(outstanding(l))}</span>
                  <Button size="sm" variant="outline" onClick={() => openPay(l)} data-testid={`fees-pay-${l.id}`}>
                    Pay
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>

      {paidLines.length ? (
        <PhoneCard title="Paid">
          <ul className="divide-y divide-line">
            {paidLines.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>{l.label}</span>
                <StatusBadge status={l.status} />
              </li>
            ))}
          </ul>
        </PhoneCard>
      ) : null}

      <PhoneCard title="Receipts">
        {receiptList.length === 0 ? (
          <EmptyState compact title="No receipts yet" />
        ) : (
          <ul className="divide-y divide-line">
            {receiptList.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="font-medium">{r.receiptNo}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(r.date)} · {formatINR(r.amount)} · {r.mode}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setReceiptId(r.id)} data-testid={`receipt-${r.id}`}>
                  <FileText /> View
                </Button>
              </li>
            ))}
          </ul>
        )}
      </PhoneCard>

      <Sheet open={payOpen && !payLine} onOpenChange={(o) => !o && setPayOpen(false)}>
        <SheetContent side="bottom" className="px-4 pb-8">
          <SheetHeader className="px-0">
            <SheetTitle>Select a due to pay</SheetTitle>
            <SheetDescription>Choose which fee line to pay online.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2">
            {dueLines.map((l) => (
              <button
                key={l.id}
                type="button"
                className="flex min-h-14 items-center justify-between rounded-xl border border-line px-4 text-left hover:bg-muted"
                onClick={() => {
                  setPayOpen(false);
                  openPay(l);
                }}
              >
                <span>
                  <span className="block text-sm font-medium">{l.label}</span>
                  <span className="block text-xs text-muted-foreground">Due {formatDateShort(l.dueDate)}</span>
                </span>
                <span className="font-semibold">{formatINR(outstanding(l))}</span>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={!!payLine} onOpenChange={(o) => !o && setPayLine(null)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] overflow-y-auto sm:max-w-[440px]">
          <SheetHeader>
            <SheetTitle>Pay {payLine?.label}</SheetTitle>
            <SheetDescription>Pay online via UPI / card (simulated gateway).</SheetDescription>
          </SheetHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submitPay)} className="flex flex-col gap-4 px-5 pb-6">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                      <Input type="number" min={1} max={payLine ? outstanding(payLine) : undefined} className="h-11" {...field} value={field.value as number} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DemoNotice>The payment gateway is simulated. A receipt is generated instantly.</DemoNotice>
              <Button type="submit" size="lg" loading={collect.isPending} data-testid="fees-pay-submit">
                <CreditCard /> Pay now
              </Button>
            </form>
          </Form>
        </SheetContent>
      </Sheet>

      <PrintableDialog open={!!openReceipt} onOpenChange={(o) => !o && setReceiptId(null)} title={`Receipt ${openReceipt?.receiptNo ?? ''}`} printLabel="Download receipt" testId="receipt-print">
        {openReceipt ? (
          <div className="flex flex-col gap-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span>
                {formatDate(openReceipt.date)} {openReceipt.time}
              </span>
            </div>
            {openReceipt.items.map((it) => (
              <div key={it.ledgerEntryId} className="flex justify-between">
                <span className="text-muted-foreground">{it.label}</span>
                <span>{formatINR(it.amount)}</span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-line pt-2 font-semibold">
              <span>Total</span>
              <span>{formatINR(openReceipt.amount)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Mode</span>
              <span>{openReceipt.mode}</span>
            </div>
          </div>
        ) : null}
      </PrintableDialog>
    </>
  );
}
