import type { Approval, ApprovalType } from '@/features/approvals/types';

export interface ApprovalsRepository {
  list(filters?: { status?: Approval['status']; type?: ApprovalType }): Promise<Approval[]>;
  get(id: string): Promise<Approval>;
  create(input: { type: ApprovalType; title: string; detail: string; ref?: Approval['ref']; priority?: Approval['priority'] }): Promise<Approval>;
  /** Decides the approval and cascades the decision into the owning module's record. */
  decide(id: string, decision: 'Approved' | 'Rejected', note?: string): Promise<Approval>;
  pendingCount(): Promise<number>;
}
