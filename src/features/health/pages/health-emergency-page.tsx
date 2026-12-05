import type { ColumnDef } from '@tanstack/react-table';
import { CalendarPlus, Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { BroadcastAlertDialog } from '@/features/health/components/broadcast-alert-dialog';
import { ContactDialog } from '@/features/health/components/contact-dialog';
import { RecordDrillDialog } from '@/features/health/components/record-drill-dialog';
import { ScheduleDrillDialog } from '@/features/health/components/schedule-drill-dialog';
import { useDrills, useEmergencyContacts, useHealthMutations } from '@/features/health/hooks';
import type { Drill, EmergencyContact } from '@/features/health/types';
import { formatDate } from '@/lib/format';

export function HealthEmergencyPage() {
  const perms = usePermissions();
  const canEdit = perms.has('health:incidents');

  const contacts = useEmergencyContacts();
  const drills = useDrills();
  const { removeContact } = useHealthMutations();

  const [contactDialog, setContactDialog] = useState<{ open: boolean; contact?: EmergencyContact }>({ open: false });
  const [removing, setRemoving] = useState<EmergencyContact>();
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [recordingDrill, setRecordingDrill] = useState<Drill>();

  const sortedContacts = useMemo(() => [...(contacts.data ?? [])].sort((a, b) => a.order - b.order), [contacts.data]);
  const sortedDrills = useMemo(() => [...(drills.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [drills.data]);

  const contactColumns = useMemo<ColumnDef<EmergencyContact>[]>(
    () => [
      { accessorKey: 'order', header: '#', size: 50 },
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'role', header: 'Role' },
      { accessorKey: 'phone', header: 'Phone', cell: ({ getValue }) => <a href={`tel:${getValue<string>()}`} className="font-medium text-teal-ink hover:underline">{getValue<string>()}</a> },
      { accessorKey: 'available', header: 'Available' },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: EmergencyContact } }) => (
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label="Edit contact" onClick={() => setContactDialog({ open: true, contact: row.original })}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Remove contact" onClick={() => setRemoving(row.original)}>
                    <Trash2 />
                  </Button>
                </div>
              ),
              size: 90,
            } satisfies ColumnDef<EmergencyContact>,
          ]
        : []),
    ],
    [canEdit],
  );

  const drillColumns = useMemo<ColumnDef<Drill>[]>(
    () => [
      { accessorKey: 'type', header: 'Type' },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue<string>()), size: 110 },
      { accessorKey: 'durationMins', header: 'Duration', cell: ({ getValue }) => (getValue<number>() ? `${getValue<number>()} min` : '—'), size: 100 },
      { accessorKey: 'participants', header: 'Participants' },
      { accessorKey: 'result', header: 'Result', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 120 },
      ...(canEdit
        ? [
            {
              id: 'actions',
              header: '',
              enableSorting: false,
              cell: ({ row }: { row: { original: Drill } }) =>
                row.original.result === 'Scheduled' ? (
                  <Button variant="outline" size="sm" onClick={() => setRecordingDrill(row.original)}>
                    Record result
                  </Button>
                ) : null,
              size: 140,
            } satisfies ColumnDef<Drill>,
          ]
        : []),
    ],
    [canEdit],
  );

  if (contacts.isError || drills.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void contacts.refetch();
          void drills.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Health & Safety"
        title="Emergency Contacts & Drills"
        description="Who to call in an emergency, and the school's drill readiness record."
        actions={
          canEdit ? (
            <Button variant="destructive" onClick={() => setBroadcastOpen(true)} data-testid="broadcast-alert-open">
              <Megaphone /> Broadcast emergency alert
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-4">
        <Section
          title="Emergency contacts"
          description="In call order."
          actions={
            canEdit ? (
              <Button size="sm" onClick={() => setContactDialog({ open: true })} data-testid="add-contact-open">
                <Plus /> Add contact
              </Button>
            ) : undefined
          }
        >
          <DataTable
            columns={contactColumns}
            data={sortedContacts}
            loading={contacts.isLoading}
            searchable={false}
            paginate={false}
            getRowId={(c) => c.id}
            emptyTitle="No emergency contacts yet"
            testId="contacts-table"
          />
        </Section>

        <Section
          title="Safety drills"
          description="Fire, earthquake, lockdown and first-aid drills."
          actions={
            canEdit ? (
              <Button size="sm" variant="outline" onClick={() => setScheduleOpen(true)} data-testid="schedule-drill-open">
                <CalendarPlus /> Schedule drill
              </Button>
            ) : undefined
          }
        >
          <DataTable
            columns={drillColumns}
            data={sortedDrills}
            loading={drills.isLoading}
            searchable={false}
            getRowId={(d) => d.id}
            emptyTitle="No drills scheduled yet"
            testId="drills-table"
          />
        </Section>
      </div>

      {canEdit ? (
        <>
          <ContactDialog
            open={contactDialog.open}
            onOpenChange={(open) => setContactDialog((s) => ({ ...s, open }))}
            contact={contactDialog.contact}
            nextOrder={(contacts.data?.length ?? 0) + 1}
          />
          <ConfirmDialog
            open={!!removing}
            onOpenChange={(open) => !open && setRemoving(undefined)}
            title="Remove this contact?"
            description={removing ? `${removing.name} will be removed from the emergency contacts list.` : undefined}
            destructive
            confirmLabel="Remove"
            loading={removeContact.isPending}
            onConfirm={() => removing && removeContact.mutate(removing.id)}
          />
          <BroadcastAlertDialog open={broadcastOpen} onOpenChange={setBroadcastOpen} />
          <ScheduleDrillDialog open={scheduleOpen} onOpenChange={setScheduleOpen} />
          <RecordDrillDialog drill={recordingDrill} onOpenChange={(open) => !open && setRecordingDrill(undefined)} />
        </>
      ) : null}
    </>
  );
}
