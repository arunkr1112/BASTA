import type {
  Applicant,
  Appraisal,
  PayrollRun,
  Staff,
  StaffAttendance,
  StaffLeave,
  Substitution,
  Vacancy,
} from '@/features/staff/types';
import type { CreateInput } from '@/services/local/crud';

export interface StaffFilters {
  search?: string;
  department?: Staff['department'];
  designation?: Staff['designation'];
  status?: Staff['status'];
  teachingOnly?: boolean;
}

export interface UncoveredPeriod {
  substitution: Substitution;
  absentStaffName: string;
  sectionLabel: string;
  subjectName: string;
  suggestions: { staffId: string; name: string; loadToday: number }[];
}

export interface StaffRepository {
  list(filters?: StaffFilters): Promise<Staff[]>;
  get(id: string): Promise<Staff>;
  create(input: Omit<CreateInput<Staff>, 'empCode'>): Promise<Staff>;
  update(id: string, patch: Partial<CreateInput<Staff>>): Promise<Staff>;
  remove(id: string): Promise<void>;

  attendanceForDate(date: string): Promise<StaffAttendance[]>;
  attendanceForStaff(staffId: string): Promise<StaffAttendance[]>;
  markAttendance(date: string, entries: { staffId: string; status: StaffAttendance['status']; inTime?: string }[]): Promise<StaffAttendance[]>;

  listLeaves(filters?: { staffId?: string; status?: StaffLeave['status'] }): Promise<StaffLeave[]>;
  requestLeave(input: Omit<CreateInput<StaffLeave>, 'status' | 'approvalId'>): Promise<StaffLeave>;
  decideLeave(id: string, status: 'Approved' | 'Rejected'): Promise<StaffLeave>;

  /** Builds (and persists) uncovered periods for teachers absent/on leave that day. */
  substitutionsForDate(date: string): Promise<UncoveredPeriod[]>;
  assignSubstitute(substitutionId: string, substituteStaffId: string): Promise<Substitution>;

  listPayrollRuns(): Promise<PayrollRun[]>;
  getPayrollRun(month: string): Promise<PayrollRun | null>;
  generatePayroll(month: string): Promise<PayrollRun>;
  processPayroll(month: string): Promise<PayrollRun>;
  markPayrollPaid(month: string): Promise<PayrollRun>;

  listVacancies(): Promise<Vacancy[]>;
  createVacancy(input: CreateInput<Vacancy>): Promise<Vacancy>;
  updateVacancy(id: string, patch: Partial<CreateInput<Vacancy>>): Promise<Vacancy>;
  listApplicants(vacancyId?: string): Promise<Applicant[]>;
  createApplicant(input: CreateInput<Applicant>): Promise<Applicant>;
  updateApplicant(id: string, patch: Partial<CreateInput<Applicant>>): Promise<Applicant>;

  listAppraisals(): Promise<Appraisal[]>;
  updateAppraisal(id: string, patch: Partial<CreateInput<Appraisal>>): Promise<Appraisal>;
}
