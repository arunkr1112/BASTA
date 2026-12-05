import type { Asset, InventoryStats, Item, PoLine, PurchaseOrder, Sale, ShopItem, StockIssue, Vendor } from '@/features/inventory/types';
import type { CreateInput } from '@/services/local/crud';

export interface InventoryRepository {
  listItems(filters?: { search?: string; store?: Item['store']; category?: Item['category']; lowOnly?: boolean }): Promise<Item[]>;
  createItem(input: Omit<CreateInput<Item>, 'code'>): Promise<Item>;
  updateItem(id: string, patch: Partial<CreateInput<Item>>): Promise<Item>;
  adjustStock(id: string, delta: number, reason: string): Promise<Item>;
  removeItem(id: string): Promise<void>;

  listVendors(): Promise<Vendor[]>;
  upsertVendor(input: CreateInput<Vendor> & { id?: string }): Promise<Vendor>;

  listPurchaseOrders(): Promise<PurchaseOrder[]>;
  createPurchaseOrder(input: { vendorId: string; lines: PoLine[]; note?: string }): Promise<PurchaseOrder>;
  submitForApproval(id: string): Promise<PurchaseOrder>;
  approvePurchaseOrder(id: string): Promise<PurchaseOrder>;
  sendPurchaseOrder(id: string): Promise<PurchaseOrder>;
  receiveGoods(id: string): Promise<PurchaseOrder>;
  cancelPurchaseOrder(id: string): Promise<PurchaseOrder>;

  listIssues(): Promise<StockIssue[]>;
  issueStock(input: Omit<CreateInput<StockIssue>, 'returnedQty' | 'issuedBy'>): Promise<StockIssue>;
  returnStock(id: string, qty: number): Promise<StockIssue>;

  listAssets(filters?: { search?: string; condition?: Asset['condition']; location?: string }): Promise<Asset[]>;
  createAsset(input: Omit<CreateInput<Asset>, 'tag'>): Promise<Asset>;
  updateAsset(id: string, patch: Partial<CreateInput<Asset>>): Promise<Asset>;

  listShopItems(): Promise<ShopItem[]>;
  upsertShopItem(input: CreateInput<ShopItem> & { id?: string }): Promise<ShopItem>;
  listSales(date?: string): Promise<Sale[]>;
  sell(input: { studentId?: string; customerName: string; lines: { shopItemId: string; qty: number }[]; mode: Sale['mode'] }): Promise<Sale>;

  stats(): Promise<InventoryStats>;
}
