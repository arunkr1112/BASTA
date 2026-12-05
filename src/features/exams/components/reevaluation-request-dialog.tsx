import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { ExamSelect } from '@/features/exams/components/exam-select';
import { useExamsMutations } from '@/features/exams/hooks';
import { emptyReevaluationRequest, reevaluationRequestSchema, type ReevaluationRequestValues } from '@/features/exams/schemas';
import type { Exam } from '@/features/exams/types';
import { PersonCell } from '@/features/shared/components/person-cell';
import { useStudents } from '@/features/students/hooks';
import type { Student } from '@/features/students/types';

interface ReevaluationRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exams: Exam[];
}

export function ReevaluationRequestDialog({ open, onOpenChange, exams }: ReevaluationRequestDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Request re-evaluation</DialogTitle>
          <DialogDescription>Find the student, pick the subject and describe why the marks should be reviewed.</DialogDescription>
        </DialogHeader>
        {open ? <RequestForm exams={exams} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function RequestForm({ exams, onDone }: { exams: Exam[]; onDone: () => void }) {
  const { requestReevaluation } = useExamsMutations();
  const lookup = useAcademicsLookup();
  const allStudents = useStudents();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Student | null>(null);

  const defaultExamId = useMemo(() => [...exams].reverse().find((e) => e.status === 'Published')?.id ?? exams[0]?.id ?? '', [exams]);

  const form = useForm<ReevaluationRequestValues>({
    resolver: zodResolver(reevaluationRequestSchema),
    defaultValues: { ...emptyReevaluationRequest, examId: defaultExamId },
    mode: 'onBlur',
  });

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || selected) return [];
    return (allStudents.data ?? []).filter((s) => s.name.toLowerCase().includes(q) || s.admissionNo.toLowerCase().includes(q)).slice(0, 8);
  }, [search, selected, allStudents.data]);

  const subjectOptions = useMemo(() => {
    if (!selected) return [];
    const ids = new Set(lookup.mappings.filter((m) => m.sectionId === selected.sectionId).map((m) => m.subjectId));
    return lookup.subjects.filter((s) => s.type === 'Scholastic' && ids.has(s.id));
  }, [selected, lookup]);

  const submit = async (values: ReevaluationRequestValues) => {
    await requestReevaluation.mutateAsync(values);
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="grid gap-4" data-testid="reevaluation-request-form">
        <div className="grid gap-1.5">
          <Label>Exam</Label>
          <ExamSelect exams={exams} value={form.watch('examId')} onChange={(v) => form.setValue('examId', v, { shouldValidate: true })} />
          {form.formState.errors.examId ? <p className="text-xs text-destructive">{form.formState.errors.examId.message}</p> : null}
        </div>

        <FormField
          control={form.control}
          name="studentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Student</FormLabel>
              {selected ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                  <PersonCell name={selected.name} sub={`${selected.admissionNo} · Class ${lookup.sectionLabel(selected.sectionId)}`} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelected(null);
                      setSearch('');
                      field.onChange('');
                      form.setValue('subjectId', '');
                    }}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <>
                  <FormControl>
                    <Input placeholder="Search by name or admission no" value={search} onChange={(e) => setSearch(e.target.value)} autoComplete="off" />
                  </FormControl>
                  {matches.length ? (
                    <div className="max-h-48 overflow-y-auto rounded-lg border border-line">
                      {matches.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                          onClick={() => {
                            setSelected(s);
                            setSearch(s.name);
                            field.onChange(s.id);
                            form.setValue('subjectId', '');
                          }}
                        >
                          <PersonCell name={s.name} sub={`${s.admissionNo} · Class ${lookup.sectionLabel(s.sectionId)}`} />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="subjectId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Subject</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={!selected}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={selected ? 'Select subject' : 'Pick a student first'} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {subjectOptions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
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
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <Textarea rows={3} placeholder="Describe why these marks should be reviewed" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={requestReevaluation.isPending} data-testid="reevaluation-request-submit">
            Submit request
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
