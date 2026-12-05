import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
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
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { downloadCsv } from '@/lib/csv';

const ANY = '__any__';
type HealthFilter = 'condition' | 'allergy' | 'vaccination-due';

export function StudentHealthPage() {
  const perms = usePermissions();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<HealthFilter | undefined>();

  const students = useStudents();
  const lookup = useAcademicsLookup();

  const rows = useMemo(() => {
    const active = (students.data ?? []).filter((s) => s.status === 'Active');
    if (filter === 'condition') return active.filter((s) => s.medical.conditions.length > 0);
    if (filter === 'allergy') return active.filter((s) => s.medical.allergies.length > 0);
    if (filter === 'vaccination-due') return active.filter((s) => !s.medical.vaccinationsUpToDate);
    return active;
  }, [students.data, filter]);

  const columns = useMemo<ColumnDef<Student>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        accessorFn: (s) => s.name,
        cell: ({ row }) => <PersonCell name={row.original.name} sub={`${row.original.admissionNo} · ${lookup.sectionLabel(row.original.sectionId)}`} />,
      },
      { accessorKey: 'bloodGroup', header: 'Blood group', cell: ({ getValue }) => <span className="font-medium">{getValue<string | undefined>() ?? '—'}</span>, size: 100 },
      {
        id: 'allergies',
        header: 'Allergies',
        accessorFn: (s) => s.medical.allergies.join(', '),
        cell: ({ getValue }) => <span className="text-sm">{getValue<string>() || <span className="text-muted-foreground">None</span>}</span>,
      },
      {
        id: 'conditions',
        header: 'Conditions',
        accessorFn: (s) => s.medical.conditions.join(', '),
        cell: ({ getValue }) => <span className="text-sm">{getValue<string>() || <span className="text-muted-foreground">None</span>}</span>,
      },
      {
        id: 'vaccinations',
        header: 'Vaccinations',
        accessorFn: (s) => (s.medical.vaccinationsUpToDate ? 1 : 0),
        cell: ({ row }) => <StatusBadge status={row.original.medical.vaccinationsUpToDate ? 'Up to date' : 'Due'} />,
        size: 110,
      },
      {
        id: 'emergencyContact',
        header: 'Emergency contact',
        accessorFn: (s) => s.medical.emergencyContact ?? '',
        cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>() || '—'}</span>,
        size: 130,
      },
    ],
    [lookup],
  );

  const exportCsv = () => {
    downloadCsv(
      'student-health-register',
      ['Admission no', 'Name', 'Class', 'Blood group', 'Allergies', 'Conditions', 'Vaccinations', 'Emergency contact'],
      rows.map((s) => [
        s.admissionNo,
        s.name,
        lookup.sectionLabel(s.sectionId),
        s.bloodGroup,
        s.medical.allergies.join('; '),
        s.medical.conditions.join('; '),
        s.medical.vaccinationsUpToDate ? 'Up to date' : 'Due',
        s.medical.emergencyContact,
      ]),
    );
  };

  if (students.isError) return <ErrorState onRetry={() => students.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Health Register"
        description={`${rows.length} students${filter ? ' matching the filter' : ''}. Visible to the health room and class teachers only.`}
        actions={
          perms.has('students:export') ? (
            <Button variant="outline" onClick={exportCsv} disabled={!rows.length}>
              <Download /> Export CSV
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        loading={students.isLoading || !lookup.ready}
        searchPlaceholder="Search students"
        onRowClick={(s) => navigate(`/students/${s.id}?tab=health`)}
        getRowId={(s) => s.id}
        emptyTitle="No students match"
        testId="student-health-table"
        toolbar={
          <Select value={filter ?? ANY} onValueChange={(v) => setFilter(v === ANY ? undefined : (v as HealthFilter))}>
            <SelectTrigger className="w-[180px]" aria-label="Health filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All students</SelectItem>
              <SelectItem value="condition">Has a condition</SelectItem>
              <SelectItem value="allergy">Has an allergy</SelectItem>
              <SelectItem value="vaccination-due">Vaccination due</SelectItem>
            </SelectContent>
          </Select>
        }
      />
    </>
  );
}
