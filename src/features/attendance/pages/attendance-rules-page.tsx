import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { ErrorState } from '@/components/error-state';
import { PageSkeleton } from '@/components/loading-state';
import { PageHeader } from '@/components/page-header';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { AttendanceNavActions } from '@/features/attendance/components/attendance-nav';
import { useAttendanceMutations, useAttendanceRules } from '@/features/attendance/hooks';
import { attendanceRulesFormSchema, rulesToForm, type AttendanceRulesFormInput, type AttendanceRulesFormValues } from '@/features/attendance/schemas';
import type { AttendanceRules } from '@/features/attendance/types';

export function AttendanceRulesPage() {
  const rules = useAttendanceRules();

  if (rules.isError) return <ErrorState onRetry={() => rules.refetch()} />;
  if (!rules.data) return <PageSkeleton />;

  return (
    <>
      <PageHeader
        eyebrow="Students"
        title="Attendance rules"
        description="Cut-off times, the minimum attendance target, parent alerts and how long teachers can edit a day after it has passed."
        breadcrumbs={[{ label: 'Attendance', to: '/attendance' }, { label: 'Rules' }]}
        actions={<AttendanceNavActions current="rules" />}
      />
      {/* Keyed on the saved rules so the form re-initialises after each successful save. */}
      <RulesForm key={rules.dataUpdatedAt} rules={rules.data} />
    </>
  );
}

function RulesForm({ rules }: { rules: AttendanceRules }) {
  const { updateRules } = useAttendanceMutations();
  const form = useForm<AttendanceRulesFormInput, unknown, AttendanceRulesFormValues>({
    resolver: zodResolver(attendanceRulesFormSchema),
    defaultValues: rulesToForm(rules),
    mode: 'onBlur',
  });

  const submit = async (values: AttendanceRulesFormValues) => {
    await updateRules.mutateAsync(values);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-6" noValidate data-testid="attendance-rules-form">
        <Section title="Marking" description="How attendance is captured each day.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name="mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Daily">Daily (once per day)</SelectItem>
                      <SelectItem value="Period-wise">Period-wise (every period)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>Period-wise marking is recorded by each subject teacher.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lateAfter"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Late after</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormDescription>Arrivals after this time are marked Late.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="halfDayAfter"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Half day after</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormDescription>Arrivals after this time count as Half day.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Section>

        <Section title="Targets & alerts" description="Thresholds that drive the chronic-absentee report and parent messaging.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name="minimumPercent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Minimum attendance (%)</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} max={100} inputMode="numeric" {...field} value={String(field.value ?? '')} />
                  </FormControl>
                  <FormDescription>Students below this are flagged as chronic absentees.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lockAfterDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Lock after (days)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} max={90} inputMode="numeric" {...field} value={String(field.value ?? '')} />
                  </FormControl>
                  <FormDescription>Days after which a marked day can no longer be edited. 0 disables locking.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notifyParentsOnAbsence"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start justify-between gap-3 rounded-lg border border-line p-3 sm:col-span-2 lg:col-span-1">
                  <div className="space-y-1">
                    <FormLabel>Notify parents on absence</FormLabel>
                    <FormDescription>Send an SMS/WhatsApp alert to the primary guardian when a student is marked Absent.</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Notify parents on absence" />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </Section>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => form.reset(rulesToForm(rules))} disabled={!form.formState.isDirty || updateRules.isPending}>
            Reset
          </Button>
          <Button type="submit" loading={updateRules.isPending} disabled={!form.formState.isDirty} data-testid="attendance-rules-save">
            <Save /> Save rules
          </Button>
        </div>
      </form>
    </Form>
  );
}
