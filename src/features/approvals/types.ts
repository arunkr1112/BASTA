import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const APPROVAL_TYPES = [
  'Leave',
  'Concession',
  'Certificate',
  'Admission',
  'Refund',
  'Purchase',
  'Fine waiver',
  'Notice',
] as const;
export type ApprovalType = (typeof APPROVAL_TYPES)[number];

export const approvalSchema = baseEntitySchema.extend({
  type: z.enum(APPROVAL_TYPES),
  title: z.string(),
  detail: z.string(),
  requestedBy: z.string(),
  requestedOn: z.string(),
  /** Module that owns the underlying record and the record id */
  ref: z.object({ module: z.string(), id: z.string() }).optional(),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
  decidedBy: z.string().optional(),
  decidedOn: z.string().optional(),
  note: z.string().optional(),
  priority: z.enum(['Normal', 'High']),
});
export type Approval = z.infer<typeof approvalSchema>;

export const approvalsStateSchema = z.object({ approvals: z.array(approvalSchema) });
export type ApprovalsState = z.infer<typeof approvalsStateSchema>;
