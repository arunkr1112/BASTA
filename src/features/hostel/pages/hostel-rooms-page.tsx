import type { ColumnDef } from '@tanstack/react-table';
import { ArrowRightLeft, LogOut, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { AddBlockDialog } from '@/features/hostel/components/add-block-dialog';
import { AddRoomDialog } from '@/features/hostel/components/add-room-dialog';
import { AllotDialog } from '@/features/hostel/components/allot-dialog';
import { TransferDialog } from '@/features/hostel/components/transfer-dialog';
import { useHostelAllocations, useHostelBlocks, useHostelMutations, useHostelRooms } from '@/features/hostel/hooks';
import type { HostelAllocation, HostelRoom } from '@/features/hostel/types';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';

const ANY = '__any__';

export function HostelRoomsPage() {
  const perms = usePermissions();
  const canManage = perms.has('hostel:allot');
  const [blockFilter, setBlockFilter] = useState<string>();

  const blocks = useHostelBlocks();
  const rooms = useHostelRooms();
  const allocations = useHostelAllocations({ status: 'Active' });
  const studentsLookup = useStudentsLookup();
  const { inspectRoom, vacate } = useHostelMutations();

  const [allotOpen, setAllotOpen] = useState(false);
  const [allotRoomId, setAllotRoomId] = useState<string>();
  const [transferTarget, setTransferTarget] = useState<HostelAllocation | null>(null);
  const [vacateTarget, setVacateTarget] = useState<HostelAllocation | null>(null);
  const [addBlockOpen, setAddBlockOpen] = useState(false);
  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [addRoomBlockId, setAddRoomBlockId] = useState<string>();

  const blockById = useMemo(() => new Map((blocks.data ?? []).map((b) => [b.id, b])), [blocks.data]);

  const occupantsByRoom = useMemo(() => {
    const map = new Map<string, HostelAllocation[]>();
    for (const a of allocations.data ?? []) {
      const list = map.get(a.roomId) ?? [];
      list.push(a);
      map.set(a.roomId, list);
    }
    return map;
  }, [allocations.data]);

  const blockSummaries = useMemo(
    () =>
      (blocks.data ?? []).map((b) => {
        const blockRooms = (rooms.data ?? []).filter((r) => r.blockId === b.id);
        const capacity = blockRooms.reduce((a, r) => a + r.beds, 0);
        const occupied = blockRooms.reduce((a, r) => a + (occupantsByRoom.get(r.id)?.length ?? 0), 0);
        return { block: b, roomCount: blockRooms.length, capacity, occupied };
      }),
    [blocks.data, rooms.data, occupantsByRoom],
  );

  const filteredRooms = useMemo(() => (rooms.data ?? []).filter((r) => !blockFilter || r.blockId === blockFilter), [rooms.data, blockFilter]);

  const columns = useMemo<ColumnDef<HostelRoom>[]>(
    () => [
      {
        id: 'room',
        header: 'Room',
        accessorFn: (r) => r.number,
        cell: ({ row }) => (
          <div>
            <div className="font-medium">Room {row.original.number}</div>
            <div className="text-xs text-muted-foreground">{blockById.get(row.original.blockId)?.name ?? '—'} · Floor {row.original.floor}</div>
          </div>
        ),
      },
      {
        id: 'beds',
        header: 'Beds',
        accessorFn: (r) => occupantsByRoom.get(r.id)?.length ?? 0,
        cell: ({ row }) => {
          const occupied = occupantsByRoom.get(row.original.id)?.length ?? 0;
          const free = row.original.beds - occupied;
          return (
            <span className="tabular">
              {occupied} / {row.original.beds} {free === 0 ? <Badge variant="secondary" className="ml-1">Full</Badge> : <span className="text-xs text-muted-foreground">({free} free)</span>}
            </span>
          );
        },
        size: 130,
      },
      {
        id: 'occupants',
        header: 'Occupants',
        enableSorting: false,
        cell: ({ row }) => {
          const list = occupantsByRoom.get(row.original.id) ?? [];
          if (!list.length) return <span className="text-sm text-muted-foreground">Empty</span>;
          return (
            <ul className="space-y-1">
              {list.map((a) => (
                <li key={a.id} className="flex items-center gap-1.5 text-sm">
                  <span className="min-w-0 truncate">{studentsLookup.name(a.studentId)}</span>
                  {canManage ? (
                    <>
                      <Button variant="ghost" size="icon-sm" aria-label={`Transfer ${studentsLookup.name(a.studentId)}`} onClick={() => setTransferTarget(a)}>
                        <ArrowRightLeft className="size-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Vacate ${studentsLookup.name(a.studentId)}`} onClick={() => setVacateTarget(a)}>
                        <LogOut className="size-3.5" />
                      </Button>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          );
        },
      },
      {
        id: 'inspection',
        header: 'Inspection',
        cell: ({ row }) => {
          const r = row.original;
          return (
            <div className="flex items-center gap-2">
              <Switch
                checked={r.inspectionOk}
                disabled={!canManage || inspectRoom.isPending}
                onCheckedChange={(ok) => inspectRoom.mutate({ id: r.id, ok })}
                aria-label={`Mark room ${r.number} inspection ${r.inspectionOk ? 'pending' : 'done'}`}
              />
              <div>
                <StatusBadge status={r.inspectionOk ? 'OK' : 'Pending'} />
                {r.lastInspectedOn ? <div className="text-xs text-muted-foreground">{formatDate(r.lastInspectedOn)}</div> : null}
              </div>
            </div>
          );
        },
        size: 150,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const occupied = occupantsByRoom.get(row.original.id)?.length ?? 0;
          const free = row.original.beds - occupied;
          if (!canManage || free <= 0) return null;
          return (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setAllotRoomId(row.original.id);
                setAllotOpen(true);
              }}
            >
              Allot
            </Button>
          );
        },
        size: 100,
      },
    ],
    [blockById, occupantsByRoom, studentsLookup, canManage, inspectRoom],
  );

  if (blocks.isError || rooms.isError || allocations.isError) {
    return (
      <ErrorState
        onRetry={() => {
          void blocks.refetch();
          void rooms.refetch();
          void allocations.refetch();
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Hostel"
        title="Rooms & Allocation"
        description="Blocks, rooms, occupancy and inspections."
        actions={
          canManage ? (
            <>
              <Button variant="outline" onClick={() => setAddBlockOpen(true)}>
                <Plus /> Add block
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setAddRoomBlockId(blockFilter);
                  setAddRoomOpen(true);
                }}
              >
                <Plus /> Add room
              </Button>
              <Button
                onClick={() => {
                  setAllotRoomId(undefined);
                  setAllotOpen(true);
                }}
                data-testid="open-allot"
              >
                <Plus /> Allot student
              </Button>
            </>
          ) : null
        }
      />

      <Section title="Blocks" description="Capacity and current occupancy per block." className="mb-6">
        {blockSummaries.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {blockSummaries.map(({ block, roomCount, capacity, occupied }) => (
              <div key={block.id} className="rounded-2xl border border-line bg-card p-4" data-testid={`block-card-${block.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">{block.name}</div>
                    <div className="text-xs text-muted-foreground">Warden: {block.wardenName}</div>
                  </div>
                  <Badge variant={block.type === 'Boys' ? 'info' : 'secondary'}>{block.type}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{roomCount} rooms</span>
                  <span className="tabular">{occupied} / {capacity} beds</span>
                </div>
                <Progress value={capacity ? Math.round((occupied / capacity) * 100) : 0} className="mt-1.5" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No blocks yet. Add one to get started.</p>
        )}
      </Section>

      <Section
        title="Rooms"
        description="Every room across the hostel, with current occupants and inspection status."
        actions={
          <Select value={blockFilter ?? ANY} onValueChange={(v) => setBlockFilter(v === ANY ? undefined : v)}>
            <SelectTrigger className="w-[180px]" aria-label="Filter by block">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>All blocks</SelectItem>
              {(blocks.data ?? []).map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      >
        <DataTable
          columns={columns}
          data={filteredRooms}
          loading={rooms.isLoading || allocations.isLoading}
          searchable={false}
          getRowId={(r) => r.id}
          emptyTitle="No rooms"
          emptyDescription="Add a room to this block to get started."
          testId="rooms-table"
        />
      </Section>

      <AllotDialog open={allotOpen} onOpenChange={setAllotOpen} defaultRoomId={allotRoomId} />
      <TransferDialog open={!!transferTarget} onOpenChange={(v) => !v && setTransferTarget(null)} allocation={transferTarget} />
      <AddBlockDialog open={addBlockOpen} onOpenChange={setAddBlockOpen} />
      <AddRoomDialog open={addRoomOpen} onOpenChange={setAddRoomOpen} defaultBlockId={addRoomBlockId} />
      <ConfirmDialog
        open={!!vacateTarget}
        onOpenChange={(v) => !v && setVacateTarget(null)}
        title="Vacate this room?"
        description={vacateTarget ? `${studentsLookup.name(vacateTarget.studentId)} will be marked as vacated. This can't be undone.` : undefined}
        confirmLabel="Vacate"
        destructive
        loading={vacate.isPending}
        onConfirm={async () => {
          if (vacateTarget) await vacate.mutateAsync(vacateTarget.id);
        }}
      />
    </>
  );
}
