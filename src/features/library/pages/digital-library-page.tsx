import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { DigitalResourceDialog } from '@/features/library/components/digital-resource-dialog';
import { useDigitalLibrary, useLibraryMutations } from '@/features/library/hooks';
import type { DigitalResource } from '@/features/library/types';
import { formatNumber } from '@/lib/format';
import { Download, Library } from 'lucide-react';

export function DigitalLibraryPage() {
  const perms = usePermissions();
  const canEdit = perms.has('library:catalogue');

  const digital = useDigitalLibrary();
  const { removeDigital } = useLibraryMutations();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [removing, setRemoving] = useState<DigitalResource>();

  const rows = digital.data ?? [];
  const totalDownloads = rows.reduce((a, r) => a + r.downloads, 0);
  const totalLicences = rows.reduce((a, r) => a + r.licences, 0);
  const usedLicences = rows.reduce((a, r) => a + r.licencesUsed, 0);

  const columns = useMemo<ColumnDef<DigitalResource>[]>(
    () => [
      { accessorKey: 'title', header: 'Title', cell: ({ getValue }) => <span className="font-medium">{getValue<string>()}</span> },
      { accessorKey: 'subject', header: 'Subject', size: 140 },
      { accessorKey: 'classRange', header: 'Class range', size: 120 },
      { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      { accessorKey: 'downloads', header: 'Downloads', cell: ({ getValue }) => <span className="tabular">{formatNumber(getValue<number>())}</span>, size: 100 },
      {
        id: 'licences',
        header: 'Licences used',
        size: 180,
        cell: ({ row }) => {
          const { licencesUsed, licences } = row.original;
          const pct = licences > 0 ? Math.min(100, Math.round((licencesUsed / licences) * 100)) : 0;
          return (
            <div className="flex items-center gap-2">
              <Progress value={pct} className="w-24" />
              <span className="shrink-0 text-xs tabular text-muted-foreground">
                {formatNumber(licencesUsed)} / {formatNumber(licences)}
              </span>
            </div>
          );
        },
      },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              size: 80,
              cell: ({ row }) => (
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive hover:text-destructive"
                    aria-label={`Remove ${row.original.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setRemoving(row.original);
                    }}
                    data-testid="digital-remove"
                  >
                    <Trash2 />
                  </Button>
                </div>
              ),
            } satisfies ColumnDef<DigitalResource>,
          ]
        : []),
    ],
    [canEdit],
  );

  if (digital.isError) return <ErrorState onRetry={() => digital.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Library"
        title="Digital Library"
        description={`${rows.length} resource${rows.length === 1 ? '' : 's'} available for download or streaming.`}
        actions={
          canEdit ? (
            <Button onClick={() => setUploadOpen(true)} data-testid="upload-resource">
              <Plus /> Upload resource
            </Button>
          ) : null
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Resources" value={formatNumber(rows.length)} icon={Library} testId="stat-digital-resources" />
        <StatCard label="Total downloads" value={formatNumber(totalDownloads)} icon={Download} testId="stat-digital-downloads" />
        <StatCard label="Licences used" value={`${formatNumber(usedLicences)} / ${formatNumber(totalLicences)}`} testId="stat-digital-licences" />
      </StatGrid>

      <DataTable
        columns={columns}
        data={rows}
        loading={digital.isLoading}
        searchPlaceholder="Search resources"
        getRowId={(r) => r.id}
        emptyTitle="No digital resources yet"
        emptyDescription="Upload an e-book, PDF, video or audio file to get started."
        testId="digital-table"
        initialSorting={[{ id: 'title', desc: false }]}
      />

      <DigitalResourceDialog open={uploadOpen} onOpenChange={setUploadOpen} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(undefined)}
        title={`Remove "${removing?.title ?? ''}"?`}
        description="This resource will no longer be available in the digital library. This cannot be undone."
        confirmLabel="Remove resource"
        destructive
        loading={removeDigital.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeDigital.mutateAsync(removing.id);
        }}
      />
    </>
  );
}
