import { useMemo } from 'react';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { KeyValueList } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useBooks, useLibraryRules, useLoans } from '@/features/library/hooks';
import type { LibraryMember } from '@/features/library/types';
import { daysOverdue, isOverdue, outstandingFine } from '@/features/library/utils';
import { formatDate, formatINR } from '@/lib/format';

interface MemberHistorySheetProps {
  member?: LibraryMember;
  onClose: () => void;
}

/** Side panel with a member's full loan history, opened from the members table. */
export function MemberHistorySheet({ member, onClose }: MemberHistorySheetProps) {
  const loans = useLoans(member ? { memberId: member.id } : undefined);
  const books = useBooks();
  const rules = useLibraryRules();
  const bookById = useMemo(() => new Map((books.data ?? []).map((b) => [b.id, b])), [books.data]);

  const rows = member ? loans.data ?? [] : [];
  const active = rows.filter((l) => l.status === 'Issued');
  const overdue = active.filter((l) => isOverdue(l));
  const owed = rules.data ? rows.reduce((a, l) => a + outstandingFine(l, rules.data), 0) : 0;

  return (
    <Sheet open={!!member} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl" data-testid="member-sheet">
        <SheetHeader className="pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle>{member?.name ?? 'Member'}</SheetTitle>
            {member ? <StatusBadge status={member.type} /> : null}
            {member?.blocked ? <Badge variant="destructive">Blocked</Badge> : null}
          </div>
          <SheetDescription>{member?.classLabel ? `Class ${member.classLabel}` : member?.type === 'Staff' ? 'Staff member' : ''}</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-5 pb-5">
          <KeyValueList
            items={[
              { label: 'Books out', value: `${active.length} / ${member?.maxBooks ?? 0}` },
              { label: 'Overdue', value: overdue.length ? <span className="text-destructive">{overdue.length}</span> : '0' },
              { label: 'Fines outstanding', value: owed ? <span className="text-destructive">{formatINR(owed)}</span> : formatINR(0) },
              { label: 'Total loans', value: rows.length },
              ...(member?.blocked ? [{ label: 'Blocked because', value: member.blockedReason ?? '—' }] : []),
            ]}
          />
          <div>
            <h3 className="mb-2 text-sm font-semibold">Loan history</h3>
            {loans.isLoading ? <TableSkeleton rows={4} cols={3} /> : null}
            {loans.isError ? <ErrorState onRetry={() => loans.refetch()} /> : null}
            {loans.data && !rows.length ? <EmptyState compact title="No loans yet" /> : null}
            {rows.length ? (
              <ul className="divide-y divide-line" data-testid="member-loans">
                {rows.map((l) => {
                  const book = bookById.get(l.bookId);
                  const late = l.status === 'Issued' ? daysOverdue(l) : 0;
                  return (
                    <li key={l.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{book?.title ?? l.bookId}</div>
                        <div className="text-xs text-muted-foreground">
                          Issued {formatDate(l.issuedOn)} · Due {formatDate(l.dueOn)}
                          {l.returnedOn ? ` · Returned ${formatDate(l.returnedOn)}` : ''}
                          {l.renewals ? ` · ${l.renewals} renewal${l.renewals === 1 ? '' : 's'}` : ''}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusBadge status={late ? 'Overdue' : l.status} />
                        {l.fine > 0 ? (
                          <span className={`text-xs ${l.finePaid ? 'text-muted-foreground' : 'text-destructive'}`}>
                            {formatINR(l.fine)} {l.fineWaived ? 'waived' : l.finePaid ? 'paid' : 'due'}
                          </span>
                        ) : late ? (
                          <span className="text-xs text-destructive">{late} days late</span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
