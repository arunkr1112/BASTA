import { z } from 'zod';

import type { AcademicsRepository, TimetableClash } from '@/features/academics/repository';
import {
  academicsStateSchema,
  calendarEventSchema,
  homeworkSchema,
  lessonPlanSchema,
  onlineClassSchema,
  studyMaterialSchema,
  syllabusSchema,
  timetableSlotSchema,
  type AcademicsState,
  type CalendarEvent,
  type Homework,
  type HomeworkSubmission,
  type House,
  type LessonPlan,
  type OnlineClass,
  type Room,
  type SchoolClass,
  type Section,
  type StudyMaterial,
  type Subject,
  type SubjectMapping,
  type Syllabus,
  type SyllabusChapter,
  type TimetableSlot,
} from '@/features/academics/types';
import { newId } from '@/lib/id';
import { getSeed } from '@/mocks/seed';
import { ConflictError, NotFoundError } from '@/services/errors';
import { addToCollection, createLocalCrud, patchInCollection, removeFromCollection, type CreateInput } from '@/services/local/crud';
import { logAudit } from '@/services/local/local-audit-repository';
import { stamp, touch, type BaseEntity } from '@/services/storage/base-schema';
import { createLocalStore } from '@/services/storage/local-store';

export const academicsStore = createLocalStore<AcademicsState>({
  name: 'academics',
  version: 1,
  schema: academicsStateSchema,
  seed: () => getSeed().academics,
});
export const timetableStore = createLocalStore<TimetableSlot[]>({ name: 'timetable', version: 1, schema: z.array(timetableSlotSchema), seed: () => getSeed().timetable });
export const calendarStore = createLocalStore<CalendarEvent[]>({ name: 'calendar', version: 1, schema: z.array(calendarEventSchema), seed: () => getSeed().calendar });
export const homeworkStore = createLocalStore<Homework[]>({ name: 'homework', version: 1, schema: z.array(homeworkSchema), seed: () => getSeed().homework });
export const syllabusStore = createLocalStore<Syllabus[]>({ name: 'syllabus', version: 1, schema: z.array(syllabusSchema), seed: () => getSeed().syllabus });
export const lessonPlanStore = createLocalStore<LessonPlan[]>({ name: 'lesson-plans', version: 1, schema: z.array(lessonPlanSchema), seed: () => getSeed().lessonPlans });
export const onlineClassStore = createLocalStore<OnlineClass[]>({ name: 'online-classes', version: 1, schema: z.array(onlineClassSchema), seed: () => getSeed().onlineClasses });
export const studyMaterialStore = createLocalStore<StudyMaterial[]>({ name: 'study-materials', version: 1, schema: z.array(studyMaterialSchema), seed: () => getSeed().studyMaterials });

type Key = 'classes' | 'sections' | 'subjects' | 'mappings' | 'houses' | 'rooms';

const addTo = <T extends BaseEntity>(key: Key, input: CreateInput<T>, prefix: string) =>
  addToCollection<AcademicsState, T>(academicsStore, key, input, prefix);
const patchIn = <T extends BaseEntity>(key: Key, id: string, patch: Partial<CreateInput<T>>, name: string) =>
  patchInCollection<AcademicsState, T>(academicsStore, key, id, patch, name);
const removeFrom = (key: Key, id: string) => removeFromCollection(academicsStore, key, id);

const calendar = createLocalCrud<CalendarEvent>(calendarStore, 'Calendar event', 'cal');
const lessonPlans = createLocalCrud<LessonPlan>(lessonPlanStore, 'Lesson plan', 'lp');
const onlineClasses = createLocalCrud<OnlineClass>(onlineClassStore, 'Online class', 'oc');
const studyMaterials = createLocalCrud<StudyMaterial>(studyMaterialStore, 'Study material', 'sm');
const homework = createLocalCrud<Homework>(homeworkStore, 'Homework', 'hw');

export class LocalAcademicsRepository implements AcademicsRepository {
  async getStructure() {
    return academicsStore.read();
  }

