import { Printer } from 'lucide-react';
import type { ReactNode } from 'react';

import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import type { Receipt } from '@/features/fees/types';
import { amountInWords, PRINT_STYLES } from '@/features/fees/utils';
import { useSchool } from '@/features/school/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate, formatINR } from '@/lib/format';

/** Printable receipt body. Wrapped in `.receipt-print` so `window.print()` isolates it. */
export function ReceiptView({ receipt }: { receipt: Receipt }) {
  const school = useSchool();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const student = students.get(receipt.studentId);
  const s = school.data;

  return (
    <div className="receipt-print rounded-xl border border-line bg-card p-5 text-sm" data-testid="receipt-view">
      <style>{PRINT_STYLES}</style>
      <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
        <div>
          <div className="font-display text-lg font-semibold">{s?.name ?? 'School'}</div>
          {s ? <div className="text-xs text-muted-foreground">{[s.address, s.city, s.pincode].filter(Boolean).join(', ')}</div> : null}
          {s?.phone ? <div className="text-xs text-muted-foreground">Phone {s.phone}</div> : null}
        </div>
        <div className="text-right">
          <div className="text-xs tracking-wide text-muted-foreground uppercase">Fee receipt</div>
          <div className="font-mono text-base font-semibold">{receipt.receiptNo}</div>
          <div className="text-xs text-muted-foreground">
            {formatDate(receipt.date)} · {receipt.time}
          </div>
          {receipt.status !== 'Paid' ? <StatusBadge status={receipt.status} className="mt-1" /> : null}
        </div>
      </div>

      <dl className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-2">
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Student</dt><dd className="font-medium">{student?.name ?? receipt.studentId}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Admission no</dt><dd className="font-mono">{student?.admissionNo ?? '—'}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Class</dt><dd>{lookup.sectionLabel(student?.sectionId)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Mode</dt><dd>{receipt.mode}{receipt.reference ? ` · ${receipt.reference}` : ''}</dd></div>
      </dl>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Particulars</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {receipt.items.map((it) => (
            <TableRow key={it.ledgerEntryId}>
              <TableCell>{it.label}</TableCell>
              <TableCell className="text-right tabular">{formatINR(it.amount)}</TableCell>
            </TableRow>
          ))}
          <TableRow className="font-semibold">
            <TableCell>Total</TableCell>
            <TableCell className="text-right tabular">{formatINR(receipt.amount)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <div className="mt-3 flex flex-col gap-1 border-t border-line pt-3 text-xs text-muted-foreground">
        <div className="capitalize">{amountInWords(receipt.amount)}</div>
        <div>Collected by {receipt.collectedBy}</div>
        {receipt.cancelReason ? <div>Reason: {receipt.cancelReason}</div> : null}
      </div>
    </div>
  );
}

interface ReceiptDialogProps {
  receipt: Receipt | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  /** Extra footer actions (e.g. "Collect another", cancel/refund). */
  actions?: ReactNode;
}

export function ReceiptDialog({ receipt, open, onOpenChange, title = 'Receipt', description, actions }: ReceiptDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" data-testid="receipt-dialog">
        <DialogHeader className="receipt-no-print">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? 'Print this receipt or hand a copy to the parent.'}</DialogDescription>
        </DialogHeader>
        {receipt ? <ReceiptView receipt={receipt} /> : null}
        <DialogFooter className="receipt-no-print">
          {actions}
          <Button variant="outline" onClick={() => window.print()} disabled={!receipt} data-testid="receipt-print">
            <Printer /> Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
