import { BellRing, UserCheck } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useStaffLookup, useStaffMutations, useSubstitutions } from '@/features/staff/hooks';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function SubstitutionsPage() {
  const perms = usePermissions();
  const [date, setDate] = useState(DEMO_TODAY_ISO);
  const subs = useSubstitutions(date);
  const staffLookup = useStaffLookup();
  const { assignSubstitute } = useStaffMutations();
  const [pendingId, setPendingId] = useState<string>();

  const rows = useMemo(() => subs.data ?? [], [subs.data]);
  const stats = useMemo(() => {
    const absent = new Set(rows.map((r) => r.substitution.absentStaffId)).size;
    const covered = rows.filter((r) => r.substitution.substituteStaffId).length;
    return { absent, covered, uncovered: rows.length - covered };
  }, [rows]);

  const canAssign = perms.has('staff:edit');

  const assign = async (substitutionId: string, substituteStaffId: string) => {
    setPendingId(substitutionId);
    try {
      await assignSubstitute.mutateAsync({ substitutionId, substituteStaffId });
    } finally {
      setPendingId(undefined);
    }
  };

  if (subs.isError) return <ErrorState onRetry={() => subs.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Substitutions"
        description={`Periods left uncovered by absent teachers on ${formatDate(date)}. Suggestions prefer teachers with the lightest load today.`}
        actions={
          <div className="flex items-center gap-2">
            <Label htmlFor="sub-date" className="sr-only">Date</Label>
            <Input id="sub-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-[160px]" />
          </div>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Absent teachers" value={stats.absent} icon={UserCheck} tone={stats.absent ? 'warning' : 'default'} />
        <StatCard label="Uncovered periods" value={stats.uncovered} tone={stats.uncovered ? 'danger' : 'success'} />
        <StatCard label="Covered" value={stats.covered} tone="success" hint={rows.length ? `${Math.round((stats.covered / rows.length) * 100)}% of ${rows.length}` : undefined} />
      </StatGrid>

      <Section title="Uncovered periods" description="Assigning a substitute marks the period covered and notifies the teacher.">
        {subs.isLoading ? (
          <TableSkeleton cols={6} />
        ) : rows.length ? (
          <>
            <DemoNotice className="mb-3">Substitute notifications (SMS / app push) are simulated; the assignment is recorded and shown as Notified.</DemoNotice>
            <Table data-testid="substitutions-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Absent teacher</TableHead>
                  <TableHead>Substitute</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const sub = r.substitution;
                  const assigned = sub.substituteStaffId ? staffLookup.name(sub.substituteStaffId) : null;
                  return (
                    <TableRow key={sub.id}>
                      <TableCell className="font-medium">P{sub.period}</TableCell>
                      <TableCell>{r.sectionLabel}</TableCell>
                      <TableCell>{r.subjectName}</TableCell>
                      <TableCell>{r.absentStaffName}</TableCell>
                      <TableCell>
                        {assigned ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{assigned}</span>
                            {sub.notified ? (
                              <Badge variant="success">
                                <BellRing /> Notified
                              </Badge>
                            ) : (
                              <Badge variant="warning">Not notified</Badge>
                            )}
                          </div>
                        ) : r.suggestions.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {r.suggestions.map((sg) => (
                              <Button
                                key={sg.staffId}
                                size="sm"
                                variant="outline"
                                disabled={!canAssign}
                                loading={pendingId === sub.id && assignSubstitute.variables?.substituteStaffId === sg.staffId}
                                onClick={() => assign(sub.id, sg.staffId)}
                                aria-label={`Assign ${sg.name} to period ${sub.period}`}
                                data-testid="assign-substitute"
                              >
                                {sg.name}
                                <span className="text-muted-foreground">· {sg.loadToday} today</span>
                              </Button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-sm text-amber-ink">No free teacher this period</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </>
        ) : (
          <EmptyState compact title="No teacher is absent" description={`Every scheduled teacher is marked present on ${formatDate(date)}. Nothing to cover.`} />
        )}
      </Section>
    </>
  );
}
