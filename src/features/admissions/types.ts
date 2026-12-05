import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const ENQUIRY_STAGES = [
  'Enquiry',
  'School visit',
  'Form submitted',
  'Entrance test',
  'Offer made',
  'Admitted',
  'Lost',
] as const;
export type EnquiryStage = (typeof ENQUIRY_STAGES)[number];

export const ENQUIRY_SOURCES = ['Walk-in', 'Phone', 'Website', 'Referral', 'Social media', 'Hoarding'] as const;

export const enquirySchema = baseEntitySchema.extend({
  enquiryNo: z.string(),
  childName: z.string().min(2),
  dob: z.string().optional(),
  gender: z.enum(['Female', 'Male', 'Other']).optional(),
  classId: z.string(),
  parentName: z.string().min(2),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  email: z.string().email().optional().or(z.literal('')),
  source: z.enum(ENQUIRY_SOURCES),
  stage: z.enum(ENQUIRY_STAGES),
  enquiredOn: z.string(),
  followUpOn: z.string().optional(),
  notes: z.string().optional(),
  onlineApplication: z.boolean(),
  documentsComplete: z.boolean(),
  testScore: z.number().optional(),
  assignedTo: z.string().optional(),
  convertedStudentId: z.string().optional(),
  history: z.array(z.object({ at: z.string(), stage: z.enum(ENQUIRY_STAGES), note: z.string().optional(), by: z.string() })),
});
export type Enquiry = z.infer<typeof enquirySchema>;

export const seatMatrixSchema = z.object({
  classId: z.string(),
  capacity: z.number(),
  rteQuota: z.number(),
});
export type SeatMatrixRow = z.infer<typeof seatMatrixSchema>;

export const admissionsStateSchema = z.object({
  enquiries: z.array(enquirySchema),
  seatMatrix: z.array(seatMatrixSchema),
});
export type AdmissionsState = z.infer<typeof admissionsStateSchema>;
