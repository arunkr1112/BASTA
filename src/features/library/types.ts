import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const BOOK_CATEGORIES = ['Fiction', 'Science', 'Mathematics', 'Reference', 'Social Studies', 'Language', 'Biography', 'Comics', 'Textbook'] as const;

export const bookSchema = baseEntitySchema.extend({
  accNo: z.string(),
  title: z.string().min(1),
  author: z.string(),
  category: z.enum(BOOK_CATEGORIES),
  isbn: z.string().optional(),
  publisher: z.string().optional(),
  copies: z.number().min(0),
  available: z.number().min(0),
  shelf: z.string(),
  price: z.number().min(0),
  addedOn: z.string(),
});
export type Book = z.infer<typeof bookSchema>;

export const libraryMemberSchema = baseEntitySchema.extend({
  personId: z.string(),
  type: z.enum(['Student', 'Staff']),
  name: z.string(),
  classLabel: z.string().optional(),
  maxBooks: z.number(),
  blocked: z.boolean(),
  blockedReason: z.string().optional(),
});
export type LibraryMember = z.infer<typeof libraryMemberSchema>;

export const loanSchema = baseEntitySchema.extend({
  bookId: z.string(),
  memberId: z.string(),
  issuedOn: z.string(),
  dueOn: z.string(),
  returnedOn: z.string().optional(),
  renewals: z.number(),
  fine: z.number(),
  finePaid: z.boolean(),
  fineWaived: z.boolean(),
  status: z.enum(['Issued', 'Returned', 'Lost']),
  issuedBy: z.string(),
});
export type Loan = z.infer<typeof loanSchema>;

export const digitalResourceSchema = baseEntitySchema.extend({
  title: z.string(),
  subject: z.string(),
  classRange: z.string(),
  type: z.enum(['PDF', 'E-book', 'Video', 'Audio']),
  downloads: z.number(),
  licences: z.number(),
  licencesUsed: z.number(),
  uploadedOn: z.string(),
});
export type DigitalResource = z.infer<typeof digitalResourceSchema>;

export const libraryRulesSchema = z.object({
  loanDays: z.number(),
  maxRenewals: z.number(),
  maxBooksStudent: z.number(),
  maxBooksStaff: z.number(),
  finePerDay: z.number(),
  maxFine: z.number(),
  lostBookCharge: z.enum(['Book price', 'Fixed']),
  lostBookFixed: z.number(),
});
export type LibraryRules = z.infer<typeof libraryRulesSchema>;

export const libraryStateSchema = z.object({
  books: z.array(bookSchema),
  members: z.array(libraryMemberSchema),
  loans: z.array(loanSchema),
  digital: z.array(digitalResourceSchema),
  rules: libraryRulesSchema,
  accCounter: z.number(),
});
export type LibraryState = z.infer<typeof libraryStateSchema>;

export interface LibraryStats {
  totalTitles: number;
  totalCopies: number;
  issuedNow: number;
  overdue: number;
  issuedToday: number;
  returnedToday: number;
  finesPending: number;
  finesCollectedThisMonth: number;
  activeReaders: number;
  lost: number;
  categoryMix: { category: string; count: number }[];
  issuesByClass: { classLabel: string; count: number }[];
  monthlyCirculation: { month: string; issued: number; returned: number }[];
  topTitles: { title: string; count: number }[];
}
