import type { ColumnDef } from '@tanstack/react-table';
import { Download, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ClassSelect, SectionSelect } from '@/features/shared/components/class-section-select';
import { PersonCell } from '@/features/shared/components/person-cell';
import { ImportStudentsDialog } from '@/features/students/components/import-students-dialog';
import { useGuardians, useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';

const ANY = '__any__';

export function StudentDirectoryPage() {
  const navigate = useNavigate();
  const perms = usePermissions();
  const [classId, setClassId] = useState<string>();
  const [sectionId, setSectionId] = useState<string>();
  const [status, setStatus] = useState<Student['status'] | undefined>();
  const [gender, setGender] = useState<Student['gender'] | undefined>();
  const [importOpen, setImportOpen] = useState(false);

  const students = useStudents({ classId, sectionId, status, gender });
  const guardians = useGuardians();
  const lookup = useAcademicsLookup();

  const primaryGuardian = useMemo(() => {
    const map = new Map<string, { name: string; mobile: string }>();
    for (const g of guardians.data ?? []) {
      for (const sid of g.studentIds) {
        if (g.isPrimary || !map.has(sid)) map.set(sid, { name: g.name, mobile: g.mobile });
      }
    }
    return map;
  }, [guardians.data]);

  const columns = useMemo<ColumnDef<Student>[]>(
    () => [
      { accessorKey: 'admissionNo', header: 'Adm no', cell: ({ row }) => <span className="font-mono text-xs">{row.original.admissionNo}</span>, size: 130 },
      {
        accessorKey: 'name',
        header: 'Student',
        cell: ({ row }) => <PersonCell name={row.original.name} sub={`Roll ${row.original.rollNo} · ${row.original.gender}`} />,
      },
      {
        id: 'class',
        header: 'Class',
        accessorFn: (s) => lookup.sectionLabel(s.sectionId),
        cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>,
        size: 100,
      },
      {
        id: 'guardian',
        header: 'Primary contact',
        accessorFn: (s) => primaryGuardian.get(s.id)?.name ?? '',
        cell: ({ row }) => {
          const g = primaryGuardian.get(row.original.id);
          return g ? (
            <div className="text-sm">
              <div>{g.name}</div>
              <div className="text-xs text-muted-foreground">{g.mobile}</div>
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      { accessorKey: 'admissionDate', header: 'Admitted', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        id: 'flags',
        header: 'Flags',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.rteAdmission ? <StatusBadge status="RTE" /> : null}
            {row.original.documentsMissing.length ? <StatusBadge status={`${row.original.documentsMissing.length} docs missing`} /> : null}
          </div>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 90 },
    ],
    [lookup, primaryGuardian],
  );

  const exportCsv = () => {
    downloadCsv(
      'students',
      ['Admission no', 'Name', 'Class', 'Roll', 'Gender', 'DOB', 'Category', 'Primary contact', 'Mobile', 'Status'],
      (students.data ?? []).map((s) => {
        const g = primaryGuardian.get(s.id);
        return [s.admissionNo, s.name, lookup.sectionLabel(s.sectionId), s.rollNo, s.gender, s.dob, s.category, g?.name, g?.mobile, s.status];
      }),
    );
  };

  if (students.isError) return <ErrorState onRetry={() => students.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Student Directory"
        description={`${students.data?.length ?? 0} students${classId ? ` in ${lookup.className(classId)}` : ''}. Search by name, admission number or parent mobile.`}
        actions={
          <>
            {perms.has('students:export') ? (
              <Button variant="outline" onClick={exportCsv} disabled={!students.data?.length}>
                <Download /> Export CSV
              </Button>
            ) : null}
            {perms.has('students:create') ? (
              <Button variant="outline" onClick={() => setImportOpen(true)} data-testid="import-students">
                <Upload /> Import CSV
              </Button>
            ) : null}
          </>
        }
      />

      <DataTable
        columns={columns}
        data={students.data ?? []}
        loading={students.isLoading}
        searchPlaceholder="Search students"
        onRowClick={(s) => navigate(`/students/${s.id}`)}
        getRowId={(s) => s.id}
        emptyTitle="No students match"
        emptyDescription="Try clearing the filters, or take admission for a new student from the Admissions page."
        testId="students-table"
        toolbar={
          <>
            <ClassSelect value={classId} onChange={(c) => { setClassId(c); setSectionId(undefined); }} allowAll />
            <SectionSelect classId={classId} value={sectionId} onChange={setSectionId} allowAll />
            <Select value={gender ?? ANY} onValueChange={(v) => setGender(v === ANY ? undefined : (v as Student['gender']))}>
              <SelectTrigger className="w-[120px]" aria-label="Gender">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any gender</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Student['status']))}>
              <SelectTrigger className="w-[120px]" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Active</SelectItem>
                <SelectItem value="Left">Left</SelectItem>
                <SelectItem value="Alumni">Alumni</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      <ImportStudentsDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  );
}
