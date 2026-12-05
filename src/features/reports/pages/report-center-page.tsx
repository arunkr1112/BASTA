import { Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { SearchInput } from '@/components/search-input';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { REPORT_CATALOG, REPORT_CATEGORIES, type ReportDefinition } from '@/features/reports/components/report-catalog';
import { ReportRunnerDialog } from '@/features/reports/components/report-runner-dialog';

export function ReportCenterPage() {
  const [search, setSearch] = useState('');
  const [active, setActive] = useState<ReportDefinition | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return REPORT_CATALOG;
    return REPORT_CATALOG.filter((r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.category.toLowerCase().includes(q));
  }, [search]);

  const grouped = useMemo(
    () => REPORT_CATEGORIES.map((category) => ({ category, reports: filtered.filter((r) => r.category === category) })).filter((g) => g.reports.length),
    [filtered],
  );

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="Report Center"
        description="Run a report with live data and export it to CSV. Looking for the big picture? See the Management Dashboard."
        actions={
          <Button variant="outline" asChild>
            <Link to="/reports/management">Management Dashboard</Link>
          </Button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search reports" className="mb-6 max-w-sm" aria-label="Search reports" />

      {grouped.length ? (
        <div className="space-y-4">
          {grouped.map((g) => (
            <Section key={g.category} title={g.category} description={`${g.reports.length} report${g.reports.length === 1 ? '' : 's'}`}>
              <ul className="divide-y divide-line" data-testid={`report-group-${g.category.toLowerCase()}`}>
                {g.reports.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-paper-2 text-teal-ink">
                      <r.icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{r.title}</div>
                      <p className="truncate text-sm text-muted-foreground">{r.description}</p>
                    </div>
                    <Button size="sm" onClick={() => setActive(r)} data-testid={`run-report-${r.id}`}>
                      <Play /> Run
                    </Button>
                  </li>
                ))}
              </ul>
            </Section>
          ))}
        </div>
      ) : (
        <EmptyState title="No reports match" description="Try a different search term." />
      )}

      <ReportRunnerDialog report={active} open={!!active} onOpenChange={(open) => !open && setActive(null)} />
    </>
  );
}
