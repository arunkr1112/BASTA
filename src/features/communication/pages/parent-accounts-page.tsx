import type { ColumnDef } from '@tanstack/react-table';
import { Download, Send, ShieldCheck, Smartphone, UserCheck, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { DemoNotice } from '@/components/section';
import { StatCard, StatGrid } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useCommunicationMutations, useParentAccounts } from '@/features/communication/hooks';
import type { ParentAccountRow } from '@/features/communication/types';
import { downloadCsv } from '@/lib/csv';
import { formatDate, formatNumber, formatPercent, maskPhone } from '@/lib/format';

const ANY = '__any__';
type Status = 'active' | 'inactive' | 'never' | 'no-consent';
const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'never', label: 'Never installed' },
  { value: 'no-consent', label: 'No consent' },
];

export function ParentAccountsPage() {
  const [status, setStatus] = useState<Status>();
  const rows = useParentAccounts({ status });
  const all = useParentAccounts();
  const { resendLogin, recordConsent } = useCommunicationMutations();

  const kpis = useMemo(() => {
    const data = all.data ?? [];
    const total = data.length;
    const installed = data.filter((r) => r.appInstalled).length;
    const consented = data.filter((r) => r.consentGiven).length;
    return {
      total,
      appInstalledPct: total ? Math.round((installed / total) * 100) : 0,
      consentPct: total ? Math.round((consented / total) * 100) : 0,
    };
  }, [all.data]);
  const activeCount = useParentAccounts({ status: 'active' }).data?.length ?? 0;
  const neverCount = useParentAccounts({ status: 'never' }).data?.length ?? 0;

  const columns = useMemo<ColumnDef<ParentAccountRow>[]>(
    () => [
      {
        id: 'parent',
        header: 'Parent',
        accessorFn: (r) => r.name,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium">{row.original.name}</div>
            {row.original.isPrimary ? <div className="text-xs text-muted-foreground">Primary guardian</div> : null}
          </div>
        ),
      },
      { accessorKey: 'relation', header: 'Relation', size: 100 },
      { id: 'mobile', header: 'Mobile', accessorFn: (r) => r.mobile, cell: ({ row }) => <span className="tabular">{maskPhone(row.original.mobile)}</span>, size: 120 },
      {
        id: 'student',
        header: 'Student',
        accessorFn: (r) => r.studentName,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate">{row.original.studentName}</div>
            <div className="text-xs text-muted-foreground">{row.original.classLabel}</div>
          </div>
        ),
      },
      {
        id: 'app',
        header: 'App',
        accessorFn: (r) => r.appInstalled,
        cell: ({ row }) => <Badge variant={row.original.appInstalled ? 'success' : 'secondary'}>{row.original.appInstalled ? 'Installed' : 'Not installed'}</Badge>,
        size: 110,
      },
      {
        id: 'lastLogin',
        header: 'Last login',
        accessorFn: (r) => r.lastLogin ?? '',
        cell: ({ row }) => (row.original.lastLogin ? formatDate(row.original.lastLogin) : <span className="text-muted-foreground">Never</span>),
        size: 110,
      },
      {
        id: 'consent',
        header: 'Consent',
        accessorFn: (r) => r.consentGiven,
        cell: ({ row }) => <Badge variant={row.original.consentGiven ? 'success' : 'warning'}>{row.original.consentGiven ? 'Given' : 'Pending'}</Badge>,
        size: 100,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        size: 160,
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="flex items-center justify-end gap-3" onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon-sm" aria-label={`Resend login SMS to ${r.name}`} title="Resend login SMS" onClick={() => resendLogin.mutate(r.guardianId)} disabled={resendLogin.isPending}>
                <Send />
              </Button>
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Switch checked={r.consentGiven} onCheckedChange={(v) => recordConsent.mutate({ guardianId: r.guardianId, given: v })} aria-label={`DPDP consent for ${r.name}`} />
              </label>
            </div>
          );
        },
      },
    ],
    [resendLogin, recordConsent],
  );

  const exportCsv = () =>
    downloadCsv(
      'parent-accounts',
      ['Parent', 'Relation', 'Mobile', 'Student', 'Class', 'App installed', 'Last login', 'Consent'],
      (rows.data ?? []).map((r) => [r.name, r.relation, maskPhone(r.mobile), r.studentName, r.classLabel, r.appInstalled ? 'Yes' : 'No', r.lastLogin ?? 'Never', r.consentGiven ? 'Given' : 'Pending']),
    );

  if (rows.isError) return <ErrorState onRetry={() => rows.refetch()} />;

  return (
    <>
      <PageHeader
        eyebrow="Parents & Communication"
        title="Parent Accounts"
        description="App adoption, login activity and DPDP consent status for every guardian."
      />

      <DemoNotice className="mb-4">Resending the login SMS and recording consent are simulated — no real message is sent and nothing leaves the browser.</DemoNotice>

      <StatGrid className="mb-6">
        <StatCard label="Guardians" value={formatNumber(kpis.total)} icon={Users} testId="stat-total" />
        <StatCard label="App installed" value={formatPercent(kpis.appInstalledPct)} icon={Smartphone} testId="stat-app-installed" />
        <StatCard label="Active (last 7 days)" value={formatNumber(activeCount)} icon={UserCheck} testId="stat-active" />
        <StatCard label="Never installed" value={formatNumber(neverCount)} tone={neverCount > 0 ? 'warning' : 'success'} icon={Smartphone} testId="stat-never" />
        <StatCard label="DPDP consent given" value={formatPercent(kpis.consentPct)} tone={kpis.consentPct < 100 ? 'warning' : 'success'} icon={ShieldCheck} testId="stat-consent" />
      </StatGrid>

      <DataTable
        columns={columns}
        data={rows.data ?? []}
        loading={rows.isLoading}
        searchPlaceholder="Search by name, mobile or student"
        getRowId={(r) => r.guardianId}
        emptyTitle="No guardians found"
        emptyDescription={status ? 'Nothing matches this filter.' : undefined}
        testId="parent-accounts-table"
        toolbar={
          <>
            <Select value={status ?? ANY} onValueChange={(v) => setStatus(v === ANY ? undefined : (v as Status))}>
              <SelectTrigger className="w-[160px]" aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All statuses</SelectItem>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={!rows.data?.length} data-testid="export-parents">
              <Download /> Export CSV
            </Button>
          </>
        }
      />
    </>
  );
}
