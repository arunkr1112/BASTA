import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { Route, Stop, TransportAllocation, TransportIncident, Trip, Vehicle, VehicleCheck } from '@/features/transport/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useRoutes() {
  const repo = useRepo('transport');
  return useQuery({ queryKey: qk.transport.routes(), queryFn: () => repo.listRoutes() });
}

export function useStops(routeId?: string) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: [...qk.transport.routes(), 'stops', routeId ?? 'all'], queryFn: () => repo.listStops(routeId) });
}

export function useVehicles() {
  const repo = useRepo('transport');
  return useQuery({ queryKey: qk.transport.vehicles(), queryFn: () => repo.listVehicles() });
}

export function useTransportLookup() {
  const routes = useRoutes();
  const stops = useStops();
  const vehicles = useVehicles();
  return useMemo(() => {
    const r = new Map((routes.data ?? []).map((x) => [x.id, x]));
    const s = new Map((stops.data ?? []).map((x) => [x.id, x]));
    const v = new Map((vehicles.data ?? []).map((x) => [x.id, x]));
    return {
      ready: !!routes.data && !!stops.data && !!vehicles.data,
      routes: routes.data ?? [],
      stops: stops.data ?? [],
      vehicles: vehicles.data ?? [],
      routeName: (id?: string) => (id ? r.get(id)?.name ?? '—' : '—'),
      stopName: (id?: string) => (id ? s.get(id)?.name ?? '—' : '—'),
      vehicleReg: (id?: string) => (id ? v.get(id)?.regNo ?? '—' : '—'),
      stopsOf: (routeId?: string) => (stops.data ?? []).filter((x) => x.routeId === routeId).sort((a, b) => a.order - b.order),
    };
  }, [routes.data, stops.data, vehicles.data]);
}

export function useAllocations(filters?: { routeId?: string; studentId?: string; status?: TransportAllocation['status'] }) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: [...qk.transport.allocations(), filters ?? {}], queryFn: () => repo.listAllocations(filters) });
}

export function useRouteOccupancy() {
  const repo = useRepo('transport');
  return useQuery({ queryKey: [...qk.transport.routes(), 'occupancy'], queryFn: () => repo.routeOccupancy() });
}

export function useTrips(date: string) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: [...qk.transport.trips(), date], queryFn: () => repo.todayTrips(date) });
}

export function useLivePositions(date: string) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: [...qk.transport.trips(), 'live', date], queryFn: () => repo.livePositions(date), refetchInterval: 15_000 });
}

export function useTransportIncidents() {
  const repo = useRepo('transport');
  return useQuery({ queryKey: qk.transport.incidents(), queryFn: () => repo.listIncidents() });
}

export function useVehicleChecks(date?: string) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: ['transport', 'checks', date ?? 'all'], queryFn: () => repo.listChecks(date) });
}

export function useExpiringDocuments(withinDays = 30) {
  const repo = useRepo('transport');
  return useQuery({ queryKey: ['transport', 'expiring', withinDays], queryFn: () => repo.expiringDocuments(withinDays) });
}

export function useTransportMutations() {
  const repo = useRepo('transport');
  const inv = [qk.transport.all, ['transport']];
  return {
    createRoute: useRepoMutation((i: CreateInput<Route>) => repo.createRoute(i), { invalidate: inv, success: 'Route created' }),
    updateRoute: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Route>> }) => repo.updateRoute(id, patch), { invalidate: inv, success: 'Route updated' }),
    removeRoute: useRepoMutation((id: string) => repo.removeRoute(id), { invalidate: inv, success: 'Route removed' }),
    upsertStop: useRepoMutation((i: CreateInput<Stop> & { id?: string }) => repo.upsertStop(i), { invalidate: inv, success: 'Stop saved' }),
    removeStop: useRepoMutation((id: string) => repo.removeStop(id), { invalidate: inv, success: 'Stop removed' }),
    createVehicle: useRepoMutation((i: CreateInput<Vehicle>) => repo.createVehicle(i), { invalidate: inv, success: 'Vehicle added' }),
    updateVehicle: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Vehicle>> }) => repo.updateVehicle(id, patch), { invalidate: inv, success: 'Vehicle updated' }),
    allocate: useRepoMutation((i: { studentId: string; stopId: string }) => repo.allocate(i), { invalidate: [...inv, qk.fees.all], success: (a) => (a.status === 'Active' ? 'Transport assigned' : 'Added to waiting list') }),
    cancelAllocation: useRepoMutation((id: string) => repo.cancelAllocation(id), { invalidate: [...inv, qk.fees.all], success: 'Transport cancelled' }),
    startTrip: useRepoMutation(({ routeId, date, direction }: { routeId: string; date: string; direction: Trip['direction'] }) => repo.startTrip(routeId, date, direction), { invalidate: inv, success: 'Trip started' }),
    advanceTrip: useRepoMutation((tripId: string) => repo.advanceTrip(tripId), { invalidate: inv, silent: true }),
    boardStudent: useRepoMutation(({ tripId, studentId, boarded }: { tripId: string; studentId: string; boarded: boolean }) => repo.boardStudent(tripId, studentId, boarded), { invalidate: inv, silent: true }),
    completeTrip: useRepoMutation((tripId: string) => repo.completeTrip(tripId), { invalidate: inv, success: 'Trip completed' }),
    reportIncident: useRepoMutation((i: Omit<CreateInput<TransportIncident>, 'status' | 'reportedBy'>) => repo.reportIncident(i), { invalidate: inv, success: (x) => (x.sos ? 'SOS sent to the Transport In-charge and Principal' : 'Report sent') }),
    updateIncident: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<TransportIncident>> }) => repo.updateIncident(id, patch), { invalidate: inv, success: 'Incident updated' }),
    submitCheck: useRepoMutation((i: Omit<CreateInput<VehicleCheck>, 'allOk' | 'checkedBy'>) => repo.submitCheck(i), { invalidate: inv, success: 'Vehicle check submitted' }),
  };
}
