import type { Staff } from '@/features/staff/types';
import type { Student } from '@/features/students/types';
import type { Route, Stop, TransportAllocation, TransportIncident, TransportState, Trip, Vehicle, VehicleCheck } from '@/features/transport/types';
import { SLAB_FEE } from '@/features/transport/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { addDays, createSeedRng, ts } from '@/mocks/seed/context';

export type TransportSeed = TransportState;

export function seedTransport(students: Student[], _staff: Staff[]): TransportSeed {
  const rng = createSeedRng(59);
  const vehicles: Vehicle[] = [
    { id: 'veh_1', regNo: 'UP32 AB 1234', type: 'Bus', seats: 40, insuranceExpiry: '2027-03-31', fitnessExpiry: '2027-09-30', pucExpiry: '2027-02-28', permitExpiry: '2028-03-31', lastServiceOn: '2026-11-15', nextServiceOn: '2027-02-15', odometerKm: 84200, gpsLinked: true, status: 'Active', ...ts() },
    { id: 'veh_2', regNo: 'UP32 AB 2345', type: 'Bus', seats: 40, insuranceExpiry: '2027-03-31', fitnessExpiry: '2027-09-30', pucExpiry: '2027-01-31', permitExpiry: '2028-03-31', lastServiceOn: '2026-11-01', nextServiceOn: '2027-02-01', odometerKm: 67800, gpsLinked: true, status: 'Active', ...ts() },
    { id: 'veh_3', regNo: 'UP32 AB 3456', type: 'Mini bus', seats: 24, insuranceExpiry: '2027-03-31', fitnessExpiry: '2027-09-30', pucExpiry: addDays(DEMO_TODAY_ISO, 15), permitExpiry: '2028-03-31', lastServiceOn: '2026-10-20', nextServiceOn: '2027-01-20', odometerKm: 102300, gpsLinked: true, status: 'Active', ...ts() },
  ];
  const routes: Route[] = [
    { id: 'rt_1', name: 'Route 1 — Aliganj', startPoint: 'School', endPoint: 'Aliganj', vehicleId: 'veh_1', driverId: 'stf_014', attendantId: 'stf_026', distanceKm: 9.5, active: true, ...ts() },
    { id: 'rt_2', name: 'Route 2 — Gomti Nagar', startPoint: 'School', endPoint: 'Gomti Nagar', vehicleId: 'veh_2', driverId: 'stf_015', distanceKm: 12.2, active: true, ...ts() },
    { id: 'rt_3', name: 'Route 3 — Indira Nagar', startPoint: 'School', endPoint: 'Indira Nagar', vehicleId: 'veh_3', driverId: 'stf_016', distanceKm: 14.8, active: true, ...ts() },
  ];
  const stopRows: [string, string, string, string, Stop['slab'], number, number][] = [
    ['rt_1', 'Aliganj Chauraha', '07:05', '13:45', 'Slab A', 26.893, 80.941],
    ['rt_1', 'Sector A Market', '07:15', '13:55', 'Slab A', 26.887, 80.947],
    ['rt_1', 'Nirala Nagar', '07:25', '14:05', 'Slab B', 26.878, 80.939],
    ['rt_2', 'Gomti Nagar Gate', '06:55', '13:55', 'Slab C', 26.853, 81.004],
    ['rt_2', 'Patrakarpuram', '07:08', '14:08', 'Slab B', 26.857, 80.991],
    ['rt_2', 'Vibhuti Khand', '07:20', '14:20', 'Slab B', 26.864, 80.979],
    ['rt_3', 'Indira Nagar Market', '06:50', '14:00', 'Slab C', 26.879, 80.986],
    ['rt_3', 'Faizabad Road', '07:05', '14:15', 'Slab C', 26.885, 80.978],
    ['rt_3', 'Chinhat Crossing', '07:20', '14:30', 'Slab B', 26.888, 81.009],
  ];
  let order: Record<string, number> = {};
  const stops: Stop[] = stopRows.map(([routeId, name, pickupTime, dropTime, slab, lat, lng], i) => {
    order[routeId] = (order[routeId] ?? 0) + 1;
    return { id: `stop_${i + 1}`, routeId, name, order: order[routeId]!, pickupTime, dropTime, slab, lat, lng, ...ts() };
  });
  order = {};

  // ~38% of students use transport; keep seats within capacity per route.
  const allocations: TransportAllocation[] = [];
  const perRoute: Record<string, number> = { rt_1: 0, rt_2: 0, rt_3: 0 };
  const cap: Record<string, number> = { rt_1: 38, rt_2: 38, rt_3: 22 };
  for (const s of students) {
    if (!rng.chance(0.38)) continue;
    const stop = rng.pick(stops);
    if (perRoute[stop.routeId]! >= cap[stop.routeId]!) continue;
    perRoute[stop.routeId]!++;
    allocations.push({
      id: `tal_${allocations.length + 1}`,
      studentId: s.id,
      routeId: stop.routeId,
      stopId: stop.id,
      slab: stop.slab,
      monthlyFee: SLAB_FEE[stop.slab],
      since: '2026-04-01',
      status: 'Active',
      ...ts(),
    });
  }
  // Two students on the waiting list for the full mini bus.
  const waiting = students.filter((s) => !allocations.some((a) => a.studentId === s.id)).slice(0, 2);
  waiting.forEach((s, i) => allocations.push({ id: `tal_w${i + 1}`, studentId: s.id, routeId: 'rt_3', stopId: 'stop_7', slab: 'Slab C', monthlyFee: SLAB_FEE['Slab C'], since: DEMO_TODAY_ISO, status: 'Waiting', ...ts() }));

  const trips: Trip[] = routes.map((r, i) => ({
    id: `trip_${i + 1}`,
    routeId: r.id,
    date: DEMO_TODAY_ISO,
    direction: 'Pickup',
    status: i === 2 ? 'Completed' : 'Running',
    startedAt: ['06:58', '06:50', '06:45'][i],
    endedAt: i === 2 ? '07:35' : undefined,
    currentStopIndex: i === 2 ? 3 : i + 1,
    boardedStudentIds: allocations.filter((a) => a.routeId === r.id && a.status === 'Active').slice(0, i === 2 ? 99 : 12 + i * 6).map((a) => a.studentId),
    delayMins: i === 1 ? 6 : 0,
    ...ts(),
  }));

  const incidents: TransportIncident[] = [
    { id: 'tin_1', routeId: 'rt_3', date: addDays(DEMO_TODAY_ISO, -1), time: '07:40', type: 'Delay', description: 'Traffic jam near Chinhat crossing, 20 min late', severity: 'Low', reportedBy: 'Dinesh Kumar', status: 'Resolved', sos: false, ...ts() },
    { id: 'tin_2', routeId: 'rt_2', date: addDays(DEMO_TODAY_ISO, -6), time: '14:10', type: 'Breakdown', description: 'Engine overheating, students shifted to spare van', severity: 'High', reportedBy: 'Mahesh Yadav', status: 'Resolved', sos: false, ...ts() },
    { id: 'tin_3', routeId: 'rt_1', date: addDays(DEMO_TODAY_ISO, -2), time: '13:50', type: 'Misbehaviour', description: 'Two Class 8 students fighting on the bus', severity: 'Medium', reportedBy: 'Geeta Rawat', status: 'In progress', sos: false, ...ts() },
  ];
  const checks: VehicleCheck[] = routes.slice(0, 2).map((r, i) => ({
    id: `vck_${i + 1}`,
    vehicleId: r.vehicleId!,
    routeId: r.id,
    date: DEMO_TODAY_ISO,
    checkedBy: r.driverId!,
    items: ['Brakes', 'Tyres and pressure', 'Lights and indicators', 'First-aid kit', 'Fire extinguisher', 'Seat belts', 'Fuel level', 'GPS device on'].map((label) => ({ label, ok: true })),
    allOk: true,
    ...ts(),
  }));

  return { routes, stops, vehicles, allocations, trips, incidents, checks };
}
