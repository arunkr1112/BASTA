import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-state';
import { Section } from '@/components/section';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { NumberInput } from '@/features/academics/components/structure-number-input';
import { useAcademicsLookup, useAcademicsMutations } from '@/features/academics/hooks';
import { ROOM_TYPES, emptyHouseForm, emptyRoomForm, houseFormSchema, roomFormSchema, type HouseFormValues, type RoomFormValues } from '@/features/academics/schemas';
import type { House, Room } from '@/features/academics/types';
import { useStudents } from '@/features/students/hooks';

interface HousesRoomsTabProps {
  canEdit: boolean;
}

export function StructureHousesRoomsTab({ canEdit }: HousesRoomsTabProps) {
  const { ready } = useAcademicsLookup();
  if (!ready) return <TableSkeleton cols={4} />;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <HousesCard canEdit={canEdit} />
      <RoomsCard canEdit={canEdit} />
    </div>
  );
}

function HousesCard({ canEdit }: { canEdit: boolean }) {
  const { houses } = useAcademicsLookup();
  const students = useStudents();
  const { createHouse, removeHouse } = useAcademicsMutations();
  const [removing, setRemoving] = useState<House>();
  const form = useForm<HouseFormValues>({ resolver: zodResolver(houseFormSchema), defaultValues: emptyHouseForm });

  const members = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of students.data ?? []) if (s.houseId) map.set(s.houseId, (map.get(s.houseId) ?? 0) + 1);
    return map;
  }, [students.data]);

  const submit = async (values: HouseFormValues) => {
    try {
      await createHouse.mutateAsync({ name: values.name, color: values.color });
      form.reset(emptyHouseForm);
    } catch {
      // Toasted by useRepoMutation.
    }
  };

  return (
    <Section title="Houses" description="Students are allotted to a house for sports and co-curricular activities.">
      <div className="space-y-4">
        {canEdit ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-wrap items-start gap-2" noValidate data-testid="house-form">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="min-w-40 flex-1">
                    <FormLabel className="sr-only">House name</FormLabel>
                    <FormControl>
                      <Input placeholder="House name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Colour</FormLabel>
                    <FormControl>
                      <Input type="color" className="h-10 w-14 cursor-pointer p-1" aria-label="House colour" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
              <Button type="submit" loading={createHouse.isPending} data-testid="add-house">
                <Plus /> Add
              </Button>
            </form>
          </Form>
        ) : null}

        {houses.length === 0 ? (
          <EmptyState compact title="No houses" description="Add houses such as Red, Blue, Green and Yellow." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line">
            <Table data-testid="houses-table">
              <TableHeader className="bg-paper-2/60">
                <TableRow className="hover:bg-transparent">
                  <TableHead>House</TableHead>
                  <TableHead className="w-24">Students</TableHead>
                  {canEdit ? <TableHead className="w-14" /> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {houses.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="inline-block size-3 rounded-full border border-line" style={{ backgroundColor: h.color }} aria-hidden />
                        <span className="font-medium">{h.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">{members.get(h.id) ?? 0}</TableCell>
                    {canEdit ? (
                      <TableCell>
                        <Button variant="ghost" size="icon-sm" aria-label={`Remove ${h.name} house`} onClick={() => setRemoving(h)}>
                          <Trash2 />
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove ${removing?.name ?? 'house'}?`}
        description={
          removing && (members.get(removing.id) ?? 0) > 0
            ? `${members.get(removing.id)} students are in this house. They will show no house until reassigned.`
            : 'This cannot be undone.'
        }
        confirmLabel="Remove house"
        destructive
        loading={removeHouse.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeHouse.mutateAsync(removing.id).catch(() => undefined);
        }}
      />
    </Section>
  );
}

function RoomsCard({ canEdit }: { canEdit: boolean }) {
  const { rooms, sections, sectionLabel } = useAcademicsLookup();
  const { createRoom, removeRoom } = useAcademicsMutations();
  const [removing, setRemoving] = useState<Room>();
  const form = useForm<RoomFormValues>({ resolver: zodResolver(roomFormSchema), defaultValues: emptyRoomForm });

  const usedBy = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of sections) if (s.roomId) map.set(s.roomId, [...(map.get(s.roomId) ?? []), sectionLabel(s.id)]);
    return map;
  }, [sections, sectionLabel]);

  const submit = async (values: RoomFormValues) => {
    try {
      await createRoom.mutateAsync({ name: values.name, type: values.type, capacity: values.capacity });
      form.reset(emptyRoomForm);
    } catch {
      // Toasted by useRepoMutation.
    }
  };

  return (
    <Section title="Rooms" description="Classrooms, labs and halls that sections and the timetable can be assigned to.">
      <div className="space-y-4">
        {canEdit ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-wrap items-start gap-2" noValidate data-testid="room-form">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="min-w-32 flex-1">
                    <FormLabel className="sr-only">Room name</FormLabel>
                    <FormControl>
                      <Input placeholder="Room name / number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="w-[130px]" aria-label="Room type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ROOM_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Capacity</FormLabel>
                    <FormControl>
                      <NumberInput className="w-24" placeholder="Seats" min={1} max={1000} aria-label="Capacity" value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" loading={createRoom.isPending} data-testid="add-room">
                <Plus /> Add
              </Button>
            </form>
          </Form>
        ) : null}

        {rooms.length === 0 ? (
          <EmptyState compact title="No rooms" description="Add rooms so sections and the timetable know where classes happen." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line">
            <Table data-testid="rooms-table">
              <TableHeader className="bg-paper-2/60">
                <TableRow className="hover:bg-transparent">
                  <TableHead>Room</TableHead>
                  <TableHead className="w-28">Type</TableHead>
                  <TableHead className="w-20">Seats</TableHead>
                  <TableHead>Used by</TableHead>
                  {canEdit ? <TableHead className="w-14" /> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rooms.map((r) => {
                  const users = usedBy.get(r.id) ?? [];
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.type} />
                      </TableCell>
                      <TableCell className="tabular-nums">{r.capacity}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{users.length ? users.join(', ') : '—'}</TableCell>
                      {canEdit ? (
                        <TableCell>
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove room ${r.name}`} onClick={() => setRemoving(r)}>
                            <Trash2 />
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        title={`Remove room ${removing?.name ?? ''}?`}
        description={
          removing && usedBy.get(removing.id)?.length
            ? `This room is assigned to ${usedBy.get(removing.id)!.join(', ')}. Those sections will show no room until reassigned.`
            : 'This cannot be undone.'
        }
        confirmLabel="Remove room"
        destructive
        loading={removeRoom.isPending}
        onConfirm={async () => {
          if (!removing) return;
          await removeRoom.mutateAsync(removing.id).catch(() => undefined);
        }}
      />
    </Section>
  );
}
