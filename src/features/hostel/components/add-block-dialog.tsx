import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useHostelMutations } from '@/features/hostel/hooks';
import { blockFormSchema, emptyBlockForm, type BlockFormValues } from '@/features/hostel/schemas';

interface AddBlockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Create a new hostel block. */
export function AddBlockDialog({ open, onOpenChange }: AddBlockDialogProps) {
  const { upsertBlock } = useHostelMutations();
  const form = useForm<z.input<typeof blockFormSchema>, unknown, BlockFormValues>({
    resolver: zodResolver(blockFormSchema),
    defaultValues: emptyBlockForm,
  });

  useEffect(() => {
    if (open) form.reset(emptyBlockForm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async (v: BlockFormValues) => {
    await upsertBlock.mutateAsync(v);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add hostel block</DialogTitle>
          <DialogDescription>Create a new residential block before adding rooms to it.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="add-block-form">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Block name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Himalaya Block" {...field} />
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
                  <FormLabel>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Boys">Boys</SelectItem>
                      <SelectItem value="Girls">Girls</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="wardenName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Warden</FormLabel>
                  <FormControl>
                    <Input placeholder="Warden's name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={upsertBlock.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={upsertBlock.isPending} data-testid="add-block-submit">
                Add block
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
