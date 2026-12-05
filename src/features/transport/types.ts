import { z } from 'zod';

import { baseEntitySchema } from '@/services/storage/base-schema';

export const FEE_SLABS = ['Slab A', 'Slab B', 'Slab C'] as const;
export const SLAB_FEE: Record<(typeof FEE_SLABS)[number], number> = { 'Slab A': 600, 'Slab B': 900, 'Slab C': 1200 };

export const stopSchema = baseEntitySchema.extend({
  routeId: z.string(),
  name: z.string().min(1),
  order: z.number(),
  pickupTime: z.string(),
  dropTime: z.string(),
  slab: z.enum(FEE_SLABS),
  lat: z.number(),
  lng: z.number(),
});
export type Stop = z.infer<typeof stopSchema>;

export const routeSchema = baseEntitySchema.extend({
  name: z.string().min(1),
  startPoint: z.string(),
  endPoint: z.string(),
  vehicleId: z.string().optional(),
  driverId: z.string().optional(),
  attendantId: z.string().optional(),
  distanceKm: z.number(),
  active: z.boolean(),
});
export type Route = z.infer<typeof routeSchema>;

export const vehicleSchema = baseEntitySchema.extend({
  regNo: z.string().min(4),
  type: z.enum(['Bus', 'Mini bus', 'Van']),
  seats: z.number().min(1),
  insuranceExpiry: z.string(),
  fitnessExpiry: z.string(),
  pucExpiry: z.string(),
  permitExpiry: z.string(),
  lastServiceOn: z.string(),
  nextServiceOn: z.string(),
  odometerKm: z.number(),
  gpsLinked: z.boolean(),
  status: z.enum(['Active', 'In workshop', 'Retired']),
});
export type Vehicle = z.infer<typeof vehicleSchema>;

export const transportAllocationSchema = baseEntitySchema.extend({
  studentId: z.string(),
  routeId: z.string(),
  stopId: z.string(),
  slab: z.enum(FEE_SLABS),
  monthlyFee: z.number(),
  since: z.string(),
  status: z.enum(['Active', 'Waiting', 'Cancelled']),
});
export type TransportAllocation = z.infer<typeof transportAllocationSchema>;

export const tripSchema = baseEntitySchema.extend({
  routeId: z.string(),
  date: z.string(),
  direction: z.enum(['Pickup', 'Drop']),
  status: z.enum(['Not started', 'Running', 'Completed']),
  startedAt: z.string().optional(),
  endedAt: z.string().optional(),
  currentStopIndex: z.number(),
  boardedStudentIds: z.array(z.string()),
  delayMins: z.number(),
});
export type Trip = z.infer<typeof tripSchema>;

export const transportIncidentSchema = baseEntitySchema.extend({
  routeId: z.string(),
  date: z.string(),
  time: z.string(),
  type: z.enum(['Delay', 'Breakdown', 'Accident', 'Misbehaviour', 'SOS', 'Other']),
  description: z.string(),
  severity: z.enum(['Low', 'Medium', 'High']),
  reportedBy: z.string(),
  status: z.enum(['Open', 'In progress', 'Resolved']),
  sos: z.boolean(),
});
export type TransportIncident = z.infer<typeof transportIncidentSchema>;

export const vehicleCheckSchema = baseEntitySchema.extend({
  vehicleId: z.string(),
  routeId: z.string(),
  date: z.string(),
  checkedBy: z.string(),
  items: z.array(z.object({ label: z.string(), ok: z.boolean() })),
  allOk: z.boolean(),
  note: z.string().optional(),
});
export type VehicleCheck = z.infer<typeof vehicleCheckSchema>;

export const transportStateSchema = z.object({
  routes: z.array(routeSchema),
  stops: z.array(stopSchema),
  vehicles: z.array(vehicleSchema),
  allocations: z.array(transportAllocationSchema),
  trips: z.array(tripSchema),
  incidents: z.array(transportIncidentSchema),
  checks: z.array(vehicleCheckSchema),
});
export type TransportState = z.infer<typeof transportStateSchema>;

export const VEHICLE_CHECK_ITEMS = [
  'Brakes',
  'Tyres and pressure',
  'Lights and indicators',
  'First-aid kit',
  'Fire extinguisher',
  'Seat belts',
  'Fuel level',
  'GPS device on',
];

export interface LiveBusPosition {
  routeId: string;
  routeName: string;
  vehicleRegNo: string;
  driverName: string;
  status: Trip['status'];
  currentStop: string | null;
  nextStop: string | null;
  etaMins: number | null;
  delayMins: number;
  lat: number;
  lng: number;
  onBoard: number;
}
