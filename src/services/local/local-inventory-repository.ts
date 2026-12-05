import type { InventoryRepository } from '@/features/inventory/repository';
import { inventoryStateSchema, type Asset, type InventoryState, type InventoryStats, type Item, type PoLine, type PurchaseOrder, type Sale, type ShopItem, type StockIssue, type Vendor } from '@/features/inventory/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError, ValidationError } from '@/services/errors';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { LocalApprovalsRepository } from '@/services/local/local-approvals-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const inventoryStore = createLocalStore<InventoryState>({
  name: 'inventory',
  version: 1,
  schema: inventoryStateSchema,
  seed: () => getSeed().inventory,
});

type Key = 'items' | 'vendors' | 'purchaseOrders' | 'issues' | 'assets' | 'shopItems' | 'sales';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<InventoryState, T>(inventoryStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<InventoryState, T>(inventoryStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const bump = (k: keyof InventoryState['counters']) => {
  const s = inventoryStore.read();
  const n = s.counters[k];
  inventoryStore.write({ ...s, counters: { ...s.counters, [k]: n + 1 } });
  return n;
};

export class LocalInventoryRepository implements InventoryRepository {
  listItems = async (filters: { search?: string; store?: Item['store']; category?: Item['category']; lowOnly?: boolean } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return inventoryStore
      .read()
      .items.filter((i) => !filters.store || i.store === filters.store)
      .filter((i) => !filters.category || i.category === filters.category)
      .filter((i) => !filters.lowOnly || i.qty <= i.minLevel)
      .filter((i) => !q || `${i.name} ${i.code} ${i.category}`.toLowerCase().includes(q));
  };
  async createItem(input: Omit<CreateInput<Item>, 'code'>) {
    const n = bump('item');
    return add<Item>('items', { ...input, code: `ITM-${String(n).padStart(3, '0')}` }, 'itm');
  }
  updateItem = async (id: string, p: Partial<CreateInput<Item>>) => patch<Item>('items', id, p, 'Item');
  async adjustStock(id: string, delta: number, reason: string) {
    const item = inventoryStore.read().items.find((i) => i.id === id);
    if (!item) throw new NotFoundError('Item', id);
    if (item.qty + delta < 0) throw new ValidationError('Stock cannot go below zero');
    const u = patch<Item>('items', id, { qty: item.qty + delta }, 'Item');
    logAudit('Inventory', 'Stock adjusted', `${item.name} ${delta > 0 ? '+' : ''}${delta} · ${reason}`);
    return u;
  }
  removeItem = async (id: string) => removeFromCollection(inventoryStore, 'items', id);

  listVendors = async () => inventoryStore.read().vendors;
  async upsertVendor(input: CreateInput<Vendor> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<Vendor>('vendors', id, rest, 'Vendor') : add<Vendor>('vendors', rest, 'ven');
  }

  listPurchaseOrders = async () => inventoryStore.read().purchaseOrders.sort((a, b) => b.date.localeCompare(a.date));
  async createPurchaseOrder(input: { vendorId: string; lines: PoLine[]; note?: string }) {
    if (!input.lines.length) throw new ValidationError('Add at least one line');
    const n = bump('po');
    const po = add<PurchaseOrder>('purchaseOrders', { poNo: `PO-${String(n).padStart(4, '0')}`, vendorId: input.vendorId, lines: input.lines, total: input.lines.reduce((a, l) => a + l.qty * l.price, 0), date: today(), status: 'Draft', note: input.note }, 'po');
    logAudit('Inventory', 'Purchase order created', `${po.poNo} · ₹${po.total}`);
    return po;
  }
  async submitForApproval(id: string) {
    const po = inventoryStore.read().purchaseOrders.find((p) => p.id === id);
    if (!po) throw new NotFoundError('Purchase order', id);
    if (po.status !== 'Draft') throw new ConflictError('Only drafts can be submitted');
    const vendor = inventoryStore.read().vendors.find((v) => v.id === po.vendorId);
    const approval = await new LocalApprovalsRepository().create({ type: 'Purchase', title: `Purchase order ${po.poNo}`, detail: `${vendor?.name ?? po.vendorId} · ₹${po.total}`, ref: { module: 'inventory.po', id: po.id } });
    return patch<PurchaseOrder>('purchaseOrders', id, { status: 'Pending approval', approvalId: approval.id }, 'Purchase order');
  }
  approvePurchaseOrder = async (id: string) => patch<PurchaseOrder>('purchaseOrders', id, { status: 'Approved' }, 'Purchase order');
  async sendPurchaseOrder(id: string) {
    const po = inventoryStore.read().purchaseOrders.find((p) => p.id === id);
    if (!po) throw new NotFoundError('Purchase order', id);
    if (po.status !== 'Approved' && po.status !== 'Draft') throw new ConflictError('Order must be approved first');
    const u = patch<PurchaseOrder>('purchaseOrders', id, { status: 'Sent' }, 'Purchase order');
    logAudit('Inventory', 'Purchase order sent', u.poNo);
    return u;
  }
  async receiveGoods(id: string) {
    const s = inventoryStore.read();
    const po = s.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new NotFoundError('Purchase order', id);
    if (po.status !== 'Sent') throw new ConflictError('Only sent orders can be received');
    const items = s.items.map((it) => {
      const line = po.lines.find((l) => l.itemId === it.id);
      return line ? { ...it, qty: it.qty + line.qty, updatedAt: nowISO() } : it;
    });
    inventoryStore.write({ ...s, items });
    const u = patch<PurchaseOrder>('purchaseOrders', id, { status: 'Goods received', receivedOn: today() }, 'Purchase order');
    logAudit('Inventory', 'Goods received', `${u.poNo} · ${po.lines.length} lines`);
    return u;
  }
  cancelPurchaseOrder = async (id: string) => patch<PurchaseOrder>('purchaseOrders', id, { status: 'Cancelled' }, 'Purchase order');

  listIssues = async () => inventoryStore.read().issues.sort((a, b) => b.date.localeCompare(a.date));
  async issueStock(input: Omit<CreateInput<StockIssue>, 'returnedQty' | 'issuedBy'>) {
    const item = inventoryStore.read().items.find((i) => i.id === input.itemId);
    if (!item) throw new NotFoundError('Item', input.itemId);
    if (item.qty < input.qty) throw new ConflictError(`Only ${item.qty} ${item.unit} in stock`);
    patch<Item>('items', item.id, { qty: item.qty - input.qty }, 'Item');
    const issue = add<StockIssue>('issues', { ...input, returnedQty: 0, issuedBy: currentActor().name }, 'si');
    logAudit('Inventory', 'Stock issued', `${input.qty} × ${item.name} → ${input.issuedTo}`);
    return issue;
  }
  async returnStock(id: string, qty: number) {
    const issue = inventoryStore.read().issues.find((i) => i.id === id);
    if (!issue) throw new NotFoundError('Issue', id);
    if (issue.returnedQty + qty > issue.qty) throw new ValidationError('Cannot return more than issued');
    const item = inventoryStore.read().items.find((i) => i.id === issue.itemId);
    if (item) patch<Item>('items', item.id, { qty: item.qty + qty }, 'Item');
    return patch<StockIssue>('issues', id, { returnedQty: issue.returnedQty + qty }, 'Issue');
  }

  listAssets = async (filters: { search?: string; condition?: Asset['condition']; location?: string } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return inventoryStore
      .read()
      .assets.filter((a) => !filters.condition || a.condition === filters.condition)
      .filter((a) => !filters.location || a.location === filters.location)
      .filter((a) => !q || `${a.name} ${a.tag} ${a.location}`.toLowerCase().includes(q));
  };
  async createAsset(input: Omit<CreateInput<Asset>, 'tag'>) {
    const n = bump('asset');
    return add<Asset>('assets', { ...input, tag: `AST-${String(n).padStart(3, '0')}` }, 'ast');
  }
  updateAsset = async (id: string, p: Partial<CreateInput<Asset>>) => {
    const u = patch<Asset>('assets', id, p, 'Asset');
    if (p.condition === 'Written off') logAudit('Inventory', 'Asset written off', u.tag + ' · ' + u.name, true);
    return u;
  };

  listShopItems = async () => inventoryStore.read().shopItems;
  async upsertShopItem(input: CreateInput<ShopItem> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<ShopItem>('shopItems', id, rest, 'Shop item') : add<ShopItem>('shopItems', rest, 'sh');
  }
  listSales = async (date?: string) => inventoryStore.read().sales.filter((s) => !date || s.date === date).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  async sell(input: { studentId?: string; customerName: string; lines: { shopItemId: string; qty: number }[]; mode: Sale['mode'] }) {
    const s = inventoryStore.read();
    if (!input.lines.length) throw new ValidationError('Add at least one item');
    const lines = input.lines.map((l) => {
      const it = s.shopItems.find((x) => x.id === l.shopItemId);
      if (!it) throw new NotFoundError('Shop item', l.shopItemId);
      if (it.stock < l.qty) throw new ConflictError(`Only ${it.stock} left of ${it.name}${it.size ? ` (${it.size})` : ''}`);
      return { shopItemId: it.id, name: it.size ? `${it.name} (${it.size})` : it.name, qty: l.qty, price: it.price };
    });
    const shopItems = s.shopItems.map((it) => {
      const l = input.lines.find((x) => x.shopItemId === it.id);
      return l ? { ...it, stock: it.stock - l.qty, updatedAt: nowISO() } : it;
    });
    inventoryStore.write({ ...s, shopItems });
    const n = bump('sale');
    const now = new Date();
    const sale = add<Sale>('sales', { saleNo: `SL-${String(n).padStart(4, '0')}`, date: today(), time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, studentId: input.studentId, customerName: input.customerName, lines, amount: lines.reduce((a, l) => a + l.qty * l.price, 0), mode: input.mode, soldBy: currentActor().name }, 'sale');
    logAudit('Inventory', 'Shop sale', `${sale.saleNo} · ₹${sale.amount} · ${sale.mode}`);
    return sale;
  }

  async stats(): Promise<InventoryStats> {
    const s = inventoryStore.read();
    const t = today();
    const month = t.slice(0, 7);
    const byCat = new Map<string, number>();
    for (const i of s.items) byCat.set(i.category, (byCat.get(i.category) ?? 0) + i.qty * i.unitPrice);
    const byCond = new Map<string, number>();
    for (const a of s.assets) byCond.set(a.condition, (byCond.get(a.condition) ?? 0) + 1);
    const trend = new Map<string, number>();
    for (const po of s.purchaseOrders) if (po.status === 'Goods received' || po.status === 'Sent') trend.set(po.date.slice(0, 7), (trend.get(po.date.slice(0, 7)) ?? 0) + po.total);
    const consumed = new Map<string, number>();
    for (const i of s.issues) {
      const it = s.items.find((x) => x.id === i.itemId);
      consumed.set(it?.name ?? i.itemId, (consumed.get(it?.name ?? i.itemId) ?? 0) + i.qty - i.returnedQty);
    }
    return {
      stockValue: s.items.reduce((a, i) => a + i.qty * i.unitPrice, 0),
      lowStock: s.items.filter((i) => i.qty <= i.minLevel).length,
      openPOs: s.purchaseOrders.filter((p) => ['Draft', 'Pending approval', 'Approved', 'Sent'].includes(p.status)).length,
      spendThisMonth: s.purchaseOrders.filter((p) => p.date.startsWith(month) && p.status !== 'Cancelled').reduce((a, p) => a + p.total, 0),
      budgetMonthly: s.budgetMonthly,
      shopSalesToday: s.sales.filter((x) => x.date === t).reduce((a, x) => a + x.amount, 0),
      shopSalesMonth: s.sales.filter((x) => x.date.startsWith(month)).reduce((a, x) => a + x.amount, 0),
      assetsByCondition: [...byCond.entries()].map(([condition, count]) => ({ condition, count })),
      stockByCategory: [...byCat.entries()].map(([category, value]) => ({ category, value })).sort((a, b) => b.value - a.value),
      purchaseTrend: [...trend.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-6).map(([mo, amount]) => ({ month: mo, amount })),
      mostConsumed: [...consumed.entries()].map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5),
      assetsDueService: s.assets.filter((a) => a.nextServiceOn && a.nextServiceOn <= t.slice(0, 7) + '-31' && a.condition !== 'Written off').length,
      vendorPayables: s.purchaseOrders.filter((p) => p.status === 'Goods received' && p.receivedOn && p.receivedOn >= t.slice(0, 7) + '-01').reduce((a, p) => a + p.total, 0),
    };
  }
}
