import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { AXIS_TICK, chartTooltipStyle } from '@/features/transport/utils';

export interface RouteOccupancyPoint {
  name: string;
  allocated: number;
  seats: number;
  waiting: number;
}

export function RouteOccupancyChart({ data }: { data: RouteOccupancyPoint[] }) {
  if (data.length === 0) return <EmptyState compact title="No routes configured" />;
  return (
    <div className="h-56" role="img" aria-label="Bar chart comparing allocated students with available seats for each route">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="25%">
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="2 4" />
          <XAxis dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={0} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip {...chartTooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="seats" name="Seats" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="allocated" name="Allocated" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface StopBoardingPoint {
  name: string;
  students: number;
}

export function StopBoardingChart({ data }: { data: StopBoardingPoint[] }) {
  if (data.length === 0) return <EmptyState compact title="No stops with students" />;
  return (
    <div className="h-56" role="img" aria-label="Bar chart of students boarding at each stop">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid horizontal={false} stroke="var(--color-line)" strokeDasharray="2 4" />
          <XAxis type="number" tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} width={110} />
          <Tooltip {...chartTooltipStyle} formatter={(v) => [String(v), 'Students']} />
          <Bar dataKey="students" fill="var(--chart-3)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
