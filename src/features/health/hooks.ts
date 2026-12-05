import { useQuery } from '@tanstack/react-query';

import type { CampusVisitor, Drill, EmergencyContact, HealthVisit, SafetyIncident } from '@/features/health/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useHealthVisits(filters?: { date?: string; studentId?: string; search?: string }) {
  const repo = useRepo('health');
  return useQuery({ queryKey: [...qk.health.visits(), filters ?? {}], queryFn: () => repo.listVisits(filters) });
}
export function useCampusVisitors(filters?: { date?: string; onCampusOnly?: boolean }) {
  const repo = useRepo('health');
  return useQuery({ queryKey: [...qk.health.visitors(), filters ?? {}], queryFn: () => repo.listVisitors(filters) });
}
export function useSafetyIncidents(filters?: { status?: SafetyIncident['status']; type?: SafetyIncident['type'] }) {
  const repo = useRepo('health');
  return useQuery({ queryKey: [...qk.health.incidents(), filters ?? {}], queryFn: () => repo.listIncidents(filters) });
}
export function useDrills() {
  const repo = useRepo('health');
  return useQuery({ queryKey: qk.health.drills(), queryFn: () => repo.listDrills() });
}
export function useEmergencyContacts() {
  const repo = useRepo('health');
  return useQuery({ queryKey: ['health', 'contacts'], queryFn: () => repo.listContacts() });
}
export function useHealthStats() {
  const repo = useRepo('health');
  return useQuery({ queryKey: ['health', 'stats'], queryFn: () => repo.stats() });
}

export function useHealthMutations() {
  const repo = useRepo('health');
  const inv = [qk.health.all];
  return {
    logVisit: useRepoMutation((i: Omit<CreateInput<HealthVisit>, 'nurseName'>) => repo.logVisit(i), { invalidate: inv, success: 'Visit logged' }),
    updateVisit: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<HealthVisit>> }) => repo.updateVisit(id, patch), { invalidate: inv, success: 'Visit updated' }),
    checkIn: useRepoMutation((i: Omit<CreateInput<CampusVisitor>, 'passNo' | 'outTime' | 'date' | 'inTime'>) => repo.checkIn(i), { invalidate: inv, success: (v) => `Pass ${v.passNo} issued` }),
    checkOut: useRepoMutation((id: string) => repo.checkOut(id), { invalidate: inv, success: 'Visitor checked out' }),
    reportIncident: useRepoMutation((i: Omit<CreateInput<SafetyIncident>, 'status' | 'reportedBy'>) => repo.reportIncident(i), { invalidate: inv, success: 'Incident reported' }),
    updateIncident: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<SafetyIncident>> }) => repo.updateIncident(id, patch), { invalidate: inv, success: 'Incident updated' }),
    scheduleDrill: useRepoMutation((i: Pick<Drill, 'type' | 'date' | 'participants'>) => repo.scheduleDrill(i), { invalidate: inv, success: 'Drill scheduled' }),
    completeDrill: useRepoMutation(({ id, patch }: { id: string; patch: Pick<Drill, 'durationMins' | 'result' | 'notes'> }) => repo.completeDrill(id, patch), { invalidate: inv, success: 'Drill recorded' }),
    upsertContact: useRepoMutation((i: CreateInput<EmergencyContact> & { id?: string }) => repo.upsertContact(i), { invalidate: inv, success: 'Contact saved' }),
    removeContact: useRepoMutation((id: string) => repo.removeContact(id), { invalidate: inv, success: 'Contact removed' }),
    broadcastAlert: useRepoMutation((message: string) => repo.broadcastAlert(message), { invalidate: [qk.audit.all], success: (r) => `Alert sent to ${r.recipients} contacts (simulated)` }),
  };
}
