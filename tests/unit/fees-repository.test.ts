import { describe, expect, it } from 'vitest';

import { LocalFeesRepository } from '@/services/local/local-fees-repository';

describe('LocalFeesRepository', () => {
  it('computes dues from unpaid ledger entries', async () => {
    const repo = new LocalFeesRepository();
    const dues = await repo.dues();
    expect(dues.length).toBeGreaterThan(0);
    for (const d of dues) {
      expect(d.totalDue).toBeGreaterThan(0);
      expect(d.entries.every((e) => e.status !== 'Paid')).toBe(true);
    }
    const old = await repo.dues({ minOverdueDays: 60 });
    expect(old.every((d) => d.overdueDays >= 60)).toBe(true);
  });

  it('collects fees, issues a receipt and marks ledger entries paid', async () => {
    const repo = new LocalFeesRepository();
    const [due] = await repo.dues();
    const ids = due!.entries.slice(0, 2).map((e) => e.id);
    const expected = due!.entries.slice(0, 2).reduce((a, e) => a + e.amount - e.concession + e.fine - e.paid, 0);
    const receipt = await repo.collect({ studentId: due!.studentId, ledgerEntryIds: ids, mode: 'UPI', reference: 'UPI123' });
    expect(receipt.receiptNo).toMatch(/^RCT-\d{5}$/);
    expect(receipt.amount).toBe(expected);
    expect(receipt.items).toHaveLength(2);
    const ledger = await repo.ledgerFor(due!.studentId);
    expect(ledger.filter((e) => ids.includes(e.id)).every((e) => e.status === 'Paid')).toBe(true);
  });

  it('supports partial payment and rejects invalid amounts', async () => {
    const repo = new LocalFeesRepository();
    const [due] = await repo.dues();
    const entry = due!.entries[0]!;
    const outstanding = entry.amount - entry.concession + entry.fine - entry.paid;
    const r = await repo.collect({ studentId: due!.studentId, ledgerEntryIds: [entry.id], amount: Math.floor(outstanding / 2), mode: 'Cash' });
    expect(r.amount).toBe(Math.floor(outstanding / 2));
    const after = (await repo.ledgerFor(due!.studentId)).find((e) => e.id === entry.id)!;
    expect(after.status).toBe('Partial');
    await expect(repo.collect({ studentId: due!.studentId, ledgerEntryIds: [entry.id], amount: 10_000_000, mode: 'Cash' })).rejects.toThrow(/exceeds/i);
    await expect(repo.collect({ studentId: due!.studentId, ledgerEntryIds: [entry.id], mode: 'Cheque' })).rejects.toThrow(/reference/i);
  });

  it('cancelling a receipt reverses the ledger', async () => {
    const repo = new LocalFeesRepository();
    const [due] = await repo.dues();
    const entry = due!.entries[0]!;
    const r = await repo.collect({ studentId: due!.studentId, ledgerEntryIds: [entry.id], mode: 'Cash' });
    const cancelled = await repo.cancelReceipt(r.id, 'Test');
    expect(cancelled.status).toBe('Cancelled');
    const after = (await repo.ledgerFor(due!.studentId)).find((e) => e.id === entry.id)!;
    expect(after.status).toBe('Due');
    expect(after.paid).toBe(0);
    await expect(repo.cancelReceipt(r.id, 'again')).rejects.toThrow();
  });

  it('day close compares counted cash with collected cash', async () => {
    const repo = new LocalFeesRepository();
    const summary = await repo.collectionSummary('2026-12-05');
    const close = await repo.closeDay({ date: '2026-12-05', countedCash: summary.byMode.Cash + 100, denominations: { '100': 1 } });
    expect(close.difference).toBe(100);
    await expect(repo.closeDay({ date: '2026-12-05', countedCash: 0, denominations: {} })).rejects.toThrow(/already closed/i);
  });
});
