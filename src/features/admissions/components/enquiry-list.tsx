import type { ColumnDef } from '@tanstack/react-table';
import { Download, Globe } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { useEnquiries } from '@/features/admissions/hooks';
import { isFollowUpDue, isFollowUpOverdue, sourceVariant } from '@/features/admissions/stages';
import { ENQUIRY_SOURCES, ENQUIRY_STAGES, type Enquiry, type EnquiryStage } from '@/features/admissions/types';
import { ClassSelect } from '@/features/shared/components/class-section-select';
import { downloadCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const ANY = '__any__';

interface EnquiryListProps {
  onOpen: (enquiry: Enquiry) => void;
}

export function EnquiryList({ onOpen }: EnquiryListProps) {
  const perms = usePermissions();
  const lookup = useAcademicsLookup();
  const [stage, setStage] = useState<EnquiryStage>();
  const [classId, setClassId] = useState<string>();
  const [source, setSource] = useState<Enquiry['source']>();
  const [followUpDue, setFollowUpDue] = useState(false);

  const enquiries = useEnquiries({ stage, classId, source, followUpDue });

  const columns = useMemo<ColumnDef<Enquiry>[]>(
    () => [
      { accessorKey: 'enquiryNo', header: 'Enquiry no', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>, size: 110 },
      {
        accessorKey: 'childName',
        header: 'Child',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span className="font-medium">{row.original.childName}</span>
            {row.original.onlineApplication ? <Globe className="size-3.5 text-teal-ink" aria-label="Online application" /> : null}
          </div>
        ),
      },
      { id: 'class', header: 'Class', accessorFn: (e) => lookup.className(e.classId), size: 100 },
      {
        id: 'parent',
        header: 'Parent',
        accessorFn: (e) => `${e.parentName} ${e.mobile}`,
        cell: ({ row }) => (
          <div className="text-sm">
            <div>{row.original.parentName}</div>
            <div className="text-xs text-muted-foreground">{row.original.mobile}</div>
          </div>
        ),
      },
      { accessorKey: 'source', header: 'Source', cell: ({ getValue }) => <Badge variant={sourceVariant[getValue<Enquiry['source']>()]}>{getValue<string>()}</Badge>, size: 110 },
      { accessorKey: 'stage', header: 'Stage', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      { accessorKey: 'enquiredOn', header: 'Enquired', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      {
        accessorKey: 'followUpOn',
        header: 'Follow-up',
        cell: ({ row }) => {
          const e = row.original;
          if (!e.followUpOn) return <span className="text-muted-foreground">—</span>;
          const overdue = isFollowUpOverdue(e);
          const due = isFollowUpDue(e);
          return <span className={cn(overdue && 'font-medium text-destructive', due && !overdue && 'font-medium text-amber-ink')}>{formatDate(e.followUpOn)}</span>;
        },
        size: 110,
      },
    ],
    [lookup],
  );

  const exportCsv = () => {
    downloadCsv(
      'enquiries',
      ['Enquiry no', 'Child', 'Class', 'DOB', 'Gender', 'Parent', 'Mobile', 'Email', 'Source', 'Stage', 'Enquired on', 'Follow-up', 'Online', 'Documents complete', 'Test score'],
      (enquiries.data ?? []).map((e) => [
        e.enquiryNo,
        e.childName,
        lookup.className(e.classId),
        e.dob,
        e.gender,
        e.parentName,
        e.mobile,
        e.email,
        e.source,
        e.stage,
        e.enquiredOn,
        e.followUpOn,
        e.onlineApplication ? 'Yes' : 'No',
        e.documentsComplete ? 'Yes' : 'No',
        e.testScore,
      ]),
    );
  };

  return (
    <DataTable
      columns={columns}
      data={enquiries.data ?? []}
      loading={enquiries.isLoading}
      searchPlaceholder="Search child, parent, mobile or enquiry no"
      onRowClick={onOpen}
      getRowId={(e) => e.id}
      emptyTitle="No enquiries match"
      emptyDescription="Try clearing the filters or create a new enquiry."
      testId="enquiries-table"
      initialSorting={[{ id: 'enquiredOn', desc: true }]}
      toolbar={
        <>
          <Select value={stage ?? ANY} onValueChange={(v) => setStage(v === ANY ? undefined : (v as EnquiryStage))}>
            <SelectTrigger className="w-[140px]" aria-label="Stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All stages</SelectItem>
              {ENQUIRY_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ClassSelect value={classId} onChange={setClassId} allowAll />
          <Select value={source ?? ANY} onValueChange={(v) => setSource(v === ANY ? undefined : (v as Enquiry['source']))}>
            <SelectTrigger className="w-[140px]" aria-label="Source">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All sources</SelectItem>
              {ENQUIRY_SOURCES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch id="follow-up-due" checked={followUpDue} onCheckedChange={setFollowUpDue} data-testid="follow-up-due" />
            <Label htmlFor="follow-up-due" className="font-normal">
              Follow-up due
            </Label>
          </div>
          {perms.has('admissions:report') ? (
            <Button variant="outline" size="sm" onClick={exportCsv} disabled={!enquiries.data?.length} data-testid="export-enquiries">
              <Download /> CSV
            </Button>
          ) : null}
        </>
      }
    />
  );
}
