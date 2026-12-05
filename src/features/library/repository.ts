import type { Book, DigitalResource, LibraryMember, LibraryRules, LibraryStats, Loan } from '@/features/library/types';
import type { CreateInput } from '@/services/local/crud';

export interface LoanFilters {
  memberId?: string;
  bookId?: string;
  status?: Loan['status'] | 'Overdue';
  search?: string;
}

export interface LibraryRepository {
  listBooks(filters?: { search?: string; category?: Book['category'] }): Promise<Book[]>;
  getBook(id: string): Promise<Book>;
  createBook(input: Omit<CreateInput<Book>, 'accNo' | 'available' | 'addedOn'>): Promise<Book>;
  updateBook(id: string, patch: Partial<CreateInput<Book>>): Promise<Book>;
  removeBook(id: string): Promise<void>;

  listMembers(filters?: { search?: string; type?: LibraryMember['type']; blockedOnly?: boolean }): Promise<LibraryMember[]>;
  getMemberByPerson(personId: string): Promise<LibraryMember | null>;
  upsertMember(input: CreateInput<LibraryMember> & { id?: string }): Promise<LibraryMember>;
  setBlocked(id: string, blocked: boolean, reason?: string): Promise<LibraryMember>;

  listLoans(filters?: LoanFilters): Promise<Loan[]>;
  issue(bookId: string, memberId: string): Promise<Loan>;
  returnBook(loanId: string): Promise<Loan>;
  renew(loanId: string): Promise<Loan>;
  markLost(loanId: string): Promise<Loan>;
  collectFine(loanId: string): Promise<Loan>;
  waiveFine(loanId: string): Promise<Loan>;

  listDigital(): Promise<DigitalResource[]>;
  createDigital(input: Omit<CreateInput<DigitalResource>, 'downloads' | 'licencesUsed' | 'uploadedOn'>): Promise<DigitalResource>;
  removeDigital(id: string): Promise<void>;

  rules(): Promise<LibraryRules>;
  updateRules(patch: Partial<LibraryRules>): Promise<LibraryRules>;
  stats(): Promise<LibraryStats>;
}
