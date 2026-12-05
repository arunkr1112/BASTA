import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const integrationSchema = baseEntitySchema.extend({
  key: z.string(),
  name: z.string(),
  category: z.enum(['Payments', 'Messaging', 'Devices', 'Transport', 'Accounting', 'Meetings', 'Government']),
  provider: z.string(),
  status: z.enum(['Connected', 'Not connected', 'Pending', 'Error']),
  lastSyncAt: z.string().optional(),
  description: z.string(),
  /** Masked, display-only configuration values. Never store secrets. */
  config: z.record(z.string(), z.string()),
});
export type Integration = z.infer<typeof integrationSchema>;

export const billingSchema = z.object({
  plan: z.string(),
  pricePerStudentPerYear: z.number(),
  studentsLimit: z.number(),
  staffLimit: z.number(),
  branchesLimit: z.number(),
  storageGb: z.number(),
  storageUsedGb: z.number(),
  renewalDate: z.string(),
  smsCreditsIncluded: z.number(),
  addons: z.array(z.object({ name: z.string(), price: z.number(), active: z.boolean() })),
});
export type Billing = z.infer<typeof billingSchema>;

export const invoiceSchema = baseEntitySchema.extend({
  no: z.string(),
  date: z.string(),
  period: z.string(),
  amount: z.number(),
  status: z.enum(['Paid', 'Due', 'Overdue']),
  paidOn: z.string().optional(),
});
export type Invoice = z.infer<typeof invoiceSchema>;

export const backupSchema = baseEntitySchema.extend({
  at: z.string(),
  type: z.enum(['Manual', 'Scheduled']),
  sizeMb: z.number(),
  status: z.enum(['Successful', 'Failed', 'Running']),
  note: z.string().optional(),
});
export type Backup = z.infer<typeof backupSchema>;

export const supportTicketSchema = baseEntitySchema.extend({
  no: z.string(),
  subject: z.string().min(1),
  description: z.string().optional(),
  category: z.enum(['Bug', 'How-to', 'Feature request', 'Billing', 'Data', 'Other']),
  priority: z.enum(['Low', 'Normal', 'High', 'Urgent']),
  status: z.enum(['Open', 'In progress', 'Waiting on you', 'Resolved']),
  updates: z.array(z.object({ at: z.string(), by: z.string(), text: z.string() })),
});
export type SupportTicket = z.infer<typeof supportTicketSchema>;

export const dataRequestSchema = baseEntitySchema.extend({
  type: z.enum(['Export', 'Deletion', 'Correction', 'Access']),
  requestedBy: z.string(),
  subject: z.string(),
  studentId: z.string().optional(),
  date: z.string(),
  status: z.enum(['Open', 'Done', 'Rejected']),
  resolvedOn: z.string().optional(),
  note: z.string().optional(),
});
export type DataRequest = z.infer<typeof dataRequestSchema>;

export const retentionRuleSchema = z.object({
  entity: z.string(),
  years: z.number(),
  note: z.string(),
});
export type RetentionRule = z.infer<typeof retentionRuleSchema>;

export const importJobSchema = baseEntitySchema.extend({
  entity: z.enum(['Students', 'Parents', 'Staff', 'Fee dues', 'Marks', 'Books']),
  fileName: z.string(),
  rows: z.number(),
  valid: z.number(),
  invalid: z.number(),
  errors: z.array(z.string()),
  status: z.enum(['Validated', 'Committed', 'Rolled back', 'Failed']),
  date: z.string(),
  by: z.string(),
});
export type ImportJob = z.infer<typeof importJobSchema>;

export const settingsStateSchema = z.object({
  integrations: z.array(integrationSchema),
  billing: billingSchema,
  invoices: z.array(invoiceSchema),
  backups: z.array(backupSchema),
  tickets: z.array(supportTicketSchema),
  dataRequests: z.array(dataRequestSchema),
  retention: z.array(retentionRuleSchema),
  imports: z.array(importJobSchema),
  privacy: z.object({ consentRequired: z.boolean(), minorsDataAccess: z.enum(['Admin only', 'Admin and class teacher', 'All staff']), analyticsEnabled: z.boolean() }),
  counters: z.object({ ticket: z.number() }),
});
export type SettingsState = z.infer<typeof settingsStateSchema>;

export interface RolloverPreview {
  fromYear: string;
  toYear: string;
  classes: { classId: string; className: string; students: number; promoteTo: string | null }[];
  graduating: number;
  openDues: number;
  openDuesAmount: number;
  unpublishedExams: number;
  ready: boolean;
  blockers: string[];
}

export interface UsageStats {
  students: number;
  staff: number;
  branches: number;
  smsUsed: number;
}
