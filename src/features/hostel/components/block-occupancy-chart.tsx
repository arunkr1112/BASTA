import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import type { HostelStats } from '@/features/hostel/types';

const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)' };
const GRID = 'var(--color-line)';
const CURSOR = { fill: 'var(--color-paper-2)' };

const tooltipStyle = {
  contentStyle: { background: 'var(--card)', border: '1px solid var(--color-line)', borderRadius: 10, fontSize: 12, color: 'var(--foreground)' },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
};

/** Occupied vs capacity beds per hostel block. */
export function BlockOccupancyChart({ data, height = 240 }: { data: HostelStats['byBlock']; height?: number }) {
  if (!data.length) return <EmptyState compact title="No blocks set up yet" />;
  const rows = data.map((b) => ({ name: b.name, occupied: b.occupied, capacity: b.capacity }));
  return (
    <div style={{ height }} role="img" aria-label="Grouped bar chart of occupied vs capacity beds per hostel block" data-testid="block-occupancy-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="25%" barGap={2}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...tooltipStyle} cursor={CURSOR} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="occupied" name="Occupied" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="capacity" name="Capacity" fill="var(--chart-3)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
