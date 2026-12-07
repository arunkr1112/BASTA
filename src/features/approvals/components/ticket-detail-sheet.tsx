import { Check, FileText, MessageSquarePlus, Paperclip, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { DemoNotice, KeyValueList, Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { TicketStatusBadge } from '@/features/approvals/components/ticket-status-badge';
import { useApproval, useApprovalMutations, useMarkNotificationsRead } from '@/features/approvals/hooks';
import type { ApprovalComment } from '@/features/approvals/types';
import { formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useSession } from '@/store/session';

interface TicketDetailSheetProps {
  approvalId: string | null;
  onOpenChange: (open: boolean) => void;
}

type DecisionKind = 'Approved' | 'Rejected' | 'Hold';

/** Ticket detail: full request, comment thread and Approve/Reject/Hold actions. */
export function TicketDetailSheet({ approvalId, onOpenChange }: TicketDetailSheetProps) {
  return (
    <Sheet open={approvalId !== null} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-xl" data-testid="ticket-detail">
        {approvalId ? <TicketDetailBody key={approvalId} approvalId={approvalId} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function TicketDetailBody({ approvalId }: { approvalId: string }) {
  const approval = useApproval(approvalId);
  const perms = usePermissions();
  const user = useSession((s) => s.user);
  const { decide, hold, addComment, requestInfo } = useApprovalMutations();
  const markRead = useMarkNotificationsRead(approvalId);

  const [comment, setComment] = useState('');
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachName, setAttachName] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [decisionKind, setDecisionKind] = useState<DecisionKind | null>(null);
  const [decisionNote, setDecisionNote] = useState('');

  const a = approval.data;
  const isRequester = !!user && !!a && (a.requesterId === user.id || a.requestedBy.toLowerCase().includes(user.name.trim().toLowerCase()));

  useEffect(() => {
    // Viewing your own ticket clears its notifications. Re-runs only when the
    // ticket identity or requester-ness changes, not on every background refetch.
    if (isRequester) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvalId, isRequester]);

  if (approval.isLoading) {
    return <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Loading ticket…</div>;
  }
  if (approval.isError || !a) {
    return (
      <div className="p-5">
        <ErrorState title="Ticket not found" onRetry={() => approval.refetch()} />
      </div>
    );
  }

  const canApprove = perms.has('approvals:approve');
  const canReject = perms.has('approvals:reject');
  const canHold = perms.has('approvals:approve');
  const isOpenTicket = a.status === 'Pending' || a.status === 'Hold';

  const submitComment = async () => {
    const body = comment.trim();
    if (!body) return;
    await addComment.mutateAsync({ id: a.id, body, kind: 'comment' });
    setComment('');
  };

  const submitAttachment = async () => {
    const name = attachName.trim();
    if (!name) return;
    await addComment.mutateAsync({ id: a.id, body: `Attached ${name}`, kind: 'document', attachmentName: name });
    setAttachName('');
    setAttachOpen(false);
  };

  const submitInfoRequest = async () => {
    const message = infoMessage.trim();
    if (!message) return;
    await requestInfo.mutateAsync({ id: a.id, message });
    setInfoMessage('');
    setInfoOpen(false);
  };

  const submitDecision = async () => {
    if (!decisionKind) return;
    const note = decisionNote.trim() || undefined;
    if (decisionKind === 'Hold') await hold.mutateAsync({ id: a.id, note });
    else await decide.mutateAsync({ id: a.id, decision: decisionKind, note });
    setDecisionKind(null);
    setDecisionNote('');
  };

  return (
    <>
      <SheetHeader className="shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">#{a.requestId}</Badge>
          <Badge variant="info">{a.type}</Badge>
          {a.priority === 'High' ? <Badge variant="destructive">High priority</Badge> : null}
          <TicketStatusBadge status={a.status} />
          {a.infoRequested && isOpenTicket ? <Badge variant="warning">Awaiting info</Badge> : null}
        </div>
        <SheetTitle>{a.title}</SheetTitle>
        <SheetDescription>{a.detail}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        <DemoNotice>Notifications, file attachments and document previews are simulated for this demo.</DemoNotice>

        <Section title="Request details">
          <KeyValueList
            items={[
              { label: 'Requested by', value: a.requestedBy },
              { label: 'Requested on', value: formatDate(a.requestedOn) },
              { label: 'Priority', value: a.priority },
              ...(a.decidedBy ? [{ label: `${a.status} by`, value: `${a.decidedBy} on ${formatDate(a.decidedOn)}` }] : []),
              ...(a.note ? [{ label: 'Note', value: a.note }] : []),
            ]}
          />
        </Section>

        <Section title="Activity" description="Comments, information requests and decisions, oldest first.">
          {a.thread.length === 0 ? (
            <EmptyState compact title="No activity yet" description="Comments and decisions will appear here." />
          ) : (
            <ul className="flex flex-col gap-3">
              {a.thread.map((entry) => (
                <ThreadEntryRow key={entry.id} entry={entry} />
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="flex shrink-0 flex-col gap-3 border-t border-line p-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ticket-comment">Add a comment</Label>
          <Textarea
            id="ticket-comment"
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share an update or ask a question"
            maxLength={500}
            data-testid="ticket-comment-input"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setAttachOpen(true)} data-testid="ticket-attach-open">
            <Paperclip /> Attach document
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setInfoOpen(true)} data-testid="ticket-request-info-open">
            Request information
          </Button>
          <Button type="button" size="sm" loading={addComment.isPending} disabled={!comment.trim()} onClick={() => void submitComment()} className="ml-auto" data-testid="ticket-comment-submit">
            <MessageSquarePlus /> Comment
          </Button>
        </div>

        {isOpenTicket && (canApprove || canReject || canHold) ? (
          <div className="flex flex-wrap gap-2 border-t border-line pt-3">
            {canReject ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setDecisionKind('Rejected')} data-testid="ticket-reject">
                <X /> Reject
              </Button>
            ) : null}
            {canHold ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setDecisionKind('Hold')} data-testid="ticket-hold">
                Hold
              </Button>
            ) : null}
            {canApprove ? (
              <Button type="button" size="sm" onClick={() => setDecisionKind('Approved')} className="ml-auto" data-testid="ticket-approve">
                <Check /> Approve
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <Dialog open={attachOpen} onOpenChange={(open) => { if (!open && !addComment.isPending) setAttachOpen(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Attach a document</DialogTitle>
            <DialogDescription>File upload is simulated — name the document the requester or reviewer would see.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="attach-name">File name</Label>
            <Input id="attach-name" value={attachName} onChange={(e) => setAttachName(e.target.value)} placeholder="e.g. medical-certificate.pdf" maxLength={120} data-testid="ticket-attach-name" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAttachOpen(false)} disabled={addComment.isPending}>Cancel</Button>
            <Button loading={addComment.isPending} disabled={!attachName.trim()} onClick={() => void submitAttachment()} data-testid="ticket-attach-submit">Attach</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={infoOpen} onOpenChange={(open) => { if (!open && !requestInfo.isPending) setInfoOpen(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request information</DialogTitle>
            <DialogDescription>The requester gets a notification on this ticket that something is needed from them.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="info-message">What do you need?</Label>
            <Textarea id="info-message" rows={3} value={infoMessage} onChange={(e) => setInfoMessage(e.target.value)} placeholder="e.g. Please upload the medical certificate" maxLength={500} data-testid="ticket-info-message" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInfoOpen(false)} disabled={requestInfo.isPending}>Cancel</Button>
            <Button loading={requestInfo.isPending} disabled={!infoMessage.trim()} onClick={() => void submitInfoRequest()} data-testid="ticket-info-submit">Send request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={decisionKind !== null} onOpenChange={(open) => { if (!open && !decide.isPending && !hold.isPending) { setDecisionKind(null); setDecisionNote(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {decisionKind === 'Approved' ? 'Approve request' : decisionKind === 'Rejected' ? 'Reject request' : 'Put request on hold'}
            </DialogTitle>
            <DialogDescription>
              {decisionKind === 'Hold'
                ? 'The ticket stays open; you can approve or reject it later.'
                : 'The decision is recorded against your name and cascades to the originating module.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="decision-note">Note (optional)</Label>
            <Textarea
              id="decision-note"
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              placeholder={decisionKind === 'Rejected' ? 'Reason for rejection, shown to the requester' : 'Anything the requester should know'}
              maxLength={300}
              data-testid="decision-note"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecisionKind(null)} disabled={decide.isPending || hold.isPending}>Cancel</Button>
            <Button
              variant={decisionKind === 'Rejected' ? 'destructive' : 'default'}
              loading={decide.isPending || hold.isPending}
              onClick={() => void submitDecision()}
              data-testid="decision-confirm"
            >
              {decisionKind}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ThreadEntryRow({ entry }: { entry: ApprovalComment }) {
  if (entry.kind === 'decision') {
    return (
      <li className="flex items-center justify-between gap-2 rounded-lg bg-paper-2 px-3 py-2 text-xs">
        <span>
          <span className="font-medium text-foreground">{entry.author}</span> · {entry.body}
        </span>
        <span className="shrink-0 text-muted-foreground">{formatDateTime(entry.at)}</span>
      </li>
    );
  }

  return (
    <li className={cn('rounded-lg border border-line p-3 text-sm', entry.kind === 'info-request' && 'border-amber-ink/30 bg-amber-soft')}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          <span className="font-medium text-foreground">{entry.author}</span> · {entry.role}
        </span>
        <span>{formatDateTime(entry.at)}</span>
      </div>
      {entry.kind === 'info-request' ? <div className="mt-1 text-[11px] font-semibold tracking-wide text-amber-ink uppercase">Information requested</div> : null}
      <p className="mt-1 whitespace-pre-wrap">{entry.body}</p>
      {entry.kind === 'document' && entry.attachmentName ? <DocumentRow name={entry.attachmentName} /> : null}
    </li>
  );
}

function DocumentRow({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-line bg-card px-2.5 py-1.5">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-xs">
          <FileText className="size-3.5 shrink-0" /> <span className="truncate">{name}</span>
        </span>
        <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setOpen(true)} data-testid="ticket-document-view">
          View
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{name}</DialogTitle>
            <DialogDescription>This is a simulated preview — no real file is stored in this demo.</DialogDescription>
          </DialogHeader>
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted-foreground">
            <FileText className="mr-2 size-5" /> Preview unavailable in demo mode
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
