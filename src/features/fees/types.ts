import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const FEE_FREQUENCIES = ['Monthly', 'Quarterly', 'Half-yearly', 'Annual', 'One-time'] as const;
export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Cheque', 'Online', 'Bank transfer'] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const feeHeadSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  frequency: z.enum(FEE_FREQUENCIES),
  taxable: z.boolean(),
  refundable: z.boolean(),
  order: z.number(),
});
export type FeeHead = z.infer<typeof feeHeadSchema>;

export const feeStructureSchema = baseEntitySchema.extend({
  classId: z.string(),
  feeHeadId: z.string(),
  amount: z.number().min(0),
  dueDay: z.number().min(1).max(28),
});
export type FeeStructure = z.infer<typeof feeStructureSchema>;

export const lateFineRuleSchema = z.object({
  graceDays: z.number(),
  type: z.enum(['Flat per day', 'Flat per month', 'Percent']),
  value: z.number(),
  maxFine: z.number(),
});

export const concessionTypeSchema = baseEntitySchema.extend({
  name: z.string(),
  method: z.enum(['Percent', 'Fixed']),
  value: z.number(),
  appliesToHeadIds: z.array(z.string()),
  approver: z.enum(['Auto', 'Principal', 'Admin']),
  renewable: z.boolean(),
});
export type ConcessionType = z.infer<typeof concessionTypeSchema>;

export const studentConcessionSchema = baseEntitySchema.extend({
  studentId: z.string(),
  concessionTypeId: z.string(),
  status: z.enum(['Pending', 'Approved', 'Rejected', 'Expired']),
  approvedBy: z.string().optional(),
  approvalId: z.string().optional(),
  note: z.string().optional(),
});
export type StudentConcession = z.infer<typeof studentConcessionSchema>;

/** One billable line for a student, per fee head per period (e.g. tuition for 2026-11). */
export const ledgerEntrySchema = baseEntitySchema.extend({
  studentId: z.string(),
  feeHeadId: z.string(),
  /** yyyy-MM for monthly/quarterly; yyyy for annual/one-time */
  period: z.string(),
  label: z.string(),
  amount: z.number(),
  concession: z.number(),
  fine: z.number(),
  paid: z.number(),
  dueDate: z.string(),
  status: z.enum(['Due', 'Partial', 'Paid', 'Waived']),
});
export type LedgerEntry = z.infer<typeof ledgerEntrySchema>;

export const receiptItemSchema = z.object({
  ledgerEntryId: z.string(),
  label: z.string(),
  amount: z.number(),
});

export const receiptSchema = baseEntitySchema.extend({
  receiptNo: z.string(),
  studentId: z.string(),
  date: z.string(),
  time: z.string(),
  items: z.array(receiptItemSchema),
  amount: z.number(),
  mode: z.enum(PAYMENT_MODES),
  reference: z.string().optional(),
  collectedBy: z.string(),
  status: z.enum(['Paid', 'Cancelled', 'Refunded', 'Refund requested']),
  cancelReason: z.string().optional(),
  refundApprovalId: z.string().optional(),
});
export type Receipt = z.infer<typeof receiptSchema>;

export const EXPENSE_CATEGORIES = ['Stationery', 'Uniform', 'Utility', 'Maintenance', 'Salary', 'Transport', 'Lab', 'Events', 'Other'] as const;

export const expenseSchema = baseEntitySchema.extend({
  date: z.string(),
  vendor: z.string(),
  category: z.enum(EXPENSE_CATEGORIES),
  description: z.string(),
  amount: z.number().min(0),
  mode: z.enum(PAYMENT_MODES),
  status: z.enum(['Pending', 'Paid']),
  billNo: z.string().optional(),
  recordedBy: z.string(),
});
export type Expense = z.infer<typeof expenseSchema>;

export const dayCloseSchema = baseEntitySchema.extend({
  date: z.string(),
  expectedCash: z.number(),
  countedCash: z.number(),
  difference: z.number(),
  denominations: z.record(z.string(), z.number()),
  closedBy: z.string(),
  note: z.string().optional(),
});
export type DayClose = z.infer<typeof dayCloseSchema>;

export const feesStateSchema = z.object({
  heads: z.array(feeHeadSchema),
  structure: z.array(feeStructureSchema),
  lateFine: lateFineRuleSchema,
  concessionTypes: z.array(concessionTypeSchema),
  studentConcessions: z.array(studentConcessionSchema),
  ledger: z.array(ledgerEntrySchema),
  receipts: z.array(receiptSchema),
  expenses: z.array(expenseSchema),
  dayCloses: z.array(dayCloseSchema),
  receiptCounter: z.number(),
});
export type FeesState = z.infer<typeof feesStateSchema>;

export interface StudentDues {
  studentId: string;
  totalDue: number;
  oldestDueDate: string | null;
  overdueDays: number;
  entries: LedgerEntry[];
}
