import type { ComplianceRepository } from '@/features/compliance/repository';
import { complianceStateSchema, type Certificate, type ComplianceState, type ComplianceStats, type GovReturn, type Inspection, type RteSummary, type UdiseCompleteness } from '@/features/compliance/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { addToCollection, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { admissionsStore } from '@/services/local/local-admissions-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { staffStore } from '@/services/local/local-staff-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { nowISO, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const complianceStore = createLocalStore<ComplianceState>({
  name: 'compliance',
  version: 1,
  schema: complianceStateSchema,
  seed: () => getSeed().compliance,
});

type Key = 'certificates' | 'returns' | 'inspections';
const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) => addToCollection<ComplianceState, T>(complianceStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) => patchInCollection<ComplianceState, T>(complianceStore, key, id, p, name);
const today = () => (import.meta.env.MODE === 'test' ? DEMO_TODAY_ISO : nowISO().slice(0, 10));
const daysUntil = (iso?: string) => (iso ? Math.round((new Date(iso).getTime() - new Date(today()).getTime()) / 86400000) : Infinity);

export class LocalComplianceRepository implements ComplianceRepository {
  listCertificates = async (filters: { type?: Certificate['type'] } = {}) =>
    complianceStore
      .read()
      .certificates.filter((c) => !filters.type || c.type === filters.type)
      .sort((a, b) => daysUntil(a.expiresOn) - daysUntil(b.expiresOn));
  async upsertCertificate(input: CreateInput<Certificate> & { id?: string }) {
    const { id, ...rest } = input;
    const c = id ? patch<Certificate>('certificates', id, rest, 'Certificate') : add<Certificate>('certificates', rest, 'cert');
    logAudit('Compliance', id ? 'Certificate updated' : 'Certificate added', c.name);
    return c;
  }
  removeCertificate = async (id: string) => removeFromCollection(complianceStore, 'certificates', id);

  listReturns = async () => {
    const t = today();
    return complianceStore
      .read()
      .returns.map((r) => (r.status !== 'Submitted' && r.dueDate < t ? { ...r, status: 'Overdue' as const } : r))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  };
  async upsertReturn(input: CreateInput<GovReturn> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<GovReturn>('returns', id, rest, 'Return') : add<GovReturn>('returns', rest, 'ret');
  }
  async markSubmitted(id: string, reference: string) {
    const r = patch<GovReturn>('returns', id, { status: 'Submitted', submittedOn: today(), reference }, 'Return');
    logAudit('Compliance', 'Return submitted', `${r.name} · ${r.period} · ${reference}`);
    return r;
  }

  listInspections = async () => complianceStore.read().inspections.sort((a, b) => b.date.localeCompare(a.date));
  async upsertInspection(input: CreateInput<Inspection> & { id?: string }) {
    const { id, ...rest } = input;
    return id ? patch<Inspection>('inspections', id, rest, 'Inspection') : add<Inspection>('inspections', rest, 'insp');
  }

  async udiseCompleteness(): Promise<UdiseCompleteness> {
    const students = studentsStore.read().students.filter((s) => s.status === 'Active');
    const checks: { field: string; impact: string; test: (s: (typeof students)[number]) => boolean }[] = [
      { field: 'APAAR ID', impact: 'Required for APAAR / Academic Bank of Credits', test: (s) => !s.apaarId },
      { field: 'Aadhaar (last 4)', impact: 'UDISE+ student identity', test: (s) => !s.aadhaarLast4 },
      { field: 'Blood group', impact: 'UDISE+ health profile', test: (s) => !s.bloodGroup },
      { field: 'Documents on file', impact: 'Admission record completeness', test: (s) => s.documentsMissing.length > 0 },
      { field: 'Emergency contact', impact: 'Safety compliance', test: (s) => !s.medical.emergencyContact },
    ];
    const missing = checks.map((c) => {
      const ids = students.filter(c.test).map((s) => s.id);
      return { field: c.field, impact: c.impact, count: ids.length, studentIds: ids };
    });
    const totalChecks = students.length * checks.length;
    const totalMissing = missing.reduce((a, m) => a + m.count, 0);
    return { total: students.length, percent: totalChecks ? Math.round(((totalChecks - totalMissing) / totalChecks) * 100) : 100, missing, apaarAssigned: students.filter((s) => s.apaarId).length };
  }

  async rteSummary(): Promise<RteSummary> {
    const students = studentsStore.read().students.filter((s) => s.status === 'Active' && s.rteAdmission);
    const ac = academicsStore.read();
    const quota = admissionsStore.read().seatMatrix.reduce((a, r) => a + r.rteQuota, 0) || 25;
    return {
      quota,
      enrolled: students.length,
      vacant: Math.max(0, quota - students.length),
      students: students.map((s) => ({ studentId: s.id, name: s.name, classLabel: `${ac.classes.find((c) => c.id === s.classId)?.name ?? ''}-${ac.sections.find((x) => x.id === s.sectionId)?.name ?? ''}`, since: s.admissionDate })),
      reimbursementExpected: students.length * 9000,
    };
  }

  async exportUdise() {
    const rows = studentsStore.read().students.filter((s) => s.status === 'Active').length;
    const fileName = `udise-plus-${today()}.csv`;
    logAudit('Compliance', 'UDISE+ export generated', `${rows} student rows · ${fileName}`, true);
    return { rows, fileName };
  }

  async stats(): Promise<ComplianceStats> {
    const s = complianceStore.read();
    const udise = await this.udiseCompleteness();
    const rte = await this.rteSummary();
    const returns = await this.listReturns();
    const staff = staffStore.read().staff.filter((x) => x.status === 'Active');
    const guardians = studentsStore.read().guardians.filter((g) => g.isPrimary);
    const aff = s.certificates.find((c) => c.type === 'Affiliation');
    const byType = new Map<string, { valid: number; expiring: number; expired: number }>();
    for (const c of s.certificates) {
      const d = daysUntil(c.expiresOn);
      const a = byType.get(c.type) ?? { valid: 0, expiring: 0, expired: 0 };
      if (d < 0) a.expired++;
      else if (d <= 30) a.expiring++;
      else a.valid++;
      byType.set(c.type, a);
    }
    return {
      udisePercent: udise.percent,
      apaarPercent: udise.total ? Math.round((udise.apaarAssigned / udise.total) * 100) : 0,
      affiliationValid: !!aff && daysUntil(aff.expiresOn) > 0,
      affiliationExpires: aff?.expiresOn,
      certificatesExpiring30: s.certificates.filter((c) => daysUntil(c.expiresOn) >= 0 && daysUntil(c.expiresOn) <= 30).length,
      certificatesExpired: s.certificates.filter((c) => daysUntil(c.expiresOn) < 0).length,
      returnsDue: returns.filter((r) => r.status === 'Pending' || r.status === 'In progress').length,
      returnsOverdue: returns.filter((r) => r.status === 'Overdue').length,
      rteEnrolled: rte.enrolled,
      rteQuota: rte.quota,
      staffVerifiedPercent: staff.length ? Math.round((staff.filter((x) => x.qualification && x.bankMasked).length / staff.length) * 100) : 0,
      consentPercent: guardians.length ? Math.round((guardians.filter((g) => g.consentGiven).length / guardians.length) * 100) : 0,
      byType: [...byType.entries()].map(([type, v]) => ({ type, ...v })),
    };
  }
}
