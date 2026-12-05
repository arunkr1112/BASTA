import { z } from 'zod';

export const termSchema = z.object({
  id: z.string(),
  name: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  weightage: z.number().min(0).max(100),
});

export const branchSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  isMain: z.boolean(),
});

export const schoolProfileSchema = z.object({
  name: z.string().min(2),
  shortName: z.string().min(1),
  board: z.enum(['CBSE', 'ICSE', 'State Board', 'IB', 'Cambridge']),
  affiliationNo: z.string(),
  udiseCode: z.string(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
  phone: z.string(),
  email: z.string().email(),
  website: z.string().optional(),
  principalName: z.string(),
  establishedYear: z.number(),
  academicYear: z.string(),
  sessionStart: z.string(),
  sessionEnd: z.string(),
  financialYearStart: z.string(),
  medium: z.string(),
  motto: z.string().optional(),
  branches: z.array(branchSchema),
  terms: z.array(termSchema),
  receiptPrefix: z.string(),
  admissionPrefix: z.string(),
  weeklyOff: z.array(z.number().min(0).max(6)),
  periodsPerDay: z.number().min(4).max(10),
  schoolStart: z.string(),
  schoolEnd: z.string(),
  /** Setup checklist state carried over from the prototype's "Go-Live" flow */
  live: z.boolean(),
  setupDone: z.record(z.string(), z.boolean()),
  updatedAt: z.string(),
});

export type SchoolProfile = z.infer<typeof schoolProfileSchema>;
export type Term = z.infer<typeof termSchema>;
export type Branch = z.infer<typeof branchSchema>;
