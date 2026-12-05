import type { ColumnDef } from '@tanstack/react-table';
import { LogOut, Plus, UserCheck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckInDialog } from '@/features/health/components/check-in-dialog';
import { useCampusVisitors, useHealthMutations } from '@/features/health/hooks';
import type { CampusVisitor } from '@/features/health/types';
import { formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function HealthVisitorsPage() {
  const [checkInOpen, setCheckInOpen] = useState(false);
  const visitors = useCampusVisitors({ date: DEMO_TODAY_ISO });
  const { checkOut } = useHealthMutations();

  const onCampus = useMemo(() => (visitors.data ?? []).filter((v) => !v.outTime).length, [visitors.data]);

  const columns = useMemo<ColumnDef<CampusVisitor>[]>(
    () => [
      { accessorKey: 'passNo', header: 'Pass', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 110 },
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'toMeet', header: 'To meet' },
      { accessorKey: 'purpose', header: 'Purpose' },
      { accessorKey: 'inTime', header: 'In', cell: ({ getValue }) => <span className="whitespace-nowrap text-sm">{getValue<string>()}</span>, size: 90 },
      { accessorKey: 'outTime', header: 'Out', cell: ({ getValue }) => <span className="whitespace-nowrap text-sm">{getValue<string>() || '—'}</span>, size: 90 },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (v) => (v.outTime ? 'Left' : 'On campus'),
        cell: ({ row }) => <Badge variant={row.original.outTime ? 'secondary' : 'success'}>{row.original.outTime ? 'Left' : 'On campus'}</Badge>,
        size: 100,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.outTime ? null : (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                checkOut.mutate(row.original.id);
              }}
              loading={checkOut.isPending && checkOut.variables === row.original.id}
              data-testid={`check-out-${row.original.id}`}
            >
              <LogOut /> Check out
            </Button>
          ),
        size: 140,
      },
    ],
    [checkOut],
  );

  if (visitors.isError) return <ErrorState onRetry={() => visitors.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Health & Safety"
        title="Visitor & Gate Management"
        description={`Gate log for ${formatTime(new Date())}. ${visitors.data?.length ?? 0} visitor${(visitors.data?.length ?? 0) === 1 ? '' : 's'} today.`}
        actions={
          <Button onClick={() => setCheckInOpen(true)} data-testid="check-in-open">
            <Plus /> Check in visitor
          </Button>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="On campus now" value={onCampus} icon={UserCheck} tone={onCampus > 0 ? 'warning' : 'success'} testId="stat-on-campus" />
        <StatCard label="Visitors today" value={visitors.data?.length ?? 0} icon={Users} testId="stat-today-total" />
      </StatGrid>

      <Section title="Today's visitors">
        <DataTable
          columns={columns}
          data={visitors.data ?? []}
          loading={visitors.isLoading}
          searchPlaceholder="Search name, pass, purpose"
          getRowId={(v) => v.id}
          emptyTitle="No visitors yet today"
          testId="visitors-table"
        />
      </Section>

      <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
    </>
  );
}
