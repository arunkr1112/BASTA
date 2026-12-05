import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useHostelAllocations, useHostelBlocks, useHostelMutations, useHostelRooms } from '@/features/hostel/hooks';
import { emptyTransferForm, transferFormSchema, type TransferFormValues } from '@/features/hostel/schemas';
import type { HostelAllocation } from '@/features/hostel/types';
import { useStudentsLookup } from '@/features/students/hooks';

function blockMatchesGender(blockType: 'Boys' | 'Girls' | undefined, gender: 'Female' | 'Male' | 'Other'): boolean {
  if (!blockType) return false;
  if (gender === 'Other') return true;
  return (gender === 'Male' && blockType === 'Boys') || (gender === 'Female' && blockType === 'Girls');
}

interface TransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allocation: HostelAllocation | null;
}

/** Move an active boarder to a different room with a free bed in a matching-gender block. */
export function TransferDialog({ open, onOpenChange, allocation }: TransferDialogProps) {
  const blocks = useHostelBlocks();
  const rooms = useHostelRooms();
  const allocations = useHostelAllocations({ status: 'Active' });
  const studentsLookup = useStudentsLookup();
  const { transfer } = useHostelMutations();

  const form = useForm<z.input<typeof transferFormSchema>, unknown, TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: emptyTransferForm,
  });

  useEffect(() => {
    if (open) form.reset(emptyTransferForm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allocation?.id]);

  const blockById = useMemo(() => new Map((blocks.data ?? []).map((b) => [b.id, b])), [blocks.data]);
  const currentRoom = useMemo(() => (rooms.data ?? []).find((r) => r.id === allocation?.roomId), [rooms.data, allocation]);
  const student = studentsLookup.get(allocation?.studentId);

  const occupiedByRoom = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of allocations.data ?? []) map.set(a.roomId, (map.get(a.roomId) ?? 0) + 1);
    return map;
  }, [allocations.data]);

  const eligibleRooms = useMemo(() => {
    if (!student || !allocation) return [];
    return (rooms.data ?? []).filter((r) => {
      if (r.id === allocation.roomId) return false;
      const free = r.beds - (occupiedByRoom.get(r.id) ?? 0);
      return free > 0 && blockMatchesGender(blockById.get(r.blockId)?.type, student.gender);
    });
  }, [rooms.data, occupiedByRoom, blockById, student, allocation]);

  if (!allocation) return null;

  const submit = async (v: TransferFormValues) => {
    await transfer.mutateAsync({ allocationId: allocation.id, roomId: v.roomId });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer room</DialogTitle>
          <DialogDescription>
            {student?.name ?? 'This boarder'} is currently in {blockById.get(currentRoom?.blockId ?? '')?.name ?? '—'} · Room {currentRoom?.number ?? '—'}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="transfer-form">
            <FormField
              control={form.control}
              name="roomId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New room</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="transfer-room-select">
                        <SelectValue placeholder="Select a room" />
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
                  {eligibleRooms.length === 0 ? <p className="text-xs text-muted-foreground">No other rooms with a free bed match this student&apos;s gender.</p> : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={transfer.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={transfer.isPending} data-testid="transfer-submit">
                Transfer
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
