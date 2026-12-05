import { z } from 'zod';

import { DEPARTMENTS, DESIGNATIONS, LEAVE_TYPES } from '@/features/staff/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

const money = z.number({ error: 'Enter an amount' }).min(0, 'Cannot be negative');

export const EMPLOYMENT_TYPES = ['Permanent', 'Contract', 'Part-time'] as const;
export const STAFF_STATUSES = ['Active', 'On leave', 'Resigned'] as const;
export const APPLICANT_STAGES = ['Applied', 'Shortlisted', 'Interview scheduled', 'Offered', 'Joined', 'Rejected'] as const;
export const VACANCY_STATUSES = ['Open', 'Interviewing', 'Closed'] as const;

export const staffFormSchema = z.object({
  name: z.string().min(2, 'Enter the full name'),
  designation: z.enum(DESIGNATIONS, { error: 'Select a designation' }),
  department: z.enum(DEPARTMENTS, { error: 'Select a department' }),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  joiningDate: z.string().min(1, 'Joining date is required'),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  status: z.enum(STAFF_STATUSES),
  branchId: z.string().min(1),
  isTeaching: z.boolean(),
  gender: z.enum(['Female', 'Male', 'Other']),
  dob: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number({ error: 'Enter years of experience' }).min(0, 'Cannot be negative'),
  salary: z.object({
    basic: money,
    hra: money,
    da: money,
    allowances: money,
  }),
});

export type StaffFormValues = z.infer<typeof staffFormSchema>;

export const emptyStaffForm: StaffFormValues = {
  name: '',
  designation: 'TGT',
  department: 'Teaching',
  mobile: '',
  email: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: 'Permanent',
  status: 'Active',
  branchId: 'br_main',
  isTeaching: true,
  gender: 'Female',
  dob: '',
  qualification: '',
  experienceYears: 0,
  salary: { basic: 0, hra: 0, da: 0, allowances: 0 },
};

export const grossOf = (s: StaffFormValues['salary']) =>
  [s.basic, s.hra, s.da, s.allowances].reduce((a, n) => a + (Number.isFinite(n) ? n : 0), 0);

export const leaveFormSchema = z
  .object({
    type: z.enum(LEAVE_TYPES),
    from: z.string().min(1, 'Start date is required'),
    to: z.string().min(1, 'End date is required'),
    reason: z.string().min(3, 'Give a short reason'),
  })
  .refine((v) => v.to >= v.from, { message: 'End date must be on or after the start date', path: ['to'] });

export type LeaveFormValues = z.infer<typeof leaveFormSchema>;

export const emptyLeaveForm: LeaveFormValues = {
  type: 'Casual',
  from: DEMO_TODAY_ISO,
  to: DEMO_TODAY_ISO,
  reason: '',
};

/** Inclusive calendar days between two ISO dates (at least 1). */
export function leaveDays(from: string, to: string): number {
  const a = new Date(from + 'T00:00:00').getTime();
  const b = new Date(to + 'T00:00:00').getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 1;
  return Math.round((b - a) / 86_400_000) + 1;
}

export const vacancyFormSchema = z.object({
  title: z.string().min(2, 'Enter a job title'),
  department: z.enum(DEPARTMENTS),
  openings: z.number({ error: 'Enter the number of openings' }).int().min(1, 'At least one opening'),
  deadline: z.string().min(1, 'Deadline is required'),
});

export type VacancyFormValues = z.infer<typeof vacancyFormSchema>;

export const emptyVacancyForm: VacancyFormValues = {
  title: '',
  department: 'Teaching',
  openings: 1,
  deadline: '',
};

export const applicantFormSchema = z.object({
  name: z.string().min(2, 'Enter the applicant’s name'),
  qualification: z.string().min(2, 'Enter the qualification'),
  experienceYears: z.number({ error: 'Enter years of experience' }).min(0, 'Cannot be negative'),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
});

export type ApplicantFormValues = z.infer<typeof applicantFormSchema>;

export const emptyApplicantForm: ApplicantFormValues = {
  name: '',
  qualification: '',
  experienceYears: 0,
  mobile: '',
};

export const appraisalFormSchema = z.object({
  rating: z.number({ error: 'Enter a rating' }).min(0, 'Rating is 0–5').max(5, 'Rating is 0–5'),
  incrementPct: z.number({ error: 'Enter an increment' }).min(0, 'Cannot be negative').max(100, 'Too high'),
  selfReviewDone: z.boolean(),
  managerReviewDone: z.boolean(),
});

export type AppraisalFormValues = z.infer<typeof appraisalFormSchema>;

/** Converts an `<input type="number">` change into a number (NaN when blank) for RHF. */
export const numberFromInput = (e: { target: { value: string; valueAsNumber: number } }) =>
  e.target.value === '' ? Number.NaN : e.target.valueAsNumber;

/** Display value for a numeric RHF field (blank when NaN). */
export const numberValue = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? '' : n);
