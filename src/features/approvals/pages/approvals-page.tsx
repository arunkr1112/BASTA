import { Check, Inbox, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useApprovalMutations, useApprovals } from '@/features/approvals/hooks';
import { APPROVAL_TYPES, type Approval, type ApprovalType } from '@/features/approvals/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const ANY = '__any__';
type StatusTab = Approval['status'] | 'All';
const STATUS_TABS: StatusTab[] = ['Pending', 'Approved', 'Rejected', 'All'];

interface PendingDecision {
  approval: Approval;
  decision: 'Approved' | 'Rejected';
}

export function ApprovalsPage() {
  const perms = usePermissions();
  const canApprove = perms.has('approvals:approve');
  const canReject = perms.has('approvals:reject');

  const [status, setStatus] = useState<StatusTab>('Pending');
  const [type, setType] = useState<ApprovalType | undefined>();
  const [pending, setPending] = useState<PendingDecision | null>(null);
  const [note, setNote] = useState('');

  const approvals = useApprovals();
  const { decide } = useApprovalMutations();

  const counts = useMemo(() => {
    const all = approvals.data ?? [];
    const byType = type ? all.filter((a) => a.type === type) : all;
    return {
      Pending: byType.filter((a) => a.status === 'Pending').length,
      Approved: byType.filter((a) => a.status === 'Approved').length,
      Rejected: byType.filter((a) => a.status === 'Rejected').length,
      All: byType.length,
    } satisfies Record<StatusTab, number>;
  }, [approvals.data, type]);

  const rows = useMemo(() => {
    const all = approvals.data ?? [];
    return all
      .filter((a) => (status === 'All' ? true : a.status === status))
      .filter((a) => (type ? a.type === type : true))
      .sort((a, b) => {
        if (a.status === 'Pending' && b.status === 'Pending' && a.priority !== b.priority) return a.priority === 'High' ? -1 : 1;
        return b.requestedOn.localeCompare(a.requestedOn);
      });
  }, [approvals.data, status, type]);

  const openDecision = (approval: Approval, decision: PendingDecision['decision']) => {
    setNote('');
    setPending({ approval, decision });
  };

  const confirm = async () => {
    if (!pending) return;
    await decide.mutateAsync({ id: pending.approval.id, decision: pending.decision, note: note.trim() || undefined });
    setPending(null);
  };

  if (approvals.isError) return <ErrorState onRetry={() => approvals.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Approvals"
        description={`${counts.Pending} pending request${counts.Pending === 1 ? '' : 's'}. Leave, concessions, refunds, certificates and purchases land here for a decision.`}
      />

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start" aria-label="Approval filters">
          <Tabs value={status} onValueChange={(v) => setStatus(v as StatusTab)} orientation="vertical">
            <TabsList className="h-auto w-full flex-row lg:flex-col lg:items-stretch" aria-label="Status">
              {STATUS_TABS.map((t) => (
                <TabsTrigger key={t} value={t} className="justify-between lg:flex-none" data-testid={`approvals-tab-${t.toLowerCase()}`}>
                  <span>{t}</span>
                  <span className="ml-2 rounded-full bg-paper-2 px-1.5 text-xs tabular text-muted-foreground">{counts[t]}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="approval-type">Type</Label>
            <Select value={type ?? ANY} onValueChange={(v) => setType(v === ANY ? undefined : (v as ApprovalType))}>
              <SelectTrigger id="approval-type" aria-label="Approval type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All types</SelectItem>
                {APPROVAL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </aside>

        <section aria-live="polite" aria-label="Approval requests" data-testid="approvals-list">
          {approvals.isLoading ? (
            <TableSkeleton cols={4} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={status === 'Pending' ? 'Inbox zero' : 'Nothing to show'}
              description={status === 'Pending' ? 'Every request has been decided. New ones will appear here.' : 'Try a different status or type filter.'}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map((a) => (
                <li
                  key={a.id}
                  className={cn('rounded-2xl border border-line bg-card p-4 shadow-[0_1px_2px_rgba(18,22,58,0.04)]', a.priority === 'High' && a.status === 'Pending' && 'border-destructive/40')}
                  data-testid={`approval-${a.id}`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="info">{a.type}</Badge>
                        {a.priority === 'High' ? <Badge variant="destructive">High priority</Badge> : null}
                        <StatusBadge status={a.status} />
                      </div>
                      <h3 className="mt-2 text-base font-semibold">{a.title}</h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">{a.detail}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Requested by <span className="font-medium text-foreground">{a.requestedBy}</span> on {formatDate(a.requestedOn)}
                        </span>
                        {a.status !== 'Pending' && a.decidedBy ? (
                          <span>
                            {a.status} by <span className="font-medium text-foreground">{a.decidedBy}</span> on {formatDate(a.decidedOn)}
                          </span>
                        ) : null}
                      </div>
                      {a.note ? <p className="mt-2 rounded-lg bg-paper-2 px-3 py-2 text-xs text-ink-2">Note: {a.note}</p> : null}
                    </div>
                    {a.status === 'Pending' && (canApprove || canReject) ? (
                      <div className="flex shrink-0 gap-2">
                        {canReject ? (
                          <Button variant="outline" size="sm" onClick={() => openDecision(a, 'Rejected')} aria-label={`Reject ${a.title}`} data-testid={`reject-${a.id}`}>
                            <X /> Reject
                          </Button>
                        ) : null}
                        {canApprove ? (
                          <Button size="sm" onClick={() => openDecision(a, 'Approved')} aria-label={`Approve ${a.title}`} data-testid={`approve-${a.id}`}>
                            <Check /> Approve
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Dialog open={pending !== null} onOpenChange={(open) => { if (!open && !decide.isPending) setPending(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.decision === 'Approved' ? 'Approve request' : 'Reject request'}</DialogTitle>
            <DialogDescription>
              {pending ? `${pending.approval.type}: ${pending.approval.title}. ` : ''}
              The decision is recorded against your name and cascades to the originating module.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="decision-note">Note (optional)</Label>
            <Textarea
              id="decision-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={pending?.decision === 'Rejected' ? 'Reason for rejection, shown to the requester' : 'Anything the requester should know'}
              maxLength={300}
              data-testid="decision-note"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={decide.isPending}>
              Cancel
            </Button>
            <Button
              variant={pending?.decision === 'Rejected' ? 'destructive' : 'default'}
              loading={decide.isPending}
              onClick={() => void confirm()}
              data-testid="decision-confirm"
            >
              {pending?.decision === 'Approved' ? 'Approve' : 'Reject'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
