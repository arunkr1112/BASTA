import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type {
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
  SyllabusChapter,
  TimetableSlot,
} from '@/features/academics/types';
import { qk } from '@/lib/query-keys';
import { useRepoMutation } from '@/lib/use-repo-mutation';
import type { CreateInput } from '@/services/local/crud';
import { useRepo } from '@/services/repository-provider';

export function useAcademics() {
  const repo = useRepo('academics');
  return useQuery({ queryKey: qk.academics.classes(), queryFn: () => repo.getStructure(), staleTime: 5 * 60_000 });
}

/** Convenience lookups: id → entity/label for classes, sections, subjects. */
export function useAcademicsLookup() {
  const { data } = useAcademics();
  return useMemo(() => {
    const classes = new Map((data?.classes ?? []).map((c) => [c.id, c]));
    const sections = new Map((data?.sections ?? []).map((s) => [s.id, s]));
    const subjects = new Map((data?.subjects ?? []).map((s) => [s.id, s]));
    const sectionLabel = (sectionId?: string) => {
      const sec = sectionId ? sections.get(sectionId) : undefined;
      if (!sec) return '—';
      return `${classes.get(sec.classId)?.name ?? ''}-${sec.name}`;
    };
    return {
      ready: !!data,
      classes: data?.classes ?? [],
      sections: data?.sections ?? [],
      subjects: data?.subjects ?? [],
      mappings: data?.mappings ?? [],
      houses: data?.houses ?? [],
      rooms: data?.rooms ?? [],
      periods: data?.periods ?? [],
      className: (id?: string) => (id ? classes.get(id)?.name ?? '—' : '—'),
      sectionLabel,
      sectionsOf: (classId?: string) => (data?.sections ?? []).filter((s) => s.classId === classId),
      subjectName: (id?: string) => (id ? subjects.get(id)?.name ?? '—' : '—'),
      roomName: (id?: string) => (id ? data?.rooms.find((r) => r.id === id)?.name ?? '—' : '—'),
      houseName: (id?: string) => (id ? data?.houses.find((h) => h.id === id)?.name ?? '—' : '—'),
      classOf: (sectionId?: string) => (sectionId ? classes.get(sections.get(sectionId)?.classId ?? '') : undefined),
    };
  }, [data]);
}

export function useTimetable(sectionId?: string) {
  const repo = useRepo('academics');
  return useQuery({ queryKey: qk.academics.timetable(sectionId), queryFn: () => repo.getTimetable(sectionId) });
}

export function useTeacherTimetable(teacherId?: string) {
  const repo = useRepo('academics');
  return useQuery({
    queryKey: [...qk.academics.timetable('teacher'), teacherId ?? ''],
    queryFn: () => repo.getTeacherTimetable(teacherId!),
    enabled: !!teacherId,
  });
}

export function useTimetableClashes() {
  const repo = useRepo('academics');
  return useQuery({ queryKey: [...qk.academics.timetable('clashes')], queryFn: () => repo.findClashes() });
}

export function useCalendar() {
  const repo = useRepo('academics');
  return useQuery({ queryKey: qk.academics.calendar(), queryFn: () => repo.listCalendar() });
}

export function useHomework(filters?: { sectionId?: string; teacherId?: string; studentId?: string }) {
  const repo = useRepo('academics');
  return useQuery({ queryKey: [...qk.academics.homework(), filters ?? {}], queryFn: () => repo.listHomework(filters) });
}

export function useSyllabus(filters?: { classId?: string; subjectId?: string }) {
  const repo = useRepo('academics');
  return useQuery({ queryKey: [...qk.academics.syllabus(), filters ?? {}], queryFn: () => repo.listSyllabus(filters) });
}

export function useLessonPlans(filters?: { teacherId?: string }) {
  const repo = useRepo('academics');
  return useQuery({ queryKey: ['academics', 'lesson-plans', filters ?? {}], queryFn: () => repo.listLessonPlans(filters) });
}

export function useOnlineClasses() {
  const repo = useRepo('academics');
  return useQuery({ queryKey: ['academics', 'online-classes'], queryFn: () => repo.listOnlineClasses() });
}

export function useStudyMaterials() {
  const repo = useRepo('academics');
  return useQuery({ queryKey: ['academics', 'study-materials'], queryFn: () => repo.listStudyMaterials() });
}

