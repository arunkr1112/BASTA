import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const CHANNELS = ['App', 'SMS', 'WhatsApp', 'Email'] as const;
export type Channel = (typeof CHANNELS)[number];

/** Audience: a fixed group or a class/section id prefixed with class:/section: */
export const audienceSchema = z.string();

export const noticeSchema = baseEntitySchema.extend({
  title: z.string().min(1),
  body: z.string().min(1),
  audience: audienceSchema,
  channels: z.array(z.enum(CHANNELS)),
  publishOn: z.string(),
  status: z.enum(['Draft', 'Pending approval', 'Scheduled', 'Published']),
  sentTo: z.number(),
  readCount: z.number(),
  createdBy: z.string(),
  category: z.enum(['General', 'Academic', 'Fees', 'Event', 'Holiday', 'Transport', 'Urgent']),
});
export type Notice = z.infer<typeof noticeSchema>;

export const messageTemplateSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  channel: z.enum(CHANNELS),
  body: z.string().min(1),
  dltApproved: z.boolean(),
  variables: z.array(z.string()),
});
export type MessageTemplate = z.infer<typeof messageTemplateSchema>;

export const messageLogSchema = baseEntitySchema.extend({
  date: z.string(),
  time: z.string(),
  templateName: z.string(),
  audience: audienceSchema,
  channel: z.enum(CHANNELS),
  recipients: z.number(),
  delivered: z.number(),
  failed: z.number(),
  status: z.enum(['Queued', 'Sent', 'Partially delivered', 'Failed']),
  sentBy: z.string(),
  preview: z.string(),
});
export type MessageLog = z.infer<typeof messageLogSchema>;

export const ptmBookingSchema = z.object({
  time: z.string(),
  teacherId: z.string(),
  studentId: z.string().optional(),
  guardianName: z.string().optional(),
  status: z.enum(['Open', 'Booked', 'Attended', 'No-show']),
});

export const ptmEventSchema = baseEntitySchema.extend({
  title: z.string(),
  date: z.string(),
  classIds: z.array(z.string()),
  slotMins: z.number(),
  start: z.string(),
  end: z.string(),
  bookings: z.array(ptmBookingSchema),
  status: z.enum(['Scheduled', 'Completed']),
});
export type PtmEvent = z.infer<typeof ptmEventSchema>;
export type PtmBooking = z.infer<typeof ptmBookingSchema>;

export const schoolEventSchema = baseEntitySchema.extend({
  title: z.string().min(1),
  date: z.string(),
  venue: z.string(),
  audience: audienceSchema,
  description: z.string().optional(),
  rsvpYes: z.number(),
  rsvpNo: z.number(),
  status: z.enum(['Planning', 'Open', 'Completed']),
});
export type SchoolEvent = z.infer<typeof schoolEventSchema>;

export const surveySchema = baseEntitySchema.extend({
  title: z.string().min(1),
  audience: audienceSchema,
  questions: z.array(z.string()),
  sentOn: z.string().optional(),
  sent: z.number(),
  responses: z.number(),
  status: z.enum(['Draft', 'Active', 'Closed']),
  avgRating: z.number().optional(),
  ratings: z.record(z.string(), z.number()).optional(),
});
export type Survey = z.infer<typeof surveySchema>;

export const COMPLAINT_CATEGORIES = ['Transport', 'Academic', 'Fees', 'Facility', 'Canteen', 'Behaviour', 'Other'] as const;

export const complaintSchema = baseEntitySchema.extend({
  ticketNo: z.string(),
  parentName: z.string(),
  studentId: z.string().optional(),
  subject: z.string().min(1),
  description: z.string().optional(),
  category: z.enum(COMPLAINT_CATEGORIES),
  date: z.string(),
  assignedTo: z.string().optional(),
  status: z.enum(['Open', 'In progress', 'Resolved', 'Escalated']),
  resolution: z.string().optional(),
  resolvedOn: z.string().optional(),
  slaDays: z.number(),
});
export type Complaint = z.infer<typeof complaintSchema>;

export const communicationStateSchema = z.object({
  notices: z.array(noticeSchema),
  templates: z.array(messageTemplateSchema),
  messages: z.array(messageLogSchema),
  ptm: z.array(ptmEventSchema),
  events: z.array(schoolEventSchema),
  surveys: z.array(surveySchema),
  complaints: z.array(complaintSchema),
  credits: z.object({ sms: z.number(), whatsapp: z.number(), smsUsedThisMonth: z.number() }),
  complaintCounter: z.number(),
});
export type CommunicationState = z.infer<typeof communicationStateSchema>;

export interface ParentAccountRow {
  guardianId: string;
  name: string;
  relation: string;
  mobile: string;
  studentId: string;
  studentName: string;
  classLabel: string;
  appInstalled: boolean;
  consentGiven: boolean;
  lastLogin?: string;
  isPrimary: boolean;
}

export interface CommunicationStats {
  messagesThisMonth: number;
  deliveryRate: number;
  appAdoption: number;
  readRate: number;
  smsCredits: number;
  noticesThisWeek: number;
  openComplaints: number;
  avgResponseDays: number;
  ptmBookedPercent: number;
  byChannel: { channel: string; sent: number; delivered: number }[];
  readRateByCategory: { category: string; rate: number }[];
  consentCoverage: number;
}
