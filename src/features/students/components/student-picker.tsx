import { useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { SearchInput } from '@/components/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

interface StudentPickerProps {
  value?: Student;
  onSelect: (student: Student) => void;
  /** Clears the current selection so the search box reappears. */
  onClear?: () => void;
  limit?: number;
  placeholder?: string;
  className?: string;
  testId?: string;
}

/** Compact search-and-pick widget for student selection inside dialogs. */
export function StudentPicker({
  value,
  onSelect,
  onClear,
  limit = 6,
  placeholder = 'Search by name or admission no',
  className,
  testId = 'student-picker',
}: StudentPickerProps) {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 250);
  const students = useStudents({ search: debounced || undefined });
  const lookup = useAcademicsLookup();
  const results = (students.data ?? []).slice(0, limit);

  if (value) {
    return (
      <div
        className={cn('flex items-center justify-between gap-3 rounded-lg border border-teal-ink/25 bg-teal-soft/40 px-3 py-2', className)}
        data-testid={testId}
      >
        <PersonCell name={value.name} sub={`${value.admissionNo} · ${lookup.sectionLabel(value.sectionId)}`} />
        <button
          type="button"
          className="shrink-0 text-xs font-medium text-teal-ink underline-offset-2 hover:underline"
          onClick={() => {
            setSearch('');
            onClear?.();
          }}
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-2', className)} data-testid={testId}>
      <SearchInput value={search} onChange={setSearch} placeholder={placeholder} aria-label="Search students" autoFocus />
      {search.trim() ? (
        students.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyState compact title="No students match" description="Try a different name or admission number." />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card" role="listbox" aria-label="Students">
            {results.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => {
                    onSelect(s);
                    setSearch('');
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-paper-2/60 focus-visible:bg-paper-2/60 focus-visible:outline-none"
                >
                  <PersonCell name={s.name} sub={`${s.admissionNo} · ${lookup.sectionLabel(s.sectionId)}`} />
                </button>
              </li>
            ))}
            {(students.data?.length ?? 0) > limit ? (
              <li className="px-3 py-1.5 text-xs text-muted-foreground">
                Showing {limit} of {students.data?.length}. Refine your search.
              </li>
            ) : null}
          </ul>
        )
      ) : null}
    </div>
  );
}
