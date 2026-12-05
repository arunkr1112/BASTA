import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { useImports, useSettingsMutations } from '@/features/settings/hooks';
import type { ImportJob } from '@/features/settings/types';
import { formatDate } from '@/lib/format';

const ENTITIES: ImportJob['entity'][] = ['Students', 'Parents', 'Staff', 'Fee dues', 'Marks', 'Books'];

export function DataImportPage() {
  const imports = useImports();
  const m = useSettingsMutations();
  const [open, setOpen] = useState(false);
  const [entity, setEntity] = useState<ImportJob['entity']>('Students');
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState(50);
  const [commitFor, setCommitFor] = useState<ImportJob | null>(null);
  const [errorsFor, setErrorsFor] = useState<ImportJob | null>(null);

  const columns = useMemo<ColumnDef<ImportJob>[]>(
    () => [
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'entity', header: 'Type', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'fileName', header: 'File' },
      { accessorKey: 'rows', header: 'Rows', cell: ({ row }) => <span className="tabular">{row.original.valid} valid{row.original.invalid ? `, ${row.original.invalid} errors` : ''}</span> },
      { accessorKey: 'by', header: 'By' },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} /> },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            {row.original.invalid ? <Button variant="ghost" size="sm" onClick={() => setErrorsFor(row.original)}>Errors</Button> : null}
            {row.original.status === 'Validated' ? (
              <>
                <Button size="sm" onClick={() => setCommitFor(row.original)}>Commit</Button>
                <Button variant="ghost" size="sm" onClick={() => m.rollbackImport.mutate(row.original.id)}>Discard</Button>
              </>
            ) : null}
            {row.original.status === 'Committed' ? <Button variant="ghost" size="sm" onClick={() => m.rollbackImport.mutate(row.original.id)}>Roll back</Button> : null}
          </div>
        ),
      },
    ],
    [m.rollbackImport],
  );

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Data Import"
        description="Bring existing records in from CSV or Excel. Files are validated first; you preview errors before committing, and every import can be rolled back."
        actions={<Button onClick={() => setOpen(true)} data-testid="new-import">Import a file</Button>}
      />
      <DemoNotice className="mb-4">File upload and parsing are simulated — pick a type and a row count, and the validator generates a realistic result.</DemoNotice>
      <DataTable columns={columns} data={imports.data ?? []} loading={imports.isLoading} searchable={false} getRowId={(j) => j.id} testId="imports-table" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Import a file</DialogTitle><DialogDescription>Choose what you are importing. Download the template first for the correct columns.</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label>What are you importing?</Label><Select value={entity} onValueChange={(v) => setEntity(v as ImportJob['entity'])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ENTITIES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid gap-1.5"><Label htmlFor="imp-file">File name</Label><Input id="imp-file" value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="students-2026-27.csv" /></div>
            <div className="grid gap-1.5"><Label htmlFor="imp-rows">Number of rows</Label><Input id="imp-rows" type="number" min={1} value={rows} onChange={(e) => setRows(Number(e.target.value) || 0)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!fileName.trim() || rows < 1} loading={m.validateImport.isPending} onClick={() => m.validateImport.mutate({ entity, fileName: fileName.trim(), rows }, { onSuccess: () => { setOpen(false); setFileName(''); } })}>Validate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!commitFor} onOpenChange={(o) => !o && setCommitFor(null)} title={`Commit ${commitFor?.fileName}?`} description={`${commitFor?.valid} valid rows will be imported. ${commitFor?.invalid ? `${commitFor.invalid} invalid rows will be skipped.` : ''} You can roll this back afterwards.`} confirmLabel="Commit import" onConfirm={async () => { if (commitFor) await m.commitImport.mutateAsync(commitFor.id); }} />

      <Dialog open={!!errorsFor} onOpenChange={(o) => !o && setErrorsFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Validation errors</DialogTitle><DialogDescription>{errorsFor?.fileName} · {errorsFor?.invalid} rows need fixing</DialogDescription></DialogHeader>
          <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
            {errorsFor?.errors.map((e, i) => <li key={i} className="rounded-md bg-red-soft px-3 py-1.5 text-destructive">{e}</li>)}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
