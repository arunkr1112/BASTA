import { z } from 'zod';

import type { CreateStudentInput } from '@/features/students/repository';
import { BLOOD_GROUPS, CATEGORIES, DOCUMENT_TYPES, type AdmissionDocument, type HealthHistoryEntry } from '@/features/students/types';
import { newId } from '@/lib/id';

export const guardianFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, 'Enter the guardian’s name'),
  relation: z.enum(['Father', 'Mother', 'Guardian']),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  occupation: z.string().optional(),
  isPrimary: z.boolean(),
});

// ---- Admission documents (multi-row uploads) -----------------------------

export const admissionDocumentFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name the document'),
  fileName: z.string().optional(),
  fileUrl: z.string().optional(),
  fileType: z.string().optional(),
  uploadedAt: z.string().optional(),
});
export type AdmissionDocumentFormValues = z.infer<typeof admissionDocumentFormSchema>;

export const emptyAdmissionDocumentForm: AdmissionDocumentFormValues = {
  name: '',
  fileName: '',
  fileUrl: '',
  fileType: '',
};

// ---- Health history (multi-row entries) -----------------------------------

export const healthHistoryFormSchema = z.object({
  id: z.string().optional(),
  condition: z.string().min(1, 'Enter the condition'),
  date: z.string().min(1, 'Date is required'),
  notes: z.string().optional(),
});
export type HealthHistoryFormValues = z.infer<typeof healthHistoryFormSchema>;

export const emptyHealthHistoryForm = (today: string): HealthHistoryFormValues => ({
  condition: '',
  date: today,
  notes: '',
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
  documents: z.array(admissionDocumentFormSchema),
  healthHistory: z.array(healthHistoryFormSchema),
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
  documents: [],
  healthHistory: [],
};

export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

/** Drops rows the user never filled in and stamps new ids/timestamps for new uploads. */
export function formDocumentsToEntities(docs: AdmissionDocumentFormValues[]): AdmissionDocument[] {
  return docs
    .filter((d) => d.name.trim() || d.fileName)
    .map((d) => ({
      id: d.id ?? newId('doc'),
      name: d.name.trim(),
      fileName: d.fileName || undefined,
      fileUrl: d.fileUrl || undefined,
      fileType: d.fileType || undefined,
      uploadedAt: d.uploadedAt ?? new Date().toISOString(),
    }));
}

/** Drops blank rows and stamps new ids for newly-added health history entries. */
export function formHealthHistoryToEntities(items: HealthHistoryFormValues[]): HealthHistoryEntry[] {
  return items
    .filter((h) => h.condition.trim())
    .map((h) => ({
      id: h.id ?? newId('hh'),
      condition: h.condition.trim(),
      date: h.date,
      notes: h.notes?.trim() || undefined,
    }));
}

/** Shared mapping from the student form to the repository's create/patch shape (minus status/guardians). */
function studentFormToBase(v: StudentFormValues) {
  return {
    name: v.name,
    gender: v.gender,
    dob: v.dob,
    classId: v.classId,
    sectionId: v.sectionId,
    category: v.category,
    bloodGroup: v.bloodGroup,
    houseId: v.houseId || undefined,
    admissionDate: v.admissionDate,
    previousSchool: v.previousSchool || undefined,
    address: v.address,
    rteAdmission: v.rteAdmission,
    apaarId: v.apaarId || undefined,
    aadhaarLast4: v.aadhaarLast4 || undefined,
    medical: {
      allergies: splitList(v.medical.allergies),
      conditions: splitList(v.medical.conditions),
      vaccinationsUpToDate: v.medical.vaccinationsUpToDate,
      emergencyContact: v.medical.emergencyContact || undefined,
    },
    admissionDocuments: formDocumentsToEntities(v.documents),
    healthHistory: formHealthHistoryToEntities(v.healthHistory),
  };
}

/** Patch shape for updating an existing student record. */
export function studentFormToPatch(v: StudentFormValues) {
  return studentFormToBase(v);
}

/** Full create input for admitting a new student directly (no prior enquiry). */
export function studentFormToCreateInput(v: StudentFormValues): CreateStudentInput {
  return {
    ...studentFormToBase(v),
    status: 'Active',
    guardians: v.guardians.map((g) => ({
      name: g.name,
      relation: g.relation,
      mobile: g.mobile,
      email: g.email ?? '',
      occupation: g.occupation,
      isPrimary: g.isPrimary,
      appInstalled: false,
      consentGiven: false,
    })),
  };
}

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
