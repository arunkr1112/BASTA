import { z } from 'zod';

import { BLOOD_GROUPS, CATEGORIES } from '@/features/students/types';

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
