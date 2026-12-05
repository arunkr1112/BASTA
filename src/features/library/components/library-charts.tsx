import { format } from 'date-fns';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import type { LibraryStats } from '@/features/library/types';

const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID = 'var(--color-line)';
const CURSOR = { fill: 'var(--color-paper-2)' };

function ChartTooltip({ active, payload, label, unit = '' }: { active?: boolean; payload?: { name?: string; value?: number; payload?: { name?: string } }[]; label?: string; unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-foreground">{label ?? payload[0]?.payload?.name ?? payload[0]?.name}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-muted-foreground">
          {p.name && (label || payload.length > 1) ? `${p.name}: ` : ''}
          <span className="font-medium text-foreground tabular">
            {p.value ?? 0}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Loans per class (all time), single-series bars. */
export function IssuesByClassChart({ data, height = 220 }: { data: LibraryStats['issuesByClass']; height?: number }) {
  if (!data.length) return <EmptyState compact title="No loans recorded" />;
  const rows = data.map((d) => ({ name: d.classLabel, count: d.count }));
  return (
    <div style={{ height }} role="img" aria-label="Bar chart of book issues by class" data-testid="issues-by-class-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<ChartTooltip unit=" loans" />} cursor={CURSOR} />
          <Bar dataKey="count" name="Issues" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Copies per category as a donut. */
export function CategoryMixChart({ data, height = 220 }: { data: LibraryStats['categoryMix']; height?: number }) {
  const rows = data.filter((d) => d.count > 0).map((d) => ({ name: d.category, value: d.count }));
  if (!rows.length) return <EmptyState compact title="No books catalogued" />;
  return (
    <div style={{ height }} role="img" aria-label="Donut chart of copies by category" data-testid="category-mix-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="var(--card)" strokeWidth={2}>
            {rows.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip unit=" copies" />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Issued vs returned per month, grouped bars. */
export function MonthlyCirculationChart({ data, height = 220 }: { data: LibraryStats['monthlyCirculation']; height?: number }) {
  if (!data.length) return <EmptyState compact title="No circulation yet" />;
  const rows = data.map((d) => ({ name: format(new Date(`${d.month}-01T00:00:00`), 'MMM'), issued: d.issued, returned: d.returned }));
  return (
    <div style={{ height }} role="img" aria-label="Grouped bar chart of books issued and returned per month" data-testid="monthly-circulation-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="25%" barGap={2}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={CURSOR} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="issued" name="Issued" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
          <Bar dataKey="returned" name="Returned" fill="var(--chart-3)" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
