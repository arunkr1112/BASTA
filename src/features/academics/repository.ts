import type {
  AcademicsState,
  CalendarEvent,
  Homework,
  HomeworkSubmission,
  House,
  LessonPlan,
  OnlineClass,
  Room,
  SchoolClass,
  Section,
  StudyMaterial,
  Subject,
  SubjectMapping,
  Syllabus,
  SyllabusChapter,
  TimetableSlot,
} from '@/features/academics/types';
import type { CreateInput } from '@/services/local/crud';

export interface TimetableClash {
  teacherId: string;
  sectionId: string;
  day: number;
  period: number;
}

export interface AcademicsRepository {
  getStructure(): Promise<AcademicsState>;

  createClass(input: CreateInput<SchoolClass>): Promise<SchoolClass>;
  updateClass(id: string, patch: Partial<CreateInput<SchoolClass>>): Promise<SchoolClass>;
  removeClass(id: string): Promise<void>;

  createSection(input: CreateInput<Section>): Promise<Section>;
  updateSection(id: string, patch: Partial<CreateInput<Section>>): Promise<Section>;
  removeSection(id: string): Promise<void>;

  createSubject(input: CreateInput<Subject>): Promise<Subject>;
  updateSubject(id: string, patch: Partial<CreateInput<Subject>>): Promise<Subject>;
  removeSubject(id: string): Promise<void>;

  upsertMapping(input: CreateInput<SubjectMapping> & { id?: string }): Promise<SubjectMapping>;
  removeMapping(id: string): Promise<void>;

  createHouse(input: CreateInput<House>): Promise<House>;
  removeHouse(id: string): Promise<void>;
  createRoom(input: CreateInput<Room>): Promise<Room>;
  removeRoom(id: string): Promise<void>;

  getTimetable(sectionId?: string): Promise<TimetableSlot[]>;
  getTeacherTimetable(teacherId: string): Promise<TimetableSlot[]>;
  /** Returns the saved slot, or the clash preventing it. */
  setSlot(input: CreateInput<TimetableSlot> & { id?: string }): Promise<{ slot?: TimetableSlot; clash?: TimetableClash }>;
  removeSlot(id: string): Promise<void>;
  findClashes(): Promise<TimetableClash[]>;

  listCalendar(): Promise<CalendarEvent[]>;
  createCalendarEvent(input: CreateInput<CalendarEvent>): Promise<CalendarEvent>;
  updateCalendarEvent(id: string, patch: Partial<CreateInput<CalendarEvent>>): Promise<CalendarEvent>;
  removeCalendarEvent(id: string): Promise<void>;

  listHomework(filters?: { sectionId?: string; teacherId?: string; studentId?: string }): Promise<Homework[]>;
  createHomework(input: Omit<CreateInput<Homework>, 'submissions'> & { studentIds: string[] }): Promise<Homework>;
  updateHomework(id: string, patch: Partial<CreateInput<Homework>>): Promise<Homework>;
  removeHomework(id: string): Promise<void>;
  setSubmission(homeworkId: string, studentId: string, patch: Partial<HomeworkSubmission>): Promise<Homework>;

  listSyllabus(filters?: { classId?: string; subjectId?: string }): Promise<Syllabus[]>;
  updateChapter(syllabusId: string, chapterId: string, patch: Partial<SyllabusChapter>): Promise<Syllabus>;

  listLessonPlans(filters?: { teacherId?: string }): Promise<LessonPlan[]>;
  createLessonPlan(input: CreateInput<LessonPlan>): Promise<LessonPlan>;
  updateLessonPlan(id: string, patch: Partial<CreateInput<LessonPlan>>): Promise<LessonPlan>;

  listOnlineClasses(): Promise<OnlineClass[]>;
  createOnlineClass(input: CreateInput<OnlineClass>): Promise<OnlineClass>;
  updateOnlineClass(id: string, patch: Partial<CreateInput<OnlineClass>>): Promise<OnlineClass>;

  listStudyMaterials(): Promise<StudyMaterial[]>;
  createStudyMaterial(input: CreateInput<StudyMaterial>): Promise<StudyMaterial>;
  removeStudyMaterial(id: string): Promise<void>;
}
