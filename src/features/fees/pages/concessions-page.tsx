import type { ColumnDef } from '@tanstack/react-table';
import { Check, Pencil, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ConcessionTypeDialog } from '@/features/fees/components/concession-type-dialog';
import { RequestConcessionDialog } from '@/features/fees/components/request-concession-dialog';
import { useConcessionTypes, useFeeHeads, useFeesMutations, useStudentConcessions } from '@/features/fees/hooks';
import type { ConcessionType, StudentConcession } from '@/features/fees/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate, formatNumber } from '@/lib/format';

const ANY = '__any__';
const STATUSES: StudentConcession['status'][] = ['Pending', 'Approved', 'Rejected', 'Expired'];

export function ConcessionsPage() {
  const perms = usePermissions();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'types' ? 'types' : 'students';
  const [status, setStatus] = useState<StudentConcession['status'] | undefined>();
  const [typeDialog, setTypeDialog] = useState<{ open: boolean; type?: ConcessionType }>({ open: false });
  const [requestOpen, setRequestOpen] = useState(false);

  const types = useConcessionTypes();
  const heads = useFeeHeads();
  const concessions = useStudentConcessions(status ? { status } : undefined);
  const all = useStudentConcessions();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const { decideConcession } = useFeesMutations();

  const typeName = useMemo(() => new Map((types.data ?? []).map((t) => [t.id, t])), [types.data]);
  const headName = useMemo(() => new Map((heads.data ?? []).map((h) => [h.id, h.name])), [heads.data]);
  const canEdit = perms.has('fees:edit');

  const counts = useMemo(() => {
    const rows = all.data ?? [];
    return {
      pending: rows.filter((c) => c.status === 'Pending').length,
      approved: rows.filter((c) => c.status === 'Approved').length,
      types: types.data?.length ?? 0,
    };
  }, [all.data, types.data]);

  const typeColumns = useMemo<ColumnDef<ConcessionType>[]>(
    () => [
      { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { id: 'value', header: 'Value', accessorFn: (t) => (t.method === 'Percent' ? `${t.value}%` : `₹${t.value}`), size: 90 },
      {
        id: 'heads',
        header: 'Applies to',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.appliesToHeadIds.map((id) => (
              <Badge key={id} variant="info">{headName.get(id) ?? id}</Badge>
            ))}
          </div>
        ),
      },
      { accessorKey: 'approver', header: 'Approver', size: 100 },
      { id: 'renewable', header: 'Renewable', accessorFn: (t) => (t.renewable ? 'Yes' : 'No'), size: 90 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          canEdit ? (
            <div className="flex justify-end">
              <Button size="icon-sm" variant="ghost" aria-label={`Edit ${row.original.name}`} onClick={() => setTypeDialog({ open: true, type: row.original })}>
                <Pencil />
              </Button>
            </div>
          ) : null,
        size: 60,
      },
    ],
    [headName, canEdit],
  );

  const studentColumns = useMemo<ColumnDef<StudentConcession>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (c) => `${students.name(c.studentId)} ${students.get(c.studentId)?.admissionNo ?? ''}`,
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s ? `${s.admissionNo} · ${lookup.sectionLabel(s.sectionId)}` : undefined} />;
        },
      },
      {
        id: 'type',
        header: 'Concession',
        accessorFn: (c) => typeName.get(c.concessionTypeId)?.name ?? '',
        cell: ({ row }) => {
          const t = typeName.get(row.original.concessionTypeId);
          return t ? (
            <div>
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-muted-foreground">{t.method === 'Percent' ? `${t.value}%` : `₹${t.value}`} · {t.approver}</div>
            </div>
          ) : '—';
        },
      },
      { accessorKey: 'note', header: 'Note', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string | undefined>() || '—'}</span> },
      { accessorKey: 'createdAt', header: 'Requested', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { accessorKey: 'approvedBy', header: 'Approved by', cell: ({ getValue }) => getValue<string | undefined>() ?? '—', size: 120 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          canEdit && row.original.status === 'Pending' ? (
            <div className="flex justify-end gap-1">
              <Button size="sm" variant="outline" onClick={() => decideConcession.mutate({ id: row.original.id, status: 'Approved' })} data-testid="concession-approve">
                <Check /> Approve
              </Button>
              <Button size="sm" variant="ghost" onClick={() => decideConcession.mutate({ id: row.original.id, status: 'Rejected' })} aria-label="Reject">
                <X /> Reject
              </Button>
            </div>
          ) : null,
        size: 190,
      },
    ],
    [students, lookup, typeName, canEdit, decideConcession],
  );

  if (types.isError || concessions.isError) return <ErrorState onRetry={() => { void types.refetch(); void concessions.refetch(); }} />;

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Concessions & Scholarships"
        description="Discount types, who has been granted what and approvals waiting on the principal."
        actions={
          <>
            {canEdit ? (
              <Button variant="outline" onClick={() => setTypeDialog({ open: true })} data-testid="add-concession-type">
                <Plus /> New type
              </Button>
            ) : null}
            <Button onClick={() => setRequestOpen(true)} data-testid="request-concession">
              <Plus /> Request concession
            </Button>
          </>
        }
      />

      <StatGrid className="mb-4 md:grid-cols-3">
        <StatCard label="Pending approval" value={formatNumber(counts.pending)} tone={counts.pending ? 'warning' : 'default'} onClick={() => { setStatus('Pending'); setParams({ tab: 'students' }, { replace: true }); }} />
        <StatCard label="Approved" value={formatNumber(counts.approved)} tone="success" />
        <StatCard label="Concession types" value={formatNumber(counts.types)} />
      </StatGrid>

      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="students">Student concessions</TabsTrigger>
          <TabsTrigger value="types">Types</TabsTrigger>
        </TabsList>
        <TabsContent value="students">
          <DataTable
            columns={studentColumns}
            data={concessions.data ?? []}
            loading={concessions.isLoading}
            searchPlaceholder="Search student"
            getRowId={(c) => c.id}
            emptyTitle="No concessions"
            emptyDescription="Request one for a student to get started."
            testId="student-concessions-table"
            initialSorting={[{ id: 'createdAt', desc: true }]}
            toolbar={
              <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as StudentConcession['status']))}>
                <SelectTrigger className="w-[150px]" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </TabsContent>
        <TabsContent value="types">
          <DataTable
            columns={typeColumns}
            data={types.data ?? []}
            loading={types.isLoading}
            searchable={false}
            paginate={false}
            getRowId={(t) => t.id}
            emptyTitle="No concession types"
            emptyDescription="Create a type such as Sibling or Staff ward."
            testId="concession-types-table"
          />
        </TabsContent>
      </Tabs>

      <ConcessionTypeDialog open={typeDialog.open} onOpenChange={(o) => setTypeDialog((d) => ({ ...d, open: o }))} type={typeDialog.type} />
      <RequestConcessionDialog open={requestOpen} onOpenChange={setRequestOpen} />
    </>
  );
}
