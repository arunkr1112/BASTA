import type { ColumnDef } from '@tanstack/react-table';
import { CalendarPlus, CheckCircle2, ExternalLink, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable } from '@/components/data-table';
import { DemoNotice } from '@/components/section';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { OnlineClassDialog } from '@/features/academics/components/online-class-dialog';
import { StudyMaterialDialog } from '@/features/academics/components/study-material-dialog';
import { useAcademicsLookup, useAcademicsMutations, useOnlineClasses, useStudyMaterials } from '@/features/academics/hooks';
import type { OnlineClass, StudyMaterial } from '@/features/academics/types';
import { useStaffLookup } from '@/features/staff/hooks';
import { formatDate, formatTime } from '@/lib/format';

export function OnlineLearningPage() {
  const perms = usePermissions();
  const canEdit = perms.has('academics:edit');
  const lookup = useAcademicsLookup();
  const staff = useStaffLookup();

  const onlineClasses = useOnlineClasses();
  const materials = useStudyMaterials();
  const { updateOnlineClass, removeStudyMaterial } = useAcademicsMutations();

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [removeMaterialId, setRemoveMaterialId] = useState<string | null>(null);

  const classColumns = useMemo<ColumnDef<OnlineClass>[]>(
    () => [
      { id: 'subject', header: 'Subject', accessorFn: (c) => lookup.subjectName(c.subjectId) },
      { id: 'section', header: 'Section', accessorFn: (c) => lookup.sectionLabel(c.sectionId), size: 90 },
      { id: 'teacher', header: 'Teacher', accessorFn: (c) => staff.name(c.teacherId) },
      {
        id: 'when',
        header: 'Date & time',
        accessorFn: (c) => `${c.date}T${c.time}`,
        cell: ({ row }) => `${formatDate(row.original.date)}, ${formatTime(`${row.original.date}T${row.original.time}`)}`,
      },
      { accessorKey: 'platform', header: 'Platform', size: 130 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 100 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={row.original.link} target="_blank" rel="noreferrer">
                <ExternalLink /> Join
              </a>
            </Button>
            {canEdit && (row.original.status === 'Scheduled' || row.original.status === 'Live') ? (
              <Button
                size="sm"
                onClick={() => updateOnlineClass.mutate({ id: row.original.id, patch: { status: 'Completed' } })}
                disabled={updateOnlineClass.isPending}
              >
                <CheckCircle2 /> Mark completed
              </Button>
            ) : null}
          </div>
        ),
        size: 230,
      },
    ],
    [lookup, staff, canEdit, updateOnlineClass],
  );

  const materialColumns = useMemo<ColumnDef<StudyMaterial>[]>(
    () => [
      { accessorKey: 'title', header: 'Title' },
      { id: 'class', header: 'Class', accessorFn: (m) => lookup.className(m.classId), size: 100 },
      { id: 'subject', header: 'Subject', accessorFn: (m) => lookup.subjectName(m.subjectId) },
      { accessorKey: 'type', header: 'Type', size: 100 },
      { accessorKey: 'uploadedBy', header: 'Uploaded by' },
      { accessorKey: 'uploadedOn', header: 'Uploaded on', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'downloads', header: 'Downloads', size: 90 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) =>
          canEdit ? (
            <Button variant="ghost" size="icon-sm" className="text-destructive" aria-label={`Remove ${row.original.title}`} onClick={() => setRemoveMaterialId(row.original.id)}>
              <Trash2 />
            </Button>
          ) : null,
        size: 50,
      },
    ],
    [lookup, canEdit],
  );

  const removeTarget = (materials.data ?? []).find((m) => m.id === removeMaterialId) ?? null;

  return (
    <>
      <PageHeader eyebrow="Academics" title="Online Learning" description="Scheduled live classes and the study material shared with students." />

      <Tabs defaultValue="live">
        <TabsList>
          <TabsTrigger value="live">Live classes</TabsTrigger>
          <TabsTrigger value="material">Study material</TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          <DemoNotice>Join links open a simulated Google Meet / Zoom / Microsoft Teams room — no real video call is started.</DemoNotice>
          <div className="flex justify-end">
            {canEdit ? (
              <Button onClick={() => setScheduleOpen(true)} data-testid="schedule-class">
                <CalendarPlus /> Schedule class
              </Button>
            ) : null}
          </div>
          <DataTable
            columns={classColumns}
            data={onlineClasses.data ?? []}
            loading={onlineClasses.isLoading}
            getRowId={(c) => c.id}
            emptyTitle="No classes scheduled"
            testId="online-classes-table"
            initialSorting={[{ id: 'when', desc: false }]}
          />
        </TabsContent>

        <TabsContent value="material" className="space-y-4">
          <div className="flex justify-end">
            {canEdit ? (
              <Button onClick={() => setUploadOpen(true)} data-testid="upload-material">
                <Upload /> Upload material
              </Button>
            ) : null}
          </div>
          <DataTable
            columns={materialColumns}
            data={materials.data ?? []}
            loading={materials.isLoading}
            getRowId={(m) => m.id}
            emptyTitle="No material uploaded yet"
            testId="study-materials-table"
          />
        </TabsContent>
      </Tabs>

      <OnlineClassDialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} />
      <StudyMaterialDialog open={uploadOpen} onClose={() => setUploadOpen(false)} />

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveMaterialId(null)}
        title={`Remove "${removeTarget?.title}"?`}
        description="Students and parents will no longer see this material. This cannot be undone."
        confirmLabel="Remove material"
        destructive
        loading={removeStudyMaterial.isPending}
        onConfirm={async () => {
          if (removeTarget) await removeStudyMaterial.mutateAsync(removeTarget.id);
          setRemoveMaterialId(null);
        }}
      />
    </>
  );
}
