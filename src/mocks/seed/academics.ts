import type {
  AcademicsState,
  CalendarEvent,
  House,
  PeriodDef,
  Room,
  SchoolClass,
  Section,
  Subject,
} from '@/features/academics/types';
import { ts } from '@/mocks/seed/context';

const STAGE = (order: number): SchoolClass['stage'] =>
  order <= 3 ? 'Pre-primary' : order <= 8 ? 'Primary' : order <= 11 ? 'Middle' : 'Secondary';

export function seedClasses(): SchoolClass[] {
  const names = ['Nursery', 'LKG', 'UKG', ...Array.from({ length: 10 }, (_, i) => `Class ${i + 1}`)];
  return names.map((name, i) => ({
    id: `cls_${i + 1}`,
    name,
    order: i + 1,
    stage: STAGE(i + 1),
    ...ts(),
  }));
}

export function seedSections(classes: SchoolClass[]): Section[] {
  const out: Section[] = [];
  for (const c of classes) {
    const two = c.order >= 4 && c.order <= 11; // Class 1–8 have A and B
    const names = two ? ['A', 'B'] : ['A'];
    for (const n of names) {
      out.push({
        id: `sec_${c.order}${n.toLowerCase()}`,
        classId: c.id,
        name: n,
        capacity: c.order <= 3 ? 25 : 40,
        roomId: `room_${c.order}${n.toLowerCase()}`,
        ...ts(),
      });
    }
  }
  return out;
}

export function seedRooms(sections: Section[]): Room[] {
  const rooms: Room[] = sections.map((s) => ({
    id: s.roomId!,
    name: `Room ${s.id.replace('sec_', '').toUpperCase()}`,
    type: 'Classroom' as const,
    capacity: s.capacity,
    ...ts(),
  }));
  rooms.push(
    { id: 'room_sci', name: 'Science Lab', type: 'Lab', capacity: 40, ...ts() },
    { id: 'room_comp', name: 'Computer Lab', type: 'Lab', capacity: 40, ...ts() },
    { id: 'room_lib', name: 'Library', type: 'Library', capacity: 60, ...ts() },
    { id: 'room_hall', name: 'Seminar Hall', type: 'Hall', capacity: 200, ...ts() },
  );
  return rooms;
}

export function seedSubjects(classes: SchoolClass[]): Subject[] {
  const byOrder = (from: number, to: number) =>
    classes.filter((c) => c.order >= from && c.order <= to).map((c) => c.id);
  return [
    { id: 'sub_eng', name: 'English', code: 'ENG', type: 'Scholastic', classIds: byOrder(1, 13), ...ts() },
    { id: 'sub_hin', name: 'Hindi', code: 'HIN', type: 'Scholastic', classIds: byOrder(1, 13), ...ts() },
    { id: 'sub_mat', name: 'Mathematics', code: 'MAT', type: 'Scholastic', classIds: byOrder(1, 13), ...ts() },
    { id: 'sub_evs', name: 'EVS', code: 'EVS', type: 'Scholastic', classIds: byOrder(1, 8), ...ts() },
    { id: 'sub_sci', name: 'Science', code: 'SCI', type: 'Scholastic', classIds: byOrder(9, 13), ...ts() },
    { id: 'sub_sst', name: 'Social Science', code: 'SST', type: 'Scholastic', classIds: byOrder(9, 13), ...ts() },
    { id: 'sub_com', name: 'Computer Science', code: 'CS', type: 'Scholastic', classIds: byOrder(6, 13), ...ts() },
    { id: 'sub_san', name: 'Sanskrit', code: 'SAN', type: 'Elective', classIds: byOrder(9, 11), ...ts() },
    { id: 'sub_art', name: 'Art & Craft', code: 'ART', type: 'Co-scholastic', classIds: byOrder(1, 11), ...ts() },
    { id: 'sub_pe', name: 'Physical Education', code: 'PE', type: 'Co-scholastic', classIds: byOrder(1, 13), ...ts() },
    { id: 'sub_mus', name: 'Music', code: 'MUS', type: 'Co-scholastic', classIds: byOrder(1, 8), ...ts() },
  ];
}

export function seedHouses(): House[] {
  return [
    { id: 'house_red', name: 'Agni', color: '#C2410C', ...ts() },
    { id: 'house_blue', name: 'Neel', color: '#12163A', ...ts() },
    { id: 'house_green', name: 'Harit', color: '#0F766E', ...ts() },
    { id: 'house_yellow', name: 'Surya', color: '#F2A33A', ...ts() },
  ];
}

