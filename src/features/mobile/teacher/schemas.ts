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
