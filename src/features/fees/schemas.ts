import { z } from 'zod';

import { EXPENSE_CATEGORIES, FEE_FREQUENCIES, PAYMENT_MODES } from '@/features/fees/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const money = z.number().min(0, 'Enter a valid amount');

export const feeHeadFormSchema = z.object({
  name: z.string().min(2, 'Enter the fee head name'),
  frequency: z.enum(FEE_FREQUENCIES),
  taxable: z.boolean(),
  refundable: z.boolean(),
  order: z.number().min(1, 'Order starts at 1'),
});
export type FeeHeadFormValues = z.infer<typeof feeHeadFormSchema>;
export const emptyFeeHeadForm: FeeHeadFormValues = { name: '', frequency: 'Monthly', taxable: false, refundable: false, order: 1 };

export const concessionTypeFormSchema = z.object({
  name: z.string().min(2, 'Enter the concession name'),
  method: z.enum(['Percent', 'Fixed']),
  value: z.number().min(0, 'Enter a value'),
  appliesToHeadIds: z.array(z.string()).min(1, 'Pick at least one fee head'),
  approver: z.enum(['Auto', 'Principal', 'Admin']),
  renewable: z.boolean(),
}).refine((v) => v.method !== 'Percent' || v.value <= 100, { path: ['value'], message: 'Percent cannot exceed 100' });
export type ConcessionTypeFormValues = z.infer<typeof concessionTypeFormSchema>;
export const emptyConcessionTypeForm: ConcessionTypeFormValues = { name: '', method: 'Percent', value: 10, appliesToHeadIds: [], approver: 'Principal', renewable: false };

export const requestConcessionFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  concessionTypeId: z.string().min(1, 'Select a concession type'),
  note: z.string().optional(),
});
export type RequestConcessionFormValues = z.infer<typeof requestConcessionFormSchema>;
export const emptyRequestConcessionForm: RequestConcessionFormValues = { studentId: '', concessionTypeId: '', note: '' };

export const expenseFormSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  vendor: z.string().min(2, 'Enter the vendor or payee'),
  category: z.enum(EXPENSE_CATEGORIES),
  description: z.string().min(2, 'Describe the expense'),
  amount: money.positive('Amount must be greater than zero'),
  mode: z.enum(PAYMENT_MODES),
  status: z.enum(['Pending', 'Paid']),
  billNo: z.string().optional(),
});
export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
export const emptyExpenseForm: ExpenseFormValues = {
  date: DEMO_TODAY_ISO,
  vendor: '',
  category: 'Stationery',
  description: '',
  amount: 0,
  mode: 'Cash',
  status: 'Paid',
  billNo: '',
};

export const collectFormSchema = z
  .object({
    amount: money.positive('Amount must be greater than zero'),
    mode: z.enum(PAYMENT_MODES),
    reference: z.string().optional(),
  })
  .refine((v) => !(v.mode === 'Cheque' || v.mode === 'Bank transfer') || !!v.reference?.trim(), {
    path: ['reference'],
    message: 'Reference number is required for this payment mode',
  });
export type CollectFormValues = z.infer<typeof collectFormSchema>;
