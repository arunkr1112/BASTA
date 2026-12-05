import { z } from 'zod';

import type { CalendarEvent, LessonPlan, OnlineClass, StudyMaterial } from '@/features/academics/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

/** Form schemas for timetable, calendar, syllabus, homework and online learning pages. */

export const EVENT_TYPES = ['Holiday', 'Vacation', 'Exam', 'PTM', 'Event', 'Working day'] as const satisfies readonly CalendarEvent['type'][];
export const EVENT_AUDIENCES = ['All', 'Students', 'Staff', 'Parents'] as const satisfies readonly CalendarEvent['audience'][];
export const PLATFORMS = ['Google Meet', 'Zoom', 'Microsoft Teams'] as const satisfies readonly OnlineClass['platform'][];
export const MATERIAL_TYPES = ['PDF', 'Video', 'Link', 'Worksheet'] as const satisfies readonly StudyMaterial['type'][];
export const LESSON_PLAN_STATUSES = ['Draft', 'Submitted', 'Approved', 'Returned'] as const satisfies readonly LessonPlan['status'][];

/** Teacher id the repository treats as "no teacher" when checking clashes. */
export const UNASSIGNED_TEACHER = 'unassigned';

const isoDate = (message: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message);

// Timetable -------------------------------------------------------------------

export const slotFormSchema = z.object({
  subjectId: z.string().min(1, 'Select a subject'),
  teacherId: z.string().min(1, 'Select a teacher'),
  roomId: z.string().optional(),
});
export type SlotFormValues = z.infer<typeof slotFormSchema>;

// Calendar --------------------------------------------------------------------

export const calendarEventFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Enter a title').max(80, 'Keep the title under 80 characters'),
    type: z.enum(EVENT_TYPES),
    startDate: isoDate('Pick a start date'),
    endDate: isoDate('Pick an end date'),
    audience: z.enum(EVENT_AUDIENCES),
    description: z.string().trim().max(500, 'Keep the description under 500 characters').optional(),
  })
  .refine((v) => v.endDate >= v.startDate, { message: 'End date cannot be before the start date', path: ['endDate'] });
export type CalendarEventFormValues = z.infer<typeof calendarEventFormSchema>;

export const emptyCalendarEventForm = (date = DEMO_TODAY_ISO): CalendarEventFormValues => ({
  title: '',
  type: 'Event',
  startDate: date,
  endDate: date,
  audience: 'All',
  description: '',
});

export function calendarEventToForm(e: CalendarEvent): CalendarEventFormValues {
  return { title: e.title, type: e.type, startDate: e.startDate, endDate: e.endDate, audience: e.audience, description: e.description ?? '' };
}

// Lesson plans ----------------------------------------------------------------

export const lessonPlanFormSchema = z.object({
  teacherId: z.string().min(1, 'Select a teacher'),
  sectionId: z.string().min(1, 'Select a section'),
  subjectId: z.string().min(1, 'Select a subject'),
  weekStart: isoDate('Pick the week'),
  topic: z.string().trim().min(1, 'Enter the topic').max(120, 'Keep the topic under 120 characters'),
  objectives: z.string().trim().min(1, 'Describe the learning objectives').max(600, 'Keep objectives under 600 characters'),
});
export type LessonPlanFormValues = z.infer<typeof lessonPlanFormSchema>;

export const emptyLessonPlanForm = (init: Partial<LessonPlanFormValues> = {}): LessonPlanFormValues => ({
  teacherId: '',
  sectionId: '',
  subjectId: '',
  weekStart: DEMO_TODAY_ISO,
  topic: '',
  objectives: '',
  ...init,
});

// Homework --------------------------------------------------------------------

export const homeworkFormSchema = z
  .object({
    sectionId: z.string().min(1, 'Select a section'),
    subjectId: z.string().min(1, 'Select a subject'),
    title: z.string().trim().min(1, 'Enter a title').max(120, 'Keep the title under 120 characters'),
    description: z.string().trim().max(600, 'Keep the description under 600 characters'),
    assignedOn: isoDate('Pick the assigned date'),
    dueDate: isoDate('Pick a due date'),
  })
  .refine((v) => v.dueDate >= v.assignedOn, { message: 'Due date cannot be before the assigned date', path: ['dueDate'] });
export type HomeworkFormValues = z.infer<typeof homeworkFormSchema>;

export const emptyHomeworkForm = (sectionId = ''): HomeworkFormValues => ({
  sectionId,
  subjectId: '',
  title: '',
  description: '',
  assignedOn: DEMO_TODAY_ISO,
  dueDate: DEMO_TODAY_ISO,
});

// Online learning -------------------------------------------------------------

export const onlineClassFormSchema = z.object({
  sectionId: z.string().min(1, 'Select a section'),
  subjectId: z.string().min(1, 'Select a subject'),
  teacherId: z.string().min(1, 'Select a teacher'),
  date: isoDate('Pick a date'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Pick a time'),
  platform: z.enum(PLATFORMS),
});
export type OnlineClassFormValues = z.infer<typeof onlineClassFormSchema>;

export const emptyOnlineClassForm: OnlineClassFormValues = {
  sectionId: '',
  subjectId: '',
  teacherId: '',
  date: DEMO_TODAY_ISO,
  time: '10:00',
  platform: 'Google Meet',
};

export const studyMaterialFormSchema = z.object({
  classId: z.string().min(1, 'Select a class'),
  subjectId: z.string().min(1, 'Select a subject'),
  title: z.string().trim().min(1, 'Enter a title').max(120, 'Keep the title under 120 characters'),
  type: z.enum(MATERIAL_TYPES),
});
export type StudyMaterialFormValues = z.infer<typeof studyMaterialFormSchema>;

export const emptyStudyMaterialForm: StudyMaterialFormValues = { classId: '', subjectId: '', title: '', type: 'PDF' };
