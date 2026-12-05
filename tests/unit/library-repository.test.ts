import { describe, expect, it } from 'vitest';

import { LocalLibraryRepository } from '@/services/local/local-library-repository';

describe('LocalLibraryRepository', () => {
  it('issues a book, decrements availability and enforces limits', async () => {
    const repo = new LocalLibraryRepository();
    const members = await repo.listMembers({ type: 'Staff' });
    const member = members.find((m) => !m.blocked)!;
    const books = (await repo.listBooks()).filter((b) => b.available > 1);
    const book = books[0]!;
    const loan = await repo.issue(book.id, member.id);
    expect(loan.status).toBe('Issued');
    expect((await repo.getBook(book.id)).available).toBe(book.available - 1);
    await expect(repo.issue(books[1]!.id, (await repo.listMembers({ blockedOnly: true }))[0]!.id)).rejects.toThrow(/blocked/i);
  });

  it('returns a book and computes a fine when overdue', async () => {
    const repo = new LocalLibraryRepository();
    const overdue = await repo.listLoans({ status: 'Overdue' });
    expect(overdue.length).toBeGreaterThan(0);
    const l = overdue[0]!;
    const returned = await repo.returnBook(l.id);
    expect(returned.status).toBe('Returned');
    expect(returned.fine).toBeGreaterThan(0);
    await expect(repo.returnBook(l.id)).rejects.toThrow();
    const after = await repo.collectFine(l.id);
    expect(after.finePaid).toBe(true);
  });

  it('renew extends the due date and respects the limit', async () => {
    const repo = new LocalLibraryRepository();
    const loans = await repo.listLoans({ status: 'Issued' });
    const fresh = loans.find((l) => l.dueOn >= '2026-12-05' && l.renewals === 0)!;
    const renewed = await repo.renew(fresh.id);
    expect(renewed.dueOn > fresh.dueOn).toBe(true);
    await expect(repo.renew(fresh.id)).rejects.toThrow(/limit/i);
  });

  it('produces stats', async () => {
    const stats = await new LocalLibraryRepository().stats();
    expect(stats.totalTitles).toBe(30);
    expect(stats.issuedNow).toBeGreaterThan(40);
    expect(stats.categoryMix.length).toBeGreaterThan(3);
  });
});
