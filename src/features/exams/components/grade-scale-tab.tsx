import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';

import { ErrorState } from '@/components/error-state';
import { TableSkeleton } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { NumberInput } from '@/features/exams/components/number-input';
import { useExamsMutations, useGrades } from '@/features/exams/hooks';
import { gradeScaleFormSchema, validateGradeBands, type GradeScaleFormValues } from '@/features/exams/schemas';
import type { GradeBand } from '@/features/exams/types';

export function GradeScaleTab() {
  const grades = useGrades();
  if (grades.isError) return <ErrorState onRetry={() => grades.refetch()} />;
  if (grades.isLoading || !grades.data) return <TableSkeleton cols={5} rows={8} />;
  // Remount on every refetch so the form baseline always matches the saved scale.
  return <GradeScaleForm key={grades.dataUpdatedAt} bands={grades.data} />;
}

function GradeScaleForm({ bands }: { bands: GradeBand[] }) {
  const perms = usePermissions();
  const editable = perms.has('exams:create');
  const { updateGrades } = useExamsMutations();
  const form = useForm<GradeScaleFormValues>({
    resolver: zodResolver(gradeScaleFormSchema),
    defaultValues: { bands: [...bands].sort((a, b) => b.min - a.min) },
    mode: 'onChange',
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'bands' });
  const live = useWatch({ control: form.control, name: 'bands' });
  const issues = validateGradeBands(live ?? []);
  const dirty = form.formState.isDirty;

  const submit = async (values: GradeScaleFormValues) => {
    const sorted = [...values.bands].sort((a, b) => b.min - a.min).map((b) => ({ ...b, grade: b.grade.trim().toUpperCase(), description: b.description.trim() }));
    await updateGrades.mutateAsync(sorted);
  };

  const addBand = () => {
    const lowest = (live ?? []).reduce((m, b) => (Number.isFinite(b.min) ? Math.min(m, b.min) : m), 101);
    append({ grade: '', min: 0, max: Math.max(0, lowest - 1), description: '', points: 0 });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="flex flex-col gap-4" data-testid="grade-scale-form">
        <p className="text-sm text-muted-foreground">
          Bands are matched on the rounded subject percentage. They must not overlap and must cover 0–100% without gaps.
          {editable ? '' : ' You can view the scale but not change it.'}
        </p>

        <div className="overflow-x-auto rounded-xl border border-line">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-24">Grade</TableHead>
                <TableHead className="w-28">Min %</TableHead>
                <TableHead className="w-28">Max %</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-28">Points</TableHead>
                {editable ? <TableHead className="w-12" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((f, i) => (
                <TableRow key={f.id}>
                  <TableCell className="align-top">
                    <FormField
                      control={form.control}
                      name={`bands.${i}.grade`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input {...field} aria-label={`Grade label row ${i + 1}`} className="h-8 w-20 font-medium uppercase" maxLength={4} disabled={!editable} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="align-top">
                    <FormField
                      control={form.control}
                      name={`bands.${i}.min`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={100} step={1} aria-label={`Minimum percent row ${i + 1}`} className="h-8 w-24" disabled={!editable} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="align-top">
                    <FormField
                      control={form.control}
                      name={`bands.${i}.max`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={100} step={1} aria-label={`Maximum percent row ${i + 1}`} className="h-8 w-24" disabled={!editable} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="align-top">
                    <FormField
                      control={form.control}
                      name={`bands.${i}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input {...field} aria-label={`Description row ${i + 1}`} className="h-8 min-w-40" maxLength={40} disabled={!editable} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  <TableCell className="align-top">
                    <FormField
                      control={form.control}
                      name={`bands.${i}.points`}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={10} step={0.5} aria-label={`Grade points row ${i + 1}`} className="h-8 w-24" disabled={!editable} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TableCell>
                  {editable ? (
                    <TableCell className="align-top">
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove row ${i + 1}`} onClick={() => remove(i)} disabled={fields.length <= 1}>
                        <Trash2 className="text-destructive" />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div role="status" aria-live="polite" data-testid="grade-scale-issues">
          {issues.length ? (
            <ul className="flex flex-col gap-1 rounded-lg border border-amber-ink/20 bg-amber-soft px-3 py-2 text-sm text-amber-ink">
              {issues.map((msg) => (
                <li key={msg} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{msg}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-teal-ink">
              <CheckCircle2 className="size-4" aria-hidden /> Scale covers 0–100% with no overlaps.
            </p>
          )}
        </div>

        {editable ? (
          <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button type="button" variant="outline" size="sm" onClick={addBand}>
              <Plus /> Add band
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={() => form.reset()} disabled={!dirty || updateGrades.isPending}>
                Reset
              </Button>
              <Button type="submit" loading={updateGrades.isPending} disabled={!dirty || issues.length > 0} data-testid="grade-scale-save">
                <Save /> Save grade scale
              </Button>
            </div>
          </div>
        ) : null}
      </form>
    </Form>
  );
}
