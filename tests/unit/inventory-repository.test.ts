import { describe, expect, it } from 'vitest';

import { LocalInventoryRepository } from '@/services/local/local-inventory-repository';

describe('LocalInventoryRepository', () => {
  it('runs a purchase order from draft to goods received and updates stock', async () => {
    const repo = new LocalInventoryRepository();
    const item = (await repo.listItems())[0]!;
    const po = await repo.createPurchaseOrder({ vendorId: 'ven_1', lines: [{ itemId: item.id, name: item.name, qty: 5, price: 100 }] });
    expect(po.status).toBe('Draft');
    expect(po.total).toBe(500);
    await expect(repo.receiveGoods(po.id)).rejects.toThrow(/sent/i);
    await repo.sendPurchaseOrder(po.id);
    const received = await repo.receiveGoods(po.id);
    expect(received.status).toBe('Goods received');
    const after = (await repo.listItems()).find((i) => i.id === item.id)!;
    expect(after.qty).toBe(item.qty + 5);
  });

  it('issues stock, blocks over-issue and allows returns', async () => {
    const repo = new LocalInventoryRepository();
    const item = (await repo.listItems()).find((i) => i.qty >= 10)!;
    await expect(repo.issueStock({ itemId: item.id, qty: item.qty + 1, issuedTo: 'X', department: 'Teaching', date: '2026-12-05' })).rejects.toThrow(/in stock/i);
    const issue = await repo.issueStock({ itemId: item.id, qty: 3, issuedTo: 'Priya Singh', department: 'Teaching', date: '2026-12-05' });
    expect((await repo.listItems()).find((i) => i.id === item.id)!.qty).toBe(item.qty - 3);
    await repo.returnStock(issue.id, 2);
    expect((await repo.listItems()).find((i) => i.id === item.id)!.qty).toBe(item.qty - 1);
    await expect(repo.returnStock(issue.id, 5)).rejects.toThrow(/more than issued/i);
  });

  it('sells shop items and reduces stock', async () => {
    const repo = new LocalInventoryRepository();
    const items = await repo.listShopItems();
    const tie = items.find((i) => i.name === 'School tie')!;
    const sale = await repo.sell({ customerName: 'Walk-in', lines: [{ shopItemId: tie.id, qty: 2 }], mode: 'Cash' });
    expect(sale.amount).toBe(tie.price * 2);
    expect((await repo.listShopItems()).find((i) => i.id === tie.id)!.stock).toBe(tie.stock - 2);
    await expect(repo.sell({ customerName: 'X', lines: [{ shopItemId: tie.id, qty: 10_000 }], mode: 'Cash' })).rejects.toThrow(/left/i);
  });
});
