import type { CreateStudentInput, StudentsRepository } from '@/features/students/repository';
import {
  studentsStateSchema,
  type DisciplineRecord,
  type EarlyPass,
  type Guardian,
  type Student,
  type StudentDocument,
  type StudentFilters,
  type StudentLeave,
  type StudentsState,
} from '@/features/students/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { schoolStore } from '@/services/local/local-school-repository';
import { nowISO, stamp, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const studentsStore = createLocalStore<StudentsState>({
  name: 'students',
  version: 1,
  schema: studentsStateSchema,
  seed: () => getSeed().students,
});

type Key = keyof StudentsState;

const add = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) =>
  addToCollection<StudentsState, T>(studentsStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: Key, id: string, p: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<StudentsState, T>(studentsStore, key, id, p, name);

export class LocalStudentsRepository implements StudentsRepository {
  async list(filters: StudentFilters = {}) {
    const q = filters.search?.toLowerCase().trim();
    const { students, guardians } = studentsStore.read();
    const gById = new Map(guardians.map((g) => [g.id, g]));
    return students
      .filter((s) => !filters.classId || s.classId === filters.classId)
      .filter((s) => !filters.sectionId || s.sectionId === filters.sectionId)
      .filter((s) => (filters.status ? s.status === filters.status : s.status !== 'Left' && s.status !== 'Alumni'))
      .filter((s) => !filters.gender || s.gender === filters.gender)
      .filter((s) => {
        if (!q) return true;
        const g = s.guardianIds.map((id) => gById.get(id)).filter(Boolean) as Guardian[];
        return [s.name, s.admissionNo, ...g.map((x) => x.name), ...g.map((x) => x.mobile)].join(' ').toLowerCase().includes(q);
      })
      .sort((a, b) => a.classId.localeCompare(b.classId, undefined, { numeric: true }) || a.sectionId.localeCompare(b.sectionId) || a.rollNo - b.rollNo);
  }

  async get(id: string) {
    const s = studentsStore.read().students.find((x) => x.id === id);
    if (!s) throw new NotFoundError('Student', id);
    return s;
  }

  async nextAdmissionNo() {
    const prefix = schoolStore.read().admissionPrefix;
    const year = schoolStore.read().academicYear.slice(0, 4);
    const n = studentsStore.read().students.length + 1;
    return `${prefix}-${year}-${String(n).padStart(4, '0')}`;
  }

  async create(input: CreateStudentInput) {
    const admissionNo = await this.nextAdmissionNo();
    const state = studentsStore.read();
    const rollNo = input.rollNo ?? Math.max(0, ...state.students.filter((s) => s.sectionId === input.sectionId).map((s) => s.rollNo)) + 1;
    const studentId = newId('stu');
    const guardians: Guardian[] = input.guardians.map((g) => stamp({ ...g, studentIds: [studentId] }, newId('par')) as Guardian);
    const { guardians: _g, ...rest } = input;
    const student = stamp(
      {
        ...rest,
        admissionNo,
        rollNo,
        guardianIds: guardians.map((g) => g.id),
        documentsMissing: input.documentsMissing ?? [],
        admissionDocuments: input.admissionDocuments ?? [],
        healthHistory: input.healthHistory ?? [],
      },
      studentId,
    ) as Student;
    studentsStore.write({ ...state, students: [...state.students, student], guardians: [...state.guardians, ...guardians] });
    logAudit('Students', 'Student admitted', `${student.name} · ${admissionNo}`);
    return student;
  }

  async update(id: string, p: Partial<CreateInput<Student>>) {
    const u = patch<Student>('students', id, p, 'Student');
    logAudit('Students', 'Student record edited', `${u.name}: ${Object.keys(p).join(', ')}`, 'aadhaarLast4' in p || 'medical' in p);
    return u;
  }

  async markLeft(id: string, reason: string) {
    const u = patch<Student>('students', id, { status: 'Left' }, 'Student');
    logAudit('Students', 'Student marked as left', `${u.name} · ${reason}`, true);
    return u;
  }

  async changeSection(id: string, sectionId: string) {
    const sec = academicsStore.read().sections.find((s) => s.id === sectionId);
    if (!sec) throw new NotFoundError('Section', sectionId);
    const roll = Math.max(0, ...studentsStore.read().students.filter((s) => s.sectionId === sectionId).map((s) => s.rollNo)) + 1;
    return this.update(id, { sectionId, classId: sec.classId, rollNo: roll });
  }

  async promote(studentIds: string[], toClassId: string, toSectionId: string) {
    let n = 0;
    for (const id of studentIds) {
      await this.changeSection(id, toSectionId);
      n++;
    }
    void toClassId;
    logAudit('Students', 'Students promoted', `${n} students → ${toSectionId}`);
    return n;
  }

  async listGuardians(filters: { studentId?: string; search?: string } = {}) {
    const q = filters.search?.toLowerCase().trim();
    return studentsStore
      .read()
      .guardians.filter((g) => !filters.studentId || g.studentIds.includes(filters.studentId))
      .filter((g) => !q || [g.name, g.mobile, g.email ?? ''].join(' ').toLowerCase().includes(q));
  }
  async getGuardian(id: string) {
    const g = studentsStore.read().guardians.find((x) => x.id === id);
    if (!g) throw new NotFoundError('Guardian', id);
    return g;
  }
  async upsertGuardian(input: CreateInput<Guardian> & { id?: string }) {
    const { id, ...rest } = input;
    if (id) return patch<Guardian>('guardians', id, rest, 'Guardian');
    const g = add<Guardian>('guardians', rest, 'par');
    studentsStore.update((s) => ({
      ...s,
      students: s.students.map((st) => (g.studentIds.includes(st.id) ? { ...st, guardianIds: [...st.guardianIds, g.id], updatedAt: nowISO() } : st)),
    }));
    return g;
  }
  async removeGuardian(id: string) {
    studentsStore.update((s) => ({
      ...s,
      guardians: s.guardians.filter((g) => g.id !== id),
      students: s.students.map((st) => ({ ...st, guardianIds: st.guardianIds.filter((x) => x !== id) })),
    }));
  }

  async listDocuments(filters: { studentId?: string; status?: StudentDocument['status'] } = {}) {
    return studentsStore
      .read()
      .documents.filter((d) => !filters.studentId || d.studentId === filters.studentId)
      .filter((d) => !filters.status || d.status === filters.status)
      .sort((a, b) => b.requestedOn.localeCompare(a.requestedOn));
  }
  async requestDocument(input: Pick<StudentDocument, 'studentId' | 'type' | 'requestedBy'>) {
    const needsApproval = input.type === 'Transfer certificate' || input.type === 'Character certificate';
    const d = add<StudentDocument>('documents', { ...input, status: needsApproval ? 'Pending approval' : 'Processing', requestedOn: nowISO().slice(0, 10) }, 'doc');
    logAudit('Students', 'Document requested', `${input.type} for ${input.studentId}`);
    return d;
  }
  async updateDocument(id: string, p: Partial<CreateInput<StudentDocument>>) {
    return patch<StudentDocument>('documents', id, p, 'Document');
  }

  async listDiscipline(filters: { studentId?: string } = {}) {
    return studentsStore.read().discipline.filter((d) => !filters.studentId || d.studentId === filters.studentId).sort((a, b) => b.date.localeCompare(a.date));
  }
  createDiscipline = async (input: CreateInput<DisciplineRecord>) => {
    const d = add<DisciplineRecord>('discipline', input, 'dis');
    logAudit('Students', 'Discipline record added', `${input.type} · ${input.studentId}`, true);
    return d;
  };
  updateDiscipline = async (id: string, p: Partial<CreateInput<DisciplineRecord>>) => patch<DisciplineRecord>('discipline', id, p, 'Discipline record');

  async listLeaves(filters: { studentId?: string; status?: StudentLeave['status'] } = {}) {
    return studentsStore
      .read()
      .leaves.filter((l) => !filters.studentId || l.studentId === filters.studentId)
      .filter((l) => !filters.status || l.status === filters.status)
      .sort((a, b) => b.from.localeCompare(a.from));
  }
  requestLeave = async (input: Omit<CreateInput<StudentLeave>, 'status' | 'approvalId'>) => add<StudentLeave>('leaves', { ...input, status: 'Pending' }, 'stl');
  decideLeave = async (id: string, status: 'Approved' | 'Rejected') => patch<StudentLeave>('leaves', id, { status }, 'Leave');

  async listEarlyPasses(date?: string) {
    return studentsStore.read().earlyPasses.filter((p) => !date || p.date === date).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }
  async issueEarlyPass(input: Omit<CreateInput<EarlyPass>, 'passNo' | 'verifiedAtGate'>) {
    const n = studentsStore.read().earlyPasses.length + 1;
    const p = add<EarlyPass>('earlyPasses', { ...input, passNo: `GP-${String(n).padStart(3, '0')}`, verifiedAtGate: false }, 'ep');
    logAudit('Front Office', 'Gate pass issued', `${p.passNo} · ${input.reason}`);
    return p;
  }
  verifyEarlyPass = async (id: string) => patch<EarlyPass>('earlyPasses', id, { verifiedAtGate: true }, 'Gate pass');
}
