import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const blockSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  type: z.enum(['Boys', 'Girls']),
  wardenId: z.string().optional(),
  wardenName: z.string(),
});
export type HostelBlock = z.infer<typeof blockSchema>;

export const roomSchema = baseEntitySchema.extend({
  blockId: z.string(),
  number: z.string(),
  floor: z.number(),
  beds: z.number().min(1),
  lastInspectedOn: z.string().optional(),
  inspectionOk: z.boolean(),
});
export type HostelRoom = z.infer<typeof roomSchema>;

export const HOSTEL_PLANS = { 'Full board': 5000, 'Room only': 3000 } as const;

export const hostelAllocationSchema = baseEntitySchema.extend({
  studentId: z.string(),
  roomId: z.string(),
  plan: z.enum(['Full board', 'Room only']),
  monthlyFee: z.number(),
  deposit: z.number(),
  depositPaid: z.boolean(),
  since: z.string(),
  status: z.enum(['Active', 'Vacated', 'Waiting']),
});
export type HostelAllocation = z.infer<typeof hostelAllocationSchema>;

export const hostelPassSchema = baseEntitySchema.extend({
  passNo: z.string(),
  studentId: z.string(),
  type: z.enum(['Weekend leave', 'Medical', 'Outing', 'Vacation']),
  from: z.string(),
  to: z.string(),
  reason: z.string(),
  parentApproved: z.boolean(),
  status: z.enum(['Pending', 'Approved', 'Out', 'Returned', 'Overdue', 'Rejected']),
  approvedBy: z.string().optional(),
});
export type HostelPass = z.infer<typeof hostelPassSchema>;

export const hostelVisitorSchema = baseEntitySchema.extend({
  visitorName: z.string(),
  relation: z.string(),
  studentId: z.string(),
  date: z.string(),
  inTime: z.string(),
  outTime: z.string().optional(),
  purpose: z.string(),
});
export type HostelVisitor = z.infer<typeof hostelVisitorSchema>;

export const messMenuSchema = z.object({
  day: z.number().min(0).max(6),
  breakfast: z.string(),
  lunch: z.string(),
  snacks: z.string(),
  dinner: z.string(),
});
export type MessMenu = z.infer<typeof messMenuSchema>;

export const messAttendanceSchema = baseEntitySchema.extend({
  date: z.string(),
  meal: z.enum(['Breakfast', 'Lunch', 'Snacks', 'Dinner']),
  present: z.number(),
  total: z.number(),
});
export type MessAttendance = z.infer<typeof messAttendanceSchema>;

export const specialDietSchema = baseEntitySchema.extend({
  studentId: z.string(),
  diet: z.string(),
  notes: z.string(),
});
export type SpecialDiet = z.infer<typeof specialDietSchema>;

export const hostelFeeLineSchema = baseEntitySchema.extend({
  studentId: z.string(),
  month: z.string(),
  amount: z.number(),
  paid: z.boolean(),
  paidOn: z.string().optional(),
});
export type HostelFeeLine = z.infer<typeof hostelFeeLineSchema>;

export const hostelStateSchema = z.object({
  blocks: z.array(blockSchema),
  rooms: z.array(roomSchema),
  allocations: z.array(hostelAllocationSchema),
  passes: z.array(hostelPassSchema),
  visitors: z.array(hostelVisitorSchema),
  menu: z.array(messMenuSchema),
  messAttendance: z.array(messAttendanceSchema),
  diets: z.array(specialDietSchema),
  fees: z.array(hostelFeeLineSchema),
  passCounter: z.number(),
});
export type HostelState = z.infer<typeof hostelStateSchema>;

export interface HostelStats {
  capacity: number;
  occupied: number;
  occupancyPercent: number;
  byBlock: { blockId: string; name: string; capacity: number; occupied: number }[];
  onLeaveNow: number;
  passesPending: number;
  visitorsToday: number;
  duesTotal: number;
  duesStudents: number;
  messToday: { meal: string; present: number; total: number }[];
  specialDiets: number;
  roomsToInspect: number;
}
