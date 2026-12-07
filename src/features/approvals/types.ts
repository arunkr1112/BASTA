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

/** Kinds of entries in a ticket's comment thread. */
export const APPROVAL_COMMENT_KINDS = ['comment', 'info-request', 'decision', 'document'] as const;
export type ApprovalCommentKind = (typeof APPROVAL_COMMENT_KINDS)[number];

export const approvalCommentSchema = z.object({
  id: z.string().min(1),
  at: z.string(),
  author: z.string(),
  role: z.string(),
  body: z.string(),
  kind: z.enum(APPROVAL_COMMENT_KINDS),
  /** Only set for kind === 'document' (and reused for attachments on a comment). */
  attachmentName: z.string().optional(),
});
export type ApprovalComment = z.infer<typeof approvalCommentSchema>;

export const approvalSchema = baseEntitySchema.extend({
  /** Numeric ticket id shown to users, e.g. 1001. Distinguishes requests from the same person. */
  requestId: z.number().int().positive(),
  type: z.enum(APPROVAL_TYPES),
  title: z.string(),
  detail: z.string(),
  requestedBy: z.string(),
  requestedOn: z.string(),
  /** Optional link to the requester's session user id, for reliable "is this mine" matching. */
  requesterId: z.string().optional(),
  /** Module that owns the underlying record and the record id */
  ref: z.object({ module: z.string(), id: z.string() }).optional(),
  status: z.enum(['Pending', 'Approved', 'Rejected', 'Hold']),
  decidedBy: z.string().optional(),
  decidedOn: z.string().optional(),
  note: z.string().optional(),
  priority: z.enum(['Normal', 'High']),
  /** Chronological discussion + activity log for this ticket. */
  thread: z.array(approvalCommentSchema),
  /** Set when a reviewer has asked the requester for more information/a document. */
  infoRequested: z.boolean().optional(),
  /** ISO timestamp up to which the requester has seen thread activity (for notifications). */
  notificationsSeenAt: z.string().optional(),
});
export type Approval = z.infer<typeof approvalSchema>;

export const approvalsStateSchema = z.object({ approvals: z.array(approvalSchema) });
export type ApprovalsState = z.infer<typeof approvalsStateSchema>;

/** A derived, demo-grade notification about activity on a ticket the current user raised. */
export interface ApprovalNotification {
  id: string;
  approvalId: string;
  requestId: number;
  title: string;
  at: string;
  read: boolean;
}
