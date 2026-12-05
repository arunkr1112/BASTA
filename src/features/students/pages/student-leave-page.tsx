import type { ColumnDef } from '@tanstack/react-table';
import { Check, Plus, ShieldCheck, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { IssueEarlyPassDialog } from '@/features/students/components/issue-early-pass-dialog';
import { useEarlyPasses, useStudentLeaves, useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import type { StudentLeave } from '@/features/students/types';
import { formatDate, formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function StudentLeavePage() {
  const perms = usePermissions();
  const canEdit = perms.has('students:edit');
  const [passOpen, setPassOpen] = useState(false);
  const [decidingId, setDecidingId] = useState<string>();
  const [verifyingId, setVerifyingId] = useState<string>();

  const leaves = useStudentLeaves();
  const passes = useEarlyPasses(DEMO_TODAY_ISO);
  const students = useStudentsLookup();
  const { decideLeave, verifyEarlyPass } = useStudentMutations();

  const decide = useCallback(
    async (id: string, status: 'Approved' | 'Rejected') => {
      setDecidingId(id);
      try {
        await decideLeave.mutateAsync({ id, status });
      } finally {
        setDecidingId(undefined);
      }
    },
    [decideLeave],
  );

  const verify = async (id: string) => {
    setVerifyingId(id);
    try {
      await verifyEarlyPass.mutateAsync(id);
    } finally {
      setVerifyingId(undefined);
    }
  };

  const leaveColumns = useMemo<ColumnDef<StudentLeave>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (l) => students.name(l.studentId),
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { id: 'type', header: 'Type', accessorFn: (l) => l.type, cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 130 },
      {
        id: 'dates',
        header: 'Dates',
        accessorFn: (l) => l.from,
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDate(row.original.from)}
            {row.original.to !== row.original.from ? ` – ${formatDate(row.original.to)}` : ''}
          </span>
        ),
        size: 180,
      },
      { accessorKey: 'reason', header: 'Reason', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>()}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }) =>
                row.original.status === 'Pending' ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" loading={decidingId === row.original.id} onClick={(e) => { e.stopPropagation(); void decide(row.original.id, 'Approved'); }} data-testid="leave-approve">
                      <Check /> Approve
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" loading={decidingId === row.original.id} onClick={(e) => { e.stopPropagation(); void decide(row.original.id, 'Rejected'); }} data-testid="leave-reject">
                      <X /> Reject
                    </Button>
                  </div>
                ) : null,
              size: 190,
            } satisfies ColumnDef<StudentLeave>,
          ]
        : []),
    ],
    [students, canEdit, decidingId, decide],
  );

  if (leaves.isError) return <ErrorState onRetry={() => leaves.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Leave & Early Pickup"
        description="Leave requests from parents and today's early-pickup gate passes."
        actions={
          canEdit ? (
            <Button onClick={() => setPassOpen(true)} data-testid="issue-early-pass">
              <Plus /> Issue early pass
            </Button>
          ) : null
        }
      />

      <Section title="Leave requests" description="Approving or rejecting notifies the parent through the app." className="mb-4">
        <DataTable
          columns={leaveColumns}
          data={leaves.data ?? []}
          loading={leaves.isLoading || !students.ready}
          searchPlaceholder="Search students"
          getRowId={(l) => l.id}
          emptyTitle="No leave requests"
          testId="leave-requests-table"
          initialSorting={[{ id: 'dates', desc: true }]}
        />
      </Section>

      <Section title="Early passes today" description={`Gate passes issued for ${formatDate(DEMO_TODAY_ISO)}.`}>
        {passes.isLoading ? (
          <TableSkeleton cols={6} />
        ) : (passes.data ?? []).length ? (
          <Table data-testid="early-passes-table">
            <TableHeader>
              <TableRow>
                <TableHead>Pass no</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Picked up by</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Issued by</TableHead>
                <TableHead>Gate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(passes.data ?? []).map((p) => {
                const s = students.get(p.studentId);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs">{p.passNo}</TableCell>
                    <TableCell>
                      <PersonCell name={s?.name ?? p.studentId} sub={s?.admissionNo} />
                    </TableCell>
                    <TableCell>{formatTime(`${p.date}T${p.time}`)}</TableCell>
                    <TableCell>
                      {p.pickedBy} <span className="text-xs text-muted-foreground">({p.relation})</span>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">{p.reason}</TableCell>
                    <TableCell>{p.issuedBy}</TableCell>
                    <TableCell>
                      {p.verifiedAtGate ? (
                        <Badge variant="success">
                          <ShieldCheck /> Verified
                        </Badge>
                      ) : canEdit ? (
                        <Button size="sm" variant="outline" loading={verifyingId === p.id} onClick={() => void verify(p.id)} data-testid="verify-gate-pass">
                          Verify at gate
                        </Button>
                      ) : (
                        <Badge variant="warning">Pending</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <EmptyState compact title="No early passes today" description="Issue one when a parent arrives to pick up a student early." />
        )}
      </Section>

      <IssueEarlyPassDialog open={passOpen} onOpenChange={setPassOpen} />
    </>
  );
}
