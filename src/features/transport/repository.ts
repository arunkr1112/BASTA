import type { LiveBusPosition, Route, Stop, TransportAllocation, TransportIncident, Trip, Vehicle, VehicleCheck } from '@/features/transport/types';
import type { CreateInput } from '@/services/local/crud';

export interface TransportRepository {
  listRoutes(): Promise<Route[]>;
  createRoute(input: CreateInput<Route>): Promise<Route>;
  updateRoute(id: string, patch: Partial<CreateInput<Route>>): Promise<Route>;
  removeRoute(id: string): Promise<void>;

  listStops(routeId?: string): Promise<Stop[]>;
  upsertStop(input: CreateInput<Stop> & { id?: string }): Promise<Stop>;
  removeStop(id: string): Promise<void>;

  listVehicles(): Promise<Vehicle[]>;
  createVehicle(input: CreateInput<Vehicle>): Promise<Vehicle>;
  updateVehicle(id: string, patch: Partial<CreateInput<Vehicle>>): Promise<Vehicle>;

  listAllocations(filters?: { routeId?: string; studentId?: string; status?: TransportAllocation['status'] }): Promise<TransportAllocation[]>;
  allocate(input: { studentId: string; stopId: string }): Promise<TransportAllocation>;
  cancelAllocation(id: string): Promise<TransportAllocation>;
  routeOccupancy(): Promise<{ routeId: string; seats: number; allocated: number; waiting: number }[]>;

  todayTrips(date: string): Promise<Trip[]>;
  startTrip(routeId: string, date: string, direction: Trip['direction']): Promise<Trip>;
  advanceTrip(tripId: string): Promise<Trip>;
  boardStudent(tripId: string, studentId: string, boarded: boolean): Promise<Trip>;
  completeTrip(tripId: string): Promise<Trip>;
  livePositions(date: string): Promise<LiveBusPosition[]>;

  listIncidents(): Promise<TransportIncident[]>;
  reportIncident(input: Omit<CreateInput<TransportIncident>, 'status' | 'reportedBy'>): Promise<TransportIncident>;
  updateIncident(id: string, patch: Partial<CreateInput<TransportIncident>>): Promise<TransportIncident>;

  listChecks(date?: string): Promise<VehicleCheck[]>;
  submitCheck(input: Omit<CreateInput<VehicleCheck>, 'allOk' | 'checkedBy'>): Promise<VehicleCheck>;

  expiringDocuments(withinDays: number): Promise<{ vehicleId: string; regNo: string; document: string; expiresOn: string; daysLeft: number }[]>;
}
