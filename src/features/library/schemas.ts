import { z } from 'zod';

import { BOOK_CATEGORIES, type LibraryRules } from '@/features/library/types';

const wholeNumber = (message: string) => z.number({ error: message }).int('Whole numbers only');

export const bookFormSchema = z.object({
  title: z.string().trim().min(2, 'Enter the book title'),
  author: z.string().trim().min(2, 'Enter the author'),
  category: z.enum(BOOK_CATEGORIES),
  isbn: z
    .string()
    .trim()
    .regex(/^[\d-]{10,17}$/, 'ISBN is 10 or 13 digits (hyphens allowed)')
    .optional()
    .or(z.literal('')),
  publisher: z.string().trim().optional(),
  copies: wholeNumber('Enter the number of copies').min(1, 'At least 1 copy'),
  shelf: z.string().trim().min(1, 'Enter the shelf code'),
  price: z.number({ error: 'Enter the price' }).min(0, 'Cannot be negative'),
});
export type BookFormValues = z.infer<typeof bookFormSchema>;

export const emptyBookForm: BookFormValues = {
  title: '',
  author: '',
  category: 'Fiction',
  isbn: '',
  publisher: '',
  copies: 1,
  shelf: '',
  price: 0,
};

export const DIGITAL_TYPES = ['PDF', 'E-book', 'Video', 'Audio'] as const;

export const digitalResourceFormSchema = z.object({
  title: z.string().trim().min(2, 'Enter the resource title'),
  subject: z.string().trim().min(2, 'Enter the subject'),
  classRange: z.string().trim().min(1, 'Enter the class range, e.g. Class 6–8'),
  type: z.enum(DIGITAL_TYPES),
  licences: wholeNumber('Enter the licence count').min(1, 'At least 1 licence'),
});
export type DigitalResourceFormValues = z.infer<typeof digitalResourceFormSchema>;

export const emptyDigitalResourceForm: DigitalResourceFormValues = {
  title: '',
  subject: '',
  classRange: 'All',
  type: 'PDF',
  licences: 999,
};

export const libraryRulesFormSchema = z.object({
  loanDays: wholeNumber('Enter loan days').min(1, 'At least 1 day').max(90, 'At most 90 days'),
  maxRenewals: wholeNumber('Enter renewals').min(0, 'Cannot be negative').max(10, 'At most 10'),
  maxBooksStudent: wholeNumber('Enter a limit').min(1, 'At least 1').max(20, 'At most 20'),
  maxBooksStaff: wholeNumber('Enter a limit').min(1, 'At least 1').max(50, 'At most 50'),
  finePerDay: z.number({ error: 'Enter a fine' }).min(0, 'Cannot be negative'),
  maxFine: z.number({ error: 'Enter a cap' }).min(0, 'Cannot be negative'),
  lostBookCharge: z.enum(['Book price', 'Fixed']),
  lostBookFixed: z.number({ error: 'Enter a charge' }).min(0, 'Cannot be negative'),
});
export type LibraryRulesFormValues = z.infer<typeof libraryRulesFormSchema>;

export const rulesToForm = (r: LibraryRules): LibraryRulesFormValues => ({
  loanDays: r.loanDays,
  maxRenewals: r.maxRenewals,
  maxBooksStudent: r.maxBooksStudent,
  maxBooksStaff: r.maxBooksStaff,
  finePerDay: r.finePerDay,
  maxFine: r.maxFine,
  lostBookCharge: r.lostBookCharge,
  lostBookFixed: r.lostBookFixed,
});

export const memberFormSchema = z.object({
  personId: z.string().min(1, 'Select a person'),
  maxBooks: wholeNumber('Enter a limit').min(1, 'At least 1').max(50, 'At most 50'),
});
export type MemberFormValues = z.infer<typeof memberFormSchema>;
