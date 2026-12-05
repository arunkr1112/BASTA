/** Shared Recharts tooltip styling that follows the app theme tokens. */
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
  cursor: { fill: 'var(--color-paper-2)' },
};

export const axisTick = { fontSize: 11, fill: 'var(--muted-foreground)' };
