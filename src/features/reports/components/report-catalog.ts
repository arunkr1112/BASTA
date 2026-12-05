import {
  Banknote,
  CalendarX2,
  ClipboardList,
  GraduationCap,
  Receipt,
  UserRoundCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export type ReportCategory = 'Students' | 'Attendance' | 'Fees' | 'Exams' | 'Staff';

export type ReportId =
  | 'student-strength'
  | 'chronic-absentees'
  | 'daily-collection'
  | 'defaulter-ageing'
  | 'class-result'
  | 'subject-analysis'
  | 'staff-headcount'
  | 'payroll-summary';

export interface ReportDefinition {
  id: ReportId;
  category: ReportCategory;
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Catalogue of runnable reports shown on the Report Center. */
export const REPORT_CATALOG: ReportDefinition[] = [
  {
    id: 'student-strength',
    category: 'Students',
    title: 'Student strength by class/section',
    description: 'Enrolled students against capacity for every class and section.',
    icon: Users,
  },
  {
    id: 'chronic-absentees',
    category: 'Attendance',
    title: 'Chronic absentees',
    description: 'Students whose attendance this term is below a chosen threshold.',
    icon: CalendarX2,
  },
  {
    id: 'daily-collection',
    category: 'Fees',
    title: 'Daily collection by mode',
    description: 'Fees collected on a chosen date, broken down by payment mode.',
    icon: Receipt,
  },
  {
    id: 'defaulter-ageing',
    category: 'Fees',
    title: 'Defaulter list by ageing',
    description: 'Students with outstanding dues, grouped by how overdue they are.',
    icon: Wallet,
  },
  {
    id: 'class-result',
    category: 'Exams',
    title: 'Class result',
    description: 'Student-wise marks, percentage, grade and rank for a published exam and section.',
    icon: GraduationCap,
  },
  {
    id: 'subject-analysis',
    category: 'Exams',
    title: 'Subject analysis',
    description: 'Average marks and pass rate per subject for a published exam.',
    icon: ClipboardList,
  },
  {
    id: 'staff-headcount',
    category: 'Staff',
    title: 'Staff headcount',
    description: 'Active staff counted by department and designation.',
    icon: UserRoundCog,
  },
  {
    id: 'payroll-summary',
    category: 'Staff',
    title: 'Payroll summary',
    description: 'Gross, deductions and net pay per staff member for a chosen payroll month.',
    icon: Banknote,
  },
];

export const REPORT_CATEGORIES: ReportCategory[] = ['Students', 'Attendance', 'Fees', 'Exams', 'Staff'];
