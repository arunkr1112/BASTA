import { differenceInCalendarDays } from 'date-fns';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Clock, MessageSquareWarning, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ComplaintDetailSheet } from '@/features/communication/components/complaint-detail-sheet';
import { ComplaintFormDialog } from '@/features/communication/components/complaint-form-dialog';
import { useCommunicationStats, useComplaints } from '@/features/communication/hooks';
import { COMPLAINT_CATEGORIES, type Complaint } from '@/features/communication/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate, formatNumber } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ANY = '__any__';
const STATUSES: Complaint['status'][] = ['Open', 'In progress', 'Resolved', 'Escalated'];

export function ComplaintsPage() {
  const perms = usePermissions();
  const canCreate = perms.has('communication:view');
  const [status, setStatus] = useState<Complaint['status']>();
  const [category, setCategory] = useState<Complaint['category']>();
  const [createOpen, setCreateOpen] = useState(false);
  const [viewingId, setViewingId] = useState<string>();

  const complaints = useComplaints({ status, category });
  const stats = useCommunicationStats();
  const students = useStudentsLookup();
  // Re-derive from live query data (not a frozen snapshot) so the open sheet reflects
  // assign/resolve/escalate updates without needing to be closed and reopened.
  const viewing = complaints.data?.find((c) => c.id === viewingId);

  const resolvedThisMonth = useMemo(() => {
    const month = DEMO_TODAY_ISO.slice(0, 7);
    return (complaints.data ?? []).filter((c) => c.status === 'Resolved' && c.resolvedOn?.startsWith(month)).length;
  }, [complaints.data]);

  const columns = useMemo<ColumnDef<Complaint>[]>(
    () => [
      { accessorKey: 'ticketNo', header: 'Ticket', size: 110 },
      { accessorKey: 'parentName', header: 'Parent' },
      { id: 'student', header: 'Student', accessorFn: (c) => (c.studentId ? students.name(c.studentId) : '—'), size: 140 },
      { accessorKey: 'subject', header: 'Subject' },
      { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <Badge variant="info">{getValue<string>()}</Badge>, size: 110 },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        id: 'sla',
        header: 'SLA',
        accessorFn: (c) => c.slaDays,
        cell: ({ row }) => {
          const c = row.original;
          const elapsed = differenceInCalendarDays(new Date(`${DEMO_TODAY_ISO}T00:00:00`), new Date(`${c.date}T00:00:00`));
          const overdue = c.status !== 'Resolved' && elapsed > c.slaDays;
          return overdue ? <Badge variant="destructive">{elapsed - c.slaDays}d overdue</Badge> : <span className="text-xs text-muted-foreground">{c.slaDays}d target</span>;
        },
        size: 110,
      },
      { accessorKey: 'assignedTo', header: 'Assigned', cell: ({ getValue }) => getValue<string>() || <span className="text-muted-foreground">Unassigned</span>, size: 140 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
    ],
    [students],
  );

  if (complaints.isError) return <ErrorState onRetry={() => complaints.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="Parent Requests & Complaints"
        description="Track parent requests and complaints from log to resolution with SLA tracking."
        actions={
          canCreate ? (
            <Button onClick={() => setCreateOpen(true)} data-testid="log-complaint">
              <Plus /> Log complaint
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Open" value={formatNumber(stats.data?.openComplaints ?? 0)} tone={(stats.data?.openComplaints ?? 0) > 0 ? 'warning' : 'success'} icon={MessageSquareWarning} testId="stat-open" />
        <StatCard label="Resolved this month" value={formatNumber(resolvedThisMonth)} icon={CheckCircle2} testId="stat-resolved" />
        <StatCard label="Avg. response time" value={`${stats.data?.avgResponseDays ?? 0}d`} icon={Clock} testId="stat-avg-response" />
      </StatGrid>

      <DataTable
        columns={columns}
        data={complaints.data ?? []}
        loading={complaints.isLoading}
        searchPlaceholder="Search by ticket, parent or subject"
        onRowClick={(c) => setViewingId(c.id)}
        getRowId={(c) => c.id}
        emptyTitle="No complaints"
        emptyDescription={status || category ? 'Nothing matches these filters.' : 'No requests or complaints logged yet.'}
        testId="complaints-table"
        toolbar={
          <>
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Complaint['status']))}>
              <SelectTrigger className="w-[150px]" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={category ?? ANY} onValueChange={(v) => setCategory(v === ANY ? undefined : (v as Complaint['category']))}>
              <SelectTrigger className="w-[150px]" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All categories</SelectItem>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <ComplaintFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ComplaintDetailSheet complaint={viewing} onClose={() => setViewingId(undefined)} />
    </>
  );
}
