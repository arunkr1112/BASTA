import { ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRolloverPreview, useSettingsMutations } from '@/features/settings/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { formatINR } from '@/lib/format';

export function YearRolloverPage() {
  const preview = useRolloverPreview();
  const m = useSettingsMutations();
  const canEdit = usePermissions().has('settings:edit_school');
  const [confirm, setConfirm] = useState(false);

  if (preview.isLoading) return <PageSkeleton />;
  const p = preview.data!;

  return (
    <>
      <PageHeader eyebrow="Settings" title="Year Rollover" description="Move the school to a new session: promote students, carry forward dues and archive the current year." />
      <DemoNotice className="mb-4">Rollover is simulated here — nothing in the demo data is changed. In production this is a guided, reversible migration.</DemoNotice>

      <div className="mb-6 flex items-center justify-center gap-4 rounded-2xl border border-line bg-card p-6">
        <div className="text-center"><div className="text-xs text-muted-foreground uppercase">Current session</div><div className="font-display text-2xl font-semibold">{p.fromYear}</div></div>
        <ArrowRight className="size-6 text-orange" />
        <div className="text-center"><div className="text-xs text-muted-foreground uppercase">New session</div><div className="font-display text-2xl font-semibold text-navy">{p.toYear}</div></div>
      </div>

      <StatGrid className="mb-6">
        <StatCard label="Students to promote" value={p.classes.reduce((a, c) => a + (c.promoteTo ? c.students : 0), 0)} />
        <StatCard label="Graduating" value={p.graduating} hint="Become alumni" />
        <StatCard label="Open dues to carry" value={p.openDues} hint={formatINR(p.openDuesAmount)} tone={p.openDues ? 'warning' : 'default'} />
        <StatCard label="Exams unpublished" value={p.unpublishedExams} tone={p.unpublishedExams ? 'danger' : 'success'} />
      </StatGrid>

      <Section title="Promotion plan">
        <Table>
          <TableHeader><TableRow><TableHead>Class</TableHead><TableHead>Students</TableHead><TableHead>Promotes to</TableHead></TableRow></TableHeader>
          <TableBody>
            {p.classes.map((c) => (
              <TableRow key={c.classId}><TableCell className="font-medium">{c.className}</TableCell><TableCell className="tabular">{c.students}</TableCell><TableCell>{c.promoteTo ? <span className="inline-flex items-center gap-1">{c.promoteTo}</span> : <span className="text-amber-ink">Graduates → Alumni</span>}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Readiness" className="mt-4">
        {p.ready ? (
          <div className="flex items-center gap-2 text-teal-ink"><CheckCircle2 className="size-5" /> Everything is ready for rollover.</div>
        ) : (
          <ul className="space-y-1.5">
            {p.blockers.map((b, i) => <li key={i} className="flex items-center gap-2 text-sm text-amber-ink"><AlertTriangle className="size-4" /> {b}</li>)}
          </ul>
        )}
        {canEdit ? <Button className="mt-4" disabled={!p.ready} loading={m.simulateRollover.isPending} onClick={() => setConfirm(true)}>Simulate rollover</Button> : null}
      </Section>

      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={`Roll over to ${p.toYear}?`} description="This simulates the rollover and logs it. No demo data is actually changed — it is safe to run." confirmLabel="Run simulation" onConfirm={async () => { await m.simulateRollover.mutateAsync(); }} />
    </>
  );
}
