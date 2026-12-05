import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useSchoolMutations } from '@/features/school/hooks';
import { numberingFormSchema, type NumberingFormValues } from '@/features/school/schemas';
import type { SchoolProfile } from '@/features/school/types';
import { code } from '@/lib/id';

interface SchoolNumberingFormProps {
  school: SchoolProfile;
  canEdit: boolean;
}

export function SchoolNumberingForm({ school, canEdit }: SchoolNumberingFormProps) {
  const { update } = useSchoolMutations();
  const form = useForm<NumberingFormValues>({
    resolver: zodResolver(numberingFormSchema),
    defaultValues: { receiptPrefix: school.receiptPrefix, admissionPrefix: school.admissionPrefix },
    mode: 'onBlur',
    disabled: !canEdit,
  });
  const receipt = form.watch('receiptPrefix') || 'RCT';
  const admission = form.watch('admissionPrefix') || 'ADM';

  const submit = async (values: NumberingFormValues) => {
    try {
      await update.mutateAsync(values);
    } catch {
      // Toasted by useRepoMutation.
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="school-numbering-form">
        <Section title="Numbering" description="Prefixes for auto-generated numbers. Existing numbers are never renumbered; only new records use the new prefix.">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="receiptPrefix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fee receipt prefix</FormLabel>
                  <FormControl>
                    <Input maxLength={5} className="uppercase" {...field} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                  </FormControl>
                  <FormDescription>
                    Next receipt looks like <span className="font-mono">{code(receipt, 1042)}</span>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="admissionPrefix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Admission number prefix</FormLabel>
                  <FormControl>
                    <Input maxLength={5} className="uppercase" {...field} onChange={(e) => field.onChange(e.target.value.toUpperCase())} />
                  </FormControl>
                  <FormDescription>
                    New admissions look like <span className="font-mono">{code(admission, 2311)}</span>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Section>
        {canEdit ? (
          <div className="flex justify-end">
            <Button type="submit" loading={update.isPending} disabled={!form.formState.isDirty} data-testid="school-numbering-submit">
              Save numbering
            </Button>
          </div>
        ) : null}
      </form>
    </Form>
  );
}
