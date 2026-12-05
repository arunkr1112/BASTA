import { z } from 'zod';

import type { Branch, SchoolProfile, Term } from '@/features/school/types';

export const BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'Cambridge'] as const satisfies readonly SchoolProfile['board'][];
export const MEDIUMS = ['English', 'Hindi', 'Bilingual', 'Regional'] as const;
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const currentYear = new Date().getFullYear();
const requiredNumber = (message: string) => z.number({ error: message }).int(message);
const dateString = (message: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message);
const timeString = (message: string) => z.string().regex(/^\d{2}:\d{2}$/, message);
const prefix = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} needs 2–5 characters`)
    .max(5, `${label} needs 2–5 characters`)
    .regex(/^[A-Z0-9]+$/, 'Uppercase letters and digits only');

/* ---------- Profile ---------- */

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the school name'),
  shortName: z.string().trim().min(1, 'Enter a short name').max(12, 'Keep it under 12 characters'),
  board: z.enum(BOARDS),
  affiliationNo: z.string().trim(),
  udiseCode: z.string().trim().regex(/^(\d{11})?$/, 'UDISE+ code is 11 digits'),
  address: z.string().trim().min(5, 'Enter the full address'),
  city: z.string().trim().min(2, 'Enter the city'),
  state: z.string().trim().min(2, 'Enter the state'),
  pincode: z.string().trim().regex(/^\d{6}$/, 'PIN code is 6 digits'),
  phone: z.string().trim().min(6, 'Enter the office phone'),
  email: z.email('Enter a valid email'),
  website: z.url('Enter a full URL, e.g. https://example.edu.in').optional().or(z.literal('')),
  principalName: z.string().trim().min(2, 'Enter the principal’s name'),
  establishedYear: requiredNumber('Enter the year').min(1800, 'Enter a valid year').max(currentYear, 'Cannot be in the future'),
  medium: z.string().trim().min(1, 'Select the medium of instruction'),
  motto: z.string().trim().optional(),
});
export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function profileToForm(s: SchoolProfile): ProfileFormValues {
  return {
    name: s.name,
    shortName: s.shortName,
    board: s.board,
    affiliationNo: s.affiliationNo,
    udiseCode: s.udiseCode,
    address: s.address,
    city: s.city,
    state: s.state,
    pincode: s.pincode,
    phone: s.phone,
    email: s.email,
    website: s.website ?? '',
    principalName: s.principalName,
    establishedYear: s.establishedYear,
    medium: s.medium,
    motto: s.motto ?? '',
  };
}

/* ---------- Academic year & terms ---------- */

export const termFormSchema = z
  .object({
    id: z.string(),
    name: z.string().trim().min(1, 'Name the term'),
    startDate: dateString('Pick a start date'),
    endDate: dateString('Pick an end date'),
    weightage: requiredNumber('Enter weightage').min(0, 'Cannot be negative').max(100, 'Cannot exceed 100'),
  })
  .refine((t) => t.endDate >= t.startDate, { message: 'End must be after start', path: ['endDate'] });
export type TermFormValues = z.infer<typeof termFormSchema>;

export const sessionFormSchema = z
  .object({
    academicYear: z.string().trim().regex(/^\d{4}-\d{2}$/, 'Use the format 2026-27'),
    sessionStart: dateString('Pick the session start'),
    sessionEnd: dateString('Pick the session end'),
    financialYearStart: dateString('Pick the financial year start'),
    weeklyOff: z.array(z.number().min(0).max(6)).max(6, 'At least one working day is needed'),
    schoolStart: timeString('Pick the start time'),
    schoolEnd: timeString('Pick the end time'),
    periodsPerDay: requiredNumber('Enter periods per day').min(4, 'At least 4 periods').max(10, 'At most 10 periods'),
    terms: z.array(termFormSchema).min(1, 'Add at least one term'),
  })
  .superRefine((v, ctx) => {
    if (v.sessionEnd <= v.sessionStart) ctx.addIssue({ code: 'custom', message: 'Session end must be after the start', path: ['sessionEnd'] });
    if (v.schoolEnd <= v.schoolStart) ctx.addIssue({ code: 'custom', message: 'School must end after it starts', path: ['schoolEnd'] });
    const total = v.terms.reduce((n, t) => n + (Number.isFinite(t.weightage) ? t.weightage : 0), 0);
    if (total !== 100) ctx.addIssue({ code: 'custom', message: `Term weightages must total 100 (currently ${total})`, path: ['terms'] });
  });
export type SessionFormValues = z.infer<typeof sessionFormSchema>;

export function sessionToForm(s: SchoolProfile): SessionFormValues {
  return {
    academicYear: s.academicYear,
    sessionStart: s.sessionStart,
    sessionEnd: s.sessionEnd,
    financialYearStart: s.financialYearStart,
    weeklyOff: [...s.weeklyOff],
    schoolStart: s.schoolStart,
    schoolEnd: s.schoolEnd,
    periodsPerDay: s.periodsPerDay,
    terms: s.terms.map((t) => ({ ...t })),
  };
}

export const emptyTerm = (id: string, index: number): Term => ({ id, name: `Term ${index}`, startDate: '', endDate: '', weightage: 0 });

/* ---------- Branches ---------- */

export const branchFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the branch name'),
  address: z.string().trim().min(5, 'Enter the branch address'),
  phone: z.string().trim().min(6, 'Enter a contact number'),
  isMain: z.boolean(),
});
export type BranchFormValues = z.infer<typeof branchFormSchema>;

export const emptyBranchForm = (isMain: boolean): BranchFormValues => ({ name: '', address: '', phone: '', isMain });
export function branchToForm(b: Branch): BranchFormValues {
  return { name: b.name, address: b.address, phone: b.phone, isMain: b.isMain };
}

/* ---------- Numbering ---------- */

export const numberingFormSchema = z.object({
  receiptPrefix: prefix('Receipt prefix'),
  admissionPrefix: prefix('Admission prefix'),
});
export type NumberingFormValues = z.infer<typeof numberingFormSchema>;

/* ---------- Setup checklist ---------- */

export interface SetupStep {
  key: string;
  label: string;
  description: string;
  to: string;
  /** Optional steps do not block go-live. */
  required: boolean;
}

export const SETUP_STEPS: readonly SetupStep[] = [
  { key: 'school-setup', label: 'School profile', description: 'Name, board, address and academic year.', to: '/settings/school', required: true },
  { key: 'academic-structure', label: 'Classes, sections & subjects', description: 'Academic structure and subject–teacher mapping.', to: '/academics/structure', required: true },
  { key: 'calendar', label: 'Academic calendar', description: 'Holidays, vacations and events for the session.', to: '/academics/calendar', required: true },
  { key: 'users-access', label: 'Users & access', description: 'Staff logins, roles and permissions.', to: '/settings/users', required: true },
  { key: 'staff-hr', label: 'Staff & HR', description: 'Teaching and non-teaching staff records.', to: '/staff', required: true },
  { key: 'students-parents', label: 'Students & parents', description: 'Student roster with guardian contacts.', to: '/students', required: true },
  { key: 'fee-setup', label: 'Fee structure', description: 'Fee heads, schedules and concessions.', to: '/finance/structure', required: true },
  { key: 'exam-setup', label: 'Exam setup', description: 'Exam terms, grading scales and report card layout.', to: '/exams', required: true },
  { key: 'attendance-rules', label: 'Attendance rules', description: 'Marking windows, late rules and parent alerts.', to: '/attendance/rules', required: true },
  { key: 'timetable', label: 'Timetable', description: 'Periods and weekly timetable for every section.', to: '/academics/timetable', required: true },
  { key: 'operations-masters', label: 'Operations masters', description: 'Transport routes, hostel, library and inventory.', to: '/transport/routes', required: true },
  { key: 'communication-templates', label: 'Communication templates', description: 'SMS, WhatsApp and notice templates.', to: '/communication/notices', required: true },
  { key: 'integrations', label: 'Integrations', description: 'Payment gateway, SMS provider and biometrics. Optional.', to: '/settings/integrations', required: false },
  { key: 'data-import', label: 'Data import', description: 'Bulk import from spreadsheets or a previous system. Optional.', to: '/settings/import', required: false },
];
