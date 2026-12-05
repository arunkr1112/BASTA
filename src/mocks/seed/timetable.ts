import type { Section, Subject, SubjectMapping, TimetableSlot } from '@/features/academics/types';
import { createSeedRng, ts } from '@/mocks/seed/context';
import { TEACHER_SUBJECTS } from '@/mocks/seed/staff';

const PERIODS_PER_WEEK: Record<string, number> = {
  sub_eng: 6,
  sub_hin: 5,
  sub_mat: 6,
  sub_evs: 4,
  sub_sci: 5,
  sub_sst: 4,
  sub_com: 2,
  sub_san: 2,
  sub_art: 2,
  sub_pe: 2,
  sub_mus: 1,
};

const TEACHING_PERIODS = [1, 2, 3, 4, 6, 7, 8, 9]; // period 5 is break
const DAYS = [1, 2, 3, 4, 5, 6];

/** Assigns a teacher for every section×subject, balancing load across eligible teachers. */
export function seedMappings(sections: Section[], subjects: Subject[]): SubjectMapping[] {
  const rng = createSeedRng(11);
  const load = new Map<string, number>();
  const out: SubjectMapping[] = [];
  let n = 1;
  for (const sec of sections) {
    for (const sub of subjects) {
      if (!sub.classIds.includes(sec.classId)) continue;
      const eligible = Object.entries(TEACHER_SUBJECTS)
        .filter(([, subs]) => subs.includes(sub.id))
        .map(([id]) => id);
      const ordered = rng.shuffle(eligible).sort((a, b) => (load.get(a) ?? 0) - (load.get(b) ?? 0));
      const teacherId = ordered[0];
      const periods = PERIODS_PER_WEEK[sub.id] ?? 2;
      if (teacherId) load.set(teacherId, (load.get(teacherId) ?? 0) + periods);
      out.push({
        id: `map_${n++}`,
        sectionId: sec.id,
        subjectId: sub.id,
        teacherId,
        periodsPerWeek: periods,
        maxMarks: sub.type === 'Scholastic' ? 100 : 50,
        ...ts(),
      });
    }
  }
  return out;
}

/**
 * Greedy, clash-aware timetable: for each section fill 6 days × 8 periods, choosing the
 * subject with the most remaining periods whose teacher is free in that slot.
 */
export function seedTimetable(sections: Section[], mappings: SubjectMapping[]): TimetableSlot[] {
  const rng = createSeedRng(13);
  const busy = new Set<string>(); // `${teacherId}|${day}|${period}`
  const slots: TimetableSlot[] = [];
  let n = 1;

  for (const sec of sections) {
    const remaining = new Map<string, number>();
    const secMaps = mappings.filter((m) => m.sectionId === sec.id);
    for (const m of secMaps) remaining.set(m.id, m.periodsPerWeek);
    const totalNeeded = secMaps.reduce((a, m) => a + m.periodsPerWeek, 0);
    const totalSlots = DAYS.length * TEACHING_PERIODS.length;
    // Pad with the core subjects if the week has more slots than mapped periods.
    const core = secMaps.filter((m) => ['sub_eng', 'sub_mat', 'sub_hin'].includes(m.subjectId));
    let pad = Math.max(0, totalSlots - totalNeeded);
    while (pad > 0 && core.length) {
      const m = core[pad % core.length]!;
      remaining.set(m.id, (remaining.get(m.id) ?? 0) + 1);
      pad--;
    }

    for (const day of DAYS) {
      let lastSubject = '';
      for (const period of TEACHING_PERIODS) {
        const candidates = secMaps
          .filter((m) => (remaining.get(m.id) ?? 0) > 0)
          .filter((m) => !m.teacherId || !busy.has(`${m.teacherId}|${day}|${period}`))
          .sort((a, b) => (remaining.get(b.id) ?? 0) - (remaining.get(a.id) ?? 0));
        let pick = candidates.find((m) => m.subjectId !== lastSubject) ?? candidates[0];
        if (!pick) {
          // No free teacher: fall back to any mapping with remaining periods (rare)
          pick = secMaps.find((m) => (remaining.get(m.id) ?? 0) > 0) ?? rng.pick(secMaps);
        }
        if (!pick) continue;
        remaining.set(pick.id, (remaining.get(pick.id) ?? 1) - 1);
        if (pick.teacherId) busy.add(`${pick.teacherId}|${day}|${period}`);
        lastSubject = pick.subjectId;
        slots.push({
          id: `tt_${n++}`,
          sectionId: sec.id,
          day,
          period,
          subjectId: pick.subjectId,
          teacherId: pick.teacherId ?? 'unassigned',
          roomId: pick.subjectId === 'sub_com' ? 'room_comp' : pick.subjectId === 'sub_sci' ? 'room_sci' : sec.roomId,
          ...ts(),
        });
      }
    }
  }
  return slots;
}
