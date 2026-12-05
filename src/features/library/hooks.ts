import { useQuery } from '@tanstack/react-query';

import type { LoanFilters } from '@/features/library/repository';
import type { Book, DigitalResource, LibraryMember, LibraryRules } from '@/features/library/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useBooks(filters?: { search?: string; category?: Book['category'] }) {
  const repo = useRepo('library');
  return useQuery({ queryKey: [...qk.library.books(), filters ?? {}], queryFn: () => repo.listBooks(filters) });
}
export function useLibraryMembers(filters?: { search?: string; type?: LibraryMember['type']; blockedOnly?: boolean }) {
  const repo = useRepo('library');
  return useQuery({ queryKey: [...qk.library.members(), filters ?? {}], queryFn: () => repo.listMembers(filters) });
}
export function useLoans(filters?: LoanFilters) {
  const repo = useRepo('library');
  return useQuery({ queryKey: [...qk.library.loans(), filters ?? {}], queryFn: () => repo.listLoans(filters) });
}
export function useDigitalLibrary() {
  const repo = useRepo('library');
  return useQuery({ queryKey: ['library', 'digital'], queryFn: () => repo.listDigital() });
}
export function useLibraryRules() {
  const repo = useRepo('library');
  return useQuery({ queryKey: ['library', 'rules'], queryFn: () => repo.rules() });
}
export function useLibraryStats() {
  const repo = useRepo('library');
  return useQuery({ queryKey: ['library', 'stats'], queryFn: () => repo.stats() });
}

export function useLibraryMutations() {
  const repo = useRepo('library');
  const inv = [qk.library.all];
  return {
    createBook: useRepoMutation((i: Omit<CreateInput<Book>, 'accNo' | 'available' | 'addedOn'>) => repo.createBook(i), { invalidate: inv, success: (b) => `${b.title} catalogued as ${b.accNo}` }),
    updateBook: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Book>> }) => repo.updateBook(id, patch), { invalidate: inv, success: 'Book updated' }),
    removeBook: useRepoMutation((id: string) => repo.removeBook(id), { invalidate: inv, success: 'Book removed' }),
    upsertMember: useRepoMutation((i: CreateInput<LibraryMember> & { id?: string }) => repo.upsertMember(i), { invalidate: inv, success: 'Member saved' }),
    setBlocked: useRepoMutation(({ id, blocked, reason }: { id: string; blocked: boolean; reason?: string }) => repo.setBlocked(id, blocked, reason), { invalidate: inv, success: (m) => (m.blocked ? `${m.name} blocked` : `${m.name} unblocked`) }),
    issue: useRepoMutation(({ bookId, memberId }: { bookId: string; memberId: string }) => repo.issue(bookId, memberId), { invalidate: inv, success: (l) => `Issued, due ${l.dueOn}` }),
    returnBook: useRepoMutation((loanId: string) => repo.returnBook(loanId), { invalidate: inv, success: (l) => (l.fine ? `Returned with fine ₹${l.fine}` : 'Returned') }),
    renew: useRepoMutation((loanId: string) => repo.renew(loanId), { invalidate: inv, success: (l) => `Renewed until ${l.dueOn}` }),
    markLost: useRepoMutation((loanId: string) => repo.markLost(loanId), { invalidate: inv, success: 'Marked lost and charge raised' }),
    collectFine: useRepoMutation((loanId: string) => repo.collectFine(loanId), { invalidate: inv, success: 'Fine collected' }),
    waiveFine: useRepoMutation((loanId: string) => repo.waiveFine(loanId), { invalidate: inv, success: 'Fine waived' }),
    createDigital: useRepoMutation((i: Omit<CreateInput<DigitalResource>, 'downloads' | 'licencesUsed' | 'uploadedOn'>) => repo.createDigital(i), { invalidate: inv, success: 'Resource added' }),
    removeDigital: useRepoMutation((id: string) => repo.removeDigital(id), { invalidate: inv, success: 'Resource removed' }),
    updateRules: useRepoMutation((p: Partial<LibraryRules>) => repo.updateRules(p), { invalidate: inv, success: 'Library rules saved' }),
  };
}
