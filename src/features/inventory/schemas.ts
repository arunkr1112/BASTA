import { z } from 'zod';

import { ITEM_CATEGORIES, STORES } from '@/features/inventory/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

// ---- Items ---------------------------------------------------------------

export const itemFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the item name'),
  category: z.enum(ITEM_CATEGORIES),
  store: z.enum(STORES),
  unit: z.string().trim().min(1, 'Enter a unit, e.g. pcs / box / kg'),
  qty: z.number({ error: 'Enter the opening quantity' }).min(0, 'Cannot be negative'),
  minLevel: z.number({ error: 'Enter the reorder level' }).min(0, 'Cannot be negative'),
  unitPrice: z.number({ error: 'Enter the unit price' }).min(0, 'Cannot be negative'),
});
export type ItemFormValues = z.infer<typeof itemFormSchema>;

export const emptyItemForm: ItemFormValues = {
  name: '',
  category: ITEM_CATEGORIES[0],
  store: STORES[0],
  unit: 'pcs',
  qty: 0,
  minLevel: 0,
  unitPrice: 0,
};

export const stockAdjustSchema = z.object({
  delta: z
    .number({ error: 'Enter a quantity' })
    .int('Whole numbers only')
    .refine((v) => v !== 0, 'Adjustment cannot be zero'),
  reason: z.string().trim().min(3, 'Give a reason for the adjustment'),
});
export type StockAdjustValues = z.infer<typeof stockAdjustSchema>;

export const emptyStockAdjustForm: StockAdjustValues = { delta: 0, reason: '' };

// ---- Vendors ---------------------------------------------------------------

export const vendorFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the vendor name'),
  contact: z.string().trim().min(5, 'Enter a contact number or person'),
  category: z.enum(ITEM_CATEGORIES),
  gstin: z.string().trim().optional(),
  paymentTermsDays: z.number({ error: 'Enter payment terms in days' }).int('Whole numbers only').min(0, 'Cannot be negative'),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
});
export type VendorFormValues = z.infer<typeof vendorFormSchema>;

export const emptyVendorForm: VendorFormValues = {
  name: '',
  contact: '',
  category: ITEM_CATEGORIES[0],
  gstin: '',
  paymentTermsDays: 30,
  email: '',
};

// ---- Purchase orders -------------------------------------------------------

/** Draft line held in local state while composing a PO; mirrors `PoLine`. */
export const poLineDraftSchema = z.object({
  itemId: z.string().min(1),
  name: z.string(),
  qty: z.number().min(1),
  price: z.number().min(0),
});
export type PoLineDraft = z.infer<typeof poLineDraftSchema>;

export const purchaseOrderFormSchema = z.object({
  vendorId: z.string().min(1, 'Select a vendor'),
  note: z.string().trim().optional(),
});
export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderFormSchema>;

export const emptyPurchaseOrderForm: PurchaseOrderFormValues = { vendorId: '', note: '' };

// ---- Stock issues -----------------------------------------------------------

export const stockIssueFormSchema = z.object({
  itemId: z.string().min(1, 'Select an item'),
  qty: z.number({ error: 'Enter a quantity' }).int('Whole numbers only').min(1, 'At least 1'),
  issuedTo: z.string().trim().min(2, 'Enter who the stock is issued to'),
  department: z.string().trim().min(1, 'Enter a department'),
  date: z.string().min(1, 'Choose a date'),
});
export type StockIssueFormValues = z.infer<typeof stockIssueFormSchema>;

export const emptyStockIssueForm: StockIssueFormValues = {
  itemId: '',
  qty: 1,
  issuedTo: '',
  department: '',
  date: DEMO_TODAY_ISO,
};

export const stockReturnSchema = z.object({
  qty: z.number({ error: 'Enter a quantity' }).int('Whole numbers only').min(1, 'At least 1'),
});
export type StockReturnValues = z.infer<typeof stockReturnSchema>;

export const emptyStockReturnForm: StockReturnValues = { qty: 1 };

// ---- Assets -----------------------------------------------------------------

export const ASSET_CATEGORIES = ['Furniture', 'Electronics', 'Lab equipment', 'Sports', 'Vehicle', 'Building', 'Other'] as const;
export const ASSET_CONDITIONS = ['Good', 'Fair', 'Needs repair', 'Written off'] as const;

export const assetFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the asset name'),
  category: z.enum(ASSET_CATEGORIES),
  location: z.string().trim().min(1, 'Enter a location'),
  purchasedOn: z.string().min(1, 'Choose a purchase date'),
  cost: z.number({ error: 'Enter the cost' }).min(0, 'Cannot be negative'),
  condition: z.enum(ASSET_CONDITIONS),
  nextServiceOn: z.string().trim().optional(),
  warrantyUntil: z.string().trim().optional(),
});
export type AssetFormValues = z.infer<typeof assetFormSchema>;

export const emptyAssetForm: AssetFormValues = {
  name: '',
  category: 'Furniture',
  location: '',
  purchasedOn: DEMO_TODAY_ISO,
  cost: 0,
  condition: 'Good',
  nextServiceOn: '',
  warrantyUntil: '',
};

// ---- Shop ------------------------------------------------------------------

export const SHOP_CATEGORIES = ['Uniform', 'Books', 'Stationery'] as const;

export const shopItemFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the item name'),
  category: z.enum(SHOP_CATEGORIES),
  size: z.string().trim().optional(),
  price: z.number({ error: 'Enter the price' }).min(0, 'Cannot be negative'),
  stock: z.number({ error: 'Enter the stock on hand' }).min(0, 'Cannot be negative'),
});
export type ShopItemFormValues = z.infer<typeof shopItemFormSchema>;

export const emptyShopItemForm: ShopItemFormValues = {
  name: '',
  category: SHOP_CATEGORIES[0],
  size: '',
  price: 0,
  stock: 0,
};

/** Draft line held in local state while composing a sale. */
export const saleLineDraftSchema = z.object({
  shopItemId: z.string().min(1),
  name: z.string(),
  qty: z.number().min(1),
  price: z.number().min(0),
  maxStock: z.number().min(0),
});
export type SaleLineDraft = z.infer<typeof saleLineDraftSchema>;

export const SALE_MODES = ['Cash', 'UPI', 'Card', 'Fee ledger'] as const;

export const saleFormSchema = z.object({
  studentId: z.string().optional(),
  customerName: z.string().trim().min(1, 'Enter a customer name'),
  mode: z.enum(SALE_MODES),
});
export type SaleFormValues = z.infer<typeof saleFormSchema>;

export const emptySaleForm: SaleFormValues = { studentId: undefined, customerName: '', mode: 'Cash' };
