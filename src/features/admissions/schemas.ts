import { z } from 'zod';

import { ENQUIRY_SOURCES, ENQUIRY_STAGES, type Enquiry } from '@/features/admissions/types';

export const enquiryFormSchema = z.object({
  childName: z.string().min(2, 'Enter the child’s full name'),
  dob: z.string(),
  gender: z.enum(['Female', 'Male', 'Other']).optional(),
  classId: z.string().min(1, 'Select the class applied for'),
  parentName: z.string().min(2, 'Enter the parent or guardian’s name'),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  source: z.enum(ENQUIRY_SOURCES),
  followUpOn: z.string(),
  notes: z.string(),
  onlineApplication: z.boolean(),
});

export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

export const emptyEnquiryForm: EnquiryFormValues = {
  childName: '',
  dob: '',
  gender: undefined,
  classId: '',
  parentName: '',
  mobile: '',
  email: '',
  source: 'Walk-in',
  followUpOn: '',
  notes: '',
  onlineApplication: false,
};

/** Pre-fill the form from an existing enquiry (edit mode). */
export function enquiryToForm(e: Enquiry): EnquiryFormValues {
  return {
    childName: e.childName,
    dob: e.dob ?? '',
    gender: e.gender,
    classId: e.classId,
    parentName: e.parentName,
    mobile: e.mobile,
    email: e.email ?? '',
    source: e.source,
    followUpOn: e.followUpOn ?? '',
    notes: e.notes ?? '',
    onlineApplication: e.onlineApplication,
  };
}

/** Normalise blank optional strings to `undefined` for the repository. */
export function formToEnquiryPatch(v: EnquiryFormValues) {
  return {
    childName: v.childName.trim(),
    dob: v.dob || undefined,
    gender: v.gender,
    classId: v.classId,
    parentName: v.parentName.trim(),
    mobile: v.mobile,
    email: v.email?.trim() || '',
    source: v.source,
    followUpOn: v.followUpOn || undefined,
    notes: v.notes.trim() || undefined,
    onlineApplication: v.onlineApplication,
  };
}

export const stageMoveSchema = z.object({
  stage: z.enum(ENQUIRY_STAGES),
  note: z.string().max(300, 'Keep the note under 300 characters'),
});
export type StageMoveValues = z.infer<typeof stageMoveSchema>;

export const testScoreSchema = z.object({
  testScore: z
    .string()
    .min(1, 'Enter the score')
    .refine((v) => /^\d+(\.\d+)?$/.test(v) && Number(v) <= 100, 'Score must be a number between 0 and 100'),
});
export type TestScoreValues = z.infer<typeof testScoreSchema>;

export const admitSchema = z.object({
  sectionId: z.string().min(1, 'Choose a section'),
});
export type AdmitValues = z.infer<typeof admitSchema>;
