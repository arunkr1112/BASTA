import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { IssueDocumentDialog } from '@/features/students/components/issue-document-dialog';
import { useStudentDocuments, useStudentMutations, useStudentsLookup } from '@/features/students/hooks';
import { DOCUMENT_TYPES, type StudentDocument } from '@/features/students/types';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const ANY = '__any__';
const STATUSES: StudentDocument['status'][] = ['Requested', 'Pending approval', 'Processing', 'Ready', 'Issued', 'Rejected'];

const NEXT_STEP: Partial<Record<StudentDocument['status'], { label: string; next: StudentDocument['status'] }>> = {
  Requested: { label: 'Start processing', next: 'Processing' },
  'Pending approval': { label: 'Start processing', next: 'Processing' },
  Processing: { label: 'Mark ready', next: 'Ready' },
  Ready: { label: 'Mark issued', next: 'Issued' },
};

export function StudentDocumentsPage() {
  const perms = usePermissions();
  const [status, setStatus] = useState<StudentDocument['status'] | undefined>();
  const [type, setType] = useState<StudentDocument['type'] | undefined>();
  const [issueOpen, setIssueOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string>();

  const documents = useStudentDocuments({ status });
  const students = useStudentsLookup();
  const { updateDocument } = useStudentMutations();
  const canEdit = perms.has('students:edit');

  const rows = useMemo(() => (type ? (documents.data ?? []).filter((d) => d.type === type) : documents.data ?? []), [documents.data, type]);

  const advance = useCallback(
    async (doc: StudentDocument) => {
      const step = NEXT_STEP[doc.status];
      if (!step) return;
      setPendingId(doc.id);
      try {
        await updateDocument.mutateAsync({
          id: doc.id,
          patch: step.next === 'Issued' ? { status: step.next, issuedOn: DEMO_TODAY_ISO, serialNo: doc.serialNo ?? `DOC-${doc.id.slice(-5).toUpperCase()}` } : { status: step.next },
        });
      } finally {
        setPendingId(undefined);
      }
    },
    [updateDocument],
  );

  const columns = useMemo<ColumnDef<StudentDocument>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (d) => students.name(d.studentId),
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return <PersonCell name={s?.name ?? row.original.studentId} sub={s?.admissionNo} />;
        },
      },
      { accessorKey: 'type', header: 'Document', size: 170 },
      { accessorKey: 'requestedOn', header: 'Requested on', cell: ({ getValue }) => formatDate(getValue<string>()), size: 120 },
      { accessorKey: 'requestedBy', header: 'By', size: 130 },
      { accessorKey: 'serialNo', header: 'Serial', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string | undefined>() ?? '—'}</span>, size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }) => {
                const step = NEXT_STEP[row.original.status];
                if (!step) return null;
                return (
                  <Button size="sm" variant="outline" loading={pendingId === row.original.id} onClick={(e) => { e.stopPropagation(); void advance(row.original); }} data-testid="document-advance">
                    {step.label}
                  </Button>
                );
              },
              size: 150,
            } satisfies ColumnDef<StudentDocument>,
          ]
        : []),
    ],
    [students, canEdit, pendingId, advance],
  );

  if (documents.isError) return <ErrorState onRetry={() => documents.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Certificates & ID Cards"
        description={`${rows.length} document requests. Status moves Requested → Processing → Ready → Issued.`}
        actions={
          canEdit ? (
            <Button onClick={() => setIssueOpen(true)} data-testid="issue-document">
              <Plus /> Issue document
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={documents.isLoading || !students.ready}
        searchPlaceholder="Search students"
        getRowId={(d) => d.id}
        emptyTitle="No document requests"
        testId="documents-table"
        toolbar={
          <>
            <Select value={type ?? ANY} onValueChange={(v) => setType(v === ANY ? undefined : (v as StudentDocument['type']))}>
              <SelectTrigger className="w-[190px]" aria-label="Document type">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All types</SelectItem>
                {DOCUMENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as StudentDocument['status']))}>
              <SelectTrigger className="w-[160px]" aria-label="Status">
                <SelectValue placeholder="All statuses" />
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
          </>
        }
      />

      <IssueDocumentDialog open={issueOpen} onOpenChange={setIssueOpen} />
    </>
  );
}
