import { ArrowRight, Repeat, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ChangeSectionDialog } from '@/features/students/components/change-section-dialog';
import { useStudents } from '@/features/students/hooks';
import { formatNumber } from '@/lib/format';

export function StudentPromotionsPage() {
  const perms = usePermissions();
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);

  const active = useStudents();
  const left = useStudents({ status: 'Left' });
  const lookup = useAcademicsLookup();

  const classRows = useMemo(() => {
    const sorted = [...lookup.classes].sort((a, b) => a.order - b.order);
    return sorted.map((c, i) => ({
      id: c.id,
      name: c.name,
      stage: c.stage,
      strength: (active.data ?? []).filter((s) => s.classId === c.id).length,
      sections: lookup.sectionsOf(c.id).length,
      promotesTo: sorted[i + 1]?.name ?? null,
    }));
  }, [lookup, active.data]);

  const totalActive = active.data?.length ?? 0;
  const tcIssued = left.data?.length ?? 0;

  if (active.isError) return <ErrorState onRetry={() => active.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Promotions & Transfers"
        description="Class-wise strength and where each class promotes to at year end."
        actions={
          perms.has('students:edit') ? (
            <Button variant="outline" onClick={() => setSectionDialogOpen(true)} data-testid="change-section-open">
              <Repeat /> Change section
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Active students" value={formatNumber(totalActive)} icon={Users} />
        <StatCard label="Classes" value={classRows.length} />
        <StatCard label="TC issued (left)" value={tcIssued} hint="Students marked as left" />
      </StatGrid>

      <DemoNotice className="mb-4">
        This table is informational. Running the full year-end promotion for every class happens from Settings → Year Rollover, which moves whole sections together and archives the outgoing batch.
      </DemoNotice>

      <Section title="Class-wise strength" description={!lookup.ready || active.isLoading ? 'Loading…' : `${classRows.length} classes, ${totalActive} active students.`}>
        <Table data-testid="promotions-table">
          <TableHeader>
            <TableRow>
              <TableHead>Class</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead className="text-right">Sections</TableHead>
              <TableHead className="text-right">Strength</TableHead>
              <TableHead>Promotes to</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {classRows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{r.stage}</TableCell>
                <TableCell className="text-right tabular">{r.sections}</TableCell>
                <TableCell className="text-right font-semibold tabular">{r.strength}</TableCell>
                <TableCell>
                  {r.promotesTo ? (
                    <span className="inline-flex items-center gap-1.5 text-sm">
                      <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden /> {r.promotesTo}
                    </span>
                  ) : (
                    <span className="text-sm text-teal-ink">Graduates</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <ChangeSectionDialog open={sectionDialogOpen} onOpenChange={setSectionDialogOpen} />
    </>
  );
}
