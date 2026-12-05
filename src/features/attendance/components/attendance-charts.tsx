import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { formatDateShort } from '@/lib/format';

interface TrendPoint {
  date: string;
  percent: number;
  present: number;
  total: number;
}

interface SectionPercent {
  sectionId: string;
  label: string;
  percent: number;
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' } as const;
const GRID_STROKE = 'var(--line)';

function TooltipFrame({ title, rows }: { title: string; rows: { label: string; value: string }[] }) {
  return (
    <div className="rounded-lg border border-line bg-popover px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-4 text-muted-foreground">
          <span>{r.label}</span>
          <span className="font-medium text-foreground tabular">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** 14-day attendance percentage, as a single-series area with a minimum reference line. */
export function AttendanceTrendChart({ data, minimumPercent }: { data: TrendPoint[]; minimumPercent: number }) {
  if (data.length === 0) {
    return <EmptyState compact title="No attendance history yet" description="Trend appears once a few days have been marked." />;
  }
  const lowest = Math.min(...data.map((d) => d.percent), minimumPercent);
  const floor = Math.max(0, Math.floor((lowest - 5) / 10) * 10);

  return (
    <div className="h-64 w-full" role="img" aria-label={`Daily attendance percentage for the last ${data.length} working days`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="attendance-trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="2 4" />
          <XAxis dataKey="date" tickFormatter={formatDateShort} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID_STROKE }} minTickGap={24} />
          <YAxis domain={[floor, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} width={48} />
          <ReferenceLine y={minimumPercent} stroke="var(--chart-5)" strokeDasharray="4 4" label={{ value: `Min ${minimumPercent}%`, position: 'insideTopRight', fontSize: 11, fill: 'var(--muted-foreground)' }} />
          <Tooltip
            cursor={{ stroke: 'var(--chart-1)', strokeWidth: 1, strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as TrendPoint | undefined;
              if (!active || !p) return null;
              return (
                <TooltipFrame
                  title={formatDateShort(p.date)}
                  rows={[
                    { label: 'Attendance', value: `${p.percent}%` },
                    { label: 'Present', value: `${p.present} / ${p.total}` },
                  ]}
                />
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="percent"
            name="Attendance %"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#attendance-trend-fill)"
            dot={false}
            activeDot={{ r: 4, stroke: 'var(--card)', strokeWidth: 2, fill: 'var(--chart-1)' }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Section comparison, ascending so the weakest section sits on top and is highlighted. */
export function SectionComparisonChart({ data, minimumPercent }: { data: SectionPercent[]; minimumPercent: number }) {
  if (data.length === 0) {
    return <EmptyState compact title="No section data" description="Comparison appears once sections have marked attendance." />;
  }
  const sorted = [...data].sort((a, b) => a.percent - b.percent);
  const lowestId = sorted[0]?.sectionId;
  const height = Math.max(200, sorted.length * 26 + 24);

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Attendance percentage by section, lowest first">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={sorted} layout="vertical" margin={{ top: 0, right: 40, left: 8, bottom: 0 }} barCategoryGap={4}>
          <CartesianGrid horizontal={false} stroke={GRID_STROKE} strokeDasharray="2 4" />
          <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
          <YAxis type="category" dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} width={56} interval={0} />
          <ReferenceLine x={minimumPercent} stroke="var(--chart-5)" strokeDasharray="4 4" />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as SectionPercent | undefined;
              if (!active || !p) return null;
              return <TooltipFrame title={`Class ${p.label}`} rows={[{ label: 'Attendance', value: `${p.percent}%` }]} />;
            }}
          />
          <Bar dataKey="percent" name="Attendance %" radius={[0, 4, 4, 0]} barSize={14} isAnimationActive={false}>
            {sorted.map((d) => (
              <Cell key={d.sectionId} fill={d.sectionId === lowestId ? 'var(--chart-5)' : 'var(--chart-1)'} />
            ))}
            <LabelList dataKey="percent" position="right" formatter={(v) => (v === undefined || v === null ? '' : `${String(v)}%`)} style={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
