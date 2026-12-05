import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useStaffMutations } from '@/features/staff/hooks';
import { appraisalFormSchema, numberFromInput, numberValue, type AppraisalFormValues } from '@/features/staff/schemas';
import type { Appraisal } from '@/features/staff/types';

interface AppraisalDialogProps {
  appraisal: Appraisal | null;
  staffName: string;
  onClose: () => void;
}

function AppraisalForm({ appraisal, staffName, onClose }: { appraisal: Appraisal; staffName: string; onClose: () => void }) {
  const { updateAppraisal } = useStaffMutations();
  const form = useForm<AppraisalFormValues>({
    resolver: zodResolver(appraisalFormSchema),
    defaultValues: {
      rating: appraisal.rating ?? 0,
      incrementPct: appraisal.incrementPct ?? 0,
      selfReviewDone: appraisal.selfReviewDone,
      managerReviewDone: appraisal.managerReviewDone,
    },
  });

  const submit = async (v: AppraisalFormValues) => {
    await updateAppraisal.mutateAsync({ id: appraisal.id, patch: v });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Appraisal · {appraisal.cycle}</DialogTitle>
        <DialogDescription>{staffName}. Rating is on a 0–5 scale; the increment applies from the next payroll cycle.</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="appraisal-form">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating (0–5)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={5} step={0.5} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="incrementPct"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Increment (%)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={100} step={0.5} name={field.name} ref={field.ref} onBlur={field.onBlur} value={numberValue(field.value)} onChange={(e) => field.onChange(numberFromInput(e))} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="selfReviewDone"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <FormLabel className="font-normal">Self review done</FormLabel>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="managerReviewDone"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                  </FormControl>
                  <FormLabel className="font-normal">Manager review done</FormLabel>
                </FormItem>
              )}
            />
          </div>
          {appraisal.trainings.length ? (
            <div className="rounded-lg border border-line p-3 text-sm">
              <div className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Trainings</div>
              <ul className="space-y-0.5">
                {appraisal.trainings.map((t) => (
                  <li key={`${t.title}-${t.date}`} className="flex items-center justify-between gap-2">
                    <span>{t.title}</span>
                    <span className="text-xs text-muted-foreground">{t.certificateUploaded ? 'Certificate uploaded' : 'No certificate'}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={updateAppraisal.isPending} data-testid="appraisal-submit">
              Save appraisal
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </>
  );
}

/** Edit rating, increment and review status. Pass `appraisal: null` to close. */
export function AppraisalDialog({ appraisal, staffName, onClose }: AppraisalDialogProps) {
  return (
    <Dialog open={appraisal !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>{appraisal ? <AppraisalForm key={appraisal.id} appraisal={appraisal} staffName={staffName} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}
