import { z } from 'zod';

import { HOSTEL_PLANS } from '@/features/hostel/types';

const PLAN_NAMES = Object.keys(HOSTEL_PLANS) as [keyof typeof HOSTEL_PLANS, ...(keyof typeof HOSTEL_PLANS)[]];

// ---- Block ----------------------------------------------------------------

export const blockFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter a block name'),
  type: z.enum(['Boys', 'Girls']),
  wardenName: z.string().trim().min(2, 'Enter the warden name'),
});
export type BlockFormValues = z.infer<typeof blockFormSchema>;
export const emptyBlockForm: BlockFormValues = { name: '', type: 'Boys', wardenName: '' };

// ---- Room -------------------------------------------------------------------
// Numeric fields use z.coerce.number() — forms built on this schema should use
// useForm<z.input<typeof roomFormSchema>, unknown, z.infer<typeof roomFormSchema>>.

export const roomFormSchema = z.object({
  blockId: z.string().min(1, 'Select a block'),
  number: z.string().trim().min(1, 'Enter a room number'),
  floor: z.coerce.number().int('Whole numbers only').min(0, 'Cannot be negative'),
  beds: z.coerce.number().int('Whole numbers only').min(1, 'At least 1 bed'),
});
export type RoomFormValues = z.infer<typeof roomFormSchema>;
export const emptyRoomForm = { blockId: '', number: '', floor: 1, beds: 2 };

// ---- Allotment --------------------------------------------------------------

export const allotFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  roomId: z.string().min(1, 'Select a room'),
  plan: z.enum(PLAN_NAMES),
});
export type AllotFormValues = z.infer<typeof allotFormSchema>;
export const emptyAllotForm: AllotFormValues = { studentId: '', roomId: '', plan: PLAN_NAMES[0] };

// ---- Transfer -----------------------------------------------------------------

export const transferFormSchema = z.object({
  roomId: z.string().min(1, 'Select a room'),
});
export type TransferFormValues = z.infer<typeof transferFormSchema>;
export const emptyTransferForm: TransferFormValues = { roomId: '' };

// ---- Leave pass ---------------------------------------------------------------

export const PASS_TYPES = ['Weekend leave', 'Medical', 'Outing', 'Vacation'] as const;

export const passFormSchema = z
  .object({
    studentId: z.string().min(1, 'Select a student'),
    type: z.enum(PASS_TYPES),
    from: z.string().min(1, 'Select a from date'),
    to: z.string().min(1, 'Select a to date'),
    reason: z.string().trim().min(3, 'Enter a reason'),
    parentApproved: z.boolean(),
  })
  .refine((v) => v.to >= v.from, { message: 'To date cannot be before the from date', path: ['to'] });
export type PassFormValues = z.infer<typeof passFormSchema>;
export const emptyPassForm = (today: string): PassFormValues => ({
  studentId: '',
  type: 'Weekend leave',
  from: today,
  to: today,
  reason: '',
  parentApproved: false,
});

// ---- Visitor ------------------------------------------------------------------

export const visitorFormSchema = z.object({
  visitorName: z.string().trim().min(2, 'Enter the visitor name'),
  relation: z.string().trim().min(2, 'Enter the relation to the student'),
  studentId: z.string().min(1, 'Select a student'),
  date: z.string().min(1, 'Select a date'),
  inTime: z.string().min(1, 'Enter a time in'),
  purpose: z.string().trim().min(2, 'Enter the purpose of the visit'),
});
export type VisitorFormValues = z.infer<typeof visitorFormSchema>;
export const emptyVisitorForm = (today: string, time: string): VisitorFormValues => ({
  visitorName: '',
  relation: '',
  studentId: '',
  date: today,
  inTime: time,
  purpose: '',
});

// ---- Mess menu ------------------------------------------------------------------

export const menuEditFormSchema = z.object({
  breakfast: z.string().trim().min(1, 'Enter the breakfast menu'),
  lunch: z.string().trim().min(1, 'Enter the lunch menu'),
  snacks: z.string().trim().min(1, 'Enter the snacks menu'),
  dinner: z.string().trim().min(1, 'Enter the dinner menu'),
});
export type MenuEditFormValues = z.infer<typeof menuEditFormSchema>;
export const emptyMenuEditForm: MenuEditFormValues = { breakfast: '', lunch: '', snacks: '', dinner: '' };

// ---- Mess attendance -----------------------------------------------------------
// present uses z.coerce.number() — see note on roomFormSchema above.

export const messAttendanceFormSchema = z.object({
  present: z.coerce.number().int('Whole numbers only').min(0, 'Cannot be negative'),
});
export type MessAttendanceFormValues = z.infer<typeof messAttendanceFormSchema>;
export const emptyMessAttendanceForm = { present: 0 };

// ---- Special diet ---------------------------------------------------------------

export const dietFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  diet: z.string().trim().min(2, 'Describe the diet'),
  notes: z.string().trim().optional(),
});
export type DietFormValues = z.infer<typeof dietFormSchema>;
export const emptyDietForm: DietFormValues = { studentId: '', diet: '', notes: '' };
