import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const DESIGNATIONS = [
  'Principal',
  'Vice Principal',
  'PGT',
  'TGT',
  'PRT',
  'Accountant',
  'Front Office Executive',
  'Transport In-charge',
  'Librarian',
  'Lab Assistant',
  'Driver',
  'Attendant',
  'Nurse',
  'Counsellor',
  'Administrator',
] as const;

export const DEPARTMENTS = [
  'Teaching',
  'Administration',
  'Accounts',
  'Transport',
  'Library',
  'Support',
] as const;

export const staffSchema = baseEntitySchema.extend({
  empCode: z.string(),
  name: z.string().min(2),
  designation: z.enum(DESIGNATIONS),
  department: z.enum(DEPARTMENTS),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email().optional().or(z.literal('')),
  gender: z.enum(['Female', 'Male', 'Other']),
  dob: z.string().optional(),
  joiningDate: z.string(),
  employmentType: z.enum(['Permanent', 'Contract', 'Part-time']),
  status: z.enum(['Active', 'On leave', 'Resigned']),
  qualification: z.string().optional(),
  experienceYears: z.number().min(0).optional(),
  branchId: z.string(),
  salary: z.object({
    basic: z.number().min(0),
    hra: z.number().min(0),
    da: z.number().min(0),
    allowances: z.number().min(0),
  }),
  bankMasked: z.string().optional(),
  isTeaching: z.boolean(),
  /** Linked demo user id when this staff member can sign in */
  userId: z.string().optional(),
});
export type Staff = z.infer<typeof staffSchema>;

export const staffAttendanceSchema = baseEntitySchema.extend({
  staffId: z.string(),
  date: z.string(),
  status: z.enum(['Present', 'Absent', 'Late', 'Leave', 'Half day']),
  inTime: z.string().optional(),
  outTime: z.string().optional(),
  source: z.enum(['Manual', 'Biometric']),
});
export type StaffAttendance = z.infer<typeof staffAttendanceSchema>;

export const LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Maternity', 'Unpaid'] as const;

export const staffLeaveSchema = baseEntitySchema.extend({
  staffId: z.string(),
  type: z.enum(LEAVE_TYPES),
  from: z.string(),
  to: z.string(),
  days: z.number().min(0.5),
  reason: z.string(),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
  approvalId: z.string().optional(),
});
export type StaffLeave = z.infer<typeof staffLeaveSchema>;

export const substitutionSchema = baseEntitySchema.extend({
  date: z.string(),
  absentStaffId: z.string(),
  slotId: z.string(),
  sectionId: z.string(),
  subjectId: z.string(),
  period: z.number(),
  substituteStaffId: z.string().optional(),
  notified: z.boolean(),
});
export type Substitution = z.infer<typeof substitutionSchema>;

export const payrollLineSchema = z.object({
  staffId: z.string(),
  gross: z.number(),
  pf: z.number(),
  esi: z.number(),
  tds: z.number(),
  lopDays: z.number(),
  lopAmount: z.number(),
  net: z.number(),
});

export const payrollRunSchema = baseEntitySchema.extend({
  /** yyyy-MM */
  month: z.string(),
  status: z.enum(['Draft', 'Processed', 'Paid']),
  lines: z.array(payrollLineSchema),
  processedBy: z.string().optional(),
  processedOn: z.string().optional(),
});
export type PayrollRun = z.infer<typeof payrollRunSchema>;
export type PayrollLine = z.infer<typeof payrollLineSchema>;

export const vacancySchema = baseEntitySchema.extend({
  title: z.string(),
  department: z.enum(DEPARTMENTS),
  openings: z.number(),
  status: z.enum(['Open', 'Interviewing', 'Closed']),
  deadline: z.string(),
});
export type Vacancy = z.infer<typeof vacancySchema>;

export const applicantSchema = baseEntitySchema.extend({
  vacancyId: z.string(),
  name: z.string(),
  qualification: z.string(),
  experienceYears: z.number(),
  mobile: z.string(),
  stage: z.enum(['Applied', 'Shortlisted', 'Interview scheduled', 'Offered', 'Joined', 'Rejected']),
  interviewOn: z.string().optional(),
});
export type Applicant = z.infer<typeof applicantSchema>;

export const appraisalSchema = baseEntitySchema.extend({
  staffId: z.string(),
  cycle: z.string(),
  selfReviewDone: z.boolean(),
  managerReviewDone: z.boolean(),
  rating: z.number().min(0).max(5).optional(),
  incrementPct: z.number().optional(),
  trainings: z.array(
    z.object({ title: z.string(), date: z.string(), certificateUploaded: z.boolean() }),
  ),
});
export type Appraisal = z.infer<typeof appraisalSchema>;

export const staffStateSchema = z.object({
  staff: z.array(staffSchema),
  attendance: z.array(staffAttendanceSchema),
  leaves: z.array(staffLeaveSchema),
  substitutions: z.array(substitutionSchema),
  payroll: z.array(payrollRunSchema),
  vacancies: z.array(vacancySchema),
  applicants: z.array(applicantSchema),
  appraisals: z.array(appraisalSchema),
});
export type StaffState = z.infer<typeof staffStateSchema>;
