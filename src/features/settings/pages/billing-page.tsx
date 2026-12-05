import { Check } from 'lucide-react';

import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { KeyValueList, Section } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useBilling, useInvoices, useSettingsMutations, useUsage } from '@/features/settings/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { formatDate, formatINR } from '@/lib/format';

export function BillingPage() {
  const billing = useBilling();
  const usage = useUsage();
  const invoices = useInvoices();
  const m = useSettingsMutations();
  const canEdit = usePermissions().has('settings:edit_school');

  if (billing.isLoading || usage.isLoading) return <PageSkeleton />;
  const b = billing.data!;
  const u = usage.data!;
  const pct = (used: number, limit: number) => Math.min(100, Math.round((used / limit) * 100));

  return (
    <>
      <PageHeader eyebrow="Settings" title="Billing" description={`You are on the ${b.plan} plan, renewing ${formatDate(b.renewalDate)}.`} />
      <StatGrid className="mb-6">
        <StatCard label="Plan" value={b.plan} hint={`${formatINR(b.pricePerStudentPerYear)}/student/year`} />
        <StatCard label="Students" value={`${u.students} / ${b.studentsLimit}`} tone={pct(u.students, b.studentsLimit) > 90 ? 'warning' : 'default'} />
        <StatCard label="Staff accounts" value={`${u.staff} / ${b.staffLimit}`} />
        <StatCard label="SMS this month" value={u.smsUsed.toLocaleString('en-IN')} hint={`${b.smsCreditsIncluded.toLocaleString('en-IN')} included`} />
      </StatGrid>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Usage against limits">
          <div className="space-y-4">
            {[
              ['Students', u.students, b.studentsLimit],
              ['Staff accounts', u.staff, b.staffLimit],
              ['Branches', u.branches, b.branchesLimit],
              ['Storage (GB)', b.storageUsedGb, b.storageGb],
            ].map(([label, used, limit]) => (
              <div key={label as string}>
                <div className="mb-1 flex justify-between text-sm"><span>{label}</span><span className="tabular text-muted-foreground">{used} / {limit}</span></div>
                <Progress value={pct(used as number, limit as number)} indicatorClassName={pct(used as number, limit as number) > 90 ? 'bg-destructive' : 'bg-navy'} />
              </div>
            ))}
          </div>
        </Section>
        <Section title="Add-ons">
          <div className="space-y-2">
            {b.addons.map((a) => (
              <div key={a.name} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
                <div><div className="font-medium">{a.name}</div><div className="text-xs text-muted-foreground">{formatINR(a.price)}/year</div></div>
                {canEdit ? <Switch checked={a.active} onCheckedChange={(v) => m.toggleAddon.mutate({ name: a.name, active: v })} /> : a.active ? <Check className="size-4 text-teal-ink" /> : null}
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section title="Invoices" className="mt-4">
        <Table>
          <TableHeader><TableRow><TableHead>Invoice</TableHead><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {(invoices.data ?? []).map((inv) => (
              <TableRow key={inv.id}>
                <TableCell className="font-medium">{inv.no}</TableCell>
                <TableCell>{formatDate(inv.date)}</TableCell>
                <TableCell>{inv.period}</TableCell>
                <TableCell className="text-right tabular">{formatINR(inv.amount)}</TableCell>
                <TableCell><StatusBadge status={inv.status} /></TableCell>
                <TableCell className="text-right">{inv.status !== 'Paid' && canEdit ? <Button size="sm" loading={m.payInvoice.isPending} onClick={() => m.payInvoice.mutate(inv.id)}>Pay now</Button> : null}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="Plan details" className="mt-4">
        <KeyValueList items={[
          { label: 'Plan', value: b.plan },
          { label: 'Price', value: `${formatINR(b.pricePerStudentPerYear)} per student per year` },
          { label: 'Renewal date', value: formatDate(b.renewalDate) },
          { label: 'SMS credits included', value: b.smsCreditsIncluded.toLocaleString('en-IN') },
        ]} />
      </Section>
    </>
  );
}
