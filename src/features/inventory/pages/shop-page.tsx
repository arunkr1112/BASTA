import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, ShoppingCart } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { SaleDialog } from '@/features/inventory/components/sale-dialog';
import { ShopItemDialog } from '@/features/inventory/components/shop-item-dialog';
import { useInventoryStats, useSales, useShopItems } from '@/features/inventory/hooks';
import type { Sale, ShopItem } from '@/features/inventory/types';
import { formatINR, formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export function ShopPage() {
  const shopItems = useShopItems();
  const stats = useInventoryStats();
  const todaysSales = useSales(DEMO_TODAY_ISO);

  const [itemFormOpen, setItemFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<ShopItem>();
  const [saleOpen, setSaleOpen] = useState(false);

  const priceListColumns = useMemo<ColumnDef<ShopItem>[]>(
    () => [
      { accessorKey: 'name', header: 'Item' },
      { accessorKey: 'category', header: 'Category', size: 110 },
      { accessorKey: 'size', header: 'Size', cell: ({ getValue }) => getValue<string | undefined>() ?? '—', size: 80 },
      { accessorKey: 'price', header: 'Price', cell: ({ getValue }) => <span className="tabular font-medium">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'stock', header: 'Stock', cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 90 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon-sm" aria-label="Edit shop item" onClick={() => setEditItem(row.original)}>
              <Pencil />
            </Button>
          </div>
        ),
        size: 70,
      },
    ],
    [],
  );

  const salesColumns = useMemo<ColumnDef<Sale>[]>(
    () => [
      { accessorKey: 'saleNo', header: 'Sale no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 100 },
      { accessorKey: 'time', header: 'Time', cell: ({ getValue }) => formatTime(`${DEMO_TODAY_ISO}T${getValue<string>()}`), size: 90 },
      { accessorKey: 'customerName', header: 'Customer' },
      { id: 'items', header: 'Items', accessorFn: (s) => s.lines.reduce((a, l) => a + l.qty, 0), size: 80 },
      { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular font-medium">{formatINR(getValue<number>())}</span>, size: 110 },
      { accessorKey: 'mode', header: 'Mode', size: 100 },
    ],
    [],
  );

  if (shopItems.isError) return <ErrorState onRetry={() => shopItems.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Inventory"
        title="Uniform & Book Shop"
        description="Price list and counter sales for uniforms, books and stationery."
        actions={
          <>
            <Button variant="outline" onClick={() => setItemFormOpen(true)} data-testid="add-shop-item">
              <Plus /> Add shop item
            </Button>
            <Button onClick={() => setSaleOpen(true)} data-testid="new-sale">
              <ShoppingCart /> New sale
            </Button>
          </>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Sales today" value={stats.data ? formatINR(stats.data.shopSalesToday) : '—'} testId="stat-sales-today" />
        <StatCard label="Sales this month" value={stats.data ? formatINR(stats.data.shopSalesMonth) : '—'} testId="stat-sales-month" />
      </StatGrid>

      <div className="flex flex-col gap-4">
        <Section title="Price list" description={`${shopItems.data?.length ?? 0} items for sale`}>
          <DataTable
            columns={priceListColumns}
            data={shopItems.data ?? []}
            loading={shopItems.isLoading}
            searchPlaceholder="Search shop items"
            getRowId={(i) => i.id}
            emptyTitle="No shop items yet"
            emptyDescription="Add uniform, book or stationery items to sell at the counter."
            testId="shop-price-list"
          />
        </Section>

        <Section title="Today's sales" description={formatINR(stats.data?.shopSalesToday ?? 0) + ' collected today'}>
          <DataTable
            columns={salesColumns}
            data={todaysSales.data ?? []}
            loading={todaysSales.isLoading}
            searchable={false}
            getRowId={(s) => s.id}
            emptyTitle="No sales recorded today"
            paginate={false}
            testId="todays-sales-table"
          />
        </Section>
      </div>

      <ShopItemDialog open={itemFormOpen} onOpenChange={setItemFormOpen} />
      <ShopItemDialog open={!!editItem} onOpenChange={(o) => !o && setEditItem(undefined)} shopItem={editItem} />
      <SaleDialog open={saleOpen} onOpenChange={setSaleOpen} />
    </>
  );
}
