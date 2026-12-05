import { z } from 'zod';

import { DEMO_TODAY_ISO } from '@/mocks/rng';

export const homeworkFormSchema = z.object({
  sectionId: z.string().min(1, 'Select a section'),
  subjectId: z.string().min(1, 'Select a subject'),
  title: z.string().min(3, 'Give the homework a title'),
  description: z.string().min(3, 'Describe what students should do'),
  dueDate: z.string().min(1, 'Due date is required'),
});
export type HomeworkFormValues = z.infer<typeof homeworkFormSchema>;

export function emptyHomeworkForm(sectionId = '', subjectId = ''): HomeworkFormValues {
  const due = new Date(`${DEMO_TODAY_ISO}T00:00:00`);
  due.setDate(due.getDate() + 2);
  return { sectionId, subjectId, title: '', description: '', dueDate: due.toISOString().slice(0, 10) };
}

export const STAFF_LEAVE_TYPES = ['Casual', 'Sick', 'Earned', 'Maternity', 'Unpaid'] as const;

export const staffLeaveFormSchema = z
  .object({
    type: z.enum(STAFF_LEAVE_TYPES),
    from: z.string().min(1, 'Select the first day'),
    to: z.string().min(1, 'Select the last day'),
    reason: z.string().min(5, 'Tell the office why (at least 5 characters)'),
  })
  .refine((v) => v.to >= v.from, { message: 'Last day cannot be before the first day', path: ['to'] });
export type StaffLeaveFormValues = z.infer<typeof staffLeaveFormSchema>;

export const emptyStaffLeaveForm: StaffLeaveFormValues = {
  type: 'Casual',
  from: DEMO_TODAY_ISO,
  to: DEMO_TODAY_ISO,
  reason: '',
};

export const lessonPlanFormSchema = z.object({
  sectionId: z.string().min(1, 'Select a section'),
  subjectId: z.string().min(1, 'Select a subject'),
  weekStart: z.string().min(1, 'Select the week'),
  topic: z.string().min(2, 'Give the week a topic'),
  objectives: z.string().min(5, 'Describe the learning objectives'),
});
export type LessonPlanFormValues = z.infer<typeof lessonPlanFormSchema>;

export function emptyLessonPlanForm(sectionId = '', subjectId = ''): LessonPlanFormValues {
  return { sectionId, subjectId, weekStart: DEMO_TODAY_ISO, topic: '', objectives: '' };
}

export const ONLINE_PLATFORMS = ['Google Meet', 'Zoom', 'Microsoft Teams'] as const;

export const onlineClassFormSchema = z.object({
  sectionId: z.string().min(1, 'Select a section'),
  subjectId: z.string().min(1, 'Select a subject'),
  date: z.string().min(1, 'Select a date'),
  time: z.string().min(1, 'Select a time'),
  platform: z.enum(ONLINE_PLATFORMS),
  link: z.string().min(4, 'Paste the meeting link'),
});
export type OnlineClassFormValues = z.infer<typeof onlineClassFormSchema>;

export function emptyOnlineClassForm(sectionId = '', subjectId = ''): OnlineClassFormValues {
  return { sectionId, subjectId, date: DEMO_TODAY_ISO, time: '09:00', platform: 'Google Meet', link: '' };
}
