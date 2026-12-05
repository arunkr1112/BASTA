import type { ColumnDef } from '@tanstack/react-table';
import { Boxes, CheckCircle2, Plus, Wrench, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AssetDialog } from '@/features/inventory/components/asset-dialog';
import { useAssets } from '@/features/inventory/hooks';
import { ASSET_CATEGORIES, ASSET_CONDITIONS } from '@/features/inventory/schemas';
import type { Asset } from '@/features/inventory/types';
import { formatDate, formatNumber } from '@/lib/format';

const ANY = '__any__';

export function AssetsPage() {
  const [category, setCategory] = useState<Asset['category']>();
  const [condition, setCondition] = useState<Asset['condition']>();
  const [dialog, setDialog] = useState<{ open: boolean; asset?: Asset }>({ open: false });

  const assets = useAssets({ condition });
  const rows = useMemo(() => (assets.data ?? []).filter((a) => !category || a.category === category), [assets.data, category]);
  const all = useAssets();

  const counts = useMemo(() => {
    const data = all.data ?? [];
    return {
      total: data.length,
      good: data.filter((a) => a.condition === 'Good').length,
      needsRepair: data.filter((a) => a.condition === 'Needs repair').length,
      writtenOff: data.filter((a) => a.condition === 'Written off').length,
    };
  }, [all.data]);

  const columns = useMemo<ColumnDef<Asset>[]>(
    () => [
      { accessorKey: 'tag', header: 'Tag', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 100 },
      { accessorKey: 'name', header: 'Asset', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
      { accessorKey: 'category', header: 'Category', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
      { accessorKey: 'location', header: 'Location' },
      { accessorKey: 'purchasedOn', header: 'Purchased', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'condition', header: 'Condition', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      { accessorKey: 'nextServiceOn', header: 'Next service', cell: ({ getValue }) => formatDate(getValue<string | undefined>()), size: 110 },
    ],
    [],
  );

  if (assets.isError) return <ErrorState onRetry={() => assets.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Assets"
        title="Asset Register"
        description="Furniture, electronics, lab equipment and other fixed assets."
        actions={
          <Button onClick={() => setDialog({ open: true })} data-testid="add-asset">
            <Plus /> Register asset
          </Button>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Total assets" value={formatNumber(counts.total)} icon={Boxes} testId="stat-assets-total" />
        <StatCard label="Good condition" value={formatNumber(counts.good)} icon={CheckCircle2} tone="success" testId="stat-assets-good" />
        <StatCard label="Needs repair" value={formatNumber(counts.needsRepair)} icon={Wrench} tone={counts.needsRepair ? 'warning' : 'default'} testId="stat-assets-repair" />
        <StatCard label="Written off" value={formatNumber(counts.writtenOff)} icon={XCircle} tone={counts.writtenOff ? 'danger' : 'default'} testId="stat-assets-written-off" />
      </StatGrid>

      <DataTable
        columns={columns}
        data={rows}
        loading={assets.isLoading}
        searchPlaceholder="Search assets"
        onRowClick={(a) => setDialog({ open: true, asset: a })}
        getRowId={(a) => a.id}
        emptyTitle="No assets match"
        emptyDescription="Try clearing the filters or register a new asset."
        testId="assets-table"
        toolbar={
          <>
            <Select value={category ?? ANY} onValueChange={(v) => setCategory(v === ANY ? undefined : (v as Asset['category']))}>
              <SelectTrigger className="w-[150px]" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All categories</SelectItem>
                {ASSET_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={condition ?? ANY} onValueChange={(v) => setCondition(v === ANY ? undefined : (v as Asset['condition']))}>
              <SelectTrigger className="w-[150px]" aria-label="Condition">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All conditions</SelectItem>
                {ASSET_CONDITIONS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <AssetDialog open={dialog.open} asset={dialog.asset} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />
    </>
  );
}
