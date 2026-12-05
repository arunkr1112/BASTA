import { X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SearchInput } from '@/components/search-input';
import { Button } from '@/components/ui/button';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { cn } from '@/lib/utils';

interface StudentSearchProps {
  value?: string;
  onChange: (studentId: string | undefined) => void;
  /** Restrict results to these classes (e.g. the classes a PTM covers). */
  classIds?: string[];
  placeholder?: string;
  className?: string;
  testId?: string;
}

/** Lightweight type-ahead over the active roster; returns a student id. */
export function StudentSearch({ value, onChange, classIds, placeholder = 'Search by name or admission no', className, testId }: StudentSearchProps) {
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const [query, setQuery] = useState('');

  const selected = students.get(value);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return students.all
      .filter((s) => s.status === 'Active')
      .filter((s) => !classIds?.length || classIds.includes(s.classId))
      .filter((s) => `${s.name} ${s.admissionNo}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, students.all, classIds]);

  if (selected) {
    return (
      <div className={cn('flex items-center justify-between gap-2 rounded-lg border border-line bg-paper-2 px-3 py-2 text-sm', className)} data-testid={testId}>
        <div className="min-w-0">
          <div className="truncate font-medium">{selected.name}</div>
          <div className="text-xs text-muted-foreground">
            {selected.admissionNo} · {lookup.sectionLabel(selected.sectionId)}
          </div>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Clear student" onClick={() => onChange(undefined)}>
          <X />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn('relative', className)} data-testid={testId}>
      <SearchInput value={query} onChange={setQuery} placeholder={placeholder} aria-label="Search students" autoComplete="off" />
      {matches.length ? (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-line bg-card py-1 shadow-md" role="listbox">
          {matches.map((s) => (
            <li key={s.id} role="option" aria-selected={false}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper-2"
                onClick={() => {
                  onChange(s.id);
                  setQuery('');
                }}
              >
                <span className="truncate">{s.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{lookup.sectionLabel(s.sectionId)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : query.trim() ? (
        <p className="mt-1 text-xs text-muted-foreground">No active students match.</p>
      ) : null}
    </div>
  );
}
