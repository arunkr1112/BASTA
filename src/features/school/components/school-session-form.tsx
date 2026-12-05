import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';

import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { NumberInput } from '@/features/academics/components/structure-number-input';
import { useSchoolMutations } from '@/features/school/hooks';
import { WEEKDAYS, emptyTerm, sessionFormSchema, sessionToForm, type SessionFormValues } from '@/features/school/schemas';
import type { SchoolProfile } from '@/features/school/types';
import { newId } from '@/lib/id';
import { cn } from '@/lib/utils';

interface SchoolSessionFormProps {
  school: SchoolProfile;
  canEdit: boolean;
}

export function SchoolSessionForm({ school, canEdit }: SchoolSessionFormProps) {
  const { update } = useSchoolMutations();
  const form = useForm<SessionFormValues>({ resolver: zodResolver(sessionFormSchema), defaultValues: sessionToForm(school), mode: 'onBlur', disabled: !canEdit });
  const terms = useFieldArray({ control: form.control, name: 'terms' });
  const watchedTerms = form.watch('terms');
  const total = watchedTerms.reduce((n, t) => n + (Number.isFinite(t.weightage) ? Number(t.weightage) : 0), 0);
  const termsError = form.formState.errors.terms?.root?.message ?? (typeof form.formState.errors.terms?.message === 'string' ? form.formState.errors.terms.message : undefined);

  const submit = async (values: SessionFormValues) => {
    try {
      await update.mutateAsync({ ...values, weeklyOff: [...values.weeklyOff].sort((a, b) => a - b) });
    } catch {
      // Toasted by useRepoMutation.
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="school-session-form">
        <Section title="Academic year" description="Drives fee schedules, attendance registers, exams and the year-end rollover.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name="academicYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Academic year</FormLabel>
                  <FormControl>
                    <Input placeholder="2026-27" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sessionStart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Session starts</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sessionEnd"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Session ends</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="financialYearStart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Financial year starts</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>Receipt numbering resets on this date.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Section>

        <Section title="Working week" description="Weekly offs are skipped in attendance and the timetable.">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto_auto]">
            <FormField
              control={form.control}
              name="weeklyOff"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weekly off</FormLabel>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1" role="group" aria-label="Weekly off days">
                    {WEEKDAYS.map((day, i) => {
                      const on = field.value.includes(i);
                      return (
                        <Label key={day} className={cn('cursor-pointer font-normal', !canEdit && 'cursor-default')}>
                          <Checkbox
                            checked={on}
                            disabled={!canEdit}
                            onCheckedChange={(v) => field.onChange(v === true ? [...field.value, i] : field.value.filter((d) => d !== i))}
                            aria-label={day}
                          />
                          {day.slice(0, 3)}
                        </Label>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="schoolStart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>School starts</FormLabel>
                  <FormControl>
                    <Input type="time" className="w-32" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="schoolEnd"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>School ends</FormLabel>
                  <FormControl>
                    <Input type="time" className="w-32" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="periodsPerDay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Periods / day</FormLabel>
                  <FormControl>
                    <NumberInput className="w-24" min={4} max={10} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} disabled={field.disabled} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Section>

        <Section
          title="Terms"
          description="Exams and report cards are grouped by term. Weightages must add up to 100."
          actions={
            canEdit ? (
              <Button type="button" variant="outline" size="sm" onClick={() => terms.append(emptyTerm(newId('term'), terms.fields.length + 1))} data-testid="add-term">
                <Plus /> Add term
              </Button>
            ) : undefined
          }
        >
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-line">
              <Table data-testid="terms-table">
                <TableHeader className="bg-paper-2/60">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="min-w-40">Term</TableHead>
                    <TableHead className="min-w-40">Starts</TableHead>
                    <TableHead className="min-w-40">Ends</TableHead>
                    <TableHead className="w-32">Weightage %</TableHead>
                    {canEdit ? <TableHead className="w-14" /> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {terms.fields.map((t, i) => (
                    <TableRow key={t.id} className="align-top">
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`terms.${i}.name`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="sr-only">Term name</FormLabel>
                              <FormControl>
                                <Input className="h-9" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`terms.${i}.startDate`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="sr-only">Start date</FormLabel>
                              <FormControl>
                                <Input type="date" className="h-9" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`terms.${i}.endDate`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="sr-only">End date</FormLabel>
                              <FormControl>
                                <Input type="date" className="h-9" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`terms.${i}.weightage`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="sr-only">Weightage</FormLabel>
                              <FormControl>
                                <NumberInput className="h-9 w-24" min={0} max={100} value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} disabled={field.disabled} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>
                      {canEdit ? (
                        <TableCell>
                          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove term ${i + 1}`} onClick={() => terms.remove(i)} disabled={terms.fields.length <= 1}>
                            <Trash2 />
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className={cn('font-medium', total === 100 ? 'text-teal-ink' : 'text-amber-ink')} data-testid="terms-total">
                Total weightage: {total}%{total === 100 ? '' : ` (needs ${100 - total > 0 ? `${100 - total} more` : `${total - 100} less`})`}
              </span>
              {termsError ? <span className="text-xs text-destructive">{termsError}</span> : null}
            </div>
          </div>
        </Section>

        {canEdit ? (
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => form.reset(sessionToForm(school))} disabled={!form.formState.isDirty || update.isPending}>
              Discard changes
            </Button>
            <Button type="submit" loading={update.isPending} disabled={!form.formState.isDirty} data-testid="school-session-submit">
              Save academic year
            </Button>
          </div>
        ) : null}
      </form>
    </Form>
  );
}
