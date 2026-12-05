import type { ColumnDef } from '@tanstack/react-table';
import { Coins, Download, FileText, History, MessageSquare, Pencil, Percent, Plus, Send } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import { ChannelBadge } from '@/features/communication/components/channel-chips';
import { ComposeCard } from '@/features/communication/components/compose-card';
import { TemplateFormDialog } from '@/features/communication/components/template-form-dialog';
import { TopUpDialog } from '@/features/communication/components/top-up-dialog';
import { useCommunicationStats, useCredits, useMessageLogs, useTemplates } from '@/features/communication/hooks';
import type { ComposeValues } from '@/features/communication/schemas';
import { CHANNELS, type Channel, type MessageLog, type MessageTemplate } from '@/features/communication/types';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatNumber, formatPercent } from '@/lib/format';

const TABS = ['compose', 'templates', 'log'] as const;
type Tab = (typeof TABS)[number];
const LOW_CREDITS = 1000;

export function MessagesPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'compose';
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<MessageTemplate>();

  const credits = useCredits();
  const stats = useCommunicationStats();
  const templates = useTemplates();
  const logs = useMessageLogs();
  const label = useAudienceLabel();

  // Prefill from links such as the events tab's "Send invitations".
  const initial = useMemo<Partial<ComposeValues>>(() => {
    const out: Partial<ComposeValues> = {};
    const audience = params.get('audience');
    const body = params.get('body');
    const channel = params.get('channel');
    if (audience) out.audience = audience;
    if (body) out.body = body;
    if (channel && (CHANNELS as readonly string[]).includes(channel)) out.channel = channel as Channel;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const templateColumns = useMemo<ColumnDef<MessageTemplate>[]>(
    () => [
      { accessorKey: 'name', header: 'Template', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span>, size: 180 },
      { accessorKey: 'channel', header: 'Channel', cell: ({ getValue }) => <ChannelBadge channel={getValue<Channel>()} />, size: 110 },
      { accessorKey: 'body', header: 'Text', cell: ({ getValue }) => <span className="line-clamp-2 text-sm text-muted-foreground">{getValue<string>()}</span> },
      {
        id: 'variables',
        header: 'Variables',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.variables.map((v) => (
              <span key={v} className="rounded bg-paper-2 px-1.5 font-mono text-[11px]">{`{${v}}`}</span>
            ))}
          </div>
        ),
        size: 170,
      },
      {
        id: 'dlt',
        header: 'DLT',
        accessorFn: (t) => (t.channel === 'SMS' ? (t.dltApproved ? 'Approved' : 'Pending') : 'n/a'),
        cell: ({ row }) => (row.original.channel === 'SMS' ? <Badge variant={row.original.dltApproved ? 'success' : 'warning'}>{row.original.dltApproved ? 'Approved' : 'Pending'}</Badge> : <span className="text-muted-foreground">—</span>),
        size: 100,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 48,
        cell: ({ row }) => (
          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${row.original.name}`} onClick={() => setEditingTemplate(row.original)}>
            <Pencil />
          </Button>
        ),
      },
    ],
    [],
  );

  const logColumns = useMemo<ColumnDef<MessageLog>[]>(
    () => [
      {
        id: 'when',
        header: 'Date / time',
        accessorFn: (m) => `${m.date} ${m.time}`,
        cell: ({ row }) => (
          <span className="tabular">
            {formatDate(row.original.date)} <span className="text-xs text-muted-foreground">{row.original.time}</span>
          </span>
        ),
        size: 150,
      },
      {
        accessorKey: 'templateName',
        header: 'Template',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium">{row.original.templateName}</div>
            <div className="truncate text-xs text-muted-foreground">{row.original.preview}</div>
          </div>
        ),
      },
      { id: 'audience', header: 'Audience', accessorFn: (m) => label(m.audience), size: 130 },
      { accessorKey: 'channel', header: 'Channel', cell: ({ getValue }) => <ChannelBadge channel={getValue<Channel>()} />, size: 100 },
      { accessorKey: 'recipients', header: 'Recipients', cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>, size: 100 },
      { accessorKey: 'delivered', header: 'Delivered', cell: ({ getValue }) => <span className="tabular text-teal-ink">{formatNumber(getValue<number>())}</span>, size: 100 },
      { accessorKey: 'failed', header: 'Failed', cell: ({ getValue }) => <span className={`tabular ${getValue<number>() ? 'text-destructive' : 'text-muted-foreground'}`}>{formatNumber(getValue<number>())}</span>, size: 80 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 140 },
      { accessorKey: 'sentBy', header: 'Sent by', size: 130 },
    ],
    [label],
  );

  const exportLog = () =>
    downloadCsv(
      'message-log',
      ['Date', 'Time', 'Template', 'Audience', 'Channel', 'Recipients', 'Delivered', 'Failed', 'Status', 'Sent by', 'Preview'],
      (logs.data ?? []).map((m) => [m.date, m.time, m.templateName, label(m.audience), m.channel, m.recipients, m.delivered, m.failed, m.status, m.sentBy, m.preview]),
    );

  if (credits.isError) return <ErrorState onRetry={() => credits.refetch()} />;

  const sms = credits.data?.sms ?? 0;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="SMS, WhatsApp & Push"
        description="Send transactional messages, manage DLT templates and review delivery."
        actions={
          <Button variant="outline" onClick={() => setTopUpOpen(true)} data-testid="top-up">
            <Coins /> Top up credits
          </Button>
        }
      />

      <DemoNotice className="mb-4">SMS, WhatsApp and push gateways are simulated — sends are logged locally with a realistic delivery rate and credits are deducted; nothing is actually delivered.</DemoNotice>

      <StatGrid className="mb-6">
        <StatCard label="SMS credits" value={credits.data ? formatNumber(sms) : '—'} hint={sms < LOW_CREDITS ? 'Running low — top up' : 'Available'} icon={Coins} tone={sms < LOW_CREDITS ? 'warning' : 'default'} onClick={() => setTopUpOpen(true)} testId="stat-sms-credits" />
        <StatCard label="WhatsApp credits" value={credits.data ? formatNumber(credits.data.whatsapp) : '—'} hint="Conversation credits" icon={MessageSquare} />
        <StatCard label="SMS used this month" value={credits.data ? formatNumber(credits.data.smsUsedThisMonth) : '—'} hint="Across notices and messages" icon={Send} />
        <StatCard label="Delivery rate" value={stats.data ? formatPercent(stats.data.deliveryRate) : '—'} hint="This month, all channels" icon={Percent} tone={stats.data && stats.data.deliveryRate < 90 ? 'warning' : 'success'} />
      </StatGrid>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="compose" data-testid="tab-compose">
            <Send /> Compose
          </TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">
            <FileText /> Templates
          </TabsTrigger>
          <TabsTrigger value="log" data-testid="tab-log">
            <History /> Delivery log
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose">
          <ComposeCard initial={initial} />
        </TabsContent>

        <TabsContent value="templates">
          <div className="mb-3 flex justify-end">
            <Button onClick={() => setTemplateOpen(true)} data-testid="add-template">
              <Plus /> Add template
            </Button>
          </div>
          <DataTable
            columns={templateColumns}
            data={templates.data ?? []}
            loading={templates.isLoading}
            searchPlaceholder="Search templates"
            getRowId={(t) => t.id}
            onRowClick={(t) => setEditingTemplate(t)}
            emptyTitle="No templates yet"
            emptyDescription="Create a template to speed up routine messages."
            testId="templates-table"
          />
        </TabsContent>

        <TabsContent value="log">
          <DataTable
            columns={logColumns}
            data={logs.data ?? []}
            loading={logs.isLoading}
            searchPlaceholder="Search the log"
            getRowId={(m) => m.id}
            emptyTitle="No messages sent yet"
            testId="message-log-table"
            toolbar={
              <Button variant="outline" size="sm" onClick={exportLog} disabled={!logs.data?.length} data-testid="export-log">
                <Download /> Export CSV
              </Button>
            }
          />
        </TabsContent>
      </Tabs>

      <TopUpDialog open={topUpOpen} onOpenChange={setTopUpOpen} />
      <TemplateFormDialog open={templateOpen} onOpenChange={setTemplateOpen} />
      <TemplateFormDialog open={!!editingTemplate} onOpenChange={(o) => !o && setEditingTemplate(undefined)} template={editingTemplate} />
    </>
  );
}
