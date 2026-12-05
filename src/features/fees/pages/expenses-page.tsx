import type { ColumnDef } from '@tanstack/react-table';
import { Download, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, KeyValueList, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ExpenseDialog } from '@/features/fees/components/expense-dialog';
import { NumberInput } from '@/features/fees/components/number-input';
import { useCollectionSummary, useDayCloses, useExpenses, useFeesMutations, useMonthlyCollection } from '@/features/fees/hooks';
import { EXPENSE_CATEGORIES, PAYMENT_MODES, type Expense } from '@/features/fees/types';
import { monthLabel } from '@/features/fees/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

const ANY = '__any__';
const DENOMINATIONS = [2000, 500, 200, 100, 50, 20, 10] as const;
const THIS_MONTH = DEMO_TODAY_ISO.slice(0, 7);

export function ExpensesPage() {
  const expenses = useExpenses();
  const monthly = useMonthlyCollection();
  const { removeExpense } = useFeesMutations();
  const [category, setCategory] = useState<Expense['category'] | undefined>();
  const [dialog, setDialog] = useState<{ open: boolean; expense?: Expense }>({ open: false });
  const [removing, setRemoving] = useState<Expense | null>(null);

  const rows = useMemo(() => (expenses.data ?? []).filter((e) => !category || e.category === category), [expenses.data, category]);

  const stats = useMemo(() => {
    const income = monthly.data?.length ? monthly.data[monthly.data.length - 1]! : { month: THIS_MONTH, amount: 0 };
    const spent = (expenses.data ?? []).filter((e) => e.date.startsWith(THIS_MONTH) && e.status === 'Paid').reduce((a, e) => a + e.amount, 0);
    const pending = (expenses.data ?? []).filter((e) => e.status === 'Pending').reduce((a, e) => a + e.amount, 0);
    return { income, spent, pending, net: income.amount - spent };
  }, [monthly.data, expenses.data]);

  const columns = useMemo<ColumnDef<Expense>[]>(
    () => [
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        accessorKey: 'vendor',
        header: 'Vendor',
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.vendor}</div>
            <div className="max-w-xs truncate text-xs text-muted-foreground">{row.original.description}</div>
          </div>
        ),
      },
      { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
      { accessorKey: 'billNo', header: 'Bill no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string | undefined>() || '—'}</span>, size: 110 },
      { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'mode', header: 'Mode', size: 100 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
      { accessorKey: 'recordedBy', header: 'Recorded by' },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button size="icon-sm" variant="ghost" aria-label="Edit expense" onClick={() => setDialog({ open: true, expense: row.original })}>
              <Pencil />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Remove expense" onClick={() => setRemoving(row.original)}>
              <Trash2 />
            </Button>
          </div>
        ),
        size: 90,
      },
    ],
    [],
  );

  const exportTally = () =>
    downloadCsv(
      `tally-expenses-${THIS_MONTH}`,
      ['Date', 'Voucher type', 'Ledger', 'Particulars', 'Narration', 'Debit', 'Credit', 'Mode', 'Bill no', 'Status'],
      rows.map((e) => [e.date, 'Payment', e.category, e.vendor, e.description, e.amount, 0, e.mode, e.billNo, e.status]),
    );

  if (expenses.isError) return <ErrorState onRetry={() => expenses.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Expenses & Accounts"
        description="Outgoings, the month’s position, and the cashier’s day-end close."
        actions={
          <>
            <Button variant="outline" onClick={exportTally} disabled={!rows.length}>
              <Download /> Export to Tally
            </Button>
            <Button onClick={() => setDialog({ open: true })} data-testid="add-expense">
              <Plus /> Record expense
            </Button>
          </>
        }
      />

      <StatGrid className="mb-4">
        <StatCard label={`Income · ${monthLabel(stats.income.month)}`} value={formatINR(stats.income.amount)} tone="success" hint="fee receipts" />
        <StatCard label={`Expenses · ${monthLabel(THIS_MONTH)}`} value={formatINR(stats.spent)} hint="paid vouchers" />
        <StatCard label="Net" value={formatINR(stats.net)} tone={stats.net >= 0 ? 'success' : 'danger'} />
        <StatCard label="Pending payments" value={formatINR(stats.pending)} tone={stats.pending ? 'warning' : 'default'} />
      </StatGrid>

      <div className="flex flex-col gap-4">
        <Section title="Expense register">
          <DataTable
            columns={columns}
            data={rows}
            loading={expenses.isLoading}
            searchPlaceholder="Vendor, description or bill no"
            getRowId={(e) => e.id}
            emptyTitle="No expenses recorded"
            emptyDescription="Record vendor payments and utilities here."
            testId="expenses-table"
            initialSorting={[{ id: 'date', desc: true }]}
            toolbar={
              <Select value={category ?? ANY} onValueChange={(v) => setCategory(v === ANY ? undefined : (v as Expense['category']))}>
                <SelectTrigger className="w-[150px]" aria-label="Category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>All categories</SelectItem>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </Section>

        <DayEndSection />
      </div>

      <ExpenseDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} expense={dialog.expense} />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => { if (!o) setRemoving(null); }}
        title="Remove this expense?"
        description={removing ? `${removing.vendor} · ${formatINR(removing.amount)} on ${formatDate(removing.date)}. This cannot be undone.` : undefined}
        confirmLabel="Remove"
        destructive
        loading={removeExpense.isPending}
        onConfirm={async () => { if (removing) await removeExpense.mutateAsync(removing.id); }}
      />
    </>
  );
}

