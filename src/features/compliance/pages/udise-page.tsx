import { Download, IdCard } from 'lucide-react';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useComplianceMutations, useUdiseCompleteness } from '@/features/compliance/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';

export function UdisePage() {
  const udise = useUdiseCompleteness();
  const students = useStudentsLookup();
  const m = useComplianceMutations();
  const canExport = usePermissions().has('compliance:report');

  if (udise.isLoading || !udise.data) return <PageSkeleton />;
  const u = udise.data;

  const exportMissing = (field: string, ids: string[]) =>
    downloadCsv(`udise-missing-${field.toLowerCase().replace(/\s+/g, '-')}`, ['Admission no', 'Student', 'Class'], ids.map((id) => {
      const s = students.get(id);
      return [s?.admissionNo ?? id, s?.name ?? '', s?.classId ?? ''];
    }));

  return (
    <>
      <PageHeader
        eyebrow="Compliance"
        title="UDISE+ & APAAR"
        description="The student data the government asks for, and how complete it is."
        actions={canExport ? <Button variant="outline" loading={m.exportUdise.isPending} onClick={() => m.exportUdise.mutate()}><Download /> Export UDISE+ data</Button> : undefined}
      />
      <StatGrid className="mb-6">
        <StatCard label="UDISE+ completeness" value={`${u.percent}%`} tone={u.percent < 85 ? 'warning' : 'success'} />
        <StatCard label="Students" value={u.total} />
        <StatCard label="APAAR assigned" value={`${u.apaarAssigned} / ${u.total}`} icon={IdCard} tone={u.apaarAssigned < u.total ? 'warning' : 'success'} />
        <StatCard label="Fields with gaps" value={u.missing.filter((x) => x.count > 0).length} />
      </StatGrid>

      <DemoNotice className="mb-4">UDISE+ and APAAR submission portals are external. Export here produces the data file; the upload itself is done on the government portal.</DemoNotice>

      <Section title="Missing data" description="Fill these in to reach 100% completeness before the annual submission.">
        <Table>
          <TableHeader><TableRow><TableHead>Field</TableHead><TableHead>Records missing</TableHead><TableHead>Why it matters</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {u.missing.map((row) => (
              <TableRow key={row.field}>
                <TableCell className="font-medium">{row.field}</TableCell>
                <TableCell className="tabular">{row.count}</TableCell>
                <TableCell className="text-muted-foreground">{row.impact}</TableCell>
                <TableCell className="text-right">{row.count > 0 && canExport ? <Button variant="ghost" size="sm" onClick={() => exportMissing(row.field, row.studentIds)}>Export list</Button> : row.count === 0 ? <span className="text-xs text-teal-ink">Complete</span> : null}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </>
  );
}
