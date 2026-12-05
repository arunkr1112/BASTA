import type { ColumnDef } from '@tanstack/react-table';
import { Eye, MoreHorizontal, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useAudienceLabel } from '@/features/communication/components/audience-picker';
import { ChannelChips } from '@/features/communication/components/channel-chips';
import { NoticeFormDialog } from '@/features/communication/components/notice-form-dialog';
import { NoticePreviewSheet } from '@/features/communication/components/notice-preview-sheet';
import { useAudienceSize, useCommunicationMutations, useNotices } from '@/features/communication/hooks';
import type { Notice } from '@/features/communication/types';
import { formatDate, formatPercent } from '@/lib/format';

const ANY = '__any__';
const STATUSES: Notice['status'][] = ['Draft', 'Pending approval', 'Scheduled', 'Published'];

export function NoticesPage() {
  const perms = usePermissions();
  const canSend = perms.has('communication:send_notice');
  const [status, setStatus] = useState<Notice['status']>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Notice>();
  const [preview, setPreview] = useState<Notice>();
  const [publishing, setPublishing] = useState<Notice>();
  const [deleting, setDeleting] = useState<Notice>();

  const notices = useNotices({ status });
  const label = useAudienceLabel();
  const { publishNotice, removeNotice } = useCommunicationMutations();
  const publishSize = useAudienceSize(publishing?.audience);

  const columns = useMemo<ColumnDef<Notice>[]>(
    () => [
      { accessorKey: 'publishOn', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium">{row.original.title}</div>
            <div className="truncate text-xs text-muted-foreground">{row.original.body}</div>
          </div>
        ),
      },
      { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
      { id: 'audience', header: 'Audience', accessorFn: (n) => label(n.audience), size: 130 },
      { id: 'channels', header: 'Channels', enableSorting: false, cell: ({ row }) => <ChannelChips channels={row.original.channels} />, size: 150 },
      {
        id: 'read',
        header: 'Sent / read',
        accessorFn: (n) => n.sentTo,
        cell: ({ row }) => {
          const n = row.original;
          if (!n.sentTo) return <span className="text-muted-foreground">—</span>;
          return (
            <span className="tabular">
              {n.sentTo} / {n.readCount} <span className="text-xs text-muted-foreground">({formatPercent((n.readCount / n.sentTo) * 100)})</span>
            </span>
          );
        },
        size: 130,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 48,
        cell: ({ row }) => {
          const n = row.original;
          const editable = n.status === 'Draft' || n.status === 'Scheduled';
          const publishable = n.status !== 'Published';
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${n.title}`} onClick={(e) => e.stopPropagation()}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onSelect={() => setPreview(n)}>
                  <Eye /> Preview
                </DropdownMenuItem>
                {canSend && publishable ? (
                  <DropdownMenuItem onSelect={() => setPublishing(n)}>
                    <Send /> Publish now
                  </DropdownMenuItem>
                ) : null}
                {canSend && editable ? (
                  <DropdownMenuItem onSelect={() => setEditing(n)}>
                    <Pencil /> Edit
                  </DropdownMenuItem>
                ) : null}
                {canSend ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(n)}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [label, canSend],
  );

  if (notices.isError) return <ErrorState onRetry={() => notices.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="Notices & Circulars"
        description="Publish circulars to parents, students and staff across app, SMS, WhatsApp and email."
        actions={
          canSend ? (
            <Button onClick={() => setCreateOpen(true)} data-testid="create-notice">
              <Plus /> Create notice
            </Button>
          ) : null
        }
      />

      <DemoNotice className="mb-4">SMS and WhatsApp delivery is simulated — publishing records the send locally and deducts demo SMS credits; no messages leave the browser.</DemoNotice>

      <DataTable
        columns={columns}
        data={notices.data ?? []}
        loading={notices.isLoading}
        searchPlaceholder="Search notices"
        onRowClick={(n) => setPreview(n)}
        getRowId={(n) => n.id}
        emptyTitle="No notices"
        emptyDescription={status ? 'Nothing with this status yet.' : 'Create the first circular to get started.'}
        testId="notices-table"
        toolbar={
          <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Notice['status']))}>
            <SelectTrigger className="w-[170px]" aria-label="Status">
              <SelectValue />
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
        }
      />

      <NoticeFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <NoticeFormDialog open={!!editing} onOpenChange={(o) => !o && setEditing(undefined)} notice={editing} />
      <NoticePreviewSheet notice={preview} onClose={() => setPreview(undefined)} />

      <ConfirmDialog
        open={!!publishing}
        onOpenChange={(o) => !o && setPublishing(undefined)}
        title={`Publish “${publishing?.title}”?`}
        description={
          publishing ? (
            <>
              This will go to <strong>{publishSize.data ?? '…'}</strong> recipient{publishSize.data === 1 ? '' : 's'} ({label(publishing.audience)}) via {publishing.channels.join(', ')}.
              {publishing.status === 'Pending approval' ? ' It has not been approved yet — publishing now bypasses the approval.' : ''}
            </>
          ) : null
        }
        confirmLabel="Publish"
        loading={publishNotice.isPending}
        onConfirm={async () => {
          if (publishing) await publishNotice.mutateAsync(publishing.id);
          setPublishing(undefined);
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title={`Delete “${deleting?.title}”?`}
        description="The notice is removed from the archive. Messages already delivered are not recalled."
        confirmLabel="Delete"
        destructive
        loading={removeNotice.isPending}
        onConfirm={async () => {
          if (deleting) await removeNotice.mutateAsync(deleting.id);
          setDeleting(undefined);
        }}
      />
    </>
  );
}
