import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { SearchInput } from '@/components/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useDues } from '@/features/fees/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { useDebounce } from '@/hooks/use-debounce';
import { formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';

interface StudentSearchProps {
  selectedId?: string;
  onSelect: (student: Student) => void;
  limit?: number;
  placeholder?: string;
  className?: string;
  testId?: string;
}

/** Debounced student search with a results list showing class and total due. */
export function StudentSearch({ selectedId, onSelect, limit = 8, placeholder = 'Search by name or admission no', className, testId = 'student-search' }: StudentSearchProps) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 250);
  const students = useStudents({ search: debounced || undefined });
  const dues = useDues();
  const lookup = useAcademicsLookup();

  const dueById = useMemo(() => new Map((dues.data ?? []).map((d) => [d.studentId, d.totalDue])), [dues.data]);
  const results = useMemo(() => (students.data ?? []).slice(0, limit), [students.data, limit]);

  return (
    <div className={cn('flex flex-col gap-2', className)} data-testid={testId}>
      <SearchInput value={search} onChange={setSearch} placeholder={placeholder} aria-label="Search students" autoFocus />
      {students.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState compact title="No students match" description="Try a different name or admission number." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" role="listbox" aria-label="Students">
          {results.map((s) => {
            const due = dueById.get(s.id) ?? 0;
            const active = s.id === selectedId;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => onSelect(s)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-paper-2/60 focus-visible:bg-paper-2/60 focus-visible:outline-none',
                    active && 'bg-teal-soft',
                  )}
                >
                  <PersonCell name={s.name} sub={`${s.admissionNo} · ${lookup.sectionLabel(s.sectionId)}`} />
                  <div className={cn('shrink-0 text-right text-sm tabular', due > 0 ? 'text-destructive' : 'text-teal-ink')}>
                    {due > 0 ? formatINR(due) : 'Clear'}
                    <div className="text-[11px] font-normal text-muted-foreground">{due > 0 ? 'due' : 'no dues'}</div>
                  </div>
                </button>
              </li>
            );
          })}
          {(students.data?.length ?? 0) > limit ? (
            <li className="px-3 py-1.5 text-xs text-muted-foreground">Showing {limit} of {students.data?.length}. Refine your search.</li>
          ) : null}
        </ul>
      )}
    </div>
  );
}