function DayEndSection() {
  const summary = useCollectionSummary(DEMO_TODAY_ISO);
  const closes = useDayCloses();
  const { closeDay } = useFeesMutations();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const counted = DENOMINATIONS.reduce((a, d) => a + d * (counts[String(d)] ?? 0), 0);
  const expected = summary.data?.byMode.Cash ?? 0;
  const difference = counted - expected;
  const alreadyClosed = (closes.data ?? []).some((c) => c.date === DEMO_TODAY_ISO);

  return (
    <Section title={`Day-end close · ${formatDate(DEMO_TODAY_ISO)}`} description="Reconcile the cash drawer against today’s receipts before locking the day.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1.2fr]">
        <div>
          <h3 className="mb-2 text-sm font-semibold">Today’s collection by mode</h3>
          {summary.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <KeyValueList
              items={[
                ...PAYMENT_MODES.map((m) => ({ label: m, value: formatINR(summary.data?.byMode[m] ?? 0) })),
                { label: `Total (${formatNumber(summary.data?.count ?? 0)} receipts)`, value: <span className="font-semibold">{formatINR(summary.data?.total ?? 0)}</span> },
              ]}
            />
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Cash count</h3>
          <div className="grid gap-2">
            {DENOMINATIONS.map((d) => (
              <div key={d} className="grid grid-cols-[64px_1fr_90px] items-center gap-2 text-sm">
                <Label htmlFor={`denom-${d}`} className="tabular">₹{d} ×</Label>
                <NumberInput id={`denom-${d}`} value={counts[String(d)] ?? 0} onChange={(v) => setCounts((c) => ({ ...c, [String(d)]: Math.max(0, Math.floor(v)) }))} min={0} step={1} className="h-8" disabled={alreadyClosed} />
                <span className="text-right text-muted-foreground tabular">{formatINR(d * (counts[String(d)] ?? 0))}</span>
              </div>
            ))}
          </div>
          <dl className="mt-3 divide-y divide-line border-t border-line text-sm">
            <div className="flex justify-between py-1.5"><dt className="text-muted-foreground">Counted cash</dt><dd className="font-medium tabular">{formatINR(counted)}</dd></div>
            <div className="flex justify-between py-1.5"><dt className="text-muted-foreground">Expected (cash receipts)</dt><dd className="tabular">{formatINR(expected)}</dd></div>
            <div className="flex justify-between py-1.5">
              <dt className="text-muted-foreground">Difference</dt>
              <dd className={cn('font-semibold tabular', difference === 0 ? 'text-teal-ink' : 'text-destructive')} data-testid="cash-difference">
                {difference > 0 ? '+' : ''}{formatINR(difference)}
              </dd>
            </div>
          </dl>
          <div className="mt-3 grid gap-1.5">
            <Label htmlFor="close-note">Note (optional)</Label>
            <Textarea id="close-note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-14" placeholder="e.g. ₹50 short — cashier to reconcile tomorrow" disabled={alreadyClosed} />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button onClick={() => setConfirmOpen(true)} disabled={alreadyClosed || summary.isLoading} loading={closeDay.isPending} data-testid="close-day">
              <Lock /> {alreadyClosed ? 'Day already closed' : 'Close day'}
            </Button>
          </div>
          <DemoNotice className="mt-3">Cash drawer and bank deposit are simulated; the close is recorded locally and in the audit log.</DemoNotice>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Previous closes</h3>
          {closes.data?.length ? (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {closes.data.slice(0, 8).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <div>
                    <div className="font-medium">{formatDate(c.date)}</div>
                    <div className="text-xs text-muted-foreground">{c.closedBy}{c.note ? ` · ${c.note}` : ''}</div>
                  </div>
                  <div className="text-right">
                    <div className="tabular">{formatINR(c.countedCash)}</div>
                    <div className={cn('text-xs tabular', c.difference === 0 ? 'text-teal-ink' : 'text-destructive')}>
                      {c.difference === 0 ? 'Tallied' : `${c.difference > 0 ? '+' : ''}${formatINR(c.difference)}`}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="No day closes yet" />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Close ${formatDate(DEMO_TODAY_ISO)}?`}
        description={`Counted ${formatINR(counted)} against ${formatINR(expected)} expected${difference !== 0 ? ` (difference ${formatINR(difference)})` : ''}. Receipts for this day are locked after closing.`}
        confirmLabel="Close day"
        destructive={difference !== 0}
        loading={closeDay.isPending}
        onConfirm={async () => {
          await closeDay.mutateAsync({ date: DEMO_TODAY_ISO, countedCash: counted, denominations: { ...counts }, note: note.trim() || undefined }).catch(() => undefined);
        }}
      />
    </Section>
  );
}
