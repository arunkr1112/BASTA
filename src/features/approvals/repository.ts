import type { Approval, ApprovalCommentKind, ApprovalType } from '@/features/approvals/types';

export interface ApprovalsRepository {
  list(filters?: { status?: Approval['status']; type?: ApprovalType }): Promise<Approval[]>;
  get(id: string): Promise<Approval>;
  create(input: { type: ApprovalType; title: string; detail: string; ref?: Approval['ref']; priority?: Approval['priority'] }): Promise<Approval>;
  /** Decides the approval and cascades the decision into the owning module's record. */
  decide(id: string, decision: 'Approved' | 'Rejected', note?: string): Promise<Approval>;
  /** Parks the ticket without a final decision; does not cascade. */
  hold(id: string, note?: string): Promise<Approval>;
  /** Appends a comment or simulated document to the ticket's thread. */
  addComment(id: string, input: { body: string; kind?: ApprovalCommentKind; attachmentName?: string }): Promise<Approval>;
  /** Asks the requester for more information or a document; flags the ticket. */
  requestInfo(id: string, message: string): Promise<Approval>;
  /** Marks thread activity as seen by the requester, for notifications. */
  markSeen(id: string): Promise<Approval>;
  pendingCount(): Promise<number>;
}
