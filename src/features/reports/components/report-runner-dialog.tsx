import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ReportDefinition } from '@/features/reports/components/report-catalog';
import { ChronicAbsenteesReport } from '@/features/reports/components/reports/chronic-absentees-report';
import { ClassResultReport } from '@/features/reports/components/reports/class-result-report';
import { DailyCollectionReport } from '@/features/reports/components/reports/daily-collection-report';
import { DefaulterAgeingReport } from '@/features/reports/components/reports/defaulter-ageing-report';
import { PayrollSummaryReport } from '@/features/reports/components/reports/payroll-summary-report';
import { StaffHeadcountReport } from '@/features/reports/components/reports/staff-headcount-report';
import { StudentStrengthReport } from '@/features/reports/components/reports/student-strength-report';
import { SubjectAnalysisReport } from '@/features/reports/components/reports/subject-analysis-report';

interface ReportRunnerDialogProps {
  report: ReportDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Renders the right report body for the selected catalogue entry. */
function ReportBody({ reportId }: { reportId: ReportDefinition['id'] }) {
  switch (reportId) {
    case 'student-strength':
      return <StudentStrengthReport />;
    case 'chronic-absentees':
      return <ChronicAbsenteesReport />;
    case 'daily-collection':
      return <DailyCollectionReport />;
    case 'defaulter-ageing':
      return <DefaulterAgeingReport />;
    case 'class-result':
      return <ClassResultReport />;
    case 'subject-analysis':
      return <SubjectAnalysisReport />;
    case 'staff-headcount':
      return <StaffHeadcountReport />;
    case 'payroll-summary':
      return <PayrollSummaryReport />;
    default:
      return null;
  }
}

export function ReportRunnerDialog({ report, open, onOpenChange }: ReportRunnerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{report?.title}</DialogTitle>
          <DialogDescription>{report?.description}</DialogDescription>
        </DialogHeader>
        {report ? <ReportBody reportId={report.id} /> : null}
      </DialogContent>
    </Dialog>
  );
}
