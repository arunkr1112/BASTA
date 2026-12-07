import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { Approval, ApprovalCommentKind, ApprovalNotification, ApprovalType } from '@/features/approvals/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import { useRepo } from '@/services/repository-provider';
import { useSession } from '@/store/session';
import type { SessionUser } from '@/types/auth';

export function useApprovals(filters?: { status?: Approval['status']; type?: ApprovalType }) {
  const repo = useRepo('approvals');
  return useQuery({ queryKey: [...qk.approvals.list(), filters ?? {}], queryFn: () => repo.list(filters) });
}

export function useApproval(id: string | undefined) {
  const repo = useRepo('approvals');
  return useQuery({
    queryKey: ['approvals', 'detail', id],
    queryFn: () => repo.get(id as string),
    enabled: !!id,
  });
}

export function usePendingApprovalCount() {
  const repo = useRepo('approvals');
  return useQuery({ queryKey: ['approvals', 'pending-count'], queryFn: () => repo.pendingCount(), staleTime: 10_000 });
}

export function useApprovalMutations() {
  const repo = useRepo('approvals');
  const inv = [qk.approvals.all, ['approvals'], qk.staff.all, qk.students.all, qk.fees.all, qk.admissions.all];
  return {
    create: useRepoMutation((i: { type: ApprovalType; title: string; detail: string; ref?: Approval['ref']; priority?: Approval['priority'] }) => repo.create(i), { invalidate: inv, success: 'Sent for approval' }),
    decide: useRepoMutation(({ id, decision, note }: { id: string; decision: 'Approved' | 'Rejected'; note?: string }) => repo.decide(id, decision, note), { invalidate: inv, success: (a) => `${a.status}: ${a.title}` }),
    hold: useRepoMutation(({ id, note }: { id: string; note?: string }) => repo.hold(id, note), { invalidate: inv, success: (a) => `On hold: ${a.title}` }),
    addComment: useRepoMutation(
      ({ id, body, kind, attachmentName }: { id: string; body: string; kind?: ApprovalCommentKind; attachmentName?: string }) => repo.addComment(id, { body, kind, attachmentName }),
      { invalidate: inv, success: kindSuccessMessage },
    ),
    requestInfo: useRepoMutation(({ id, message }: { id: string; message: string }) => repo.requestInfo(id, message), { invalidate: inv, success: 'Information requested from the requester' }),
  };
}

function kindSuccessMessage(_a: Approval, vars: { kind?: ApprovalCommentKind }): string {
  return vars.kind === 'document' ? 'Document added to the ticket' : 'Comment added';
}

/** Marks thread activity on a ticket as seen by its requester, clearing notifications for it. */
export function useMarkNotificationsRead(approvalId: string | undefined) {
  const repo = useRepo('approvals');
  const inv = [qk.approvals.all, ['approvals']];
  return useRepoMutation(() => repo.markSeen(approvalId as string), { invalidate: inv, silent: true });
}

function isMine(a: Approval, user: SessionUser): boolean {
  if (a.requesterId && a.requesterId === user.id) return true;
  const name = user.name.trim().toLowerCase();
  return name.length > 0 && a.requestedBy.toLowerCase().includes(name);
}

function notificationTitle(a: Approval, entry: Approval['thread'][number]): string {
  switch (entry.kind) {
    case 'info-request':
      return `Information requested on request #${a.requestId}`;
    case 'decision':
      return `Request #${a.requestId}: ${entry.body}`;
    case 'document':
      return `Document added to request #${a.requestId}`;
    default:
      return `New comment on request #${a.requestId}`;
  }
}

/**
 * Derives demo-grade notifications for the signed-in user as a requester: one
 * per thread entry authored by someone else, on tickets they raised, since they
 * last viewed the ticket. The topbar bell (wired elsewhere) can filter `!read`
 * for an unread count.
 */
export function useMyNotifications(): ApprovalNotification[] {
  const user = useSession((s) => s.user);
  const approvals = useApprovals();

  return useMemo(() => {
    if (!user) return [];
    const mine = (approvals.data ?? []).filter((a) => isMine(a, user));
    const out: ApprovalNotification[] = [];
    for (const a of mine) {
      const seenAt = a.notificationsSeenAt;
      for (const entry of a.thread) {
        if (entry.author === a.requestedBy) continue; // the requester's own messages aren't notifications to themselves
        out.push({
          id: entry.id,
          approvalId: a.id,
          requestId: a.requestId,
          title: notificationTitle(a, entry),
          at: entry.at,
          read: seenAt ? entry.at <= seenAt : false,
        });
      }
    }
    return out.sort((x, y) => y.at.localeCompare(x.at));
  }, [approvals.data, user]);
}
