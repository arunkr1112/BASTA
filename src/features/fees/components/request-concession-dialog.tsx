import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { StudentSearch } from '@/features/fees/components/student-search';
import { useConcessionTypes, useFeesMutations } from '@/features/fees/hooks';
import { emptyRequestConcessionForm, requestConcessionFormSchema, type RequestConcessionFormValues } from '@/features/fees/schemas';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudentsLookup } from '@/features/students/hooks';

interface RequestConcessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId?: string;
}

export function RequestConcessionDialog({ open, onOpenChange, studentId }: RequestConcessionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Request concession</DialogTitle>
          <DialogDescription>Auto-approved types apply immediately; others go to the approver’s queue.</DialogDescription>
        </DialogHeader>
        {open ? <RequestConcessionForm studentId={studentId} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function RequestConcessionForm({ studentId, onDone }: { studentId?: string; onDone: () => void }) {
  const types = useConcessionTypes();
  const students = useStudentsLookup();
  const lookup = useAcademicsLookup();
  const { requestConcession } = useFeesMutations();
  const form = useForm<RequestConcessionFormValues>({
    resolver: zodResolver(requestConcessionFormSchema),
    defaultValues: { ...emptyRequestConcessionForm, studentId: studentId ?? '' },
    mode: 'onBlur',
  });
  const picked = students.get(form.watch('studentId') || undefined);

  const submit = async (values: RequestConcessionFormValues) => {
    await requestConcession.mutateAsync({ studentId: values.studentId, concessionTypeId: values.concessionTypeId, note: values.note?.trim() || undefined });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid gap-4" noValidate data-testid="request-concession-form">
        <FormField
          control={form.control}
          name="studentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Student</FormLabel>
              {picked ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                  <PersonCell name={picked.name} sub={`${picked.admissionNo} · ${lookup.sectionLabel(picked.sectionId)}`} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => field.onChange('')}>Change</Button>
                </div>
              ) : (
                <StudentSearch onSelect={(s) => field.onChange(s.id)} limit={5} testId="concession-student-search" />
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="concessionTypeId"
          render={({ field }) => {
            const t = types.data?.find((x) => x.id === field.value);
            return (
              <FormItem>
                <FormLabel>Concession type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="concession-type-select"><SelectValue placeholder="Select a type" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {(types.data ?? []).map((ct) => (
                      <SelectItem key={ct.id} value={ct.id}>
                        {ct.name} · {ct.method === 'Percent' ? `${ct.value}%` : `₹${ct.value}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {t ? <FormDescription>{t.approver === 'Auto' ? 'Auto-approved on submit.' : `Needs approval from ${t.approver}.`}</FormDescription> : null}
                <FormMessage />
              </FormItem>
            );
          }}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note (optional)</FormLabel>
              <FormControl><Textarea placeholder="Supporting detail for the approver" {...field} value={field.value ?? ''} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
          <Button type="submit" loading={requestConcession.isPending} data-testid="request-concession-submit">Submit request</Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
