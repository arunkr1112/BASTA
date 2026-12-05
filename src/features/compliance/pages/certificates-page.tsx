import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useCertificates, useComplianceMutations, useInspections } from '@/features/compliance/hooks';
import type { Certificate } from '@/features/compliance/types';
import { formatDate } from '@/lib/format';

const TYPES: Certificate['type'][] = ['Affiliation', 'Licence', 'Safety', 'Transport', 'Health'];

function daysLeft(iso?: string) {
  if (!iso) return Infinity;
  return Math.round((new Date(iso).getTime() - Date.now()) / 86400000);
}
function expiryStatus(iso?: string) {
  if (!iso) return 'Permanent';
  const d = daysLeft(iso);
  return d < 0 ? 'Expired' : d <= 30 ? 'Expiring' : 'Valid';
}

/** Shared page for both "Affiliation & Licences" and "Safety Certificates"; `scope` filters the set. */
export function CertificatesPage({ scope }: { scope: 'affiliation' | 'safety' }) {
  const affiliationTypes: Certificate['type'][] = ['Affiliation', 'Licence'];
  const safetyTypes: Certificate['type'][] = ['Safety', 'Transport', 'Health'];
  const allowed = scope === 'affiliation' ? affiliationTypes : safetyTypes;

  const certs = useCertificates();
  const inspections = useInspections();
  const m = useComplianceMutations();
  const canEdit = usePermissions().has('compliance:upload');
  const [edit, setEdit] = useState<Partial<Certificate> | null>(null);
  const [removeFor, setRemoveFor] = useState<Certificate | null>(null);

  const data = useMemo(() => (certs.data ?? []).filter((c) => allowed.includes(c.type)), [certs.data, allowed]);

  const columns = useMemo<ColumnDef<Certificate>[]>(
    () => [
      { accessorKey: 'name', header: 'Certificate', cell: ({ row }) => <div><div className="font-medium">{row.original.name}</div><div className="text-xs text-muted-foreground">{row.original.authority}</div></div> },
      { accessorKey: 'number', header: 'Number', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span> },
      { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} /> },
      { accessorKey: 'issuedOn', header: 'Issued', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { accessorKey: 'expiresOn', header: 'Expires', cell: ({ row }) => (row.original.expiresOn ? formatDate(row.original.expiresOn) : 'Permanent') },
      { id: 'status', header: 'Status', accessorFn: (c) => expiryStatus(c.expiresOn), cell: ({ row }) => <StatusBadge status={expiryStatus(row.original.expiresOn)} /> },
      { accessorKey: 'responsible', header: 'Responsible' },
      { id: 'file', header: 'File', cell: ({ row }) => <StatusBadge status={row.original.fileUploaded ? 'Uploaded' : 'Pending'} /> },
      ...(canEdit
        ? [{
            id: 'actions', header: '', enableSorting: false,
            cell: ({ row }: { row: { original: Certificate } }) => (
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => setEdit(row.original)}>Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => setRemoveFor(row.original)}>Remove</Button>
              </div>
            ),
          } as ColumnDef<Certificate>]
        : []),
    ],
    [canEdit],
  );

  return (
    <>
      <PageHeader
        eyebrow="Compliance"
        title={scope === 'affiliation' ? 'Affiliation & Licences' : 'Safety Certificates'}
        description={scope === 'affiliation' ? 'Board affiliation, recognitions and statutory registrations.' : 'Fire, building, transport and health certificates with expiry tracking.'}
        actions={canEdit ? <Button onClick={() => setEdit({ type: allowed[0], fileUploaded: false })}><Plus /> Add certificate</Button> : undefined}
      />
      <DataTable columns={columns} data={data} loading={certs.isLoading} searchPlaceholder="Search certificates" getRowId={(c) => c.id} initialSorting={[{ id: 'status', desc: false }]} testId="certificates-table" />

      {scope === 'safety' ? (
        <Section title="Inspection history" className="mt-4">
          <Table>
            <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Inspector</TableHead><TableHead>Authority</TableHead><TableHead>Result</TableHead><TableHead>Report</TableHead></TableRow></TableHeader>
            <TableBody>
              {(inspections.data ?? []).map((i) => (
                <TableRow key={i.id}><TableCell>{formatDate(i.date)}</TableCell><TableCell className="font-medium">{i.inspector}</TableCell><TableCell>{i.authority}</TableCell><TableCell><StatusBadge status={i.result} /></TableCell><TableCell><StatusBadge status={i.reportUploaded ? 'Uploaded' : 'Pending'} /></TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      ) : null}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? 'Edit certificate' : 'Add certificate'}</DialogTitle></DialogHeader>
          {edit ? (
            <div className="grid gap-3">
              <div className="grid gap-1.5"><Label>Name</Label><Input value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label>Authority</Label><Input value={edit.authority ?? ''} onChange={(e) => setEdit({ ...edit, authority: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Number</Label><Input value={edit.number ?? ''} onChange={(e) => setEdit({ ...edit, number: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Type</Label><Select value={edit.type} onValueChange={(v) => setEdit({ ...edit, type: v as Certificate['type'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-1.5"><Label>Responsible</Label><Input value={edit.responsible ?? ''} onChange={(e) => setEdit({ ...edit, responsible: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Issued on</Label><Input type="date" value={edit.issuedOn ?? ''} onChange={(e) => setEdit({ ...edit, issuedOn: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Expires on</Label><Input type="date" value={edit.expiresOn ?? ''} onChange={(e) => setEdit({ ...edit, expiresOn: e.target.value || undefined })} /></div>
              </div>
              <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => setEdit({ ...edit, fileUploaded: !edit.fileUploaded })}><Upload /> {edit.fileUploaded ? 'File attached (simulated)' : 'Attach file (simulated)'}</Button>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
            <Button
              disabled={!edit?.name?.trim() || !edit?.authority?.trim() || !edit?.issuedOn}
              loading={m.upsertCertificate.isPending}
              onClick={() => edit && m.upsertCertificate.mutate({ id: edit.id, name: edit.name!, authority: edit.authority!, number: edit.number ?? '', type: edit.type!, issuedOn: edit.issuedOn!, expiresOn: edit.expiresOn, responsible: edit.responsible ?? 'Admin', fileUploaded: edit.fileUploaded ?? false, notes: edit.notes } as never, { onSuccess: () => setEdit(null) })}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!removeFor} onOpenChange={(o) => !o && setRemoveFor(null)} title={`Remove ${removeFor?.name}?`} description="This removes the certificate record. You can add it again later." confirmLabel="Remove" destructive onConfirm={async () => { if (removeFor) await m.removeCertificate.mutateAsync(removeFor.id); }} />
    </>
  );
}
