import type { ColumnDef } from '@tanstack/react-table';
import { Check, LogIn, LogOut, Plus, UserPlus, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { IssuePassDialog } from '@/features/hostel/components/issue-pass-dialog';
import { LogVisitorDialog } from '@/features/hostel/components/log-visitor-dialog';
import { useHostelMutations, useHostelPasses, useHostelVisitors } from '@/features/hostel/hooks';
import type { HostelPass, HostelVisitor } from '@/features/hostel/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDateShort, formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function HostelPassesPage() {
  const perms = usePermissions();
  const canManage = perms.has('hostel:passes');

  const passes = useHostelPasses();
  const visitors = useHostelVisitors(DEMO_TODAY_ISO);
  const studentsLookup = useStudentsLookup();
  const { decidePass, markOut, markReturned, visitorOut } = useHostelMutations();

  const [issueOpen, setIssueOpen] = useState(false);
  const [visitorOpen, setVisitorOpen] = useState(false);

  const passColumns = useMemo<ColumnDef<HostelPass>[]>(
    () => [
      { accessorKey: 'passNo', header: 'Pass no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 110 },
      { id: 'student', header: 'Student', accessorFn: (p) => studentsLookup.name(p.studentId) },
      { accessorKey: 'type', header: 'Type' },
      {
        id: 'dates',
        header: 'From – To',
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDateShort(row.original.from)} – {formatDateShort(row.original.to)}
          </span>
        ),
      },
      {
        id: 'parentApproved',
        header: 'Parent approved',
        accessorFn: (p) => (p.parentApproved ? 'Yes' : 'No'),
        cell: ({ row }) => (row.original.parentApproved ? <Check className="size-4 text-teal-ink" aria-label="Yes" /> : <X className="size-4 text-muted-foreground" aria-label="No" />),
        size: 110,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: HostelPass } }) => {
                const p = row.original;
                if (p.status === 'Pending') {
                  return (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" loading={decidePass.isPending} onClick={() => decidePass.mutate({ id: p.id, status: 'Approved' })}>
                        Approve
                      </Button>
                      <Button size="sm" variant="ghost" loading={decidePass.isPending} onClick={() => decidePass.mutate({ id: p.id, status: 'Rejected' })}>
                        Reject
                      </Button>
                    </div>
                  );
                }
                if (p.status === 'Approved') {
                  return (
                    <div className="flex justify-end">
                      <Button size="sm" variant="outline" loading={markOut.isPending} onClick={() => markOut.mutate(p.id)}>
                        <LogOut className="size-3.5" /> Mark out
                      </Button>
                    </div>
                  );
                }
                if (p.status === 'Out' || p.status === 'Overdue') {
                  return (
                    <div className="flex justify-end">
                      <Button size="sm" variant="outline" loading={markReturned.isPending} onClick={() => markReturned.mutate(p.id)}>
                        <LogIn className="size-3.5" /> Mark returned
                      </Button>
                    </div>
                  );
                }
                return null;
              },
              size: 180,
            } satisfies ColumnDef<HostelPass>,
          ]
        : []),
    ],
    [studentsLookup, canManage, decidePass, markOut, markReturned],
  );

  const visitorColumns = useMemo<ColumnDef<HostelVisitor>[]>(
    () => [
      { accessorKey: 'visitorName', header: 'Visitor' },
      { accessorKey: 'relation', header: 'Relation' },
      { id: 'student', header: 'Meeting', accessorFn: (v) => studentsLookup.name(v.studentId) },
      { id: 'inTime', header: 'In', accessorFn: (v) => formatTime(`${v.date}T${v.inTime}`), size: 90 },
      { id: 'outTime', header: 'Out', accessorFn: (v) => (v.outTime ? formatTime(`${v.date}T${v.outTime}`) : '—'), size: 90 },
      { accessorKey: 'purpose', header: 'Purpose' },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: HostelVisitor } }) =>
                row.original.outTime ? null : (
                  <Button size="sm" variant="outline" loading={visitorOut.isPending} onClick={() => visitorOut.mutate(row.original.id)}>
                    Sign out
                  </Button>
                ),
              size: 110,
            } satisfies ColumnDef<HostelVisitor>,
          ]
        : []),
    ],
    [studentsLookup, canManage, visitorOut],
  );

  if (passes.isError || visitors.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void passes.refetch();
          void visitors.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Hostel"
        title="Visitors & Leave Passes"
        description="Track leave passes and today's visitor log."
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setVisitorOpen(true)}>
                <UserPlus /> Log visitor
              </Button>
              <Button onClick={() => setIssueOpen(true)} data-testid="open-issue-pass">
                <Plus /> Issue pass
              </Button>
            </>
          ) : null
        }
      />

      <Section title="Leave passes" className="mb-6">
        <DataTable columns={passColumns} data={passes.data ?? []} loading={passes.isLoading} searchPlaceholder="Search passes" getRowId={(p) => p.id} emptyTitle="No leave passes" testId="passes-table" />
      </Section>

      <Section title="Visitors today" description={formatDateShort(DEMO_TODAY_ISO)}>
        <DataTable columns={visitorColumns} data={visitors.data ?? []} loading={visitors.isLoading} searchable={false} paginate={false} getRowId={(v) => v.id} emptyTitle="No visitors logged today" testId="visitors-table" />
      </Section>

      <IssuePassDialog open={issueOpen} onOpenChange={setIssueOpen} />
      <LogVisitorDialog open={visitorOpen} onOpenChange={setVisitorOpen} />
    </>
  );
}
