import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const examSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  termId: z.string(),
  weightage: z.number().min(0).max(100),
  maxMarks: z.number().min(1),
  classIds: z.array(z.string()),
  startDate: z.string(),
  endDate: z.string(),
  status: z.enum(['Scheduled', 'In progress', 'Marks entry', 'Published']),
  hallTicketsIssued: z.boolean(),
});
export type Exam = z.infer<typeof examSchema>;

export const examScheduleSchema = baseEntitySchema.extend({
  examId: z.string(),
  classId: z.string(),
  subjectId: z.string(),
  date: z.string(),
  startTime: z.string(),
  durationMins: z.number(),
  roomId: z.string().optional(),
});
export type ExamSchedule = z.infer<typeof examScheduleSchema>;

export const gradeBandSchema = z.object({
  grade: z.string(),
  min: z.number(),
  max: z.number(),
  description: z.string(),
  points: z.number(),
});
export type GradeBand = z.infer<typeof gradeBandSchema>;

export const markSchema = baseEntitySchema.extend({
  examId: z.string(),
  studentId: z.string(),
  sectionId: z.string(),
  subjectId: z.string(),
  marks: z.number().min(0).nullable(),
  maxMarks: z.number(),
  absent: z.boolean(),
  enteredBy: z.string(),
  locked: z.boolean(),
});
export type Mark = z.infer<typeof markSchema>;

export const reevaluationSchema = baseEntitySchema.extend({
  examId: z.string(),
  studentId: z.string(),
  subjectId: z.string(),
  reason: z.string(),
  status: z.enum(['Requested', 'In review', 'Resolved', 'Rejected']),
  oldMarks: z.number().nullable(),
  newMarks: z.number().nullable().optional(),
});
export type Reevaluation = z.infer<typeof reevaluationSchema>;

export const examsStateSchema = z.object({
  exams: z.array(examSchema),
  schedule: z.array(examScheduleSchema),
  grades: z.array(gradeBandSchema),
  marks: z.array(markSchema),
  reevaluations: z.array(reevaluationSchema),
  passPercent: z.number(),
});
export type ExamsState = z.infer<typeof examsStateSchema>;

export interface SubjectResult {
  subjectId: string;
  marks: number | null;
  maxMarks: number;
  percent: number | null;
  grade: string;
  absent: boolean;
}

export interface StudentResult {
  studentId: string;
  examId: string;
  subjects: SubjectResult[];
  total: number;
  maxTotal: number;
  percent: number;
  grade: string;
  rank: number;
  passed: boolean;
}
