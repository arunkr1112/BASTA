import { useQuery } from '@tanstack/react-query';

import type { Asset, Item, PoLine, Sale, ShopItem, StockIssue, Vendor } from '@/features/inventory/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useItems(filters?: { search?: string; store?: Item['store']; category?: Item['category']; lowOnly?: boolean }) {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: [...qk.inventory.items(), filters ?? {}], queryFn: () => repo.listItems(filters) });
}
export function useVendors() {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: ['inventory', 'vendors'], queryFn: () => repo.listVendors() });
}
export function usePurchaseOrders() {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: qk.inventory.purchases(), queryFn: () => repo.listPurchaseOrders() });
}
export function useStockIssues() {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: qk.inventory.issues(), queryFn: () => repo.listIssues() });
}
export function useAssets(filters?: { search?: string; condition?: Asset['condition']; location?: string }) {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: [...qk.inventory.assets(), filters ?? {}], queryFn: () => repo.listAssets(filters) });
}
export function useShopItems() {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: ['inventory', 'shop-items'], queryFn: () => repo.listShopItems() });
}
export function useSales(date?: string) {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: [...qk.inventory.sales(), date ?? 'all'], queryFn: () => repo.listSales(date) });
}
export function useInventoryStats() {
  const repo = useRepo('inventory');
  return useQuery({ queryKey: ['inventory', 'stats'], queryFn: () => repo.stats() });
}

export function useInventoryMutations() {
  const repo = useRepo('inventory');
  const inv = [qk.inventory.all, qk.approvals.all];
  return {
    createItem: useRepoMutation((i: Omit<CreateInput<Item>, 'code'>) => repo.createItem(i), { invalidate: inv, success: 'Item added' }),
    updateItem: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Item>> }) => repo.updateItem(id, patch), { invalidate: inv, success: 'Item updated' }),
    adjustStock: useRepoMutation(({ id, delta, reason }: { id: string; delta: number; reason: string }) => repo.adjustStock(id, delta, reason), { invalidate: inv, success: 'Stock adjusted' }),
    removeItem: useRepoMutation((id: string) => repo.removeItem(id), { invalidate: inv, success: 'Item removed' }),
    upsertVendor: useRepoMutation((i: CreateInput<Vendor> & { id?: string }) => repo.upsertVendor(i), { invalidate: inv, success: 'Vendor saved' }),
    createPurchaseOrder: useRepoMutation((i: { vendorId: string; lines: PoLine[]; note?: string }) => repo.createPurchaseOrder(i), { invalidate: inv, success: (p) => `${p.poNo} created` }),
    submitForApproval: useRepoMutation((id: string) => repo.submitForApproval(id), { invalidate: inv, success: 'Sent for approval' }),
    approvePurchaseOrder: useRepoMutation((id: string) => repo.approvePurchaseOrder(id), { invalidate: inv, success: 'Purchase order approved' }),
    sendPurchaseOrder: useRepoMutation((id: string) => repo.sendPurchaseOrder(id), { invalidate: inv, success: 'Purchase order sent to vendor' }),
    receiveGoods: useRepoMutation((id: string) => repo.receiveGoods(id), { invalidate: inv, success: 'Goods received and stock updated' }),
    cancelPurchaseOrder: useRepoMutation((id: string) => repo.cancelPurchaseOrder(id), { invalidate: inv, success: 'Purchase order cancelled' }),
    issueStock: useRepoMutation((i: Omit<CreateInput<StockIssue>, 'returnedQty' | 'issuedBy'>) => repo.issueStock(i), { invalidate: inv, success: 'Stock issued' }),
    returnStock: useRepoMutation(({ id, qty }: { id: string; qty: number }) => repo.returnStock(id, qty), { invalidate: inv, success: 'Return recorded' }),
    createAsset: useRepoMutation((i: Omit<CreateInput<Asset>, 'tag'>) => repo.createAsset(i), { invalidate: inv, success: (a) => `Asset ${a.tag} registered` }),
    updateAsset: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Asset>> }) => repo.updateAsset(id, patch), { invalidate: inv, success: 'Asset updated' }),
    upsertShopItem: useRepoMutation((i: CreateInput<ShopItem> & { id?: string }) => repo.upsertShopItem(i), { invalidate: inv, success: 'Shop item saved' }),
    sell: useRepoMutation((i: { studentId?: string; customerName: string; lines: { shopItemId: string; qty: number }[]; mode: Sale['mode'] }) => repo.sell(i), { invalidate: inv, success: (s) => `Sale ${s.saleNo} · ₹${s.amount}` }),
  };
}
