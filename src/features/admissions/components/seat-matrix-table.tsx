import { RotateCcw, Save } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAdmissionsMutations, useSeatMatrix } from '@/features/admissions/hooks';
import type { SeatMatrixRow } from '@/features/admissions/types';
import { cn } from '@/lib/utils';

/** Sparse unsaved edits keyed by classId; anything not present falls back to the saved row. */
type Draft = Record<string, Partial<Pick<SeatMatrixRow, 'capacity' | 'rteQuota'>>>;

export function SeatMatrixTable() {
  const perms = usePermissions();
  const { className, classes } = useAcademicsLookup();
  const matrix = useSeatMatrix();
  const { updateSeatMatrix } = useAdmissionsMutations();
  const canEdit = perms.has('admissions:process');

  const [draft, setDraft] = useState<Draft>({});

  const rows = useMemo(() => {
    const order = new Map(classes.map((c, i) => [c.id, c.order ?? i]));
    return [...(matrix.data ?? [])].sort((a, b) => (order.get(a.classId) ?? 0) - (order.get(b.classId) ?? 0));
  }, [matrix.data, classes]);

  const effective = (r: SeatMatrixRow) => ({ capacity: draft[r.classId]?.capacity ?? r.capacity, rteQuota: draft[r.classId]?.rteQuota ?? r.rteQuota });

  const dirty = rows.some((r) => {
    const d = effective(r);
    return d.capacity !== r.capacity || d.rteQuota !== r.rteQuota;
  });
  const invalid = rows.some((r) => {
    const d = effective(r);
    return d.capacity < 0 || d.rteQuota < 0 || d.rteQuota > d.capacity || !Number.isInteger(d.capacity) || !Number.isInteger(d.rteQuota);
  });

  const setField = (classId: string, field: 'capacity' | 'rteQuota', raw: string) =>
    setDraft((d) => ({ ...d, [classId]: { ...d[classId], [field]: raw === '' ? 0 : Number(raw) } }));

  const save = () =>
    updateSeatMatrix.mutate(
      rows.map((r) => ({ classId: r.classId, ...effective(r) })),
      { onSuccess: () => setDraft({}) },
    );

  const totals = rows.reduce(
    (t, r) => {
      const d = effective(r);
      return { capacity: t.capacity + d.capacity, enrolled: t.enrolled + r.enrolled, offered: t.offered + r.offered, available: t.available + Math.max(0, d.capacity - r.enrolled - r.offered), rte: t.rte + d.rteQuota };
    },
    { capacity: 0, enrolled: 0, offered: 0, available: 0, rte: 0 },
  );

  if (matrix.isError) return <ErrorState onRetry={() => matrix.refetch()} />;

  return (
    <Section
      title="Seat matrix"
      description="Available = capacity − enrolled − offers pending. RTE quota is reserved within capacity."
      actions={
        canEdit ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setDraft({})} disabled={!dirty}>
              <RotateCcw /> Reset
            </Button>
            <Button size="sm" onClick={save} disabled={!dirty || invalid} loading={updateSeatMatrix.isPending} data-testid="save-seat-matrix">
              <Save /> Save
            </Button>
          </>
        ) : null
      }
      contentClassName="overflow-x-auto"
    >
      {matrix.isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : !rows.length ? (
        <EmptyState title="No classes configured" compact />
      ) : (
        <Table data-testid="seat-matrix-table">
          <TableHeader>
            <TableRow>
              <TableHead>Class</TableHead>
              <TableHead className="text-right">Capacity</TableHead>
              <TableHead className="text-right">Enrolled</TableHead>
              <TableHead className="text-right">Offered</TableHead>
              <TableHead className="text-right">Available</TableHead>
              <TableHead className="text-right">RTE quota</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const d = effective(r);
              const available = Math.max(0, d.capacity - r.enrolled - r.offered);
              const over = d.capacity - r.enrolled - r.offered < 0;
              const rteBad = d.rteQuota > d.capacity || d.rteQuota < 0;
              return (
                <TableRow key={r.classId}>
                  <TableCell className="font-medium">{className(r.classId)}</TableCell>
                  <TableCell className="text-right">
                    {canEdit ? (
                      <Input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        className={cn('ml-auto h-8 w-20 text-right', over && 'border-destructive')}
                        value={d.capacity}
                        onChange={(ev) => setField(r.classId, 'capacity', ev.target.value)}
                        aria-label={`Capacity for ${className(r.classId)}`}
                      />
                    ) : (
                      <span className="tabular">{r.capacity}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular">{r.enrolled}</TableCell>
                  <TableCell className="text-right tabular">{r.offered}</TableCell>
                  <TableCell className={cn('text-right font-medium tabular', available === 0 ? 'text-destructive' : available <= 5 ? 'text-amber-ink' : 'text-teal-ink')}>
                    {available}
                    {over ? <span className="ml-1 text-xs font-normal text-destructive">(over by {r.enrolled + r.offered - d.capacity})</span> : null}
                  </TableCell>
                  <TableCell className="text-right">
                    {canEdit ? (
                      <Input
                        type="number"
                        min={0}
                        max={d.capacity}
                        inputMode="numeric"
                        className={cn('ml-auto h-8 w-20 text-right', rteBad && 'border-destructive')}
                        value={d.rteQuota}
                        onChange={(ev) => setField(r.classId, 'rteQuota', ev.target.value)}
                        aria-label={`RTE quota for ${className(r.classId)}`}
                      />
                    ) : (
                      <span className="tabular">{r.rteQuota}</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            <TableRow className="bg-paper-2/60 font-medium hover:bg-paper-2/60">
              <TableCell>Total</TableCell>
              <TableCell className="text-right tabular">{totals.capacity}</TableCell>
              <TableCell className="text-right tabular">{totals.enrolled}</TableCell>
              <TableCell className="text-right tabular">{totals.offered}</TableCell>
              <TableCell className="text-right tabular">{totals.available}</TableCell>
              <TableCell className="text-right tabular">{totals.rte}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      )}
      {invalid ? <p className="mt-2 text-xs text-destructive">Capacity and RTE quota must be whole numbers, and the quota cannot exceed capacity.</p> : null}
    </Section>
  );
}
