import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const ITEM_CATEGORIES = ['Stationery', 'Uniform', 'Lab', 'Cleaning', 'Sports', 'Furniture', 'IT', 'Books', 'Other'] as const;
export const STORES = ['Main store', 'Uniform shop', 'Lab store', 'Sports room'] as const;

export const itemSchema = baseEntitySchema.extend({
  code: z.string(),
  name: z.string().min(1),
  category: z.enum(ITEM_CATEGORIES),
  store: z.enum(STORES),
  unit: z.string(),
  qty: z.number().min(0),
  minLevel: z.number().min(0),
  unitPrice: z.number().min(0),
});
export type Item = z.infer<typeof itemSchema>;

export const vendorSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  contact: z.string(),
  category: z.enum(ITEM_CATEGORIES),
  gstin: z.string().optional(),
  paymentTermsDays: z.number(),
  email: z.string().optional(),
});
export type Vendor = z.infer<typeof vendorSchema>;

export const poLineSchema = z.object({ itemId: z.string(), name: z.string(), qty: z.number().min(1), price: z.number().min(0) });

export const purchaseOrderSchema = baseEntitySchema.extend({
  poNo: z.string(),
  vendorId: z.string(),
  lines: z.array(poLineSchema),
  total: z.number(),
  date: z.string(),
  status: z.enum(['Draft', 'Pending approval', 'Approved', 'Sent', 'Goods received', 'Cancelled']),
  approvalId: z.string().optional(),
  receivedOn: z.string().optional(),
  note: z.string().optional(),
});
export type PurchaseOrder = z.infer<typeof purchaseOrderSchema>;
export type PoLine = z.infer<typeof poLineSchema>;

export const stockIssueSchema = baseEntitySchema.extend({
  itemId: z.string(),
  qty: z.number().min(1),
  issuedTo: z.string(),
  department: z.string(),
  date: z.string(),
  returnedQty: z.number(),
  issuedBy: z.string(),
});
export type StockIssue = z.infer<typeof stockIssueSchema>;

export const assetSchema = baseEntitySchema.extend({
  tag: z.string(),
  name: z.string().min(1),
  category: z.enum(['Furniture', 'Electronics', 'Lab equipment', 'Sports', 'Vehicle', 'Building', 'Other']),
  location: z.string(),
  purchasedOn: z.string(),
  cost: z.number().min(0),
  condition: z.enum(['Good', 'Fair', 'Needs repair', 'Written off']),
  nextServiceOn: z.string().optional(),
  warrantyUntil: z.string().optional(),
});
export type Asset = z.infer<typeof assetSchema>;

export const shopItemSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  category: z.enum(['Uniform', 'Books', 'Stationery']),
  size: z.string().optional(),
  price: z.number().min(0),
  stock: z.number().min(0),
});
export type ShopItem = z.infer<typeof shopItemSchema>;

export const saleSchema = baseEntitySchema.extend({
  saleNo: z.string(),
  date: z.string(),
  time: z.string(),
  studentId: z.string().optional(),
  customerName: z.string(),
  lines: z.array(z.object({ shopItemId: z.string(), name: z.string(), qty: z.number(), price: z.number() })),
  amount: z.number(),
  mode: z.enum(['Cash', 'UPI', 'Card', 'Fee ledger']),
  soldBy: z.string(),
});
export type Sale = z.infer<typeof saleSchema>;

export const inventoryStateSchema = z.object({
  items: z.array(itemSchema),
  vendors: z.array(vendorSchema),
  purchaseOrders: z.array(purchaseOrderSchema),
  issues: z.array(stockIssueSchema),
  assets: z.array(assetSchema),
  shopItems: z.array(shopItemSchema),
  sales: z.array(saleSchema),
  budgetMonthly: z.number(),
  counters: z.object({ po: z.number(), sale: z.number(), item: z.number(), asset: z.number() }),
});
export type InventoryState = z.infer<typeof inventoryStateSchema>;

export interface InventoryStats {
  stockValue: number;
  lowStock: number;
  openPOs: number;
  spendThisMonth: number;
  budgetMonthly: number;
  shopSalesToday: number;
  shopSalesMonth: number;
  assetsByCondition: { condition: string; count: number }[];
  stockByCategory: { category: string; value: number }[];
  purchaseTrend: { month: string; amount: number }[];
  mostConsumed: { name: string; qty: number }[];
  assetsDueService: number;
  vendorPayables: number;
}
