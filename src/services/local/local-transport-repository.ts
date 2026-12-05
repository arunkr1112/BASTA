import type { TransportRepository } from '@/features/transport/repository';
import {
  SLAB_FEE,
  transportStateSchema,
  type LiveBusPosition,
  type Route,
  type Stop,
  type TransportAllocation,
  type TransportIncident,
  type TransportState,
  type Trip,
  type Vehicle,
  type VehicleCheck,
} from '@/features/transport/types';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { logAudit } from '@/services/local/local-audit-repository';
import { staffStore } from '@/services/local/local-staff-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const transportStore = createLocalStore<TransportState>({
  name: 'transport',
  version: 1,
  schema: transportStateSchema,
  seed: () => getSeed().transport,
});

type Key = keyof TransportState;
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) =>
  addToCollection<TransportState, T>(transportStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<TransportState, T>(transportStore, key, id, p, name);
const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export class LocalTransportRepository implements TransportRepository {
  listRoutes = async () => transportStore.read().routes;
  createRoute = async (input: CreateInput<Route>) => add<Route>('routes', input, 'rt');
  updateRoute = async (id: string, p: Partial<CreateInput<Route>>) => patch<Route>('routes', id, p, 'Route');
  async removeRoute(id: string) {
    if (transportStore.read().allocations.some((a) => a.routeId === id && a.status === 'Active')) throw new ConflictError('Students are allocated to this route');
    transportStore.update((s) => ({ ...s, routes: s.routes.filter((r) => r.id !== id), stops: s.stops.filter((x) => x.routeId !== id) }));
  }

  listStops = async (routeId?: string) => transportStore.read().stops.filter((s) => !routeId || s.routeId === routeId).sort((a, b) => a.routeId.localeCompare(b.routeId) || a.order - b.order);
  async upsertStop(input: CreateInput<Stop> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<Stop>('stops', id, rest, 'Stop') : add<Stop>('stops', rest, 'stop');
  }
  async removeStop(id: string) {
    if (transportStore.read().allocations.some((a) => a.stopId === id && a.status === 'Active')) throw new ConflictError('Students are allocated to this stop');
    transportStore.update((s) => ({ ...s, stops: s.stops.filter((x) => x.id !== id) }));
  }

  listVehicles = async () => transportStore.read().vehicles;
  createVehicle = async (input: CreateInput<Vehicle>) => add<Vehicle>('vehicles', input, 'veh');
  updateVehicle = async (id: string, p: Partial<CreateInput<Vehicle>>) => patch<Vehicle>('vehicles', id, p, 'Vehicle');

  listAllocations = async (filters: { routeId?: string; studentId?: string; status?: TransportAllocation['status'] } = {}) =>
    transportStore
      .read()
      .allocations.filter((a) => !filters.routeId || a.routeId === filters.routeId)
      .filter((a) => !filters.studentId || a.studentId === filters.studentId)
      .filter((a) => (filters.status ? a.status === filters.status : a.status !== 'Cancelled'));

  async allocate(input: { studentId: string; stopId: string }) {
    const s = transportStore.read();
    const stop = s.stops.find((x) => x.id === input.stopId);
    if (!stop) throw new NotFoundError('Stop', input.stopId);
    const route = s.routes.find((r) => r.id === stop.routeId)!;
    const vehicle = s.vehicles.find((v) => v.id === route.vehicleId);
    const active = s.allocations.filter((a) => a.routeId === route.id && a.status === 'Active').length;
    const existing = s.allocations.find((a) => a.studentId === input.studentId && a.status !== 'Cancelled');
    const status: TransportAllocation['status'] = vehicle && active >= vehicle.seats ? 'Waiting' : 'Active';
    const data = { studentId: input.studentId, routeId: route.id, stopId: stop.id, slab: stop.slab, monthlyFee: SLAB_FEE[stop.slab], since: nowISO().slice(0, 10), status };
    const a = existing ? patch<TransportAllocation>('allocations', existing.id, data, 'Allocation') : add<TransportAllocation>('allocations', data, 'tal');
    logAudit('Transport', status === 'Active' ? 'Student allocated' : 'Student wait-listed', `${input.studentId} → ${route.name} · ${stop.name}`);
    return a;
  }
  cancelAllocation = async (id: string) => patch<TransportAllocation>('allocations', id, { status: 'Cancelled' }, 'Allocation');

  async routeOccupancy() {
    const s = transportStore.read();
    return s.routes.map((r) => ({
      routeId: r.id,
      seats: s.vehicles.find((v) => v.id === r.vehicleId)?.seats ?? 0,
      allocated: s.allocations.filter((a) => a.routeId === r.id && a.status === 'Active').length,
      waiting: s.allocations.filter((a) => a.routeId === r.id && a.status === 'Waiting').length,
    }));
  }

  todayTrips = async (date: string) => transportStore.read().trips.filter((t) => t.date === date);
  async startTrip(routeId: string, date: string, direction: Trip['direction']) {
    const s = transportStore.read();
    const existing = s.trips.find((t) => t.routeId === routeId && t.date === date && t.direction === direction);
    if (existing && existing.status !== 'Not started') return existing;
    const data = { routeId, date, direction, status: 'Running' as const, startedAt: hhmm(), currentStopIndex: 0, boardedStudentIds: [], delayMins: 0 };
    const t = existing ? patch<Trip>('trips', existing.id, data, 'Trip') : add<Trip>('trips', data, 'trip');
    logAudit('Transport', 'Trip started', `${routeId} · ${direction}`);
    return t;
  }
  async advanceTrip(tripId: string) {
    const s = transportStore.read();
    const t = s.trips.find((x) => x.id === tripId);
    if (!t) throw new NotFoundError('Trip', tripId);
    const stops = s.stops.filter((x) => x.routeId === t.routeId).length;
    if (t.currentStopIndex >= stops) return this.completeTrip(tripId);
    return patch<Trip>('trips', tripId, { currentStopIndex: t.currentStopIndex + 1 }, 'Trip');
  }
  async boardStudent(tripId: string, studentId: string, boarded: boolean) {
    const t = transportStore.read().trips.find((x) => x.id === tripId);
    if (!t) throw new NotFoundError('Trip', tripId);
    const set = new Set(t.boardedStudentIds);
    if (boarded) set.add(studentId);
    else set.delete(studentId);
    return patch<Trip>('trips', tripId, { boardedStudentIds: [...set] }, 'Trip');
  }
  async completeTrip(tripId: string) {
    const t = patch<Trip>('trips', tripId, { status: 'Completed', endedAt: hhmm() }, 'Trip');
    logAudit('Transport', 'Trip completed', `${t.routeId} · ${t.boardedStudentIds.length} boarded`);
    return t;
  }

  async livePositions(date: string): Promise<LiveBusPosition[]> {
    const s = transportStore.read();
    const staff = staffStore.read().staff;
    return s.routes.map((r) => {
      const trip = s.trips.find((t) => t.routeId === r.id && t.date === date);
      const stops = s.stops.filter((x) => x.routeId === r.id).sort((a, b) => a.order - b.order);
      const idx = trip?.currentStopIndex ?? 0;
      const cur = idx > 0 ? stops[Math.min(idx, stops.length) - 1] : null;
      const next = stops[idx] ?? null;
      const v = s.vehicles.find((x) => x.id === r.vehicleId);
      return {
        routeId: r.id,
        routeName: r.name,
        vehicleRegNo: v?.regNo ?? '—',
        driverName: staff.find((x) => x.id === r.driverId)?.name ?? '—',
        status: trip?.status ?? 'Not started',
        currentStop: trip?.status === 'Completed' ? 'School' : cur?.name ?? (trip ? 'Depot' : null),
        nextStop: trip?.status === 'Completed' ? null : next?.name ?? 'School',
        etaMins: trip?.status === 'Running' ? 6 + (trip.delayMins ?? 0) : null,
        delayMins: trip?.delayMins ?? 0,
        lat: cur?.lat ?? 26.87,
        lng: cur?.lng ?? 80.96,
        onBoard: trip?.boardedStudentIds.length ?? 0,
      };
    });
  }

  listIncidents = async () => transportStore.read().incidents.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  async reportIncident(input: Omit<CreateInput<TransportIncident>, 'status' | 'reportedBy'>) {
    const i = add<TransportIncident>('incidents', { ...input, status: 'Open', reportedBy: currentActor().name }, 'tin');
    logAudit('Transport', input.sos ? 'SOS alert' : 'Incident reported', `${input.routeId} · ${input.type}`, input.sos);
    return i;
  }
  updateIncident = async (id: string, p: Partial<CreateInput<TransportIncident>>) => patch<TransportIncident>('incidents', id, p, 'Incident');

  listChecks = async (date?: string) => transportStore.read().checks.filter((c) => !date || c.date === date);
  async submitCheck(input: Omit<CreateInput<VehicleCheck>, 'allOk' | 'checkedBy'>) {
    const c = add<VehicleCheck>('checks', { ...input, allOk: input.items.every((i) => i.ok), checkedBy: currentActor().id }, 'vck');
    logAudit('Transport', 'Vehicle check submitted', `${input.vehicleId} · ${c.allOk ? 'all OK' : 'issues found'}`);
    return c;
  }

  async expiringDocuments(withinDays: number) {
    const today = nowISO().slice(0, 10);
    const out: { vehicleId: string; regNo: string; document: string; expiresOn: string; daysLeft: number }[] = [];
    for (const v of transportStore.read().vehicles) {
      const docs: [string, string][] = [['Insurance', v.insuranceExpiry], ['Fitness', v.fitnessExpiry], ['PUC', v.pucExpiry], ['Permit', v.permitExpiry]];
      for (const [document, expiresOn] of docs) {
        const daysLeft = Math.round((new Date(expiresOn).getTime() - new Date(today).getTime()) / 86400000);
        if (daysLeft <= withinDays) out.push({ vehicleId: v.id, regNo: v.regNo, document, expiresOn, daysLeft });
      }
    }
    return out.sort((a, b) => a.daysLeft - b.daysLeft);
  }
}
