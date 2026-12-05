import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { StudentSearch } from '@/features/health/components/student-search';
import { useHealthMutations } from '@/features/health/hooks';
import { emptyIncidentForm, incidentFormSchema, type IncidentFormValues } from '@/features/health/schemas';
import { INCIDENT_TYPES } from '@/features/health/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import type { Student } from '@/features/students/types';
import { formatTime } from '@/lib/format';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

interface ReportIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SEVERITIES = incidentFormSchema.shape.severity.options;

/** Report a safety incident: type, location, what happened and who (if anyone) was involved. */
export function ReportIncidentDialog({ open, onOpenChange }: ReportIncidentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Report an incident</DialogTitle>
          <DialogDescription>Record what happened while it&apos;s fresh. You can add a follow-up later.</DialogDescription>
        </DialogHeader>
        {open ? <ReportIncidentForm onDone={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReportIncidentForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [student, setStudent] = useState<Student>();
  const [pickingStudent, setPickingStudent] = useState(false);
  const { reportIncident } = useHealthMutations();

  const form = useForm<z.input<typeof incidentFormSchema>, unknown, IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    defaultValues: emptyIncidentForm(DEMO_TODAY_ISO, formatTime(new Date())),
  });

  const selectStudent = (s: Student) => {
    setStudent(s);
    setPickingStudent(false);
    form.setValue('studentId', s.id);
  };

  const clearStudent = () => {
    setStudent(undefined);
    form.setValue('studentId', '');
  };

  const submit = async (v: IncidentFormValues) => {
    const { studentId, ...rest } = v;
    await reportIncident.mutateAsync({ ...rest, studentId: studentId || undefined });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4" noValidate data-testid="report-incident-form">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time</FormLabel>
                <FormControl>
                  <Input type="time" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="report-incident-type">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {INCIDENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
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
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Playground, Lab 2" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder="What happened?" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="severity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Severity</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="report-incident-severity">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormItem>
          <FormLabel>Student involved (optional)</FormLabel>
          {student ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper-2/40 p-3" data-testid="report-incident-student-card">
              <PersonCell name={student.name} sub={student.admissionNo} />
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove student" onClick={clearStudent}>
                <X />
              </Button>
            </div>
          ) : pickingStudent ? (
            <StudentSearch testId="report-incident-student-search" onSelect={selectStudent} />
          ) : (
            <Button type="button" variant="outline" onClick={() => setPickingStudent(true)}>
              Attach a student
            </Button>
          )}
        </FormItem>

        <FormField
          control={form.control}
          name="parentInformed"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border border-line px-3 py-2.5">
              <FormLabel className="cursor-pointer">Parent informed</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={reportIncident.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={reportIncident.isPending} data-testid="report-incident-submit">
            Report incident
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
