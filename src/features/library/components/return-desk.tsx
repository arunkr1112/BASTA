import { AlertTriangle, RotateCcw, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { SearchInput } from '@/components/search-input';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useBooks, useLibraryMembers, useLibraryMutations, useLibraryRules, useLoans } from '@/features/library/hooks';
import type { Loan } from '@/features/library/types';
import { daysOverdue, finePreview } from '@/features/library/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { formatDate, formatINR } from '@/lib/format';

const MAX_ROWS = 12;

interface ReturnDeskProps {
  canReturn: boolean;
  /** Start with only overdue loans listed (from ?status=Overdue). */
  overdueOnly: boolean;
  onOverdueOnlyChange: (v: boolean) => void;
}

/** Right half of the circulation desk: find an active loan, then return, renew or mark it lost. */
export function ReturnDesk({ canReturn, overdueOnly, onOverdueOnlyChange }: ReturnDeskProps) {
  const [query, setQuery] = useState('');
  const search = useDebounce(query.trim());
  const loans = useLoans({ status: overdueOnly ? 'Overdue' : 'Issued', search });
  const books = useBooks();
  const members = useLibraryMembers();
  const rules = useLibraryRules();
  const { returnBook, renew, markLost } = useLibraryMutations();
  const [lostLoan, setLostLoan] = useState<Loan>();

  const bookById = useMemo(() => new Map((books.data ?? []).map((b) => [b.id, b])), [books.data]);
  const memberById = useMemo(() => new Map((members.data ?? []).map((m) => [m.id, m])), [members.data]);

  const rows = useMemo(() => {
    const list = loans.data ?? [];
    // Overdue first, then nearest due date.
    return [...list].sort((a, b) => a.dueOn.localeCompare(b.dueOn)).slice(0, search || overdueOnly ? 50 : MAX_ROWS);
  }, [loans.data, search, overdueOnly]);

  const lostCharge = (loan: Loan) => {
    const r = rules.data;
    if (!r) return 0;
    const book = bookById.get(loan.bookId);
    return r.lostBookCharge === 'Book price' ? book?.price ?? r.lostBookFixed : r.lostBookFixed;
  };

  return (
    <Section
      title="Return"
      description="Scan or search an issued book. Fines are calculated from the rules on return."
      actions={
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={overdueOnly} onCheckedChange={onOverdueOnlyChange} aria-label="Overdue only" data-testid="return-overdue-only" />
          Overdue only
        </label>
      }
      contentClassName="space-y-3"
    >
      <SearchInput value={query} onChange={setQuery} placeholder="Accession no, title or member" aria-label="Search issued books" data-testid="return-search" />
      {loans.isLoading ? <TableSkeleton rows={4} cols={1} /> : null}
      {loans.isError ? <ErrorState onRetry={() => loans.refetch()} /> : null}
      {loans.data && !rows.length ? <EmptyState compact title={overdueOnly ? 'No overdue books' : 'No issued books match'} /> : null}
      {rows.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" data-testid="return-list">
          {rows.map((loan) => {
            const book = bookById.get(loan.bookId);
            const member = memberById.get(loan.memberId);
            const late = daysOverdue(loan);
            const fine = rules.data ? finePreview(loan, rules.data) : 0;
            const renewalsMaxed = rules.data ? loan.renewals >= rules.data.maxRenewals : true;
            const busy = returnBook.isPending || renew.isPending || markLost.isPending;
            return (
              <li key={loan.id} className="space-y-2 px-3 py-2.5 text-sm" data-testid="return-row">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{book?.title ?? loan.bookId}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      <span className="font-mono">{book?.accNo ?? '—'}</span> · {member?.name ?? loan.memberId}
                      {member?.classLabel ? ` · Class ${member.classLabel}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-xs">
                    <span className={late ? 'font-medium text-destructive' : 'text-muted-foreground'}>Due {formatDate(loan.dueOn)}</span>
                    {late ? <Badge variant="destructive">{late} days overdue</Badge> : <Badge variant="info">{loan.renewals ? `Renewed ×${loan.renewals}` : 'On time'}</Badge>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs ${fine ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {fine ? `Fine on return: ${formatINR(fine)}` : 'No fine'}
                    {rules.data && late ? ` (${formatINR(rules.data.finePerDay)}/day, max ${formatINR(rules.data.maxFine)})` : ''}
                  </span>
                  {canReturn ? (
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" onClick={() => returnBook.mutate(loan.id)} disabled={busy} data-testid="return-submit">
                        <Undo2 /> Return
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => renew.mutate(loan.id)} disabled={busy || late > 0 || renewalsMaxed} title={late ? 'Overdue books cannot be renewed' : renewalsMaxed ? 'Renewal limit reached' : undefined} data-testid="renew-submit">
                        <RotateCcw /> Renew
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setLostLoan(loan)} disabled={busy} data-testid="lost-open">
                        <AlertTriangle /> Lost
                      </Button>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      {loans.data && loans.data.length > rows.length ? <p className="text-xs text-muted-foreground">Showing {rows.length} of {loans.data.length}. Search to narrow the list.</p> : null}

      <ConfirmDialog
        open={!!lostLoan}
        onOpenChange={(o) => !o && setLostLoan(undefined)}
        title="Mark this book as lost?"
        description={
          lostLoan
            ? `"${bookById.get(lostLoan.bookId)?.title ?? 'This book'}" will be removed from stock and a charge of ${formatINR(lostCharge(lostLoan))} raised against ${memberById.get(lostLoan.memberId)?.name ?? 'the member'}. This cannot be undone.`
            : undefined
        }
        confirmLabel="Mark lost"
        destructive
        loading={markLost.isPending}
        onConfirm={async () => {
          if (!lostLoan) return;
          try {
            await markLost.mutateAsync(lostLoan.id);
          } catch {
            // Error already toasted by the mutation.
          }
        }}
      />
    </Section>
  );
}
