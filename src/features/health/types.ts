import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const healthVisitSchema = baseEntitySchema.extend({
  studentId: z.string(),
  date: z.string(),
  time: z.string(),
  complaint: z.string().min(1),
  medicineGiven: z.string().optional(),
  action: z.string(),
  parentNotified: z.boolean(),
  referredTo: z.string().optional(),
  nurseName: z.string(),
});
export type HealthVisit = z.infer<typeof healthVisitSchema>;

export const campusVisitorSchema = baseEntitySchema.extend({
  passNo: z.string(),
  name: z.string().min(1),
  phoneLast4: z.string().optional(),
  toMeet: z.string(),
  purpose: z.enum(['Meeting', 'Fee query', 'Admission enquiry', 'Delivery', 'Vendor', 'Parent visit', 'Other']),
  date: z.string(),
  inTime: z.string(),
  outTime: z.string().optional(),
  preApproved: z.boolean(),
  idVerified: z.boolean(),
});
export type CampusVisitor = z.infer<typeof campusVisitorSchema>;

export const INCIDENT_TYPES = ['Injury', 'Fight', 'Hazard', 'Fire', 'Medical emergency', 'Bullying', 'Property damage', 'Other'] as const;

export const safetyIncidentSchema = baseEntitySchema.extend({
  date: z.string(),
  time: z.string(),
  type: z.enum(INCIDENT_TYPES),
  location: z.string(),
  description: z.string().min(1),
  severity: z.enum(['Low', 'Medium', 'High']),
  reportedBy: z.string(),
  studentId: z.string().optional(),
  status: z.enum(['Open', 'In progress', 'Resolved']),
  followUp: z.string().optional(),
  parentInformed: z.boolean(),
});
export type SafetyIncident = z.infer<typeof safetyIncidentSchema>;

export const DRILL_TYPES = ['Fire evacuation', 'Earthquake', 'Lockdown', 'First-aid'] as const;

export const drillSchema = baseEntitySchema.extend({
  type: z.enum(DRILL_TYPES),
  date: z.string(),
  durationMins: z.number().optional(),
  participants: z.string(),
  result: z.enum(['Scheduled', 'All clear', 'Issues found']),
  notes: z.string().optional(),
});
export type Drill = z.infer<typeof drillSchema>;

export const emergencyContactSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  role: z.string(),
  phone: z.string(),
  available: z.string(),
  order: z.number(),
});
export type EmergencyContact = z.infer<typeof emergencyContactSchema>;

export const healthStateSchema = z.object({
  visits: z.array(healthVisitSchema),
  visitors: z.array(campusVisitorSchema),
  incidents: z.array(safetyIncidentSchema),
  drills: z.array(drillSchema),
  contacts: z.array(emergencyContactSchema),
  visitorCounter: z.number(),
});
export type HealthState = z.infer<typeof healthStateSchema>;

export interface HealthStats {
  visitsToday: number;
  visitsThisWeek: number;
  studentsWithConditions: number;
  studentsWithAllergies: number;
  vaccinationsDue: number;
  incidentsThisMonth: number;
  openIncidents: number;
  drillsDone: number;
  drillsPlanned: number;
  visitorsOnCampus: number;
  visitorsToday: number;
  visitsByClass: { classLabel: string; count: number }[];
  incidentTypes: { type: string; count: number }[];
  commonComplaints: { complaint: string; count: number }[];
}
