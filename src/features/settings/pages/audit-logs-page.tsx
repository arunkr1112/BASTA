import type { ColumnDef } from '@tanstack/react-table';
import { Download, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuditEvents, useAuditModules } from '@/features/audit/hooks';
import type { AuditEvent } from '@/features/audit/types';
import { downloadCsv } from '@/lib/csv';
import { formatDateTime } from '@/lib/format';

const ALL = '__all__';

export function AuditLogsPage() {
  const [module, setModule] = useState<string>();
  const [sensitiveOnly, setSensitiveOnly] = useState(false);
  const events = useAuditEvents({ module, sensitiveOnly });
  const modules = useAuditModules();

  const columns = useMemo<ColumnDef<AuditEvent>[]>(
    () => [
      { accessorKey: 'at', header: 'When', cell: ({ getValue }) => <span className="whitespace-nowrap text-sm">{formatDateTime(getValue<string>())}</span>, size: 180 },
      { accessorKey: 'actor', header: 'Who', cell: ({ row }) => <div><div className="font-medium">{row.original.actor}</div><div className="text-xs text-muted-foreground capitalize">{row.original.role}</div></div> },
      { accessorKey: 'module', header: 'Module', cell: ({ getValue }) => <Badge variant="secondary">{getValue<string>()}</Badge>, size: 130 },
      { accessorKey: 'action', header: 'Action', cell: ({ row }) => <span className="font-medium">{row.original.action}{row.original.sensitive ? <ShieldAlert className="ml-1 inline size-3.5 text-amber-ink" /> : null}</span> },
      { accessorKey: 'detail', header: 'Detail', cell: ({ getValue }) => <span className="text-sm text-muted-foreground">{getValue<string>()}</span> },
      { id: 's', header: '', accessorFn: (e) => e.sensitive, cell: ({ row }) => (row.original.sensitive ? <StatusBadge status="Sensitive" /> : null), size: 90 },
    ],
    [],
  );

  const exportCsv = () =>
    downloadCsv('audit-log', ['When', 'Actor', 'Role', 'Module', 'Action', 'Detail', 'Sensitive'], (events.data ?? []).map((e) => [formatDateTime(e.at), e.actor, e.role, e.module, e.action, e.detail, e.sensitive ? 'Yes' : 'No']));

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Audit Logs"
        description="Every important action, with who did it and when. Sensitive actions (permission changes, data exports, deletions) are flagged."
        actions={<Button variant="outline" onClick={exportCsv} disabled={!events.data?.length}><Download /> Export</Button>}
      />
      <DataTable
        columns={columns}
        data={events.data ?? []}
        loading={events.isLoading}
        searchPlaceholder="Search actions, people, detail"
        getRowId={(e) => e.id}
        pageSize={25}
        testId="audit-table"
        toolbar={
          <>
            <Select value={module ?? ALL} onValueChange={(v) => setModule(v === ALL ? undefined : v)}>
              <SelectTrigger className="w-[160px]" aria-label="Module"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All modules</SelectItem>
                {(modules.data ?? []).map((mo) => <SelectItem key={mo} value={mo}>{mo}</SelectItem>)}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-2 text-sm"><Switch checked={sensitiveOnly} onCheckedChange={setSensitiveOnly} /> Sensitive only</label>
          </>
        }
      />
    </>
  );
}
