import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';

export interface SubjectAverage {
  subjectId: string;
  label: string;
  average: number;
  passRate: number;
}

const AXIS_TICK = { fontSize: 11, fill: 'var(--muted-foreground)' } as const;
const GRID_STROKE = 'var(--line)';
const PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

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

/** Average percentage per subject, lowest performing subjects easy to spot via colour. */
export function SubjectAveragesChart({ data }: { data: SubjectAverage[] }) {
  if (data.length === 0) {
    return <EmptyState compact title="No marks entered yet" description="Averages appear once marks have been entered for at least one subject." />;
  }
  const height = Math.max(200, data.length * 34 + 24);

  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Average percentage by subject">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 8, bottom: 0 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} stroke={GRID_STROKE} strokeDasharray="2 4" />
          <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
          <YAxis type="category" dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} width={96} interval={0} />
          <Tooltip
            cursor={{ fill: 'var(--muted)' }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as SubjectAverage | undefined;
              if (!active || !p) return null;
              return (
                <TooltipFrame
                  title={p.label}
                  rows={[
                    { label: 'Average', value: `${p.average}%` },
                    { label: 'Pass rate', value: `${p.passRate}%` },
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="average" name="Average %" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={d.subjectId} fill={PALETTE[i % PALETTE.length]} />
            ))}
            <LabelList dataKey="average" position="right" formatter={(v) => (v === undefined || v === null ? '' : `${String(v)}%`)} style={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
