import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Late', 'Leave', 'Half day'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const attendanceRecordSchema = baseEntitySchema.extend({
  studentId: z.string(),
  sectionId: z.string(),
  date: z.string(),
  status: z.enum(ATTENDANCE_STATUSES),
  markedBy: z.string(),
  remark: z.string().optional(),
  parentNotified: z.boolean(),
});
export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>;

export const attendanceRulesSchema = z.object({
  mode: z.enum(['Daily', 'Period-wise']),
  lateAfter: z.string(),
  halfDayAfter: z.string(),
  minimumPercent: z.number(),
  notifyParentsOnAbsence: z.boolean(),
  lockAfterDays: z.number(),
});
export type AttendanceRules = z.infer<typeof attendanceRulesSchema>;

/** A whole attendance session (a section on a date, optionally a subject/period) cancelled instead of marked. */
export const attendanceCancellationSchema = baseEntitySchema.extend({
  sectionId: z.string(),
  date: z.string(),
  subjectId: z.string().optional(),
  reason: z.string().min(1),
  markedBy: z.string(),
});
export type AttendanceCancellation = z.infer<typeof attendanceCancellationSchema>;

export const attendanceStateSchema = z.object({
  records: z.array(attendanceRecordSchema),
  rules: attendanceRulesSchema,
  cancellations: z.array(attendanceCancellationSchema).default([]),
});
export type AttendanceState = z.infer<typeof attendanceStateSchema>;

export interface SectionDaySummary {
  sectionId: string;
  date: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  marked: boolean;
}

export interface StudentAttendanceSummary {
  studentId: string;
  workingDays: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  percent: number;
}
