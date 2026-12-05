import { z } from 'zod';

import { CHANNELS, COMPLAINT_CATEGORIES, type MessageTemplate, type Notice, type SchoolEvent } from '@/features/communication/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';

export const NOTICE_CATEGORIES = ['General', 'Academic', 'Fees', 'Event', 'Holiday', 'Transport', 'Urgent'] as const;
export const AUDIENCE_GROUPS = ['All', 'Parents', 'Students', 'Staff'] as const;

/** `All` | `Parents` | `Students` | `Staff` | `class:<id>` | `section:<id>` with a non-empty id. */
export const audienceValueSchema = z
  .string()
  .refine((a) => (AUDIENCE_GROUPS as readonly string[]).includes(a) || /^(class|section):.+$/.test(a), 'Choose who should receive this');

// ---- Notices ------------------------------------------------------------

export const noticeFormSchema = z.object({
  title: z.string().min(3, 'Give the notice a title'),
  body: z.string().min(10, 'Write the notice text (at least 10 characters)'),
  category: z.enum(NOTICE_CATEGORIES),
  audience: audienceValueSchema,
  channels: z.array(z.enum(CHANNELS)).min(1, 'Pick at least one channel'),
  publishOn: z.string().min(1, 'Choose a publish date'),
  requiresApproval: z.boolean(),
});
export type NoticeFormValues = z.infer<typeof noticeFormSchema>;

export const emptyNoticeForm: NoticeFormValues = {
  title: '',
  body: '',
  category: 'General',
  audience: 'Parents',
  channels: ['App'],
  publishOn: DEMO_TODAY_ISO,
  requiresApproval: false,
};

export function noticeToForm(n: Notice): NoticeFormValues {
  return {
    title: n.title,
    body: n.body,
    category: n.category,
    audience: n.audience,
    channels: n.channels,
    publishOn: n.publishOn,
    requiresApproval: n.status === 'Pending approval',
  };
}

// ---- Messages -----------------------------------------------------------

export const composeSchema = z.object({
  channel: z.enum(CHANNELS),
  templateId: z.string(),
  body: z.string().min(1, 'Write a message').max(1000, 'Keep the message under 1000 characters'),
  audience: audienceValueSchema,
});
export type ComposeValues = z.infer<typeof composeSchema>;

export const emptyComposeForm: ComposeValues = { channel: 'SMS', templateId: '', body: '', audience: 'Parents' };

export const templateFormSchema = z.object({
  name: z.string().min(2, 'Name the template'),
  channel: z.enum(CHANNELS),
  body: z.string().min(5, 'Write the template text'),
  dltApproved: z.boolean(),
});
export type TemplateFormValues = z.infer<typeof templateFormSchema>;

export const emptyTemplateForm: TemplateFormValues = { name: '', channel: 'SMS', body: '', dltApproved: false };

export function templateToForm(t: MessageTemplate): TemplateFormValues {
  return { name: t.name, channel: t.channel, body: t.body, dltApproved: t.dltApproved };
}

/** Variables are the `{placeholders}` used in the body. */
export function extractVariables(body: string): string[] {
  return [...new Set([...body.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!))];
}

export const topUpSchema = z.object({
  amount: z.coerce.number().int().min(500, 'Minimum top-up is 500 credits').max(100000, 'Maximum top-up is 1,00,000 credits'),
});
export type TopUpValues = z.infer<typeof topUpSchema>;

// ---- PTM & events -------------------------------------------------------

export const ptmFormSchema = z
  .object({
    title: z.string().min(3, 'Give the PTM a title'),
    date: z.string().min(1, 'Choose a date'),
    classIds: z.array(z.string()).min(1, 'Select at least one class'),
    slotMins: z.coerce.number().int().min(5, 'At least 5 minutes').max(60, 'At most 60 minutes'),
    start: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a start time'),
    end: z.string().regex(/^\d{2}:\d{2}$/, 'Choose an end time'),
    teacherIds: z.array(z.string()).min(1, 'Select at least one teacher'),
  })
  .refine((v) => v.start < v.end, { path: ['end'], message: 'End time must be after the start time' });
export type PtmFormValues = z.infer<typeof ptmFormSchema>;

export const emptyPtmForm: PtmFormValues = {
  title: '',
  date: DEMO_TODAY_ISO,
  classIds: [],
  slotMins: 15,
  start: '09:00',
  end: '13:00',
  teacherIds: [],
};

export const bookSlotSchema = z.object({
  studentId: z.string().min(1, 'Pick the student'),
  guardianName: z.string().min(2, 'Enter the guardian name'),
});
export type BookSlotValues = z.infer<typeof bookSlotSchema>;

export const eventFormSchema = z.object({
  title: z.string().min(3, 'Give the event a title'),
  date: z.string().min(1, 'Choose a date'),
  venue: z.string().min(2, 'Enter the venue'),
  audience: audienceValueSchema,
  description: z.string(),
  status: z.enum(['Planning', 'Open', 'Completed']),
});
export type EventFormValues = z.infer<typeof eventFormSchema>;

export const emptyEventForm: EventFormValues = { title: '', date: DEMO_TODAY_ISO, venue: '', audience: 'All', description: '', status: 'Planning' };

export function eventToForm(e: SchoolEvent): EventFormValues {
  return { title: e.title, date: e.date, venue: e.venue, audience: e.audience, description: e.description ?? '', status: e.status };
}

// ---- Surveys ------------------------------------------------------------

export const surveyFormSchema = z.object({
  title: z.string().min(3, 'Give the survey a title'),
  audience: audienceValueSchema,
  questions: z.array(z.object({ text: z.string().min(3, 'Write the question') })).min(1, 'Add at least one question'),
});
export type SurveyFormValues = z.infer<typeof surveyFormSchema>;

export const emptySurveyForm: SurveyFormValues = { title: '', audience: 'Parents', questions: [{ text: '' }] };

// ---- Complaints ---------------------------------------------------------

export const complaintFormSchema = z.object({
  parentName: z.string().min(2, 'Enter the parent’s name'),
  studentId: z.string(),
  subject: z.string().min(3, 'Summarise the request'),
  description: z.string(),
  category: z.enum(COMPLAINT_CATEGORIES),
});
export type ComplaintFormValues = z.infer<typeof complaintFormSchema>;

export const emptyComplaintForm: ComplaintFormValues = { parentName: '', studentId: '', subject: '', description: '', category: 'Other' };

export const assignSchema = z.object({ assignedTo: z.string().min(1, 'Choose a staff member') });
export type AssignValues = z.infer<typeof assignSchema>;

export const resolveSchema = z.object({ resolution: z.string().min(5, 'Describe how it was resolved') });
export type ResolveValues = z.infer<typeof resolveSchema>;
