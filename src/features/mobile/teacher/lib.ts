import { getDay, parseISO } from 'date-fns';
import { useMemo } from 'react';

import { useAcademicsLookup } from '@/features/academics/hooks';
import type { Section, SubjectMapping } from '@/features/academics/types';
import { DEMO_TODAY_ISO } from '@/mocks/rng';
import { useSession } from '@/store/session';

/** Operational "today" for the demo so seeded attendance, substitutions and classes line up. */
export const TODAY = DEMO_TODAY_ISO;

/** Timetable weekday (1 = Mon … 6 = Sat); 0 means Sunday / no school. */
export function weekdayOf(iso: string): number {
  const d = getDay(parseISO(iso));
  return d === 0 ? 0 : d;
}

export function greetingFor(hour = new Date().getHours()): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Everything the teacher app needs to scope data to the signed-in teacher:
 * their class-teacher section (if any), subject mappings and the sections they teach.
 */
export function useTeacherContext() {
  const user = useSession((s) => s.user);
  const staffId = user?.staffId;
  const lookup = useAcademicsLookup();

  return useMemo(() => {
    const classSection: Section | undefined = lookup.sections.find((s) => s.classTeacherId === staffId);
    const myMappings: SubjectMapping[] = lookup.mappings.filter((m) => m.teacherId === staffId);
    const ids = new Set<string>();
    if (classSection) ids.add(classSection.id);
    myMappings.forEach((m) => ids.add(m.sectionId));
    const mySections = [...ids]
      .map((id) => lookup.sections.find((s) => s.id === id))
      .filter((s): s is Section => !!s);
    const canMark = (sectionId?: string) =>
      !!sectionId && (classSection?.id === sectionId || myMappings.some((m) => m.sectionId === sectionId));
    return { user, staffId, lookup, classSection, myMappings, mySections, canMark };
  }, [user, staffId, lookup]);
}
