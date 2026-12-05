import type { CampusVisitor, Drill, EmergencyContact, HealthStats, HealthVisit, SafetyIncident } from '@/features/health/types';
import type { CreateInput } from '@/services/local/crud';

export interface HealthRepository {
  listVisits(filters?: { date?: string; studentId?: string; search?: string }): Promise<HealthVisit[]>;
  logVisit(input: Omit<CreateInput<HealthVisit>, 'nurseName'>): Promise<HealthVisit>;
  updateVisit(id: string, patch: Partial<CreateInput<HealthVisit>>): Promise<HealthVisit>;

  listVisitors(filters?: { date?: string; onCampusOnly?: boolean }): Promise<CampusVisitor[]>;
  checkIn(input: Omit<CreateInput<CampusVisitor>, 'passNo' | 'outTime' | 'date' | 'inTime'>): Promise<CampusVisitor>;
  checkOut(id: string): Promise<CampusVisitor>;

  listIncidents(filters?: { status?: SafetyIncident['status']; type?: SafetyIncident['type'] }): Promise<SafetyIncident[]>;
  reportIncident(input: Omit<CreateInput<SafetyIncident>, 'status' | 'reportedBy'>): Promise<SafetyIncident>;
  updateIncident(id: string, patch: Partial<CreateInput<SafetyIncident>>): Promise<SafetyIncident>;

  listDrills(): Promise<Drill[]>;
  scheduleDrill(input: Pick<Drill, 'type' | 'date' | 'participants'>): Promise<Drill>;
  completeDrill(id: string, patch: Pick<Drill, 'durationMins' | 'result' | 'notes'>): Promise<Drill>;

  listContacts(): Promise<EmergencyContact[]>;
  upsertContact(input: CreateInput<EmergencyContact> & { id?: string }): Promise<EmergencyContact>;
  removeContact(id: string): Promise<void>;
  /** Simulated broadcast: logs an audit entry and returns recipient count. */
  broadcastAlert(message: string): Promise<{ recipients: number }>;

  stats(): Promise<HealthStats>;
}
