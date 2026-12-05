import type { CollectInput, CollectionSummary, DuesFilters, FeesRepository } from '@/features/fees/repository';
import {
  PAYMENT_MODES,
  feesStateSchema,
  type ConcessionType,
  type DayClose,
  type Expense,
  type FeeHead,
  type FeeStructure,
  type FeesState,
  type LedgerEntry,
  type PaymentMode,
  type Receipt,
  type StudentConcession,
  type StudentDues,
} from '@/features/fees/types';
import { newId } from '@/lib/id';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError, ValidationError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { logAudit } from '@/services/local/local-audit-repository';
import { schoolStore } from '@/services/local/local-school-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { nowISO, stamp, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const feesStore = createLocalStore<FeesState>({
  name: 'fees',
  version: 1,
  schema: feesStateSchema,
  seed: () => getSeed().fees,
});

type ArrKey = 'heads' | 'structure' | 'concessionTypes' | 'studentConcessions' | 'ledger' | 'receipts' | 'expenses' | 'dayCloses';

const add = <T extends BaseEntity>(key: ArrKey, input: CreateInput<T>, prefix: string) =>
  addToCollection<FeesState, T>(feesStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: ArrKey, id: string, p: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<FeesState, T>(feesStore, key, id, p, name);

const outstanding = (e: LedgerEntry) => Math.max(0, e.amount - e.concession + e.fine - e.paid);
const todayISO = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

export class LocalFeesRepository implements FeesRepository {
  listHeads = async () => feesStore.read().heads.sort((a, b) => a.order - b.order);
  createHead = async (input: CreateInput<FeeHead>) => add<FeeHead>('heads', input, 'fh');
  updateHead = async (id: string, p: Partial<CreateInput<FeeHead>>) => patch<FeeHead>('heads', id, p, 'Fee head');
  async removeHead(id: string) {
    if (feesStore.read().ledger.some((l) => l.feeHeadId === id)) throw new ConflictError('This fee head already has ledger entries and cannot be removed');
    feesStore.update((s) => ({ ...s, heads: s.heads.filter((h) => h.id !== id), structure: s.structure.filter((f) => f.feeHeadId !== id) }));
  }

  listStructure = async (classId?: string) => feesStore.read().structure.filter((f) => !classId || f.classId === classId);
  async upsertStructure(input: CreateInput<FeeStructure> & { id?: string }) {
    const { id, ...rest } = input;
    const s = feesStore.read();
    const existing = id ? s.structure.find((f) => f.id === id) : s.structure.find((f) => f.classId === rest.classId && f.feeHeadId === rest.feeHeadId);
    if (existing) return patch<FeeStructure>('structure', existing.id, rest, 'Fee structure');
    return add<FeeStructure>('structure', rest, 'fs');
  }
  async removeStructure(id: string) {
    feesStore.update((s) => ({ ...s, structure: s.structure.filter((f) => f.id !== id) }));
  }

  listConcessionTypes = async () => feesStore.read().concessionTypes;
  async upsertConcessionType(input: CreateInput<ConcessionType> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<ConcessionType>('concessionTypes', id, rest, 'Concession type') : add<ConcessionType>('concessionTypes', rest, 'ct');
  }
  listStudentConcessions = async (filters: { studentId?: string; status?: StudentConcession['status'] } = {}) =>
    feesStore.read().studentConcessions.filter((c) => !filters.studentId || c.studentId === filters.studentId).filter((c) => !filters.status || c.status === filters.status);
  async requestConcession(input: { studentId: string; concessionTypeId: string; note?: string }) {
    const type = feesStore.read().concessionTypes.find((t) => t.id === input.concessionTypeId);
    if (!type) throw new NotFoundError('Concession type', input.concessionTypeId);
    const auto = type.approver === 'Auto';
    const c = add<StudentConcession>('studentConcessions', { ...input, status: auto ? 'Approved' : 'Pending', approvedBy: auto ? 'Auto' : undefined }, 'sc');
    if (auto) this.applyConcession(c);
    logAudit('Fees', auto ? 'Concession applied' : 'Concession requested', `${type.name} for ${input.studentId}`);
    return c;
  }
  async decideConcession(id: string, status: 'Approved' | 'Rejected') {
    const c = patch<StudentConcession>('studentConcessions', id, { status, approvedBy: currentActor().name }, 'Concession');
    if (status === 'Approved') this.applyConcession(c);
    return c;
  }
  /** Applies a concession to this student's unpaid ledger entries. */
  private applyConcession(c: StudentConcession) {
    const s = feesStore.read();
    const type = s.concessionTypes.find((t) => t.id === c.concessionTypeId);
    if (!type) return;
    const ledger = s.ledger.map((e) => {
      if (e.studentId !== c.studentId || e.status === 'Paid' || !type.appliesToHeadIds.includes(e.feeHeadId)) return e;
      const concession = type.method === 'Percent' ? Math.round((e.amount * type.value) / 100) : Math.min(e.amount, type.value);
      const status: LedgerEntry['status'] = e.amount - concession <= e.paid ? (concession >= e.amount ? 'Waived' : 'Paid') : e.status;
      return { ...e, concession, status, updatedAt: nowISO() };
    });
    feesStore.write({ ...s, ledger });
  }

  ledgerFor = async (studentId: string) =>
    feesStore
      .read()
      .ledger.filter((l) => l.studentId === studentId)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  async dues(filters: DuesFilters = {}) {
    const today = todayISO();
    const students = studentsStore.read().students.filter((st) => st.status === 'Active');
    const byStudent = new Map<string, LedgerEntry[]>();
    for (const e of feesStore.read().ledger) {
      if (e.status === 'Paid' || e.status === 'Waived' || outstanding(e) <= 0) continue;
      const arr = byStudent.get(e.studentId) ?? [];
      arr.push(e);
      byStudent.set(e.studentId, arr);
    }
    const q = filters.search?.toLowerCase().trim();
    const out: StudentDues[] = [];
    for (const st of students) {
      if (filters.classId && st.classId !== filters.classId) continue;
      if (q && !`${st.name} ${st.admissionNo}`.toLowerCase().includes(q)) continue;
      const entries = (byStudent.get(st.id) ?? []).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      if (!entries.length) continue;
      const oldest = entries[0]!.dueDate;
      const overdueDays = Math.max(0, daysBetween(oldest, today));
      if (filters.minOverdueDays && overdueDays < filters.minOverdueDays) continue;
      out.push({ studentId: st.id, totalDue: entries.reduce((a, e) => a + outstanding(e), 0), oldestDueDate: oldest, overdueDays, entries });
    }
    return out.sort((a, b) => b.overdueDays - a.overdueDays || b.totalDue - a.totalDue);
  }

  async collect(input: CollectInput) {
    const s = feesStore.read();
    const entries = s.ledger.filter((e) => input.ledgerEntryIds.includes(e.id) && e.studentId === input.studentId);
    if (!entries.length) throw new ValidationError('Select at least one fee line to collect');
    const totalOutstanding = entries.reduce((a, e) => a + outstanding(e), 0);
    let remaining = input.amount ?? totalOutstanding;
    if (remaining <= 0) throw new ValidationError('Amount must be greater than zero');
    if (remaining > totalOutstanding) throw new ValidationError('Amount exceeds the outstanding balance');
    if ((input.mode === 'Cheque' || input.mode === 'Bank transfer') && !input.reference?.trim()) throw new ValidationError('A reference number is required for this payment mode');

    const items: Receipt['items'] = [];
    const ledger = s.ledger.map((e) => {
      if (!entries.some((x) => x.id === e.id) || remaining <= 0) return e;
      const pay = Math.min(outstanding(e), remaining);
      remaining -= pay;
      items.push({ ledgerEntryId: e.id, label: e.label, amount: pay });
      const paid = e.paid + pay;
      const status: LedgerEntry['status'] = paid >= e.amount - e.concession + e.fine ? 'Paid' : 'Partial';
      return { ...e, paid, status, updatedAt: nowISO() };
    });
    const no = s.receiptCounter;
    const prefix = schoolStore.read().receiptPrefix;
    const now = new Date();
    const receipt = stamp(
      {
        receiptNo: `${prefix}-${String(no).padStart(5, '0')}`,
        studentId: input.studentId,
        date: todayISO(),
        time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        items,
        amount: items.reduce((a, i) => a + i.amount, 0),
        mode: input.mode,
        reference: input.reference?.trim() || undefined,
        collectedBy: currentActor().name,
        status: 'Paid' as const,
      },
      newId('rc'),
    ) as Receipt;
    feesStore.write({ ...s, ledger, receipts: [...s.receipts, receipt], receiptCounter: no + 1 });
    logAudit('Fees', 'Receipt issued', `${receipt.receiptNo} · ₹${receipt.amount} · ${receipt.mode}`);
    return receipt;
  }

  listReceipts = async (filters: { studentId?: string; date?: string; search?: string; status?: Receipt['status'] } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    const students = studentsStore.read().students;
    return feesStore
      .read()
      .receipts.filter((r) => !filters.studentId || r.studentId === filters.studentId)
      .filter((r) => !filters.date || r.date === filters.date)
      .filter((r) => !filters.status || r.status === filters.status)
      .filter((r) => {
        if (!q) return true;
        const st = students.find((x) => x.id === r.studentId);
        return `${r.receiptNo} ${st?.name ?? ''} ${st?.admissionNo ?? ''} ${r.reference ?? ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  };
  async getReceipt(id: string) {
    const r = feesStore.read().receipts.find((x) => x.id === id);
    if (!r) throw new NotFoundError('Receipt', id);
    return r;
  }
  async cancelReceipt(id: string, reason: string) {
    const r = await this.getReceipt(id);
    if (r.status !== 'Paid') throw new ConflictError('Only paid receipts can be cancelled');
    this.reverse(r);
    const u = patch<Receipt>('receipts', id, { status: 'Cancelled', cancelReason: reason }, 'Receipt');
    logAudit('Fees', 'Receipt cancelled', `${r.receiptNo} · ${reason}`, true);
    return u;
  }
  async requestRefund(id: string, reason: string) {
    const r = await this.getReceipt(id);
    if (r.status !== 'Paid') throw new ConflictError('Only paid receipts can be refunded');
    const u = patch<Receipt>('receipts', id, { status: 'Refund requested', cancelReason: reason }, 'Receipt');
    logAudit('Fees', 'Refund requested', `${r.receiptNo} · ${reason}`);
    return u;
  }
  async refund(id: string) {
    const r = await this.getReceipt(id);
    if (r.status !== 'Refund requested' && r.status !== 'Paid') throw new ConflictError('This receipt cannot be refunded');
    this.reverse(r);
    const u = patch<Receipt>('receipts', id, { status: 'Refunded' }, 'Receipt');
    logAudit('Fees', 'Receipt refunded', `${r.receiptNo} · ₹${r.amount}`, true);
    return u;
  }
  /** Puts the receipt's amounts back onto the ledger lines. */
  private reverse(r: Receipt) {
    const s = feesStore.read();
    const ledger = s.ledger.map((e) => {
      const item = r.items.find((i) => i.ledgerEntryId === e.id);
      if (!item) return e;
      const paid = Math.max(0, e.paid - item.amount);
      const status: LedgerEntry['status'] = paid <= 0 ? 'Due' : paid >= e.amount - e.concession + e.fine ? 'Paid' : 'Partial';
      return { ...e, paid, status, updatedAt: nowISO() };
    });
    feesStore.write({ ...s, ledger });
  }

  async collectionSummary(date: string): Promise<CollectionSummary> {
    const receipts = feesStore.read().receipts.filter((r) => r.date === date && r.status === 'Paid');
    const byMode = Object.fromEntries(PAYMENT_MODES.map((m) => [m, 0])) as Record<PaymentMode, number>;
    for (const r of receipts) byMode[r.mode] += r.amount;
    return { date, total: receipts.reduce((a, r) => a + r.amount, 0), count: receipts.length, byMode };
  }

  async monthlyCollection(months = 9) {
    const agg = new Map<string, number>();
    for (const r of feesStore.read().receipts) if (r.status === 'Paid') agg.set(r.date.slice(0, 7), (agg.get(r.date.slice(0, 7)) ?? 0) + r.amount);
    return [...agg.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-months).map(([month, amount]) => ({ month, amount }));
  }

  async generateMonth(month: string) {
    const s = feesStore.read();
    if (s.ledger.some((l) => l.period === month)) throw new ConflictError(`Ledger entries for ${month} already exist`);
    const students = studentsStore.read().students.filter((st) => st.status === 'Active');
    const monthly = s.heads.filter((h) => h.frequency === 'Monthly' && h.id !== 'fh_transport');
    const label = new Date(month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
    const entries: LedgerEntry[] = [];
    for (const st of students) {
      for (const h of monthly) {
        const fs = s.structure.find((f) => f.classId === st.classId && f.feeHeadId === h.id);
        if (!fs || fs.amount <= 0) continue;
        const conc = s.studentConcessions.filter((c) => c.studentId === st.id && c.status === 'Approved').map((c) => s.concessionTypes.find((t) => t.id === c.concessionTypeId)).find((t) => t?.appliesToHeadIds.includes(h.id));
        const concession = conc ? (conc.method === 'Percent' ? Math.round((fs.amount * conc.value) / 100) : Math.min(fs.amount, conc.value)) : 0;
        entries.push(stamp({ studentId: st.id, feeHeadId: h.id, period: month, label: `${h.name} · ${label}`, amount: fs.amount, concession, fine: 0, paid: 0, dueDate: `${month}-${String(fs.dueDay).padStart(2, '0')}`, status: concession >= fs.amount ? 'Waived' : 'Due' }, newId('led')) as LedgerEntry);
      }
    }
    feesStore.write({ ...s, ledger: [...s.ledger, ...entries] });
    logAudit('Fees', 'Monthly fee generated', `${month} · ${entries.length} entries`);
    return entries.length;
  }

  listExpenses = async () => feesStore.read().expenses.sort((a, b) => b.date.localeCompare(a.date));
  async createExpense(input: Omit<CreateInput<Expense>, 'recordedBy'>) {
    const e = add<Expense>('expenses', { ...input, recordedBy: currentActor().name }, 'exp');
    logAudit('Accounts', 'Expense recorded', `${e.vendor} · ₹${e.amount}`);
    return e;
  }
  updateExpense = async (id: string, p: Partial<CreateInput<Expense>>) => patch<Expense>('expenses', id, p, 'Expense');
  async removeExpense(id: string) {
    feesStore.update((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) }));
  }

  listDayCloses = async () => feesStore.read().dayCloses.sort((a, b) => b.date.localeCompare(a.date));
  async closeDay(input: { date: string; countedCash: number; denominations: Record<string, number>; note?: string }) {
    if (feesStore.read().dayCloses.some((d) => d.date === input.date)) throw new ConflictError('This day is already closed');
    const summary = await this.collectionSummary(input.date);
    const expectedCash = summary.byMode.Cash;
    const d = add<DayClose>('dayCloses', { ...input, expectedCash, difference: input.countedCash - expectedCash, closedBy: currentActor().name }, 'dc');
    logAudit('Fees', 'Day-end closed', `${input.date} · cash ₹${input.countedCash} (expected ₹${expectedCash})`);
    return d;
  }
}