  async createClass(input: CreateInput<SchoolClass>) {
    const c = addTo<SchoolClass>('classes', input, 'cls');
    logAudit('Academics', 'Class created', c.name);
    return c;
  }
  async updateClass(id: string, patch: Partial<CreateInput<SchoolClass>>) {
    return patchIn<SchoolClass>('classes', id, patch, 'Class');
  }
  async removeClass(id: string) {
    const s = academicsStore.read();
    if (s.sections.some((x) => x.classId === id)) throw new ConflictError('Remove its sections first');
    removeFrom('classes', id);
  }

  async createSection(input: CreateInput<Section>) {
    const s = academicsStore.read();
    if (s.sections.some((x) => x.classId === input.classId && x.name.toLowerCase() === input.name.toLowerCase())) {
      throw new ConflictError(`Section ${input.name} already exists in this class`);
    }
    return addTo<Section>('sections', input, 'sec');
  }
  async updateSection(id: string, patch: Partial<CreateInput<Section>>) {
    return patchIn<Section>('sections', id, patch, 'Section');
  }
  async removeSection(id: string) {
    removeFrom('sections', id);
    academicsStore.update((s) => ({ ...s, mappings: s.mappings.filter((m) => m.sectionId !== id) }));
    timetableStore.update((slots) => slots.filter((t) => t.sectionId !== id));
  }

  async createSubject(input: CreateInput<Subject>) {
    return addTo<Subject>('subjects', input, 'sub');
  }
  async updateSubject(id: string, patch: Partial<CreateInput<Subject>>) {
    return patchIn<Subject>('subjects', id, patch, 'Subject');
  }
  async removeSubject(id: string) {
    removeFrom('subjects', id);
    academicsStore.update((s) => ({ ...s, mappings: s.mappings.filter((m) => m.subjectId !== id) }));
  }

  async upsertMapping(input: CreateInput<SubjectMapping> & { id?: string }) {
    const s = academicsStore.read();
    const existing = input.id
      ? s.mappings.find((m) => m.id === input.id)
      : s.mappings.find((m) => m.sectionId === input.sectionId && m.subjectId === input.subjectId);
    if (existing) {
      const { id: _id, ...rest } = input;
      return patchIn<SubjectMapping>('mappings', existing.id, rest, 'Mapping');
    }
    const { id: _id, ...rest } = input;
    return addTo<SubjectMapping>('mappings', rest, 'map');
  }
  async removeMapping(id: string) {
    removeFrom('mappings', id);
  }

  async createHouse(input: CreateInput<House>) {
    return addTo<House>('houses', input, 'house');
  }
  async removeHouse(id: string) {
    removeFrom('houses', id);
  }
  async createRoom(input: CreateInput<Room>) {
    return addTo<Room>('rooms', input, 'room');
  }
  async removeRoom(id: string) {
    removeFrom('rooms', id);
  }

  async getTimetable(sectionId?: string) {
    const all = timetableStore.read();
    return sectionId ? all.filter((t) => t.sectionId === sectionId) : all;
  }
  async getTeacherTimetable(teacherId: string) {
    return timetableStore.read().filter((t) => t.teacherId === teacherId);
  }
  async setSlot(input: CreateInput<TimetableSlot> & { id?: string }) {
    const slots = timetableStore.read();
    const clash = slots.find(
      (t) =>
        t.id !== input.id &&
        t.teacherId === input.teacherId &&
        t.day === input.day &&
        t.period === input.period &&
        t.sectionId !== input.sectionId &&
        input.teacherId !== 'unassigned',
    );
    if (clash) {
      return { clash: { teacherId: clash.teacherId, sectionId: clash.sectionId, day: clash.day, period: clash.period } };
    }
    const existing = slots.find((t) => t.id === input.id || (t.sectionId === input.sectionId && t.day === input.day && t.period === input.period));
    const { id: _id, ...rest } = input;
    let slot: TimetableSlot;
    if (existing) {
      slot = touch(existing, rest);
      timetableStore.write(slots.map((t) => (t.id === existing.id ? slot : t)));
    } else {
      slot = stamp(rest, newId('tt')) as TimetableSlot;
      timetableStore.write([...slots, slot]);
    }
    return { slot };
  }
  async removeSlot(id: string) {
    timetableStore.update((slots) => slots.filter((t) => t.id !== id));
  }
  async findClashes() {
    const seen = new Map<string, TimetableSlot>();
    const clashes: TimetableClash[] = [];
    for (const t of timetableStore.read()) {
      if (t.teacherId === 'unassigned') continue;
      const key = `${t.teacherId}|${t.day}|${t.period}`;
      const prev = seen.get(key);
      if (prev && prev.sectionId !== t.sectionId) clashes.push({ teacherId: t.teacherId, sectionId: t.sectionId, day: t.day, period: t.period });
      else seen.set(key, t);
    }
    return clashes;
  }

