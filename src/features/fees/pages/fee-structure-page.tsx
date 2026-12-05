import type { ColumnDef } from '@tanstack/react-table';
import { CalendarPlus, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { FeeHeadDialog } from '@/features/fees/components/fee-head-dialog';
import { NumberInput } from '@/features/fees/components/number-input';
import { useFeeHeads, useFeesMutations, useFeeStructure } from '@/features/fees/hooks';
import type { FeeHead } from '@/features/fees/types';
import { monthLabel, nextMonthOf } from '@/features/fees/utils';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { formatINR } from '@/lib/format';

const DEFAULT_DUE_DAY = 10;

export function FeeStructurePage() {
  const heads = useFeeHeads();
  const structure = useFeeStructure();
  const lookup = useAcademicsLookup();
  const { removeHead, upsertStructure, generateMonth } = useFeesMutations();

  const [headDialog, setHeadDialog] = useState<{ open: boolean; head?: FeeHead }>({ open: false });
  const [removing, setRemoving] = useState<FeeHead | null>(null);
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [savingClass, setSavingClass] = useState<string | null>(null);
  const [month, setMonth] = useState(() => nextMonthOf(DEMO_TODAY_ISO));
  const [generateOpen, setGenerateOpen] = useState(false);

  const cell = useMemo(() => {
    const map = new Map<string, { id: string; amount: number; dueDay: number }>();
    for (const f of structure.data ?? []) map.set(`${f.classId}:${f.feeHeadId}`, { id: f.id, amount: f.amount, dueDay: f.dueDay });
    return map;
  }, [structure.data]);

  const sortedHeads = heads.data ?? [];
  const nextOrder = sortedHeads.reduce((m, h) => Math.max(m, h.order), 0) + 1;

  const valueOf = (classId: string, headId: string) => {
    const key = `${classId}:${headId}`;
    return key in edits ? edits[key]! : cell.get(key)?.amount ?? 0;
  };
  const rowDirty = (classId: string) => sortedHeads.some((h) => `${classId}:${h.id}` in edits && edits[`${classId}:${h.id}`] !== (cell.get(`${classId}:${h.id}`)?.amount ?? 0));
  const rowTotal = (classId: string) => sortedHeads.reduce((a, h) => a + valueOf(classId, h.id), 0);

  const saveRow = async (classId: string) => {
    setSavingClass(classId);
    try {
      for (const h of sortedHeads) {
        const key = `${classId}:${h.id}`;
        if (!(key in edits)) continue;
        const existing = cell.get(key);
        if (existing?.amount === edits[key]) continue;
        await upsertStructure.mutateAsync({ id: existing?.id, classId, feeHeadId: h.id, amount: edits[key]!, dueDay: existing?.dueDay ?? DEFAULT_DUE_DAY });
      }
      setEdits((prev) => {
        const next = { ...prev };
        for (const h of sortedHeads) delete next[`${classId}:${h.id}`];
        return next;
      });
      toast.success(`${lookup.className(classId)} fee structure saved`);
    } finally {
      setSavingClass(null);
    }
  };

  const headColumns = useMemo<ColumnDef<FeeHead>[]>(
    () => [
      { accessorKey: 'order', header: '#', size: 50 },
      { accessorKey: 'name', header: 'Fee head', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'frequency', header: 'Frequency', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      { id: 'taxable', header: 'Taxable', accessorFn: (h) => (h.taxable ? 'Yes' : 'No'), size: 80 },
      { id: 'refundable', header: 'Refundable', accessorFn: (h) => (h.refundable ? 'Yes' : 'No'), size: 100 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button size="icon-sm" variant="ghost" aria-label={`Edit ${row.original.name}`} onClick={() => setHeadDialog({ open: true, head: row.original })}>
              <Pencil />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label={`Remove ${row.original.name}`} onClick={() => setRemoving(row.original)}>
              <Trash2 />
            </Button>
          </div>
        ),
        size: 90,
      },
    ],
    [],
  );

  if (heads.isError || structure.isError) return <ErrorState onRetry={() => { void heads.refetch(); void structure.refetch(); }} />;

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Fee Structure"
        description="Fee heads, the amount each class pays per head, and monthly fee generation."
        actions={
          <Button onClick={() => setHeadDialog({ open: true })} data-testid="add-fee-head">
            <Plus /> Add fee head
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <Section title="Fee heads" description="Billable items. A head with ledger entries cannot be removed.">
          <DataTable columns={headColumns} data={sortedHeads} loading={heads.isLoading} searchable={false} paginate={false} getRowId={(h) => h.id} emptyTitle="No fee heads yet" testId="fee-heads-table" initialSorting={[{ id: 'order', desc: false }]} />
        </Section>

        <Section title="Class-wise amounts" description="Edit amounts inline and save each class row. Due day stays as configured (default 10th).">
          {heads.isLoading || structure.isLoading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-line">
              <Table data-testid="structure-grid">
                <TableHeader className="bg-paper-2/60">
                  <TableRow>
                    <TableHead className="min-w-28">Class</TableHead>
                    {sortedHeads.map((h) => (
                      <TableHead key={h.id} className="min-w-28 text-right">
                        {h.name}
                        <div className="text-[10px] font-normal text-muted-foreground">{h.frequency}</div>
                      </TableHead>
                    ))}
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="w-24" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lookup.classes.map((c) => {
                    const dirty = rowDirty(c.id);
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        {sortedHeads.map((h) => (
                          <TableCell key={h.id} className="p-1.5">
                            <NumberInput
                              aria-label={`${c.name} ${h.name}`}
                              value={valueOf(c.id, h.id)}
                              onChange={(v) => setEdits((prev) => ({ ...prev, [`${c.id}:${h.id}`]: v }))}
                              min={0}
                              step={50}
                              className="h-8 text-right tabular"
                            />
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-medium tabular">{formatINR(rowTotal(c.id))}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant={dirty ? 'default' : 'outline'} disabled={!dirty} loading={savingClass === c.id} onClick={() => saveRow(c.id)} aria-label={`Save ${c.name}`} data-testid={`save-structure-${c.id}`}>
                            <Save /> Save
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </Section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Late fine rules" description="Applied automatically to overdue ledger lines; fines show as a separate component on each line.">
            <KeyValueList
              items={[
                { label: 'Grace period', value: 'Up to the due day' },
                { label: 'Basis', value: 'Per overdue line (tuition and transport)' },
                { label: 'Shown as', value: 'Fine column on the ledger and receipt' },
                { label: 'Waiver', value: 'Apply a concession or cancel the fine via the ledger' },
              ]}
            />
            <p className="mt-2 text-xs text-muted-foreground">Rule parameters are managed in the seeded fee policy; editing them in the UI is not available in this build.</p>
          </Section>

          <Section title="Generate monthly fees" description="Creates ledger lines for every active student based on the class amounts above.">
            <div className="flex flex-col gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="generate-month">Month</Label>
                <Input id="generate-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-[180px]" />
              </div>
              <div>
                <Button onClick={() => setGenerateOpen(true)} disabled={!month} loading={generateMonth.isPending} data-testid="generate-month">
                  <CalendarPlus /> Generate {month ? monthLabel(month) : ''} fees
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Only monthly heads are generated. Months that already have entries are rejected to avoid double billing.</p>
            </div>
          </Section>
        </div>
      </div>

      <FeeHeadDialog open={headDialog.open} onOpenChange={(o) => setHeadDialog((d) => ({ ...d, open: o }))} head={headDialog.head} nextOrder={nextOrder} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => { if (!o) setRemoving(null); }}
        title={`Remove ${removing?.name ?? 'fee head'}?`}
        description="Class amounts for this head are removed too. Heads that already have ledger entries cannot be removed."
        confirmLabel="Remove"
        destructive
        loading={removeHead.isPending}
        onConfirm={async () => { if (removing) await removeHead.mutateAsync(removing.id).catch(() => undefined); }}
      />

      <ConfirmDialog
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        title={`Generate fees for ${month ? monthLabel(month) : month}?`}
        description="One ledger line per monthly fee head is created for every active student, with approved concessions applied."
        confirmLabel="Generate"
        loading={generateMonth.isPending}
        onConfirm={async () => { await generateMonth.mutateAsync(month).catch(() => undefined); }}
      />
    </>
  );
}
