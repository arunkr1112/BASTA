import { useState } from 'react';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useComplianceMutations, useGovReturns, useRteSummary } from '@/features/compliance/hooks';
import type { GovReturn } from '@/features/compliance/types';
import { formatDate, formatINR } from '@/lib/format';

export function RteReturnsPage() {
  const rte = useRteSummary();
  const returns = useGovReturns();
  const m = useComplianceMutations();
  const canSubmit = usePermissions().has('compliance:submit');
  const [submitFor, setSubmitFor] = useState<GovReturn | null>(null);
  const [reference, setReference] = useState('');

  if (rte.isLoading || !rte.data) return <PageSkeleton />;
  const r = rte.data;

  return (
    <>
      <PageHeader eyebrow="Compliance" title="RTE & Government Returns" description="Right-to-Education quota and the periodic returns due to the board and department." />

      <Tabs defaultValue="rte">
        <TabsList><TabsTrigger value="rte">RTE</TabsTrigger><TabsTrigger value="returns">Government returns</TabsTrigger></TabsList>

        <TabsContent value="rte">
          <StatGrid className="mb-4">
            <StatCard label="RTE quota" value={`${r.quota} seats`} />
            <StatCard label="Enrolled" value={r.enrolled} tone="success" />
            <StatCard label="Vacant" value={r.vacant} tone={r.vacant ? 'warning' : 'default'} />
            <StatCard label="Reimbursement expected" value={formatINR(r.reimbursementExpected)} />
          </StatGrid>
          <Section title="RTE students">
            {r.students.length ? (
              <Table>
                <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Class</TableHead><TableHead>Admitted since</TableHead></TableRow></TableHeader>
                <TableBody>{r.students.map((s) => <TableRow key={s.studentId}><TableCell className="font-medium">{s.name}</TableCell><TableCell>{s.classLabel}</TableCell><TableCell>{formatDate(s.since)}</TableCell></TableRow>)}</TableBody>
              </Table>
            ) : <p className="text-sm text-muted-foreground">No RTE students on record.</p>}
          </Section>
        </TabsContent>

        <TabsContent value="returns">
          <Section title="Government returns" description="Periodic submissions to UDISE+, the board and government departments.">
            <Table>
              <TableHeader><TableRow><TableHead>Return</TableHead><TableHead>Authority</TableHead><TableHead>Period</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {(returns.data ?? []).map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="font-medium">{g.name}</TableCell><TableCell>{g.authority}</TableCell><TableCell>{g.period}</TableCell><TableCell>{formatDate(g.dueDate)}</TableCell><TableCell><StatusBadge status={g.status} /></TableCell>
                    <TableCell className="text-right">{g.status !== 'Submitted' && canSubmit ? <Button size="sm" variant="outline" onClick={() => { setSubmitFor(g); setReference(''); }}>Mark submitted</Button> : g.submittedOn ? <span className="text-xs text-muted-foreground">{g.reference}</span> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </TabsContent>
      </Tabs>

      <Dialog open={!!submitFor} onOpenChange={(o) => !o && setSubmitFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Mark as submitted</DialogTitle><DialogDescription>{submitFor?.name} · {submitFor?.period}. Enter the acknowledgement reference from the portal.</DialogDescription></DialogHeader>
          <div className="grid gap-1.5"><Label htmlFor="ref">Reference number</Label><Input id="ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. UDISE-2627-…" /></div>
          <KeyValueList items={[{ label: 'Authority', value: submitFor?.authority ?? '' }, { label: 'Due date', value: submitFor ? formatDate(submitFor.dueDate) : '' }]} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitFor(null)}>Cancel</Button>
            <Button disabled={!reference.trim()} loading={m.markSubmitted.isPending} onClick={() => submitFor && m.markSubmitted.mutate({ id: submitFor.id, reference: reference.trim() }, { onSuccess: () => setSubmitFor(null) })}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
