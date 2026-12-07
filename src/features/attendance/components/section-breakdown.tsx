import { LayoutGrid, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SectionDayCard } from '@/features/attendance/components/section-day-card';
import { SectionDayRow } from '@/features/attendance/components/section-day-row';
import type { SectionDaySummary } from '@/features/attendance/types';
import { sectionPercent } from '@/features/attendance/utils';
import { cn } from '@/lib/utils';

type ViewMode = 'card' | 'list';
type SortKey = 'present' | 'absent' | 'late';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'present', label: 'Present %' },
  { value: 'absent', label: 'Absent %' },
  { value: 'late', label: 'Late %' },
];

interface Row {
  summary: SectionDaySummary;
  label: string;
  teacherName?: string;
  presentPct: number;
  absentPct: number;
  latePct: number;
}

interface SectionBreakdownProps {
  summaries: SectionDaySummary[];
  sectionLabel: (sectionId: string) => string;
  teacherName: (sectionId: string) => string | undefined;
  minimumPercent: number;
  canMark: boolean;
  reminded: Set<string>;
  onRemind?: (summary: SectionDaySummary) => void;
}

/** Search, sort and card/list toggle over the per-section daily breakdown. */
export function SectionBreakdown({ summaries, sectionLabel, teacherName, minimumPercent, canMark, reminded, onRemind }: SectionBreakdownProps) {
  const [view, setView] = useState<ViewMode>('card');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('present');

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const withPercents = summaries.map((summary) => {
      const presentPct = sectionPercent(summary);
      const absentPct = summary.marked && summary.total ? Math.round((summary.absent / summary.total) * 100) : 0;
      const latePct = summary.marked && summary.total ? Math.round((summary.late / summary.total) * 100) : 0;
      return { summary, label: sectionLabel(summary.sectionId), teacherName: teacherName(summary.sectionId), presentPct, absentPct, latePct };
    });
    const filtered = q ? withPercents.filter((r) => r.label.toLowerCase().includes(q)) : withPercents;
    const key = sortKey === 'present' ? 'presentPct' : sortKey === 'absent' ? 'absentPct' : 'latePct';
    return [...filtered].sort((a, b) => b[key] - a[key] || a.label.localeCompare(b.label));
  }, [summaries, query, sectionLabel, teacherName, sortKey]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search class or section"
            aria-label="Search class or section"
            className="pl-8"
            data-testid="section-search"
          />
        </div>

        <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
          <SelectTrigger className="w-40" aria-label="Sort sections by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                Sort: {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)} className="ml-auto sm:ml-0">
          <TabsList aria-label="Section view">
            <TabsTrigger value="card" data-testid="view-card" aria-label="Card view">
              <LayoutGrid /> Cards
            </TabsTrigger>
            <TabsTrigger value="list" data-testid="view-list" aria-label="List view">
              <List /> List
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {rows.length === 0 ? (
        <EmptyState compact title="No matching sections" description="Try a different class or section name." />
      ) : view === 'card' ? (
        <div className={cn('grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4')} data-testid="section-grid">
          {rows.map((r) => (
            <SectionDayCard
              key={r.summary.sectionId}
              summary={r.summary}
              label={r.label}
              teacherName={r.teacherName}
              minimumPercent={minimumPercent}
              canMark={canMark}
              reminded={reminded.has(r.summary.sectionId)}
              onRemind={onRemind}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2" data-testid="section-list">
          {rows.map((r) => (
            <SectionDayRow
              key={r.summary.sectionId}
              summary={r.summary}
              label={r.label}
              teacherName={r.teacherName}
              minimumPercent={minimumPercent}
              canMark={canMark}
              reminded={reminded.has(r.summary.sectionId)}
              onRemind={onRemind}
            />
          ))}
        </div>
      )}
    </div>
  );
}