export function useAcademicsMutations() {
  const repo = useRepo('academics');
  const inv = [qk.academics.all];
  return {
    createClass: useRepoMutation((i: CreateInput<SchoolClass>) => repo.createClass(i), { invalidate: inv, success: 'Class added' }),
    updateClass: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<SchoolClass>> }) => repo.updateClass(id, patch), { invalidate: inv, success: 'Class updated' }),
    removeClass: useRepoMutation((id: string) => repo.removeClass(id), { invalidate: inv, success: 'Class removed' }),
    createSection: useRepoMutation((i: CreateInput<Section>) => repo.createSection(i), { invalidate: inv, success: 'Section added' }),
    updateSection: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Section>> }) => repo.updateSection(id, patch), { invalidate: inv, success: 'Section updated' }),
    removeSection: useRepoMutation((id: string) => repo.removeSection(id), { invalidate: inv, success: 'Section removed' }),
    createSubject: useRepoMutation((i: CreateInput<Subject>) => repo.createSubject(i), { invalidate: inv, success: 'Subject added' }),
    updateSubject: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Subject>> }) => repo.updateSubject(id, patch), { invalidate: inv, success: 'Subject updated' }),
    removeSubject: useRepoMutation((id: string) => repo.removeSubject(id), { invalidate: inv, success: 'Subject removed' }),
    upsertMapping: useRepoMutation((i: CreateInput<SubjectMapping> & { id?: string }) => repo.upsertMapping(i), { invalidate: inv, success: 'Mapping saved' }),
    removeMapping: useRepoMutation((id: string) => repo.removeMapping(id), { invalidate: inv, success: 'Mapping removed' }),
    createHouse: useRepoMutation((i: CreateInput<House>) => repo.createHouse(i), { invalidate: inv, success: 'House added' }),
    removeHouse: useRepoMutation((id: string) => repo.removeHouse(id), { invalidate: inv, success: 'House removed' }),
    createRoom: useRepoMutation((i: CreateInput<Room>) => repo.createRoom(i), { invalidate: inv, success: 'Room added' }),
    removeRoom: useRepoMutation((id: string) => repo.removeRoom(id), { invalidate: inv, success: 'Room removed' }),
    setSlot: useRepoMutation((i: CreateInput<TimetableSlot> & { id?: string }) => repo.setSlot(i), { invalidate: inv, silent: true }),
    removeSlot: useRepoMutation((id: string) => repo.removeSlot(id), { invalidate: inv, silent: true }),
    createCalendarEvent: useRepoMutation((i: CreateInput<CalendarEvent>) => repo.createCalendarEvent(i), { invalidate: inv, success: 'Event added to calendar' }),
    updateCalendarEvent: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<CalendarEvent>> }) => repo.updateCalendarEvent(id, patch), { invalidate: inv, success: 'Event updated' }),
    removeCalendarEvent: useRepoMutation((id: string) => repo.removeCalendarEvent(id), { invalidate: inv, success: 'Event removed' }),
    createHomework: useRepoMutation((i: Omit<CreateInput<Homework>, 'submissions'> & { studentIds: string[] }) => repo.createHomework(i), { invalidate: inv, success: 'Homework assigned' }),
    updateHomework: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<Homework>> }) => repo.updateHomework(id, patch), { invalidate: inv, success: 'Homework updated' }),
    removeHomework: useRepoMutation((id: string) => repo.removeHomework(id), { invalidate: inv, success: 'Homework removed' }),
    setSubmission: useRepoMutation(({ homeworkId, studentId, patch }: { homeworkId: string; studentId: string; patch: Partial<HomeworkSubmission> }) => repo.setSubmission(homeworkId, studentId, patch), { invalidate: inv, silent: true }),
    updateChapter: useRepoMutation(({ syllabusId, chapterId, patch }: { syllabusId: string; chapterId: string; patch: Partial<SyllabusChapter> }) => repo.updateChapter(syllabusId, chapterId, patch), { invalidate: inv, silent: true }),
    createLessonPlan: useRepoMutation((i: CreateInput<LessonPlan>) => repo.createLessonPlan(i), { invalidate: inv, success: 'Lesson plan submitted' }),
    updateLessonPlan: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<LessonPlan>> }) => repo.updateLessonPlan(id, patch), { invalidate: inv, success: 'Lesson plan updated' }),
    createOnlineClass: useRepoMutation((i: CreateInput<OnlineClass>) => repo.createOnlineClass(i), { invalidate: inv, success: 'Online class scheduled' }),
    updateOnlineClass: useRepoMutation(({ id, patch }: { id: string; patch: Partial<CreateInput<OnlineClass>> }) => repo.updateOnlineClass(id, patch), { invalidate: inv, silent: true }),
    createStudyMaterial: useRepoMutation((i: CreateInput<StudyMaterial>) => repo.createStudyMaterial(i), { invalidate: inv, success: 'Material uploaded' }),
    removeStudyMaterial: useRepoMutation((id: string) => repo.removeStudyMaterial(id), { invalidate: inv, success: 'Material removed' }),
  };
}
