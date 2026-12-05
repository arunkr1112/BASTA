import type { ColumnDef } from '@tanstack/react-table';
import { Download, Pencil, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ItemDialog } from '@/features/inventory/components/item-dialog';
import { StockAdjustDialog } from '@/features/inventory/components/stock-adjust-dialog';
import { useInventoryMutations, useItems } from '@/features/inventory/hooks';
import { ITEM_CATEGORIES, STORES, type Item } from '@/features/inventory/types';
import { downloadCsv } from '@/lib/csv';
import { formatINR } from '@/lib/format';

const ANY = '__any__';

export function StockPage() {
  const perms = usePermissions();
  const [store, setStore] = useState<Item['store']>();
  const [category, setCategory] = useState<Item['category']>();
  const [lowOnly, setLowOnly] = useState(false);

  const items = useItems({ store, category, lowOnly });
  const { removeItem } = useInventoryMutations();

  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Item>();
  const [adjustItem, setAdjustItem] = useState<Item>();
  const [removeTarget, setRemoveTarget] = useState<Item>();

  const columns = useMemo<ColumnDef<Item>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 100 },
      { accessorKey: 'name', header: 'Item' },
      { accessorKey: 'category', header: 'Category', size: 110 },
      { accessorKey: 'store', header: 'Store', size: 130 },
      { accessorKey: 'qty', header: 'Qty', cell: ({ row }) => <span className="tabular">{row.original.qty} {row.original.unit}</span>, size: 100 },
      { accessorKey: 'minLevel', header: 'Min level', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 100 },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (i) => (i.qty <= i.minLevel ? 'Low' : 'OK'),
        cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
        size: 90,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {perms.has('inventory:issue') ? (
              <Button variant="ghost" size="sm" onClick={() => setAdjustItem(row.original)} data-testid={`adjust-${row.original.code}`}>
                <SlidersHorizontal /> Adjust
              </Button>
            ) : null}
            <Button variant="ghost" size="icon-sm" aria-label="Edit item" onClick={() => setEditItem(row.original)}>
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Remove item" onClick={() => setRemoveTarget(row.original)}>
              <Trash2 />
            </Button>
          </div>
        ),
        size: 160,
      },
    ],
    [perms],
  );

  const exportCsv = () => {
    downloadCsv(
      'inventory-stock',
      ['Code', 'Name', 'Category', 'Store', 'Qty', 'Unit', 'Min level', 'Unit price', 'Status'],
      (items.data ?? []).map((i) => [i.code, i.name, i.category, i.store, i.qty, i.unit, i.minLevel, i.unitPrice, i.qty <= i.minLevel ? 'Low' : 'OK']),
    );
  };

  if (items.isError) return <ErrorState onRetry={() => items.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Inventory"
        title="Stock & Stores"
        description={`${items.data?.length ?? 0} items across ${STORES.length} stores.`}
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!items.data?.length}>
              <Download /> Export CSV
            </Button>
            <Button onClick={() => setFormOpen(true)} data-testid="add-item">
              <Plus /> Add item
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        data={items.data ?? []}
        loading={items.isLoading}
        searchPlaceholder="Search items"
        getRowId={(i) => i.id}
        emptyTitle="No items match"
        emptyDescription="Try clearing the filters or add a new item."
        testId="stock-table"
        toolbar={
          <>
            <Select value={store ?? ANY} onValueChange={(v) => setStore(v === ANY ? undefined : (v as Item['store']))}>
              <SelectTrigger className="w-[150px]" aria-label="Store">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All stores</SelectItem>
                {STORES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={category ?? ANY} onValueChange={(v) => setCategory(v === ANY ? undefined : (v as Item['category']))}>
              <SelectTrigger className="w-[150px]" aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All categories</SelectItem>
                {ITEM_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={lowOnly} onCheckedChange={setLowOnly} aria-label="Low stock only" />
              Low stock only
            </label>
          </>
        }
      />

      <ItemDialog open={formOpen} onOpenChange={setFormOpen} />
      <ItemDialog open={!!editItem} onOpenChange={(o) => !o && setEditItem(undefined)} item={editItem} />
      <StockAdjustDialog open={!!adjustItem} onOpenChange={(o) => !o && setAdjustItem(undefined)} item={adjustItem} />
      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveTarget(undefined)}
        title={`Remove ${removeTarget?.name ?? 'item'}?`}
        description={`${formatINR((removeTarget?.qty ?? 0) * (removeTarget?.unitPrice ?? 0))} of stock value will be removed from the catalogue. This cannot be undone.`}
        destructive
        confirmLabel="Remove"
        loading={removeItem.isPending}
        onConfirm={() => removeTarget && removeItem.mutate(removeTarget.id)}
      />
    </>
  );
}
