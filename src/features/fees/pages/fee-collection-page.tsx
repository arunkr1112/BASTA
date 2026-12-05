import { Coins, RotateCcw, UserRound } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { NumberInput } from '@/features/fees/components/number-input';
import { ReceiptDialog } from '@/features/fees/components/receipt-dialog';
import { StudentSearch } from '@/features/fees/components/student-search';
import { useConcessionTypes, useFeesMutations, useLedger, useStudentConcessions } from '@/features/fees/hooks';
import { collectFormSchema } from '@/features/fees/schemas';
import { PAYMENT_MODES, type LedgerEntry, type PaymentMode, type Receipt } from '@/features/fees/types';
import { usePrimaryGuardians } from '@/features/fees/use-primary-guardians';
import { isCollectable, outstanding } from '@/features/fees/utils';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate, formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

const REFERENCE_REQUIRED = new Set<PaymentMode>(['Cheque', 'Bank transfer']);
const EMPTY: LedgerEntry[] = [];

function referenceLabel(mode: PaymentMode) {
  if (mode === 'Cheque') return 'Cheque no';
  if (mode === 'Bank transfer') return 'Transaction ref';
  if (mode === 'UPI') return 'UPI ref (optional)';
  return 'Reference (optional)';
}

export function FeeCollectionPage() {
  const [params, setParams] = useSearchParams();
  const studentId = params.get('student') ?? undefined;
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const guardians = usePrimaryGuardians();
  const concessionTypes = useConcessionTypes();
  const concessions = useStudentConcessions(studentId ? { studentId, status: 'Approved' } : undefined);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const student = students.get(studentId);
  const guardian = student ? guardians.get(student.id) : undefined;
  const concessionBadges = (concessions.data ?? [])
    .map((c) => concessionTypes.data?.find((t) => t.id === c.concessionTypeId)?.name)
    .filter((n): n is string => !!n);

  const selectStudent = (id?: string) => {
    setParams(id ? { student: id } : {}, { replace: true });
    setReceipt(null);
  };

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Fee Collection"
        description="Find a student, tick the fee lines being paid and issue a receipt."
        actions={
          studentId ? (
            <Button variant="outline" onClick={() => selectStudent(undefined)}>
              <RotateCcw /> Change student
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(280px,1fr)_2fr]">
        <div className="flex flex-col gap-4">
          <Section title="Student" description="Search by name or admission number.">
            <StudentSearch selectedId={studentId} onSelect={(s) => selectStudent(s.id)} />
          </Section>
          {student ? (
            <Section title="Selected student">
              <div className="flex flex-col gap-3">
                <PersonCell name={student.name} sub={`${student.admissionNo} · ${lookup.sectionLabel(student.sectionId)}`} size="md" />
                <dl className="grid gap-1 text-sm">
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Guardian</dt><dd className="font-medium">{guardian?.name ?? '—'}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Mobile</dt><dd className="font-mono">{guardian?.mobile ?? '—'}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Status</dt><dd><StatusBadge status={student.status} /></dd></div>
                </dl>
                {concessionBadges.length ? (
                  <div className="flex flex-wrap gap-1">
                    {concessionBadges.map((n) => (
                      <Badge key={n} variant="success">{n}</Badge>
                    ))}
                  </div>
                ) : null}
                <Button asChild variant="link" size="sm" className="h-auto justify-start p-0">
                  <Link to={`/students/${student.id}?tab=fees`}><UserRound /> Open student profile</Link>
                </Button>
              </div>
            </Section>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          {!studentId ? (
            <EmptyState icon={Coins} title="Select a student to begin" description="Search on the left; the student’s ledger will appear here." />
          ) : (
            // Keyed by student so selection/amount state resets when the cashier switches student.
            <CollectionPanel key={studentId} studentId={studentId} onIssued={setReceipt} />
          )}
        </div>
      </div>

      <ReceiptDialog
        receipt={receipt}
        open={!!receipt}
        onOpenChange={(o) => { if (!o) setReceipt(null); }}
        title="Receipt issued"
        actions={
          <Button variant="outline" onClick={() => selectStudent(undefined)} data-testid="collect-another">
            <RotateCcw /> Collect another
          </Button>
        }
      />
    </>
  );
}

function CollectionPanel({ studentId, onIssued }: { studentId: string; onIssued: (r: Receipt) => void }) {
  const ledger = useLedger(studentId);
  const { collect } = useFeesMutations();

  // null = "default": the oldest collectable line. Explicit arrays are filtered against the live ledger.
  const [picked, setPicked] = useState<string[] | null>(null);
  const [amountOverride, setAmountOverride] = useState<number | null>(null);
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'amount' | 'reference' | 'lines', string>>>({});

  const lines = ledger.data ?? EMPTY;
  const collectable = useMemo(() => lines.filter(isCollectable), [lines]);
  const selected = useMemo(() => {
    if (picked === null) return collectable.length ? [collectable[0]!.id] : [];
    return picked.filter((id) => collectable.some((l) => l.id === id));
  }, [picked, collectable]);
  const selectedTotal = useMemo(() => collectable.filter((l) => selected.includes(l.id)).reduce((a, l) => a + outstanding(l), 0), [collectable, selected]);
  const amount = amountOverride ?? selectedTotal;

  const toggle = (id: string, checked: boolean) => {
    setPicked(checked ? [...selected, id] : selected.filter((x) => x !== id));
    setAmountOverride(null);
    setErrors({});
  };
  const toggleAll = (checked: boolean) => {
    setPicked(checked ? collectable.map((l) => l.id) : []);
    setAmountOverride(null);
    setErrors({});
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected.length) {
      setErrors({ lines: 'Select at least one fee line' });
      return;
    }
    const parsed = collectFormSchema.safeParse({ amount, mode, reference });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'amount' || key === 'reference') next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    if (amount > selectedTotal) {
      setErrors({ amount: `Cannot exceed the outstanding ${formatINR(selectedTotal)}` });
      return;
    }
    const r = await collect.mutateAsync({ studentId, ledgerEntryIds: selected, amount: parsed.data.amount, mode: parsed.data.mode, reference: parsed.data.reference?.trim() || undefined });
    setPicked(null);
    setAmountOverride(null);
    setReference('');
    setErrors({});
    onIssued(r);
  };

  if (ledger.isError) return <ErrorState onRetry={() => ledger.refetch()} />;

  return (
    <>
      <Section title="Fee ledger" description="Tick the lines being paid. Paid lines are shown for reference.">
        {ledger.isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : lines.length === 0 ? (
          <EmptyState compact title="No fee lines" description="Generate the month’s fees from Fee Structure first." />
        ) : (
          <Table data-testid="ledger-table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all due lines"
                    checked={collectable.length > 0 && selected.length === collectable.length}
                    onCheckedChange={(c) => toggleAll(c === true)}
                    disabled={!collectable.length}
                  />
                </TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((l) => {
                const can = isCollectable(l);
                return (
                  <TableRow key={l.id} className={cn(!can && 'text-muted-foreground opacity-70')} data-state={selected.includes(l.id) ? 'selected' : undefined}>
                    <TableCell>
                      <Checkbox aria-label={`Select ${l.label}`} checked={selected.includes(l.id)} onCheckedChange={(c) => toggle(l.id, c === true)} disabled={!can} />
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{l.label}</div>
                      {l.concession || l.fine ? (
                        <div className="text-xs">
                          {l.concession ? <span className="text-teal-ink">Concession −{formatINR(l.concession)} </span> : null}
                          {l.fine ? <span className="text-destructive">Fine +{formatINR(l.fine)}</span> : null}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>{formatDate(l.dueDate)}</TableCell>
                    <TableCell className="text-right tabular">{formatINR(l.amount - l.concession + l.fine)}</TableCell>
                    <TableCell className="text-right font-medium tabular">{formatINR(outstanding(l))}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {errors.lines ? <p className="mt-2 text-xs text-destructive">{errors.lines}</p> : null}
      </Section>

      <Section
        title="Payment"
        description={selected.length ? `${selected.length} line${selected.length > 1 ? 's' : ''} selected · outstanding ${formatINR(selectedTotal)}` : 'Select at least one fee line.'}
      >
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3" noValidate data-testid="collect-form">
          <div className="grid gap-1.5">
            <Label htmlFor="collect-amount">Amount (₹)</Label>
            <NumberInput
              id="collect-amount"
              value={amount}
              onChange={(v) => { setAmountOverride(v); setErrors((e) => ({ ...e, amount: undefined })); }}
              min={0}
              max={selectedTotal}
              step={1}
              disabled={!selected.length}
              aria-invalid={!!errors.amount}
              data-testid="collect-amount"
            />
            <p className="text-xs text-muted-foreground">
              {amount > 0 && amount < selectedTotal ? 'Partial payment; the balance stays due.' : 'Full outstanding of the selected lines.'}
              {amountOverride !== null ? (
                <button type="button" className="ml-1 text-teal-ink underline-offset-2 hover:underline" onClick={() => setAmountOverride(null)}>
                  Reset
                </button>
              ) : null}
            </p>
            {errors.amount ? <p className="text-xs text-destructive">{errors.amount}</p> : null}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="collect-mode">Mode</Label>
            <Select value={mode} onValueChange={(v) => { setMode(v as PaymentMode); setErrors((e) => ({ ...e, reference: undefined })); }}>
              <SelectTrigger id="collect-mode" data-testid="collect-mode"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_MODES.map((m) => (
                  <SelectItem key={m} value={m}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="collect-reference">{referenceLabel(mode)}</Label>
            <Input
              id="collect-reference"
              value={reference}
              onChange={(e) => { setReference(e.target.value); setErrors((er) => ({ ...er, reference: undefined })); }}
              placeholder={REFERENCE_REQUIRED.has(mode) ? 'Required' : 'Optional'}
              autoComplete="off"
              aria-invalid={!!errors.reference}
              data-testid="collect-reference"
            />
            {errors.reference ? <p className="text-xs text-destructive">{errors.reference}</p> : null}
          </div>
          <div className="flex flex-col gap-2 sm:col-span-3 sm:flex-row sm:items-center sm:justify-between">
            <DemoNotice className="sm:max-w-md">Online, card and UPI payments are simulated — no payment gateway is called.</DemoNotice>
            <Button type="submit" loading={collect.isPending} disabled={!selected.length} data-testid="collect-submit">
              <Coins /> Collect {selected.length ? formatINR(amount) : ''}
            </Button>
          </div>
        </form>
      </Section>
    </>
  );
}
