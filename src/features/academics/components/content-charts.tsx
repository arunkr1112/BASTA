import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';

const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID = 'var(--border)';

function PercentTooltip({ active, payload, label }: { active?: boolean; payload?: { value?: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-md">
      <div className="font-medium text-foreground">{label}</div>
      <div className="text-muted-foreground">
        <span className="font-medium text-foreground tabular">{Math.round(payload[0]?.value ?? 0)}%</span>
      </div>
    </div>
  );
}

/** Vertical bar chart for 0–100 percentage metrics, e.g. syllabus coverage or homework completion per class/section. */
export function PercentBarChart({ data, color = 'var(--chart-2)', height = 240 }: { data: { name: string; value: number }[]; color?: string; height?: number }) {
  if (!data.length) return <EmptyState compact title="Nothing to show" />;
  return (
    <div style={{ height }} data-testid="percent-bar-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="35%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v: number) => `${v}%`} width={40} />
          <Tooltip content={<PercentTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.5 }} />
          <Bar dataKey="value" name="Percent" fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
