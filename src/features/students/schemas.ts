import { z } from 'zod';

import { BLOOD_GROUPS, CATEGORIES, DOCUMENT_TYPES } from '@/features/students/types';

export const guardianFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, 'Enter the guardian’s name'),
  relation: z.enum(['Father', 'Mother', 'Guardian']),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  occupation: z.string().optional(),
  isPrimary: z.boolean(),
});

export const studentFormSchema = z.object({
  name: z.string().min(2, 'Enter the student’s full name'),
  gender: z.enum(['Female', 'Male', 'Other']),
  dob: z.string().min(1, 'Date of birth is required'),
  classId: z.string().min(1, 'Select a class'),
  sectionId: z.string().min(1, 'Select a section'),
  category: z.enum(CATEGORIES),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  houseId: z.string().optional(),
  admissionDate: z.string().min(1, 'Admission date is required'),
  previousSchool: z.string().optional(),
  address: z.string().min(5, 'Enter the full address'),
  rteAdmission: z.boolean(),
  apaarId: z.string().regex(/^\d{12}$/, 'APAAR ID is 12 digits').optional().or(z.literal('')),
  aadhaarLast4: z.string().regex(/^\d{4}$/, 'Enter the last 4 digits only').optional().or(z.literal('')),
  guardians: z.array(guardianFormSchema).min(1, 'Add at least one parent or guardian'),
  medical: z.object({
    allergies: z.string(),
    conditions: z.string(),
    vaccinationsUpToDate: z.boolean(),
    emergencyContact: z.string().regex(/^\d{10}$/, 'Enter a 10-digit number').optional().or(z.literal('')),
  }),
});

export type StudentFormValues = z.infer<typeof studentFormSchema>;
export type GuardianFormValues = z.infer<typeof guardianFormSchema>;

export const emptyStudentForm: StudentFormValues = {
  name: '',
  gender: 'Female',
  dob: '',
  classId: '',
  sectionId: '',
  category: 'General',
  bloodGroup: undefined,
  houseId: undefined,
  admissionDate: new Date().toISOString().slice(0, 10),
  previousSchool: '',
  address: '',
  rteAdmission: false,
  apaarId: '',
  aadhaarLast4: '',
  guardians: [{ name: '', relation: 'Father', mobile: '', email: '', occupation: '', isPrimary: true }],
  medical: { allergies: '', conditions: '', vaccinationsUpToDate: true, emergencyContact: '' },
};

export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

// ---- Documents --------------------------------------------------------

export const documentRequestFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  type: z.enum(DOCUMENT_TYPES),
});
export type DocumentRequestFormValues = z.infer<typeof documentRequestFormSchema>;

export const emptyDocumentRequestForm: DocumentRequestFormValues = {
  studentId: '',
  type: 'Bonafide certificate',
};

// ---- Discipline --------------------------------------------------------

export const DISCIPLINE_TYPES = ['Warning', 'Counselling', 'Suspension', 'Award', 'Parent meeting'] as const;
export const DISCIPLINE_STATUSES = ['Open', 'In progress', 'Resolved', 'Noted'] as const;

export const disciplineFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  date: z.string().min(1, 'Date is required'),
  type: z.enum(DISCIPLINE_TYPES),
  description: z.string().min(3, 'Describe what happened'),
  action: z.string().min(2, 'Note the action taken'),
  status: z.enum(DISCIPLINE_STATUSES),
  followUpOn: z.string().optional(),
});
export type DisciplineFormValues = z.infer<typeof disciplineFormSchema>;

export const emptyDisciplineForm = (today: string): DisciplineFormValues => ({
  studentId: '',
  date: today,
  type: 'Warning',
  description: '',
  action: '',
  status: 'Open',
  followUpOn: '',
});

// ---- Early pass ----------------------------------------------------------

export const PASS_RELATIONS = ['Father', 'Mother', 'Guardian', 'Driver', 'Other'] as const;

export const earlyPassFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  pickedBy: z.string().min(2, "Enter who is picking up the student"),
  relation: z.string().min(1, 'Select a relation'),
  reason: z.string().min(3, 'Give a reason for the early pickup'),
});
export type EarlyPassFormValues = z.infer<typeof earlyPassFormSchema>;

export const emptyEarlyPassForm = (today: string): EarlyPassFormValues => ({
  studentId: '',
  date: today,
  time: '13:00',
  pickedBy: '',
  relation: 'Father',
  reason: '',
});

// ---- Change section --------------------------------------------------------

export const changeSectionFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  sectionId: z.string().min(1, 'Select a section'),
});
export type ChangeSectionFormValues = z.infer<typeof changeSectionFormSchema>;

export const emptyChangeSectionForm: ChangeSectionFormValues = {
  studentId: '',
  sectionId: '',
};
