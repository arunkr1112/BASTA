import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;
export const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS'] as const;

export const medicalInfoSchema = z.object({
  allergies: z.array(z.string()),
  conditions: z.array(z.string()),
  vaccinationsUpToDate: z.boolean(),
  emergencyContact: z.string().optional(),
  doctorName: z.string().optional(),
});

/** A document uploaded during admission (simulated: filename + object URL / placeholder only). */
export const admissionDocumentSchema = z.object({
  id: z.string(),
  name: z.string(),
  fileName: z.string().optional(),
  fileUrl: z.string().optional(),
  fileType: z.string().optional(),
  uploadedAt: z.string(),
});
export type AdmissionDocument = z.infer<typeof admissionDocumentSchema>;

/** One entry in a student's health history (distinct from the current `medical` snapshot). */
export const healthHistoryEntrySchema = z.object({
  id: z.string(),
  condition: z.string(),
  date: z.string(),
  notes: z.string().optional(),
});
export type HealthHistoryEntry = z.infer<typeof healthHistoryEntrySchema>;

export const studentSchema = baseEntitySchema.extend({
  admissionNo: z.string(),
  name: z.string().min(2),
  gender: z.enum(['Female', 'Male', 'Other']),
  dob: z.string(),
  classId: z.string(),
  sectionId: z.string(),
  rollNo: z.number().min(1),
  houseId: z.string().optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  category: z.enum(CATEGORIES),
  apaarId: z.string().optional(),
  /** Aadhaar is never stored in full — only the last 4 digits for display */
  aadhaarLast4: z.string().optional(),
  admissionDate: z.string(),
  previousSchool: z.string().optional(),
  address: z.string(),
  status: z.enum(['Active', 'Left', 'Alumni', 'Suspended']),
  rteAdmission: z.boolean(),
  guardianIds: z.array(z.string()),
  medical: medicalInfoSchema,
  /** Linked demo user id when this student can sign in */
  userId: z.string().optional(),
  documentsMissing: z.array(z.string()),
  /** Documents uploaded at admission time (simulated uploads). */
  admissionDocuments: z.array(admissionDocumentSchema),
  /** Past health conditions/events, distinct from the current `medical` snapshot. */
  healthHistory: z.array(healthHistoryEntrySchema),
});
export type Student = z.infer<typeof studentSchema>;

export const guardianSchema = baseEntitySchema.extend({
  name: z.string().min(2),
  relation: z.enum(['Father', 'Mother', 'Guardian']),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email().optional().or(z.literal('')),
  occupation: z.string().optional(),
  isPrimary: z.boolean(),
  appInstalled: z.boolean(),
  consentGiven: z.boolean(),
  lastLogin: z.string().optional(),
  studentIds: z.array(z.string()),
  userId: z.string().optional(),
});
export type Guardian = z.infer<typeof guardianSchema>;

export const DOCUMENT_TYPES = [
  'Bonafide certificate',
  'Transfer certificate',
  'Character certificate',
  'ID card',
  'Admit card',
  'Fee certificate',
] as const;

export const studentDocumentSchema = baseEntitySchema.extend({
  studentId: z.string(),
  type: z.enum(DOCUMENT_TYPES),
  status: z.enum(['Requested', 'Pending approval', 'Processing', 'Ready', 'Issued', 'Rejected']),
  requestedOn: z.string(),
  issuedOn: z.string().optional(),
  requestedBy: z.string(),
  approvalId: z.string().optional(),
  serialNo: z.string().optional(),
});
export type StudentDocument = z.infer<typeof studentDocumentSchema>;

export const disciplineRecordSchema = baseEntitySchema.extend({
  studentId: z.string(),
  date: z.string(),
  type: z.enum(['Warning', 'Counselling', 'Suspension', 'Award', 'Parent meeting']),
  description: z.string(),
  action: z.string(),
  recordedBy: z.string(),
  status: z.enum(['Open', 'In progress', 'Resolved', 'Noted']),
  followUpOn: z.string().optional(),
});
export type DisciplineRecord = z.infer<typeof disciplineRecordSchema>;

export const studentLeaveSchema = baseEntitySchema.extend({
  studentId: z.string(),
  type: z.enum(['Sick', 'Family function', 'Medical', 'Travel', 'Other']),
  from: z.string(),
  to: z.string(),
  reason: z.string(),
  status: z.enum(['Pending', 'Approved', 'Rejected']),
  requestedBy: z.string(),
  approvalId: z.string().optional(),
});
export type StudentLeave = z.infer<typeof studentLeaveSchema>;

export const earlyPassSchema = baseEntitySchema.extend({
  passNo: z.string(),
  studentId: z.string(),
  date: z.string(),
  time: z.string(),
  pickedBy: z.string(),
  relation: z.string(),
  reason: z.string(),
  issuedBy: z.string(),
  verifiedAtGate: z.boolean(),
});
export type EarlyPass = z.infer<typeof earlyPassSchema>;

export const studentsStateSchema = z.object({
  students: z.array(studentSchema),
  guardians: z.array(guardianSchema),
  documents: z.array(studentDocumentSchema),
  discipline: z.array(disciplineRecordSchema),
  leaves: z.array(studentLeaveSchema),
  earlyPasses: z.array(earlyPassSchema),
});
export type StudentsState = z.infer<typeof studentsStateSchema>;

export interface StudentFilters {
  search?: string;
  classId?: string;
  sectionId?: string;
  status?: Student['status'];
  gender?: Student['gender'];
}
