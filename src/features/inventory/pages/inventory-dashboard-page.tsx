import { AlertTriangle, ArrowRight, Boxes, Package, ShoppingBag, Wallet, Wrench, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { useInventoryStats } from '@/features/inventory/hooks';
import { formatINR, formatNumber } from '@/lib/format';

interface AttentionRow {
  id: string;
  icon: LucideIcon;
  text: string;
  to: string;
  linkLabel: string;
  severity: 'danger' | 'warning' | 'info';
}

const severityClass: Record<AttentionRow['severity'], string> = {
  danger: 'bg-red-soft text-destructive',
  warning: 'bg-amber-soft text-amber-ink',
  info: 'bg-paper-2 text-ink-2',
};

const chartTooltipStyle = {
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

export function InventoryDashboardPage() {
  const stats = useInventoryStats();

  const attention = useMemo<AttentionRow[]>(() => {
    const rows: AttentionRow[] = [];
    const s = stats.data;
    if (!s) return rows;
    if (s.lowStock > 0) {
      rows.push({ id: 'low-stock', icon: Boxes, severity: 'danger', text: `${s.lowStock} item${s.lowStock === 1 ? '' : 's'} at or below reorder level`, to: '/inventory/stock', linkLabel: 'Review stock' });
    }
    if (s.openPOs > 0) {
      rows.push({ id: 'open-pos', icon: Package, severity: 'info', text: `${s.openPOs} purchase order${s.openPOs === 1 ? '' : 's'} still open`, to: '/inventory/purchase', linkLabel: 'Track orders' });
    }
    if (s.spendThisMonth > s.budgetMonthly) {
      rows.push({ id: 'over-budget', icon: Wallet, severity: 'warning', text: `Spend this month (${formatINR(s.spendThisMonth)}) has exceeded the budget of ${formatINR(s.budgetMonthly)}`, to: '/inventory/purchase', linkLabel: 'See purchases' });
    }
    if (s.assetsDueService > 0) {
      rows.push({ id: 'assets-due', icon: Wrench, severity: 'warning', text: `${s.assetsDueService} asset${s.assetsDueService === 1 ? '' : 's'} due for service`, to: '/inventory/assets', linkLabel: 'Open asset register' });
    }
    return rows;
  }, [stats.data]);

  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !stats.data) return <ErrorState onRetry={() => stats.refetch()} />;

  const s = stats.data;
  const stockChartData = s.stockByCategory.map((c) => ({ ...c, label: c.category }));
  const purchaseChartData = s.purchaseTrend.map((p) => ({ ...p, label: p.month }));

  return (
    <>
      <PageHeader eyebrow="Inventory" title="Inventory & Assets Dashboard" description="Stock value, open orders, shop sales and asset health at a glance." />

      <StatGrid className="mb-6">
        <StatCard label="Stock value" value={formatINR(s.stockValue)} hint="Across all stores" icon={Boxes} testId="stat-stock-value" />
        <StatCard label="Low stock items" value={formatNumber(s.lowStock)} hint="At or below reorder level" icon={AlertTriangle} tone={s.lowStock ? 'warning' : 'success'} testId="stat-low-stock" />
        <StatCard label="Open purchase orders" value={formatNumber(s.openPOs)} hint="Draft through sent" icon={Package} testId="stat-open-pos" />
        <StatCard
          label="Spend this month"
          value={formatINR(s.spendThisMonth)}
          hint={`of ${formatINR(s.budgetMonthly)} budget`}
          icon={Wallet}
          tone={s.spendThisMonth > s.budgetMonthly ? 'danger' : 'default'}
          testId="stat-spend"
        />
        <StatCard label="Shop sales today" value={formatINR(s.shopSalesToday)} icon={ShoppingBag} testId="stat-sales-today" />
        <StatCard label="Shop sales this month" value={formatINR(s.shopSalesMonth)} icon={ShoppingBag} testId="stat-sales-month" />
        <StatCard label="Assets due for service" value={formatNumber(s.assetsDueService)} icon={Wrench} tone={s.assetsDueService ? 'warning' : 'success'} testId="stat-assets-due" />
        <StatCard label="Vendor payables" value={formatINR(s.vendorPayables)} hint="Received this month, pending payment" icon={Wallet} testId="stat-payables" />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-4">
          <Section title="Needs attention" description="Items derived from current stock and purchase data.">
            {attention.length ? (
              <ul className="divide-y divide-line" data-testid="attention-list">
                {attention.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${severityClass[row.severity]}`}>
                      <row.icon className="size-4" aria-hidden />
                    </span>
                    <span className="flex-1">{row.text}</span>
                    <Link to={row.to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-teal-ink hover:underline">
                      {row.linkLabel} <ArrowRight className="size-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="All clear" description="Nothing needs your attention right now." />
            )}
          </Section>

          <div className="grid gap-4 md:grid-cols-2">
            <Section title="Stock value by category" description="Quantity on hand × unit price">
              {stockChartData.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of stock value by category">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stockChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
                      <CartesianGrid vertical={false} stroke="var(--color-line)" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : `${Math.round(v / 1000)}k`)} />
                      <Tooltip {...chartTooltipStyle} formatter={(v) => [formatINR(Number(v)), 'Value']} />
                      <Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState compact title="No stock recorded" />
              )}
            </Section>

            <Section title="Purchase trend" description="Goods received / sent, last 6 months">
              {purchaseChartData.length ? (
                <div className="h-56" role="img" aria-label="Bar chart of purchase order spend by month">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={purchaseChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }} barCategoryGap="30%">
                      <CartesianGrid vertical={false} stroke="var(--color-line)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 100000 ? `${(v / 100000).toFixed(1)}L` : `${Math.round(v / 1000)}k`)} />
                      <Tooltip {...chartTooltipStyle} formatter={(v) => [formatINR(Number(v)), 'Spend']} />
                      <Bar dataKey="amount" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState compact title="No purchases recorded" />
              )}
            </Section>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Most consumed items" description="By quantity issued, all time">
            {s.mostConsumed.length ? (
              <ul className="divide-y divide-line">
                {s.mostConsumed.map((m) => (
                  <li key={m.name} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="truncate">{m.name}</span>
                    <span className="tabular font-medium">{formatNumber(m.qty)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No issues recorded" />
            )}
          </Section>

          <Section title="Assets by condition">
            {s.assetsByCondition.length ? (
              <ul className="divide-y divide-line">
                {s.assetsByCondition.map((a) => (
                  <li key={a.condition} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span>{a.condition}</span>
                    <span className="tabular font-medium">{formatNumber(a.count)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact title="No assets registered" />
            )}
            <Link to="/inventory/assets" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-teal-ink hover:underline">
              Open asset register <ArrowRight className="size-3.5" />
            </Link>
          </Section>
        </div>
      </div>
    </>
  );
}
