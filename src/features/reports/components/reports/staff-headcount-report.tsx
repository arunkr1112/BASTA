import type { ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';
import { useMemo } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { Button } from '@/components/ui/button';
import { useStaff } from '@/features/staff/hooks';
import { downloadCsv } from '@/lib/csv';

interface Row {
  key: string;
  department: string;
  designation: string;
  headcount: number;
}

export function StaffHeadcountReport() {
  const staff = useStaff({ status: 'Active' });

  const rows = useMemo<Row[]>(() => {
    const counts = new Map<string, number>();
    for (const s of staff.data ?? []) {
      const key = `${s.department}|${s.designation}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([key, headcount]) => {
        const [department, designation] = key.split('|');
        return { key, department, designation, headcount };
      })
      .sort((a, b) => a.department.localeCompare(b.department) || b.headcount - a.headcount);
  }, [staff.data]);

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      { accessorKey: 'department', header: 'Department' },
      { accessorKey: 'designation', header: 'Designation' },
      { accessorKey: 'headcount', header: 'Headcount', size: 100 },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv('staff-headcount', ['Department', 'Designation', 'Headcount'], rows.map((r) => [r.department, r.designation, r.headcount]));
  };

  if (staff.isError) return <ErrorState onRetry={() => staff.refetch()} />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{staff.data?.length ?? 0} active staff across {rows.length} department/designation combinations.</p>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download /> Export CSV
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        loading={staff.isLoading}
        searchPlaceholder="Search department or designation"
        getRowId={(r) => r.key}
        emptyTitle="No active staff found"
        testId="report-staff-headcount"
      />
    </div>
  );
}
