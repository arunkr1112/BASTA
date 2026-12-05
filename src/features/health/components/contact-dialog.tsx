import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NumberInput } from '@/features/health/components/number-input';
import { useHealthMutations } from '@/features/health/hooks';
import { contactFormSchema, emptyContactForm, type ContactFormValues } from '@/features/health/schemas';
import type { EmergencyContact } from '@/features/health/types';

interface ContactDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: EmergencyContact;
  nextOrder: number;
}

/** Add or edit an emergency contact. */
export function ContactDialog({ open, onOpenChange, contact, nextOrder }: ContactDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{contact ? 'Edit contact' : 'Add emergency contact'}</DialogTitle>
          <DialogDescription>Shown on the emergency contacts list, in call order.</DialogDescription>
        </DialogHeader>
        {open ? (
          <ContactForm
            key={contact?.id ?? 'new'}
            contact={contact}
            nextOrder={nextOrder}
            onDone={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ContactForm({
  contact,
  nextOrder,
  onDone,
  onCancel,
}: {
  contact?: EmergencyContact;
  nextOrder: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { upsertContact } = useHealthMutations();

  const form = useForm<z.input<typeof contactFormSchema>, unknown, ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: contact
      ? { name: contact.name, role: contact.role, phone: contact.phone, available: contact.available, order: contact.order }
      : emptyContactForm(nextOrder),
  });

  const submit = async (v: ContactFormValues) => {
    await upsertContact.mutateAsync({ ...v, id: contact?.id });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="contact-form">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Full name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <FormControl>
                <Input placeholder="e.g. School nurse, Fire department" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 022-4000-1122" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="available"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Available</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 24x7, School hours" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="order"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Call order</FormLabel>
              <FormControl>
                <NumberInput value={field.value as number} onChange={field.onChange} min={1} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={upsertContact.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={upsertContact.isPending} data-testid="contact-submit">
            {contact ? 'Save changes' : 'Add contact'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
