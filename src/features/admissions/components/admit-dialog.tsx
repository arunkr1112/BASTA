import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useAdmissionsMutations } from '@/features/admissions/hooks';
import { admitSchema, type AdmitValues } from '@/features/admissions/schemas';
import type { Enquiry } from '@/features/admissions/types';

interface AdmitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  enquiry: Enquiry;
  onAdmitted?: (studentId: string) => void;
}

export function AdmitDialog({ open, onOpenChange, enquiry, onAdmitted }: AdmitDialogProps) {
  const { convert } = useAdmissionsMutations();
  const { className, sectionsOf } = useAcademicsLookup();
  const sections = sectionsOf(enquiry.classId);
  const form = useForm<AdmitValues>({
    resolver: zodResolver(admitSchema),
    defaultValues: { sectionId: sections[0]?.id ?? '' },
  });

  const submit = async (v: AdmitValues) => {
    const result = await convert.mutateAsync({ id: enquiry.id, sectionId: v.sectionId });
    onOpenChange(false);
    onAdmitted?.(result.studentId);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Admit {enquiry.childName}</DialogTitle>
          <DialogDescription>
            Creates the student and guardian records in {className(enquiry.classId)} and closes the enquiry as admitted.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="sectionId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Section</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="admit-section">
                        <SelectValue placeholder="Choose a section" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sections.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {className(enquiry.classId)}-{s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {sections.length ? 'Roll number and admission number are assigned automatically.' : 'No sections exist for this class yet. Add one under Academics first.'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={convert.isPending} disabled={!sections.length} data-testid="admit-submit">
                Admit student
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
