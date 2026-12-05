import { AlertTriangle, BookOpen, Check, UserRound, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { SearchInput } from '@/components/search-input';
import { Section } from '@/components/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useBooks, useLibraryMembers, useLibraryMutations, useLoans } from '@/features/library/hooks';
import type { Book, LibraryMember } from '@/features/library/types';
import { isOverdue } from '@/features/library/utils';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useDebounce } from '@/hooks/use-debounce';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const MAX_RESULTS = 8;

interface IssueDeskProps {
  canIssue: boolean;
}

/** Left half of the circulation desk: pick a member, pick a book, issue. */
export function IssueDesk({ canIssue }: IssueDeskProps) {
  const [member, setMember] = useState<LibraryMember>();
  const [book, setBook] = useState<Book>();
  const { issue } = useLibraryMutations();

  const onIssue = async () => {
    if (!member || !book) return;
    try {
      await issue.mutateAsync({ bookId: book.id, memberId: member.id });
      setBook(undefined);
    } catch {
      // Repository errors (blocked, limit reached, overdue, no copies) are toasted by the mutation.
    }
  };

  return (
    <Section title="Issue" description="Find the member first, then the book. Limits and blocks are enforced on issue." contentClassName="space-y-4">
      <MemberPicker member={member} onSelect={(m) => { setMember(m); setBook(undefined); }} />
      <BookPicker book={book} onSelect={setBook} disabled={!member} />
      {canIssue ? (
        <Button className="w-full" disabled={!member || !book || member.blocked || (book?.available ?? 0) <= 0} loading={issue.isPending} onClick={onIssue} data-testid="issue-submit">
          <Check /> Issue {book ? `"${book.title}"` : 'book'}
          {member ? ` to ${member.name}` : ''}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">Your role can look up members and books but cannot issue.</p>
      )}
    </Section>
  );
}

function MemberPicker({ member, onSelect }: { member?: LibraryMember; onSelect: (m: LibraryMember | undefined) => void }) {
  const [query, setQuery] = useState('');
  const search = useDebounce(query.trim());
  const members = useLibraryMembers({ search });
  const active = useLoans(member ? { memberId: member.id, status: 'Issued' } : undefined);
  const results = useMemo(() => (search ? (members.data ?? []).slice(0, MAX_RESULTS) : []), [members.data, search]);

  if (member) {
    const out = active.data ?? [];
    const overdue = out.filter((l) => isOverdue(l)).length;
    const atLimit = out.length >= member.maxBooks;
    return (
      <div className="rounded-xl border border-line bg-paper-2/40 p-3" data-testid="issue-member-card">
        <div className="flex items-start justify-between gap-2">
          <PersonCell name={member.name} sub={member.type === 'Student' ? `Class ${member.classLabel ?? '—'} · Student` : 'Staff'} size="md" />
          <Button variant="ghost" size="icon-sm" aria-label="Change member" onClick={() => onSelect(undefined)}>
            <X />
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={atLimit ? 'warning' : 'info'}>
            Books out {active.isLoading ? '…' : out.length}/{member.maxBooks}
          </Badge>
          {overdue ? <Badge variant="destructive">{overdue} overdue</Badge> : null}
          {member.blocked ? (
            <span className="inline-flex items-center gap-1 text-destructive">
              <AlertTriangle className="size-3.5" aria-hidden /> Blocked: {member.blockedReason ?? 'see librarian'}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <SearchInput value={query} onChange={setQuery} placeholder="Member name, class or ID" aria-label="Search members" data-testid="issue-member-search" autoFocus />
      {search && members.isLoading ? <TableSkeleton rows={2} cols={1} /> : null}
      {search && members.data && !results.length ? <EmptyState compact icon={UserRound} title="No member matches" description="Add them from the Members page first." /> : null}
      {results.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" data-testid="issue-member-results">
          {results.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-paper-2/60 focus-visible:bg-paper-2/60 focus-visible:outline-none"
                onClick={() => onSelect(m)}
              >
                <PersonCell name={m.name} sub={m.type === 'Student' ? `Class ${m.classLabel ?? '—'}` : 'Staff'} />
                {m.blocked ? <Badge variant="destructive">Blocked</Badge> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function BookPicker({ book, onSelect, disabled }: { book?: Book; onSelect: (b: Book | undefined) => void; disabled: boolean }) {
  const [query, setQuery] = useState('');
  const search = useDebounce(query.trim());
  const books = useBooks({ search });
  const results = useMemo(() => (search ? (books.data ?? []).slice(0, MAX_RESULTS) : []), [books.data, search]);

  if (book) {
    return (
      <div className="flex items-start justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="issue-book-card">
        <div className="min-w-0 text-sm">
          <div className="truncate font-medium">{book.title}</div>
          <div className="text-xs text-muted-foreground">
            {book.author} · <span className="font-mono">{book.accNo}</span> · Shelf {book.shelf}
          </div>
          <div className={cn('mt-1 text-xs', book.available > 0 ? 'text-teal-ink' : 'text-destructive')}>
            {book.available > 0 ? `${book.available} of ${book.copies} available` : 'No copies available'}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Change book" onClick={() => onSelect(undefined)}>
          <X />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <SearchInput value={query} onChange={setQuery} placeholder={disabled ? 'Select a member first' : 'Scan accession no or search title / author'} aria-label="Search books" disabled={disabled} data-testid="issue-book-search" />
      {search && books.isLoading ? <TableSkeleton rows={2} cols={1} /> : null}
      {search && books.data && !results.length ? <EmptyState compact icon={BookOpen} title="No book matches" /> : null}
      {results.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" data-testid="issue-book-results">
          {results.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-paper-2/60 focus-visible:bg-paper-2/60 focus-visible:outline-none"
                onClick={() => onSelect(b)}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{b.title}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {b.author} · <span className="font-mono">{b.accNo}</span> · Shelf {b.shelf} · Added {formatDate(b.addedOn)}
                  </div>
                </div>
                <Badge variant={b.available > 0 ? 'success' : 'destructive'}>{b.available > 0 ? `${b.available} available` : 'None left'}</Badge>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
