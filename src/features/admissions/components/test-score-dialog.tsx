import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAdmissionsMutations } from '@/features/admissions/hooks';
import { testScoreSchema, type TestScoreValues } from '@/features/admissions/schemas';
import type { Enquiry } from '@/features/admissions/types';

interface TestScoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enquiry: Enquiry;
}

export function TestScoreDialog({ open, onOpenChange, enquiry }: TestScoreDialogProps) {
  const { update } = useAdmissionsMutations();
  const form = useForm<TestScoreValues>({
    resolver: zodResolver(testScoreSchema),
    defaultValues: { testScore: enquiry.testScore !== undefined ? String(enquiry.testScore) : '' },
  });

  const submit = async (v: TestScoreValues) => {
    await update.mutateAsync({ id: enquiry.id, patch: { testScore: Number(v.testScore) } });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Record entrance test score</DialogTitle>
          <DialogDescription>Score out of 100 for {enquiry.childName}.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="testScore"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Score</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={100} step="1" inputMode="numeric" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={update.isPending} data-testid="test-score-submit">
                Save score
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
