import type { ColumnDef } from '@tanstack/react-table';
import { Ban, Download, RotateCcw, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ReasonDialog } from '@/features/fees/components/reason-dialog';
import { ReceiptDialog } from '@/features/fees/components/receipt-dialog';
import { useFeesMutations, useReceipts } from '@/features/fees/hooks';
import type { Receipt } from '@/features/fees/types';
import { sumReceipts } from '@/features/fees/utils';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { formatDate, formatINR, formatNumber } from '@/lib/format';

const ANY = '__any__';
const STATUSES: Receipt['status'][] = ['Paid', 'Cancelled', 'Refund requested', 'Refunded'];

export function ReceiptsPage() {
  const perms = usePermissions();
  const [status, setStatus] = useState<Receipt['status'] | undefined>();
  const [date, setDate] = useState('');
  const [active, setActive] = useState<Receipt | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundReqOpen, setRefundReqOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);

  const receipts = useReceipts({ status, date: date || undefined });
  const all = useReceipts();
  const students = useStudentsLookup();
  const { cancelReceipt, requestRefund, refund } = useFeesMutations();

  // Keep the open dialog in sync with the latest copy after a mutation.
  const current = active ? (all.data ?? []).find((r) => r.id === active.id) ?? active : null;

  const kpis = useMemo(() => {
    const rows = all.data ?? [];
    const paid = rows.filter((r) => r.status === 'Paid');
    const month = DEMO_TODAY_ISO.slice(0, 7);
    return {
      today: sumReceipts(paid.filter((r) => r.date === DEMO_TODAY_ISO)),
      todayCount: paid.filter((r) => r.date === DEMO_TODAY_ISO).length,
      month: sumReceipts(paid.filter((r) => r.date.startsWith(month))),
      pendingRefunds: rows.filter((r) => r.status === 'Refund requested').length,
      reversed: rows.filter((r) => r.status === 'Cancelled' || r.status === 'Refunded').length,
    };
  }, [all.data]);

  const columns = useMemo<ColumnDef<Receipt>[]>(
    () => [
      { accessorKey: 'receiptNo', header: 'Receipt no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 130 },
      {
        id: 'student',
        header: 'Student',
        accessorFn: (r) => `${students.name(r.studentId)} ${students.get(r.studentId)?.admissionNo ?? ''}`,
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'when', header: 'Date', accessorFn: (r) => `${r.date} ${r.time}`, cell: ({ row }) => `${formatDate(row.original.date)} · ${row.original.time}`, size: 150 },
      { id: 'items', header: 'Items', accessorFn: (r) => r.items.length, size: 70 },
      { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="font-medium tabular">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'mode', header: 'Mode', size: 100 },
      { accessorKey: 'collectedBy', header: 'Collected by' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
    ],
    [students],
  );

  const exportCsv = () =>
    downloadCsv(
      'receipts',
      ['Receipt no', 'Student', 'Admission no', 'Date', 'Time', 'Items', 'Amount', 'Mode', 'Reference', 'Collected by', 'Status'],
      (receipts.data ?? []).map((r) => {
        const s = students.get(r.studentId);
        return [r.receiptNo, s?.name, s?.admissionNo, r.date, r.time, r.items.length, r.amount, r.mode, r.reference, r.collectedBy, r.status];
      }),
    );

  if (receipts.isError) return <ErrorState onRetry={() => receipts.refetch()} />;

  const canEdit = perms.has('fees:edit');
  const canRefund = perms.has('fees:refund');

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Receipts & Refunds"
        description="Every receipt issued, with cancellations and refunds tracked against the ledger."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!receipts.data?.length}>
            <Download /> Export CSV
          </Button>
        }
      />

      <StatGrid className="mb-4">
        <StatCard label="Collected today" value={formatINR(kpis.today)} hint={`${formatNumber(kpis.todayCount)} receipts`} tone="success" />
        <StatCard label="This month" value={formatINR(kpis.month)} />
        <StatCard label="Refunds pending" value={formatNumber(kpis.pendingRefunds)} tone={kpis.pendingRefunds ? 'warning' : 'default'} />
        <StatCard label="Cancelled / refunded" value={formatNumber(kpis.reversed)} />
      </StatGrid>

      <DataTable
        columns={columns}
        data={receipts.data ?? []}
        loading={receipts.isLoading}
        searchPlaceholder="Receipt no, student or reference"
        onRowClick={setActive}
        getRowId={(r) => r.id}
        emptyTitle="No receipts"
        emptyDescription="Receipts appear here as fees are collected."
        testId="receipts-table"
        toolbar={
          <>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-[160px]" aria-label="Receipt date" />
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Receipt['status']))}>
              <SelectTrigger className="w-[160px]" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ReceiptDialog
        receipt={current}
        open={!!current}
        onOpenChange={(o) => { if (!o) setActive(null); }}
        description={current?.status === 'Paid' ? 'Print, cancel or raise a refund for this receipt.' : `This receipt is ${current?.status.toLowerCase()}.`}
        actions={
          current?.status === 'Paid' ? (
            <>
              {canEdit ? (
                <Button variant="destructive" onClick={() => setCancelOpen(true)} data-testid="receipt-cancel">
                  <Ban /> Cancel receipt
                </Button>
              ) : null}
              {canRefund ? (
                <Button variant="outline" onClick={() => setRefundReqOpen(true)} data-testid="receipt-request-refund">
                  <Undo2 /> Request refund
                </Button>
              ) : null}
            </>
          ) : current?.status === 'Refund requested' && canRefund ? (
            <Button onClick={() => setRefundOpen(true)} data-testid="receipt-refund">
              <RotateCcw /> Process refund
            </Button>
          ) : null
        }
      />

      <ReasonDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancel receipt ${current?.receiptNo ?? ''}?`}
        description="The amount goes back onto the student’s ledger as due. This is recorded in the audit log."
        confirmLabel="Cancel receipt"
        destructive
        loading={cancelReceipt.isPending}
        onConfirm={(reason) => (current ? cancelReceipt.mutateAsync({ id: current.id, reason }) : undefined)}
      />
      <ReasonDialog
        open={refundReqOpen}
        onOpenChange={setRefundReqOpen}
        title={`Request refund for ${current?.receiptNo ?? ''}`}
        description="The receipt is marked for refund; the ledger is reversed only when the refund is processed."
        confirmLabel="Request refund"
        loading={requestRefund.isPending}
        onConfirm={(reason) => (current ? requestRefund.mutateAsync({ id: current.id, reason }) : undefined)}
      />
      <ConfirmDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        title={`Refund ${current ? formatINR(current.amount) : ''}?`}
        description="The paid amount is reversed on the ledger and the receipt is marked refunded. This cannot be undone."
        confirmLabel="Process refund"
        destructive
        loading={refund.isPending}
        onConfirm={async () => { if (current) await refund.mutateAsync(current.id); }}
      />
    </>
  );
}
