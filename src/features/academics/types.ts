import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const classSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  order: z.number(),
  stream: z.string().optional(),
  stage: z.enum(['Pre-primary', 'Primary', 'Middle', 'Secondary', 'Senior secondary']),
});
export type SchoolClass = z.infer<typeof classSchema>;

export const sectionSchema = baseEntitySchema.extend({
  classId: z.string(),
  name: z.string().min(1),
  classTeacherId: z.string().optional(),
  capacity: z.number().min(1),
  roomId: z.string().optional(),
});
export type Section = z.infer<typeof sectionSchema>;

export const subjectSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  code: z.string().min(1),
  type: z.enum(['Scholastic', 'Co-scholastic', 'Elective']),
  classIds: z.array(z.string()),
});
export type Subject = z.infer<typeof subjectSchema>;

export const subjectMappingSchema = baseEntitySchema.extend({
  sectionId: z.string(),
  subjectId: z.string(),
  teacherId: z.string().optional(),
  periodsPerWeek: z.number().min(1).max(12),
  maxMarks: z.number().min(1),
});
export type SubjectMapping = z.infer<typeof subjectMappingSchema>;

export const houseSchema = baseEntitySchema.extend({
  name: z.string(),
  color: z.string(),
  captainStudentId: z.string().optional(),
});
export type House = z.infer<typeof houseSchema>;

export const roomSchema = baseEntitySchema.extend({
  name: z.string(),
  type: z.enum(['Classroom', 'Lab', 'Library', 'Hall', 'Office']),
  capacity: z.number(),
});
export type Room = z.infer<typeof roomSchema>;

export const timetableSlotSchema = baseEntitySchema.extend({
  sectionId: z.string(),
  /** 1 = Monday … 6 = Saturday */
  day: z.number().min(1).max(6),
  period: z.number().min(1).max(10),
  subjectId: z.string(),
  teacherId: z.string(),
  roomId: z.string().optional(),
});
export type TimetableSlot = z.infer<typeof timetableSlotSchema>;

export const periodDefSchema = z.object({
  period: z.number(),
  label: z.string(),
  start: z.string(),
  end: z.string(),
  isBreak: z.boolean(),
});
export type PeriodDef = z.infer<typeof periodDefSchema>;

export const calendarEventSchema = baseEntitySchema.extend({
  title: z.string().min(1),
  type: z.enum(['Holiday', 'Vacation', 'Exam', 'PTM', 'Event', 'Working day']),
  startDate: z.string(),
  endDate: z.string(),
  audience: z.enum(['All', 'Students', 'Staff', 'Parents']),
  description: z.string().optional(),
});
export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export const homeworkSubmissionSchema = z.object({
  studentId: z.string(),
  status: z.enum(['Pending', 'Submitted', 'Late', 'Checked']),
  submittedOn: z.string().optional(),
  remark: z.string().optional(),
});

export const homeworkSchema = baseEntitySchema.extend({
  sectionId: z.string(),
  subjectId: z.string(),
  teacherId: z.string(),
  title: z.string().min(1),
  description: z.string(),
  assignedOn: z.string(),
  dueDate: z.string(),
  submissions: z.array(homeworkSubmissionSchema),
});
export type Homework = z.infer<typeof homeworkSchema>;
export type HomeworkSubmission = z.infer<typeof homeworkSubmissionSchema>;

export const syllabusChapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  plannedWeeks: z.number(),
  status: z.enum(['Not started', 'In progress', 'Completed']),
  completedOn: z.string().optional(),
});

export const syllabusSchema = baseEntitySchema.extend({
  classId: z.string(),
  subjectId: z.string(),
  teacherId: z.string().optional(),
  chapters: z.array(syllabusChapterSchema),
});
export type Syllabus = z.infer<typeof syllabusSchema>;
export type SyllabusChapter = z.infer<typeof syllabusChapterSchema>;

export const lessonPlanSchema = baseEntitySchema.extend({
  teacherId: z.string(),
  sectionId: z.string(),
  subjectId: z.string(),
  weekStart: z.string(),
  topic: z.string(),
  objectives: z.string(),
  status: z.enum(['Draft', 'Submitted', 'Approved', 'Returned']),
});
export type LessonPlan = z.infer<typeof lessonPlanSchema>;

export const onlineClassSchema = baseEntitySchema.extend({
  sectionId: z.string(),
  subjectId: z.string(),
  teacherId: z.string(),
  date: z.string(),
  time: z.string(),
  platform: z.enum(['Google Meet', 'Zoom', 'Microsoft Teams']),
  link: z.string(),
  status: z.enum(['Scheduled', 'Live', 'Completed', 'Cancelled']),
});
export type OnlineClass = z.infer<typeof onlineClassSchema>;

export const studyMaterialSchema = baseEntitySchema.extend({
  classId: z.string(),
  subjectId: z.string(),
  title: z.string(),
  type: z.enum(['PDF', 'Video', 'Link', 'Worksheet']),
  uploadedBy: z.string(),
  uploadedOn: z.string(),
  downloads: z.number(),
});
export type StudyMaterial = z.infer<typeof studyMaterialSchema>;

export const academicsStateSchema = z.object({
  classes: z.array(classSchema),
  sections: z.array(sectionSchema),
  subjects: z.array(subjectSchema),
  mappings: z.array(subjectMappingSchema),
  houses: z.array(houseSchema),
  rooms: z.array(roomSchema),
  periods: z.array(periodDefSchema),
});
export type AcademicsState = z.infer<typeof academicsStateSchema>;

export const DAY_LABELS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
