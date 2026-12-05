import type { LibraryRepository, LoanFilters } from '@/features/library/repository';
import { libraryStateSchema, type Book, type DigitalResource, type LibraryMember, type LibraryRules, type LibraryState, type LibraryStats, type Loan } from '@/features/library/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { logAudit } from '@/services/local/local-audit-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const libraryStore = createLocalStore<LibraryState>({
  name: 'library',
  version: 1,
  schema: libraryStateSchema,
  seed: () => {
    const s = getSeed();
    return s.library;
  },
});

type Key = 'books' | 'members' | 'loans' | 'digital';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<LibraryState, T>(libraryStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<LibraryState, T>(libraryStore, key, id, p, name);

const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const daysLate = (dueOn: string, on: string) => Math.max(0, Math.round((new Date(on).getTime() - new Date(dueOn).getTime()) / 86400000));
const addDays = (iso: string, d: number) => {
  const x = new Date(iso + 'T00:00:00');
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

export class LocalLibraryRepository implements LibraryRepository {
  listBooks = async (filters: { search?: string; category?: Book['category'] } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return libraryStore
      .read()
      .books.filter((b) => !filters.category || b.category === filters.category)
      .filter((b) => !q || [b.title, b.author, b.accNo, b.isbn ?? ''].join(' ').toLowerCase().includes(q))
      .sort((a, b) => a.title.localeCompare(b.title));
  };
  async getBook(id: string) {
    const b = libraryStore.read().books.find((x) => x.id === id);
    if (!b) throw new NotFoundError('Book', id);
    return b;
  }
  async createBook(input: Omit<CreateInput<Book>, 'accNo' | 'available' | 'addedOn'>) {
    const s = libraryStore.read();
    const accNo = `B-${String(s.accCounter).padStart(4, '0')}`;
    libraryStore.write({ ...s, accCounter: s.accCounter + 1 });
    const b = add<Book>('books', { ...input, accNo, available: input.copies, addedOn: today() }, 'bk');
    logAudit('Library', 'Book catalogued', `${b.accNo} · ${b.title}`);
    return b;
  }
  async updateBook(id: string, p: Partial<CreateInput<Book>>) {
    const b = await this.getBook(id);
    const onLoan = b.copies - b.available;
    const copies = p.copies ?? b.copies;
    if (copies < onLoan) throw new ConflictError(`${onLoan} copies are currently issued`);
    return patch<Book>('books', id, { ...p, copies, available: copies - onLoan }, 'Book');
  }
  async removeBook(id: string) {
    if (libraryStore.read().loans.some((l) => l.bookId === id && l.status === 'Issued')) throw new ConflictError('Copies of this book are still issued');
    removeFromCollection(libraryStore, 'books', id);
  }

  listMembers = async (filters: { search?: string; type?: LibraryMember['type']; blockedOnly?: boolean } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    return libraryStore
      .read()
      .members.filter((m) => !filters.type || m.type === filters.type)
      .filter((m) => !filters.blockedOnly || m.blocked)
      .filter((m) => !q || [m.name, m.classLabel ?? '', m.personId].join(' ').toLowerCase().includes(q));
  };
  getMemberByPerson = async (personId: string) => libraryStore.read().members.find((m) => m.personId === personId) ?? null;
  async upsertMember(input: CreateInput<LibraryMember> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<LibraryMember>('members', id, rest, 'Member') : add<LibraryMember>('members', rest, 'lm');
  }
  setBlocked = async (id: string, blocked: boolean, reason?: string) => patch<LibraryMember>('members', id, { blocked, blockedReason: blocked ? reason : undefined }, 'Member');

  listLoans = async (filters: LoanFilters = {}) => {
    const s = libraryStore.read();
    const q = filters.search?.toLowerCase().trim();
    const t = today();
    return s.loans
      .filter((l) => !filters.memberId || l.memberId === filters.memberId)
      .filter((l) => !filters.bookId || l.bookId === filters.bookId)
      .filter((l) => (filters.status === 'Overdue' ? l.status === 'Issued' && l.dueOn < t : !filters.status || l.status === filters.status))
      .filter((l) => {
        if (!q) return true;
        const b = s.books.find((x) => x.id === l.bookId);
        const m = s.members.find((x) => x.id === l.memberId);
        return `${b?.title ?? ''} ${b?.accNo ?? ''} ${m?.name ?? ''} ${m?.classLabel ?? ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.issuedOn.localeCompare(a.issuedOn));
  };

  async issue(bookId: string, memberId: string) {
    const s = libraryStore.read();
    const book = s.books.find((b) => b.id === bookId);
    const member = s.members.find((m) => m.id === memberId);
    if (!book) throw new NotFoundError('Book', bookId);
    if (!member) throw new NotFoundError('Member', memberId);
    if (member.blocked) throw new ConflictError(`${member.name} is blocked: ${member.blockedReason ?? 'see librarian'}`);
    if (book.available <= 0) throw new ConflictError('No copies available');
    const active = s.loans.filter((l) => l.memberId === memberId && l.status === 'Issued');
    if (active.length >= member.maxBooks) throw new ConflictError(`${member.name} already has ${active.length} books (limit ${member.maxBooks})`);
    if (active.some((l) => l.dueOn < today())) throw new ConflictError(`${member.name} has an overdue book`);
    const issuedOn = today();
    const loan = add<Loan>('loans', { bookId, memberId, issuedOn, dueOn: addDays(issuedOn, s.rules.loanDays), renewals: 0, fine: 0, finePaid: false, fineWaived: false, status: 'Issued', issuedBy: currentActor().id }, 'ln');
    patch<Book>('books', bookId, { available: book.available - 1 }, 'Book');
    logAudit('Library', 'Book issued', `${book.title} → ${member.name}`);
    return loan;
  }

  async returnBook(loanId: string) {
    const s = libraryStore.read();
    const loan = s.loans.find((l) => l.id === loanId);
    if (!loan) throw new NotFoundError('Loan', loanId);
    if (loan.status !== 'Issued') throw new ConflictError('This book is not currently issued');
    const returnedOn = today();
    const fine = Math.min(s.rules.maxFine, daysLate(loan.dueOn, returnedOn) * s.rules.finePerDay);
    const book = s.books.find((b) => b.id === loan.bookId);
    if (book) patch<Book>('books', book.id, { available: Math.min(book.copies, book.available + 1) }, 'Book');
    const u = patch<Loan>('loans', loanId, { status: 'Returned', returnedOn, fine }, 'Loan');
    logAudit('Library', 'Book returned', `${book?.title ?? loan.bookId}${fine ? ` · fine ₹${fine}` : ''}`);
    return u;
  }

  async renew(loanId: string) {
    const s = libraryStore.read();
    const loan = s.loans.find((l) => l.id === loanId);
    if (!loan) throw new NotFoundError('Loan', loanId);
    if (loan.status !== 'Issued') throw new ConflictError('Only issued books can be renewed');
    if (loan.renewals >= s.rules.maxRenewals) throw new ConflictError('Renewal limit reached');
    if (loan.dueOn < today()) throw new ConflictError('Overdue books cannot be renewed; return it first');
    return patch<Loan>('loans', loanId, { renewals: loan.renewals + 1, dueOn: addDays(loan.dueOn, s.rules.loanDays) }, 'Loan');
  }

  async markLost(loanId: string) {
    const s = libraryStore.read();
    const loan = s.loans.find((l) => l.id === loanId);
    if (!loan) throw new NotFoundError('Loan', loanId);
    const book = s.books.find((b) => b.id === loan.bookId);
    const charge = s.rules.lostBookCharge === 'Book price' ? book?.price ?? s.rules.lostBookFixed : s.rules.lostBookFixed;
    if (book) patch<Book>('books', book.id, { copies: Math.max(0, book.copies - 1) }, 'Book');
    const u = patch<Loan>('loans', loanId, { status: 'Lost', fine: charge }, 'Loan');
    logAudit('Library', 'Book marked lost', `${book?.title ?? loan.bookId} · charge ₹${charge}`, true);
    return u;
  }

  collectFine = async (loanId: string) => {
    const u = patch<Loan>('loans', loanId, { finePaid: true }, 'Loan');
    logAudit('Library', 'Fine collected', `₹${u.fine}`);
    return u;
  };
  waiveFine = async (loanId: string) => {
    const u = patch<Loan>('loans', loanId, { fineWaived: true, finePaid: true }, 'Loan');
    logAudit('Library', 'Fine waived', `₹${u.fine}`, true);
    return u;
  };

  listDigital = async () => libraryStore.read().digital;
  createDigital = async (input: Omit<CreateInput<DigitalResource>, 'downloads' | 'licencesUsed' | 'uploadedOn'>) => add<DigitalResource>('digital', { ...input, downloads: 0, licencesUsed: 0, uploadedOn: today() }, 'dr');
  removeDigital = async (id: string) => removeFromCollection(libraryStore, 'digital', id);

  rules = async () => libraryStore.read().rules;
  async updateRules(p: Partial<LibraryRules>) {
    return libraryStore.update((s) => ({ ...s, rules: { ...s.rules, ...p } })).rules;
  }

  async stats(): Promise<LibraryStats> {
    const s = libraryStore.read();
    const t = today();
    const month = t.slice(0, 7);
    const issued = s.loans.filter((l) => l.status === 'Issued');
    const byClass = new Map<string, number>();
    const byTitle = new Map<string, number>();
    const byMonth = new Map<string, { issued: number; returned: number }>();
    for (const l of s.loans) {
      const m = s.members.find((x) => x.id === l.memberId);
      if (m?.classLabel) byClass.set(m.classLabel.replace(/[AB]$/, ''), (byClass.get(m.classLabel.replace(/[AB]$/, '')) ?? 0) + 1);
      const b = s.books.find((x) => x.id === l.bookId);
      if (b) byTitle.set(b.title, (byTitle.get(b.title) ?? 0) + 1);
      const im = l.issuedOn.slice(0, 7);
      const agg = byMonth.get(im) ?? { issued: 0, returned: 0 };
      agg.issued++;
      byMonth.set(im, agg);
      if (l.returnedOn) {
        const rm = l.returnedOn.slice(0, 7);
        const agg2 = byMonth.get(rm) ?? { issued: 0, returned: 0 };
        agg2.returned++;
        byMonth.set(rm, agg2);
      }
    }
    const catMix = new Map<string, number>();
    for (const b of s.books) catMix.set(b.category, (catMix.get(b.category) ?? 0) + b.copies);
    return {
      totalTitles: s.books.length,
      totalCopies: s.books.reduce((a, b) => a + b.copies, 0),
      issuedNow: issued.length,
      overdue: issued.filter((l) => l.dueOn < t).length,
      issuedToday: s.loans.filter((l) => l.issuedOn === t).length,
      returnedToday: s.loans.filter((l) => l.returnedOn === t).length,
      finesPending: s.loans.filter((l) => l.fine > 0 && !l.finePaid).reduce((a, l) => a + l.fine, 0) + issued.filter((l) => l.dueOn < t).reduce((a, l) => a + Math.min(s.rules.maxFine, daysLate(l.dueOn, t) * s.rules.finePerDay), 0),
      finesCollectedThisMonth: s.loans.filter((l) => l.finePaid && !l.fineWaived && (l.returnedOn ?? '').startsWith(month)).reduce((a, l) => a + l.fine, 0),
      activeReaders: new Set(s.loans.filter((l) => l.issuedOn >= addDays(t, -30)).map((l) => l.memberId)).size,
      lost: s.loans.filter((l) => l.status === 'Lost').length,
      categoryMix: [...catMix.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
      issuesByClass: [...byClass.entries()].map(([classLabel, count]) => ({ classLabel, count })).sort((a, b) => a.classLabel.localeCompare(b.classLabel, undefined, { numeric: true })),
      monthlyCirculation: [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-6).map(([mo, v]) => ({ month: mo, ...v })),
      topTitles: [...byTitle.entries()].map(([title, count]) => ({ title, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    };
  }
}