  listCalendar = () => calendar.list().then((l) => l.sort((a, b) => a.startDate.localeCompare(b.startDate)));
  createCalendarEvent = (input: CreateInput<CalendarEvent>) => calendar.create(input);
  updateCalendarEvent = (id: string, patch: Partial<CreateInput<CalendarEvent>>) => calendar.update(id, patch);
  removeCalendarEvent = (id: string) => calendar.remove(id);

  async listHomework(filters: { sectionId?: string; teacherId?: string; studentId?: string } = {}) {
    return homeworkStore
      .read()
      .filter((h) => !filters.sectionId || h.sectionId === filters.sectionId)
      .filter((h) => !filters.teacherId || h.teacherId === filters.teacherId)
      .filter((h) => !filters.studentId || h.submissions.some((s) => s.studentId === filters.studentId))
      .sort((a, b) => b.assignedOn.localeCompare(a.assignedOn));
  }
  async createHomework(input: Omit<CreateInput<Homework>, 'submissions'> & { studentIds: string[] }) {
    const { studentIds, ...rest } = input;
    const hw = await homework.create({ ...rest, submissions: studentIds.map((studentId) => ({ studentId, status: 'Pending' as const })) });
    logAudit('Academics', 'Homework assigned', hw.title);
    return hw;
  }
  updateHomework = (id: string, patch: Partial<CreateInput<Homework>>) => homework.update(id, patch);
  removeHomework = (id: string) => homework.remove(id);
  async setSubmission(homeworkId: string, studentId: string, patch: Partial<HomeworkSubmission>) {
    const hw = await homework.get(homeworkId);
    const submissions = hw.submissions.map((s) => (s.studentId === studentId ? { ...s, ...patch } : s));
    return homework.update(homeworkId, { submissions });
  }

  async listSyllabus(filters: { classId?: string; subjectId?: string } = {}) {
    return syllabusStore
      .read()
      .filter((s) => !filters.classId || s.classId === filters.classId)
      .filter((s) => !filters.subjectId || s.subjectId === filters.subjectId);
  }
  async updateChapter(syllabusId: string, chapterId: string, patch: Partial<SyllabusChapter>) {
    const all = syllabusStore.read();
    const syl = all.find((s) => s.id === syllabusId);
    if (!syl) throw new NotFoundError('Syllabus', syllabusId);
    const updated = touch(syl, { chapters: syl.chapters.map((c) => (c.id === chapterId ? { ...c, ...patch } : c)) });
    syllabusStore.write(all.map((s) => (s.id === syllabusId ? updated : s)));
    return updated;
  }

  async listLessonPlans(filters: { teacherId?: string } = {}) {
    return (await lessonPlans.list()).filter((p) => !filters.teacherId || p.teacherId === filters.teacherId);
  }
  createLessonPlan = (input: CreateInput<LessonPlan>) => lessonPlans.create(input);
  updateLessonPlan = (id: string, patch: Partial<CreateInput<LessonPlan>>) => lessonPlans.update(id, patch);

  listOnlineClasses = () => onlineClasses.list().then((l) => l.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
  createOnlineClass = (input: CreateInput<OnlineClass>) => onlineClasses.create(input);
  updateOnlineClass = (id: string, patch: Partial<CreateInput<OnlineClass>>) => onlineClasses.update(id, patch);

  listStudyMaterials = () => studyMaterials.list();
  createStudyMaterial = (input: CreateInput<StudyMaterial>) => studyMaterials.create(input);
  removeStudyMaterial = (id: string) => studyMaterials.remove(id);
}
