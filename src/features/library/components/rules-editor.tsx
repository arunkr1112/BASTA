import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NumberInput } from '@/features/library/components/number-input';
import { useLibraryMutations } from '@/features/library/hooks';
import { libraryRulesFormSchema, rulesToForm, type LibraryRulesFormValues } from '@/features/library/schemas';
import type { LibraryRules } from '@/features/library/types';

interface RulesEditorProps {
  rules: LibraryRules;
  /** When false the form is rendered read-only. */
  canEdit: boolean;
}

/** Loan period, limits and fine policy. Keyed by the caller on `dataUpdatedAt` so it re-initialises after save. */
export function RulesEditor({ rules, canEdit }: RulesEditorProps) {
  const { updateRules } = useLibraryMutations();
  const form = useForm<LibraryRulesFormValues>({
    resolver: zodResolver(libraryRulesFormSchema),
    defaultValues: rulesToForm(rules),
    mode: 'onBlur',
    disabled: !canEdit,
  });
  const chargeMode = form.watch('lostBookCharge');

  const submit = async (values: LibraryRulesFormValues) => {
    await updateRules.mutateAsync(values);
  };

  const numberField = (name: keyof LibraryRulesFormValues, label: string, hint?: string, step = 1) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <NumberInput value={typeof field.value === 'number' ? field.value : undefined} onChange={field.onChange} onBlur={field.onBlur} disabled={field.disabled} min={0} step={step} />
          </FormControl>
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Section
      title="Library rules"
      description={canEdit ? 'Changes apply to new issues and returns from now on.' : 'Only staff with catalogue rights can change these rules.'}
      actions={
        canEdit ? (
          <Button type="submit" form="library-rules-form" loading={updateRules.isPending} disabled={!form.formState.isDirty} data-testid="rules-submit">
            <Save /> Save rules
          </Button>
        ) : null
      }
    >
      <Form {...form}>
        <form id="library-rules-form" onSubmit={form.handleSubmit(submit)} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-testid="library-rules-form">
          {numberField('loanDays', 'Loan period (days)')}
          {numberField('maxRenewals', 'Max renewals')}
          {numberField('maxBooksStudent', 'Student limit', 'Books a student may hold')}
          {numberField('maxBooksStaff', 'Staff limit', 'Books a staff member may hold')}
          {numberField('finePerDay', 'Fine per day (₹)')}
          {numberField('maxFine', 'Maximum fine (₹)', 'Cap per overdue loan')}
          <FormField
            control={form.control}
            name="lostBookCharge"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lost book charge</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} disabled={field.disabled}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Book price">Book price</SelectItem>
                    <SelectItem value="Fixed">Fixed amount</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {numberField('lostBookFixed', chargeMode === 'Fixed' ? 'Fixed charge (₹)' : 'Fallback charge (₹)', chargeMode === 'Fixed' ? undefined : 'Used when a book has no price')}
        </form>
      </Form>
    </Section>
  );
}
