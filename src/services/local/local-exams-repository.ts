import type { ExamsRepository, MarksEntryStatus } from '@/features/exams/repository';
import { examsStateSchema, type Exam, type ExamSchedule, type ExamsState, type GradeBand, type Mark, type Reevaluation, type StudentResult, type SubjectResult } from '@/features/exams/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { currentActor } from '@/services/actor';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, patchInCollection, type CreateInput } from '@/services/local/crud';
import { academicsStore } from '@/services/local/local-academics-repository';
import { logAudit } from '@/services/local/local-audit-repository';
import { studentsStore } from '@/services/local/local-students-repository';
import { stamp, touch, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const examsStore = createLocalStore<ExamsState>({
  name: 'exams',
  version: 1,
  schema: examsStateSchema,
  seed: () => getSeed().exams,
});

type ArrKey = 'exams' | 'schedule' | 'marks' | 'reevaluations';

const add = <T extends BaseEntity>(key: ArrKey, input: CreateInput<T>, prefix: string) =>
  addToCollection<ExamsState, T>(examsStore, key, input, prefix);
const patch = <T extends BaseEntity>(key: ArrKey, id: string, p: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<ExamsState, T>(examsStore, key, id, p, name);

function gradeOf(bands: GradeBand[], percent: number) {
  return bands.find((b) => percent >= b.min && percent <= b.max)?.grade ?? '—';
}

export class LocalExamsRepository implements ExamsRepository {
  listExams = async () => examsStore.read().exams.sort((a, b) => a.startDate.localeCompare(b.startDate));
  async getExam(id: string) {
    const e = examsStore.read().exams.find((x) => x.id === id);
    if (!e) throw new NotFoundError('Exam', id);
    return e;
  }
  createExam = async (input: CreateInput<Exam>) => {
    const e = add<Exam>('exams', input, 'ex');
    logAudit('Exams', 'Exam created', e.name);
    return e;
  };
  updateExam = async (id: string, p: Partial<CreateInput<Exam>>) => patch<Exam>('exams', id, p, 'Exam');
  async removeExam(id: string) {
    if (examsStore.read().marks.some((m) => m.examId === id)) throw new ConflictError('Marks exist for this exam');
    examsStore.update((s) => ({ ...s, exams: s.exams.filter((e) => e.id !== id), schedule: s.schedule.filter((x) => x.examId !== id) }));
  }

  listSchedule = async (examId: string) => examsStore.read().schedule.filter((s) => s.examId === examId).sort((a, b) => a.date.localeCompare(b.date));
  async upsertSchedule(input: CreateInput<ExamSchedule> & { id?: string }) {
    const { id, ...rest } = input;
    const existing = id ? examsStore.read().schedule.find((s) => s.id === id) : examsStore.read().schedule.find((s) => s.examId === rest.examId && s.classId === rest.classId && s.subjectId === rest.subjectId);
    return existing ? patch<ExamSchedule>('schedule', existing.id, rest, 'Schedule') : add<ExamSchedule>('schedule', rest, 'es');
  }

  grades = async () => examsStore.read().grades;
  async updateGrades(bands: GradeBand[]) {
    examsStore.update((s) => ({ ...s, grades: bands }));
    logAudit('Exams', 'Grade scale updated', `${bands.length} bands`);
    return bands;
  }
  gradeFor = async (percent: number) => gradeOf(examsStore.read().grades, percent);

  marks = async (examId: string, sectionId: string, subjectId?: string) =>
    examsStore.read().marks.filter((m) => m.examId === examId && m.sectionId === sectionId && (!subjectId || m.subjectId === subjectId));

  async saveMarks(examId: string, sectionId: string, subjectId: string, entries: { studentId: string; marks: number | null; absent: boolean }[]) {
    const s = examsStore.read();
    const exam = s.exams.find((e) => e.id === examId);
    if (!exam) throw new NotFoundError('Exam', examId);
    if (exam.status === 'Published') throw new ConflictError('Results are published; marks are locked');
    const existing = new Map(s.marks.filter((m) => m.examId === examId && m.sectionId === sectionId && m.subjectId === subjectId).map((m) => [m.studentId, m]));
    if ([...existing.values()].some((m) => m.locked)) throw new ConflictError('Marks for this subject are locked');
    for (const e of entries) if (e.marks !== null && (e.marks < 0 || e.marks > exam.maxMarks)) throw new ConflictError(`Marks must be between 0 and ${exam.maxMarks}`);
    const actor = currentActor();
    const saved = entries.map((e) => {
      const prev = existing.get(e.studentId);
      const base = { examId, sectionId, subjectId, studentId: e.studentId, marks: e.absent ? null : e.marks, maxMarks: exam.maxMarks, absent: e.absent, enteredBy: actor.id, locked: false };
      return prev ? touch(prev, base) : (stamp(base, newId('mk')) as Mark);
    });
    const ids = new Set(saved.map((m) => m.studentId));
    const others = s.marks.filter((m) => !(m.examId === examId && m.sectionId === sectionId && m.subjectId === subjectId && ids.has(m.studentId)));
    examsStore.write({ ...s, marks: [...others, ...saved] });
    logAudit('Exams', 'Marks entered', `${exam.name} · ${sectionId} · ${subjectId} · ${saved.length} students`);
    return saved;
  }

  async lockMarks(examId: string, sectionId: string, subjectId: string) {
    examsStore.update((s) => ({ ...s, marks: s.marks.map((m) => (m.examId === examId && m.sectionId === sectionId && m.subjectId === subjectId ? { ...m, locked: true } : m)) }));
  }

  async entryStatus(examId: string): Promise<MarksEntryStatus[]> {
    const exam = await this.getExam(examId);
    const ac = academicsStore.read();
    const students = studentsStore.read().students.filter((st) => st.status === 'Active');
    const marks = examsStore.read().marks.filter((m) => m.examId === examId);
    const scholastic = new Set(ac.subjects.filter((s) => s.type === 'Scholastic').map((s) => s.id));
    const out: MarksEntryStatus[] = [];
    for (const sec of ac.sections.filter((x) => exam.classIds.includes(x.classId))) {
      const total = students.filter((st) => st.sectionId === sec.id).length;
      for (const m of ac.mappings.filter((x) => x.sectionId === sec.id && scholastic.has(x.subjectId))) {
        const mk = marks.filter((x) => x.sectionId === sec.id && x.subjectId === m.subjectId);
        out.push({ examId, sectionId: sec.id, subjectId: m.subjectId, teacherId: m.teacherId, entered: mk.length, total, locked: mk.length > 0 && mk.every((x) => x.locked) });
      }
    }
    return out;
  }

  async publish(examId: string) {
    const status = await this.entryStatus(examId);
    const pending = status.filter((s) => s.entered < s.total);
    if (pending.length) throw new ConflictError(`${pending.length} subject(s) still have marks pending`);
    examsStore.update((s) => ({ ...s, marks: s.marks.map((m) => (m.examId === examId ? { ...m, locked: true } : m)) }));
    const e = patch<Exam>('exams', examId, { status: 'Published' }, 'Exam');
    logAudit('Exams', 'Results published', e.name, true);
    return e;
  }

  private computeResults(examId: string, studentIds?: Set<string>): StudentResult[] {
    const s = examsStore.read();
    const exam = s.exams.find((e) => e.id === examId);
    if (!exam) return [];
    const marks = s.marks.filter((m) => m.examId === examId && (!studentIds || studentIds.has(m.studentId)));
    const byStudent = new Map<string, Mark[]>();
    for (const m of marks) {
      const arr = byStudent.get(m.studentId) ?? [];
      arr.push(m);
      byStudent.set(m.studentId, arr);
    }
    const results: StudentResult[] = [];
    for (const [studentId, ms] of byStudent) {
      const subjects: SubjectResult[] = ms.map((m) => {
        const percent = m.absent || m.marks === null ? null : Math.round((m.marks / m.maxMarks) * 100);
        return { subjectId: m.subjectId, marks: m.marks, maxMarks: m.maxMarks, percent, grade: percent === null ? 'AB' : gradeOf(s.grades, percent), absent: m.absent };
      });
      const total = subjects.reduce((a, x) => a + (x.marks ?? 0), 0);
      const maxTotal = subjects.reduce((a, x) => a + x.maxMarks, 0);
      const percent = maxTotal ? Math.round((total / maxTotal) * 1000) / 10 : 0;
      results.push({ studentId, examId, subjects, total, maxTotal, percent, grade: gradeOf(s.grades, percent), rank: 0, passed: subjects.every((x) => x.percent !== null && x.percent >= s.passPercent) });
    }
    return results;
  }

  async results(examId: string, sectionId?: string) {
    const students = studentsStore.read().students.filter((st) => !sectionId || st.sectionId === sectionId);
    const ids = new Set(students.map((st) => st.id));
    const res = this.computeResults(examId, ids);
    // Rank within section (or class group when no section given).
    const bySection = new Map<string, StudentResult[]>();
    const secOf = new Map(students.map((st) => [st.id, st.sectionId]));
    for (const r of res) {
      const k = secOf.get(r.studentId) ?? '';
      const arr = bySection.get(k) ?? [];
      arr.push(r);
      bySection.set(k, arr);
    }
    for (const arr of bySection.values()) {
      arr.sort((a, b) => b.percent - a.percent);
      arr.forEach((r, i) => (r.rank = i + 1));
    }
    return res.sort((a, b) => b.percent - a.percent);
  }

  async studentResults(studentId: string) {
    const out: StudentResult[] = [];
    for (const exam of examsStore.read().exams) {
      const all = await this.results(exam.id, studentsStore.read().students.find((st) => st.id === studentId)?.sectionId);
      const mine = all.find((r) => r.studentId === studentId);
      if (mine) out.push(mine);
    }
    return out;
  }

  async subjectAverages(examId: string) {
    const s = examsStore.read();
    const agg = new Map<string, { sum: number; n: number; pass: number }>();
    for (const m of s.marks.filter((x) => x.examId === examId && !x.absent && x.marks !== null)) {
      const pct = (m.marks! / m.maxMarks) * 100;
      const a = agg.get(m.subjectId) ?? { sum: 0, n: 0, pass: 0 };
      a.sum += pct;
      a.n++;
      if (pct >= s.passPercent) a.pass++;
      agg.set(m.subjectId, a);
    }
    return [...agg.entries()].map(([subjectId, a]) => ({ subjectId, average: Math.round(a.sum / a.n), passRate: Math.round((a.pass / a.n) * 100) }));
  }

  listReevaluations = async () => examsStore.read().reevaluations;
  async requestReevaluation(input: Omit<CreateInput<Reevaluation>, 'status' | 'oldMarks' | 'newMarks'>) {
    const old = examsStore.read().marks.find((m) => m.examId === input.examId && m.studentId === input.studentId && m.subjectId === input.subjectId);
    return add<Reevaluation>('reevaluations', { ...input, status: 'Requested', oldMarks: old?.marks ?? null }, 'rev');
  }
  async resolveReevaluation(id: string, newMarks: number | null, status: 'Resolved' | 'Rejected') {
    const r = patch<Reevaluation>('reevaluations', id, { status, newMarks }, 'Re-evaluation');
    if (status === 'Resolved' && newMarks !== null) {
      examsStore.update((s) => ({ ...s, marks: s.marks.map((m) => (m.examId === r.examId && m.studentId === r.studentId && m.subjectId === r.subjectId ? { ...m, marks: newMarks } : m)) }));
      logAudit('Exams', 'Marks changed after re-evaluation', `${r.studentId} · ${r.subjectId}: ${r.oldMarks} → ${newMarks}`, true);
    }
    return r;
  }
}
