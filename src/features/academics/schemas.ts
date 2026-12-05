import { z } from 'zod';

import type { Room, SchoolClass, Subject } from '@/features/academics/types';

export const CLASS_STAGES = ['Pre-primary', 'Primary', 'Middle', 'Secondary', 'Senior secondary'] as const satisfies readonly SchoolClass['stage'][];
export const SUBJECT_TYPES = ['Scholastic', 'Co-scholastic', 'Elective'] as const satisfies readonly Subject['type'][];
export const ROOM_TYPES = ['Classroom', 'Lab', 'Library', 'Hall', 'Office'] as const satisfies readonly Room['type'][];

/** Teachers who can be mapped to a subject in a section. */
export const SUBJECT_TEACHER_DESIGNATIONS = ['PGT', 'TGT', 'PRT'] as const;

const requiredNumber = (message: string) => z.number({ error: message }).int(message);

export const classFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter the class name'),
  stage: z.enum(CLASS_STAGES),
  order: requiredNumber('Enter the display order').min(1, 'Order starts at 1').max(99, 'Keep order under 100'),
  stream: z.string().trim().optional(),
});
export type ClassFormValues = z.infer<typeof classFormSchema>;

export const emptyClassForm: ClassFormValues = { name: '', stage: 'Primary', order: 1, stream: '' };

export function classToForm(c: SchoolClass): ClassFormValues {
  return { name: c.name, stage: c.stage, order: c.order, stream: c.stream ?? '' };
}

export const sectionFormSchema = z.object({
  classId: z.string().min(1, 'Select a class'),
  name: z.string().trim().min(1, 'Enter the section name').max(3, 'Use a short label such as A or B'),
  capacity: requiredNumber('Enter the capacity').min(1, 'Capacity must be at least 1').max(120, 'Capacity looks too high'),
  classTeacherId: z.string().optional(),
  roomId: z.string().optional(),
});
export type SectionFormValues = z.infer<typeof sectionFormSchema>;

export const emptySectionForm = (classId = ''): SectionFormValues => ({ classId, name: '', capacity: 40, classTeacherId: undefined, roomId: undefined });

export const subjectFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter the subject name'),
  code: z
    .string()
    .trim()
    .min(2, 'Code needs at least 2 characters')
    .max(8, 'Keep the code under 8 characters')
    .regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  type: z.enum(SUBJECT_TYPES),
  classIds: z.array(z.string()).min(1, 'Pick at least one class'),
});
export type SubjectFormValues = z.infer<typeof subjectFormSchema>;

export const emptySubjectForm: SubjectFormValues = { name: '', code: '', type: 'Scholastic', classIds: [] };

export function subjectToForm(s: Subject): SubjectFormValues {
  return { name: s.name, code: s.code, type: s.type, classIds: [...s.classIds] };
}

export const houseFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter the house name'),
  color: z.string().trim().min(1, 'Pick a colour'),
});
export type HouseFormValues = z.infer<typeof houseFormSchema>;
export const emptyHouseForm: HouseFormValues = { name: '', color: '#1d4ed8' };

export const roomFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter the room name or number'),
  type: z.enum(ROOM_TYPES),
  capacity: requiredNumber('Enter the capacity').min(1, 'Capacity must be at least 1').max(1000, 'Capacity looks too high'),
});
export type RoomFormValues = z.infer<typeof roomFormSchema>;
export const emptyRoomForm: RoomFormValues = { name: '', type: 'Classroom', capacity: 40 };

/** Defaults used when a subject is mapped to a section for the first time. */
export const DEFAULT_PERIODS_PER_WEEK = 5;
export const DEFAULT_MAX_MARKS = 100;
export const PERIODS_PER_WEEK_RANGE = { min: 1, max: 12 } as const;
export const MAX_MARKS_RANGE = { min: 1, max: 500 } as const;

/** Sentinel for "no selection" in Radix selects, which cannot hold an empty-string item. */
export const NONE_VALUE = '__none__';
