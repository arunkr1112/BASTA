import type { ColumnDef } from '@tanstack/react-table';
import { BarChart3, ClipboardList, Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ExamDialog } from '@/features/exams/components/exam-dialog';
import { useExamsMutations } from '@/features/exams/hooks';
import type { Exam } from '@/features/exams/types';
import { formatDateRange } from '@/features/exams/utils';
import { useSchool } from '@/features/school/hooks';
import { formatDate } from '@/lib/format';

export function ExamsTab({ exams }: { exams: Exam[] }) {
  const perms = usePermissions();
  const school = useSchool();
  const { updateExam, removeExam } = useExamsMutations();
  const [dialog, setDialog] = useState<{ open: boolean; exam?: Exam }>({ open: false });
  const [toRemove, setToRemove] = useState<Exam | null>(null);
  const [toIssue, setToIssue] = useState<Exam | null>(null);

  const canCreate = perms.has('exams:create');
  const canEnter = perms.has('exams:enter_marks');
  const termName = useMemo(() => {
    const map = new Map((school.data?.terms ?? []).map((t) => [t.id, t.name]));
    return (id: string) => map.get(id) ?? '—';
  }, [school.data?.terms]);

  const columns = useMemo<ColumnDef<Exam>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Exam',
        cell: ({ row }) => (
          <div>
            <div className="font-medium">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{termName(row.original.termId)}</div>
          </div>
        ),
      },
      {
        accessorKey: 'startDate',
        header: 'Dates',
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDateRange(row.original.startDate, row.original.endDate, formatDate)}</span>,
      },
      { accessorKey: 'maxMarks', header: 'Max marks', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 100 },
      { accessorKey: 'weightage', header: 'Weightage', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}%</span>, size: 100 },
      {
        id: 'classes',
        header: 'Classes',
        accessorFn: (e) => e.classIds.length,
        cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>,
        size: 90,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      {
        id: 'hallTickets',
        header: 'Hall tickets',
        accessorFn: (e) => (e.hallTicketsIssued ? 'Issued' : 'Not issued'),
        cell: ({ row }) => (row.original.hallTicketsIssued ? <Badge variant="success">Issued</Badge> : <Badge variant="outline">Not issued</Badge>),
        size: 120,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const e = row.original;
          const hasResults = e.status === 'Published' || e.status === 'Marks entry';
          return (
            <div className="flex items-center justify-end gap-0.5">
              {canEnter && e.status !== 'Published' ? (
                <Button asChild variant="ghost" size="icon-sm">
                  <Link to={`/exams/${e.id}/marks`} aria-label={`Enter marks for ${e.name}`} title="Enter marks">
                    <ClipboardList />
                  </Link>
                </Button>
              ) : null}
              {hasResults ? (
                <Button asChild variant="ghost" size="icon-sm">
                  <Link to={`/exams/${e.id}/results`} aria-label={`Results for ${e.name}`} title="Results">
                    <BarChart3 />
                  </Link>
                </Button>
              ) : null}
              {canCreate && !e.hallTicketsIssued ? (
                <Button variant="ghost" size="icon-sm" aria-label={`Issue hall tickets for ${e.name}`} title="Issue hall tickets" onClick={() => setToIssue(e)}>
                  <Ticket />
                </Button>
              ) : null}
              {canCreate ? (
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${e.name}`} title="Edit" onClick={() => setDialog({ open: true, exam: e })}>
                  <Pencil />
                </Button>
              ) : null}
              {canCreate ? (
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${e.name}`} title="Remove" onClick={() => setToRemove(e)}>
                  <Trash2 className="text-destructive" />
                </Button>
              ) : null}
            </div>
          );
        },
      },
    ],
    [canCreate, canEnter, termName],
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={exams}
        searchPlaceholder="Search exams"
        getRowId={(e) => e.id}
        paginate={false}
        emptyTitle="No exams yet"
        emptyDescription="Create the first exam of the session to start scheduling and marks entry."
        emptyAction={
          canCreate ? (
            <Button size="sm" onClick={() => setDialog({ open: true })}>
              <Plus /> Create exam
            </Button>
          ) : undefined
        }
        testId="exams-table"
        toolbar={
          canCreate ? (
            <Button onClick={() => setDialog({ open: true })} data-testid="create-exam">
              <Plus /> Create exam
            </Button>
          ) : null
        }
      />

      <ExamDialog open={dialog.open} exam={dialog.exam} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />

      <ConfirmDialog
        open={toRemove !== null}
        onOpenChange={(open) => {
          if (!open) setToRemove(null);
        }}
        title={`Remove ${toRemove?.name ?? 'exam'}?`}
        description="The exam and its schedule are deleted. Exams with marks already entered cannot be removed."
        confirmLabel="Remove exam"
        destructive
        loading={removeExam.isPending}
        onConfirm={async () => {
          if (!toRemove) return;
          // Conflicts (marks exist) surface as an error toast from the mutation; keep the dialog flow simple.
          await removeExam.mutateAsync(toRemove.id).catch(() => undefined);
          setToRemove(null);
        }}
      />

      <ConfirmDialog
        open={toIssue !== null}
        onOpenChange={(open) => {
          if (!open) setToIssue(null);
        }}
        title={`Issue hall tickets for ${toIssue?.name ?? 'exam'}?`}
        description={
          <span className="flex flex-col gap-2">
            <span>
              Hall tickets are generated for every active student in {toIssue?.classIds.length ?? 0} class{toIssue?.classIds.length === 1 ? '' : 'es'} and parents are notified.
            </span>
            <DemoNotice>Ticket PDFs and the parent notification are simulated; the exam is simply marked as issued.</DemoNotice>
          </span>
        }
        confirmLabel="Issue hall tickets"
        loading={updateExam.isPending}
        onConfirm={async () => {
          if (!toIssue) return;
          await updateExam.mutateAsync({ id: toIssue.id, patch: { hallTicketsIssued: true } }).catch(() => undefined);
          setToIssue(null);
        }}
      />
    </>
  );
}
