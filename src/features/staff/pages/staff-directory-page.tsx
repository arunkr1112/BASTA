import type { ColumnDef } from '@tanstack/react-table';
import { Download, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStaff } from '@/features/staff/hooks';
import { STAFF_STATUSES } from '@/features/staff/schemas';
import { DEPARTMENTS, DESIGNATIONS, type Staff } from '@/features/staff/types';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';

const ANY = '__any__';

export function StaffDirectoryPage() {
  const navigate = useNavigate();
  const perms = usePermissions();
  const [department, setDepartment] = useState<Staff['department']>();
  const [designation, setDesignation] = useState<Staff['designation']>();
  const [status, setStatus] = useState<Staff['status']>();
  const [teachingOnly, setTeachingOnly] = useState(false);

  const staff = useStaff({ department, designation, status, teachingOnly });

  const columns = useMemo<ColumnDef<Staff>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Staff member',
        cell: ({ row }) => <PersonCell name={row.original.name} sub={row.original.designation} />,
      },
      { accessorKey: 'empCode', header: 'Emp code', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 110 },
      { accessorKey: 'department', header: 'Department', size: 130 },
      { accessorKey: 'mobile', header: 'Mobile', cell: ({ getValue }) => <span className="tabular">{getValue<string>()}</span>, size: 120 },
      { accessorKey: 'joiningDate', header: 'Joined', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'employmentType', header: 'Type', size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv(
      'staff',
      ['Emp code', 'Name', 'Designation', 'Department', 'Teaching', 'Mobile', 'Email', 'Joining date', 'Employment type', 'Status'],
      (staff.data ?? []).map((s) => [s.empCode, s.name, s.designation, s.department, s.isTeaching ? 'Yes' : 'No', s.mobile, s.email ?? '', s.joiningDate, s.employmentType, s.status]),
    );
  };

  if (staff.isError) return <ErrorState onRetry={() => staff.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Teachers & Staff"
        title="Staff Directory"
        description={`${staff.data?.length ?? 0} staff members. Search by name, employee code, designation or mobile.`}
        actions={
          <>
            {perms.has('staff:view') ? (
              <Button variant="outline" onClick={exportCsv} disabled={!staff.data?.length} data-testid="staff-export">
                <Download /> Export CSV
              </Button>
            ) : null}
            {perms.has('staff:create') ? (
              <Button asChild>
                <Link to="/staff/new" data-testid="add-staff">
                  <Plus /> Add staff
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <DataTable
        columns={columns}
        data={staff.data ?? []}
        loading={staff.isLoading}
        searchPlaceholder="Search staff"
        onRowClick={(s) => navigate(`/staff/${s.id}`)}
        getRowId={(s) => s.id}
        emptyTitle="No staff match"
        emptyDescription="Try clearing the filters or add a new staff member."
        testId="staff-table"
        toolbar={
          <>
            <Select value={department ?? ANY} onValueChange={(v) => setDepartment(v === ANY ? undefined : (v as Staff['department']))}>
              <SelectTrigger className="w-[150px]" aria-label="Department">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All departments</SelectItem>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={designation ?? ANY} onValueChange={(v) => setDesignation(v === ANY ? undefined : (v as Staff['designation']))}>
              <SelectTrigger className="w-[170px]" aria-label="Designation">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All designations</SelectItem>
                {DESIGNATIONS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Staff['status']))}>
              <SelectTrigger className="w-[120px]" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any status</SelectItem>
                {STAFF_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Switch id="teaching-only" checked={teachingOnly} onCheckedChange={setTeachingOnly} />
              <Label htmlFor="teaching-only" className="text-sm font-normal">
                Teaching only
              </Label>
            </div>
          </>
        }
      />
    </>
  );
}
