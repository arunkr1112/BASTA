import { z } from 'zod';

import { FEE_SLABS } from '@/features/transport/types';
import { todayISO } from '@/lib/format';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NONE = '__none__';

/** Sentinel used by optional selects (vehicle/driver/attendant) so the Select always has a value. */
export const NO_SELECTION = NONE;

/** Map the select sentinel back to an optional reference id. */
export const refOrUndefined = (v: string) => (v === NONE || v === '' ? undefined : v);

export const routeFormSchema = z.object({
  name: z.string().min(2, 'Enter a route name'),
  startPoint: z.string().min(1, 'Enter the start point'),
  endPoint: z.string().min(1, 'Enter the end point'),
  vehicleId: z.string(),
  driverId: z.string(),
  attendantId: z.string(),
  distanceKm: z.number({ message: 'Enter the distance in km' }).min(0.1, 'Distance must be greater than zero'),
  active: z.boolean(),
});
export type RouteFormValues = z.infer<typeof routeFormSchema>;

export const emptyRouteForm: RouteFormValues = {
  name: '',
  startPoint: 'School',
  endPoint: '',
  vehicleId: NONE,
  driverId: NONE,
  attendantId: NONE,
  distanceKm: Number.NaN,
  active: true,
};

export const stopFormSchema = z.object({
  name: z.string().min(2, 'Enter the stop name'),
  order: z.number({ message: 'Enter the stop order' }).int('Order must be a whole number').min(1, 'Order starts at 1'),
  pickupTime: z.string().regex(TIME_RE, 'Use 24-hour HH:MM'),
  dropTime: z.string().regex(TIME_RE, 'Use 24-hour HH:MM'),
  slab: z.enum(FEE_SLABS),
  lat: z.number({ message: 'Enter the latitude' }).min(-90).max(90),
  lng: z.number({ message: 'Enter the longitude' }).min(-180).max(180),
});
export type StopFormValues = z.infer<typeof stopFormSchema>;

export const emptyStopForm = (order: number): StopFormValues => ({
  name: '',
  order,
  pickupTime: '07:00',
  dropTime: '14:00',
  slab: 'Slab A',
  lat: Number.NaN,
  lng: Number.NaN,
});

export const vehicleFormSchema = z.object({
  regNo: z.string().min(4, 'Enter the registration number'),
  type: z.enum(['Bus', 'Mini bus', 'Van']),
  seats: z.number({ message: 'Enter seat count' }).int().min(1, 'At least one seat'),
  insuranceExpiry: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  fitnessExpiry: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  pucExpiry: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  permitExpiry: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  lastServiceOn: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  nextServiceOn: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  odometerKm: z.number({ message: 'Enter the odometer reading' }).min(0),
  gpsLinked: z.boolean(),
  status: z.enum(['Active', 'In workshop', 'Retired']),
});
export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

export const emptyVehicleForm: VehicleFormValues = {
  regNo: '',
  type: 'Bus',
  seats: 40,
  insuranceExpiry: '',
  fitnessExpiry: '',
  pucExpiry: '',
  permitExpiry: '',
  lastServiceOn: '',
  nextServiceOn: '',
  odometerKm: 0,
  gpsLinked: true,
  status: 'Active',
};

export const incidentFormSchema = z.object({
  routeId: z.string().min(1, 'Select a route'),
  date: z.string().regex(ISO_DATE_RE, 'Pick a date'),
  time: z.string().regex(TIME_RE, 'Use 24-hour HH:MM'),
  type: z.enum(['Delay', 'Breakdown', 'Accident', 'Misbehaviour', 'SOS', 'Other']),
  severity: z.enum(['Low', 'Medium', 'High']),
  description: z.string().min(5, 'Describe what happened'),
  sos: z.boolean(),
});
export type IncidentFormValues = z.infer<typeof incidentFormSchema>;

export const emptyIncidentForm = (today = todayISO()): IncidentFormValues => ({
  routeId: '',
  date: today,
  time: '07:30',
  type: 'Delay',
  severity: 'Low',
  description: '',
  sos: false,
});

export const vehicleCheckFormSchema = z.object({
  vehicleId: z.string().min(1, 'Select a vehicle'),
  routeId: z.string().min(1, 'Select a route'),
  items: z.array(z.object({ label: z.string(), ok: z.boolean() })).min(1),
  note: z.string().optional(),
});
export type VehicleCheckFormValues = z.infer<typeof vehicleCheckFormSchema>;

/** Convert a numeric input change into a number (NaN when blank) so Zod can report "required". */
export const numberFromInput = (e: { target: { value: string; valueAsNumber: number } }) =>
  e.target.value === '' ? Number.NaN : e.target.valueAsNumber;

/** Display value for a numeric RHF field (blank when NaN). */
export const numberValue = (n: number | undefined) => (n === undefined || Number.isNaN(n) ? '' : n);
