import type { ColumnDef } from '@tanstack/react-table';
import { BarChart3, ClipboardList, MoreHorizontal, Plus, Send, Star, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import { SurveyFormDialog } from '@/features/communication/components/survey-form-dialog';
import { SurveyResultsSheet } from '@/features/communication/components/survey-results-sheet';
import { useCommunicationMutations, useSurveys } from '@/features/communication/hooks';
import type { Survey } from '@/features/communication/types';
import { formatNumber, formatPercent } from '@/lib/format';

export function SurveysPage() {
  const perms = usePermissions();
  const canManage = perms.has('communication:surveys');
  const [createOpen, setCreateOpen] = useState(false);
  const [viewing, setViewing] = useState<Survey>();
  const [sending, setSending] = useState<Survey>();
  const [closing, setClosing] = useState<Survey>();

  const surveys = useSurveys();
  const label = useAudienceLabel();
  const { sendSurvey, closeSurvey } = useCommunicationMutations();

  const kpis = useMemo(() => {
    const data = surveys.data ?? [];
    const active = data.filter((s) => s.status === 'Active').length;
    const sentSurveys = data.filter((s) => s.sent > 0);
    const avgRate = sentSurveys.length ? sentSurveys.reduce((a, s) => a + s.responses / s.sent, 0) / sentSurveys.length : 0;
    const rated = data.filter((s) => s.avgRating !== undefined);
    const avgRating = rated.length ? rated.reduce((a, s) => a + (s.avgRating ?? 0), 0) / rated.length : 0;
    return { total: data.length, active, avgRate: Math.round(avgRate * 100), avgRating };
  }, [surveys.data]);

  const columns = useMemo<ColumnDef<Survey>[]>(
    () => [
      { accessorKey: 'title', header: 'Title' },
      { id: 'audience', header: 'Audience', accessorFn: (s) => label(s.audience), size: 130 },
      { accessorKey: 'sent', header: 'Sent', cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>, size: 90 },
      { accessorKey: 'responses', header: 'Responses', cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>, size: 100 },
      {
        id: 'rate',
        header: 'Rate',
        accessorFn: (s) => (s.sent ? (s.responses / s.sent) * 100 : 0),
        cell: ({ row }) => <span className="tabular">{row.original.sent ? formatPercent((row.original.responses / row.original.sent) * 100) : '—'}</span>,
        size: 90,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      {
        id: 'avgRating',
        header: 'Avg. rating',
        accessorFn: (s) => s.avgRating ?? 0,
        cell: ({ row }) => (row.original.avgRating !== undefined ? <span className="tabular">{row.original.avgRating.toFixed(1)} / 5</span> : <span className="text-muted-foreground">—</span>),
        size: 100,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 48,
        cell: ({ row }) => {
          const s = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${s.title}`} onClick={(e) => e.stopPropagation()}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onSelect={() => setViewing(s)}>
                  <BarChart3 /> View results
                </DropdownMenuItem>
                {canManage && s.status === 'Draft' ? (
                  <DropdownMenuItem onSelect={() => setSending(s)}>
                    <Send /> Send
                  </DropdownMenuItem>
                ) : null}
                {canManage && s.status === 'Active' ? (
                  <DropdownMenuItem variant="destructive" onSelect={() => setClosing(s)}>
                    <XCircle /> Close
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [label, canManage],
  );

  if (surveys.isError) return <ErrorState onRetry={() => surveys.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="Feedback & Surveys"
        description="Collect structured feedback from parents, students and staff."
        actions={
          canManage ? (
            <Button onClick={() => setCreateOpen(true)} data-testid="create-survey">
              <Plus /> Create survey
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Surveys" value={formatNumber(kpis.total)} icon={ClipboardList} testId="stat-surveys-total" />
        <StatCard label="Active" value={formatNumber(kpis.active)} icon={Send} testId="stat-surveys-active" />
        <StatCard label="Avg. response rate" value={formatPercent(kpis.avgRate)} icon={BarChart3} testId="stat-surveys-rate" />
        <StatCard label="Avg. rating" value={kpis.avgRating ? `${kpis.avgRating.toFixed(1)} / 5` : '—'} icon={Star} testId="stat-surveys-rating" />
      </StatGrid>

      <DataTable
        columns={columns}
        data={surveys.data ?? []}
        loading={surveys.isLoading}
        searchPlaceholder="Search surveys"
        getRowId={(s) => s.id}
        onRowClick={(s) => setViewing(s)}
        emptyTitle="No surveys yet"
        emptyDescription={canManage ? 'Create a survey to start collecting feedback.' : 'Nothing has been sent out yet.'}
        testId="surveys-table"
      />

      <SurveyFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SurveyResultsSheet survey={viewing} onClose={() => setViewing(undefined)} />

      <ConfirmDialog
        open={!!sending}
        onOpenChange={(o) => !o && setSending(undefined)}
        title={`Send “${sending?.title}”?`}
        description={`This sends the survey to ${label(sending?.audience ?? '')}. Responses start coming in once parents and staff respond.`}
        confirmLabel="Send"
        loading={sendSurvey.isPending}
        onConfirm={async () => {
          if (sending) await sendSurvey.mutateAsync(sending.id);
          setSending(undefined);
        }}
      />
      <ConfirmDialog
        open={!!closing}
        onOpenChange={(o) => !o && setClosing(undefined)}
        title={`Close “${closing?.title}”?`}
        description="No further responses will be collected."
        confirmLabel="Close survey"
        destructive
        loading={closeSurvey.isPending}
        onConfirm={async () => {
          if (closing) await closeSurvey.mutateAsync(closing.id);
          setClosing(undefined);
        }}
      />
    </>
  );
}
