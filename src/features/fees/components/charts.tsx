import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { monthLabel } from '@/features/fees/utils';
import { formatINR } from '@/lib/format';

const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID = 'var(--border)';

const compactINR = (v: number) => (v >= 100_000 ? `₹${(v / 100_000).toFixed(1)}L` : v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`);

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name?: string; value?: number; payload?: { name?: string } }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-foreground">{label ?? payload[0]?.payload?.name ?? payload[0]?.name}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-muted-foreground">
          {label && p.name ? `${p.name}: ` : ''}
          <span className="font-medium text-foreground tabular">{formatINR(Number(p.value ?? 0))}</span>
        </div>
      ))}
    </div>
  );
}

/** Monthly collection as a single-series bar chart. */
export function MonthlyCollectionChart({ data, height = 240 }: { data: { month: string; amount: number }[]; height?: number }) {
  if (!data.length) return <EmptyState compact title="No collections yet" />;
  const rows = data.map((d) => ({ name: monthLabel(d.month), amount: d.amount }));
  return (
    <div style={{ height }} data-testid="monthly-collection-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="35%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={compactINR} width={56} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.5 }} />
          <Bar dataKey="amount" name="Collected" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Payment-mode split as a donut with a legend. */
export function PaymentModePie({ data, height = 240 }: { data: { name: string; value: number }[]; height?: number }) {
  const rows = data.filter((d) => d.value > 0);
  if (!rows.length) return <EmptyState compact title="No collections in this period" />;
  return (
    <div style={{ height }} data-testid="payment-mode-chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={rows} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="var(--card)" strokeWidth={2}>
            {rows.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars, e.g. dues per class. */
export function HorizontalBars({ data, height, color = 'var(--chart-5)' }: { data: { name: string; value: number }[]; height?: number; color?: string }) {
  if (!data.length) return <EmptyState compact title="Nothing to show" />;
  const h = height ?? Math.max(160, data.length * 28 + 24);
  return (
    <div style={{ height: h }} data-testid="class-dues-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} tickFormatter={compactINR} />
          <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={72} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.5 }} />
          <Bar dataKey="value" name="Outstanding" fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
