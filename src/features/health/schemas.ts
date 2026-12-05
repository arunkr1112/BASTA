import { z } from 'zod';

import {
  campusVisitorSchema,
  DRILL_TYPES,
  INCIDENT_TYPES,
  safetyIncidentSchema,
} from '@/features/health/types';

// ---- Health room visit ------------------------------------------------------

export const visitFormSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  date: z.string().min(1, 'Select a date'),
  time: z.string().min(1, 'Enter a time'),
  complaint: z.string().trim().min(2, 'Enter the complaint'),
  medicineGiven: z.string().trim().optional(),
  action: z.string().trim().min(2, 'Enter the action taken'),
  parentNotified: z.boolean(),
  referredTo: z.string().trim().optional(),
});
export type VisitFormValues = z.infer<typeof visitFormSchema>;
export const emptyVisitForm = (today: string, time: string): VisitFormValues => ({
  studentId: '',
  date: today,
  time,
  complaint: '',
  medicineGiven: '',
  action: '',
  parentNotified: false,
  referredTo: '',
});

// ---- Campus visitor ----------------------------------------------------------

const VISITOR_PURPOSES = campusVisitorSchema.shape.purpose.options;

export const checkInFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter the visitor name'),
  phoneLast4: z
    .string()
    .trim()
    .max(4, 'Last 4 digits only')
    .optional(),
  toMeet: z.string().trim().min(2, 'Enter who they are meeting'),
  purpose: z.enum(VISITOR_PURPOSES),
  preApproved: z.boolean(),
  idVerified: z.boolean(),
});
export type CheckInFormValues = z.infer<typeof checkInFormSchema>;
export const emptyCheckInForm: CheckInFormValues = {
  name: '',
  phoneLast4: '',
  toMeet: '',
  purpose: VISITOR_PURPOSES[0],
  preApproved: false,
  idVerified: false,
};

// ---- Safety incident ----------------------------------------------------------

const SEVERITIES = safetyIncidentSchema.shape.severity.options;
export const INCIDENT_STATUSES = safetyIncidentSchema.shape.status.options;

export const incidentFormSchema = z.object({
  date: z.string().min(1, 'Select a date'),
  time: z.string().min(1, 'Enter a time'),
  type: z.enum(INCIDENT_TYPES),
  location: z.string().trim().min(2, 'Enter the location'),
  description: z.string().trim().min(3, 'Describe what happened'),
  severity: z.enum(SEVERITIES),
  studentId: z.string().optional(),
  parentInformed: z.boolean(),
});
export type IncidentFormValues = z.infer<typeof incidentFormSchema>;
export const emptyIncidentForm = (today: string, time: string): IncidentFormValues => ({
  date: today,
  time,
  type: INCIDENT_TYPES[0],
  location: '',
  description: '',
  severity: 'Low',
  studentId: '',
  parentInformed: false,
});

export const followUpFormSchema = z.object({
  followUp: z.string().trim().optional(),
});
export type FollowUpFormValues = z.infer<typeof followUpFormSchema>;

// ---- Drills -------------------------------------------------------------------

export const scheduleDrillFormSchema = z.object({
  type: z.enum(DRILL_TYPES),
  date: z.string().min(1, 'Select a date'),
  participants: z.string().trim().min(2, 'Describe who takes part'),
});
export type ScheduleDrillFormValues = z.infer<typeof scheduleDrillFormSchema>;
export const emptyScheduleDrillForm = (today: string): ScheduleDrillFormValues => ({
  type: DRILL_TYPES[0],
  date: today,
  participants: '',
});

const DRILL_RESULTS = ['All clear', 'Issues found'] as const;

export const completeDrillFormSchema = z.object({
  durationMins: z.coerce.number().int('Whole minutes only').min(1, 'Enter the duration'),
  result: z.enum(DRILL_RESULTS),
  notes: z.string().trim().optional(),
});
export type CompleteDrillFormValues = z.infer<typeof completeDrillFormSchema>;
export const emptyCompleteDrillForm: CompleteDrillFormValues = {
  durationMins: 15,
  result: 'All clear',
  notes: '',
};

// ---- Emergency contact ----------------------------------------------------------

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name'),
  role: z.string().trim().min(2, 'Enter a role'),
  phone: z.string().trim().min(5, 'Enter a phone number'),
  available: z.string().trim().min(1, 'Enter availability, e.g. 24x7'),
  order: z.coerce.number().int('Whole numbers only').min(1, 'Must be 1 or more'),
});
export type ContactFormValues = z.infer<typeof contactFormSchema>;
export const emptyContactForm = (nextOrder: number): ContactFormValues => ({
  name: '',
  role: '',
  phone: '',
  available: '',
  order: nextOrder,
});

// ---- Broadcast alert ----------------------------------------------------------

export const broadcastFormSchema = z.object({
  message: z.string().trim().min(5, 'Enter a message for responders'),
});
export type BroadcastFormValues = z.infer<typeof broadcastFormSchema>;
export const emptyBroadcastForm: BroadcastFormValues = { message: '' };
