import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const certificateSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  authority: z.string(),
  number: z.string(),
  type: z.enum(['Affiliation', 'Licence', 'Safety', 'Transport', 'Health']),
  issuedOn: z.string(),
  expiresOn: z.string().optional(),
  responsible: z.string(),
  fileUploaded: z.boolean(),
  notes: z.string().optional(),
});
export type Certificate = z.infer<typeof certificateSchema>;

export const govReturnSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  authority: z.string(),
  period: z.string(),
  dueDate: z.string(),
  submittedOn: z.string().optional(),
  reference: z.string().optional(),
  status: z.enum(['Pending', 'In progress', 'Submitted', 'Overdue']),
});
export type GovReturn = z.infer<typeof govReturnSchema>;

export const inspectionSchema = baseEntitySchema.extend({
  date: z.string(),
  inspector: z.string(),
  authority: z.string(),
  result: z.enum(['Satisfactory', 'Compliant', 'Observations', 'Non-compliant']),
  reportUploaded: z.boolean(),
  notes: z.string().optional(),
});
export type Inspection = z.infer<typeof inspectionSchema>;

export const complianceStateSchema = z.object({
  certificates: z.array(certificateSchema),
  returns: z.array(govReturnSchema),
  inspections: z.array(inspectionSchema),
});
export type ComplianceState = z.infer<typeof complianceStateSchema>;

export interface UdiseCompleteness {
  total: number;
  percent: number;
  missing: { field: string; count: number; impact: string; studentIds: string[] }[];
  apaarAssigned: number;
}

export interface RteSummary {
  quota: number;
  enrolled: number;
  vacant: number;
  students: { studentId: string; name: string; classLabel: string; since: string }[];
  reimbursementExpected: number;
}

export interface ComplianceStats {
  udisePercent: number;
  apaarPercent: number;
  affiliationValid: boolean;
  affiliationExpires?: string;
  certificatesExpiring30: number;
  certificatesExpired: number;
  returnsDue: number;
  returnsOverdue: number;
  rteEnrolled: number;
  rteQuota: number;
  staffVerifiedPercent: number;
  consentPercent: number;
  byType: { type: string; valid: number; expiring: number; expired: number }[];
}
