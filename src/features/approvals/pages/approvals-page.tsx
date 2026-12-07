import { Inbox } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TicketStatusBadge } from '@/features/approvals/components/ticket-status-badge';
import { TicketDetailSheet } from '@/features/approvals/components/ticket-detail-sheet';
import { useApprovals } from '@/features/approvals/hooks';
import { APPROVAL_TYPES, type Approval, type ApprovalType } from '@/features/approvals/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const ANY = '__any__';
type StatusTab = Approval['status'] | 'All';
const STATUS_TABS: StatusTab[] = ['Pending', 'Hold', 'Approved', 'Rejected', 'All'];

export function ApprovalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState<StatusTab>('Pending');
  const [type, setType] = useState<ApprovalType | undefined>();
  // Deep-link: /approvals?open=<id> opens that ticket (used by the notification bell).
  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get('open'));

  const approvals = useApprovals();

  const counts = useMemo(() => {
    const all = approvals.data ?? [];
    const byType = type ? all.filter((a) => a.type === type) : all;
    return {
      Pending: byType.filter((a) => a.status === 'Pending').length,
      Hold: byType.filter((a) => a.status === 'Hold').length,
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
        return b.requestedOn.localeCompare(a.requestedOn) || b.requestId - a.requestId;
      });
  }, [approvals.data, status, type]);

  if (approvals.isError) return <ErrorState onRetry={() => approvals.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Approvals"
        description={`${counts.Pending} pending ticket${counts.Pending === 1 ? '' : 's'}. Every request — leave, concessions, refunds, certificates, purchases — is a ticket with its own Request ID and comment thread.`}
      />

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <aside className="flex flex-col gap-3 lg:sticky lg:top-4 lg:self-start" aria-label="Ticket filters">
          <Tabs value={status} onValueChange={(v) => setStatus(v as StatusTab)} orientation="vertical">
            <TabsList className="h-auto w-full flex-row flex-wrap lg:flex-col lg:items-stretch" aria-label="Status">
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

        <section aria-live="polite" aria-label="Approval tickets" data-testid="approvals-list">
          {approvals.isLoading ? (
            <TableSkeleton cols={4} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={status === 'Pending' ? 'Inbox zero' : 'Nothing to show'}
              description={status === 'Pending' ? 'Every ticket has been decided. New ones will appear here.' : 'Try a different status or type filter.'}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    className={cn(
                      'w-full rounded-2xl border border-line bg-card p-4 text-left shadow-[0_1px_2px_rgba(18,22,58,0.04)] transition-colors hover:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30',
                      a.priority === 'High' && a.status === 'Pending' && 'border-destructive/40',
                    )}
                    data-testid={`approval-${a.id}`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">#{a.requestId}</Badge>
                          <Badge variant="info">{a.type}</Badge>
                          {a.priority === 'High' ? <Badge variant="destructive">High priority</Badge> : null}
                          <TicketStatusBadge status={a.status} />
                          {a.infoRequested && (a.status === 'Pending' || a.status === 'Hold') ? <Badge variant="warning">Awaiting info</Badge> : null}
                        </div>
                        <h3 className="mt-2 text-base font-semibold">{a.title}</h3>
                        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{a.detail}</p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Requested by <span className="font-medium text-foreground">{a.requestedBy}</span> on {formatDate(a.requestedOn)}
                          </span>
                          {a.status !== 'Pending' && a.status !== 'Hold' && a.decidedBy ? (
                            <span>
                              {a.status} by <span className="font-medium text-foreground">{a.decidedBy}</span> on {formatDate(a.decidedOn)}
                            </span>
                          ) : null}
                          {a.thread.length > 0 ? <span>{a.thread.length} update{a.thread.length === 1 ? '' : 's'}</span> : null}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <TicketDetailSheet
        approvalId={selectedId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            if (searchParams.has('open')) {
              const next = new URLSearchParams(searchParams);
              next.delete('open');
              setSearchParams(next, { replace: true });
            }
          }
        }}
      />
    </>
  );
}
