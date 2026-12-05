import { Printer } from 'lucide-react';

import { DemoNotice } from '@/components/section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAcademicsLookup } from '@/features/academics/hooks';
import { useStudentAttendanceSummary } from '@/features/attendance/hooks';
import type { Exam, StudentResult } from '@/features/exams/types';
import { marksLabel } from '@/features/exams/utils';
import { useSchool } from '@/features/school/hooks';
import { useStudentsLookup } from '@/features/students/hooks';
import { formatDate } from '@/lib/format';

/** `.report-card-print` is isolated for `window.print()`, mirroring the fee receipt pattern. */
const PRINT_STYLES = `
@media print {
  body * { visibility: hidden !important; }
  .report-card-print, .report-card-print * { visibility: visible !important; }
  .report-card-print { position: fixed; inset: 0; padding: 24px; background: var(--card); overflow: visible; }
  .report-card-no-print { display: none !important; }
}
`;

interface ReportCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: StudentResult | null;
  exam?: Exam;
}

export function ReportCardDialog({ open, onOpenChange, result, exam }: ReportCardDialogProps) {
  const school = useSchool();
  const lookup = useAcademicsLookup();
  const studentsLookup = useStudentsLookup();
  const attendance = useStudentAttendanceSummary(result?.studentId);
  const student = studentsLookup.get(result?.studentId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" data-testid="report-card-dialog">
        <DialogHeader className="report-card-no-print">
          <DialogTitle>Report card</DialogTitle>
          <DialogDescription>
            {exam?.name ?? 'Exam'} · {student?.name ?? ''}
          </DialogDescription>
        </DialogHeader>

        {result && student ? (
          <div className="report-card-print rounded-xl border border-line bg-card p-5 text-sm" data-testid="report-card-view">
            <style>{PRINT_STYLES}</style>
            <div className="border-b border-line pb-3 text-center">
              <div className="font-display text-lg font-semibold">{school.data?.name ?? 'School'}</div>
              {school.data ? <div className="text-xs text-muted-foreground">{[school.data.address, school.data.city, school.data.pincode].filter(Boolean).join(', ')}</div> : null}
              <div className="mt-1 text-xs font-semibold tracking-wide text-teal-ink uppercase">Report card · {exam?.name ?? '—'}</div>
            </div>

            <dl className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-2">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Student</dt>
                <dd className="font-medium">{student.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Admission no</dt>
                <dd className="font-mono">{student.admissionNo}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Class</dt>
                <dd>{lookup.sectionLabel(student.sectionId)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Roll no</dt>
                <dd>{student.rollNo}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Attendance</dt>
                <dd>{attendance.data ? `${attendance.data.percent}%` : '—'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Rank</dt>
                <dd>{result.rank}</dd>
              </div>
            </dl>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">Marks</TableHead>
                  <TableHead className="text-right">Max</TableHead>
                  <TableHead>Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.subjects.map((s) => (
                  <TableRow key={s.subjectId}>
                    <TableCell>{lookup.subjectName(s.subjectId)}</TableCell>
                    <TableCell className="text-right tabular">{marksLabel(s.marks, s.absent)}</TableCell>
                    <TableCell className="text-right tabular">{s.maxMarks}</TableCell>
                    <TableCell>{s.grade}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="font-semibold">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular">{result.total}</TableCell>
                  <TableCell className="text-right tabular">{result.maxTotal}</TableCell>
                  <TableCell>{result.grade}</TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
              <div>
                <span className="text-muted-foreground">Overall</span> <span className="font-semibold">{result.percent}%</span> ·{' '}
                <span className={result.passed ? 'text-teal-ink' : 'text-destructive'}>{result.passed ? 'Pass' : 'Fail'}</span>
              </div>
              {exam ? <div className="text-xs text-muted-foreground">Issued {formatDate(exam.endDate)}</div> : null}
            </div>

            <div className="mt-10 flex justify-end">
              <div className="text-center text-xs text-muted-foreground">
                <div className="mb-8 w-40 border-t border-line" />
                {school.data?.principalName ?? 'Principal'}
                <br />
                Principal
              </div>
            </div>
          </div>
        ) : null}

        <DemoNotice className="report-card-no-print">PDF download is simulated. The print sheet opens; choose &ldquo;Save as PDF&rdquo; to keep a copy.</DemoNotice>
        <DialogFooter className="report-card-no-print">
          <Button onClick={() => window.print()} disabled={!result} data-testid="report-card-print">
            <Printer /> Print report card
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
