import type { HealthRepository } from '@/features/health/repository';
import { healthStateSchema, type CampusVisitor, type Drill, type EmergencyContact, type HealthState, type HealthStats, type HealthVisit, type SafetyIncident } from '@/features/health/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const healthStore = createLocalStore<HealthState>({
  name: 'health',
  version: 1,
  schema: healthStateSchema,
  seed: () => getSeed().health,
});

type Key = 'visits' | 'visitors' | 'incidents' | 'drills' | 'contacts';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<HealthState, T>(healthStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<HealthState, T>(healthStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const addDays = (iso: string, d: number) => {
  const x = new Date(iso + 'T00:00:00');
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

export class LocalHealthRepository implements HealthRepository {
  listVisits = async (filters: { date?: string; studentId?: string; search?: string } = {}) => {
    const q = filters.search?.toLowerCase().trim();
    const students = studentsStore.read().students;
    return healthStore
      .read()
      .visits.filter((v) => !filters.date || v.date === filters.date)
      .filter((v) => !filters.studentId || v.studentId === filters.studentId)
      .filter((v) => !q || `${students.find((s) => s.id === v.studentId)?.name ?? ''} ${v.complaint} ${v.action}`.toLowerCase().includes(q))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  };
  async logVisit(input: Omit<CreateInput<HealthVisit>, 'nurseName'>) {
    const v = add<HealthVisit>('visits', { ...input, nurseName: currentActor().name }, 'hv');
    logAudit('Health', 'Health room visit logged', `${input.studentId} · ${input.complaint}`, true);
    return v;
  }
  updateVisit = async (id: string, p: Partial<CreateInput<HealthVisit>>) => patch<HealthVisit>('visits', id, p, 'Visit');

  listVisitors = async (filters: { date?: string; onCampusOnly?: boolean } = {}) =>
    healthStore
      .read()
      .visitors.filter((v) => !filters.date || v.date === filters.date)
      .filter((v) => !filters.onCampusOnly || !v.outTime)
      .sort((a, b) => (b.date + b.inTime).localeCompare(a.date + a.inTime));
  async checkIn(input: Omit<CreateInput<CampusVisitor>, 'passNo' | 'outTime' | 'date' | 'inTime'>) {
    const s = healthStore.read();
    const n = s.visitorCounter;
    healthStore.write({ ...s, visitorCounter: n + 1 });
    const v = add<CampusVisitor>('visitors', { ...input, passNo: `V-${String(n).padStart(3, '0')}`, date: today(), inTime: hhmm() }, 'cv');
    logAudit('Front Office', 'Visitor checked in', `${v.passNo} · ${v.name} to meet ${v.toMeet}`);
    return v;
  }
  checkOut = async (id: string) => patch<CampusVisitor>('visitors', id, { outTime: hhmm() }, 'Visitor');

  listIncidents = async (filters: { status?: SafetyIncident['status']; type?: SafetyIncident['type'] } = {}) =>
    healthStore
      .read()
      .incidents.filter((i) => !filters.status || i.status === filters.status)
      .filter((i) => !filters.type || i.type === filters.type)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  async reportIncident(input: Omit<CreateInput<SafetyIncident>, 'status' | 'reportedBy'>) {
    const i = add<SafetyIncident>('incidents', { ...input, status: 'Open', reportedBy: currentActor().name }, 'si');
    logAudit('Health', 'Incident reported', `${i.type} · ${i.location} · ${i.severity}`, i.severity === 'High');
    return i;
  }
  updateIncident = async (id: string, p: Partial<CreateInput<SafetyIncident>>) => patch<SafetyIncident>('incidents', id, p, 'Incident');

  listDrills = async () => healthStore.read().drills.sort((a, b) => b.date.localeCompare(a.date));
  scheduleDrill = async (input: Pick<Drill, 'type' | 'date' | 'participants'>) => add<Drill>('drills', { ...input, result: 'Scheduled' }, 'dr');
  completeDrill = async (id: string, p: Pick<Drill, 'durationMins' | 'result' | 'notes'>) => {
    const d = patch<Drill>('drills', id, p, 'Drill');
    logAudit('Health', 'Drill completed', `${d.type} · ${d.result}`);
    return d;
  };

  listContacts = async () => healthStore.read().contacts.sort((a, b) => a.order - b.order);
  async upsertContact(input: CreateInput<EmergencyContact> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<EmergencyContact>('contacts', id, rest, 'Contact') : add<EmergencyContact>('contacts', rest, 'ec');
  }
  removeContact = async (id: string) => removeFromCollection(healthStore, 'contacts', id);
  async broadcastAlert(message: string) {
    const recipients = studentsStore.read().guardians.filter((g) => g.isPrimary).length + 26;
    logAudit('Health', 'Emergency alert broadcast (simulated)', `${recipients} recipients · ${message.slice(0, 60)}`, true);
    return { recipients };
  }

  async stats(): Promise<HealthStats> {
    const s = healthStore.read();
    const t = today();
    const weekAgo = addDays(t, -7);
    const month = t.slice(0, 7);
    const students = studentsStore.read().students.filter((x) => x.status === 'Active');
    const ac = academicsStore.read();
    const byClass = new Map<string, number>();
    for (const v of s.visits) {
      const st = students.find((x) => x.id === v.studentId);
      const cls = ac.classes.find((c) => c.id === st?.classId)?.name ?? 'Other';
      byClass.set(cls, (byClass.get(cls) ?? 0) + 1);
    }
    const types = new Map<string, number>();
    for (const i of s.incidents) types.set(i.type, (types.get(i.type) ?? 0) + 1);
    const complaints = new Map<string, number>();
    for (const v of s.visits) complaints.set(v.complaint, (complaints.get(v.complaint) ?? 0) + 1);
    return {
      visitsToday: s.visits.filter((v) => v.date === t).length,
      visitsThisWeek: s.visits.filter((v) => v.date >= weekAgo).length,
      studentsWithConditions: students.filter((x) => x.medical.conditions.length).length,
      studentsWithAllergies: students.filter((x) => x.medical.allergies.length).length,
      vaccinationsDue: students.filter((x) => !x.medical.vaccinationsUpToDate).length,
      incidentsThisMonth: s.incidents.filter((i) => i.date.startsWith(month)).length,
      openIncidents: s.incidents.filter((i) => i.status !== 'Resolved').length,
      drillsDone: s.drills.filter((d) => d.result !== 'Scheduled').length,
      drillsPlanned: 4,
      visitorsOnCampus: s.visitors.filter((v) => v.date === t && !v.outTime).length,
      visitorsToday: s.visitors.filter((v) => v.date === t).length,
      visitsByClass: [...byClass.entries()].map(([classLabel, count]) => ({ classLabel, count })).sort((a, b) => b.count - a.count).slice(0, 8),
      incidentTypes: [...types.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
      commonComplaints: [...complaints.entries()].map(([complaint, count]) => ({ complaint, count })).sort((a, b) => b.count - a.count).slice(0, 5),
    };
  }
}
