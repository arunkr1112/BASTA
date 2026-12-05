import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { EnquiryForm } from '@/features/admissions/components/enquiry-form';
import { useAdmissionsMutations } from '@/features/admissions/hooks';
import { emptyEnquiryForm, enquiryToForm, formToEnquiryPatch, type EnquiryFormValues } from '@/features/admissions/schemas';
import type { Enquiry } from '@/features/admissions/types';
import { todayISO } from '@/lib/format';
import { useSession } from '@/store/session';

interface EnquiryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided the dialog edits this enquiry; otherwise it creates a new one. */
  enquiry?: Enquiry;
  onSaved?: (enquiry: Enquiry) => void;
}

export function EnquiryFormDialog({ open, onOpenChange, enquiry, onSaved }: EnquiryFormDialogProps) {
  const { create, update } = useAdmissionsMutations();
  const user = useSession((s) => s.user);
  const editing = !!enquiry;

  const submit = async (values: EnquiryFormValues) => {
    const patch = formToEnquiryPatch(values);
    const saved = editing
      ? await update.mutateAsync({ id: enquiry.id, patch })
      : await create.mutateAsync({
          ...patch,
          enquiredOn: todayISO(),
          documentsComplete: false,
          assignedTo: user?.name,
        });
    onOpenChange(false);
    onSaved?.(saved);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${enquiry.enquiryNo}` : 'New enquiry'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Update the contact or class details. Stage changes are made from the enquiry page.' : 'Capture a walk-in, phone or website enquiry. A follow-up date keeps it in the queue.'}
          </DialogDescription>
        </DialogHeader>
        <EnquiryForm
          key={enquiry?.id ?? 'new'}
          defaultValues={enquiry ? enquiryToForm(enquiry) : emptyEnquiryForm}
          onSubmit={submit}
          submitting={create.isPending || update.isPending}
          submitLabel={editing ? 'Save changes' : 'Create enquiry'}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
