import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { DemoNotice } from '@/components/section';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { REPORT_CATALOG } from '@/features/reports/components/report-catalog';
import { ScheduleReportDialog } from '@/features/reports/components/schedule-report-dialog';
import type { ScheduledReportFormValues } from '@/features/reports/schemas';
import type { ScheduledReport } from '@/features/reports/types';
import { formatDate } from '@/lib/format';

function reportTitle(reportId: string): string {
  return REPORT_CATALOG.find((r) => r.id === reportId)?.title ?? reportId;
}

const INITIAL_SCHEDULES: ScheduledReport[] = [
  { id: 'sch_1', reportId: 'daily-collection', name: reportTitle('daily-collection'), frequency: 'Daily', recipients: ['accounts@school.edu'], format: 'PDF', lastSent: '2026-12-04', active: true },
  {
    id: 'sch_2',
    reportId: 'chronic-absentees',
    name: reportTitle('chronic-absentees'),
    frequency: 'Weekly',
    recipients: ['principal@school.edu', 'viceprincipal@school.edu'],
    format: 'Excel',
    lastSent: '2026-11-30',
    active: true,
  },
  {
    id: 'sch_3',
    reportId: 'defaulter-ageing',
    name: reportTitle('defaulter-ageing'),
    frequency: 'Monthly',
    recipients: ['accounts@school.edu'],
    format: 'CSV',
    lastSent: '2026-11-01',
    active: false,
  },
  { id: 'sch_4', reportId: 'payroll-summary', name: reportTitle('payroll-summary'), frequency: 'Monthly', recipients: ['hr@school.edu'], format: 'PDF', lastSent: '2026-11-01', active: true },
];

export function ScheduledReportsPage() {
  const [schedules, setSchedules] = useState<ScheduledReport[]>(INITIAL_SCHEDULES);
  const [dialogOpen, setDialogOpen] = useState(false);

  const toggleActive = (id: string) => {
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
  };

  const createSchedule = (values: ScheduledReportFormValues) => {
    const schedule: ScheduledReport = {
      id: `sch_${Date.now()}`,
      reportId: values.reportId,
      name: reportTitle(values.reportId),
      frequency: values.frequency,
      recipients: values.recipients.split(',').map((e) => e.trim()),
      format: values.format,
      lastSent: null,
      active: values.active,
    };
    setSchedules((prev) => [schedule, ...prev]);
  };

  const columns = useMemo<ColumnDef<ScheduledReport>[]>(
    () => [
      { accessorKey: 'name', header: 'Report' },
      { accessorKey: 'frequency', header: 'Frequency', size: 100 },
      {
        id: 'recipients',
        header: 'Recipients',
        accessorFn: (s) => s.recipients.join(', '),
        cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>()}</span>,
      },
      { accessorKey: 'format', header: 'Format', size: 90 },
      { accessorKey: 'lastSent', header: 'Last sent', cell: ({ getValue }) => formatDate(getValue<string | null>()), size: 110 },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (s) => (s.active ? 'Active' : 'Paused'),
        cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Paused'} />,
        size: 90,
      },
      {
        id: 'toggle',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <Switch
            checked={row.original.active}
            onCheckedChange={() => toggleActive(row.original.id)}
            aria-label={`${row.original.active ? 'Pause' : 'Activate'} ${row.original.name}`}
            data-testid={`toggle-schedule-${row.original.id}`}
          />
        ),
        size: 60,
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Scheduled Reports"
        description="Automatic report deliveries to email recipients."
        actions={
          <Button onClick={() => setDialogOpen(true)} data-testid="schedule-report-open">
            <Plus /> Schedule new report
          </Button>
        }
      />

      <DemoNotice className="mb-4">
        Scheduled delivery is simulated — reports are not actually emailed. Toggling a schedule or adding a new one only updates this page.
      </DemoNotice>

      <DataTable
        columns={columns}
        data={schedules}
        getRowId={(s) => s.id}
        searchPlaceholder="Search scheduled reports"
        emptyTitle="No scheduled reports"
        emptyDescription="Schedule a report to have it delivered automatically."
        testId="scheduled-reports-table"
      />

      <ScheduleReportDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreate={createSchedule} />
    </>
  );
}
