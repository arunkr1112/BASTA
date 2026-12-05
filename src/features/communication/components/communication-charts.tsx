import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { axisTick, chartTooltipStyle } from '@/features/communication/components/chart-style';
import type { CommunicationStats } from '@/features/communication/types';

const GRID = 'var(--color-line)';

/** Messages sent vs. delivered, grouped by channel. */
export function ByChannelChart({ data, height = 220 }: { data: CommunicationStats['byChannel']; height?: number }) {
  if (!data.length) return <EmptyState compact title="No messages sent this month" />;
  return (
    <div style={{ height }} role="img" aria-label="Grouped bar chart of messages sent and delivered by channel" data-testid="by-channel-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="25%" barGap={2}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="channel" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...chartTooltipStyle} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="sent" name="Sent" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          <Bar dataKey="delivered" name="Delivered" fill="var(--chart-3)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Notice read rate (%) by category. */
export function ReadRateByCategoryChart({ data, height = 220 }: { data: CommunicationStats['readRateByCategory']; height?: number }) {
  if (!data.length) return <EmptyState compact title="No published notices yet" />;
  return (
    <div style={{ height }} role="img" aria-label="Bar chart of notice read rate by category" data-testid="read-rate-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="category" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" allowDecimals={false} />
          <Tooltip {...chartTooltipStyle} formatter={(value) => [`${value}%`, 'Read rate']} />
          <Bar dataKey="rate" name="Read rate" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
