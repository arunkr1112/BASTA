import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StudentPicker } from '@/features/hostel/components/student-picker';
import { useHostelAllocations, useHostelBlocks, useHostelMutations, useHostelRooms } from '@/features/hostel/hooks';
import { allotFormSchema, emptyAllotForm, type AllotFormValues } from '@/features/hostel/schemas';
import { HOSTEL_PLANS, type HostelRoom } from '@/features/hostel/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import type { Student } from '@/features/students/types';

const PLAN_NAMES = Object.keys(HOSTEL_PLANS) as (keyof typeof HOSTEL_PLANS)[];

function blockMatchesGender(blockType: 'Boys' | 'Girls' | undefined, gender: Student['gender']): boolean {
  if (!blockType) return false;
  if (gender === 'Other') return true;
  return (gender === 'Male' && blockType === 'Boys') || (gender === 'Female' && blockType === 'Girls');
}

interface AllotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-select a room when the dialog is opened from a specific room's row. */
  defaultRoomId?: string;
}

/** Allot a boarder: search the student, pick an eligible room, pick a plan. */
export function AllotDialog({ open, onOpenChange, defaultRoomId }: AllotDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Allot a room</DialogTitle>
          <DialogDescription>Find the boarder, then pick a room in a block matching their gender with a free bed.</DialogDescription>
        </DialogHeader>
        {open ? <AllotForm key={defaultRoomId ?? 'new'} defaultRoomId={defaultRoomId} onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AllotForm({ defaultRoomId, onDone, onCancel }: { defaultRoomId?: string; onDone: () => void; onCancel: () => void }) {
  const [student, setStudent] = useState<Student>();
  const blocks = useHostelBlocks();
  const rooms = useHostelRooms();
  const allocations = useHostelAllocations({ status: 'Active' });
  const { allot } = useHostelMutations();

  const form = useForm<z.input<typeof allotFormSchema>, unknown, AllotFormValues>({
    resolver: zodResolver(allotFormSchema),
    defaultValues: { ...emptyAllotForm, roomId: defaultRoomId ?? '' },
  });

  const blockById = new Map((blocks.data ?? []).map((b) => [b.id, b]));
  const occupiedByRoom = new Map<string, number>();
  for (const a of allocations.data ?? []) occupiedByRoom.set(a.roomId, (occupiedByRoom.get(a.roomId) ?? 0) + 1);

  const roomsFor = (gender: Student['gender']): HostelRoom[] =>
    (rooms.data ?? []).filter((r) => {
      const free = r.beds - (occupiedByRoom.get(r.id) ?? 0);
      return free > 0 && blockMatchesGender(blockById.get(r.blockId)?.type, gender);
    });

  const eligibleRooms = student ? roomsFor(student.gender) : [];

  const selectStudent = (s: Student) => {
    setStudent(s);
    form.setValue('studentId', s.id);
    const eligible = roomsFor(s.gender);
    form.setValue('roomId', defaultRoomId && eligible.some((r) => r.id === defaultRoomId) ? defaultRoomId : '');
  };

  const submit = async (v: AllotFormValues) => {
    await allot.mutateAsync(v);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="allot-form">
        {student ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="allot-student-card">
            <PersonCell name={student.name} sub={`${student.admissionNo} · ${student.gender}`} />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Change student"
              onClick={() => {
                setStudent(undefined);
                form.setValue('studentId', '');
              }}
            >
              <X />
            </Button>
          </div>
        ) : (
          <StudentPicker testId="allot-student-picker" onSelect={selectStudent} />
        )}

        <FormField
          control={form.control}
          name="roomId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Room</FormLabel>
              <Select value={field.value} onValueChange={field.onChange} disabled={!student}>
                <FormControl>
                  <SelectTrigger data-testid="allot-room-select">
                    <SelectValue placeholder={student ? 'Select a room' : 'Select a student first'} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {eligibleRooms.map((r) => {
                    const free = r.beds - (occupiedByRoom.get(r.id) ?? 0);
                    return (
                      <SelectItem key={r.id} value={r.id}>
                        {blockById.get(r.blockId)?.name} · Room {r.number} · {free} free of {r.beds}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {student && eligibleRooms.length === 0 ? <p className="text-xs text-muted-foreground">No rooms with a free bed match this student&apos;s gender.</p> : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="plan"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plan</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="allot-plan-select">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PLAN_NAMES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p} · ₹{HOSTEL_PLANS[p]}/mo
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={allot.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={allot.isPending} disabled={!student} data-testid="allot-submit">
            Allot room
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
