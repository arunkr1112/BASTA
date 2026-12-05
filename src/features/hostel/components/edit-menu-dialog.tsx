import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useHostelMutations } from '@/features/hostel/hooks';
import { emptyMenuEditForm, menuEditFormSchema, type MenuEditFormValues } from '@/features/hostel/schemas';
import type { MessMenu } from '@/features/hostel/types';

const DAY_LABELS: Record<number, string> = { 0: 'Sunday', 1: 'Monday', 2: 'Tuesday', 3: 'Wednesday', 4: 'Thursday', 5: 'Friday', 6: 'Saturday' };

interface EditMenuDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: number;
  menu: MessMenu | undefined;
}

/** Edit a single day's mess menu. */
export function EditMenuDialog({ open, onOpenChange, day, menu }: EditMenuDialogProps) {
  const { updateMenu } = useHostelMutations();
  const form = useForm<z.input<typeof menuEditFormSchema>, unknown, MenuEditFormValues>({
    resolver: zodResolver(menuEditFormSchema),
    defaultValues: emptyMenuEditForm,
  });

  useEffect(() => {
    if (open) {
      form.reset(
        menu
          ? { breakfast: menu.breakfast, lunch: menu.lunch, snacks: menu.snacks, dinner: menu.dinner }
          : emptyMenuEditForm,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, menu]);

  const submit = async (v: MenuEditFormValues) => {
    await updateMenu.mutateAsync({ day, patch: v });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit {DAY_LABELS[day] ?? 'day'}&apos;s menu</DialogTitle>
          <DialogDescription>Shown to boarders and used for mess attendance tracking.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="edit-menu-form">
            <FormField
              control={form.control}
              name="breakfast"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Breakfast</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lunch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lunch</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="snacks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Snacks</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dinner"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dinner</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={updateMenu.isPending}>
                Cancel
              </Button>
              <Button type="submit" loading={updateMenu.isPending} data-testid="edit-menu-submit">
                Save menu
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
