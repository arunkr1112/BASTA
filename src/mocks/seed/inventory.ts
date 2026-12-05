import type { Asset, InventoryState, Item, PurchaseOrder, Sale, ShopItem, StockIssue, Vendor } from '@/features/inventory/types';
import type { Student } from '@/features/students/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

export function seedInventory(students: Student[]): InventoryState {
  const rng = createSeedRng(67);
  const itemRows: [string, Item['category'], Item['store'], string, number, number, number][] = [
    ['A4 Paper (ream)', 'Stationery', 'Main store', 'ream', 45, 20, 280],
    ['Chalk boxes', 'Stationery', 'Main store', 'box', 12, 15, 60],
    ['Whiteboard markers', 'Stationery', 'Main store', 'pc', 8, 10, 35],
    ['Register books', 'Stationery', 'Main store', 'pc', 60, 20, 45],
    ['Dustbin liners', 'Cleaning', 'Main store', 'roll', 30, 20, 120],
    ['Floor cleaner (5L)', 'Cleaning', 'Main store', 'can', 6, 5, 420],
    ['Hand wash refill', 'Cleaning', 'Main store', 'pc', 4, 8, 90],
    ['Test tubes (pack of 50)', 'Lab', 'Lab store', 'pack', 5, 3, 650],
    ['Litmus paper', 'Lab', 'Lab store', 'pack', 2, 4, 120],
    ['Lab coats', 'Lab', 'Lab store', 'pc', 18, 10, 350],
    ['Footballs', 'Sports', 'Sports room', 'pc', 9, 6, 800],
    ['Cricket bats', 'Sports', 'Sports room', 'pc', 7, 4, 1500],
    ['Badminton shuttles (tube)', 'Sports', 'Sports room', 'tube', 3, 5, 450],
    ['Printer toner', 'IT', 'Main store', 'pc', 2, 2, 3200],
    ['HDMI cables', 'IT', 'Main store', 'pc', 5, 3, 250],
    ['Uniform shirt (S)', 'Uniform', 'Uniform shop', 'pc', 25, 10, 320],
    ['Uniform shirt (M)', 'Uniform', 'Uniform shop', 'pc', 18, 10, 340],
    ['Uniform shirt (L)', 'Uniform', 'Uniform shop', 'pc', 9, 10, 360],
    ['School ties', 'Uniform', 'Uniform shop', 'pc', 120, 30, 90],
    ['School belts', 'Uniform', 'Uniform shop', 'pc', 95, 30, 60],
  ];
  const items: Item[] = itemRows.map(([name, category, store, unit, qty, minLevel, unitPrice], i) => ({ id: `itm_${i + 1}`, code: `ITM-${String(i + 1).padStart(3, '0')}`, name, category, store, unit, qty, minLevel, unitPrice, ...ts() }));

  const vendors: Vendor[] = [
    { id: 'ven_1', name: 'Sharma Stationers', contact: '9876501234', category: 'Stationery', gstin: '09AAACS1234A1Z5', paymentTermsDays: 30, email: 'orders@sharmastationers.in', ...ts() },
    { id: 'ven_2', name: 'City Uniforms', contact: '9876505678', category: 'Uniform', gstin: '09AABCC5678B1Z3', paymentTermsDays: 15, ...ts() },
    { id: 'ven_3', name: 'Lab Supplies Co.', contact: '9876509012', category: 'Lab', paymentTermsDays: 30, ...ts() },
    { id: 'ven_4', name: 'Sportz Hub', contact: '9876503456', category: 'Sports', paymentTermsDays: 15, ...ts() },
    { id: 'ven_5', name: 'Clean & Clear Supplies', contact: '9876507890', category: 'Cleaning', paymentTermsDays: 30, ...ts() },
    { id: 'ven_6', name: 'TechZone IT', contact: '9876502345', category: 'IT', gstin: '09AADCT2345C1Z9', paymentTermsDays: 45, ...ts() },
  ];

  const po = (n: number, vendorId: string, lines: [string, number, number][], back: number, status: PurchaseOrder['status'], extra: Partial<PurchaseOrder> = {}): PurchaseOrder => {
    const ls = lines.map(([itemId, qty, price]) => ({ itemId, name: items.find((i) => i.id === itemId)?.name ?? itemId, qty, price }));
    return { id: `po_${n}`, poNo: `PO-${String(n).padStart(4, '0')}`, vendorId, lines: ls, total: ls.reduce((a, l) => a + l.qty * l.price, 0), date: addDays(DEMO_TODAY_ISO, -back), status, ...extra, ...ts() };
  };
  const purchaseOrders: PurchaseOrder[] = [
    po(1, 'ven_1', [['itm_2', 20, 60], ['itm_3', 30, 35], ['itm_1', 10, 280]], 7, 'Sent'),
    po(2, 'ven_2', [['itm_17', 20, 340], ['itm_18', 15, 360]], 10, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -6) }),
    po(3, 'ven_3', [['itm_8', 10, 650], ['itm_9', 10, 120], ['itm_10', 12, 350]], 4, 'Pending approval', { approvalId: 'apr_9' }),
    po(4, 'ven_5', [['itm_7', 20, 90], ['itm_6', 6, 420]], 25, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -20) }),
    po(5, 'ven_4', [['itm_13', 10, 450]], 40, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -35) }),
    po(6, 'ven_6', [['itm_14', 4, 3200]], 55, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -50) }),
    po(7, 'ven_1', [['itm_4', 50, 45]], 70, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -66) }),
    po(8, 'ven_2', [['itm_19', 100, 90], ['itm_20', 100, 60]], 95, 'Goods received', { receivedOn: addDays(DEMO_TODAY_ISO, -90) }),
    po(9, 'ven_4', [['itm_11', 6, 800]], 2, 'Draft'),
  ];

  const issues: StockIssue[] = [
    { id: 'si_1', itemId: 'itm_3', qty: 12, issuedTo: 'Priya Singh', department: 'Teaching', date: addDays(DEMO_TODAY_ISO, -4), returnedQty: 0, issuedBy: 'stf_025', ...ts() },
    { id: 'si_2', itemId: 'itm_1', qty: 5, issuedTo: 'Front Office', department: 'Administration', date: addDays(DEMO_TODAY_ISO, -7), returnedQty: 0, issuedBy: 'stf_025', ...ts() },
    { id: 'si_3', itemId: 'itm_4', qty: 10, issuedTo: 'All teachers', department: 'Teaching', date: addDays(DEMO_TODAY_ISO, -10), returnedQty: 0, issuedBy: 'stf_025', ...ts() },
    { id: 'si_4', itemId: 'itm_2', qty: 6, issuedTo: 'Rahul Verma', department: 'Teaching', date: addDays(DEMO_TODAY_ISO, -4), returnedQty: 3, issuedBy: 'stf_025', ...ts() },
    { id: 'si_5', itemId: 'itm_11', qty: 3, issuedTo: 'Deepak Chauhan', department: 'Sports', date: addDays(DEMO_TODAY_ISO, -15), returnedQty: 3, issuedBy: 'stf_025', ...ts() },
    { id: 'si_6', itemId: 'itm_5', qty: 10, issuedTo: 'Housekeeping', department: 'Support', date: addDays(DEMO_TODAY_ISO, -2), returnedQty: 0, issuedBy: 'stf_025', ...ts() },
  ];

  const assetRows: [string, Asset['category'], string, string, number, Asset['condition'], string | undefined][] = [
    ['Smart board', 'Electronics', 'Room 4A', '2024-03-15', 85000, 'Good', '2027-03-15'],
    ['Smart board', 'Electronics', 'Room 4B', '2024-03-15', 85000, 'Good', '2027-03-15'],
    ['Desktop computer (lab)', 'Electronics', 'Computer Lab', '2023-01-10', 42000, 'Good', '2027-01-10'],
    ['Projector', 'Electronics', 'Seminar Hall', '2022-06-20', 55000, 'Fair', '2026-12-20'],
    ['Water purifier', 'Electronics', 'Staff room', '2023-08-01', 18000, 'Good', '2027-08-01'],
    ['Playground slide', 'Sports', 'Ground', '2021-04-10', 65000, 'Needs repair', '2026-11-30'],
    ['Lab microscope (set of 10)', 'Lab equipment', 'Science Lab', '2024-02-01', 90000, 'Good', '2027-02-01'],
    ['Student desks (set of 40)', 'Furniture', 'Room 9A', '2020-04-01', 120000, 'Fair', undefined],
    ['Teacher chairs (set of 20)', 'Furniture', 'Staff room', '2019-04-01', 40000, 'Fair', undefined],
    ['Library shelves', 'Furniture', 'Library', '2018-06-01', 75000, 'Good', undefined],
    ['Generator 25 kVA', 'Electronics', 'Utility block', '2019-09-10', 350000, 'Good', '2026-12-15'],
    ['Fire extinguishers (12)', 'Other', 'All blocks', '2025-01-15', 24000, 'Good', '2027-01-15'],
    ['Old printer (HP 1020)', 'Electronics', 'Store', '2015-03-01', 12000, 'Written off', undefined],
  ];
  const assets: Asset[] = assetRows.map(([name, category, location, purchasedOn, cost, condition, nextServiceOn], i) => ({ id: `ast_${i + 1}`, tag: `AST-${String(i + 1).padStart(3, '0')}`, name, category, location, purchasedOn, cost, condition, nextServiceOn, ...ts() }));

  const shopItems: ShopItem[] = [
    { id: 'sh_1', name: 'School shirt', category: 'Uniform', size: 'S', price: 450, stock: 25, ...ts() },
    { id: 'sh_2', name: 'School shirt', category: 'Uniform', size: 'M', price: 480, stock: 18, ...ts() },
    { id: 'sh_3', name: 'School shirt', category: 'Uniform', size: 'L', price: 520, stock: 9, ...ts() },
    { id: 'sh_4', name: 'School trousers', category: 'Uniform', size: 'M', price: 500, stock: 30, ...ts() },
    { id: 'sh_5', name: 'School tie', category: 'Uniform', price: 150, stock: 120, ...ts() },
    { id: 'sh_6', name: 'School belt', category: 'Uniform', price: 100, stock: 95, ...ts() },
    { id: 'sh_7', name: 'NCERT Mathematics Class 6', category: 'Books', price: 180, stock: 40, ...ts() },
    { id: 'sh_8', name: 'NCERT Science Class 6', category: 'Books', price: 200, stock: 35, ...ts() },
    { id: 'sh_9', name: 'Notebook set (6)', category: 'Stationery', price: 120, stock: 200, ...ts() },
    { id: 'sh_10', name: 'Geometry box', category: 'Stationery', price: 90, stock: 60, ...ts() },
  ];

  const sales: Sale[] = [];
  let sn = 1;
  for (let back = 25; back >= 0; back--) {
    const date = addDays(DEMO_TODAY_ISO, -back);
    if (new Date(date + 'T00:00:00').getDay() === 0) continue;
    const count = back === 0 ? 3 : rng.int(0, 3);
    for (let i = 0; i < count; i++) {
      const st = rng.pick(students);
      const picks = rng.shuffle(shopItems).slice(0, rng.int(1, 2));
      const lines = picks.map((p) => ({ shopItemId: p.id, name: p.size ? `${p.name} (${p.size})` : p.name, qty: 1, price: p.price }));
      sales.push({ id: `sale_${sn}`, saleNo: `SL-${String(sn).padStart(4, '0')}`, date, time: `${rng.int(9, 13)}:${String(rng.int(0, 59)).padStart(2, '0')}`, studentId: st.id, customerName: st.name, lines, amount: lines.reduce((a, l) => a + l.qty * l.price, 0), mode: rng.pick(['Cash', 'UPI', 'Fee ledger'] as const), soldBy: 'Kavita Joshi', ...ts() });
      sn++;
    }
  }

  return { items, vendors, purchaseOrders, issues, assets, shopItems, sales, budgetMonthly: 60000, counters: { po: purchaseOrders.length + 1, sale: sn, item: items.length + 1, asset: assets.length + 1 } };
}
