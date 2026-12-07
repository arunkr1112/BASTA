import type { ApprovalsRepository } from '@/features/approvals/repository';
import {
  approvalsStateSchema,
  type Approval,
  type ApprovalComment,
  type ApprovalCommentKind,
  type ApprovalType,
  type ApprovalsState,
} from '@/features/approvals/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { admissionsStore } from '@/services/local/local-admissions-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { LocalFeesRepository, feesStore } from '@/services/local/local-fees-repository';
import { staffStore } from '@/services/local/local-staff-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { nowISO, stamp, touch } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const approvalsStore = createLocalStore<ApprovalsState>({
  name: 'approvals',
  version: 1,
  schema: approvalsStateSchema,
  seed: () => getSeed().approvals,
});

export class LocalApprovalsRepository implements ApprovalsRepository {
  async list(filters: { status?: Approval['status']; type?: ApprovalType } = {}) {
    return approvalsStore
      .read()
      .approvals.filter((a) => !filters.status || a.status === filters.status)
      .filter((a) => !filters.type || a.type === filters.type)
      .sort((a, b) => (a.status === 'Pending' ? -1 : 1) - (b.status === 'Pending' ? -1 : 1) || b.requestedOn.localeCompare(a.requestedOn));
  }

  async get(id: string) {
    const a = approvalsStore.read().approvals.find((x) => x.id === id);
    if (!a) throw new NotFoundError('Approval', id);
    return a;
  }

  async create(input: { type: ApprovalType; title: string; detail: string; ref?: Approval['ref']; priority?: Approval['priority'] }) {
    const requestId = this.nextRequestId();
    const a = stamp(
      {
        ...input,
        priority: input.priority ?? 'Normal',
        requestedBy: currentActor().name,
        requestedOn: nowISO().slice(0, 10),
        status: 'Pending' as const,
        requestId,
        thread: [],
        infoRequested: false,
      },
      newId('apr'),
    ) as Approval;
    approvalsStore.update((s) => ({ approvals: [a, ...s.approvals] }));
    return a;
  }

  async pendingCount() {
    return approvalsStore.read().approvals.filter((a) => a.status === 'Pending').length;
  }

  async decide(id: string, decision: 'Approved' | 'Rejected', note?: string) {
    const a = await this.get(id);
    if (a.status === 'Approved' || a.status === 'Rejected') throw new ConflictError('This request has already been decided');
    const entry = this.makeEntry('decision', note ? `${decision}: ${note}` : decision);
    const decided = touch(a, {
      status: decision,
      note,
      decidedBy: currentActor().name,
      decidedOn: nowISO().slice(0, 10),
      thread: [...a.thread, entry],
    });
    approvalsStore.update((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? decided : x)) }));
    this.cascade(a, decision);
    logAudit('Approvals', decision, a.title);
    return decided;
  }

  /** Parks a request without deciding it. Does not cascade to the owning module. */
  async hold(id: string, note?: string) {
    const a = await this.get(id);
    if (a.status === 'Approved' || a.status === 'Rejected') throw new ConflictError('This request has already been decided');
    const entry = this.makeEntry('decision', note ? `On hold: ${note}` : 'On hold');
    const held = touch(a, { status: 'Hold' as const, note: note ?? a.note, thread: [...a.thread, entry] });
    approvalsStore.update((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? held : x)) }));
    logAudit('Approvals', 'Hold', a.title);
    return held;
  }

  async addComment(id: string, input: { body: string; kind?: ApprovalCommentKind; attachmentName?: string }) {
    const a = await this.get(id);
    const entry = this.makeEntry(input.kind ?? 'comment', input.body, input.attachmentName);
    const updated = touch(a, { thread: [...a.thread, entry] });
    approvalsStore.update((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? updated : x)) }));
    return updated;
  }

  async requestInfo(id: string, message: string) {
    const a = await this.get(id);
    const entry = this.makeEntry('info-request', message);
    const updated = touch(a, { thread: [...a.thread, entry], infoRequested: true });
    approvalsStore.update((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? updated : x)) }));
    return updated;
  }

  async markSeen(id: string) {
    const a = await this.get(id);
    const updated = touch(a, { notificationsSeenAt: nowISO() });
    approvalsStore.update((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? updated : x)) }));
    return updated;
  }

  private nextRequestId(): number {
    const approvals = approvalsStore.read().approvals;
    const max = approvals.reduce((m, a) => Math.max(m, a.requestId ?? 0), 1000);
    return max + 1;
  }

  private makeEntry(kind: ApprovalCommentKind, body: string, attachmentName?: string): ApprovalComment {
    const actor = currentActor();
    return { id: newId('cmt'), at: nowISO(), author: actor.name, role: actor.role, body, kind, attachmentName };
  }

  /** Push the decision into the record that raised the approval. */
  private cascade(a: Approval, decision: 'Approved' | 'Rejected') {
    const ref = a.ref;
    if (!ref) return;
    const t = nowISO();
    switch (ref.module) {
      case 'staff.leave':
        staffStore.update((s) => ({ ...s, leaves: s.leaves.map((l) => (l.id === ref.id || l.approvalId === a.id ? { ...l, status: decision, updatedAt: t } : l)) }));
        break;
      case 'students.leave':
        studentsStore.update((s) => ({ ...s, leaves: s.leaves.map((l) => (l.id === ref.id || l.approvalId === a.id ? { ...l, status: decision, updatedAt: t } : l)) }));
        break;
      case 'students.document':
        studentsStore.update((s) => ({
          ...s,
          documents: s.documents.map((d) => (d.id === ref.id || d.approvalId === a.id ? { ...d, status: decision === 'Approved' ? 'Processing' : 'Rejected', updatedAt: t } : d)),
        }));
        break;
      case 'fees.concession': {
        const sc = feesStore.read().studentConcessions.find((c) => c.id === ref.id || c.approvalId === a.id || (c.status === 'Pending' && ref.id === 'sc_pending'));
        if (sc) void new LocalFeesRepository().decideConcession(sc.id, decision);
        break;
      }
      case 'fees.receipt': {
        const fees = new LocalFeesRepository();
        const r = feesStore.read().receipts.find((x) => x.id === ref.id || x.refundApprovalId === a.id || (ref.id === 'rc_last' && x.status === 'Refund requested'));
        if (r) {
          if (decision === 'Approved') void fees.refund(r.id);
          else feesStore.update((s) => ({ ...s, receipts: s.receipts.map((x) => (x.id === r.id ? { ...x, status: 'Paid', updatedAt: t } : x)) }));
        }
        break;
      }
      case 'admissions.enquiry': {
        const e = admissionsStore.read().enquiries.find((x) => x.id === ref.id || (ref.id === 'enq_offer' && x.stage === 'Offer made' && x.documentsComplete));
        if (e && decision === 'Rejected') {
          admissionsStore.update((s) => ({ ...s, enquiries: s.enquiries.map((x) => (x.id === e.id ? { ...x, stage: 'Lost', updatedAt: t } : x)) }));
        }
        // Approved admissions are converted from the Admissions page (section must be chosen).
        break;
      }
      default:
        break;
    }
  }
}
