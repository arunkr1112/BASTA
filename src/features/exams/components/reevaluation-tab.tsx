import { zodResolver } from '@hookform/resolvers/zod';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Plus, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

import { DataTable } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { usePermissions } from '@/features/access/hooks/use-permissions';
import { NumberInput } from '@/features/exams/components/number-input';
import { ReevaluationRequestDialog } from '@/features/exams/components/reevaluation-request-dialog';
import { useExamsMutations, useReevaluations } from '@/features/exams/hooks';
import { resolveReevaluationSchema, type ResolveReevaluationValues } from '@/features/exams/schemas';
import type { Exam, Reevaluation } from '@/features/exams/types';
import { useStudentsLookup } from '@/features/students/hooks';

export function ReevaluationTab({ exams }: { exams: Exam[] }) {
  const perms = usePermissions();
  const reevals = useReevaluations();
  const lookup = useAcademicsLookup();
  const students = useStudentsLookup();
  const [requestOpen, setRequestOpen] = useState(false);
  const [resolving, setResolving] = useState<Reevaluation | null>(null);

  const canResolve = perms.has('exams:publish');
  const canRequest = perms.has('exams:enter_marks');

  const columns = useMemo<ColumnDef<Reevaluation>[]>(
    () => [
      { id: 'exam', header: 'Exam', accessorFn: (r) => exams.find((e) => e.id === r.examId)?.name ?? r.examId },
      {
        id: 'student',
        header: 'Student',
        accessorFn: (r) => students.name(r.studentId),
        cell: ({ row }) => {
          const s = students.get(row.original.studentId);
          return (
            <div>
              <div className="font-medium">{s?.name ?? row.original.studentId}</div>
              <div className="text-xs text-muted-foreground">{s?.admissionNo}</div>
            </div>
          );
        },
      },
      { id: 'subject', header: 'Subject', accessorFn: (r) => lookup.subjectName(r.subjectId) },
      {
        id: 'reason',
        header: 'Reason',
        accessorFn: (r) => r.reason,
        cell: ({ getValue }) => <span className="line-clamp-2 block max-w-64 text-xs text-muted-foreground">{getValue<string>()}</span>,
      },
      { id: 'oldMarks', header: 'Old', accessorFn: (r) => r.oldMarks ?? '—', size: 70 },
      { id: 'newMarks', header: 'New', accessorFn: (r) => r.newMarks ?? '—', size: 70 },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />, size: 110 },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original;
          if (!canResolve || (r.status !== 'Requested' && r.status !== 'In review')) return null;
          return (
            <Button variant="outline" size="sm" onClick={() => setResolving(r)} data-testid={`resolve-${r.id}`}>
              Resolve
            </Button>
          );
        },
        size: 100,
      },
    ],
    [lookup, students, canResolve, exams],
  );

  const resolvingExam = resolving ? exams.find((e) => e.id === resolving.examId) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        {canRequest ? (
          <Button onClick={() => setRequestOpen(true)} data-testid="request-reevaluation">
            <Plus /> Request re-evaluation
          </Button>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        data={reevals.data ?? []}
        loading={reevals.isLoading}
        getRowId={(r) => r.id}
        paginate={false}
        searchPlaceholder="Search requests"
        emptyTitle="No re-evaluation requests"
        emptyDescription="Requests raised for a re-check of marks will appear here."
        testId="reevaluation-table"
      />

      <ReevaluationRequestDialog open={requestOpen} onOpenChange={setRequestOpen} exams={exams} />

      <ResolveDialog
        reevaluation={resolving}
        exam={resolvingExam}
        onOpenChange={(open) => {
          if (!open) setResolving(null);
        }}
      />
    </div>
  );
}

function ResolveDialog({ reevaluation, exam, onOpenChange }: { reevaluation: Reevaluation | null; exam?: Exam; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={reevaluation !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolve re-evaluation</DialogTitle>
          <DialogDescription>Confirm the outcome. Resolving with new marks updates the student&rsquo;s result immediately.</DialogDescription>
        </DialogHeader>
        {reevaluation ? (
          <ResolveForm
            key={reevaluation.id}
            reevaluation={reevaluation}
            maxMarks={exam?.maxMarks ?? 100}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ResolveForm({ reevaluation, maxMarks, onDone }: { reevaluation: Reevaluation; maxMarks: number; onDone: () => void }) {
  const { resolveReevaluation } = useExamsMutations();
  const form = useForm<ResolveReevaluationValues>({
    resolver: zodResolver(resolveReevaluationSchema(maxMarks)),
    defaultValues: { status: 'Resolved', newMarks: reevaluation.oldMarks },
    mode: 'onChange',
  });
  const status = form.watch('status');

  const submit = async (values: ResolveReevaluationValues) => {
    await resolveReevaluation.mutateAsync({ id: reevaluation.id, newMarks: values.status === 'Resolved' ? values.newMarks : null, status: values.status });
    onDone();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} noValidate className="grid gap-4" data-testid="resolve-reevaluation-form">
        <p className="text-sm text-muted-foreground">
          Previous marks: <span className="font-medium text-foreground">{reevaluation.oldMarks ?? '—'}</span> / {maxMarks}
        </p>
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Outcome</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Resolved">Resolved — update marks</SelectItem>
                  <SelectItem value="Rejected">Rejected — no change</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
        {status === 'Resolved' ? (
          <FormField
            control={form.control}
            name="newMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Revised marks</FormLabel>
                <FormControl>
                  <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} min={0} max={maxMarks} step={1} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={resolveReevaluation.isPending} data-testid="resolve-submit">
            {status === 'Resolved' ? <CheckCircle2 /> : <XCircle />} Confirm
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
