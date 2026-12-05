import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { REPORT_CATALOG } from '@/features/reports/components/report-catalog';
import { SCHEDULE_FORMATS, SCHEDULE_FREQUENCIES, emptyScheduledReportForm, scheduledReportFormSchema, type ScheduledReportFormValues } from '@/features/reports/schemas';

interface ScheduleReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (values: ScheduledReportFormValues) => void;
}

export function ScheduleReportDialog({ open, onOpenChange, onCreate }: ScheduleReportDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule new report</DialogTitle>
          <DialogDescription>Delivery is simulated in this demo — no email is actually sent.</DialogDescription>
        </DialogHeader>
        <ScheduleForm
          onDone={() => onOpenChange(false)}
          onCreate={onCreate}
        />
      </DialogContent>
    </Dialog>
  );
}

function ScheduleForm({ onDone, onCreate }: { onDone: () => void; onCreate: (values: ScheduledReportFormValues) => void }) {
  const form = useForm<ScheduledReportFormValues>({
    resolver: zodResolver(scheduledReportFormSchema),
    defaultValues: emptyScheduledReportForm,
    mode: 'onBlur',
  });

  const submit = (values: ScheduledReportFormValues) => {
    onCreate(values);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="schedule-report-form">
        <FormField
          control={form.control}
          name="reportId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Report</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a report" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {REPORT_CATALOG.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Frequency</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SCHEDULE_FREQUENCIES.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="format"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Format</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SCHEDULE_FORMATS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="recipients"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Recipients</FormLabel>
              <FormControl>
                <Input placeholder="principal@school.edu, accounts@school.edu" {...field} />
              </FormControl>
              <FormDescription>Comma-separated email addresses.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border border-line px-3 py-2">
              <div>
                <FormLabel>Active</FormLabel>
                <FormDescription>Starts sending on the next scheduled run.</FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Active" />
              </FormControl>
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" data-testid="schedule-report-submit">
            Schedule report
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
