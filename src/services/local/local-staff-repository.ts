import type { StaffFilters, StaffRepository, UncoveredPeriod } from '@/features/staff/repository';
import {
  staffStateSchema,
  type Applicant,
  type Appraisal,
  type PayrollRun,
  type Staff,
  type StaffAttendance,
  type StaffLeave,
  type StaffState,
  type Substitution,
  type Vacancy,
} from '@/features/staff/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore, timetableStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { currentActor } from '@/services/actor';
import { nowISO, stamp, touch, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const staffStore = createLocalStore<StaffState>({
  name: 'staff',
  version: 1,
  schema: staffStateSchema,
  seed: () => getSeed().staff,
});

type Key = keyof StaffState;

const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) =>
  addToCollection<StaffState, T>(staffStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<StaffState, T>(staffStore, key, id, p, name);

export class LocalStaffRepository implements StaffRepository {
  async list(filters: StaffFilters = {}) {
    const q = filters.search?.toLowerCase().trim();
    return staffStore
      .read()
      .staff.filter((s) => !filters.department || s.department === filters.department)
      .filter((s) => !filters.designation || s.designation === filters.designation)
      .filter((s) => !filters.status || s.status === filters.status)
      .filter((s) => !filters.teachingOnly || s.isTeaching)
      .filter((s) => !q || [s.name, s.empCode, s.designation, s.department, s.mobile].join(' ').toLowerCase().includes(q));
  }

  async get(id: string) {
    const s = staffStore.read().staff.find((x) => x.id === id);
    if (!s) throw new NotFoundError('Staff member', id);
    return s;
  }

  async create(input: Omit<CreateInput<Staff>, 'empCode'>) {
    const n = staffStore.read().staff.length + 1;
    const created = add<Staff>('staff', { ...input, empCode: `EMP-${String(n).padStart(3, '0')}` }, 'stf');
    logAudit('Staff', 'Staff member added', `${created.name} · ${created.designation}`);
    return created;
  }

  async update(id: string, p: Partial<CreateInput<Staff>>) {
    const u = patch<Staff>('staff', id, p, 'Staff member');
    logAudit('Staff', 'Staff record updated', `${u.name}: ${Object.keys(p).join(', ')}`, 'salary' in p || 'bankMasked' in p);
    return u;
  }

  async remove(id: string) {
    const s = await this.get(id);
    patch<Staff>('staff', id, { status: 'Resigned' }, 'Staff member');
    logAudit('Staff', 'Staff member marked resigned', s.name, true);
  }

  async attendanceForDate(date: string) {
    return staffStore.read().attendance.filter((a) => a.date === date);
  }
  async attendanceForStaff(staffId: string) {
    return staffStore.read().attendance.filter((a) => a.staffId === staffId).sort((a, b) => b.date.localeCompare(a.date));
  }
  async markAttendance(date: string, entries: { staffId: string; status: StaffAttendance['status']; inTime?: string }[]) {
    const s = staffStore.read();
    const others = s.attendance.filter((a) => a.date !== date || !entries.some((e) => e.staffId === a.staffId));
    const existing = new Map(s.attendance.filter((a) => a.date === date).map((a) => [a.staffId, a]));
    const saved = entries.map((e) => {
      const prev = existing.get(e.staffId);
      const base = { staffId: e.staffId, date, status: e.status, inTime: e.inTime, source: 'Manual' as const };
      return prev ? touch(prev, base) : (stamp(base, newId('satt')) as StaffAttendance);
    });
    staffStore.write({ ...s, attendance: [...others, ...saved] });
    logAudit('Staff', 'Staff attendance marked', `${date} · ${entries.length} records`);
    return saved;
  }

  async listLeaves(filters: { staffId?: string; status?: StaffLeave['status'] } = {}) {
    return staffStore
      .read()
      .leaves.filter((l) => !filters.staffId || l.staffId === filters.staffId)
      .filter((l) => !filters.status || l.status === filters.status)
      .sort((a, b) => b.from.localeCompare(a.from));
  }
  async requestLeave(input: Omit<CreateInput<StaffLeave>, 'status' | 'approvalId'>) {
    const leave = add<StaffLeave>('leaves', { ...input, status: 'Pending' }, 'slv');
    logAudit('Staff', 'Leave requested', `${input.type} · ${input.from} to ${input.to}`);
    return leave;
  }
  async decideLeave(id: string, status: 'Approved' | 'Rejected') {
    return patch<StaffLeave>('leaves', id, { status }, 'Leave');
  }

  async substitutionsForDate(date: string): Promise<UncoveredPeriod[]> {
    const s = staffStore.read();
    const absentIds = new Set<string>([
      ...s.attendance.filter((a) => a.date === date && (a.status === 'Absent' || a.status === 'Leave')).map((a) => a.staffId),
      ...s.leaves.filter((l) => l.status === 'Approved' && l.from <= date && l.to >= date).map((l) => l.staffId),
    ]);
    const day = new Date(date + 'T00:00:00').getDay();
    if (day === 0 || absentIds.size === 0) return [];
    const slots = timetableStore.read().filter((t) => t.day === day && absentIds.has(t.teacherId));
    // Persist any new uncovered periods for this date.
    const existing = s.substitutions.filter((x) => x.date === date);
    const toAdd: Substitution[] = [];
    for (const slot of slots) {
      if (existing.some((x) => x.slotId === slot.id)) continue;
      toAdd.push(stamp({ date, absentStaffId: slot.teacherId, slotId: slot.id, sectionId: slot.sectionId, subjectId: slot.subjectId, period: slot.period, notified: false }, newId('sub')) as Substitution);
    }
    if (toAdd.length) staffStore.update((st) => ({ ...st, substitutions: [...st.substitutions, ...toAdd] }));
    const all = [...existing, ...toAdd].sort((a, b) => a.period - b.period);

    const ac = academicsStore.read();
    const staffById = new Map(s.staff.map((x) => [x.id, x]));
    const sectionLabel = (id: string) => {
      const sec = ac.sections.find((x) => x.id === id);
      const cls = ac.classes.find((x) => x.id === sec?.classId);
      return `${cls?.name ?? ''}-${sec?.name ?? ''}`;
    };
    const subjectName = (id: string) => ac.subjects.find((x) => x.id === id)?.name ?? id;
    const daySlots = timetableStore.read().filter((t) => t.day === day);
    const assignedToday = new Map<string, number>();
    for (const sub of all) if (sub.substituteStaffId) assignedToday.set(sub.substituteStaffId, (assignedToday.get(sub.substituteStaffId) ?? 0) + 1);

    return all.map((sub) => {
      const busyNow = new Set(daySlots.filter((t) => t.period === sub.period).map((t) => t.teacherId));
      const suggestions = s.staff
        .filter((t) => t.isTeaching && t.status === 'Active' && !absentIds.has(t.id) && !busyNow.has(t.id) && t.id !== sub.absentStaffId)
        .map((t) => ({ staffId: t.id, name: t.name, loadToday: daySlots.filter((x) => x.teacherId === t.id).length + (assignedToday.get(t.id) ?? 0) }))
        .sort((a, b) => a.loadToday - b.loadToday)
        .slice(0, 4);
      return {
        substitution: sub,
        absentStaffName: staffById.get(sub.absentStaffId)?.name ?? sub.absentStaffId,
        sectionLabel: sectionLabel(sub.sectionId),
        subjectName: subjectName(sub.subjectId),
        suggestions,
      };
    });
  }

  async assignSubstitute(substitutionId: string, substituteStaffId: string) {
    const u = patch<Substitution>('substitutions', substitutionId, { substituteStaffId, notified: true }, 'Substitution');
    const name = staffStore.read().staff.find((x) => x.id === substituteStaffId)?.name ?? substituteStaffId;
    logAudit('Staff', 'Substitute assigned', `Period ${u.period} → ${name}`);
    return u;
  }

  async listPayrollRuns() {
    return staffStore.read().payroll.sort((a, b) => b.month.localeCompare(a.month));
  }
  async getPayrollRun(month: string) {
    return staffStore.read().payroll.find((p) => p.month === month) ?? null;
  }
  async generatePayroll(month: string) {
    const s = staffStore.read();
    if (s.payroll.some((p) => p.month === month)) throw new ConflictError(`Payroll for ${month} already exists`);
    const lopByStaff = new Map<string, number>();
    for (const a of s.attendance) if (a.date.startsWith(month) && a.status === 'Absent') lopByStaff.set(a.staffId, (lopByStaff.get(a.staffId) ?? 0) + 1);
    const lines = s.staff
      .filter((x) => x.status !== 'Resigned')
      .map((x) => {
        const gross = x.salary.basic + x.salary.hra + x.salary.da + x.salary.allowances;
        const pf = Math.round(Math.min(x.salary.basic, 15000) * 0.12);
        const esi = gross <= 21000 ? Math.round(gross * 0.0075) : 0;
        const tds = gross > 60000 ? Math.round(gross * 0.1) : gross > 45000 ? Math.round(gross * 0.05) : 0;
        const lopDays = lopByStaff.get(x.id) ?? 0;
        const lopAmount = Math.round((gross / 26) * lopDays);
        return { staffId: x.id, gross, pf, esi, tds, lopDays, lopAmount, net: gross - pf - esi - tds - lopAmount };
      });
    const run = add<PayrollRun>('payroll', { month, status: 'Draft', lines }, 'pay');
    logAudit('Payroll', 'Payroll draft generated', month);
    return run;
  }
  async processPayroll(month: string) {
    const run = await this.getPayrollRun(month);
    if (!run) throw new NotFoundError('Payroll run', month);
    const u = patch<PayrollRun>('payroll', run.id, { status: 'Processed', processedBy: currentActor().name, processedOn: nowISO().slice(0, 10) }, 'Payroll run');
    logAudit('Payroll', 'Payroll processed', `${month} · ${u.lines.length} staff`, true);
    return u;
  }
  async markPayrollPaid(month: string) {
    const run = await this.getPayrollRun(month);
    if (!run) throw new NotFoundError('Payroll run', month);
    if (run.status !== 'Processed') throw new ConflictError('Process the payroll before marking it paid');
    const u = patch<PayrollRun>('payroll', run.id, { status: 'Paid' }, 'Payroll run');
    logAudit('Payroll', 'Payroll marked paid', month, true);
    return u;
  }

  listVacancies = async () => staffStore.read().vacancies;
  createVacancy = async (input: CreateInput<Vacancy>) => add<Vacancy>('vacancies', input, 'vac');
  updateVacancy = async (id: string, p: Partial<CreateInput<Vacancy>>) => patch<Vacancy>('vacancies', id, p, 'Vacancy');
  listApplicants = async (vacancyId?: string) => staffStore.read().applicants.filter((a) => !vacancyId || a.vacancyId === vacancyId);
  createApplicant = async (input: CreateInput<Applicant>) => add<Applicant>('applicants', input, 'app');
  updateApplicant = async (id: string, p: Partial<CreateInput<Applicant>>) => patch<Applicant>('applicants', id, p, 'Applicant');

  listAppraisals = async () => staffStore.read().appraisals;
  updateAppraisal = async (id: string, p: Partial<CreateInput<Appraisal>>) => patch<Appraisal>('appraisals', id, p, 'Appraisal');
}
