import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { SearchInput } from '@/components/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

interface StudentSearchProps {
  selectedId?: string;
  onSelect: (student: Student) => void;
  limit?: number;
  placeholder?: string;
  className?: string;
  testId?: string;
}

/** Debounced student search used to attach a health visit, incident or allocation to a student. */
export function StudentSearch({
  selectedId,
  onSelect,
  limit = 6,
  placeholder = 'Search by name or admission no',
  className,
  testId = 'health-student-search',
}: StudentSearchProps) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 250);
  const students = useStudents({ search: debounced || undefined });
  const lookup = useAcademicsLookup();

  const results = useMemo(() => (students.data ?? []).slice(0, limit), [students.data, limit]);

  return (
    <div className={cn('flex flex-col gap-2', className)} data-testid={testId}>
      <SearchInput value={search} onChange={setSearch} placeholder={placeholder} aria-label="Search students" />
      {debounced && students.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : debounced && results.length === 0 ? (
        <EmptyState compact title="No students match" description="Try a different name or admission number." />
      ) : results.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" role="listbox" aria-label="Students">
          {results.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                role="option"
                aria-selected={s.id === selectedId}
                onClick={() => onSelect(s)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-paper-2/60 focus-visible:bg-paper-2/60 focus-visible:outline-none',
                  s.id === selectedId && 'bg-teal-soft',
                )}
              >
                <PersonCell name={s.name} sub={`${s.admissionNo} · ${lookup.sectionLabel(s.sectionId)}`} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
