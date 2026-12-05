import type { ColumnDef } from '@tanstack/react-table';
import { Download, ExternalLink, MessageSquareWarning } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { AttendanceNavActions } from '@/features/attendance/components/attendance-nav';
import { useAttendanceRules, useChronicAbsentees } from '@/features/attendance/hooks';
import type { StudentAttendanceSummary } from '@/features/attendance/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface Row extends StudentAttendanceSummary {
  name: string;
  admissionNo: string;
  rollNo: number;
  sectionId: string;
  sectionLabel: string;
}

export function ChronicAbsenteesPage() {
  const navigate = useNavigate();
  const rules = useAttendanceRules();
  const [thresholdInput, setThresholdInput] = useState<string>();
  const threshold = clampThreshold(thresholdInput ?? String(rules.data?.minimumPercent ?? 75));
  const absentees = useChronicAbsentees(threshold);
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();

  const [confirmNotify, setConfirmNotify] = useState(false);
  const [notifiedAt, setNotifiedAt] = useState<{ at: string; count: number } | null>(null);

  const rows = useMemo<Row[]>(
    () =>
      (absentees.data ?? []).flatMap((s) => {
        const st = students.get(s.studentId);
        if (!st) return [];
        return [{ ...s, name: st.name, admissionNo: st.admissionNo, rollNo: st.rollNo, sectionId: st.sectionId, sectionLabel: lookup.sectionLabel(st.sectionId) }];
      }),
    [absentees.data, students, lookup],
  );

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Student',
        cell: ({ row }) => <PersonCell name={row.original.name} sub={`${row.original.admissionNo} · Roll ${row.original.rollNo}`} />,
      },
      { accessorKey: 'sectionLabel', header: 'Class', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>, size: 100 },
      {
        accessorKey: 'percent',
        header: 'Attendance',
        cell: ({ row }) => (
          <div className="flex min-w-36 items-center gap-2">
            <Progress value={row.original.percent} aria-label={`${row.original.percent}% attendance`} indicatorClassName="bg-destructive" className="h-1.5" />
            <span className="w-10 shrink-0 text-right text-sm font-semibold text-destructive tabular">{row.original.percent}%</span>
          </div>
        ),
        size: 180,
      },
      { accessorKey: 'present', header: 'Present', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 90 },
      { accessorKey: 'absent', header: 'Absent', cell: ({ getValue }) => <span className="font-medium text-destructive tabular">{getValue<number>()}</span>, size: 90 },
      { accessorKey: 'leave', header: 'Leave', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 90 },
      { accessorKey: 'workingDays', header: 'Working days', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 110 },
      {
        id: 'open',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Button asChild variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
            <Link to={`/students/${row.original.studentId}?tab=attendance`} aria-label={`Open attendance for ${row.original.name}`}>
              <ExternalLink /> Open
            </Link>
          </Button>
        ),
        size: 90,
      },
    ],
    [],
  );

  const exportCsv = () => {
    downloadCsv(
      `chronic-absentees-below-${threshold}pct-${DEMO_TODAY_ISO}`,
      ['Admission no', 'Name', 'Roll', 'Class', 'Attendance %', 'Present', 'Absent', 'Late', 'Leave', 'Working days'],
      rows.map((r) => [r.admissionNo, r.name, r.rollNo, r.sectionLabel, r.percent, r.present, r.absent, r.late, r.leave, r.workingDays]),
    );
  };

  const notifyParents = () => {
    setNotifiedAt({ at: new Date().toISOString(), count: rows.length });
    toast.success(`Simulated: attendance warning queued for ${rows.length} parent${rows.length === 1 ? '' : 's'}`);
  };

  if (absentees.isError) return <ErrorState onRetry={() => absentees.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Chronic absentees"
        description={`Students whose attendance over the recorded term is below ${threshold}%. Review, export, or notify parents.`}
        breadcrumbs={[{ label: 'Attendance', to: '/attendance' }, { label: 'Chronic absentees' }]}
        actions={
          <>
            <AttendanceNavActions current="absentees" />
            <Button variant="outline" onClick={exportCsv} disabled={rows.length === 0} data-testid="absentees-export">
              <Download /> Export CSV
            </Button>
            <Button onClick={() => setConfirmNotify(true)} disabled={rows.length === 0} data-testid="absentees-notify">
              <MessageSquareWarning /> Notify parents
            </Button>
          </>
        }
      />

      {notifiedAt ? (
        <DemoNotice className="mb-4">
          Parent notifications are simulated. {notifiedAt.count} warning message{notifiedAt.count === 1 ? '' : 's'} would be sent through the configured SMS/WhatsApp
          gateway at {formatDate(notifiedAt.at)}; nothing has left this device.
        </DemoNotice>
      ) : null}

      <DataTable
        columns={columns}
        data={rows}
        loading={absentees.isLoading || !students.ready}
        searchPlaceholder="Search by name or admission number"
        onRowClick={(r) => navigate(`/students/${r.studentId}?tab=attendance`)}
        getRowId={(r) => r.studentId}
        initialSorting={[{ id: 'percent', desc: false }]}
        emptyTitle="No chronic absentees"
        emptyDescription={`Every active student is at or above ${threshold}% attendance.`}
        testId="absentees-table"
        toolbar={
          <div className="flex items-center gap-2">
            <Label htmlFor="absentee-threshold" className="text-muted-foreground">
              Below
            </Label>
            <Input
              id="absentee-threshold"
              type="number"
              min={1}
              max={100}
              value={thresholdInput ?? threshold}
              onChange={(e) => setThresholdInput(e.target.value)}
              onBlur={() => setThresholdInput(String(threshold))}
              className="w-20"
              aria-label="Attendance threshold percent"
              data-testid="absentee-threshold"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>
        }
      />

      <ConfirmDialog
        open={confirmNotify}
        onOpenChange={setConfirmNotify}
        title={`Notify ${rows.length} parent${rows.length === 1 ? '' : 's'}?`}
        description="Sends an attendance warning to the primary guardian of every student in this list. In demo mode the message is simulated and only logged here."
        confirmLabel="Send warnings"
        onConfirm={notifyParents}
      />
    </>
  );
}

function clampThreshold(raw: string): number {
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) return 75;
  return Math.min(100, Math.max(1, n));
}