export function seedPeriods(): PeriodDef[] {
  return [
    { period: 1, label: 'P1', start: '08:00', end: '08:40', isBreak: false },
    { period: 2, label: 'P2', start: '08:40', end: '09:20', isBreak: false },
    { period: 3, label: 'P3', start: '09:20', end: '10:00', isBreak: false },
    { period: 4, label: 'P4', start: '10:00', end: '10:40', isBreak: false },
    { period: 5, label: 'Break', start: '10:40', end: '11:00', isBreak: true },
    { period: 6, label: 'P5', start: '11:00', end: '11:40', isBreak: false },
    { period: 7, label: 'P6', start: '11:40', end: '12:20', isBreak: false },
    { period: 8, label: 'P7', start: '12:20', end: '13:00', isBreak: false },
    { period: 9, label: 'P8', start: '13:00', end: '13:40', isBreak: false },
  ];
}

export function seedAcademicsBase(): Omit<AcademicsState, 'mappings'> {
  const classes = seedClasses();
  const sections = seedSections(classes);
  return {
    classes,
    sections,
    subjects: seedSubjects(classes),
    houses: seedHouses(),
    rooms: seedRooms(sections),
    periods: seedPeriods(),
  };
}

export function seedCalendar(): CalendarEvent[] {
  const ev = (
    id: string,
    title: string,
    type: CalendarEvent['type'],
    startDate: string,
    endDate = startDate,
    audience: CalendarEvent['audience'] = 'All',
  ): CalendarEvent => ({ id, title, type, startDate, endDate, audience, ...ts() });
  return [
    ev('cal_1', 'Session begins', 'Working day', '2026-04-01'),
    ev('cal_2', 'Ram Navami', 'Holiday', '2026-04-26'),
    ev('cal_3', 'Summer vacation', 'Vacation', '2026-05-20', '2026-06-30', 'Students'),
    ev('cal_4', 'Unit Test 1', 'Exam', '2026-07-20', '2026-07-25', 'Students'),
    ev('cal_5', 'Independence Day', 'Holiday', '2026-08-15'),
    ev('cal_6', 'Janmashtami', 'Holiday', '2026-09-04'),
    ev('cal_7', 'Half-yearly examination', 'Exam', '2026-09-21', '2026-09-30', 'Students'),
    ev('cal_8', 'Gandhi Jayanti', 'Holiday', '2026-10-02'),
    ev('cal_9', 'Dussehra break', 'Vacation', '2026-10-19', '2026-10-21'),
    ev('cal_10', 'Diwali break', 'Vacation', '2026-11-07', '2026-11-12'),
    ev('cal_11', 'Guru Nanak Jayanti', 'Holiday', '2026-11-24'),
    ev('cal_12', 'Unit Test 2', 'Exam', '2026-12-01', '2026-12-06', 'Students'),
    ev('cal_13', 'Parent-Teacher Meeting (Classes 1–5)', 'PTM', '2026-12-12', '2026-12-12', 'Parents'),
    ev('cal_14', 'Parent-Teacher Meeting (Classes 6–10)', 'PTM', '2026-12-14', '2026-12-14', 'Parents'),
    ev('cal_15', 'Christmas', 'Holiday', '2026-12-25'),
    ev('cal_16', 'Winter break', 'Vacation', '2026-12-26', '2027-01-03'),
    ev('cal_17', 'Science exhibition', 'Event', '2027-01-10'),
    ev('cal_18', 'Sports day', 'Event', '2027-01-15'),
    ev('cal_19', 'Republic Day', 'Holiday', '2027-01-26'),
    ev('cal_20', 'Annual day', 'Event', '2027-02-20'),
    ev('cal_21', 'Holi', 'Holiday', '2027-03-03'),
    ev('cal_22', 'Annual examination', 'Exam', '2027-03-08', '2027-03-20', 'Students'),
    ev('cal_23', 'Result day', 'Event', '2027-03-28', '2027-03-28', 'Parents'),
  ];
}

/** Dates the school is closed (holidays + vacations), for attendance/working-day logic. */
export function closedDates(events: CalendarEvent[]): Set<string> {
  const out = new Set<string>();
  for (const e of events) {
    if (e.type !== 'Holiday' && e.type !== 'Vacation') continue;
    const d = new Date(e.startDate + 'T00:00:00');
    const end = new Date(e.endDate + 'T00:00:00');
    while (d <= end) {
      out.add(d.toISOString().slice(0, 10));
      d.setDate(d.getDate() + 1);
    }
  }
  return out;
}
