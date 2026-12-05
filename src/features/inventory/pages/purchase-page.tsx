import type { ColumnDef } from '@tanstack/react-table';
import { Check, Pencil, Plus, Send, ThumbsUp, Truck, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { PurchaseOrderDialog } from '@/features/inventory/components/purchase-order-dialog';
import { VendorDialog } from '@/features/inventory/components/vendor-dialog';
import { useInventoryMutations, usePurchaseOrders, useVendors } from '@/features/inventory/hooks';
import type { PurchaseOrder, Vendor } from '@/features/inventory/types';
import { formatDate, formatINR } from '@/lib/format';

const NON_TERMINAL: PurchaseOrder['status'][] = ['Draft', 'Pending approval', 'Approved', 'Sent'];

export function PurchasePage() {
  const purchaseOrders = usePurchaseOrders();
  const vendors = useVendors();
  const { submitForApproval, approvePurchaseOrder, cancelPurchaseOrder, sendPurchaseOrder, receiveGoods } = useInventoryMutations();

  const [poFormOpen, setPoFormOpen] = useState(false);
  const [vendorFormOpen, setVendorFormOpen] = useState(false);
  const [editVendor, setEditVendor] = useState<Vendor>();
  const [cancelTarget, setCancelTarget] = useState<PurchaseOrder>();

  const vendorName = useMemo(() => {
    const map = new Map((vendors.data ?? []).map((v) => [v.id, v.name]));
    return (id: string) => map.get(id) ?? '—';
  }, [vendors.data]);

  const columns = useMemo<ColumnDef<PurchaseOrder>[]>(
    () => [
      { accessorKey: 'poNo', header: 'PO no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 110 },
      { id: 'vendor', header: 'Vendor', accessorFn: (p) => vendorName(p.vendorId) },
      { id: 'lines', header: 'Lines', accessorFn: (p) => p.lines.length, cell: ({ getValue }) => <span className="tabular">{getValue<number>()}</span>, size: 80 },
      { accessorKey: 'total', header: 'Total', cell: ({ getValue }) => <span className="tabular font-medium">{formatINR(getValue<number>())}</span>, size: 120 },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 130 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const po = row.original;
          return (
            <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {po.status === 'Draft' ? (
                <Button variant="ghost" size="sm" loading={submitForApproval.isPending} onClick={() => submitForApproval.mutate(po.id)} data-testid={`submit-${po.poNo}`}>
                  <Send /> Submit
                </Button>
              ) : null}
              {po.status === 'Pending approval' ? (
                <Button variant="ghost" size="sm" loading={approvePurchaseOrder.isPending} onClick={() => approvePurchaseOrder.mutate(po.id)} data-testid={`approve-${po.poNo}`}>
                  <ThumbsUp /> Approve
                </Button>
              ) : null}
              {po.status === 'Approved' ? (
                <Button variant="ghost" size="sm" loading={sendPurchaseOrder.isPending} onClick={() => sendPurchaseOrder.mutate(po.id)} data-testid={`send-${po.poNo}`}>
                  <Truck /> Send to vendor
                </Button>
              ) : null}
              {po.status === 'Sent' ? (
                <Button variant="ghost" size="sm" loading={receiveGoods.isPending} onClick={() => receiveGoods.mutate(po.id)} data-testid={`receive-${po.poNo}`}>
                  <Check /> Receive goods
                </Button>
              ) : null}
              {NON_TERMINAL.includes(po.status) ? (
                <Button variant="ghost" size="icon-sm" aria-label={`Cancel ${po.poNo}`} onClick={() => setCancelTarget(po)} data-testid={`cancel-${po.poNo}`}>
                  <X />
                </Button>
              ) : null}
            </div>
          );
        },
        size: 260,
      },
    ],
    [vendorName, submitForApproval, approvePurchaseOrder, sendPurchaseOrder, receiveGoods],
  );

  const vendorColumns = useMemo<ColumnDef<Vendor>[]>(
    () => [
      { accessorKey: 'name', header: 'Vendor' },
      { accessorKey: 'category', header: 'Category', size: 120 },
      { accessorKey: 'contact', header: 'Contact' },
      { accessorKey: 'paymentTermsDays', header: 'Terms', cell: ({ getValue }) => `${getValue<number>()} days`, size: 90 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon-sm" aria-label="Edit vendor" onClick={() => setEditVendor(row.original)}>
              <Pencil />
            </Button>
          </div>
        ),
        size: 70,
      },
    ],
    [],
  );

  if (purchaseOrders.isError) return <ErrorState onRetry={() => purchaseOrders.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Inventory"
        title="Purchase Orders & Vendors"
        description={`${purchaseOrders.data?.length ?? 0} purchase orders · ${vendors.data?.length ?? 0} vendors.`}
        actions={
          <Button onClick={() => setPoFormOpen(true)} data-testid="create-po">
            <Plus /> Create PO
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <DataTable
          columns={columns}
          data={purchaseOrders.data ?? []}
          loading={purchaseOrders.isLoading}
          searchPlaceholder="Search purchase orders"
          getRowId={(p) => p.id}
          emptyTitle="No purchase orders yet"
          emptyDescription="Create a purchase order to order stock from a vendor."
          testId="purchase-orders-table"
        />

        <Section
          title="Vendors"
          description="Suppliers used on purchase orders."
          actions={
            <Button variant="outline" size="sm" onClick={() => setVendorFormOpen(true)} data-testid="add-vendor">
              <Plus /> Add vendor
            </Button>
          }
        >
          <DataTable
            columns={vendorColumns}
            data={vendors.data ?? []}
            loading={vendors.isLoading}
            searchable={false}
            getRowId={(v) => v.id}
            emptyTitle="No vendors yet"
            paginate={false}
            testId="vendors-table"
          />
        </Section>
      </div>

      <PurchaseOrderDialog open={poFormOpen} onOpenChange={setPoFormOpen} />
      <VendorDialog open={vendorFormOpen} onOpenChange={setVendorFormOpen} />
      <VendorDialog open={!!editVendor} onOpenChange={(o) => !o && setEditVendor(undefined)} vendor={editVendor} />
      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(undefined)}
        title={`Cancel ${cancelTarget?.poNo ?? 'this order'}?`}
        description="The purchase order will be marked cancelled. This cannot be undone."
        destructive
        confirmLabel="Cancel order"
        loading={cancelPurchaseOrder.isPending}
        onConfirm={() => cancelTarget && cancelPurchaseOrder.mutate(cancelTarget.id)}
      />
    </>
  );
}
