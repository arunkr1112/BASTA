import type {
  ConcessionType,
  DayClose,
  Expense,
  FeeHead,
  FeeStructure,
  LedgerEntry,
  PaymentMode,
  Receipt,
  StudentConcession,
  StudentDues,
} from '@/features/fees/types';
import type { CreateInput } from '@/services/local/crud';

export interface CollectInput {
  studentId: string;
  ledgerEntryIds: string[];
  /** Optional partial amount; defaults to the full outstanding of the selected entries */
  amount?: number;
  mode: PaymentMode;
  reference?: string;
}

export interface CollectionSummary {
  date: string;
  total: number;
  count: number;
  byMode: Record<PaymentMode, number>;
}

export interface DuesFilters {
  classId?: string;
  minOverdueDays?: number;
  search?: string;
}

export interface FeesRepository {
  listHeads(): Promise<FeeHead[]>;
  createHead(input: CreateInput<FeeHead>): Promise<FeeHead>;
  updateHead(id: string, patch: Partial<CreateInput<FeeHead>>): Promise<FeeHead>;
  removeHead(id: string): Promise<void>;

  listStructure(classId?: string): Promise<FeeStructure[]>;
  upsertStructure(input: Omit<CreateInput<FeeStructure>, never> & { id?: string }): Promise<FeeStructure>;
  removeStructure(id: string): Promise<void>;

  listConcessionTypes(): Promise<ConcessionType[]>;
  upsertConcessionType(input: CreateInput<ConcessionType> & { id?: string }): Promise<ConcessionType>;
  listStudentConcessions(filters?: { studentId?: string; status?: StudentConcession['status'] }): Promise<StudentConcession[]>;
  requestConcession(input: { studentId: string; concessionTypeId: string; note?: string }): Promise<StudentConcession>;
  decideConcession(id: string, status: 'Approved' | 'Rejected'): Promise<StudentConcession>;

  ledgerFor(studentId: string): Promise<LedgerEntry[]>;
  dues(filters?: DuesFilters): Promise<StudentDues[]>;
  collect(input: CollectInput): Promise<Receipt>;
  listReceipts(filters?: { studentId?: string; date?: string; search?: string; status?: Receipt['status'] }): Promise<Receipt[]>;
  getReceipt(id: string): Promise<Receipt>;
  cancelReceipt(id: string, reason: string): Promise<Receipt>;
  requestRefund(id: string, reason: string): Promise<Receipt>;
  refund(id: string): Promise<Receipt>;
  collectionSummary(date: string): Promise<CollectionSummary>;
  monthlyCollection(months?: number): Promise<{ month: string; amount: number }[]>;
  /** Generates next month's recurring ledger entries for all active students. */
  generateMonth(month: string): Promise<number>;

  listExpenses(): Promise<Expense[]>;
  createExpense(input: Omit<CreateInput<Expense>, 'recordedBy'>): Promise<Expense>;
  updateExpense(id: string, patch: Partial<CreateInput<Expense>>): Promise<Expense>;
  removeExpense(id: string): Promise<void>;

  listDayCloses(): Promise<DayClose[]>;
  closeDay(input: { date: string; countedCash: number; denominations: Record<string, number>; note?: string }): Promise<DayClose>;
}
