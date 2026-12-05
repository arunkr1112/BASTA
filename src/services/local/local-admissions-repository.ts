import type { AdmissionsRepository, EnquiryFilters } from '@/features/admissions/repository';
import { admissionsStateSchema, type AdmissionsState, type Enquiry, type EnquiryStage, type SeatMatrixRow } from '@/features/admissions/types';
import { newId } from '@/lib/id';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { getSeed } from '@/mocks/seed';
import { ConflictError, NotFoundError } from '@/services/errors';
import type { CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { LocalStudentsRepository, studentsStore } from '@/services/local/local-students-repository';
import { currentActor } from '@/services/actor';
import { nowISO, stamp, touch } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const admissionsStore = createLocalStore<AdmissionsState>({
  name: 'admissions',
  version: 1,
  schema: admissionsStateSchema,
  seed: () => getSeed().admissions,
});

export class LocalAdmissionsRepository implements AdmissionsRepository {
  async list(filters: EnquiryFilters = {}) {
    const q = filters.search?.toLowerCase().trim();
    return admissionsStore
      .read()
      .enquiries.filter((e) => !filters.stage || e.stage === filters.stage)
      .filter((e) => !filters.classId || e.classId === filters.classId)
      .filter((e) => !filters.source || e.source === filters.source)
      .filter((e) => !filters.followUpDue || (e.followUpOn && e.followUpOn <= DEMO_TODAY_ISO && !['Admitted', 'Lost'].includes(e.stage)))
      .filter((e) => !q || [e.childName, e.parentName, e.mobile, e.enquiryNo].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.enquiredOn.localeCompare(a.enquiredOn));
  }

  async get(id: string) {
    const e = admissionsStore.read().enquiries.find((x) => x.id === id);
    if (!e) throw new NotFoundError('Enquiry', id);
    return e;
  }

  async create(input: Omit<CreateInput<Enquiry>, 'enquiryNo' | 'history' | 'stage'> & { stage?: EnquiryStage }) {
    const n = admissionsStore.read().enquiries.length + 1;
    const stage = input.stage ?? 'Enquiry';
    const e = stamp(
      { ...input, stage, enquiryNo: `ENQ-${String(n).padStart(4, '0')}`, history: [{ at: nowISO().slice(0, 10), stage, by: currentActor().name, note: 'Enquiry created' }] },
      newId('enq'),
    ) as Enquiry;
    admissionsStore.update((s) => ({ ...s, enquiries: [e, ...s.enquiries] }));
    logAudit('Admissions', 'Enquiry created', `${e.enquiryNo} · ${e.childName}`);
    return e;
  }

  async update(id: string, patch: Partial<CreateInput<Enquiry>>) {
    const s = admissionsStore.read();
    const idx = s.enquiries.findIndex((x) => x.id === id);
    if (idx < 0) throw new NotFoundError('Enquiry', id);
    const u = touch(s.enquiries[idx]!, patch);
    const enquiries = [...s.enquiries];
    enquiries[idx] = u;
    admissionsStore.write({ ...s, enquiries });
    return u;
  }

  async moveStage(id: string, stage: EnquiryStage, note?: string) {
    const e = await this.get(id);
    if (e.stage === 'Admitted') throw new ConflictError('This enquiry is already admitted');
    const u = await this.update(id, { stage, history: [...e.history, { at: nowISO().slice(0, 10), stage, by: currentActor().name, note }] });
    logAudit('Admissions', 'Enquiry stage changed', `${e.enquiryNo} → ${stage}`);
    return u;
  }

  async convertToStudent(id: string, sectionId: string) {
    const e = await this.get(id);
    if (e.convertedStudentId) throw new ConflictError('Already converted to a student');
    const sec = academicsStore.read().sections.find((s) => s.id === sectionId);
    if (!sec) throw new NotFoundError('Section', sectionId);
    const students = new LocalStudentsRepository();
    const student = await students.create({
      name: e.childName,
      gender: e.gender ?? 'Other',
      dob: e.dob ?? '2020-01-01',
      classId: sec.classId,
      sectionId,
      category: 'General',
      admissionDate: nowISO().slice(0, 10),
      address: '',
      status: 'Active',
      rteAdmission: false,
      medical: { allergies: [], conditions: [], vaccinationsUpToDate: false },
      guardians: [{ name: e.parentName, relation: 'Guardian', mobile: e.mobile, email: e.email ?? '', isPrimary: true, appInstalled: false, consentGiven: false }],
      documentsMissing: e.documentsComplete ? [] : ['Birth certificate'],
    });
    const enquiry = await this.update(id, {
      stage: 'Admitted',
      convertedStudentId: student.id,
      history: [...e.history, { at: nowISO().slice(0, 10), stage: 'Admitted', by: currentActor().name, note: `Admitted as ${student.admissionNo}` }],
    });
    logAudit('Admissions', 'Enquiry converted to student', `${e.enquiryNo} → ${student.admissionNo}`);
    return { enquiry, studentId: student.id };
  }

  async seatMatrix() {
    const { seatMatrix, enquiries } = admissionsStore.read();
    const students = studentsStore.read().students;
    return seatMatrix.map((row) => {
      const enrolled = students.filter((s) => s.classId === row.classId && s.status === 'Active').length;
      const offered = enquiries.filter((e) => e.classId === row.classId && e.stage === 'Offer made').length;
      return { ...row, enrolled, offered, available: Math.max(0, row.capacity - enrolled - offered) };
    });
  }

  async updateSeatMatrix(rows: SeatMatrixRow[]) {
    admissionsStore.update((s) => ({ ...s, seatMatrix: rows }));
    return rows;
  }
}
