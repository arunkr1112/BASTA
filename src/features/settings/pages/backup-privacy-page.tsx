import { Database, Download } from 'lucide-react';
import { useState } from 'react';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useBackups, useDataRequests, usePrivacy, useRetention, useSettingsMutations } from '@/features/settings/hooks';
import type { DataRequest, SettingsState } from '@/features/settings/types';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { formatDate, formatDateTime } from '@/lib/format';

export function BackupPrivacyPage() {
  const backups = useBackups();
  const requests = useDataRequests();
  const retention = useRetention();
  const privacy = usePrivacy();
  const m = useSettingsMutations();
  const canEdit = usePermissions().has('settings:edit_school');
  const [newReq, setNewReq] = useState(false);
  const [req, setReq] = useState({ type: 'Export' as DataRequest['type'], requestedBy: '', subject: '' });

  if (backups.isLoading || privacy.isLoading) return <PageSkeleton />;
  const p = privacy.data!;

  return (
    <>
      <PageHeader eyebrow="Settings" title="Backup & Privacy" description="Keep data safe and meet DPDP obligations: backups, data-subject requests, retention and minors' data access." />
      <DemoNotice className="mb-4">Backups and exports are simulated. In production these run on the server and are encrypted at rest.</DemoNotice>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Backups" actions={canEdit ? <Button size="sm" loading={m.runBackup.isPending} onClick={() => m.runBackup.mutate()}><Database /> Back up now</Button> : undefined}>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Type</TableHead><TableHead>Size</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {(backups.data ?? []).slice(0, 6).map((b) => (
                <TableRow key={b.id}><TableCell className="text-sm">{formatDateTime(b.at)}</TableCell><TableCell>{b.type}</TableCell><TableCell className="tabular">{b.sizeMb} MB</TableCell><TableCell><StatusBadge status={b.status} /></TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>

        <Section title="Privacy settings">
          <div className="space-y-3">
            <label className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <span><span className="font-medium">Require parent consent (DPDP)</span><span className="block text-xs text-muted-foreground">Collect consent before processing a child's data</span></span>
              <Switch checked={p.consentRequired} disabled={!canEdit} onCheckedChange={(v) => m.updatePrivacy.mutate({ consentRequired: v })} />
            </label>
            <div className="rounded-lg border border-line px-3 py-2.5">
              <Label className="mb-1.5">Who can view a minor's full record</Label>
              <Select value={p.minorsDataAccess} disabled={!canEdit} onValueChange={(v) => m.updatePrivacy.mutate({ minorsDataAccess: v as SettingsState['privacy']['minorsDataAccess'] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{(['Admin only', 'Admin and class teacher', 'All staff'] as const).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
              <span><span className="font-medium">Usage analytics</span><span className="block text-xs text-muted-foreground">No student personal data is ever sent to analytics</span></span>
              <Switch checked={p.analyticsEnabled} disabled={!canEdit} onCheckedChange={(v) => m.updatePrivacy.mutate({ analyticsEnabled: v })} />
            </label>
            <Button variant="outline" className="w-full" loading={m.exportAllData.isPending} onClick={() => m.exportAllData.mutate()}><Download /> Export all data</Button>
          </div>
        </Section>
      </div>

      <Section title="Data-subject requests" className="mt-4" actions={canEdit ? <Button size="sm" variant="outline" onClick={() => setNewReq(true)}>Log a request</Button> : undefined}>
        <Table>
          <TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Requested by</TableHead><TableHead>Subject</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {(requests.data ?? []).map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.type}</TableCell><TableCell>{r.requestedBy}</TableCell><TableCell>{r.subject}</TableCell><TableCell>{formatDate(r.date)}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell>
                <TableCell className="text-right">{r.status === 'Open' && canEdit ? <div className="flex justify-end gap-1"><Button size="sm" onClick={() => m.resolveDataRequest.mutate({ id: r.id, status: 'Done' })}>Mark done</Button><Button size="sm" variant="ghost" onClick={() => m.resolveDataRequest.mutate({ id: r.id, status: 'Rejected' })}>Reject</Button></div> : r.resolvedOn ? <span className="text-xs text-muted-foreground">{formatDate(r.resolvedOn)}</span> : null}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Retention policy" className="mt-4">
        <Table>
          <TableHeader><TableRow><TableHead>Record type</TableHead><TableHead>Keep for</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
          <TableBody>
            {(retention.data ?? []).map((r) => <TableRow key={r.entity}><TableCell className="font-medium">{r.entity}</TableCell><TableCell>{r.years} years</TableCell><TableCell className="text-muted-foreground">{r.note || '—'}</TableCell></TableRow>)}
          </TableBody>
        </Table>
      </Section>

      <Dialog open={newReq} onOpenChange={setNewReq}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log a data request</DialogTitle><DialogDescription>Record a DPDP request from a parent or guardian.</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5"><Label>Type</Label><Select value={req.type} onValueChange={(v) => setReq({ ...req, type: v as DataRequest['type'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{(['Export', 'Deletion', 'Correction', 'Access'] as const).map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid gap-1.5"><Label htmlFor="rq-by">Requested by</Label><Input id="rq-by" value={req.requestedBy} onChange={(e) => setReq({ ...req, requestedBy: e.target.value })} placeholder="Parent — name" /></div>
            <div className="grid gap-1.5"><Label htmlFor="rq-sub">Subject</Label><Textarea id="rq-sub" rows={2} value={req.subject} onChange={(e) => setReq({ ...req, subject: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewReq(false)}>Cancel</Button>
            <Button disabled={!req.requestedBy.trim() || !req.subject.trim()} loading={m.createDataRequest.isPending} onClick={() => m.createDataRequest.mutate(req, { onSuccess: () => { setNewReq(false); setReq({ type: 'Export', requestedBy: '', subject: '' }); } })}>Log request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
