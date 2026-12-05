import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAdmissionsMutations } from '@/features/admissions/hooks';
import { stageMoveSchema, type StageMoveValues } from '@/features/admissions/schemas';
import { MANUAL_STAGES } from '@/features/admissions/stages';
import type { Enquiry, EnquiryStage } from '@/features/admissions/types';

interface StageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enquiry: Enquiry;
  /** Stage pre-selected when the dialog opens. */
  initialStage: EnquiryStage;
  /** Lock the stage (used by "Mark lost"). */
  lockStage?: boolean;
}

export function StageDialog({ open, onOpenChange, enquiry, initialStage, lockStage }: StageDialogProps) {
  const { moveStage } = useAdmissionsMutations();
  const form = useForm<StageMoveValues>({
    resolver: zodResolver(stageMoveSchema),
    defaultValues: { stage: initialStage, note: '' },
  });
  const lost = lockStage && initialStage === 'Lost';

  const submit = async (v: StageMoveValues) => {
    await moveStage.mutateAsync({ id: enquiry.id, stage: v.stage, note: v.note.trim() || undefined });
    form.reset({ stage: initialStage, note: '' });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) form.reset({ stage: initialStage, note: '' });
        onOpenChange(o);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{lost ? 'Mark enquiry as lost' : 'Move stage'}</DialogTitle>
          <DialogDescription>
            {lost
              ? `${enquiry.childName} will leave the pipeline. Record the reason so the team can learn from it.`
              : `${enquiry.enquiryNo} is currently at “${enquiry.stage}”. The change is added to the enquiry history.`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="stage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Stage</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={lockStage}>
                    <FormControl>
                      <SelectTrigger data-testid="stage-select">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {MANUAL_STAGES.map((s) => (
                        <SelectItem key={s} value={s} disabled={s === enquiry.stage}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!lockStage ? <FormDescription>“Admitted” is reached by admitting the student from the Offer made stage.</FormDescription> : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{lost ? 'Reason' : 'Note'}</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder={lost ? 'e.g. Chose a school closer to home' : 'Optional'} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" variant={lost ? 'destructive' : 'default'} loading={moveStage.isPending} data-testid="stage-submit">
                {lost ? 'Mark lost' : 'Move stage'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
