import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/hostel/components/number-input';
import { useHostelBlocks, useHostelMutations } from '@/features/hostel/hooks';
import { emptyRoomForm, roomFormSchema, type RoomFormValues } from '@/features/hostel/schemas';

interface AddRoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultBlockId?: string;
}

/** Create a new room inside a block. */
export function AddRoomDialog({ open, onOpenChange, defaultBlockId }: AddRoomDialogProps) {
  const blocks = useHostelBlocks();
  const { upsertRoom } = useHostelMutations();
  const form = useForm<z.input<typeof roomFormSchema>, unknown, RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: emptyRoomForm,
  });

  useEffect(() => {
    if (open) form.reset({ ...emptyRoomForm, blockId: defaultBlockId ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultBlockId]);

  const submit = async (v: RoomFormValues) => {
    await upsertRoom.mutateAsync({ ...v, inspectionOk: false });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add room</DialogTitle>
          <DialogDescription>New rooms start as not yet inspected.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="add-room-form">
            <FormField
              control={form.control}
              name="blockId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Block</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="add-room-block-select">
                        <SelectValue placeholder="Select a block" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(blocks.data ?? []).map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name} ({b.type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Room number</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 204" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="floor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Floor</FormLabel>
                    <FormControl>
                      <NumberInput value={field.value as number} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="beds"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Beds</FormLabel>
                    <FormControl>
                      <NumberInput value={field.value as number} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={upsertRoom.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={upsertRoom.isPending} data-testid="add-room-submit">
                Add room
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
