/** Shared Recharts tooltip styling, matching the dashboard's chart look. */
export const chartTooltipStyle = {
  contentStyle: {
    background: 'var(--card)',
    border: '1px solid var(--color-line)',
    borderRadius: 10,
    fontSize: 12,
    color: 'var(--foreground)',
  },
  labelStyle: { color: 'var(--muted-foreground)', marginBottom: 2 },
  itemStyle: { color: 'var(--foreground)' },
  cursor: { stroke: 'var(--color-line)' },
} as const;
